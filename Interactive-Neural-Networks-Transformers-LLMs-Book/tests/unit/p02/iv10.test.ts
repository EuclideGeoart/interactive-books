import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv10.json';
import { DEFAULT_IV10, deriveIV10 } from '../../../src/parts/p02/model/iv10';
import { byId, defined, exact, recordContract, rejected } from '../p01/support';
import { detachedTrace, exactArray, fixedFields } from './vector-test-support';

const arrayTensors = { predictions: 'P', errors: 'E', sampleLosses: 'sampleLosses', perSampleDW: 'perSampleDW', dW: 'dW', dB: 'dB', dX: 'dX', vjp: 'vjp', jvp: 'jvp' };
const outputKeys = {
  predictions: ['p00', 'p01', 'p10', 'p11'], errors: ['e00', 'e01', 'e10', 'e11'],
  sampleLosses: ['sampleLoss0', 'sampleLoss1'],
  perSampleDW: ['sampleDW000', 'sampleDW001', 'sampleDW010', 'sampleDW011', 'sampleDW100', 'sampleDW101', 'sampleDW110', 'sampleDW111'],
  dW: ['dW00', 'dW01', 'dW10', 'dW11'], dB: ['dB0', 'dB1'], dX: ['dX00', 'dX01', 'dX10', 'dX11'],
  vjp: ['vjp0', 'vjp1'], jvp: ['jvp0', 'jvp1'],
};

