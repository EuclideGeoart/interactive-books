import { describe, expect, test } from 'vitest';
import f27 from '../../../fixtures/p06/iv27.json';
import fixture from '../../../fixtures/p06/iv28.json';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';
import { DEFAULT_IV28, deriveIV28 } from '../../../src/parts/p06/model/iv28';
import { attendHeads, headState, headTrace, projectHeads } from '../../../src/parts/p06/model/heads';
import { attentionFixture, boundaries, byId, close, defined, detachedTrace, exact, fullContract, rejected, values, type AttentionCase } from './support';

describe('IV28 independent bilinear head ratios and weighted quotients — UNRUN', () => {
  test.each(fixture.cases as unknown as AttentionCase[])('$id', example => {
    const s = { ...DEFAULT_IV28, ...f27.cases[example.projectionCase || 0].patch, ...example.patch };
    const r = defined(deriveIV28, s); fullContract(r, s, 28); attentionFixture(r, s, example);
  });
  test('46 own scalars and complete unavailable rows, never partial output', () => {
    expect(Object.keys(DEFAULT_IV28)).toHaveLength(46); boundaries(deriveIV28, DEFAULT_IV28);
    fixture.badPatches.forEach(p => rejected(deriveIV28, { ...DEFAULT_IV28, ...p }));
    for (const patch of fixture.fullyMasked) {
      const r = deriveIV28({ ...DEFAULT_IV28, ...patch }); expect(r.status).toBe('unavailable');
      if (r.status === 'unavailable') { expect(r.code).toBe('FULLY_MASKED_ROW'); expect(r.reason).toMatch(/batch 0, head 0, query 0/i); }
      expect(r).not.toHaveProperty('tensors'); expect(r).not.toHaveProperty('outputs');
    }
    detachedTrace(deriveIV28, DEFAULT_IV28, { B: 2, H: 1, T: 1, Dk: 2, Dv: 2 });
  });
  test('critical H1 Dk=Dv2 protected IV25 numeric arrays after singleton H squeeze', () => {
    for (const B of [1, 2]) for (const T of [1, 2, 3]) for (const mode of [0, 1, 2, 3]) for (const shift of [0, -10000, 10000]) {
      for (const patch of [{}, f27.cases[1].patch]) {
        const s = { ...DEFAULT_IV28, ...patch, B, T, H: 1, Dk: 2, Dv: 2, mode, shift, valid1: 0 };
        const old: Record<string, number> = { ...DEFAULT_IV25 };
        for (const key of Object.keys(old)) if (Object.hasOwn(s, key)) old[key] = s[key as keyof typeof s];
        for (const role of ['q', 'k', 'v']) for (let d = 0; d < 2; d++) for (let f = 0; f < 2; f++) old[`w${role}${d}${f}`] = (s as Record<string, number>)[`w${role}${d}0${f}`];
        const a = defined(deriveIV28, s), b = defined(deriveIV25, old);
        for (const [current, previous] of [['X', 'X'], ['WQ', 'WQ'], ['WK', 'WK'], ['WV', 'WV'], ['QHeads', 'Q'], ['KHeads', 'K'], ['VHeads', 'V'], ['raw', 'raw'], ['scores', 'scores'], ['allowed', 'allowed'], ['logits', 'logits'], ['probabilities', 'probabilities'], ['OHeads', 'O']])
          exact(byId(a, current).values, byId(b, previous).values);
      }
    }
  });
  test('real head-specific maps drive actual mixtures without cross-head or batch effects', () => {
    const s = { ...DEFAULT_IV28, B: 2 }, a = defined(deriveIV28, s), b = defined(deriveIV28, { ...s, wq010: 2, wk010: -1 });
    expect(values(a, 'probabilities').slice(0, 9)).not.toEqual(values(a, 'probabilities').slice(9, 18));
    for (let batch = 0; batch < 2; batch++) {
      exact(values(a, 'probabilities').slice(batch*18, batch*18+9), values(b, 'probabilities').slice(batch*18, batch*18+9));
      exact(values(a, 'OHeads').slice(batch*6, batch*6+3), values(b, 'OHeads').slice(batch*6, batch*6+3));
    }
    expect(values(a, 'probabilities')).not.toEqual(values(b, 'probabilities')); expect(values(a, 'OHeads')).not.toEqual(values(b, 'OHeads'));
    const v = defined(deriveIV28, { ...s, wv110: -2 });
    for (const id of ['QHeads', 'KHeads', 'raw', 'scores', 'probabilities']) exact(values(a, id), values(v, id));
    expect(values(a, 'OHeads')).not.toEqual(values(v, 'OHeads'));
    const repeated = defined(deriveIV28, { ...s, Dk: 2 });
    for (let batch = 0; batch < 2; batch++) exact(values(repeated, 'probabilities').slice(batch*18, batch*18+9), values(repeated, 'probabilities').slice(batch*18+9, batch*18+18));
  });
  test('all widths/masks, T1 value identity, causal prefixes, batch isolation and stage locality', () => {
    for (const H of [1, 2]) for (const Dk of [1, 2]) for (const Dv of [1, 2]) for (const mode of [0, 1, 2, 3]) {
      const s = { ...DEFAULT_IV28, B: 2, T: 1, H, Dk, Dv, mode }, r = defined(deriveIV28, s); fullContract(r, s, 28); exact(values(r, 'OHeads'), values(r, 'VHeads'));
    }
    const s = { ...DEFAULT_IV28, B: 2, Dv: 2 }, a = defined(deriveIV28, s), b = defined(deriveIV28, { ...s, x020: -4, x021: 3 });
    for (let h = 0; h < 2; h++) exact(values(a, 'OHeads').slice(h*6, h*6+4), values(b, 'OHeads').slice(h*6, h*6+4));
    exact(values(a, 'OHeads').slice(12), values(b, 'OHeads').slice(12));
    const short = defined(deriveIV28, { ...s, T: 2 });
    for (let batch = 0; batch < 2; batch++) for (let h = 0; h < 2; h++) for (let t = 0; t < 2; t++) for (let f = 0; f < 2; f++)
      expect(values(short, 'OHeads')[((batch*2+h)*2+t)*2+f]).toBe(values(a, 'OHeads')[((batch*2+h)*3+t)*2+f]);
    const trace = headTrace(), p = projectHeads(headState(s, 28), trace), attended = attendHeads(s, p, trace);
    expect(attended.tensors.map(t => t.id)).toEqual(['raw', 'scores', 'allowed', 'logits', 'probabilities', 'OHeads']);
    expect(attended.aliases).not.toHaveProperty('q0000'); expect(attended).not.toHaveProperty('X');
  });
  test('zero and repeated values preserve genuine normalization', () => {
    const s = { ...DEFAULT_IV28, mode: 0, x010: 1, x011: 0, x020: 1, x021: 0 };
    const r = defined(deriveIV28, s); fullContract(r, s, 28); values(r, 'probabilities').forEach(p => close(p, 1/3));
    const zero = { ...DEFAULT_IV28 } as Record<string, number>;
    for (const key of Object.keys(zero)) if (key.startsWith('wv')) zero[key] = 0;
    const z = defined(deriveIV28, zero); expect(values(z, 'OHeads').every(v => v === 0)).toBe(true);
    exact(values(z, 'probabilities'), values(defined(deriveIV28, DEFAULT_IV28), 'probabilities'));
  });
});
