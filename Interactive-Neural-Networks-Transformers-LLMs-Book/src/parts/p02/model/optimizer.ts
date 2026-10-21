import { bounded, NumericalFault } from '../../../platform/numerics';
import { fixedState } from './vector-layer';

export { layerTrace as optimizerTrace } from './vector-layer';

export function optimizerState(state: Record<string, number>, defaults: Readonly<Record<string, number>>, bounds: Record<string, [number, number]>, integers: string[] = []) {
  const s = fixedState(state, defaults);
  for (const key of Object.keys(defaults)) bounded(s[key], ...bounds[key], key);
  for (const key of integers) if (!Number.isInteger(s[key])) throw new NumericalFault('INVALID_INPUT', `${key} must be an integer choice.`);
  return s;
}
