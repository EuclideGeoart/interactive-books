import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Rational } from '../../math/quantity/rational';
import { abs as absR, toNumber } from '../../math/quantity/rational';
import { rationalForm } from '../../math/quantity/exactform';
import type { Point } from '../../platform/geometry/viewport';
import type { Grid, ParamSpec } from '../../platform/params';
import { Formula } from '../../ui/Formula';
import { IdScope, useScopedId } from '../../ui/ids';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { CoordinatePlane } from '../../ui/plane/CoordinatePlane';
import { DragPoint } from '../../ui/plane/DragPoint';
import { Arc, Arrow, PlaneLabel, Polygon, Segment, type Role } from '../../ui/plane/primitives';
import { DET_A, DET_BEATS, DET_HOLDS, DET_RECT, DET_RECT_AREA, DET_STOPS, DET_TIMELINE as tl, UNIT_SQUARE, caseRest, detFrame, detNumber, exactDet, fromColumns, image, orientation } from './determinant-hero';
import { TransformedGrid } from './hero-grid';
import { apply, fmt, type M2 } from './transform-hero';
import '../../ui/motion/motion.css';
import './transform-hero.css';
import './determinant-hero.css';

const HALF = 4;
/** Explore: wide enough for both columns, the parallelogram and the rectangle's image (with label room). */
const fitHalf = (m: M2) => {
  const pts = [...image(m, UNIT_SQUARE), ...image(m, DET_RECT)];
  const r = Math.max(...pts.flatMap(p => [Math.abs(p.x), Math.abs(p.y)]));
  return Math.min(12, Math.max(HALF, Math.ceil(r + .9)));
};
const spec = (id: string, name: string, symbol: string): ParamSpec =>
  ({ id, name, symbolTex: symbol, symbolText: symbol, domain: { min: -3.5, max: 3.5 }, default: 0, step: .5, maxDecimals: 1, onInvalid: 'reject' });
