// Signed-contract FIRST SOURCE. All imports/calls/checks UNRUN under FluxGeo hold.
import {expect,it,vi} from 'vitest';
import {NumericalFault} from '../../../src/platform/numerics';
import {decoderTrace} from '../../../src/parts/p15/model/decoder';
import {capstoneState,capstoneTrace,evaluateCapstone} from '../../../src/parts/p15/model/capstone';
import {DEFAULT_IV66,deriveIV66} from '../../../src/parts/p15/model/iv66';
const fields=['text','merges','outputs','positionScale','q1','k1','v1','o1','f1','q2','k2','v2','o2','f2','biasA','biasB','biasAB','biasABAB','biasEOS'];
const floating=fields.filter(k=>!['text','merges','outputs'].includes(k));
function fault(action:()=>unknown):NumericalFault {try{action();}catch(e){if(e instanceof NumericalFault)return e;throw e;}throw Error('Expected an owned boundary fault.');}
it('captures exact raw19 DATA once, preserves sixteen float WORDs and normalizes merge VALUE zero — UNRUN',()=>{
 expect(Object.keys(DEFAULT_IV66)).toEqual(fields);expect(Object.isFrozen(DEFAULT_IV66)).toBe(true);expect(capstoneTrace).toBe(decoderTrace);
 const raw=Object.create(null);for(const k of fields)Object.defineProperty(raw,k,{value:(DEFAULT_IV66 as any)[k],enumerable:false});
 const saved=capstoneState(raw);expect(Object.keys(saved)).toEqual(fields);expect(saved).not.toBe(raw);expect(Object.isFrozen(saved)).toBe(true);
 for(const key of floating)expect(Object.is((capstoneState({...DEFAULT_IV66,[key]:-0}) as any)[key],-0)).toBe(true);
 expect(Object.is(capstoneState({...DEFAULT_IV66,merges:-0}).merges,0)).toBe(true);
 for(const raw of [null,[],1,true,'raw',Object.assign(Object.create({inherited:1}),DEFAULT_IV66),{...DEFAULT_IV66,extra:0},{...DEFAULT_IV66,[Symbol('extra')]:0},Object.fromEntries(Object.entries(DEFAULT_IV66).slice(1))])expect(fault(()=>capstoneState(raw)).code).toBe('INVALID_INPUT');
});
it('acquires every raw descriptor before ANY inspection and never calls an accessor — UNRUN',()=>{
 for(const key of fields){let reads=0;const acquired:string[]=[];const raw:any={...DEFAULT_IV66,q1:NaN};Object.defineProperty(raw,key,{enumerable:true,get(){reads++;throw Error('Raw getter executed.');}});
 const proxy=new Proxy(raw,{getOwnPropertyDescriptor(target,key){acquired.push(String(key));return Reflect.getOwnPropertyDescriptor(target,key);},get(){throw Error('Use captured data descriptors.');}});
 expect(fault(()=>capstoneState(proxy)).code).toBe('INVALID_INPUT');expect(acquired).toEqual(fields);expect(reads).toBe(0);}
});
it('checks actual text type then ALL finite numbers before ANY domain even for inactive biases — UNRUN',()=>{
 expect(fault(()=>capstoneState({...DEFAULT_IV66,text:1,q1:Infinity})).code).toBe('INVALID_INPUT');
 for(const key of fields.slice(1))for(const value of [NaN,Infinity,-Infinity,true,'0',null,undefined]){const tr=capstoneTrace();expect(fault(()=>evaluateCapstone({...DEFAULT_IV66,merges:0,q1:2,[key]:value},tr,'!')).code).toBe('NONFINITE');expect(tr.steps).toEqual([]);}
 for(const merges of [0,2])for(const key of floating){const value=key==='positionScale'?1.1:key.startsWith('bias')?2.1:1.1;expect(fault(()=>capstoneState({...DEFAULT_IV66,merges,[key]:value})).code).toBe('INVALID_INPUT');}
 for(const merges of [-1,.5,3])expect(fault(()=>capstoneState({...DEFAULT_IV66,merges})).code).toBe('INVALID_INPUT');
 for(const outputs of [-0,0,.5,3])expect(fault(()=>capstoneState({...DEFAULT_IV66,outputs})).code).toBe('INVALID_INPUT');
});
it('separates raw admission from real Unicode/actual-byte/alphabet/nonempty semantics before prefix — UNRUN',()=>{
 for(const text of ['', 'é', '\ud800'])expect(capstoneState({...DEFAULT_IV66,text}).text).toBe(text);
 for(const text of ['aaa','\ud800ab'])expect(fault(()=>capstoneState({...DEFAULT_IV66,text})).code).toBe('UNSUPPORTED_SIZE');
 for(const[text,code]of [['','UNAVAILABLE'],['é','UNAVAILABLE'],['c','UNAVAILABLE'],['€','UNSUPPORTED_SIZE'],['🦊','UNSUPPORTED_SIZE'],['\ud800','INVALID_INPUT'],['\udc00','INVALID_INPUT']]){
  const tr=capstoneTrace();expect(fault(()=>evaluateCapstone({...DEFAULT_IV66,text},tr,'!')).code).toBe(code);expect(tr.steps).toEqual([]);
 }
 for(const prefix of ['', '_x','1x','a-b','é','A\n']){const tr=capstoneTrace();expect(fault(()=>evaluateCapstone(DEFAULT_IV66,tr,prefix)).code).toBe('INVALID_INPUT');expect(tr.steps).toEqual([]);}
});
it('keeps the actual offline derivation deterministic and clock/random/service free — UNRUN',()=>{
 const now=vi.spyOn(performance,'now').mockImplementation(()=>{throw Error('No clock in pure capstone.');});const date=vi.spyOn(Date,'now').mockImplementation(()=>{throw Error('No Date in pure capstone.');});const random=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('No randomness in greedy generation.');});
 try{const first=deriveIV66(DEFAULT_IV66),second=deriveIV66(DEFAULT_IV66);expect(first.status).toBe('defined');expect(second).toEqual(first);expect(now).not.toHaveBeenCalled();expect(date).not.toHaveBeenCalled();expect(random).not.toHaveBeenCalled();if(first.status==='defined'){expect(Object.keys(first)).toEqual(['status','outputs','steps','tensors','texts']);expect(first.steps.length).toBeLessThanOrEqual(512);for(const t of first.tensors){expect(t.shape.every(n=>n>0&&n<=64)).toBe(true);expect(t.values.length).toBeLessThanOrEqual(4096);}}}finally{vi.restoreAllMocks();}
});
it('preserves SAME unknown reflection and collector failures without fabricated completed records — UNRUN',()=>{
 for(const trap of ['getPrototypeOf','ownKeys','getOwnPropertyDescriptor']){const marker={unknown:trap};try{deriveIV66(new Proxy({...DEFAULT_IV66},{[trap](){throw marker;}}));throw Error('Unknown reflection swallowed.');}catch(error){expect(error).toBe(marker);}}
 const actual=capstoneTrace(),marker=new RangeError('actual collector failure');let calls=0;
 const observer={...actual,add(...args:Parameters<typeof actual.add>){if(++calls===3)throw marker;actual.add(...args);}};
 try{evaluateCapstone(DEFAULT_IV66,observer,'Actual');throw Error('Unknown callback swallowed.');}catch(error){expect(error).toBe(marker);}expect(actual.steps).toHaveLength(2);
});
