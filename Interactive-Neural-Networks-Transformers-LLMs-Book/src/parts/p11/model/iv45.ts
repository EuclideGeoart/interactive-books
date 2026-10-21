import { tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { CHOICE_DEFAULTS, CHOICE_IDS, choiceState, choiceTrace, directDistribution } from './choice';

export const DEFAULT_IV45 = CHOICE_DEFAULTS;
export function deriveIV45(state: Record<string, number>): NumericalResult {
  try {
    const s = choiceState(state), trace = choiceTrace(), rawZ = Array.from({ length: 5 }, (_, c) => s[`z${c}`]);
    trace.add('setup', 'Validate all raw logits before selecting active classes', 'V in {3,4,5}; every raw z in [-40,40]; activeZ=rawZ[:V]',
      'Inactive raw logits still validate and remain visible as metadata. This direct lesson has no text, target, loss, training, seed or sampling.', s, { classCount: s.V, rawLogitCount: 5 });
    const distribution = directDistribution(rawZ.slice(0, s.V), CHOICE_IDS.slice(0, s.V), trace);
    trace.add('finish', 'Keep the distribution and greedy decision together', 'nextID=classIDs[argmax computed activeZ]; nextProbability=P[nextRow]',
      'The selected ID is a deterministic decision. Equal stored probabilities need not mean equal logits.',
      { nextRow: distribution.nextRow }, { nextID: distribution.nextID, nextProbability: distribution.nextProbability });
    return snapshot({ status: 'defined', outputs: {
      nextID: distribution.nextID, nextProbability: distribution.nextProbability, classCount: s.V, logsumexp: distribution.lse,
      nextRow: distribution.nextRow, max: distribution.max, denominator: distribution.denominator, logS: distribution.logS, rawLogitCount: 5, ...trace.outputs,
    }, steps: trace.steps, tensors: [tensor('RawZ', [5], ['ModelRow'], rawZ, 'All five validated editable raw logits, including inactive slots.'), ...distribution.tensors] });
  } catch (error) { return snapshot(unavailable(error)); }
}