const SX = spec('ax', 'horizontal coordinate', 'x'), SY = spec('ay', 'vertical coordinate', 'y');
const GRID: Grid = { kind: 'lattice', step: .5 };
const GUESS_MAX = 6, GUESS_STEP = .25;
const num = (x: number) => (Number.isInteger(x) ? String(x) : String(Number(x.toFixed(2)))).replace('-', '−');
/** A factor inside a product: negatives get brackets, 1.5·(−2). */
const factor = (x: number) => (x < 0 ? `(${num(x)})` : num(x));
const rtex = (r: Rational) => rationalForm(r).tex;
const rtext = (r: Rational) => rationalForm(r).text;
const colTex = (p: Point) => `\\begin{bmatrix}${num(p.x).replace('−', '-')}\\\\${num(p.y).replace('−', '-')}\\end{bmatrix}`;
const centroid = (pts: readonly Point[]) => ({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length });
const signRole = (d: number): Role => (d < 0 ? 'caution' : 'primary');
/** The reader's guessed area, drawn as a dashed purple square of that area in the empty fourth quadrant. */
const guessSquare = (g: number): Point[] => { const s = Math.sqrt(g), x0 = .5, y0 = -.5; return [{ x: x0, y: y0 }, { x: x0 + s, y: y0 }, { x: x0 + s, y: y0 - s }, { x: x0, y: y0 - s }]; };

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null);
  const head = usePlayhead(tl.total, { holds: DET_HOLDS, autoplayRef: root, initial: tl.end('columns') });
  const [guess, setGuess] = useState<number | null>(null), [draft, setDraft] = useState(1), [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [cols, setCols] = useState<{ a1: Point; a2: Point }>({ a1: { x: DET_A[0][0], y: DET_A[1][0] }, a2: { x: DET_A[0][1], y: DET_A[1][1] } });
  const [frozen, setFrozen] = useState<number | null>(null), [said, setSaid] = useState(''), [onTop, setOnTop] = useState<'a1' | 'a2'>('a2');
  useEffect(() => {
    const node = root.current; if (!node) return undefined;
    node.addEventListener('focusin', head.claim); node.addEventListener('pointerdown', head.claim);
    return () => { node.removeEventListener('focusin', head.claim); node.removeEventListener('pointerdown', head.claim); };
  }, [head.claim]);

  const exploreM = fromColumns(cols.a1, cols.a2);
  const f = detFrame(head.t, exploreM);
  const half = f.explorable ? frozen ?? fitHalf(exploreM) : HALF;
  const planeWindow = useMemo(() => ({ xMin: -half, xMax: half, yMin: -half, yMax: half }), [half]);
  const beat = DET_BEATS[f.beat]!;
  const mode = f.explorable ? 'explore' : f.guessable ? 'guess' : null;
  const atHold = Math.abs(head.t - tl.end('columns')) < 1e-6;
  const revealed = head.t > tl.start('morph') || f.explorable;
  const morphing = f.applied > 0 && f.applied < 1;

  const d = detNumber(f.m), exact = f.atRest && f.applied >= 1 ? exactDet(f.m) : null;
  const given = { a1: { x: DET_A[0][0], y: DET_A[1][0] }, a2: { x: DET_A[0][1], y: DET_A[1][1] } };
  const answer = toNumber(exactDet(DET_A));
  const e1 = apply(f.m, [1, 0]), e2 = apply(f.m, [0, 1]);
  const square = image(f.m, UNIT_SQUARE), rect = image(f.m, DET_RECT);
  const named = f.applied <= 0 ? ['e₁', 'e₂'] : f.applied >= 1 ? ['Ae₁', 'Ae₂'] : null;
  const shownGuess = mode === 'guess' ? guess ?? draft : guess;
  const [m00, m01] = f.m[0], [m10, m11] = f.m[1];
  // The column readout: given columns before the reveal, the current exact columns at rest, the explore columns in explore.
  const shownCols = f.explorable ? cols : revealed && f.atRest ? { a1: { x: m00, y: m10 }, a2: { x: m01, y: m11 } } : revealed ? null : given;

  let caption = f.caption;
  if (guess !== null && head.t > tl.start('read') && head.t <= tl.end('read') + 1e-9) {
    const gap = Math.abs(guess - answer);
    caption += gap === 0 ? ' Your guess was exactly right.' : ` Your guess, ${num(guess)}, was ${num(gap)} away.`;
  }
  const description = morphing
    ? `The plane is moving from the identity toward A; the unit square is stretching into a parallelogram. Columns of A: Ae₁ = (${num(given.a1.x)}, ${num(given.a1.y)}), Ae₂ = (${num(given.a2.x)}, ${num(given.a2.y)}).`
    : revealed
    ? exact
      ? `The grid has been transformed by A with columns (${num(m00)}, ${num(m10)}) and (${num(m01)}, ${num(m11)}). The unit square became a parallelogram of area ${rtext(absR(exact))}; det A = ${rtext(exact)}, orientation ${orientation(toNumber(exact))}. The rectangle of area ${DET_RECT_AREA} now has area ${num(DET_RECT_AREA * Math.abs(toNumber(exact)))}.`
      : 'The grid is changing between examples; values return when it stops.'
    : `The unit square, area 1, with sides e₁ and e₂${f.ghosts > 0 ? `. The columns of A are shown as targets: Ae₁ = (${num(given.a1.x)}, ${num(given.a1.y)}) and Ae₂ = (${num(given.a2.x)}, ${num(given.a2.y)}), with the parallelogram they span outlined` : ''}.`;

  function goTo(i: number) {
    const b = DET_BEATS[i]!;
    if (head.motionAllowed) { head.seek(tl.start(b.id)); head.play(); } else { head.pause(); head.seek(b.id === 'cases' ? caseRest(0) : tl.end(b.id)); }
  }
  const nextStop = DET_STOPS.find(stop => stop > head.t + 1e-9);
  const next = () => { if (nextStop !== undefined) { head.pause(); head.seek(nextStop); } };
  const lockGuess = (g: number) => { head.claim(); setGuess(g); setDraft(g); setSaid(`Guess locked: area ${num(g)}.`); };
  const commitColumn = (which: 'a1' | 'a2', at: Point) => {
    setFrozen(null); setOnTop(which === 'a1' ? 'a2' : 'a1');
    const m = which === 'a1' ? fromColumns(at, cols.a2) : fromColumns(cols.a1, at), det = exactDet(m);
    setSaid(`A${which === 'a1' ? 'e₁' : 'e₂'} = (${num(at.x)}, ${num(at.y)}). Now det A = ${rtext(det)}, orientation ${orientation(toNumber(det))}.`);
  };
  const handles = {
    a1: <DragPoint key="a1" role="x" value={cols.a1} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-hint`} label={`Ae₁ tip (${num(cols.a1.x)}, ${num(cols.a1.y)})`} onChange={at => setCols(c => ({ ...c, a1: at }))} onCommit={at => commitColumn('a1', at)} />,
    a2: <DragPoint key="a2" role="y" value={cols.a2} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-hint`} label={`Ae₂ tip (${num(cols.a2.x)}, ${num(cols.a2.y)})`} onChange={at => setCols(c => ({ ...c, a2: at }))} onCommit={at => commitColumn('a2', at)} />,
  };
  const ang1 = Math.atan2(e1.y, e1.x), turn = Math.atan2(e1.x * e2.y - e1.y * e2.x, e1.x * e2.x + e1.y * e2.y);
  // Area labels only at rest, and not on a flattened (zero-area) figure: the board says 0.
  const areaShown = exact ? Math.abs(toNumber(exact)) : null, labelAreas = !revealed || (areaShown !== null && areaShown > 0);

  return <div ref={root} class="hero-scene th-scene dh-scene" data-hero-scene="determinant" data-stage="hero-determinant" data-hydrated={hydrated} data-scene-time={head.t.toFixed(3)} data-beat={beat.id}
    data-playing={head.playing} data-guess={guess ?? undefined} data-at-rest={f.atRest} data-case={f.held?.id}>
    <p class="hero-step" aria-hidden="true">{f.beat + 1} / {DET_BEATS.length} · {beat.label}</p>
    <p class="hero-caption" data-hero-caption aria-live="polite">{caption}</p>
    <div class="th-grid-layout">
      <div class="th-plane">
        <CoordinatePlane window={planeWindow} label="The plane under the matrix A" description={description}>
          <TransformedGrid m={f.m} opacity={f.grid} half={half} />
          {f.rect > 0 && <g style={{ opacity: f.rect }}><Polygon corners={rect} role="ink" name="rect" />
            {labelAreas && <PlaneLabel at={centroid(rect)} role="ink" name="rect-area">{revealed ? num(DET_RECT_AREA * areaShown!) : String(DET_RECT_AREA)}</PlaneLabel>}</g>}
          {f.square > 0 && <g style={{ opacity: f.square }} class={f.highlight > 0 ? 'dh-pulse' : undefined}>
            <Polygon corners={square} role={signRole(d)} name="square" />
            {labelAreas && <PlaneLabel at={centroid(square)} role={signRole(d)} name="square-area">{revealed ? num(areaShown!) : '1'}</PlaneLabel>}</g>}
          {f.ghosts > 0 && <g style={{ opacity: f.ghosts }}>
            <Segment from={given.a1} to={{ x: given.a1.x + given.a2.x, y: given.a1.y + given.a2.y }} role="ink" dashed width={1.6} name="ghost-side-1" />
            <Segment from={given.a2} to={{ x: given.a1.x + given.a2.x, y: given.a1.y + given.a2.y }} role="ink" dashed width={1.6} name="ghost-side-2" />
            <Segment from={{ x: 0, y: 0 }} to={given.a1} role="x" dashed width={2.5} name="ghost-a1" />
            <Segment from={{ x: 0, y: 0 }} to={given.a2} role="y" dashed width={2.5} name="ghost-a2" />
            <PlaneLabel at={given.a1} dx={28} dy={6} role="x" math>Ae₁</PlaneLabel>
            <PlaneLabel at={given.a2} dx={-8} dy={-16} role="y" math>Ae₂</PlaneLabel></g>}
          {shownGuess !== null && shownGuess > 0 && (mode === 'guess' || (guess !== null && head.t <= tl.end('read') + 1e-9 && !f.explorable)) &&
            <g class="dh-guess" data-guess-square><Polygon corners={guessSquare(shownGuess)} role="derived" name="guess" />
              <PlaneLabel at={centroid(guessSquare(shownGuess))} role="derived">{num(shownGuess)}</PlaneLabel></g>}
          {f.basis > 0 && <g style={{ opacity: f.basis }}>
            <Arrow from={{ x: 0, y: 0 }} to={e1} role="x" name="e1" /><Arrow from={{ x: 0, y: 0 }} to={e2} role="y" name="e2" />
            {named && f.basis >= 1 && <><PlaneLabel at={e1} dx={10} dy={20} role="x" math>{named[0]}</PlaneLabel>
              <PlaneLabel at={e2} dx={f.applied <= 0 ? -16 : -26} dy={-10} role="y" math>{named[1]}</PlaneLabel></>}
            {revealed && Math.abs(d) > 1e-9 && <Arc centre={{ x: 0, y: 0 }} radiusPx={26} from={ang1} to={ang1 + turn} role={signRole(d)} name="orientation" />}</g>}
          {mode === 'explore' && <g onPointerDown={() => setFrozen(half)}>{onTop === 'a2' ? [handles.a1, handles.a2] : [handles.a2, handles.a1]}</g>}
        </CoordinatePlane>
        <p id={`${uid}-hint`} class="sr-only">Drag the point, or focus it and use the arrow keys; each press moves one half unit.</p>
        <p class="sr-only" aria-live="polite" data-hero-said>{said}</p>
      </div>
      <div class={`th-board${f.highlight > 0 ? ' is-highlight' : ''}`} data-board>
        <div class="th-row" data-columns>{shownCols ? <><span class="role-x th-tag">Ae₁</span><span class="role-x"><Formula tex={colTex(shownCols.a1)} /></span>
          <span class="role-y th-tag">Ae₂</span><span class="role-y"><Formula tex={colTex(shownCols.a2)} /></span></> : <span class="th-note">The columns are moving.</span>}</div>
        <div class="th-equation" data-equation={exact ? rtext(exact) : revealed ? 'moving' : 'question'}>
          {!revealed ? <>area of the square <span class="role-primary">1</span> → area of the parallelogram <span class="role-derived">?</span></>
            : exact ? <>det A = <span class="role-x">{factor(m00)}</span>·<span class="role-y">{factor(m11)}</span> − <span class="role-y">{factor(m01)}</span>·<span class="role-x">{factor(m10)}</span> = <span class={`role-${signRole(toNumber(exact))} th-result`}><Formula tex={rtex(exact)} /></span></>
            : <>det A = ad − bc</>}
        </div>
        {exact && <p class="dh-read" data-read>Every area ×<strong><Formula tex={rtex(absR(exact))} /></strong>{' · '}orientation <strong data-orientation>{orientation(toNumber(exact))}</strong></p>}
        {mode === 'guess' && <label class="dh-guess-input"><span>Your guess for the new area: <strong>{num(guess ?? draft)}</strong></span>
          <input type="range" min="0" max={GUESS_MAX} step={GUESS_STEP} value={guess ?? draft} data-guess-input aria-describedby={`${uid}-guess-hint`}
            aria-valuetext={`area ${num(guess ?? draft)}`}
            onInput={event => { head.claim(); const v = Number(event.currentTarget.value); setDraft(v); if (guess !== null) setGuess(v); }}
            onChange={event => lockGuess(Number(event.currentTarget.value))}
            onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); lockGuess(Number(event.currentTarget.value)); } }} />
          <span id={`${uid}-guess-hint`} class="sr-only">Use the arrow keys or drag; press Enter to lock in the value shown.</span></label>}
        {mode !== 'guess' && guess !== null && !f.explorable && <p class="dh-your-guess role-derived">Your guess: {num(guess)}</p>}
        <p class="th-note">{f.atRest ? (revealed ? 'Exact values.' : 'The columns are given; the area is for you to predict.') : 'The plane is moving: values return when it stops.'}</p>
      </div>
    </div>
    <div class="hero-controls">
      {head.motionAllowed
        ? <button type="button" class="hero-play" data-hero-play onClick={head.toggle}>
          {head.playing ? 'Pause' : head.t >= tl.total ? 'Replay' : atHold ? (guess !== null ? 'Show me' : 'Skip guess · continue') : 'Play'}</button>
        : <button type="button" class="hero-play" data-hero-next onClick={next} aria-disabled={nextStop === undefined}>Next step</button>}
      <label class="hero-scrub"><span>Scene time</span>
        <input type="range" min="0" max={tl.total} step="0.05" value={head.t} data-hero-scrub aria-valuetext={`${head.t.toFixed(1)} of ${tl.total} seconds, ${beat.label}`}
          onInput={event => { head.pause(); head.seek(Number(event.currentTarget.value)); }} /></label>
      <ol class="hero-chips" aria-label="Scene steps">{DET_BEATS.map((b, i) =>
        <li key={b.id}><button type="button" aria-current={i === f.beat ? 'step' : undefined} data-hero-chip={b.id} onClick={() => goTo(i)}>{i + 1}. {b.label}</button></li>)}</ol>
    </div>
    <p class="hero-provenance">The scene starts from A = [{fmt(DET_A[0][0])}, {fmt(DET_A[0][1])}; {fmt(DET_A[1][0])}, {fmt(DET_A[1][1])}], entered exactly{f.explorable ? '; explore uses the columns you set' : ''}. Values at rest come from the book's exact <code>matrix</code> and <code>determinant2</code>; frames in motion are drawn with M(s) = (1 − s)A₀ + sA₁ and carry no numbers.</p>
  </div>;
}
export default function DeterminantHero({ scope }: { scope: string }) { return <IdScope name={scope}><Scene /></IdScope>; }
