import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ExactVector } from '../../math/linear-algebra/matrices';
import { rationalForm } from '../../math/quantity/exactform';
import { worldToScreen, type Point } from '../../platform/geometry/viewport';
import type { Grid, ParamSpec } from '../../platform/params';
import { Formula } from '../../ui/Formula';
import { IdScope, useScopedId } from '../../ui/ids';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { CoordinatePlane } from '../../ui/plane/CoordinatePlane';
import { DragPoint } from '../../ui/plane/DragPoint';
import { usePlane } from '../../ui/plane/PlaneContext';
import { Arrow, Dot, PlaneLabel, Segment } from '../../ui/plane/primitives';
import { HERO_A, HERO_X, TRANSFORM_BEATS, TRANSFORM_HOLDS, TRANSFORM_STOPS, TRANSFORM_TIMELINE as tl, apply, exactProduct, fmt, fromColumns, recipeRest, toPoint, transformFrame, type M2 } from './transform-hero';
import '../../ui/motion/motion.css';
import './transform-hero.css';

/** Half-width of the plane: ±4 while the scene plays; in explore, wide enough for both columns and Ax (with label room). */
const HALF = 4;
const fitHalf = (m: M2) => {
  const r = Math.max(...[apply(m, HERO_X), apply(m, [1, 0]), apply(m, [0, 1])].flatMap(p => [Math.abs(p.x), Math.abs(p.y)]));
  return Math.min(12, Math.max(HALF, Math.ceil(r + .9)));
};
const spec = (id: string, name: string, symbol: string): ParamSpec =>
  ({ id, name, symbolTex: symbol, symbolText: symbol, domain: { min: -3.5, max: 3.5 }, default: 0, step: .5, maxDecimals: 1, onInvalid: 'reject' });
const SX = spec('gx', 'horizontal coordinate', 'x'), SY = spec('gy', 'vertical coordinate', 'y');
const GRID: Grid = { kind: 'lattice', step: .5 };
const rtex = (v: ExactVector) => `\\begin{bmatrix}${v.map(r => rationalForm(r).tex).join('\\\\')}\\end{bmatrix}`;
const rtext = (v: ExactVector) => `(${v.map(r => rationalForm(r).text).join(', ')})`;
const num = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1)).replace('-', '−');

