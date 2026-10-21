import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { DEFAULT_IV03, deriveIV03 } from './model/iv03';

export default function IV03Lab() {
  return <LessonLab id="IV-03" title="One input, three activations and their slopes" initial={{ ...DEFAULT_IV03 }}
    controls={[{ key: 'z', label: 'Preactivation z', min: -40, max: 40 }]} derive={deriveIV03}
    projection={(r, step, s) => <div><p>Current z={s.z}. Selected operation: {step?.label}.</p>
      <div class="table-scroll" tabIndex={0} role="region" aria-label="Activation values and local slopes"><table><thead><tr><th scope="col">Activation</th><th scope="col">Output</th><th scope="col">Stored-number slope</th></tr></thead><tbody>
        <tr><th scope="row">ReLU</th><td>{r.outputs.relu}</td><td>{r.outputs.reluSlope}{s.z === 0 && ' (chosen subgradient; true derivative undefined)'}</td></tr>
        <tr><th scope="row">Sigmoid</th><td>{r.outputs.sigmoid}</td><td>{r.outputs.sigmoidSlope}</td></tr>
        <tr><th scope="row">Tanh</th><td>{r.outputs.tanh}</td><td>{r.outputs.tanhSlope}</td></tr>
      </tbody></table></div><p>A finite-tail computed zero for sigmoid/tanh can reflect rounding. Their true analytic slopes remain positive for every finite z.</p></div>}
    exercises={(r, s): Exercise[] => {
      if (r.status !== 'defined') return [];
      const o = r.outputs;
      return [
        { id: 'meaning', prompt: `At z=${s.z}, sigmoid's computed slope is ${o.sigmoidSlope}. What does a local slope describe?`, options: ['The nearby output change per unit input change', 'The total number of network layers', 'The target probability'], answer: 0, explanation: 'A local derivative describes nearby change. It is not a finite-step guarantee or an output value.' },
        { id: 'relu-value', prompt: `At your current z=${s.z}, which is ReLU(z)?`, options: [String(o.relu + 1), String(o.relu), String(o.relu - 1)], answer: 1, explanation: `Keep a positive z, otherwise return zero. The recorded result is ${o.relu}; this rule is separate from its backward derivative convention.` },
        { id: 'sigmoid-slope', prompt: `The sigmoid value is ${o.sigmoid}. Which computed slope matches s*(1-s)?`, options: [String(o.sigmoidSlope - 1), String(o.sigmoidSlope + 1), String(o.sigmoidSlope)], answer: 2, explanation: `Using the stored sigmoid value gives ${o.sigmoidSlope}. At the origin this is one quarter; tanh's origin slope is one.` },
        { id: 'saturation', prompt: `Your tanh value is ${o.tanh}. What should you expect when moving z far into a tail?`, options: ['The output grows without bound', 'The output approaches an endpoint and the local slope shrinks', 'Tanh becomes a parameter update'], answer: 1, explanation: 'Tanh approaches ±1. A stored endpoint and zero computed slope at a finite input can be rounding, not an exactly flat analytic function.' },
        { id: 'kink', prompt: `Current ReLU slope selection=${o.reluSlope}. What can a central difference across z=0 establish?`, options: ['The unique ReLU derivative is one half', 'Nothing about a unique derivative there: the two one-sided slopes disagree', 'The selected convention must be one'], answer: 1, explanation: 'ReLU has slopes zero on the left and one on the right. Selecting backward zero at the kink is a declared convention; averaging across it does not make it differentiable.' },
      ];
    }}><p>Try z=-2, z=0 and z=2, then the finite tails ±40. Inspect the stable sigmoid exponential operands in the trace. All three functions share the same editable preactivation.</p></LessonLab>;
}
