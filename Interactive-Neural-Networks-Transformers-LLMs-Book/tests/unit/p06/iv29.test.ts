import { describe, expect, test } from 'vitest';
import f27 from '../../../fixtures/p06/iv27.json';
import f28 from '../../../fixtures/p06/iv28.json';
import fixture from '../../../fixtures/p06/iv29.json';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';
import { DEFAULT_IV29, deriveIV29 } from '../../../src/parts/p06/model/iv29';
import { attendHeads, headState, headTrace, joinHeads, projectHeads } from '../../../src/parts/p06/model/heads';
import { boundaries, byId, close, defined, detachedTrace, EPS, exact, fullContract, polynomial, rejected, values, type AttentionCase } from './support';

describe('IV29 head concatenation and independent output polynomials — UNRUN', () => {
  test.each(fixture.cases)('$id', example => {
    const upstream = f28.cases[example.attentionCase] as unknown as AttentionCase;
    const s = { ...DEFAULT_IV29, ...f27.cases[upstream.projectionCase || 0].patch, ...upstream.patch, ...example.patch };
    const r = defined(deriveIV29, s); fullContract(r, s, 29); exact(values(r, 'WO'), example.WO);
    exact(values(r, 'C').slice(0, example.firstC.length), example.firstC);
    example.firstY.forEach((e, i) => close(values(r, 'Y')[i], e));
    const literals = example as unknown as { literalC?: number[]; literalY?: number[]; middleSigns?: number[]; lastY1?: number };
    if (literals.literalC) exact(values(r, 'C'), literals.literalC);
    if (literals.literalY) exact(values(r, 'Y'), literals.literalY);
    if (literals.middleSigns) expect(values(r, 'Y').slice(2, 4).map(Math.sign)).toEqual(literals.middleSigns);
    if (literals.lastY1 !== undefined) expect(values(r, 'Y')[5]).toBe(literals.lastY1);
    if (!Object.hasOwn(example.patch, 'T')) for (let t = 0; t < s.T; t++) for (let d = 0; d < 2; d++) {
      // Common-denominator polynomial; no use of rounded P or OHeads as truth.
      const Z = Array.from({ length: s.H }, (_, h) => polynomial(upstream.rows[h*s.T+t].denominator, s.Dk));
      let numerator = 0, scale = 0;
      for (let h = 0; h < s.H; h++) {
        let headNumerator = 0;
        for (let f = 0; f < s.Dv; f++) {
          const term = polynomial(upstream.rows[h*s.T+t].numerators[f], s.Dk)*values(r, 'WO')[(h*s.Dv+f)*2+d];
          headNumerator += term;
          const row = upstream.rows[h*s.T+t];
          scale += row.powers.reduce<number>((sum, power, j) => sum + (power === null ? 0 : Math.abs(upstream.VHeads[(h*s.T+j)*s.Dv+f]*values(r, 'WO')[(h*s.Dv+f)*2+d])*Math.exp(power/Math.sqrt(s.Dk))/Z[h]), 0);
        }
        numerator += headNumerator*Z.reduce((product, value, g) => g === h ? product : product*value, 1);
      }
      close(values(r, 'Y')[t*2+d], numerator/Z.reduce((a, b) => a*b, 1), scale);
    }
  });
  test('54 exact scalars, inactive WO checks and detached immutable saved values', () => {
    expect(Object.keys(DEFAULT_IV29)).toHaveLength(54); boundaries(deriveIV29, DEFAULT_IV29);
    fixture.badPatches.forEach(p => rejected(deriveIV29, { ...DEFAULT_IV29, ...p }));
    detachedTrace(deriveIV29, DEFAULT_IV29, { B: 2, T: 1, H: 1, Dk: 2, Dv: 2, wo111: -4 });
  });
  test('WO edits change only final projection, preserving actual concat and upstream paths', () => {
    const a = defined(deriveIV29, DEFAULT_IV29), b = defined(deriveIV29, { ...DEFAULT_IV29, wo101: 2 });
    for (const id of ['X', 'WQ', 'WK', 'WV', 'QHeads', 'KHeads', 'VHeads', 'raw', 'scores', 'allowed', 'logits', 'probabilities', 'OHeads', 'C']) expect(byId(a, id)).toEqual(byId(b, id));
    expect(values(a, 'Y')).not.toEqual(values(b, 'Y')); expect(values(a, 'Y')[3]).toBeLessThan(0);
    expect(values(a, 'Y')[0]+values(a, 'Y')[1]).toBe(2);
    const s = { ...DEFAULT_IV29, H: 1, Dv: 2, Dk: 2, wo000: 1, wo001: 0, wo010: 0, wo011: 1 };
    const identity = defined(deriveIV29, s), old = defined(deriveIV25, DEFAULT_IV25);
    exact(values(identity, 'OHeads'), values(old, 'O')); exact(values(identity, 'Y'), values(old, 'O'));
    expect(values(defined(deriveIV29, { ...s, wo001: 1, wo010: .5, wo011: 0 }), 'Y')).not.toEqual(values(old, 'O'));
  });
  test('all dimensions, T1, B2 and exact head-to-concat map preserve parameter row identity', () => {
    for (const H of [1, 2]) for (const Dk of [1, 2]) for (const Dv of [1, 2]) {
      const s = { ...DEFAULT_IV29, B: 2, T: 1, H, Dk, Dv }, r = defined(deriveIV29, s); fullContract(r, s, 29);
      exact(values(r, 'OHeads'), values(r, 'VHeads'));
      const trace = headTrace(), p = projectHeads(headState(s, 29), trace), a = attendHeads(s, p, trace), joined = joinHeads(s, a, trace);
      expect(joined.tensors.map(t => t.id)).toEqual(['C', 'WO', 'Y']); expect(joined.aliases).not.toHaveProperty('oh0000'); expect(joined).not.toHaveProperty('probabilities');
    }
    const s = { ...DEFAULT_IV29, B: 2, Dv: 2 }, a = defined(deriveIV29, s), b = defined(deriveIV29, { ...s, x020: -4, x021: 3 });
    exact(values(a, 'Y').slice(0, 4), values(b, 'Y').slice(0, 4)); exact(values(a, 'Y').slice(6), values(b, 'Y').slice(6));
  });
  test('common shifts use only actual V/WO L1 gains plus declared arithmetic allowance', () => {
    const s = { ...DEFAULT_IV29, B: 2, Dv: 2, wv000: -2, wv100: 3, wo000: -2, wo110: 3 }, a = defined(deriveIV29, s);
    for (const shift of [-10000, 10000]) {
      const b = defined(deriveIV29, { ...s, shift }); fullContract(b, { ...s, shift }, 29);
      const V = values(a, 'VHeads'), WO = values(a, 'WO');
      for (let batch = 0; batch < s.B; batch++) for (let t = 0; t < s.T; t++) {
        const gains: number[] = [];
        for (let h = 0; h < s.H; h++) {
          const start = ((batch*s.H+h)*s.T+t)*s.T;
          const allowed = byId(a, 'allowed').values.slice(start, start+s.T);
          const magnitude = Math.max(...values(b, 'logits').slice(start, start+s.T).filter((_, j) => allowed[j]).map(Math.abs));
          const delta = 128*Number.EPSILON+8*Number.EPSILON*(1+magnitude);
          for (let j = 0; j < s.T; j++) {
            const actual = values(b, 'probabilities')[start+j], before = values(a, 'probabilities')[start+j];
            if (!allowed[j]) expect(actual).toBe(0); else expect(Math.abs(actual-before)).toBeLessThanOrEqual(delta);
          }
          for (let f = 0; f < s.Dv; f++) {
            const l1 = Array.from({ length: s.T }, (_, j) => Math.abs(V[((batch*s.H+h)*s.T+j)*s.Dv+f])).reduce((x, y) => x+y, 0);
            gains.push(delta*l1+EPS*Math.max(1, l1));
            const at = ((batch*s.H+h)*s.T+t)*s.Dv+f;
            expect(Math.abs(values(b, 'OHeads')[at]-values(a, 'OHeads')[at])).toBeLessThanOrEqual(gains.at(-1)!);
          }
        }
        for (let d = 0; d < 2; d++) {
          const propagated = gains.reduce((sum, gain, c) => sum+gain*Math.abs(WO[2*c+d]), 0);
          const scale = Array.from({ length: s.H*s.Dv }, (_, c) => Math.abs(values(a, 'C')[(batch*s.T+t)*s.H*s.Dv+c]*WO[2*c+d])).reduce((x, y) => x+y, 0);
          expect(Math.abs(values(b, 'Y')[(batch*s.T+t)*2+d]-values(a, 'Y')[(batch*s.T+t)*2+d])).toBeLessThanOrEqual(propagated+EPS*Math.max(1, scale));
        }
      }
    }
  });
});
