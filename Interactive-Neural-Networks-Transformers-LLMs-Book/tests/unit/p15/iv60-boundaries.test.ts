// SOURCE ONLY — all imports, model/native calls, spies and assertions UNRUN.
import { describe, expect, it, vi } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { variantState, variantTrace, evaluateVariant } from '../../../src/parts/p15/model/variants';
import { DEFAULT_IV60, deriveIV60 } from '../../../src/parts/p15/model/iv60';

const fields = ['mode', 'query00', 'query01', 'query10', 'query11',
  'memory00', 'memory01', 'memory10', 'memory11', 'memory20', 'memory21',
  'q', 'k', 'v', 'key0', 'key1', 'key2'];
const words = fields.filter(key => key !== 'mode' && !key.startsWith('key'));
const raw = (edit: Record<string, unknown> = {}): Record<string, unknown> => ({ ...DEFAULT_IV60, ...edit });
function unavailable(value: unknown, code: string) {
  const record = deriveIV60(value);
  expect(record.status).toBe('unavailable');
  if (record.status !== 'unavailable') throw new Error('Expected a complete typed unavailable record.');
  expect(Object.keys(record)).toEqual(['status', 'code', 'reason']);
  expect(record.code).toBe(code);
  return record;
}
function fault(callback: () => unknown, code: string, reason?: string) {
  try { callback(); } catch (error) {
    expect(error).toBeInstanceOf(NumericalFault);
    expect((error as NumericalFault).code).toBe(code);
    if (reason !== undefined) expect((error as Error).message).toBe(reason);
    return;
  }
  throw new Error('Expected the real helper to throw.');
}

