/**
 * VI.4 hero scene: "gradient descent walks downhill, straight across the contours, and the step size decides whether it
 * glides, zigzags or explodes". Every picture is frame(t): a pure function of scene time. The objective is the chapter's
 * L = x²/2 + 2y². At rest, iterates and losses are exact (the book's `exactQuadraticStep`); moving frames carry no numbers.
 */
import { exactQuadraticStep } from '../../math/optimization/objectives';
import { add, fromDecimal, half, mul, rational, toNumber, type Rational } from '../../math/quantity/rational';
import type { Point } from '../../platform/geometry/viewport';
import { Timeline, easeInOutCubic, window01, type Beat } from '../../ui/motion/timeline';

export const GD_START = [2, 1] as const;
/** η = 0.4: x shrinks by 1 − η = 0.6 and y by 1 − 4η = −0.6 each step, so the walk zigzags across the valley. */
export const GD_ETA = .4;
export const GD_STEPS = 6;
export type R2 = readonly [Rational, Rational];

const R = (x: number): Rational => { const r = fromDecimal(x, 6); if (!r) throw new RangeError(`${x} is not an exact decimal.`); return r; };
export const exactLoss = (p: R2): Rational => add(half(mul(p[0], p[0])), mul(rational(2n), mul(p[1], p[1])));
export const loss = (p: Point) => p.x * p.x / 2 + 2 * p.y * p.y;
export const gradient = (p: Point): Point => ({ x: p.x, y: 4 * p.y });
export const toPt = (p: R2): Point => ({ x: toNumber(p[0]), y: toNumber(p[1]) });

/** The exact walk θ₀, θ₁, … θₙ for a start and learning rate. */
export function walk(start: readonly [number, number], eta: number, n = GD_STEPS): R2[] {
  const e = R(eta); let p: R2 = [R(start[0]), R(start[1])]; const out: R2[] = [p];
  for (let k = 0; k < n; k++) { p = exactQuadraticStep(p, e).next; out.push(p); }
  return out;
}

export type CaseId = 'start' | 'slow' | 'explode' | 'back';
export interface GdCase { readonly id: CaseId; readonly eta: number; readonly note: string }
export const GD_CASES: readonly GdCase[] = [
  { id: 'start', eta: GD_ETA, note: '' },
  { id: 'slow', eta: .25, note: 'η = 0.25: the steep y-direction is fixed in one step, but along the shallow x-direction each step only removes a quarter. Safe, but slow.' },
  { id: 'explode', eta: .52, note: 'η = 0.52: just past 2/4 = 0.5, each step overshoots the steep direction by more than it corrects. The zigzag grows and the loss climbs.' },
  { id: 'back', eta: GD_ETA, note: '' },
];

const fmt = (x: number) => (Number.isInteger(x) ? String(x) : String(Number(x.toFixed(4)))).replace('-', '−');
const P = (p: Point) => `(${fmt(p.x)}, ${fmt(p.y)})`;
const W = walk(GD_START, GD_ETA), T0 = toPt(W[0]!), T1 = toPt(W[1]!), G0 = gradient(T0), EG0 = { x: GD_ETA * G0.x, y: GD_ETA * G0.y };
export const GD_FIRST = T1;

type Id = 'map' | 'gradient' | 'guess' | 'step' | 'read' | 'descend' | 'cases';
export const GD_BEATS: readonly Beat<Id>[] = [
  { id: 'map', label: 'Contour map', duration: 3.5, caption: `Look down on the loss L = x²/2 + 2y². Each ellipse is one height, and the valley is steep in y, shallow in x. We start at θ₀ = ${P(T0)}, where L = ${fmt(loss(T0))}.` },
  { id: 'gradient', label: 'Gradient', duration: 4, caption: `The gradient ∇L = (x, 4y) = ${P(G0)} points straight uphill, at a right angle to the contour. Scaled by the step size η = ${fmt(GD_ETA)}, it is the arrow η∇L = ${P(EG0)}.` },
  { id: 'guess', label: 'Guess', duration: 3, caption: 'One step of gradient descent: θ₁ = θ₀ − η∇L, the arrow flipped to point downhill. Before you see it, drag the purple point to where you think θ₁ lands.' },
  { id: 'step', label: 'Step', duration: 4, caption: 'Take the step: −η∇L, straight across the contour lines.' },
  { id: 'read', label: 'Read it', duration: 4.5, caption: `θ₁ = ${P(T0)} − ${fmt(GD_ETA)}·${P(G0)} = ${P(T1)}. The loss fell from ${fmt(loss(T0))} to ${fmt(loss(T1))}, but the step overshot the valley floor: y went from ${fmt(T0.y)} to ${fmt(T1.y)}.` },
  { id: 'descend', label: 'Keep going', duration: 6, caption: `Repeat. Every step multiplies x by ${fmt(1 - GD_ETA)} and y by ${fmt(1 - 4 * GD_ETA)}: a zigzag across the valley that still closes in on the minimum.` },
  { id: 'cases', label: 'Step size', duration: 10, caption: 'The same rule with a different η gives a very different walk.' },
];
export const GD_TIMELINE = new Timeline(GD_BEATS);
const tl = GD_TIMELINE, legs = GD_CASES.length - 1;
export const GD_HOLDS = [tl.end('guess')] as const;
export const caseRest = (i: number) => tl.start('cases') + ((tl.end('cases') - tl.start('cases')) / legs) * (i + .8);
export const GD_STOPS: readonly number[] = [
  ...GD_BEATS.filter(b => b.id !== 'cases').map(b => tl.end(b.id)),
  ...GD_CASES.slice(1, -1).map((_, i) => caseRest(i)),
  tl.total,
];
export const GD_EXPLORE_CAPTION = 'Your turn: drag the start θ₀ and change η. Find the largest step size that still settles, and watch what happens just past it.';

