import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { NumericalResult, StepRecord, TensorRecord } from '../../platform/numerics';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export default function ComponentsView({ result, lesson, selectedStep }: { result: Defined; lesson: 'IV-30' | 'IV-31'; selectedStep?: StepRecord }) {
  const [batch, setBatch] = useState(0), [token, setToken] = useState(0), [feature, setFeature] = useState(0);
  const { B, T } = result.outputs, b = Math.min(batch, B - 1), t = Math.min(token, T - 1), d = feature;
  const residual = lesson === 'IV-30';
  const indices = (count: number) => Array.from({ length: count }, (_, n) => n);
  const find = (id: string): TensorRecord => result.tensors.find(record => record.id === id)!;
  const step = (id: string): StepRecord => result.steps.find(record => record.id === id)!;
  const active = (record: StepRecord) => selectedStep?.id === record.id ? 'true' as const : undefined;
  function table(label: string, columns: string[], rows: ComponentChildren) {
    return <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} ${label}`}><table>
      <caption>{label}; actual saved binary64 values without display rounding</caption>
      <thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{rows}</tbody>
    </table></div>;
  }
  function operations(label: string, records: StepRecord[]) {
    const inputKeys = [...new Set(records.flatMap(record => Object.keys(record.inputs)))];
    const outputKeys = [...new Set(records.flatMap(record => Object.keys(record.outputs)))];
    return table(label, ['Saved step', ...inputKeys.map(key => `Input ${key}`), ...outputKeys.map(key => `Result ${key}`)], records.map(record =>
      <tr key={record.id} data-step={record.id} aria-current={active(record)}><th scope="row">{record.id}</th>
        {inputKeys.map(key => <td key={`in-${key}`}>{Object.hasOwn(record.inputs, key) ? String(record.inputs[key]) : 'Not used'}</td>)}
        {outputKeys.map(key => <td key={`out-${key}`}>{Object.hasOwn(record.outputs, key) ? String(record.outputs[key]) : 'Not used'}</td>)}
      </tr>));
  }
  function matrix(record: TensorRecord, offset: number, rows: number, columns: number, context: string, rowName: string, columnName: string) {
    const label = `${record.id}: ${context}`;
    return <div key={record.id}><h4>{label}</h4><p>{record.axes.map((axis, n) => `${axis}=${record.shape[n]}`).join(' × ')} · {record.dtype} · precision {record.precision}. {record.provenance}</p>
      {table(label, [rowName, ...indices(columns).map(n => `${columnName} ${n}`)], indices(rows).map(r =>
        <tr key={r} aria-current={rowName === 'Token' && r === t ? 'true' : undefined}><th scope="row">{r}</th>
          {indices(columns).map(c => <td key={c}>{String(record.values[offset + r * columns + c])}</td>)}
        </tr>))}</div>;
  }
  function selector(key: string, label: string, count: number, value: number, update: (value: number) => void) {
    return <label for={`${lesson}-view-${key}`}>{label}<select id={`${lesson}-view-${key}`} value={value} onChange={event => update(Number(event.currentTarget.value))}>
      {indices(count).map(n => <option key={n} value={n}>{n}</option>)}
    </select></label>;
  }
  const local = (prefix: string) => result.steps.filter(record => record.id.startsWith(prefix) && record.inputs.b === b);
  const y = residual ? step(`residual_${b}_${t}_${d}`) : undefined;
  const backward = residual ? step(`backward_${b}_${t}_${d}`) : undefined;
  const lnStats = residual ? undefined : step(`ln_${b}_${t}_statistics`);
  const rmsStats = residual ? undefined : step(`rms_${b}_${t}_statistics`);
  const ln = residual ? undefined : step(`ln_${b}_${t}_feature_${d}`);
  const rms = residual ? undefined : step(`rms_${b}_${t}_feature_${d}`);
  return <section aria-label={`${lesson} actual component computation`}>
    <h3>{residual ? 'Two forward paths and their actual gradient contributions' : 'Two feature-only normalization variants, computed side by side'}</h3>
    <div class="lab-controls">
      {selector('batch', 'Batch to inspect', B, b, setBatch)}
      {selector('token', 'Token to inspect', T, t, setToken)}
      {selector('feature', 'Output / feature coordinate to inspect', 2, d, setFeature)}
    </div>
    <p role="status" aria-live="polite">Showing batch {b}, token {t}, feature {d}. Selectors change the view only; the graded live question always uses batch 0, token 0, feature 0. Trace navigation selects a saved operation independently.</p>
    {selectedStep && <p>Selected trace operation: <strong>{selectedStep.id}</strong>. Matching saved rows below are marked current. Operations outside this view remain available in Calculation step above.</p>}
    {matrix(find('X'), b * T * 2, T, 2, `batch ${b}`, 'Token', 'Feature')}
    {residual && y && backward ? <>
      <p>VJP means vector–Jacobian product. A Jacobian is a table of output derivatives with respect to inputs. This backward product combines that table with the upstream derivatives g: for each input feature, multiply each output’s g by its derivative and add the contributions. The branch and identity contributions are shown separately below.</p>
      <p>Saved <strong>{y.id}</strong>: skip={String(y.inputs.residual)}×({String(y.inputs.x)})={String(y.outputs.skip)}; Y[{b},{t},{d}]={String(y.outputs.skip)}+({String(y.inputs.branch)})={String(y.outputs.value)}. The addition helper requires equal [B,T,D] dimensions and equal axis names.</p>
      <p>Saved <strong>{backward.id}</strong>: for input feature {d}, branch VJP={String(backward.outputs.product0)}+({String(backward.outputs.product1)})={String(backward.outputs.branchGradient)}; identity VJP={String(backward.outputs.skipGradient)}; total dX={String(backward.outputs.gradient)}. This is the derivative of the actual signed scalar L={String(result.outputs.L)} with fixed g, with no parameter update.</p>
      {matrix(find('W'), 0, 2, 2, 'shared row weights', 'Input feature', 'Output feature')}
      {matrix(find('b'), 0, 1, 2, 'shared bias', 'Bias row', 'Output feature')}
      {matrix(find('g'), b * T * 2, T, 2, `batch ${b}; upstream derivative`, 'Token', 'Feature')}
      <h3>Forward branch, identity path and exact-shape sum</h3>
      {operations(`branch products and bias additions, batch ${b}`, local('branch_'))}
      {operations(`residual additions, batch ${b}`, local('residual_'))}
      {['F', 'Skip', 'Y'].map(id => matrix(find(id), b * T * 2, T, 2, `batch ${b}`, 'Token', 'Output feature'))}
      <h3>Actual scalar probe, all batches and tokens</h3>
      <p>L=sum g×Y starts at zero and visits batch, token, then feature in ascending order. g may be signed and is neither a target nor a probability. The saved previous/product/running columns expose every contribution.</p>
      {operations('linear probe products and running sums', result.steps.filter(record => record.id.startsWith('probe_')))}
      <h3>Backward branch and identity contributions</h3>
      {operations(`input VJP products and additions, batch ${b}`, local('backward_'))}
      {['dXBranch', 'dXSkip', 'dX'].map(id => matrix(find(id), b * T * 2, T, 2, `batch ${b}`, 'Token', 'Input feature'))}
      <h3>Shared parameter sums across all active rows</h3>
      <p>For each fixed input/output pair, dW adds X×g from every active batch and token; db adds g. These cross-token sums come from parameter reuse. Forward token rows stay separate. The sums do not divide by B or T, and changing only the residual switch leaves them unchanged.</p>
      {operations('shared weight gradient products and running sums', result.steps.filter(record => record.id.startsWith('weight_grad_')))}
      {operations('shared bias gradient running sums', result.steps.filter(record => record.id.startsWith('bias_grad_')))}
      {matrix(find('dW'), 0, 2, 2, 'shared gradient', 'Input feature', 'Output feature')}
      {matrix(find('db'), 0, 1, 2, 'shared gradient', 'Bias row', 'Output feature')}
      <p>Try W=-I with residual on: branch and identity VJPs cancel exactly. W=I doubles g. An extra gradient path is useful but cannot guarantee a stable or nonzero gradient.</p>
    </> : lnStats && rmsStats && ln && rms ? <>
      <p>Each row has D=2 features. LN subtracts this row’s mean; RMS uses the original features. Both put strictly positive epsilon inside the square root. Neither mixes tokens or batches. Epsilon={String(result.outputs.epsilon)}; the default 3 makes hand examples friendly and is not a recommended production setting.</p>
      {matrix(find('gamma'), 0, 1, 2, 'shared feature scales', 'Scale row', 'Feature')}
      {matrix(find('beta'), 0, 1, 2, 'LN-only shared offsets', 'Offset row', 'Feature')}
      <h3>Full saved LayerNorm statistics and affine operations</h3>
      {operations(`LN statistics for batch ${b}, token ${t}`, [lnStats])}
      <p>Saved {lnStats.id}: sum={String(lnStats.outputs.sum)}, mean={String(lnStats.outputs.mean)}; centered features ({String(lnStats.outputs.centered0)}, {String(lnStats.outputs.centered1)}); squares ({String(lnStats.outputs.square0)}, {String(lnStats.outputs.square1)}); square sum={String(lnStats.outputs.squareSum)}; population variance={String(lnStats.outputs.variance)}; variance+epsilon={String(lnStats.outputs.variancePlusEpsilon)}; denominator={String(lnStats.outputs.denominator)}.</p>
      {operations(`LN feature affines for batch ${b}, token ${t}`, indices(2).map(f => step(`ln_${b}_${t}_feature_${f}`)))}
      <p>Saved {ln.id}: source/denominator={String(ln.inputs.source)}/{String(ln.inputs.denominator)}={String(ln.outputs.normalized)}; gamma×normalized={String(ln.outputs.scaled)}; plus beta {String(ln.inputs.beta)} gives LN[{b},{t},{d}]={String(ln.outputs.value)}.</p>
      {['mean', 'variance', 'lnDenominator'].map(id => matrix(find(id), b * T, T, 1, `batch ${b}`, 'Token', 'Statistic'))}
      {['centered', 'LNNormalized', 'LN'].map(id => matrix(find(id), b * T * 2, T, 2, `batch ${b}`, 'Token', 'Feature'))}
      <h3>Full saved scale-only RMS statistics and feature operations</h3>
      {operations(`RMS statistics for batch ${b}, token ${t}`, [rmsStats])}
      <p>Saved {rmsStats.id}: original feature squares ({String(rmsStats.outputs.square0)}, {String(rmsStats.outputs.square1)}); sum={String(rmsStats.outputs.squareSum)}; mean square={String(rmsStats.outputs.meanSquare)}; meanSquare+epsilon={String(rmsStats.outputs.meanSquarePlusEpsilon)}; denominator={String(rmsStats.outputs.denominator)}. There is no mean subtraction.</p>
      {operations(`RMS feature scales for batch ${b}, token ${t}`, indices(2).map(f => step(`rms_${b}_${t}_feature_${f}`)))}
      <p>Saved {rms.id}: source/denominator={String(rms.inputs.source)}/{String(rms.inputs.denominator)}={String(rms.outputs.normalized)}; gamma×normalized gives RMS[{b},{t},{d}]={String(rms.outputs.value)}. Beta is validated but unused in this standard scale-only RMS choice.</p>
      {['meanSquare', 'rmsDenominator'].map(id => matrix(find(id), b * T, T, 1, `batch ${b}`, 'Token', 'Statistic'))}
      {['RMSNormalized', 'RMS'].map(id => matrix(find(id), b * T * 2, T, 2, `batch ${b}`, 'Token', 'Feature'))}
      <p>A constant LN row maps to beta; a nonzero constant RMS row generally stays nonzero. Before gamma/beta, LN’s population variance is variance/(variance+epsilon), generally below 1. The affine parameters can change its mean and scale further. Epsilon breaks exact positive rescale invariance; RMS is not generally invariant to additive shifts. This lab makes no training or norm-gradient guarantee.</p>
    </> : null}
  </section>;
}
