import { useState } from 'preact/hooks';
import type { NumericalResult, StepRecord, TensorRecord } from '../../platform/numerics';
import { PROJECTION_DEFAULTS } from './model/attention';

type Defined = Extract<NumericalResult, { status: 'defined' }>;

export default function AttentionView({ result, lesson, selectedStep, patchInputs }: {
  result: Defined; lesson: string; selectedStep?: StepRecord; patchInputs: (values: Record<string, number>) => void;
}) {
  const [batch, setBatch] = useState(0), [query, setQuery] = useState(0);
  const { B, T, Dk, Dv } = result.outputs;
  const b = Math.min(batch, B - 1), i = Math.min(query, T - 1);
  const find = (id: string) => result.tensors.find(value => value.id === id)!;
  const scored = result.tensors.some(value => value.id === 'scores');
  const normalized = result.tensors.some(value => value.id === 'probabilities');
  const mixed = result.tensors.some(value => value.id === 'O');
  const projectionRows = result.steps.filter(step => step.id.startsWith('project_') && step.inputs.b === b);
  const scoreRows = result.steps.filter(step => step.id.startsWith('score_') && step.inputs.b === b && step.inputs.i === i);
  const row = result.steps.find(step => step.id === `row_${b}_${i}`);
  function matrix(record: TensorRecord, offset: number, rows: number, columns: number, rowAxis: string, columnAxis: string) {
    const label = `${record.id} ${record.shape.length === 3 ? `batch ${b}` : 'shared weights'}`;
    return <div key={record.id}>
      <h4>{label}</h4><p>{record.axes.map((axis, k) => `${axis}=${record.shape[k]}`).join(' × ')} · {record.dtype}. Rows: {rowAxis}; columns: {columnAxis}.</p>
      <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} ${label} matrix`}><table>
        <caption>{label}; stored values without display rounding</caption>
        <thead><tr><th scope="col">{rowAxis}</th>{Array.from({ length: columns }, (_, f) => <th scope="col" key={f}>{columnAxis} {f}</th>)}</tr></thead>
        <tbody>{Array.from({ length: rows }, (_, t) => <tr key={t} aria-current={scored && record.shape.length === 3 && t === i ? 'true' : undefined}>
          <th scope="row">{t}</th>{Array.from({ length: columns }, (_, f) => <td key={f}>{String(record.values[offset + t * columns + f])}</td>)}
        </tr>)}</tbody>
      </table></div>
    </div>;
  }
  return <section aria-label={`${lesson} actual attention operands`}>
    <h3>Token rows → separate projections{scored ? ' → query–key scores' : ''}{normalized ? ' → allowed-key probabilities' : ''}{mixed ? ' → weighted value outputs' : ''}</h3>
    <p>These are hand-set weights, not a trained model. D=2 always counts input features. Dk={Dk} counts query/key features; Dv={Dv} counts value features. All indices start at zero. Inactive stored slots remain validated but do not appear in active tensors.</p>
    <button type="button" onClick={() => patchInputs({ ...PROJECTION_DEFAULTS, wq00: 1, wq01: 2, wq10: 0, wq11: 1, wk00: 0, wk01: 1, wk10: 1, wk11: 0, wv00: 1, wv01: -1, wv10: 2, wv11: 0 })}>Load nonsymmetric example: reset inputs and projection weights</button>
    <p>The example button restores B=1, T=3, Dk=Dv=2 and X=[[1,0],[0,1],[1,1]], then sets three different matrices. {normalized ? 'Mask mode, validity and shift keep their current values.' : 'Inspect the separate Q, K and V results below.'} Reset example above restores every lesson default.</p>
    <div class="lab-controls">
      <label for={`${lesson}-view-batch`}>Batch to inspect<select id={`${lesson}-view-batch`} value={b} onChange={event => setBatch(Number(event.currentTarget.value))}>{Array.from({ length: B }, (_, value) => <option key={value} value={value}>Batch {value}</option>)}</select></label>
      {scored && <label for={`${lesson}-view-query`}>Query row to inspect<select id={`${lesson}-view-query`} value={i} onChange={event => setQuery(Number(event.currentTarget.value))}>{Array.from({ length: T }, (_, value) => <option key={value} value={value}>Query {value}</option>)}</select></label>}
    </div>
    <p role="status" aria-live="polite">Showing batch {b}{scored ? `, query ${i} against all ${T} active keys` : `, all ${T} active token rows`}. These selectors change the view only. Trace navigation above selects a saved operation independently; highlighted rows mark that operation when it is in this view.</p>
    {matrix(find('X'), b * T * 2, T, 2, 'Token', 'Input feature D')}
    {matrix(find('WQ'), 0, 2, Dk, 'Input feature D', 'Query feature Dk')}
    {matrix(find('WK'), 0, 2, Dk, 'Input feature D', 'Key feature Dk')}
    {matrix(find('WV'), 0, 2, Dv, 'Input feature D', 'Value feature Dv')}
    {matrix(find('Q'), b * T * Dk, T, Dk, 'Token', 'Query feature Dk')}
    {matrix(find('K'), b * T * Dk, T, Dk, 'Token', 'Key feature Dk')}
    {matrix(find('V'), b * T * Dv, T, Dv, 'Token', 'Value feature Dv')}
    <h3>Every projection coordinate in batch {b}</h3>
    <p>For row-feature inputs, output feature f is x0·W[0,f]+x1·W[1,f]. A column-vector version uses the transposed weights: q_column=WQᵀ·x_column.</p>
    <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} batch ${b} projection operands and products`}><table>
      <caption>Q, then K, then V; actual operands, products and sums in batch {b}</caption>
      <thead><tr><th scope="col">Coordinate</th><th scope="col">x0</th><th scope="col">w0</th><th scope="col">x0 × w0</th><th scope="col">x1</th><th scope="col">w1</th><th scope="col">x1 × w1</th><th scope="col">Sum</th></tr></thead>
      <tbody>{projectionRows.map(step => <tr key={step.id} aria-current={selectedStep?.id === step.id ? 'true' : undefined}>
        <th scope="row">{step.id.slice('project_'.length).replaceAll('_', ',')}</th>
        <td>{String(step.inputs.x0)}</td><td>{String(step.inputs.w0)}</td><td>{String(step.outputs.product0)}</td><td>{String(step.inputs.x1)}</td><td>{String(step.inputs.w1)}</td><td>{String(step.outputs.product1)}</td><td>{String(step.outputs.value)}</td>
      </tr>)}</tbody>
    </table></div>
    {scored && <>
      <h3>Batch {b}, query {i}: one dot product per key</h3>
      <p>Each comparison stays inside batch {b}. Multiply matching features, add those products, then divide by sqrt(Dk). There is no softmax in IV-23: scores can be negative and need not sum to one.</p>
      {matrix(find('raw'), b * T * T, T, T, 'Query', 'Key')}
      {matrix(find('scores'), b * T * T, T, T, 'Query', 'Key')}
      <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} batch ${b} query ${i} score operands`}><table>
        <caption>Actual feature contributions for batch {b}, query {i}, across all keys</caption>
        <thead><tr><th scope="col">Key j</th><th scope="col">q0</th><th scope="col">k0</th><th scope="col">q0 × k0</th>{Dk === 2 && <><th scope="col">q1</th><th scope="col">k1</th><th scope="col">q1 × k1</th></>}<th scope="col">Raw sum</th><th scope="col">sqrt(Dk)</th><th scope="col">Scaled score</th></tr></thead>
        <tbody>{scoreRows.map(step => <tr key={step.id} aria-current={selectedStep?.id === step.id ? 'true' : undefined}>
          <th scope="row">{step.inputs.j}</th><td>{String(step.inputs.q0)}</td><td>{String(step.inputs.k0)}</td><td>{String(step.outputs.product0)}</td>
          {Dk === 2 && <><td>{String(step.inputs.q1)}</td><td>{String(step.inputs.k1)}</td><td>{String(step.outputs.product1)}</td></>}
          <td>{String(step.outputs.raw)}</td><td>{String(step.inputs.divisor)}</td><td>{String(step.outputs.score)}</td>
        </tr>)}</tbody>
      </table></div>
    </>}
    {normalized && row && <>
      <h3>Effective allowed keys and probabilities in batch {b}</h3>
      <p>Mode {row.inputs.mode}: {['all keys', 'causal keys j≤i', 'valid keys only', 'causal AND valid keys'][row.inputs.mode]}. Padding removes keys only; even a position marked as a padding key retains its query row. Every row must have at least one allowed key, or the entire result is unavailable.</p>
      <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} batch ${b} probability heatmap and allowed cells`}><table>
        <caption>Probabilities by query and key, batch {b}. Tint increases with actual p from 0 to 1; text supplies the same information. Forbidden keys have exact zero.</caption>
        <thead><tr><th scope="col">Query / key</th>{Array.from({ length: T }, (_, j) => <th scope="col" key={j}>Key {j}</th>)}</tr></thead>
        <tbody>{Array.from({ length: T }, (_, q) => <tr key={q} aria-current={q === i ? 'true' : undefined}>
          <th scope="row">Query {q}{q === i ? ' (selected)' : ''}</th>{Array.from({ length: T }, (_, j) => {
            const offset = (b * T + q) * T + j, allowed = find('allowed').values[offset] === true, p = find('probabilities').values[offset] as number;
            return <td key={j} style={{ backgroundColor: allowed ? `color-mix(in srgb, var(--teal) ${p * 20}%, var(--surface))` : 'var(--soft)' }} data-allowed={String(allowed)} data-probability={String(p)}>
              {allowed ? `Allowed: p=${p}${p === 0 ? ' (underflow)' : ''}` : 'Forbidden: p=0'}
            </td>;
          })}
        </tr>)}</tbody>
      </table></div>
      <h3>Softmax arithmetic for batch {b}, query {i}</h3>
      <p>Common shift = {String(row.inputs.shift)}. Maximum over allowed logits = {String(row.outputs.max)}. Denominator = {Array.from({ length: T }, (_, j) => String(row.outputs[`term${j}`])).join(' + ')} = {String(row.outputs.denominator)}.</p>
      <div class="table-scroll" tabIndex={0} role="region" aria-label={`${lesson} batch ${b} query ${i} stable softmax arithmetic`}><table>
        <caption>Only allowed logits are subtracted from the maximum and exponentiated. Denominator sums terms in ascending key order.</caption>
        <thead><tr><th scope="col">Key j</th><th scope="col">Allowed?</th><th scope="col">Score</th><th scope="col">Logit = score + shift</th><th scope="col">Logit − allowed max</th><th scope="col">Exponential term</th><th scope="col">Term / denominator = p</th></tr></thead>
        <tbody>{Array.from({ length: T }, (_, j) => {
          const offset = (b * T + i) * T + j, allowed = find('allowed').values[offset] === true;
          const logit = find('logits').values[offset];
          return <tr key={j} aria-current={selectedStep?.id === row.id ? 'true' : undefined}>
            <th scope="row">{j}</th><td>{String(allowed)}</td><td>{String(row.inputs[`score${j}`])}</td><td>{String(row.inputs[`score${j}`])} + {String(row.inputs.shift)} = {String(logit)}</td>
            <td>{allowed ? `${logit} − ${row.outputs.max} = ${row.outputs[`shifted${j}`]}` : 'Forbidden: no subtraction'}</td>
            <td>{allowed ? `exp(${row.outputs[`shifted${j}`]}) = ${row.outputs[`term${j}`]}` : 'Forbidden: term=0, no exponential'}</td>
            <td>{String(row.outputs[`term${j}`])} / {String(row.outputs.denominator)} = {String(row.outputs[`p${j}`])}</td>
          </tr>;
        })}</tbody>
      </table></div>
      <p>exp(z) means the positive exponential function e raised to z. An allowed maximum has shifted value 0 and exp(0)=1, so the denominator is at least 1. Other allowed terms may underflow to 0 for very negative shifted values. The boolean mask distinguishes that rounded zero from a forbidden key.</p>
      <p>Adding a common shift cancels exactly in real arithmetic; adding and subtracting ±10000 can lose low bits in binary64. {mixed ? 'This complete result also contains weighted value products and output vectors. Inspect those saved products and running sums in the output section below.' : 'This lab stops at probabilities. IV-25 adds weighted value sums; no value mixing is performed here.'}</p>
    </>}
  </section>;
}
