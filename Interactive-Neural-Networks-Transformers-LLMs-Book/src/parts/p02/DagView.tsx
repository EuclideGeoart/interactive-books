import { useState } from 'preact/hooks';
import type { NumericalResult, StepRecord } from '../../platform/numerics';
import { DAG_EDGES, REVERSE_EDGES, adjointKey } from './model/dag';

const positions: Record<string, [number, number]> = { w: [65, 60], x: [65, 190], q: [245, 120], b: [245, 320], r: [425, 60], s: [425, 210], prediction: [605, 120], y: [605, 320], error: [775, 120], loss: [945, 120] };
const paths: Record<string, string> = {
  q_w: 'M105 60 L205 110', q_x: 'M105 190 L205 130', r_q: 'M285 110 L385 60', r_b: 'M280 310 L395 85',
  s_left: 'M285 125 Q345 120 390 193', s_right: 'M275 142 Q320 250 385 220',
  prediction_r: 'M465 60 L565 110', prediction_s: 'M465 210 L565 130', error_prediction: 'M650 120 L735 120',
  error_y: 'M645 315 L755 145', loss_error: 'M815 120 L905 120',
};
export default function DagView({ result, step, reverse = false }: { result: Extract<NumericalResult, { status: 'defined' }>; step: StepRecord | undefined; reverse?: boolean }) {
  const [inspected, setInspected] = useState<string>('s_left');
  const o = result.outputs;
  const edge = DAG_EDGES.find(edge => edge.id === inspected)!;
  const active = step?.id.replace(/^(local_|reverse_)/, '');
  const prefix = reverse ? 'IV-07' : 'IV-06';
  return <div class="dag-view">
    <h3>{reverse ? 'Reverse accumulation on the actual DAG' : 'Forward values and operand edges'}</h3>
    <p>One stored q has three outgoing edges: r_q, s_left and s_right. Each line names an operand slot. The highlighted trace edge follows Calculation step; Inspect operand edge selects a separate edge to examine.</p>
    <label for={`${prefix}-edge`}>Inspect operand edge <select id={`${prefix}-edge`} value={inspected} onChange={event => setInspected(event.currentTarget.value)}>{DAG_EDGES.map(item => <option key={item.id} value={item.id}>{item.id}: {item.source} → {item.target}</option>)}</select></label>
    <p data-edge-detail={edge.id}><strong>{edge.id}</strong>: {edge.formula}; local factor = <output>{String(o[`local_${edge.id}`])}</output>. {reverse ? `Completed reverse contribution = ${o[`contribution_${edge.id}`]}; accumulator ${o[`before_${edge.id}`]} → ${o[`after_${edge.id}`]}.` : 'Hold the other operand fixed; this is an edge sensitivity, not a total loss gradient.'}</p>
    <div class="table-scroll" tabIndex={0} role="region" aria-label={`${prefix} computational graph`}>
      <svg viewBox="0 0 1010 390" role="img" aria-labelledby={`${prefix}-graph-title ${prefix}-graph-description`} style={{ minWidth: '48rem', width: '100%', color: 'var(--ink, currentColor)' }}>
        <title id={`${prefix}-graph-title`}>{reverse ? 'Reverse contributions on a shared scalar DAG' : 'Scalar DAG with two distinct square operand edges'}</title>
        <desc id={`${prefix}-graph-description`}>w and x produce q. q feeds r once and s twice, through s_left and s_right. r also reads b. r and s produce prediction; prediction minus y produces error; half its square produces loss. Values and edge factors are listed in the tables below.</desc>
        <defs><marker id={`${prefix}-arrow`} viewBox="0 0 10 10" refX={reverse ? 1 : 9} refY="5" markerWidth="6" markerHeight="6" orient={reverse ? 'auto-start-reverse' : 'auto'}><path d="M0 0 L10 5 L0 10 z" fill="currentColor" /></marker></defs>
        {DAG_EDGES.map(item => <g key={item.id} data-edge={item.id}>
          <path d={paths[item.id]} fill="none" stroke="currentColor" strokeWidth={active === item.id ? 4 : 1.5} strokeDasharray={inspected === item.id ? '6 3' : undefined} markerEnd={reverse ? undefined : `url(#${prefix}-arrow)`} markerStart={reverse ? `url(#${prefix}-arrow)` : undefined} />
        </g>)}
        {Object.entries(positions).map(([node, [cx, cy]]) => <g key={node} data-node={node}>
          <rect x={cx - 43} y={cy - 25} width="86" height={reverse ? 69 : 51} rx="8" fill="var(--paper, Canvas)" stroke="currentColor" />
          <text x={cx} y={cy - 7} textAnchor="middle" fontSize="13">{node}</text>
          <text x={cx} y={cy + 13} textAnchor="middle" fontSize="12">{String(o[node])}</text>
          {reverse && <text x={cx} y={cy + 32} textAnchor="middle" fontSize="11">adj={String(o[adjointKey(node)])}</text>}
        </g>)}
        <text x="310" y="168" fontSize="12">s_left</text><text x="300" y="252" fontSize="12">s_right</text>
        <text x="10" y="375" fontSize="12">{reverse ? 'Arrows point backward; node adjoints summarize the completed pass. The table records partial sums.' : 'Arrows point from stored input values toward their consumers.'}</text>
      </svg>
    </div>
    <p>{reverse ? 'Graph adjoints are final totals, including steps beyond the current selection. Use the reverse table and selected trace outputs for intermediate accumulators.' : 'Node values are the complete forward calculation. Local derivative steps inspect one edge without changing those values.'}</p>
    <div class="table-scroll" tabIndex={0} role="region" aria-label={`${prefix} forward node values`}><table><caption>Stored node values, logical shape [1,1]</caption><thead><tr><th>Node</th><th>Value</th>{reverse && <th>Final loss adjoint</th>}</tr></thead><tbody>{Object.keys(positions).map(node => <tr key={node}><th scope="row">{node}</th><td><output data-output={`node_${node}`}>{String(o[node])}</output></td>{reverse && <td><output data-output={`final_${adjointKey(node)}`}>{String(o[adjointKey(node)])}</output></td>}</tr>)}</tbody></table></div>
    <div class="table-scroll" tabIndex={0} role="region" aria-label={`${prefix} local derivative table`}><table><caption>One local factor for each operand edge</caption><thead><tr><th>Edge / operand ID</th><th>Stored source → consumer</th><th>Partial derivative</th><th>Local factor</th></tr></thead><tbody>{DAG_EDGES.map(item => <tr key={item.id} aria-current={active === item.id ? 'step' : undefined}><th scope="row">{item.id}{active === item.id ? ' (selected step)' : ''}</th><td>{item.source} → {item.target}</td><td>{item.formula}</td><td><output data-output={`local_${item.id}`}>{String(o[`local_${item.id}`])}</output></td></tr>)}</tbody></table></div>
    {reverse && <div class="table-scroll" tabIndex={0} role="region" aria-label="Reverse accumulation table"><table><caption>Reverse pass: each contribution is added exactly once, in declared order</caption><thead><tr><th>Edge</th><th>Downstream adjoint</th><th>Local factor</th><th>Contribution</th><th>Accumulator before</th><th>Accumulator after</th></tr></thead><tbody>{REVERSE_EDGES.map(id => {
      const saved = result.steps.find(item => item.id === `reverse_${id}`)!;
      return <tr key={id} aria-current={active === id ? 'step' : undefined}><th scope="row">{id}{active === id ? ' (selected step)' : ''}</th><td>{String(saved.inputs.downstreamAdjoint)}</td><td>{String(saved.inputs.localFactor)}</td><td><output data-output={`contribution_${id}`}>{String(saved.outputs.contribution)}</output></td><td>{String(saved.inputs.prior)}</td><td><output data-output={`after_${id}`}>{String(saved.outputs.accumulator)}</output></td></tr>;
    })}</tbody></table></div>}
  </div>;
}
