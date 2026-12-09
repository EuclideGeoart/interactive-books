/**
 * II.17 hero scene: "eigenvectors are the directions a matrix only stretches or flips". Every picture is frame(t): a pure
 * function of scene time. At rest, images, eigenvalues and eigen-directions are exact (the book's `multiplyVector`,
 * `eigen2`, `testEigenvector`); while anything moves, positions are drawing only and the board shows no numbers.
 */
import { eigen2 } from '../../math/linear-algebra/eigenvalues';
import { exactVector, matrix, multiplyVector, type ExactVector } from '../../math/linear-algebra/matrices';
import { toNumber } from '../../math/quantity/rational';
import type { Point } from '../../platform/geometry/viewport';
import { Timeline, easeInOutCubic, lerp, window01, type Beat } from '../../ui/motion/timeline';
import { IDENTITY, apply, fmt, mix, type M2 } from './transform-hero';

/** λ² − λ − 2 = 0: eigenvalues 2 and −1, directions (2, 1) and (1, −1). Not symmetric, so the lines are not perpendicular. */
export const EIG_A: M2 = [[1, 2], [1, 0]];
/** The two eigenvectors shown while reading (blue: λ = 2, green: λ = −1). */
export const EIG_V1 = [2, 1] as const, EIG_V2 = [1, -1] as const;
/** A vector that is knocked off its line: A(−1, 2) = (3, −1). */
export const EIG_OFF = [-1, 2] as const;
/** The vector followed through the whole-plane transform: A(0, 2) = (4, 0). */
export const EIG_TIPPED = [0, 2] as const;
const OFF_ANGLE = Math.atan2(EIG_OFF[1], EIG_OFF[0]), SWEEP_R = Math.hypot(EIG_OFF[0], EIG_OFF[1]);

export type CaseId = 'start' | 'rotation' | 'shear' | 'scale' | 'back';
export interface EigCase { readonly id: CaseId; readonly m: M2; readonly note: string }
export const EIG_CASES: readonly EigCase[] = [
  { id: 'start', m: EIG_A, note: '' },
  { id: 'rotation', m: [[0, -1], [1, 0]], note: 'A quarter-turn moves every direction: no line survives, so there is no real eigenvector.' },
  { id: 'shear', m: [[1, 1], [0, 1]], note: 'A shear keeps only one line, the x-axis, and there it does nothing at all: λ = 1.' },
  { id: 'scale', m: [[2, 0], [0, 2]], note: 'Scaling by 2 keeps every line: every nonzero vector is an eigenvector, with λ = 2.' },
  { id: 'back', m: EIG_A, note: '' },
];

export const toExactM = (m: M2) => matrix(m.map(row => [...row]));
export const imageOf = (m: M2, v: readonly [number, number]): ExactVector => {
  const r = multiplyVector(toExactM(m), exactVector([...v])); if (!r.ok) throw new RangeError(r.reason); return r.value;
};
export const pt = (v: ExactVector): Point => ({ x: toNumber(v[0]!), y: toNumber(v[1]!) });
/** Exact eigen-geometry of m: its real eigen-lines (unit directions) and exact eigenvalues where rational. */
export const eigenLines = (m: M2) => {
  const e = eigen2(toExactM(m));
  return { kind: e.kind, pairs: e.pairs.map(p => ({ unit: { x: p.unit[0], y: p.unit[1] } as Point, value: p.value, exact: p.exact, direction: p.direction })) };
};
/** Smallest angle (degrees, 0..90) between the line through p and the line through q. */
export const lineGap = (p: Point, q: Point) => {
  const d = Math.abs(Math.atan2(p.x * q.y - p.y * q.x, p.x * q.x + p.y * q.y)) * 180 / Math.PI;
  return Math.min(d, 180 - d);
};

