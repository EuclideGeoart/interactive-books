import { finite, tensor, type NumericalResult, type TensorRecord } from '../../../platform/numerics';
import { PARAMETER_DEFAULTS, affineDistribution, classTensors, distributionTensors, intTensor, languageResult, languageState, languageTrace, languageUnavailable, parameterTensors, targetLoss, targetTensors, type AffineDistribution, type TargetLoss } from './language';

export const DEFAULT_IV40 = Object.freeze({ T: 3, x0: 97, x1: 98, x2: 97, ...PARAMETER_DEFAULTS });
export function deriveIV40(state: Record<string, number>): NumericalResult {
  try {
    const s = languageState(state, DEFAULT_IV40, 40), trace = languageTrace();
    const ids = [s.x0, s.x1, s.x2].slice(0, s.T), rows: AffineDistribution[] = [], losses: TargetLoss[] = [];
    const transitionCount = s.T - 1;
    trace.add('setup', 'Validate the full state and disclose the receptive field', 'contextLength=T; transitionCount=T-1; receptiveField=1',
      'All stored token slots and all thirteen parameters are checked, even when inactive. The full observed prefix is visible, but this affine toy uses only its current token.',
      s, { contextLength: s.T, transitionCount, receptiveField: 1 });
    let likelihood = 1, conditionalNLL = 0;
    for (let t = 0; t < s.T; t++) {
      const row = affineDistribution(s, t, ids[t], `row_${t}`, trace);
      rows.push(row);
      if (t < transitionCount) {
        const loss = targetLoss(row, ids[t + 1], 1, `row_${t}`, trace);
        losses.push(loss);
        const previousLikelihood = likelihood, previousNLL = conditionalNLL;
        likelihood = finite(previousLikelihood * loss.probability, 'conditional likelihood');
        conditionalNLL = finite(previousNLL + loss.nll, 'conditional NLL');
        trace.add(`transition_${t}`, `Include observed transition ${t} to ${t + 1}`, 'likelihood=previousLikelihood*targetProbability; conditionalNLL=previousNLL+nll',
          'Only after computing the causal distribution does the observed next token select a class. The first token is given, so no first-token or BOS probability is invented.',
          { t, previousLikelihood, probability: loss.probability, previousNLL, nll: loss.nll }, { likelihood, conditionalNLL });
      }
    }
    trace.add('conditional', 'Finish the observed continuation conditional on the first token', 'likelihood=product of observed transition probabilities; conditionalNLL=sum of transition NLLs',
      'At T=1 there are no transitions: the empty product is 1 and the empty sum is 0 by definition. The current next-token distribution still exists; empty data is not predictive success.',
      { transitionCount }, { likelihood, conditionalNLL });
    const last = rows[rows.length - 1];
    const tensors: TensorRecord[] = [
      ...classTensors(), ...parameterTensors(s),
      intTensor('InputIDs', [s.T], ['Position'], ids, 'Observed active prefix; the first token is given, not assigned a model probability.'),
      intTensor('InputRows', [s.T], ['Position'], rows.map(row => row.inputRow), 'Compact a/b embedding row for each observed current token.'),
      intTensor('ReceptiveStart', [s.T], ['Position'], ids.map((_, t) => t), 'Inclusive receptive-field start; only the current position is read.'),
      intTensor('ReceptiveEnd', [s.T], ['Position'], ids.map((_, t) => t), 'Inclusive receptive-field end, equal to the current position.'),
      tensor('H', [s.T, 2], ['Position', 'Feature'], rows.flatMap(row => row.h), 'Actual E row gathered from the current observed token only.'),
      ...distributionTensors(rows, 'Position'),
    ];
    if (transitionCount > 0) tensors.push(
      intTensor('TargetPositions', [transitionCount], ['Transition'], losses.map((_, t) => t + 1), 'Observed next-token position selected only after each causal distribution.'),
      intTensor('TargetIDs', [transitionCount], ['Transition'], losses.map(loss => loss.targetID), 'Observed continuation IDs x1 through x(T-1); x0 is given.'),
      intTensor('TargetRows', [transitionCount], ['Transition'], losses.map(loss => loss.targetRow), 'Compact prediction class for each observed next target.'),
      ...targetTensors(losses, 'Transition'),
    );
    return languageResult({ contextLength: s.T, nextID: last.nextID, nextProbability: last.nextProbability, conditionalNLL, likelihood, receptiveField: 1 }, trace, tensors);
  } catch (error) { return languageUnavailable(error); }
}
