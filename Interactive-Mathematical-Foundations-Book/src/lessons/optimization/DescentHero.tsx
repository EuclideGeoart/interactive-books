import { useEffect, useRef, useState } from 'preact/hooks';
import { rationalForm } from '../../math/quantity/exactform';
import { toNumber, type Rational } from '../../math/quantity/rational';
import { worldToScreen, type Point } from '../../platform/geometry/viewport';
import type { Grid, ParamSpec } from '../../platform/params';
import { IdScope, useScopedId } from '../../ui/ids';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { CoordinatePlane } from '../../ui/plane/CoordinatePlane';
import { DragPoint } from '../../ui/plane/DragPoint';
import { usePlane } from '../../ui/plane/PlaneContext';
import { Arrow, Dot, PlaneLabel, RightAngle } from '../../ui/plane/primitives';
import { GD_BEATS, GD_CASES, GD_ETA, GD_FIRST, GD_HOLDS, GD_START, GD_STEPS, GD_STOPS, GD_TIMELINE as tl, along, caseRest, exactLoss, gdFrame, regime, gradient, loss, toPt, walk, type R2 } from './descent-hero';
import '../../ui/motion/motion.css';
import '../linear-algebra/transform-hero.css';
import './descent-hero.css';

/** Wide and short, like the valley: η∇L from θ₀ and the η = 0.52 blow-up both stay inside. */
const WINDOW = { xMin: -3.4, xMax: 3.6, yMin: -2.2, yMax: 2.8 };
const LEVELS = [.25, 1, 2.25, 4, 6.25, 9, 12.25, 16];
const spec = (id: string, name: string, symbol: string, min: number, max: number): ParamSpec =>
  ({ id, name, symbolTex: symbol, symbolText: symbol, domain: { min, max }, default: 0, step: .2, maxDecimals: 1, onInvalid: 'reject' });
const SX = spec('gx', 'horizontal coordinate', 'x', -3.2, 3.4), SY = spec('gy', 'vertical coordinate', 'y', -2, 2.6);
const GRID: Grid = { kind: 'lattice', step: .2 };
const num = (x: number) => (Number.isInteger(x) ? String(x) : String(Number(x.toFixed(4)))).replace('-', '−');
const ptext = (p: Point) => `(${num(p.x)}, ${num(p.y)})`;
/** Table cell: the exact value when it is short, otherwise ≈ to 4 decimals (the book's = / ≈ convention). */
const cell = (r: Rational) => { const t = rationalForm(r).text; return /\.\d{5,}/.test(t) || t.length > 9 ? `≈ ${num(Number(toNumber(r).toFixed(4)))}` : t; };
const ctext = (p: R2) => `(${cell(p[0])}, ${cell(p[1])})`;
const rtext = (p: R2) => `(${rationalForm(p[0]).text}, ${rationalForm(p[1]).text})`;

