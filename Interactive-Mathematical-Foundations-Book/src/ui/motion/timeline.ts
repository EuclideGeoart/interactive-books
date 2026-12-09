/* Ported from Book III src/ui/motion (post-review version). Keep the two copies in step until a shared package exists. */
/**
 * Motion layer, pure half: easing, interpolation and beat timelines. No DOM, no clock — every scene frame is a pure
 * function of scene time t, so a scrubber, a test and the animation loop all see exactly the same picture.
 */
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const easeInOutCubic = (p: number) => { const x = clamp(p); return x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
export const easeOutBack = (p: number) => { const x = clamp(p), c = 1.4; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
/** Progress of p inside the sub-window [from, to] of a beat, clamped to 0..1. */
export const window01 = (p: number, from: number, to: number) => clamp((p - from) / (to - from));

export interface Beat<Id extends string = string> { readonly id: Id; readonly label: string; readonly duration: number; readonly caption: string }
export interface Located<Id extends string> { readonly index: number; readonly beat: Beat<Id>; readonly start: number; readonly p: number }

export class Timeline<Id extends string> {
  readonly starts: readonly number[];
  readonly total: number;
  constructor(readonly beats: readonly Beat<Id>[]) {
    if (beats.length === 0) throw new RangeError('A timeline needs at least one beat.');
    let acc = 0; const starts: number[] = [];
    for (const b of beats) {
      if (!(b.duration > 0) || !Number.isFinite(b.duration)) throw new RangeError(`Beat ${b.id} needs a positive finite duration.`);
      starts.push(acc); acc += b.duration;
    }
    this.starts = starts; this.total = acc;
  }
  start(id: Id): number { const i = this.beats.findIndex(b => b.id === id); if (i < 0) throw new RangeError(`Unknown beat ${id}.`); return this.starts[i]!; }
  end(id: Id): number { const i = this.beats.findIndex(b => b.id === id); return this.start(id) + this.beats[i]!.duration; }
  /** Beat containing t and local progress p in 0..1. A beat owns its end instant, so a hold at a beat's end still shows that beat. */
  locate(t: number): Located<Id> {
    const time = clamp(t, 0, this.total);
    let index = this.beats.length - 1;
    for (let i = 0; i < this.beats.length; i++) if (time <= this.starts[i]! + this.beats[i]!.duration) { index = i; break; }
    const beat = this.beats[index]!, start = this.starts[index]!;
    return { index, beat, start, p: clamp((time - start) / beat.duration) };
  }
  /** Progress through a named beat at time t: 0 before it, 1 after it. */
  progress(id: Id, t: number): number { return clamp((t - this.start(id)) / (this.end(id) - this.start(id))); }
}
