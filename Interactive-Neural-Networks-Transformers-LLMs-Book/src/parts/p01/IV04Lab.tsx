import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { TensorView } from './TensorView';
import { DEFAULT_IV04, deriveIV04 } from './model/iv04';

export default function IV04Lab() {
  return <LessonLab id="IV-04" title="A trainable MLP, evaluated without training" initial={{ ...DEFAULT_IV04 }}
    controls={[
      { key: 'x00', label: 'Sample 0 feature 0', min: -100, max: 100 }, { key: 'x01', label: 'Sample 0 feature 1', min: -100, max: 100 },
      { key: 'x10', label: 'Sample 1 feature 0', min: -100, max: 100 }, { key: 'x11', label: 'Sample 1 feature 1', min: -100, max: 100 },
      ...['w11', 'w12', 'w21', 'w22'].map(key => ({ key, label: `Hidden weight ${key}`, min: -100, max: 100 })),
      { key: 'b1', label: 'Hidden unit 0 bias b1', min: -100, max: 100 }, { key: 'b2', label: 'Hidden unit 1 bias b2', min: -100, max: 100 },
      { key: 'v1', label: 'Output weight v1', min: -100, max: 100 }, { key: 'v2', label: 'Output weight v2', min: -100, max: 100 }, { key: 'c', label: 'Output bias c', min: -100, max: 100 },
    ]} derive={deriveIV04}
    projection={(r, step) => <div>
      <p><strong>Forward only: X → hidden affine → Z1 → ReLU → A1 → output affine → prediction.</strong> Selected operation: {step?.label}.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,15rem),1fr))', gap: '1rem' }}>{['X', 'W1_col', 'Z1', 'A1', 'W2_col', 'prediction'].map(id => <TensorView key={id} record={r.tensors.find(t => t.id === id)} />)}</div>
      <details><summary>Inspect explicit transposes and bias broadcasts</summary>{['W1_row', 'hidden_bias', 'hidden_bias_batch', 'W2_row', 'output_bias', 'output_bias_batch'].map(id => <TensorView key={id} record={r.tensors.find(t => t.id === id)} />)}</details>
    </div>}
    exercises={(r, s): Exercise[] => {
      if (r.status !== 'defined') return [];
      const o = r.outputs;
      const z00 = r.tensors.find(t => t.id === 'Z1')!.values[0];
      return [
        { id: 'trainable', prompt: `Current first prediction=${o.prediction0}. What does “trainable” establish here?`, options: ['The editable parameters could be optimized, but this lab only evaluates them', 'These parameters were fitted to a dataset', 'Every edit is an SGD step'], answer: 0, explanation: 'There is no target, loss, backward pass or optimizer in this forward lab. Values are authored toy parameters, even though the architecture can be trained later.' },
        { id: 'hidden', prompt: `Sample 0, hidden unit 0 has preactivation ${String(z00)}. What is its ReLU activation?`, options: [String(o.hidden00 + 1), String(o.hidden00), String(o.hidden00 - 1)], answer: 1, explanation: `Apply ReLU only after the complete weighted sum and bias. The resulting A1[0,0] is ${o.hidden00}; do not clip individual products.` },
        { id: 'output', prompt: `Follow both hidden products for sample 0, then add c=${s.c}. What is its output?`, options: [String(o.prediction0 - 1), String(o.prediction0 + 1), String(o.prediction0)], answer: 2, explanation: `The recorded linear output is ${o.prediction0}. A nonnegative hidden activation can contribute negatively because v2=${s.v2}; there is no output ReLU.` },
        { id: 'shared', prompt: `You currently use w11=${s.w11}. What does editing this shared hidden weight affect?`, options: ['Only sample 0 is ever recomputed', 'Both sample computations use the same new weight', 'The samples are added together before evaluation'], answer: 1, explanation: 'Each sample keeps its own activation row, while parameters are shared. A ReLU can hide a change in one row, so outputs need not change equally.' },
        { id: 'negative-output', prompt: `Current outputs are ${o.prediction0} and ${o.prediction1}. Which statement about their signs is valid?`, options: ['ReLU in the hidden layer forces every final output nonnegative', 'Linear output weights and bias can produce negative predictions', 'Negative output means the first layer was illegally shaped'], answer: 1, explanation: `Only hidden values are rectified. Output weights v1=${s.v1}, v2=${s.v2} and c=${s.c} can make a signed weighted sum.` },
      ];
    }}><p>Change one input, then a shared weight. Follow each feature product separately. The two bias controls b1,b2 both belong to hidden units; c alone is the output bias.</p></LessonLab>;
}