type Id = 'turn' | 'guess' | 'sweep' | 'read' | 'plane' | 'cases';
const [V1, V2] = [EIG_V1, EIG_V2].map(v => `(${v.map(fmt).join(', ')})`);
const [AV1, AV2] = [EIG_V1, EIG_V2].map(v => apply(EIG_A, v)).map(p => `(${fmt(p.x)}, ${fmt(p.y)})`);
const OFF = `(${EIG_OFF.map(fmt).join(', ')})`, AOFF = (p => `(${fmt(p.x)}, ${fmt(p.y)})`)(apply(EIG_A, EIG_OFF));
export const EIG_BEATS: readonly Beat<Id>[] = [
  { id: 'turn', label: 'Knocked off', duration: 4, caption: `Most vectors are knocked off their own line. v = ${OFF} lands at Av = ${AOFF}, pointing somewhere else entirely.` },
  { id: 'guess', label: 'Guess', duration: 3, caption: 'But some directions survive: A only stretches or flips them. Before you see them, drag the purple point to a direction you think stays on its own line.' },
  { id: 'sweep', label: 'Sweep', duration: 8, caption: 'Turn v through half a circle and watch Av. Twice, Av falls exactly onto v’s line. Those two lines are the eigen-directions.' },
  { id: 'read', label: 'Read it', duration: 4.5, caption: `Along ${V1}, A only stretches: A${V1} = ${AV1} = 2·${V1}. Along ${V2}, it flips: A${V2} = ${AV2} = −1·${V2}. The factors 2 and −1 are the eigenvalues.` },
  { id: 'plane', label: 'Whole plane', duration: 5, caption: 'Now apply A to the whole plane. Every other direction turns, but the blue and green arrows only slide along their own lines; the green one shrinks through zero and comes out flipped.' },
  { id: 'cases', label: 'More cases', duration: 10, caption: 'Different matrices keep different lines, or none at all.' },
];
export const EIG_TIMELINE = new Timeline(EIG_BEATS);
const tl = EIG_TIMELINE, legs = EIG_CASES.length - 1;
export const EIG_HOLDS = [tl.end('guess')] as const;
export const caseRest = (i: number) => tl.start('cases') + ((tl.end('cases') - tl.start('cases')) / legs) * (i + .8);
export const EIG_STOPS: readonly number[] = [
  ...EIG_BEATS.filter(b => b.id !== 'cases').map(b => tl.end(b.id)),
  ...EIG_CASES.slice(1, -1).map((_, i) => caseRest(i)),
  tl.total,
];
export const EIG_EXPLORE_CAPTION = 'Your turn: drag v until Av lands on its line, or drag the tips of Ae₁ and Ae₂ and watch the eigen-lines move.';
/** Angle of v during the sweep: half a turn starting from the knocked-off vector, so every line through 0 is visited once. */
export const sweepAngle = (p: number) => OFF_ANGLE + Math.PI * easeInOutCubic(p);

export interface EigFrame {
  readonly beat: number; readonly caption: string; readonly atRest: boolean;
  /** Matrix applied to the plane (grid), and how far the whole-plane morph has gone. */
  readonly m: M2; readonly applied: number; readonly grid: number;
  /** The orange probe vector v (null when hidden) and whether it is an exact point (at rest). */
  readonly v: Point | null; readonly vExact: readonly [number, number] | null;
  /** Eigen-lines found so far by the sweep (0..1 opacity each, for EIG_A's two lines). */
  readonly found: readonly [number, number];
  /** Opacity of the two eigenvector pairs (read / plane beats). */
  readonly pairs: number;
  readonly held: EigCase | null; readonly guessable: boolean; readonly explorable: boolean; readonly highlight: number;
}

