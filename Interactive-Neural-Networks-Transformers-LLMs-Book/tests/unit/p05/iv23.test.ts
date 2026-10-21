import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p05/iv23.json';
import { DEFAULT_IV23, deriveIV23 } from '../../../src/parts/p05/model/iv23';
import { boundaries, contract, defined, detachedTrace, exactValues, rounded, values } from './support';

describe('IV23 independent literal dot/scaling authorities — UNRUN', () => {
  test.each(fixture.cases)('$id', example => {
    const state = { ...DEFAULT_IV23, ...example.patch } as Record<string, number>, r = defined(deriveIV23, state);
    contract(r, state, 23); exactValues(values(r, 'raw'), example.raw);
    example.raw.forEach((raw, i) => state.Dk === 1 ? expect(values(r, 'scores')[i] === raw).toBe(true) : rounded(values(r, 'scores')[i], raw / Math.SQRT2));
    expect(r.tensors.some(t => ['allowed', 'logits', 'probabilities'].includes(t.id))).toBe(false); expect(Object.keys(r.outputs).some(key => /^p\d/.test(key))).toBe(false);
  });
  test('signed scores and zero queries are not probabilities', () => {
    const negative = defined(deriveIV23, { ...DEFAULT_IV23, wk00: -1, wk11: -1 }); expect(values(negative, 'scores').some(x => x < 0)).toBe(true);
    const zero = defined(deriveIV23, { ...DEFAULT_IV23, x000: 0, x001: 0 }); exactValues(values(zero, 'scores').slice(0, 3), [0, 0, 0]);
  });
  test('V/Dv never enter scores; swapping query/key maps transposes raw scores', () => {
    const s = { ...DEFAULT_IV23, wq01: 2 }, a = defined(deriveIV23, s), b = defined(deriveIV23, { ...s, Dv: 1, wv00: -4, wv10: 3 });
    for (const id of ['raw', 'scores']) expect(values(b, id)).toEqual(values(a, id));
    expect(values(a, 'raw')[1]).toBe(2); expect(values(a, 'raw')[3]).toBe(0);
    const swapped = { ...s } as Record<string, number>;
    for (let d = 0; d < 2; d++) for (let f = 0; f < 2; f++) {
      swapped[`wq${d}${f}`] = s[`wk${d}${f}` as keyof typeof s]; swapped[`wk${d}${f}`] = s[`wq${d}${f}` as keyof typeof s];
    }
    const c = defined(deriveIV23, swapped);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) expect(values(c, 'raw')[i * 3 + j] === values(a, 'raw')[j * 3 + i]).toBe(true);
  });
  test('all boundaries, no fabricated second feature at Dk1, detached trace', () => {
    boundaries(deriveIV23, DEFAULT_IV23); const s = { ...DEFAULT_IV23, Dk: 1 }, r = defined(deriveIV23, s); contract(r, s, 23);
    for (const step of r.steps.filter(step => step.id.startsWith('score_'))) {
      expect(step.inputs).not.toHaveProperty('q1'); expect(step.inputs).not.toHaveProperty('k1'); expect(step.outputs).not.toHaveProperty('product1');
    }
    detachedTrace(deriveIV23, DEFAULT_IV23, { B: 2, T: 2, Dk: 1 });
  });
});
