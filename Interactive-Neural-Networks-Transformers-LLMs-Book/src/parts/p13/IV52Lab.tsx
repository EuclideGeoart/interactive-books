import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import TrainingView from './TrainingView';
import { DEFAULT_IV52, deriveIV52 } from './model/iv52';
import { TRAINABLE_KEYS } from './model/training';

export const iv52Controls: NumericControl[] = [
  { key: 'merges', label: 'BPE merge budget (fixed corpus abab)', min: 0, max: 2, step: 1, group: 'Tokenization and isolated batch',
    choices: [{ value: 0, label: '0 — active a, b, EOS' }, { value: 1, label: '1 — also active ab (ID256)' }, { value: 2, label: '2 — also active abab (ID257)' }] },
  { key: 'batchSize', label: 'Selected isolated documents', min: 1, max: 2, step: 1, group: 'Tokenization and isolated batch',
    choices: [{ value: 1, label: '1 — A only; still tokenize B' }, { value: 2, label: '2 — A then B' }] },
  ...TRAINABLE_KEYS.map((key, k): NumericControl => ({ key, label: k < 10 ? `Initial U[${Math.floor(k / 5)},${k % 5}] (${key})` : `Initial bias[${k - 10}] (${key})`,
    min: k < 10 ? -2 : -4, max: k < 10 ? 2 : 4, group: k < 10 ? 'Initial readout U [2,5]' : 'Initial bias [5]' })),
  { key: 'eta', label: 'Learning rate η (eta), including 0', min: 0, max: 1, group: 'One simultaneous optimizer update' },
  { key: 'optimizer', label: 'Optimizer for this one update', min: 0, max: 1, step: 1, group: 'One simultaneous optimizer update',
    choices: [{ value: 0, label: '0 — SGD' }, { value: 1, label: '1 — Adam from zero moments' }] },
  { key: 'beta1', label: 'Adam first-moment decay β1 (0 ≤ β1 < 1)', min: 0, max: .9999999999999999, group: 'One simultaneous optimizer update' },
  { key: 'beta2', label: 'Adam second-moment decay β2 (0 ≤ β2 < 1)', min: 0, max: .9999999999999999, group: 'One simultaneous optimizer update' },
  { key: 'epsilon', label: 'Adam ε outside sqrt (1e-8 ≤ ε ≤ 1)', min: 1e-8, max: 1, group: 'One simultaneous optimizer update' },
  ...['mA0', 'mA1', 'mB0', 'mB1'].map((key): NumericControl => ({ key, label: `Loss mask ${key}: document ${key[1]}, position ${key[2]}`, min: 0, max: 1, step: 1, group: 'Four requested loss masks',
    choices: [{ value: 0, label: '0 — exclude loss; retain real row evidence' }, { value: 1, label: '1 — include if this selected real row exists' }] })),
];

