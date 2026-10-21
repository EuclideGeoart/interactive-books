import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { NumericalResult, StepRecord, TensorRecord } from '../../platform/numerics';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export default function FfnView({ result, lesson, selectedStep }: { result: Defined; lesson: 'IV-32' | 'IV-33'; selectedStep?: StepRecord }) {
  const [batch, setBatch] = useState(0), [token, setToken] = useState(0), [feature, setFeature] = useState(0);
  const { B, T } = result.outputs, b = Math.min(batch, B - 1), t = Math.min(token, T - 1), d = feature;
  const indices = (count: number) => Array.from({ length: count }, (_, n) => n);
  const find = (id: string): TensorRecord => result.tensors.find(record => record.id === id)!;
  const output = result.steps.find(record => record.id === `ffn_output_${b}_${t}_${d}`)!;
  const active = (record: StepRecord) => selectedStep?.id === record.id ? 'true' as const : undefined;
  function table(label: string, columns: string[], rows: ComponentChildren) {
    return <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} FFN ${label}`}><table>
      <caption>{label}; actual saved binary64 values without display rounding</caption>
      <thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{rows}</tbody>
    </table></div>;
  }
  function matrix(record: TensorRecord, offset: number, rows: number, columns: number, context: string, rowName: string, columnName: string) {
    const label = `${record.id}: ${context}`;
    return <div key={record.id}><h4>{label}</h4><p>{record.axes.map((axis, n) => `${axis}=${record.shape[n]}`).join(' × ')} · {record.dtype} · precision {record.precision}. {record.provenance}</p>
      {table(label, [rowName, ...indices(columns).map(n => `${columnName} ${n}`)], indices(rows).map(r => <tr key={r} aria-current={rowName === 'Token' && r === t ? 'true' : undefined}>
        <th scope="row">{r}</th>{indices(columns).map(c => <td key={c}>{String(record.values[offset + r * columns + c])}</td>)}
      </tr>))}</div>;
  }
  function operations(label: string, records: StepRecord[]) {
    const inputs = [...new Set(records.flatMap(record => Object.keys(record.inputs)))], outputs = [...new Set(records.flatMap(record => Object.keys(record.outputs)))];
    return table(label, ['Saved step', ...inputs.map(key => `Input ${key}`), ...outputs.map(key => `Result ${key}`)], records.map(record => <tr key={record.id} data-step={record.id} aria-current={active(record)}>
      <th scope="row">{record.id}</th>{inputs.map(key => <td key={`in-${key}`}>{String(record.inputs[key])}</td>)}{outputs.map(key => <td key={`out-${key}`}>{String(record.outputs[key])}</td>)}
    </tr>));
  }
  function selector(key: string, label: string, count: number, value: number, update: (value: number) => void) {
    return <label for={`${lesson}-ffn-view-${key}`}>{label}<select id={`${lesson}-ffn-view-${key}`} value={value} onChange={event => update(Number(event.currentTarget.value))}>
      {indices(count).map(n => <option key={n} value={n}>{n}</option>)}
    </select></label>;
  }
  const local = (stage: string) => result.steps.filter(record => record.id.startsWith(`ffn_${stage}_`) && record.inputs.b === b && record.inputs.t === t);
  return <section aria-label={`${lesson} actual position-wise FFN computation`}>
    <h3>One shared feed-forward network, separate token paths</h3>
    <p>FFN means feed-forward network: two affine layers with a nonlinearity between them. An affine layer multiplies by weights and adds a bias. Here D=2 input/output features expand to M=3 hidden features, then contract to D=2. ReLU, the rectified linear unit, keeps a positive preactivation and sets a nonpositive one to zero. M counts hidden features; it does not count attention heads.</p>
    <div class="lab-controls">
      {selector('batch', 'FFN batch to inspect', B, b, setBatch)}
      {selector('token', 'FFN token to inspect', T, t, setToken)}
      {selector('feature', 'FFN output coordinate to inspect', 2, d, setFeature)}
    </div>
    <p role="status" aria-live="polite">Showing FFN batch {b}, token {t}, output {d}. These selectors change only the view. The live exercise always uses batch 0, token 0, feature 0.</p>
    {selectedStep && <p>Selected trace operation: <strong>{selectedStep.id}</strong>. Matching operation rows are marked current; every operation remains available in Calculation step above.</p>}
    <p>Saved {output.id}: hidden products {String(output.outputs.product0)}, {String(output.outputs.product1)}, {String(output.outputs.product2)} accumulate from zero to {String(output.outputs.running0)}, {String(output.outputs.running1)}, {String(output.outputs.running2)}; adding bias {String(output.inputs.bias)} gives F[{b},{t},{d}]={String(output.outputs.value)}.</p>
    {matrix(find(lesson === 'IV-32' ? 'X' : 'N2'), b * T * 2, T, 2, `FFN input, batch ${b}`, 'Token', 'Feature')}
    {matrix(find('W1'), 0, 2, 3, 'shared input-to-hidden weights', 'Input feature', 'Hidden feature')}
    {matrix(find('b1'), 0, 1, 3, 'shared hidden bias', 'Bias row', 'Hidden feature')}
    <h3>First affine layer: each pair of products, sum, then bias</h3>
    {operations(`hidden affines for batch ${b}, token ${t}`, local('hidden'))}
    {matrix(find('Z'), b * T * 3, T, 3, `preactivations, batch ${b}`, 'Token', 'Hidden feature')}
    <h3>ReLU: apply max(0,z) separately</h3>
    {operations(`ReLU for batch ${b}, token ${t}`, local('relu'))}
    {matrix(find('Hidden'), b * T * 3, T, 3, `activations, batch ${b}`, 'Token', 'Hidden feature')}
    {matrix(find('W2'), 0, 3, 2, 'shared hidden-to-output weights', 'Hidden feature', 'Output feature')}
    {matrix(find('b2'), 0, 1, 2, 'shared output bias', 'Bias row', 'Output feature')}
    <h3>Second affine layer: products and immediate running sums, bias last</h3>
    {operations(`output affines for batch ${b}, token ${t}`, local('output'))}
    {matrix(find('F'), b * T * 2, T, 2, `outputs, batch ${b}`, 'Token', 'Output feature')}
    <p>Each row uses exactly the same W1,b1,W2,b2. Editing a token row cannot directly change another token's FFN output; editing a shared parameter can affect every row. ReLU can discard information, and equal outputs need not imply equal inputs. Outputs may be negative because the second affine layer has signed weights and bias.</p>
  </section>;
}
