// SOURCE ONLY — all model/native calls, spies, imports and assertions UNRUN.
import { describe, expect, it, vi } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { groupState, groupTrace, evaluateGrouped } from '../../../src/parts/p15/model/grouped';
import { DEFAULT_IV61, deriveIV61 } from '../../../src/parts/p15/model/iv61';

const fields = ['Hq', 'Hkv', 'elementBytes', 'q0', 'q1', 'q2', 'q3',
  'k0', 'k1', 'k2', 'k3', 'v0', 'v1', 'v2', 'v3', 'key0', 'key1'];
const gains = ['q0', 'q1', 'q2', 'q3', 'k0', 'k1', 'k2', 'k3', 'v0', 'v1', 'v2', 'v3'];
const raw = (edit: Record<string, unknown> = {}) => ({ ...DEFAULT_IV61, ...edit });
function unavailable(value: unknown, code: string) {
  const record = deriveIV61(value);
  expect(record.status).toBe('unavailable');
  if (record.status !== 'unavailable') throw new Error('Expected a complete typed unavailable record.');
  expect(Object.keys(record)).toEqual(['status', 'code', 'reason']); expect(record.code).toBe(code);
  return record;
}
function fault(callback: () => unknown, code: string, reason?: string) {
  try { callback(); } catch (error) {
    expect(error).toBeInstanceOf(NumericalFault); expect((error as NumericalFault).code).toBe(code);
    if (reason !== undefined) expect((error as Error).message).toBe(reason);
    return;
  }
  throw new Error('Expected an actual helper fault.');
}

