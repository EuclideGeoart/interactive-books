import { NumericalFault, tensor, type StepRecord } from '../../../platform/numerics';

export function choice(value: number, choices: readonly number[], label: string) {
  if (!Number.isInteger(value) || !choices.includes(value)) {
    throw new NumericalFault('INVALID_INPUT', `${label} must be one of ${choices.join(', ')}.`);
  }
}

export function traceTensors(steps: StepRecord[]) {
  return steps.flatMap(step => Object.entries(step.outputs).map(([key, value]) =>
    tensor(`${step.id}.${key}`, [1, 1], ['scalar_row', 'scalar_column'], [value], `${step.id}: ${step.equation}`),
  ));
}