export interface GdFrame {
  readonly beat: number; readonly caption: string; readonly atRest: boolean;
  readonly contours: number; readonly gradient: number;
  /** Learning rate of the walk being drawn, and how many of its steps are drawn (fractional: the last one is growing). */
  readonly eta: number; readonly start: readonly [number, number]; readonly steps: number;
  readonly held: GdCase | null; readonly guessable: boolean; readonly explorable: boolean; readonly highlight: number;
}

export function gdFrame(t: number, explore: { start: readonly [number, number]; eta: number } | null = null): GdFrame {
  const { index, beat } = tl.locate(t);
  const base = { beat: index, contours: 1, gradient: 0, eta: GD_ETA, start: GD_START, steps: 0, held: null, guessable: false, explorable: false, highlight: 0 };
  if (t >= tl.total) {
    const e = explore ?? { start: GD_START, eta: GD_ETA };
    return { ...base, caption: GD_EXPLORE_CAPTION, atRest: true, eta: e.eta, start: e.start, steps: GD_STEPS, explorable: true };
  }
  switch (beat.id) {
    case 'map': return { ...base, caption: beat.caption, atRest: true, contours: window01(tl.progress('map', t), 0, .6) };
    case 'gradient': { const g = easeInOutCubic(window01(tl.progress('gradient', t), 0, .6)); return { ...base, caption: beat.caption, atRest: g >= 1 || g <= 0, gradient: g }; }
    case 'guess': return { ...base, caption: beat.caption, atRest: true, gradient: 1, guessable: true };
    case 'step': { const s = easeInOutCubic(window01(tl.progress('step', t), .1, .8)); return { ...base, caption: beat.caption, atRest: s <= 0 || s >= 1, gradient: 1 - s, steps: s }; }
    case 'read': return { ...base, caption: beat.caption, atRest: true, steps: 1, highlight: window01(tl.progress('read', t), 0, .3) };
    case 'descend': { const s = 1 + (GD_STEPS - 1) * window01(tl.progress('descend', t), 0, .85); return { ...base, caption: beat.caption, atRest: s >= GD_STEPS, steps: s }; }
    default: {
      const p = tl.progress('cases', t);
      if (p <= 0 || p >= 1) return { ...base, caption: beat.caption, atRest: true, steps: GD_STEPS };
      const slot = Math.min(legs - 1, Math.floor(p * legs)), local = p * legs - slot, to = GD_CASES[slot + 1]!;
      const s = GD_STEPS * window01(local, .05, .6), still = local >= .6;
      return { ...base, caption: still && to.note ? to.note : beat.caption, atRest: still, eta: to.eta, steps: still ? GD_STEPS : s, held: still && to.note ? to : null };
    }
  }
}

/**
 * Each step multiplies x by 1 − η and y by 1 − 4η, so the walk settles when both factors are below 1 in size, bounces
 * forever when the larger one is exactly 1, and diverges when it is above 1 (from any start off the axes).
 */
export function regime(eta: number): 'settles' | 'bounces' | 'diverges' {
  const r = Math.max(Math.abs(1 - eta), Math.abs(1 - 4 * eta));
  return Math.abs(r - 1) < 1e-12 ? 'bounces' : r < 1 ? 'settles' : 'diverges';
}

/** Point reached after `steps` (fractional) steps of a walk: drawing only, exact walk points underneath. */
export function along(points: readonly Point[], steps: number): Point {
  const k = Math.min(points.length - 1, Math.floor(steps)), f = steps - k;
  const a = points[k]!, b = points[Math.min(points.length - 1, k + 1)]!;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}
