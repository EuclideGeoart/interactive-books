import { useRef } from 'preact/hooks';
import type { NumericalResult } from '../../platform/numerics';

interface Props { result: Extract<NumericalResult, { status: 'defined' }>; patchInputs: (values: Record<string, number>) => void }

export default function GeometryView({ result, patchInputs }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ pointerId: number; vector: 'a' | 'b' } | null>(null);
  const o = result.outputs;
  function move(event: PointerEvent) {
    const active = drag.current, plane = svg.current;
    if (!active || active.pointerId !== event.pointerId || !plane) return;
    const matrix = plane.getScreenCTM(); if (!matrix) return;
    // SVG's screen matrix includes preserveAspectRatio letterboxing and CSS sizing.
    const client = plane.createSVGPoint(); client.x = event.clientX; client.y = event.clientY;
    const point = client.matrixTransform(matrix.inverse());
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    patchInputs({ [`${active.vector}0`]: Math.max(-4, Math.min(4, point.x)), [`${active.vector}1`]: Math.max(-4, Math.min(4, -point.y)) });
    event.preventDefault();
  }
  function start(event: PointerEvent, vector: 'a' | 'b') {
    if (drag.current || !svg.current || event.button !== 0) return;
    drag.current = { pointerId: event.pointerId, vector };
    svg.current.setPointerCapture(event.pointerId); event.preventDefault();
  }
  function end(event: PointerEvent) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    if (svg.current?.hasPointerCapture(event.pointerId)) svg.current.releasePointerCapture(event.pointerId);
  }
  return <div aria-label="Interactive vector geometry">
    <p>Drag the labelled A or B endpoint. The four labelled numeric inputs above are equivalent keyboard controls, including when endpoints overlap. Dragging bounds both coordinates to the visible square [−4,4]; both enter the model in one edit.</p>
    <svg ref={svg} viewBox="-5 -5 10 10" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="iv17-plane-title" aria-describedby="iv17-plane-description"
      style={{ width: '100%', maxWidth: '40rem', height: 'auto', aspectRatio: '4 / 3', pointerEvents: 'none', touchAction: 'none', border: '1px solid currentColor' }}
      onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <title id="iv17-plane-title">Editable vectors A and B in a two dimensional plane</title>
      <desc id="iv17-plane-description">Horizontal axis is feature zero; vertical axis is feature one. Solid A and dashed B start at zero. Coordinate values and similarities are also supplied as text.</desc>
      <rect x="-4" y="-4" width="8" height="8" fill="none" stroke="currentColor" strokeDasharray=".08 .12" strokeWidth=".025" />
      <path d="M -4.4 0 H 4.4 M 0 -4.4 V 4.4" stroke="currentColor" strokeWidth=".035" />
      {[-4, -2, 2, 4].map(v => <g key={v} fill="currentColor" fontSize=".23"><text x={v} y=".35" textAnchor="middle">{v}</text><text x=".15" y={-v}>{v}</text></g>)}
      <text x="3.2" y=".7" fill="currentColor" fontSize=".25">feature 0</text><text x=".2" y="-4.65" fill="currentColor" fontSize=".25">feature 1</text>
      {(['a', 'b'] as const).map(v => <g key={v}>
        <path d={`M ${o[`${v}0`]} 0 V ${-o[`${v}1`]} H 0`} fill="none" stroke="currentColor" strokeWidth=".025" strokeDasharray=".07 .1" />
        <line x1="0" y1="0" x2={o[`${v}0`]} y2={-o[`${v}1`]} stroke={v === 'a' ? '#247bb1' : '#b95e19'} strokeWidth=".075" strokeDasharray={v === 'b' ? '.2 .1' : undefined} />
        <circle cx={o[`${v}0`]} cy={-o[`${v}1`]} r=".35" fill="transparent" aria-hidden="true" style={{ cursor: 'grab', pointerEvents: 'all' }} onPointerDown={e => start(e, v)} />
        <circle data-vector={v.toUpperCase()} role="img" aria-label={`Drag vector ${v.toUpperCase()} endpoint`} cx={o[`${v}0`]} cy={-o[`${v}1`]} r=".19" fill={v === 'a' ? '#247bb1' : '#b95e19'} stroke="currentColor" strokeWidth=".03" style={{ cursor: 'grab', pointerEvents: 'all' }} onPointerDown={e => start(e, v)} />
        <text x={o[`${v}0`] + .22} y={-o[`${v}1`] - .22} fill="currentColor" fontSize=".3">{v.toUpperCase()}</text>
      </g>)}
    </svg>
    <div class="table-scroll" tabIndex={0} role="region" aria-label="Vector endpoint coordinates and axis projections"><table><caption>Actual endpoint coordinates and projections onto the fixed axes</caption><thead><tr><th>Vector</th><th>Feature 0</th><th>Feature 1</th></tr></thead><tbody>{['a', 'b'].map(v => <tr key={v}><th scope="row">{v.toUpperCase()}</th><td>{String(o[`${v}0`])}</td><td>{String(o[`${v}1`])}</td></tr>)}</tbody></table></div>
    <p>Dot = {String(o.dot)}; distance = {String(o.distance)}; lengths = {String(o.normA)}, {String(o.normB)}.</p>
    <p role="status" aria-live="polite">{o.cosineAvailable === 1 ? `Cosine = ${o.cosine}` : 'Cosine unavailable: a zero vector has no direction. Dot and distance remain defined.'}</p>
  </div>;
}
