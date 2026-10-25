import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv15.json';
import { DEFAULT_IV15, deriveIV15 } from '../../../src/parts/p02/model/iv15';
import { byId, defined, exact, rational, recordContract, rejected } from '../p01/support';
import { detachedTrace } from './vector-test-support';
import { rounded, startingFields } from './optimizer-test-support';

const tensorNames: Record<string, string> = { weights: 'weights', h: 'activations', slopes: 'slopes', dH: 'activationAdjoints', dZ: 'preactivationAdjoints', dataGradients: 'dataGradients', totalGradients: 'totalGradients' };
const updateNames = { sgd: 'sgdCoupled', coupled: 'adamCoupled', adamw: 'adamW' } as const;
const numbers = (result: ReturnType<typeof defined>, id: string) => byId(result, id).values.map(Number);
const product = (values: readonly number[]) => values.reduce((a, b) => a * b, 1);

// Real tanh identities and per-parameter analytic paths, not the model's reverse loop.
function analyticTanh(state: Record<string, number>) {
  const weights = Array.from({ length: state.depth }, (_, i) => state.alpha + (i === state.probeIndex ? state.probeDelta : 0));
  const h = [state.x], slopes: number[] = [];
  for (const w of weights) {
    const z = w * h.at(-1)!, q = Math.exp(-2 * Math.abs(z));
    h.push((z < 0 ? -1 : 1) * (1 - q) / (1 + q));
    slopes.push(4 * q / ((1 + q) * (1 + q)));
  }
  const error = h.at(-1)! - state.y;
  const factors = weights.map((w, i) => w * slopes[i]);
  const data = weights.map((_, i) => error * h[i] * slopes[i] * product(factors.slice(i + 1)));
  return { h, slopes, data, input: error * product(factors) };
}

