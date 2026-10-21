import { tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { choiceTrace } from './choice';
import { SAMPLING_DEFAULTS, samplingState, sampleNext } from './sampling';

export const DEFAULT_IV46 = SAMPLING_DEFAULTS;
export function deriveIV46(state: Record<string, number>): NumericalResult {
  try {
    const s = samplingState(state), trace = choiceTrace(), rawZ = Array.from({ length: 5 }, (_, c) => s[`z${c}`]);
    trace.add('setup', 'Validate all ten raw fields before sampling', 'V3..5; all five raw z in [-40,40]; temperature .25..4; topK1..V; 0<topP<=1; seed uint32',
      'Inactive logits validate too. The only RNG is the explicitly recorded Book III LCG; base greedy metadata is not the sampled choice.', s, { classCount: s.V, rawLogitCount: 5 });
    const sample = sampleNext(rawZ.slice(0, s.V), { temperature: s.temperature, topK: s.topK, topP: s.topP, seed: s.seed }, trace);
    trace.add('finish', 'Keep the sampled decision separate from base greedy evidence', 'sampledProbability=FinalP[sampledRow]; nextSeed=one LCG transition',
      'The complete base, top-k, nucleus, CDF and RNG records remain available. A single candidate still consumes exactly one draw.',
      { sampledRow: sample.sampledRow, selectedCDFIndex: sample.selectedCDFIndex }, { sampledID: sample.sampledID, sampledProbability: sample.sampledProbability, candidateCount: sample.candidateCount, nextSeed: sample.rng.nextSeed });
    return snapshot({ status: 'defined', outputs: {
      sampledID: sample.sampledID, sampledProbability: sample.sampledProbability, candidateCount: sample.candidateCount, nextSeed: sample.rng.nextSeed,
      classCount: s.V, sampledRow: sample.sampledRow, selectedCDFIndex: sample.selectedCDFIndex, positiveCount: sample.positiveCount, fallback: sample.fallback,
      drawCount: sample.rng.drawCount, initialSeed: s.seed, uniform: sample.rng.uniform, temperature: s.temperature, topK: s.topK, topP: s.topP,
      baseGreedyRow: sample.base.nextRow, baseGreedyID: sample.base.nextID, baseGreedyProbability: sample.base.nextProbability,
      max: sample.base.max, denominator: sample.base.denominator, logS: sample.base.logS, logsumexp: sample.base.lse,
      topKMass: sample.topKMass, finalMass: sample.finalMass, cdfTotal: sample.cdfRunning[sample.cdfRunning.length - 1], rawLogitCount: 5,
      ...trace.outputs,
    }, steps: trace.steps, tensors: [tensor('RawZ', [5], ['ModelRow'], rawZ, 'All five validated editable raw logits, including inactive slots.'), ...sample.tensors] });
  } catch (error) { return snapshot(unavailable(error)); }
}
