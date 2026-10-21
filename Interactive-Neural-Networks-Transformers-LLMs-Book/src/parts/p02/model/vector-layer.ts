import { bounded, finite, NumericalFault, type StepRecord } from '../../../platform/numerics';

export function fixedState(state: Record<string, number>, defaults: Readonly<Record<string, number>>): Record<string, number> {
  if (!state || typeof state !== 'object' || Array.isArray(state)) throw new NumericalFault('INVALID_INPUT', 'State must be a scalar-field object.');
  const values: Record<string, number> = {};
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('NONFINITE', `${key} must be an own finite field.`);
    values[key] = bounded(state[key], -20, 20, key);
  }
  if (Object.keys(state).some(key => !Object.hasOwn(defaults, key))) throw new NumericalFault('SHAPE_MISMATCH', 'Only the declared fixed-width scalar fields are supported.');
  return values;
}

export function layerTrace(state: Record<string, number>) {
  const outputs = { ...state };
  const steps: StepRecord[] = [];
  function add(id: string, label: string, equation: string, explanation: string, inputs: Record<string, number>, values: Record<string, number>) {
    Object.entries(inputs).forEach(([key, value]) => finite(value, key));
    Object.entries(values).forEach(([key, value]) => finite(value, key));
    Object.assign(outputs, values);
    steps.push({ id, label, equation, explanation, inputs: { ...inputs }, outputs: { ...values } });
  }
  return { outputs, steps, add };
}
