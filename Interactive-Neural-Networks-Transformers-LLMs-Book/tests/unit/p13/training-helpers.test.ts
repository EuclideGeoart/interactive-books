// SOURCE ONLY — helper imports, traces, computations and assertions UNRUN.
import { describe,expect,it } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { tinyTrace } from '../../../src/parts/p10/model/tiny';
import { TRAINABLE_KEYS,finiteReadout,readoutGradients,optimizerUpdate,type OptimizerState } from '../../../src/parts/p13/model/training';
const ids=[97,98,512],zero=()=>Array(15).fill(0) as number[];
const cfg={eta:.1,optimizer:0,beta1:.9,beta2:.999,epsilon:1e-8};
const initial=():OptimizerState=>({theta:zero(),m:zero(),v:zero(),tAdam:0,completedUpdates:0});
function throws(run:()=>unknown,code:string){try{run();throw Error('Expected typed numerical fault');}catch(e){expect(e).toBeInstanceOf(NumericalFault);expect((e as NumericalFault).code).toBe(code);}}
const same=(a:unknown,b:unknown)=>expect(JSON.stringify(a)).toBe(JSON.stringify(b));
describe('IV52 finite-derived helper boundaries and state — SOURCE ONLY, UNRUN',()=>{
  it('accepts finite derived weights outside initial controls and preserves the actual operation order',()=>{
    const theta=zero();theta[0]=3;theta[5]=-3;theta[10]=-5;
    const trace=tinyTrace(),r=finiteReadout([2,1],theta,ids,trace,'derived');
    expect(r.logits).toEqual([-2,0,0]);expect(trace.steps[0].outputs).toEqual({product0:6,product1:-3,sum:3,logit:-2});
    expect(r.classIDs).toEqual(ids);expect(r.tensors.find(t=>t.id==='Z')!.values).toEqual([-2,0,0]);
    expect(theta).toEqual([3,0,0,0,0,-3,0,0,0,0,-5,0,0,0,0]);
  });
  it('uses actual saved distributions for masked mean gradients and literal inactive zeros',()=>{
    const theta=zero(),tr=tinyTrace(),a=finiteReadout([2,-1],theta,ids,tr,'a'),b=finiteReadout([-1,2],theta,ids,tr,'b');
    const g=readoutGradients([{y:[2,-1],probabilities:a.probabilities,targetID:512,mask:1},{y:[-1,2],probabilities:b.probabilities,targetID:97,mask:0}],ids,tinyTrace(),'grad');
    expect(g.validTargets).toBe(1);expect(g.rowGradients.slice(5).every(value=>value===0)).toBe(true);
    for(const c of [3,4])expect([g.dU[c],g.dU[5+c],g.db[c]]).toEqual([0,0,0]);
    for(let c=0;c<3;c++){const d=a.probabilities[c]-(c===2?1:0);expect(g.dU[c]===2*d).toBe(true);expect(g.dU[5+c]===-d).toBe(true);expect(g.db[c]===d).toBe(true);}
    throws(()=>readoutGradients([{y:[2,-1],probabilities:a.probabilities,targetID:512,mask:0}],ids,tinyTrace(),'empty'),'UNAVAILABLE');
    // The wrapper separately proves encoder/weight/probability coherence; numeric helper validation is not an authenticity claim.
  });
  it('validates ordinary dense data and descriptors without invoking array getters',()=>{
    const sparse=zero();delete sparse[2];throws(()=>finiteReadout([1,0],sparse,ids,tinyTrace(),'sparse'),'INVALID_INPUT');
    let reads=0;const getter=zero();Object.defineProperty(getter,'2',{get(){reads++;throw Error('getter invoked');}});throws(()=>finiteReadout([1,0],getter,ids,tinyTrace(),'getter'),'INVALID_INPUT');expect(reads).toBe(0);
    const extra=zero() as number[]&{extra?:number};extra.extra=0;throws(()=>finiteReadout([1,0],extra,ids,tinyTrace(),'extra'),'INVALID_INPUT');
    for(const theta of [new Float64Array(15),zero().slice(1),[...zero(),0]])throws(()=>finiteReadout([1,0],theta as number[],ids,tinyTrace(),'bad'),theta instanceof Float64Array?'INVALID_INPUT':'SHAPE_MISMATCH');
    throws(()=>finiteReadout([1,0],zero(),[97,512,98],tinyTrace(),'map'),'INVALID_INPUT');
    throws(()=>finiteReadout([NaN,0],zero(),ids,tinyTrace(),'nonfinite'),'NONFINITE');
    throws(()=>finiteReadout([1,0],zero(),ids,tinyTrace(),''),'INVALID_INPUT');
    const huge=zero();huge[0]=Number.MAX_VALUE;throws(()=>finiteReadout([2,0],huge,ids,tinyTrace(),'overflow'),'NONFINITE');
  });
  it('computes a simultaneous SGD vector from the unchanged old state',()=>{
    const state=initial();state.theta=Array.from({length:15},(_,k)=>k);const gradient=Array.from({length:15},(_,k)=>k-7),saved=JSON.stringify(state);
    const tr=tinyTrace(),next=optimizerUpdate(state,gradient,cfg,tr,'sgd');expect(JSON.stringify(state)).toBe(saved);
    expect(next.theta).toEqual(state.theta.map((x,k)=>x-.1*gradient[k]));expect(next.m).toEqual(zero());expect(next.v).toEqual(zero());expect(next.tAdam).toBe(0);expect(next.completedUpdates).toBe(1);expect(tr.steps).toHaveLength(16);
    expect(tr.steps.slice(1).map(s=>s.label)).toEqual(TRAINABLE_KEYS.map(k=>'Simultaneously update '+k));
  });
  it('retains actual Adam moments/corrections and places epsilon outside sqrt even when eta is zero',()=>{
    const state=initial(),gradient=Array(15).fill(1),config={...cfg,optimizer:1,eta:0,beta1:.5,beta2:.5,epsilon:1};
    const tr=tinyTrace(),next=optimizerUpdate(state,gradient,config,tr,'adam');same(next.theta,state.theta);expect(next.m).toEqual(Array(15).fill(.5));expect(next.v).toEqual(Array(15).fill(.5));expect(next.tAdam).toBe(1);expect(next.completedUpdates).toBe(1);
    expect(tr.steps[0].outputs).toEqual({completedNew:1,tNew:1,oneMinusBeta1:.5,oneMinusBeta2:.5,power1:.5,power2:.5,correction1:.5,correction2:.5});
    for(const step of tr.steps.slice(1))expect(step.outputs).toMatchObject({mNew:.5,vNew:.5,mHat:1,vHat:1,root:1,denominator:2,normalized:.5,delta:0,thetaNew:0});
  });
  it('rejects malformed state/counters/moments/configuration and publishes no partially mutated state',()=>{
    for(const [key,value] of [['tAdam',1],['completedUpdates',-.5],['completedUpdates',Number.MAX_SAFE_INTEGER]] as const)throws(()=>optimizerUpdate({...initial(),[key]:value},zero(),cfg,tinyTrace(),'bad'),'INVALID_INPUT');
    const negative=initial();negative.v[4]=-1;throws(()=>optimizerUpdate(negative,zero(),cfg,tinyTrace(),'v'),'INVALID_INPUT');
    const stale=initial();stale.m[3]=1;throws(()=>optimizerUpdate(stale,zero(),cfg,tinyTrace(),'stale'),'INVALID_INPUT');
    const adam=initial();adam.tAdam=1;adam.completedUpdates=1;throws(()=>optimizerUpdate(adam,zero(),cfg,tinyTrace(),'sgd-state'),'INVALID_INPUT');
    for(const patch of [{beta1:1},{beta2:-1},{epsilon:0},{optimizer:2},{eta:2}])throws(()=>optimizerUpdate(initial(),zero(),{...cfg,...patch},tinyTrace(),'cfg'),'INVALID_INPUT');
    const state=initial(),g=zero();g[14]=Number.MAX_VALUE;const saved=JSON.stringify(state);throws(()=>optimizerUpdate(state,g,{...cfg,optimizer:1},tinyTrace(),'late'),'NONFINITE');expect(JSON.stringify(state)).toBe(saved);
  });
});
