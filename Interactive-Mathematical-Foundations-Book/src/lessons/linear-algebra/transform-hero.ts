/**
 * II.8 hero scene: "two columns decide where every vector goes". Every picture is frame(t): a pure function of scene time.
 * At rest, every displayed value is exact (the book's `matrix` / `multiplyVector`); while the plane is moving, M(s) = (1−s)I + sA
 * is drawing only and the formula panel shows no numbers.
 */
import { column, exactVector, matrix, multiplyVector, type ExactVector, type Matrix } from '../../math/linear-algebra/matrices';
import { toNumber } from '../../math/quantity/rational';
import type { Point } from '../../platform/geometry/viewport';
import { Timeline, easeInOutCubic, lerp, window01, type Beat } from '../../ui/motion/timeline';

export type M2 = readonly [readonly [number, number], readonly [number, number]];
/** A mixes a stretch, a turn and a shear, so the answer is not guessable by symmetry. Columns: a₁ = (1.5, 0.5), a₂ = (−0.5, 1). */
export const HERO_A: M2 = [[1.5, -.5], [.5, 1]];
export const HERO_X = [2, 1] as const;
/** Recipes visited in the last beat: each is reached, then held still so its exact value can be read. */
export const RECIPES: readonly (readonly [number, number])[] = [[2, 1], [-1, 2], [1, -1.5], [2, 1]];
export const IDENTITY: M2 = [[1, 0], [0, 1]];
/** Plain-text number for captions: −0.5, 1.5, 2. */
export const fmt = (x: number) => (Number.isInteger(x) ? String(x) : String(Number(x.toFixed(2)))).replace('-', '−');
const [X1, X2] = HERO_X.map(fmt);

export const apply = (m: M2, v: readonly [number, number]): Point => ({ x: m[0][0] * v[0] + m[0][1] * v[1], y: m[1][0] * v[0] + m[1][1] * v[1] });
export const mix = (a: M2, b: M2, s: number): M2 => [[lerp(a[0][0], b[0][0], s), lerp(a[0][1], b[0][1], s)], [lerp(a[1][0], b[1][0], s), lerp(a[1][1], b[1][1], s)]];
export const fromColumns = (a1: Point, a2: Point): M2 => [[a1.x, a2.x], [a1.y, a2.y]];

/** Exact product for a matrix whose entries are decimals the book's exact model accepts. */
export function exactProduct(m: M2, x: readonly [number, number]): { A: Matrix; x: ExactVector; Ax: ExactVector; a1: ExactVector; a2: ExactVector } {
  const A = matrix(m.map(row => [...row])), xv = exactVector([...x]), product = multiplyVector(A, xv);
  if (!product.ok) throw new RangeError(product.reason);
  return { A, x: xv, Ax: product.value, a1: column(A, 0), a2: column(A, 1) };
}
export const toPoint = (v: ExactVector): Point => ({ x: toNumber(v[0]!), y: toNumber(v[1]!) });

