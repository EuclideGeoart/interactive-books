import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { testEigenvector } from '../../math/linear-algebra/eigenvalues';
import { exactVector, type ExactVector } from '../../math/linear-algebra/matrices';
import { rationalForm } from '../../math/quantity/exactform';
import type { Point } from '../../platform/geometry/viewport';
import type { Grid, ParamSpec } from '../../platform/params';
import { Formula } from '../../ui/Formula';
import { IdScope, useScopedId } from '../../ui/ids';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { CoordinatePlane } from '../../ui/plane/CoordinatePlane';
import { DragPoint } from '../../ui/plane/DragPoint';
import { Arrow, PlaneLabel, Segment, type Role } from '../../ui/plane/primitives';
import { EIG_A, EIG_BEATS, EIG_CASES, EIG_HOLDS, EIG_OFF, EIG_STOPS, EIG_TIMELINE as tl, EIG_TIPPED, EIG_V1, EIG_V2, caseRest, eigFrame, eigenLines, imageOf, lineGap, pt, toExactM } from './eigen-hero';
import { TransformedGrid } from './hero-grid';
import { apply, fmt, fromColumns, type M2 } from './transform-hero';
import '../../ui/motion/motion.css';
import './transform-hero.css';
import './eigen-hero.css';

const HALF = 5.5;
const spec = (id: string, name: string, symbol: string, lim = 3.5): ParamSpec =>
  ({ id, name, symbolTex: symbol, symbolText: symbol, domain: { min: -lim, max: lim }, default: 0, step: .5, maxDecimals: 1, onInvalid: 'reject' });
const SX = spec('ex', 'horizontal coordinate', 'x'), SY = spec('ey', 'vertical coordinate', 'y');
const GRID: Grid = { kind: 'lattice', step: .5 };
const num = (x: number) => (Number.isInteger(x) ? String(x) : String(Number(x.toFixed(2)))).replace('-', '−');
const vtext = (v: ExactVector) => `(${v.map(r => rationalForm(r).text).join(', ')})`;
const vtex = (v: ExactVector) => `\\begin{bmatrix}${v.map(r => rationalForm(r).tex).join('\\\\')}\\end{bmatrix}`;
const ptext = (p: Point) => `(${num(p.x)}, ${num(p.y)})`;
const P1 = `(${EIG_V1.map(num).join(', ')})`, P2 = `(${EIG_V2.map(num).join(', ')})`;
const [AP1, AP2] = [EIG_V1, EIG_V2].map(v => ptext(apply(EIG_A, v)));
const LINE_ROLES: readonly Role[] = ['x', 'y'];
/** Explore: wide enough for v, Av and both columns. */
const fitHalf = (m: M2, v: readonly [number, number]) => {
  const pts = [apply(m, v), { x: v[0], y: v[1] }, apply(m, [1, 0]), apply(m, [0, 1])];
  return Math.min(12, Math.max(HALF, Math.ceil(Math.max(...pts.flatMap(p => [Math.abs(p.x), Math.abs(p.y)])) + .9)));
};

