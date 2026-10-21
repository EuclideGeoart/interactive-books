import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { TensorView } from './TensorView';
import { DEFAULT_IV02, deriveIV02 } from './model/iv02';

export default function IV02Lab() {
  return <LessonLab id="IV-02" title="Make a legal batch multiplication" initial={{ ...DEFAULT_IV02 }}
    controls={[
      ...[{ key: 'B', label: 'Sample count B' }, { key: 'D', label: 'Input feature count D' }, { key: 'H', label: 'Output feature count H' }, { key: 'Win', label: 'Weight input width Win' }, { key: 'biasRows', label: 'Bias row count' }].map(c => ({ ...c, min: 1, max: 2, choices: [{ value: 1, label: '1' }, { value: 2, label: '2' }] })),
      { key: 'x00', label: 'First input x00', min: -100, max: 100 }, { key: 'w00', label: 'First weight w00', min: -100, max: 100 }, { key: 'bias0', label: 'First output bias', min: -100, max: 100 },
    ]} derive={deriveIV02}
    projection={(r, step) => <div><p><strong>X → explicit weight transpose → dot products → explicit bias broadcast → Z.</strong> Selected operation: {step?.label}.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,15rem),1fr))', gap: '1rem' }}>{['X', 'W_col', 'W_row', 'b', 'bias_batch', 'Z'].map(id => <TensorView key={id} record={r.tensors.find(t => t.id === id)} />)}</div>
    </div>}
    exercises={(r, s): Exercise[] => {
      if (r.status !== 'defined') return [];
      return [
        { id: 'sample-axis', prompt: `X currently has shape [${s.B},${s.D}]. What does its first axis count?`, options: ['Neuron parameters', 'Samples', 'Classes'], answer: 1, explanation: `There are ${s.B} sample rows and ${s.D} input features per row. A row batch is an explicit reorientation of column samples.` },
        { id: 'output-shape', prompt: `X:[${s.B},${s.D}], W_row:[${s.Win},${s.H}]. What is Z's shape?`, options: [`[${s.B},${s.H}]`, `[${s.D},${s.B}] with features as rows`, 'A scalar regardless of dimensions'], answer: 0, explanation: `Contract the matching input axes D=Win=${s.D}. The surviving axes are sample=${s.B} and output_feature=${s.H}.` },
        { id: 'first-output', prompt: `Follow the first dot product and bias in the trace. What is Z[0,0]?`, options: [String(r.outputs.z00 + 1), String(r.outputs.z00 - 1), String(r.outputs.z00)], answer: 2, explanation: `The ordered feature products sum before adding bias0=${s.bias0}. The recorded first result is ${r.outputs.z00}; the bias is added once, not once per feature.` },
        { id: 'transpose', prompt: `W_col:[${s.H},${s.Win}] becomes W_row:[${s.Win},${s.H}]. What changed?`, options: ['Its numerical parameter values were trained', 'Its orientation was explicitly transposed', 'Its output width was silently padded'], answer: 1, explanation: 'W_row[d,h]=W_col[h,d]. Even when both dimensions are equal, nonsymmetric entries move to different storage positions.' },
        { id: 'illegal', prompt: `Current D=Win=${s.D}. Why should selecting a different Win alone make the calculation unavailable?`, options: ['Matching numbers of samples is required instead', 'The input feature contraction would no longer match', 'The program should silently delete input features'], answer: 1, explanation: 'The input and weight feature axes must match before multiplication. Change D as well to form a legal new slice; biasRows must independently equal H.' },
      ];
    }}><p>Dimensions choose leading slices of the displayed authored arrays. Try changing Win alone, then repair D. A bias with the wrong number of output entries is also rejected.</p></LessonLab>;
}
