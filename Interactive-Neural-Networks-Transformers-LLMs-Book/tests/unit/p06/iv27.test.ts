import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p06/iv27.json';
import { NumericalFault } from '../../../src/platform/numerics';
import { DEFAULT_IV27, deriveIV27 } from '../../../src/parts/p06/model/iv27';
import { OUTPUT_HEAD_DEFAULTS, headState, headTrace, projectHeads, splitHeads } from '../../../src/parts/p06/model/heads';
import { boundaries, defined, detachedTrace, exact, fullContract, rejected, values } from './support';

function fault(action: () => unknown, code: string) {
  try { action(); } catch (error) { expect(error).toBeInstanceOf(NumericalFault); expect((error as NumericalFault).code).toBe(code); return; }
  throw new Error(`Expected ${code}`);
}
describe('IV27 Fraction literals and inverse head maps — UNRUN', () => {
  test.each(fixture.cases)('$id', example => {
    const s = { ...DEFAULT_IV27, ...example.patch }, r = defined(deriveIV27, s); fullContract(r, s, 27);
    const literal = example as unknown as Record<string, number[]>;
    for (const id of ['QConcat', 'QHeads', 'KHeads', 'VHeads']) if (literal[id]) exact(values(r, id), literal[id]);
  });
  test('41 exact own fields, inactive scalars and detached snapshots', () => {
    expect(DEFAULT_IV27).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV27)).toHaveLength(41);
    boundaries(deriveIV27, DEFAULT_IV27); fixture.badPatches.forEach(p => rejected(deriveIV27, { ...DEFAULT_IV27, ...p }));
    detachedTrace(deriveIV27, DEFAULT_IV27, { B: 2, T: 1, H: 1, Dk: 2, Dv: 2 });
    fault(() => headState(OUTPUT_HEAD_DEFAULTS, 26 as 27), 'INVALID_INPUT');
    fault(() => headState(OUTPUT_HEAD_DEFAULTS, 30 as 27), 'INVALID_INPUT');
  });
  test('direct helper rejects feature mismatch and storage before inspecting values', () => {
    const hostile = [1, 2, 3, 4]; Object.defineProperty(hostile, 0, { get() { throw new Error('value traversal reached'); } });
    fault(() => splitHeads('Q', hostile, 0, 1, 2, 2, 3, headTrace()), 'INVALID_INPUT');
    fault(() => splitHeads('Q', hostile, 1, 1, 2, 2, 3, headTrace()), 'SHAPE_MISMATCH');
    fault(() => splitHeads('Q', hostile, 1, 2, 2, 2, 4, headTrace()), 'SHAPE_MISMATCH');
    const sparse = [1, 2, 3, 4]; delete sparse[3];
    Object.defineProperty(sparse, 0, { get() { throw new Error('sparse value traversal reached'); } });
    fault(() => splitHeads('Q', sparse, 1, 1, 2, 2, 4, headTrace()), 'SHAPE_MISMATCH');
    fault(() => splitHeads('Q', [1, NaN], 1, 1, 2, 1, 2, headTrace()), 'NONFINITE');
    for (const args of [[1.5, 1, 1, 1, 1], [1, 4, 1, 1, 1], [1, 1, 3, 1, 3], [1, 1, 1, 3, 3], [1, 1, 1, 1, 5]])
      fault(() => splitHeads('Q', [], args[0], args[1], args[2], args[3], args[4], headTrace()), 'INVALID_INPUT');
  });
  test('1..24 sentinels prove real permutation, copy isolation and source offsets', () => {
    const { joined, heads } = fixture.sentinels, input = [...joined], trace = headTrace();
    const actual = splitHeads('Q', input, 2, 3, 2, 2, 4, trace);
    exact(actual.split, joined); exact(actual.heads, heads); expect(actual.heads).not.toEqual(actual.split);
    expect(trace.steps[0].id).toBe('reshape_Q'); expect(trace.steps).toHaveLength(25);
    for (let n = 0; n < 24; n++) {
      const f = n%2, t = Math.floor(n/2)%3, h = Math.floor(n/6)%2, b = Math.floor(n/12), source = ((b*3+t)*2+h)*2+f;
      const step = trace.steps[n+1]; expect(step.inputs.sourceOffset).toBe(source); expect(step.inputs.destinationOffset).toBe(n);
      expect(step.outputs.value).toBe(joined[source]);
    }
    input[0] = -99; expect(actual.split[0]).toBe(1); expect(actual.heads[0]).toBe(1);
    actual.split[0] = -88; expect(actual.tensors[0].values[0]).toBe(1); expect(trace.steps[1].inputs.sourceValue).toBe(1);
  });
  test('all active head/width combinations and named parameter identity', () => {
    for (const H of [1, 2]) for (const Dk of [1, 2]) for (const Dv of [1, 2]) {
      const s = { ...DEFAULT_IV27, B: 2, H, Dk, Dv }, r = defined(deriveIV27, s); fullContract(r, s, 27);
      const trace = headTrace(), p = projectHeads(headState(s, 27), trace);
      expect(p.tensors).toHaveLength(13); expect(p.aliases).not.toHaveProperty('B'); expect(p).not.toHaveProperty('probabilities');
    }
    const a = defined(deriveIV27, DEFAULT_IV27), b = defined(deriveIV27, { ...DEFAULT_IV27, Dk: 2, Dv: 2 });
    for (const role of ['Q', 'K', 'V']) for (let h = 0; h < 2; h++) for (let t = 0; t < 3; t++)
      expect(values(b, `${role}Heads`)[(h*3+t)*2]).toBe(values(a, `${role}Heads`)[h*3+t]);
  });
  test('trace clones finite scalar records and rejects nonfinite intermediates', () => {
    const trace = headTrace(), inputs = { x: 1 }, outputs = { value: 2 };
    trace.add('copy', 'Copy', 'v=x', 'Saved scalar copy.', inputs, outputs); inputs.x = 3; outputs.value = 4;
    expect(trace.steps[0].inputs.x).toBe(1); expect(trace.steps[0].outputs.value).toBe(2); expect(trace.outputs.copy_value).toBe(2);
    fault(() => trace.add('bad', 'Bad', 'x', 'Bad input.', { x: Infinity }, {}), 'NONFINITE');
    fault(() => trace.add('bad', 'Bad', 'x', 'Bad output.', {}, { x: NaN }), 'NONFINITE');
  });
});
