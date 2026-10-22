// SOURCE ONLY — actual model/native computations and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV57, deriveIV57 } from '../../../src/parts/p14/model/iv57';
import { defined } from '../p13/a_support';
const cases = [
  {}, { preferred: 1 }, { preferred: -0, beta: -0 }, { beta: Number.MIN_VALUE }, { beta: 0, policyA: -1 },
  { policyA: -1, policyB: -8, referenceA: -8, referenceB: -1, beta: 2 },
  { policyA: -8, policyB: -1, referenceA: -1, referenceB: -8, beta: 2 },
  { policyA: -2.1, policyB: -3.7, referenceA: -4.2, referenceB: -1.5, beta: .3, preferred: 1 },
];
describe('IV57 full actual saved operation evidence — SOURCE ONLY, UNRUN', () => {
  for (const [index, patch] of cases.entries()) it(`preserves complete bounded immutable evidence for case ${index}`, () => {
    const r = defined(deriveIV57({ ...DEFAULT_IV57, ...patch }));
    expect(Object.keys(r)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
    expect(Object.keys(r.outputs).slice(0, 4)).toEqual(['preferenceLoss', 'relativeMargin', 'pairwisePreferenceProbability', 'policyChosenGradient']);
    expect(Object.isFrozen(r)).toBe(true); expect(Object.isFrozen(r.steps)).toBe(true); expect(Object.isFrozen(r.tensors)).toBe(true);
    expect(r.steps).toHaveLength(18); expect(r.tensors).toHaveLength(11); expect(Object.keys(r.outputs)).toHaveLength(87); expect(Object.keys(r.texts)).toHaveLength(32);
    expect(r.outputs.finish_frames).toBe(18); expect(r.outputs.finish_tensorCount).toBe(11);
    expect(r.outputs.finish_exponentialCalls).toBe(5); expect(r.outputs.finish_log1pCalls).toBe(1); expect(r.outputs.setup_optimizerSteps).toBe(0);
    expect(new Set(r.steps.map(s => s.id)).size).toBe(r.steps.length);
    expect(new Set(r.tensors.map(t => t.id)).size).toBe(r.tensors.length);
    const aliases: string[] = [];
    for (const s of r.steps) {
      expect(Object.keys(s)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
      for (const text of [s.label, s.equation, s.explanation]) expect(text.length).toBeGreaterThan(0);
      for (const [key, value] of Object.entries(s.outputs)) {
        const alias = `${s.id}_${key}`; aliases.push(alias); expect(Object.hasOwn(r.outputs, alias)).toBe(true);
        expect(Object.is(r.outputs[alias], value)).toBe(true);
      }
      for (const v of [...Object.values(s.inputs), ...Object.values(s.outputs)]) expect(typeof v === 'number' && Number.isFinite(v)).toBe(true);
    }
    expect(new Set(aliases).size).toBe(aliases.length); expect(aliases).toHaveLength(83);
    expect(Object.keys(r.outputs)).toEqual(['preferenceLoss', 'relativeMargin', 'pairwisePreferenceProbability', 'policyChosenGradient', ...aliases]);
    expect(r.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(64);
    const mask = r.tensors.find(t => t.id === 'pair_Mask')!; expect(mask.dtype).toBe('int32'); expect(mask.precision).toBe(0);
    for (const t of r.tensors) {
      expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
      expect(t.axes.length).toBe(t.shape.length); expect(t.values.length).toBe(t.shape.reduce((a, b) => a * b, 1));
      expect(t.values.every(Number.isFinite)).toBe(true); expect(t.provenance.length).toBeGreaterThan(0);
    }
    expect(r.outputs.preferenceLoss).toBeGreaterThan(0);
    expect(Math.abs(r.outputs.relativeMargin)).toBeLessThanOrEqual(28);
  });
  it('does not turn a reference-relative pairwise score into a truth or safety declaration', () => {
    const r = defined(deriveIV57(DEFAULT_IV57)), text = Object.values(r.texts).flat().join(' ');
    expect(text.toLowerCase()).toContain('authored'); expect(text.toLowerCase()).toContain('truth'); expect(text.toLowerCase()).toContain('safety');
  });
});
