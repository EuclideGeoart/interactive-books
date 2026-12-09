import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { rationalForm, rootForm } from '../../math/quantity/exactform';
import type { Rational } from '../../math/quantity/rational';
import type { Point } from '../../platform/geometry/viewport';
import type { Grid, ParamSpec } from '../../platform/params';
import { Formula } from '../../ui/Formula';
import { IdScope, useScopedId } from '../../ui/ids';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { CoordinatePlane } from '../../ui/plane/CoordinatePlane';
import { PointMarker } from '../../ui/plane/Curve';
import { DragPoint } from '../../ui/plane/DragPoint';
import { Arrow, PlaneLabel, RightAngle, Segment } from '../../ui/plane/primitives';
import { BEATS, START, INITIAL_GUESS, ORIGIN, PROJECTION_HOLDS, PROJECTION_STOPS, PROJECTION_TIMELINE as tl, fmt, fraction, guessFactor, guessFeedback, guessPoint, projection, projectionFrame, type Pair } from './projection-hero';
import '../../ui/motion/motion.css';
import './projection-hero.css';

const HALF = 5.25;
const DOMAIN = 4;
const grid: Grid = { kind: 'lattice', step: .5 };
const guessGrid: Grid = { kind: 'free' };
const spec = (id: string, limit: number): ParamSpec => ({
  id, name: id + ' coordinate', symbolTex: id, symbolText: id,
  domain: { min: -limit, max: limit }, default: 0, step: .5, maxDecimals: 1, onInvalid: 'reject',
});
const SX = spec('x', DOMAIN), SY = spec('y', DOMAIN);
const GX = spec('x', 6), GY = spec('y', 6);
const rtex = (value: Rational) => rationalForm(value).tex;
const GIVEN = projection(START);
const fracTex = (r: Rational) => r.den === 1n ? rtex(r) : (r.num < 0n ? '-' : '') + '\\frac{' + (r.num < 0n ? -r.num : r.num) + '}{' + r.den + '}';
const columnTex = ({ x, y }: typeof GIVEN.u) => '\\begin{bmatrix}' + fracTex(x) + '\\\\' + fracTex(y) + '\\end{bmatrix}';
const factor = (r: Rational) => r.num < 0n ? '(' + fraction(r) + ')' : fraction(r);
const ptext = ({ x, y }: Point) => '(' + x + ', ' + y + ')';
const magnitude = (p: Point) => Math.max(Math.abs(p.x), Math.abs(p.y));

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null);
  const head = usePlayhead(tl.total, { holds: PROJECTION_HOLDS, autoplayRef: root, initial: tl.end('guess') });
  const [hydrated, setHydrated] = useState(false);
  const [guess, setGuess] = useState<number | null>(null);
  const draft = useRef(INITIAL_GUESS);
  const [vectors, setVectors] = useState(START);
  const [frozen, setFrozen] = useState<number | null>(null);
  const [onTop, setOnTop] = useState<keyof Pair>('b');
  const [said, setSaid] = useState('');
  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    node.addEventListener('focusin', head.claim);
    node.addEventListener('pointerdown', head.claim);
    return () => { node.removeEventListener('focusin', head.claim); node.removeEventListener('pointerdown', head.claim); };
  }, [head.claim]);

  const f = projectionFrame(head.t, vectors, frozen !== null);
  const d = f.exact;
  // Even during a frozen drag, the largest possible projection component is 2(1 + √2) < HALF.
  const half = f.explorable ? frozen ?? Math.max(HALF, Math.ceil(Math.max(magnitude(f.a), magnitude(f.b), magnitude(f.foot ?? ORIGIN)) + 1.25)) : HALF;
  const planeWindow = useMemo(() => ({ xMin: -half, xMax: half, yMin: -half, yMax: half }), [half]);
  const lineEnd = f.direction && { x: f.direction.x * half * Math.SQRT2, y: f.direction.y * half * Math.SQRT2 };
  const caption = f.caption + (guess !== null && f.beat.id === 'read' ? guessFeedback(guess) : '');
  const description = !f.atRest ? f.caption
    : d?.defined ? 'Blue a = ' + fmt(d.u) + '. Orange b = ' + fmt(d.v) + '. Its purple shadow ends at ' + fmt(d.projected) + '. The residual ' + fmt(d.residual) + ' has dot product zero with a.'
    : d ? 'The blue vector a is zero, so it defines no projection line.' : f.caption;
  const nextStop = PROJECTION_STOPS.find(stop => stop > head.t);
  const atHold = head.t === tl.end('guess');
  const continueLabel = guess === null ? 'Skip guess · continue' : 'Show me';

  function goTo(id: typeof f.beat.id) {
    if (head.motionAllowed && id !== 'explore') {
      head.seek(tl.start(id));
      head.play();
    } else {
      head.pause();
      head.seek(tl.end(id));
    }
  }

  function lockGuess() {
    head.claim();
    setGuess(draft.current);
    setSaid('Guess locked at ' + ptext(guessPoint(draft.current)) + '.');
  }

  function commitVector(which: keyof Pair, at: Point) {
    setFrozen(null);
    setOnTop(which === 'a' ? 'b' : 'a');
    const exact = projection({ ...vectors, [which]: at });
    setSaid(which + ' = ' + ptext(at) + '. ' + (exact.defined ? 'Shadow foot ' + fmt(exact.projected) + '.' : 'A zero direction has no projection line.'));
  }

  const guessAt = guessPoint(guess ?? INITIAL_GUESS);
  const handles = (['a', 'b'] as const).map(which => <DragPoint key={which} role={which === 'a' ? 'x' : 'primary'}
    value={vectors[which]} xSpec={SX} ySpec={SY} grid={grid} hintId={uid + '-vector-hint'}
    label={which + ' tip ' + (f.atRest ? ptext(vectors[which]) : '')}
    onChange={at => setVectors(old => ({ ...old, [which]: at }))}
    onCommit={at => commitVector(which, at)} />);
  const zeroShadow = f.foot?.x === 0 && f.foot.y === 0;
  const aName = (f.a.x === 0 && f.a.y === 0) ? 'a = 0' : 'a';

  return <div ref={root} class="hero-scene ph-scene" data-hero-scene="vector-projection" data-stage="hero-vector-projection"
    data-hydrated={hydrated} data-beat={f.beat.id} data-scene-time={head.t.toFixed(3)} data-playing={head.playing} data-at-rest={f.atRest}>
    <p class="hero-step" aria-hidden="true">{f.index + 1} / {BEATS.length} · {f.beat.label}</p>
    <p class="hero-caption" data-hero-caption aria-live="polite">{caption}</p>
    <div class="ph-layout">
      <div>
        <CoordinatePlane window={planeWindow} label="A vector and its shadow along a direction" description={description}>
          {f.showLine && lineEnd && <Segment from={{ x: -lineEnd.x, y: -lineEnd.y }} to={lineEnd} role="x" width={2} name="direction-line" />}
          {f.foot && <Arrow from={ORIGIN} to={f.foot} role="derived" width={8} name="shadow" />}
          <Arrow from={ORIGIN} to={f.a} role="x" width={3} name="a" />
          <Arrow from={ORIGIN} to={f.b} role="primary" name="b" />
          {f.foot && <>
            <Segment from={f.foot} to={f.b} role="ink" dashed width={2} name="drop" />
            <PointMarker at={f.foot} role="derived" radius={4.5} name="shadow-foot" />
            {f.showAngle && lineEnd && <RightAngle corner={f.foot} towardA={f.foot.x * lineEnd.x + f.foot.y * lineEnd.y > 0 ? ORIGIN : lineEnd} towardB={f.b} />}
            {f.nameShadow && <PlaneLabel at={f.foot} dx={zeroShadow ? -29 : 26} dy={zeroShadow ? 34 : 18}
              role="derived" name="shadow-label">{zeroShadow ? 'zero shadow' : 'shadow'}</PlaneLabel>}
          </>}
          {!f.explorable && <PlaneLabel at={f.a} dx={-15} dy={-16} role="x" math name="a-label">{f.atRest ? aName : 'a'}</PlaneLabel>}
          {!f.explorable && f.nameB && <PlaneLabel at={f.b} dx={16} dy={-16} role="primary" math name="b-label">b</PlaneLabel>}
          {guess !== null && (f.beat.id === 'reveal' || f.beat.id === 'read') &&
            <PointMarker at={guessAt} role="derived" filled={false} radius={8} name="guess-mark" />}
          {f.guessable && <g onKeyDown={(event: KeyboardEvent) => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); lockGuess(); }
          }}>
            <DragPoint role="derived" value={guessAt} xSpec={GX} ySpec={GY} grid={guessGrid} hintId={uid + '-guess-hint'}
              label={'Your guess for the shadow foot ' + ptext(guessAt)}
              onChange={at => { draft.current = guessFactor(at); setGuess(draft.current); }}
              onCommit={lockGuess} />
          </g>}
          {f.explorable && <g onPointerDown={(event: PointerEvent) => { if (event.button === 0) setFrozen(half); }}>
            {onTop === 'a' ? handles.reverse() : handles}
          </g>}
        </CoordinatePlane>
        <p id={uid + '-vector-hint'} class="sr-only">Drag the tip or use the arrow keys to move it in half-unit steps.</p>
        <p id={uid + '-guess-hint'} class="sr-only">Drag along the line or use the arrow keys. Press Enter or Space to lock the guess where it is.</p>
        <p class="sr-only" aria-live="polite" data-hero-said>{said}</p>
      </div>
      <div class="ph-board" data-equation={d ? d.defined ? fmt(d.projected) : 'undefined' : f.revealed ? 'moving' : undefined}>
        {!f.revealed ? <>
          <div class="ph-given" data-given>
            <Formula tex={'\\mathbf a=' + columnTex(GIVEN.u)} class="role-x" />
            <Formula tex={'\\mathbf b=' + columnTex(GIVEN.v)} class="role-primary" />
          </div>
          <p>Shadow of <span class="role-primary">b</span> on <span class="role-x">a</span>’s line = <strong class="role-derived">?</strong></p>
        </> : !f.atRest ? <p>Values return when it stops.</p> : d?.defined ? <>
          <p class="ph-dot" data-dot-product>a·b = <span class="role-x">{factor(d.u.x)}</span>·<span class="role-primary">{factor(d.v.x)}</span>
            {' + '}<span class="role-x">{factor(d.u.y)}</span>·<span class="role-primary">{factor(d.v.y)}</span> = {fraction(d.product)}</p>
          <p>a·a = {fraction(d.denominator)}</p>
          <p><Formula tex={fracTex(d.factor)} class="role-derived" /> copies of <span class="role-x">a</span></p>
          <div class="ph-equation">
            <Formula tex={'\\operatorname{proj}_{\\mathbf a}\\mathbf b=' + fracTex(d.factor)} class="role-derived" />
            <Formula tex={'\\mathbf a'} class="role-x" />
            <Formula tex={'=\\left(' + fracTex(d.projected.x) + ', ' + fracTex(d.projected.y) + '\\right)'} class="role-derived ph-result" />
          </div>
          <div>
            <p>Signed length along a</p>
            <Formula tex={'\\frac{\\mathbf a\\cdot\\mathbf b}{\\lVert\\mathbf a\\rVert}=' +
              (d.product.num === 0n ? rtex(d.product) :
                d.uNorm.kind === 'exact' ? '\\frac{' + rtex(d.product) + '}{' + rootForm(d.uNorm.root).tex + '}' : '\\text{undefined}')} />
          </div>
          <div>
            <p>The dashed remainder is perpendicular</p>
            <Formula tex={'(\\mathbf b-\\operatorname{proj}_{\\mathbf a}\\mathbf b)\\cdot\\mathbf a=' + rtex(d.residualDot)} />
          </div>
        </> : <p>A zero vector a defines no line. Its projection is undefined.</p>}
      </div>
    </div>
    <div class="hero-controls">
      {head.motionAllowed
        ? <button type="button" class="hero-play" data-hero-play onClick={head.toggle}>
          {head.playing ? 'Pause' : atHold ? continueLabel : head.t === tl.total ? 'Replay' : 'Play'}</button>
        : <button type="button" class="hero-play" data-hero-next aria-disabled={nextStop === undefined} onClick={() => {
          if (nextStop !== undefined) { head.pause(); head.seek(nextStop); }
        }}>{atHold ? continueLabel : 'Next step'}</button>}
      <label class="hero-scrub"><span>Scene time</span>
        <input type="range" min="0" max={tl.total} step="0.05" value={head.t} data-hero-scrub aria-valuetext={head.t.toFixed(1) + ' of ' + tl.total + ' seconds, ' + f.beat.label}
          onInput={event => { head.pause(); head.seek(Number(event.currentTarget.value)); }} /></label>
      <ol class="hero-chips" aria-label="Scene steps">{BEATS.map((beat, index) =>
        <li key={beat.id}><button type="button" aria-current={f.beat.id === beat.id ? 'step' : undefined} data-hero-chip={beat.id}
          onClick={() => goTo(beat.id)}>{index + 1}. {beat.label}</button></li>)}</ol>
    </div>
  </div>;
}

export default function ProjectionHero({ scope }: { scope: string }) {
  return <IdScope name={scope}><Scene /></IdScope>;
}
