import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { DEFAULT_IV08, deriveIV08 } from './model/iv08';

export default function IV08Lab() {
  return (
    <LessonLab
      id="IV-08"
      title="One real training step: 1 → 1 ReLU → 1"
      initial={{ ...DEFAULT_IV08 }}
      controls={[
        { key: 'x', label: 'Input x', min: -100, max: 100 },
        { key: 'y', label: 'Target y', min: -100, max: 100 },
        { key: 'w1', label: 'First weight w1', min: -100, max: 100 },
        { key: 'b1', label: 'First bias b1', min: -100, max: 100 },
        { key: 'w2', label: 'Output weight w2', min: -100, max: 100 },
        { key: 'b2', label: 'Output bias b2', min: -100, max: 100 },
        { key: 'eta', label: 'Learning rate eta', min: 0, max: 2 },
      ]}
      derive={deriveIV08}
      projection={(result, selectedStep, stateRoot) => {
        const o = result.outputs;
        const selectedId = selectedStep?.id;
        const nodes = [
          { label: 'Input x', text: `x = ${stateRoot.x}`, operations: [], arrow: true },
          {
            label: 'Hidden preactivation z1',
            text: `w1=${stateRoot.w1}, b1=${stateRoot.b1}; (${stateRoot.w1}) × (${stateRoot.x}) + (${stateRoot.b1}) = ${o.z1}`,
            operations: ['forward-hidden', 'backward-w1', 'backward-b1'], arrow: true,
          },
          {
            label: 'Hidden activation a1', text: `ReLU(z1=${o.z1}) = ${o.a1}`,
            operations: ['forward-relu', 'backward-z1'], arrow: true,
          },
          {
            label: 'Prediction',
            text: `w2=${stateRoot.w2}, b2=${stateRoot.b2}; (${stateRoot.w2}) × (${o.a1}) + (${stateRoot.b2}) = ${o.prediction}`,
            operations: ['forward-output', 'backward-prediction', 'backward-w2', 'backward-b2', 'backward-a1'], arrow: true,
          },
          {
            label: 'Loss', text: `Target y=${stateRoot.y}; error=${o.error}; half-squared loss=${o.loss}`,
            operations: ['forward-loss', 'backward-loss'], arrow: false,
          },
        ];
        const parameters = [
          { name: 'w1', gradient: o.dW1, updated: o.nextW1 },
          { name: 'b1', gradient: o.dB1, updated: o.nextB1 },
          { name: 'w2', gradient: o.dW2, updated: o.nextW2 },
          { name: 'b2', gradient: o.dB2, updated: o.nextB2 },
        ];
        const fresh = [
          { label: 'Fresh hidden preactivation', value: o.nextZ1, operation: 'fresh-hidden' },
          { label: 'Fresh hidden activation', value: result.steps.find(step => step.id === 'fresh-relu')?.outputs.nextA1, operation: 'fresh-relu' },
          { label: 'Fresh prediction', value: o.nextPrediction, operation: 'fresh-output' },
          { label: 'Fresh loss', value: o.nextLoss, operation: 'fresh-loss' },
        ];
        return (
          <div>
            <figure style={{ margin: '1rem 0' }} aria-labelledby="IV-08-forward-caption">
              <figcaption id="IV-08-forward-caption"><strong>Original complete forward path — trace starting state</strong></figcaption>
              <p>Selected trace operation: <strong>{selectedStep?.label ?? 'None'}</strong>. The path below always shows the original calculation; the recomputed values are labeled separately.</p>
              <ol role="list" aria-label="Forward network, from input through hidden ReLU to prediction and loss" style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem', listStyle: 'none', padding: 0 }}>
                {nodes.map(node => {
                  const selected = selectedId !== undefined && node.operations.includes(selectedId);
                  return <li key={node.label} aria-current={selected ? 'step' : undefined} style={{ flex: '1 1 10rem', minWidth: 0, padding: '.65rem', overflowWrap: 'anywhere', border: selected ? '2px solid currentColor' : '1px solid var(--line)' }}>
                    <strong>{node.label}</strong>{node.arrow && <span aria-hidden="true"> →</span>}
                    {selected && <p><strong>Selected operation</strong></p>}
                    <p>{node.text}</p>
                  </li>;
                })}
              </ol>
            </figure>
            <h3>Parameters before and after simultaneous SGD</h3>
            <p>Every gradient uses the original parameters. The update uses eta={stateRoot.eta}. Scroll the table horizontally if needed, or open its text alternative.</p>
            <div class="table-scroll" tabIndex={0} role="region" aria-labelledby="IV-08-parameter-caption">
              <table>
                <caption id="IV-08-parameter-caption">Original parameter, loss gradient, updated parameter</caption>
                <thead><tr><th scope="col">Parameter</th><th scope="col">Original</th><th scope="col">Gradient</th><th scope="col">Updated</th></tr></thead>
                <tbody>{parameters.map(parameter => {
                  const selected = selectedId === 'sgd-deltas' || selectedId === 'sgd-simultaneous'
                    || selectedId === `backward-${parameter.name}` || selectedId === `diagnostic-${parameter.name}`;
                  return <tr key={parameter.name}>
                    <th scope="row">{parameter.name}{selected && <strong> — selected operation</strong>}</th>
                    <td>{stateRoot[parameter.name]}</td><td>{parameter.gradient}</td><td>{parameter.updated}</td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            <details>
              <summary>Read parameter changes as text</summary>
              <ul>{parameters.map(parameter => <li key={parameter.name}>{parameter.name}: original {stateRoot[parameter.name]}; gradient {parameter.gradient}; updated {parameter.updated}.</li>)}</ul>
            </details>
            <h3>Fresh forward pass with the updated parameters</h3>
            <p>These values come from recomputing after the simultaneous update, with the same input x={stateRoot.x} and target y={stateRoot.y}.</p>
            <dl>{fresh.map(item => <div key={item.operation} style={{ padding: '.4rem', overflowWrap: 'anywhere', border: selectedId === item.operation ? '2px solid currentColor' : undefined }}>
              <dt>{item.label}{selectedId === item.operation && <strong> — selected operation</strong>}</dt><dd>{item.value}</dd>
            </div>)}</dl>
          </div>
        );
      }}
      exercises={(result, state): Exercise[] => {
        if (result.status !== 'defined') return [];
        const o = result.outputs;
        const direction = o.dB2 > 0 ? 'decrease' : o.dB2 < 0 ? 'increase' : 'stay unchanged';
        const lossRelation = o.nextLoss < o.loss ? 'lower' : o.nextLoss > o.loss ? 'higher' : 'equal';
        return [
          {
            id: 'iv08-sensitivity',
            prompt: `At these settings dB2 = ${o.dB2}. What does dB2 measure?`,
            options: ['The local change of loss per unit change in b2', 'The predicted value itself', 'The learning rate needed to reach zero loss'],
            answer: 0,
            explanation: `A gradient is a local sensitivity: for a sufficiently small change h to b2, the loss changes by approximately (${o.dB2})*h. It is not an update until multiplied by eta and subtracted.`,
          },
          {
            id: 'iv08-forward',
            prompt: `Using x=${state.x}, w1=${state.w1}, b1=${state.b1}, what is z1 before ReLU?`,
            options: [String(o.z1 + 1), String(o.z1), String(o.z1 - 1)],
            answer: 1,
            explanation: `Multiply first, then add: (${state.w1})*(${state.x}) + (${state.b1}) = ${o.z1}. Its shape is [1,1]: one hidden row and one sample column. ReLU acts afterward.`,
          },
          {
            id: 'iv08-chain',
            prompt: `The trace gives dZ1=${o.dZ1} and x=${state.x}. What is dW1?`,
            options: [String(o.dW1 - 1), String(o.dW1 + 1), String(o.dW1)],
            answer: 2,
            explanation: `The local factor is dz1/dw1=x, so dW1=dZ1*x=(${o.dZ1})*(${state.x})=${o.dW1}. ${o.z1 === 0 ? 'At this ReLU kink, dZ1 uses the stated subgradient 0; no unique derivative is claimed.' : 'This multiplies the accumulated loss sensitivity by the local factor.'}`,
          },
          {
            id: 'iv08-direction',
            prompt: `At the current forward state, suppose eta were strictly positive. In ideal real arithmetic, which way would this SGD step move b2?`,
            options: ['decrease', 'increase', 'stay unchanged'],
            answer: ['decrease', 'increase', 'stay unchanged'].indexOf(direction),
            explanation: `dB2=${o.dB2}; in ideal real arithmetic, subtracting eta*dB2 makes b2 ${direction}. The actual eta is ${state.eta}, and the actual stored nextB2 is ${o.nextB2}. Rounding can leave the stored value unchanged even with positive eta. At eta=0 the actual update is a no-op regardless of this hypothetical positive-rate direction.`,
          },
          {
            id: 'iv08-fresh-loss',
            prompt: `Compare loss=${o.loss} with the freshly recomputed nextLoss=${o.nextLoss}. Which statement is supported?`,
            options: ['This step has lower loss; this does not prove every positive eta works', 'This step has higher loss; a finite SGD step can overshoot', 'This step has equal loss; equality alone does not prove every gradient is zero'],
            answer: ['lower', 'higher', 'equal'].indexOf(lossRelation),
            explanation: `The actual comparison here is ${lossRelation}. Reset and set eta=2 for a counterexample to guaranteed improvement. The gradient describes a local slope; every proposed finite update still needs a fresh forward pass.`,
          },
        ];
      }}
    >
      <p>
        Authored toy data, one sample. x → z1=w1*x+b1 → a1=max(0,z1) → prediction=w2*a1+b2.
        Every tensor is [1,1], with row and column axes. The trace follows every local derivative,
        then updates all four parameters together. Reset restores the solved fractional example.
      </p>
      <p>
        Try eta=0 for an unchanged result, eta=2 for overshoot after resetting,
        or w1=0 and b1=0 for the ReLU kink. At zero the chosen backward subgradient is 0;
        the mathematical ReLU derivative is undefined there.
      </p>
    </LessonLab>
  );
}
