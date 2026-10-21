import { useState } from 'preact/hooks';
import type { NumericalResult, StepRecord } from '../../platform/numerics';
import AttentionView from './AttentionView';

type Defined = Extract<NumericalResult, { status: 'defined' }>;

export default function ValueView({ result, lesson, selectedStep, patchInputs }: {
  result: Defined; lesson: string; selectedStep?: StepRecord; patchInputs: (values: Record<string, number>) => void;
}) {
  const [batch, setBatch] = useState(0), [query, setQuery] = useState(0), [feature, setFeature] = useState(0);
  const { B, T, Dv } = result.outputs;
  const b = Math.min(batch, B - 1), i = Math.min(query, T - 1), f = Math.min(feature, Dv - 1);
  const O = result.tensors.find(value => value.id === 'O')!;
  const allowed = result.tensors.find(value => value.id === 'allowed')!;
  const mix = result.steps.find(step => step.id === `mix_${b}_${i}_${f}`)!;
  return <>
    <AttentionView result={result} lesson={lesson} selectedStep={selectedStep} patchInputs={patchInputs} />
    <section aria-label={`${lesson} actual weighted value operands`}>
      <h3>Weighted values → O</h3>
      <p>O has shape [{B},{T},{Dv}] and axes B,Query,Dv. For one batch b, query i and value feature f, start the running sum at zero. For each key j in ascending order, multiply P[b,i,j] by V[b,j,f] and immediately add that product to the running sum before moving to the next key. The key axis j is consumed; the value-feature axis f remains. Dk does not set the output width.</p>
      <p>This inspector and the probability inspector above have independent view selectors. Both show numbers calculated from the same starting inputs. The saved operation selected in the trace above is also independent: {selectedStep ? selectedStep.id : 'none'}. Navigating it highlights matching operations; it does not replace these complete results with a partially computed state.</p>
      <div class="lab-controls">
        <label for={`${lesson}-value-batch`}>Output batch to inspect<select id={`${lesson}-value-batch`} value={b} onChange={event => setBatch(Number(event.currentTarget.value))}>{Array.from({ length: B }, (_, value) => <option key={value} value={value}>Batch {value}</option>)}</select></label>
        <label for={`${lesson}-value-query`}>Output query to inspect<select id={`${lesson}-value-query`} value={i} onChange={event => setQuery(Number(event.currentTarget.value))}>{Array.from({ length: T }, (_, value) => <option key={value} value={value}>Query {value}</option>)}</select></label>
        <label for={`${lesson}-value-feature`}>Output value feature to inspect<select id={`${lesson}-value-feature`} value={f} onChange={event => setFeature(Number(event.currentTarget.value))}>{Array.from({ length: Dv }, (_, value) => <option key={value} value={value}>Value feature {value}</option>)}</select></label>
      </div>
      <p role="status" aria-live="polite">Output inspector: batch {b}, query {i}, value feature {f}. Saved weighted sum {mix.id} gives O[{b},{i},{f}] = <output data-output={`o${b}${i}${f}`}>{String(mix.outputs.value)}</output>. These selectors change the view only.</p>
      <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} batch ${b} complete O matrix`}><table>
        <caption>Complete output O for batch {b}; rows are queries, columns are value features. Stored values without display rounding.</caption>
        <thead><tr><th scope="col">Query i</th>{Array.from({ length: Dv }, (_, value) => <th scope="col" key={value}>Value feature {value}</th>)}</tr></thead>
        <tbody>{Array.from({ length: T }, (_, q) => <tr key={q} aria-current={q === i ? 'true' : undefined}>
          <th scope="row">Query {q}{q === i ? ' (selected)' : ''}</th>{Array.from({ length: Dv }, (_, value) => <td key={value} data-coordinate={`o${b}${q}${value}`}>{String(O.values[(b * T + q) * Dv + value])}{q === i && value === f ? ' (selected coordinate)' : ''}</td>)}
        </tr>)}</tbody>
      </table></div>
      <h4>Every contribution to O[{b},{i},{f}]</h4>
      <p>The operands, products and running sums below are read from saved step {mix.id}; the view does not calculate a second weighted sum. Running sum before key 0 is 0. Every key is shown, including forbidden keys whose exact zero probability still multiplies its actual signed V coordinate.</p>
      <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} batch ${b} query ${i} feature ${f} weighted contributions`}><table>
        <caption>{mix.id}: ascending keys, each stored product followed by its sequential running sum{selectedStep?.id === mix.id ? '; also the selected trace operation' : ''}</caption>
        <thead><tr><th scope="col">Key j</th><th scope="col">Allowed?</th><th scope="col">P[b,i,j]</th><th scope="col">V[b,j,f]</th><th scope="col">Product P × V</th><th scope="col">Running before</th><th scope="col">Running after</th></tr></thead>
        <tbody>{Array.from({ length: T }, (_, j) => {
          const permitted = allowed.values[(b * T + i) * T + j] === true;
          return <tr key={j} aria-current={selectedStep?.id === mix.id ? 'true' : undefined}>
            <th scope="row">{j}</th><td>{permitted ? 'Allowed' : 'Forbidden'}</td>
            <td>{String(mix.inputs[`p${j}`])}{permitted && mix.inputs[`p${j}`] === 0 ? ' (allowed probability rounded to zero)' : ''}</td>
            <td>{String(mix.inputs[`v${j}`])}</td><td>{String(mix.outputs[`product${j}`])}</td>
            <td>{j === 0 ? '0 (start)' : String(mix.outputs[`running${j - 1}`])}</td><td>{String(mix.outputs[`running${j}`])}</td>
          </tr>;
        })}</tbody>
      </table></div>
      <p>The final running sum is {String(mix.outputs.value)}. There is no additional division by T or Dv. Probabilities are nonnegative and normalized over allowed keys in real arithmetic; V and O coordinates may be negative. Each real output coordinate lies between the smallest and largest allowed V coordinates, with floating-point rounding in the stored calculation. An allowed probability can underflow to zero; its allowed flag distinguishes that from an exact masked zero.</p>
    </section>
  </>;
}
