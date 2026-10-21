import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p07/iv30.json';
import { tensor, type TensorRecord } from '../../../src/platform/numerics';
import { DEFAULT_IV30, deriveIV30 } from '../../../src/parts/p07/model/iv30';
import { componentState, componentTrace, sameShapeAdd } from '../../../src/parts/p07/model/components';
import { boundaries, defined, detachedTrace, exact, expanded, fault, fullContract, rejected, values } from './a_support';

describe('IV30 independent Fraction literals, signed probe and strict component contracts — UNRUN', () => {
  test.each(fixture.cases)('$id', example => {
    const s = { ...DEFAULT_IV30, ...example.patch }, r = defined(deriveIV30, s); fullContract(r, s, 30);
    expect(r.outputs.L === example.L).toBe(true);
    const literal = example as unknown as Record<string, number[]>;
    for (const id of ['F', 'Skip', 'Y', 'dXBranch', 'dXSkip', 'dX', 'dW', 'db']) if (literal[id]) exact(values(r, id), literal[id]);
    const independent = expanded(s); expect(r.outputs.L === independent.L).toBe(true);
    for (const id of ['dX', 'dW', 'db'] as const) exact(values(r, id), independent[id]);
  });
  test('all 33 own fields, bounded inactive slots, stage rejection and immutable saved trace', () => {
    expect(DEFAULT_IV30).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV30)).toHaveLength(33);
    boundaries(deriveIV30, DEFAULT_IV30); fixture.badPatches.forEach(p => rejected(deriveIV30, { ...DEFAULT_IV30, ...p }));
    detachedTrace(deriveIV30, DEFAULT_IV30, { B: 2, T: 1, residual: 0, x000: -2 });
    fault(() => componentState(DEFAULT_IV30, 29 as 30), 'INVALID_INPUT');
    fault(() => componentState(DEFAULT_IV30, 32 as 30), 'INVALID_INPUT');
  });
  test('all six B/T combinations preserve active prefix and no broadcasting', () => {
    for (const B of [1, 2]) for (const T of [1, 2, 3]) {
      const s = { ...DEFAULT_IV30, B, T }, a = defined(deriveIV30, s); fullContract(a, s, 30);
      const independent = expanded(s); expect(a.outputs.L === independent.L).toBe(true);
      for (const id of ['dX', 'dW', 'db'] as const) exact(values(a, id), independent[id]);
      const off = defined(deriveIV30, { ...s, residual: 0 }); fullContract(off, { ...s, residual: 0 }, 30);
      for (const id of ['F', 'dW', 'db']) exact(values(a, id), values(off, id));
      values(a, 'dX').forEach((value, n) => expect(value-values(off, 'dX')[n] === values(a, 'g')[n]).toBe(true));
      expect(a.steps).toHaveLength(1+14*B*T);
    }
    const s = { ...DEFAULT_IV30, T: 1 }, r = defined(deriveIV30, s);
    const inactive = defined(deriveIV30, { ...s, x121: -4, g121: 4 });
    expect(inactive.outputs).toEqual(r.outputs); expect(inactive.tensors).toEqual(r.tensors); expect(inactive.steps.slice(1)).toEqual(r.steps.slice(1));
    expect(inactive.steps[0].inputs).toEqual({ ...s, x121: -4, g121: 4 });
    expect(inactive.steps[0].inputs).not.toEqual(r.steps[0].inputs);
    rejected(deriveIV30, { ...s, x121: NaN }); rejected(deriveIV30, { ...s, g121: Infinity });
  });
  test('batch/token independence and true shared parameter sum, without mean reduction', () => {
    const s = { ...DEFAULT_IV30, B: 2 }, a = defined(deriveIV30, s), b = defined(deriveIV30, { ...s, x100: 3 });
    exact(values(a, 'Y').slice(0, 6), values(b, 'Y').slice(0, 6));
    exact(values(a, 'Y').slice(8), values(b, 'Y').slice(8));
    exact(values(a, 'dX'), values(b, 'dX')); exact(values(a, 'db'), values(b, 'db'));
    exact(values(b, 'dW').map((v, i) => v-values(a, 'dW')[i]), [2, 4, 0, 0]);
    const upstream = defined(deriveIV30, { ...s, g100: -1 });
    for (const id of ['X', 'F', 'Skip', 'Y']) exact(values(upstream, id), values(a, id));
    exact(values(upstream, 'dX').slice(0, 6), values(a, 'dX').slice(0, 6));
    exact(values(upstream, 'dW').map((v, i) => v-values(a, 'dW')[i]), [-2, 0, -2, 0]);
    exact(values(upstream, 'db').map((v, i) => v-values(a, 'db')[i]), [-2, 0]);
    for (const sign of [-1, 1]) {
      const r = defined(deriveIV30, { ...s, w00: sign, w01: 0, w10: 0, w11: sign });
      exact(values(r, 'dX'), values(r, 'g').map(g => (1+sign)*g));
    }
  });
  test('sameShapeAdd requires exact named shape and real dense finite float64 operands', () => {
    const a = tensor('a', [1, 2, 2], ['B', 'T', 'D'], [1, 2, 3, 4], 'test literal');
    const b = tensor('b', [1, 2, 2], ['B', 'T', 'D'], [-1, 2, -3, 4], 'test literal');
    const output = sameShapeAdd('sum', a, b); exact(output.values, [0, 4, 0, 8]);
    const different = tensor('different', [1, 1, 4], ['B', 'T', 'D'], [0, 0, 0, 0], 'same-size distinct shape');
    fault(() => sameShapeAdd('bad', a, different), 'SHAPE_MISMATCH');
    fault(() => sameShapeAdd('bad', a, { ...b, axes: ['B', 'Query', 'D'] }), 'SHAPE_MISMATCH');
    fault(() => sameShapeAdd('bad', a, { ...b, shape: [4], axes: ['D'] }), 'SHAPE_MISMATCH');
    const sparse = [1, 2, 3, 4]; delete sparse[2];
    for (const side of [0, 1]) {
      for (const dtype of ['int32', 'bool'] as const) {
        const wrong = { ...b, dtype }; fault(() => sameShapeAdd('bad', side ? a : wrong, side ? wrong : a), 'INVALID_INPUT');
      }
      for (const storage of [sparse, [1, 2, 3], new Float64Array(4)]) {
        const wrong = { ...b, values: storage } as TensorRecord; fault(() => sameShapeAdd('bad', side ? a : wrong, side ? wrong : a), 'SHAPE_MISMATCH');
      }
      for (const value of [NaN, Infinity, -Infinity, true, '1']) {
        const wrong = { ...b, values: [value, 2, 3, 4] } as TensorRecord; fault(() => sameShapeAdd('bad', side ? a : wrong, side ? wrong : a), 'NONFINITE');
      }
    }
    fault(() => sameShapeAdd('overflow', { ...a, values: [Number.MAX_VALUE, 0, 0, 0] }, { ...b, values: [Number.MAX_VALUE, 0, 0, 0] }), 'NONFINITE');
    a.shape[0] = 2; a.axes[0] = 'changed'; a.values[0] = 99; b.values[1] = 99;
    expect(output.shape).toEqual([1, 2, 2]); expect(output.axes).toEqual(['B', 'T', 'D']); exact(output.values, [0, 4, 0, 8]);
  });
  test('componentTrace detaches finite records, flattens every output and enforces 512 frames', () => {
    const trace = componentTrace(), inputs = { x: 1 }, outputs = { y: 2 };
    trace.add('first', 'label', 'equation', 'explanation', inputs, outputs); inputs.x = 3; outputs.y = 4;
    expect(trace.steps[0].inputs.x).toBe(1); expect(trace.steps[0].outputs.y).toBe(2); expect(trace.outputs).toEqual({ first_y: 2 });
    expect(trace.steps[0]).not.toHaveProperty('state');
    fault(() => trace.add('bad', 'label', 'equation', 'explanation', { x: NaN }, { y: 1 }), 'NONFINITE');
    fault(() => trace.add('bad', 'label', 'equation', 'explanation', { x: 1 }, { y: Infinity }), 'NONFINITE');
    for (let i = 1; i < 512; i++) trace.add(`frame${i}`, 'label', 'equation', 'explanation', { i }, { i });
    expect(trace.steps).toHaveLength(512);
    fault(() => trace.add('too-many', 'label', 'equation', 'explanation', {}, {}), 'UNSUPPORTED_SIZE');
  });
});
