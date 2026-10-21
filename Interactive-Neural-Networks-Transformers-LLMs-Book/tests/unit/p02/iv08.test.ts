import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv08.json';
import { DEFAULT_IV08, deriveIV08 } from '../../../src/parts/p02/model/iv08';
import { traceFrom } from '../../../src/platform/trace';

type State = Parameters<typeof deriveIV08>[0];
type Parameter = 'w1' | 'b1' | 'w2' | 'b2';
const canonical = fixture.cases.find(example => example.id === 'canonical')!;
const rational = (value: string): number => {
  const [numerator, denominator = '1'] = value.split('/');
  return Number(numerator) / Number(denominator);
};
const gradientKey = { w1: 'dW1', b1: 'dB1', w2: 'dW2', b2: 'dB2' } as const;

function defined(state: State) {
  const result = deriveIV08(state);
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}

function unavailable(state: unknown) {
  const result = deriveIV08(state as State);
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw new Error('Invalid input produced defined numbers.');
  expect(result.code.length).toBeGreaterThan(0);
  expect(result.reason.trim().length).toBeGreaterThan(0);
  expect(result).not.toHaveProperty('outputs');
}

const zAt = (state: State) => state.w1 * state.x + state.b1;
function independentLoss(state: State): number {
  const z = zAt(state);
  const error = state.w2 * (z > 0 ? z : 0) + state.b2 - state.y;
  return error * error / 2;
}

function smoothDifference(state: State, parameter: Parameter, h: number): number | undefined {
  const plus = { ...state, [parameter]: state[parameter] + h };
  const minus = { ...state, [parameter]: state[parameter] - h };
  const regions = [zAt(state), zAt(plus), zAt(minus)].map(Math.sign);
  if (regions.includes(0) || regions.some(sign => sign !== regions[0])) return undefined;
  return (independentLoss(plus) - independentLoss(minus)) / (2 * h);
}

// Authored during the resource hold: no test or numerical execution is evidence yet.
describe('IV-08 independent literal authority (V1)', () => {
  test('exports the contracted canonical state', () => {
    expect(DEFAULT_IV08).toEqual(canonical.state);
  });

  test.each(fixture.cases)('$id: all hand-derived outputs are exact dyadic values', example => {
    const { outputs } = defined(example.state);
    for (const [key, expected] of Object.entries(example.expected)) {
      expect(outputs[key] === rational(expected), `${example.id}.${key}`).toBe(true);
    }
    expect(Object.values(outputs).every(Number.isFinite)).toBe(true);
  });

  test('zero rate is a no-op, with old-state gradients retained', () => {
    const state = { ...canonical.state, eta: 0 };
    const { outputs } = defined(state);
    expect([outputs.nextW1, outputs.nextB1, outputs.nextW2, outputs.nextB2])
      .toEqual([state.w1, state.b1, state.w2, state.b2]);
    expect(outputs.nextLoss).toBe(outputs.loss);
    expect(outputs.dW1).toBe(7 / 4);
  });

  test('a simultaneous large step can increase loss and deactivate the hidden neuron', () => {
    const { outputs } = defined({ ...canonical.state, eta: 2 });
    expect(outputs.nextZ1).toBe(-27 / 4);
    expect(outputs.nextPrediction).toBe(15 / 4);
    expect(outputs.nextLoss).toBe(121 / 32);
    expect(outputs.nextLoss).toBeGreaterThan(outputs.loss);
  });

  test('the nondegenerate kink selects zero, without claiming a derivative', () => {
    const state = fixture.cases.find(example => example.id === 'kink')!.state;
    const result = defined(state);
    expect(result.outputs.dB1).toBe(0);
    expect(result.steps.map(step => `${step.equation} ${step.explanation}`).join(' '))
      .toMatch(/subgradient|undefined|nondifferentiab|chosen/i);
    const h = 2 ** -12;
    const base = independentLoss(state);
    expect((base - independentLoss({ ...state, b1: state.b1 - h })) / h).toBe(0);
    expect((independentLoss({ ...state, b1: state.b1 + h }) - base) / h).toBe(3 / 8 + h / 8);
  });
});

