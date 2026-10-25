// SOURCE ONLY — imports/assertions UNRUN under the FluxGeo resource hold.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV50, deriveIV50, iv50State } from '../../../src/parts/p12/model/iv50';
import { exercisesIV50, iv50Controls } from '../../../src/parts/p12/IV50Lab';
import type { DefinedTextResult, TextResult } from '../../../src/parts/p09/model/text';
import { appendCopies, exact, fullCopies, step, tensor, values } from './a_support';
const initial: Record<string,number> = { ...DEFAULT_IV50 };
function defined(state: Record<string, number> = initial): DefinedTextResult {
  const r = deriveIV50(state); expect(r.status).toBe('defined');
  if (r.status !== 'defined') throw new Error(r.reason); return r;
}
function fault(raw: unknown, code: string): TextResult {
  const r = deriveIV50(raw as Record<string, number>);
  expect(r.status).toBe('unavailable');
  if (r.status === 'unavailable') { expect(Object.keys(r)).toEqual(['status','code','reason']); expect(r.code).toBe(code); expect(r.reason.length).toBeGreaterThan(0); }
  return r;
}
describe('IV50 exact logical counts and actual guard work — SOURCE ONLY, UNRUN', () => {
  it('keeps exact large counts in small F64 records and an unchanged bounded real probe', () => {
    for (const patch of [{}, {B:4,L:64,Hkv:32,T:8192,Dk:256,Dv:256}] as Record<string,number>[]) {
      const r=defined({...initial,...patch});
      expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);
      expect(Object.keys(r.outputs).slice(0,4)).toEqual(['payloadBytes','nextPayloadBytes','bytesPerToken','reuseAccepted']);
      expect(r.steps).toHaveLength(177);expect(r.tensors).toHaveLength(138);
      const maximum=Object.keys(patch).length>0;
      expect(r.outputs).toMatchObject(maximum ? {payloadBytes:274877906944,nextPayloadBytes:274911461376,bytesPerToken:33554432,nextPayloadBits:2199291691008,cachedScoreCells:67117056,fullScoreCells:549890039808} : {payloadBytes:64,nextPayloadBytes:96,bytesPerToken:32,cachedScoreCells:3,fullScoreCells:9});
      for (const id of ['PlannerPayload','PlannerToken','PlannerWork']) {
        const t=tensor(r,id);expect(t.dtype).toBe('float64');expect(t.precision).toBe(0);expect(t.values.length).toBeLessThanOrEqual(8);
        for(const x of t.values){expect(typeof x).toBe('number');expect(Number.isSafeInteger(x)).toBe(true);}
      }
      for(const t of r.tensors){expect(Math.max(...t.shape)).toBeLessThanOrEqual(64);expect(t.values.length).toBeLessThanOrEqual(64);}
      expect(r.outputs).toMatchObject({probeN:2,probeClassCount:3,actualHarnessRows:3,actualHarnessScoreCells:7,appendQueryRows:1,appendFrames:57,cacheEntries:3});
      fullCopies(r,'prefill',2,3);
      // The old copy helper expects neural steps; retain the full record above.
      appendCopies({...r,steps:r.steps.filter(s=>s.id!=='probe_edit'&&s.id!=='probe_outcome')},2,3,'probe');
      exact(values(r,'prefill_CacheKeys'),values(r,'probe_BeforeKeys'));exact(values(r,'prefill_CacheValues'),values(r,'probe_BeforeValues'));
    }
  });
  it('handles T0 and all hypothetical bit widths without quantizing the real probe', () => {
    const baseline=defined();
    for (const bits of [8,16,32,64]) for(const T of [0,2]) {
      const r=defined({...initial,bits,T});
      expect(r.outputs).toMatchObject({payloadBytes:T===0?0:bits,bytesPerToken:bits/2,nextPayloadBytes:T===0?bits/2:bits*1.5,Tk:T+1,cachedScoreCells:T+1,fullScoreCells:(T+1)*(T+1)});
      exact(r.tensors.filter(t=>t.id.startsWith('prefill_')||t.id.startsWith('probe_')),baseline.tensors.filter(t=>t.id.startsWith('prefill_')||t.id.startsWith('probe_')));
    }
  });
  it('reports real model/prefix/position rejection without invented append evidence', () => {
    const defaultRecord=defined();
    for (const editKind of [1,2,3,4,5]) {
      const r=defined({...initial,editKind});
      expect(r.steps).toHaveLength(120);expect(r.tensors).toHaveLength(71);
      expect(r.outputs).toMatchObject({reuseAccepted:0,appendFrames:0,appendQueryRows:0,appendScoreCells:0,cacheEntries:2,actualHarnessRows:2,actualHarnessScoreCells:4});
      expect(r.texts.attemptStatus).toBe('rejected');expect(r.texts.failureCode).toBe(editKind===3?'INVALID_INPUT':'UNAVAILABLE');
      expect(r.texts.failureReason).toContain(editKind===2?'CACHE_PREFIX_MISMATCH':editKind===3?'CACHE_POSITION_MISMATCH':'CACHE_MODEL_MISMATCH');
      expect(r.steps.filter(s=>s.id.startsWith('probe_')&&!['probe_edit','probe_outcome'].includes(s.id))).toEqual([]);
      expect(r.tensors.some(t=>t.id.startsWith('probe_'))).toBe(false);
      for (const key of ['retainedExact','appendNextRow','appendNextID','appendNextProbability'])expect(Object.hasOwn(r.outputs,key)).toBe(false);
      exact(r.tensors.filter(t=>t.id.startsWith('prefill_')),defaultRecord.tensors.filter(t=>t.id.startsWith('prefill_')));
      exact(values(r,'prefill_CachePositions'),[0,1]);exact(values(r,'attempt_Positions'),editKind===3?[1,2]:[0,1]);
      exact(values(r,'ProbeExpectedIDs'),editKind===2?[98,97]:[97,98]);
    }
  });
  it('uses the actual RN model identity at asymmetric binade boundaries and subnormal edits', () => {
    for(const editKind of [1,4,5])for(const [delta,target,accept] of [[0,1,1],[-0,1,1],[Number.MIN_VALUE,1,1],[-Number.MIN_VALUE,1,1],[2**-53,1,1],[-(2**-54),1,1],[2**-52,1+2**-52,0],[-(2**-53),1-2**-53,0],[-1,0,0],[1,2,0]]){
      const r=defined({...initial,editKind,delta});exact(r.outputs.targetValue,target);expect(r.outputs.reuseAccepted).toBe(accept);expect(r.outputs.modelChanged).toBe(1-accept);expect(r.outputs.appendFrames).toBe(accept?57:0);
    }
    for(const editKind of [0,2,3])for(const delta of [-1,Number.MIN_VALUE,1])expect(defined({...initial,editKind,delta}).outputs.modelChanged).toBe(0);
  });
  it('validates every raw field and descriptor before any value read or calculation', () => {
    for(const key of Object.keys(initial)){
      const absent:Record<string,number>={...initial};delete absent[key];fault(absent,'INVALID_INPUT');
      for(const bad of [undefined,null,true,NaN,Infinity,-Infinity,'1',{},[]])fault({...initial,[key]:bad},'NONFINITE');
      let reads=0;const accessor={...initial};Object.defineProperty(accessor,key,{enumerable:true,get(){reads++;throw Error('getter invoked');}});fault(accessor,'INVALID_INPUT');expect(reads).toBe(0);
    }
    for(const bad of [null,[],new Date(),Object.create(initial),{...initial,extra:0},{...initial,[Symbol('extra')]:0}])fault(bad,'INVALID_INPUT');
    for(const [key,value] of [['B',0],['L',65],['Hkv',33],['T',8193],['Dk',1.5],['Dv',257],['bits',24],['editKind',.5],['delta',1.0000000000000002]] as const)fault({...initial,[key]:value},'INVALID_INPUT');
    exact(iv50State(Object.assign(Object.create(null),initial)),initial);exact(deriveIV50(Object.fromEntries(Object.entries(initial).reverse())),deriveIV50(initial));
    fault({...initial,editKind:0,delta:NaN},'NONFINITE');fault({...initial,B:NaN,extra:0},'INVALID_INPUT');
  });
  it('detaches and freezes the whole saved record while old inputs remain reusable', () => {
    const raw={...initial},r=defined(raw),saved=JSON.stringify(r);raw.T=0;deriveIV50(raw);expect(JSON.stringify(r)).toBe(saved);
    function frozen(v:unknown):void{if(v&&typeof v==='object'){expect(Object.isFrozen(v)).toBe(true);Object.values(v).forEach(frozen);}}frozen(r);
    expect(()=>{r.tensors[0].values[0]=-999;}).toThrow(TypeError);expect(defined().tensors[0].values).not.toBe(r.tensors[0].values);
    expect(step(r,'probe_outcome').outputs.appendFrames).toBe(57);
  });
});


