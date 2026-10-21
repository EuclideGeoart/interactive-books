import {
  type NumericalResult,
  type TensorRecord,
  type StepRecord,
  tensor,
  finite,
  bounded,
  unavailable,
} from '../../../platform/numerics';

export const DEFAULT_IV08 = Object.freeze({
  x: 2, y: 1, w1: 1, b1: 0, w2: -0.5, b2: 0.25, eta: 0.125,
});


// Fresh loss evaluations for the optional diagnostic; no backward values reused.
function diagnosticForward(state: Record<string, number>) {
  const { x, y, w1, b1, w2, b2 } = state;
  const firstProduct = finite(w1 * x, 'diagnostic w1*x');
  const z1 = finite(firstProduct + b1, 'diagnostic z1');
  const a1 = finite(Math.max(0, z1), 'diagnostic a1');
  const secondProduct = finite(w2 * a1, 'diagnostic w2*a1');
  const prediction = finite(secondProduct + b2, 'diagnostic prediction');
  const error = finite(prediction - y, 'diagnostic error');
  const errorSquared = finite(error * error, 'diagnostic errorSquared');
  const loss = finite(errorSquared / 2, 'diagnostic loss');
  return { z1, prediction, loss };
}
/** One sample, one hidden ReLU, half-squared loss, one simultaneous SGD step. */
export function deriveIV08(state: Record<string, number>): NumericalResult {
  try {
    for (const key of Object.keys(DEFAULT_IV08)) {
      bounded(state[key], key === 'eta' ? 0 : -100, key === 'eta' ? 2 : 100, key);
    }
    const { x, y, w1, b1, w2, b2, eta } = state;
    const firstProduct = finite(w1 * x, 'w1*x');
    const z1 = finite(firstProduct + b1, 'z1');
    const a1 = finite(Math.max(0, z1), 'a1');
    const secondProduct = finite(w2 * a1, 'w2*a1');
    const prediction = finite(secondProduct + b2, 'prediction');
    const error = finite(prediction - y, 'error');
    const errorSquared = finite(error * error, 'errorSquared');
    const loss = finite(errorSquared / 2, 'loss');

    // Every factor uses the original forward pass, including the original w2.
    const dLossDError = error;
    const dErrorDPrediction = 1;
    const dPrediction = finite(dLossDError * dErrorDPrediction, 'dPrediction');
    const dPredictionDW2 = a1;
    const dW2 = finite(dPrediction * dPredictionDW2, 'dW2');
    const dPredictionDB2 = 1;
    const dB2 = finite(dPrediction * dPredictionDB2, 'dB2');
    const dPredictionDA1 = w2;
    const dA1 = finite(dPrediction * dPredictionDA1, 'dA1');
    // At zero this is a declared subgradient convention, not a unique derivative.
    const dA1DZ1 = z1 > 0 ? 1 : 0;
    const dZ1 = finite(dA1 * dA1DZ1, 'dZ1');
    const dZ1DW1 = x;
    const dW1 = finite(dZ1 * dZ1DW1, 'dW1');
    const dZ1DB1 = 1;
    const dB1 = finite(dZ1 * dZ1DB1, 'dB1');

    const deltaW1 = finite(eta * dW1, 'eta*dW1');
    const deltaB1 = finite(eta * dB1, 'eta*dB1');
    const deltaW2 = finite(eta * dW2, 'eta*dW2');
    const deltaB2 = finite(eta * dB2, 'eta*dB2');
    const nextW1 = finite(w1 - deltaW1, 'nextW1');
    const nextB1 = finite(b1 - deltaB1, 'nextB1');
    const nextW2 = finite(w2 - deltaW2, 'nextW2');
    const nextB2 = finite(b2 - deltaB2, 'nextB2');
    const nextFirstProduct = finite(nextW1 * x, 'nextW1*x');
    const nextZ1 = finite(nextFirstProduct + nextB1, 'nextZ1');
    const nextA1 = finite(Math.max(0, nextZ1), 'nextA1');
    const nextSecondProduct = finite(nextW2 * nextA1, 'nextW2*nextA1');
    const nextPrediction = finite(nextSecondProduct + nextB2, 'nextPrediction');
    const nextError = finite(nextPrediction - y, 'nextError');
    const nextErrorSquared = finite(nextError * nextError, 'nextErrorSquared');
    const nextLoss = finite(nextErrorSquared / 2, 'nextLoss');

    const outputs = {
      prediction, loss, nextPrediction, nextLoss,
      z1, a1, error, dPrediction, dW1, dB1, dW2, dB2, dA1, dZ1,
      nextW1, nextB1, nextW2, nextB2, nextZ1,
    };
    const steps: StepRecord[] = [
      {
        id: 'forward-hidden', label: 'First affine layer', equation: 'z1 = w1*x + b1',
        explanation: 'Multiply the input by the first weight, then add its bias.',
        inputs: { w1, x, b1 }, outputs: { firstProduct, z1 },
      },
      {
        id: 'forward-relu', label: 'Hidden ReLU', equation: 'a1 = max(0, z1)',
        explanation: 'Keep a positive preactivation; replace a nonpositive one by zero.',
        inputs: { z1 }, outputs: { a1 },
      },
      {
        id: 'forward-output', label: 'Second affine layer', equation: 'prediction = w2*a1 + b2',
        explanation: 'The output is linear: multiply the hidden activation, then add b2.',
        inputs: { w2, a1, b2 }, outputs: { secondProduct, prediction },
      },
      {
        id: 'forward-loss', label: 'Error and half-squared loss', equation: 'error = prediction-y; loss = error*error/2',
        explanation: 'Use one sample, with no batch sum or averaging.',
        inputs: { prediction, y }, outputs: { error, errorSquared, loss },
      },
      {
        id: 'backward-loss', label: 'Differentiate the loss', equation: 'dL/dError = (1/2)*2*error = error',
        explanation: 'The incoming derivative dL/dL is 1. The local slope of the half-square is error.',
        inputs: { incoming: 1, error }, outputs: { dLossDError },
      },
      {
        id: 'backward-prediction', label: 'Through the subtraction', equation: 'dPrediction = dLossDError * dErrorDPrediction',
        explanation: 'Holding y fixed, the local derivative of prediction-y with respect to prediction is 1.',
        inputs: { dLossDError, dErrorDPrediction }, outputs: { dPrediction },
      },
      {
        id: 'backward-w2', label: 'Output weight gradient', equation: 'dW2 = dPrediction * a1',
        explanation: 'The accumulated loss sensitivity is dPrediction; the local derivative with respect to w2 is a1.',
        inputs: { dPrediction, dPredictionDW2 }, outputs: { dW2 },
      },
      {
        id: 'backward-b2', label: 'Output bias gradient', equation: 'dB2 = dPrediction * 1',
        explanation: 'Adding b2 has local derivative 1, so the output bias receives the full incoming sensitivity.',
        inputs: { dPrediction, dPredictionDB2 }, outputs: { dB2 },
      },
      {
        id: 'backward-a1', label: 'Return to the hidden activation', equation: 'dA1 = dPrediction * w2',
        explanation: 'The local derivative with respect to a1 is the original output weight w2.',
        inputs: { dPrediction, dPredictionDA1 }, outputs: { dA1 },
      },
      {
        id: 'backward-z1', label: 'Through ReLU', equation: 'dZ1 = dA1 * (z1 > 0 ? 1 : 0)',
        explanation: z1 === 0
          ? 'ReLU has no unique derivative at zero. This computation explicitly chooses subgradient 0.'
          : 'The local ReLU derivative is 1 on the positive branch and 0 on the negative branch.',
        inputs: { dA1, z1, dA1DZ1 }, outputs: { dZ1 },
      },
      {
        id: 'backward-w1', label: 'First weight gradient', equation: 'dW1 = dZ1 * x',
        explanation: 'The local derivative of w1*x+b1 with respect to w1 is the fixed input x.',
        inputs: { dZ1, dZ1DW1 }, outputs: { dW1 },
      },
      {
        id: 'backward-b1', label: 'First bias gradient', equation: 'dB1 = dZ1 * 1',
        explanation: 'The local derivative with respect to b1 is 1. All four parameter gradients are now available.',
        inputs: { dZ1, dZ1DB1 }, outputs: { dB1 },
      },
      {
        id: 'sgd-deltas', label: 'Scale the original gradients', equation: 'deltaTheta = eta * dTheta',
        explanation: 'Compute all four deltas before applying any update; gradients are not recomputed halfway through.',
        inputs: { eta, dW1, dB1, dW2, dB2 }, outputs: { deltaW1, deltaB1, deltaW2, deltaB2 },
      },
      {
        id: 'sgd-simultaneous', label: 'Simultaneous SGD', equation: 'nextTheta = theta - deltaTheta',
        explanation: 'Subtract each delta from its original parameter. x, y and eta remain fixed.',
        inputs: { w1, b1, w2, b2, deltaW1, deltaB1, deltaW2, deltaB2 },
        outputs: { nextW1, nextB1, nextW2, nextB2 },
      },
      {
        id: 'fresh-hidden', label: 'Fresh first layer', equation: 'nextZ1 = nextW1*x + nextB1',
        explanation: 'Start a new forward pass with the updated parameters and the same input.',
        inputs: { nextW1, x, nextB1 }, outputs: { nextFirstProduct, nextZ1 },
      },
      {
        id: 'fresh-relu', label: 'Fresh ReLU', equation: 'nextA1 = max(0, nextZ1)',
        explanation: 'Re-evaluate the branch; the update may have crossed the ReLU kink.',
        inputs: { nextZ1 }, outputs: { nextA1 },
      },
      {
        id: 'fresh-output', label: 'Fresh prediction', equation: 'nextPrediction = nextW2*nextA1 + nextB2',
        explanation: 'Use both the new hidden activation and the new output parameters.',
        inputs: { nextW2, nextA1, nextB2 }, outputs: { nextSecondProduct, nextPrediction },
      },
      {
        id: 'fresh-loss', label: 'Fresh loss', equation: 'nextError = nextPrediction-y; nextLoss = nextError*nextError/2',
        explanation: 'Measure the actual new error. A positive learning rate does not guarantee a smaller loss.',
        inputs: { nextPrediction, y }, outputs: { nextError, nextErrorSquared, nextLoss },
      },
    ];
    // All quantities are scalar; [1,1] keeps the single-sample column convention visible.
    const tensors: TensorRecord[] = Object.keys(DEFAULT_IV08).map((id) =>
      tensor(id, [1, 1], ['row', 'column'], [state[id]], 'Authored toy input or original parameter; eta is the step size.'),
    );
    const originalState = { x, y, w1, b1, w2, b2, eta };
    const updatedState = { x, y, w1: nextW1, b1: nextB1, w2: nextW2, b2: nextB2, eta };
    const h = 2 ** -12;
    for (const [parameter, analytic] of Object.entries({ w1: dW1, b1: dB1, w2: dW2, b2: dB2 })) {
      const minusTheta = finite(originalState[parameter as keyof typeof originalState] - h, 'diagnostic theta-h');
      const plusTheta = finite(originalState[parameter as keyof typeof originalState] + h, 'diagnostic theta+h');
      const minus = diagnosticForward({ ...originalState, [parameter]: minusTheta });
      const plus = diagnosticForward({ ...originalState, [parameter]: plusTheta });
      const smooth = z1 !== 0 && minus.z1 !== 0 && plus.z1 !== 0
        && (minus.z1 > 0) === (z1 > 0) && (plus.z1 > 0) === (z1 > 0);
      const diagnosticOutputs: Record<string, number> = {};
      if (smooth) {
        const lossDifference = finite(plus.loss - minus.loss, 'diagnostic lossDifference');
        const twoH = finite(2 * h, 'diagnostic twoH');
        const centralDifference = finite(lossDifference / twoH, 'diagnostic centralDifference');
        const analyticDifference = finite(centralDifference - analytic, 'diagnostic analyticDifference');
        const absoluteResidual = finite(Math.abs(analyticDifference), 'diagnostic absoluteResidual');
        Object.assign(diagnosticOutputs, {
          minusPrediction: minus.prediction, plusPrediction: plus.prediction,
          minusLoss: minus.loss, plusLoss: plus.loss,
          lossDifference, twoH, centralDifference, analyticDifference, absoluteResidual,
        });
      }
      steps.push({
        id: `diagnostic-${parameter}`, label: `Optional numerical diagnostic: ${parameter}`,
        equation: smooth
          ? 'centralDifference = (plusLoss-minusLoss)/(2*h); absoluteResidual = abs(centralDifference-analytic)'
          : 'No comparison: ReLU kink reached or crossed',
        explanation: smooth
          ? 'Original pre-update parameters, with only this parameter perturbed by h=2^-12. Fresh loss evaluations give an approximate derivative and absolute analytic residual. No pass/fail or independent oracle authority is claimed.'
          : 'Skipped: baseline or perturbed hidden preactivation is zero or changes sign. No derivative comparison is made across a ReLU kink. These are the original pre-update parameters.',
        inputs: { ...originalState, z1, h, analytic, minusTheta, plusTheta, minusZ1: minus.z1, plusZ1: plus.z1 },
        outputs: diagnosticOutputs,
      });
    }
    let displayedState = originalState;
    for (const step of steps) {
      if (step.id === 'sgd-simultaneous') displayedState = updatedState;
      const diagnostic = step.id.startsWith("diagnostic-");
      step.state = { ...(diagnostic ? originalState : displayedState) };
      for (const [id, value] of Object.entries(step.outputs)) {
        const tensorId = diagnostic ? `${step.id}.${id}` : id;
        tensors.push(tensor(tensorId, [1, 1], ['row', 'column'], [value], `${step.id}: ${step.equation}`));
      }
    }
    return { status: 'defined', tensors, steps, outputs };
  } catch (error) {
    return unavailable(error);
  }
}
