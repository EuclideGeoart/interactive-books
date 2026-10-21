import { NumericalFault, tensor, type NumericalResult, type StepRecord, type TensorRecord } from '../../../platform/numerics';

export type TextState = Record<string, string | number>;
export type DefinedTextResult = Extract<NumericalResult, { status: 'defined' }> & { texts: Record<string, string | string[]> };
export type TextResult = DefinedTextResult | Extract<NumericalResult, { status: 'unavailable' }>;
export const EOS = 512;
export const BYTE_BOUND = 32;
export const CHARACTER_BASE = 1024;

export function textState(state: TextState, defaults: TextState): TextState {
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Provide a plain object with exactly the named fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== Object.keys(defaults).length || keys.some(key => typeof key !== 'string' || !Object.hasOwn(defaults, key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every own field and no extra or symbol fields.');
  for (const key of Object.keys(defaults)) {
    const descriptor = Object.getOwnPropertyDescriptor(state, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw new NumericalFault('INVALID_INPUT', `${key} must be an own data field.`);
  }
  if (typeof state.text !== 'string') throw new NumericalFault('INVALID_INPUT', 'text must be an actual string, without coercion.');
  const result: TextState = { text: state.text };
  for (const key of Object.keys(defaults).filter(key => key !== 'text')) {
    const value = state[key], max = key === 'vocabLimit' ? 8 : 1;
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new NumericalFault('NONFINITE', `${key} must be an actual finite number.`);
    if (!Number.isInteger(value) || value < 0 || value > max) throw new NumericalFault('INVALID_INPUT', `${key} must be an integer from 0 to ${max}.`);
    result[key] = value;
  }
  return result;
}

export function textTrace() {
  const steps: StepRecord[] = [];
  function add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, outputs: Record<string, number>) {
    for (const value of [...Object.values(inputs), ...Object.values(outputs)])
      if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647)
        throw new NumericalFault('INVALID_INPUT', 'Text trace operands must be exact int32 integers.');
    if (steps.length >= 512) throw new NumericalFault('UNSUPPORTED_SIZE', 'At most 512 operations are supported.');
    steps.push({ id, label, equation, explanation, inputs: { ...inputs }, outputs: { ...outputs } });
  }
  return { steps, add };
}
export type TextTrace = ReturnType<typeof textTrace>;

export function integerTensor(id: string, axis: string, values: number[], provenance: string): TensorRecord[] {
  if (!values.length) return [];
  const record = tensor(id, [values.length], [axis], values, provenance);
  if (values.some(value => !Number.isInteger(value) || value < -2147483648 || value > 2147483647))
    throw new NumericalFault('INVALID_INPUT', `${id} requires int32 integers.`);
  record.dtype = 'int32'; record.precision = 0;
  return [record];
}

export function textResult(summary: Record<string, number>, trace: TextTrace, tensors: TensorRecord[], texts: Record<string, string | string[]>): DefinedTextResult {
  const outputs = { ...summary };
  for (const step of trace.steps) for (const [key, value] of Object.entries(step.outputs)) outputs[`${step.id}_${key}`] = value;
  return { status: 'defined', outputs, steps: trace.steps, tensors, texts };
}