export function exercisesIV52(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const setup = result.steps.find(step => step.id === 'optimizer_setup')!;
  const adam = setup.inputs.optimizer === 1, zeroEta = setup.inputs.eta === 0;
  return [
    { id: 'iv52-readout-only', prompt: 'What is actually trained in this lab’s one language-model training step?',
      options: ['All embeddings, attention projections and feed-forward weights', 'Ten readout U weights and five biases, using saved fixed encoder features Y', 'The tokenizer merge rules, by differentiating the greedy predictions'], answer: 1,
      explanation: 'The fifteen readout coordinates turn fixed Y features into class logits. Actual target losses produce their gradients and one simultaneous update. Embeddings, attention, RoPE, normalization and the 2×3×2 feed-forward network stay fixed. Tokenization is deterministic preprocessing, and greedy predictions never replace the observed targets.' },
    { id: 'iv52-reset-hand-case', prompt: 'At reset (A=a, B=b, merges=0, batch=2, all masks=1), let α=1/√5, d=1/2+α, r=d/√(1+d²), A*=1+α+r and Z=exp(A*)+exp(−α)+1. Which hand calculation matches the actual starting case?',
      options: ['Two EOS targets; N=2; Yₐ=(A*,−α), Yᵦ=(−α,A*); each NLL and the mean equal ln Z in exact real arithmetic', 'Four targets including the two given first pieces; N=4; mean=ln Z/2', 'Two targets; N=2; a single old forward has Y shape [2,1,2] because the two documents share its batch axis'], answer: 0,
      explanation: 'The saved sequences are [97,512] and [98,512]. Each first piece is given, so each isolated B=1 forward has one input and one EOS target. Each Y has shape [1,1,2]. The default logits are (A*,−α,0) and (−α,A*,0); the EOS target logit is zero, giving NLL=ln Z. Adding those two losses and dividing by N=2 leaves ln Z. These hand expressions describe exact real arithmetic; the saved model evaluates in binary64.' },
    { id: 'iv52-live-masked-mean', prompt: `For the current saved starting case (all selected real rows, independent of inspection selectors), lossSumBefore=${o.lossSumBefore}, N=${o.validTargets}, predictionRows=${o.predictionRows}, and meanNLLBefore=${o.meanNLLBefore}. Which rule produced this mean?`,
      options: ['Treat N as the document count and weight document means equally, even when included target counts differ', `Add mask×NLL in A-then-B position order, then divide the saved sum ${o.lossSumBefore} once by the saved included-target count ${o.validTargets}`, 'Treat mask=0 as deletion of the neural row and its probability, while dividing by all real prediction rows'], answer: 1,
      explanation: `The saved before_mean divides lossSumBefore=${o.lossSumBefore} by validTargets=${o.validTargets}, giving meanNLLBefore=${o.meanNLLBefore}. The count visits only selected real rows; unused mask slots and unselected B add nothing. A masked row retains its real forward, probabilities and NLL but adds zero weighted loss and zero logit gradient. N=0 is unavailable before neural work, rather than an empty mean of zero. Equal-length defaults can hide the error in averaging document means.` },
    { id: 'iv52-live-optimizer-state', prompt: `For the current saved starting case, optimizer=${adam ? 'Adam (1)' : 'SGD (0)'}, η=${setup.inputs.eta}, tAdam after=${o.tAdam}, completedUpdates=${o.completedUpdates}. Which update mechanism and state claim is correct, independently of the inspected parameter?`,
      options: [adam ? `Adam computes m/v and bias corrections, divides by sqrt(vHat)+ε, and updates all coordinates from the same old gradient; tAdam=1 and completedUpdates=1.${zeroEta ? ' Here η=0 preserves weights while moments are still computed.' : ' A loss decrease is not guaranteed.'}` : `SGD uses θNew=θ−ηg simultaneously; unused m/v stay zero, tAdam=0 and completedUpdates=1.${zeroEta ? ' Here η=0 preserves weights but still completes one update.' : ' A loss decrease is not guaranteed.'}`,
        'Both optimizers use θNew=θ−ηg without moments; every available step leaves all counters at 0',
        'Each coordinate is changed before the next gradient is recomputed; η=0 cancels the update and all state work'], answer: 0,
      explanation: `${result.texts.updatePolicy} Every coordinate uses the same old θ and gradient vector. ${adam ? 'Adam retains its actual moment products, powers, corrections, corrected moments and denominator; ε is added after the square root. Its zero-moment first-step simplification in exact arithmetic does not replace the recorded operations.' : 'SGD records η×g then θ−delta; no Adam correction arithmetic is performed.'} ${zeroEta ? 'Zero learning rate does not mean an unavailable objective or a cancelled completed-update counter.' : 'Updated loss is actually recomputed on the same Y; its sign is not forced.'}` },
    { id: 'iv52-transfer-loss-increase', prompt: 'Transfer: set A=a, B=aa, merges=0, batch=2; mA0=mA1=mB0=1, mB1=0; all U=0; biases=[1,−4,−1,0,0]; η=1, SGD. Which conclusion follows from the fixed-feature counterexample?',
      options: ['A valid gradient guarantees the masked mean decreases for every η in [0,1]', 'Discard the masked B row and clamp the new b1 to −4 so the result fits the raw editor', 'The exact-real masked mean increases, and updated b1=−4−P(b)<−4 is a valid finite derived weight'], answer: 2,
      explanation: 'The two included rows share the actual position-zero Yₐ but target EOS and a. With α and A* from the reset derivation, C=1+(A*)²+α²>11/2 and D=P(a)−P(EOS)>3/4 give centered updated logit x′=1−CD/2<−17/16. The original mean is ln(2 cosh(1)+exp(−4)); the new mean exceeds ln(2 cosh(x′)), which is larger because |x′|>17/16 and 2 cosh(17/16)>2 cosh(1)+exp(−4). Since b is never an included target, its bias becomes −4−P(b), below the initial raw bound. Post-update evaluation uses finite derived weights on the saved Y without clipping or another full forward. The masked second B row still has real neural evidence. This argument is in exact real arithmetic.' },
  ];
}

export default function IV52Lab() {
  return <TextLessonLab id="IV-52" title="Language-Model Training Steps and Batches" initial={{ ...DEFAULT_IV52 }}
    textControls={[{ key: 'docA', label: 'Document A — authored toy text' }, { key: 'docB', label: 'Document B — authored toy text' }]} byteBound={2}
    controls={iv52Controls} derive={deriveIV52} exercises={exercisesIV52}
    intro={<><p>Give a tiny model one or two short documents, score their actual next-token targets, then update its fifteen readout parameters once. Start with the saved loss before and after; open the controls to compare SGD, Adam or a loss mask. Each edit starts a fresh one-step calculation from the displayed initial weights.</p><p>Only the readout learns: the encoder that produces Y stays fixed. Two documents mean two isolated old B=1 forwards, each starting at position zero. A real updated readout reuses that same Y; there is no second full encoder forward or promised loss decrease.</p></>}
    textHelp="Use one or two raw a/b letters per document. Empty text is unavailable; spaces, other letters and overlong text are rejected without trimming or cropping. Both documents and all 26 numeric fields validate even when B, a mask slot, a vocabulary column or Adam controls are unused. The fixed tokenizer corpus is abab, EOS is off inside each tokenizer, and one explicit EOS is appended per document."
    projection={(result, step) => <TrainingView result={result} selectedStep={step} />}>
    <p>The five graded cases above are the only graded set. Their prompts name either reset, the current saved starting case, or the fixed transfer case. Inspection selectors leave those cases and graded answers unchanged; input edits, reset and trace navigation clear answers.</p>
  </TextLessonLab>;
}
