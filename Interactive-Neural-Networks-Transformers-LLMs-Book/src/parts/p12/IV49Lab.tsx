import type { Exercise } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { cacheCompareControls } from './a_controls';
import CacheCompareView from './CacheCompareView';
import { DEFAULT_IV49, deriveIV49 } from './model/iv49';

export function exercisesIV49(result: DefinedTextResult): Exercise[] {
  const o = result.outputs, stopped = o.stoppedEOS === 1;
  const shape = (id: string) => JSON.stringify(result.tensors.find(record => record.id === id)!.shape);
  return [
    { id: 'iv49-shared-prefill', prompt: 'What does the shared prefill do before this controlled append?',
      options: [`Compute the actual ${o.promptTokens}-token prompt once and capture its rotated K and unrotated V`, 'Choose nextID for you using a hidden random seed', 'Train the cache parameters on the prompt'], answer: 0,
      explanation: `Prefill is one real full-prefix computation. Your nextID=${o.nextID} is external observed input and need not equal prefill argmax ID${o.prefillNextID}. The cached/full inspector selects already saved paths. It neither reruns the model nor changes the supplied ID.` },
    { id: 'iv49-live-shapes', prompt: stopped
        ? `EOS is selected at logical slot N=${o.promptTokens}. Which shapes and cache contents actually exist?`
        : `For N=${o.promptTokens} and V=${o.classCount}, which saved shapes describe the genuine cached append?`,
      options: stopped ? ['EOS has a new one-query tensor filled with zero probabilities',
        `Prefill K=${shape('prefill_CacheKeys')}; cache entries=${o.cacheEntries}; no cached/full append tensors exist`, 'The cache gains a neural EOS row because ResultIDs grew'] : [
        'Cached Q has N+1 query rows because every old query is recomputed',
        `Q=${shape('cached_RotatedQHeads')}, scores=${shape('cached_Attentionscores')}, class P=${shape('cached_ChoiceP')}, Logits=${shape('cached_Logits')}`,
        'Class P always has five entries, including inactive readout columns'], answer: 1,
      explanation: stopped
        ? 'EOS is appended logically and stripped by the strict reverse decoder. Prefill remains inspectable, but there is no EOS embedding gather, append cache entry, append reference call or comparison tensor.'
        : `Cached Q has one query at absolute N=${o.absoluteAppendPosition}, reading all available keys0..N. Scores name B,H,Query,Key; class P[V] names Class, while Logits[1,V] names Position,Class. The independent full path has scores ${shape('uncached_Attentionscores')} and retains every row.` },
    { id: 'iv49-live-work', prompt: `Current N=${o.promptTokens}, nextID=${o.nextID}, stoppedEOS=${o.stoppedEOS}. Which actual harness counts are saved?`,
      options: ['Add coldCachedRows and coldFullRows to measure harness work, counting the shared prefill twice', 'Use the logical ResultIDs length as the number of new neural query rows',
        `Prefill rows=${o.prefillQueryRows}; cached new rows=${o.cachedNewQueryRows}; full append rows=${o.fullNewQueryRows}; harness rows=${o.actualHarnessRows}; append score cells=${o.cachedScoreCells} cached / ${o.fullScoreCells} full`], answer: 2,
      explanation: stopped
        ? `Only the ${o.prefillQueryRows} prefill rows are neural work. Both append row counts and both append score counts are zero because those calls do not occur. A logical EOS marker does not create a hidden neural row.`
        : `The shared prefill runs once; then one genuine cached row and the whole extended-prefix reference run. Cold logical alternatives ${o.coldCachedRows} and ${o.coldFullRows} overlap that prefill and cannot be summed as harness work. The cached attention still reads all keys. Row and raw-score-cell counts are not measured latency.` },
    { id: 'iv49-live-evidence', prompt: stopped
        ? `Prefill predicts ID${o.prefillNextID} with probability=${o.prefillNextProbability}; the supplied ID is EOS. Which interpretation is valid?`
        : `Cached/full winners are ID${o.cachedNextID}/ID${o.fullNextID}, probabilities=${o.cachedNextProbability}/${o.fullNextProbability}; YMaxError=${o.YMaxError}, PMaxError=${o.PMaxError}. Which interpretation is valid?`,
      options: [stopped ? 'The prefill prediction is real; the external stop has no append prediction or numerical comparison'
        : 'These are actual path predictions and computed error magnitudes; check all coordinate families as well as ID agreement',
        'Equal winning IDs alone prove every cached score and probability correct', 'Every error is forced to zero, including on EOS'], answer: 0,
      explanation: stopped
        ? 'The supplied EOS need not be the model argmax. Comparison keys and append predictions are absent, not zero-filled. The original prefill probabilities describe its own next-class distribution.'
        : `K=${o.KMaxError}, V=${o.VMaxError}, attention=${o.AttentionMaxError}, logits=${o.LogitsMaxError} are additional actual maximum errors. Each family retains cached/full operands and every subtraction, absolute value and running maximum. retainedExact=${o.retainedExact} checks copied old K/V within one implementation. Exact-real equivalence is distinct from conditional cross-library numerical witnesses. Strict computed-logit ties use lowest compact index.` },
    { id: 'iv49-transfer-policy', prompt: 'Transfer: change only a readout weight U, or an inactive embedding row, while requesting reuse of an old externally supplied cache. What does this helper promise?',
      options: ['Accept reuse automatically, because those edits can never change any layer of any decoder', 'Reject an actual parameter change under the conservative full-26 identity policy; shape/finite checks still do not certify arbitrary K/V', 'Certify any frozen finite K/V payload as coherent once its ID list matches'], answer: 1,
      explanation: 'In this one-layer toy, readout U and an unused embedding row need not change old K/V mathematically. The helper deliberately requires numeric equality of all 26 parameters, so an actual change rejects reuse. Signed zeros compare equal. External cache coherence remains a precondition; freezing and matching metadata cannot prove projections. The app instead rebuilds caches internally from validated controls.' },
  ];
}
export default function IV49Lab() {
  return <TextLessonLab id="IV-49" title="Cached Versus Uncached Decoding" initial={{ ...DEFAULT_IV49 }} controls={cacheCompareControls} derive={deriveIV49} exercises={exercisesIV49} byteBound={6}
    intro={<p>Prefill the actual prompt once, then supply one observed public ID. For non-EOS input the record contains both a genuine one-query append and an independent full-prefix append. Select either saved path to inspect it. EOS instead stops after logical append and strict decoding. These hand-set parameters are untrained.</p>}
    textHelp="Use raw a/b letters only: at most six UTF-8 bytes and one or two actual BPE prompt tokens. Empty text is UNAVAILABLE. All 27 numeric fields validate, including nextID and inactive model entries. Choose an active public ID; EOS stops without append neural work. No seed or generated-choice control is used."
    projection={(result, step) => <CacheCompareView result={result} selectedStep={step} />}>
    <p>Try EOS512, then inspect prefill. With merges2, text ab and nextID256 the logical result keeps [256,256] and decodes abab; it is never retokenized to [257]. Input edits, reset and trace navigation clear answers. Inspection selectors only read saved evidence.</p>
  </TextLessonLab>;
}
