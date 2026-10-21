import { describe, expect, it } from 'vitest';
import { DEFAULT_IV32, deriveIV32 } from '../../../src/parts/p07/model/iv32';
import type { NumericalResult } from '../../../src/platform/numerics';
type Defined = Extract<NumericalResult, { status: 'defined' }>;
function result(state: Record<string, number>): Defined {
  const r = deriveIV32(state); expect(r.status).toBe('defined');
  if (r.status !== 'defined') throw new Error(r.reason); return r;
}
const values = (r: Defined, id: string) => r.tensors.find(t => t.id === id)!.values as number[];
const probe = (r: Defined, g: readonly number[]) => values(r, 'F').reduce((sum, v, i) => sum + g[i % 2] * v, 0);
// Within a fixed ReLU region the probe is linear in each input coordinate.
// Real central truncation is zero; never differentiate across a kink.
describe('position-wise FFN V3 in fixed activation regions — UNRUN', () => {
  const initial: Record<string, number> = { ...DEFAULT_IV32, B: 1, T: 2, x000: 2, x001: -1, x010: -1, x011: 2 };
  const derivatives = [[.625, -.125, 0, .25], [.125, -.375, 0, -1]];
  for (const [index, g] of [[1, -.5], [-.5, 2]].entries()) for (const h of [2 ** -8, 2 ** -12, 2 ** -16]) it(`probe ${index}, h=${h}`, () => {
    const r = result(initial), Z = values(r, 'Z'), active = Z.map(z => z > 0);
    expect(Z.every(z => Math.abs(z) >= 1)).toBe(true);
    for (let t = 0; t < 2; t++) for (let d = 0; d < 2; d++) {
      let analytic = 0;
      for (let m = 0; m < 3; m++) {
        const z = initial[`x0${t}0`] * initial[`f10${m}`] + initial[`x0${t}1`] * initial[`f11${m}`] + initial[`fb1${m}`];
        if (z > 0) analytic += initial[`f1${d}${m}`] * (initial[`f2${m}0`] * g[0] + initial[`f2${m}1`] * g[1]);
      }
      expect(analytic === derivatives[index][t * 2 + d]).toBe(true);
      const key = `x0${t}${d}`, plus = result({ ...initial, [key]: initial[key] + h }), minus = result({ ...initial, [key]: initial[key] - h });
      expect(values(plus, 'Z').map(z => z > 0)).toEqual(active); expect(values(minus, 'Z').map(z => z > 0)).toEqual(active);
      const a = probe(plus, g), b = probe(minus, g), difference = (a - b) / (2 * h);
      expect(Math.abs(difference - analytic)).toBeLessThanOrEqual(256 * Number.EPSILON * Math.max(1, Math.abs(a) + Math.abs(b)) / h);
    }
  });
});
