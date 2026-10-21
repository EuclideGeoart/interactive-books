import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { optimizerState, optimizerTrace } from './optimizer';

export const DEFAULT_IV11 = Object.freeze({ theta: 1, y: 0, mode: 0, epsilon: 1 / 8 });

function loss(theta: number, y: number, mode: number) {
  const prediction = mode === 0 ? finite(theta * theta, 'theta squared') : Math.max(0, theta);
  const error = finite(prediction - y, 'prediction minus target');
  return finite(finite(error * error, 'error squared') / 2, 'half-square loss');
}

export function deriveIV11(state: Record<string, number>): NumericalResult {
  try {
    const s = optimizerState(state, DEFAULT_IV11, { theta: [-10, 10], y: [-10, 10], mode: [0, 1], epsilon: [1e-16, 1] }, ['mode']);
    const { outputs: o, steps, add } = optimizerTrace(s);
    const prediction = s.mode === 0 ? finite(s.theta * s.theta, 'theta squared') : Math.max(0, s.theta);
    const error = finite(prediction - s.y, 'error');
    const analyticGradient = s.mode === 0 ? finite(finite(2 * s.theta, '2 theta') * error, 'quartic derivative') : s.theta > 0 ? error : 0;
    add('baseline', 'Evaluate the loss and independent analytical rule', 'L=(prediction-y)^2/2; g=2*theta*(theta^2-y) or selected ReLU rule',
      s.mode === 1 && s.theta === 0 ? 'ReLU is nondifferentiable at zero; the selected backward slope is 0. No smooth comparison is accepted here, even for y=0.' : 'The analytical derivative is computed independently of every perturbed loss.',
      { theta: s.theta, y: s.y, mode: s.mode }, { prediction, error, loss: loss(s.theta, s.y, s.mode), analyticGradient });
    const sweep = Array.from({ length: 16 }, (_, i) => Number(`1e-${i + 1}`));
    if (!sweep.includes(s.epsilon)) sweep.push(s.epsilon);
    sweep.sort((a, b) => b - a);
    const comparisons: number[] = [];
    let selected: Record<string, number> = {};
    sweep.forEach((h, index) => {
      // Perturbed parameters deliberately bypass editor bounds; their losses are fresh.
      const thetaPlus = finite(s.theta + h, 'theta plus h');
      const thetaMinus = finite(s.theta - h, 'theta minus h');
      const lossPlus = loss(thetaPlus, s.y, s.mode);
      const lossMinus = loss(thetaMinus, s.y, s.mode);
      const stepResolved = Number(thetaPlus !== s.theta && thetaMinus !== s.theta);
      const activationBoundary = Number(s.mode === 1 && (s.theta === 0 || thetaPlus === 0 || thetaMinus === 0 || (thetaMinus < 0 && thetaPlus > 0)));
      const comparisonValid = Number(stepResolved === 1 && activationBoundary === 0);
      const row: Record<string, number> = { h, thetaPlus, thetaMinus, lossPlus, lossMinus, stepResolved, activationBoundary, comparisonValid, selected: Number(h === s.epsilon) };
      if (s.mode === 0) row.truncationMagnitude = Math.abs(finite(finite(2 * s.theta, '2 theta') * finite(h * h, 'h squared'), 'exact truncation contribution'));
      if (stepResolved) row.central = finite(finite(lossPlus - lossMinus, 'loss difference') / finite(2 * h, '2h'), 'central difference');
      if (comparisonValid) {
        row.absResidual = Math.abs(finite(row.central - analyticGradient, 'central minus analytical'));
        comparisons.push(h, row.absResidual);
      }
      const explanation = !stepResolved ? 'Step unresolved: at least one perturbation rounded back to theta. There is no accepted derivative estimate or residual.'
        : activationBoundary ? 'Activation boundary: a baseline/endpoint is zero or the interval crosses zero. Central is a secant diagnostic, not an accepted smooth derivative comparison; residual is omitted.'
        : 'Resolved smooth comparison. The absolute residual is the computed binary64 difference, not a validation pass. Quartic truncation magnitude is a separate real-arithmetic identity.';
      add(`sweep_${index}`, `${h === s.epsilon ? 'Selected h: ' : ''}epsilon sweep h=${h}`, 'central=(L(theta+h)-L(theta-h))/(2h); residual=abs(central-g) only for a resolved smooth interval', explanation,
        { theta: s.theta, y: s.y, mode: s.mode, h, analyticGradient }, row);
      if (h === s.epsilon) selected = row;
    });
    const selectedOutputs = Object.fromEntries(Object.entries(selected).map(([key, value]) => [`selected${key[0].toUpperCase()}${key.slice(1)}`, value]));
    return { status: 'defined', outputs: { analyticGradient, selectedH: s.epsilon, loss: o.loss, selectedComparisonValid: selected.comparisonValid, ...o, ...selectedOutputs }, steps, tensors: [
      tensor('sweepH', [sweep.length, 1], ['sweep_row', 'column'], sweep, '10^-k for k=1..16 plus the editable selected h if distinct, in descending order.'),
      ...(comparisons.length ? [tensor('smoothResiduals', [comparisons.length / 2, 2], ['valid_sweep_row', 'h_and_absolute_residual'], comparisons, 'Only resolved smooth rows. Each row is [h, computed binary64 absolute residual]; stored zeros are real stored zeros, not missing data.')] : []),
    ] };
  } catch (error) { return unavailable(error); }
}
