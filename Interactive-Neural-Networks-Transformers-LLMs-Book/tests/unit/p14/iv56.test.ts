// SOURCE ONLY — all imports, complete model runs and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV56, deriveIV56 } from '../../../src/parts/p14/model/iv56';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';
function result(patch: TextState = {}): DefinedTextResult {
  const r = deriveIV56({ ...DEFAULT_IV56, ...patch }); if (r.status !== 'defined') throw Error(r.reason); return r;
}
const values = (r: DefinedTextResult, id: string) => r.tensors.find(t => t.id === id)!.values as number[];
const words = (actual: number[], expected: number[]) => { expect(actual.length).toBe(expected.length); for (let i = 0; i < actual.length; i++) expect(Object.is(actual[i], expected[i])).toBe(true); };
describe('IV56 actual base preparation and complete adapter experiments — SOURCE ONLY, UNRUN', () => {
  it('really prepares PRE2 from zero, copies its evaluated base and adapts through the actual first factor transition', () => {
    const r = result();
    expect(Object.keys(r.outputs).slice(0, 4)).toEqual(['adaptValidationLoss', 'adaptTrainLoss', 'adapterTrainableParameters', 'structuralRankBound']);
    words(values(r, 'pre_StageWeights'), [0, 0, 0, 0, 5 / 32, 0, 0, 5 / 32, 295 / 1024, 0, 0, 295 / 1024]);
    words(values(r, 'FrozenBase'), values(r, 'pre_stage_2_Weights'));
    words(values(r, 'adapt_InitialA'), [1, 0]); words(values(r, 'adapt_InitialB'), [0, 0]);
    words(values(r, 'adapt_StageA'), [1, 0, 1, 0]); words(values(r, 'adapt_StageB'), [0, 0, 3645 / 32768, -5 / 64]);
    expect(r.outputs.pretrainingTrainLoss).toBe(2657205 / 16777216);
    expect(r.outputs.adaptInitialTrainLoss).toBe(3967925 / 16777216);
    expect(r.outputs.adaptTrainLoss).toBe(6955772525 / 34359738368); expect(r.outputs.adaptValidationLoss).toBe(6955772525 / 68719476736);
    expect(r.outputs.preOptimizerBatches).toBe(2); expect(r.outputs.adapterOptimizerBatches).toBe(1);
    expect(r.outputs.stageCount).toBe(5); expect(r.outputs.forwardSampleEvaluations).toBe(40);
  });
  it('never proposes a base update during adapter training and retains every old base copy', () => {
    for (const rank of [1, 2]) for (const alpha of [1, 2]) for (const initialization of [0, 1]) {
      const r = result({ rank, alpha, initialization, updates: 3, eta: .1 }), base = values(r, 'FrozenBase');
      for (let s = 0; s <= 3; s++) words(values(r, `adapt_stage_${s}_Base`), base);
      expect(r.steps.filter(step => step.id.startsWith('adapt_update_')).every(step => !Object.keys(step.inputs).some(key => key.startsWith('base')))).toBe(true);
      expect(r.outputs.frozenBaseParameters).toBe(4); expect(r.outputs.fullFineTuneParameters).toBe(4);
      expect(r.outputs.adapterTrainableParameters).toBe(4 * rank); expect(r.outputs.storedBaseAndFactors).toBe(4 + 4 * rank);
      expect(r.outputs.structuralRankBound).toBe(rank); expect(r.outputs.scale).toBe(alpha / rank);
      expect(r.texts.rankPolicy).toContain('different exact algebraic rank');
    }
  });
  it('publishes both factor proposals from the same old stage and then re-evaluates them', () => {
    const r = result({ updates: 2 });
    words(values(r, 'adapt_stage_1_GradientA'), [-535669875 / 17179869184, 0]);
    words(values(r, 'adapt_stage_1_GradientB'), [-98415 / 524288, 135 / 1024]);
    words(values(r, 'adapt_stage_2_A'), [1 + 535669875 / 34359738368, 0]);
    words(values(r, 'adapt_stage_2_B'), [215055 / 1048576, -295 / 2048]);
    for (let s = 0; s < 2; s++) {
      const commit = r.steps.find(step => step.id === `adapt_update_${s + 1}_commit`)!;
      const A = values(r, `adapt_stage_${s}_A`), B = values(r, `adapt_stage_${s}_B`);
      for (let i = 0; i < 2; i++) {
        expect(Object.is(commit.inputs[`oldA${i}`], A[i])).toBe(true); expect(Object.is(commit.inputs[`oldB${i}`], B[i])).toBe(true);
        expect(Object.is(commit.outputs[`A${i}`], values(r, `adapt_stage_${s + 1}_A`)[i])).toBe(true);
        expect(Object.is(commit.outputs[`B${i}`], values(r, `adapt_stage_${s + 1}_B`)[i])).toBe(true);
      }
    }
  });
  it('evaluates a U0 diagnostic and performs no adapter transition', () => {
    const r = result({ updates: 0 });
    expect(r.outputs.preOptimizerBatches).toBe(2); expect(r.outputs.adapterOptimizerBatches).toBe(0);
    expect(r.outputs.stageCount).toBe(4); expect(r.outputs.forwardSampleEvaluations).toBe(32);
    expect(r.outputs.adaptTrainLoss).toBe(r.outputs.adaptInitialTrainLoss);
    expect(r.steps.some(step => step.id.startsWith('adapt_update_'))).toBe(false);
    expect(r.steps.find(step => step.id === 'adapt_stage_0_stats')!.outputs).toEqual({ trainHalfMSE: 3967925 / 16777216, validationHalfMSE: 3967925 / 33554432, diagnosticOnly: 1, hasNextUpdate: 0 });
  });
  it('retains all requested work at signed-zero eta and on the both-zero stalled branch', () => {
    for (const rank of [1, 2]) for (const eta of [0, -0]) {
      const r = result({ rank, updates: 3, eta });
      expect(Object.is(r.outputs.eta, eta)).toBe(true);
      expect(r.outputs.adapterOptimizerBatches).toBe(3); expect(r.outputs.factorCoordinateUpdates).toBe(12 * rank);
      expect(r.outputs.stageCount).toBe(7); expect(r.outputs.forwardSampleEvaluations).toBe(56);
      expect(r.outputs.factorGradientContractions).toBe(16 * rank);
      for (let s = 0; s <= 3; s++) expect(values(r, `adapt_stage_${s}_Weights`)).toEqual(values(r, 'adapt_stage_0_Weights'));
      const stalled = result({ rank, initialization: 1, updates: 3, eta });
      for (let s = 0; s <= 3; s++) {
        words(values(stalled, `adapt_stage_${s}_A`), Array(2 * rank).fill(0)); words(values(stalled, `adapt_stage_${s}_B`), Array(2 * rank).fill(0));
        expect(values(stalled, `adapt_stage_${s}_readout_MathematicalGradient`).some(value => value !== 0)).toBe(true);
        expect(stalled.steps.find(step => step.id === `adapt_stage_${s}_stats`)!.outputs.hasNextUpdate).toBe(Number(s < 3));
      }
      expect(stalled.outputs.adapterOptimizerBatches).toBe(3); expect(stalled.outputs.adaptTrainLoss).toBe(stalled.outputs.adaptInitialTrainLoss);
    }
  });
  it('preserves complete ordered frozen evidence and exactly one alias per saved output', () => {
    for (const state of [{ rank: 1, alpha: 1, initialization: 0, updates: 0 }, { rank: 2, alpha: 2, initialization: 0, updates: 3 }, { rank: 2, alpha: 1, initialization: 1, updates: 3 }]) {
      const r = result(state); expect(Object.isFrozen(r)).toBe(true); expect(Object.isFrozen(r.outputs)).toBe(true);
      expect(new Set(r.steps.map(step => step.id)).size).toBe(r.steps.length); expect(new Set(r.tensors.map(tensor => tensor.id)).size).toBe(r.tensors.length);
      for (const step of r.steps) {
        expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']); expect(Object.isFrozen(step.inputs)).toBe(true); expect(Object.isFrozen(step.outputs)).toBe(true);
        for (const [key, value] of Object.entries(step.outputs)) expect(Object.is(r.outputs[`${step.id}_${key}`], value)).toBe(true);
      }
      for (const tensor of r.tensors) {
        expect(Object.keys(tensor)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']); expect(Object.isFrozen(tensor.values)).toBe(true);
        expect(tensor.shape.reduce((a, b) => a * b, 1)).toBe(tensor.values.length); expect(tensor.axes.length).toBe(tensor.shape.length);
      }
    }
  });
});

// Counts are independently hand-derived from complete retained operation groups, not generated fixtures.
describe('IV56 complete current scale-output inventory — SOURCE ONLY, UNRUN', () => {
  for (const rank of [1, 2]) for (const alpha of [1, 2]) for (const initialization of [0, 1]) for (const updates of [0, 1, 2, 3]) it(`r${rank}/alpha${alpha}/init${initialization}/U${updates}`, () => {
    const r = result({ rank, alpha, initialization, updates });
    expect(r.steps).toHaveLength(122 + 4 * rank + updates * (29 + 8 * rank));
    expect(r.tensors).toHaveLength(68 + 24 * updates);
    expect(Object.keys(r.outputs)).toHaveLength(892 + 36 * rank + updates * (171 + 48 * rank));
    expect(Object.keys(r.texts)).toHaveLength(38);
    expect(Object.values(r.texts).filter(value => typeof value === 'string')).toHaveLength(20);
    expect(Object.values(r.texts).filter(Array.isArray)).toHaveLength(18);
    const aliases = r.steps.flatMap(step => Object.keys(step.outputs).map(key => `${step.id}_${key}`));
    expect(aliases).toHaveLength(816 + 36 * rank + updates * (171 + 48 * rank));
    expect(Object.keys(r.outputs).slice(76)).toEqual(aliases);
    expect(r.outputs.frames).toBe(r.steps.length); expect(r.outputs.tensorCount).toBe(r.tensors.length);
    expect(r.outputs.scaleDivisions).toBe(updates + 2);
    for (let stage = 0; stage <= updates; stage++) {
      const scale = r.steps.find(step => step.id === `adapt_stage_${stage}_materialize_0`)!;
      expect(Object.keys(scale.outputs)[0]).toBe('scale'); expect(Object.is(scale.outputs.scale, r.outputs.scale)).toBe(true);
      expect(Object.is(r.outputs[`${scale.id}_scale`], scale.outputs.scale)).toBe(true);
      for (let coordinate = 1; coordinate < 4; coordinate++) expect(Object.keys(r.steps.find(step => step.id === `adapt_stage_${stage}_materialize_${coordinate}`)!.outputs)).not.toContain('scale');
    }
    for (const tensor of r.tensors) {
      const mask = tensor.id.endsWith('_Mask');
      expect(tensor.dtype).toBe(mask ? 'int32' : 'float64'); expect(tensor.precision).toBe(mask ? 0 : 8);
      expect(tensor.shape.every(axis => axis > 0 && axis <= 9)).toBe(true); expect(tensor.values.length).toBeLessThanOrEqual(80);
    }
  });
});
