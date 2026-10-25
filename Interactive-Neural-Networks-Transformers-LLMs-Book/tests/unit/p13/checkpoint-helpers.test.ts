// SOURCE ONLY — no imports, codecs, numerical helpers or assertions have run.
import { describe,expect,it } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { tinyTrace } from '../../../src/parts/p10/model/tiny';
import { CHECKPOINT_IDENTITIES,MAX_CHECKPOINT_TEXT,checkpointState,encodeCheckpoint,decodeCheckpoint,type CheckpointState } from '../../../src/parts/p13/model/checkpoint';
import type { OptimizerConfig } from '../../../src/parts/p13/model/training';
const config:OptimizerConfig={eta:.1,optimizer:1,beta1:.5,beta2:.5,epsilon:1e-8};
function state():CheckpointState{
  return {theta:[-0,0,.5,1,-1,1+2**-52,Number.MIN_VALUE,-Number.MIN_VALUE,Number.MAX_VALUE,-Number.MAX_VALUE,0,0,0,0,0],
    m:[-0,1,.5,0,0,0,0,0,0,0,0,0,0,0,0],v:[-0,1,.5,0,0,0,0,0,0,0,0,0,0,0,0],
    tAdam:1,completedUpdates:1,rng:4294967295,order:[0,1],cursor:0,epoch:3};
}
function fault(run:()=>unknown,code:string){try{run();}catch(error){expect(error).toBeInstanceOf(NumericalFault);if(!(error instanceof NumericalFault))throw error;expect(error.code).toBe(code);return;}throw Error('Expected known codec/state fault');}
function sameState(a:CheckpointState,b:CheckpointState){
  expect(Object.keys(a)).toEqual(Object.keys(b));
  for(const key of ['theta','m','v'] as const)for(let i=0;i<15;i++)expect(Object.is(a[key][i],b[key][i]),`${key}[${i}] bit copy`).toBe(true);
  for(const key of ['tAdam','completedUpdates','rng','cursor','epoch'] as const)expect(a[key]===b[key]).toBe(true);
  expect(a.order).toEqual(b.order);
}
describe('IV53 structural checkpoint and actual IEEE word codecs — SOURCE ONLY, UNRUN',()=>{
  it('roundtrips all49 words including signed zero, subnormals and maximum finite values',()=>{
    const input=state(),cfg={...config,eta:-0},trace=tinyTrace(),saved=encodeCheckpoint(input,cfg,trace),decoded=decodeCheckpoint(saved.text,cfg,trace);
    expect(trace.steps).toHaveLength(32);expect(trace.steps.map(s=>s.id)).toEqual(['encode_config',...Array.from({length:15},(_,i)=>`encode_parameter_${i}`),'decode_config',...Array.from({length:15},(_,i)=>`decode_parameter_${i}`)]);
    expect(saved.stateWords).toHaveLength(45);expect(saved.configWords).toHaveLength(4);expect(saved.bits).toHaveLength(98);
    expect(saved.stateWords.slice(0,10)).toEqual(['8000000000000000','0000000000000000','3fe0000000000000','3ff0000000000000','bff0000000000000','3ff0000000000001','0000000000000001','8000000000000001','7fefffffffffffff','ffefffffffffffff']);
    expect(saved.configWords.slice(0,3)).toEqual(['8000000000000000','3fe0000000000000','3fe0000000000000']);
    expect(saved.bits.slice(0,2)).toEqual([-2147483648,0]);expect(saved.bits.slice(8,10)).toEqual([-2147483648,0]);
    expect(saved.bits.every(v=>Number.isInteger(v)&&v>=-2147483648&&v<=2147483647)).toBe(true);
    expect(decoded.stateWords).toEqual(saved.stateWords);expect(decoded.configWords).toEqual(saved.configWords);expect(decoded.bits).toEqual(saved.bits);sameState(input,decoded.state);
    const root=JSON.parse(saved.text);expect(root).toHaveLength(10);expect(root.slice(0,4)).toEqual([1,CHECKPOINT_IDENTITIES.model,CHECKPOINT_IDENTITIES.data,CHECKPOINT_IDENTITIES.operation]);expect(root[9]).toEqual([4294967295,0,1,0,3]);
    input.theta[0]=.25;expect(saved.stateWords[0]).toBe('8000000000000000');expect(Object.is(decoded.state.theta[0],-0)).toBe(true);
    expect(Object.isFrozen(decoded.state)).toBe(true);expect(Object.isFrozen(decoded.state.theta)).toBe(true);
  });
  it('accepts structural continuations without authenticating normal count or RNG/order history',()=>{
    const input=state(),actual=checkpointState(input,1);sameState(input,actual);
    expect(actual.completedUpdates).not.toBe(2*actual.epoch+actual.cursor);expect(actual.order).toEqual([0,1]);expect(actual.rng>=2147483648).toBe(true);
    sameState(input,checkpointState(Object.assign(Object.create(null),input),1));
  });
  it('reserves exactly the actual suffix counter and epoch headroom',()=>{
    const input={...state(),epoch:3,cursor:0};expect(checkpointState(input,1,1).epoch).toBe(3);
    fault(()=>checkpointState(input,1,2),'INVALID_INPUT');fault(()=>checkpointState({...input,cursor:1},1,1),'INVALID_INPUT');
    fault(()=>checkpointState({...input,completedUpdates:3,tAdam:3,epoch:0},1,1),'INVALID_INPUT');
    fault(()=>checkpointState(input,1,NaN),'NONFINITE');fault(()=>checkpointState(input,1,1.5),'INVALID_INPUT');
  });
  it('validates descriptors/dense arrays and finite operands without calling getters',()=>{
    let reads=0;const input=state();Object.defineProperty(input,'theta',{enumerable:true,get(){reads++;return Array(15).fill(0);}});fault(()=>checkpointState(input,1),'INVALID_INPUT');expect(reads).toBe(0);
    const hole=state();delete hole.theta[2];fault(()=>checkpointState(hole,1),'INVALID_INPUT');
    const accessor=state();Object.defineProperty(accessor.theta,'2',{get(){reads++;return .5;}});fault(()=>checkpointState(accessor,1),'INVALID_INPUT');expect(reads).toBe(0);
    fault(()=>checkpointState({...state(),extra:0},1),'INVALID_INPUT');fault(()=>checkpointState({...state(),theta:[NaN,...state().theta.slice(1)]},1),'NONFINITE');
    fault(()=>checkpointState({...state(),v:[-1,...state().v.slice(1)]},1),'INVALID_INPUT');fault(()=>checkpointState({...state(),order:[1,1]},1),'INVALID_INPUT');
    fault(()=>checkpointState({...state(),tAdam:0},1),'INVALID_INPUT');fault(()=>checkpointState(state(),0),'INVALID_INPUT');
    const sentinel=new Error('unknown codec reflection');expect(()=>checkpointState(new Proxy(state(),{ownKeys(){throw sentinel;}}),1)).toThrow(sentinel);
  });
  it('rejects malformed/oversize text, stale identities, wrong config, word syntax and nonfinite patterns',()=>{
    const saved=encodeCheckpoint(state(),config,tinyTrace()),base=JSON.parse(saved.text);
    const reject=(root:unknown,code='INVALID_INPUT')=>fault(()=>decodeCheckpoint(JSON.stringify(root),config,tinyTrace()),code);
    for(const text of ['{','NaN','[]','{"x":1,"x":2}','[1,]','true'])fault(()=>decodeCheckpoint(text,config,tinyTrace()),'INVALID_INPUT');
    fault(()=>decodeCheckpoint(null,config,tinyTrace()),'INVALID_INPUT');expect(MAX_CHECKPOINT_TEXT).toBe(8192);
    fault(()=>decodeCheckpoint('😀'.repeat(4097),config,tinyTrace()),'UNSUPPORTED_SIZE');
    for(const slot of [0,1,2,3]){const root=JSON.parse(saved.text);root[slot]=slot===0?2:'stale';reject(root);}
    for(const word of ['3FF0000000000000','0','xyz',{},true]){const root=JSON.parse(saved.text);root[5][0]=word;reject(root);}
    for(const word of ['7ff0000000000000','fff0000000000000','7ff8000000000000']){const root=JSON.parse(saved.text);root[5][0]=word;reject(root,'NONFINITE');}
    const negativeV=JSON.parse(saved.text);negativeV[7][0]='bff0000000000000';reject(negativeV);
    const extra=base.slice();extra.push(0);reject(extra);const objectWord=JSON.parse(saved.text);objectWord[6]={0:'0'};reject(objectWord);
    const signed=encodeCheckpoint(state(),{...config,eta:-0},tinyTrace());fault(()=>decodeCheckpoint(signed.text,{...config,eta:0},tinyTrace()),'INVALID_INPUT');
    const spelled=saved.text.replace('[1,','[1.0,');sameState(state(),decodeCheckpoint(spelled,config,tinyTrace()).state);
  });
  it('propagates an unknown trusted trace error without publishing a state',()=>{
    const sentinel=new Error('unknown codec trace observer'),trace={add(){throw sentinel;}} as unknown as ReturnType<typeof tinyTrace>;
    expect(()=>encodeCheckpoint(state(),config,trace)).toThrow(sentinel);expect(()=>decodeCheckpoint(encodeCheckpoint(state(),config,tinyTrace()).text,config,trace)).toThrow(sentinel);
  });
});
