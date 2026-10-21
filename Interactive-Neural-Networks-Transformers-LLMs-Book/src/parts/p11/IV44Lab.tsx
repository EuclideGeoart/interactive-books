import type { Exercise } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { inferenceControls } from './a_controls';
import { DEFAULT_IV44, deriveIV44 } from './model/iv44';
import PrefillView from './PrefillView';

export function exercisesIV44(result: DefinedTextResult): Exercise[] {
  const o = result.outputs, stopped = o.stoppedEOS === 1;
  return [
    { id: 'prefill-meaning', prompt: 'What does prefill mean in this walkthrough?',
      options: ['Process every token of the original prompt before considering the externally supplied continuation ID', 'Train the model on the prompt until its loss becomes zero', 'Create a K/V cache and skip the original prompt computation'], answer: 0,
      explanation: `Prefill processes the actual ${o.promptTokens}-token prompt with fixed hand-set parameters. It computes embeddings, causal attention, final features, logits and probabilities. This lesson does no training and keeps cacheUsed=0/cacheEntries=0. The externally supplied ID belongs to the subsequent append/stop decision.` },
    { id: 'live-novel-versus-work', prompt: `The current record has promptTokens=${o.promptTokens}, nextID=${o.nextID}, stoppedEOS=${o.stoppedEOS}. Which novel-input count and total token-row work agree with the saved calls?`,
      options: stopped ? [
        'One novel input enters a second forward call, because the logical result gained one ID',
        `Prefill and decode both process ${o.promptTokens} rows; EOS must have a zero-filled decoder result`,
        `newTokensConsumed=${o.newTokensConsumed}, prefillWorkTokens=${o.prefillWorkTokens}, decodeWorkTokens=${o.decodeWorkTokens}: EOS stops without a second call`,
      ] : [
        'Every recomputed row is a novel token, so newTokensConsumed equals the complete extended context length',
        'A single novel ID means only one token row is computed in the second call, because an invisible cache is used',
        `newTokensConsumed=${o.newTokensConsumed}, prefillWorkTokens=${o.prefillWorkTokens}, decodeWorkTokens=${o.decodeWorkTokens}: one new ID, full extended-prefix recomputation`,
      ], answer: 2,
      explanation: stopped
        ? `The logical result contains ${o.logicalResultTokenCount} IDs, but final EOS is a stop marker. Prefill computes ${o.prefillWorkTokens} rows; newTokensConsumed and decodeWorkTokens are both0. There is no Decode probability, tensor or EOS embedding gather to fill with zeros.`
        : `The original ${o.promptTokens} IDs are retained and exactly one ID is appended. With no K/V reuse the second forward call recomputes all ${o.decodeWorkTokens} rows, so work differs from novel input count1. Reset gives2 prompt rows and3 recomputed decode rows. These are counted operations, not a measured latency claim.` },
    { id: 'live-position-and-score-cells', prompt: stopped
        ? `Current prompt length N=${o.promptTokens}; prefillScoreCells=${o.prefillScoreCells}, decodeScoreCells=${o.decodeScoreCells}. What positions and work are actually present on EOS?`
        : `Current prompt length N=${o.promptTokens}; appended slot newPosition=${o.newPosition}. Which absolute positions and score-cell counts match the saved forward calls?`,
      options: stopped ? [
        'EOS gets a fresh position0 and a one-cell attention call',
        `Only prefill positions0..${o.promptTokens - 1} are processed, with ${o.prefillScoreCells} score cells; no decode positions or score cells are computed`,
        'The final marker must be processed at position N and its decode tensors hidden afterward',
      ] : [
        'The appended token resets to position0; the previous prompt is discarded',
        `Prefill positions0..${o.promptTokens - 1}; decode positions0..${o.newPosition}; prefill score cells=${o.prefillScoreCells}, decode score cells=${o.decodeScoreCells}`,
        'Every token uses position0 because causal masking alone supplies absolute positions',
      ], answer: 1,
      explanation: stopped
        ? `Prefill has N²=${o.prefillScoreCells} raw query/key cells. EOS is stored at logical append slot N=${o.newPosition}, but that slot is not fed through RoPE or attention. Decode score work is0 and DecodePositions is absent, rather than a fabricated position0.`
        : `The appended ID keeps absolute position N=${o.newPosition}. Recomputing the full context preserves all previous positions and gives ${o.decodeWorkTokens} query rows and key columns. The saved score-cell counts are N²=${o.prefillScoreCells} and (N+1)²=${o.decodeScoreCells}. Causal masking sets future probabilities to zero, but the generic uncached kernel still computes those raw score cells.` },
    { id: 'external-choice-and-causality', prompt: `The prefill last-row model prediction is public ID${o.prefillNextID}; your supplied nextID is ${o.nextID}. ${stopped ? 'Which statement respects this stopped result?' : 'Which statement respects the actual saved prefix comparisons?'}`,
      options: [stopped
        ? 'The supplied EOS is an external stop decision; the prefill prediction remains real, and no decode prediction or comparison exists'
        : `The supplied ID is external; actual prior-row Y/logit/P comparisons are computed from the two saved calls, with maxima ${o.prefixYMaxDiff}, ${o.prefixLogitsMaxDiff}, ${o.prefixPMaxDiff}`,
        'The lab must replace your nextID with the prefill argmax so the append counts are meaningful',
        'The entire saved result, including future raw score cells and changed metadata, must be identical after any continuation'], answer: 0,
      explanation: stopped
        ? 'This chapter separates prediction from an externally supplied decision. A user-selected EOS need not equal the model argmax. It stops before a second neural call; there is no numerical comparison to invent. The original prefill result remains inspectable.'
        : 'With prior IDs, absolute positions and parameters unchanged, strict causal masking preserves earlier features, logits and probabilities. Each saved comparison contains both real operands and computes its absolute difference; it does not force zero. Future raw score cells and metadata can differ. No probability of the externally supplied choice is asserted.' },
    { id: 'fixed-token-boundary-transfer', prompt: 'Set text=ab, merges=2 and nextID=256 (ab). The actual prompt encodes as [256]. What logical result and reconstructed text should this lab retain?',
      options: ['[257], decoded abab, because appending characters must rerun BPE across the boundary', '[256,256], decoded abab, because append preserves IDs and reverse decoding uses the actual learned rules', '[256,512], decoded ab, because every appended learned piece is secretly converted to EOS'], answer: 1,
      explanation: 'The fixed corpus learns ID256=ab and ID257=abab. The prompt ab encodes as [256], and appending the explicitly supplied256 gives [256,256]. Strict decoding expands both IDs to abab. Freshly tokenizing abab would produce[257], but no fresh tokenization occurs here. Token boundaries, retained positions and total recomputation therefore differ from that separate operation.' },
  ];
}
export default function IV44Lab() {
  return <TextLessonLab id="IV-44" title="Prefill and Single-Token Decode" initial={{ ...DEFAULT_IV44 }} controls={inferenceControls} derive={deriveIV44} exercises={exercisesIV44}
    byteBound={6}
    intro={<p>Follow a real short prompt through the same tiny decoder, then supply exactly one next ID. At reset the prompt ab has two tokens; appending a is one novel input, while the uncached second call recomputes three rows. EOS instead stops before that call. All parameters are hand-set and untrained.</p>}
    textHelp="Use raw a/b letters only, at most six UTF-8 bytes, and one or two actual BPE prompt tokens. Empty text is UNAVAILABLE. Merges from the fixed corpus abab may compress a longer string; overlong token contexts are reported, never cropped. The next public ID is supplied externally and must be active for the current merge budget."
    projection={(result, step) => <PrefillView result={result} selectedStep={step} />}>
    <p>Try EOS512 to see the second-call region disappear. Then set merges2 and nextID256 with prompt ab: the retained result IDs are [256,256], even though freshly tokenizing the decoded abab would give [257]. Select a phase, query, key and compact class to inspect the actual saved arithmetic.</p>
    <p>All25 model parameters remain editable and validated, including inactive and EOS rows. A stopping EOS has no input gather. No cache, target loss, gradient, training or latency measurement is implemented here. Input edits, reset and trace navigation clear graded answers; independent inspection selectors only change the view.</p>
  </TextLessonLab>;
}
