import { chain, type Stage } from '../../math/calculus/chain';
import { derivative, evalPolyNumber, poly, polyTex, polyText, type Poly } from '../../math/calculus/polynomial';
import { r } from '../../math/calculus/univariate';
import { abs, div, fromDecimal, sub, type Rational } from '../../math/quantity/rational';
import { Timeline, easeInOutCubic, lerp, window01, type Beat } from '../../ui/motion/timeline';

function polynomialStage(id: string, p: Poly): Stage {
  const d = derivative(p);
  return { id, poly: p, text: v => polyText(p, v), tex: v => polyTex(p, v),
    value: x => evalPolyNumber(p, x), slope: x => evalPolyNumber(d, x) };
}

export const INNER = polynomialStage('chain-hero-inner', poly(-1, 0, 1));
export const OUTER = polynomialStage('chain-hero-outer', poly(0, 0, r(1, 2)));
export const START = { x: 1.5, dx: .25 };
export const REVERSE_X = -START.x;
export const FLAT_X = 1;
export const X_LIMIT = 1.75;
export const DX_MIN = 1 / 16;
export const INITIAL_GUESS = 1.5;
// All permitted input, middle and output endpoints fit on this common scale, including during drags.
export const WINDOW = { xMin: -2.5, xMax: 5.35, yMin: -1, yMax: 1 };
export type ChainInput = Readonly<typeof START>;

const rat = (x: number) => {
  const value = fromDecimal(x, 4);
  if (!value) throw new RangeError('Chain hero inputs must have at most four decimal places.');
  return value;
};
export const fraction = (v: Rational) => String(v.num).replace('-', '−') + (v.den === 1n ? '' : '/' + v.den);
const fmt = (x: number) => fraction(rat(x));

export function exactChain({ x, dx }: ChainInput) {
  const X = rat(x), DX = rat(dx), c = chain(INNER, OUTER, X, DX);
  return {
    x: X, dx: DX, u: c.u.exact!, y: c.y.exact!,
    inner: c.innerSlope.exact!, outer: c.outerSlope.exact!, product: c.product.exact!,
    du: c.duLinear.exact!, dy: c.dyLinear.exact!,
    actualDy: c.dy.exact!, finite: div(c.dy.exact!, DX),
    starts: [x, c.u.value, c.y.value] as const,
    lengths: [dx, c.duLinear.value, c.dyLinear.value] as const,
    finiteEnd: c.y.value + c.dy.value,
  };
}

const given = exactChain(START);
export function guessFeedback(guess: number) {
  const gap = abs(sub(rat(guess), given.product));
  if (gap.num === 0n) return ' Your guess was exactly right.';
  return ' Your guess was off by ' + fraction(gap) + '.';
}

type Id = 'setup' | 'guess' | 'reveal' | 'read' | 'reverse' | 'flat' | 'explore';
export const BEATS: readonly Beat<Id>[] = [
  { id: 'setup', label: 'Two machines', duration: 3, caption: 'Start at x = ' + fmt(START.x) + '. Blue g sends x to u, and green f takes u as its input.' },
  { id: 'guess', label: 'Predict', duration: 4, caption: 'The input moves a little to the right. Predict the combined stretch by adjusting the purple interval on the output line.' },
  { id: 'reveal', label: 'Pass the nudge', duration: 8, caption: 'Follow the nudge down. The first stretch changes its length, and the second stretch acts on that new length.' },
  { id: 'read', label: 'Multiply the rates', duration: 4, caption: 'The two local rates multiply.' },
  { id: 'reverse', label: 'Reverse the nudge', duration: 4.5, caption: 'Move x to the other side. Watch which way the change travels on the next line.' },
  { id: 'flat', label: 'Flat output', duration: 4.5, caption: 'Move to the input where the outer machine is flat. The output interval shrinks to a point.' },
  { id: 'explore', label: 'Explore', duration: 3, caption: 'Your turn. Drag x and the end of the input nudge. Shrink the nudge to compare the finite ratio with the local rate.' },
];
export const CHAIN_TIMELINE = new Timeline(BEATS);
const tl = CHAIN_TIMELINE;
export const CHAIN_HOLDS = [tl.end('guess')] as const;
export const INNER_STOP = tl.start('reveal') + .4 * (tl.end('reveal') - tl.start('reveal'));
export const CHAIN_STOPS = [...BEATS.slice(0, 2).map(b => tl.end(b.id)), INNER_STOP, ...BEATS.slice(2).map(b => tl.end(b.id))];

export function chainFrame(t: number, explore: ChainInput = START, dragging = false) {
  const { beat, index, p } = tl.locate(t);
  const explorable = t >= tl.total;
  const travel = beat.id === 'reverse' ? [START.x, REVERSE_X] as const
    : beat.id === 'flat' ? [REVERSE_X, FLAT_X] as const
    : beat.id === 'explore' && !explorable ? [FLAT_X, START.x] as const : null;
  const travelling = travel !== null && p < .55;
  const x = explorable ? explore.x : travel ? lerp(travel[0], travel[1], easeInOutCubic(window01(p, 0, .55))) : START.x;
  const dx = explorable ? explore.dx : START.dx;

  const pass = tl.progress('reveal', t);
  const inner = easeInOutCubic(window01(pass, 0, .32));
  const outer = easeInOutCubic(window01(pass, .48, .8));
  const landed = pass >= .8 ? 2 : pass >= .32 ? 1 : 0;
  const passing = beat.id === 'reveal' && (pass < .32 || (pass > .48 && pass < .8));
  const atRest = !travelling && !passing && !(explorable && dragging);
  const exact = atRest ? exactChain({ x, dx }) : null;

  const u = INNER.value(x), y = OUTER.value(u), du = INNER.slope(x) * dx;
  const starts = exact?.starts ?? [x, u, y] as const;
  const lengths = exact?.lengths ?? [dx, du, OUTER.slope(u) * du] as const;
  const finiteEnd = exact?.finiteEnd ?? OUTER.value(INNER.value(x + dx));
  const transfer = passing ? {
    lane: landed + (landed === 0 ? inner : outer),
    start: lerp(starts[landed]!, starts[landed + 1]!, landed === 0 ? inner : outer),
    length: lerp(lengths[landed]!, lengths[landed + 1]!, landed === 0 ? inner : outer),
  } : null;

  let caption = beat.caption;
  if (exact) {
    if (beat.id === 'read') caption = 'At x = ' + fraction(exact.x) + ', g′(x) = ' + fraction(exact.inner) + ' and f′(u) = ' + fraction(exact.outer) + '. Together they multiply the nudge by ' + fraction(exact.product) + '.';
    if (beat.id === 'reverse') caption = 'At x = ' + fraction(exact.x) + ', the inner rate ' + fraction(exact.inner) + ' flips the nudge to the left. The output rate is ' + fraction(exact.product) + '.';
    if (beat.id === 'flat') caption = 'At u = ' + fraction(exact.u) + ', the outer rate is ' + fraction(exact.outer) + ', so the local output change is zero. A finite nudge still changes y by ' + fraction(exact.actualDy) + '.';
  }
  if (beat.id === 'explore' && !explorable) caption = 'Return to the starting input before taking over.';
  return { beat, index, atRest, exact, landed, starts, lengths, transfer, finiteEnd, caption, explorable, guessable: beat.id === 'guess' };
}