describe('IV-10 independent per-sample quadratic partials — authored, unexecuted', () => {
  test('nineteen fixed scalar fields with an explicit reduction selector', () => {
    expect(DEFAULT_IV10).toEqual(fixture.defaultState);
    expect(Object.keys(DEFAULT_IV10)).toHaveLength(19);
  });

  test.each(fixture.cases)('$id: literal raw gradients, sample accumulation and products', example => {
    const state = { ...fixture.defaultState, ...example.patch };
    const result = defined(deriveIV10, state);
    recordContract(result);
    expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['loss', 'reductionFactor', 'vjp0', 'jvp0']);
    exact(result.outputs.loss, example.scalars.loss);
    exact(result.outputs.reductionFactor, example.scalars.factor);
    for (const key of Object.keys(arrayTensors) as (keyof typeof arrayTensors)[]) {
      exactArray(result, arrayTensors[key], example.arrays[key]);
      outputKeys[key].forEach((name, index) => exact(result.outputs[name], example.arrays[key][index]));
    }
    exactArray(result, 'perSampleDB', example.arrays.errors);
    exactArray(result, 'vjpColumn', example.arrays.vjp);
    for (const [id, shape, axes] of [
      ['X', [2, 2], ['sample', 'input']], ['W', [2, 2], ['output', 'input']],
      ['WRow', [2, 2], ['input', 'output']], ['b', [2, 1], ['output', 'column']],
      ['broadcastBias', [2, 2], ['sample', 'output']], ['Y', [2, 2], ['sample', 'output']],
      ['P', [2, 2], ['sample', 'output']], ['E', [2, 2], ['sample', 'output']],
      ['sampleLosses', [2, 1], ['sample', 'column']], ['perSampleDW', [2, 2, 2], ['sample', 'output', 'input']],
      ['perSampleDB', [2, 2], ['sample', 'output']], ['sumDW', [2, 2], ['output', 'input']],
      ['dW', [2, 2], ['output', 'input']], ['dB', [2, 1], ['output', 'column']],
      ['sumDX', [2, 2], ['sample', 'input']], ['dX', [2, 2], ['sample', 'input']],
      ['J', [2, 2], ['output', 'input']], ['g', [1, 2], ['seed_row', 'output']],
      ['vjp', [1, 2], ['seed_row', 'input']], ['vjpColumn', [2, 1], ['input', 'column']],
      ['v', [2, 1], ['input', 'column']], ['jvp', [2, 1], ['output', 'column']],
    ] as const) {
      expect(byId(result, id).shape).toEqual(shape);
      expect(byId(result, id).axes).toEqual(axes);
    }
    expect(byId(result, 'X').values).toEqual([state.x00, state.x01, state.x10, state.x11]);
    expect(byId(result, 'Y').values).toEqual([state.y00, state.y01, state.y10, state.y11]);
    expect(byId(result, 'b').values).toEqual([state.b0, state.b1]);
    expect(byId(result, 'sumDW').values).toEqual(outputKeys.dW.map(key => result.outputs[key] / result.outputs.reductionFactor));
    expect(byId(result, 'sumDX').values).toEqual(outputKeys.dX.map(key => result.outputs[key] / result.outputs.reductionFactor));
    expect(result.outputs.lossSum).toBe(result.outputs.loss / result.outputs.reductionFactor);
    expect(byId(result, 'W').values).toEqual([state.w00, state.w01, state.w10, state.w11]);
    expect(byId(result, 'WRow').values).toEqual([state.w00, state.w10, state.w01, state.w11]);
    expect(byId(result, 'J').values).toEqual(byId(result, 'W').values);
    expect(byId(result, 'WRow').values).not.toEqual(byId(result, 'W').values);
    expect(byId(result, 'broadcastBias').values).toEqual([state.b0, state.b1, state.b0, state.b1]);
    expect(byId(result, 'g').values).toEqual([state.g0, state.g1]);
    expect(byId(result, 'v').values).toEqual([state.v0, state.v1]);
    expect(result.steps[0].id).toBe('transpose_weights');
    expect(result.steps[1].id).toBe('broadcast_bias');
    expect(result.steps[1].outputs).toEqual({ broadcastBias00: state.b0, broadcastBias01: state.b1, broadcastBias10: state.b0, broadcastBias11: state.b1 });
    const reduceIndex = result.steps.findIndex(step => step.id === 'reduce_loss');
    for (let sample = 0; sample < 2; sample++) for (let out = 0; out < 2; out++) for (let d = 0; d < 2; d++) {
      const index = 4*sample+2*out+d;
      const stepIndex = result.steps.findIndex(step => step.id === `sample_outer_${sample}${out}${d}`);
      expect(stepIndex).toBeGreaterThan(1);
      expect(stepIndex).toBeLessThan(reduceIndex);
      exact(result.steps[stepIndex].outputs[`sampleDW${sample}${out}${d}`], example.arrays.perSampleDW[index]);
    }
    for (let out = 0; out < 2; out++) for (let d = 0; d < 2; d++) {
      const step = result.steps.find(step => step.id === `reduce_weight_${out}${d}`)!;
      exact(step.inputs.sample0, example.arrays.perSampleDW[2*out+d]);
      exact(step.inputs.sample1, example.arrays.perSampleDW[4+2*out+d]);
      exact(step.inputs.reductionFactor, example.scalars.factor);
      exact(step.outputs[`dW${out}${d}`], example.arrays.dW[2*out+d]);
      expect(step.outputs[`sumDW${out}${d}`]).toBe(step.inputs.sample0+step.inputs.sample1);
    }
    for (let sample = 0; sample < 2; sample++) for (let d = 0; d < 2; d++) {
      const step = result.steps.find(step => step.id === `input_${sample}${d}`)!;
      exact(step.inputs.reductionFactor, example.scalars.factor);
      exact(step.outputs[`dX${sample}${d}`], example.arrays.dX[2*sample+d]);
      expect(step.outputs[`sumDX${sample}${d}`]).toBe(step.outputs[`dX${sample}${d}From0`]+step.outputs[`dX${sample}${d}From1`]);
    }
  });

  test('sample mean scales every objective gradient once without changing raw sample values', () => {
    for (const example of fixture.cases) {
      const state = { ...fixture.defaultState, ...example.patch };
      const sum = defined(deriveIV10, { ...state, reduction: 0 });
      const mean = defined(deriveIV10, { ...state, reduction: 1 });
      expect(sum.outputs.loss).toBe(2*mean.outputs.loss);
      for (const id of ['dW', 'dB', 'dX']) {
        expect(byId(sum, id).values).toEqual(byId(mean, id).values.map(value => 2*Number(value)));
      }
      for (const id of ['P', 'E', 'sampleLosses', 'perSampleDW', 'perSampleDB', 'sumDW', 'sumDX', 'vjp', 'jvp']) {
        expect(byId(sum, id).values).toEqual(byId(mean, id).values);
      }
    }
  });

  test('swapping sample rows preserves shared gradients but swaps input gradient rows', () => {
    const base = defined(deriveIV10, DEFAULT_IV10);
    const swapped = defined(deriveIV10, { ...DEFAULT_IV10, x00: -1, x01: 1, x10: 1, x11: 2, y00: 1, y01: -1, y10: 0, y11: 1 });
    expect(swapped.outputs.loss).toBe(base.outputs.loss);
    for (const id of ['dW', 'dB']) expect(byId(swapped, id).values).toEqual(byId(base, id).values);
    for (const id of ['P', 'E', 'dX']) {
      const original = byId(base, id).values;
      expect(byId(swapped, id).values).toEqual([...original.slice(2), ...original.slice(0, 2)]);
    }
    expect(byId(swapped, 'perSampleDW').values).toEqual([...byId(base, 'perSampleDW').values.slice(4), ...byId(base, 'perSampleDW').values.slice(0, 4)]);
  });

  test('rejects noninteger choices, malformed own fields, bounds and unsupported axes', () => {
    fixedFields(deriveIV10, fixture.defaultState, 'reduction');
    for (const patch of fixture.badPatches) rejected(deriveIV10, { ...DEFAULT_IV10, ...patch });
    for (const reduction of [-20, 20, -1, 2, 0.5, 1.5]) rejected(deriveIV10, { ...DEFAULT_IV10, reduction });
  });

  test('derivation and trace snapshots preserve independent inputs', () => {
    detachedTrace(deriveIV10, fixture.defaultState, { reduction: 0, g0: 0 });
  });
});
