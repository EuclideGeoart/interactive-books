import { bounded, finite, tensor, NumericalFault, type StepRecord } from '../../../platform/numerics';

export const DEFAULT_DAG = Object.freeze({ x: 2, w: 0.5, b: 1, y: 1 });
// Each operand slot is an edge, even when both slots read the same stored node.
export const DAG_EDGES = [
  { id: 'q_w', source: 'w', target: 'q', formula: 'dq/dw=x' },
  { id: 'q_x', source: 'x', target: 'q', formula: 'dq/dx=w' },
  { id: 'r_q', source: 'q', target: 'r', formula: 'dr/dq=1' },
  { id: 'r_b', source: 'b', target: 'r', formula: 'dr/db=1' },
  { id: 's_left', source: 'q', target: 's', formula: 'ds/dq_left=q_right' },
  { id: 's_right', source: 'q', target: 's', formula: 'ds/dq_right=q_left' },
  { id: 'prediction_r', source: 'r', target: 'prediction', formula: 'dp/dr=1' },
  { id: 'prediction_s', source: 's', target: 'prediction', formula: 'dp/ds=1' },
  { id: 'error_prediction', source: 'prediction', target: 'error', formula: 'de/dp=1' },
  { id: 'error_y', source: 'y', target: 'error', formula: 'de/dy=-1' },
  { id: 'loss_error', source: 'error', target: 'loss', formula: 'dL/de=error' },
] as const;
export const REVERSE_EDGES = ['loss_error', 'error_prediction', 'error_y', 'prediction_r', 'prediction_s', 'r_b', 'r_q', 's_left', 's_right', 'q_w', 'q_x'] as const;
export const adjointKey = (node: string) => `adj${node[0].toUpperCase()}${node.slice(1)}`;

export function forwardDAG(state: Record<string, number>) {
  for (const key of Object.keys(DEFAULT_DAG)) {
    if (!Object.hasOwn(state, key)) throw new NumericalFault('NONFINITE', `${key} must be an own finite field.`);
    bounded(state[key], -100, 100, key);
  }
  const { x, w, b, y } = state;
  const q = finite(w * x, 'q');
  const r = finite(q + b, 'r');
  const s = finite(q * q, 's');
  const prediction = finite(r + s, 'prediction');
  const error = finite(prediction - y, 'error');
  const errorSquare = finite(error * error, 'errorSquare');
  const loss = finite(errorSquare / 2, 'loss');
  const outputs: Record<string, number> = {
    loss, prediction, q, r, s, error, errorSquare, x, w, b, y,
    local_q_w: x, local_q_x: w, local_r_q: 1, local_r_b: 1,
    local_s_left: q, local_s_right: q, local_prediction_r: 1,
    local_prediction_s: 1, local_error_prediction: 1, local_error_y: -1, local_loss_error: error,
  };
  const steps: StepRecord[] = [
    { id: 'forward_q', label: 'Forward: shared product q', equation: 'q=w*x', explanation: 'Store q once. Its value is read by three outgoing operand edges.', inputs: { w, x }, outputs: { q } },
    { id: 'forward_r', label: 'Forward: linear branch r', equation: 'r=q+b', explanation: 'The linear branch keeps a direct path from q to prediction.', inputs: { q, b }, outputs: { r } },
    { id: 'forward_s', label: 'Forward: tied product s', equation: 's=q_left*q_right; q_left=q_right=q', explanation: 's_left and s_right are distinct operand slots reading the same q node.', inputs: { q_left: q, q_right: q }, outputs: { s } },
    { id: 'forward_prediction', label: 'Forward: combine branches', equation: 'prediction=r+s', explanation: 'Both branches contribute to one scalar prediction.', inputs: { r, s }, outputs: { prediction } },
    { id: 'forward_error', label: 'Forward: signed error', equation: 'error=prediction-y', explanation: 'The target enters here, after prediction.', inputs: { prediction, y }, outputs: { error } },
    { id: 'forward_loss', label: 'Forward: half-squared loss', equation: 'loss=error*error/2', explanation: 'This unary half-square has one error edge with local derivative error.', inputs: { error }, outputs: { errorSquare, loss } },
  ];
  return { outputs, steps };
}

export function dagTensors(outputs: Record<string, number>, steps: StepRecord[]) {
  return [
    ...Object.entries(outputs).map(([id, value]) => tensor(id, [1, 1], ['scalar_row', 'scalar_column'], [value], `Explicit scalar DAG: ${id}; local_* denotes one operand edge.`)),
    ...steps.flatMap(step => Object.entries(step.outputs).map(([key, value]) => tensor(`${step.id}.${key}`, [1, 1], ['scalar_row', 'scalar_column'], [value], `${step.id}: ${step.equation}`))),
  ];
}
