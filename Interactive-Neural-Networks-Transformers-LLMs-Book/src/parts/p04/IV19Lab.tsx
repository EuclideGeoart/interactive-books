import LessonLab, { type Exercise } from '../../ui/LessonLab';
import RecurrentView, { recurrentControls } from './RecurrentView';
import { DEFAULT_IV19, deriveIV19 } from './model/iv19';

export default function IV19Lab() {
  return <LessonLab id="IV-19" title="Move ordered items and recompute every shared-state step" initial={{ ...DEFAULT_IV19 }} controls={recurrentControls} derive={deriveIV19}
    projection={(result, step, _state, patchInputs) => <RecurrentView result={result} selectedStep={step} patchInputs={patchInputs} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'shared', prompt: 'What is shared across recurrent time steps?', options: ['The same wx, wh and b parameters', 'One hidden-state value that never changes', 'Three unrelated copies of the weights'], answer: 0, explanation: 'Each time has its own h_t, but reuses the same parameter identities wx, wh and b. h0 is the explicit starting value for each new calculation.' },
        { id: 'first-state', prompt: 'Reset. What is h1 for x0=1, wx=1/2, wh=1/2, b=0 and h0=0?', options: ['1', '1/2', '3/2'], answer: 1, explanation: 'Linear h1=(1/2)*1+(1/2)*0+0=1/2. The second product uses h0, not the next item. Tanh would instead apply tanh to that preactivation.' },
        { id: 'live-final', prompt: 'Read the actual forward table. What is the final state for the current controls?', options: [String(o.finalState + 1), String(o.finalState - 1), String(o.finalState)], answer: 2, explanation: `The current final state is ${o.finalState}. Follow each actual previous-state product in order; the full-precision table and summary read the same derived record.` },
        { id: 'move-prefix', prompt: 'Reset, then move x1 left so the order is [x1,x0,x2]. What is the final linear state?', options: ['0', '1/8', '5/4'], answer: 0, explanation: 'The ordered values become [2,1,-1]. Starting again at h0=0 gives h1=1,h2=1,h3=−1/2+1/2=0. The same weights produce a different result because the state carries earlier inputs.' },
        { id: 'zero-memory', prompt: 'Set wh=0. Which statement is correct for a fixed last active item?', options: ['Swapping earlier items must change the last state', 'The last state is independent of earlier items, but changing the last item can still change it', 'All outputs are zero'], answer: 1, explanation: 'With wh=0, h_t=a(wx*x_t+b). Earlier state has no influence on that step. The current input still matters, so reordering a different item into the final active position can change the last state. Inactive positions are skipped entirely.' },
      ];
    }}><p>Try T=1 to see the active prefix, then move a different source item into position 1. Set h0 to a nonzero value and change order twice: each edit starts again from that explicit h0. Reset restores all ten fields.</p></LessonLab>;
}
