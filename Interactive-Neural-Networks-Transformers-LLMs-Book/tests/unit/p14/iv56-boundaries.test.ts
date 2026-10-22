// SOURCE ONLY — all authored imports, computations, assertions and validation UNRUN.
import { describe, expect, it } from 'vitest';
import { DEFAULT_IV56, deriveIV56 } from '../../../src/parts/p14/model/iv56';
const defaults = { rank: 1, alpha: 1, initialization: 0, updates: 1, eta: .5 };
function fault(value: unknown, code: string) {
  const result = deriveIV56(value);
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw Error('Expected a complete known unavailable record');
  expect(Object.keys(result)).toEqual(['status', 'code', 'reason']);
  expect(result.code).toBe(code); expect(result.reason.length).toBeGreaterThan(0);
}
describe('IV56 five raw inputs and guard precedence — SOURCE ONLY, UNRUN', () => {
  it('requires exactly the ordered frozen default fields and complete own-data replacement', () => {
    expect(DEFAULT_IV56).toEqual(defaults);
    expect(Object.keys(DEFAULT_IV56)).toEqual(['rank', 'alpha', 'initialization', 'updates', 'eta']);
    expect(Object.isFrozen(DEFAULT_IV56)).toBe(true);
    for (const value of [null, undefined, [], {}, true, 1, '1', new Date(), { ...defaults, extra: 0 }]) fault(value, 'INVALID_INPUT');
    for (const key of Object.keys(defaults)) { const value: Record<string, unknown> = { ...defaults }; delete value[key]; fault(value, 'INVALID_INPUT'); }
    for (const value of [Object.assign(Object.create(null), defaults), Object.freeze({ ...defaults })]) expect(deriveIV56(value).status).toBe('defined');
    const hidden = {}; for (const [key, value] of Object.entries(defaults)) Object.defineProperty(hidden, key, { value });
    expect(deriveIV56(hidden).status).toBe('defined');
  });
  for (const key of Object.keys(defaults)) it(`rejects nonnumeric/nonfinite ${key} without coercion`, () => {
    for (const value of [true, false, null, undefined, '1', [], {}, NaN, Infinity, -Infinity, Symbol('nonnumeric'), 1n]) fault({ ...defaults, [key]: value }, 'NONFINITE');
  });
  it('captures every descriptor before consuming values and validates all five finite values before any raw domain', () => {
    let reads = 0; const value = { ...defaults, rank: NaN };
    Object.defineProperty(value, 'eta', { enumerable: true, get() { reads++; return .5; } });
    fault(value, 'INVALID_INPUT'); expect(reads).toBe(0);
    fault({ ...defaults, [Symbol('extra')]: 0 }, 'INVALID_INPUT');
    fault(Object.assign(Object.create({ extra: 1 }), defaults), 'INVALID_INPUT');
    fault({ ...defaults, rank: 3, eta: NaN }, 'NONFINITE');
    fault({ ...defaults, alpha: 0, updates: '0' }, 'NONFINITE');
    fault({ ...defaults, initialization: 2, eta: Infinity }, 'NONFINITE');
    fault({ ...defaults, updates: 0, eta: Infinity }, 'NONFINITE');
    fault({ ...defaults, initialization: 1, updates: 0, eta: 'inactive is still invalid' }, 'NONFINITE');
  });
  for (const [key, values] of Object.entries({ rank: [-1, 0, 1.5, 3, Number.MAX_VALUE], alpha: [-1, 0, 1.5, 3, Number.MAX_VALUE], initialization: [-1, .5, 2], updates: [-1, .5, 4], eta: [-.1, 2.1, Number.MAX_VALUE] })) it(`rejects finite ${key} outside its exact policy`, () => {
    for (const value of values) fault({ ...defaults, [key]: value }, 'INVALID_INPUT');
  });
  it('accepts both ranks/scales, stalled initialization, zero updates and signed/subnormal rates', () => {
    for (const state of [
      defaults, { ...defaults, rank: 2, alpha: 2 }, { ...defaults, rank: 2, alpha: 1 },
      { ...defaults, alpha: 2 }, { ...defaults, initialization: 1, updates: 3, eta: 2 },
      { ...defaults, updates: 0, eta: -0 }, { ...defaults, updates: 3, eta: Number.MIN_VALUE },
      { ...defaults, initialization: -0, updates: -0, eta: 0 },
    ]) {
      const result = deriveIV56(state); expect(result.status).toBe('defined');
      if (result.status === 'defined') {
        expect(Object.keys(result)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
        expect(result.steps.length).toBeLessThanOrEqual(512);
        for (const tensor of result.tensors) { expect(tensor.values.length).toBeLessThanOrEqual(4096); expect(tensor.shape.every(axis => axis > 0 && axis <= 64)).toBe(true); }
      }
    }
  });
  it('preserves caller data and propagates unexpected reflection failures', () => {
    const sentinel = new Error('unknown IV56 reflection failure');
    expect(() => deriveIV56(new Proxy({ ...defaults }, { ownKeys() { throw sentinel; } }))).toThrow(sentinel);
    const value = { ...defaults }, before = Object.entries(value); deriveIV56(value); expect(Object.entries(value)).toEqual(before);
  });
});