/** A dashed line through the origin along `dir`, long enough to cross the view. */
function Line({ dir, half, role, name, opacity = 1 }: { dir: Point; half: number; role: Role; name: string; opacity?: number }) {
  const k = half * 1.5 / Math.hypot(dir.x, dir.y);
  return <g class="eh-line" style={{ opacity }}><Segment from={{ x: -dir.x * k, y: -dir.y * k }} to={{ x: dir.x * k, y: dir.y * k }} role={role} dashed width={2.2} name={name} /></g>;
}

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null);
  const head = usePlayhead(tl.total, { holds: EIG_HOLDS, autoplayRef: root, initial: tl.end('guess') });
  const [guess, setGuess] = useState<Point | null>(null), [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [cols, setCols] = useState<{ a1: Point; a2: Point }>({ a1: { x: EIG_A[0][0], y: EIG_A[1][0] }, a2: { x: EIG_A[0][1], y: EIG_A[1][1] } });
  const [probe, setProbe] = useState<Point>({ x: EIG_OFF[0], y: EIG_OFF[1] });
  const [frozen, setFrozen] = useState<number | null>(null), [said, setSaid] = useState('');
  useEffect(() => {
    const node = root.current; if (!node) return undefined;
    node.addEventListener('focusin', head.claim); node.addEventListener('pointerdown', head.claim);
    return () => { node.removeEventListener('focusin', head.claim); node.removeEventListener('pointerdown', head.claim); };
  }, [head.claim]);

  const exploreM = fromColumns(cols.a1, cols.a2), probeV = [probe.x, probe.y] as const;
  const f = eigFrame(head.t, { m: exploreM, v: probeV });
  const half = f.explorable ? frozen ?? fitHalf(exploreM, probeV) : HALF;
  const planeWindow = useMemo(() => ({ xMin: -half, xMax: half, yMin: -half, yMax: half }), [half]);
  const beat = EIG_BEATS[f.beat]!;
  const mode = f.explorable ? 'explore' : f.guessable ? 'guess' : null;
  const atHold = Math.abs(head.t - tl.end('guess')) < 1e-6;
  const id = beat.id;

  // The probe v and its image: v lives in the untransformed plane, so Av uses A itself (the grid stays still until "Whole plane").
  const probeM = f.explorable ? exploreM : EIG_A;
  const av = f.v ? apply(probeM, [f.v.x, f.v.y]) : null;
  const exactAv = f.vExact ? imageOf(probeM, f.vExact) : null;
  const test = f.vExact && f.atRest ? testEigenvector(toExactM(probeM), exactVector([...f.vExact])) : null;
  // Eigen-lines: A's two lines as the sweep finds them; at rest in the cases and explore, the exact lines of the current matrix.
  const lines = f.held || (id === 'cases' && f.atRest) || f.explorable ? eigenLines(f.m) : eigenLines(EIG_A);
  const lineOpacity = (i: number) => (f.held || f.explorable || (id === 'cases' && f.atRest) ? 1 : id === 'cases' ? 0 : f.found[i] ?? 0);
  const v1 = apply(f.m, EIG_V1), v2 = apply(f.m, EIG_V2), tipped = apply(f.m, EIG_TIPPED);
  // Halfway through the whole-plane morph the map is singular (the green factor passes through 0) and the grid
  // collapses into dense hatching: fade it there so the arrows stay readable.
  const det = f.m[0][0] * f.m[1][1] - f.m[0][1] * f.m[1][0], gridFade = Math.min(1, Math.max(.2, Math.abs(det) / .5));
  const morphing = id === 'plane' && f.applied > 0 && f.applied < 1;
  const endpoint = f.applied <= 0 ? 'start' : f.applied >= 1 ? 'end' : null;
  const g = guess, gGap = g ? Math.min(...eigenLines(EIG_A).pairs.map(p => lineGap(g, p.unit))) : null;

  let caption = f.caption;
  if (g && gGap !== null && id === 'read') caption += gGap < .5 ? ' Your guess was right on an eigen-line.' : ` Your guess was ${Math.round(gGap)}° away from the nearest eigen-line.`;
  const description = f.explorable
    ? `Explore. A has columns ${ptext(cols.a1)} and ${ptext(cols.a2)}. ${lines.pairs.length ? `Its eigen-lines point along ${lines.pairs.map(p => ptext({ x: +p.unit.x.toFixed(2), y: +p.unit.y.toFixed(2) })).join(' and ')}` : 'It has no real eigen-line'}. v = ${ptext(probe)} maps to Av = ${exactAv ? vtext(exactAv) : ''}${test?.onLine ? `, on v’s line with λ = ${rationalForm(test.value!).text}` : ', off v’s line'}.`
    : id === 'turn' || id === 'guess' ? `The vector v and its image Av under A = [${EIG_A.map(r => r.map(fmt).join(', ')).join('; ')}]. ${f.atRest ? `v = ${ptext(f.v!)}, Av = ${exactAv ? vtext(exactAv) : ''}: Av is not on v’s line.` : 'v is moving.'}`
    : id === 'sweep' ? (f.atRest ? `v has turned half a circle. Both eigen-lines are marked: along ${P1} and along ${P2}.` : 'v is turning through half a circle; its image follows. The eigen-lines are marked as v crosses them.')
    : id === 'read' ? `Two eigenvectors: ${P1} maps to ${AP1}, twice itself; ${P2} maps to ${AP2}, minus itself.`
    : id === 'plane' ? (morphing ? 'The plane is moving toward A. The blue and green arrows slide along their dashed lines; the orange arrow turns away.' : `The whole plane under ${f.applied >= 1 ? 'A' : 'the identity'}. Blue arrow ${ptext(v1)}, green arrow ${ptext(v2)}, orange arrow ${ptext(tipped)}.`)
    : f.held ? f.held.note : 'The plane is changing between examples.';

  function goTo(i: number) {
    const b = EIG_BEATS[i]!;
    if (head.motionAllowed) { head.seek(tl.start(b.id)); head.play(); } else { head.pause(); head.seek(b.id === 'cases' ? caseRest(0) : tl.end(b.id)); }
  }
  const nextStop = EIG_STOPS.find(stop => stop > head.t + 1e-9);
  const next = () => { if (nextStop !== undefined) { head.pause(); head.seek(nextStop); } };
  const lockGuess = (at: Point) => { head.claim(); setGuess(at); setSaid(`Guess locked: the line through ${ptext(at)}.`); };
  const announce = (m: M2, v: Point) => {
    setFrozen(null);
    const r = testEigenvector(toExactM(m), exactVector([v.x, v.y]));
    setSaid(!r.nonzero ? 'v is the zero vector: it has no direction.' : `Av = ${vtext(r.output)}. ${r.onLine ? `On v’s line: λ = ${rationalForm(r.value!).text}.` : 'Off v’s line.'}`);
  };
  const guessAt = guess ?? { x: 0, y: 2 };

  const labelAt = (p: Point, dx = 0, dy = -16) => ({ at: p, dx: p.x >= 0 ? 18 + dx : -18 - dx, dy });
  return <div ref={root} class="hero-scene th-scene eh-scene" data-hero-scene="eigen" data-stage="hero-eigen" data-hydrated={hydrated} data-scene-time={head.t.toFixed(3)} data-beat={id}
    data-playing={head.playing} data-guess={guess ? `${guess.x},${guess.y}` : undefined} data-at-rest={f.atRest} data-case={f.held?.id}>
    <p class="hero-step" aria-hidden="true">{f.beat + 1} / {EIG_BEATS.length} · {beat.label}</p>
    <p class="hero-caption" data-hero-caption aria-live="polite">{caption}</p>
    <div class="th-grid-layout">
      <div class="th-plane">
        <CoordinatePlane window={planeWindow} label="Vectors and their images under the matrix A" description={description}>
          <TransformedGrid m={f.m} opacity={f.grid * gridFade} half={half} />
          {lines.kind === 'scalar' && (f.held?.id === 'scale' || f.explorable)
            ? [0, 1, 2, 3, 4, 5].map(k => <Line key={k} dir={{ x: Math.cos(k * Math.PI / 6), y: Math.sin(k * Math.PI / 6) }} half={half} role="ink" name={`every-${k}`} />)
            : lines.pairs.map((p, i) => lineOpacity(i) > 0 && <Line key={i} dir={p.unit} half={half} role={LINE_ROLES[i] ?? 'ink'} name={`eigen-line-${i}`} opacity={lineOpacity(i)} />)}
          {f.held && lines.kind !== 'scalar' && lines.pairs.map((p, i) => <g key={`held-${i}`}>
            <Arrow from={{ x: 0, y: 0 }} to={{ x: p.unit.x * 2.5, y: p.unit.y * 2.5 }} role={LINE_ROLES[i] ?? 'ink'} width={6} name={`held-eigen-${i}`} />
            <PlaneLabel at={{ x: p.unit.x * 2.5, y: p.unit.y * 2.5 }} dx={0} dy={-18} role={LINE_ROLES[i] ?? 'ink'}>λ = {num(p.value)}</PlaneLabel></g>)}
          {f.v && <>
            <Segment from={{ x: -f.v.x * 9, y: -f.v.y * 9 }} to={{ x: f.v.x * 9, y: f.v.y * 9 }} role="primary" dashed width={1.2} name="v-line" />
            {av && <Arrow from={{ x: 0, y: 0 }} to={av} role="ink" width={3.5} name="Av" />}
            <Arrow from={{ x: 0, y: 0 }} to={f.v} role="primary" width={4.5} name="v" />
            {f.atRest && !f.explorable && <><PlaneLabel {...labelAt(f.v)} role="primary" math>v</PlaneLabel>{av && <PlaneLabel {...labelAt(av, 4, 18)} role="ink" math>Av</PlaneLabel>}</>}
          </>}
          {f.pairs > 0 && <g style={{ opacity: f.pairs }}>
            {id === 'read' && <><Arrow from={{ x: 0, y: 0 }} to={apply(EIG_A, EIG_V1)} role="x" width={2.5} name="Av1" /><Arrow from={{ x: 0, y: 0 }} to={apply(EIG_A, EIG_V2)} role="y" width={2.5} name="Av2" />
              <PlaneLabel {...labelAt(apply(EIG_A, EIG_V1), 6, -4)} role="x" math>Av₁</PlaneLabel><PlaneLabel {...labelAt(apply(EIG_A, EIG_V2), 10, -6)} role="y" math>Av₂</PlaneLabel></>}
            <Arrow from={{ x: 0, y: 0 }} to={id === 'read' ? { x: EIG_V1[0], y: EIG_V1[1] } : v1} role="x" width={5} name="v1" />
            {Math.hypot(v2.x, v2.y) > .05 && <Arrow from={{ x: 0, y: 0 }} to={id === 'read' ? { x: EIG_V2[0], y: EIG_V2[1] } : v2} role="y" width={5} name="v2" />}
            {id === 'plane' && <Arrow from={{ x: 0, y: 0 }} to={tipped} role="primary" width={4} name="tipped" />}
            {(id === 'read' || endpoint) && <><PlaneLabel at={id === 'read' ? { x: 2, y: 1 } : v1} dx={0} dy={20} role="x" math>{id === 'plane' && endpoint === 'end' ? 'Av₁' : 'v₁'}</PlaneLabel>
              {(id === 'read' || Math.hypot(v2.x, v2.y) > .05) && <PlaneLabel at={id === 'read' ? { x: 1, y: -1 } : v2} dx={22} dy={4} role="y" math>{id === 'plane' && endpoint === 'end' ? 'Av₂' : 'v₂'}</PlaneLabel>}</>}
          </g>}
          {mode === 'guess' && <>
            <Line dir={guessAt.x === 0 && guessAt.y === 0 ? { x: 0, y: 1 } : guessAt} half={half} role="derived" name="guess-line" />
            <g onKeyDown={(event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); lockGuess(guessAt); } }}>
              <DragPoint role="derived" value={guessAt} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-guess-hint`}
                label={`Your guess for a direction that stays on its line ${ptext(guessAt)}`} onChange={at => { head.claim(); setGuess(at); }} onCommit={lockGuess} /></g></>}
          {g && id === 'sweep' && <Line dir={g} half={half} role="derived" name="guess-mark" opacity={.6} />}
          {mode === 'explore' && <g onPointerDown={() => setFrozen(half)}>
            <DragPoint key="a1" role="x" value={cols.a1} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-hint`} label={`Ae₁ tip ${ptext(cols.a1)}`} onChange={at => setCols(c => ({ ...c, a1: at }))} onCommit={at => announce(fromColumns(at, cols.a2), probe)} />
            <DragPoint key="a2" role="y" value={cols.a2} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-hint`} label={`Ae₂ tip ${ptext(cols.a2)}`} onChange={at => setCols(c => ({ ...c, a2: at }))} onCommit={at => announce(fromColumns(cols.a1, at), probe)} />
            <DragPoint key="v" role="primary" value={probe} xSpec={SX} ySpec={SY} grid={GRID} hintId={`${uid}-hint`} label={`v tip ${ptext(probe)}`} onChange={setProbe} onCommit={at => announce(exploreM, at)} /></g>}
        </CoordinatePlane>
        <p id={`${uid}-hint`} class="sr-only">Drag the point, or focus it and use the arrow keys; each press moves one half unit.</p>
        <p id={`${uid}-guess-hint`} class="sr-only">Drag the point to choose a direction, or use the arrow keys (one half unit per press). Press Enter to lock in the direction shown.</p>
        <p class="sr-only" aria-live="polite" data-hero-said>{said}</p>
      </div>
      <div class={`th-board${f.highlight > 0 ? ' is-highlight' : ''}`} data-board>
        <div class="th-row"><span class="th-tag">A</span><Formula tex={`\\begin{bmatrix}${(f.explorable ? exploreM : id === 'cases' && f.atRest ? f.m : EIG_A).map(r => r.map(x => num(x).replace('−', '-')).join('&')).join('\\\\')}\\end{bmatrix}`} /></div>
        <div class="th-equation" data-equation={boardKey()}>{board()}</div>
        <p class="th-note">{f.atRest ? 'Exact values.' : 'Moving: values return when it stops.'}</p>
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
      <ol class="hero-chips" aria-label="Scene steps">{EIG_BEATS.map((b, i) =>
        <li key={b.id}><button type="button" aria-current={i === f.beat ? 'step' : undefined} data-hero-chip={b.id} onClick={() => goTo(i)}>{i + 1}. {b.label}</button></li>)}</ol>
    </div>
    <p class="hero-provenance">The scene uses A = [{fmt(EIG_A[0][0])}, {fmt(EIG_A[0][1])}; {fmt(EIG_A[1][0])}, {fmt(EIG_A[1][1])}], entered exactly{f.explorable ? '; explore uses the columns and v you set' : ''}. Values at rest come from the book's exact <code>multiplyVector</code>, <code>eigen2</code> and <code>testEigenvector</code>; frames in motion carry no numbers.</p>
  </div>;

  function boardKey(): string {
    if (!f.atRest) return 'moving';
    if (id === 'read' || (id === 'plane' && f.applied >= 1)) return 'pairs';
    if (f.held) return f.held.id;
    if (exactAv && f.vExact) return `${vtext(exactVector([...f.vExact]))}→${vtext(exactAv)}`;
    if (id === 'sweep' || id === 'plane') return 'lines';
    return 'start';
  }
  function board() {
    if (!f.atRest) return <span>A<span class="role-primary">v</span> follows <span class="role-primary">v</span>…</span>;
    if (id === 'read' || (id === 'plane' && f.applied >= 1)) {
      const e1 = imageOf(EIG_A, EIG_V1), e2 = imageOf(EIG_A, EIG_V2);
      return <div class="eh-pairs">
        <div><span class="role-x">A<Formula tex={vtex(exactVector([...EIG_V1]))} /> = <Formula tex={vtex(e1)} /> = <strong class="th-result">2</strong>·<Formula tex={vtex(exactVector([...EIG_V1]))} /></span></div>
        <div><span class="role-y">A<Formula tex={vtex(exactVector([...EIG_V2]))} /> = <Formula tex={vtex(e2)} /> = <strong class="th-result">−1</strong>·<Formula tex={vtex(exactVector([...EIG_V2]))} /></span></div>
        <p class="eh-def">Av = λv: same line, factor λ.</p></div>;
    }
    if (f.held) {
      const e = eigenLines(f.held.m);
      return <span data-held>{e.kind === 'no-real' ? 'No real eigenvalues' : e.kind === 'scalar' ? <>Every line: λ = <strong class="th-result">{num(e.pairs[0]!.value)}</strong></> : <>One line: λ = <strong class="th-result">{num(e.pairs[0]!.value)}</strong></>}</span>;
    }
    if (exactAv && f.vExact) {
      const vx = exactVector([...f.vExact]);
      return <span>A<span class="role-primary"><Formula tex={vtex(vx)} /></span> = <span class="role-ink"><Formula tex={vtex(exactAv)} /></span>
        {test?.onLine ? <> = <strong class="th-result">{rationalForm(test.value!).text}</strong>·<span class="role-primary">v</span></> : <span class="eh-off"> — not a multiple of v</span>}</span>;
    }
    if (id === 'sweep' || id === 'plane') return <span>Two eigen-lines: along <span class="role-x">{P1}</span> and <span class="role-y">{P2}</span></span>;
    return <span>Av vs. v</span>;
  }
}
export default function EigenHero({ scope }: { scope: string }) { return <IdScope name={scope}><Scene /></IdScope>; }