type Id = 'basis' | 'vector' | 'columns' | 'morph' | 'read' | 'any';
export const TRANSFORM_BEATS: readonly Beat<Id>[] = [
  { id: 'basis', label: 'Basis', duration: 3, caption: 'Every vector in the plane is built from two arrows: e₁ along x and e₂ along y.' },
  { id: 'vector', label: 'Recipe', duration: 3.5, caption: `Take x = ${X1}e₁ + ${X2}e₂: ${X1} steps along e₁, then ${X2} along e₂. The numbers ${X1} and ${X2} are its recipe.` },
  { id: 'columns', label: 'Columns', duration: 3.5, caption: 'A matrix only says where e₁ and e₂ land. Its first column is Ae₁, its second is Ae₂. Before you see the answer: drag the point to where you think Ax lands.' },
  { id: 'morph', label: 'Transform', duration: 5, caption: `Apply A to the whole plane. Grid lines stay straight, parallel and evenly spaced, and the origin stays put, so x keeps its recipe: ${X1} steps along the new e₁, ${X2} along the new e₂.` },
  { id: 'read', label: 'Read it', duration: 4, caption: `So Ax = ${X1}·Ae₁ + ${X2}·Ae₂. Multiplying by A means: reuse the recipe, with the columns as the new steps.` },
  { id: 'any', label: 'Any vector', duration: 9, caption: 'Change the recipe and the output follows the same two columns: Ax = x₁·Ae₁ + x₂·Ae₂, for every vector in the plane.' },
];
export const TRANSFORM_TIMELINE = new Timeline(TRANSFORM_BEATS);
export const TRANSFORM_HOLDS = [TRANSFORM_TIMELINE.end('columns')] as const;
/** Instant inside slot i of the last beat at which recipe RECIPES[i + 1] is held still. */
export const recipeRest = (i: number) => TRANSFORM_TIMELINE.start('any') + ((TRANSFORM_TIMELINE.end('any') - TRANSFORM_TIMELINE.start('any')) / (RECIPES.length - 1)) * (i + .8);
/** Reduced-motion "Next step" stops: every beat's end state, the varied recipes held still (the last leg returns to x), then explore. */
export const TRANSFORM_STOPS: readonly number[] = [
  ...TRANSFORM_BEATS.filter(b => b.id !== 'any').map(b => TRANSFORM_TIMELINE.end(b.id)),
  ...RECIPES.slice(1, -1).map((_, i) => recipeRest(i)),
  TRANSFORM_TIMELINE.total,
];
export const TRANSFORM_EXPLORE_CAPTION = 'Your turn: drag the tips of Ae₁ and Ae₂. The whole grid, and the output of the same recipe, follow those two columns.';

export interface TransformFrame {
  readonly beat: number; readonly caption: string;
  /** The matrix currently applied to the plane, and whether it is at rest (exact values may be shown). */
  readonly m: M2; readonly atRest: boolean; readonly applied: number;
  readonly basis: number; readonly recipe: readonly [number, number]; readonly steps: number; readonly vector: number;
  readonly ghosts: number; readonly grid: number; readonly highlight: number;
  readonly guessable: boolean; readonly explorable: boolean;
}

const tl = TRANSFORM_TIMELINE;
/** Last beat: move to each recipe over 60% of its slot, then hold it still for 40% (exact values shown while still). */
function recipeAt(t: number): { recipe: readonly [number, number]; still: boolean } {
  const p = tl.progress('any', t), legs = RECIPES.length - 1;
  if (p <= 0) return { recipe: RECIPES[0]!, still: true };
  if (p >= 1) return { recipe: RECIPES[legs]!, still: true };
  const slot = Math.min(legs - 1, Math.floor(p * legs)), local = p * legs - slot, from = RECIPES[slot]!, to = RECIPES[slot + 1]!;
  const u = easeInOutCubic(window01(local, 0, .6));
  return { recipe: [lerp(from[0], to[0], u), lerp(from[1], to[1], u)], still: local >= .6 };
}

export function transformFrame(t: number, explore: M2 | null = null): TransformFrame {
  const { index, beat } = tl.locate(t);
  const exploring = t >= tl.total;
  const s = easeInOutCubic(tl.progress('morph', t));
  const m = exploring ? explore ?? HERO_A : mix(IDENTITY, HERO_A, s);
  const { recipe, still } = exploring ? { recipe: HERO_X, still: true } : recipeAt(t);
  const moving = (t > tl.start('morph') && t < tl.end('morph')) || (t > tl.start('any') && !still);
  return {
    beat: index, caption: exploring ? TRANSFORM_EXPLORE_CAPTION : beat.caption,
    m, atRest: !moving, applied: exploring ? 1 : s,
    basis: window01(tl.progress('basis', t), 0, .7),
    recipe,
    steps: exploring ? 1 : window01(tl.progress('vector', t), 0, .75),
    vector: exploring ? 1 : window01(tl.progress('vector', t), .6, 1),
    ghosts: exploring ? 0 : t <= tl.start('columns') ? 0 : t <= tl.start('morph') ? window01(tl.progress('columns', t), 0, .4) : 1 - s,
    grid: t > tl.start('morph') || exploring ? 1 : 0,
    highlight: exploring ? 0 : t <= tl.start('read') ? 0 : t <= tl.end('read') ? window01(tl.progress('read', t), 0, .3) : 1 - window01(tl.progress('any', t), 0, .1),
    guessable: t > tl.start('columns') && t <= tl.end('columns') + 1e-9,
    explorable: exploring,
  };
}
