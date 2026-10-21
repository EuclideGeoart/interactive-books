import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv09.json';
import { DEFAULT_IV09, deriveIV09 } from '../../../src/parts/p02/model/iv09';
import { byId, defined, exact, recordContract, rejected } from '../p01/support';
import { detachedTrace, exactArray, fixedFields } from './vector-test-support';

const arrayTensors = { z: 'z', a: 'a', slopes: 'slopes', dV: 'dV', dA: 'dA', dZ: 'dZ', dW: 'dW', dB: 'dB', dX: 'dX', inputContributions: 'dXContributions', forwardJacobian: 'outputJacobian' };
const outputKeys = {
  z: ['z0', 'z1'], a: ['a0', 'a1'], slopes: ['slope0', 'slope1'],
  dV: ['dV0', 'dV1'], dA: ['dA0', 'dA1'], dZ: ['dZ0', 'dZ1'],
  dW: ['dW00', 'dW01', 'dW10', 'dW11'], dB: ['dB0', 'dB1'], dX: ['dX0', 'dX1'],
  inputContributions: ['dX0From0', 'dX0From1', 'dX1From0', 'dX1From1'],
  forwardJacobian: ['jacobian0', 'jacobian1'],
};
const stepIds = ['forward_hidden_0', 'relu_0', 'forward_hidden_1', 'relu_1', 'forward_prediction', 'forward_loss', 'reverse_hidden_0', 'outer_00', 'outer_01', 'reverse_hidden_1', 'outer_10', 'outer_11', 'input_0', 'jacobian_0', 'input_1', 'jacobian_1'];

describe('IV-09 independently expanded piecewise-quadratic authority — authored, unexecuted', () => {
  test('twelve editable scalar fields, no optimizer or hidden dimensional choices', () => {
    expect(DEFAULT_IV09).toEqual(fixture.defaultState);
    expect(Object.keys(DEFAULT_IV09)).toHaveLength(12);
  });

  test.each(fixture.cases)('$id: literal exact values, orientations and saved contributions', example => {
    const state = { ...fixture.defaultState, ...example.patch };
    const result = defined(deriveIV09, state);
    recordContract(result);
    expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['loss', 'prediction', 'dX0', 'dX1']);
    for (const [key, value] of Object.entries(example.scalars)) exact(result.outputs[key], value);
    for (const key of Object.keys(arrayTensors) as (keyof typeof arrayTensors)[]) {
      const expected = example.arrays[key];
      exactArray(result, arrayTensors[key], expected);
      outputKeys[key].forEach((name, index) => exact(result.outputs[name], expected[index]));
    }
    for (const [id, shape, axes] of [
      ['x', [2, 1], ['input', 'column']], ['W', [2, 2], ['hidden', 'input']],
      ['WTranspose', [2, 2], ['input', 'hidden']], ['b', [2, 1], ['hidden', 'column']],
      ['z', [2, 1], ['hidden', 'column']], ['a', [2, 1], ['hidden', 'column']],
      ['slopes', [2, 1], ['hidden', 'column']], ['v', [1, 2], ['readout', 'hidden']],
      ['dV', [1, 2], ['readout', 'hidden']], ['dA', [2, 1], ['hidden', 'column']],
      ['dZ', [2, 1], ['hidden', 'column']], ['dW', [2, 2], ['hidden', 'input']],
      ['dB', [2, 1], ['hidden', 'column']], ['dXContributions', [2, 2], ['input', 'hidden']],
      ['dX', [2, 1], ['input', 'column']], ['outputJacobian', [1, 2], ['prediction', 'input']],
      ['lossSeed', [1, 1], ['seed_row', 'prediction']],
    ] as const) {
      expect(byId(result, id).shape).toEqual(shape);
      expect(byId(result, id).axes).toEqual(axes);
    }
    expect(byId(result, 'W').values).toEqual([state.w00, state.w01, state.w10, state.w11]);
    expect(byId(result, 'WTranspose').values).toEqual([state.w00, state.w10, state.w01, state.w11]);
    expect(byId(result, 'W').values).not.toEqual(byId(result, 'WTranspose').values);
    expect(byId(result, 'x').values).toEqual([state.x0, state.x1]);
    expect(byId(result, 'v').values).toEqual([state.v0, state.v1]);
    expect(byId(result, 'b').values).toEqual([state.b0, state.b1]);
    exactArray(result, 'lossSeed', [example.scalars.error]);
    expect(result.steps.map(step => step.id)).toEqual(stepIds);
    for (let h = 0; h < 2; h++) {
      const forward = result.steps.find(step => step.id === `forward_hidden_${h}`)!;
      exact(forward.outputs[`z${h}`], example.arrays.z[h]);
      expect(forward.outputs[`z${h}Product0`]).toBe(state[`w${h}0` as keyof typeof state] * state.x0);
      expect(forward.outputs[`z${h}Product1`]).toBe(state[`w${h}1` as keyof typeof state] * state.x1);
      for (let d = 0; d < 2; d++) {
        const outer = result.steps.find(step => step.id === `outer_${h}${d}`)!;
        exact(outer.inputs.dZ, example.arrays.dZ[h]);
        exact(outer.outputs[`dW${h}${d}`], example.arrays.dW[2*h+d]);
      }
    }
    for (let d = 0; d < 2; d++) {
      const input = result.steps.find(step => step.id === `input_${d}`)!;
      exact(input.outputs[`dX${d}From0`], example.arrays.inputContributions[2*d]);
      exact(input.outputs[`dX${d}From1`], example.arrays.inputContributions[2*d+1]);
      exact(input.outputs[`dX${d}`], example.arrays.dX[d]);
      exact(result.outputs[`dX${d}ViaJacobian`], example.arrays.dX[d]);
    }
    expect(result.steps.every(step => step.state === undefined || JSON.stringify(step.state) === JSON.stringify(state))).toBe(true);
  });

  test('kink convention blocks dZ while downstream dA and other paths remain live', () => {
    const result = defined(deriveIV09, { ...DEFAULT_IV09, b1: 2 });
    expect(result.outputs.z1).toBe(0);
    expect(result.outputs.slope1).toBe(0);
    expect(result.outputs.dA1).toBe(-0.125);
    expect(result.outputs.dZ1 === 0).toBe(true);
    expect(result.outputs.dW00).toBe(0.125);
    expect(byId(result, 'slopes').provenance).toMatch(/undefined.*zero/);
    expect(result.steps.find(step => step.id === 'relu_1')!.explanation).toMatch(/undefined.*slope 0/);
    expect(result.steps.find(step => step.id === 'jacobian_1')!.explanation).toMatch(/selected.*rather than a classical Jacobian/);
  });

  test('rejects malformed own fields, bounds and unsupported axes', () => {
    fixedFields(deriveIV09, fixture.defaultState);
    for (const patch of fixture.badPatches) rejected(deriveIV09, { ...DEFAULT_IV09, ...patch });
  });

  test('fresh derivations and detached traces preserve original inputs', () => {
    detachedTrace(deriveIV09, fixture.defaultState, { b1: 0.5 });
  });
});