describe('IV60 raw17 and mask preflight contracts — SOURCE ONLY, UNRUN', () => {
  it('requires complete replacement with exactly the declared own data fields', () => {
    for (const value of [null, undefined, [], 1, 'state', {}, new Date(), Object.create(DEFAULT_IV60)])
      unavailable(value, 'INVALID_INPUT');
    for (const key of fields) { const missing: Record<string, unknown> = raw(); delete missing[key]; unavailable(missing, 'INVALID_INPUT'); }
    unavailable({ ...raw(), extra: 0 }, 'INVALID_INPUT');
    const symbol = raw(); Object.defineProperty(symbol, Symbol('extra'), { value: 0 }); unavailable(symbol, 'INVALID_INPUT');
    const hidden = raw(); Object.defineProperty(hidden, 'extra', { value: 0 }); unavailable(hidden, 'INVALID_INPUT');
    expect(Object.keys(variantState(Object.assign(Object.create(null), raw())))).toEqual(fields);
    const nonenumerable = raw(); Object.defineProperty(nonenumerable, 'query00', { value: 1, enumerable: false });
    expect(Object.keys(variantState(nonenumerable))).toEqual(fields);
  });
  it('checks every descriptor before capturing any numeric value or domain', () => {
    let reads = 0;
    const value = raw({ mode: 99, query00: NaN });
    Object.defineProperty(value, 'key2', { get() { reads += 1; throw new Error('A getter must never execute.'); } });
    unavailable(value, 'INVALID_INPUT'); expect(reads).toBe(0);
  });
  it('checks all finite fields before every domain, including inactive source slots', () => {
    for (const key of fields) for (const value of [NaN, Infinity, -Infinity, true, false, null, '1', undefined])
      unavailable(raw({ [key]: value }), 'NONFINITE');
    unavailable(raw({ mode: 99, memory21: NaN }), 'NONFINITE');
    unavailable(raw({ mode: 0, query11: Infinity }), 'NONFINITE');
    unavailable(raw({ mode: 1, memory21: NaN }), 'NONFINITE');
    unavailable(raw({ mode: 1, key2: NaN, q: 2 }), 'NONFINITE');
  });
  it('rejects unsupported modes, noninteger key bits and finite out-of-domain inactive inputs', () => {
    for (const mode of [-1, .5, 3]) unavailable(raw({ mode }), 'INVALID_INPUT');
    for (const key of ['key0', 'key1', 'key2']) for (const value of [-1, .5, 2])
      unavailable(raw({ [key]: value }), 'INVALID_INPUT');
    for (const key of words) for (const value of key.length === 1 ? [-1.01, 1.01] : [-4.01, 4.01])
      unavailable(raw({ [key]: value }), 'INVALID_INPUT');
    unavailable(raw({ mode: 0, query00: 5 }), 'INVALID_INPUT');
    unavailable(raw({ mode: 1, memory20: -5 }), 'INVALID_INPUT');
    unavailable(raw({ mode: 1, key2: 2 }), 'INVALID_INPUT');
  });
  it('retains every admitted source/gain signed zero and detaches the raw capture', () => {
    const value = raw(Object.fromEntries(words.map(key => [key, -0])));
    const captured = variantState(value);
    expect(Object.keys(captured)).toEqual(fields);
    for (const key of words) expect(Object.is((captured as unknown as Record<string, number>)[key], -0)).toBe(true);
    value.query00 = 3; expect(Object.is(captured.query00, -0)).toBe(true);
    expect(Object.isFrozen(captured)).toBe(true);
    for (const mode of [0, 1, 2]) expect(variantState(raw({ mode, key0: 0, key1: 0, key2: 0 })).mode).toBe(mode);
  });
  it('validates raw then prefix before empty-mask failure, without altering an existing collector', () => {
    const trace = variantTrace(); trace.add('seed', 'Existing', 'x=x', 'Preserved collector.', { x: -0 }, { x: -0 });
    const steps = [...trace.steps], outputs = { ...trace.outputs };
    const empty = raw({ mode: 1, key0: 0, key1: 1, key2: 1 });
    fault(() => evaluateVariant(raw({ ...empty, memory21: NaN }), trace, ''), 'NONFINITE');
    fault(() => evaluateVariant(raw({ ...empty, q: 2 }), trace, ''), 'INVALID_INPUT');
    for (const prefix of ['', '1bad', 'a-b', 'é', 'valid\n', null])
      fault(() => evaluateVariant(empty, trace, prefix as string), 'INVALID_INPUT');
    fault(() => evaluateVariant(empty, trace, 'valid'), 'FULLY_MASKED_ROW',
      'This query has no allowed keys; no probability distribution exists.');
    expect(trace.steps).toEqual(steps); expect(trace.outputs).toEqual(outputs);
  });
  it('fails any empty row before trace additions or native evaluation even at zero gains', () => {
    const marker = new Error('No native call is permitted before successful mask preflight.');
    const sqrt = vi.spyOn(Math, 'sqrt').mockImplementation(() => { throw marker; });
    const exp = vi.spyOn(Math, 'exp').mockImplementation(() => { throw marker; });
    try {
      for (const mode of [0, 1, 2]) unavailable(raw({ mode, q: 0, k: 0, v: 0, key0: 0, key1: 0, key2: 0 }), 'FULLY_MASKED_ROW');
      for (const key1 of [0, 1]) for (const key2 of [0, 1])
        unavailable(raw({ mode: 1, key0: 0, key1, key2 }), 'FULLY_MASKED_ROW');
      const trace = variantTrace();
      const observer = { ...trace, add() { throw new Error('Mask failure must precede collector calls.'); } };
      fault(() => evaluateVariant(raw({ mode: 1, key0: 0 }), observer, 'empty'), 'FULLY_MASKED_ROW');
      expect(trace.steps).toEqual([]); expect(trace.outputs).toEqual({});
      expect(sqrt).not.toHaveBeenCalled(); expect(exp).not.toHaveBeenCalled();
    } finally { sqrt.mockRestore(); exp.mockRestore(); }
  });
  it('preserves unknown reflection and native exceptions by identity', () => {
    const marker = new Error('Unknown identity sentinel.');
    const hostile = new Proxy({}, { getPrototypeOf() { throw marker; } });
    for (const run of [() => variantState(hostile), () => deriveIV60(hostile)]) {
      try { run(); } catch (error) { expect(error).toBe(marker); continue; }
      throw new Error('Unknown reflection failure must escape.');
    }
    const sqrt = vi.spyOn(Math, 'sqrt').mockImplementation(() => { throw marker; });
    try {
      try { deriveIV60(raw()); } catch (error) { expect(error).toBe(marker); return; }
      throw new Error('Unknown native failure must escape.');
    } finally { sqrt.mockRestore(); }
  });
});
