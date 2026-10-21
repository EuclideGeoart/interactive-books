import { describe, expect, it } from 'vitest';
import { DEFAULT_IV30, deriveIV30 } from '../../../src/parts/p07/model/iv30';

// L is linear in each individual X/W/b coordinate: central real truncation is zero.
// Predeclared conditioned-point roundoff budget, never fitted to executed output.
const EPS = Number.EPSILON;
function result(state: Record<string, number>) {
  const r = deriveIV30(state); expect(r.status).toBe('defined');
  if (r.status !== 'defined') throw new Error(r.reason);
  return r;
}
function partial(state: Record<string, number>, key: string) {
  const { B, T, residual } = state;
  if (key.startsWith('x')) {
    const [, b, t, d] = key.match(/^x(\d)(\d)(\d)$/)!;
    return state[`g${b}${t}0`] * state[`w${d}0`] + state[`g${b}${t}1`] * state[`w${d}1`] + residual * state[`g${b}${t}${d}`];
  }
  if (key.startsWith('w')) {
    const [, d, e] = key.match(/^w(\d)(\d)$/)!; let sum = 0;
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) sum += state[`x${b}${t}${d}`] * state[`g${b}${t}${e}`];
    return sum;
  }
  const e = key.slice(1); let sum = 0;
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) sum += state[`g${b}${t}${e}`];
  return sum;
}
describe('Part VII residual scalar-probe V3 source — UNRUN', () => {
  for (const patch of [{}, { B: 2, T: 2, w00: -.5, w01: 1.5, w10: .25, w11: -.75, b0: .5, b1: -.25, g000: -1, g111: .5 }])
    for (const residual of [0, 1]) for (const h of [2 ** -8, 2 ** -12, 2 ** -16]) it(`probe partials ${JSON.stringify(patch)}, residual=${residual}, h=${h}`, () => {
      const s: Record<string, number> = { ...DEFAULT_IV30, ...patch, residual }, r = result(s);
      const keys = ['w00', 'w01', 'w10', 'w11', 'b0', 'b1'];
      for (let b = 0; b < s.B; b++) for (let t = 0; t < s.T; t++) for (let d = 0; d < 2; d++) keys.push(`x${b}${t}${d}`);
      for (const key of keys) {
        const plus = result({ ...s, [key]: s[key] + h }).outputs.L, minus = result({ ...s, [key]: s[key] - h }).outputs.L;
        const expected = partial(s, key), difference = (plus - minus) / (2 * h);
        const alias = key.startsWith('x') ? `d${key}` : `g${key}`;
        expect(r.outputs[alias] === expected, key).toBe(true);
        expect(Math.abs(difference - expected), key).toBeLessThanOrEqual(256 * EPS * Math.max(1, Math.abs(plus) + Math.abs(minus)) / h);
      }
    });
  it('the identity branch can cancel or amplify the actual probe gradient', () => {
    for (const sign of [-1, 1]) {
      const s = { ...DEFAULT_IV30, w00: sign, w01: 0, w10: 0, w11: sign, residual: 1 }, r = result(s);
      for (let t = 0; t < s.T; t++) for (let d = 0; d < 2; d++) expect(r.outputs[`dx0${t}${d}`] === (sign + 1) * (s as Record<string, number>)[`g0${t}${d}`]).toBe(true);
    }
  });
});
