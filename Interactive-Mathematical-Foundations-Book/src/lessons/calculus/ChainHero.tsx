import { useEffect, useRef, useState } from 'preact/hooks';
import { abs, type Rational } from '../../math/quantity/rational';
import { pixelsToWorld, screenToWorld, tickPositions, type Point } from '../../platform/geometry/viewport';
import type { Grid } from '../../platform/params';
import { Formula } from '../../ui/Formula';
import { IdScope, useScopedId } from '../../ui/ids';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { CoordinatePlane } from '../../ui/plane/CoordinatePlane';
import { PointMarker } from '../../ui/plane/Curve';
import { DragPoint } from '../../ui/plane/DragPoint';
import { usePlane } from '../../ui/plane/PlaneContext';
import { Arrow, PlaneLabel, Segment } from '../../ui/plane/primitives';
import { spec } from './calculus-view';
import { BEATS, CHAIN_HOLDS, CHAIN_STOPS, CHAIN_TIMELINE as tl, DX_MIN, INITIAL_GUESS, INNER, OUTER, START, WINDOW, X_LIMIT, chainFrame, exactChain, fraction, guessFeedback, type ChainInput } from './chain-hero';
import '../../ui/motion/motion.css';
import './chain-hero.css';

const LANES = [
  { title: 'Input x', role: 'ink', name: 'dx' },
  { title: 'Middle u', role: 'x', name: 'du' },
  { title: 'Output y', role: 'primary', name: 'dy' },
] as const;
const STEP = .25;
const X_GRID: Grid = { kind: 'lattice', step: STEP };
const DX_GRID: Grid = { kind: 'lattice', step: DX_MIN };
const X_SPEC = spec('x', START.x, 'input x', 'x', -X_LIMIT, X_LIMIT, STEP);
const TICKS = tickPositions(WINDOW.xMin, WINDOW.xMax, 1);
const tex = (v: Rational): string => v.den === 1n ? String(v.num)
  : (v.num < 0n ? '-' : '') + '\\frac{' + abs(v).num + '}{' + v.den + '}';
const text = (value: number) => String(value).replace('-', '−');
const paren = (v: Rational) => v.num < 0n ? '\\left(' + tex(v) + '\\right)' : tex(v);

