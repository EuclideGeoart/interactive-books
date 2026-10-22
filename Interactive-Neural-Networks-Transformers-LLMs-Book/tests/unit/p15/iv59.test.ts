// SOURCE ONLY — all numerical work, imports and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV59, deriveIV59 } from '../../../src/parts/p15/model/iv59';
import { defined } from '../p13/a_support';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
const tensor = (r: DefinedTextResult, id: string) => {
  const t = r.tensors.find(t => t.id === id); expect(t, id).toBeDefined(); return t!;
};
const words = (left: readonly unknown[], right: readonly unknown[]) => {
  expect(left.length).toBe(right.length);
  for (let i = 0; i < left.length; i++) expect(Object.is(left[i], right[i]), `cell ${i}`).toBe(true);
};
describe('IV59 real repeated-block graph and saved evidence — SOURCE ONLY, UNRUN', () => {
  it('contains the complete bounded graph and one alias per actual frame output', () => {
    const r = defined(deriveIV59(DEFAULT_IV59));
    expect(Object.keys(r)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
    expect(r.steps).toHaveLength(198); expect(r.tensors).toHaveLength(115);
    expect(r.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(640);
    expect(Object.keys(r.outputs)).toHaveLength(642); expect(Object.keys(r.texts)).toHaveLength(25);
    expect(Object.isFrozen(r)).toBe(true); expect(Object.isFrozen(r.steps)).toBe(true);
    expect(Object.isFrozen(r.tensors)).toBe(true); expect(Object.isFrozen(r.texts)).toBe(true);
    const summaries = ['nextTokenId', 'nextTokenProbability', 'blockCount', 'observedPositions', 'featureWidth', 'hiddenWidth', 'vocabularySize', 'sqrtCalls', 'expCalls', 'nativeElementaryCalls', 'frames', 'tensorCount'];
    expect(Object.keys(r.outputs).slice(0, 12)).toEqual(summaries);
    const aliases: string[] = [];
    for (const s of r.steps) {
      expect(Object.keys(s)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
      expect(Object.isFrozen(s)).toBe(true); expect(Object.isFrozen(s.inputs)).toBe(true); expect(Object.isFrozen(s.outputs)).toBe(true);
      for (const [key, value] of Object.entries(s.outputs)) {
        const alias = `${s.id}_${key}`; aliases.push(alias); expect(Object.is(r.outputs[alias], value)).toBe(true);
      }
    }
    expect(aliases).toHaveLength(630); expect(new Set(aliases).size).toBe(630);
    expect(Object.keys(r.outputs)).toEqual([...summaries, ...aliases]);
    expect(r.outputs.frames).toBe(198); expect(r.outputs.tensorCount).toBe(115);
    expect(r.outputs.sqrtCalls).toBe(10); expect(r.outputs.expCalls).toBe(12); expect(r.outputs.nativeElementaryCalls).toBe(22);
    expect(r.texts.nativeIds).toHaveLength(22); expect(r.texts.nativeKinds).toHaveLength(22);
    for (const t of r.tensors) {
      expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
      expect(Object.isFrozen(t.values)).toBe(true); expect(t.shape.length).toBe(t.axes.length);
      expect(t.values.length).toBe(t.shape.reduce((a, b) => a * b, 1));
    }
  });
  it('feeds actual distinct per-position block1 features to block2', () => {
    const r = defined(deriveIV59(DEFAULT_IV59));
    words(tensor(r, 'decoder_Embeddings').values, [1, 0, 1, 0]);
    words(tensor(r, 'decoder_Positions').values, [0, 0, 0, .5]);
    words(tensor(r, 'decoder_Features').values, [1, 0, 1, .5]);
    words(tensor(r, 'decoder_block1_Features').values, tensor(r, 'decoder_Features').values);
    words(tensor(r, 'decoder_block2_Features').values, tensor(r, 'decoder_block1_Output').values);
    expect(tensor(r, 'decoder_block2_Features').values).not.toEqual(tensor(r, 'decoder_Embeddings').values);
    for (const block of ['decoder_block1', 'decoder_block2']) {
      const hidden = tensor(r, `${block}_ffn_Hidden`);
      expect(hidden.shape).toEqual([1, 2, 3]);
      expect(hidden.values[2]).toBe(0); expect(hidden.values[5]).toBe(0);
      words(tensor(r, `${block}_attn_allowed`).values, [true, false, true, true]);
      const p = tensor(r, `${block}_attn_probabilities`).values; expect(p[0]).toBe(1); expect(Object.is(p[1], 0)).toBe(true);
    }
  });
  it('has exact dyadic zero-output-gain residuals without skipping either block', () => {
    const r = defined(deriveIV59({ ...DEFAULT_IV59, o1: 0, f1: 0, o2: 0, f2: 0 }));
    for (const id of ['decoder_block1_Output', 'decoder_block2_Output']) words(tensor(r, id).values, [1, 0, 1, .5]);
    words(tensor(r, 'decoder_Logits').values, [1, 0, 0, 1, .5, 0]);
    words(tensor(r, 'decoder_ArgmaxIds').values, [97, 97]);
    expect(r.outputs.nextTokenId).toBe(97); expect(r.outputs.nativeElementaryCalls).toBe(22);
    expect(r.steps.filter(s => s.id.startsWith('decoder_block1_'))).toHaveLength(82);
    expect(r.steps.filter(s => s.id.startsWith('decoder_block2_'))).toHaveLength(82);
    words(tensor(r, 'decoder_ClassShifted').values, [0, -1, -1, 0, -.5, -1]);
    const args = tensor(r, 'decoder_NativeArguments'); expect(args.shape).toEqual([22, 2]);
    const ids = r.texts.nativeIds as string[];
    expect(ids.slice(-6)).toEqual(['decoder_readout_exp_0_0', 'decoder_readout_exp_0_1', 'decoder_readout_exp_0_2', 'decoder_readout_exp_1_0', 'decoder_readout_exp_1_1', 'decoder_readout_exp_1_2']);
  });
  it('keeps the first observed row causal through BOTH blocks and the output head', () => {
    const a = defined(deriveIV59(DEFAULT_IV59)), b = defined(deriveIV59({ ...DEFAULT_IV59, token1: 98 }));
    for (const id of ['decoder_Features', 'decoder_block1_Output', 'decoder_block2_Output']) words(tensor(a, id).values.slice(0, 2), tensor(b, id).values.slice(0, 2));
    for (const id of ['decoder_Logits', 'decoder_Probabilities']) words(tensor(a, id).values.slice(0, 3), tensor(b, id).values.slice(0, 3));
    // A forbidden future score may change; it is not a causally consumed value.
    expect(tensor(a, 'decoder_block1_attn_raw').values).not.toEqual(tensor(b, 'decoder_block1_attn_raw').values);
  });
  it('separates layer parameters and final readout biases from earlier feature computations', () => {
    const a = defined(deriveIV59(DEFAULT_IV59));
    const b = defined(deriveIV59({ ...DEFAULT_IV59, q2: -1, k2: .25, o2: -1, f2: 1 }));
    for (const t of a.tensors.filter(t => t.id.startsWith('decoder_block1_'))) words(t.values, tensor(b, t.id).values);
    const c = defined(deriveIV59({ ...DEFAULT_IV59, biasEOS: 2 }));
    words(tensor(a, 'decoder_block2_Output').values, tensor(c, 'decoder_block2_Output').values);
    expect(tensor(a, 'decoder_Logits').values).not.toEqual(tensor(c, 'decoder_Logits').values);
  });
  it('retains every allowed raw negative-zero word in setup, aliases and Raw storage', () => {
    const raw = { ...DEFAULT_IV59 } as Record<string, number>;
    for (const key of Object.keys(raw).slice(2)) raw[key] = -0;
    const r = defined(deriveIV59(raw));
    for (const key of Object.keys(raw).slice(2)) {
      expect(Object.is(r.steps[0].inputs[key], -0)).toBe(true); expect(Object.is(r.steps[0].outputs[key], -0)).toBe(true);
      expect(Object.is(r.outputs[`setup_${key}`], -0)).toBe(true);
    }
    expect(tensor(r, 'decoder_Raw').values.slice(2).every(value => Object.is(value, -0))).toBe(true);
  });
});
