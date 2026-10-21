import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { TensorView } from './TensorView';
import { DEFAULT_IV05, deriveIV05 } from './model/iv05';

export default function IV05Lab() {
  return <LessonLab id="IV-05" title="Choose the task, then the sample reduction" initial={{ ...DEFAULT_IV05 }}
    controls={[
      { key: 'mode', label: 'Loss family', min: 0, max: 2, choices: [{ value: 0, label: 'Half-squared error' }, { value: 1, label: 'Binary cross-entropy from logits' }, { value: 2, label: 'Multiclass NLL' }] },
      { key: 'reduction', label: 'Sample reduction', min: 0, max: 1, choices: [{ value: 0, label: 'Mean over samples' }, { value: 1, label: 'Sum over samples' }] },
      ...[{ key: 'p0', label: 'Squared prediction p0' }, { key: 'p1', label: 'Squared prediction p1' }, { key: 'y0', label: 'Real target or binary label y0' }, { key: 'y1', label: 'Real target or binary label y1' }].map(c => ({ ...c, min: -100, max: 100 })),
      ...[{ key: 'z0', label: 'Binary logit z0' }, { key: 'z1', label: 'Binary logit z1' }, { key: 'a0', label: 'Multiclass logit a0' }, { key: 'a1', label: 'Multiclass logit a1' }, { key: 'a2', label: 'Multiclass logit a2' }].map(c => ({ ...c, min: -1000, max: 1000 })),
      ...[{ key: 'class0', label: 'Sample 0 target class' }, { key: 'class1', label: 'Sample 1 target class' }].map(c => ({ ...c, min: 0, max: 2, choices: [{ value: 0, label: 'Class 0' }, { value: 1, label: 'Class 1' }, { value: 2, label: 'Class 2' }] })),
    ]} derive={deriveIV05}
    projection={(r, step, s) => <div>
      <p><strong>{['Real prediction versus real target', 'Binary logit versus exact binary label', 'Three logits versus an integer class ID'][s.mode]}</strong>. Only the active family's score/target controls enter its loss. All fields still require valid finite values.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,15rem),1fr))', gap: '1rem' }}>{['scores', 'targets', 'sample_losses', ...(s.mode === 2 ? ['probabilities'] : [])].map(id => <TensorView key={id} record={r.tensors.find(t => t.id === id)} />)}</div>
      <p>Sum={r.outputs.sumLoss}; mean={r.outputs.meanLoss}; selected objective={r.outputs.objective}. Selected operation: {step?.label}. No feature or class averaging is hidden.</p>
    </div>}
    exercises={(r, s): Exercise[] => {
      if (r.status !== 'defined') return [];
      const o = r.outputs;
      const targetMeaning = s.mode === 0 ? 'A real desired output' : s.mode === 1 ? 'A binary outcome, exactly 0 or 1' : 'An integer index selecting one of three classes';
      return [
        { id: 'target', prompt: `For current loss family ${s.mode}, what does its target mean?`, options: [targetMeaning, 'A learning rate that updates the logits', 'An arbitrary output feature count'], answer: 0, explanation: 'A target is task-specific: real number for squared error, binary label for BCE, class index for multiclass NLL. These meanings cannot be silently interchanged.' },
        { id: 'sample-loss', prompt: `Use the selected family's sample 0 trace. Which is its loss before reduction?`, options: [String(o.sampleLoss0 + 1), String(o.sampleLoss0), String(o.sampleLoss0 - 1)], answer: 1, explanation: `The computed sample loss is ${o.sampleLoss0}. The second sample contributes separately as ${o.sampleLoss1}; reduction comes afterward.` },
        { id: 'reduction', prompt: `The two sample losses sum to ${o.sumLoss}. What is their sample mean?`, options: [String(o.meanLoss - 1), String(o.meanLoss + 1), String(o.meanLoss)], answer: 2, explanation: `Divide the sum by the number of samples, two, to obtain ${o.meanLoss}. Three multiclass logits would not introduce another division by three.` },
        { id: 'switch', prompt: `Current mean=${o.meanLoss} and sum=${o.sumLoss}. What changes when only Sample reduction is switched?`, options: ['The underlying targets are retrained', 'Only the selected objective; sample losses remain unchanged', 'The class IDs are renumbered'], answer: 1, explanation: 'Reduction chooses how already-computed sample losses combine. It changes objective scale, not the prediction, logits, labels or each sample loss.' },
        { id: 'stability', prompt: `Current objective=${o.objective}. At extreme multiclass logits, why compute NLL from logsumexp-targetLogit?`, options: ['It guarantees all stored probabilities stay positive', 'A stored probability can underflow to zero although the logit-based loss is finite', 'It replaces every large loss with zero'], answer: 1, explanation: 'Try multiclass with a0=-1000,a1=1000,a2=0 and class0=0. The target probability may underflow; its logit-based NLL is still finite. This is numerical stability, not a training claim.' },
      ];
    }}><p>Start with the two exact fractional squared losses. Then compare zero binary logits and zero multiclass logits. For multiclass, the second row reverses a0,a1,a2; it is not an independently editable third dataset.</p></LessonLab>;
}