type Frame = ReturnType<typeof chainFrame>;
function Lines({ frame, guess, state, hint, onChange, onDrag, onCommit }: {
  frame: Frame; guess: number; state: ChainInput; hint: string;
  onChange(next: ChainInput): void;
  onDrag(): void;
  onCommit(next: ChainInput): void;
}) {
  const { vp } = usePlane();
  const onLine = (x: number, lane: number): Point => ({
    x, y: screenToWorld(vp, { x: 0, y: vp.height * (.25 + lane * .26) }).y,
  });
  const shifted = (x: number, lane: number, pixels: number) => ({
    x, y: onLine(x, lane).y + pixelsToWorld(vp, pixels),
  });
  const x = frame.starts[0], dx = frame.lengths[0], nudge = x + dx;
  const xHandle = shifted(x, 0, 25), dxHandle = shifted(nudge, 0, -27);
  const pin = (at: Point) => spec('y', at.y, 'height', 'y', at.y, at.y, STEP);
  const withX = (at: Point) => ({ ...state, x: at.x });
  const withDx = (at: Point) => ({ ...state, dx: at.x - state.x });
  const y = frame.starts[2];
  return <>
    {LANES.map(({ title, role, name }, lane) => {
      const start = frame.starts[lane]!, end = start + frame.lengths[lane]!;
      const visible = lane <= frame.landed;
      return <g key={name}>
        <PlaneLabel at={onLine(WINDOW.xMin, lane)} anchor="start" dx={16} dy={-35} role={role}>{title}</PlaneLabel>
        <Arrow from={onLine(WINDOW.xMin + .12, lane)} to={onLine(WINDOW.xMax - .12, lane)} role="ink" width={1} name="number-line" />
        {TICKS.map(tick => <Segment key={tick} from={shifted(tick, lane, -4)} to={shifted(tick, lane, 4)} role="ink" width={1} name="scale-tick" />)}
        {frame.atRest && <g class="ch-ticks">{TICKS.map(tick => {
          if (frame.explorable && lane === 0 && Math.abs(tick - nudge) * vp.scale < 20) return null;
          return <PlaneLabel key={tick} at={onLine(tick, lane)} dy={18} role="ink">{text(tick)}</PlaneLabel>;
        })}</g>}
        <PointMarker at={onLine(start, lane)} role={role} radius={visible ? 4 : 3.5} filled={visible} name={name + '-start'} />
        {visible && <Arrow from={onLine(start, lane)} to={onLine(end, lane)} role={role} name={name} width={5} />}
        {visible && <PointMarker at={onLine(end, lane)} role={role} radius={3.5} name={name + '-end'} />}
      </g>;
    })}
    {frame.transfer && <Arrow from={onLine(frame.transfer.start, frame.transfer.lane)}
      to={onLine(frame.transfer.start + frame.transfer.length, frame.transfer.lane)}
      role={frame.landed === 0 ? 'x' : 'primary'} name="transfer" width={5} />}
    {frame.guessable && <Arrow from={shifted(y, 2, 20)} to={shifted(y + guess * dx, 2, 20)} role="derived" name="guess-interval" />}
    {frame.explorable && <>
      <Segment from={shifted(y, 2, 24)} to={shifted(frame.finiteEnd, 2, 24)} role="y" dashed width={2.5} name="finite-output" />
      <PointMarker at={shifted(frame.finiteEnd, 2, 24)} role="y" filled={false} radius={3.5} name="finite-end" />
      <Segment from={onLine(x, 0)} to={xHandle} role="primary" width={1.5} />
      <Segment from={onLine(nudge, 0)} to={dxHandle} role="x" width={1.5} />
      <g onPointerDown={(event: PointerEvent) => { if (event.button === 0) onDrag(); }}>
        <DragPoint value={xHandle} xSpec={X_SPEC} ySpec={pin(xHandle)} grid={X_GRID} role="primary"
          label={'Input x' + (frame.exact ? ', ' + fraction(frame.exact.x) : '')} hintId={hint}
          onChange={at => onChange(withX(at))} onCommit={at => onCommit(withX(at))} />
        <DragPoint value={dxHandle} xSpec={spec('q', nudge, 'nudge endpoint', 'x+dx', x + DX_MIN, x + START.dx, DX_MIN, 4)}
          ySpec={pin(dxHandle)} grid={DX_GRID} role="x" label={'Nudge size' + (frame.exact ? ', ' + fraction(frame.exact.dx) : '')}
          hintId={hint} onChange={at => onChange(withDx(at))} onCommit={at => onCommit(withDx(at))} />
      </g>
    </>}
  </>;
}

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null);
  const head = usePlayhead(tl.total, { holds: CHAIN_HOLDS, autoplayRef: root, initial: tl.end('guess') });
  const [hydrated, setHydrated] = useState(false);
  const [guess, setGuess] = useState<number | null>(null);
  const [draft, setDraft] = useState(INITIAL_GUESS);
  const [said, setSaid] = useState('');
  const [state, setState] = useState(START);
  const [dragging, setDragging] = useState(false);
  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    node.addEventListener('focusin', head.claim);
    node.addEventListener('pointerdown', head.claim);
    return () => { node.removeEventListener('focusin', head.claim); node.removeEventListener('pointerdown', head.claim); };
  }, [head.claim]);

  const f = chainFrame(head.t, state, dragging);
  const v = f.exact;
  const atHold = head.t === tl.end('guess');
  const next = CHAIN_STOPS.find(t => t > head.t);
  const continueLabel = guess === null ? 'Skip guess · continue' : 'Show me';
  const caption = f.caption + (guess !== null && f.beat.id === 'read' ? guessFeedback(guess) : '');
  const description = v ? 'Input x is ' + fraction(v.x) + ', with a nudge of ' + fraction(v.dx) + '. '
    + (f.landed >= 1 ? 'The middle interval starts at ' + fraction(v.u) + ' and changes by ' + fraction(v.du) + '. ' : '')
    + (f.landed === 2 ? 'The local output interval starts at ' + fraction(v.y) + ' and changes by ' + fraction(v.dy) + '. ' : '')
    + (f.explorable ? 'The dashed finite output interval changes by ' + fraction(v.actualDy) + '.' : '')
    : 'The intervals are moving. Values return when they stop.';

  function goTo(id: typeof f.beat.id) {
    if (head.motionAllowed && id !== 'explore') {
      head.seek(tl.start(id));
      head.play();
    } else {
      head.pause();
      head.seek(tl.end(id));
    }
  }

  function lockGuess(value: number) {
    head.claim();
    setGuess(value);
    setSaid('Guess locked at factor ' + text(value) + '.');
  }

  function commit(nextState: ChainInput) {
    const e = exactChain(nextState);
    setState(nextState);
    setDragging(false);
    setSaid('x = ' + fraction(e.x) + ', nudge ' + fraction(e.dx) + '. Local rate ' + fraction(e.product) + '. Finite ratio ' + fraction(e.finite) + '.');
  }

  const result = v ? f.landed === 2 ? fraction(v.product) : f.landed === 1 ? fraction(v.inner) : undefined : 'moving';

  return <div ref={root} class="hero-scene ch-scene" data-stage="hero-chain-rule" data-hero-scene="chain-rule"
    data-beat={f.beat.id} data-scene-time={head.t.toFixed(3)} data-playing={head.playing} data-at-rest={f.atRest} data-hydrated={hydrated}>
    <p class="hero-step" aria-hidden="true">{f.index + 1} / {BEATS.length} · {f.beat.label}</p>
    <p class="hero-caption" data-hero-caption aria-live="polite">{caption}</p>
    <div class="ch-layout">
      <div>
        <CoordinatePlane window={WINDOW} label="Three number lines on the same scale" description={description}>
          <Lines frame={f} guess={draft} state={state} hint={uid + '-point-hint'}
            onChange={setState} onDrag={() => setDragging(true)} onCommit={commit} />
        </CoordinatePlane>
        <p id={uid + '-point-hint'} class="sr-only">Drag horizontally or press Left or Right. The upper handle moves x by a quarter unit. The lower handle changes the nudge by a sixteenth.</p>
        <p class="sr-only" aria-live="polite" data-hero-said>{said}</p>
      </div>
      <div class="ch-board" data-equation={result}>
        {!v ? <p>Values return when it stops.</p> : <>
          <div class="ch-given">
            <Formula tex={'g(x)=' + INNER.tex('x')} class="role-x" />
            <Formula tex={'f(u)=' + OUTER.tex('u')} class="role-y" />
          </div>
          <div class="ch-given">
            <Formula tex={'x=' + tex(v.x)} />
            <Formula tex={'dx=' + tex(v.dx)} />
          </div>
          {f.landed >= 1 && <div class="ch-step role-x">
            <Formula tex={"g'(" + tex(v.x) + ')=' + tex(v.inner)} />
            <Formula tex={'du=' + paren(v.inner) + '\\cdot' + tex(v.dx) + '=' + tex(v.du)} />
          </div>}
          {f.landed === 2 && <>
            <div class="ch-step role-y">
              <Formula tex={"f'(" + tex(v.u) + ')=' + tex(v.outer)} />
              <Formula tex={'dy=' + paren(v.outer) + '\\cdot' + paren(v.du) + '=' + tex(v.dy)} />
            </div>
            <div class="ch-product">
              <div class="ch-formula"><Formula tex={'\\frac{dy}{dx}='} /><Formula tex={"f'(g(x))"} class="role-y" />
                <Formula tex={"\\cdot\\,g'(x)"} class="role-x" /></div>
              <div class="ch-formula"><Formula tex={'=' + tex(v.outer)} class="role-y" /><Formula tex={'\\cdot' + paren(v.inner)} class="role-x" />
                <Formula tex={'=' + tex(v.product)} class="role-primary ch-result" /></div>
            </div>
            {f.explorable && <div class="ch-finite">
              <p>Dashed interval · finite output change</p>
              <Formula tex={'\\frac{\\Delta y}{\\Delta x}=\\frac{' + tex(v.actualDy) + '}{' + tex(v.dx) + '}=' + tex(v.finite)} />
              <p>This finite ratio tends to the derivative as the nudge shrinks toward zero.</p>
            </div>}
          </>}
          {f.guessable && <label class="ch-guess">
            <span>Your guess for the combined stretch <strong class="role-derived">{text(draft)}</strong></span>
            <input type="range" min="-6" max="6" step={STEP} value={draft} aria-valuetext={'factor ' + text(draft)}
              onInput={event => {
                const value = Number(event.currentTarget.value);
                setDraft(value);
                if (guess !== null) setGuess(value);
              }}
              onChange={event => lockGuess(Number(event.currentTarget.value))}
              onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); lockGuess(draft); } }} />
          </label>}
        </>}
      </div>
    </div>
    <div class="hero-controls">
      {head.motionAllowed
        ? <button type="button" class="hero-play" data-hero-play onClick={head.toggle}>
          {head.playing ? 'Pause' : atHold ? continueLabel : head.t === tl.total ? 'Replay' : 'Play'}</button>
        : <button type="button" class="hero-play" data-hero-next aria-disabled={next === undefined} onClick={() => {
          if (next !== undefined) { head.pause(); head.seek(next); }
        }}>{atHold ? continueLabel : 'Next step'}</button>}
      <label class="hero-scrub"><span>Scene time</span>
        <input type="range" min="0" max={tl.total} step=".01" value={head.t} data-hero-scrub
          aria-valuetext={head.t.toFixed(1) + ' of ' + tl.total + ' seconds, ' + f.beat.label}
          onInput={event => { head.pause(); head.seek(Number(event.currentTarget.value)); }} /></label>
      <ol class="hero-chips" aria-label="Scene steps">{BEATS.map((beat, index) =>
        <li key={beat.id}><button type="button" aria-current={f.beat.id === beat.id ? 'step' : undefined} data-hero-chip={beat.id}
          onClick={() => goTo(beat.id)}>{index + 1}. {beat.label}</button></li>)}</ol>
    </div>
  </div>;
}

export default function ChainHero({ scope }: { scope: string }) {
  return <IdScope name={scope}><Scene /></IdScope>;
}
