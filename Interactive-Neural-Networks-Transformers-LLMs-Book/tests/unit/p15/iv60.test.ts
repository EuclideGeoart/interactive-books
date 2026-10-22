// SOURCE ONLY — imports, models, native calls, processes and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV60, deriveIV60 } from '../../../src/parts/p15/model/iv60';
import { evaluateVariant, variantTrace } from '../../../src/parts/p15/model/variants';
import { ROOT, defined, python, tensor } from '../p13/a_support';
const authority = resolve(ROOT, 'oracle/p15/iv60_exact.py');
import { transport } from '../p13/float_support';
function capture(patch: Record<string, number> = {}) {
  const state = { ...DEFAULT_IV60, ...patch }, record = defined(deriveIV60(state));
  const report = JSON.parse(python([authority, '--verify', '-'], transport({ state, record })));
  expect(report).toEqual({ status: 'verified', chapter: 'IV-60', scope: 'complete-ordered-public-record',
    frames: record.steps.length, tensors: record.tensors.length, outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  return record; // Whole independent admission precedes every numerical assertion below.
}
const values = (r: ReturnType<typeof capture>, name: string) => tensor(r, 'variant_' + name).values;

describe('IV60 actual complete attention arithmetic and copies — SOURCE ONLY, UNRUN', () => {
  for (const [mode, frames, cells, outputKeys, leaves, tq, tk] of [
    [0, 51, 264, 225, 10, 3, 3], [1, 29, 161, 145, 4, 2, 2], [2, 39, 208, 180, 7, 2, 3],
  ] as const) it(`binds source-reviewed mode ${mode} counts, axes and every frame alias after admission`, () => {
    const r = capture({ mode });
    expect(r.steps.length).toBe(frames); expect(r.tensors.length).toBe(32);
    expect(r.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(cells);
    expect(Object.keys(r.outputs).length).toBe(outputKeys); expect(Object.keys(r.texts).length).toBe(27);
    expect(r.outputs.Tq).toBe(tq); expect(r.outputs.Tk).toBe(tk);
    expect(r.outputs.frames).toBe(frames); expect(r.outputs.tensorCount).toBe(32);
    expect(r.outputs.sqrtCalls).toBe(1); expect(r.outputs.nativeElementaryCalls).toBe(leaves);
    expect(r.outputs.expCalls).toBe(leaves - 1); expect(r.outputs.allowedPairs).toBe(leaves - 1);
    expect(tensor(r, 'variant_Allowed').dtype).toBe('bool'); expect(tensor(r, 'variant_Allowed').precision).toBe(0);
    expect(tensor(r, 'variant_Scores').shape).toEqual([1, 1, tq, tk]);
    expect(tensor(r, 'variant_Q').axes).toEqual(['B', 'H', 'Tq', 'Dk']);
    expect(tensor(r, 'variant_K').axes).toEqual(['B', 'H', 'Tk', 'Dk']);
    expect(tensor(r, 'variant_Output').shape).toEqual([1, 1, tq, 2]);
    expect(values(r, 'Q')).toEqual(mode === 0 ? [1, 0, 1, 1, 2, 1] : [1, 0, 1, 1]);
    expect(values(r, 'K')).toEqual(mode === 1 ? [1, 0, 0, 1] : [1, 0, 0, 1, 1, 1]);
    expect(values(r, 'V')).toEqual(mode === 1 ? [1, 1, 0, 1] : [1, 1, 0, 1, 1, 2]);
    for (const frame of r.steps) for (const [key, value] of Object.entries(frame.outputs))
      expect(Object.is(r.outputs[frame.id + '_' + key], value)).toBe(true);
    expect(Object.isFrozen(r)).toBe(true);
    for (const t of r.tensors) { expect(Object.isFrozen(t)).toBe(true); expect(Object.isFrozen(t.values)).toBe(true); }
  });
  it('matches the complete dyadic decoder and single-key/padded hand anchors', () => {
    const decoder = capture({ mode: 1 }); expect(values(decoder, 'Output')).toEqual([1, 1, .5, 1]);
    expect(values(decoder, 'Allowed')).toEqual([true, false, true, true]);
    expect(values(decoder, 'Probabilities')).toEqual([1, 0, .5, .5]);
    for (const mode of [0, 2]) {
      const one = capture({ mode, key0: 0, key1: 0, key2: 1 });
      expect(values(one, 'Output')).toEqual(mode === 0 ? [1, 2, 1, 2, 1, 2] : [1, 2, 1, 2]);
      expect(values(one, 'Probabilities')).toEqual(mode === 0 ? [0, 0, 1, 0, 0, 1, 0, 0, 1] : [0, 0, 1, 0, 0, 1]);
    }
    const padded = capture({ mode: 2, key1: 0 });
    expect(values(padded, 'Probabilities').slice(0, 3)).toEqual([.5, 0, .5]);
    expect(values(padded, 'Output').slice(0, 2)).toEqual([1, 1.5]);
  });
  it('retains causal output independence while computing changed forbidden scores', () => {
    const before = capture({ mode: 1 }), after = capture({ mode: 1, query10: 1 });
    expect(values(after, 'Output').slice(0, 2)).toEqual(values(before, 'Output').slice(0, 2));
    expect(values(before, 'Dots')[1]).toBe(0); expect(values(after, 'Dots')[1]).toBe(1);
    expect(values(after, 'Scores')[1] as number).toBeGreaterThan(0);
    expect(values(after, 'Allowed')[1]).toBe(false); expect(Object.is(values(after, 'Probabilities')[1], 0)).toBe(true);
    const row = after.steps.find(s => s.id === 'variant_row_0')!;
    expect(Object.hasOwn(row.outputs, 'shifted1')).toBe(false);
    expect((after.texts.nativeIds as string[]).includes('variant_exp_0_1')).toBe(false);
    const crossBefore = capture({ mode: 2 }), crossAfter = capture({ mode: 2, query10: 1 });
    expect(values(crossAfter, 'Output').slice(0, 2)).toEqual(values(crossBefore, 'Output').slice(0, 2));
  });
  it('uses distinct origins even where initial row numbers happen to coincide', () => {
    const original = capture({ mode: 2 }), edited = capture({ mode: 2, memory20: 2 });
    expect(values(edited, 'QuerySource')).toEqual(values(original, 'QuerySource'));
    expect(values(edited, 'Q')).toEqual(values(original, 'Q'));
    expect(values(edited, 'K')).not.toEqual(values(original, 'K')); expect(values(edited, 'V')).not.toEqual(values(original, 'V'));
    expect(values(edited, 'Output').slice(0, 2)).not.toEqual(values(original, 'Output').slice(0, 2));
    expect(values(original, 'Allowed')[2]).toBe(true); // Cross memory key2 is not future query2.
    const inactiveBefore = capture({ mode: 1 }), inactiveAfter = capture({ mode: 1, memory20: 2, key2: 0 });
    expect(values(inactiveAfter, 'Output')).toEqual(values(inactiveBefore, 'Output'));
    expect(values(inactiveAfter, 'Raw')).not.toEqual(values(inactiveBefore, 'Raw'));
    const encBefore = capture({ mode: 0 }), encAfter = capture({ mode: 0, query00: -3 });
    expect(values(encAfter, 'Q')).toEqual(values(encBefore, 'Q')); expect(values(encAfter, 'Output')).toEqual(values(encBefore, 'Output'));
    expect(values(encAfter, 'Raw')).not.toEqual(values(encBefore, 'Raw'));
  });
  it('preserves direct-sum signed zero, literal structural zeros and masked negative products', () => {
    const signed = capture({ q: -0, k: -0, v: -0 });
    for (const [name, gainOffsets, zeroOffsets] of [['WQ', [0, 2, 3], [1]], ['WK', [0, 3], [1, 2]], ['WV', [0, 1, 3], [2]]] as const) {
      for (const i of gainOffsets) expect(Object.is(values(signed, name)[i], -0)).toBe(true);
      for (const i of zeroOffsets) expect(Object.is(values(signed, name)[i], 0)).toBe(true);
    }
    const direct = capture({ query00: -0, query01: -0 });
    const frame = direct.steps.find(s => s.id === 'variant_project_Q_0_0')!;
    expect(Object.is(frame.outputs.product0, -0)).toBe(true); expect(Object.is(frame.outputs.product1, -0)).toBe(true);
    expect(Object.is(frame.outputs.value, -0)).toBe(true); expect(Object.is(values(direct, 'Q')[0], -0)).toBe(true);
    const masked = capture({ key1: 0, memory10: 0, memory11: -1 });
    const product = masked.steps.find(s => s.id === 'variant_weighted_0_1_1')!;
    expect(Object.is(product.inputs.probability, 0)).toBe(true); expect(product.inputs.value).toBe(-1);
    expect(Object.is(product.outputs.product, -0)).toBe(true);
    expect(Object.is(values(masked, 'WeightedProducts')[3], -0)).toBe(true);
    expect(Object.is(masked.outputs.variant_weighted_0_1_1_product, -0)).toBe(true);
  });
  it('retains Math.max positive-zero ties and signed native argument WORD copies', () => {
    const r = capture({ query00: -0, query01: -0, memory10: 0, memory11: -1 });
    const row = r.steps.find(s => s.id === 'variant_row_0')!;
    expect(Object.is(row.outputs.max, 0)).toBe(true);
    expect(Object.is(row.outputs.shifted0, -0)).toBe(true);
    expect(Object.is(row.outputs.shifted1, 0)).toBe(true);
    expect(Object.is(row.outputs.shifted2, -0)).toBe(true);
    const args = values(r, 'NativeArguments');
    expect(Object.is(args[2], -0)).toBe(true); expect(Object.is(args[4], 0)).toBe(true); expect(Object.is(args[6], -0)).toBe(true);
    expect(args[3]).toBe(1); expect(args[5]).toBe(1); expect(args[7]).toBe(1);
  });
  it('preserves the actual helper output alias and complete collector after independent helper admission', () => {
    const state = { ...DEFAULT_IV60 }, trace = variantTrace(), result = evaluateVariant(state, trace, 'alias');
    const selector = { helper: 'evaluateVariant', value: state, prefix: 'alias' };
    const record = { result, trace: { outputs: trace.outputs, steps: trace.steps } };
    const report = JSON.parse(python([authority, '--verify', '-'], transport({ state: selector, record })));
    expect(report).toEqual({ status: 'verified-helper', chapter: 'IV-60', scope: 'complete-ordered-public-helper', helper: 'evaluateVariant' });
    expect(result.output).toBe(result.tensors[29]); expect(Object.isFrozen(result.output)).toBe(true);
    expect(result.output.values).toEqual(result.tensors[29].values); expect(trace.steps.length).toBe(38);
  });
});
