import { LessonLab, type Exercise } from '../../ui/LessonLab';
import type { NumericalResult } from '../../platform/numerics';
import { choiceControls } from './a_controls';
import ChoiceView from './ChoiceView';
import { DEFAULT_IV45, deriveIV45 } from './model/iv45';

export function exercisesIV45(result: NumericalResult): Exercise[] {
  if (result.status !== 'defined') return [];
  const o = result.outputs, values = (id: string) => result.tensors.find(record => record.id === id)!.values as number[];
  const winnerExp = result.steps.find(step => step.id === `choice_exp_${o.nextRow}`)!;
  const tied = values('Z').some((value, c) => c !== o.nextRow && value === o.max);
  return [
    { id: 'logit-probability-greedy', prompt: 'Which statement distinguishes a logit, a softmax probability and greedy selection?',
      options: ['A logit is already a probability, so normalize only its printed digits and sample randomly', 'A logit is a score; stable softmax normalizes active scores into probabilities; greedy chooses the highest computed input logit', 'Greedy training changes the logits until one stored probability becomes exactly1'], answer: 1,
      explanation: 'The raw scores are actual inputs to this lesson. Subtracting the maximum, exponentiating and normalizing produces the saved P. Greedy compares the computed logits, with exact ties resolved by compact index. No sampling, training, seed or probability formatting feeds the decision.' },
    { id: 'live-active-storage-shapes', prompt: `V=${o.classCount} active classes are selected from five validated raw logits. Which shapes describe this actual record?`,
      options: ['RawZ[513] and P[513], because the EOS label is public ID512', 'RawZ[5] and P[5] with made-up zero probabilities in every inactive slot', `RawZ[5], ClassIDs[${o.classCount}], Z[${o.classCount}] and P[${o.classCount}]; inactive logits remain raw metadata only`], answer: 2,
      explanation: `The compact model order is a97,b98,EOS512,ab256,abab257. V=${o.classCount} selects its prefix. All five raw logits validate, but the active distribution has exactly ${o.classCount} entries; no inactive probability is invented. Public IDs label compact rows and do not allocate by their largest value.` },
    { id: 'live-stable-normalization', prompt: `The saved winning-class exponentiation uses logit=${winnerExp.inputs.logit}, max=${winnerExp.inputs.max}, shifted=${winnerExp.outputs.shifted}, term=${winnerExp.outputs.term}. Which denominator and probability mechanism match this record?`,
      options: [`Sum all active shifted terms left to right to S=${o.denominator}, then divide the saved winning term by S to obtain ${o.nextProbability}; LSE=max+logS=${o.logsumexp}`,
        'Exponentiate the raw logit, round its displayed probability, then add an epsilon to the denominator',
        'Divide the winning logit by the number of active classes; exponentials and the other logits are unnecessary'], answer: 0,
      explanation: `The actual choice_normalize step retains every running sum, denominator ${o.denominator} and logS ${o.logS}. Every class uses term/S. The winning stored probability is ${o.nextProbability}, and saved logsumexp is ${o.logsumexp}. All active classes enter S. Display rounding is not an arithmetic input; the binary64 operations themselves still round.` },
    { id: 'live-logit-tie-rule', prompt: `Current active computed logits are ${JSON.stringify(values('Z'))}. ${tied ? 'At least two classes share the highest computed logit.' : 'There is one highest computed input logit.'} Which greedy decision and tie rule agree with the saved result?`,
      options: ['Sort ties by ascending public ID, so ID256 must beat ID512 whenever their logits tie', 'Choose the first probability whose printed decimal equals the largest printed decimal, regardless of distinct logits', `Choose compact row${o.nextRow}, public ID${o.nextID}, by the computed logits; exact logit ties retain the smallest compact index`], answer: 2,
      explanation: `The saved decision is row${o.nextRow}/ID${o.nextID}, with P=${o.nextProbability}. ${tied ? 'The strict-greater scan retains the first maximum in compact order.' : 'A larger computed logit wins even when stored or displayed probabilities appear tied.'} For V5 with z2=z3=1 and the others0, EOS512 at compact2 beats ab256 at compact3. Later top-k/top-p filtering declares a different public-ID sort rule; it must not be silently substituted for this argmax.` },
    { id: 'minimum-positive-logit-transfer', prompt: 'At V3 set z0=0, z1=5e-324 (Number.MIN_VALUE) and z2=0. Stored softmax probabilities can all round to1/3. Which ID must greedy choose?',
      options: ['a97, because the stored probabilities look tied and compact0 comes first', 'b98, because its actual positive computed input logit is greater than the two exact zeros', 'EOS512, because any subnormal input is converted into a stop marker'], answer: 1,
      explanation: 'Number.MIN_VALUE is a positive binary64 value, so logit1 is strictly greater than0. Subtraction/exponentiation/normalization can round the stored P values to the same binary64 thirds, but the helper selects from its saved input logits. It therefore chooses compact1/public98. No clipping, zero replacement, rounded-probability argmax or EOS conversion is allowed.' },
  ];
}
export default function IV45Lab() {
  return <LessonLab id="IV-45" title="From Logits to the Next Token" initial={{ ...DEFAULT_IV45 }} controls={choiceControls} derive={deriveIV45} exercises={exercisesIV45}
    projection={(result, step) => <ChoiceView result={result} selectedStep={step} />}>
    <p>Change the actual logits in [-40,40] and the active prefix V3..5. The reset logits [1,0,0] favor a97. With V5 and all logits0, all five probabilities are equal and compact0 wins. With z2=z3=1 and the others0, the compact tie rule chooses EOS512 before ab256.</p>
    <p>All five raw logits validate even when inactive. Nonfinite or out-of-range inputs show an unavailable result. This direct lesson performs no text processing, sampling, gradient or training. Raw edits, reset and trace selection clear answers; the independent class inspector leaves them unchanged.</p>
  </LessonLab>;
}
