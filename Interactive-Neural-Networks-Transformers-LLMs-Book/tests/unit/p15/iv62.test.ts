// SOURCE ONLY — all producer/native/authority calls and assertions UNRUN.
import { describe, expect, it, vi } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV62, deriveIV62 } from '../../../src/parts/p15/model/iv62';
import { ROOT, defined, python, tensor } from '../p13/a_support';
import { transport } from '../p13/float_support';
const authority = resolve(ROOT, 'oracle/p15/iv62_exact.py');
function capture(patch: Record<string, number> = {}) {
  const state = { ...DEFAULT_IV62, ...patch }, record = defined(deriveIV62(state));
  const report = JSON.parse(python([authority, '--verify', '-'], transport({ state, record })));
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-62', scope: 'complete-ordered-public-record',
    frames: record.steps.length, tensors: record.tensors.length,
    outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  return record; // Whole own-native/RN/WORD/copy admission FIRST, before any numeric claim.
}
const values = (record: ReturnType<typeof capture>, suffix: string) => tensor(record, 'moe_' + suffix).values as number[];
function sameWords(actual: number[], expected: number[]) {
  expect(actual.length).toBe(expected.length);
  actual.forEach((value, index) => expect(Object.is(value, expected[index]), `word ${index}`).toBe(true));
}

