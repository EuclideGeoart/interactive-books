import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p05/iv25.json';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';
import { boundaries, byId, defined, detachedTrace, rounded, shiftBudget, values } from './support';
import { fixtureValues, fullContract, type WeightedCase } from './b_support';

describe('IV25 independent weighted rational identities and full protected records — UNRUN', () => {
  test.each(fixture.cases as WeightedCase[])('$id', example => {
    const state = { ...DEFAULT_IV25, ...example.patch };
    fixtureValues(defined(deriveIV25, state), state, example);
  });
  test('exact 33-field causal defaults, inactive validation, detached replay', () => {
    expect(Object.keys(DEFAULT_IV25)).toHaveLength(33); expect(DEFAULT_IV25.mode).toBe(1);
    boundaries(deriveIV25, DEFAULT_IV25);
    detachedTrace(deriveIV25, DEFAULT_IV25, { B: 2, T: 1, Dk: 1, Dv: 1, shift: -10000 });
  });
  test('WV changes values and output alone; no hidden averaging or cross-feature coupling', () => {
    const a = defined(deriveIV25, DEFAULT_IV25), state = { ...DEFAULT_IV25, wv00: -2, wv10: 3 }, b = defined(deriveIV25, state);
    fullContract(b, state);
    for (const id of ['Q', 'K', 'raw', 'scores', 'allowed', 'logits', 'probabilities']) expect(byId(b, id)).toEqual(byId(a, id));
    expect(values(b, 'O')).not.toEqual(values(a, 'O'));
    for (let i = 0; i < 3; i++) {
      expect(values(b, 'O')[i * 2 + 1]).toBe(values(a, 'O')[i * 2 + 1]);
      rounded(values(b, 'O')[i * 2], -2 * values(a, 'O')[i * 2] + 3 * values(a, 'O')[i * 2 + 1]);
    }
  });
  test('causal output has fixed-earlier-input prefix and batch isolation', () => {
    const state = { ...DEFAULT_IV25, B: 2 }, a = defined(deriveIV25, state);
    const b = defined(deriveIV25, { ...state, x020: -4, x021: 3 });
    expect(values(b, 'O').slice(0, 4)).toEqual(values(a, 'O').slice(0, 4));
    expect(values(b, 'O').slice(6)).toEqual(values(a, 'O').slice(6));
    expect(values(b, 'scores')[2]).not.toBe(values(a, 'scores')[2]);
    const short = defined(deriveIV25, { ...state, T: 2 });
    for (let batch = 0; batch < 2; batch++) for (let i = 0; i < 2; i++) for (let f = 0; f < 2; f++)
      expect(values(short, 'O')[(batch * 2 + i) * 2 + f]).toBe(values(a, 'O')[(batch * 3 + i) * 2 + f]);
    const all = defined(deriveIV25, { ...state, mode: 0 }), edited = defined(deriveIV25, { ...state, mode: 0, x020: -4, x021: 3 });
    expect(values(all, 'O').slice(0, 2)).not.toEqual(values(edited, 'O').slice(0, 2));
  });
  test('large shifts propagate the PREDECLARED probability budget only through absolute values', () => {
    const state = { ...DEFAULT_IV25, B: 2, wv00: -2, wv01: -1, wv10: 3, wv11: 2 }, base = defined(deriveIV25, state);
    for (const shift of [-10000, 10000]) {
      const s = { ...state, shift }, actual = defined(deriveIV25, s); fullContract(actual, s);
      expect(values(actual, 'V')).toEqual(values(base, 'V')); expect(byId(actual, 'allowed')).toEqual(byId(base, 'allowed'));
      for (let b = 0; b < s.B; b++) for (let i = 0; i < s.T; i++) {
        const start = (b * s.T + i) * s.T, allowed = (byId(actual, 'allowed').values as boolean[]).slice(start, start + s.T);
        const budget = shiftBudget(shift, values(actual, 'logits').slice(start, start + s.T), allowed);
        for (let j = 0; j < s.T; j++) {
          if (!allowed[j]) expect(values(actual, 'probabilities')[start + j]).toBe(0);
          else expect(Math.abs(values(actual, 'probabilities')[start + j] - values(base, 'probabilities')[start + j])).toBeLessThanOrEqual(budget);
        }
        for (let f = 0; f < s.Dv; f++) {
          const scale = Array.from({ length: s.T }, (_, j) => Math.abs(values(base, 'V')[(b * s.T + j) * s.Dv + f])).reduce((sum, value) => sum + value, 0);
          const id = `mix_${b}_${i}_${f}`, arithmetic = 128 * Number.EPSILON * Math.max(1, scale);
          for (const key of [...Array.from({ length: s.T }, (_, j) => `product${j}`), ...Array.from({ length: s.T }, (_, j) => `running${j}`), 'value']) {
            const a = actual.outputs[`${id}_${key}`], v = base.outputs[`${id}_${key}`];
            if (key.startsWith('product') && !allowed[Number(key.slice(7))]) expect(a === 0 && v === 0).toBe(true);
            else expect(Math.abs(a - v)).toBeLessThanOrEqual(arithmetic + budget * scale);
          }
          expect(Math.abs(actual.outputs[`o${b}${i}${f}`] - base.outputs[`o${b}${i}${f}`])).toBeLessThanOrEqual(arithmetic + budget * scale);
        }
      }
    }
  });
  test('T1 output equals its actual value exactly for every mask, width and batch', () => {
    for (const mode of [0, 1, 2, 3]) for (const Dk of [1, 2]) for (const Dv of [1, 2]) {
      const s = { ...DEFAULT_IV25, B: 2, T: 1, Dk, Dv, mode, wv00: -2, wv10: 3 };
      const r = defined(deriveIV25, s); fullContract(r, s); expect(values(r, 'O')).toEqual(values(r, 'V'));
    }
  });
});
