import type { Exercise, NumericControl } from '../../ui/LessonLab';
import TextLessonLab from '../p09/TextLessonLab';
import type { DefinedTextResult } from '../p09/model/text';
import CheckpointView from './CheckpointView';
import { DEFAULT_IV53, deriveIV53 } from './model/iv53';

export const iv53Controls: NumericControl[] = [
  { key: 'seed', label: 'Initial seed (unsigned 32-bit integer)', min: 0, max: 4294967295, step: 1 },
  { key: 'split', label: 'Save after this many updates', min: 1, max: 2, step: 1,
    choices: [{ value: 1, label: '1 — save after update 1' }, { value: 2, label: '2 — save after update 2' }] },
  { key: 'mode', label: 'Recovery after decoding the saved checkpoint', min: 0, max: 3, step: 1,
    choices: [{ value: 0, label: '0 — restore every field' }, { value: 1, label: '1 — reset only m/v to positive zero' }, { value: 2, label: '2 — reset only future RNG to the initial seed' }, { value: 3, label: '3 — reset only cursor to 0' }] },
  { key: 'eta', label: 'Learning rate η (eta)', min: 0, max: 1 },
  { key: 'optimizer', label: 'Optimizer throughout both runs', min: 0, max: 1, step: 1,
    choices: [{ value: 0, label: '0 — SGD' }, { value: 1, label: '1 — Adam with saved moments' }] },
];