describe('IV62 actual router, real M3 experts, explicit admission and lost tokens — SOURCE ONLY, UNRUN', () => {
  for (const topK of [1, 2]) for (const capacity of [0, 1, 2, 3])
    it(`binds the complete actual variable expert inventory at K${topK}/C${capacity}`, () => {
      const record = capture({ topK, capacity }), accepted = values(record, 'Counts')[1];
      expect(record.steps.length).toBe(16 + 15 * topK + 11 * accepted);
      expect(record.tensors.length).toBe(36 + 10 * accepted);
      expect(record.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(247 + 21 * topK + 36 * accepted);
      expect(Object.keys(record.outputs).length).toBe(117 + 33 * topK + 35 * accepted);
      expect(Object.keys(record.texts).length).toBe(24);
      expect(record.outputs).toMatchObject({ topK, capacity, tokens: 3, experts: 3, hiddenWidth: 3,
        acceptedAssignments: accepted, expCalls: 9, sqrtCalls: 0, nativeElementaryCalls: 9,
        frames: record.steps.length, tensorCount: record.tensors.length });
      expect((record.texts.invocationPrefixes as string[]).length).toBe(accepted);
      expect(record.steps.at(-1)?.id).toBe('finish');
      for (const frame of record.steps) for (const [key, value] of Object.entries(frame.outputs))
        expect(Object.is(record.outputs[frame.id + '_' + key], value)).toBe(true);
      expect(Object.isFrozen(record)).toBe(true);
      for (const t of record.tensors) { expect(Object.isFrozen(t)).toBe(true); expect(Object.isFrozen(t.values)).toBe(true); }
    });
  it('exposes default computed logits, exact logit ties, pre-drop gates and first-come slots', () => {
    const r = capture();
    expect(values(r, 'Logits')).toEqual([1, 0, -1, 0, 1, -1, 1, 1, -2]);
    expect(values(r, 'Ranking')).toEqual([0, 1, 2, 1, 0, 2, 0, 1, 2]);
    expect(values(r, 'SelectedExperts')).toEqual([0, 1, 1, 0, 0, 1]);
    expect(values(r, 'Admitted')).toEqual([1, 1, 1, 1, 0, 0]);
    expect(values(r, 'Slots')).toEqual([0, 0, 1, 1, -1, -1]);
    expect(values(r, 'Loads')).toEqual([2, 2, 0]); expect(values(r, 'Counts')).toEqual([6, 4, 2, 1, 0]);
    expect(values(r, 'FullyLost')).toEqual([0, 0, 1]); expect(values(r, 'PartiallyDropped')).toEqual([0, 0, 0]);
    expect(values(r, 'Gates').slice(4)).toEqual([.5, .5]);
    expect(values(r, 'Y').slice(4)).toEqual([0, 0]);
    expect(tensor(r, 'moe_Y').shape).toEqual([1, 3, 2]); expect(tensor(r, 'moe_Y').axes).toEqual(['B', 'T', 'D']);
  });
  it('computes genuine width3 expert intermediates only for admitted assignments', () => {
    const r = capture(), prefixes = r.texts.invocationPrefixes as string[];
    expect(prefixes).toEqual(['moe_t0_r0_e0_s0', 'moe_t0_r1_e1_s0', 'moe_t1_r0_e1_s1', 'moe_t1_r1_e0_s1']);
    const expected = [[1, 0, 1], [1, 0, 1], [0, 1, 0], [0, 1, 0]];
    const outputs = [[2, 1], [-.5, -.5], [0, 2], [0, 1]];
    prefixes.forEach((prefix, index) => {
      expect(tensor(r, prefix + '_ffn_Hidden').values).toEqual(expected[index]);
      expect(tensor(r, prefix + '_ffn_F').values).toEqual(outputs[index]);
      const context = tensor(r, prefix + '_Context').values;
      expect(context.slice(5)).toEqual([0, 0]);
      expect(r.steps.filter(frame => frame.id.startsWith(prefix + '_ffn_hidden_')).length).toBe(3);
      expect(r.steps.filter(frame => frame.id.startsWith(prefix + '_ffn_relu_')).length).toBe(3);
      expect(r.steps.filter(frame => frame.id.startsWith(prefix + '_ffn_output_')).length).toBe(2);
    });
    expect(r.tensors.some(t => t.id.startsWith('moe_t2_'))).toBe(false);
    for (const suffix of ['ExpertW1', 'ExpertB1', 'ExpertW2', 'ExpertB2']) expect(tensor(r, 'moe_' + suffix).values.length).toBeGreaterThan(0);
  });
  it('keeps every full-router word when capacity changes, with no expert computation at capacity0', () => {
    const before = capture(), zero = capture({ capacity: 0 }), room = capture({ capacity: 3 });
    for (const suffix of ['Logits', 'Maxima', 'Shifted', 'Terms', 'Denominators', 'Probabilities', 'Gates', 'NativeArguments']) {
      sameWords(values(zero, suffix), values(before, suffix)); sameWords(values(room, suffix), values(before, suffix));
    }
    expect(zero.texts.invocationPrefixes).toEqual([]); expect(zero.tensors.some(t => t.id.startsWith('moe_t'))).toBe(false);
    expect(values(zero, 'Counts')).toEqual([6, 0, 6, 3, 0]); expect(values(zero, 'Loads')).toEqual([0, 0, 0]);
    expect(values(zero, 'FullyLost')).toEqual([1, 1, 1]); sameWords(values(zero, 'Y'), [0, 0, 0, 0, 0, 0]);
    expect(values(zero, 'Slots')).toEqual([-1, -1, -1, -1, -1, -1]);
    expect(values(room, 'Counts')).toEqual([6, 6, 0, 0, 0]); expect(values(room, 'Loads')).toEqual([3, 3, 0]);
    expect(values(room, 'Y').slice(4)).toEqual([0, 1.5]);
    for (const r of [before, zero, room]) {
      expect(values(r, 'NativeKinds')).toEqual(Array(9).fill(1));
      for (const t of r.tensors) expect(t.shape.every(d => d > 0)).toBe(true);
    }
  });
  it('has top1 gate exactly1, with expert capacity counted per assignment', () => {
    const one = capture({ topK: 1, capacity: 1 }), two = capture({ topK: 1, capacity: 2 });
    expect(values(one, 'Gates')).toEqual([1, 1, 1]); expect(values(two, 'Gates')).toEqual([1, 1, 1]);
    expect(values(one, 'Counts')).toEqual([3, 2, 1, 1, 0]); expect(values(one, 'Loads')).toEqual([1, 1, 0]);
    expect(values(one, 'Y')).toEqual([2, 1, 0, 2, 0, 0]); expect(values(two, 'Y')).toEqual([2, 1, 0, 2, 1, 1]);
    expect(values(two, 'Loads')).toEqual([2, 1, 0]);
  });
  it('executes expert2 and preserves a partially dropped token original gate without redistribution', () => {
    const r = capture({ r2: -1 });
    expect(values(r, 'SelectedExperts')).toEqual([0, 2, 1, 2, 2, 0]);
    expect(values(r, 'Admitted')).toEqual([1, 1, 1, 1, 0, 1]); expect(values(r, 'Slots')).toEqual([0, 0, 0, 1, -1, 1]);
    expect(values(r, 'Loads')).toEqual([2, 1, 2]); expect(values(r, 'Counts')).toEqual([6, 5, 1, 0, 1]);
    expect(values(r, 'FullyLost')).toEqual([0, 0, 0]); expect(values(r, 'PartiallyDropped')).toEqual([0, 0, 1]);
    expect(values(r, 'Y').slice(0, 4)).toEqual([1.25, 1.25, .75, .75]);
    expect(tensor(r, 'moe_t0_r1_e2_s0_ffn_F').values).toEqual([.5, 1.5]);
    expect(tensor(r, 'moe_t1_r1_e2_s1_ffn_F').values).toEqual([1.5, -.5]);
    const survivor = values(r, 'Gates')[5];
    expect(survivor).toBeGreaterThan(0); expect(survivor).toBeLessThan(1);
    sameWords(values(r, 'Y').slice(4), [survivor, survivor]);
    sameWords(values(r, 'KeptMass').slice(2), [survivor]);
    sameWords(values(r, 'LostMass').slice(2), [values(r, 'Gates')[4]]);
  });
  it('can increase a coordinate when dropping a negative contribution while kept mass decreases', () => {
    const two = capture({ r2: -1 }), one = capture({ r2: -1, capacity: 1 });
    expect(values(two, 'Y').slice(2, 4)).toEqual([.75, .75]);
    expect(values(one, 'Y').slice(2, 4)).toEqual([0, 1]);
    expect(values(two, 'KeptMass')[1]).toBe(1); expect(values(one, 'KeptMass')[1]).toBe(.5);
    expect(values(one, 'LostMass')[1]).toBe(.5); expect(values(one, 'Loads')).toEqual([1, 1, 1]);
    expect(values(one, 'Counts')).toEqual([6, 3, 3, 1, 1]);
    // The rejected E2 message had feature1 = (1/2)*(-1/2) = -1/4.
    expect(values(one, 'Y')[3]).toBeGreaterThan(values(two, 'Y')[3]);
  });
  it('does not equate zero output or zero expert gain with a lost token, and resets capacity per recomputation', () => {
    const room = capture({ capacity: 3 }), zero = capture({ capacity: 3, e0: 0, e1: 0, e2: 0 });
    expect(values(zero, 'FullyLost')).toEqual([0, 0, 0]); expect(values(zero, 'Counts')).toEqual([6, 6, 0, 0, 0]);
    expect((zero.texts.invocationPrefixes as string[]).length).toBe(6); sameWords(values(zero, 'Y'), [0, 0, 0, 0, 0, 0]);
    sameWords(values(zero, 'Gates'), values(room, 'Gates')); expect(values(zero, 'Loads')).toEqual(values(room, 'Loads'));
    expect(values(capture(), 'Loads')).toEqual([2, 2, 0]);
  });
  it('ranks computed logits even when actual exp rounding makes probabilities tie', () => {
    const original = Math.exp, exp = vi.spyOn(Math, 'exp').mockImplementation(argument =>
      Object.is(argument, -Number.MIN_VALUE) ? 1 : original(argument));
    try {
      const r = capture({ topK: 1, capacity: 3, r0: 0, r1: 0, r2: 0, b0: 0, b1: Number.MIN_VALUE, b2: -1 });
      expect(values(r, 'Logits').slice(0, 3)).toEqual([0, Number.MIN_VALUE, -1]);
      expect(Object.is(values(r, 'Probabilities')[0], values(r, 'Probabilities')[1])).toBe(true);
      expect(values(r, 'SelectedExperts')).toEqual([1, 1, 1]);
    } finally { exp.mockRestore(); }
  });
  it('separates exact-real Z<=3 from admitted native values, retaining logit ranking if term order reverses', () => {
    // Controlled CAP4 provider: synthetic acceptance witness, NOT an observed libm result.
    const original = Math.exp, exp = vi.spyOn(Math, 'exp').mockImplementation(argument =>
      Object.is(argument, -Number.MIN_VALUE) ? 1 + 2 ** -51 : original(argument));
    try {
      const r = capture({ topK: 1, capacity: 3, r0: 0, r1: 0, r2: 0, b0: 0, b1: Number.MIN_VALUE, b2: 0 });
      for (const z of values(r, 'Denominators')) { expect(z).toBe(3 + 2 ** -50); expect(z).toBeGreaterThan(3); expect(z).toBeLessThan(4); }
      expect(values(r, 'Probabilities')[0]).toBeGreaterThan(values(r, 'Probabilities')[1]);
      expect(values(r, 'SelectedExperts')).toEqual([1, 1, 1]); expect(values(r, 'Gates')).toEqual([1, 1, 1]);
    } finally { exp.mockRestore(); }
  });
});
