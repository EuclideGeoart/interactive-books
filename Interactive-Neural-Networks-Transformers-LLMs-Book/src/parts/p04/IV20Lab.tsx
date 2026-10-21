import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import RecurrentView, { recurrentControls } from './RecurrentView';
import { DEFAULT_IV20, deriveIV20 } from './model/iv20';

export default function IV20Lab() {
  const controls: NumericControl[] = [...recurrentControls,
    ...[{ key: 'v', label: 'Starting readout weight v' }, { key: 'c', label: 'Starting readout bias c' }, { key: 'y', label: 'Fixed real target y' }].map(control => ({ ...control, min: -2, max: 2 })),
    { key: 'eta', label: 'Learning rate eta for one simultaneous update', min: 0, max: 1 },
    { key: 'horizon', label: 'Backward horizon (last steps differentiated)', min: 1, max: 3, choices: [1, 2, 3].map(value => ({ value, label: String(value) })) },
  ];
  return <LessonLab id="IV-20" title="Trace old-snapshot BPTT, one update and a fresh complete loss" initial={{ ...DEFAULT_IV20 }} controls={controls} derive={deriveIV20}
    projection={(result, selectedStep, _state, patchInputs) => {
      const o = result.outputs, backward = result.steps.filter(step => step.id.startsWith('backward_') && step.id !== 'backward_seed');
      const initialStates = result.tensors.find(t => t.id === 'initial_states')!.values;
      const dX = result.tensors.find(t => t.id === 'dX')!.values;
      const old = result.tensors.find(t => t.id === 'parameters')!.values, gradients = result.tensors.find(t => t.id === 'gradients')!.values, updated = result.tensors.find(t => t.id === 'updatedParameters')!.values;
      const update = result.steps.find(step => step.id === 'update')!;
      return <>
        <h3>Initial and freshly recomputed full sequence loss</h3>
        <p>Initial loss={String(o.initialLoss)}. Fresh final loss={String(o.finalLoss)}. Initial prediction={String(o.prediction)}, initial error={String(o.error)}; fresh prediction={String(o.updatedPrediction)}. Prediction is a real scalar, not a probability. One final-state squared loss, no time or batch averaging.</p>
        <p role="status" data-gradient-policy={o.fullBPTT === 1 ? 'full' : 'truncated'}>{o.fullBPTT === 1 ? 'Full BPTT: these are derivatives of the full original sequence loss.' : 'Truncated surrogate partials: hold the current saved boundary h_cut constant. Earlier states and inputs receive stopped zeros; these are not derivatives of the full original sequence loss.'}</p>
        <p>Used horizon={o.usedHorizon}; cut={o.cut}; saved h_cut={String(initialStates[o.cut])}. Boundary adjoint={String(o.boundaryAdjoint)}. {o.cut > 0 ? 'This is the sensitivity to the saved boundary value before stopping propagation. It is not propagated into earlier computations.' : 'The boundary is h0 itself, so its adjoint is the genuine initial-state derivative.'} Reported dH0={String(o.dH0)}.</p>
        <RecurrentView result={result} prefix="initial" selectedStep={selectedStep} patchInputs={patchInputs} />
        <div class="table-scroll" tabIndex={0} role="region" aria-label="Reverse old-parameter contributions and running shared sums"><table>
          <caption>Reverse suffix only: every factor uses old parameters; sums accumulate in this displayed order</caption>
          <thead><tr><th>Time</th><th>dH_t</th><th>Slope</th><th>dZ</th><th>x_t</th><th>h previous</th><th>Old wx</th><th>Old wh</th><th>dWx_t</th><th>dWh_t</th><th>dB_t</th><th>Running dWx</th><th>Running dWh</th><th>Running dB</th><th>dH previous</th><th>dX ordered</th></tr></thead>
          <tbody>{backward.map(row => <tr key={row.id} aria-current={selectedStep?.id === row.id ? 'true' : undefined}><th scope="row">{row.inputs.t}</th><td>{String(row.inputs.dH)}</td><td>{String(row.inputs.slope)}</td><td>{String(row.outputs.dZ)}</td>
            {['x', 'previousState', 'wx', 'wh'].map(key => <td key={key}>{String(row.inputs[key])}</td>)}
            {['contributionWx', 'contributionWh', 'contributionB', 'runningWx', 'runningWh', 'runningB', 'dHprev', 'dX'].map(key => <td key={key}>{String(row.outputs[key])}</td>)}
          </tr>)}</tbody>
        </table></div>
        <div class="table-scroll" tabIndex={0} role="region" aria-label="Ordered active input partials and stop policy"><table>
          <caption>Input partials refer to ordered active positions, not source-item IDs</caption>
          <thead><tr><th>Ordered position</th><th>Partial dX</th><th>Meaning</th></tr></thead><tbody>{dX.map((value, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{String(value)}</td><td>{i < o.cut ? 'Stopped zero in the fixed-boundary surrogate' : o.fullBPTT ? 'Full original loss derivative' : 'Differentiated suffix input partial'}</td></tr>)}</tbody>
        </table></div>
        <p>Readout gradients: dV=error×old hT={String(o.dV)}; dC=error={String(o.dC)}. Shared recurrent sums: dWx={String(o.dWx)}, dWh={String(o.dWh)}, dB={String(o.dB)}.</p>
        <div class="table-scroll" tabIndex={0} role="region" aria-label="Complete simultaneous parameter update"><table>
          <caption>One complete old snapshot → thetaNew=thetaOld−eta×gradient</caption>
          <thead><tr><th>Parameter</th><th>Old value</th><th>Finished gradient</th><th>eta</th><th>eta × gradient</th><th>Updated value</th></tr></thead>
          <tbody>{['wx', 'wh', 'b', 'v', 'c'].map((key, i) => <tr key={key}><th scope="row">{key}</th><td>{String(old[i])}</td><td>{String(gradients[i])}</td><td>{String(update.inputs.eta)}</td><td>{String(update.outputs[`decrement_${key}`])}</td><td>{String(updated[i])}</td></tr>)}</tbody>
        </table></div>
        <RecurrentView result={result} prefix="updated" selectedStep={selectedStep} />
        <p>The fresh full loss uses all five updated parameters and unchanged inputs, order, h0 and target, even after a truncated update. A decrease is not guaranteed. Trace navigation explains this saved calculation; controls remain its starting state. Finite updated parameters stay unclamped in the records.</p>
      </>;
    }} exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'sharing', prompt: 'Why add wx contributions across time before updating?', options: ['Each use is a path into the same shared parameter', 'wx is a different parameter at every time', 'A sum always makes the gradient positive'], answer: 0, explanation: 'The forward computation uses the same wx identity at every step. The chain rule adds contributions from every differentiated use. Distinct h_t values do not make distinct weight parameters; all derivatives must use the old snapshot.' },
        { id: 'loss', prompt: 'Reset. With final h=1/8, v=1, c=0 and y=1, what is the loss?', options: ['7/8', '49/128', '49/64'], answer: 1, explanation: 'Prediction is 1/8, so error=1/8−1=−7/8. Squaring gives 49/64 and dividing by 2 gives 49/128. There is no extra division by T and no sigmoid.' },
        { id: 'live-gradient', prompt: 'Read the current OLD-snapshot shared gradient. What is dWx?', options: [String(o.dWx), String(o.dWx + 1), String(o.dWx - 1)], answer: 0, explanation: `The stored shared sum is ${o.dWx}. ${o.fullBPTT ? 'This is the full original loss derivative.' : 'This is the partial derivative of the surrogate with the current saved h_cut fixed.'} The update subtracts eta times this finished sum.` },
        { id: 'truncation', prompt: 'Reset, then set horizon=1. Which wx partial and boundary adjoint should appear?', options: ['dWx=−7/32, boundary=0', 'dWx=0, boundary=0', 'dWx=+7/8, boundary=−7/16'], answer: 2, explanation: 'Only time 3 is differentiated: dZ3=−7/8 and x3=−1, so dWx=+7/8. Multiplying dZ3 by old wh=1/2 gives the nonzero boundary adjoint −7/16 at saved h2. Propagation stops there. Earlier dX and reported dH0 are zero by surrogate policy, not full-loss derivatives.' },
        { id: 'fresh-loss', prompt: 'After a truncated update, what does the fresh final loss evaluate?', options: ['Only the suffix, with the baseline boundary reused', 'The full original sequence forward using updated wx,wh,b,v,c and unchanged data/h0', 'The old loss with its label changed'], answer: 1, explanation: 'The derivative is truncated, but the displayed post-update loss is a fresh complete forward calculation from the same h0 and inputs. The boundary generally changes during that full recomputation. A truncated gradient is not generally the full objective gradient, so no universal decrease is promised.' },
      ];
    }}><p>Reset and compare horizons 3 and 1: the initial loss is the same, but dWx changes sign in this example. Set eta=0 to preserve every parameter, then inspect initial and updated forward records. All fifteen fields are validated.</p></LessonLab>;
}