export function exercisesIV53(result: DefinedTextResult): Exercise[] {
  const o = result.outputs;
  const order = result.tensors.find(record => record.id === 'Prefix_Order')!.values as number[];
  const position = result.tensors.find(record => record.id === 'Prefix_Position')!.values as number[];
  const pending = order[position[0]];
  const momentFeedback = o.optimizer === 0
    ? 'SGD already has zero m/v and tAdam=0, so mode 1 can leave everything unchanged.'
    : 'Adam retains m/v and tAdam; resetting m/v alone keeps the old bias-correction counter and changes its memory.';
  const cursorFeedback = o.split === 2
    ? 'At split 2 the saved cursor is already 0; mode 3 resets 0 to 0 and can leave the whole continuation unchanged.'
    : 'At split 1 the saved cursor is 1; mode 3 resets it to 0 while retaining the order, epoch and optimizer counters.';
  const rateFeedback = o.eta === 0
    ? 'Here η=0 preserves weights while data/counters still advance; Adam still computes its moments. Weight equality alone misses that memory.'
    : 'A positive η does not guarantee every faulty recovery changes weights or decreases the selected-example loss.';
  const modeFeedback = [
    'Mode 0 changes nothing after decode; full identity follows conditionally from deterministic transitions on the same backend.',
    'Mode 1 changes only m/v to positive zero after valid decode; it does not restart Adam counters or data.',
    'Mode 2 changes only future RNG; the current prefetched order and cursor remain authoritative.',
    'Mode 3 changes only cursor to 0; it does not repair epoch or completedUpdates to invent a normal history.',
  ][o.mode];
  return [
    { id: 'iv53-continuation-state', prompt: 'Why does this checkpoint save more than the fifteen trainable weights?',
      options: ['Equal displayed weights prove the next update and its sample will agree on every backend', 'The saved loss replaces the optimizer memory and the next-example position', 'Adam needs its moments and counter; continuation also needs the prefetched order, cursor and future RNG under the same fixed context'], answer: 2,
      explanation: 'Weights θ determine the current readout, but Adam also consumes first moments m, second moments v and its step tAdam. The iterator supplies the next example through order[cursor], and RNG supplies future orders. The format also retains completedUpdates and epoch. A past loss is an observation, not that memory. Exact words preserve state; they neither authenticate its origin nor guarantee another backend repeats the arithmetic.' },
    { id: 'iv53-word-inventory', prompt: 'Fixed format arithmetic: θ, m and v each contain 15 binary64 values; config adds η, β1, β2 and ε. How many 64-bit float words and signed 32-bit halves must be retained?',
      options: ['45 words and 90 halves: config can be rounded because it is small', '49 words and 98 halves, stored in a [49,2] bit tensor', '53 words and 106 halves: seed, cursor, epoch and optimizer each require another float word'], answer: 1,
      explanation: 'Three vectors give 3×15=45 state words; four actual config floats give 49 words. Each has two 32-bit halves, hence 98 stored cells with axes Word=49 and Half=2. The optimizer code and discrete counters/iterator are separate exact numeric slots. Dropping config bits can change the continuation; adding invented float words does not describe this ten-slot format.' },
    { id: 'iv53-current-prefix-cursor', prompt: `For the current whole saved root, BEFORE any recovery intervention, Prefix order=[${order.join(',')}], cursor=${position[0]}, epoch=${position[1]}, split=${o.split}. Which document is pending in the original checkpoint? Inspection selectors do not change this case.`,
      options: ['Always A (document 0), because decoding restarts the epoch', `Document ${pending === 0 ? 'A' : 'B'} (ID ${pending}), read directly from the saved order at index ${position[0]}`, 'No pending document exists until RNG draws a fresh order on every update'], answer: 1,
      explanation: `The saved order is already prefetched. Index ${position[0]} contains document ${pending}; decode preserves both entries and the cursor. A draw occurs on initialization and immediately when a successful update wraps cursor 2 back to 0, not on every selection. ${cursorFeedback} This question concerns Prefix before recovery, even if mode 2 or 3 later changes the continuation.` },
    { id: 'iv53-current-comparison', prompt: `For the current whole saved root: seed=${o.seed}, split=${o.split}, mode=${o.mode}, η=${o.eta}, optimizer=${o.optimizer}; roundtripEqual=${o.roundtripEqual}, thetaEqual=${o.thetaEqual}, stateEqual=${o.stateEqual}, trajectoryEqual=${o.trajectoryEqual}. Which interpretation uses the complete evidence?`,
      options: [`Round-trip flag ${o.roundtripEqual} compares the original prefix with its decode; final-state flag ${o.stateEqual} and trajectory flag ${o.trajectoryEqual} compare separate baseline/resumed evidence. Weight flag ${o.thetaEqual} alone cannot replace them.`, 'Any mode other than 0 must make every weight and loss different, regardless of optimizer, split or learning rate', 'If roundtripEqual=1, the recovery intervention is undone and every backend is certified to match'], answer: 0,
      explanation: `${modeFeedback} ${momentFeedback} ${cursorFeedback} ${rateFeedback} Round-trip compares all 45 float coordinates by bits and all seven discrete coordinates by value. Final-state comparison includes moments, counters, RNG, order, cursor and epoch; trajectory comparison additionally covers each sample, pre-update loss, gradient and post-update state. All flags report actual saved comparisons; a no-effect intervention is legitimate. A valid structural decode does not authenticate training history.` },
    { id: 'iv53-fixed-rng-transfer', prompt: 'Fixed transfer cases: split=1, mode=2, η=0.1, Adam. Compare initial seed 0 with initial seed 3. What follows from the hand-derived high-bit orders, without promising universal weight divergence?',
      options: ['Both seeds must change every final weight, because different RNG states always mean different gradients', 'Seed 0 restores RNG exactly; seed 3 proves bit-identical resumption across CPUs and GPUs', 'Seed 0 can retain A,B,A and identical weight arithmetic while RNG differs; seed 3 changes the third sample from B to A, without forcing every numerical output to differ'], answer: 2,
      explanation: 'For seed 0, the first two normal RNG states are 1013904223 and 1196435762, both with high bit 0, so both orders are [A,B]. Resetting only future RNG after update 1 leaves pending B and later regenerates [A,B]: samples A,B,A agree while the final RNG differs. For seed 3, states 1018897798 and 2365144877 have high bits 0 then 1: normal A,B,B becomes A,B,A after the same reset. Different samples need not force different losses or every weight. Lossless words and deterministic same-backend transitions are distinct premises; neither these examples nor the decoder certifies another backend or authentic origin.' },
  ];
}

export default function IV53Lab() {
  return <TextLessonLab id="IV-53" title="Checkpoints and Reproducible Resumption" initial={{ ...DEFAULT_IV53 }}
    textControls={[]} controls={iv53Controls} derive={deriveIV53} exercises={exercisesIV53}
    intro={<><p>Stop a tiny training run, save its complete continuation state, decode it, and finish. Compare it with an uninterrupted three-update baseline. Start with full restore, then deliberately forget optimizer memory, future randomness or the data cursor.</p><p>The fixed authored documents are A=a and B=b. Only fifteen readout weights and biases train, using two actual saved encoder feature vectors. Each edit creates a fresh saved experiment with six real updates: three baseline, a prefix, and its resumed suffix. The tables inspect that same record.</p></>}
    projection={(result, step) => <CheckpointView result={result} selectedStep={step} />}>
    <p>The five graded questions are the only graded set. Fixed cases name their settings; current cases use the whole saved root. Inspection selectors preserve inputs, trace selection and graded answers. Editing a raw control, reset or trace navigation clears answers.</p>
  </TextLessonLab>;
}
