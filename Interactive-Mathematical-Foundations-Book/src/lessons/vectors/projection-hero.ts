import { coefficient, deriveProjection, normalizeNumeric, point, times, vector, type Vector } from '../../math/linear-algebra/vectors';
import { rationalForm } from '../../math/quantity/exactform';
import { abs, mul, rational, sub, toNumber, type Rational } from '../../math/quantity/rational';
import { deriveVector2 } from '../../math/vector2/vector2';
import type { Point } from '../../platform/geometry/viewport';
import { clamp, easeInOutCubic, lerp, Timeline, window01, type Beat } from '../../ui/motion/timeline';

export type Pair = Readonly<{ a: Point; b: Point }>;
export const ORIGIN: Point = { x: 0, y: 0 };
export const START: Pair = { a: { x: 3, y: 4 }, b: { x: -1, y: 4 } };
const OBTUSE = { x: -4, y: 1 };
const PERPENDICULAR = { x: -4, y: 3 };
const exactVector = ({ x, y }: Point) => vector(x, y);
export const projection = ({ a, b }: Pair) => deriveProjection(exactVector(a), exactVector(b));
export const fraction = (r: Rational) => r.den === 1n ? rationalForm(r).text : r.num.toString().replace('-', '−') + '/' + r.den;
export const fmt = ({ x, y }: Vector) => '(' + fraction(x) + ', ' + fraction(y) + ')';

const INITIAL = projection(START);
const LENGTH = INITIAL.uNorm;
const A = exactVector(START.a);
export const INITIAL_GUESS = 0.2;
export const guessPoint = (factor: number) => point(times(coefficient(factor), A));
export function guessFactor(at: Point) {
  const { x, y } = START.a;
  return Math.round(clamp((x * at.x + y * at.y) / toNumber(INITIAL.denominator), -1, 1) * 10) / 10 + 0;
}

export function guessFeedback(factor: number) {
  if (!INITIAL.defined || LENGTH.kind !== 'exact' || LENGTH.root.b !== 1n) throw new RangeError('The prediction needs a nonzero direction of rational length.');
  const gap = mul(abs(sub(coefficient(factor), INITIAL.factor)), rational(LENGTH.root.a, LENGTH.root.c));
  return gap.num === 0n ? ' Your guess was exactly right.' : ' Your guess was ' + rationalForm(gap).text + ' units from the shadow foot.';
}

type Id = 'setup' | 'guess' | 'reveal' | 'read' | 'obtuse' | 'perpendicular' | 'explore';
export const BEATS: readonly Beat<Id>[] = [
  { id: 'setup', label: 'Two vectors', duration: 3, caption: 'Blue a = ' + fmt(A) + ' sets the direction. Orange b = ' + fmt(exactVector(START.b)) + ' will cast a shadow.' },
  { id: 'guess', label: 'Predict', duration: 4, caption: 'Imagine light shining straight across the blue line. Drag the purple point along the line to where you think the shadow of b’s tip will land.' },
  { id: 'reveal', label: 'Drop the shadow', duration: 5, caption: 'Watch the tip slide straight toward the line. The dashed segment left behind meets the line at a right angle.' },
  { id: 'read', label: 'Read it', duration: 5, caption: 'The coefficient tells you how many copies of a reach the shadow foot. The signed length measures how far along the line that is.' },
  { id: 'obtuse', label: 'Obtuse', duration: 5, caption: 'Swing b past perpendicular and watch where the shadow points.' },
  { id: 'perpendicular', label: 'Perpendicular', duration: 5, caption: 'Swing b back to a right angle and watch the shadow shrink.' },
  { id: 'explore', label: 'Explore', duration: 2, caption: 'Your turn. Drag either tip and watch the shadow and the perpendicular remainder follow.' },
];
export const PROJECTION_TIMELINE = new Timeline(BEATS);
const tl = PROJECTION_TIMELINE;
export const PROJECTION_HOLDS = [tl.end('guess')] as const;
export const PROJECTION_STOPS = BEATS.map(beat => tl.end(beat.id));

const mix = (from: Point, to: Point, p: number): Point => ({ x: lerp(from.x, to.x, p), y: lerp(from.y, to.y, p) });

function swing(from: Point, to: Point, p: number): Point {
  const a = deriveVector2(from), b = deriveVector2(to);
  const radius = lerp(a.magnitude, b.magnitude, p);
  const angle = lerp(a.directionRadians!, b.directionRadians!, p);
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}

export function projectionFrame(t: number, explore: Pair = START, dragging = false) {
  const { beat, index, p } = tl.locate(t);
  const explorable = t >= tl.total;
  const guessable = beat.id === 'guess';
  const revealed = t > tl.start('reveal');
  const drop = easeInOutCubic(window01(tl.progress('reveal', t), 0, .56));
  const path = beat.id === 'obtuse' ? [START.b, OBTUSE] as const
    : beat.id === 'perpendicular' ? [OBTUSE, PERPENDICULAR] as const
    : beat.id === 'explore' && !explorable ? [PERPENDICULAR, START.b] as const : null;
  const turning = path !== null && p < .4;
  const a = explorable ? explore.a : START.a;
  const b = explorable ? explore.b : path ? (turning ? swing(path[0], path[1], easeInOutCubic(window01(p, 0, .4))) : path[1]) : START.b;
  const atRest = !turning && (!revealed || drop === 1) && !(explorable && dragging);
  const result = turning ? null : projection({ a, b });
  const direction = normalizeNumeric(a);
  // Only the interpolated swing uses a floating-point projection for drawing.
  const along = direction ? b.x * direction.x + b.y * direction.y : 0;
  const target = result?.defined ? point(result.projected)
    : turning && direction ? { x: along * direction.x, y: along * direction.y } : null;
  const foot = revealed && target ? (drop === 1 ? target : mix(b, target, drop)) : null;

  let caption = beat.caption;
  if (atRest && result?.defined) {
    if (beat.id === 'read') caption = 'a·b = ' + fraction(result.product) + ' and a·a = ' + fraction(result.denominator)
      + ', so the shadow is ' + fraction(result.factor) + ' of a at ' + fmt(result.projected) + '.';
    if (beat.id === 'obtuse') caption = 'The obtuse angle gives a·b = ' + fraction(result.product) + ', so the shadow points backward.';
    if (beat.id === 'perpendicular') caption = 'At a right angle a·b = ' + fraction(result.product) + ', so the shadow is a point at the origin.';
  }
  if (beat.id === 'explore' && !explorable) caption = 'Return b to its starting point before taking over.';
  return {
    beat, index, a, b, direction, foot, atRest, guessable, explorable, revealed, caption,
    showLine: beat.id !== 'setup',
    showAngle: drop === 1 && foot !== null,
    nameB: atRest || (!turning && !explorable),
    nameShadow: atRest && foot !== null,
    exact: revealed && atRest ? result : null,
  };
}
