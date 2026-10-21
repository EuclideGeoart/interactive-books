import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { NumericalResult, StepRecord, TensorRecord } from '../../platform/numerics';
import HeadView from '../p06/HeadView';
import FfnView from './FfnView';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export default function BlockView({ result, selectedStep }: { result: Defined; selectedStep?: StepRecord }) {
  const [batch, setBatch] = useState(0), [token, setToken] = useState(0);
  const { B, T } = result.outputs, b = Math.min(batch, B - 1), t = Math.min(token, T - 1);
  const indices = (count: number) => Array.from({ length: count }, (_, n) => n);
  const find = (id: string): TensorRecord => result.tensors.find(record => record.id === id)!;
  const active = (record: StepRecord) => selectedStep?.id === record.id ? 'true' as const : undefined;
  function table(label: string, columns: string[], rows: ComponentChildren) {
    return <div class="table-scroll" tabIndex={0} role="region" aria-label={`IV-33 ${label}`}><table>
      <caption>{label}; actual saved binary64 values without display rounding</caption>
      <thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{rows}</tbody>
    </table></div>;
  }
  function operations(label: string, records: StepRecord[]) {
    const inputs = [...new Set(records.flatMap(record => Object.keys(record.inputs)))], outputs = [...new Set(records.flatMap(record => Object.keys(record.outputs)))];
    return table(label, ['Saved step', ...inputs.map(key => `Input ${key}`), ...outputs.map(key => `Result ${key}`)], records.map(record => <tr key={record.id} data-step={record.id} aria-current={active(record)}>
      <th scope="row">{record.id}</th>{inputs.map(key => <td key={`in-${key}`}>{Object.hasOwn(record.inputs, key) ? String(record.inputs[key]) : 'Not used'}</td>)}{outputs.map(key => <td key={`out-${key}`}>{Object.hasOwn(record.outputs, key) ? String(record.outputs[key]) : 'Not used'}</td>)}
    </tr>));
  }
  function tokenMatrix(id: string, width: number) {
    const record = find(id);
    return <div key={id}><h4>{id}</h4><p>{record.axes.map((axis, n) => `${axis}=${record.shape[n]}`).join(' × ')} · {record.dtype} · precision {record.precision}. {record.provenance}</p>
      {table(`${id}, batch ${b}`, ['Token', ...indices(width).map(d => `Coordinate ${d}`)], indices(T).map(row => <tr key={row} aria-current={row === t ? 'true' : undefined}>
        <th scope="row">{row}</th>{indices(width).map(d => <td key={d}>{String(record.values[(b * T + row) * width + d])}</td>)}
      </tr>))}</div>;
  }
  function norm(stage: 'n1' | 'n2', id: 'N1' | 'N2') {
    const records = result.steps.filter(record => record.id === `${stage}_${b}_${t}_statistics` || record.id.startsWith(`${stage}_${b}_${t}_feature_`));
    return <details><summary>{id === 'N1' ? 'LN1 before attention' : 'LN2 before the FFN'}: full feature-only statistics and affine results</summary>
      <p>Layer normalization (LN) subtracts the mean of this token's two features, divides by sqrt(population variance+epsilon), then applies its own gamma scale and beta offset. LN1 and LN2 have separate parameters and inputs. Neither mixes token rows or uses root-mean-square normalization.</p>
      {table(`${id} shared feature scales and offsets`, ['Feature', 'Gamma', 'Beta'], indices(2).map(d => <tr key={d}><th scope="row">{d}</th><td>{String(find(`${id}Gamma`).values[d])}</td><td>{String(find(`${id}Beta`).values[d])}</td></tr>))}
      {operations(`${id} statistics and feature affines, batch ${b}, token ${t}`, records)}
      {['Mean', 'Variance', 'Denominator'].map(suffix => tokenMatrix(`${id}${suffix}`, 1))}
      {['Centered', 'Normalized', ''].map(suffix => tokenMatrix(`${id}${suffix}`, 2))}
      <p>The saved statistics include both centered squares and their sum, population variance, variance+epsilon and denominator. Gamma/beta can change mean and scale further; normalization alone is no training or gradient-stability guarantee.</p>
    </details>;
  }
  function selector(key: string, label: string, count: number, value: number, update: (value: number) => void) {
    return <label for={`IV-33-block-view-${key}`}>{label}<select id={`IV-33-block-view-${key}`} value={value} onChange={event => update(Number(event.currentTarget.value))}>
      {indices(count).map(n => <option key={n} value={n}>{n}</option>)}
    </select></label>;
  }
  const attention: Defined = {
    status: 'defined', outputs: result.outputs,
    tensors: result.tensors.filter(record => record.id.startsWith('Attn')).map(record => ({ ...record, id: record.id.slice(4) })),
    steps: result.steps.filter(record => record.id.startsWith('attn_')).map(record => ({ ...record, id: record.id.slice(5) })),
  };
  const attentionStep = selectedStep?.id.startsWith('attn_') ? { ...selectedStep, id: selectedStep.id.slice(5) } : undefined;
  return <section aria-label="IV-33 actual complete pre-norm block">
    <h3>The full pre-norm stage flow</h3>
    <p>Pre-norm means each branch receives normalized features before its main calculation. Multi-head attention (MHA) mixes allowed token values through separate heads. The feed-forward network (FFN) then transforms each token independently. Both residual additions retain their own skip path, always with equal [B,T,2] dimensions and B,T,D axes.</p>
    <p class="equation">X → LN1 → N1 → MHA → A; R1=X+A → LN2 → N2 → FFN → F; Y=R1+F</p>
    <div class="lab-controls">
      {selector('batch', 'Block batch to inspect', B, b, setBatch)}
      {selector('token', 'Block token to inspect', T, t, setToken)}
    </div>
    <p role="status" aria-live="polite">Stage flow for batch {b}, token {t}. Selectors inspect saved values only; the attention and FFN views have independent selectors. The live graded question always uses Y[0,0,0].</p>
    {selectedStep && <p>Selected trace operation: <strong>{selectedStep.id}</strong>. Matching rows are marked current. The main trace retains every operation in its full block order.</p>}
    {table(`complete stage flow, batch ${b}, token ${t}`, ['Tensor', 'Meaning', 'Shape', 'Feature 0', 'Feature 1'], [
      ['X', 'Original input and first skip'], ['N1', 'LN1 output, actual attention input'], ['AttnY', 'A: complete MHA including WO'], ['R1', 'First residual X+A'], ['N2', 'LN2 output, actual FFN input'], ['F', 'FFN output'], ['Y', 'Second residual R1+F'],
    ].map(([id, label]) => { const record = find(id); return <tr key={id}><th scope="row">{id}</th><td>{label}</td><td>[{record.shape.join(',')}]</td>{indices(2).map(d => <td key={d}>{String(record.values[(b * T + t) * 2 + d])}</td>)}</tr>; }))}
    {tokenMatrix('X', 2)}
    {norm('n1', 'N1')}
    <details><summary>Actual attention: Q/K/V, scores, masks, probabilities, head outputs, concatenation and WO</summary>
      <p>This view shows only the saved attention branch. Its local X is N1 and its local Y is A (AttnY in the full block). Local step names correspond to full trace names with attn_ in front. Its statement that attention adds no residual or normalization describes this branch; the full block adds both residuals and both normalizations in the displayed order.</p>
      <HeadView result={attention} lesson="IV-33-attention" selectedStep={attentionStep} />
    </details>
    <h3>First residual: original X plus actual attention output A</h3>
    {operations(`first residual additions, batch ${b}`, result.steps.filter(record => record.id.startsWith('r1_') && record.inputs.b === b))}
    {tokenMatrix('R1', 2)}
    {norm('n2', 'N2')}
    <details><summary>Actual FFN: all hidden affine, ReLU and output affine records</summary><FfnView result={result} lesson="IV-33" selectedStep={selectedStep} /></details>
    <h3>Second residual: R1 plus actual FFN output F</h3>
    {operations(`second residual additions, batch ${b}`, result.steps.filter(record => record.id.startsWith('r2_') && record.inputs.b === b))}
    {tokenMatrix('Y', 2)}
    <p>The default mask is causal, so a query may use its own token and earlier keys. Other mask modes inspect different allowed sets; key validity is shared across batches and heads and never deletes query rows. A query with no allowed keys makes the entire block unavailable. There is no post-normalization, dropout or output softmax here, and no claim of training stability.</p>
  </section>;
}
