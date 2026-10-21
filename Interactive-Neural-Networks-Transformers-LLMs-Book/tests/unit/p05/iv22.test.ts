import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p05/iv22.json';
import { DEFAULT_IV22, deriveIV22 } from '../../../src/parts/p05/model/iv22';
import { boundaries, contract, defined, detachedTrace, exactValues, rejected, values } from './support';

describe('IV22 exact row-feature projection sources — UNRUN', () => {
  test.each(fixture.cases)('$id', example => {
    const state = { ...DEFAULT_IV22, ...example.patch } as Record<string, number>, r = defined(deriveIV22, state);
    contract(r, state, 22);
    for (const id of ['Q', 'K', 'V'] as const) exactValues(values(r, id), example[id]);
    expect(r.steps).toHaveLength(1 + state.B * state.T * (2 * state.Dk + state.Dv));
    expect(r.tensors.some(t => ['scores', 'allowed', 'probabilities'].includes(t.id))).toBe(false);
  });
  test('frozen defaults, every malformed/bounded/inactive own slot, detached result', () => {
    expect(DEFAULT_IV22).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV22)).toHaveLength(28);
    boundaries(deriveIV22, DEFAULT_IV22); fixture.badPatches.forEach(patch => rejected(deriveIV22, { ...DEFAULT_IV22, ...patch }));
    rejected(deriveIV22, { ...DEFAULT_IV22, D: 2 }); detachedTrace(deriveIV22, DEFAULT_IV22, { B: 2, T: 1, Dk: 1, Dv: 1, wq10: 2 });
  });
  test('inactive values cannot leak into active tensors/aliases; V never changes Q/K', () => {
    const state = { ...DEFAULT_IV22, B: 1, T: 1, Dk: 1, Dv: 1 }, a = defined(deriveIV22, state);
    const patch = { x121: -4, wq01: 3, wk11: -4, wv01: 2 }, b = defined(deriveIV22, { ...state, ...patch });
    expect(b).toEqual({ ...a, steps: a.steps.map((step, i) => i ? step : { ...step, inputs: { ...state, ...patch } }) });
    const v = defined(deriveIV22, { ...DEFAULT_IV22, wv00: 3, wv10: 2 }), base = defined(deriveIV22, DEFAULT_IV22);
    for (const id of ['Q', 'K']) expect(values(v, id)).toEqual(values(base, id)); exactValues(values(v, 'V'), [3, 0, 2, 1, 5, 1]);
  });
  test('nonidentity transpose trap and batch independence', () => {
    const s = { ...DEFAULT_IV22, B: 2, wq01: 2 }, r = defined(deriveIV22, s); exactValues(values(r, 'Q').slice(0, 2), [1, 2]);
    const edited = defined(deriveIV22, { ...s, x100: -4, x101: 3 });
    for (const id of ['Q', 'K', 'V']) expect(values(edited, id).slice(0, 6)).toEqual(values(r, id).slice(0, 6));
  });
});
