import { bounded, finite, tensor, unavailable, type NumericalResult, type StepRecord } from '../../../platform/numerics';
import { choice, traceTensors } from './support';

export const DEFAULT_IV05 = Object.freeze({
  mode: 0, reduction: 0, p0: 0.25, p1: -0.75, y0: 0, y1: 1,
  z0: 0, z1: 0, a0: 0, a1: 0, a2: 0, class0: 0, class1: 1,
});

export function deriveIV05(state: Record<string, number>): NumericalResult {
  try {
    const logits = ['z0', 'z1', 'a0', 'a1', 'a2'];
    for (const key of Object.keys(DEFAULT_IV05)) bounded(state[key], logits.includes(key) ? -1000 : -100, logits.includes(key) ? 1000 : 100, key);
    choice(state.mode, [0, 1, 2], 'mode'); choice(state.reduction, [0, 1], 'reduction');
    choice(state.class0, [0, 1, 2], 'class0'); choice(state.class1, [0, 1, 2], 'class1');
    if (state.mode === 1) { choice(state.y0, [0, 1], 'binary y0'); choice(state.y1, [0, 1], 'binary y1'); }
    const { mode, reduction, p0, p1, y0, y1, z0, z1, a0, a1, a2, class0, class1 } = state;
    const targets = mode === 2 ? [class0, class1] : [y0, y1];
    const steps: StepRecord[] = [];
    const losses: number[] = [];
    const scoreRows = mode === 2 ? [[a0, a1, a2], [a2, a1, a0]] : [[mode === 0 ? p0 : z0], [mode === 0 ? p1 : z1]];
    const probabilities: number[] = [];
    for (let sample = 0; sample < 2; sample++) {
      const target = targets[sample];
      let value: number;
      if (mode === 0) {
        const prediction = scoreRows[sample][0];
        const error = finite(prediction - target, 'squared error');
        const square = finite(error * error, 'error square');
        value = finite(square / 2, 'half-squared loss');
        steps.push({ id: `squared-${sample}`, label: `Half-squared error: sample ${sample}`, equation: 'error=prediction-target; sampleLoss=error*error/2', explanation: 'A real target is compared directly with a real prediction. There is one output per sample.', inputs: { prediction, target }, outputs: { error, square, sampleLoss: value } });
      } else if (mode === 1) {
        const z = scoreRows[sample][0];
        const positive = finite(Math.max(z, 0), 'positive logit');
        const targetProduct = finite(z * target, 'logit times target');
        const linear = finite(positive - targetProduct, 'BCE linear term');
        const negativeMagnitude = finite(-Math.abs(z), 'negative logit magnitude');
        const expTerm = finite(Math.exp(negativeMagnitude), 'BCE exponential');
        const correction = finite(Math.log1p(expTerm), 'BCE log1p');
        value = finite(linear + correction, 'BCE loss');
        steps.push({ id: `bce-${sample}`, label: `Stable binary cross-entropy: sample ${sample}`, equation: 'sampleLoss=max(z,0)-z*target+log1p(exp(-abs(z)))', explanation: 'The target is exactly 0 or 1. A tail correction may round or underflow to zero; it is not an exactly zero analytic loss at a finite logit.', inputs: { z, target }, outputs: { positive, targetProduct, linear, negativeMagnitude, expTerm, correction, sampleLoss: value } });
      } else {
        const row = scoreRows[sample];
        const max = Math.max(...row);
        const terms: number[] = [];
        let denominator = 0;
        for (let category = 0; category < 3; category++) {
          const logit = row[category];
          const shifted = finite(logit - max, 'shifted logit');
          const term = finite(Math.exp(shifted), 'shifted exponential');
          const priorSum = denominator;
          denominator = finite(priorSum + term, 'softmax denominator');
          terms.push(term);
          steps.push({ id: `nll-${sample}-term-${category}`, label: `Sample ${sample}, class ${category}: stable normalization`, equation: 'term=exp(logit-max); denominator=priorSum+term', explanation: 'Subtract the row maximum before exponentiation, then add classes in index order.', inputs: { logit, max, priorSum }, outputs: { shifted, term, denominator } });
        }
        const logDenominator = finite(Math.log(denominator), 'log denominator');
        const normalizer = finite(max + logDenominator, 'logsumexp');
        const targetLogit = row[target];
        value = finite(normalizer - targetLogit, 'NLL loss');
        const rowProbabilities = terms.map(term => finite(term / denominator, 'class probability'));
        probabilities.push(...rowProbabilities);
        steps.push({ id: `nll-${sample}`, label: `Multiclass NLL: sample ${sample}`, equation: 'normalizer=max+log(denominator); sampleLoss=normalizer-targetLogit', explanation: 'Use logsumexp minus the selected logit, never the logarithm of a possibly underflowed probability.', inputs: { target, max, denominator, targetLogit }, outputs: { logDenominator, normalizer, probability0: rowProbabilities[0], probability1: rowProbabilities[1], probability2: rowProbabilities[2], sampleLoss: value } });
      }
      losses.push(value);
    }
    const sumLoss = finite(losses[0] + losses[1], 'sumLoss');
    const meanLoss = finite(sumLoss / 2, 'meanLoss');
    const objective = reduction === 0 ? meanLoss : sumLoss;
    steps.push({ id: 'reduction', label: reduction === 0 ? 'Mean over two samples' : 'Sum over two samples', equation: 'sumLoss=sampleLoss0+sampleLoss1; meanLoss=sumLoss/2', explanation: 'Select sum or mean across samples only. The number of classes is not another divisor.', inputs: { sampleLoss0: losses[0], sampleLoss1: losses[1], reduction }, outputs: { sumLoss, meanLoss, objective } });
    const tensors = [
      tensor('scores', [2, mode === 2 ? 3 : 1], ['sample', mode === 0 ? 'output_feature' : 'class_score'], scoreRows.flat(), mode === 2 ? 'Authored logit rows [a0,a1,a2] and [a2,a1,a0].' : 'Editable real predictions or binary logits, according to mode.'),
      tensor('targets', [2, 1], ['sample', 'target'], targets, 'Real targets, binary labels, or validated integer class IDs, according to mode.'),
      tensor('sample_losses', [2, 1], ['sample', 'loss'], losses, 'One loss per sample before reduction.'),
      ...traceTensors(steps),
    ];
    if (mode === 2) tensors.push(tensor('probabilities', [2, 3], ['sample', 'class'], probabilities, 'Stable softmax for interpretation; NLL does not take log of these probabilities.'));
    return { status: 'defined', tensors, steps, outputs: { objective, sampleLoss0: losses[0], sampleLoss1: losses[1], meanLoss, sumLoss, mode, reduction } };
  } catch (error) { return unavailable(error); }
}
