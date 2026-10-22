import type { Exercise } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { cacheGrowthControls } from './a_controls';
import CacheGrowthView from './CacheGrowthView';
import { DEFAULT_IV48, deriveIV48 } from './model/iv48';

export function exercisesIV48(result: DefinedTextResult): Exercise[] {
  const o = result.outputs, last = `growth${o.observedTokens - 1}`;
  const shape = (id: string) => JSON.stringify(result.tensors.find(record => record.id === id)!.shape);
  return [
    { id: 'iv48-cache-meaning', prompt: 'Which past tensors does this one-layer KV cache retain?',
      options: ['Already rotated keys and unrotated values, in observed-prefix order', 'Every old query, hidden output and probability so no new query is needed', 'Only the previous winning public token ID'], answer: 0,
      explanation: `The current cache has ${o.cacheEntries} entries. A new query is computed for each observed token; it reads saved K/V. Old Q, Y, logits and probabilities remain evidence in the lesson record, but are not fields of the reusable cache.` },
    { id: 'iv48-live-shapes', prompt: `The current record has N=${o.observedTokens} observed tokens and V=${o.classCount} active classes. Which final-append shapes are actually saved?`,
      options: ['Q and K both have a query axis of length N; cached decoding recomputes all old queries',
        `Q=${shape(`${last}_RotatedQHeads`)}, K=${shape(`${last}_AfterKeys`)}, attention P=${shape(`${last}_Attentionprobabilities`)}, class P=${shape(`${last}_ChoiceP`)}`,
        'Class probabilities have five entries because E always stores five rows'], answer: 1,
      explanation: `One new query reads every available key. The axes are B,H,Query,Dk for Q and B,H,CachePosition,Dk for K. Class P is a [V] vector, while Logits has shape ${shape(`${last}_Logits`)} with axes Position,Class. All five storage rows validate, but only V=${o.classCount} classes normalize.` },
    { id: 'iv48-live-work', prompt: `For this actual N=${o.observedTokens} growth record, which row and raw-score-cell counts agree with the saved operations?`,
      options: ['Caching evaluates no query rows because every output is copied', 'The reference and cached score counts are measurements of wall-clock latency',
        `Cached rows=${o.cachedQueryRows}, reference rows=${o.referenceQueryRows}, harness rows=${o.actualHarnessRows}; cached score cells=${o.cachedScoreCells}, reference score cells=${o.referenceScoreCells}`], answer: 2,
      explanation: 'Each observed token adds one new query and reads its current prefix keys. The single final reference computes every final-prefix row and its full square raw-score matrix, including future cells that are later masked. The harness includes both paths. These counts do not establish a measured speedup.' },
    { id: 'iv48-live-evidence', prompt: `The saved final winner is ID${o.lastNextID}, probability=${o.lastNextProbability}; YMaxError=${o.YMaxError}, PMaxError=${o.PMaxError}. What do these values establish?`,
      options: ['They report actual saved predictions and computed comparison magnitudes; retained-copy equality is a separate, narrower check', 'Equal winning IDs alone certify every key, score and probability', 'The displayed errors were defined to be zero by the cache invariant'], answer: 0,
      explanation: `The record also reports K=${o.KMaxError}, V=${o.VMaxError}, attention=${o.AttentionMaxError} and logits=${o.LogitsMaxError} maximum absolute errors. Each comes from actual cached/full operands, subtraction, absolute value and running maximum. retainedExact=${o.retainedExact} checks old coordinates within this implementation. It does not prove arbitrary external cache coherence or universal cross-library bitwise equality. The winner probability is a model output, not the probability of the next externally observed token.` },
    { id: 'iv48-transfer-equal-values', prompt: 'Counterexample: with the default model, use observed aaa. Could a wrong Q/K position rotation be hidden by the final weighted value?',
      options: ['No: any wrong score must change the winning token', 'Yes: identical unrotated V rows can give the same weighted value despite different scores; inspect rotated K and scores too', 'Yes: because the cache is allowed to rotate V a second time'], answer: 1,
      explanation: 'For default a, every V equals u=(1/sqrt5,-1/sqrt5). In exact real arithmetic a probability-weighted sum of identical u is u whatever the weights. Binary64 still requires inspecting actual errors. Wrong absolute positions can change K and scores even when downstream values or IDs conceal the mistake. Q/K rotate once at their absolute positions; V never rotates.' },
  ];
}
export default function IV48Lab() {
  return <TextLessonLab id="IV-48" title="Keys, Values and the Cache Invariant" initial={{ ...DEFAULT_IV48 }} controls={cacheGrowthControls} derive={deriveIV48} exercises={exercisesIV48} byteBound={6}
    intro={<p>Observe actual a/b tokens entering a one-layer cache. Each append computes one new query, rotates its Q/K at the absolute position and retains prior K/V unchanged. A separate complete final-prefix call supplies real comparison operands. The hand-set model is untrained.</p>}
    textHelp="Use raw a/b letters only: at most six UTF-8 bytes and one to three actual BPE tokens. Empty input is UNAVAILABLE. Fixed-corpus merges may compress text; no trimming, normalization or cropping occurs. All 26 numeric fields validate, including inactive embedding/readout entries."
    projection={(result, step) => <CacheGrowthView result={result} selectedStep={step} />}>
    <p>Try merges1 with ab, then inspect the saved growth prefix. Input edits, reset and trace navigation clear graded answers; inspection selectors only choose saved evidence. No training, sampling or timing is performed.</p>
  </TextLessonLab>;
}
