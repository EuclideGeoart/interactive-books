import LessonLab, { type Exercise } from '../../ui/LessonLab';
import { DEFAULT_IV15, deriveIV15 } from './model/iv15';

export default function IV15Lab() {
  return <LessonLab id="IV-15" title="Follow actual gradient paths through distinct scalar weights" initial={{ ...DEFAULT_IV15 }}
    controls={[
      { key: 'x', label: 'Input x', min: -10, max: 10 }, { key: 'y', label: 'Target y', min: -10, max: 10 },
      { key: 'depth', label: 'Depth (integer layers 1–8)', min: 1, max: 8, step: 1 },
      { key: 'alpha', label: 'Initialization alpha for each distinct weight', min: -4, max: 4 },
      { key: 'probeIndex', label: 'Probe index (zero-based, smaller than depth)', min: 0, max: 7, step: 1 },
      { key: 'probeDelta', label: 'Probe delta added only to selected weight', min: -4, max: 4 },
      { key: 'activation', label: 'Activation at every layer', min: 0, max: 2, choices: [{ value: 0, label: 'Linear' }, { value: 1, label: 'ReLU' }, { value: 2, label: 'tanh' }] },
      { key: 'lambda', label: 'L2 / weight decay coefficient lambda', min: 0, max: 2 },
      { key: 'eta', label: 'First-step learning rate eta', min: 0, max: 1 },
      { key: 'epsilon', label: 'Adam epsilon outside square root', min: 1e-8, max: 1 },
    ]} derive={deriveIV15}
    projection={(result, _step, state) => {
      const o = result.outputs, layers = Array.from({ length: state.depth }, (_, l) => l);
      return <>
        <p>Starting input h0={o.h0}; prediction={o.prediction}; error={o.error}. Data loss={o.dataLoss}; L2 penalty={o.penalty}; total objective={o.objective}. These are three separate quantities.</p>
        <p>Computed distinct-weight data-gradient L2 norm: <output data-output="dataGradientNorm">{o.dataGradientNorm}</output>. Total-gradient norm: <output data-output="totalGradientNorm">{o.totalGradientNorm}</output>. Input derivative: <output data-output="inputGradient">{o.inputGradient}</output>.</p>
        <div class="table-scroll" tabIndex={0} role="region" aria-label="Actual depth forward and reverse chain"><table>
          <caption>Starting chain: layer l+1 uses independent parameter w[l]; adjoints differentiate data loss</caption>
          <thead><tr><th scope="col">Layer / index</th><th scope="col">w</th><th scope="col">h previous</th><th scope="col">z product</th><th scope="col">h</th><th scope="col">Slope</th><th scope="col">dH upstream</th><th scope="col">dZ</th><th scope="col">dW</th><th scope="col">dH previous</th><th scope="col">Total gradient</th></tr></thead>
          <tbody>{layers.map(l => <tr key={l}><th scope="row">{l + 1} / {l}</th>{[`w${l}`, `h${l}`, `z${l}`, `h${l + 1}`, `slope${l}`, `dH${l + 1}`, `dZ${l}`, `dW${l}`, `dH${l}`, `totalGradient${l}`].map((key, i) => <td key={i} data-chain={key}>{String(o[key])}</td>)}</tr>)}</tbody>
        </table></div>
        <p>The computed norms use sqrt(sum of squared components). Squaring a tiny nonzero component can underflow to zero, so a displayed zero norm need not mean every stored gradient component is zero. Inspect the components too.</p>
        <p>ReLU selects backward slope 0 at zero, where its mathematical derivative is undefined. tanh uses stored binary64 slope 1−h², which may round to 0 at saturation. Equal initialization does not tie the weights together.</p>
        <div class="table-scroll" tabIndex={0} role="region" aria-label="First simultaneous optimizer comparison"><table>
          <caption>Four one-step parameter vectors from the same starting weights and gradients</caption>
          <thead><tr><th scope="col">Weight index</th><th scope="col">Old w</th><th scope="col">SGD coupled L2</th><th scope="col">SGD decoupled</th><th scope="col">FIRST Adam coupled L2</th><th scope="col">FIRST AdamW</th></tr></thead>
          <tbody>{layers.map(l => <tr key={l}><th scope="row">{l}</th>{[`w${l}`, `sgdCoupled${l}`, `sgdDecoupled${l}`, `adamCoupled${l}`, `adamW${l}`].map(key => <td key={key} data-update={key}>{String(o[key])}</td>)}</tr>)}</tbody>
        </table></div>
        <p>Fresh data losses after full-vector forward recomputation: coupled SGD <output data-output="sgdDataLoss">{o.sgdDataLoss}</output>; first coupled Adam <output data-output="adamCoupledDataLoss">{o.adamCoupledDataLoss}</output>; first AdamW <output data-output="adamWDataLoss">{o.adamWDataLoss}</output>. These are data losses, not regularized objectives. No general decrease is promised.</p>
        <details><summary>Inspect actual first-Adam moment operands</summary><p>Both branches start at m=v=0, t=1, with beta1=beta2=1/2. Coupled uses data gradient + lambda*w; AdamW uses the data gradient and subtracts old-weight decay separately. The trace records each square, half-moment, correction, root, numerator, denominator and delta; these are evaluated rather than replaced by the real-arithmetic |g| shortcut.</p>
          {layers.map(l => <div key={l}><h4>Weight {l}</h4><dl>{['coupled', 'data'].flatMap(prefix => ['Square', 'M', 'V', 'MHat', 'VHat', 'Root', 'Numerator', 'Denominator', 'Delta'].map(field => { const key = `${prefix}${field}${l}`; return <div key={key}><dt>{key}</dt><dd>{String(o[key])}</dd></div>; }))}</dl></div>)}
        </details>
      </>;
    }}
    exercises={(result): Exercise[] => {
      if (result.status !== 'defined') return [];
      const o = result.outputs;
      return [
        { id: 'distinct', prompt: 'Weights share an initializer alpha. Which derivative belongs to weight 0?', options: ['The sum of every weight derivative because their initial values match', 'The partial derivative for weight 0 with the other weights held fixed', 'The derivative of depth with respect to loss'], answer: 1, explanation: 'Equal numbers do not make parameters identical variables. Initialization supplies starting values. An optimizer uses each distinct weight’s own partial derivative; a shared-alpha initializer sensitivity would be a different question.' },
        { id: 'weight', prompt: `At the displayed first layer dZ0=${o.dZ0} and h0=${o.h0}. What is dW0?`, options: [String(o.dW0 + 1), String(o.dW0), String(o.dW0 - 1)], answer: 1, explanation: `dW0=dZ0*h0=${o.dW0}. Differentiate the product with respect to its weight, leaving the previous activation as the local factor. Division by the old weight is unnecessary and fails at zero.` },
        { id: 'objective', prompt: `Data loss=${o.dataLoss} and penalty=${o.penalty}. What is the total objective?`, options: [String(o.objective), String(o.objective + 1), String(o.objective - 1)], answer: 0, explanation: `Add the two terms: objective=${o.objective}. Lambda changes the penalty and total gradient while leaving the starting forward prediction and data loss unchanged.` },
        { id: 'depth', prompt: 'Reset and change linear depth from 3 to 8 with alpha=1/2 and no probe. What happens to prediction?', options: ['It stays 1/8 because parameters are tied', 'It grows to 8', 'It becomes (1/2)^8=1/256'], answer: 2, explanation: 'There are now eight real multiplications by 1/2, starting at x=1. The shrinking products affect the actual reverse factors too; this scalar example does not prescribe initialization for every vector network.' },
        { id: 'decay', prompt: 'Which statement about coupled L2 and decoupled weight decay is correct?', options: ['Matching plain SGD expressions are algebraically equal; adaptive first steps generally differ', 'They always differ even under plain SGD', 'They always give identical Adam updates'], answer: 0, explanation: 'w−eta*(g+lambda*w)=(1−eta*lambda)*w−eta*g for plain SGD. Coupled Adam includes lambda*w in its moments, whereas AdamW keeps it out and subtracts decay separately. Distinct denominator and moment arithmetic changes the step.' },
      ];
    }}><p>Try alpha=2 and greater linear depth, then switch to tanh or ReLU. Change only probeDelta to inspect one distinct parameter. Reducing depth below the probe index reports an error; fix the index explicitly. Reset restores all defaults and zero first-step moments.</p></LessonLab>;
}
