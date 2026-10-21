import LessonLab, { type Exercise } from '../../ui/LessonLab';
import type { NumericalResult } from '../../platform/numerics';
import LanguageView from './LanguageView';
import { iv41Controls } from './controls';
import { DEFAULT_IV41, deriveIV41 } from './model/iv41';

export function exercisesIV41(result: NumericalResult): Exercise[] {
  if (result.status !== 'defined') return [];
  const first = result.steps.find(step => step.id === 'row_0_target')!;
  const masked = first.inputs.weight === 0;
  const computed = result.tensors.find(record => record.id === 'ComputedPositions')!;
  return [
    { id: 'teacher-input-not-argmax', prompt: 'At reset a,b,EOS,PAD, row0 predicts a. Which input is used for row1 under teacher forcing?',
      options: ['Predicted a, because a previous argmax always becomes the next input', 'Observed b from physical slot s1, even though the preceding prediction was a', 'EOS, because predicting a token consumes both the current and next slots'], answer: 1,
      explanation: 'Teacher forcing uses the actual observed sequence. Physical row0 reads s0=a and targets s1=b; row1 reads s1=b and targets s2=EOS. The row0 argmax is displayed but never copied into storage or fed into the next affine. Feeding the previous prediction would be an inference procedure with a different input path. This lesson computes an objective without generation or parameter updates.' },
    { id: 'shifted-default-rows', prompt: 'For physical slots [a,b,EOS,PAD] and requested masks [1,1,1], which alignment and denominator are correct?',
      options: ['Three scored rows a→b, b→EOS, EOS→PAD; count3 because every requested mask is1', 'Only a→b is scored; EOS is a stop symbol so b→EOS cannot be a target', 'a→b and b→EOS are computed and counted; EOS→PAD is uncomputed, so count2'], answer: 2,
      explanation: 'Targets are shifted one slot ahead of inputs. EOS is prediction class2 and has a real probability and NLL as a target from b. PAD768 is not a fourth prediction class, so the EOS→PAD physical row has computed0, effectiveMask0 and targetRow=-1. It has no numeric NLL row. Default nonPAD target probabilities are each1/(exp(1)+2); sum2ln(exp(1)+2), count2 and PPL exp(1)+2.' },
    { id: 'live-manual-mask', prompt: `Current physical row0 targets public ID${first.inputs.targetID} with probability=${first.inputs.probability}, NLL=${first.outputs.nll}, weight=${first.inputs.weight}, contribution=${first.outputs.contribution}. ${masked ? 'Why is this still a computed row?' : `What enters the current weighted objective with validCount=${result.outputs.validCount}?`}`,
      options: masked ? [
        'Mask0 turns its target into PAD, so the saved probability and NLL must be fictitious zeros',
        `Its nonPAD target still has the actual NLL ${first.outputs.nll}; manual weight0 gives contribution ${first.outputs.contribution} and no count increment`,
        'It must still increment count because a probability was computed',
      ] : [
        'The loss is divided by all three physical rows, regardless of the effective masks',
        `Its actual contribution ${first.outputs.contribution} enters the sum and its weight1 enters the count; the current mean is ${result.outputs.meanNLL}`,
        'A probability is a correct-class prediction count, so add the argmax ID to the loss',
      ], answer: 1,
      explanation: `The compact computed positions are [${computed.values.join(',')}]. Row0 is nonPAD for every defined storage prefix, so it has actual logits/P/NLL even when manually masked. ${masked ? 'Weight0 excludes this real loss from both numerator and denominator; it does not erase its computed values.' : 'Weight1 includes this loss in both the sum and count. Setting its mask0 removes both contributions and may make the whole objective unavailable if no other active target remains.'} PAD differs: it never gets a class gather or NLL at all. Inspect the physical-to-computed map instead of indexing compact loss rows by physical position.` },
    { id: 'storage-topology-error', prompt: 'Which four-slot edit must be rejected before numerical computation, and why?',
      options: ['[a,b,PAD,PAD], because every sequence must contain EOS', '[a,b,a,EOS], because EOS can never be a prediction target', '[a,EOS,b,PAD], because content b occurs after EOS instead of EOS being the last nonPAD token'], answer: 2,
      explanation: 'EOS is optional but may occur at most once and only as the last nonPAD token. PAD must be a contiguous tail and the first slot must be a/b. Thus [a,b,PAD,PAD] is structurally valid with one computed target, and [a,b,a,EOS] is valid with three. [a,PAD,b,PAD] would also be rejected because content follows PAD. The model does not silently trim or reorder invalid storage.' },
    { id: 'all-ignored-counterexample', prompt: 'At reset keep the slots unchanged, set m0=m1=0 and leave m2=1. What is the complete objective?',
      options: ['UNAVAILABLE: rows0/1 have real but excluded losses, and row2 targets PAD, so effective count is0', 'Mean NLL0 and perplexity1, because an empty objective is a perfect prediction', 'The PAD row rescues count1 because its requested mask remains1'], answer: 0,
      explanation: 'The effective masks become[0,0,0]. Requested m2=1 cannot create a PAD probability or loss. Dividing by zero would not define a mean, so the entire result reports UNAVAILABLE with an honest no-valid-target reason and no fabricated tensors. This differs from IV40 T1, whose explicitly defined empty continuation product is1; an average over no valid training targets has no value.' },
  ];
}
export default function IV41Lab() {
  return <LessonLab id="IV-41" title="Teacher Forcing and Shifted Targets" initial={{ ...DEFAULT_IV41 }} controls={iv41Controls} derive={deriveIV41} exercises={exercisesIV41}
    projection={(result, step) => <LanguageView result={result} lesson="IV-41" selectedStep={step} />}>
    <p>Reset shows four physical slots a,b,EOS,PAD. Shift the targets one slot left relative to their inputs: a→b, b→EOS, EOS→PAD. Only the first two rows have real prediction targets. EOS is a class to predict; PAD is storage that does not enter the model's class or embedding table.</p>
    <p>With E identity2 and U rows(1,0,0)/(0,1,0), each active default target has probability1/Z and NLLlnZ, where Z=exp(1)+2. Sum2lnZ divided by count2 gives meanlnZ and perplexityZ. Row0 predicts a, yet row1 reads observed b: this is the teacher-forcing distinction.</p>
    <p>Set m0=0 to retain row0's actual NLL but exclude its numerator and count contribution. Set m1=0 too to see the honest unavailable objective; m2 cannot activate a PAD target. Reset, then try s2=a: row1's target becomes a while row2 still targets PAD, so there are still two computed rows and earlier causal logits stay fixed. Then set s3=b to create the third computed row a→b. Try s2=EOS and s3=a to see the invalid content-after-EOS reason. There is no silent trim, previous-prediction feedback or parameter update.</p>
  </LessonLab>;
}