/** Level sets L = c of x²/2 + 2y²: ellipses with semi-axes √(2c) and √(c/2). */
function Contours({ opacity, mark }: { opacity: number; mark: number | null }) {
  const { vp } = usePlane();
  if (opacity <= 0) return null;
  const ellipse = (c: number) => Array.from({ length: 73 }, (_, i) => {
    const a = (i / 72) * 2 * Math.PI, p = worldToScreen(vp, { x: Math.sqrt(2 * c) * Math.cos(a), y: Math.sqrt(c / 2) * Math.sin(a) });
    return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ') + 'Z';
  return <g aria-hidden="true" style={{ opacity }}>
    {LEVELS.map(c => <path key={c} class="dh-contour" d={ellipse(c)} />)}
    {mark !== null && mark > 1e-6 && <path class="dh-contour is-mark" d={ellipse(mark)} />}
    <circle class="dh-min" {...(p => ({ cx: p.x, cy: p.y }))(worldToScreen(vp, { x: 0, y: 0 }))} r={4} />
  </g>;
}

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null);
  const head = usePlayhead(tl.total, { holds: GD_HOLDS, autoplayRef: root, initial: tl.end('guess') });
  const [guess, setGuess] = useState<Point | null>(null), [hydrated, setHydrated] = useState(false);
  const [start, setStart] = useState<Point>({ x: GD_START[0], y: GD_START[1] }), [eta, setEta] = useState(GD_ETA), [said, setSaid] = useState('');
  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    const node = root.current; if (!node) return undefined;
    node.addEventListener('focusin', head.claim); node.addEventListener('pointerdown', head.claim);
    return () => { node.removeEventListener('focusin', head.claim); node.removeEventListener('pointerdown', head.claim); };
  }, [head.claim]);

  const f = gdFrame(head.t, { start: [start.x, start.y], eta });
  const beat = GD_BEATS[f.beat]!, id = beat.id;
  const exact = walk(f.start, f.eta), pts = exact.map(toPt);
  const here = along(pts, f.steps), k = Math.floor(f.steps + 1e-9);
  const theta0 = pts[0]!, g0 = gradient(theta0), eg = { x: f.eta * g0.x, y: f.eta * g0.y };
  const atHold = Math.abs(head.t - tl.end('guess')) < 1e-6;
  const mode = f.explorable ? 'explore' : f.guessable ? 'guess' : null;
  const revealed = head.t > tl.start('step') || f.explorable;
  const lastLoss = exactLoss(exact[Math.min(k, GD_STEPS)]!);
  const showTable = f.atRest && (id === 'descend' || id === 'cases' || f.explorable) && f.steps >= GD_STEPS;
  // Tangent of the contour through θ₀ (perpendicular to the gradient), for the right-angle mark.
  const tangent = { x: theta0.x - g0.y * .3 / Math.hypot(g0.x, g0.y), y: theta0.y + g0.x * .3 / Math.hypot(g0.x, g0.y) };

  let caption = f.caption;
  if (guess && id === 'read') {
    const gap = Math.hypot(guess.x - GD_FIRST.x, guess.y - GD_FIRST.y);
    caption += gap < 1e-9 ? ' Your guess was exactly right.' : ` Your guess ${ptext(guess)} was ${gap.toFixed(2)} away.`;
  }
  const description = !f.atRest ? 'The walk is moving; values return when it stops.'
    : f.explorable || showTable ? `Gradient descent with η = ${num(f.eta)} from θ₀ = ${ptext(theta0)}: ${exact.map((p, i) => `θ${i} = ${rtext(p)}`).join(', ')}. Final loss ${rationalForm(exactLoss(exact[GD_STEPS]!)).text}.`
    : revealed ? `θ₀ = ${ptext(theta0)} with loss ${num(loss(theta0))}; one step reaches θ₁ = ${rtext(exact[1]!)} with loss ${rationalForm(exactLoss(exact[1]!)).text}.`
    : `Contour map of L = x²/2 + 2y² around the minimum at the origin. θ₀ = ${ptext(theta0)}, loss ${num(loss(theta0))}${f.gradient >= 1 ? `; the gradient there is ${ptext(g0)}, perpendicular to the contour` : ''}.`;

  function goTo(i: number) {
    const b = GD_BEATS[i]!;
    if (head.motionAllowed) { head.seek(tl.start(b.id)); head.play(); } else { head.pause(); head.seek(b.id === 'cases' ? caseRest(0) : tl.end(b.id)); }
  }
  const nextStop = GD_STOPS.find(stop => stop > head.t + 1e-9);
  const next = () => { if (nextStop !== undefined) { head.pause(); head.seek(nextStop); } };
  const lockGuess = (at: Point) => { head.claim(); setGuess(at); setSaid(`Guess locked at ${ptext(at)}.`); };
  const report = (s: Point, e: number) => { const w = walk([s.x, s.y], e); setSaid(`η = ${num(e)} from ${ptext(s)}: after ${GD_STEPS} steps θ = ${rtext(w[GD_STEPS]!)}, loss ${rationalForm(exactLoss(w[GD_STEPS]!)).text}.`); };
  const guessAt = guess ?? theta0;
  const kind = regime(f.eta), diverging = kind === 'diverges';

  return <div ref={root} class="hero-scene th-scene gd-scene" data-hero-scene="descent" data-stage="hero-descent" data-hydrated={hydrated} data-scene-time={head.t.toFixed(3)} data-beat={id}
    data-playing={head.playing} data-guess={guess ? `${guess.x},${guess.y}` : undefined} data-at-rest={f.atRest} data-case={f.held?.id}>
    <p class="hero-step" aria-hidden="true">{f.beat + 1} / {GD_BEATS.length} · {beat.label}</p>
    <p class="hero-caption" data-hero-caption aria-live="polite">{caption}</p>
    <div class="th-grid-layout">
      <div class="th-plane">
        <CoordinatePlane window={WINDOW} label="Contour map of the loss and the gradient-descent walk" description={description}>
          <Contours opacity={f.contours} mark={f.atRest && f.steps > 0 ? loss(pts[Math.min(k, GD_STEPS)]!) : f.gradient > 0 || id === 'map' ? loss(theta0) : null} />
          {f.gradient > 0 && <>
            {/* Drawn as η∇L, so the step −η∇L is exactly this arrow flipped. */}
            <Arrow from={theta0} to={{ x: theta0.x + eg.x * f.gradient, y: theta0.y + eg.y * f.gradient }} role="y" width={3} name="gradient" />
            {f.gradient >= 1 && <><RightAngle corner={theta0} towardA={tangent} towardB={{ x: theta0.x + eg.x, y: theta0.y + eg.y }} size={11} />
              <PlaneLabel at={{ x: theta0.x + eg.x, y: theta0.y + eg.y }} dx={-30} dy={-4} role="y" math>η∇L</PlaneLabel></>}</>}
          {f.steps > 0 && pts.slice(0, Math.min(GD_STEPS, Math.ceil(f.steps - 1e-9))).map((p, i) => {
            const to = i + 1 <= f.steps ? pts[i + 1]! : here;
            return Math.hypot(to.x - p.x, to.y - p.y) > .02 ? <Arrow key={i} from={p} to={to} role={diverging ? 'caution' : 'primary'} width={i === 0 ? 4 : 3} name={`step-${i}`} /> : null;
          })}
          {f.steps > 0 && pts.slice(1, k + 1).map((p, i) => <Dot key={i} at={p} radius={3} role={diverging ? 'caution' : 'primary'} />)}
          <Dot at={theta0} radius={5.5} role="primary" />
          {f.atRest && <PlaneLabel at={theta0} dx={theta0.x >= 0 ? 22 : -22} dy={14} role="primary" math>θ₀</PlaneLabel>}
          {f.atRest && id === 'read' && <PlaneLabel at={pts[1]!} dx={-22} dy={14} role="primary" math>θ₁</PlaneLabel>}
          {guess && mode !== 'guess' && (id === 'step' || id === 'read') && <GuessRing at={guess} />}
          {mode === 'guess' && <g onKeyDown={(event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); lockGuess(guessAt); } }}>
            <DragPoint role="derived" value={guessAt} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-guess-hint`} label={`Your guess for θ₁ ${ptext(guessAt)}`}
              onChange={at => { head.claim(); setGuess(at); }} onCommit={lockGuess} /></g>}
          {mode === 'explore' && <DragPoint role="primary" value={start} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-hint`} label={`Start θ₀ ${ptext(start)}`}
            onChange={setStart} onCommit={at => report(at, eta)} />}
        </CoordinatePlane>
        <p id={`${uid}-hint`} class="sr-only">Drag the point, or focus it and use the arrow keys; each press moves 0.2.</p>
        <p id={`${uid}-guess-hint`} class="sr-only">Drag the point, or use the arrow keys (0.2 per press). Press Enter to lock in the point where it is.</p>
        <p class="sr-only" aria-live="polite" data-hero-said>{said}</p>
      </div>
      <div class={`th-board${f.highlight > 0 ? ' is-highlight' : ''}`} data-board>
        <div class="th-row gd-given"><span>L = x²/2 + 2y²</span><span>η = <strong class="role-primary" data-eta>{num(f.eta)}</strong></span></div>
        <div class="th-equation" data-equation={!f.atRest ? 'moving' : showTable ? `θ${GD_STEPS}=${rtext(exact[GD_STEPS]!)}` : revealed ? rtext(exact[1]!) : 'question'}>
          {!f.atRest ? <span>θ follows −η∇L…</span>
            : showTable ? <table class="gd-table" data-walk><thead><tr><th scope="col">k</th><th scope="col">θₖ</th><th scope="col">L(θₖ)</th></tr></thead>
              <tbody>{exact.map((p, i) => <tr key={i}><td>{i}</td><td>{ctext(p)}</td><td>{cell(exactLoss(p))}</td></tr>)}</tbody></table>
            : revealed ? <span>θ₁ = <span class="role-primary">{ptext(theta0)}</span> − {num(f.eta)}·<span class="role-y">{ptext(g0)}</span> = <strong class="role-primary th-result">{rtext(exact[1]!)}</strong></span>
            : <span>θ₁ = <span class="role-primary">{ptext(theta0)}</span> − {num(f.eta)}·{f.gradient >= 1 ? <span class="role-y">{ptext(g0)}</span> : '∇L'} = <span class="role-derived">?</span></span>}
        </div>
        {f.atRest && revealed && !showTable && <p class="gd-loss" data-loss>L: {num(loss(theta0))} → <strong>{rationalForm(exactLoss(exact[1]!)).text}</strong></p>}
        {showTable && <p class="gd-loss" data-verdict>{kind === 'diverges' ? `Diverging: |1 − 4η| = ${num(Math.abs(1 - 4 * f.eta))} > 1, so every step makes y bigger.`
          : kind === 'bounces' ? `Bouncing forever: a factor 1 − η = ${num(1 - f.eta)} or 1 − 4η = ${num(1 - 4 * f.eta)} has size exactly 1.`
          : `Settling: loss ${num(loss(theta0))} → ${cell(lastLoss)}.`}</p>}
        {mode === 'explore' && <label class="gd-eta"><span>Learning rate η = <strong>{num(eta)}</strong></span>
          <input type="range" min=".05" max=".6" step=".05" value={eta} data-eta-input aria-valuetext={`η = ${num(eta)}`}
            onInput={event => setEta(Number(Number(event.currentTarget.value).toFixed(2)))} onChange={event => report(start, Number(Number(event.currentTarget.value).toFixed(2)))} /></label>}
        <p class="th-note">{f.atRest ? (showTable ? 'Exact values; ≈ marks a value rounded to 4 decimals.' : 'Exact values.') : 'Moving: values return when it stops.'}</p>
      </div>
    </div>
    <div class="hero-controls">
      {head.motionAllowed
        ? <button type="button" class="hero-play" data-hero-play onClick={head.toggle}>
          {head.playing ? 'Pause' : head.t >= tl.total ? 'Replay' : atHold ? (guess ? 'Show me' : 'Skip guess · continue') : 'Play'}</button>
        : <button type="button" class="hero-play" data-hero-next onClick={next} aria-disabled={nextStop === undefined}>Next step</button>}
      <label class="hero-scrub"><span>Scene time</span>
        <input type="range" min="0" max={tl.total} step="0.05" value={head.t} data-hero-scrub aria-valuetext={`${head.t.toFixed(1)} of ${tl.total} seconds, ${beat.label}`}
          onInput={event => { head.pause(); head.seek(Number(event.currentTarget.value)); }} /></label>
      <ol class="hero-chips" aria-label="Scene steps">{GD_BEATS.map((b, i) =>
        <li key={b.id}><button type="button" aria-current={i === f.beat ? 'step' : undefined} data-hero-chip={b.id} onClick={() => goTo(i)}>{i + 1}. {b.label}</button></li>)}</ol>
    </div>
    <p class="hero-provenance">The scene starts from θ₀ = ({num(GD_START[0])}, {num(GD_START[1])}) with η = {num(GD_ETA)}{f.explorable ? '; explore uses the start and η you set' : `; the cases use η = ${GD_CASES.slice(1, -1).map(c => num(c.eta)).join(' and ')}`}. Iterates at rest come from the book's exact <code>exactQuadraticStep</code>; moving frames carry no numbers.</p>
  </div>;
}

function GuessRing({ at }: { at: Point }) {
  const { vp } = usePlane(), p = worldToScreen(vp, at);
  return <circle class="th-guess-mark" data-guess-mark aria-hidden="true" cx={p.x} cy={p.y} r={9} />;
}
export default function DescentHero({ scope }: { scope: string }) { return <IdScope name={scope}><Scene /></IdScope>; }
