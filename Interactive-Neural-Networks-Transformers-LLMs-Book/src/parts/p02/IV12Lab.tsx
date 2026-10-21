import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import OptimizerView from './OptimizerView';
import { DEFAULT_IV12, deriveIV12 } from './model/iv12';

const controls: NumericControl[] = [
  { key: 'w', label: 'Starting parameter w', min: -10, max: 10 },
  { key: 'eta', label: 'Learning rate eta', min: 0, max: 2 },
  { key: 'batchSize', label: 'Batch size', min: 1, max: 2, choices: [{ value: 1, label: 'One sample: deterministic SGD path' }, { value: 2, label: 'Both samples: full-batch descent' }] },
  { key: 'order', label: 'Single-sample order', min: 0, max: 1, choices: [{ value: 0, label: 'Sample 0 then sample 1 (repeat)' }, { value: 1, label: 'Sample 1 then sample 0 (repeat)' }] },
  { key: 'steps', label: 'Number of updates', min: 1, max: 8, step: 1 },
];

export default function IV12Lab() {
  return <LessonLab id="IV-12" title="Follow real parameter moves on two disclosed examples" initial={{ ...DEFAULT_IV12 }} controls={controls} derive={deriveIV12}
    projection={(result, step) => <OptimizerView result={result} step={step} kind="dataset" />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const first = result.steps.find(step => step.id === 'update_1')!.outputs;
      return [
        { id: 'batch', prompt: 'For this two-example dataset, which batch sizes define distinct choices?', options: ['Only two; one-sample training is impossible', 'One sample or both samples; there is no intermediate integer size', 'One, two, and a third intermediate size'], answer: 1, explanation: 'A batch contains a whole number of examples. With two examples, size two uses the entire dataset and size one uses a single example. We call the deterministic cyclic size-one path SGD-style and disclose that no random draw occurs.' },
        { id: 'gradient', prompt: `For update 1, the selected gradient sum is ${first.batchGradientSum} and divisor is ${first.divisor}. What is the update gradient?`, options: [String(first.gradient), String(first.gradient + 1), String(first.gradient - 1)], answer: 0, explanation: `Divide the raw selected sum once: ${first.batchGradientSum}/${first.divisor}=${first.gradient}. Each sample gradient already includes the derivative of its own half-square; it has not already been averaged over samples.` },
        { id: 'move', prompt: `Update 1 starts at w=${first.currentW} and subtracts delta=${first.delta}. What is next w?`, options: [String(first.nextW + 1), String(first.nextW - 1), String(first.nextW)], answer: 2, explanation: `Subtract the signed amount eta*g once: nextW=${first.currentW}−(${first.delta})=${first.nextW}. Full loss afterward is recomputed using both examples, giving ${first.fullLossAfter}; batchLoss=${first.batchLoss} describes the selected batch before the move.` },
        { id: 'order', prompt: 'Reset, select one-sample batches, and reverse the sample order. What should you expect?', options: ['A potentially different path, because each next gradient uses the newly updated w', 'The same path, since each sample appears eventually', 'A random shuffle on every edit'], answer: 0, explanation: 'Sample gradients depend on current w. In the default forward order, sample 0 moves w from 0 to 1/4 and sample 1 returns it to 0. In reverse order, sample 1 initially has zero gradient and leaves w=0; sample 0 then moves to 1/4. Order is explicit and deterministic.' },
        { id: 'overshoot', prompt: 'Reset, keep both samples, set eta=1 and inspect update 1. Must full loss decrease?', options: ['Yes, every negative-gradient step decreases the objective', 'No: w becomes 1/2 and F becomes 5/16, above its starting 1/4', 'No, because the minimum possible full loss is zero'], answer: 1, explanation: 'The gradient at zero is −1/2, so eta=1 moves w to 1/2 and overshoots the minimum w=1/5. Its loss 5/16 exceeds 1/4. The inconsistent targets leave a nonzero minimum F(1/5)=1/5.' },
      ];
    }}><p>Rows of the fixed authored dataset are (x,y)=(1,1),(2,0). Starting controls recompute a new path; seeking shows its current saved w. The order selector affects size-one batches only. Full-batch loss and selected batch loss have separate labels. Finite updated weights can leave the starting editor bounds.</p></LessonLab>;
}
