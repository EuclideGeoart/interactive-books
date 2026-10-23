// SOURCE ONLY — imports, models/native calls, authority processes and assertions UNRUN.
import { describe, expect, it, vi } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV61, deriveIV61 } from '../../../src/parts/p15/model/iv61';
import { evaluateGrouped, groupTrace } from '../../../src/parts/p15/model/grouped';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { ROOT, defined, python, tensor } from '../p13/a_support';
import { transport } from '../p13/float_support';
const authority = resolve(ROOT, 'oracle/p15/iv61_exact.py');
function capture(patch: Record<string, number> = {}) {
  const state = { ...DEFAULT_IV61, ...patch }, record = defined(deriveIV61(state));
  const report = JSON.parse(python([authority, '--verify', '-'], transport({ state, record })));
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-61', scope: 'complete-ordered-public-record',
    frames: record.steps.length, tensors: record.tensors.length, outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  return record; // Complete own-native/RN/copy admission precedes numerical claims.
}
const values = (r: ReturnType<typeof capture>, suffix: string) => tensor(r, 'grouped_' + suffix).values as number[];
function sameWords(actual: number[], expected: number[]) {
  expect(actual.length).toBe(expected.length);
  actual.forEach((value, i) => expect(Object.is(value, expected[i]), `word ${i}`).toBe(true));
}