describe('IV-08 boundary and record contracts (V0)', () => {
  test.each(fixture.unavailableCandidates)('$id is unavailable', example => {
    unavailable({ ...canonical.state, ...example.patch });
  });

  test('all scalar fields reject nonfinite values, missing fields and nonscalars', () => {
    for (const key of Object.keys(canonical.state)) {
      for (const value of [NaN, Infinity, -Infinity, undefined, null, true, false, '1', [1], {}]) {
        unavailable({ ...canonical.state, [key]: value });
      }
    }
    unavailable(null);
    unavailable(undefined);
    unavailable([]);
  });

  test('tensor and operation records carry actual finite numerical metadata', () => {
    const result = defined(DEFAULT_IV08);
    expect(result.tensors.length).toBeGreaterThan(0);
    expect(result.steps.length).toBeGreaterThan(0);
    expect(new Set(result.tensors.map(tensor => tensor.id)).size).toBe(result.tensors.length);
    expect(new Set(result.steps.map(step => step.id)).size).toBe(result.steps.length);
    for (const tensor of result.tensors) {
      expect(tensor.id.length).toBeGreaterThan(0);
      expect(tensor.dtype).toBe('float64');
      expect(tensor.shape.length).toBeGreaterThan(0);
      expect(tensor.shape.length).toBeLessThanOrEqual(4);
      expect(tensor.axes.length).toBe(tensor.shape.length);
      expect(new Set(tensor.axes).size).toBe(tensor.axes.length);
      expect([...tensor.axes].every(axis => typeof axis === 'string' && axis.trim().length > 0)).toBe(true);
      expect([...tensor.shape].every(size => Number.isInteger(size) && size >= 1 && size <= 64)).toBe(true);
      const size = tensor.shape.reduce((product, dimension) => product * dimension, 1);
      expect(size).toBeLessThanOrEqual(4096);
      expect(tensor.values.length).toBe(size);
      expect([...tensor.values].every(value => typeof value === 'number' && Number.isFinite(value))).toBe(true);
      expect(tensor.provenance.trim().length).toBeGreaterThan(0);
      expect(Number.isInteger(tensor.precision) && tensor.precision > 0).toBe(true);
    }
    for (const step of result.steps) {
      for (const text of [step.id, step.label, step.equation, step.explanation]) expect(text.trim().length).toBeGreaterThan(0);
      expect(Object.values(step.inputs).every(Number.isFinite)).toBe(true);
      expect(Object.values(step.outputs).every(Number.isFinite)).toBe(true);
    }
  });

  test('derivation preserves its input and previously returned records', () => {
    const state = { ...DEFAULT_IV08 };
    const inputBefore = JSON.stringify(state);
    const first = defined(state);
    const firstBefore = JSON.stringify(first);
    defined({ ...state, x: -1 });
    expect(JSON.stringify(state)).toBe(inputBefore);
    expect(JSON.stringify(first)).toBe(firstBefore);
  });

  test('trace frames detach and freeze nested numerical records', () => {
    const source = structuredClone(defined(DEFAULT_IV08));
    const frame = traceFrom(source);
    const before = JSON.stringify(frame);
    expect(Object.isFrozen(frame)).toBe(true);
    if (frame.status !== 'defined') throw new Error('Defined trace became unavailable.');
    expect(Object.isFrozen(frame.tensors[0]!.values)).toBe(true);
    expect(Object.isFrozen(frame.steps[0]!.inputs)).toBe(true);
    expect(Object.isFrozen(frame.outputs)).toBe(true);
    source.outputs.loss = 999;
    source.tensors[0]!.values[0] = 999;
    source.steps[0]!.explanation = 'mutated source';
    expect(JSON.stringify(frame)).toBe(before);
  });
});

