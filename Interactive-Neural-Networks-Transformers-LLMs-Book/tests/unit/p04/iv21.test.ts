import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p04/iv21.json';
import { DEFAULT_IV21, deriveIV21 } from '../../../src/parts/p04/model/iv21';
import { byId, contract, defined, detachedTrace, exact, fields, realTanh, rejected, relative, rounded, values } from './support';

describe('IV21 actual independent chains and signed path products — authored, unexecuted', () => {
  test('exact five-field default', () => { expect(DEFAULT_IV21).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV21)).toHaveLength(5); });
  test.each(fixture.cases)('$id: literal linear closed powers and complete actual histories', example => {
    const s = { ...DEFAULT_IV21, ...example.patch }, r = defined(deriveIV21, s); contract(r);
    exact(r.outputs.finalPlain, example.plainFinal); exact(r.outputs.finalGate, example.gateFinal);
    exact(r.outputs.sensitivityPlain, example.plainFinal); exact(r.outputs.sensitivityGate, example.gateFinal);
    const k = s.f + (1 - s.f) * s.alpha;
    for (let t = 0; t <= s.T; t++) {
      expect(values(r, 'plainStates')[t]).toBe(s.h0 * s.alpha ** t); expect(values(r, 'plainSensitivity')[t]).toBe(s.alpha ** t);
      expect(values(r, 'gateStates')[t]).toBe(s.h0 * k ** t); expect(values(r, 'gateSensitivity')[t]).toBe(k ** t);
    }
    expect(values(r, 'plainLocalJacobian')).toEqual(Array(s.T).fill(s.alpha)); expect(values(r, 'gateLocalJacobian')).toEqual(Array(s.T).fill(k));
    expect(r.steps).toHaveLength(1 + 2 * s.T); expect(r.steps.every(s => s.state === undefined)).toBe(true);
    for (const id of ['plainStates', 'gateStates', 'plainSensitivity', 'gateSensitivity']) { expect(byId(r, id).shape).toEqual([s.T + 1]); expect(byId(r, id).axes).toEqual(['State']); }
    for (const id of ['plainLocalJacobian', 'gateLocalJacobian']) { expect(byId(r, id).shape).toEqual([s.T, 1, 1]); expect(byId(r, id).axes).toEqual(['T', 'OutputH', 'InputH']); }
  });
  test('two nonzero gate paths cancel exactly at alpha=-3 and f=3/4', () => {
    const r = defined(deriveIV21, { ...DEFAULT_IV21, alpha: -3, T: 3 });
    expect(r.outputs.finalPlain).toBe(-27); expect(r.outputs.finalGate === 0).toBe(true);
    expect(values(r, 'gateLocalJacobian').every(v => v === 0)).toBe(true);
    expect(values(r, 'gateSensitivity')).toEqual([1, 0, 0, 0]);
    const first = r.steps.find(s => s.id === 'gate_1')!;
    expect(first.outputs.retained).toBe(0.75); expect(first.outputs.weightedCandidate).toBe(-0.75);
    expect(first.outputs.candidateJacobian).toBe(-3); expect(first.outputs.weightedJacobian).toBe(-0.75);
  });
  test('sensitivity is not state; zero initial states may retain nonzero derivatives', () => {
    for (const h0 of [0, -2]) {
      const r = defined(deriveIV21, { ...DEFAULT_IV21, h0, T: 3 });
      expect(r.outputs.sensitivityPlain).toBe(1 / 8); expect(r.outputs.sensitivityGate).toBe(343 / 512);
      expect(r.outputs.finalPlain).toBe(h0 / 8); expect(r.outputs.finalGate).toBe(h0 * 343 / 512);
    }
  });
  test('every nonlinear branch uses its own candidate and actual local Jacobian product', () => {
    const r = defined(deriveIV21, { ...DEFAULT_IV21, activation: 1, T: 3 });
    for (const branch of ['plain', 'gate']) {
      let expected = 1, product = 1;
      for (let t = 1; t <= 3; t++) {
        const row = r.steps.find(s => s.id === `${branch}_${t}`)!, f = branch === 'plain' ? 0 : 0.75;
        rounded(row.inputs.previousState, expected);
        const candidate = realTanh(0.5 * expected);
        rounded(row.outputs.candidate, candidate.value);
        expected = f * expected + (1 - f) * candidate.value;
        rounded(row.outputs.state, expected, 512);
        const slope = 1 - row.outputs.candidate * row.outputs.candidate;
        expect(row.outputs.activationSlope).toBe(slope);
        expect(row.outputs.localJacobian).toBe(f + (1 - f) * (0.5 * slope));
        product *= row.outputs.localJacobian; expect(row.outputs.sensitivity).toBe(product);
        relative(values(r, `${branch}Sensitivity`)[t], product);
      }
    }
    const plain = r.steps.find(s => s.id === 'plain_2')!, gate = r.steps.find(s => s.id === 'gate_2')!;
    expect(gate.inputs.previousState).not.toBe(plain.inputs.previousState); expect(gate.outputs.product).not.toBe(plain.outputs.product);
  });
  test('f0 exact branch equality, f1 exact identity with candidate still computed in nonlinear mode', () => {
    const zero = defined(deriveIV21, { ...DEFAULT_IV21, activation: 1, f: 0 });
    expect(values(zero, 'plainStates')).toEqual(values(zero, 'gateStates')); expect(values(zero, 'plainSensitivity')).toEqual(values(zero, 'gateSensitivity'));
    const identity = defined(deriveIV21, { ...DEFAULT_IV21, activation: 1, f: 1, h0: -2, T: 16 });
    expect(values(identity, 'gateStates')).toEqual(Array(17).fill(-2)); expect(values(identity, 'gateSensitivity')).toEqual(Array(17).fill(1));
    expect(identity.steps.filter(s => s.id.startsWith('gate_'))).toHaveLength(16);
    expect(identity.steps.find(s => s.id === 'gate_16')!.outputs.candidate).not.toBe(-2);
  });
  test('saturation distinguishes a positive real exp tail from an exact stored-slope zero', () => {
    const r = defined(deriveIV21, { ...DEFAULT_IV21, activation: 1, h0: 10, alpha: 4, T: 2 });
    const row = r.steps.find(s => s.id === 'plain_1')!;
    expect(row.outputs.product).toBe(40); expect(row.outputs.candidate).toBe(1); expect(row.outputs.activationSlope === 0).toBe(true);
    expect(values(r, 'plainSensitivity').slice(1).every(v => v === 0)).toBe(true);
    const tail = realTanh(40).slope; expect(tail).toBeGreaterThan(1e-35); expect(tail).toBeLessThan(1e-33);
    // Real tail is retained as separate authority; no rounded absolute-zero comparison.
    expect(r.steps.find(s => s.id === 'gate_1')!.outputs.localJacobian).toBe(0.75);
  });
  test('full field, finite bound and integer contracts; deterministic detached trace', () => {
    fields(deriveIV21, DEFAULT_IV21, { h0: [-10, 10], alpha: [-4, 4], T: [1, 16], f: [0, 1], activation: [0, 1] }, ['T', 'activation']);
    fixture.badPatches.forEach(p => rejected(deriveIV21, { ...DEFAULT_IV21, ...p })); detachedTrace(deriveIV21, DEFAULT_IV21, { alpha: -2, T: 16, f: 1 });
  });
});
