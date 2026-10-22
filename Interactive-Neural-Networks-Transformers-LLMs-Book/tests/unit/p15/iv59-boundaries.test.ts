// SOURCE ONLY — imports, computations, assertions and validation UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV59, deriveIV59 } from '../../../src/parts/p15/model/iv59';

const defaults = {
  token0: 97, token1: 97, positionScale: .5,
  q1: 1, k1: 1, v1: 1, o1: .5, f1: .5,
  q2: 1, k2: .5, v2: 1, o2: .25, f2: .25,
  biasA: 0, biasB: 0, biasEOS: 0,
};
const keys = Object.keys(defaults), gains = keys.slice(3, 13), biases = keys.slice(13);
function fault(value: unknown, code: string) {
  const result = deriveIV59(value);
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw Error('Expected complete known fault');
  expect(Object.keys(result)).toEqual(['status', 'code', 'reason']);
  expect(result.code).toBe(code); expect(result.reason.length).toBeGreaterThan(0);
}
describe('IV59 complete input replacement and inactive-branch guards — SOURCE ONLY, UNRUN', () => {
  it('owns exactly the adopted sixteen fields and does not merge partial defaults', () => {
    expect(DEFAULT_IV59).toEqual(defaults); expect(Object.keys(DEFAULT_IV59)).toEqual(keys);
    expect(Object.isFrozen(DEFAULT_IV59)).toBe(true);
    for (const value of [null, undefined, [], {}, false, 1, '97', new Date(),
      { ...defaults, extra: 0 }, { ...defaults, [Symbol('extra')]: 0 }]) fault(value, 'INVALID_INPUT');
    for (const key of keys) { const raw: Record<string, unknown> = { ...defaults }; delete raw[key]; fault(raw, 'INVALID_INPUT'); }
    for (const raw of [Object.assign(Object.create(null), defaults), Object.freeze({ ...defaults })])
      expect(deriveIV59(raw).status).toBe('defined');
    const hidden = {}; for (const [key, value] of Object.entries(defaults)) Object.defineProperty(hidden, key, { value });
    expect(deriveIV59(hidden).status).toBe('defined');
    fault(Object.assign(Object.create({ inherited: 1 }), defaults), 'INVALID_INPUT');
  });
  for (const key of keys) it(`rejects nonfinite or coercible ${key} even when every branch output gain is zero`, () => {
    for (const value of [NaN, Infinity, -Infinity, true, false, null, undefined, '0', [], {}, 1n, Symbol('bad')])
      fault({ ...defaults, o1: 0, f1: 0, o2: 0, f2: 0, [key]: value }, 'NONFINITE');
  });
  it('inspects all descriptors before values and all finite numbers before domains', () => {
    let reads = 0; const raw = { ...defaults, token0: NaN };
    Object.defineProperty(raw, 'biasEOS', { get() { reads++; return 0; } });
    fault(raw, 'INVALID_INPUT'); expect(reads).toBe(0);
    fault({ ...defaults, token0: 0, biasEOS: NaN }, 'NONFINITE');
    fault({ ...defaults, positionScale: -1, f2: Infinity }, 'NONFINITE');
    fault({ ...defaults, q1: 2, biasEOS: '0' }, 'NONFINITE');
  });
  for (const key of ['token0', 'token1']) it(`checks actual supported observed IDs for ${key}, without inventing a stop`, () => {
    for (const value of [-0, 0, 1, 96, 97.5, 99, 256, 257, 511, 513, Number.MAX_VALUE]) fault({ ...defaults, [key]: value }, 'INVALID_INPUT');
    for (const value of [97, 98, 512]) expect(deriveIV59({ ...defaults, [key]: value }).status).toBe('defined');
    expect(deriveIV59({ ...defaults, token0: 512, token1: 512 }).status).toBe('defined');
  });
  it('admits inclusive position bounds and continuous gain/bias words without clamping', () => {
    for (const positionScale of [-Number.MIN_VALUE, -1, 1 + Number.EPSILON, Number.MAX_VALUE]) fault({ ...defaults, positionScale }, 'INVALID_INPUT');
    for (const positionScale of [-0, 0, Number.MIN_VALUE, .5, 1]) expect(deriveIV59({ ...defaults, positionScale }).status).toBe('defined');
    for (const key of gains) {
      for (const value of [-1 - Number.EPSILON, 1 + Number.EPSILON, Number.MAX_VALUE]) fault({ ...defaults, [key]: value }, 'INVALID_INPUT');
      for (const value of [-1, -Number.MIN_VALUE, -0, 0, Number.MIN_VALUE, 1]) expect(deriveIV59({ ...defaults, [key]: value }).status).toBe('defined');
    }
    for (const key of biases) {
      for (const value of [-2 - 2 * Number.EPSILON, 2 + 2 * Number.EPSILON, Number.MAX_VALUE]) fault({ ...defaults, [key]: value }, 'INVALID_INPUT');
      for (const value of [-2, -0, 0, 2]) expect(deriveIV59({ ...defaults, [key]: value }).status).toBe('defined');
    }
  });
  it('detaches caller data and preserves unknown reflection failures by identity', () => {
    const raw = { ...defaults }, before = Object.entries(raw); const result = deriveIV59(raw);
    expect(Object.entries(raw)).toEqual(before); expect(Object.isFrozen(raw)).toBe(false);
    expect(Object.isFrozen(result)).toBe(true);
    const sentinel = new Error('unknown reflection');
    for (const bad of [new Proxy(raw, { ownKeys() { throw sentinel; } }),
      new Proxy(raw, { getPrototypeOf() { throw sentinel; } }),
      new Proxy(raw, { getOwnPropertyDescriptor() { throw sentinel; } })]) {
      let caught: unknown; try { deriveIV59(bad); } catch (error) { caught = error; }
      expect(caught).toBe(sentinel);
    }
  });
});
