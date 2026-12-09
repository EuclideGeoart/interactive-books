import { useEffect, useRef, useState } from 'preact/hooks';
import type { Point } from '../../platform/geometry/viewport';
import type { Grid, ParamSpec } from '../../platform/params';
import { Formula } from '../../ui/Formula';
import { IdScope, useScopedId } from '../../ui/ids';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { CoordinatePlane } from '../../ui/plane/CoordinatePlane';
import { Curve, PointMarker } from '../../ui/plane/Curve';
import { DragPoint } from '../../ui/plane/DragPoint';
import { PlaneLabel, Segment } from '../../ui/plane/primitives';
import { cachedCurve, curveOf, lineThrough, rtex, rtext } from './calculus-view';
import { BEATS, EXPLORE, F, INITIAL_GUESS, SECANT_HOLDS, SECANT_STOPS, SECANT_TIMELINE as tl, START_H, WINDOW, X_MAX, guessFeedback, quotientTex, secantFrame } from './secant-hero';
import '../../ui/motion/motion.css';
import './secant-hero.css';

const curve = cachedCurve(F.id, curveOf(F), WINDOW, F.breaks);
const STEP = .25;
const GRID: Grid = { kind: 'lattice', step: STEP };
const spec = (id: string, min: number, max: number): ParamSpec => ({
  id, name: id + ' coordinate', symbolTex: id, symbolText: id,
  domain: { min, max }, default: 0, step: STEP, maxDecimals: 2, onInvalid: 'reject',
});
const PX = spec('x', -X_MAX, X_MAX), Y = spec('y', WINDOW.yMin, WINDOW.yMax);
const text = (value: number) => String(value).replace('-', '−');
const secantTex = '\\frac{f(x+h)-f(x)}{h}';

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null);
  const head = usePlayhead(tl.total, { holds: SECANT_HOLDS, autoplayRef: root, initial: tl.end('guess') });
  const [hydrated, setHydrated] = useState(false);
  const [guess, setGuess] = useState<number | null>(null);
  const [draft, setDraft] = useState(INITIAL_GUESS);
  const [said, setSaid] = useState('');
  const [state, setState] = useState(EXPLORE);
  const [dragging, setDragging] = useState(false);
  const [onTop, setOnTop] = useState<'p' | 'q'>('q');
  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    node.addEventListener('focusin', head.claim);
    node.addEventListener('pointerdown', head.claim);
    return () => { node.removeEventListener('focusin', head.claim); node.removeEventListener('pointerdown', head.claim); };
  }, [head.claim]);

  const f = secantFrame(head.t, state, dragging);
  const values = f.values;
  const P = f.P, Q = f.shots[0]?.Q ?? P;
  const atHold = head.t === tl.end('guess');
  const next = SECANT_STOPS.find(t => t > head.t);
  const continueLabel = guess === null ? 'Skip guess · continue' : 'Show me';
  const caption = f.caption + (guess !== null && f.beat.id === 'read' ? guessFeedback(guess) : '');
  const description = !values ? f.caption
    : 'Graph of f(x) = ' + F.text + '. P is at x = ' + rtext(values.x) + '. '
      + values.secants.map(sample => 'At h = ' + rtext(sample.h) + ', the secant slope is ' + rtext(sample.exactSlope!) + '. ').join('')
      + (f.showTangent ? 'The tangent slope is ' + rtext(values.slope) + '.' : '');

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
    setSaid('Guess locked at slope ' + text(value) + '.');
  }

  function moved(which: 'p' | 'q', at: Point) {
    return which === 'p' ? { ...state, x: at.x } : { ...state, h: at.x - state.x + 0 };
  }

  function commit(which: 'p' | 'q', at: Point) {
    const updated = moved(which, at);
    const exact = secantFrame(tl.total, updated).values!;
    setDragging(false);
    setOnTop(which === 'p' ? 'q' : 'p');
    setSaid('x = ' + rtext(exact.x) + ', h = ' + rtext(exact.h) + '. '
      + (exact.secants[0] ? 'Secant slope ' + rtext(exact.secants[0].exactSlope!) + '. ' : 'The points coincide. ')
      + 'Tangent slope ' + rtext(exact.slope) + '.');
  }

  const handles = (['p', 'q'] as const).map(which => <DragPoint key={which} role={which === 'p' ? 'primary' : 'x'}
    value={which === 'p' ? P : Q} xSpec={which === 'p' ? PX : spec('x', state.x - START_H, state.x + START_H)}
    ySpec={Y} grid={GRID} hintId={uid + '-point-hint'}
    label={which === 'p' ? 'Point P' + (values ? ', x = ' + rtext(values.x) : '') : 'Point Q' + (values ? ', h = ' + rtext(values.h) : '')}
    onChange={at => setState(moved(which, at))} onCommit={at => commit(which, at)} />);
  const result = values ? f.showTangent ? rtext(values.slope) : rtext(values.secants[0]!.exactSlope!) : 'moving';

  return <div ref={root} class="hero-scene sh-scene" data-stage="hero-secant-tangent" data-hero-scene="secant-tangent"
    data-beat={f.beat.id} data-scene-time={head.t.toFixed(3)} data-playing={head.playing} data-at-rest={f.atRest} data-hydrated={hydrated}>
    <p class="hero-step" aria-hidden="true">{f.index + 1} / {BEATS.length} · {f.beat.label}</p>
    <p class="hero-caption" data-hero-caption aria-live="polite">{caption}</p>
    <div class="sh-layout">
      <div>
        <CoordinatePlane window={WINDOW} label="A parabola with secants and a tangent" description={description}>
          <Curve lines={curve} role="ink" name="curve" width={2.5} />
          {f.guessable && <Segment {...lineThrough(P, draft, WINDOW)} role="derived" dashed name="guess-line" width={2.5} />}
          {f.shots.map(({ Q: q, slope }, i) => {
            const elbow = { x: q.x, y: P.y };
            return <g key={i}>
              <Segment {...lineThrough(P, slope, WINDOW)} role="ink" dashed={i === 1} width={2} name={i === 0 ? 'secant' : 'secant-left'} />
              <Segment from={P} to={elbow} role="x" name="run" />
              <Segment from={elbow} to={q} role="y" name="rise" />
              {!f.explorable && <PointMarker at={q} role="x" name={i === 0 ? 'q-right' : 'q-left'} />}
              {!f.explorable && f.nameSecants && <PlaneLabel at={q} dx={i === 0 ? 17 : -19} dy={-13} math role="x" name="q-label">
                {i === 0 ? 'Q₊' : 'Q₋'}
              </PlaneLabel>}
            </g>;
          })}
          {f.tangent !== null && <Segment {...lineThrough(P, f.tangent, WINDOW)} role="primary" width={3} name="tangent" />}
          {!f.explorable && <PointMarker at={P} role="primary" name="p" />}
          {!f.explorable && f.atRest && <PlaneLabel at={P} dx={10} dy={-18} role="primary" math>P</PlaneLabel>}
          {f.explorable && <g onPointerDown={(event: PointerEvent) => { if (event.button === 0) setDragging(true); }}>
            {onTop === 'p' ? handles.reverse() : handles}
          </g>}
        </CoordinatePlane>
        <p id={uid + '-point-hint'} class="sr-only">Drag horizontally or press Left or Right to move along the curve in quarter-unit steps.</p>
        <p class="sr-only" aria-live="polite" data-hero-said>{said}</p>
      </div>
      <div class="sh-board" data-equation={result}>
        {!values ? <p>Values return when it stops.</p> : <>
          <div class="sh-given">
            <Formula tex={'f(x)=' + F.tex} />
            <Formula class="role-primary" tex={'x=' + rtex(values.x)} />
          </div>
          {values.secants.length > 0 && <div class="sh-slopes">
            <p>Secant slopes</p>
            {values.secants.map(sample => <div class="sh-given" key={rtext(sample.h)}>
              <Formula tex={'h=' + rtex(sample.h)} class="role-x" />
              <span class="sh-quotient">
                <Formula tex={'\\frac{' + rtex(sample.exactRise!) + '}{' + rtex(sample.h) + '}'} />
                <Formula tex={'=' + rtex(sample.exactSlope!)} />
              </span>
            </div>)}
          </div>}
          {f.showTangent && <>
            <div class="sh-limit role-primary">
              <Formula tex={"f'(" + rtex(values.x) + ')=\\lim_{h\\to0}' + secantTex + '=' + rtex(values.slope)} />
            </div>
            {f.h === 0 && <p>At h = 0 the quotient is undefined.</p>}
            {f.beat.id === 'read' && <Formula tex={'m(h)=' + quotientTex + '\\quad(h\\ne0)'} />}
          </>}
          {f.guessable && <label class="sh-guess">
            <span>Your guess for the tangent slope <strong class="role-derived">{text(draft)}</strong></span>
            <input type="range" min="-3" max="3" step={STEP} value={draft} aria-valuetext={'slope ' + text(draft)}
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

export default function SecantHero({ scope }: { scope: string }) {
  return <IdScope name={scope}><Scene /></IdScope>;
}
