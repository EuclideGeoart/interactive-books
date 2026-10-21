import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { NumericalResult, StepRecord, TensorRecord } from '../../platform/numerics';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export default function HeadView({ result, lesson, selectedStep }: { result: Defined; lesson: string; selectedStep?: StepRecord }) {
  const [batch, setBatch] = useState(0), [head, setHead] = useState(0), [query, setQuery] = useState(0), [feature, setFeature] = useState(0), [output, setOutput] = useState(0);
  const { B, T, H, Dk, Dv } = result.outputs;
  const b = Math.min(batch, B - 1), h = Math.min(head, H - 1), i = Math.min(query, T - 1), f = Math.min(feature, Dv - 1);
  const find = (id: string): TensorRecord => result.tensors.find(value => value.id === id)!;
  const attended = result.tensors.some(value => value.id === 'OHeads'), joined = result.tensors.some(value => value.id === 'Y');
  const row = result.steps.find(value => value.id === `row_${b}_${h}_${i}`);
  const mix = result.steps.find(value => value.id === `head_mix_${b}_${h}_${i}_${f}`);
  const final = result.steps.find(value => value.id === `output_${b}_${i}_${output}`);
  const selectedValue = result.steps.find(value => value.id === `permute_V_${b}_${h}_${i}_${f}`)!;
  const indices = (count: number) => Array.from({ length: count }, (_, n) => n);
  const active = (step: StepRecord) => selectedStep?.id === step.id ? 'true' as const : undefined;
  function table(label: string, columns: string[], rows: ComponentChildren) {
    return <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} ${label}`}><table>
      <caption>{label}; actual stored values without display rounding</caption>
      <thead><tr>{columns.map((column, n) => <th scope="col" key={n}>{column}</th>)}</tr></thead><tbody>{rows}</tbody>
    </table></div>;
  }
  function matrix(record: TensorRecord, offset: number, rows: number, columns: number, context: string, rowName: string, columnName: string) {
    const label = `${record.id}: ${context}`;
    return <div key={`${record.id}-${context}`}><h4>{label}</h4>
      <p>{record.axes.map((axis, n) => `${axis}=${record.shape[n]}`).join(' × ')} · {record.dtype}. {record.provenance}</p>
      {table(label, [rowName, ...indices(columns).map(n => `${columnName} ${n}`)], indices(rows).map(r => <tr key={r} aria-current={(rowName === 'Token' || rowName === 'Query') && r === i ? 'true' : undefined}>
        <th scope="row">{r}</th>{indices(columns).map(c => <td key={c}>{String(record.values[offset + r * columns + c])}</td>)}
      </tr>))}</div>;
  }
  function selector(key: string, label: string, count: number, value: number, update: (value: number) => void) {
    return <label for={`${lesson}-view-${key}`}>{label}<select id={`${lesson}-view-${key}`} value={value} onChange={event => update(Number(event.currentTarget.value))}>
      {indices(count).map(n => <option key={n} value={n}>{n}</option>)}
    </select></label>;
  }
  return <section aria-label={`${lesson} actual multi-head computation`}>
    <h3>Projected coordinates, declared layout{attended ? ', real head probabilities and outputs' : ''}{joined ? ', and output projection' : ''}</h3>
    <p>D=2 counts input/output features. H={H} counts heads, Dk={Dk} counts features per query/key head, and Dv={Dv} counts features per value head. These weights are hand-set, not trained. Open a matrix control group above before editing its values; inactive stored slots are still validated.</p>
    <div class="lab-controls">
      {selector('batch', 'Batch to inspect', B, b, setBatch)}
      {selector('head', 'Head to inspect', H, h, setHead)}
      {selector('query', 'Token / query to inspect', T, i, setQuery)}
      {selector('feature', 'Within-head value feature to inspect', Dv, f, setFeature)}
      {joined && selector('output', 'Final output coordinate to inspect', 2, output, setOutput)}
    </div>
    <p role="status" aria-live="polite">Showing batch {b}, head {h}, token/query {i}, value feature {f}{joined ? `, output coordinate ${output}` : ''}. Selectors change the view only. Trace navigation selects a saved calculation independently. Matching operation rows are marked as current; use their displayed step IDs in Calculation step.</p>
    <p>Selected value coordinate: VHeads[{b},{h},{i},{f}]={String(selectedValue.outputs.value)}. Saved {selectedValue.id} copies source flat offset {selectedValue.inputs.sourceOffset} to destination flat offset {selectedValue.inputs.destinationOffset}; reshape and permutation do not change this scalar.</p>
    {selectedStep && <p>Selected trace operation: <strong>{selectedStep.id}</strong>. Its operands and results are displayed above; the tables below identify the same saved records. A selected operation in another batch/head/query remains visible in the main trace.</p>}
    {matrix(find('X'), b * T * 2, T, 2, `batch ${b}`, 'Token', 'Input D')}
    {(['Q', 'K', 'V'] as const).map(role => {
      const F = role === 'V' ? Dv : Dk;
      const reshaped = find(`${role}Split`);
      const copies = result.steps.filter(step => step.id.startsWith(`permute_${role}_`) && step.inputs.b === b && step.inputs.h === h);
      const products = result.steps.filter(step => step.id.startsWith(`project_${role}_`) && step.inputs.b === b && step.inputs.h === h);
      return <section key={role} aria-label={`${lesson} ${role} projection and layout`}>
        <h3>{role}: input products → packed projection → reshape → head-axis permutation</h3>
        {matrix(find(`W${role}`), 0, 2, H * F, 'shared packed weights', 'Input D', 'Packed h*F+f')}
        {matrix(find(`${role}Concat`), b * T * H * F, T, H * F, `batch ${b}`, 'Token', 'Packed h*F+f')}
        <p>{role}Split has shape [{reshaped.shape.join(',')}], with axes {reshaped.axes.join(',')}. Its flat values retain {role}Concat order. Moving to {role}Heads uses the separate permutation axes [0,2,1,3]; the table gives both real storage offsets and the copied value.</p>
        {table(`${role} projection products, batch ${b}, head ${h}`, ['Saved step', 'Token', 'Feature', 'x0', 'w0', 'product0', 'x1', 'w1', 'product1', 'Sum'], products.map(step => <tr key={step.id} data-step={step.id} aria-current={active(step)}>
          <th scope="row">{step.id}</th><td>{step.inputs.t}</td><td>{step.inputs.f}</td><td>{String(step.inputs.x0)}</td><td>{String(step.inputs.w0)}</td><td>{String(step.outputs.product0)}</td><td>{String(step.inputs.x1)}</td><td>{String(step.inputs.w1)}</td><td>{String(step.outputs.product1)}</td><td>{String(step.outputs.value)}</td>
        </tr>))}
        {table(`${role} layout copies, batch ${b}, head ${h}`, ['Saved step', '[b,t,h,f] → [b,h,t,f]', 'Packed feature', 'Source flat offset', 'Destination flat offset', 'Split source value', 'Heads copied value'], copies.map(step => <tr key={step.id} data-step={step.id} aria-current={active(step)}>
          <th scope="row">{step.id}</th><td>[{b},{step.inputs.t},{h},{step.inputs.f}] → [{b},{h},{step.inputs.t},{step.inputs.f}]</td><td>{step.inputs.feature}</td><td>{step.inputs.sourceOffset}</td><td>{step.inputs.destinationOffset}</td><td>{String(reshaped.values[step.inputs.sourceOffset])}</td><td>{String(step.outputs.value)}</td>
        </tr>))}
        {matrix(find(`${role}Heads`), (b * H + h) * T * F, T, F, `batch ${b}, head ${h}`, 'Token', 'Within-head feature')}
      </section>;
    })}
    {attended && row && mix && <>
      <h3>Separate score and probability paths</h3>
      <p>For selected head {h}, multiply corresponding Q/K features, add them, then divide by sqrt(Dk). Each probability row normalizes over keys within the same batch and head. Key validity is shared across all B/H slices; padding never removes a query row.</p>
      {matrix(find('raw'), (b * H + h) * T * T, T, T, `batch ${b}, head ${h}`, 'Query', 'Key')}
      {matrix(find('scores'), (b * H + h) * T * T, T, T, `batch ${b}, head ${h}`, 'Query', 'Key')}
      {table(`score products, batch ${b}, head ${h}, query ${i}`, ['Saved step', 'Key', 'q0', 'k0', 'product0', ...(Dk === 2 ? ['q1', 'k1', 'product1'] : []), 'Raw', 'sqrt(Dk)', 'Score'], result.steps.filter(step => step.id.startsWith('score_') && step.inputs.b === b && step.inputs.h === h && step.inputs.i === i).map(step => <tr key={step.id} data-step={step.id} aria-current={active(step)}>
        <th scope="row">{step.id}</th><td>{step.inputs.j}</td><td>{String(step.inputs.q0)}</td><td>{String(step.inputs.k0)}</td><td>{String(step.outputs.product0)}</td>{Dk === 2 && <><td>{String(step.inputs.q1)}</td><td>{String(step.inputs.k1)}</td><td>{String(step.outputs.product1)}</td></>}<td>{String(step.outputs.raw)}</td><td>{String(step.inputs.divisor)}</td><td>{String(step.outputs.score)}</td>
      </tr>))}
      {indices(H).map(shownHead => <div key={shownHead}><h4>Real probability map for head {shownHead}, batch {b}</h4>
        {table(`probability heatmap, batch ${b}, head ${shownHead}`, ['Query / key', ...indices(T).map(j => `Key ${j}`)], indices(T).map(q => <tr key={q} aria-current={shownHead === h && q === i ? 'true' : undefined}>
          <th scope="row">Query {q}</th>{indices(T).map(j => {
            const offset = ((b * H + shownHead) * T + q) * T + j, allowed = find('allowed').values[offset] === true, p = find('probabilities').values[offset] as number;
            return <td key={j} data-allowed={String(allowed)} data-probability={String(p)} style={{ backgroundColor: allowed ? `color-mix(in srgb, var(--teal) ${p * 20}%, var(--surface))` : 'var(--soft)' }}>
              {allowed ? `Allowed: p=${p}${p === 0 ? ' (underflow)' : ''}` : 'Forbidden: p=0'}
            </td>;
          })}
        </tr>))}
      </div>)}
      <h3>Saved {row.id}: allowed-key stable softmax</h3>
      <p>Mode {row.inputs.mode}: {['all keys', 'causal: key ≤ query', 'valid keys only', 'causal AND valid keys'][row.inputs.mode]}. Common shift {String(row.inputs.shift)}; allowed maximum {String(row.outputs.max)}; denominator {indices(T).map(j => String(row.outputs[`term${j}`])).join(' + ')} = {String(row.outputs.denominator)}.</p>
      {table(`stable softmax, batch ${b}, head ${h}, query ${i}`, ['Key', 'Allowed?', 'Score', 'Logit=score+shift', 'Allowed logit−max', 'Exponential term', 'p=term/denominator'], indices(T).map(j => {
        const offset = ((b * H + h) * T + i) * T + j, allowed = find('allowed').values[offset] === true;
        return <tr key={j} data-step={row.id} aria-current={active(row)}><th scope="row">{j}</th><td>{String(allowed)}</td><td>{String(row.inputs[`score${j}`])}</td><td>{String(find('logits').values[offset])}</td><td>{allowed ? String(row.outputs[`shifted${j}`]) : 'Forbidden: no subtraction'}</td><td>{allowed ? `exp(${row.outputs[`shifted${j}`]})=${row.outputs[`term${j}`]}` : 'Forbidden: 0, no exponential'}</td><td>{String(row.outputs[`term${j}`])} / {String(row.outputs.denominator)} = {String(row.outputs[`p${j}`])}</td></tr>;
      }))}
      <p>The maximum allowed logit has shifted value 0 and exp(0)=1. A fully masked row instead makes the entire result unavailable. Independent heads can produce equal maps; different maps are outcomes of the current weights and inputs, not a requirement. A large common shift preserves real ratios but may change rounded binary64 values.</p>
      <h3>Actual per-head weighted values</h3>
      {matrix(find('OHeads'), (b * H + h) * T * Dv, T, Dv, `batch ${b}, head ${h}`, 'Query', 'Value feature')}
      {table(`${mix.id}: real weighted products and running sums`, ['Key', 'This head’s p', 'This head’s V', 'p × V', 'Running sum from 0'], indices(T).map(j => <tr key={j} data-step={mix.id} aria-current={active(mix)}>
        <th scope="row">{j}</th><td>{String(mix.inputs[`p${j}`])}</td><td>{String(mix.inputs[`v${j}`])}</td><td>{String(mix.outputs[`product${j}`])}</td><td>{String(mix.outputs[`running${j}`])}</td>
      </tr>))}
      <p>OHeads[{b},{h},{i},{f}]={String(mix.outputs.value)}. Each product is followed immediately by its running sum, in ascending key order, including actual zero times V for forbidden keys. Value outputs can be signed. There is no second average.</p>
    </>}
    {joined && final && <>
      <h3>Copy heads into C, then apply WO</h3>
      <p>Joined coordinate c=h*Dv+f preserves head identity. At Dv=2 the order is head0/feature0, head0/feature1, head1/feature0, head1/feature1. Concatenation copies values; WO then mixes joined coordinates explicitly.</p>
      {table(`concatenation, batch ${b}, token ${i}`, ['Saved step', 'Head', 'Feature', 'Joined c', 'Source flat offset', 'Destination flat offset', 'OHeads value', 'C value'], result.steps.filter(step => step.id.startsWith('concat_') && step.inputs.b === b && step.inputs.t === i).map(step => <tr key={step.id} data-step={step.id} aria-current={active(step)}>
        <th scope="row">{step.id}</th><td>{step.inputs.h}</td><td>{step.inputs.f}</td><td>{step.inputs.concatFeature}</td><td>{step.inputs.sourceOffset}</td><td>{step.inputs.destinationOffset}</td><td>{String(step.inputs.sourceValue)}</td><td>{String(step.outputs.value)}</td>
      </tr>))}
      {matrix(find('C'), b * T * H * Dv, T, H * Dv, `batch ${b}`, 'Token', 'Joined c')}
      {matrix(find('WO'), 0, H * Dv, 2, 'shared output weights', 'Joined c=h*Dv+f', 'Output D')}
      {matrix(find('Y'), b * T * 2, T, 2, `batch ${b}`, 'Token', 'Output D')}
      {table(`${final.id}: all output products and running sums`, ['Joined c', 'Head / feature', 'C', 'WO[c,d]', 'Product', 'Running sum from 0'], indices(H * Dv).map(c => <tr key={c} data-step={final.id} aria-current={active(final)}>
        <th scope="row">{c}</th><td>{Math.floor(c / Dv)} / {c % Dv}</td><td>{String(final.inputs[`c${c}`])}</td><td>{String(final.inputs[`w${c}`])}</td><td>{String(final.outputs[`product${c}`])}</td><td>{String(final.outputs[`running${c}`])}</td>
      </tr>))}
      <p>Y[{b},{i},{output}]={String(final.outputs.value)}. Its final width is D=2. WO-only edits leave every projection, probability, OHeads and C unchanged. Y is a signed vector, with no output softmax, residual connection or normalization.</p>
    </>}
  </section>;
}
