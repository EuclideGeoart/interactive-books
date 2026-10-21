import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import OptimizerView from './OptimizerView';
import { DEFAULT_IV13, deriveIV13 } from './model/iv13';

const controls: NumericControl[] = [
  { key: 'w', label: 'Starting parameter w', min: -10, max: 10 },
  { key: 'eta', label: 'Learning rate eta', min: 0, max: 1 },
  { key: 'method', label: 'Optimizer method', min: 0, max: 1, choices: [{ value: 0, label: 'Classic momentum' }, { value: 1, label: 'Standard Adam' }] },
  { key: 'beta', label: 'Momentum retention beta', min: 0, max: 0.99 },
  { key: 'beta1', label: 'Adam first-moment retention beta1', min: 0, max: 0.99 },
  { key: 'beta2', label: 'Adam second-moment retention beta2', min: 0, max: 0.99 },
  { key: 'epsilon', label: 'Adam epsilon (outside square root)', min: 1e-8, max: 1 },
  { key: 'steps', label: 'Number of updates', min: 1, max: 6, step: 1 },
];

export default function IV13Lab() {
  return <LessonLab id="IV-13" title="Inspect optimizer memory before and after every move" initial={{ ...DEFAULT_IV13 }} controls={controls} derive={deriveIV13}
    projection={(result, step) => <OptimizerView result={result} step={step} kind="memory" />}
    exercises={(result, state): Exercise[] => {
      if (result.status !== 'defined') return [];
      const first = result.steps.find(step => step.id === 'update_1')!.outputs;
      const memoryValue = state.method === 0 ? first.velocity : first.m;
      return [
        { id: 'memory', prompt: 'Which quantities are optimizer memory, rather than model parameters?', options: ['Only the target values', 'The parameter w and every displayed prediction', 'Momentum velocity, or Adam m,v and timestep t'], answer: 2, explanation: 'w determines the model prediction or objective. Velocity and moments store information from previous gradients; t selects Adam bias corrections. Identical w with different optimizer memory can lead to different next moves.' },
        { id: 'first-memory', prompt: `In the currently selected method, what is ${state.method === 0 ? 'velocity' : 'the uncorrected first moment m'} after update 1 from zero memory?`, options: [String(memoryValue), String(memoryValue + 1), String(memoryValue - 1)], answer: 0, explanation: state.method === 0 ? `Classic momentum adds the current gradient to beta times old velocity=0, so velocity=${first.velocity}. There is no (1-beta) dampening and eta is applied only when changing w.` : `Adam first-moment m=beta1*0+(1-beta1)*g=${first.m}. The corrected mHat=${first.mHat} divides by 1-beta1^1; it is a different recorded quantity.` },
        { id: 'first-move', prompt: `Update 1 subtracts delta=${first.delta} from current w=${first.currentW}. What is next w?`, options: [String(first.nextW + 1), String(first.nextW), String(first.nextW - 1)], answer: 1, explanation: `The single parameter update is nextW=${first.currentW}−(${first.delta})=${first.nextW}; F is freshly recomputed as w²/2, yielding ${first.fullLossAfter}. In Adam the denominator is sqrt(vHat)+epsilon, with epsilon outside the root.` },
        { id: 'restart', prompt: 'After inspecting later steps, edit the starting w or switch optimizer. Which history is used?', options: ['The previous moments survive invisibly', 'Only t resets, so old moments are reused', 'A fresh full path starts from zero velocity/m/v and t=0'], answer: 2, explanation: 'The lab deliberately supports fresh paths, not arbitrary resumed histories. Seeking changes the selected stored operation; every starting-control edit rebuilds all steps, and Reset example restores starting inputs and clears all memory.' },
        { id: 'zero-gradient', prompt: 'Momentum with w=1, beta=1/2, eta=1 first reaches w=0. What happens on its second update?', options: ['It stops because the current gradient is zero', 'Retained velocity 1/2 moves w to −1/2 and loss rises from 0 to 1/8', 'It switches automatically to Adam'], answer: 1, explanation: 'After step one velocity=1. Step two uses g=0 but velocity=(1/2)*1+0=1/2, then w=0−1*(1/2)=−1/2. Memory can carry a parameter past a minimum; decreasing loss is not guaranteed at every step.' },
      ];
    }}><p>All paths use the disclosed scalar objective F(w)=w²/2 and its exact analytical gradient g=w. Strategy fields remain visible and validated when inactive. Moment tables expose actual computations, including Adam correction powers and denominator. The example uses no framework or training benchmark.</p></LessonLab>;
}
