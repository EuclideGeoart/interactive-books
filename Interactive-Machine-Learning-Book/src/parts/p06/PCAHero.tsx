import { useRef, useState } from 'preact/hooks';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { IdScope, useScopedId } from '../../ui/ids';
import { HERO_BEATS, HERO_CLOUD, HERO_FIT, HERO_HOLDS, HERO_TIMELINE as tl, PC1_ANGLE, PC2_ANGLE, fold, heroFrame, spread, type HeroFrame } from './hero';
import type { Vec2 } from './model/pca';
import '../../ui/motion/motion.css';
import './hero.css';

const O = 280, S = 58, L = 7; // plot origin (px), px per unit, half-length of drawn lines (units)
const px = (v: Vec2) => [O + S * v[0], O - S * v[1]] as const;
const lineEnds = (angle: number, half = L, c: Vec2 = [0, 0]) => {
  const [x1, y1] = px([c[0] - half * Math.cos(angle), c[1] - half * Math.sin(angle)]), [x2, y2] = px([c[0] + half * Math.cos(angle), c[1] + half * Math.sin(angle)]);
  return { x1, y1, x2, y2 };
};
const [L1, L2] = HERO_FIT.eigenvalues, RETAINED = L1 / (L1 + L2);
const CX = (theta: number) => 44 + theta / Math.PI * 336, CY = (v: number) => 206 - v / (L1 * 1.08) * 176;
const curvePath = (upTo: number) => {
  const steps = Math.max(1, Math.round(120 * upTo / Math.PI)); let d = '';
  for (let i = 0; i <= steps; i++) { const th = upTo * i / steps; d += `${i ? 'L' : 'M'}${CX(th).toFixed(1)} ${CY(spread(th)).toFixed(1)}`; }
  return d;
};
const deg = (theta: number) => Math.round(fold(theta) * 180 / Math.PI) % 180;
const lineGap = (a: number, b: number) => { const d = Math.abs(fold(a) - fold(b)); return Math.min(d, Math.PI - d); };
const f2 = (v: number) => v.toFixed(2);

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null);
  const head = usePlayhead(tl.total, { holds: HERO_HOLDS, autoplayRef: root, initial: tl.end('center') });
  const [guess, setGuess] = useState<number | null>(null), [explore, setExplore] = useState<number | null>(null);
  const frame: HeroFrame = heroFrame(head.t, explore);
  const dragging = useRef<number | null>(null); // the one pointer that owns the drag
  const mode = frame.explorable ? 'explore' : head.t <= tl.end('center') + 1e-9 ? 'guess' : null;
  const live = guess !== null && head.t >= tl.end('settle') && !frame.explorable
    ? `${frame.caption} Your guess was ${Math.round(lineGap(guess, PC1_ANGLE) * 180 / Math.PI)}° from PC1.` : frame.caption;

  function aim(event: PointerEvent) {
    const box = svg.current!.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width * 560 - O) / S, y = (O - (event.clientY - box.top) / box.height * 560) / S;
    if (Math.hypot(x - frame.mean.at[0], y - frame.mean.at[1]) < .2) return;
    const c = frame.mean.at, angle = fold(Math.atan2(y - c[1], x - c[0])); // angles are measured about the displayed mean
    if (mode === 'guess') { head.claim(); setGuess(angle); } else if (mode === 'explore') setExplore(angle);
  }
  /** Reduced motion: chips and "Next" land on a beat's finished state. With motion: chips replay that beat. */
  function goTo(i: number) {
    setExplore(null);
    const beat = HERO_BEATS[i]!;
    if (head.motionAllowed) { head.seek(tl.start(beat.id)); head.play(); } else { head.pause(); head.seek(tl.end(beat.id)); }
  }
  function next() { goTo(Math.min(HERO_BEATS.length - 1, frame.beat + (head.t >= tl.end(HERO_BEATS[frame.beat]!.id) - 1e-9 ? 1 : 0))); }
  const angleValue = mode === 'explore' ? explore ?? PC1_ANGLE : guess ?? 0;

  return <div ref={root} class="hero-scene" data-hero-scene="pca-spread" data-scene-time={head.t.toFixed(3)} data-beat={HERO_BEATS[frame.beat]!.id}
    data-playing={head.playing} data-guess={guess ?? undefined} data-pc1-angle={PC1_ANGLE} data-retained={RETAINED}>
    <div class="hero-grid">
      <svg ref={svg} class="hero-plot" viewBox="0 0 560 560" role="img" aria-labelledby={`${uid}-t ${uid}-d`} data-mode={mode ?? 'watch'}
        onPointerDown={event => { if (!mode || dragging.current !== null) return; dragging.current = event.pointerId; (event.currentTarget as SVGSVGElement).setPointerCapture(event.pointerId); aim(event); }}
        onPointerMove={event => { if (dragging.current === event.pointerId) aim(event); }}
        onPointerUp={event => { if (dragging.current === event.pointerId) dragging.current = null; }}
        onPointerCancel={event => { if (dragging.current === event.pointerId) dragging.current = null; }}
        onLostPointerCapture={event => { if (dragging.current === event.pointerId) dragging.current = null; }}>
        <title id={`${uid}-t`}>Twenty-four observations and candidate lines through their mean</title>
        <desc id={`${uid}-d`}>{live}</desc>
        <defs><clipPath id={`${uid}-clip`}><rect x="10" y="10" width="540" height="540" rx="6" /></clipPath></defs>
        <g class="hero-axes" aria-hidden="true"><line x1="10" y1={O} x2="550" y2={O} /><line x1={O} y1="10" x2={O} y2="550" /></g>
        <g clip-path={`url(#${uid}-clip)`} aria-hidden="true">
          {guess !== null && <g class="hero-guess" data-guess-line><line {...lineEnds(guess, L, frame.mean.at)} />
            <text x={px([frame.mean.at[0] + 3.6 * Math.cos(guess), frame.mean.at[1] + 3.6 * Math.sin(guess)])[0] + 8}
              y={px([frame.mean.at[0] + 3.6 * Math.cos(guess), frame.mean.at[1] + 3.6 * Math.sin(guess)])[1] - 8}>your guess</text></g>}
          {frame.pc2 > 0 && <line class="hero-pc2" data-pc2 {...lineEnds(PC2_ANGLE, L * frame.pc2)} />}
          {frame.pc1 > 0 && <g class="hero-pc1" data-pc1 style={{ opacity: frame.pc1 }}><line {...lineEnds(PC1_ANGLE)} />
            <text x={px([4.2 * Math.cos(PC1_ANGLE), 4.2 * Math.sin(PC1_ANGLE)])[0] + 8} y={px([4.2 * Math.cos(PC1_ANGLE), 4.2 * Math.sin(PC1_ANGLE)])[1] + 22}>PC1</text></g>}
          {frame.line && frame.shadows.opacity > 0 && <line class="hero-spread" data-spread-bar style={{ opacity: .55 * frame.shadows.opacity * frame.line.opacity }}
            {...lineEnds(frame.line.angle, Math.sqrt(spread(frame.line.angle)))} />}
          {frame.line && <line class="hero-candidate" data-candidate data-angle={frame.line.angle} style={{ opacity: frame.line.opacity }} {...lineEnds(frame.line.angle)} />}
          {frame.shadows.opacity > 0 && <g class="hero-shadows" style={{ opacity: frame.shadows.opacity }}>
            {frame.shadows.at.map((s, i) => { const [x1, y1] = px(frame.points[i]!.at), [x2, y2] = px(s); return <g key={i}>
              {frame.residuals === 0 && <line class="hero-drop" x1={x1} y1={y1} x2={x2} y2={y2} />}
              <rect class="hero-shadow" x={x2 - 4.5} y={y2 - 4.5} width="9" height="9" /></g>; })}
          </g>}
          {frame.residuals > 0 && <g class="hero-residuals" style={{ opacity: frame.residuals }}>
            {HERO_FIT.centered.map((c, i) => { const [x1, y1] = px(c), [x2, y2] = px(frame.points[i]!.at); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />; })}</g>}
          {frame.points.map(p => { const [cx, cy] = px(p.at); return <circle key={p.id} class="hero-point" cx={cx} cy={cy} r={6.5 * Math.max(0, p.scale)} />; })}
          {frame.mean.opacity > 0 && <path class="hero-mean" style={{ opacity: frame.mean.opacity }}
            d={`M ${px(frame.mean.at)[0] - 10} ${px(frame.mean.at)[1]} h 20 M ${px(frame.mean.at)[0]} ${px(frame.mean.at)[1] - 10} v 20`} />}
        </g>
        {mode && <text class="hero-hint" x="22" y="540" aria-hidden="true">{mode === 'guess' ? 'Drag to place your guess' : 'Drag to turn the line'}</text>}
      </svg>
      <div class="hero-side">
        <p class="hero-step" aria-hidden="true">{frame.beat + 1} / {HERO_BEATS.length} · {HERO_BEATS[frame.beat]!.label}</p>
        <p class="hero-caption" data-hero-caption aria-live="polite">{live}</p>
        <svg class={`hero-curve${frame.curve.opacity === 0 ? ' is-idle' : ''}`} viewBox="0 0 400 250" role="img" aria-hidden={frame.curve.opacity === 0 ? 'true' : undefined} data-curve-label
          aria-label={['Variance of the shadows against line angle.', frame.pc1 > 0 ? `Peak PC1 at ${deg(PC1_ANGLE)}°, λ₁ ${f2(L1)}.` : '', frame.pc2 > 0 ? `Trough PC2 at ${deg(PC2_ANGLE)}°, λ₂ ${f2(L2)}.` : ''].filter(Boolean).join(' ')}
          style={{ opacity: frame.curve.opacity }}>
          <g class="hero-axes"><line x1="44" y1="206" x2="384" y2="206" /><line x1="44" y1="22" x2="44" y2="206" /></g>
          <g class="hero-ticks">{[0, 45, 90, 135, 180].map(d => <text key={d} x={CX(d * Math.PI / 180)} y="226" text-anchor="middle">{d}°</text>)}
            <text x="214" y="246" text-anchor="middle">line angle θ</text>
            <text x="14" y="114" text-anchor="middle" transform="rotate(-90 14 114)"><tspan class="v">v</tspan>ᵀC<tspan class="v">v</tspan></text></g>
          {guess !== null && <line class="hero-guess-mark" x1={CX(guess)} x2={CX(guess)} y1="22" y2="206" />}
          {frame.pc1 > 0 && <g class="hero-peak" style={{ opacity: frame.pc1 }}><line x1={CX(PC1_ANGLE)} x2={CX(PC1_ANGLE)} y1={CY(L1)} y2="206" />
            <text x={CX(PC1_ANGLE)} y={CY(L1) - 10} text-anchor="middle">λ₁ = {f2(L1)}</text></g>}
          {frame.pc2 > 0 && <g class="hero-trough" style={{ opacity: frame.pc2 }}><line x1={CX(PC2_ANGLE)} x2={CX(PC2_ANGLE)} y1={CY(L2)} y2="206" />
            <text x={CX(PC2_ANGLE)} y={CY(L2) - 10} text-anchor="middle">λ₂ = {f2(L2)}</text></g>}
          <path class="hero-trace" d={curvePath(frame.curve.upTo)} />
          {frame.curve.dot !== null && <circle class="hero-dot" data-curve-dot data-spread={spread(frame.curve.dot)} cx={CX(frame.curve.dot)} cy={CY(spread(frame.curve.dot))} r="7" />}
        </svg>
        <div class={`hero-bar${frame.retainedBar === 0 ? ' is-idle' : ''}`} aria-hidden={frame.retainedBar === 0} style={{ opacity: Math.min(1, frame.retainedBar * 3) }}>
          <div class="hero-bar-track"><span class="kept" style={{ width: `${RETAINED * frame.retainedBar * 100}%` }} />
            <span class="lost" style={{ width: `${(1 - RETAINED) * frame.retainedBar * 100}%` }} /></div>
          <p>λ₁ / (λ₁ + λ₂) = <strong data-retained-value>{f2(RETAINED)}</strong> kept · {f2(1 - RETAINED)} lost</p>
        </div>
        {frame.explorable && explore !== null && <p class="hero-readout" data-explore-readout>θ = {deg(explore)}° · vᵀCv = {f2(spread(explore))} ({Math.round(spread(explore) / L1 * 100)}% of λ₁)</p>}
      </div>
    </div>
    <div class="hero-controls">
      {head.motionAllowed
        ? <button type="button" class="hero-play" onClick={() => { setExplore(null); head.toggle(); }} data-hero-play>
          {head.playing ? 'Pause' : head.t >= tl.total ? 'Replay' : Math.abs(head.t - tl.end('center')) < 1e-6 ? (guess === null ? 'Skip guess · continue' : 'Show me') : 'Play'}</button>
        : <button type="button" class="hero-play" onClick={next} data-hero-next disabled={head.t >= tl.total}>Next step</button>}
      <label class="hero-scrub"><span>Scene time</span>
        <input type="range" min="0" max={tl.total} step="0.05" value={head.t} aria-valuetext={`${head.t.toFixed(1)} of ${tl.total} seconds, ${HERO_BEATS[frame.beat]!.label}`}
          onInput={event => { setExplore(null); head.pause(); head.seek(Number(event.currentTarget.value)); }} data-hero-scrub /></label>
      {mode && <label class="hero-angle"><span>{mode === 'guess' ? 'Your guess' : 'Line angle'} · {deg(angleValue)}°</span>
        <input type="range" min="0" max="179" step="1" value={deg(angleValue)} data-hero-angle
          onInput={event => { const a = Number(event.currentTarget.value) * Math.PI / 180; if (mode === 'guess') { head.claim(); setGuess(a); } else setExplore(a); }} /></label>}
      <ol class="hero-chips" aria-label="Scene steps">{HERO_BEATS.map((b, i) =>
        <li key={b.id}><button type="button" aria-current={i === frame.beat ? 'step' : undefined} data-hero-chip={b.id} onClick={() => goTo(i)}>{i + 1}. {b.label}</button></li>)}</ol>
    </div>
    <p class="hero-provenance">{HERO_CLOUD.length} seeded synthetic observations (seed 30). Covariance, λ₁, λ₂ and PC1 come from the same <code>pca</code> model as the lab below.</p>
  </div>;
}
export default function PCAHero({ scope }: { scope: string }) { return <IdScope name={scope}><Scene /></IdScope>; }
