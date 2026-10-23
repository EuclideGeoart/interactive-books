// SOURCE ONLY — actual-source provisional bindings; every import/capture/process/assertion UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { ROOT, python } from '../p13/a_support';
import { transport } from '../p13/float_support';
import { DEFAULT_IV63, deriveIV63 } from '../../../src/parts/p15/model/iv63';

const authority = resolve(ROOT, 'oracle/p15/iv63_exact.py');
function capture(state: any): any {
  const actual: any = deriveIV63(state); // Capture once; actual whole record is the supplied baseline.
  const report = JSON.parse(python([authority, '--verify', '-'], transport({ state, record: actual })));
  expect(report).toEqual({ status: 'verified', chapter: 'IV-63', scope: 'complete-ordered-public-record',
    frames: actual.steps.length, tensors: actual.tensors.length,
    outputs: Object.keys(actual.outputs).length, texts: Object.keys(actual.texts).length });
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(actual.status).toBe('defined'); return actual;
}
function values(record: any, suffix: string): number[] {
  const tensor = record.tensors.find((t: any) => t.id === 'quantization_' + suffix);
  expect(tensor, suffix).toBeDefined(); return tensor.values;
}
function words(actual: number[], expected: number[]) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((value, i) => expect(Object.is(value, expected[i]), `WORD ${i}`).toBe(true));
}
const zero = { ...DEFAULT_IV63, w00: 0, w01: 0, w10: 0, w11: 0, w20: 0, w21: 0 };
it('computes every default clipping/fit/code/product/partial and independent error reduction after full admission — UNRUN', () => {
  const r = capture(DEFAULT_IV63);
  words(values(r, 'g0_Calibration'), [-1, 2, 3, 1]);
  expect(values(r, 'g0_ZeroPoint')).toEqual([1]); expect(values(r, 'Codes')).toEqual([0, 1, 1, 1, 3, 2]);
  words(values(r, 'WReconstructed'), [-1, 0, 0, 0, 2, 1]);
  expect(values(r, 'ClipFlags')).toEqual([0, 0, 0, 0, 0, 0]); expect(values(r, 'Counts')).toEqual([0, 0, 1, 1, 3]);
  words(values(r, 'original_Products'), [-1, 0.25, 0, 1, -2, -0.75]);
  words(values(r, 'original_Partials'), [-1, 0.25, -1, 1.25, -3, 0.5]);
  words(values(r, 'original_Y'), [-3, 0.5]); words(values(r, 'clipped_Y'), [-3, 0.5]);
  words(values(r, 'reconstructed_Products'), [-1, 0, 0, 0, -2, -1]);
  words(values(r, 'reconstructed_Partials'), [-1, 0, -1, 0, -3, -1]);
  words(values(r, 'reconstructed_Y'), [-3, -1]);
  words(values(r, 'weight_total_Difference'), [0, -0.25, 0, -0.5, 0, 0.25]);
  words(values(r, 'weight_total_Squares'), [0, 1 / 16, 0, 1 / 4, 0, 1 / 16]);
  words(values(r, 'weight_total_Summary'), [3 / 8, 1 / 2]);
  words(values(r, 'output_total_Difference'), [0, -1.5]); words(values(r, 'output_total_Summary'), [9 / 4, 1.5]);
  expect(r.steps.at(-1).id).toBe('finish');
  expect(r.outputs.expCalls).toBe(0); expect(r.outputs.sqrtCalls).toBe(0); expect(r.outputs.nativeElementaryCalls).toBe(0);
}, 300_000);
it('keeps original, clipped and reconstructed references distinct when errors cancel — UNRUN', () => {
  const r = capture({ ...DEFAULT_IV63, clip: 0.75 });
  words(values(r, 'WClipped'), [-0.75, 0.25, 0, 0.5, 0.75, 0.75]);
  words(values(r, 'g0_Calibration'), [-0.75, 0.75, 1.5, 0.5]);
  expect(values(r, 'Codes')).toEqual([0, 2, 2, 3, 3, 3]);
  expect(values(r, 'Counts')).toEqual([2, 2, 1, 3, 2]);
  words(values(r, 'WReconstructed'), [-1, 0, 0, 0.5, 0.5, 0.5]);
  words(values(r, 'original_Y'), [-3, 0.5]);
  words(values(r, 'clipped_Y'), [-1.5, 0.5]); words(values(r, 'reconstructed_Y'), [-1.5, 0.5]);
  words(values(r, 'weight_clipping_Summary'), [13 / 8, 5 / 4]);
  words(values(r, 'weight_quantization_Summary'), [1 / 4, 1 / 4]);
  words(values(r, 'weight_total_Summary'), [19 / 8, 3 / 2]);
  words(values(r, 'output_clipping_Difference'), [1.5, 0]);
  words(values(r, 'output_quantization_Difference'), [0, 0]); words(values(r, 'output_total_Difference'), [1.5, 0]);
  words(values(r, 'output_quantization_Summary'), [0, 0]); words(values(r, 'output_total_Summary'), [9 / 4, 1.5]);
}, 300_000);
it('per-output scaling recomputes the actual groups and exactly reconstructs this numerical default — UNRUN', () => {
  const r = capture({ ...DEFAULT_IV63, mode: 1 });
  expect(values(r, 'g0_Members')).toEqual([0, 2, 4]); expect(values(r, 'g1_Members')).toEqual([1, 3, 5]);
  words(values(r, 'g0_Calibration'), [-1, 2, 3, 1]); words(values(r, 'g1_Calibration'), [0, 0.75, 0.75, 0.25]);
  expect(values(r, 'g0_ZeroPoint')).toEqual([1]); expect(values(r, 'g1_ZeroPoint')).toEqual([0]);
  words(values(r, 'WReconstructed'), [-1, 0.25, 0, 0.5, 2, 0.75]);
  words(values(r, 'reconstructed_Y'), [-3, 0.5]);
  words(values(r, 'weight_total_Summary'), [0, 0]); words(values(r, 'output_total_Summary'), [0, 0]);
}, 300_000);
it('separates strict saturation, endpoint occupancy and an assigned zero-group convention — UNRUN', () => {
  const r = capture({ ...zero, mode: 1, w00: -1.5, w10: 0, w20: 1.5, x0: 1, x1: 1, x2: 1 });
  words(values(r, 'g0_Calibration'), [-1.5, 1.5, 3, 1]); expect(values(r, 'g0_ZeroPoint')).toEqual([2]);
  expect(values(r, 'Codes')).toEqual([0, 0, 2, 0, 3, 0]);
  words(values(r, 'WReconstructed'), [-2, 0, 0, 0, 1, 0]); words(values(r, 'reconstructed_Y'), [-1, 0]);
  expect(values(r, 'Counts')).toEqual([0, 1, 4, 1, 4]); expect(values(r, 'g1_ZeroGroup')).toEqual([1]);
  for (const suffix of ['ZeroPointOperands', 'RoundedZero', 'Scaled', 'IntegerStages']) {
    expect(r.tensors.some((t: any) => t.id === 'quantization_g1_' + suffix)).toBe(false);
    expect(r.texts.uncomputed.some((reason: string) => reason.startsWith('quantization_g1_' + suffix + ':'))).toBe(true);
  }
  expect(r.steps.some((f: any) => f.id === 'quantization_g1_zero_point')).toBe(false);
  expect(r.steps.filter((f: any) => f.id.startsWith('quantization_g1_policy_'))).toHaveLength(3);
}, 300_000);
it('rounds the STORED scale quotient before the integer tie decision instead of using the ideal rational code — UNRUN', () => {
  const r = capture({ ...zero, w10: 1 - 2 ** -53, w20: 2, x0: 0, x1: 1, x2: 0 });
  const s = 6004799503160661 / 2 ** 53; // Independently hand-derived exact stored scale D/2**53.
  words(values(r, 'g0_Calibration'), [0, 2, 2, s]);
  expect(values(r, 'g0_Scaled')[2]).toBe(1.5); expect(values(r, 'g0_IntegerStages').slice(8, 12)).toEqual([2, 2, 2, 2]);
  expect(values(r, 'Codes')).toEqual([0, 0, 2, 0, 3, 0]); words(values(r, 'reconstructed_Y'), [2 * s, 0]);
}, 300_000);
it('retains a nonzero residual and maxAbs when an actual squared error rounds to zero — UNRUN', () => {
  const u = Number.MIN_VALUE, r = capture({ ...zero, w10: u, w20: 6 * u, x0: 0, x1: 1, x2: 0 });
  words(values(r, 'g0_Calibration'), [0, 6 * u, 6 * u, 2 * u]);
  expect(values(r, 'Codes')).toEqual([0, 0, 0, 0, 3, 0]);
  expect(values(r, 'weight_total_Difference')[2]).toBe(-u);
  expect(values(r, 'weight_total_Squares')[2]).toBe(0);
  expect(values(r, 'weight_total_SquaredUnderflow')[2]).toBe(1);
  words(values(r, 'weight_total_Summary'), [0, u]);
  words(values(r, 'output_total_Difference'), [-u, 0]); expect(values(r, 'output_total_SquaredUnderflow')).toEqual([1, 0]);
  words(values(r, 'output_total_Summary'), [0, u]);
}, 300_000);
it('exposes cancellation: smaller weight SSE can produce larger current-output SSE — UNRUN', () => {
  const state = { ...DEFAULT_IV63, w00: -1, w01: -0.5, w10: 0.5, w11: 0.25, w20: 2, w21: 1 };
  const global = capture(state), channel = capture({ ...state, mode: 1 });
  words(values(global, 'original_Y'), [-2, -1]); words(values(global, 'reconstructed_Y'), [-3, -1]);
  words(values(channel, 'reconstructed_Y'), [-3, -1.5]);
  expect(values(global, 'weight_total_Summary')[0]).toBe(9 / 16); expect(values(channel, 'weight_total_Summary')[0]).toBe(5 / 16);
  expect(values(global, 'output_total_Summary')[0]).toBe(1); expect(values(channel, 'output_total_Summary')[0]).toBe(5 / 4);
  const zeroInput = capture({ ...DEFAULT_IV63, x0: 0, x1: 0, x2: 0 });
  expect(values(zeroInput, 'weight_total_Summary')[0]).toBe(3 / 8); expect(values(zeroInput, 'output_total_Summary')[0]).toBe(0);
}, 300_000);
it('binds actual variable group/zero omission inventories and frame aliases across all policy branches — UNRUN', () => {
  for (const state of [DEFAULT_IV63, zero, { ...DEFAULT_IV63, mode: 1 }, { ...zero, mode: 1 },
    { ...DEFAULT_IV63, mode: 1, w01: 0, w11: 0, w21: 0 }]) {
    const r = capture(state), G = state.mode === 0 ? 1 : 2;
    const H = Array.from({ length: G }, (_, g) => values(r, `g${g}_ZeroGroup`)[0]).filter(z => z === 0).length;
    const M = G === 1 ? 6 * H : 3 * H;
    expect(r.steps).toHaveLength(63 + 3 * G + H); expect(r.tensors).toHaveLength(55 + 7 * G + 4 * H);
    expect(r.tensors.reduce((sum: number, t: any) => sum + t.values.length, 0)).toBe(302 + 12 * G + 3 * H + 5 * M);
    expect(Object.keys(r.outputs)).toHaveLength(279 + 9 * G + 3 * H + 4 * M); expect(Object.keys(r.texts)).toHaveLength(23);
    expect(Object.keys(r.outputs).slice(16)).toEqual(r.steps.flatMap((f: any) => Object.keys(f.outputs).map(key => f.id + '_' + key)));
    for (const f of r.steps) for (const [key, value] of Object.entries(f.outputs)) expect(Object.is(r.outputs[f.id + '_' + key], value)).toBe(true);
    for (const t of r.tensors) expect(t.precision).toBe(t.dtype === 'int32' ? 0 : 8);
  }
}, 300_000);
