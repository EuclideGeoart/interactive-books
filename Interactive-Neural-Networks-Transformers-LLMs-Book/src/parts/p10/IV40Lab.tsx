import LessonLab, { type Exercise } from '../../ui/LessonLab';
import type { NumericalResult } from '../../platform/numerics';
import LanguageView from './LanguageView';
import { iv40Controls } from './controls';
import { DEFAULT_IV40, deriveIV40 } from './model/iv40';

export function exercisesIV40(result: NumericalResult): Exercise[] {
  if (result.status !== 'defined') return [];
  const empty = result.outputs.contextLength === 1;
  const first = result.steps.find(step => step.id === 'transition_0');
  return [
    { id: 'observed-current-token', prompt: 'At position t, which token may this one-token causal conditional use to predict the next token?',
      options: ['The later target x(t+1), because it is already printed in the worked example', 'The observed current token x(t), which is already in the prefix', 'Every token in the visible sequence, including tokens after t'], answer: 1,
      explanation: 'Causal means no future input enters the prediction. The current token x(t) is already observed; only its two-feature E row enters this disclosed one-token affine model. The later target selects a probability after logits and normalization exist. Older prefix tokens are visible for context but deliberately outside this toy receptive field. A full causal Transformer can use more of the earlier prefix; this toy does not.' },
    { id: 'compact-class-shapes', prompt: 'Prediction IDs are a=97, b=98, EOS=512. With two features and current inputs restricted to a/b, which shapes and maps are correct?',
      options: ['E[513,2] and U[2,513], because public ID512 requires all lower IDs as class rows', 'E[3,2] and U[2,4], because EOS needs an input row and PAD is a prediction class', 'E[2,2] for a/b input rows and U[2,3] for compact a/b/EOS classes 0/1/2'], answer: 2,
      explanation: 'The first E axis has two content rows, a→0 and b→1. Each row has two feature coordinates. Multiplying h[2] by U[2,3] leaves three prediction scores, then a three-entry bias is added. Prediction class0/1/2 maps to public ID97/98/512; these public names are not array indices. EOS is a possible next class but is never an active input in this lesson, and PAD is not used here.' },
    { id: 'live-conditional-product', prompt: empty
        ? `Current contextLength=${result.outputs.contextLength}, likelihood=${result.outputs.likelihood}, conditionalNLL=${result.outputs.conditionalNLL}. Why can this happen while nextProbability=${result.outputs.nextProbability} is less than or equal to1?`
        : `Current transition_0 has previousLikelihood=${first!.inputs.previousLikelihood}, target probability=${first!.inputs.probability}, previousNLL=${first!.inputs.previousNLL}, nll=${first!.inputs.nll}. Which saved result and rule are correct?`,
      options: empty ? ['The model has empirically predicted its first token perfectly', 'There are no observed transitions: the empty conditional product is1 and loss sum0; the next-token distribution still exists', 'All three next-token class probabilities must equal1'] : [
        'Add target probabilities and multiply NLLs, because both are sequence totals',
        `likelihood=${first!.outputs.likelihood}, conditionalNLL=${first!.outputs.conditionalNLL}: multiply conditional probabilities and add the corresponding NLLs`,
        'Insert a probability for x0 as though the model had a beginning-of-sequence input',
      ], answer: 1,
      explanation: empty
        ? 'A conditional continuation given x0 contains no factors at T1. The multiplicative identity is1 and additive identity0. Neither is a measured prediction score. The actual three-class next distribution still comes from x0, E, U and bias. Set T3 to obtain two observed target factors, without inventing a probability for the given first token.'
        : `The saved transition starts with likelihood ${first!.inputs.previousLikelihood} and multiplies by ${first!.inputs.probability}, giving ${first!.outputs.likelihood}. The saved NLL sum ${first!.inputs.previousNLL} increases by ${first!.inputs.nll} to ${first!.outputs.conditionalNLL}. At reset each observed transition has probability1/(exp(1)+2), so the two-factor continuation is1/(exp(1)+2)^2 and conditional NLL is2*ln(exp(1)+2). All factors condition on an observed current token; x0 is given.` },
    { id: 'future-target-edit', prompt: 'Set T=3 and hold all parameters fixed. If only x2 changes between a and b, which earlier values are guaranteed unchanged?',
      options: ['Both row0 and row1 logits; row1 target probability/NLL may change because its next observed target is x2', 'Row1 NLL must stay fixed because its logits stay fixed', 'Row1 logits must change because they must know which target is correct'], answer: 0,
      explanation: 'Row0 reads only x0 and row1 only x1, so neither affine sees x2. Row1 scores x2 after computing its distribution; changing the target can select a different saved class probability and NLL. That loss may still coincide for tied classes. Row2 reads the edited current token and can change its own logits. A target affecting earlier logits would leak future information.' },
    { id: 'one-token-counterexample', prompt: 'At T=3, change x0 while keeping x2 and every parameter fixed. What can the final next-token prediction demonstrate about longer context?',
      options: ['Its unchanged final logits prove earlier words never matter in real language', 'Its final logits must change because the whole prefix is displayed', 'Its final logits stay fixed because this model reads only x2; this is a limitation of the toy, not a theorem about language'], answer: 2,
      explanation: 'The last affine gathers E from current token x2, not from x0 or an average of the prefix. Shared parameters do not add a context dependence that the formula lacks. Earlier observed transition losses may change when x0 changes, yet final logits remain fixed. Real language can require long context; extending the architecture is needed to represent that dependence. No parameter learning occurs merely by editing a token.' },
  ];
}
export default function IV40Lab() {
  return <LessonLab id="IV-40" title="Autoregressive Next-Token Prediction" initial={{ ...DEFAULT_IV40 }} controls={iv40Controls} derive={deriveIV40} exercises={exercisesIV40}
    projection={(result, step) => <LanguageView result={result} lesson="IV-40" selectedStep={step} />}>
    <p>Start with observed a,b,a. The authored parameters are E identity2, U rows(1,0,0)/(0,1,0), and zero bias. For current a, feature products give logits(1,0,0); for b they give(0,1,0). Put e=exp(1), Z=e+2: the winning class has probability e/Z and each other class1/Z.</p>
    <p>Observed transitions b|a and a|b each use probability1/Z, giving conditional likelihood1/Z² and NLL2lnZ GIVEN the first a. The final current a predicts next a with e/Z; it has no observed next target. With T1, continuation product1 and loss0 are empty identities, while the next distribution remains real.</p>
    <p>Try editing x2 with T3: earlier logits stay fixed, but row1's selected target loss can change. Then edit x0 while holding x2 fixed: final logits stay fixed because this toy sees one token. Open the E/U/bias groups to edit all thirteen parameters; the model checks every raw slot even when T makes it inactive. This is a small conditional model, not a Transformer or trained text generator.</p>
  </LessonLab>;
}
