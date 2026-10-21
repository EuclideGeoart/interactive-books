import LessonLab, { type Exercise } from '../../ui/LessonLab';
import LayerView from './LayerView';
import { DEFAULT_IV09, deriveIV09 } from './model/iv09';

export default function IV09Lab() {
  return <LessonLab id="IV-09" title="One shared loss, two hidden neurons" initial={{ ...DEFAULT_IV09 }}
    controls={[
      { key: 'x0', label: 'Input coordinate x0' }, { key: 'x1', label: 'Input coordinate x1' },
      { key: 'w00', label: 'Hidden weight w00 (neuron 0, input 0)' }, { key: 'w01', label: 'Hidden weight w01 (neuron 0, input 1)' },
      { key: 'w10', label: 'Hidden weight w10 (neuron 1, input 0)' }, { key: 'w11', label: 'Hidden weight w11 (neuron 1, input 1)' },
      { key: 'b0', label: 'Hidden bias b0' }, { key: 'b1', label: 'Hidden bias b1' },
      { key: 'v0', label: 'Readout weight v0' }, { key: 'v1', label: 'Readout weight v1' },
      { key: 'c', label: 'Readout bias c' }, { key: 'y', label: 'Scalar target y' },
    ].map(control => ({ ...control, min: -20, max: 20 }))} derive={deriveIV09}
    projection={(result) => <>
      <div class="operation-flow" aria-label="Completed forward and reverse paths"><div><h3>Forward path</h3><p>x → W dot products + b → z=[{result.outputs.z0}, {result.outputs.z1}] → ReLU → a=[{result.outputs.a0}, {result.outputs.a1}] → v dot product + c → prediction={result.outputs.prediction} → half-square loss={result.outputs.loss}</p></div><div><h3>Reverse path</h3><p>error={result.outputs.error} → readout transpose → dA=[{result.outputs.dA0}, {result.outputs.dA1}] → slopes=[{result.outputs.slope0}, {result.outputs.slope1}] → dZ=[{result.outputs.dZ0}, {result.outputs.dZ1}] → outer-product dW and accumulated dX</p></div></div>
      <LayerView result={result} label="Hidden-layer shapes and completed gradients" ids={['W', 'WTranspose', 'dV', 'dZ', 'dW', 'dXContributions', 'dX', 'outputJacobian']} />
    </>}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'meaning', prompt: 'What does dW[hidden,input] describe?', options: ['The new weight after an optimizer step', 'The current loss sensitivity to that weight', 'The input sent to the next layer'], answer: 1, explanation: 'dW is a derivative at the displayed starting inputs. It has the same hidden-by-input axes as W; no parameter update occurs in this lesson.' },
        { id: 'outer', prompt: `Currently dZ0=${o.dZ0}, x1=${o.x1}. What is dW01?`, options: [String(o.dW01), String(o.dW01 + 1), String(o.dW01 - 1)], answer: 0, explanation: `The outer-product cell is dZ0*x1=${o.dW01}. Keep hidden neuron 0 as the row and input 1 as the column. No sum or transpose is needed for this cell.` },
        { id: 'accumulate', prompt: `Input 1 receives ${o.dX1From0} from neuron 0 and ${o.dX1From1} from neuron 1. What is dX1?`, options: [String(o.dX1 + 1), String(o.dX1 - 1), String(o.dX1)], answer: 2, explanation: `Add both paths: ${o.dX1From0}+(${o.dX1From1})=${o.dX1}. W transpose selects the input's column from the original W; keeping only one neuron loses a dependency.` },
        { id: 'inactive', prompt: 'Reset, then change only b1 to 0.5. Which result follows?', options: ['All gradients vanish because one neuron is inactive', 'Loss=1/128; hidden row 1 of dW vanishes, while dC=1/8', 'The prediction stays 5/8'], answer: 1, explanation: 'z1=-3/2 gives a1=0 and slope1=0. Prediction becomes 9/8, error=1/8 and loss=1/128. Hidden neuron 0 and the readout bias still have active loss paths.' },
        { id: 'kink', prompt: 'If a hidden preactivation is exactly zero, what does the recorded slope 0 mean?', options: ['ReLU is differentiable with derivative zero there', 'Every nearby finite difference must equal zero', 'The program selects backward value zero at a point with no unique ReLU derivative'], answer: 2, explanation: 'ReLU has left slope 0 and right slope 1. The selected zero convention makes the program reproducible; it does not turn the kink into a differentiable point. Gradient checks must exclude zero and crossings.' },
      ];
    }}><p>Try b1=0.5 after reset to silence neuron 1. Then try b1=2 for its exact-zero preactivation. All twelve scalar fields are editable; dimensions stay fixed at two inputs and two hidden neurons. No optimizer changes the parameters.</p></LessonLab>;
}
