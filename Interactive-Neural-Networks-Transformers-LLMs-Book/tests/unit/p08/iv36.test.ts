import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p08/iv36.json';
import { DEFAULT_IV36, deriveIV36 } from '../../../src/parts/p08/model/iv36';
import { positionState } from '../../../src/parts/p08/model/positions';
import { boundaries, defined, equalNumbers, oracleContract, schema, unavailable, values } from './support';

describe('IV36 independent complex/relative bilinear identity and norms — UNRUN', () => {
  it.each(fixture.cases)('$id all ordered records and tensors', example => {
    const state = {...DEFAULT_IV36,...example.patch}, r = defined(deriveIV36,state); schema(36,state,r); oracleContract(36,state,r);
    for (const id of ['RotatedQ','RotatedK','RelativeK'] as const) if (id in example) equalNumbers(values(r,id),(example as any)[id]);
    for (const key of ['dot','score','relativeDot'] as const) if (key in example) expect(r.outputs[key] === (example as any)[key]).toBe(true);
  });
  it('all12 fields, inactive coordinates and raw validation before even-width rejection', () => {
    expect(DEFAULT_IV36).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV36)).toHaveLength(12); boundaries(36,DEFAULT_IV36,deriveIV36);
    for (const patch of fixture.badPatches) unavailable(deriveIV36({...DEFAULT_IV36,...patch}),'INVALID_INPUT');
    unavailable(deriveIV36({...DEFAULT_IV36,D:3}),'SHAPE_MISMATCH'); unavailable(deriveIV36({...DEFAULT_IV36,D:3,k3:NaN}),'NONFINITE');
    unavailable(deriveIV36({...DEFAULT_IV36,D:2,q3:5}),'INVALID_INPUT'); unavailable(deriveIV36({...DEFAULT_IV36,D:2,k2:Infinity}),'NONFINITE');
    const a = defined(deriveIV36,{...DEFAULT_IV36,D:2}), b = defined(deriveIV36,{...DEFAULT_IV36,D:2,q3:-4,k2:4});
    expect(a.outputs).toEqual(b.outputs); expect(a.tensors).toEqual(b.tensors); expect(a.steps.slice(1)).toEqual(b.steps.slice(1));
    expect(() => positionState(DEFAULT_IV36,37 as 36)).toThrow();
  });
  it('D2/D4 matched first-pair rotations agree; additional pair and score divisors differ', () => {
    const a = defined(deriveIV36,{...DEFAULT_IV36,D:2}), b = defined(deriveIV36,DEFAULT_IV36);
    expect(values(a,'Frequencies')[0]).toBe(1); expect(values(b,'Frequencies')[0]).toBe(1);
    for (const id of ['RotatedQ','RotatedK','RelativeK']) expect(values(a,id)).toEqual(values(b,id).slice(0,2));
    expect(a.outputs.score === a.outputs.dot/Math.sqrt(2)).toBe(true); expect(b.outputs.score === b.outputs.dot/2).toBe(true);
    expect(a.outputs.score).not.toBe(b.outputs.score);
  });
  it('same position identity, common-shift authority, negative relative angle retained', () => {
    for (const patch of [{m:4,n:4},{m:3,n:5},{m:7,n:2}]) {
      const state = {...DEFAULT_IV36,...patch}, r = defined(deriveIV36,state); oracleContract(36,state,r);
      expect(values(r,'Angles')[state.D]).toBe(state.n-state.m);
    }
    const zero = defined(deriveIV36,{...DEFAULT_IV36,m:0,n:0}); expect(zero.outputs.dot).toBe(1); expect(zero.outputs.normQError === 0 && zero.outputs.normKError === 0).toBe(true);
  });
});
