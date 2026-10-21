import type { NumericalResult } from '../../platform/numerics';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export default function DependencyPlot({ result }: { result: Defined }) {
  const values = (id: string) => result.tensors.find(tensor => tensor.id === id)!.values as number[];
  const plain = values('plainStates'), gate = values('gateStates'), dp = values('plainSensitivity'), dg = values('gateSensitivity');
  const jp = values('plainLocalJacobian'), jg = values('gateLocalJacobian'), T = plain.length - 1;
  function plot(a: number[], b: number[], kind: string, label: string) {
    let low = Math.min(0, ...a, ...b), high = Math.max(0, ...a, ...b);
    if (low === high) { low = -1; high = 1; }
    const margin = (high - low) * 0.08, domainLow = low - margin, domainHigh = high + margin;
    const x = (t: number) => 115 + t / T * 510, y = (v: number) => 200 - (v - domainLow) / (domainHigh - domainLow) * 155;
    const ticks = [...new Set([low, 0, high])];
    return <figure data-plot={kind}>
      <svg viewBox="0 0 660 270" role="img" aria-labelledby={`IV-21-${kind}-title IV-21-${kind}-desc`} style={{ width: '100%', height: 'auto' }}>
        <title id={`IV-21-${kind}-title`}>{label} versus actual time</title>
        <desc id={`IV-21-${kind}-desc`}>Signed linear vertical scale, including zero. Horizontal axis is integer time from zero through {T}. Plain uses a solid line and circles; fixed gate uses a dashed line and squares. Each marker is an actual stored record. Tables provide the same full values; line segments join discrete steps.</desc>
        <path d="M115 35V210H625" fill="none" stroke="currentColor" />
        <text x="115" y="22" fill="currentColor" font-size="13">{label} (signed linear scale)</text>
        {ticks.map(v => <g key={String(v)}><path d={`M110 ${y(v)}H625`} stroke="currentColor" stroke-dasharray={v === 0 ? undefined : '2 5'} opacity={v === 0 ? 1 : 0.3} /><text x="105" y={y(v) + 4} textAnchor="end" fill="currentColor" font-size="11">{v === 0 ? '0' : v.toPrecision(5)}</text></g>)}
        {[0, T].map(t => <text key={t} x={x(t)} y="231" textAnchor="middle" fill="currentColor" font-size="13">{t}</text>)}
        <text x="340" y="231" textAnchor="middle" fill="currentColor" font-size="13">Time t</text>
        {[a, b].map((series, branch) => <g key={branch}>
          <polyline points={series.map((v, t) => `${x(t)},${y(v)}`).join(' ')} fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray={branch ? '5 4' : undefined} />
          {series.map((v, t) => <g key={t}><title>{`${branch ? 'Fixed gate' : 'Plain'}; t=${t}; ${label}=${v}`}</title>{branch ? <rect x={x(t) - 3} y={y(v) - 3} width="6" height="6" fill="none" stroke="currentColor" /> : <circle cx={x(t)} cy={y(v)} r="2" fill="currentColor" />}</g>)}
        </g>)}
        <text x="115" y="255" fill="currentColor" font-size="12">Plain: solid / circles; fixed gate: dashed / squares</text>
      </svg>
      <figcaption>{label} from actual numerical histories, including t=0. Negative and zero values stay on the signed linear scale. Scaling changes only the presentation; no model value is clamped. The segments are guides between discrete times, not additional samples.</figcaption>
    </figure>;
  }
  return <section aria-label="Actual recurrent dependency plots">
    {plot(plain, gate, 'states', 'State')}{plot(dp, dg, 'sensitivity', 'Derivative with respect to h0')}
    <div class="table-scroll" tabIndex={0} role="region" aria-label="Actual states, local Jacobians and signed sensitivities"><table>
      <caption>Both independent chains, including the initial point; local scalar Jacobians have shape [1,1]</caption>
      <thead><tr><th>Time</th><th>Plain state</th><th>Fixed-gate state</th><th>Plain local Jacobian</th><th>Gate local Jacobian</th><th>Plain sensitivity to h0</th><th>Gate sensitivity to h0</th></tr></thead>
      <tbody>{plain.map((value, t) => <tr key={t}><th scope="row">{t}</th><td>{String(value)}</td><td>{String(gate[t])}</td><td>{t ? String(jp[t - 1]) : 'Initial point'}</td><td>{t ? String(jg[t - 1]) : 'Initial point'}</td><td>{String(dp[t])}</td><td>{String(dg[t])}</td></tr>)}</tbody>
    </table></div>
    <p>Sensitivity is a signed derivative of state with respect to the common h0, not a gradient norm, loss or accuracy. The gate branch computes its own candidate from its own previous state. f is fixed; this is not a learned LSTM or GRU.</p>
  </section>;
}
