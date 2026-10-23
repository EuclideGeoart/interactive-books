// SOURCE ONLY — imports, arithmetic, spies and assertions are all UNRUN.
import { expect, it, vi } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { DEFAULT_IV64, deriveIV64 } from '../../../src/parts/p15/model/iv64';
import { evaluateSystems, systemsState, systemsTrace } from '../../../src/parts/p15/model/systems';
import * as toy from '../../../src/parts/p15/model/timing-work';

const fields = ['B', 'L', 'T', 'D', 'M', 'Hq', 'Hkv', 'F', 'V', 'weightBits', 'kvBits'];
function fault(action: () => unknown): NumericalFault {
  try { action(); } catch (error) { if (error instanceof NumericalFault) return error; throw error; }
  throw Error('Expected an owned input/numerical fault.');
}
it('requires all eleven own DATA fields and retains detached VALUE choices in declared order — UNRUN', () => {
  expect(Object.keys(DEFAULT_IV64)).toEqual(fields); expect(Object.isFrozen(DEFAULT_IV64)).toBe(true);
  const raw = Object.create(null);
  for (const key of fields) Object.defineProperty(raw, key, { value: (DEFAULT_IV64 as any)[key], enumerable: false });
  const saved = systemsState(raw);
  expect(Object.keys(saved)).toEqual(fields); expect(Object.isFrozen(saved)).toBe(true);
  expect(saved).not.toBe(raw); expect(systemsState({ ...DEFAULT_IV64, D: -0 }).D === 0).toBe(true);
  for (const value of [null, [], true, 1, 'state', Object.assign(Object.create({ inherited: 1 }), DEFAULT_IV64),
    { ...DEFAULT_IV64, extra: 0 }, { ...DEFAULT_IV64, [Symbol('extra')]: 0 },
    Object.fromEntries(Object.entries(DEFAULT_IV64).slice(1))])
    expect(fault(() => systemsState(value)).code).toBe('INVALID_INPUT');
});
it('inspects EVERY descriptor before any finite check and invokes no raw accessor — UNRUN', () => {
  for (const key of fields) {
    let reads = 0, calls = 0;
    const raw: any = { ...DEFAULT_IV64, B: NaN };
    Object.defineProperty(raw, key, { enumerable: true, get() { reads++; throw Error('Raw getter executed.'); } });
    expect(fault(() => evaluateSystems(raw, { add() { calls++; } } as any, '!')).code).toBe('INVALID_INPUT');
    expect(reads).toBe(0); expect(calls).toBe(0);
  }
  const acquired: string[] = [];
  const raw = new Proxy({ ...DEFAULT_IV64, B: NaN }, {
    getOwnPropertyDescriptor(target, key) { acquired.push(String(key)); return Reflect.getOwnPropertyDescriptor(target, key); },
    get() { throw Error('Use captured descriptors, not raw property reads.'); },
  });
  expect(fault(() => systemsState(raw)).code).toBe('NONFINITE'); expect(acquired).toEqual(fields);
});
it('checks ALL finite operands before ANY integer domain, including unused D0 branches — UNRUN', () => {
  for (const key of fields) for (const value of [NaN, Infinity, -Infinity, true, '1', null, undefined]) {
    let calls = 0;
    expect(fault(() => evaluateSystems({ ...DEFAULT_IV64, B: 0, D: 0, [key]: value },
      { add() { calls++; } } as any, '!')).code).toBe('NONFINITE');
    expect(calls).toBe(0);
  }
  for (const [key, values] of Object.entries({ B: [0, 5, 1.5], L: [0, 5], T: [0, 17], D: [-1, 9, 0.5],
    M: [1, 17], Hq: [0, 5], Hkv: [0, 5], F: [0, 33], V: [1, 33], weightBits: [0, 4, 12, 64], kvBits: [0, 4, 12, 64] }))
    for (const value of values) expect(fault(() => systemsState({ ...DEFAULT_IV64, [key]: value })).code).toBe('INVALID_INPUT');
});
it('rejects incompatible head sharing and validates prefix only after state — UNRUN', () => {
  for (const raw of [{ ...DEFAULT_IV64, M: 3, Hq: 2 }, { ...DEFAULT_IV64, Hq: 1, Hkv: 2 },
    { ...DEFAULT_IV64, M: 6, Hq: 3, Hkv: 2 }])
    expect(fault(() => systemsState(raw)).code).toBe('INVALID_INPUT');
  for (const prefix of ['', '1bad', 'a-b', 'é', 'A\n']) {
    const trace = systemsTrace();
    expect(fault(() => evaluateSystems(DEFAULT_IV64, trace, prefix)).code).toBe('INVALID_INPUT');
    expect(trace.steps).toHaveLength(0);
    expect(fault(() => evaluateSystems({ ...DEFAULT_IV64, kvBits: Infinity }, trace, prefix)).code).toBe('NONFINITE');
  }
  expect(systemsState({ ...DEFAULT_IV64, D: 0 }).D).toBe(0);
});
it('keeps pure planner/preview independent of clocks, elementary natives, warmup and repetitions — UNRUN', () => {
  expect(systemsTrace).toBe(decoderTrace); expect(systemsTrace.length).toBe(0);
  const original = toy.createToyWork, runs: number[] = [];
  const factory = vi.spyOn(toy, 'createToyWork').mockImplementation(rows => {
    const actual = original(rows);
    return Object.freeze({ rows, run() { runs.push(rows); return actual.run(); }, inspect: actual.inspect });
  });
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => { throw Error('Pure path sampled a clock.'); });
  const native = [Math.exp, Math.sqrt, Math.log];
  try {
    Math.exp = Math.sqrt = Math.log = () => { throw Error('No elementary native belongs to this graph.'); };
    const result = deriveIV64(DEFAULT_IV64); expect(result.status).toBe('defined');
    expect(factory.mock.calls.map(call => call[0])).toEqual([1, 3]); expect(runs).toEqual([1, 3]);
    expect(clock).not.toHaveBeenCalled();
    if (result.status === 'defined') {
      expect(Object.keys(result)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
      expect(result.steps.length).toBeLessThanOrEqual(512);
      expect(result.tensors.some(tensor => /duration|latency|throughput|native/i.test(tensor.id))).toBe(false);
    }
  } finally { [Math.exp, Math.sqrt, Math.log] = native; vi.restoreAllMocks(); }
});
it('propagates unknown reflection/collector identity and preserves an actual partial collector — UNRUN', () => {
  for (const trap of ['getPrototypeOf', 'ownKeys', 'getOwnPropertyDescriptor']) {
    const marker = { unknown: trap };
    try { deriveIV64(new Proxy({ ...DEFAULT_IV64 }, { [trap]() { throw marker; } })); throw Error('Reflection error swallowed.'); }
    catch (error) { expect(error).toBe(marker); }
  }
  const trace = systemsTrace(), add = trace.add, marker = new Error('unchanged collector'); let calls = 0;
  const observer = { ...trace, add(...args: Parameters<typeof add>) { if (++calls === 3) throw marker; add(...args); } };
  try { evaluateSystems(DEFAULT_IV64, observer, 'Partial'); throw Error('Collector error swallowed.'); }
  catch (error) { expect(error).toBe(marker); }
  expect(trace.steps).toHaveLength(2);
});
