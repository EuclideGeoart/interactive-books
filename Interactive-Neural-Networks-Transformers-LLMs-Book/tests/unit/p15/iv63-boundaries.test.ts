// SOURCE ONLY — every import/call/assertion UNRUN under the FluxGeo resource hold.
import { expect, it } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { DEFAULT_IV63, deriveIV63 } from '../../../src/parts/p15/model/iv63';
import { evaluateQuantization, quantizationState, quantizationTrace, roundTiesToEven } from '../../../src/parts/p15/model/quantization';

const fields = ['bits', 'mode', 'clip', 'w00', 'w01', 'w10', 'w11', 'w20', 'w21', 'x0', 'x1', 'x2'];
function fault(action: () => unknown): NumericalFault {
  try { action(); } catch (error) { if (error instanceof NumericalFault) return error; throw error; }
  throw Error('Expected a declared numerical/input fault.');
}
it('admits only exact complete raw12 own data and retains ordered detached words — UNRUN', () => {
  expect(Object.keys(DEFAULT_IV63)).toEqual(fields); expect(Object.isFrozen(DEFAULT_IV63)).toBe(true);
  const raw = Object.create(null);
  for (const key of fields) Object.defineProperty(raw, key, { value: (DEFAULT_IV63 as any)[key], enumerable: false });
  const saved = quantizationState(raw);
  expect(Object.keys(saved)).toEqual(fields); expect(Object.isFrozen(saved)).toBe(true);
  for (const value of [null, [], 1, 'state', Object.assign(Object.create({ inherited: 1 }), DEFAULT_IV63),
    { ...DEFAULT_IV63, extra: 0 }, { ...DEFAULT_IV63, [Symbol('extra')]: 0 },
    Object.fromEntries(Object.entries(DEFAULT_IV63).slice(1))])
    expect(fault(() => quantizationState(value)).code).toBe('INVALID_INPUT');
  const zeros = quantizationState({ ...DEFAULT_IV63, mode: -0, w01: -0, x0: -0 });
  expect(zeros.mode === 0).toBe(true); expect(Object.is(zeros.w01, -0)).toBe(true); expect(Object.is(zeros.x0, -0)).toBe(true);
});
it('collects ALL descriptors before finite checks and never invokes raw getters — UNRUN', () => {
  for (const key of fields) {
    let reads = 0, frames = 0;
    const raw: any = { ...DEFAULT_IV63, bits: NaN };
    Object.defineProperty(raw, key, { enumerable: true, get() { reads++; throw Error('Getter executed.'); } });
    const observer: any = { add() { frames++; throw Error('Early frame.'); } };
    expect(fault(() => evaluateQuantization(raw, observer, '!')).code).toBe('INVALID_INPUT');
    expect(reads).toBe(0); expect(frames).toBe(0);
  }
  const acquired: string[] = [];
  const raw = new Proxy({ ...DEFAULT_IV63, bits: NaN }, {
    getOwnPropertyDescriptor(target, key) { acquired.push(String(key)); return Reflect.getOwnPropertyDescriptor(target, key); },
    get() { throw Error('Raw property get must not replace captured descriptors.'); },
  });
  expect(fault(() => quantizationState(raw)).code).toBe('NONFINITE'); expect(acquired).toEqual(fields);
});
it('performs ALL finite guards before ANY domains, even for unused/all-zero weight groups — UNRUN', () => {
  for (const key of fields) for (const value of [NaN, Infinity, -Infinity, true, '1', null, undefined]) {
    let frames = 0;
    expect(fault(() => evaluateQuantization({ ...DEFAULT_IV63, bits: 0, [key]: value },
      { add() { frames++; } } as any, '!')).code).toBe('NONFINITE');
    expect(frames).toBe(0);
  }
  const zero = { ...DEFAULT_IV63, w00: 0, w01: 0, w10: 0, w11: 0, w20: 0, w21: 0 };
  expect(fault(() => evaluateQuantization({ ...zero, bits: 0, x2: Infinity }, quantizationTrace(), '!')).code).toBe('NONFINITE');
  for (const [key, values] of Object.entries({ bits: [0, 1, 2.5, 5, 16], mode: [-1, 0.5, 2], clip: [0, 0.125, 5],
    w00: [-5, 5, Number.MAX_VALUE], x2: [-5, 5, -Number.MAX_VALUE] }))
    for (const value of values) expect(fault(() => quantizationState({ ...DEFAULT_IV63, [key]: value })).code).toBe('INVALID_INPUT');
  for (const prefix of ['', '1bad', 'a-b', 'é', 'A\n']) {
    const trace = quantizationTrace(); expect(fault(() => evaluateQuantization(DEFAULT_IV63, trace, prefix)).code).toBe('INVALID_INPUT');
    expect(trace.steps).toHaveLength(0);
  }
});
it('rounds represented quotients to nearest EVEN including negative halves and canonical integer zero — UNRUN', () => {
  for (const [input, expected] of [[-2.5, -2], [-1.5, -2], [-0.5, 0], [0.5, 0], [1.5, 2], [2.5, 2],
    [-512, -512], [512, 512], [-Number.MIN_VALUE, 0], [Number.MIN_VALUE, 0], [-0, 0]])
    expect(Object.is(roundTiesToEven(input), expected)).toBe(true);
  expect(roundTiesToEven(0.5) + 1).toBe(1); expect(roundTiesToEven(0.5 + 1)).toBe(2);
  for (const value of [NaN, Infinity, -Infinity, true, '1', null])
    expect(fault(() => roundTiesToEven(value as any)).code).toBe('NONFINITE');
  for (const value of [-513, 513, Number.MAX_VALUE]) expect(fault(() => roundTiesToEven(value)).code).toBe('INVALID_INPUT');
});
it('distinguishes a valid zero-group policy from nonzero span whose stored scale underflows — UNRUN', () => {
  const zero = { ...DEFAULT_IV63, w00: 0, w01: -0, w10: 0, w11: 0, w20: 0, w21: 0 };
  const trace = quantizationTrace(); const actual = evaluateQuantization(zero, trace, 'Zero');
  expect(actual.output.values).toEqual([0, 0]); expect(actual.output.values.every(v => Object.is(v, 0))).toBe(true);
  expect(actual.tensors.includes(actual.output)).toBe(true);
  const tiny = { ...zero, w00: Number.MIN_VALUE };
  const unavailable = deriveIV63(tiny);
  expect(unavailable).toEqual({ status: 'unavailable', code: 'UNAVAILABLE',
    reason: 'A nonzero calibration span produced a zero scale; choose a larger span or fewer bits.' });
  expect(Object.keys(unavailable)).toEqual(['status', 'code', 'reason']);
});
it('retains actual collector prefixes and propagates unknown reflection/native/collector identities — UNRUN', () => {
  expect(quantizationTrace).toBe(decoderTrace); expect(quantizationTrace.length).toBe(0);
  for (const trap of ['getPrototypeOf', 'ownKeys', 'getOwnPropertyDescriptor']) {
    const marker = { unknown: trap };
    try { deriveIV63(new Proxy({ ...DEFAULT_IV63 }, { [trap]() { throw marker; } })); throw Error('Unknown reflection swallowed.'); }
    catch (error) { expect(error).toBe(marker); }
  }
  const trace = quantizationTrace(), add = trace.add, marker = new Error('original collector'); let calls = 0;
  const observer = { ...trace, add(...args: Parameters<typeof add>) { if (++calls === 3) throw marker; add(...args); } };
  try { evaluateQuantization(DEFAULT_IV63, observer, 'Partial'); throw Error('Collector error swallowed.'); }
  catch (error) { expect(error).toBe(marker); }
  expect(trace.steps).toHaveLength(2);
  const exp = Math.exp, sqrt = Math.sqrt;
  try {
    Math.exp = Math.sqrt = () => { throw Error('Quantization must not call an elementary native.'); };
    expect(deriveIV63(DEFAULT_IV63).status).toBe('defined');
  } finally { Math.exp = exp; Math.sqrt = sqrt; }
});
