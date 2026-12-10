/**
 * Shared chrome for Book IV hero scenes: step line, caption, play / "Next scene step", scrubber, chips, announcements.
 * A scene supplies a Timeline, its holds and rest stops, and draws one pure frame from `hero.t`.
 * Control names differ on purpose from LessonLab's "Next step" / "Previous step" further down the same page.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Timeline } from './timeline';
import { usePlayhead } from './usePlayhead';
import './hero.css';

export function useHero<Id extends string>(timeline: Timeline<Id>, guessBeat: Id) {
  const root = useRef<HTMLElement>(null), hold = timeline.end(guessBeat);
  const head = usePlayhead(timeline.total, { holds: [hold], autoplayRef: root, initial: hold });
  const [hydrated, setHydrated] = useState(false), [said, say] = useState('');
  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    const node = root.current; if (!node) return undefined;
    node.addEventListener('focusin', head.claim); node.addEventListener('pointerdown', head.claim);
    return () => { node.removeEventListener('focusin', head.claim); node.removeEventListener('pointerdown', head.claim); };
  }, [head.claim]);
  return { ...head, root, hydrated, said, say, timeline, hold, atHold: Math.abs(head.t - hold) < 1e-6 };
}
export type Hero = ReturnType<typeof useHero>;

interface ShellProps {
  hero: Omit<Hero, 'timeline'> & { timeline: Timeline<string> };
  /** Scene name, used for data-hero-scene and the accessible name. */
  name: string; title: string; caption: string;
  /** Every time at which the picture is still and readable, in order, ending at timeline.total. */
  stops: readonly number[];
  atRest: boolean; guessed: boolean; provenance: ComponentChildren; children: ComponentChildren;
}
export function HeroShell({ hero, name, title, caption, stops, atRest, guessed, provenance, children }: ShellProps) {
  const { timeline: tl, t } = hero, { index, beat } = tl.locate(t);
  const nextStop = stops.find(stop => stop > t + 1e-9);
  function goTo(i: number) {
    const start = tl.starts[i]!, end = start + tl.beats[i]!.duration;
    if (hero.motionAllowed) { hero.seek(start); hero.play(); return; }
    hero.pause(); hero.seek(stops.find(stop => stop > start + 1e-9 && stop <= end + 1e-9) ?? end);
  }
  return <section ref={hero.root} class="hero-scene" aria-label={title} data-hero-scene={name} data-hydrated={hero.hydrated} data-scene-time={t.toFixed(3)}
    data-beat={beat.id} data-playing={hero.playing} data-at-rest={atRest}>
    <p class="hero-step" aria-hidden="true">{index + 1} / {tl.beats.length} · {beat.label}</p>
    <p class="hero-caption" data-hero-caption aria-live="polite">{caption}</p>
    {children}
    <p class="sr-only" aria-live="polite" data-hero-said>{hero.said}</p>
    <div class="hero-controls">
      {hero.motionAllowed
        ? <button type="button" class="hero-play" data-hero-play onClick={hero.toggle}>{hero.playing ? 'Pause' : t >= tl.total ? 'Replay' : hero.atHold ? (guessed ? 'Show me' : 'Skip guess · continue') : 'Play'}</button>
        : <button type="button" class="hero-play" data-hero-next aria-disabled={nextStop === undefined} onClick={() => { if (nextStop !== undefined) { hero.pause(); hero.seek(nextStop); } }}>Next scene step</button>}
      <label class="hero-scrub"><span>Scene time</span>
        <input type="range" min="0" max={tl.total} step="0.05" value={t} data-hero-scrub aria-valuetext={`${t.toFixed(1)} of ${tl.total} seconds, ${beat.label}`}
          onInput={event => { hero.pause(); hero.seek(Number(event.currentTarget.value)); }} /></label>
      <ol class="hero-chips" aria-label="Scene steps">{tl.beats.map((b, i) =>
        <li key={b.id}><button type="button" aria-current={i === index ? 'step' : undefined} data-hero-chip={b.id} onClick={() => goTo(i)}>{i + 1}. {b.label}</button></li>)}</ol>
    </div>
    <p class="hero-provenance">{provenance}</p>
  </section>;
}
