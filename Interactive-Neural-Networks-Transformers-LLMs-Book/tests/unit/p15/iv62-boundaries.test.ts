// SOURCE ONLY — imports, native calls, checks and assertions UNRUN.
import { describe, expect, it, vi } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { moeState, moeTrace, evaluateMoe } from '../../../src/parts/p15/model/moe';
import { DEFAULT_IV62, deriveIV62 } from '../../../src/parts/p15/model/iv62';

const fields = ['topK', 'capacity', 'x00', 'x01', 'x10', 'x11', 'x20', 'x21',
  'r0', 'r1', 'r2', 'b0', 'b1', 'b2', 'e0', 'e1', 'e2'];
const floating = fields.slice(2);
const raw = (edit: Record<string, unknown> = {}) => ({ ...DEFAULT_IV62, ...edit });
function unavailable(value: unknown, code: string) {
  const record = deriveIV62(value);
  expect(record.status).toBe('unavailable');
  if (record.status !== 'unavailable') throw new Error('Expected a complete typed unavailable result.');
  expect(Object.keys(record)).toEqual(['status', 'code', 'reason']); expect(record.code).toBe(code);
}
function fault(callback: () => unknown, code: string) {
  try { callback(); } catch (error) {
    expect(error).toBeInstanceOf(NumericalFault); expect((error as NumericalFault).code).toBe(code); return;
  }
  throw new Error('Expected an actual helper fault.');
}
function identity(callback: () => unknown, marker: unknown) {
  try { callback(); } catch (error) { expect(error).toBe(marker); return; }
  throw new Error('Unknown error must escape unchanged.');
}

