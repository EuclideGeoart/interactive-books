import LessonLab, { type Exercise } from '../../ui/LessonLab';
import DagView from './DagView';
import { DEFAULT_IV06, deriveIV06 } from './model/iv06';

export default function IV06Lab() {
  return <LessonLab id="IV-06" title="Follow values, then inspect one edge" initial={{ ...DEFAULT_IV06 }}
    controls={[{ key: 'x', label: 'Input x' }, { key: 'w', label: 'Weight w' }, { key: 'b', label: 'Bias b' }, { key: 'y', label: 'Target y' }].map(control => ({ ...control, min: -100, max: 100 }))}
    derive={deriveIV06} projection={(result, step) => <DagView result={result} step={step} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'shared', prompt: `The stored q currently equals ${o.q}. How does s=q*q use it?`, options: ['One stored q is read by two distinct operand slots', 'Two independent adjustable q parameters are created', 'Only one operand slot depends on q'], answer: 0, explanation: 's_left and s_right read the same value. Each slot has its own local derivative; q is calculated only once.' },
        { id: 'product', prompt: `Using current w=${o.w} and x=${o.x}, which value is q?`, options: [String(o.q + 1), String(o.q), String(o.q - 1)], answer: 1, explanation: `Multiply the current inputs: q=w*x=${o.q}. Bias b enters r afterward, so it is not part of q.` },
        { id: 'local-square', prompt: `For current q=${o.q}, what is the local factor on s_left alone?`, options: [String(o.q + 1), String(o.q - 1), String(o.q)], answer: 2, explanation: `For left*right, hold right fixed and differentiate left. The factor is right=q=${o.q}. A combined 2q belongs to the tied change through BOTH edges, not to each edge separately.` },
        { id: 'target-edit', prompt: `Current prediction=${o.prediction}. What happens to prediction if only Target y changes?`, options: ['Prediction adopts the target', 'Prediction stays fixed; error and loss are recomputed', 'q changes because the target is an input to w*x'], answer: 1, explanation: 'Trace the dependencies: y is read only by error=prediction-y. Prediction depends on x,w,b and never reads y.' },
        { id: 'zero-edge', prompt: 'Set w=0, x=2, b=0, y=1. Both square factors become zero. Does prediction still respond locally to q?', options: ['No: zero square factors delete every q path', 'Yes: r=q+b still has local factor one', 'Only after an optimizer updates w'], answer: 1, explanation: 'The square branch is flat at q=0, but the linear r branch remains. A zero factor on one path does not erase another path. Reset after exploring.' },
      ];
    }}><p>Seek forward_q through forward_loss, then inspect local_s_left and local_s_right. Changing an input recomputes this same graph and returns the trace to its first step.</p></LessonLab>;
}
