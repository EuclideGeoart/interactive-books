import type { NumericalResult, StepRecord } from '../../platform/numerics';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export default function OptimizerView({ result, step, kind }: { result: Defined; step: StepRecord | undefined; kind: 'dataset' | 'memory' }) {
  const tensor = result.tensors.find(t => t.id === 'path')!;
  const path = Array.from({ length: tensor.shape[0] }, (_, i) => tensor.values.slice(3 * i, 3 * i + 3) as number[]);
  const minLoss = Math.min(...path.map(row => row[2])), maxLoss = Math.max(...path.map(row => row[2]));
  const points = path.map(row => `${60 + row[0] / (path.length - 1) * 520},${170 - (row[2] - minLoss) / (maxLoss - minLoss || 1) * 120}`).join(' ');
  const current = step?.outputs;
  return <section aria-label={kind === 'dataset' ? 'Deterministic dataset update path' : 'Optimizer state history'}>
    <h3>Selected trace state; controls remain starting inputs</h3>
    {current && <p>Current w before this operation: <output data-output="trace_currentW">{current.currentW}</output>. {current.nextW === undefined ? <>Initial full loss: {current.fullLoss}.</> : <>Next w: <output data-output="trace_nextW">{current.nextW}</output>; full loss before: {current.fullLossBefore}; full loss after: {current.fullLossAfter}.</>}
      {kind === 'memory' && <> Saved post-operation memory: velocity={current.velocity}, m={current.m}, v={current.v}, Adam timestep={current.t}.</>}
    </p>}
    <p>Changing a starting control recomputes the entire path from its starting parameter{kind === 'memory' ? ' and zero optimizer memory' : ' and the declared deterministic sample order'}. Reset example restores that complete initial setup. Seeking selects a stored operation; it does not resume a partial optimizer state.</p>
    <figure>
      <svg viewBox="0 0 640 240" role="img" aria-labelledby={`IV-${kind}-path-title IV-${kind}-path-desc`} style={{ width: '100%', height: 'auto' }}>
        <title id={`IV-${kind}-path-title`}>Actual full loss after each parameter update</title>
        <desc id={`IV-${kind}-path-desc`}>Horizontal axis: update number, including zero for the starting parameter. Vertical axis: linearly scaled full loss. Straight segments only join the actual computed points; intermediate values have not been measured. All coordinates are tabulated below.</desc>
        <path d="M60 35V190H580" fill="none" stroke="currentColor" /><text x="60" y="23" fill="currentColor">Full loss: min {minLoss}; max {maxLoss}</text>
        <polyline points={points} fill="none" stroke="currentColor" stroke-width="2" />
        {path.map(row => <g key={row[0]}><circle cx={60 + row[0] / (path.length - 1) * 520} cy={170 - (row[2] - minLoss) / (maxLoss - minLoss || 1) * 120} r="4" fill="currentColor"><title>{`Update ${row[0]}, w=${row[1]}, full loss=${row[2]}`}</title></circle><text x={60 + row[0] / (path.length - 1) * 520} y="211" text-anchor="middle" fill="currentColor">{row[0]}</text></g>)}
        <text x="260" y="234" fill="currentColor">Update number</text>
      </svg>
      <figcaption>Fresh objective values from the stored updates, including real increases. This authored toy supplies no general convergence or framework-performance claim.</figcaption>
    </figure>
    <div class="table-scroll" tabIndex={0} role="region" aria-label="Parameter and full loss trajectory"><table><caption>Actual parameter and full loss at every time point</caption><thead><tr><th scope="col">Updates completed</th><th scope="col">w</th><th scope="col">Full loss</th></tr></thead><tbody>{path.map(row => <tr key={row[0]}><th scope="row">{row[0]}</th><td><output data-output={`path_${row[0]}_w`}>{row[1]}</output></td><td><output data-output={`path_${row[0]}_loss`}>{row[2]}</output></td></tr>)}</tbody></table></div>
    <h3>{kind === 'dataset' ? 'Selected batches and every sample contribution' : 'Every moment, correction factor and denominator'}</h3>
    <p>{kind === 'dataset' ? 'batchLoss is the selected batch mean before the move. fullLossAfter always uses both samples after the move. sampleSelected flags identify membership; raw sample gradients precede the one division by divisor.' : 'Old memory, new contributions and post-update memory are stored separately. Inactive memory stays zero. Adam t increases before correction; epsilon is added outside the square root.'} Delta is the amount subtracted; parameterChange is the signed move.</p>
    {result.steps.filter(item => item.id.startsWith('update_')).map(item => <details key={item.id} open={item.id === step?.id}><summary>{item.label}: full numerical record</summary><p>{item.equation}</p><div class="table-scroll" tabIndex={0} role="region" aria-label={`${item.label} numerical record`}><table><caption>{item.label}: stored binary64 operands and results</caption><thead><tr><th scope="col">Quantity</th><th scope="col">Value</th></tr></thead><tbody>{Object.entries(item.outputs).map(([key, value]) => <tr key={key}><th scope="row">{key}</th><td><output data-output={`trace_${item.id}_${key}`}>{String(value)}</output></td></tr>)}</tbody></table></div></details>)}
  </section>;
}
