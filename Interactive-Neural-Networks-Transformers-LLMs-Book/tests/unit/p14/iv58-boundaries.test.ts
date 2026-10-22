// SOURCE ONLY — imports, calculations, assertions and validation UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV58, deriveIV58 } from '../../../src/parts/p14/model/iv58';
const defaults = { scoreA00: 2, scoreA01: 0, scoreA10: 1, scoreA11: 2, scoreB00: 0, scoreB01: 2, scoreB10: 2, scoreB11: 1, w: .75, tau: 1.25 };
const keys = Object.keys(defaults), scoreKeys = keys.slice(0, 8);
function fault(raw: unknown, code: string) {
  const result = deriveIV58(raw);
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw Error('Expected a complete known fault');
  expect(Object.keys(result)).toEqual(['status', 'code', 'reason']); expect(result.code).toBe(code); expect(result.reason.length).toBeGreaterThan(0);
}
describe('IV58 complete own-data replacement and guard precedence — SOURCE ONLY, UNRUN', () => {
  it('requires all and only ten own data fields without merging defaults', () => {
    expect(DEFAULT_IV58).toEqual(defaults); expect(Object.keys(DEFAULT_IV58)).toEqual(keys); expect(Object.isFrozen(DEFAULT_IV58)).toBe(true);
    for (const raw of [null, undefined, [], {}, false, 1, '1', new Date(), { ...defaults, extra: 0 }, { ...defaults, [Symbol('extra')]: 0 }]) fault(raw, 'INVALID_INPUT');
    for (const key of keys) { const raw: Record<string, unknown> = { ...defaults }; delete raw[key]; fault(raw, 'INVALID_INPUT'); }
    for (const raw of [Object.assign(Object.create(null), defaults), Object.freeze({ ...defaults })]) expect(deriveIV58(raw).status).toBe('defined');
    const hidden = {}; for (const [key, value] of Object.entries(defaults)) Object.defineProperty(hidden, key, { value });
    expect(deriveIV58(hidden).status).toBe('defined'); fault(Object.assign(Object.create({ inherited: true }), defaults), 'INVALID_INPUT');
  });
  for (const key of keys) it(`rejects nonnumeric/nonfinite ${key} even when a criterion has zero weight`, () => {
    for (const w of [0, 1]) for (const value of [true, false, null, undefined, '0', [], {}, NaN, Infinity, -Infinity, 1n, Symbol('bad')]) fault({ ...defaults, w, [key]: value }, 'NONFINITE');
  });
  it('checks all descriptors before any values, and all finite numbers before any domain', () => {
    let reads = 0; const raw = { ...defaults, scoreA00: NaN };
    Object.defineProperty(raw, 'tau', { get() { reads++; return 1; } });
    fault(raw, 'INVALID_INPUT'); expect(reads).toBe(0);
    fault({ ...defaults, scoreA00: .5, tau: NaN }, 'NONFINITE');
    fault({ ...defaults, scoreA00: -1, w: Infinity }, 'NONFINITE');
    fault({ ...defaults, w: -1, tau: '0' }, 'NONFINITE');
  });
  for (const key of scoreKeys) it(`admits only integer rubric ratings 0, 1 or 2 for ${key}`, () => {
    for (const value of [-Number.MIN_VALUE, -1, .5, 1.5, 2.0001, Number.MAX_VALUE, -Number.MAX_VALUE]) fault({ ...defaults, [key]: value }, 'INVALID_INPUT');
    for (const value of [0, -0, 1, 2]) expect(deriveIV58({ ...defaults, [key]: value }).status).toBe('defined');
  });
  it('enforces both continuous domains, including inclusive bounds and signed zeros', () => {
    for (const w of [-Number.MIN_VALUE, -1, 1.0001, Number.MAX_VALUE]) fault({ ...defaults, w }, 'INVALID_INPUT');
    for (const tau of [-Number.MIN_VALUE, -1, 2.0001, Number.MAX_VALUE]) fault({ ...defaults, tau }, 'INVALID_INPUT');
    for (const w of [0, -0, Number.MIN_VALUE, .5, 1]) for (const tau of [0, -0, Number.MIN_VALUE, 1.25, 2]) {
      const result = deriveIV58({ ...defaults, w, tau }); expect(result.status).toBe('defined');
      if (result.status === 'defined') {
        expect(Object.keys(result)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
        expect(result.steps.length).toBeLessThanOrEqual(512);
        for (const t of result.tensors) { expect(t.values.length).toBeLessThanOrEqual(4096); expect(t.shape.every(d => d >= 1 && d <= 64)).toBe(true); }
      }
    }
  });
  it('does not mutate caller fields or swallow unknown reflection failures', () => {
    const raw = { ...defaults }, before = Object.entries(raw); deriveIV58(raw); expect(Object.entries(raw)).toEqual(before);
    const sentinel = new Error('unknown reflection');
    for (const bad of [new Proxy(raw, { ownKeys() { throw sentinel; } }), new Proxy(raw, { getPrototypeOf() { throw sentinel; } }), new Proxy(raw, { getOwnPropertyDescriptor() { throw sentinel; } })]) expect(() => deriveIV58(bad)).toThrow(sentinel);
  });
});
