import { bounded, NumericalFault } from '../../../platform/numerics';
export { componentTrace as positionTrace } from '../../p07/model/components';

export const PERMUTATIONS = [
  [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0],
] as const;
export const POSITION_ATTENTION_DEFAULTS = Object.freeze({
  permutation: 4, signal: 0,
  x000: 1, x001: 0, x010: 0, x011: 1, x020: 1, x021: 1,
  wq00: 1, wq01: 0, wq10: 0, wq11: 1,
  wk00: 1, wk01: 0, wk10: 0, wk11: 1,
  wv00: 1, wv01: 0, wv10: 0, wv11: 1,
});
export const POSITION_EMBEDDING_DEFAULTS = Object.freeze({
  kind: 1, base: 10000, p0: 0, p1: 1, p2: 2,
  x00: 1, x01: 0, x02: 0, x03: 0,
  x10: 0, x11: 1, x12: 0, x13: 0,
  x20: 0, x21: 0, x22: 1, x23: 0,
  l00: 0, l01: 0, l02: 0, l03: 0,
  l10: 1, l11: 0, l12: 0, l13: 0,
  l20: 0, l21: 1, l22: 0, l23: 0,
  l30: 0, l31: 0, l32: 1, l33: 0,
});
export const ROPE_DEFAULTS = Object.freeze({
  D: 4, base: 10000, m: 1, n: 3,
  q0: 1, q1: 2, q2: 0, q3: 1, k0: 3, k1: -1, k2: 2, k3: 0,
});

export function positionState(state: Record<string, number>, stage: 34 | 35 | 36): Record<string, number> {
  if (stage !== 34 && stage !== 35 && stage !== 36)
    throw new NumericalFault('INVALID_INPUT', 'Use positional lesson 34, 35 or 36.');
  const defaults = stage === 34 ? POSITION_ATTENTION_DEFAULTS : stage === 35 ? POSITION_EMBEDDING_DEFAULTS : ROPE_DEFAULTS;
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Use a plain object containing exactly the named scalar fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(defaults).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(defaults, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every own scalar field and no extras or symbols, including inactive fields.');
  const s: Record<string, number> = {};
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('INVALID_INPUT', `${key} must be an own scalar field.`);
    let min = stage === 34 ? -2 : -4, max = stage === 34 ? 2 : 4;
    const integer = ['permutation', 'signal', 'kind', 'D', 'p0', 'p1', 'p2', 'm', 'n'].includes(key);
    if (key === 'permutation') { min = 0; max = 5; }
    else if (key === 'signal' || key === 'kind') { min = 0; max = 1; }
    else if (key === 'base') { min = 1; max = 10000; }
    else if (key === 'D') { min = 2; max = 4; }
    else if (['p0', 'p1', 'p2', 'm', 'n'].includes(key)) { min = 0; max = 8; }
    s[key] = bounded(state[key], min, max, key);
    if (integer && !Number.isInteger(s[key])) throw new NumericalFault('INVALID_INPUT', `${key} must be an integer choice.`);
  }
  // Check every stored scalar before rejecting a scheme's unsupported shape or position.
  if (stage === 35 && s.kind === 0 && [s.p0, s.p1, s.p2].some(position => position > 3))
    throw new NumericalFault('UNSUPPORTED_SIZE', 'The learned table has rows 0..3 only. Choose positions 0..3; no clamping, wrapping or extrapolation is performed.');
  if (stage === 36 && s.D % 2 !== 0)
    throw new NumericalFault('SHAPE_MISMATCH', 'RoPE rotates adjacent feature pairs: D must be even (2 or 4).');
  return s;
}