describe('IV62 complete raw17/preflight — SOURCE ONLY, UNRUN', () => {
  it('requires complete own data fields and accepts detached ordinary/null-prototype replacements', () => {
    for (const value of [null, undefined, [], {}, 1, 'state', new Date(), Object.create(DEFAULT_IV62)]) unavailable(value, 'INVALID_INPUT');
    for (const field of fields) { const value: Record<string, unknown> = raw(); delete value[field]; unavailable(value, 'INVALID_INPUT'); }
    for (const value of [raw({ extra: 0 }), raw({ helper: 'moeState' })]) unavailable(value, 'INVALID_INPUT');
    const symbol = raw(); Object.defineProperty(symbol, Symbol('extra'), { value: 0 }); unavailable(symbol, 'INVALID_INPUT');
    const hidden = raw(); Object.defineProperty(hidden, 'extra', { value: 0 }); unavailable(hidden, 'INVALID_INPUT');
    for (const value of [Object.assign(Object.create(null), raw()), Object.fromEntries(Object.entries(raw()).reverse())])
      expect(Object.keys(moeState(value))).toEqual(fields);
    const nonenumerable = raw(); Object.defineProperty(nonenumerable, 'e2', { value: 1, enumerable: false });
    expect(Object.keys(moeState(nonenumerable))).toEqual(fields);
  });
  it('captures each own descriptor once without invoking raw property-get hooks', () => {
    const reads: Record<string, number> = {}, source = raw({ e2: -0 });
    let keyReads = 0;
    const observed = new Proxy(source, {
      ownKeys(target) { keyReads++; return Reflect.ownKeys(target); },
      getOwnPropertyDescriptor(target, key) {
        if (typeof key === 'string') reads[key] = (reads[key] ?? 0) + 1;
        return Reflect.getOwnPropertyDescriptor(target, key);
      },
      get() { throw new Error('Raw scalar property reads must use saved data descriptors.'); },
    });
    const state = moeState(observed);
    expect(keyReads).toBe(1); expect(fields.map(field => reads[field])).toEqual(fields.map(() => 1));
    expect(Object.is(state.e2, -0)).toBe(true); source.e2 = 1; expect(Object.is(state.e2, -0)).toBe(true);
  });
  it('checks ALL descriptors before numeric/domain checks, without executing any getter', () => {
    let reads = 0;
    for (const field of fields) {
      const value = raw({ topK: 0, x00: NaN });
      Object.defineProperty(value, field, { get() { reads++; throw new Error('Accessor must not execute.'); } });
      unavailable(value, 'INVALID_INPUT');
    }
    expect(reads).toBe(0);
  });
  it('checks all17 actual finite numbers before ANY domain, including zero-capacity and unused expert operands', () => {
    for (const field of fields) for (const value of [NaN, Infinity, -Infinity, true, false, null, undefined, '1'])
      unavailable(raw({ [field]: value }), 'NONFINITE');
    unavailable(raw({ topK: 0, e2: NaN }), 'NONFINITE');
    unavailable(raw({ capacity: 0, e2: Infinity }), 'NONFINITE');
    unavailable(raw({ capacity: 0, x21: NaN }), 'NONFINITE');
    unavailable(raw({ topK: 1, r2: NaN }), 'NONFINITE');
  });
  it('admits topK1/2 and capacity0..3, rejecting fractional choices and all out-of-range operands', () => {
    for (const topK of [1, 2]) for (const capacity of [0, 1, 2, 3]) {
      const state = moeState(raw({ topK, capacity })); expect([state.topK, state.capacity]).toEqual([topK, capacity]);
    }
    for (const topK of [-0, -1, .5, 1.5, 3]) unavailable(raw({ topK }), 'INVALID_INPUT');
    for (const capacity of [-1, .5, 3.5, 4]) unavailable(raw({ capacity }), 'INVALID_INPUT');
    for (const field of ['x00', 'x01', 'x10', 'x11', 'x20', 'x21', 'b0', 'b1', 'b2'])
      for (const value of [-2.01, 2.01]) unavailable(raw({ [field]: value }), 'INVALID_INPUT');
    for (const field of ['r0', 'r1', 'r2', 'e0', 'e1', 'e2'])
      for (const value of [-1.01, 1.01]) unavailable(raw({ [field]: value }), 'INVALID_INPUT');
    unavailable(raw({ capacity: 0, e2: 2 }), 'INVALID_INPUT');
    unavailable(raw({ topK: 1, e2: -2 }), 'INVALID_INPUT');
  });
  it('retains every floating -0 word, detaches/freeze captures, and treats capacity zero as a VALUE', () => {
    const source = raw(Object.fromEntries(floating.map(field => [field, -0]))), state = moeState(source);
    expect(Object.keys(state)).toEqual(fields); expect(Object.isFrozen(state)).toBe(true);
    for (const field of floating) expect(Object.is((state as unknown as Record<string, number>)[field], -0)).toBe(true);
    source.e2 = 1; expect(Object.is(state.e2, -0)).toBe(true);
    expect(moeState(raw({ capacity: -0 })).capacity === 0).toBe(true);
  });
  it('completes raw/domain/prefix preflight before collector/native work, even at capacity zero', () => {
    const trace = moeTrace(); trace.add('seed', 'Existing', 'x=x', 'Earlier evidence remains.', { x: -0 }, { x: -0 });
    const saved = { steps: [...trace.steps], outputs: { ...trace.outputs } }, marker = new Error('No native call during invalid preflight.');
    const exp = vi.spyOn(Math, 'exp').mockImplementation(() => { throw marker; });
    const sqrt = vi.spyOn(Math, 'sqrt').mockImplementation(() => { throw marker; });
    try {
      fault(() => evaluateMoe(raw({ topK: 0, e2: NaN }), trace, ''), 'NONFINITE');
      fault(() => evaluateMoe(raw({ topK: 0 }), trace, ''), 'INVALID_INPUT');
      for (const prefix of ['', '1bad', 'a-b', 'é', 'valid\n', null])
        fault(() => evaluateMoe(raw({ capacity: 0 }), trace, prefix as string), 'INVALID_INPUT');
      expect(trace.steps).toEqual(saved.steps); expect(trace.outputs).toEqual(saved.outputs);
      expect(exp).not.toHaveBeenCalled(); expect(sqrt).not.toHaveBeenCalled();
    } finally { exp.mockRestore(); sqrt.mockRestore(); }
  });
  it('does actual router work at capacity0: exactly9 exp occurrences and no sqrt', () => {
    const original = Math.exp, exp = vi.spyOn(Math, 'exp').mockImplementation(argument => original(argument));
    const sqrt = vi.spyOn(Math, 'sqrt').mockImplementation(() => { throw new Error('MoE does not need sqrt.'); });
    try {
      for (const topK of [1, 2]) {
        exp.mockClear(); const result = deriveIV62(raw({ topK, capacity: 0 }));
        expect(result.status).toBe('defined'); expect(exp).toHaveBeenCalledTimes(9); expect(sqrt).not.toHaveBeenCalled();
      }
    } finally { exp.mockRestore(); sqrt.mockRestore(); }
  });
  it('preserves unknown reflection, collector and native exceptions by identity', () => {
    const marker = new Error('Unknown sentinel.'), hostile = new Proxy({}, { getPrototypeOf() { throw marker; } });
    identity(() => moeState(hostile), marker); identity(() => deriveIV62(hostile), marker);
    const trace = moeTrace(), observer = { ...trace, add() { throw marker; } };
    identity(() => evaluateMoe(raw(), observer, 'observer'), marker);
    const exp = vi.spyOn(Math, 'exp').mockImplementation(() => { throw marker; });
    try { identity(() => deriveIV62(raw()), marker); } finally { exp.mockRestore(); }
  });
});