describe('IV-15 independent products, L2 and first adaptive steps — authored, unexecuted', () => {
  test('exact ten-field defaults and explicit distinct-parameter tensor axes', () => {
    expect(DEFAULT_IV15).toEqual(fixture.defaultState);
    expect(Object.keys(DEFAULT_IV15)).toHaveLength(10);
  });
  test.each(fixture.cases)('$id: literal hand expectations', example => {
    const state = { ...DEFAULT_IV15, ...example.patch }, result = defined(deriveIV15, state);
    recordContract(result);
    expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['prediction', 'dataLoss', 'penalty', 'objective']);
    const scalars = (example.scalars ?? {}) as Record<string, string>;
    for (const [key, value] of Object.entries(scalars)) {
      if (key === 'dataNormSquared') rounded(result.outputs.dataGradientNorm, Math.sqrt(rational(value)));
      else if (key === 'totalNormSquared') rounded(result.outputs.totalGradientNorm, Math.sqrt(rational(value)));
      else exact(result.outputs[key], value);
    }
    for (const [key, values] of Object.entries((example.arrays ?? {}) as Record<string, string[]>)) {
      const actual = numbers(result, tensorNames[key]);
      expect(actual).toHaveLength(values.length);
      values.forEach((value, index) => exact(actual[index], value));
    }
    const updates = example.updates as Partial<Record<keyof typeof updateNames, string[]>> | undefined;
    for (const name of Object.keys(updateNames) as (keyof typeof updateNames)[]) {
      if (updates?.[name]) {
        const actual = numbers(result, updateNames[name]);
        updates[name]!.forEach((value, i) => rounded(actual[i], rational(value)));
      }
    }
    for (const name of ['weights', 'preactivations', 'slopes', 'dataGradients', 'totalGradients', 'preactivationAdjoints', 'sgdCoupled', 'sgdDecoupled', 'adamCoupled', 'adamW']) {
      expect(byId(result, name).shape).toEqual([state.depth]);
      expect(byId(result, name).axes).toEqual(['layer']);
    }
    for (const name of ['activations', 'activationAdjoints']) {
      expect(byId(result, name).shape).toEqual([state.depth + 1]);
      expect(byId(result, name).axes).toEqual(['input_then_layer']);
    }
    const sgd = numbers(result, 'sgdCoupled'), shrink = numbers(result, 'sgdDecoupled');
    sgd.forEach((value, i) => rounded(shrink[i], value));
    // Independent excluded-product derivatives remain valid even if w_i is zero.
    if (state.activation === 0) {
      const w = numbers(result, 'weights'), prediction = state.x * product(w), error = prediction - state.y;
      exact(result.outputs.prediction, String(prediction));
      numbers(result, 'dataGradients').forEach((g, i) => rounded(g, error * state.x * product(w.filter((_, j) => i !== j))));
      rounded(result.outputs.inputGradient, error * product(w));
    }
    expect(result.steps.every(step => step.state === undefined)).toBe(true);
  });
  test('norms exclude input adjoint and keep independent gradients rather than initializer sum', () => {
    const result = defined(deriveIV15, DEFAULT_IV15);
    rounded(result.outputs.dataGradientNorm, Math.sqrt(3) / 32);
    rounded(result.outputs.totalGradientNorm, 5 * Math.sqrt(3) / 32);
    expect(numbers(result, 'dataGradients')).toEqual([1 / 32, 1 / 32, 1 / 32]);
    expect(result.outputs.inputGradient).toBe(1 / 64);
    expect(result.outputs.dataGradientNorm).not.toBe(3 / 32);
    const asymmetric = defined(deriveIV15, { ...DEFAULT_IV15, probeIndex: 1, probeDelta: 0.5 });
    expect(numbers(asymmetric, 'weights')).toEqual([0.5, 1, 0.5]);
    expect(numbers(asymmetric, 'dataGradients')).toEqual([1 / 8, 1 / 16, 1 / 8]);
  });
  test('default first moments expose the IV13 order, epsilon outside root and fresh full-vector predictions', () => {
    const result = defined(deriveIV15, DEFAULT_IV15), o = result.outputs;
    const row = result.steps.find(step => step.id === 'penalty_update_0')!;
    for (const [key, value] of Object.entries({ coupledSquare0: '25/1024', coupledM0: '5/64', coupledV0: '25/2048', coupledMHat0: '5/32', coupledVHat0: '25/1024', coupledRoot0: '5/32', coupledDenominator0: '9/32', dataSquare0: '1/1024', dataM0: '1/64', dataV0: '1/2048', dataMHat0: '1/32', dataVHat0: '1/1024', dataRoot0: '1/32', dataDenominator0: '5/32' })) exact(row.outputs[key], value);
    rounded(row.outputs.coupledDelta0, 5 / 72);
    rounded(row.outputs.dataDelta0, 1 / 40);
    expect(row.equation).toContain('sqrt(vHat)+epsilon');
    for (const [tensor, prefix] of [['sgdCoupled', 'sgd'], ['adamCoupled', 'adamCoupled'], ['adamW', 'adamW']] as const) {
      const vector = numbers(result, tensor), p = product(vector), loss = p * p / 2;
      rounded(o[`${prefix}prediction`], p);
      rounded(o[`${prefix}DataLoss`], loss);
      expect(o[`${prefix}DataLoss`]).not.toBe(o.dataLoss);
      expect(result.steps.find(step => step.id === `${prefix}forward_0`)!.inputs.weight).toBe(vector[0]);
    }
    const hand = fixture.cases[0].nextPrediction!;
    rounded(o.sgdprediction, rational(hand.sgd));
    rounded(o.adamCoupledprediction, rational(hand.coupled));
    rounded(o.adamWprediction, rational(hand.adamw));
  });
  test('eta zero keeps every vector unchanged; lambda zero makes the adaptive variants coincide', () => {
    const idle = defined(deriveIV15, { ...DEFAULT_IV15, eta: 0 });
    for (const id of ['sgdCoupled', 'sgdDecoupled', 'adamCoupled', 'adamW']) expect(numbers(idle, id)).toEqual([0.5, 0.5, 0.5]);
    const noPenalty = defined(deriveIV15, { ...DEFAULT_IV15, lambda: 0 });
    expect(numbers(noPenalty, 'adamCoupled')).toEqual(numbers(noPenalty, 'adamW'));
  });
  test('selected ReLU kink blocks gradients without erasing the L2 penalty', () => {
    const result = defined(deriveIV15, { ...DEFAULT_IV15, activation: 1, probeDelta: -0.5, y: 1 });
    expect(numbers(result, 'slopes').every(v => v === 0)).toBe(true);
    expect(numbers(result, 'dataGradients').every(v => v === 0)).toBe(true);
    expect(numbers(result, 'totalGradients')).toEqual([0, 1 / 8, 1 / 8]);
    expect(byId(result, 'slopes').provenance).toMatch(/ReLU-zero=0/);
    expect(result.steps.find(step => step.id === 'forward_0')!.explanation).toMatch(/undefined.*kink/);
  });
  test('smooth tanh uses independent exponential path products; saturation is a disclosed machine boundary', () => {
    for (const depth of [1, 3, 8]) for (const alpha of [-0.5, 0.5, 2]) {
      const state = { ...DEFAULT_IV15, activation: 2, depth, alpha }, expected = analyticTanh(state), result = defined(deriveIV15, state);
      numbers(result, 'activations').forEach((h, i) => rounded(h, expected.h[i]));
      numbers(result, 'slopes').forEach((slope, i) => rounded(slope, expected.slopes[i]));
      numbers(result, 'dataGradients').forEach((g, i) => rounded(g, expected.data[i]));
      rounded(result.outputs.inputGradient, expected.input);
    }
    for (const example of fixture.nonlinearCases) {
      const result = defined(deriveIV15, { ...DEFAULT_IV15, ...example.patch });
      for (const [key, [low, high]] of Object.entries(example.scalars as Record<string, string[]>)) {
        expect(result.outputs[key]).toBeGreaterThanOrEqual(Number(low));
        expect(result.outputs[key]).toBeLessThanOrEqual(Number(high));
      }
    }
    const saturated = defined(deriveIV15, { ...DEFAULT_IV15, activation: 2, depth: 1, x: 10, alpha: 4, probeDelta: 4 });
    expect(saturated.outputs.prediction).toBe(1);
    expect(numbers(saturated, 'slopes')[0]).toBe(0);
    expect(saturated.steps.find(step => step.id === 'forward_0')!.explanation).toMatch(/tanh.*round.*slope zero/);
    const analytic = analyticTanh({ ...DEFAULT_IV15, activation: 2, depth: 1, x: 10, alpha: 4, probeDelta: 4 });
    expect(analytic.slopes[0]).toBeGreaterThan(0);
    expect(analytic.slopes[0]).toBeLessThan(1e-60);
  });
  test('subnormal first moment underflow follows actual operation order, not the real abs(g) simplification', () => {
    const state = { ...DEFAULT_IV15, depth: 1, alpha: 0, x: Number.MIN_VALUE, y: -1, lambda: 0, eta: 1, epsilon: 1e-8 };
    const result = defined(deriveIV15, state), o = result.steps.find(step => step.id === 'penalty_update_0')!.outputs;
    expect(numbers(result, 'dataGradients')[0]).toBe(Number.MIN_VALUE);
    expect(numbers(result, 'totalGradients')[0]).toBe(Number.MIN_VALUE);
    expect(result.outputs.dataGradientNorm === 0).toBe(true);
    expect(result.outputs.totalGradientNorm === 0).toBe(true);
    for (const prefix of ['coupled', 'data']) for (const key of ['Square', 'M', 'V', 'MHat', 'VHat', 'Root', 'Numerator', 'Delta']) expect(o[`${prefix}${key}0`] === 0).toBe(true);
    expect(numbers(result, 'adamCoupled')[0] === 0).toBe(true);
    expect(numbers(result, 'adamW')[0] === 0).toBe(true);
    expect(Number.MIN_VALUE / (Number.MIN_VALUE + state.epsilon)).toBeGreaterThan(0);
  });
  test('own fields, bounds, integer choices and dynamic probe validity; no clipping or nonfinite records', () => {
    startingFields(deriveIV15, DEFAULT_IV15, { x: [-10, 10], y: [-10, 10], depth: [1, 8], alpha: [-4, 4], probeIndex: [0, 2], probeDelta: [-4, 4], activation: [0, 2], lambda: [0, 2], eta: [0, 1], epsilon: [1e-8, 1] }, ['depth', 'probeIndex', 'activation']);
    recordContract(defined(deriveIV15, { ...DEFAULT_IV15, depth: 8, probeIndex: 7 }));
    for (const patch of fixture.badPatches) rejected(deriveIV15, { ...DEFAULT_IV15, ...patch });
    for (const activation of [0, 1, 2]) recordContract(defined(deriveIV15, { ...DEFAULT_IV15, activation, x: 10, y: -10, depth: 8, alpha: 4, probeDelta: 4, lambda: 2, eta: 1, epsilon: 1e-8 }));
  });
  test('trace snapshots remain detached after depth and probe edits', () => detachedTrace(deriveIV15, DEFAULT_IV15, { depth: 8, probeIndex: 7, probeDelta: -0.5 }));
});

// Later loss projections must consume every updated weight and the chosen activation.
test('all first-step loss branches use fresh full-vector nonlinear forwards — authored, unexecuted', () => {
  for (const activation of [1, 2]) {
    const state = { ...DEFAULT_IV15, activation, probeIndex: 1, probeDelta: 0.5, y: -0.5 };
    const result = defined(deriveIV15, state);
    for (const [tensor, prefix] of [['sgdCoupled', 'sgd'], ['adamCoupled', 'adamCoupled'], ['adamW', 'adamW']] as const) {
      let h: number = state.x;
      for (const w of numbers(result, tensor)) {
        const z = w * h;
        if (activation === 1) h = Math.max(0, z);
        else {
          const q = Math.exp(-2 * Math.abs(z));
          h = (z < 0 ? -1 : 1) * (1 - q) / (1 + q);
        }
      }
      rounded(result.outputs[`${prefix}prediction`], h);
      rounded(result.outputs[`${prefix}DataLoss`], (h - state.y) ** 2 / 2);
    }
  }
});
