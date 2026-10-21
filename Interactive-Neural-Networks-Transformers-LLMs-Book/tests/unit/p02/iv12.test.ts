import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv12.json';
import { DEFAULT_IV12, deriveIV12 } from '../../../src/parts/p02/model/iv12';
import { byId, defined, exact, rational, recordContract, rejected } from '../p01/support';
import { detachedTrace } from './vector-test-support';
import { startingFields } from './optimizer-test-support';

describe('IV-12 independent expanded sample polynomials — authored, unexecuted', () => {
  test('starting defaults and declared authored data', () => {
    expect(DEFAULT_IV12).toEqual(fixture.defaultState);
    const result = defined(deriveIV12, DEFAULT_IV12);
    expect(byId(result, 'dataset').values).toEqual([1, 1, 2, 0]);
    expect(byId(result, 'dataset').shape).toEqual([2, 2]);
    expect(byId(result, 'dataset').axes).toEqual(['sample', 'x_and_y']);
  });
  test.each(fixture.cases)('$id: literal trajectory, selected loss and fresh all-data objective', example => {
    const state = { ...DEFAULT_IV12, ...example.patch };
    const result = defined(deriveIV12, state);
    recordContract(result);
    expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['finalW', 'finalLoss', 'initialLoss', 'totalLossChange']);
    const path = byId(result, 'path');
    expect(path.shape).toEqual([state.steps + 1, 3]);
    expect(path.axes).toEqual(['time', 'update_w_full_loss']);
    expect(path.values).toEqual(example.w.flatMap((w, index) => [index, rational(w), rational(example.loss[index])]));
    expect(byId(result, 'selectedSamples').values).toEqual(example.batches.flat());
    expect(byId(result, 'selectedSamples').shape).toEqual([state.steps, state.batchSize]);
    expect(byId(result, 'selectedSamples').axes).toEqual(['update', 'batch_slot']);
    expect(byId(result, 'sampleHistory').shape).toEqual([state.steps, 2, 5]);
    expect(byId(result, 'sampleHistory').axes).toEqual(['update', 'sample', 'selected_prediction_error_loss_gradient']);
    const rows = result.steps.filter(step => step.id.startsWith('update_'));
    expect(rows).toHaveLength(state.steps);
    rows.forEach((step, index) => {
      expect(step.id).toBe(`update_${index + 1}`);
      const o = step.outputs;
      exact(step.inputs.currentW, example.w[index]);
      exact(o.currentW, example.w[index]);
      exact(o.nextW, example.w[index + 1]);
      exact(o.fullLossBefore, example.loss[index]);
      exact(o.fullLossAfter, example.loss[index + 1]);
      exact(o.batchGradientSum, example.gradientSums[index]);
      exact(o.gradient, example.gradients[index]);
      exact(o.batchLoss, example.batchLoss[index]);
      expect(o.divisor).toBe(state.batchSize);
      expect(o.batchLossSum).toBe(state.batchSize * o.batchLoss);
      expect(o.delta).toBe(state.eta * o.gradient);
      expect(o.parameterChange === -o.delta).toBe(true);
      expect(o.lossChange).toBe(o.fullLossAfter - o.fullLossBefore);
      expect(o.sampleId0).toBe(example.batches[index][0]);
      if (state.batchSize === 2) expect(o.sampleId1).toBe(1);
      else expect(o).not.toHaveProperty('sampleId1');
      for (let sample = 0; sample < 2; sample++) {
        expect(o[`sample${sample}Selected`]).toBe(Number(example.batches[index].includes(sample)));
      }
    });
    exact(result.outputs.finalW, example.w.at(-1)!);
    exact(result.outputs.finalLoss, example.loss.at(-1)!);
    exact(result.outputs.initialLoss, example.loss[0]);
    expect(result.outputs.totalLossChange).toBe(result.outputs.finalLoss - result.outputs.initialLoss);
    expect(result.steps.every(step => step.state === undefined)).toBe(true);
  });
  test('raw sample gradients precede exactly one mean; selected loss differs from fresh total loss', () => {
    const full = defined(deriveIV12, DEFAULT_IV12);
    const [first, second] = full.steps.slice(1);
    expect([first.outputs.sample0Prediction, first.outputs.sample1Prediction]).toEqual([0, 0]);
    expect([first.outputs.sample0Error, first.outputs.sample1Error]).toEqual([-1, 0]);
    expect([first.outputs.sample0Gradient, first.outputs.sample1Gradient]).toEqual([-1, 0]);
    expect([second.outputs.sample0Prediction, second.outputs.sample1Prediction]).toEqual([1 / 8, 1 / 4]);
    expect([second.outputs.sample0Error, second.outputs.sample1Error]).toEqual([-7 / 8, 1 / 4]);
    expect([second.outputs.sample0Gradient, second.outputs.sample1Gradient]).toEqual([-7 / 8, 1 / 2]);
    const sgd = defined(deriveIV12, { ...DEFAULT_IV12, batchSize: 1 });
    exact(sgd.steps[1].outputs.batchLoss, '1/2');
    exact(sgd.steps[1].outputs.fullLossAfter, '13/64');
    exact(sgd.steps[2].outputs.batchLoss, '1/8');
    exact(sgd.steps[2].outputs.fullLossAfter, '1/4');
    expect(full.outputs.totalLossChange).not.toBe(full.outputs.lossChange);
  });
  test('no clamping of finite later parameters; optimum has positive irreducible loss', () => {
    const outer = defined(deriveIV12, { ...DEFAULT_IV12, w: 10, eta: 2, steps: 1 });
    exact(outer.outputs.finalW, '-39');
    const minimum = defined(deriveIV12, { ...DEFAULT_IV12, w: rational(fixture.minimum.w), eta: 0 });
    expect(minimum.outputs.finalLoss).toBeCloseTo(rational(fixture.minimum.loss), 14);
    const repeating = defined(deriveIV12, { ...DEFAULT_IV12, batchSize: 1, steps: 8 });
    expect(byId(repeating, 'selectedSamples').values).toEqual([0, 1, 0, 1, 0, 1, 0, 1]);
    const overshoot = defined(deriveIV12, { ...DEFAULT_IV12, eta: 1 });
    expect(overshoot.outputs.totalLossChange).toBeGreaterThan(0);
  });
  test('malformed own fields, strategy choices and integer counts', () => {
    startingFields(deriveIV12, DEFAULT_IV12, { w: [-10, 10], eta: [0, 2], batchSize: [1, 2], order: [0, 1], steps: [1, 8] }, ['batchSize', 'order', 'steps']);
    for (const patch of fixture.badPatches) rejected(deriveIV12, { ...DEFAULT_IV12, ...patch });
  });
  test('editing restarts deterministic paths without mutating saved traces', () => detachedTrace(deriveIV12, DEFAULT_IV12, { batchSize: 1, order: 1 }));
});
