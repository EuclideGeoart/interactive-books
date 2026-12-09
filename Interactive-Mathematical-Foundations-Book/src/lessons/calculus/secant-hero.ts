import { halfSquare } from '../../math/calculus/catalog';
import { quotientPolynomial, secant } from '../../math/calculus/difference';
import { derivative, evalPoly, evalPolyNumber, polyTex } from '../../math/calculus/polynomial';
import { rationalForm } from '../../math/quantity/exactform';
import { abs, fromDecimal, sub, toNumber } from '../../math/quantity/rational';
import type { Point } from '../../platform/geometry/viewport';
import { easeInOutCubic, lerp, Timeline, window01, type Beat } from '../../ui/motion/timeline';

export const F = halfSquare;
export const START_X = 1.25;
export const START_H = 1.5;
export const NEAR_H = .5;
export const FLAT_X = 0;
export const NEGATIVE_X = -1;
export const X_MAX = 1.75;
export const INITIAL_GUESS = 0;
export const EXPLORE = { x: START_X, h: .75 };
export const WINDOW = { xMin: -3.85, xMax: 3.85, yMin: -1.85, yMax: 5.85 };
type State = { readonly x: number; readonly h: number };

const rat = (x: number) => {
  const value = fromDecimal(x, 2);
  if (!value) throw new RangeError('A held coordinate must have at most two decimal places.');
  return value;
};
const fmt = (x: number) => rationalForm(rat(x)).text;
const exactSlope = (x: number) => F.slope(rat(x)).exact!;
const fPrime = derivative(F.poly!);
const startQuotient = quotientPolynomial(F.poly!, rat(START_X));

function exactValues(x: number, h: number, steps: readonly number[]) {
  const X = rat(x);
  return {
    x: X, h: rat(h), p: evalPoly(F.poly!, X), slope: exactSlope(x),
    secants: steps.map(step => secant(F, X, rat(step))).filter(sample => sample.kind === 'value'),
  };
}
export const quotientTex = polyTex(startQuotient, 'h');

type Id = 'setup' | 'guess' | 'reveal' | 'read' | 'flat' | 'negative' | 'explore';
export const BEATS: readonly Beat<Id>[] = [
  { id: 'setup', label: 'Two secants', duration: 3, caption: 'Start on the curve at x = ' + fmt(START_X) + '. A point on either side of P makes a secant with P.' },
  { id: 'guess', label: 'Predict', duration: 4, caption: 'What slope will the secants approach? Tilt the purple line to predict the tangent through P.' },
  { id: 'reveal', label: 'Close the gap', duration: 8, caption: 'Watch both points slide toward P. As the blue runs and green rises shrink, both secants turn toward the same line.' },
  { id: 'read', label: 'Read the limit', duration: 4, caption: 'At P, the two secants meet the tangent.' },
  { id: 'flat', label: 'Horizontal', duration: 4, caption: 'Follow P to the bottom of the curve and watch the tangent level out.' },
  { id: 'negative', label: 'Downhill', duration: 4, caption: 'Move P to the left side of the curve and watch the tangent tilt downward.' },
  { id: 'explore', label: 'Explore', duration: 4, caption: 'Your turn. Drag P to move along the curve or Q to change the step h. Try sliding Q through P.' },
];
export const SECANT_TIMELINE = new Timeline(BEATS);
const tl = SECANT_TIMELINE;
export const SECANT_HOLDS = [tl.end('guess')] as const;
export const NEAR_STOP = tl.start('reveal') + .46 * (tl.end('reveal') - tl.start('reveal'));
export const SECANT_STOPS = [...BEATS.slice(0, 2).map(b => tl.end(b.id)), NEAR_STOP, ...BEATS.slice(2).map(b => tl.end(b.id))];

export function guessFeedback(guess: number) {
  const gap = abs(sub(rat(guess), exactSlope(START_X)));
  return gap.num === 0n ? ' Your guess was exactly right.'
    : ' Your guess was ' + rationalForm(gap).text + (gap.num === gap.den ? ' slope unit away.' : ' slope units away.');
}

export function secantFrame(t: number, explore: State = EXPLORE, dragging = false) {
  const { beat, index, p } = tl.locate(t);
  const explorable = t >= tl.total;
  const travel = beat.id === 'flat' ? [START_X, FLAT_X] as const
    : beat.id === 'negative' ? [FLAT_X, NEGATIVE_X] as const
    : beat.id === 'explore' && !explorable ? [NEGATIVE_X, EXPLORE.x] as const : null;
  const travelling = travel !== null && p < .55;
  const x = explorable ? explore.x : travel ? (travelling ? lerp(travel[0], travel[1], easeInOutCubic(window01(p, 0, .55))) : travel[1]) : START_X;
  const approaching = beat.id === 'reveal' && (p < .35 || (p > .55 && p < .86));
  const firstApproach = lerp(START_H, NEAR_H, easeInOutCubic(window01(p, 0, .35)));
  const lastApproach = lerp(NEAR_H, 0, easeInOutCubic(window01(p, .55, .86)));
  const h = explorable ? explore.h : t <= tl.start('reveal') ? START_H
    : beat.id === 'reveal' ? (p <= .55 ? firstApproach : lastApproach) : 0;
  const atRest = !approaching && !travelling && !(explorable && dragging);
  const steps = h === 0 ? [] : explorable ? [h] : [h, -h];
  const values = atRest ? exactValues(x, h, steps) : null;
  const P: Point = { x, y: values ? toNumber(values.p) : F.number(x)! };
  const showTangent = t > tl.start('reveal') && h === 0 || explorable;
  const shots = steps.map((step, i) => {
    const sample = values?.secants[i];
    return { Q: { x: x + step, y: sample?.fxh.value ?? F.number(x + step)! },
      slope: sample?.slope ?? (explorable ? evalPolyNumber(fPrime, x + step / 2) : evalPolyNumber(startQuotient, step)) };
  });

  let caption = beat.caption;
  if (showTangent && values && !explorable) {
    const slope = rationalForm(values.slope).text;
    if (beat.id === 'read') caption = 'Both sides approach the tangent slope f′(' + fmt(x) + ') = ' + slope + '. At h = 0 the points coincide, so the secant quotient is undefined.';
    if (beat.id === 'flat') caption = 'At x = ' + fmt(x) + ' the tangent is horizontal, with slope ' + slope + '.';
    if (beat.id === 'negative') caption = 'At x = ' + fmt(x) + ' the tangent slopes downward, with slope ' + slope + '.';
  }
  if (beat.id === 'explore' && !explorable) caption = 'Return P to the starting point before taking over.';
  return {
    beat, index, x, h, P, shots, atRest, values, showTangent, caption, explorable,
    guessable: beat.id === 'guess',
    tangent: showTangent ? (values ? toNumber(values.slope) : evalPolyNumber(fPrime, x)) : null,
    nameSecants: atRest && shots.length > 0,
  };
}
