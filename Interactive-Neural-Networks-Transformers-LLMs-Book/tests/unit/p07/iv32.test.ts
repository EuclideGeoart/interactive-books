import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p07/iv32.json';
import { DEFAULT_IV32, deriveIV32 } from '../../../src/parts/p07/model/iv32';
import { feedForward, FFN_DEFAULTS, FFN_PARAMETERS, ffnState } from '../../../src/parts/p07/model/ffn';
import { componentTrace } from '../../../src/parts/p07/model/components';
import { tensor, type TensorRecord } from '../../../src/platform/numerics';
import { boundaries, defined, detachedTrace, exact, expanded, fault, fullContract, values } from './b_support';

const cases: { id: string; patch: Partial<Record<string, number>>; Z?: number[]; Hidden?: number[]; F: number[] }[] = fixture.cases;
const badPatches: Partial<Record<string, number>>[] = fixture.badPatches;

describe('IV32 position-wise FFN independent fixtures and complete records — UNRUN', () => {
  it('preserves the exact signed31 state fields and17 shared parameters', () => {
    expect(DEFAULT_IV32).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV32)).toEqual(Object.keys(fixture.defaultState));
    expect(FFN_DEFAULTS).toEqual(DEFAULT_IV32); expect(Object.keys(FFN_PARAMETERS)).toEqual(Object.keys(fixture.defaultState).slice(14));
    expect(Object.isFrozen(FFN_PARAMETERS)).toBe(true); boundaries(deriveIV32, DEFAULT_IV32);
    expect(ffnState(DEFAULT_IV32)).toEqual(DEFAULT_IV32);
  });
  for (const c of cases) it(c.id, () => {
    const s: Record<string,number> = { ...DEFAULT_IV32, ...(c.patch as Record<string,number>) }, r = defined(deriveIV32, s); fullContract(r, s);
    for (const key of ['Z', 'Hidden', 'F'] as const) if (key in c) exact(values(r,key), (c as unknown as Record<string, number[]>)[key]);
    const truth: number[] = []; for (let b=0;b<s.B;b++) for(let t=0;t<s.T;t++) truth.push(...expanded(s,[s[`x${b}${t}0`],s[`x${b}${t}1`]]));
    exact(values(r,'F'),truth);
  });
  it('records hand products, immediate running sums and bias-last order', () => {
    const r = defined(deriveIV32, DEFAULT_IV32); expect(r.steps).toHaveLength(25); expect(r.tensors).toHaveLength(8);
    for (const d of [0,1]) {
      const out = r.steps.find(st => st.id === `ffn_output_0_0_${d}`)!.outputs;
      exact([out.product0,out.product1,out.product2], d === 0 ? fixture.firstOutput.products0 : fixture.firstOutput.products1);
      exact([out.running0,out.running1,out.running2], d === 0 ? fixture.firstOutput.running0 : fixture.firstOutput.running1);
    }
  });
  it('covers every B/T, prefix independence, token isolation and shared bias changes', () => {
    for(const B of [1,2]) for(const T of [1,2,3]) {
      const s: Record<string,number>={...DEFAULT_IV32,B,T},r=defined(deriveIV32,s); fullContract(r,s); expect(r.steps).toHaveLength(1+8*B*T);
      for(let b=0;b<B;b++) for(let t=0;t<T;t++) {
        const edit=defined(deriveIV32,{...s,[`x${b}${t}0`]:-3});
        for(let n=0;n<B*T;n++) if(n!==b*T+t) exact(values(edit,'F').slice(2*n,2*n+2),values(r,'F').slice(2*n,2*n+2));
      }
      const bias=defined(deriveIV32,{...s,fb20:.5}); exact(values(bias,'F'), values(r,'F').map((v,n)=>v+(n%2===0?.5:0)));
    }
    expect(defined(deriveIV32,{...DEFAULT_IV32,B:2}).steps).toHaveLength(49);
  });
  it('validates reusable helper shape/storage/all parameters but accepts derived rows beyond4', () => {
    const s: Record<string,number>={...DEFAULT_IV32,T:1},input=tensor('Derived',[1,1,2],['B','T','D'],[6,-.5],'Manual derived finite row');
    const result=feedForward(s,input,componentTrace(),'probe'); exact(result.output.values,[37/8,13/8]); expect(result.tensors).toHaveLength(7);
    const tr=componentTrace(); feedForward(s,input,tr,'probe'); expect(tr.steps[0].id).toBe('probe_hidden_0_0_0'); expect(tr.steps).toHaveLength(8);
    for(const bad of [ {...input,shape:[1,2,1]}, {...input,axes:['T','B','D']}, {...input,values:[6]}, {...input,values:Array(2)} ]) fault(()=>feedForward(s,bad,componentTrace()),'SHAPE_MISMATCH');
    for(const values of [[NaN,0],[Infinity,0]]) fault(()=>feedForward(s,{...input,values},componentTrace()),'NONFINITE');
    fault(()=>feedForward(s,{...input,dtype:'bool'} as TensorRecord,componentTrace()),'INVALID_INPUT');
    for(const key of Object.keys(FFN_PARAMETERS)) {
      fault(()=>feedForward({...s,[key]:NaN},input,componentTrace()),'NONFINITE'); const missing: Record<string,number>={...s}; delete missing[key]; fault(()=>feedForward(missing,input,componentTrace()),'NONFINITE');
    }
    for(const bad of [{B:1.5},{T:4}] as Record<string,number>[]) fault(()=>feedForward({...s,...bad},input,componentTrace()),'INVALID_INPUT');
    input.values[0]=0; exact(result.output.values,[37/8,13/8]);
  });
  it('owns detached trace records and rejects all hand invalid patches', () => {
    detachedTrace(deriveIV32,{...DEFAULT_IV32},{x000:1});
    for(const patch of badPatches) expect(deriveIV32({...DEFAULT_IV32,...(patch as Record<string,number>)}).status).toBe('unavailable');
  });
});
