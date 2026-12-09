/* Ported from Book III src/ui/motion (post-review version). Keep the two copies in step until a shared package exists. */
/**
 * Motion layer, clock half: one requestAnimationFrame playhead per scene.
 * - Holds: the playhead pauses the first time it reaches a hold time during playback (a "predict before you see" moment).
 * - Autoplay starts only when the scene is half visible and the reader has not asked for reduced motion; it pauses off screen.
 * - `initial` is the still frame shown before playback (server render, reduced motion); autoplay rewinds to 0.
 * - Reduced motion: no autoplay; scenes jump between beat end states instead of animating (see `motionAllowed`).
 */
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true); // server render and first paint: assume reduced, never flash an animation
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(query.matches); sync();
    query.addEventListener('change', sync); return () => query.removeEventListener('change', sync);
  }, []);
  return reduced;
}

export interface Playhead {
  readonly t: number; readonly playing: boolean; readonly motionAllowed: boolean;
  play(): void; pause(): void; toggle(): void; seek(t: number): void; restart(): void; claim(): void;
}

export function usePlayhead(total: number, opts: { holds?: readonly number[]; autoplayRef?: { current: Element | null }; speed?: number; initial?: number } = {}): Playhead {
  const reduced = usePrefersReducedMotion();
  const [t, setT] = useState(opts.initial ?? 0), [playing, setPlaying] = useState(false), [onScreen, setOnScreen] = useState(true);
  const time = useRef(opts.initial ?? 0), consumed = useRef(new Set<number>()), started = useRef(false);
  // Bumped synchronously by pause (and reduced-motion): a frame already queued by the previous loop sees a stale token and does nothing.
  const loop = useRef(0);
  const holds = opts.holds ?? [], speed = opts.speed ?? 1;
  const halt = () => { loop.current++; setPlaying(false); };
  /** The reader has taken control: autoplay never rewinds the scene afterwards. */
  const claim = useCallback(() => { started.current = true; }, []);
  // A seek while playing just continues from the new time; scrubbers pause first.
  // Seeking back before a hold re-arms it, so revisiting a prediction pauses there again.
  const seek = useCallback((next: number) => {
    started.current = true; time.current = Math.min(total, Math.max(0, next)); setT(time.current);
    for (const h of [...consumed.current]) if (h > time.current) consumed.current.delete(h);
  }, [total]);
  const play = useCallback(() => {
    if (time.current >= total) { consumed.current.clear(); seek(0); }
    started.current = true; setPlaying(true);
  }, [total, seek]);
  const pause = useCallback(halt, []);
  const restart = useCallback(() => { consumed.current.clear(); seek(0); started.current = true; setPlaying(true); }, [seek]);

  useEffect(() => {
    if (!playing || !onScreen) return undefined; // offscreen: no frames are scheduled at all
    const token = ++loop.current;
    let frame = 0, last: number | null = null;
    const forget = () => { last = null; }; // tab hidden → the first frame back must not add the time spent away
    document.addEventListener('visibilitychange', forget);
    const step = (now: number) => {
      if (token !== loop.current) return;
      const dt = last === null ? 0 : Math.min(.1, (now - last) / 1000) * speed; last = now;
      const from = time.current; let to = Math.min(total, from + dt);
      const hold = holds.find(h => h > from && h <= to && !consumed.current.has(h));
      if (hold !== undefined) { consumed.current.add(hold); to = hold; }
      time.current = to; setT(to);
      if (hold !== undefined || to >= total) { halt(); return; }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', forget); };
  }, [playing, onScreen, total, speed, holds.join(',')]);

  useEffect(() => {
    const node = opts.autoplayRef?.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      setOnScreen(!!entry?.isIntersecting);
      if (entry?.isIntersecting && entry.intersectionRatio >= .5 && !started.current && !reduced) { started.current = true; time.current = 0; setT(0); setPlaying(true); }
    }, { threshold: [0, .5] });
    observer.observe(node); return () => observer.disconnect();
  }, [reduced, opts.autoplayRef]);

  useEffect(() => { if (reduced) halt(); }, [reduced]);
  return { t, playing, motionAllowed: !reduced, play, pause, toggle: () => (playing ? pause() : play()), seek, restart, claim };
}
