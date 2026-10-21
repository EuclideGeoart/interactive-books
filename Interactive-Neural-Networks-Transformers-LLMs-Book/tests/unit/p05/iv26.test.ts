import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p05/iv26.json';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';
import { DEFAULT_IV26, deriveIV26 } from '../../../src/parts/p05/model/iv26';
import { boundaries, byId, defined, detachedTrace, rejected, rounded, values } from './support';
import { fixtureValues, fullContract, type WeightedCase } from './b_support';

describe('IV26 same full engine, allowed-key sets and complete weighted recomputation — UNRUN', () => {
  test.each(fixture.cases as WeightedCase[])('$id', example => {
    const s = { ...DEFAULT_IV26, ...example.patch }; fixtureValues(defined(deriveIV26, s), s, example);
  });
  test('chapter defaults and full results differ only through the declared mask state', () => {
    expect(DEFAULT_IV26).toEqual({ ...DEFAULT_IV25, mode: 0 }); expect(Object.keys(DEFAULT_IV26)).toHaveLength(33);
    boundaries(deriveIV26, DEFAULT_IV26); fixture.badPatches.forEach(patch => rejected(deriveIV26, { ...DEFAULT_IV26, ...patch }));
    detachedTrace(deriveIV26, DEFAULT_IV26, { B: 2, T: 2, Dk: 1, Dv: 2 });
    for (const mode of [0, 1, 2, 3]) {
      const s = { ...DEFAULT_IV26, mode, valid2: 0 };
      expect(deriveIV26(s)).toEqual(deriveIV25(s));
    }
  });
  test('padding masks keys only, keeps queries and shares validity across batches', () => {
    const all = defined(deriveIV26, { ...DEFAULT_IV26, B: 2 });
    const s = { ...DEFAULT_IV26, B: 2, mode: 2, valid2: 0 }, padded = defined(deriveIV26, s); fullContract(padded, s);
    expect(byId(padded, 'O').shape).toEqual([2, 3, 2]);
    for (const id of ['Q', 'K', 'V', 'raw', 'scores']) expect(byId(padded, id)).toEqual(byId(all, id));
    for (let b = 0; b < 2; b++) for (let i = 0; i < 3; i++) {
      const start = (b * 3 + i) * 3, before = values(all, 'probabilities').slice(start, start + 3), p = values(padded, 'probabilities').slice(start, start + 3);
      expect(p[2]).toBe(0); rounded(p[0], before[0] / (before[0] + before[1])); rounded(p[1], before[1] / (before[0] + before[1]));
    }
    for (const mode of [0, 1]) {
      const state = { ...DEFAULT_IV26, mode }, ignored = { ...state, valid0: 0, valid1: 0, valid2: 0 };
      expect(values(defined(deriveIV26, state), 'O')).toEqual(values(defined(deriveIV26, ignored), 'O'));
    }
  });
  test('empty allowed set rejects entire result with batch/query and no partial tensors', () => {
    for (const patch of fixture.fullyMasked) {
      const r = deriveIV26({ ...DEFAULT_IV26, ...patch }); expect(r.status).toBe('unavailable');
      if (r.status !== 'unavailable') throw new Error('Expected empty mask rejection');
      expect(r.code).toBe('FULLY_MASKED_ROW'); expect(r.reason).toMatch(/batch 0, query 0/i);
      for (const key of ['tensors', 'steps', 'outputs']) expect(r).not.toHaveProperty(key);
    }
  });
  test('zero-valued valid keys are distinct from padding', () => {
    const s = { ...DEFAULT_IV26, x000: 0, x001: 0 }, zero = defined(deriveIV26, s);
    const masked = defined(deriveIV26, { ...s, mode: 2, valid0: 0 });
    expect(values(zero, 'probabilities')[0]).toBe(1 / 3); expect(values(masked, 'probabilities')[0]).toBe(0);
    expect(values(zero, 'O').slice(0, 2)).not.toEqual(values(masked, 'O').slice(0, 2));
    expect(byId(zero, 'O').shape).toEqual(byId(masked, 'O').shape);
  });
  test('bidirectional permutation equivariance follows the declared no-position toy inputs', () => {
    const s = { ...DEFAULT_IV26, B: 2 }, original = defined(deriveIV26, s);
    const swapped = { ...s, x000: s.x020, x001: s.x021, x020: s.x000, x021: s.x001 };
    const result = defined(deriveIV26, swapped), permutation = [2, 1, 0];
    for (let i = 0; i < 3; i++) for (let f = 0; f < 2; f++) rounded(values(result, 'O')[i * 2 + f], values(original, 'O')[permutation[i] * 2 + f]);
    expect(values(result, 'O').slice(6)).toEqual(values(original, 'O').slice(6));
  });
});
