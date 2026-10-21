import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { DEFAULT_IV01, deriveIV01 } from './model/iv01';

export default function IV01Lab() {
  return <LessonLab id="IV-01" title="From fixed neurons to one declared update" initial={{ ...DEFAULT_IV01 }}
    controls={[
      { key: 'update', label: 'Computation mode', min: 0, max: 1, choices: [{ value: 0, label: 'Fixed prediction' }, { value: 1, label: 'Exactly one SGD update' }] },
      ...['x', 'y', 'w', 'b'].map(key => ({ key, label: ({ x: 'Input x', y: 'Target y', w: 'Weight w', b: 'Bias b' } as Record<string, string>)[key], min: -100, max: 100 })),
      { key: 'eta', label: 'Learning rate eta', min: 0, max: 2 },
    ]} derive={deriveIV01}
    projection={(r, step, s) => <div>
      <p><strong>{s.update === 0 ? 'Fixed parameters: the proposal is not applied.' : 'Exactly one update is applied to the starting parameters.'}</strong></p>
      <figure><figcaption>Starting forward path</figcaption><p>x={s.x} → weight w={s.w}, bias b={s.b} → prediction={r.outputs.prediction} → target y={s.y} → loss={r.outputs.loss}.</p></figure>
      <div class="table-scroll" tabIndex={0} role="region" aria-label="Original proposed and applied parameters"><table><thead><tr><th scope="col">Parameter</th><th scope="col">Original</th><th scope="col">Gradient</th><th scope="col">Proposed</th><th scope="col">Applied</th></tr></thead><tbody>
        <tr><th scope="row">w</th><td>{s.w}</td><td>{r.outputs.dW}</td><td>{r.outputs.proposedW}</td><td>{r.outputs.nextW}</td></tr>
        <tr><th scope="row">b</th><td>{s.b}</td><td>{r.outputs.dB}</td><td>{r.outputs.proposedB}</td><td>{r.outputs.nextB}</td></tr>
      </tbody></table></div><p>Selected operation: {step?.label}. Moving the trace does not train again.</p>
    </div>}
    exercises={(r, s): Exercise[] => {
      if (r.status !== 'defined') return [];
      const o = r.outputs;
      return [
        { id: 'role', prompt: `At x=${s.x}, prediction=${o.prediction}. What role does y=${s.y} play?`, options: ['It is the desired output used to measure error', 'It is a second weight', 'It automatically replaces the prediction'], answer: 0, explanation: 'The forward expression reads x,w,b. The target enters only the comparison and gradients; changing it is not a parameter update.' },
        { id: 'error', prompt: `Prediction=${o.prediction}, target=${s.y}. What is the signed error?`, options: [String(o.error + 1), String(o.error), String(o.error - 1)], answer: 1, explanation: `Subtract target from prediction: ${o.prediction}−(${s.y})=${o.error}. Its sign says which side of the target the prediction lies on.` },
        { id: 'gradient', prompt: `Error=${o.error}, input=${s.x}. Which value is dW?`, options: [String(o.dW - 1), String(o.dW + 1), String(o.dW)], answer: 2, explanation: `Changing w changes prediction at rate x, so dW=error*x=${o.dW}. The bias gradient is ${o.dB}, because its local factor is one.` },
        { id: 'target-edit', prompt: `Keep w=${s.w}, b=${s.b}, x=${s.x} fixed. In fixed mode, what happens to prediction when only y changes?`, options: ['It stays at the same prediction', 'It becomes equal to y', 'It must decrease'], answer: 0, explanation: `y is absent from w*x+b. The current fixed prediction is ${o.prediction}; error and loss can change independently of it.` },
        { id: 'finite-step', prompt: `This run has loss=${o.loss} and nextLoss=${o.nextLoss}. Which general claim is justified?`, options: ['Any positive learning rate guarantees improvement', 'Fresh loss must be evaluated; a large step can overshoot', 'A displayed gradient proves the parameters were updated'], answer: 1, explanation: `The current update flag is ${s.update}. Reset, select one update and eta=1 for an overshoot: local gradient direction does not guarantee a finite step helps.` },
      ];
    }}>
    <p>First change only the target in fixed mode. Then select exactly one update. Reset restores authored toy values; no repeated optimization or trained-model claim is hidden here.</p>
  </LessonLab>;
}