describe('IV61 complete raw17 and grouped-mask preflight — SOURCE ONLY, UNRUN', () => {
  it('requires exactly the declared own data fields, accepts plain/null-prototype complete replacements', () => {
    for (const value of [null, undefined, [], {}, 1, 'state', new Date(), Object.create(DEFAULT_IV61)])
      unavailable(value, 'INVALID_INPUT');
    for (const field of fields) { const missing: Record<string, unknown> = raw(); delete missing[field]; unavailable(missing, 'INVALID_INPUT'); }
    unavailable(raw({ extra: 0 }), 'INVALID_INPUT');
    const symbol = raw(); Object.defineProperty(symbol, Symbol('extra'), { value: 0 }); unavailable(symbol, 'INVALID_INPUT');
    const hidden = raw(); Object.defineProperty(hidden, 'extra', { value: 0 }); unavailable(hidden, 'INVALID_INPUT');
    expect(Object.keys(groupState(Object.assign(Object.create(null), raw())))).toEqual(fields);
    expect(Object.keys(groupState(Object.fromEntries(Object.entries(raw()).reverse())))).toEqual(fields);
    const nonenumerable = raw(); Object.defineProperty(nonenumerable, 'q0', { value: 1, enumerable: false });
    expect(Object.keys(groupState(nonenumerable))).toEqual(fields);
  });
  it('checks every descriptor before reading numeric values or reporting a domain error', () => {
    let reads = 0;
    const value = raw({ Hq: 0, q0: NaN });
    Object.defineProperty(value, 'key1', { get() { reads += 1; throw new Error('Accessor must not execute.'); } });
    unavailable(value, 'INVALID_INPUT'); expect(reads).toBe(0);
  });
  it('checks all fields for actual finite numbers before any domain, including inactive gains', () => {
    for (const field of fields) for (const value of [NaN, Infinity, -Infinity, true, false, null, undefined, '1'])
      unavailable(raw({ [field]: value }), 'NONFINITE');
    unavailable(raw({ Hq: 0, v3: NaN }), 'NONFINITE');
    unavailable(raw({ Hq: 1, Hkv: 1, q3: Infinity }), 'NONFINITE');
    unavailable(raw({ Hq: 3, Hkv: 1, k3: NaN }), 'NONFINITE');
    unavailable(raw({ Hq: 4, Hkv: 3, v3: NaN }), 'NONFINITE');
  });
  it('admits exactly eight head pairs and rejects fractional dimensions, unsupported bytes and inactive outliers', () => {
    for (const [Hq, Hkv] of [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 1], [4, 2], [4, 4]]) {
      const state = groupState(raw({ Hq, Hkv })); expect([state.Hq, state.Hkv]).toEqual([Hq, Hkv]);
    }
    for (const [Hq, Hkv] of [[1, 2], [2, 3], [3, 2], [4, 3]]) unavailable(raw({ Hq, Hkv }), 'INVALID_INPUT');
    for (const field of ['Hq', 'Hkv']) for (const value of [-0, -1, .5, 4.5, 5]) unavailable(raw({ [field]: value }), 'INVALID_INPUT');
    for (const elementBytes of [0, 1, 3, 4.5, 16]) unavailable(raw({ elementBytes }), 'INVALID_INPUT');
    for (const field of ['key0', 'key1']) for (const value of [-1, .5, 2]) unavailable(raw({ [field]: value }), 'INVALID_INPUT');
    for (const field of gains) for (const value of [-1.01, 1.01]) unavailable(raw({ [field]: value }), 'INVALID_INPUT');
    unavailable(raw({ Hq: 1, Hkv: 1, q3: 2 }), 'INVALID_INPUT');
    unavailable(raw({ Hq: 3, Hkv: 1, k3: -2 }), 'INVALID_INPUT');
  });
  it('captures all twelve gain zero signs once, freezes and detaches the admitted state', () => {
    const value = raw(Object.fromEntries(gains.map(field => [field, -0])));
    const captured = groupState(value);
    expect(Object.keys(captured)).toEqual(fields); expect(Object.isFrozen(captured)).toBe(true);
    for (const field of gains) expect(Object.is((captured as unknown as Record<string, number>)[field], -0)).toBe(true);
    value.q0 = 1; expect(Object.is(captured.q0, -0)).toBe(true);
    expect(groupState(raw({ key0: -0, key1: -0 })).key0 === 0).toBe(true);
    expect(groupState(raw({ key0: 0, key1: 1 })).key0).toBe(0);
  });
  it('orders raw, divisibility, prefix and complete mask checks before changing an existing collector', () => {
    const trace = groupTrace(); trace.add('seed', 'Existing', 'x=x', 'Preserve earlier evidence.', { x: -0 }, { x: -0 });
    const steps = [...trace.steps], outputs = { ...trace.outputs };
    fault(() => evaluateGrouped(raw({ Hq: 4, Hkv: 3, v3: NaN, key0: 0 }), trace, ''), 'NONFINITE');
    fault(() => evaluateGrouped(raw({ Hq: 4, Hkv: 3, key0: 0 }), trace, ''), 'INVALID_INPUT');
    for (const prefix of ['', '1bad', 'a-b', 'é', 'valid\n', null])
      fault(() => evaluateGrouped(raw({ key0: 0 }), trace, prefix as string), 'INVALID_INPUT');
    fault(() => evaluateGrouped(raw({ key0: 0 }), trace, 'valid'), 'FULLY_MASKED_ROW',
      'This query has no allowed keys; no probability distribution exists.');
    expect(trace.steps).toEqual(steps); expect(trace.outputs).toEqual(outputs);
  });
  it('rejects an empty first causal row before any collector or native call, even at zero gains', () => {
    const marker = new Error('Preflight must precede any native work.');
    const sqrt = vi.spyOn(Math, 'sqrt').mockImplementation(() => { throw marker; });
    const exp = vi.spyOn(Math, 'exp').mockImplementation(() => { throw marker; });
    try {
      for (const [Hq, Hkv] of [[1, 1], [3, 1], [3, 3], [4, 2]]) for (const key1 of [0, 1])
        unavailable(raw({ Hq, Hkv, key0: 0, key1, ...Object.fromEntries(gains.map(field => [field, 0])) }), 'FULLY_MASKED_ROW');
      const trace = groupTrace();
      const observer = { ...trace, add() { throw new Error('No collector callback before mask preflight.'); } };
      fault(() => evaluateGrouped(raw({ key0: 0, key1: 1 }), observer, 'empty'), 'FULLY_MASKED_ROW');
      expect(trace.steps).toEqual([]); expect(trace.outputs).toEqual({});
      expect(sqrt).not.toHaveBeenCalled(); expect(exp).not.toHaveBeenCalled();
    } finally { sqrt.mockRestore(); exp.mockRestore(); }
  });
  it('rethrows unknown reflection and native errors by their original identity', () => {
    const marker = new Error('Unknown sentinel.');
    const hostile = new Proxy({}, { getPrototypeOf() { throw marker; } });
    for (const run of [() => groupState(hostile), () => deriveIV61(hostile)]) {
      try { run(); } catch (error) { expect(error).toBe(marker); continue; }
      throw new Error('Unknown reflection failure must escape.');
    }
    for (const name of ['sqrt', 'exp'] as const) {
      const spy = vi.spyOn(Math, name).mockImplementation(() => { throw marker; });
      try {
        try { deriveIV61(raw()); } catch (error) { expect(error).toBe(marker); continue; }
        throw new Error('Unknown native failure must escape.');
      } finally { spy.mockRestore(); }
    }
  });
});
