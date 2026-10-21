import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import LayerView from './LayerView';
import { DEFAULT_IV10, deriveIV10 } from './model/iv10';

const controls: NumericControl[] = [
  { key: 'x00', label: 'Sample 0 input 0 (x00)' }, { key: 'x01', label: 'Sample 0 input 1 (x01)' },
  { key: 'x10', label: 'Sample 1 input 0 (x10)' }, { key: 'x11', label: 'Sample 1 input 1 (x11)' },
  { key: 'w00', label: 'Weight output 0 input 0 (w00)' }, { key: 'w01', label: 'Weight output 0 input 1 (w01)' },
  { key: 'w10', label: 'Weight output 1 input 0 (w10)' }, { key: 'w11', label: 'Weight output 1 input 1 (w11)' },
  { key: 'b0', label: 'Output bias b0' }, { key: 'b1', label: 'Output bias b1' },
  { key: 'y00', label: 'Sample 0 target output 0 (y00)' }, { key: 'y01', label: 'Sample 0 target output 1 (y01)' },
  { key: 'y10', label: 'Sample 1 target output 0 (y10)' }, { key: 'y11', label: 'Sample 1 target output 1 (y11)' },
  { key: 'g0', label: 'Independent VJP row seed g0' }, { key: 'g1', label: 'Independent VJP row seed g1' },
  { key: 'v0', label: 'Independent JVP column direction v0' }, { key: 'v1', label: 'Independent JVP column direction v1' },
].map(control => ({ ...control, min: -20, max: 20 }));
controls.unshift({ key: 'reduction', label: 'Batch objective reduction', min: 0, max: 1, choices: [{ value: 0, label: 'Sum of sample losses' }, { value: 1, label: 'Mean over two samples' }] });

export default function IV10Lab() {
  return <LessonLab id="IV-10" title="Separate forward directions, reverse seeds, and sample means" initial={{ ...DEFAULT_IV10 }} controls={controls} derive={deriveIV10}
    projection={(result) => <>
      <p>Completed general VJP gJ=[{result.outputs.vjp0}, {result.outputs.vjp1}], shape [1,2] with input columns. Completed general JVP Jv=[{result.outputs.jvp0}, {result.outputs.jvp1}]ᵀ, shape [2,1] with output rows. These independent demos do not seed the batch loss. Its raw seeds are E, and its reduction factor is {result.outputs.reductionFactor}.</p>
      <LayerView result={result} label="Batch predictions, raw sample gradients, and reduced gradients" ids={['W', 'WRow', 'broadcastBias', 'P', 'E', 'sampleLosses', 'perSampleDW', 'sumDW', 'dW', 'dB', 'dX', 'g', 'vjp', 'vjpColumn', 'v', 'jvp']} />
    </>}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'orientation', prompt: 'For J:[output,input] and an output seed row g:[1,2], which product returns input sensitivities?', options: ['Jg, treating g as a column without changing its meaning', 'gJ, a VJP row [1,2]', 'Jv, where v is an input direction'], answer: 1, explanation: 'gJ contracts the output axis and leaves input columns. Jv instead contracts the input axis and returns output rows. A column gradient is the explicit transpose of gJ.' },
        { id: 'sample', prompt: `Sample 0, output 1 error=${o.e01}; its input 0=${o.x00}. What is raw sampleDW010?`, options: [String(o.sampleDW010 - 1), String(o.sampleDW010), String(o.sampleDW010 + 1)], answer: 1, explanation: `The raw sample outer product is E[0,1]*X[0,0]=${o.sampleDW010}. It precedes sample reduction and keeps [sample,output,input] axes.` },
        { id: 'reduce', prompt: `Weight [0,1] receives raw sample gradients ${o.sampleDW001} and ${o.sampleDW101}. With factor ${o.reductionFactor}, what is dW01?`, options: [String(o.dW01 + 1), String(o.dW01 - 1), String(o.dW01)], answer: 2, explanation: `Sum first to ${o.sumDW01}, then multiply once by ${o.reductionFactor}, giving ${o.dW01}. There is no extra division by the two output features.` },
        { id: 'mean', prompt: 'Reset to sample mean, then select sum. What changes?', options: ['Loss and every objective gradient double; predictions and raw per-sample gradients stay fixed', 'Predictions double because the batch is larger', 'Only loss changes; gradients keep the sample-mean scale'], answer: 0, explanation: 'The objective changes from (loss0+loss1)/2 to loss0+loss1. Differentiation carries that same factor to dW, dB and dX. The forward map and illustrative gJ/Jv do not depend on reduction.' },
        { id: 'seed', prompt: 'Set both independent VJP seeds g0,g1 to zero. Must the batch gradient dW vanish?', options: ['Yes, because g always equals the loss seed', 'No: general gJ becomes zero, while batch gradients still use their own errors E', 'No: gJ becomes Jv instead'], answer: 1, explanation: 'The general row seed illustrates a different scalar output combination. Batch loss derivatives are seeded by residual rows E and then the reduction factor. Changing g does not change predictions, errors, loss or objective gradients.' },
      ];
    }}><p>All nineteen fields are editable, with a named selector for reduction. Compare perSampleDW before and after switching sum/mean; then change g or v and inspect the separate VJP/JVP tables. Fixed dimensions prevent accidental sample/feature broadcasting.</p></LessonLab>;
}
