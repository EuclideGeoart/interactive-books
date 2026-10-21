import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p03/iv16.json';
import { DEFAULT_IV16, deriveIV16 } from '../../../src/parts/p03/model/iv16';
import { byId, contract, defined, detachedTrace, exact, fields, rejected } from './support';

describe('IV-16 literal independent gather assurance — authored, unexecuted', () => {
  test('exact fourteen own-field defaults', () => {
    expect(DEFAULT_IV16).toEqual(fixture.defaultState);
    expect(Object.keys(DEFAULT_IV16)).toHaveLength(14);
  });
  test.each(fixture.cases)('$id: literal selector sum, axis and trace evidence', example => {
    const state = { ...DEFAULT_IV16, ...example.patch }, result = defined(deriveIV16, state);
    contract(result);
    expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['B', 'T', 'D', 'lookupCount']);
    expect([result.outputs.B, result.outputs.T, result.outputs.D, result.outputs.lookupCount]).toEqual([state.B, state.T, 2, state.B * state.T]);
    const ids = byId(result, 'ids'), E = byId(result, 'E'), X = byId(result, 'X');
    expect(ids.dtype).toBe('int32'); expect(ids.shape).toEqual([state.B, state.T]); expect(ids.axes).toEqual(['B', 'T']);
    expect(ids.values).toEqual(example.ids);
    expect(E.shape).toEqual([3, 2]); expect(E.axes).toEqual(['Vocab', 'D']);
    expect(E.values).toEqual([state.e00, state.e01, state.e10, state.e11, state.e20, state.e21]);
    expect(X.shape).toEqual(example.shape); expect(X.axes).toEqual(['B', 'T', 'D']);
    expect(X.values).toHaveLength(example.X.length);
    example.X.forEach((value, index) => exact(X.values[index] as number, value));
    expect(result.steps).toHaveLength(state.B * state.T * 2);
    for (let b = 0; b < state.B; b++) for (let t = 0; t < state.T; t++) for (let d = 0; d < 2; d++) {
      const id = state[`i${b}${t}` as keyof typeof state];
      const step = result.steps.find(s => s.id === `gather_${b}_${t}_${d}`)!;
      expect(step.inputs).toEqual({ b, t, ID: id, row: id, feature: d, rowValue: state[`e${id}${d}` as keyof typeof state] });
      expect(step.outputs).toEqual({ [`x${b}${t}${d}`]: X.values[(b * state.T + t) * 2 + d] });
      expect(step.state).toBeUndefined();
    }
  });
  test('shared parameter selection has detached outputs, inputs and saved traces', () => {
    const state = { ...DEFAULT_IV16 }, original = defined(deriveIV16, state);
    const E = byId(original, 'E'), X = byId(original, 'X');
    X.values[0] = 99;
    expect(X.values[4]).toBe(1); expect(E.values[4]).toBe(1); expect(state.e20).toBe(1);
    E.values[4] = -99;
    expect(X.values[4]).toBe(1);
    expect(byId(defined(deriveIV16, state), 'X').values).toEqual([1, 1, 1, 0, 1, 1]);
    detachedTrace(deriveIV16, DEFAULT_IV16, { B: 2, T: 1, e20: -2 });
  });
  test('all active and inactive slots, bounds and own named fields reject without coercion', () => {
    const bounds = Object.fromEntries(Object.keys(DEFAULT_IV16).map(k => [k, k.startsWith('e') ? [-4, 4] : k === 'B' ? [1, 2] : k === 'T' ? [1, 3] : [0, 2]])) as Record<string, [number, number]>;
    fields(deriveIV16, DEFAULT_IV16, bounds, ['B', 'T', 'i00', 'i01', 'i02', 'i10', 'i11', 'i12']);
    for (const patch of fixture.badPatches) rejected(deriveIV16, { ...DEFAULT_IV16, ...patch });
    contract(defined(deriveIV16, { ...DEFAULT_IV16, B: 2, T: 3, e00: -4, e21: 4 }));
  });
});
