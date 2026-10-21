import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV30, deriveIV30 } from '../../../src/parts/p07/model/iv30';
import { DEFAULT_IV31, deriveIV31 } from '../../../src/parts/p07/model/iv31';
type Defined = Extract<NumericalResult, { status: 'defined' }>;
const numeric = (r: Defined) => JSON.parse(JSON.stringify({ outputs: r.outputs, steps: r.steps.map(s => ({ id: s.id, inputs: s.inputs, outputs: s.outputs, state: s.state })), tensors: r.tensors.map(t => ({ id: t.id, shape: t.shape, axes: t.axes, dtype: t.dtype, values: t.values, precision: t.precision })) }));
function exactField(path: string, record: any) {
  if (/^outputs\.(B|T|epsilon|setup_.*|mu\d\d|var\d\d|ms\d\d)$/.test(path)) return true;
  const step = path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
  if (step) {
    const id = record.steps[Number(step[1])].id, key = step[3];
    if (id === 'setup') return true;
    if (id.endsWith('_statistics')) return step[2] === 'inputs' || key !== 'denominator';
    if (step[2] === 'inputs') return key !== 'denominator';
  }
  const tensor = path.match(/^tensors\.(\d+)\.(.+)$/);
  return !!tensor && (tensor[2].startsWith('shape.') || tensor[2] === 'precision' || tensor[2].startsWith('values.') && ['X', 'gamma', 'beta', 'mean', 'variance', 'centered', 'meanSquare'].includes(record.tensors[Number(tensor[1])].id));
}
// Fixed conditioned cases: exact dyadic/algebraic records; 512eps for sqrt/division
// chains, with relative-only tiny nonzero comparisons. No tolerance fitting or run.
function compare(actual: any, expected: any, record: any, exact: boolean, path = '') {
  if (typeof expected === 'number') {
    expect(typeof actual, path).toBe('number'); expect(Number.isFinite(actual), path).toBe(true);
    if (exact || exactField(path, record) || expected === 0 || actual === expected) { expect(actual === expected, path).toBe(true); return; }
    const scale = Math.max(Math.abs(actual), Math.abs(expected)), budget = 512 * Number.EPSILON;
    if (scale < 1e-12) { expect(actual !== 0, path).toBe(true); expect(Math.abs(actual - expected), path).toBeLessThanOrEqual(budget * scale); }
    else expect(Math.abs(actual - expected), path).toBeLessThanOrEqual(budget * Math.max(1, scale));
    return;
  }
  if (expected === null || typeof expected !== 'object') { expect(actual, path).toBe(expected); return; }
  expect(Array.isArray(actual), path).toBe(Array.isArray(expected)); expect(Object.keys(actual), path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) compare(actual[key], expected[key], record, exact, path ? `${path}.${key}` : key);
}
const cases = [
  { id: '30', initial: DEFAULT_IV30, derive: deriveIV30, patches: [{}, { residual: 0 }, { B: 2, T: 1 }, { B: 2, T: 2, w00: -.5, w01: 1.5, w10: .25, w11: -.75, b0: .5, b1: -.25, g000: -1, g111: .5 }, { w00: -1, w01: 0, w10: 0, w11: -1 }, { w00: 1, w01: 0, w10: 0, w11: 1 }] },
  { id: '31', initial: DEFAULT_IV31, derive: deriveIV31, patches: [{}, { B: 2, T: 2 }, { T: 1, x000: 0, x001: 0 }, { T: 1, x000: 2, x001: 2, beta0: .5, beta1: -.5 }, { gamma0: -.5, gamma1: 2, beta0: .25, beta1: -.5, epsilon: 1e-8 }, { T: 1, gamma0: 1e-13, gamma1: 1e-13 }, { T: 1, x000: -3, x001: 1, epsilon: .25 }, { epsilon: 0 }] },
];
describe('Part VII A complete canonical Python/TS record parity — UNRUN', () => {
  for (const entry of cases) for (const [index, patch] of entry.patches.entries()) it(`IV-${entry.id} case ${index}`, () => {
    const state = { ...entry.initial, ...patch } as Record<string, number>, ts = entry.derive(state);
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', `code/python/p07/iv${entry.id}.py`, JSON.stringify(state)], { encoding: 'utf8' });
    expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0);
    const python = JSON.parse(run.stdout); expect(python.status).toBe(ts.status);
    if (ts.status === 'unavailable') { expect(python.code).toBe(ts.code); expect(python.reason).toBeTruthy(); return; }
    const expected = numeric(ts); compare(numeric(python), expected, expected, entry.id === '30');
  });
});
