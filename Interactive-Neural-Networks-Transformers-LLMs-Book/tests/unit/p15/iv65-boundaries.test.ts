// Signed-contract FIRST. Every import, spy, numerical call and assertion UNRUN under FluxGeo hold.
import { expect, it, vi } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { DEFAULT_IV65, deriveIV65 } from '../../../src/parts/p15/model/iv65';
import { reliabilityState, reliabilityTrace, evaluateReliability } from '../../../src/parts/p15/model/evaluation';

const fields = ['p0','p1','p2','p3','p4','p5','tau','m','blend'];
const probabilities = fields.filter(key => key !== 'm');
function fault(action: () => unknown): NumericalFault {
  try { action(); } catch (error) { if (error instanceof NumericalFault) return error; throw error; }
  throw Error('Expected an owned invalid-input fault.');
}
it('captures exactly nine own DATA fields, preserves probability WORD zeros and treats m as VALUE — UNRUN', () => {
  expect(Object.keys(DEFAULT_IV65)).toEqual(fields); expect(Object.isFrozen(DEFAULT_IV65)).toBe(true);
  const input = Object.create(null);
  for (const key of fields) Object.defineProperty(input,key,{value:(DEFAULT_IV65 as any)[key],enumerable:false});
  const state = reliabilityState(input); expect(Object.keys(state)).toEqual(fields); expect(state).not.toBe(input);
  for (const key of probabilities) expect(Object.is((reliabilityState({...DEFAULT_IV65,[key]:-0}) as any)[key],-0)).toBe(true);
  expect(reliabilityState({...DEFAULT_IV65,m:-0}).m === 0).toBe(true);
  for (const input of [null,[],1,true,'state',Object.assign(Object.create({inherited:1}),DEFAULT_IV65),
    {...DEFAULT_IV65,extra:0},{...DEFAULT_IV65,[Symbol('extra')]:0},Object.fromEntries(Object.entries(DEFAULT_IV65).slice(1))])
    expect(fault(()=>reliabilityState(input)).code).toBe('INVALID_INPUT');
});
it('acquires EVERY descriptor before inspecting accessors and never invokes a raw getter — UNRUN', () => {
  for (const key of fields) {
    let reads=0; const acquired:string[]=[]; const raw:any={...DEFAULT_IV65,p0:NaN};
    Object.defineProperty(raw,key,{enumerable:true,get(){reads++;throw Error('Raw accessor executed.');}});
    const proxy=new Proxy(raw,{getOwnPropertyDescriptor(target,key){acquired.push(String(key));return Reflect.getOwnPropertyDescriptor(target,key);},get(){throw Error('Use captured DATA descriptors.');}});
    expect(fault(()=>reliabilityState(proxy)).code).toBe('INVALID_INPUT');
    expect(acquired).toEqual(fields); expect(reads).toBe(0);
  }
});
it('admits ALL finite operands before ANY domain, including inactive blend and empty-clean branches — UNRUN', () => {
  for(const key of fields)for(const value of [NaN,Infinity,-Infinity,true,'0',null,undefined]) {
    const trace=reliabilityTrace();
    expect(fault(()=>evaluateReliability({...DEFAULT_IV65,p0:-1,m:0,[key]:value},trace,'!')).code).toBe('NONFINITE');
    expect(trace.steps).toHaveLength(0);
  }
  for(const m of [0,6])for(const key of probabilities)for(const value of [-1,1.01])
    expect(fault(()=>reliabilityState({...DEFAULT_IV65,m,[key]:value})).code).toBe('INVALID_INPUT');
  for(const m of [-1,7,0.5])expect(fault(()=>reliabilityState({...DEFAULT_IV65,m})).code).toBe('INVALID_INPUT');
});
it('checks ASCII prefix LAST and publishes no partial frame on raw/domain/prefix admission failure — UNRUN', () => {
  expect(reliabilityTrace).toBe(decoderTrace);
  for(const prefix of ['', '_x', '0x', 'a-b', 'é', 'A\n']) {
    const trace=reliabilityTrace();
    expect(fault(()=>evaluateReliability(DEFAULT_IV65,trace,prefix)).code).toBe('INVALID_INPUT'); expect(trace.steps).toHaveLength(0);
    expect(fault(()=>evaluateReliability({...DEFAULT_IV65,blend:Infinity},trace,prefix)).code).toBe('NONFINITE');
  }
});
it('keeps pure evaluation clock-free, untrained, deterministic and free of elementary native calls — UNRUN', () => {
  const now=vi.spyOn(performance,'now').mockImplementation(()=>{throw Error('Pure evaluation sampled a clock.');});
  const date=vi.spyOn(Date,'now').mockImplementation(()=>{throw Error('Pure evaluation sampled Date.');});
  const random=vi.spyOn(Math,'random').mockImplementation(()=>{throw Error('Pure evaluation sampled randomness.');});
  const originals=[Math.exp,Math.log,Math.sqrt];
  try {
    Math.exp=Math.log=Math.sqrt=()=>{throw Error('No elementary native belongs to this graph.');};
    const first=deriveIV65(DEFAULT_IV65),second=deriveIV65(DEFAULT_IV65);
    expect(first.status).toBe('defined'); expect(second).toEqual(first);
    expect(now).not.toHaveBeenCalled();expect(date).not.toHaveBeenCalled();expect(random).not.toHaveBeenCalled();
    if(first.status==='defined') {expect(Object.keys(first)).toEqual(['status','outputs','steps','tensors','texts']);expect(Object.hasOwn(first,'natives')).toBe(false);expect(first.steps.length).toBeLessThanOrEqual(512);}
  } finally {[Math.exp,Math.log,Math.sqrt]=originals;vi.restoreAllMocks();}
});
it('preserves unknown reflection/observer identity and complete actual prior collector history — UNRUN', () => {
  for(const trap of ['getPrototypeOf','ownKeys','getOwnPropertyDescriptor']) {
    const marker={unknown:trap};try{deriveIV65(new Proxy({...DEFAULT_IV65},{[trap](){throw marker;}}));throw Error('Unknown reflection swallowed.');}catch(error){expect(error).toBe(marker);}
  }
  const trace=reliabilityTrace(),add=trace.add,marker=new Error('Actual observer failure');let calls=0;
  const observer={...trace,add(...args:Parameters<typeof add>){if(++calls===3)throw marker;add(...args);}};
  try{evaluateReliability(DEFAULT_IV65,observer,'Partial');throw Error('Unknown collector swallowed.');}catch(error){expect(error).toBe(marker);}
  expect(trace.steps).toHaveLength(2);
});