/** The transformed grid: images of the lines x₁ = k (parallel to Ae₂, green) and x₂ = k (parallel to Ae₁, blue). */
function TransformedGrid({ m, opacity, half }: { m: M2; opacity: number; half: number }) {
  const { vp } = usePlane();
  if (opacity <= 0) return null;
  // Every visible point p (|p|∞ ≤ half) comes from m⁻¹p, so source lines up to ‖m⁻¹‖∞·half cover the view (capped near singular).
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const invNorm = Math.abs(det) > 1e-9 ? Math.max(Math.abs(m[1][1]) + Math.abs(m[0][1]), Math.abs(m[1][0]) + Math.abs(m[0][0])) / Math.abs(det) : 10 / half;
  const R = Math.min(60, Math.ceil(invNorm * half) + 1), lines = [];
  for (let k = -R; k <= R; k++) {
    for (const [family, a, b] of [['y', [k, -R], [k, R]], ['x', [-R, k], [R, k]]] as const) {
      const p = worldToScreen(vp, apply(m, a)), q = worldToScreen(vp, apply(m, b));
      lines.push(<line key={`${family}${k}`} class={`th-grid role-${family}${k === 0 ? ' is-axis' : ''}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />);
    }
  }
  return <g aria-hidden="true" style={{ opacity }}>{lines}</g>;
}

/** The reader's committed guess, kept on the plane after the reveal (must render inside the plane's context). */
function GuessMark({ at }: { at: Point }) {
  const { vp } = usePlane(), p = worldToScreen(vp, at);
  return <circle class="th-guess-mark" data-guess-mark aria-hidden="true" cx={p.x} cy={p.y} r={9} />;
}

const fade = (opacity: number, children: preact.ComponentChildren) => opacity > 0 ? <g style={{ opacity }}>{children}</g> : null;

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null);
  const head = usePlayhead(tl.total, { holds: TRANSFORM_HOLDS, autoplayRef: root, initial: tl.end('columns') });
  const [guess, setGuess] = useState<Point | null>(null), [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [cols, setCols] = useState<{ a1: Point; a2: Point }>({ a1: { x: HERO_A[0][0], y: HERO_A[1][0] }, a2: { x: HERO_A[0][1], y: HERO_A[1][1] } });
  const [frozen, setFrozen] = useState<number | null>(null), [said, setSaid] = useState(''), [onTop, setOnTop] = useState<'a1' | 'a2'>('a2');
  // Focus or a press anywhere in the scene means the reader has taken over: autoplay must not rewind under them.
  useEffect(() => {
    const node = root.current; if (!node) return undefined;
    node.addEventListener('focusin', head.claim); node.addEventListener('pointerdown', head.claim);
    return () => { node.removeEventListener('focusin', head.claim); node.removeEventListener('pointerdown', head.claim); };
  }, [head.claim]);
  const exploreM = fromColumns(cols.a1, cols.a2);
  const f = transformFrame(head.t, exploreM);
  const half = f.explorable ? frozen ?? fitHalf(exploreM) : HALF;
  const planeWindow = useMemo(() => ({ xMin: -half, xMax: half, yMin: -half, yMax: half }), [half]);
  const beat = TRANSFORM_BEATS[f.beat]!;
  const mode = f.explorable ? 'explore' : f.guessable ? 'guess' : null;
  const atHold = Math.abs(head.t - tl.end('columns')) < 1e-6;
  const revealed = head.t > tl.start('morph') || f.explorable;

  const e1 = apply(f.m, [f.basis, 0]), e2 = apply(f.m, [0, f.basis]);
  const [x1, x2] = f.recipe, out = apply(f.m, f.recipe);
  const step1 = apply(f.m, [x1 * Math.min(1, f.steps * 2), 0]);
  const corner = apply(f.m, [x1, 0]), step2 = apply(f.m, [x1, x2 * Math.max(0, f.steps * 2 - 1)]);
  const exact = f.atRest && f.applied >= 1 ? exactProduct(f.m, f.recipe) : null;
  const given = exactProduct(HERO_A, HERO_X); // the columns are given information, shown before the reveal
  // Names belong to endpoints only: mid-morph the arrows are M(s)e₁, M(s)e₂, M(s)x, so they carry no label.
  const named = f.applied <= 0 ? ['e₁', 'e₂'] : f.applied >= 1 ? ['Ae₁', 'Ae₂'] : null;
  const vectorName = f.applied <= 0 ? 'x' : f.applied >= 1 ? 'Ax' : null;
  const morphing = f.applied > 0 && f.applied < 1;
  const [X1, X2] = HERO_X.map(fmt);

  let caption = f.caption;
  if (guess && head.t > tl.start('read') && head.t <= tl.end('read') + 1e-9) {
    const target = toPoint(given.Ax), gap = Math.hypot(guess.x - target.x, guess.y - target.y);
    caption += gap === 0 ? ' Your guess was exactly right.' : ` Your guess (${num(guess.x)}, ${num(guess.y)}) was ${gap.toFixed(2)} away from Ax = ${rtext(given.Ax)}.`;
  }
  const description = morphing
    ? `The plane is moving from the identity toward A. The targets stay marked: Ae₁ = ${rtext(given.a1)} and Ae₂ = ${rtext(given.a2)}.`
    : revealed
    ? `The grid has been transformed by A. Ae₁ = ${rtext(exact?.a1 ?? given.a1)}, Ae₂ = ${rtext(exact?.a2 ?? given.a2)}${exact ? `, and the recipe x = (${num(x1)}, ${num(x2)}) lands at Ax = ${rtext(exact.Ax)}` : ', the plane is moving'}.`
    : `Standard basis e₁ and e₂, and x = ${X1}e₁ + ${X2}e₂${f.ghosts > 0 ? `. The columns of A are shown as targets: Ae₁ = ${rtext(given.a1)} and Ae₂ = ${rtext(given.a2)}` : ''}.`;

  function goTo(i: number) {
    const b = TRANSFORM_BEATS[i]!;
    if (head.motionAllowed) { head.seek(tl.start(b.id)); head.play(); } else { head.pause(); head.seek(b.id === 'any' ? recipeRest(0) : tl.end(b.id)); }
  }
  // Reduced motion: step through finished states, including each varied recipe held still, then explore.
  const nextStop = TRANSFORM_STOPS.find(stop => stop > head.t + 1e-9);
  const next = () => { if (nextStop !== undefined) { head.pause(); head.seek(nextStop); } };
  const lockGuess = (at: Point) => { head.claim(); setGuess(at); setSaid(`Guess locked at (${num(at.x)}, ${num(at.y)}).`); };
  const commitColumn = (which: 'a1' | 'a2', at: Point) => {
    setFrozen(null); setOnTop(which === 'a1' ? 'a2' : 'a1'); // the handle just used goes underneath, so a press on a stack reaches the other
    const m = which === 'a1' ? fromColumns(at, cols.a2) : fromColumns(cols.a1, at);
    setSaid(`A${which === 'a1' ? 'e₁' : 'e₂'} = (${num(at.x)}, ${num(at.y)}). Now Ax = ${rtext(exactProduct(m, HERO_X).Ax)}.`);
  };
  const handles = {
    a1: <DragPoint key="a1" role="x" value={cols.a1} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-hint`} label={`Ae₁ tip (${num(cols.a1.x)}, ${num(cols.a1.y)})`} onChange={at => setCols(c => ({ ...c, a1: at }))} onCommit={at => commitColumn('a1', at)} />,
    a2: <DragPoint key="a2" role="y" value={cols.a2} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-hint`} label={`Ae₂ tip (${num(cols.a2.x)}, ${num(cols.a2.y)})`} onChange={at => setCols(c => ({ ...c, a2: at }))} onCommit={at => commitColumn('a2', at)} />,
  };

  return <div ref={root} class="hero-scene th-scene" data-hero-scene="matrix-transform" data-stage="hero-matrix-transform" data-hydrated={hydrated} data-scene-time={head.t.toFixed(3)} data-beat={beat.id}
    data-playing={head.playing} data-guess={guess ? `${guess.x},${guess.y}` : undefined} data-at-rest={f.atRest}>
    <p class="hero-step" aria-hidden="true">{f.beat + 1} / {TRANSFORM_BEATS.length} · {beat.label}</p>
    <p class="hero-caption" data-hero-caption aria-live="polite">{caption}</p>
    <div class="th-grid-layout">
      <div class="th-plane">
        <CoordinatePlane window={planeWindow} label="The plane under the matrix A" description={description}>
          <TransformedGrid m={f.m} opacity={f.grid} half={half} />
          {fade(f.ghosts, <>
            <Segment from={{ x: 0, y: 0 }} to={toPoint(given.a1)} role="x" dashed width={2.5} name="ghost-a1" />
            <Segment from={{ x: 0, y: 0 }} to={toPoint(given.a2)} role="y" dashed width={2.5} name="ghost-a2" />
            <Dot at={toPoint(given.a1)} radius={5} role="x" /><Dot at={toPoint(given.a2)} radius={5} role="y" />
            {f.ghosts > 0 && <><PlaneLabel at={toPoint(given.a1)} dx={30} dy={-12} role="x" math>Ae₁</PlaneLabel>
              <PlaneLabel at={toPoint(given.a2)} dx={-30} dy={0} role="y" math>Ae₂</PlaneLabel></>}</>)}
          {fade(f.steps, <>
            <Segment from={{ x: 0, y: 0 }} to={step1} role="x" dashed width={f.highlight > 0 ? 5 : 3} name="step-1" />
            {f.steps > .5 && <Segment from={corner} to={step2} role="y" dashed width={f.highlight > 0 ? 5 : 3} name="step-2" />}</>)}
          {fade(f.basis, <>
            <Arrow from={{ x: 0, y: 0 }} to={e1} role="x" name="e1" /><Arrow from={{ x: 0, y: 0 }} to={e2} role="y" name="e2" />
            {f.basis >= 1 && named && <><PlaneLabel at={e1} dx={6} dy={22} role="x" math>{named[0]}</PlaneLabel><PlaneLabel at={e2} dx={f.applied <= 0 ? 18 : -30} dy={f.applied <= 0 ? -12 : 0} role="y" math>{named[1]}</PlaneLabel></>}</>)}
          {fade(f.vector, <>
            <Arrow from={{ x: 0, y: 0 }} to={out} role="primary" width={4.5} name="x" />
            {vectorName && <PlaneLabel at={out} dx={out.x >= 0 ? 24 : -24} dy={-14} role="primary" math>{vectorName}</PlaneLabel>}</>)}
          {guess && mode !== 'guess' && <GuessMark at={guess} />}
          {mode === 'guess' && (() => {
            const at = guess ?? { x: HERO_X[0], y: HERO_X[1] };
            // Enter or Space locks in the point where it is (a guess of x itself is a valid guess); a drag or arrow key locks the new point.
            return <g onKeyDown={(event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); lockGuess(at); } }}>
              <DragPoint role="derived" value={at} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-guess-hint`}
                label={`Your guess for Ax (${num(at.x)}, ${num(at.y)})`} onChange={next => { head.claim(); setGuess(next); }} onCommit={lockGuess} /></g>;
          })()}
          {mode === 'explore' && <g onPointerDown={() => setFrozen(half)}>{onTop === 'a2' ? [handles.a1, handles.a2] : [handles.a2, handles.a1]}</g>}
        </CoordinatePlane>
        <p id={`${uid}-hint`} class="sr-only">Drag the point, or focus it and use the arrow keys; each press moves one half unit.</p>
        <p id={`${uid}-guess-hint`} class="sr-only">Drag the point, or focus it and use the arrow keys (one half unit per press). Press Enter to lock in the point where it is.</p>
        <p class="sr-only" aria-live="polite" data-hero-said>{said}</p>
      </div>
      <div class={`th-board${f.highlight > 0 ? ' is-highlight' : ''}`} data-board>
        <div class="th-row"><span class="role-x th-tag">Ae₁</span><span class="role-x"><Formula tex={rtex(f.explorable ? exactProduct(exploreM, HERO_X).a1 : given.a1)} /></span>
          <span class="role-y th-tag">Ae₂</span><span class="role-y"><Formula tex={rtex(f.explorable ? exactProduct(exploreM, HERO_X).a2 : given.a2)} /></span></div>
        {/* The key equation, colour-linked to the arrows: recipe (orange) × columns (blue, green). Numbers only at rest. */}
        <div class="th-equation" data-equation={exact ? rtext(exact.Ax) : revealed ? 'moving' : 'recipe'}>
          {!revealed ? <><span class="role-primary">x</span> = <span class="role-primary">{X1}</span>·<span class="role-x">e₁</span> + <span class="role-primary">{X2}</span>·<span class="role-y">e₂</span></>
            : exact ? <><span class="role-primary">A</span><span class="role-primary"><Formula tex={rtex(exact.x)} /></span> = <span class="role-primary">{num(x1)}</span>·<span class="role-x"><Formula tex={rtex(exact.a1)} /></span>
              {' + '}<span class="role-primary">{num(x2)}</span>·<span class="role-y"><Formula tex={rtex(exact.a2)} /></span> = <span class="role-primary th-result"><Formula tex={rtex(exact.Ax)} /></span></>
            : <><span class="role-primary">Ax</span> = <span class="role-primary">x₁</span>·<span class="role-x">Ae₁</span> + <span class="role-primary">x₂</span>·<span class="role-y">Ae₂</span></>}
        </div>
        <p class="th-note">{f.atRest ? 'Exact values.' : morphing ? 'The plane is moving: values return when it stops.' : 'The vector is moving (the grid stays put): values return when it stops.'}</p>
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
      <ol class="hero-chips" aria-label="Scene steps">{TRANSFORM_BEATS.map((b, i) =>
        <li key={b.id}><button type="button" aria-current={i === f.beat ? 'step' : undefined} data-hero-chip={b.id} onClick={() => goTo(i)}>{i + 1}. {b.label}</button></li>)}</ol>
    </div>
    <p class="hero-provenance">The scene starts from A = [{fmt(HERO_A[0][0])}, {fmt(HERO_A[0][1])}; {fmt(HERO_A[1][0])}, {fmt(HERO_A[1][1])}] and x = ({X1}, {X2}), entered exactly{f.explorable ? '; explore applies the columns you set' : ''}. Values at rest come from the book's exact <code>matrix</code> and <code>multiplyVector</code>; frames in motion are drawn with M(s) = (1 − s)I + sA and carry no numbers.</p>
  </div>;
}
export default function TransformHero({ scope }: { scope: string }) { return <IdScope name={scope}><Scene /></IdScope>; }
