// SOURCE ONLY — imports, calculations, assertions and validation UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV57, deriveIV57 } from '../../../src/parts/p14/model/iv57';
const defaults = { policyA: -2, policyB: -2, referenceA: -2, referenceB: -2, preferred: 0, beta: 1 };
const keys = ['policyA', 'policyB', 'referenceA', 'referenceB', 'preferred', 'beta'];
function fault(value: unknown, code: string) {
  const result = deriveIV57(value);
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw Error('Expected complete known fault');
  expect(Object.keys(result)).toEqual(['status', 'code', 'reason']);
  expect(result.code).toBe(code); expect(result.reason.length).toBeGreaterThan(0);
}
describe('IV57 six-input replacement and guard precedence — SOURCE ONLY, UNRUN', () => {
  it('requires all and only own data fields without merging defaults', () => {
    expect(DEFAULT_IV57).toEqual(defaults); expect(Object.keys(DEFAULT_IV57)).toEqual(keys); expect(Object.isFrozen(DEFAULT_IV57)).toBe(true);
    for (const raw of [null, undefined, [], {}, false, 1, '1', new Date(), { ...defaults, extra: 0 }, { ...defaults, [Symbol('extra')]: 0 }]) fault(raw, 'INVALID_INPUT');
    for (const key of keys) { const raw: Record<string, unknown> = { ...defaults }; delete raw[key]; fault(raw, 'INVALID_INPUT'); }
    for (const raw of [Object.assign(Object.create(null), defaults), Object.freeze({ ...defaults })]) expect(deriveIV57(raw).status).toBe('defined');
    const hidden = {}; for (const [key, value] of Object.entries(defaults)) Object.defineProperty(hidden, key, { value });
    expect(deriveIV57(hidden).status).toBe('defined');
    fault(Object.assign(Object.create({ inherited: true }), defaults), 'INVALID_INPUT');
  });
  for (const key of keys) it(`rejects nonnumeric/nonfinite ${key}, including inactive beta-zero inputs`, () => {
    for (const value of [true, false, null, undefined, '0', [], {}, NaN, Infinity, -Infinity, 1n, Symbol('bad')]) fault({ ...defaults, beta: 0, [key]: value }, 'NONFINITE');
  });
  it('checks all descriptors before any values, then all six finite values before any domain', () => {
    let reads = 0; const raw = { ...defaults, policyA: NaN };
    Object.defineProperty(raw, 'beta', { get() { reads++; return 1; } });
    fault(raw, 'INVALID_INPUT'); expect(reads).toBe(0);
    fault({ ...defaults, policyA: 0, beta: NaN }, 'NONFINITE');
    fault({ ...defaults, preferred: 2, referenceB: Infinity }, 'NONFINITE');
    fault({ ...defaults, policyA: -9, beta: '0' }, 'NONFINITE');
  });
  for (const key of keys.slice(0, 4)) it(`enforces the declared finite log-probability interval for ${key}`, () => {
    for (const value of [-9, -8.0001, -.9999, 0, -0, Number.MAX_VALUE, -Number.MAX_VALUE]) fault({ ...defaults, [key]: value }, 'INVALID_INPUT');
  });
  it('rejects fractional/disallowed labels and out-of-range beta', () => {
    for (const preferred of [-1, .5, 2, Number.MAX_VALUE]) fault({ ...defaults, preferred }, 'INVALID_INPUT');
    for (const beta of [-Number.MIN_VALUE, -1, 2.0001, Number.MAX_VALUE]) fault({ ...defaults, beta }, 'INVALID_INPUT');
  });
  it('accepts both label choices, every bound and signed/subnormal beta', () => {
    for (const raw of [defaults, { ...defaults, preferred: 1 }, { ...defaults, preferred: -0, beta: -0 }, { ...defaults, beta: Number.MIN_VALUE },
      { ...defaults, policyA: -1, policyB: -8, referenceA: -8, referenceB: -1, beta: 2 },
      { ...defaults, policyA: -8, policyB: -1, referenceA: -1, referenceB: -8, beta: 2 }]) {
      const r = deriveIV57(raw); expect(r.status).toBe('defined');
      if (r.status === 'defined') {
        expect(Object.keys(r)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
        expect(r.steps.length).toBeLessThanOrEqual(512);
        for (const t of r.tensors) { expect(t.values.length).toBeLessThanOrEqual(4096); expect(t.shape.every(d => d >= 1 && d <= 64)).toBe(true); }
      }
    }
  });
  it('does not mutate callers or swallow unknown reflection failures', () => {
    const raw = { ...defaults }, before = Object.entries(raw); deriveIV57(raw); expect(Object.entries(raw)).toEqual(before);
    const sentinel = new Error('unknown reflection');
    expect(() => deriveIV57(new Proxy(raw, { ownKeys() { throw sentinel; } }))).toThrow(sentinel);
  });
});