describe('IV-08 independent smooth loss differences (V3 specification)', () => {
  for (const caseId of fixture.gradientCheck.caseIds) {
    test(`${caseId}: all four parameters across every declared epsilon`, () => {
      const state = fixture.cases.find(example => example.id === caseId)!.state;
      const { outputs } = defined(state);
      for (const parameter of fixture.gradientCheck.parameters as Parameter[]) {
        const analytic = outputs[gradientKey[parameter]]!;
        for (const power of fixture.gradientCheck.epsilonPowersOfTwo) {
          const h = 2 ** power;
          const difference = smoothDifference(state, parameter, h);
          expect(difference, `${caseId}.${parameter}, h=${h}: same nonzero ReLU region required`).toBeDefined();
          if (difference === undefined) throw new Error('Kink-crossing comparison excluded.');
          const absolute = Math.abs(difference - analytic);
          const scale = Math.max(Math.abs(analytic), Math.abs(difference));
          const relative = scale === 0 ? 0 : absolute / scale;
          const budget = fixture.gradientCheck.absoluteTolerance + fixture.gradientCheck.relativeTolerance * scale;
          expect(absolute, `${caseId}.${parameter}, h=${h}, analytical=${analytic}, difference=${difference}, abs=${absolute}, rel=${relative}`)
            .toBeLessThanOrEqual(budget);
        }
      }
    });
  }

  test('kinks and crossing perturbations never become gradient-agreement evidence', () => {
    const kink = fixture.cases.find(example => example.id === 'kink')!.state;
    expect(smoothDifference(kink, 'b1', 2 ** -12)).toBeUndefined();
    expect(smoothDifference(canonical.state, 'b1', 3)).toBeUndefined();
  });
});

describe('IV-08 visible diagnostic trace (authored, not executed)', () => {
  test('fresh canonical perturbed losses match the independent quadratic worksheet', () => {
    const result = defined(DEFAULT_IV08);
    expect(Object.keys(result.outputs).sort()).toEqual(Object.keys(canonical.expected).sort());
    const diagnostics = result.steps.filter(step => step.id.startsWith('diagnostic-'));
    expect(diagnostics.map(step => step.id)).toEqual(['diagnostic-w1', 'diagnostic-b1', 'diagnostic-w2', 'diagnostic-b2']);
    const h = 2 ** -12;
    // L(theta+h)=L0+linear*h+quadratic*h^2 on the unchanged active branch.
    const coefficients: Record<Parameter, [number, number]> = {
      w1: [7 / 4, 1 / 2], b1: [7 / 8, 1 / 8], w2: [-7 / 2, 2], b2: [-7 / 4, 1 / 2],
    };
    for (const parameter of fixture.parameterOrder as Parameter[]) {
      const step = diagnostics.find(record => record.id === `diagnostic-${parameter}`)!;
      const [linear, quadratic] = coefficients[parameter];
      expect(step.inputs.h).toBe(h);
      expect(step.state).toEqual(canonical.state);
      expect(step.outputs.plusLoss).toBe(49 / 32 + linear * h + quadratic * h * h);
      expect(step.outputs.minusLoss).toBe(49 / 32 - linear * h + quadratic * h * h);
      expect(step.outputs.centralDifference).toBe(linear);
      expect(step.outputs.absoluteResidual).toBe(0);
    }
    const otherRate = defined({ ...canonical.state, eta: 2 });
    expect(otherRate.steps.filter(step => step.id.startsWith('diagnostic-')).map(step => step.outputs))
      .toEqual(diagnostics.map(step => step.outputs));
  });

  test('baseline kinks and crossing perturbations have no invented numeric residual', () => {
    const kink = fixture.cases.find(example => example.id === 'kink')!.state;
    for (const step of defined(kink).steps.filter(record => record.id.startsWith('diagnostic-'))) {
      expect(step.explanation).toContain('Skipped:');
      expect(step.outputs).toEqual({});
    }
    const nearKink = defined({ ...canonical.state, w1: 0, b1: 2 ** -13 });
    for (const parameter of ['w1', 'b1']) {
      const step = nearKink.steps.find(record => record.id === `diagnostic-${parameter}`)!;
      expect(step.explanation).toContain('Skipped:');
      expect(step.outputs).toEqual({});
    }
    for (const parameter of ['w2', 'b2']) {
      const step = nearKink.steps.find(record => record.id === `diagnostic-${parameter}`)!;
      expect(Number.isFinite(step.outputs.absoluteResidual)).toBe(true);
    }
  });
});
