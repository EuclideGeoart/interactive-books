import type { NumericalResult } from './numerics';
// Reject cycles and exotic containers: a trace must remain serializable and immutable.
export function snapshot<T>(value: T, ancestors = new Set<object>()): T {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'object') throw new TypeError('Trace values must be finite, plain JSON data.');
  if (ancestors.has(value)) throw new TypeError('Cyclic trace state is unsupported.');
  const proto = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && proto !== Object.prototype && proto !== null) throw new TypeError('Copy typed arrays to plain arrays before tracing.');
  const next = new Set(ancestors); next.add(value);
  if (Array.isArray(value)) {
    for (let i=0;i<value.length;i++) if (!Object.hasOwn(value,i)) throw new TypeError('Sparse trace arrays are unsupported.');
    return Object.freeze(value.map(v => snapshot(v, next))) as T;
  }
  const copy = Object.create(null);
  for (const [key,child] of Object.entries(value)) Object.defineProperty(copy,key,{value:snapshot(child,next),enumerable:true});
  return Object.freeze(copy) as T;
}
export function traceFrom(result: NumericalResult): NumericalResult {
  if (result.status === 'defined' && result.steps.length > 512) throw new RangeError('At most 512 trace steps are supported.');
  return snapshot(result);
}
export const cursorAt = (count: number, index: number): number => {
  if (!Number.isInteger(count) || count < 1 || !Number.isFinite(index)) throw new RangeError('A trace needs a positive count and finite index.');
  return Math.max(0, Math.min(count-1, Math.trunc(index)));
};
