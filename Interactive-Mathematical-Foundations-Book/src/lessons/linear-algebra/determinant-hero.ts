/**
 * II.12 hero scene: "the determinant is how much every area is multiplied". Every picture is frame(t): a pure function of
 * scene time. At rest, the displayed determinant and areas are exact (the book's `matrix` / `determinant2`); while the plane
 * is moving, M(s) is drawing only and the board shows no numbers.
 */
import { determinant2, matrix } from '../../math/linear-algebra/matrices';
import type { Rational } from '../../math/quantity/rational';
import { toNumber } from '../../math/quantity/rational';
import type { Point } from '../../platform/geometry/viewport';
import { Timeline, easeInOutCubic, lerp, window01, type Beat } from '../../ui/motion/timeline';
import { IDENTITY, apply, fmt, fromColumns, mix, type M2 } from './transform-hero';
export { fromColumns };

/** Columns a₁ = (1.5, 0.5), a₂ = (0.5, 2): det = 1.5·2 − 0.5·0.5 = 2.75, not readable off the picture by symmetry. */
export const DET_A: M2 = [[1.5, .5], [.5, 2]];
/** A second shape, the rectangle [−2, 0] × [−1, 0] of area 2, shown to make "every area" concrete. */
export const DET_RECT: readonly Point[] = [{ x: -2, y: -1 }, { x: 0, y: -1 }, { x: 0, y: 0 }, { x: -2, y: 0 }];
export const DET_RECT_AREA = 2;
export const UNIT_SQUARE: readonly Point[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];

export type CaseId = 'start' | 'shear' | 'flat' | 'flip' | 'back';
export interface DetCase { readonly id: CaseId; readonly m: M2; readonly note: string }
/** Visited in the "More cases" beat: each is reached, then held still so its exact determinant can be read. */
export const DET_CASES: readonly DetCase[] = [
  { id: 'start', m: DET_A, note: '' },
  { id: 'shear', m: [[1, 1], [0, 1]], note: 'A shear changes the shape but not the area: det = 1.' },
  { id: 'flat', m: [[1, 2], [.5, 1]], note: 'Parallel columns flatten the whole plane onto a line: no area is left, det = 0.' },
  { id: 'flip', m: [[1.5, .5], [-.5, -2]], note: 'Mirror A across the x-axis: the area is the same, but the plane is turned over, so det is negative. On the way there it had to pass through flat.' },
  { id: 'back', m: DET_A, note: '' },
];

const [A, B] = [DET_A[0][0], DET_A[0][1]], [C, D] = [DET_A[1][0], DET_A[1][1]];
export const detNumber = (m: M2) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
export const exactDet = (m: M2): Rational => determinant2(matrix(m.map(row => [...row])));
const DET = fmt(toNumber(exactDet(DET_A)));

type Id = 'square' | 'columns' | 'morph' | 'read' | 'cases';
export const DET_BEATS: readonly Beat<Id>[] = [
  { id: 'square', label: 'Unit square', duration: 3, caption: 'Start with the unit square, with sides e₁ and e₂. Its area is 1, and it is one tile of the grid.' },
  { id: 'columns', label: 'Guess', duration: 3.5, caption: 'A sends e₁ to its first column and e₂ to its second, so the square becomes the parallelogram they span. Before you see it: how much area will it have? Set your guess.' },
  { id: 'morph', label: 'Transform', duration: 5, caption: 'Apply A to the whole plane. Every tile of the grid becomes the same parallelogram, so every area, of any shape, is multiplied by one number.' },
  { id: 'read', label: 'Read it', duration: 4.5, caption: `That number is det A = ad − bc = ${fmt(A)}·${fmt(D)} − ${fmt(B)}·${fmt(C)} = ${DET}. The rectangle of area ${DET_RECT_AREA} became ${fmt(DET_RECT_AREA * detNumber(DET_A))}: also ×${DET}.` },
  { id: 'cases', label: 'More cases', duration: 10, caption: 'Change the columns and the multiplier changes with them, sign included.' },
];
export const DET_TIMELINE = new Timeline(DET_BEATS);
export const DET_HOLDS = [DET_TIMELINE.end('columns')] as const;
const tl = DET_TIMELINE, legs = DET_CASES.length - 1;
/** Instant inside slot i of the cases beat at which DET_CASES[i + 1] is held still. */
export const caseRest = (i: number) => tl.start('cases') + ((tl.end('cases') - tl.start('cases')) / legs) * (i + .8);
/** Reduced-motion "Next step" stops: every beat's end state, each case held still (the last leg returns to A), then explore. */
export const DET_STOPS: readonly number[] = [
  ...DET_BEATS.filter(b => b.id !== 'cases').map(b => tl.end(b.id)),
  ...DET_CASES.slice(1, -1).map((_, i) => caseRest(i)),
  tl.total,
];
export const DET_EXPLORE_CAPTION = 'Your turn: drag the tips of Ae₁ and Ae₂. Watch the area multiplier, and its sign, follow the two columns.';

