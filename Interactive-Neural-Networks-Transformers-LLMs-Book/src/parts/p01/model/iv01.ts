import { bounded, finite, tensor, unavailable, type NumericalResult, type StepRecord } from '../../../platform/numerics';
import { choice, traceTensors } from './support';

export const DEFAULT_IV01 = Object.freeze({ x: 2, y: 5, w: 1, b: 0, eta: 0.125, update: 0 });

export function deriveIV01(state: Record<string, number>): NumericalResult {
  try {
    for (const key of Object.keys(DEFAULT_IV01)) bounded(state[key], key === 'eta' ? 0 : -100, key === 'eta' ? 2 : 100, key);
    choice(state.update, [0, 1], 'update');
    const { x, y, w, b, eta, update } = state;
    const product = finite(w * x, 'w*x');
    const prediction = finite(product + b, 'prediction');
    const error = finite(prediction - y, 'error');
    const squaredError = finite(error * error, 'squaredError');
    const loss = finite(squaredError / 2, 'loss');
    const dW = finite(error * x, 'dW');
    const dB = error;
    const deltaW = finite(eta * dW, 'deltaW');
    const deltaB = finite(eta * dB, 'deltaB');
    const proposedW = finite(w - deltaW, 'proposedW');
    const proposedB = finite(b - deltaB, 'proposedB');
    const nextW = update === 1 ? proposedW : w;
    const nextB = update === 1 ? proposedB : b;
    const nextProduct = finite(nextW * x, 'nextProduct');
    const nextPrediction = finite(nextProduct + nextB, 'nextPrediction');
    const nextError = finite(nextPrediction - y, 'nextError');
    const nextSquaredError = finite(nextError * nextError, 'nextSquaredError');
    const nextLoss = finite(nextSquaredError / 2, 'nextLoss');
    const originalState = { x, y, w, b, eta, update };
    const updatedState = { ...originalState, w: nextW, b: nextB };
    const steps: StepRecord[] = [
      { id: 'forward', label: 'Fixed forward calculation', equation: 'prediction=w*x+b', explanation: 'The target is not an operand of the prediction.', inputs: { w, x, b }, outputs: { product, prediction } },
      { id: 'loss', label: 'Compare with the target', equation: 'error=prediction-y; loss=error*error/2', explanation: 'Changing y changes the error and loss, without changing the fixed prediction.', inputs: { prediction, y }, outputs: { error, squaredError, loss } },
      { id: 'gradients', label: 'Local loss sensitivities', equation: 'dW=error*x; dB=error', explanation: 'Both derivatives describe the same original parameters; no update has happened yet.', inputs: { error, x }, outputs: { dW, dB } },
      { id: 'proposal', label: 'Proposed simultaneous update', equation: 'proposedW=w-eta*dW; proposedB=b-eta*dB', explanation: 'A proposal is displayed in both modes. It is applied only in one-update mode.', inputs: { w, b, eta, dW, dB }, outputs: { deltaW, deltaB, proposedW, proposedB } },
      { id: 'apply', label: update === 1 ? 'Apply exactly one simultaneous update' : 'Keep the parameters fixed', equation: 'nextParameters = update ? proposedParameters : originalParameters', explanation: update === 1 ? 'Both new parameters use the original gradients. Navigation does not run another update.' : 'Fixed mode leaves w and b unchanged, even if the target changes.', inputs: { update, w, b, proposedW, proposedB }, outputs: { nextW, nextB } },
      { id: 'fresh', label: 'Fresh prediction and loss', equation: 'nextPrediction=nextW*x+nextB; nextLoss=(nextPrediction-y)^2/2', explanation: 'Recompute the actual outcome. Finite steps need not reduce loss.', inputs: { nextW, x, nextB, y }, outputs: { nextProduct, nextPrediction, nextError, nextSquaredError, nextLoss } },
    ];
    for (const step of steps) step.state = { ...(step.id === 'apply' || step.id === 'fresh' ? updatedState : originalState) };
    const tensors = [
      tensor('parametersBefore', [2, 1], ['parameter', 'column'], [w, b], 'Authored toy: rows w,b; original values.'),
      tensor('gradients', [2, 1], ['parameter', 'column'], [dW, dB], 'Analytic derivatives of half-squared error; rows w,b.'),
      tensor('parametersProposed', [2, 1], ['parameter', 'column'], [proposedW, proposedB], 'One SGD proposal; rows w,b.'),
      tensor('parametersAfter', [2, 1], ['parameter', 'column'], [nextW, nextB], 'Applied values conditional on update; rows w,b.'),
      ...traceTensors(steps),
    ];
    return { status: 'defined', tensors, steps, outputs: { prediction, loss, nextPrediction, nextLoss, error, dW, dB, proposedW, proposedB, nextW, nextB, update } };
  } catch (error) { return unavailable(error); }
}
