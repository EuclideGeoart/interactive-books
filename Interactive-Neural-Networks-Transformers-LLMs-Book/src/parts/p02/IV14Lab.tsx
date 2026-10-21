import LessonLab, { type Exercise } from '../../ui/LessonLab';
import LayerView from './LayerView';
import AutogradReport from './AutogradReport';
import { DEFAULT_IV14, deriveIV14 } from './model/iv14';

export default function IV14Lab() {
  return <LessonLab id="IV-14" title="Manual gradients first, optional framework comparison second" initial={{ ...DEFAULT_IV14 }}
    controls={[
      { key: 'x0', label: 'Input coordinate x0' }, { key: 'x1', label: 'Input coordinate x1' },
      { key: 'w00', label: 'Hidden weight w00 (neuron 0, input 0)' }, { key: 'w01', label: 'Hidden weight w01 (neuron 0, input 1)' },
      { key: 'w10', label: 'Hidden weight w10 (neuron 1, input 0)' }, { key: 'w11', label: 'Hidden weight w11 (neuron 1, input 1)' },
      { key: 'b0', label: 'Hidden bias b0' }, { key: 'b1', label: 'Hidden bias b1' },
      { key: 'v0', label: 'Readout weight v0' }, { key: 'v1', label: 'Readout weight v1' },
      { key: 'c', label: 'Readout bias c' }, { key: 'y', label: 'Scalar target y' },
    ].map(control => ({ ...control, min: -20, max: 20 }))} derive={deriveIV14}
    projection={(result, _step, state) => <>
      <p>The complete manual record below reuses unchanged IV-09 mathematics. No imported report changes this graph or its trace.</p>
      <LayerView result={result} label="Manual gradients: same named axes as IV-09" ids={['W', 'z', 'a', 'slopes', 'dV', 'dZ', 'dW', 'dB', 'dX']} />
      <AutogradReport result={result} state={state} />
    </>}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'leaf', prompt: 'What is a leaf gradient in this example?', options: ['A new parameter chosen by an optimizer', 'The loss sensitivity accumulated for an original requires-grad tensor', 'A rounded forward activation'], answer: 1, explanation: 'The fresh x, W, b, v and c tensors are graph leaves. Backward accumulates sensitivities into their .grad fields. It does not update their numerical parameter values.' },
        { id: 'cell', prompt: `Currently dZ0=${o.dZ0} and x1=${o.x1}. Which manual dW01 should an imported report be compared with?`, options: [String(o.dW01), String(o.dW01 + 1), String(o.dW01 - 1)], answer: 0, explanation: `dW01=dZ0*x1=${o.dW01}. An imported number is displayed separately; it is never replaced by this manual answer to create agreement.` },
        { id: 'shape', prompt: 'What is the axis order of the imported W gradient?', options: ['Two samples by two targets', 'Input coordinate by hidden neuron', 'Hidden neuron by input coordinate'], answer: 2, explanation: 'The gradient has W’s original [hidden,input] axes, shape [2,2]. The report must supply two dense rows of two finite numbers. Transposing off-diagonal entries compares different parameters.' },
        { id: 'binding', prompt: 'You import a report and then change only the target y. What should happen?', options: ['Keep the old imported gradients beside the new manual values', 'Hide the comparison and require a report for the new complete inputs', 'Change the report numbers to match the manual values'], answer: 1, explanation: 'The target changes the loss seed and its gradients. Exact binding includes all twelve fields; a report from a previous calculation is cleared, including after Reset. Forward weights alone are not a sufficient identity.' },
        { id: 'authority', prompt: 'A file claims Torch float64 and all residuals are within budget. What follows?', options: ['The displayed numbers agree within this declared budget for these inputs', 'The claimed Torch run is authenticated', 'The graph is differentiable at every possible input'], answer: 0, explanation: 'Imported metadata is editable text. Agreement for a short toy calculation is useful numerical evidence about the displayed values, but cannot prove execution, universal correctness or differentiability at ReLU zero. Independent mathematical reasoning remains necessary.' },
      ];
    }}><p>Reset, then try b1=0.5 to block hidden neuron 1, or b1=2 to reach its ReLU kink. The full manual lesson and all five exercises work without Torch or a report.</p></LessonLab>;
}
