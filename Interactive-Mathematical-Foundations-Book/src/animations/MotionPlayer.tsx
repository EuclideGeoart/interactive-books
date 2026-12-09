import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { FormulaScroll } from '../ui/FormulaScroll';
import { loadScene } from './registry';
import type { Scene } from './types';
import { MotionCanvas } from './MotionCanvas';
import { MotionDerivation } from './MotionDerivation';

const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];

function Player({ scene, title }: { scene: Scene; title: string }) {
  const [time, setTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [parameters, setParameters] = useState(() => Object.fromEntries(
    (scene.parameters ?? []).map(parameter => [parameter.id, parameter.initial]),
  ));
  const clock = useRef(0);
  const ended = time >= scene.duration;
  const current = scene.checkpoints.findLastIndex(checkpoint => checkpoint.at <= time);
  const checkpoint = scene.checkpoints[current];
  const frameTime = reduced && !ended ? checkpoint?.at ?? 0 : time;
  const hasDerivation = scene.checkpoints.some(stop => stop.terms?.length);
  const equation = useMemo(() => checkpoint?.terms?.length
    ? <MotionDerivation terms={checkpoint.terms} reduced={reduced} />
    : checkpoint?.tex && <FormulaScroll label="Checkpoint equation" tex={checkpoint.tex} />, [checkpoint, reduced]);

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => setReduced(preference.matches);
    read();
    preference.addEventListener('change', read);
    return () => preference.removeEventListener('change', read);
  }, []);

  useLayoutEffect(() => {
    if (!playing || !visible) return;
    let previous: number | undefined;
    let frame = requestAnimationFrame(advance);
    function advance(now: number) {
      if (previous !== undefined) {
        const delta = Math.min(now - previous, 100) / 1000;
        clock.current = Math.min(scene.duration, clock.current + delta * speed);
        setTime(clock.current);
        if (clock.current === scene.duration) {
          setPlaying(false);
          return;
        }
      }
      previous = now;
      frame = requestAnimationFrame(advance);
    }
    return () => cancelAnimationFrame(frame);
  }, [playing, visible, speed, scene.duration]);

  function seek(next: number) {
    clock.current = next;
    setTime(next);
  }

  function scrub(next: number) {
    setPlaying(false);
    seek(next);
  }

  function toggle() {
    if (playing) setPlaying(false);
    else {
      if (ended) seek(0);
      setPlaying(true);
    }
  }

  const caption = checkpoint && (
    <div class="motion-caption" aria-live="polite" data-motion-checkpoint={checkpoint.label}>
      <p>{checkpoint.note}</p>
      {equation}
    </div>
  );

  return (
    <>
      <MotionCanvas title={title} scene={scene} time={frameTime} parameters={parameters} onVisibility={setVisible} />
      {hasDerivation && <div class="motion-reasoning">{caption}</div>}
      <div class="motion-controls">
        <div class="motion-transport" role="group" aria-label="Playback controls">
          <button type="button" class="motion-play" onClick={toggle}>{playing ? 'Pause' : ended ? 'Replay' : 'Play'}</button>
          <button type="button" onClick={() => seek(0)}>Restart</button>
          <label class="motion-speed">Speed
            <select value={speed} onChange={event => setSpeed(Number(event.currentTarget.value))}>
              {speeds.map(rate => <option key={rate} value={rate}>{rate}×</option>)}
            </select>
          </label>
        </div>
        <label class="motion-range">
          <span>Timeline <span class="motion-time" aria-hidden="true">{time.toFixed(2)} / {scene.duration}s</span></span>
          <input type="range" min={0} max={scene.duration} step={0.01} value={time} aria-label="Timeline"
            aria-valuetext={`${time.toFixed(2)} of ${scene.duration} seconds`}
            onInput={event => scrub(event.currentTarget.valueAsNumber)} />
        </label>
        {reduced && <p class="motion-preference">Reduced motion is on. The canvas shows checkpoint frames.</p>}
        {!!scene.checkpoints.length && (
          <div class="motion-checkpoints" role="group" aria-label="Timeline checkpoints">
            {scene.checkpoints.map((stop, i) => (
              <button key={stop.at} type="button" aria-current={i === current ? 'step' : undefined} onClick={() => scrub(stop.at)}>{stop.label}</button>
            ))}
          </div>
        )}
        {!hasDerivation && caption}
        {!!scene.parameters?.length && (
          <div class="motion-parameters" role="group" aria-label="Scene parameters">
            {scene.parameters.map(parameter => (
              <label key={parameter.id} class="motion-range">
                <span>{parameter.label} <span class="motion-time" aria-hidden="true">{parameters[parameter.id]}</span></span>
                <input type="range" min={parameter.min} max={parameter.max} step={parameter.step} value={parameters[parameter.id]}
                  onInput={event => {
                    const value = event.currentTarget.valueAsNumber;
                    setParameters(values => ({ ...values, [parameter.id]: value }));
                  }} />
              </label>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export default function MotionPlayer({ sceneId, title }: { sceneId: string; title: string }) {
  const [scene, setScene] = useState<Scene>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void loadScene(sceneId).then(
      loaded => { if (active) setScene(loaded); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [sceneId]);

  if (scene) return <Player scene={scene} title={title} />;
  return (
    <div class="motion-placeholder" role="status">
      <p>{failed ? 'The animation could not load. Reload the page to try again.' : 'Loading animation…'}</p>
    </div>
  );
}
