import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p04/iv19.json';
import { DEFAULT_IV19, deriveIV19 } from '../../../src/parts/p04/model/iv19';
import { array, byId, contract, defined, detachedTrace, fields, realTanh, rejected, rounded, values } from './support';

describe('IV19 independent polynomial and real ordered state — authored, unexecuted', () => {
  test('exact ten-field default', () => {
    expect(DEFAULT_IV19).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV19)).toHaveLength(10);
  });
  test.each(fixture.cases)('$id: literal permutation, prefix and every state', example => {
    const state = { ...DEFAULT_IV19, ...example.patch }, r = defined(deriveIV19, state);
    contract(r); expect(Object.keys(r.outputs).slice(0, 4)).toEqual(['finalState', 'T', 'activation', 'order']);
    expect(values(r, 'sourceIds')).toEqual(example.ids); array(r, 'X', example.X); array(r, 'states', example.states);
    expect(values(r, 'sourceValues')).toEqual([state.x0, state.x1, state.x2]);
    expect(values(r, 'orderedValues')).toEqual(example.ids.map(id => state[`x${id}` as 'x0' | 'x1' | 'x2']));
    expect(byId(r, 'X').shape).toEqual([1, state.T, 1]); expect(byId(r, 'X').axes).toEqual(['B', 'T', 'D']);
    expect(byId(r, 'states').shape).toEqual([1, state.T + 1, 1]); expect(byId(r, 'states').axes).toEqual(['B', 'State', 'H']);
    for (const id of ['z', 'slopes']) { expect(byId(r, id).shape).toEqual([1, state.T, 1]); expect(byId(r, id).axes).toEqual(['B', 'T', 'H']); }
    expect(values(r, 'slopes')).toEqual(Array(state.T).fill(1));
    expect(r.steps).toHaveLength(state.T + 1); expect(r.steps.every(s => s.state === undefined)).toBe(true);
    values(r, 'states').forEach((h, t) => expect(r.outputs[`h${t}`]).toBe(h));
    expect(r.outputs).not.toHaveProperty(`h${state.T + 1}`);
    expect(r.outputs.finalState).toBe(values(r, 'states')[state.T]);
  });
  test('each forward step exposes complete products, old operands and explicit initialization', () => {
    const r = defined(deriveIV19, DEFAULT_IV19);
    expect(r.steps[0].outputs).toEqual({ source0: 0, source1: 1, source2: 2, T: 3, h0: 0 });
    const expected = [[1, 0, 0.5, 0, 0.5], [2, 0.5, 1, 0.25, 1.25], [-1, 1.25, -0.5, 0.625, 0.125]];
    expected.forEach(([x, previous, input, recurrent, h], i) => {
      const step = r.steps.find(s => s.id === `forward_${i + 1}`)!;
      expect(step.inputs).toEqual({ t: i + 1, sourceId: i, x, wx: 0.5, wh: 0.5, b: 0, previousState: previous, activation: 0 });
      expect(step.outputs).toEqual({ previousState: previous, inputProduct: input, recurrentProduct: recurrent, partialSum: h, z: h, state: h, slope: 1 });
    });
  });
  test('tanh follows the independent exp identity; no persistent carryover', () => {
    const state = { ...DEFAULT_IV19, activation: 1, h0: 0.25, b: -0.125 }, r = defined(deriveIV19, state);
    let h = state.h0;
    [1, 2, -1].forEach((x, i) => {
      h = realTanh(0.5 * x + 0.5 * h - 0.125).value;
      rounded(values(r, 'states')[i + 1], h);
      const stored = values(r, 'states')[i + 1]; expect(values(r, 'slopes')[i]).toBe(1 - stored * stored);
    });
    expect(deriveIV19(state)).toEqual(r); expect(state.h0).toBe(0.25);
    expect(values(defined(deriveIV19, DEFAULT_IV19), 'states')).toEqual([0, 0.5, 1.25, 0.125]);
  });
  test('validate all own fields, inactive slots, choices and finite bounds before selection', () => {
    fields(deriveIV19, DEFAULT_IV19, { x0: [-4, 4], x1: [-4, 4], x2: [-4, 4], wx: [-2, 2], wh: [-2, 2], b: [-2, 2], h0: [-2, 2], T: [1, 3], activation: [0, 1], order: [0, 5] }, ['T', 'activation', 'order']);
    fixture.badPatches.forEach(p => rejected(deriveIV19, { ...DEFAULT_IV19, ...p }));
    const hidden = { ...DEFAULT_IV19 }; Object.defineProperty(hidden, 'extra', { value: 1 }); rejected(deriveIV19, hidden);
    detachedTrace(deriveIV19, DEFAULT_IV19, { order: 5, T: 1, h0: 1 });
  });
});