export interface DetFrame {
  readonly beat: number; readonly caption: string;
  readonly m: M2; readonly atRest: boolean; readonly applied: number;
  /** The case held still in the cases beat (null otherwise). */
  readonly held: DetCase | null;
  readonly basis: number; readonly square: number; readonly ghosts: number; readonly grid: number; readonly rect: number; readonly highlight: number;
  readonly guessable: boolean; readonly explorable: boolean;
}

function caseAt(t: number): { m: M2; still: boolean; held: DetCase | null } {
  const p = tl.progress('cases', t);
  if (p <= 0) return { m: DET_A, still: true, held: null };
  if (p >= 1) return { m: DET_A, still: true, held: null };
  const slot = Math.min(legs - 1, Math.floor(p * legs)), local = p * legs - slot, from = DET_CASES[slot]!, to = DET_CASES[slot + 1]!;
  const u = easeInOutCubic(window01(local, 0, .6)), still = local >= .6;
  return { m: still ? to.m : mix(from.m, to.m, u), still, held: still && to.note ? to : null };
}

export function detFrame(t: number, explore: M2 | null = null): DetFrame {
  const { index, beat } = tl.locate(t);
  const exploring = t >= tl.total;
  const s = easeInOutCubic(tl.progress('morph', t));
  const c = exploring ? { m: explore ?? DET_A, still: true, held: null } : t > tl.start('cases') ? caseAt(t) : { m: mix(IDENTITY, DET_A, s), still: true, held: null };
  const moving = (t > tl.start('morph') && t < tl.end('morph')) || !c.still;
  return {
    beat: index, caption: exploring ? DET_EXPLORE_CAPTION : c.held ? c.held.note : beat.caption,
    m: c.m, atRest: !moving, applied: exploring || t >= tl.end('morph') ? 1 : s, held: c.held,
    basis: window01(tl.progress('square', t), 0, .5),
    square: window01(tl.progress('square', t), .3, .8),
    ghosts: exploring ? 0 : t <= tl.start('columns') ? 0 : t <= tl.start('morph') ? window01(tl.progress('columns', t), 0, .4) : 1 - s,
    grid: t > tl.start('morph') || exploring ? 1 : 0,
    rect: exploring ? 1 : window01(tl.progress('columns', t), .2, .6),
    highlight: exploring ? 0 : t <= tl.start('read') ? 0 : t <= tl.end('read') ? window01(tl.progress('read', t), 0, .3) : 1 - window01(tl.progress('cases', t), 0, .1),
    guessable: t > tl.start('columns') && t <= tl.end('columns') + 1e-9,
    explorable: exploring,
  };
}

export const image = (m: M2, shape: readonly Point[]) => shape.map(p => apply(m, [p.x, p.y]));
/** Orientation in words for the board and the description. */
export const orientation = (d: number) => (d > 0 ? 'kept' : d < 0 ? 'flipped' : 'collapsed');
