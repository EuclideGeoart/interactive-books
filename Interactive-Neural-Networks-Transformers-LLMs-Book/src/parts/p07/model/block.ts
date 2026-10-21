import { bounded, NumericalFault } from '../../../platform/numerics';
import { headState, OUTPUT_HEAD_DEFAULTS } from '../../p06/model/heads';
import { NORM_DEFAULTS } from './components';
import { FFN_PARAMETERS } from './ffn';

export const BLOCK_DEFAULTS = Object.freeze({
  ...OUTPUT_HEAD_DEFAULTS,
  ...Object.fromEntries(Object.entries(NORM_DEFAULTS).filter(([key]) => key.startsWith('x'))),
  ...FFN_PARAMETERS,
  n1gamma0: 1, n1gamma1: 1, n1beta0: 0, n1beta1: 0, n1epsilon: 3,
  n2gamma0: 1, n2gamma1: 1, n2beta0: 0, n2beta1: 0, n2epsilon: 3,
});

export function blockState(state: Record<string, number>): Record<string, number> {
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Use a plain object containing exactly the named scalar fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(BLOCK_DEFAULTS).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(BLOCK_DEFAULTS, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide all 81 own scalar fields and no extras, including inactive slots.');
  for (const key of Object.keys(BLOCK_DEFAULTS))
    if (!Object.hasOwn(state, key)) throw new NumericalFault('INVALID_INPUT', `${key} must be an own field.`);
  const s = headState(Object.fromEntries(Object.keys(OUTPUT_HEAD_DEFAULTS).map(key => [key, state[key]])), 29);
  for (const key of Object.keys(BLOCK_DEFAULTS)) if (!Object.hasOwn(OUTPUT_HEAD_DEFAULTS, key))
    s[key] = bounded(state[key], key.endsWith('epsilon') ? 1e-8 : -4, 4, key);
  return s;
}
