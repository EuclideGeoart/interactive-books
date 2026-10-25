import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p08/iv35.json';
import { DEFAULT_IV35, deriveIV35 } from '../../../src/parts/p08/model/iv35';
import { boundaries, defined, equalNumbers, oracleContract, schema, unavailable, values } from './support';

describe('IV35 independent literal gather and bounded Taylor authority — UNRUN', () => {
  it.each(fixture.cases)('$id all ordered records and tensors', example => {
    const state = {...DEFAULT_IV35,...example.patch}, r = defined(deriveIV35,state); schema(35,state,r); oracleContract(35,state,r);
    for (const id of ['PE','Y'] as const) if (id in example) equalNumbers(values(r,id),(example as any)[id]);
    if (example.firstY !== undefined) equalNumbers(values(r,"Y").slice(0,4),example.firstY);
  });
  it('all33 own fields, scheme boundaries and raw validation before unsupported lookup', () => {
    expect(DEFAULT_IV35).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV35)).toHaveLength(33); boundaries(35,DEFAULT_IV35,deriveIV35);
    for (const patch of fixture.badPatches) unavailable(deriveIV35({...DEFAULT_IV35,...patch}),'INVALID_INPUT');
    for (const patch of fixture.unsupportedPatches) unavailable(deriveIV35({...DEFAULT_IV35,...patch}),'UNSUPPORTED_SIZE');
    unavailable(deriveIV35({...DEFAULT_IV35,kind:0,p0:8,l33:NaN}),'NONFINITE');
    unavailable(deriveIV35({...DEFAULT_IV35,kind:0,p0:8,x23:5}),'INVALID_INPUT');
    const r = deriveIV35({...DEFAULT_IV35,kind:0,p0:8}); if (r.status === 'unavailable') expect(r.reason).toMatch(/0\.\.3/);
  });
  it('inactive table/base remain validated/stored; no inactive contribution to Y', () => {
    const sinusoidal = defined(deriveIV35,DEFAULT_IV35), tableEdit = defined(deriveIV35,{...DEFAULT_IV35,l33:-4});
    expect(values(sinusoidal,'Y')).toEqual(values(tableEdit,'Y')); expect(values(sinusoidal,'LearnedTable')).not.toEqual(values(tableEdit,'LearnedTable'));
    const learned = defined(deriveIV35,{...DEFAULT_IV35,kind:0}), baseEdit = defined(deriveIV35,{...DEFAULT_IV35,kind:0,base:1});
    expect(values(learned,'Y')).toEqual(values(baseEdit,'Y'));
    unavailable(deriveIV35({...DEFAULT_IV35,kind:0,base:0}),'INVALID_INPUT'); unavailable(deriveIV35({...DEFAULT_IV35,l33:Infinity}),'NONFINITE');
  });
  it('base1 repeated frequencies and exact zero-position sin/cos structures', () => {
    const r = defined(deriveIV35,{...DEFAULT_IV35,base:1,p0:1,p1:4,p2:8}), pe = values(r,'PE');
    for (let t=0;t<3;t++) expect(pe.slice(4*t,4*t+2)).toEqual(pe.slice(4*t+2,4*t+4));
    expect(values(defined(deriveIV35,DEFAULT_IV35),'PE').slice(0,4)).toEqual([0,1,0,1]);
  });
});
