import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import DependencyPlot from './DependencyPlot';
import { DEFAULT_IV21, deriveIV21 } from './model/iv21';

export default function IV21Lab() {
  const controls: NumericControl[] = [
    { key: 'h0', label: 'Common initial state h0', min: -10, max: 10 },
    { key: 'alpha', label: 'Shared recurrent multiplier alpha', min: -4, max: 4 },
    { key: 'T', label: 'Actual time steps T', min: 1, max: 16, choices: Array.from({ length: 16 }, (_, i) => ({ value: i + 1, label: String(i + 1) })) },
    { key: 'f', label: 'Fixed retention gate f', min: 0, max: 1 },
    { key: 'activation', label: 'Candidate activation', min: 0, max: 1, choices: [{ value: 0, label: 'Linear: a(z)=z' }, { value: 1, label: 'Tanh: a(z)=tanh(z)' }] },
  ];
  return <LessonLab id="IV-21" title="Inspect actual states and signed Jacobian products" initial={{ ...DEFAULT_IV21 }} controls={controls} derive={deriveIV21}
    projection={result => <DependencyPlot result={result} />}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'meaning', prompt: 'What is the plotted sensitivity?', options: ['Measured prediction accuracy', 'The signed derivative of that branch state with respect to the common initial h0', 'A norm of all training gradients'], answer: 1, explanation: 'The initial sensitivity is 1 because h0 changes one-for-one with itself. Each later sensitivity multiplies the previous one by that branch’s actual local scalar Jacobian. No loss, training or accuracy is present.' },
        { id: 'plain-three', prompt: 'Use linear activation and alpha=1/2. What is the plain sensitivity at T=3?', options: ['1/8', '3/2', '7/8'], answer: 0, explanation: 'The three local factors are each 1/2, so the chain rule gives (1/2)(1/2)(1/2)=1/8. Sensitivity is a product, not a sum. With h0=1 the state happens to equal it, but the quantities mean different things.' },
        { id: 'gate-three', prompt: 'Use linear activation, alpha=1/2, f=3/4. What is the fixed-gate local factor?', options: ['1/2', '3/8', '7/8'], answer: 2, explanation: 'The derivative through the retained value is f; through the candidate it is (1−f)alpha. Add those paths: 3/4+(1/4)(1/2)=7/8. At T=3 the product is 343/512. The candidate is computed from the gated branch’s own previous state.' },
        { id: 'live-product', prompt: 'Read the current table at the last time. What is the signed plain sensitivity?', options: [String(o.sensitivityPlain - 1), String(o.sensitivityPlain), String(o.sensitivityPlain + 1)], answer: 1, explanation: `The current stored product is ${o.sensitivityPlain}. Its sign and any actual zero are preserved in the table and signed linear plot. Negative alpha can alternate signs; tanh adds state-dependent stored slope factors, sometimes rounded to zero at saturation.` },
        { id: 'limits', prompt: 'Which fixed-gate statement is correct?', options: ['Any f>0 prevents exploding sensitivity for every alpha', 'f=1 is exact identity with sensitivity 1, but incorporates none of the new candidate; for f<1 and alpha>1 a linear gate can still amplify', 'This fixed gate is a learned LSTM'], answer: 1, explanation: 'At f=1, s_t=s_previous and the initial sensitivity stays 1, even though the candidate is still computed and disclosed. For linear alpha=2,f=3/4, the factor is 3/4+(1/4)*2=5/4>1, so products grow. f=0 gives exactly the plain chain. A fixed scalar mixture does not solve arbitrary long dependencies or implement LSTM/GRU.' },
      ];
    }}><p>Compare alpha=0, 1/2, 2 and a negative value. Set f=0 and f=1, then try tanh with h0=10, alpha=4 to inspect a stored zero first slope at z=40. Reset restores the default eight-step example. Both plots and tables use actual stored records, not a training curve.</p></LessonLab>;
}