const A_LINES = eigenLines(EIG_A).pairs.map(p => Math.atan2(p.unit.y, p.unit.x));
/** Sweep progress at which v crosses each of A's eigen-lines. */
export const CROSSINGS = A_LINES.map(a => { let d = (a - OFF_ANGLE) % Math.PI; if (d < 0) d += Math.PI; return d / Math.PI; }) as [number, number];
const pAtAngle = (target: number) => { let lo = 0, hi = 1; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; (sweepAngle(mid) - OFF_ANGLE < target * Math.PI ? (lo = mid) : (hi = mid)); } return lo; };
const CROSS_P = CROSSINGS.map(pAtAngle) as [number, number];

function caseAt(t: number): { m: M2; still: boolean; held: EigCase | null } {
  const p = tl.progress('cases', t);
  if (p <= 0 || p >= 1) return { m: EIG_A, still: true, held: null };
  const slot = Math.min(legs - 1, Math.floor(p * legs)), local = p * legs - slot, from = EIG_CASES[slot]!, to = EIG_CASES[slot + 1]!;
  const u = easeInOutCubic(window01(local, 0, .6)), still = local >= .6;
  return { m: still ? to.m : mix(from.m, to.m, u), still, held: still && to.note ? to : null };
}

export function eigFrame(t: number, explore: { m: M2; v: readonly [number, number] } | null = null): EigFrame {
  const { index, beat } = tl.locate(t);
  const exploring = t >= tl.total;
  const base = { beat: index, held: null, guessable: false, explorable: false, highlight: 0, pairs: 0, found: [0, 0] as [number, number], grid: 0, applied: 0, m: IDENTITY };
  if (exploring) {
    const e = explore ?? { m: EIG_A, v: EIG_OFF };
    return { ...base, caption: EIG_EXPLORE_CAPTION, atRest: true, m: e.m, applied: 1, grid: 1, v: { x: e.v[0], y: e.v[1] }, vExact: e.v, explorable: true };
  }
  const id = beat.id;
  if (id === 'turn' || id === 'guess') {
    // v grows in along its line from (0, 2)'s angle to (−1, 2): it is at rest from 60% of the beat on.
    const q = id === 'guess' ? 1 : easeInOutCubic(window01(tl.progress('turn', t), 0, .6));
    const angle = lerp(Math.PI / 2, OFF_ANGLE, q), r = lerp(2, SWEEP_R, q);
    return { ...base, caption: beat.caption, atRest: q >= 1, v: q >= 1 ? { x: EIG_OFF[0], y: EIG_OFF[1] } : { x: r * Math.cos(angle), y: r * Math.sin(angle) }, vExact: q >= 1 ? EIG_OFF : null, guessable: id === 'guess' };
  }
  if (id === 'sweep') {
    const p = tl.progress('sweep', t), a = sweepAngle(p);
    const found = CROSS_P.map(c => window01(p, c, c + .04)) as unknown as [number, number];
    const end = p >= 1;
    return { ...base, caption: beat.caption, atRest: end || p <= 0, v: end ? { x: -EIG_OFF[0], y: -EIG_OFF[1] } : { x: SWEEP_R * Math.cos(a), y: SWEEP_R * Math.sin(a) }, vExact: end ? [-EIG_OFF[0], -EIG_OFF[1]] as const : p <= 0 ? EIG_OFF : null, found };
  }
  if (id === 'read') {
    const h = window01(tl.progress('read', t), 0, .3);
    return { ...base, caption: beat.caption, atRest: true, v: null, vExact: null, found: [1, 1], pairs: 1, highlight: h };
  }
  if (id === 'plane') {
    const s = easeInOutCubic(tl.progress('plane', t)), moving = s > 0 && s < 1;
    return { ...base, caption: beat.caption, atRest: !moving, m: mix(IDENTITY, EIG_A, s), applied: s, grid: 1, v: null, vExact: null, found: [1, 1], pairs: 1, highlight: 1 - window01(tl.progress('plane', t), 0, .1) };
  }
  const c = caseAt(t);
  return { ...base, caption: c.held ? c.held.note : beat.caption, atRest: c.still, m: c.m, applied: 1, grid: 1, v: null, vExact: null, held: c.held };
}
