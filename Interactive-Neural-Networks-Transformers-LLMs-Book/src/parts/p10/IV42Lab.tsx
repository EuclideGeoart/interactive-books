import LessonLab, { type Exercise } from '../../ui/LessonLab';
import type { NumericalResult } from '../../platform/numerics';
import LanguageView from './LanguageView';
import { iv42Controls } from './controls';
import { DEFAULT_IV42, deriveIV42 } from './model/iv42';

export function exercisesIV42(result: NumericalResult): Exercise[] {
  if (result.status !== 'defined') return [];
  const loss = result.steps.find(step => step.id === 'row_0_target')!;
  const gradient = result.steps.find(step => step.id === 'gradient_0_0')!;
  const masked = gradient.inputs.weight === 0;
  return [
    { id: 'nll-and-perplexity-units', prompt: 'What do negative log likelihood (NLL) and perplexity measure in this lab?',
      options: ['NLL is a count of correct argmax predictions; perplexity is that count times the vocabulary size', 'NLL is -ln of the target probability in nats; perplexity is exp of the mean over effective target rows', 'NLL is the largest raw logit; perplexity is an arithmetic mean of inverse probabilities'], answer: 1,
      explanation: 'Natural logarithms measure NLL in nats. A target given more probability has a smaller NLL, even if the argmax is unchanged. The one-hot target has weight1 at its compact class and0 elsewhere, so cross-entropy with that target equals its NLL. Sum weighted NLLs, divide by the effective count, then exponentiate once. Perplexity measures uncertainty per prediction unit; it is not accuracy, and changing tokenizers changes those units.' },
    { id: 'default-factored-loss', prompt: 'At reset each target has the maximum logit1 and the other two logits0. Put S=1+2/exp(1). Which mean NLL and perplexity are correct?',
      options: ['Mean NLL=ln(S), perplexity=S; the stable target gap is0 and each row contributes ln(S)', 'Mean NLL=ln(exp(1)+2), perplexity=exp(1)+2, because the target logit is never subtracted', 'Mean NLL=3ln(S), perplexity=S³, because three rows require the summed loss as the mean'], answer: 0,
      explanation: 'Subtract maximum1 to obtain shifted logits0,-1,-1 in target-first order. Their terms are1,exp(-1),exp(-1), so denominator S=1+2/exp(1). Factored NLL=(1-1)+ln(S)=ln(S). Three included rows give sum3ln(S), count3, meanln(S), PPLS. LSE=1+ln(S) is saved but the implemented loss avoids subtracting two rounded large values. No displayed rounded probability is fed to a logarithm.' },
    { id: 'live-logit-gradient', prompt: `Current row0/class0: probability=${gradient.inputs.probability}, target class=${gradient.inputs.targetRow}, indicator=${gradient.outputs.indicator}, weight=${gradient.inputs.weight}, effective count=${gradient.inputs.validCount}. ${masked ? 'Why is the saved derivative exactly0?' : 'Which derivative and scaling match the saved mean-loss record?'}`,
      options: masked ? [
        'The masked row has no probability distribution or target loss at all',
        `The actual row NLL is ${loss.outputs.nll}, but factor weight/count=${gradient.outputs.factor} is0, so its saved derivative is ${gradient.outputs.gradient}`,
        'Its derivative is1/count because every stored row must affect the objective',
      ] : [
        'Use probability minus the public target ID, without dividing by the effective count',
        `factor=${gradient.outputs.factor}, difference=${gradient.outputs.difference}, derivative=${gradient.outputs.gradient}: weight/count times (P-oneHot)`,
        'Divide by the fixed physical length3 even when only one mask is active',
      ], answer: 1,
      explanation: `The current saved loss is ${loss.outputs.nll} and weighted contribution ${loss.outputs.contribution}. The derivative of row NLL with respect to class c's logit is P_c-indicator(c=target). For the weighted mean, multiply by numeric weight/effective count, here ${gradient.outputs.factor}. The saved difference ${gradient.outputs.difference} and result ${gradient.outputs.gradient} are actual binary64 values. ${masked ? 'Manual mask0 keeps the row calculation visible but removes every derivative contribution; target P is not fabricated.' : 'This factor changes when effective count changes. With one active target it is1 for that row, not1/3.'} The [3,3] derivative has Row and Class axes; no parameter is updated and this analytic formula is not independent validation.` },
    { id: 'common-shift-transfer', prompt: 'Add the same constant to all three logits within one row, keeping targets and masks fixed and staying in bounds. What should the mathematics predict?',
      options: ['Probability must increase because each raw score increased', 'NLL changes by that constant because LSE changes', 'Probabilities, factored NLL and mean-loss derivatives are unchanged in real arithmetic; floating shifts can round away tiny differences'], answer: 2,
      explanation: 'Adding k changes each exponential by the common factor exp(k), which cancels in normalization. The row maximum also gains k, so z-m and m-z_y are unchanged in exact arithmetic; the derivative depends on the same P and fixed mask/count. LSE itself increases by k. Binary64 addition can erase a small logit difference, so arbitrary floating shifts are not promised bitwise equal. Highest computed logit defines argmax; rounded P values can appear tied even when those logits differ.' },
    { id: 'one-active-target-counterexample', prompt: 'Set every logit to0 and masks to [0,1,0], keeping any allowed targets. Which denominator, loss and perplexity follow?',
      options: ['Count3, mean ln(3)/3, perplexity exp(ln(3)/3), because all three rows were computed', 'Count1, mean ln(3), perplexity3; the excluded rows still have uniform probabilities and exactly zero gradients', 'Count1, mean0, perplexity1, because the target can be chosen arbitrarily'], answer: 1,
      explanation: 'Each computed row has three terms1, denominator3, P=1/3 and NLLln3 regardless of target ID. Only the middle row has weight1, giving lossSumln3 and effective count1. Its mean isln3, PPL3, and its gradient is P-oneHot with no1/3 mean factor. The other rows are computed but contribute zero loss weight and exact zero gradients. Setting the final active mask0 makes the complete objective UNAVAILABLE, not mean0 or PPL1.' },
  ];
}
export default function IV42Lab() {
  return <LessonLab id="IV-42" title="Cross-Entropy, NLL and Perplexity" initial={{ ...DEFAULT_IV42 }} controls={iv42Controls} derive={deriveIV42} exercises={exercisesIV42}
    projection={(result, step) => <LanguageView result={result} lesson="IV-42" selectedStep={step} />}>
    <p>At reset logits favor the matching a,b,EOS target by1. Subtract row maximum1, exponentiate shifted scores0,-1,-1, and sum S=1+2/exp(1). Target NLL is ln(S), mean NLL is ln(S), and perplexity is S. Logarithms use base e, so NLL is measured in nats.</p>
    <p>The analytic mean-loss derivative is (mask/count)*(P-oneHot). With three active default rows, the target derivative is (exp(1)/(exp(1)+2)-1)/3 and each other class derivative1/(3*(exp(1)+2)). These sensitivities describe the current objective; they do not perform an update or independently validate it.</p>
    <p>Set m0=0 to inspect real probabilities/NLL beside exact zero row gradients. Leave only m1=1: the denominator is1. Set all logits to0: every target has NLLln3 and perplexity3 when any mask remains active. With all masks0, the objective is unavailable. Direct logits are bounded to±40 so shifted exponentials and perplexity remain finite; no probability clipping is needed. Use the saved factored NLL, not the log of a displayed rounded probability.</p>
  </LessonLab>;
}
