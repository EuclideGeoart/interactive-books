import LessonLab, { type Exercise } from '../../ui/LessonLab';
import DagView from './DagView';
import { DEFAULT_IV07, deriveIV07 } from './model/iv07';

export default function IV07Lab() {
  return <LessonLab id="IV-07" title="Accumulate every path before moving upstream" initial={{ ...DEFAULT_IV07 }}
    controls={[{ key: 'x', label: 'Input x' }, { key: 'w', label: 'Weight w' }, { key: 'b', label: 'Bias b' }, { key: 'y', label: 'Target y' }].map(control => ({ ...control, min: -100, max: 100 }))}
    derive={deriveIV07} projection={(result, step) => <><DagView result={result} step={step} reverse /><p>Row order is x,w,b,y. J:[1,4] = [{[result.outputs.adjX, result.outputs.adjW, result.outputs.adjB, result.outputs.adjY].join(', ')}]. Seed [1,1] times J gives the row VJP [1,4]; transpose it for the input gradient column [4,1]. Inspect inputJacobian, seedRow, vjpRow and inputGradient below.</p></>}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'adjoint', prompt: `What does final adjQ=${o.adjQ} mean?`, options: ['The next value of q after learning', 'The local square factor on s_left only', 'The loss derivative with respect to the shared stored q, including every outgoing path'], answer: 2, explanation: 'An adjoint is a total loss sensitivity at the current inputs. It is neither an update nor one edge factor. Here all three contributions must arrive.' },
        { id: 'accumulate', prompt: `Current q contributions are ${o.qFromR}, ${o.qFromSLeft}, ${o.qFromSRight}. Which is their accumulated adjQ?`, options: [String(o.adjQ), String(o.adjQ + 1), String(o.adjQ - 1)], answer: 0, explanation: `In declared order: 0+${o.qFromR}=${o.qAfterR}; then +${o.qFromSLeft}=${o.qAfterSLeft}; then +${o.qFromSRight}=${o.qAfterSRight}. Propagate the final sum, not the last contribution.` },
        { id: 'weight', prompt: `Current adjQ=${o.adjQ} and local dq/dw=x=${o.x}. What is adjW?`, options: [String(o.adjW - 1), String(o.adjW), String(o.adjW + 1)], answer: 1, explanation: `adjW=adjQ*x=${o.adjW}. The incoming adjQ is already accumulated; multiplying each tied-square edge by 2q would double-count it.` },
        { id: 'target-sign', prompt: `Current error=${o.error} and adjY=${o.adjY}. Why is adjY the negative of error?`, options: ['Targets never influence loss', 'The edge error=prediction-y has local factor -1', 'Reverse propagation always flips every sign'], answer: 1, explanation: 'The half-square supplies adjError=error. The target subtraction supplies -1. Their product is adjY=-error; prediction instead receives +error.' },
        { id: 'cancellation', prompt: 'With x=2,w=-0.25,b=1,y=1, q contributions are -0.25,+0.125,+0.125. What follows?', options: ['Loss is zero because all gradients vanish', 'adjW=adjX=0, although loss=1/32 and adjB=-1/4', 'The graph is nondifferentiable'], answer: 1, explanation: 'The q contributions cancel exactly to zero. Bias still has a direct loss path, so adjB=-1/4 and adjY=1/4. This polynomial is differentiable everywhere; zero sensitivity is not proof of a good fit.' },
      ];
    }}><p>Seek reverse_r_q, reverse_s_left and reverse_s_right to see q accumulate. Try the cancellation values in the fifth exercise; the table records -1/4 → -1/8 → 0 before q sends anything to w or x.</p></LessonLab>;
}
