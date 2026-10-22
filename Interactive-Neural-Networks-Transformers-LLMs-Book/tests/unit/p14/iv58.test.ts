// SOURCE ONLY — actual model computations, assertions and validation UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV58, deriveIV58 } from '../../../src/parts/p14/model/iv58';
import { defined } from '../p13/a_support';
const frameIds = [
  'setup', 'rubric_complement', 'rubric_score_A0', 'rubric_score_A1', 'rubric_score_B0', 'rubric_score_B1',
  'rubric_mean_A', 'rubric_mean_B', 'rubric_criterionMean_A0', 'rubric_criterionMean_A1', 'rubric_criterionMean_B0', 'rubric_criterionMean_B1',
  'rubric_rank_0', 'rubric_rank_1', 'rubric_rank_2', 'rubric_agreement',
  'rubric_pass_A0', 'rubric_pass_A1', 'rubric_pass_B0', 'rubric_pass_B1', 'rubric_pass_meanA', 'rubric_pass_meanB',
  'rubric_criterionDisagreement_A0', 'rubric_criterionDisagreement_A1', 'rubric_criterionDisagreement_B0', 'rubric_criterionDisagreement_B1',
  'rubric_aggregateDisagreement_A', 'rubric_aggregateDisagreement_B',
  'rubric_weightGradient_A0', 'rubric_weightGradient_A1', 'rubric_weightGradient_B0', 'rubric_weightGradient_B1',
  'rubric_weightGradient_meanA', 'rubric_weightGradient_meanB', 'finish',
];
const tensorIds = ['Raw', 'Complement', 'Products', 'Scores', 'Means', 'CriterionMeans', 'Ranks', 'Passes', 'CriterionDifference', 'CriterionDisagreement', 'AggregateDifference', 'AggregateDisagreement', 'WeightGradient'].map(s => `rubric_${s}`);
const cases = [{}, { w: .25 }, { w: .5 }, { w: 0 }, { w: 1 }, { w: -0, tau: -0 }, { w: Number.MIN_VALUE },
  { w: .125 + 3 * 2 ** -55 }, { w: .5 - 2 ** -54 }, { w: .3, tau: 1.2, scoreA00: 1, scoreB11: -0 },
  { tau: 2, scoreA00: 2, scoreA01: 2, scoreA10: 2, scoreA11: 2 }];
describe('IV58 complete saved operation evidence — SOURCE ONLY, UNRUN', () => {
  for (const [index, patch] of cases.entries()) it(`keeps complete immutable ordered evidence for case ${index}`, () => {
    const r = defined(deriveIV58({ ...DEFAULT_IV58, ...patch }));
    expect(Object.keys(r)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
    expect(Object.keys(r.outputs).slice(0, 4)).toEqual(['meanScoreA', 'meanScoreB', 'meanRank', 'annotatorAgreementCategory']);
    expect(Object.isFrozen(r)).toBe(true); expect(Object.isFrozen(r.steps)).toBe(true); expect(Object.isFrozen(r.tensors)).toBe(true);
    expect(r.steps.map(s => s.id)).toEqual(frameIds); expect(r.tensors.map(t => t.id)).toEqual(tensorIds);
    expect(r.steps).toHaveLength(35); expect(r.tensors).toHaveLength(13); expect(Object.keys(r.outputs)).toHaveLength(99); expect(Object.keys(r.texts)).toHaveLength(36);
    expect(r.outputs.finish_frames).toBe(35); expect(r.outputs.finish_tensorCount).toBe(13);
    expect(r.outputs.finish_nativeElementaryCalls).toBe(0); expect(r.outputs.finish_modelRuns).toBe(0); expect(r.outputs.finish_optimizerSteps).toBe(0);
    const aliases: string[] = [];
    for (const s of r.steps) {
      expect(Object.keys(s)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
      for (const text of [s.label, s.equation, s.explanation]) expect(text.length).toBeGreaterThan(0);
      for (const [key, value] of Object.entries(s.outputs)) { const alias = `${s.id}_${key}`; aliases.push(alias); expect(Object.is(r.outputs[alias], value)).toBe(true); }
      for (const value of [...Object.values(s.inputs), ...Object.values(s.outputs)]) expect(typeof value === 'number' && Number.isFinite(value)).toBe(true);
    }
    expect(new Set(aliases).size).toBe(95); expect(aliases).toHaveLength(95);
    expect(Object.keys(r.outputs)).toEqual(['meanScoreA', 'meanScoreB', 'meanRank', 'annotatorAgreementCategory', ...aliases]);
    expect(Object.is(r.outputs.meanScoreA, r.outputs.rubric_mean_A_mean)).toBe(true); expect(Object.is(r.outputs.meanScoreB, r.outputs.rubric_mean_B_mean)).toBe(true);
    expect(r.outputs.meanRank).toBe(r.outputs.rubric_rank_2_rank); expect(r.outputs.annotatorAgreementCategory).toBe(r.outputs.rubric_agreement_annotatorAgreementCategory);
    expect(r.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(56);
    for (const t of r.tensors) {
      expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']); expect(t.axes.length).toBe(t.shape.length);
      expect(t.values.length).toBe(t.shape.reduce((a, b) => a * b, 1)); expect(t.values.every(Number.isFinite)).toBe(true); expect(t.provenance.length).toBeGreaterThan(0);
      const integer = ['rubric_Ranks', 'rubric_Passes'].includes(t.id); expect(t.dtype).toBe(integer ? 'int32' : 'float64'); expect(t.precision).toBe(integer ? 0 : 8);
    }
    for (const id of ['rubric_Scores', 'rubric_Means']) for (const v of r.tensors.find(t => t.id === id)!.values as number[]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(2); }
  });
  it('keeps authored rubrics distinct from model observations, probabilities and guarantees', () => {
    const r = defined(deriveIV58(DEFAULT_IV58)); expect(r.texts.prompt).toBe('Suggest a short break');
    expect(r.texts.responseTexts).toEqual(['Stretch your arms for a moment', 'Look away from your screen for a moment']);
    expect(r.texts.contextPolicy).toContain('fictional'); expect(r.texts.limitsPolicy).toContain('alignment guarantee');
    expect(r.texts.thresholdPolicy).toContain('Equality passes'); expect(r.texts.gradientPolicy).toContain('not derivatives');
    expect(r.texts.rankResults).toEqual(['A', 'B', 'A']); expect(r.texts.agreementCategory).toBe('opposite strict orders');
    expect(r.texts.passResults).toEqual(['pass', 'pass', 'fail', 'pass', 'pass', 'fail']);
  });
  it('retains every raw negative-zero word in setup operands, copied outputs, aliases and raw tensor', () => {
    const raw = { scoreA00: -0, scoreA01: -0, scoreA10: -0, scoreA11: -0, scoreB00: -0, scoreB01: -0, scoreB10: -0, scoreB11: -0, w: -0, tau: -0 };
    const r = defined(deriveIV58(raw)), setup = r.steps[0];
    for (const key of Object.keys(raw)) { expect(Object.is(setup.inputs[key], -0)).toBe(true); expect(Object.is(setup.outputs[key], -0)).toBe(true); expect(Object.is(r.outputs[`setup_${key}`], -0)).toBe(true); }
    expect(r.tensors[0].values.every(value => Object.is(value, -0))).toBe(true);
  });
});
