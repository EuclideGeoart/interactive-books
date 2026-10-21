import type { NumericalResult } from '../../platform/numerics';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
export default function DiagnosticPlot({ result }: { result: Defined }) {
  const rows = result.steps.filter(step => step.id.startsWith('sweep_'));
  const positiveLogs = rows.flatMap(step => {
    const r = step.outputs;
    return [r.comparisonValid === 1 ? r.absResidual : undefined, r.truncationMagnitude].filter((value): value is number => value !== undefined && value > 0).map(value => Math.log10(value));
  });
  const low = positiveLogs.length ? Math.min(...positiveLogs) : 0;
  const high = positiveLogs.length ? Math.max(...positiveLogs) : 0;
  const x = (h: number) => 60 + (Math.log10(h) + 16) / 16 * 540;
  const y = (error: number) => 175 - (Math.log10(error) - low) / (high - low || 1) * 125;
  const o = result.outputs;
  const selectedStatus = !o.selectedStepResolved ? 'Step unresolved: a perturbation rounded back to theta.' : o.selectedActivationBoundary ? 'Activation boundary: no accepted smooth residual comparison.' : 'Resolved smooth comparison; no validation pass is implied.';
  return <section aria-label="Actual epsilon sweep diagnostics">
    <h3>Selected h and diagnostic status</h3><p role="status">{selectedStatus}</p>
    <p>Selected h={o.selectedH}; analytical rule={o.analyticGradient}; central estimate={o.selectedCentral === undefined ? 'unavailable (lost perturbation)' : o.selectedCentral}; accepted absolute residual={o.selectedAbsResidual === undefined ? 'unavailable' : o.selectedAbsResidual}. {o.selectedTruncationMagnitude !== undefined && <>Independent theoretical quartic truncation magnitude={o.selectedTruncationMagnitude}.</>}</p>
    <figure>
      <svg viewBox="0 0 660 280" role="img" aria-labelledby="IV-11-sweep-title IV-11-sweep-desc" style={{ width: '100%', height: 'auto' }}>
        <title id="IV-11-sweep-title">Computed residual and theoretical truncation against perturbation h</title>
        <desc id="IV-11-sweep-desc">Horizontal axis is logarithmic h from 1e-16 to 1. Circles show positive computed residuals; crosses show theoretical quartic truncation magnitudes on the same positive logarithmic scale. ReLU has no quartic series. Squares on the separate zero lane mean an actual stored zero residual. Larger outlined markers identify the selected h. Invalid rows have no computed-residual marker; theoretical quartic markers may remain because the identity is real-arithmetic. The table explains each row.</desc>
        <path d="M60 30V200H600" fill="none" stroke="currentColor" />
        <text x="62" y="20" fill="currentColor">Magnitude (shared log scale for positive values)</text>
        <text x="60" y="220" fill="currentColor">h=1e-16</text><text x="555" y="220" fill="currentColor">h=1</text>
        <path d="M60 245H600" stroke="currentColor" stroke-dasharray="3 4" />
        <text x="60" y="272" fill="currentColor">Zero lane: residual square; truncation cross</text>
        {positiveLogs.length > 0 && <><text x="64" y="46" fill="currentColor">max positive=10^{high}</text><text x="64" y="194" fill="currentColor">min positive=10^{low}</text></>}
        {rows.filter(step => step.outputs.comparisonValid === 1).map(step => {
          const row = step.outputs, px = x(row.h), py = row.absResidual === 0 ? 245 : y(row.absResidual);
          return <g key={step.id}><title>{`h=${row.h}; stored absolute residual=${row.absResidual}${row.selected ? '; selected' : ''}`}</title>
            {row.absResidual === 0 ? <rect x={px - 3} y={py - 3} width="6" height="6" fill="currentColor" /> : <circle cx={px} cy={py} r="3" fill="currentColor" />}
            {row.selected === 1 && <circle cx={px} cy={py} r="8" fill="none" stroke="currentColor" stroke-width="2" />}
          </g>;
        })}
        {rows.filter(step => step.outputs.truncationMagnitude !== undefined).map(step => {
          const r = step.outputs, px = x(r.h), py = r.truncationMagnitude === 0 ? 245 : y(r.truncationMagnitude);
          return <g key={`truncation_${step.id}`}><title>{`h=${r.h}; theoretical truncation magnitude=${r.truncationMagnitude}${r.selected ? "; selected" : ""}`}</title><path d={`M${px - 4} ${py - 4}L${px + 4} ${py + 4}M${px - 4} ${py + 4}L${px + 4} ${py - 4}`} fill="none" stroke="currentColor" stroke-width="2" />{r.selected === 1 && <rect x={px - 8} y={py - 8} width="16" height="16" fill="none" stroke="currentColor" />}</g>;
        })}
      </svg>
      <figcaption>Every marker comes from an actual stored sweep row. Circles are computed residuals; crosses are theoretical quartic truncation magnitudes from stored rows. No ideal U curve is drawn. A stored zero residual reports binary64 equality, not proof of an exact derivative. Zero theoretical magnitudes use crosses in the zero lane. Unresolved and activation-boundary rows have no computed-residual marker and appear as text below; quartic theory may remain.</figcaption>
    </figure>
    <div class="table-scroll" tabIndex={0} role="region" aria-label="Epsilon sweep numerical table"><table>
      <caption>Fresh perturbed losses and actual diagnostics; selected row is explicitly labeled</caption>
      <thead><tr><th scope="col">h</th><th scope="col">theta+h</th><th scope="col">theta−h</th><th scope="col">L plus</th><th scope="col">L minus</th><th scope="col">Central</th><th scope="col">Absolute residual</th><th scope="col">Theoretical truncation magnitude</th><th scope="col">Status</th></tr></thead>
      <tbody>{rows.map((step, index) => {
        const r = step.outputs;
        return <tr key={step.id} aria-current={r.selected === 1 ? 'true' : undefined}>
          <th scope="row">{r.h}{r.selected === 1 && ' — selected h'}</th>
          {['thetaPlus', 'thetaMinus', 'lossPlus', 'lossMinus', 'central', 'absResidual', 'truncationMagnitude'].map(key => <td key={key}><output data-output={`sweep_${index}_${key}`}>{r[key] === undefined ? key === 'truncationMagnitude' ? 'Not a quartic loss' : 'Unavailable — see status' : String(r[key])}</output></td>)}
          <td>{step.explanation}</td>
        </tr>;
      })}</tbody>
    </table></div>
  </section>;
}
