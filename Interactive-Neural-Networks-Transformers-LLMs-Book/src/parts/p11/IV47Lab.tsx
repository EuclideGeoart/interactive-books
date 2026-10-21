import type { Exercise } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import { generationControls } from './b_controls';
import GenerationView from './GenerationView';
import { DEFAULT_IV47, deriveIV47 } from './model/iv47';

export function exercisesIV47(result: DefinedTextResult): Exercise[] {
  const o = result.outputs, sampling = o.strategy === 1, values = (id: string) => result.tensors.find(record => record.id === id)!.values as number[];
  const reason = result.texts.stopReason, eos = o.stoppedEOS === 1, context = o.stoppedContext === 1;
  return [
    { id: 'generation-loop-meaning', prompt: 'What makes this an actual autoregressive generation loop?',
      options: ['Each actual forward call predicts from the currently observed ID prefix; the selected ID is appended, stopping is checked, and only a continuing non-EOS ID enters the next full-prefix call', 'The entire output string is hard-coded, then retokenized to manufacture matching intermediate tensors', 'Every emitted ID must receive an extra forward call before any stopping condition is allowed'], answer: 0,
      explanation: 'Autoregressive means a later decision can depend on IDs emitted earlier. The prompt is genuinely BPE-tokenized once with EOS off. Each decision uses only the last row of a real forwardTiny call. Continuation preserves public IDs and absolute positions, recomputes the full prefix and uses no K/V cache. The final emitted ID remains pending logical output; no extra model call is needed to claim it as an emission.' },
    { id: 'live-emitted-consumed-work', prompt: `Actual call lengths=${JSON.stringify(values('CallLengths'))}, generated IDs=${JSON.stringify(values('GeneratedIDs'))}, consumed-generated flags=${JSON.stringify(values('ConsumedGenerated'))}. Which counts match this saved trace?`,
      options: ['Every logical result ID was processed by a forward call, so workTokens equals logicalResultTokenCount', 'Each emission computes exactly one row because an invisible K/V cache reuses every earlier row', `generatedTokens=${o.generatedTokens}, modelCalls=${o.modelCalls}, workTokens=${o.workTokens}, newTokensConsumed=${o.newTokensConsumed}; the final emission remains unprocessed`], answer: 2,
      explanation: `Each actual call emits one ID, so generatedTokens=modelCalls=${o.modelCalls}. Full-prefix recomputation processes the saved call lengths, totaling ${o.workTokens} token rows and ${o.scoreCells} raw query/key cells. Only ${o.newTokensConsumed} previously generated ID entered a subsequent call; the last emitted ID has consumed flag0. Reset gives call lengths[1,2], two emissions, work3 and one novel consumed ID. These are exact operation counts, not measured latency or cache savings.` },
    { id: 'live-selected-probabilities', prompt: sampling
        ? `The final selected ID is ${o.selectedID}, raw model P=${o.selectedModelProbability}, temperature-base P=${o.selectedTemperatureBaseProbability}, final sampling-policy P=${o.selectedSamplingProbability}. Which interpretation is valid?`
        : `Greedy selected ID${o.selectedID} with raw model P=${o.selectedModelProbability}, finalSeed=${o.finalSeed} and drawCount=${o.rngDrawCount}. Which interpretation is valid?`,
      options: ['Use the greedy winner NextProbability for any sampled ID, even if sampling selected a different compact class', sampling
        ? 'Raw model P is gathered at the selected class of the actual unscaled last row; temperature-base P and filtered final-policy P are separate saved probabilities'
        : 'The greedy choice is deterministic, but its raw model P remains the stored value; no sampled probability or RNG draw is created', 'Every deterministic or one-candidate decision must overwrite raw model P with1 and manufacture a random draw'], answer: 1,
      explanation: sampling
        ? `The emitted class is selected from the actual final filtered distribution. Its raw model P=${o.selectedModelProbability} comes from that same class in the unscaled model row, not from a possibly different greedy winner. Temperature gives selected base P=${o.selectedTemperatureBaseProbability}; filtering gives selected final-policy P=${o.selectedSamplingProbability}. TopK1 can make the latter1 while leaving raw model P below1. None of these is a joint sequence likelihood or a training result.`
        : `Greedy selects the highest actual computed unscaled logit, breaking ties by lowest compact index. Decision determinism does not change the model distribution: selectedModelProbability stays ${o.selectedModelProbability}. Every sampling control still validates, but no filter/RNG arrays, sampled-probability fields or phantom draws exist. The seed stays at the supplied initial value ${o.initialSeed}.` },
    { id: 'live-stop-and-pending', prompt: `Current stopReason=${reason}, promptTokens=${o.promptTokens}, logicalResultTokenCount=${o.logicalResultTokenCount}; pending ID${o.pendingID} is at slot${o.pendingPosition}. Which stopping interpretation matches the actual record?`,
      options: [eos ? 'EOS won the after-append precedence; the terminal marker stays in logical IDs and is stripped by decoding, with no EOS input gather or subsequent call'
        : context ? 'EOS and the new-token budget did not stop this append; a further observed-prefix call would exceed context3, so the final logical tail is retained without processing it'
        : 'The new-token budget stopped after append, ahead of a possible context-limit reason; the final ID is retained but no extra forward call processes it',
        'Crop the prompt or reset positions to0, then secretly run another call so every emitted ID has a computed neural row', 'Check context before allowing an emission, discard the pending ID, and always prefer budget over EOS'], answer: 0,
      explanation: eos
        ? 'EOS has first priority, even when maxNew or the context bound is reached at the same append. Its ID512 remains part of ResultIDs but emits no text bytes, and never enters a subsequent forwardTiny gather. All previous actual call evidence remains visible; no absent call is filled with zeros.'
        : context ? 'A three-observed-token call can emit a logical fourth ID. Since no EOS or budget stop took priority, CONTEXT_LIMIT prevents processing that four-ID context. The emitted tail remains actual output, with no invented Y/logits/P row. No prompt crop, eviction, reset or hidden cache extends the model capacity.'
        : 'The after-append precedence is EOS, then maxNew, then next-context capacity. TOKEN_BUDGET can therefore win even when another call would also exceed context3. The final ID stays pending; adding an extra call would falsely increase work and assert neural evidence that was never computed.' },
    { id: 'fixed-boundary-repetition-transfer', prompt: 'Set text=ab, merges=2, greedy strategy, maxNew2, all U weights0, bias b3=4 and every other bias−4. Prompt BPE is [256]. Which result respects actual generation and token boundaries?',
      options: ['[257,256], decoded ababab, because every append must rerun BPE and merge the old prefix', '[256,512], decoded ab, because a repeated learned piece is automatically converted to EOS', '[256,256,256], decoded ababab; calls process[256] then[256,256], and the final256 remains pending'], answer: 2,
      explanation: 'With all readout weights0, the actual active logit for compact3/public256 is4 and each other active logit is−4 at every row, so greedy emits256 twice. The fixed learned rule256 expands to ab, giving ababab from three retained IDs. Appending does not rerun BPE across boundaries, even though fresh tokenization could merge an abab prefix into257. Repetition is allowed. Two greedy decisions consume zero RNG draws; only the first emitted256 is fed into the second call.' },
  ];
}
export default function IV47Lab() {
  return <TextLessonLab id="IV-47" title="Complete Autoregressive Generation Trace" initial={{ ...DEFAULT_IV47 }} controls={generationControls} derive={deriveIV47} exercises={exercisesIV47} byteBound={6}
    intro={<p>Generate at most two actual IDs with the same hand-set tiny decoder. Reset starts from a, processes[97] then[97,97], and retains the repeated logical result[97,97,97]. The final a is emitted but has not been processed by an extra model call. Choose greedy for zero RNG draws or seeded sampling to inspect every real filter and draw.</p>}
    textHelp="Use raw a/b letters only, at most six UTF-8 bytes and one to three actual BPE prompt tokens. Fixed corpus abab learns at most two merges. Empty text is UNAVAILABLE; longer contexts are reported, never cropped. All 33 raw fields validate, including sampling controls in greedy mode."
    projection={(result, step) => <GenerationView result={result} selectedStep={step} />}>
    <p>Try text aaa with merges0 and maxNew2: a non-EOS first choice can emit a fourth logical ID, then context capacity stops another call. Try a strong EOS bias: the marker stops before it is ever fed back. maxNew1 checks the emission budget after EOS and before context. Repetition is permitted, and absolute positions always start at0 for the retained prefix.</p>
    <p>These are hand-set, untrained weights. The finite32bit LCG is a deterministic pseudorandom stream; elementary-library rounding near a filter/CDF boundary can change a valid path across platforms. Input edits, reset and trace navigation clear grades; independent record inspectors leave them unchanged.</p>
  </TextLessonLab>;
}
