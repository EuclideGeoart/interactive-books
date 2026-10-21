import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv11.json';
import { DEFAULT_IV11, deriveIV11 } from '../../../src/parts/p02/model/iv11';
import { byId, defined, exact, recordContract, rejected } from '../p01/support';
import { detachedTrace } from './vector-test-support';
import { startingFields } from './optimizer-test-support';

const selectedRow = (result: ReturnType<typeof defined>) => {
  const rows = result.steps.filter(step => step.id.startsWith('sweep_') && step.outputs.selected === 1);
  expect(rows).toHaveLength(1);
  return rows[0];
};

describe('IV-11 independent quartic expansion and conservative kink diagnostics — authored, unexecuted', () => {
  test('exact default editor and literal dyadic diagnostic authorities', () => {
    expect(DEFAULT_IV11).toEqual(fixture.defaultState);
  });
  test.each(fixture.cases)('$id', example => {
    const state = { ...DEFAULT_IV11, ...example.patch };
    const result = defined(deriveIV11, state);
    recordContract(result);
    expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['analyticGradient', 'selectedH', 'loss', 'selectedComparisonValid']);
    const row = selectedRow(result);
    exact(result.outputs.analyticGradient, example.analytic);
    exact(row.outputs.lossPlus, example.plusLoss);
    exact(row.outputs.lossMinus, example.minusLoss);
    exact(row.outputs.central, example.central);
    exact(result.outputs.selectedLossPlus, example.plusLoss);
    exact(result.outputs.selectedLossMinus, example.minusLoss);
    exact(result.outputs.selectedCentral, example.central);
    expect(row.outputs.stepResolved).toBe(1);
    expect(row.outputs.comparisonValid).toBe(Number(example.smooth));
    expect(result.outputs.selectedComparisonValid).toBe(Number(example.smooth));
    if (state.mode === 0) {
      exact(row.outputs.truncationMagnitude, example.truncation!);
      exact(result.outputs.selectedTruncationMagnitude, example.truncation!);
    } else {
      expect(row.outputs).not.toHaveProperty('truncationMagnitude');
      expect(result.outputs).not.toHaveProperty('selectedTruncationMagnitude');
    }
    if (example.smooth) {
      expect(row.explanation).toContain('Resolved smooth comparison');
      expect(row.outputs.absResidual).toBe(Math.abs(row.outputs.central - result.outputs.analyticGradient));
    } else {
      expect(row.outputs.activationBoundary).toBe(1);
      expect(row.explanation).toContain('Activation boundary');
      expect(row.outputs).not.toHaveProperty('absResidual');
      expect(result.outputs).not.toHaveProperty('selectedAbsResidual');
    }
    expect(result.steps.every(step => step.state === undefined)).toBe(true);
  });
  test('actual decimal h grid plus selected h; selected validity cannot be shadowed by the last row', () => {
    const result = defined(deriveIV11, DEFAULT_IV11);
    const rows = result.steps.filter(step => step.id.startsWith('sweep_'));
    expect(rows).toHaveLength(17);
    const grid = Array.from({ length: 16 }, (_, index) => Number(`1e-${index + 1}`));
    expect(rows.map(step => step.outputs.h)).toEqual([...grid, 1 / 8].sort((a, b) => b - a));
    expect(byId(result, 'sweepH').shape).toEqual([17, 1]);
    expect(byId(result, 'sweepH').axes).toEqual(['sweep_row', 'column']);
    expect(byId(result, 'sweepH').values).toEqual(rows.map(step => step.outputs.h));
    expect(result.outputs.selectedComparisonValid).toBe(1);
    expect(rows.at(-1)!.outputs.stepResolved).toBe(0);
    exact(result.outputs.selectedAbsResidual, '1/32');
    const residuals = rows.filter(step => step.outputs.comparisonValid === 1).flatMap(step => [step.outputs.h, step.outputs.absResidual]);
    expect(byId(result, 'smoothResiduals').values).toEqual(residuals);
    expect(byId(result, 'smoothResiduals').axes).toEqual(['valid_sweep_row', 'h_and_absolute_residual']);
    const existing = defined(deriveIV11, { ...DEFAULT_IV11, epsilon: 0.1 });
    expect(existing.steps.filter(step => step.id.startsWith('sweep_'))).toHaveLength(16);
    expect(selectedRow(existing).outputs.h).toBe(0.1);
  });
  test('lost perturbations are explicit and carry neither central nor accepted residual', () => {
    for (const example of fixture.binary64Cases) {
      const result = defined(deriveIV11, { ...DEFAULT_IV11, theta: example.theta, epsilon: example.epsilon });
      const row = selectedRow(result);
      expect(row.outputs.stepResolved).toBe(0);
      expect(row.outputs.comparisonValid).toBe(0);
      expect(row.explanation).toContain('Step unresolved');
      expect(row.outputs).not.toHaveProperty('central');
      expect(row.outputs).not.toHaveProperty('absResidual');
      expect(result.outputs.selectedComparisonValid).toBe(0);
      expect(result.outputs).not.toHaveProperty('selectedCentral');
      expect(result.outputs).not.toHaveProperty('selectedAbsResidual');
      recordContract(result);
    }
  });
  test('diagnostic perturbations beyond editor bounds are fresh, finite and unclamped', () => {
    const result = defined(deriveIV11, { ...DEFAULT_IV11, theta: 10, epsilon: 1 });
    const row = selectedRow(result);
    expect(row.outputs.thetaPlus).toBe(11);
    expect(row.outputs.thetaMinus).toBe(9);
    exact(row.outputs.lossPlus, '14641/2');
    exact(row.outputs.lossMinus, '6561/2');
    exact(row.outputs.central, '2020');
    exact(row.outputs.absResidual, '20');
    exact(row.outputs.truncationMagnitude, '20');
  });
  test('stored smooth zeros are genuine values; signed zeros share the conservative activation boundary', () => {
    const symmetric = defined(deriveIV11, { ...DEFAULT_IV11, theta: 0, y: 1 });
    exact(symmetric.outputs.selectedAbsResidual, '0');
    expect(selectedRow(symmetric).outputs.comparisonValid).toBe(1);
    expect(byId(symmetric, 'smoothResiduals').values).toContain(0);
    for (const theta of [0, -0]) for (const y of [0, 1]) {
      const result = defined(deriveIV11, { ...DEFAULT_IV11, mode: 1, theta, y });
      expect(selectedRow(result).outputs.activationBoundary).toBe(1);
      expect(result.outputs.selectedComparisonValid).toBe(0);
      expect(result.outputs).not.toHaveProperty('selectedAbsResidual');
      expect(result.tensors.some(tensor => tensor.id === 'smoothResiduals')).toBe(false);
      expect(result.steps[0].explanation).toContain('ReLU is nondifferentiable');
    }
  });
  test('required own fields, finite inputs, choices and bounds', () => {
    startingFields(deriveIV11, DEFAULT_IV11, { theta: [-10, 10], y: [-10, 10], mode: [0, 1], epsilon: [1e-16, 1] }, ['mode']);
    for (const patch of fixture.badPatches) rejected(deriveIV11, { ...DEFAULT_IV11, ...patch });
  });
  test('editing cannot mutate saved diagnostics', () => detachedTrace(deriveIV11, DEFAULT_IV11, { mode: 1, theta: 0, y: 1 }));
});