it('IV50 actual five corrective questions bind live counts and accepted/rejected evidence — SOURCE ONLY, UNRUN',()=>{
  expect(iv50Controls.map(c=>c.key)).toEqual(Object.keys(initial));
  const ids=['iv50-live-payload','iv50-live-work','iv50-probe-evidence','iv50-live-invalidation','iv50-transfer-rounding'];
  for(const patch of [{},{T:0},{B:4,L:64,Hkv:32,T:8192,Dk:256,Dv:256},...[1,2,3,4,5].map(editKind=>({editKind})),{editKind:4,delta:2**-53}] as Record<string,number>[]){
    const r=defined({...initial,...patch}),q=exercisesIV50(r),o=r.outputs;
    expect(q.map(item=>item.id)).toEqual(ids);expect(q.map(item=>item.answer)).toEqual([0,1,2,0,1]);
    for(const question of q){expect(question.options).toHaveLength(3);expect(new Set(question.options).size).toBe(3);expect(question.explanation.length).toBeGreaterThan(80);expect(question.prompt).not.toContain('undefined');expect(question.explanation).not.toContain('undefined');}
    expect(q[0].options[0]).toBe(`Old payload=${o.payloadBytes} bytes; next payload=${o.nextPayloadBytes} bytes; one token adds ${o.bytesPerToken} bytes`);
    expect(q[1].options[1]).toBe(`Score cells=${o.cachedScoreCells} cached / ${o.fullScoreCells} full; paired K/V projected head rows=${o.cachedProjectedHeadRows} cached / ${o.fullProjectedHeadRows} full`);
    if(o.reuseAccepted){
      expect(q[2].options[2]).toBe('A real two-row prefill plus one real append: Q=[1,1,1,2], available K=[1,1,3,2], Logits=[1,3], class P=[3]');
      expect(q[2].explanation).toContain(`Actual append winner ID${o.appendNextID}, probability=${o.appendNextProbability}`);
    }else{
      expect(q[2].options[2]).toBe('The real two-row prefill K=[1,1,2,2] remains; rejected append adds zero neural frames and has no new Q, logits, class P or winner');
      expect(q[2].explanation).toContain(String(r.texts.failureReason));expect(q[3].options[0]).toBe(`The actual helper rejects with ${r.texts.failureCode}: ${r.texts.failureReason}`);
    }
    expect(q[4].options[1]).toBe('The target stays1 for delta in [-2^-54,+2^-53], including endpoints and +/-MIN_VALUE; +2^-52 and -2^-53 change it');
  }
});