describe('IV61 actual shared K/V, per-head computation and joined copies — SOURCE ONLY, UNRUN', () => {
  for (const [Hq, Hkv] of [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 1], [4, 2], [4, 4]])
    for (const key1 of [0, 1]) it(`binds complete ${Hq}/${Hkv}, key1=${key1} storage and source inventories`, () => {
      const r = capture({ Hq, Hkv, key1 }), allowed = Hq * (2 + key1);
      expect(r.steps.length).toBe(23 * Hq + 8 * Hkv + 3); expect(r.tensors.length).toBe(28);
      expect(r.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(78 + 77 * Hq + 40 * Hkv + 7 * allowed);
      expect(Object.keys(r.outputs).length).toBe(35 + (67 + key1) * Hq + 32 * Hkv);
      expect(Object.keys(r.texts).length).toBe(20); expect(r.outputs.nativeElementaryCalls).toBe(1 + allowed);
      expect(r.outputs.expCalls).toBe(allowed); expect(r.outputs.sqrtCalls).toBe(1);
      expect(tensor(r, 'grouped_Q').shape).toEqual([1, Hq, 2, 2]);
      expect(tensor(r, 'grouped_Q').axes).toEqual(['B', 'Hq', 'Tq', 'Dk']);
      expect(tensor(r, 'grouped_KCache').shape).toEqual([1, Hkv, 2, 2]);
      expect(tensor(r, 'grouped_KCache').axes).toEqual(['B', 'Hkv', 'Tk', 'Dk']);
      expect(tensor(r, 'grouped_VCache').axes).toEqual(['B', 'Hkv', 'Tk', 'Dv']);
      expect(values(r, 'KCache').length).toBe(4 * Hkv); expect(values(r, 'VCache').length).toBe(4 * Hkv);
      expect(tensor(r, 'grouped_Scores').axes).toEqual(['B', 'Hq', 'Tq', 'Tk']);
      expect(tensor(r, 'grouped_Joined').shape).toEqual([1, 2, Hq * 2]);
      for (const name of ['WQBank', 'WKBank', 'WVBank']) expect(tensor(r, 'grouped_' + name).shape).toEqual([4, 2, 2]);
      expect(tensor(r, 'grouped_Allowed').dtype).toBe('int32'); expect(tensor(r, 'grouped_Allowed').precision).toBe(0);
      expect(values(r, 'HeadToGroup')).toEqual(Array.from({ length: Hq }, (_, h) => Math.floor(h / (Hq / Hkv))));
      const heads = values(r, 'HeadOutputs'), joined = values(r, 'Joined');
      for (let i = 0; i < 2; i++) for (let h = 0; h < Hq; h++) for (let d = 0; d < 2; d++)
        expect(Object.is(joined[(i * Hq + h) * 2 + d], heads[(h * 2 + i) * 2 + d])).toBe(true);
      for (const frame of r.steps) for (const [key, value] of Object.entries(frame.outputs))
        expect(Object.is(r.outputs[frame.id + '_' + key], value)).toBe(true);
      expect(Object.isFrozen(r)).toBe(true); r.tensors.forEach(t => { expect(Object.isFrozen(t)).toBe(true); expect(Object.isFrozen(t.values)).toBe(true); });
    });
  it('computes the disclosed basis projections and all raw dots, including forbidden cells', () => {
    const r = capture();
    expect(values(r, 'Q')).toEqual([1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, -1, 1, -1]);
    expect(values(r, 'KCache')).toEqual([1, 0, 0, 1, 1, 1, 1, -1]);
    expect(values(r, 'VCache')).toEqual([1, 0, 0, 1, 2, 0, 0, 2]);
    expect(values(r, 'HeadToGroup')).toEqual([0, 0, 1, 1]);
    expect(values(r, 'ScoreEvidence').filter((_, i) => i % 3 === 2)).toEqual([1, 0, 1, 0, 0, 1, 0, 1, 2, 0, 2, 0, 0, 2, 0, 2]);
    expect(values(r, 'Allowed')).toEqual([1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1]);
    expect(values(r, 'Joined').slice(0, 8)).toEqual([1, 0, 1, 0, 2, 0, 2, 0]);
    const evidence = values(r, 'QProjection');
    for (let n = 0; n < evidence.length; n += 4) {
      expect(Object.is(evidence[n + 2], evidence[n + 3])).toBe(true); // Unit post-gain only.
    }
  });
  it('distinguishes GQA mapping from modulo using intermediate heads, not just endpoints', () => {
    const gqa = capture(), mha = capture({ Hkv: 4 }), mqa = capture({ Hkv: 1 });
    expect(values(gqa, 'HeadToGroup')).toEqual([0, 0, 1, 1]);
    expect(values(gqa, 'Joined')[2]).toBe(1); expect(values(mha, 'Joined')[2]).toBe(2);
    expect(values(gqa, 'HeadOutputs')[6]).toBeLessThan(1); expect(values(mha, 'HeadOutputs')[6]).toBeGreaterThan(1);
    expect(values(mqa, 'Joined').slice(0, 8)).toEqual([1, 0, 1, 0, 1, 0, 1, 0]);
    expect(values(mha, 'Joined').slice(0, 8)).toEqual([1, 0, 2, 0, 1, 2, -1, 1]);
    expect(values(mqa, 'HeadOutputs').slice(10, 12)).toEqual([.5, .5]);
  });
  it('uses one group cache for every mapped head while retaining separate query effects', () => {
    const before = capture(), query = capture({ q1: 0 }), key = capture({ k0: 0 }), value = capture({ v0: 0 });
    sameWords(values(query, 'KCache'), values(before, 'KCache')); sameWords(values(query, 'VCache'), values(before, 'VCache'));
    expect(values(query, 'Probabilities').slice(6, 8)).toEqual([.5, .5]);
    for (const h of [0, 2, 3]) sameWords(values(query, 'HeadOutputs').slice(h * 4, h * 4 + 4), values(before, 'HeadOutputs').slice(h * 4, h * 4 + 4));
    expect(values(key, 'Probabilities').slice(2, 4)).toEqual([.5, .5]); expect(values(key, 'Probabilities').slice(6, 8)).toEqual([.5, .5]);
    sameWords(values(key, 'HeadOutputs').slice(8), values(before, 'HeadOutputs').slice(8));
    sameWords(values(value, 'Probabilities'), values(before, 'Probabilities')); expect(values(value, 'HeadOutputs').slice(0, 8)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });
  it('keeps padding out of probabilities without skipping raw scores or removing queries', () => {
    const before = capture(), after = capture({ key1: 0 });
    sameWords(values(after, 'Scores'), values(before, 'Scores')); sameWords(values(after, 'ScoreEvidence'), values(before, 'ScoreEvidence'));
    expect(values(after, 'Probabilities')).toEqual([1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]);
    expect(values(after, 'Joined')).toEqual([1, 0, 1, 0, 2, 0, 2, 0, 1, 0, 1, 0, 2, 0, 2, 0]);
    expect(after.outputs.nativeElementaryCalls).toBe(9);
    expect((after.texts.nativeIds as string[]).some(id => id.endsWith('_1'))).toBe(false);
  });
  it('changes only analytical payload evidence when the assumed scalar byte width changes', () => {
    const records = [2, 4, 8].map(elementBytes => capture({ elementBytes }));
    expect(records.map(r => r.outputs.logicalBytes)).toEqual([32, 64, 128]);
    for (const r of records) expect(values(r, 'CacheCounts').slice(0, 3)).toEqual([8, 8, 16]);
    for (const r of records.slice(1)) for (const t of records[0].tensors)
      if (!t.id.endsWith('_Raw') && !t.id.endsWith('_CacheCounts')) sameWords(tensor(r, t.id).values as number[], t.values as number[]);
    const a = capture({ Hq: 1, Hkv: 1 }), b = capture({ Hq: 1, Hkv: 1, q3: -.25, k3: -.5, v3: -.75 });
    sameWords(values(a, 'Joined'), values(b, 'Joined')); expect(values(a, 'Raw')).not.toEqual(values(b, 'Raw'));
    expect(capture({ Hq: 3, Hkv: 3 }).outputs.logicalBytes).toBe(48);
  });
  it('preserves direct-dot -0, positive-zero max ties and every masked signed product', () => {
    const direct = capture({ q0: -0 });
    for (const x of values(direct, 'Q').slice(0, 4)) expect(Object.is(x, -0)).toBe(true);
    for (const x of values(direct, 'ScoreEvidence').slice(0, 3)) expect(Object.is(x, -0)).toBe(true);
    expect(Object.is(values(direct, 'Scores')[0], -0)).toBe(true);
    const mixed = capture({ q2: -0 }), row = mixed.steps.find(s => s.id === 'grouped_row_2_1')!;
    expect(Object.is(row.outputs.max, 0)).toBe(true); expect(Object.is(row.outputs.shifted0, -0)).toBe(true); expect(Object.is(row.outputs.shifted1, 0)).toBe(true);
    for (const [id, sign] of [['grouped_exp_2_1_0', -0], ['grouped_exp_2_1_1', 0]] as const) {
      const n = (mixed.texts.nativeIds as string[]).indexOf(id); expect(n).toBeGreaterThanOrEqual(0);
      expect(Object.is(values(mixed, 'NativeArguments')[2 * n], sign)).toBe(true); expect(values(mixed, 'NativeArguments')[2 * n + 1]).toBe(1);
    }
    const masked = capture({ Hkv: 4 }); expect(Object.is(values(masked, 'WeightedProducts')[19], -0)).toBe(true);
  });
  it('separates the exact-real denominator ceiling from the admitted native-word budget', () => {
    // A controlled provider exercises the allowed budget; this is not a libm observation.
    const original = Math.exp;
    const exp = vi.spyOn(Math, 'exp').mockImplementation(argument =>
      Object.is(argument, -Number.MIN_VALUE) ? 1 + 2 ** -51 : original(argument));
    try {
      const record = capture({ q1: Number.MIN_VALUE });
      const row = record.steps.find(step => step.id === 'grouped_row_1_1')!;
      expect(Object.is(row.outputs.shifted0, -Number.MIN_VALUE)).toBe(true);
      expect(row.outputs.term0).toBe(1 + 2 ** -51); expect(row.outputs.term1).toBe(1);
      expect(row.outputs.denominator).toBe(2 + 2 ** -51); expect(row.outputs.denominator).toBeGreaterThan(2);
      expect(row.outputs.denominator).toBeLessThan(3);
      for (const p of [row.outputs.probability0, row.outputs.probability1]) { expect(p).toBeGreaterThan(0); expect(p).toBeLessThanOrEqual(1); }
    } finally { exp.mockRestore(); }
  });
  it('retains the actual helper output alias after complete helper and collector admission', () => {
    const state = { ...DEFAULT_IV61 }, trace = groupTrace(), result = evaluateGrouped(state, trace, 'alias');
    const selector = { helper: 'evaluateGrouped', value: state, prefix: 'alias' }, record = { result, trace: { outputs: trace.outputs, steps: trace.steps } };
    const report = JSON.parse(python([authority, '--verify', '-'], transport({ state: selector, record })));
    expect(report).toEqual({ status: 'verified-helper', chapter: 'IV-61', scope: 'complete-ordered-public-helper', helper: 'evaluateGrouped' });
    expect(groupTrace).toBe(decoderTrace); expect(result.output).toBe(result.tensors[24]); expect(Object.isFrozen(result.output)).toBe(true);
    expect(trace.steps.length).toBe(110); sameWords(result.output.values as number[], result.tensors[24].values as number[]);
  });
});
