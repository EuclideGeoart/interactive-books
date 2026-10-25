import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p05/iv24.json';
import { DEFAULT_IV24, deriveIV24 } from '../../../src/parts/p05/model/iv24';
import { boundaries, byId, contract, defined, detachedTrace, exactValues, ratio, rejected, rounded, shiftBudget, values } from './support';

type Case = { id: string; patch: Partial<Record<keyof typeof DEFAULT_IV24, number>>; raw: number[]; powers: (number | null)[][]; underflow?: boolean; binaryP?: number[] };

describe('IV24 independent reciprocal-ratio and exact-mask sources — UNRUN', () => {
  test.each<Case>(fixture.cases)('$id', example => {
    const state = { ...DEFAULT_IV24, ...example.patch }, r = defined(deriveIV24, state);
    contract(r, state, 24); exactValues(values(r, 'raw'), example.raw);
    const allowed = byId(r, 'allowed').values as boolean[], logits = values(r, 'logits'), p = values(r, 'probabilities');
    expect(allowed).toEqual(example.powers.flat().map(power => power !== null));
    example.raw.forEach((raw, offset) => rounded(values(r, 'scores')[offset], raw / Math.sqrt(state.Dk)));
    for (const [rowIndex, powers] of example.powers.entries()) {
      const b = Math.floor(rowIndex / state.T), i = rowIndex % state.T, start = rowIndex * state.T;
      const row = r.steps.find(step => step.id === `row_${b}_${i}`)!;
      const rowAllowed = allowed.slice(start, start + state.T), rowLogits = logits.slice(start, start + state.T);
      expect(Object.keys(row.inputs)).toEqual(['b', 'i', 'mode', 'shift', ...powers.map((_, j) => `score${j}`), ...powers.map((_, j) => `allowed${j}`)]);
      for (const [key, value] of Object.entries({ b, i, mode: state.mode, shift: state.shift })) expect(row.inputs[key]).toBe(value);
      const maximum = Math.max(...rowLogits.filter((_, j) => rowAllowed[j]));
      expect(row.outputs.max).toBe(maximum);
      expect(Object.keys(row.outputs)).toEqual(['max', 'denominator', ...powers.flatMap((power, j) => power === null ? [] : [`shifted${j}`]), ...powers.map((_, j) => `term${j}`), ...powers.map((_, j) => `p${j}`)]);
      const expected = example.underflow ? example.binaryP!.slice(start, start + state.T) : ratio(powers, state.Dk);
      const factor = shiftBudget(state.shift, rowLogits, rowAllowed);
      let denominator = 0;
      powers.forEach((power, j) => {
        expect(row.inputs[`score${j}`] === values(r, 'scores')[start + j]).toBe(true);
        expect(row.inputs[`allowed${j}`]).toBe(power === null ? 0 : 1);
        expect(rowLogits[j] === values(r, 'scores')[start + j] + state.shift).toBe(true);
        if (power === null) {
          expect(row.outputs).not.toHaveProperty(`shifted${j}`); expect(row.outputs[`term${j}`]).toBe(0); expect(p[start + j]).toBe(0);
        } else {
          expect(row.outputs[`shifted${j}`] === rowLogits[j] - maximum).toBe(true);
          expect(row.outputs[`shifted${j}`]).toBeLessThanOrEqual(0);
          expect(row.outputs[`term${j}`] === Math.exp(rowLogits[j] - maximum)).toBe(true);
        }
        denominator += row.outputs[`term${j}`];
        expect(row.outputs[`p${j}`] === p[start + j]).toBe(true);
        rounded(p[start + j], expected[j], factor);
      });
      expect(row.outputs.denominator === denominator).toBe(true);
      expect(denominator).toBeGreaterThanOrEqual(1); expect(denominator).toBeLessThanOrEqual(rowAllowed.filter(Boolean).length);
      powers.forEach((_, j) => expect(p[start + j] === row.outputs[`term${j}`] / denominator).toBe(true));
      rounded(p.slice(start, start + state.T).reduce((a, value) => a + value, 0), 1);
      expect(p.slice(start, start + state.T).every(value => value >= 0 && value <= 1)).toBe(true);
    }
    // Only this literal contract accepts real-positive tails rounded to zero.
    if (example.underflow) {
      expect(allowed.every(Boolean)).toBe(true);
      for (const index of [1, 2, 3, 5]) { expect(p[index]).toBe(0); expect(r.outputs[`row_0_${Math.floor(index / 3)}_term${index % 3}`]).toBe(0); }
    } else if (example.id.includes('tiny tails')) {
      expect(p[1]).toBeGreaterThan(0); expect(p[2]).toBeGreaterThan(0); expect(p[1]).toBeLessThan(1e-12);
    }
    expect(r.tensors.some(t => ['O', 'output', 'shifted'].includes(t.id))).toBe(false);
  });
  test('fully masked any row rejects the complete result and identifies batch/query', () => {
    for (const patch of fixture.fullyMasked) {
      const r = deriveIV24({ ...DEFAULT_IV24, ...patch }); expect(r.status).toBe('unavailable');
      if (r.status !== 'unavailable') throw new Error('Expected an empty allowed row.');
      expect(r.code).toBe('FULLY_MASKED_ROW'); expect(r.reason).toMatch(/batch 0, query 0/i);
      expect(r).not.toHaveProperty('tensors'); expect(r).not.toHaveProperty('steps'); expect(r).not.toHaveProperty('outputs');
    }
  });
  test('all own/inactive scalar boundaries and exact frozen 33-field defaults', () => {
    expect(Object.keys(DEFAULT_IV24)).toHaveLength(33); boundaries(deriveIV24, DEFAULT_IV24);
    fixture.badPatches.forEach(patch => rejected(deriveIV24, { ...DEFAULT_IV24, ...patch }));
    detachedTrace(deriveIV24, DEFAULT_IV24, { B: 2, T: 1, Dk: 1, Dv: 1, shift: -10000 });
  });
  test('causal prefix cannot read future token edits; bidirectional mode can', () => {
    const s = { ...DEFAULT_IV24, B: 2 }, before = defined(deriveIV24, s);
    const patch = { x020: -4, x021: 3 }, after = defined(deriveIV24, { ...s, ...patch });
    expect(values(after, 'probabilities').slice(0, 6)).toEqual(values(before, 'probabilities').slice(0, 6));
    // Even discarded future logits are real values, not fabricated masked sentinels.
    expect(values(after, 'logits')[2]).not.toBe(values(before, 'logits')[2]);
    expect(values(after, 'probabilities').slice(9)).toEqual(values(before, 'probabilities').slice(9));
    const allBefore = defined(deriveIV24, { ...s, mode: 0 }), allAfter = defined(deriveIV24, { ...s, mode: 0, ...patch });
    expect(values(allBefore, 'probabilities')[0]).not.toBe(values(allAfter, 'probabilities')[0]);
    // A shorter prefix preserves earlier causal probabilities and Q/K rows.
    const short = defined(deriveIV24, { ...s, T: 2 });
    for (let b = 0; b < 2; b++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++)
      expect(values(short, 'probabilities')[(b * 2 + i) * 2 + j]).toBe(values(before, 'probabilities')[(b * 3 + i) * 3 + j]);
  });
  test('mask restriction renormalizes surviving ratios; padding never removes queries', () => {
    const all = defined(deriveIV24, { ...DEFAULT_IV24, mode: 0 });
    const padded = defined(deriveIV24, { ...DEFAULT_IV24, mode: 2, valid1: 0 });
    expect(byId(padded, 'probabilities').shape).toEqual([1, 3, 3]);
    for (let i = 0; i < 3; i++) {
      const base = values(all, 'probabilities').slice(i * 3, i * 3 + 3), p = values(padded, 'probabilities').slice(i * 3, i * 3 + 3);
      expect(p[1]).toBe(0); rounded(p[0], base[0] / (base[0] + base[2])); rounded(p[2], base[2] / (base[0] + base[2]));
    }
    const v = defined(deriveIV24, { ...DEFAULT_IV24, Dv: 1, wv00: -4, wv10: 4 });
    expect(values(v, 'probabilities')).toEqual(values(defined(deriveIV24, DEFAULT_IV24), 'probabilities'));
  });
  test('shift invariance uses actual allowed-logit conditioning and preserves exact masks', () => {
    const base = defined(deriveIV24, DEFAULT_IV24), p = values(base, 'probabilities');
    for (const shift of [-10000, 10000]) {
      const r = defined(deriveIV24, { ...DEFAULT_IV24, shift }), allowed = byId(r, 'allowed').values as boolean[];
      expect(allowed).toEqual(byId(base, 'allowed').values);
      for (let i = 0; i < 3; i++) {
        const factor = shiftBudget(shift, values(r, 'logits').slice(i * 3, i * 3 + 3), allowed.slice(i * 3, i * 3 + 3));
        for (let j = 0; j < 3; j++) rounded(values(r, 'probabilities')[i * 3 + j], p[i * 3 + j], factor);
      }
    }
  });
});
