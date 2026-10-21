import { bounded, finite, NumericalFault, type StepRecord } from '../../../platform/numerics';

export const VOCABULARY = ['oak', 'river', 'sun'] as const;
export const EMBEDDING_DEFAULTS = { e00: 1, e01: 0, e10: 0, e11: 1, e20: 1, e21: 1 };

export function embeddingState(state: Record<string, number>, defaults: Readonly<Record<string, number>>, bounds: Record<string, [number, number]>, integers: string[] = []) {
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Use a plain object containing exactly the named scalar fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(defaults).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(defaults, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every named field and no extra fields, including inactive slots.');
  const copy: Record<string, number> = {};
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('INVALID_INPUT', `${key} must be an own field.`);
    copy[key] = bounded(state[key], ...bounds[key], key);
    if (integers.includes(key) && !Number.isInteger(copy[key])) throw new NumericalFault('INVALID_INPUT', `${key} must be an integer choice.`);
  }
  return copy;
}

export function embeddingRows(s: Record<string, number>): number[] {
  return [s.e00, s.e01, s.e10, s.e11, s.e20, s.e21];
}

export function embeddingTrace() {
  const outputs: Record<string, number> = {};
  const steps: StepRecord[] = [];
  function add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, values: Record<string, number>) {
    Object.entries(inputs).forEach(([k, v]) => finite(v, k));
    Object.entries(values).forEach(([k, v]) => finite(v, k));
    Object.assign(outputs, values);
    steps.push({ id, label, equation, explanation, inputs: { ...inputs }, outputs: { ...values } });
  }
  return { outputs, steps, add };
}
