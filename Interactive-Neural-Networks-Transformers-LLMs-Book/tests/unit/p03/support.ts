import { expect } from 'vitest';
import { recordContract, rejectMalformedScalars, rejected, type Derive } from '../p01/support';
export { byId, defined, exact, rational, rejected } from '../p01/support';
export { detachedTrace } from '../p02/vector-test-support';

// Fixed before execution: short conditioned records only; no absolute tail eraser.
export function rounded(actual: number | boolean, expected: number) {
  expect(typeof actual).toBe('number');
  if (typeof actual !== 'number') throw new Error('Expected numeric record.');
  expect(Number.isFinite(actual)).toBe(true);
  if (expected === 0 || actual === expected) { expect(actual === expected).toBe(true); return; }
  const scale = Math.max(Math.abs(actual), Math.abs(expected));
  if (scale < 1e-12) expect(actual !== 0).toBe(true);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(128 * Number.EPSILON * (scale < 1e-12 ? scale : Math.max(1, scale)));
}

export function contract(result: Parameters<typeof recordContract>[0]) {
  // Reuse the prior float-record checker; discrete IDs receive their own checks.
  recordContract({ ...result, tensors: result.tensors.filter(t => t.dtype === 'float64') });
  expect(new Set(result.tensors.map(t => t.id)).size).toBe(result.tensors.length);
  for (const tensor of result.tensors) if (tensor.dtype !== 'float64') {
    expect(tensor.dtype).toBe('int32');
    expect(tensor.id).toBe('ids');
    expect(tensor.shape).toHaveLength(2);
    expect(tensor.axes).toEqual(['B', 'T']);
    expect(tensor.values).toHaveLength(tensor.shape[0] * tensor.shape[1]);
    expect(tensor.values.every(v => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 2)).toBe(true);
    expect(tensor.precision).toBeGreaterThan(0);
    expect(tensor.provenance.length).toBeGreaterThan(0);
  }
}

export function fields(derive: Derive, defaults: Record<string, number>, bounds: Record<string, [number, number]>, integers: string[] = []) {
  rejectMalformedScalars(derive, defaults);
  for (const key of Object.keys(defaults)) {
    const inherited = Object.assign(Object.create({ [key]: defaults[key] }), defaults);
    delete inherited[key]; rejected(derive, inherited);
    rejected(derive, { ...defaults, [key]: Array(2) });
    const [low, high] = bounds[key];
    for (const value of [low - 0.001, high + 0.001]) rejected(derive, { ...defaults, [key]: value });
    if (integers.includes(key)) rejected(derive, { ...defaults, [key]: low + 0.5 });
  }
  rejected(derive, { ...defaults, extra: 0 });
  rejected(derive, { ...defaults, [Symbol('extra')]: 0 });
  rejected(derive, Array(Object.keys(defaults).length));
  rejected(derive, new Map(Object.entries(defaults)));
}
