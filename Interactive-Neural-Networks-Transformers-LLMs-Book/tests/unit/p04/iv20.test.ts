import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p04/iv20.json';
import sequence from '../../../fixtures/p04/iv19.json';
import { DEFAULT_IV20, deriveIV20 } from '../../../src/parts/p04/model/iv20';
import { array, byId, contract, defined, detachedTrace, exact, fields, rational, realTanh, rejected, rounded, values } from './support';

const parameterKeys = ['wx', 'wh', 'b', 'v', 'c'] as const;
describe('IV20 independent expanded objective and fixed-boundary surrogate — authored, unexecuted', () => {
  test('exact fifteen-field default', () => { expect(DEFAULT_IV20).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV20)).toHaveLength(15); });
  test.each(fixture.cases)('$id: all literal partials and explicit boundary policy', example => {
    const state = { ...DEFAULT_IV20, ...example.patch }, r = defined(deriveIV20, state); contract(r);
    for (const [key, value] of Object.entries(example.scalars)) exact(r.outputs[key], value);
    for (const id of ['dH', 'dZ', 'dX'] as const) array(r, id, example[id]);
    values(r, 'dX').forEach((v, i) => expect(r.outputs[`dX${i}`]).toBe(v));
    expect(Object.keys(r.outputs).slice(0, 4)).toEqual(['initialLoss', 'finalLoss', 'usedHorizon', 'cut']);
    expect(r.outputs.initialLoss).toBe(r.outputs.loss); expect(r.outputs.fullBPTT).toBe(r.outputs.cut === 0 ? 1 : 0);
    expect(r.outputs.boundaryAdjoint).toBe(values(r, 'dH')[r.outputs.cut]);
    expect(byId(r, 'dH').shape).toEqual([1, state.T + 1, 1]); expect(byId(r, 'dH').axes).toEqual(['B', 'State', 'H']);
    expect(byId(r, 'dX').shape).toEqual([1, state.T, 1]); expect(byId(r, 'dX').axes).toEqual(['B', 'T', 'D']);
    expect(r.steps.every(s => s.state === undefined)).toBe(true);
    const seed = r.steps.find(s => s.id === 'backward_seed')!;
    expect(seed.label).toContain(r.outputs.cut === 0 ? 'Full BPTT' : 'Truncated surrogate');
    for (let i = 0; i < r.outputs.cut; i++) expect(values(r, 'dX')[i] === 0 && values(r, 'dZ')[i] === 0).toBe(true);
    for (const prefix of ['initial', 'updated']) {
      expect(byId(r, `${prefix}_X`).shape).toEqual([1, state.T, 1]);
      expect(byId(r, `${prefix}_states`).shape).toEqual([1, state.T + 1, 1]);
    }
  });
  test('all time contributions sum at OLD weights before one simultaneous update, followed by fresh full forward', () => {
    const r = defined(deriveIV20, DEFAULT_IV20), o = r.outputs, literal = fixture.defaultUpdated;
    array(r, 'contributionWx', ['-7/32', '-7/8', '7/8']); array(r, 'contributionWh', ['0', '-7/32', '-35/32']); array(r, 'contributionB', ['-7/32', '-7/16', '-7/8']);
    const running = [[3, 7 / 8, -35 / 32, -7 / 8], [2, 0, -21 / 16, -21 / 16], [1, -7 / 32, -21 / 16, -49 / 32]];
    running.forEach(([t, wx, wh, b]) => {
      const s = r.steps.find(step => step.id === `backward_${t}`)!;
      expect(s.inputs.wx).toBe(0.5); expect(s.inputs.wh).toBe(0.5);
      expect([s.outputs.runningWx, s.outputs.runningWh, s.outputs.runningB]).toEqual([wx, wh, b]);
    });
    array(r, 'updatedParameters', literal.parameters); array(r, 'updated_states', literal.states);
    exact(o.updatedPrediction, literal.prediction);
    const residual = rational(literal.residual); expect(o.finalLoss).toBe(residual * residual / 2);
    expect(values(r, 'lossHistory')).toEqual([49 / 128, o.finalLoss]);
    const update = r.steps.find(s => s.id === 'update')!;
    parameterKeys.forEach((key, i) => { expect(update.inputs[`old_${key}`]).toBe(DEFAULT_IV20[key]); expect(update.inputs[`gradient_${key}`]).toBe(values(r, 'gradients')[i]); expect(update.outputs[`updated_${key}`]).toBe(rational(literal.parameters[i])); });
    const fresh = r.steps.find(s => s.id === 'updated_sequence')!.inputs;
    for (const key of ['x0', 'x1', 'x2', 'h0', 'order', 'T', 'y', 'eta', 'horizon', 'activation'] as const) expect(fresh[key]).toBe(DEFAULT_IV20[key]);
    for (const id of ['X', 'sourceIds', 'sourceValues', 'orderedValues']) expect(values(r, `updated_${id}`)).toEqual(values(r, `initial_${id}`));
  });
  test('expanded polynomial constrains all permutations and initial-state/input derivatives', () => {
    for (const example of sequence.cases) {
      const s = { ...DEFAULT_IV20, ...example.patch, eta: 0 }, r = defined(deriveIV20, s);
      array(r, 'initial_states', example.states); array(r, 'updated_states', example.states);
      const x = example.X.map(rational), n = x.length, a = s.wx, w = s.wh;
      const h = rational(example.states[n]), e = s.v * h + s.c - s.y;
      const da = x.reduce((sum, q, i) => sum + q * w ** (n - i - 1), 0);
      const dw = n * w ** (n - 1) * s.h0 + a * x.slice(0, -1).reduce((sum, q, i) => sum + (n - i - 1) * q * w ** (n - i - 2), 0) + s.b * Array.from({ length: n - 1 }, (_, i) => (i + 1) * w ** i).reduce((u, v) => u + v, 0);
      const db = Array.from({ length: n }, (_, k) => w ** k).reduce((u, v) => u + v, 0);
      // Exact numeric equality allows both IEEE zero signs after cancellation.
      [r.outputs.dWx, r.outputs.dWh, r.outputs.dB].forEach((v, i) => expect(v === [e * s.v * da, e * s.v * dw, e * s.v * db][i]).toBe(true));
      expect(r.outputs.dH0).toBe(e * s.v * w ** n);
      expect(values(r, 'dX')).toEqual(x.map((_, i) => e * s.v * a * w ** (n - i - 1)));
      expect(values(r, 'updatedParameters')).toEqual(values(r, 'parameters')); expect(r.outputs.finalLoss).toBe(r.outputs.initialLoss);
    }
  });
  test('nonlinear path injections use stored slopes; truncation fixes the saved boundary', () => {
    for (const horizon of [1, 2, 3]) {
      const s = { ...DEFAULT_IV20, activation: 1, horizon, eta: 0 }, r = defined(deriveIV20, s);
      const h = values(r, 'initial_states'), slopes = values(r, 'initial_slopes'), x = values(r, 'initial_X'), cut = r.outputs.cut;
      let independentH: number = s.h0;
      x.forEach((v, t) => { independentH = realTanh(s.wx * v + s.wh * independentH + s.b).value; rounded(h[t + 1], independentH); expect(slopes[t]).toBe(1 - h[t + 1] * h[t + 1]); });
      const injection = (factor: number[]) => factor.reduce((sum, value, t) => t < cut ? sum : sum + value * slopes[t] * slopes.slice(t + 1).reduce((p, q) => p * s.wh * q, 1), 0);
      rounded(r.outputs.dWx, r.outputs.error * s.v * injection(x)); rounded(r.outputs.dWh, r.outputs.error * s.v * injection(h.slice(0, -1))); rounded(r.outputs.dB, r.outputs.error * s.v * injection([1, 1, 1]));
      if (cut > 0) { expect(r.outputs.dH0).toBe(0); expect(r.outputs.boundaryAdjoint).not.toBe(0); }
    }
  });
  test('updates may leave editor bounds; no clipping and no promise of lower fresh loss', () => {
    const s = { ...DEFAULT_IV20, wx: 2, wh: 2, b: 2, h0: 2, v: 2, c: 2, y: -2, x0: 4, x1: 4, x2: 4, eta: 1 }, r = defined(deriveIV20, s);
    contract(r); expect(r.outputs.updatedWx).toBeLessThan(-2); expect(r.outputs.finalLoss).toBeGreaterThan(r.outputs.initialLoss);
    expect(values(r, 'updated_states')[0]).toBe(2);
  });
  test('all fifteen required own scalar fields and inactive inputs validate; detached replay', () => {
    const bounds: Record<string, [number, number]> = { x0: [-4, 4], x1: [-4, 4], x2: [-4, 4], wx: [-2, 2], wh: [-2, 2], b: [-2, 2], h0: [-2, 2], T: [1, 3], activation: [0, 1], order: [0, 5], v: [-2, 2], c: [-2, 2], y: [-2, 2], eta: [0, 1], horizon: [1, 3] };
    fields(deriveIV20, DEFAULT_IV20, bounds, ['T', 'activation', 'order', 'horizon']);
    fixture.badPatches.forEach(p => rejected(deriveIV20, { ...DEFAULT_IV20, ...p })); detachedTrace(deriveIV20, DEFAULT_IV20, { horizon: 1, order: 5 });
  });
});
