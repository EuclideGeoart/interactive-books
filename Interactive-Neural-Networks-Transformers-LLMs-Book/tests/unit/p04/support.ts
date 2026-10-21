import { expect } from 'vitest';
import { byId, defined, recordContract } from '../p01/support';
export { byId, defined, exact, rational, rejected } from '../p01/support';
export { fields } from '../p03/support';
export { detachedTrace } from '../p02/vector-test-support';
export type Result = ReturnType<typeof defined>;
export const values = (r: Result, id: string) => byId(r, id).values as number[];
export function array(r: Result, id: string, expected: readonly string[]) {
  const actual = values(r, id);
  expect(actual).toHaveLength(expected.length);
  expected.forEach((v, i) => { const [a, b = '1'] = v.split('/'); expect(actual[i] === Number(a) / Number(b)).toBe(true); });
}
export function contract(r: Result) {
  recordContract({ ...r, tensors: r.tensors.filter(t => t.dtype === 'float64') });
  expect(new Set(r.tensors.map(t => t.id)).size).toBe(r.tensors.length);
  for (const t of r.tensors.filter(t => t.dtype !== 'float64')) {
    expect(t.dtype).toBe('int32'); expect(t.id).toMatch(/^(initial_|updated_)?sourceIds$/);
    expect(t.shape).toEqual([3]); expect(t.axes).toEqual(['Position']);
    expect([...t.values].sort()).toEqual([0, 1, 2]); expect(t.provenance.length).toBeGreaterThan(0);
  }
}
// Fixed before execution: short conditioned exp/tanh paths only. Tiny nonzero
// values use relative-only error; exact algebraic zeros remain exact.
export function rounded(actual: number, expected: number, eps = 256) {
  expect(Number.isFinite(actual)).toBe(true);
  if (actual === expected || expected === 0) { expect(actual === expected).toBe(true); return; }
  const scale = Math.max(Math.abs(actual), Math.abs(expected));
  if (scale < 1e-12) expect(actual !== 0).toBe(true);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(eps * Number.EPSILON * (scale < 1e-12 ? scale : Math.max(1, scale)));
}
export function relative(actual: number, expected: number) {
  if (expected === 0) { expect(actual === 0).toBe(true); return; }
  expect(actual !== 0).toBe(true);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(512 * Number.EPSILON * Math.abs(expected));
}
export function realTanh(z: number) {
  const q = Math.exp(-2 * Math.abs(z)), magnitude = (1 - q) / (1 + q);
  return { value: z < 0 ? -magnitude : magnitude, slope: 4 * q / ((1 + q) * (1 + q)) };
}
