/**
 * III-15 hero scene: "a ROC curve is a threshold sliding down a ranking". Every picture is frame(t): a pure function of scene
 * time. Counts, rates, vertices and AUC come from the chapter's own `confusion` and `roc` model, never from animation constants.
 */
import { seeded } from '../../platform/seed';
import { Timeline, clamp, easeInOutCubic, easeOutBack, lerp, window01, type Beat } from '../../ui/motion/timeline';
import { confusion, roc, sigmoid } from './model/classification';

/**
 * Ten paired latent values z. Positives score σ(z + d), negatives σ(z − d), so d is the class separation. At d = 0 both classes
 * have the *same* multiset of scores: every positive ties a negative and the ROC is exactly the diagonal.
 */
export const LATENT: readonly number[] = (() => {
  const draw = seeded(15), z: number[] = [];
  for (let i = 0; i < 10; i++) { const r = Math.sqrt(-2 * Math.log(1 - draw())), a = 2 * Math.PI * draw(); z.push(Math.round(r * Math.cos(a) * 0.9 * 100) / 100); }
  return z;
})();
export const BASE_SEPARATION = 0.6, MAX_SEPARATION = 2.4;
export const LABELS: readonly number[] = [...LATENT.map(() => 1), ...LATENT.map(() => 0)];
export const scoresAt = (d: number) => [...LATENT.map(z => sigmoid(z + d)), ...LATENT.map(z => sigmoid(z - d))];
export const P = LATENT.length, N = LATENT.length;

/** For each negative, positives that outscore it (ties count ½). Their total over P·N equals the ROC area. */
export function rankCounts(scores: readonly number[], labels: readonly number[]) {
  const pos = scores.filter((_, i) => labels[i] === 1);
  return scores.map((s, i) => labels[i] === 1 ? null : pos.reduce((n, p) => n + (p > s ? 1 : p === s ? .5 : 0), 0));
}

type Id = 'scores' | 'threshold' | 'sweep' | 'area' | 'ranking' | 'separate';
export const ROC_BEATS: readonly Beat<Id>[] = [
  { id: 'scores', label: 'Scores', duration: 3, caption: 'A classifier gives every example a score. Filled dots are actual positives; hollow rings are actual negatives.' },
  { id: 'threshold', label: 'Threshold', duration: 3, caption: 'Everything at or above the threshold is predicted positive. Above every score nothing is, so the ROC point starts at (0, 0). Before the sweep: guess the area under the curve it will draw.' },
  { id: 'sweep', label: 'Sweep', duration: 10, caption: 'Lower the threshold. Each positive it passes steps the point up by 1/P; each negative steps it right by 1/N. The path is the ranking, read from the top.' },
  { id: 'area', label: 'Area', duration: 3, caption: 'The area under this staircase is the AUC.' },
  { id: 'ranking', label: 'Ranking', duration: 5, caption: 'The same number, read differently: over each negative, count the positives that outscore it (a tie counts ½). Total ÷ (P × N) is the AUC: the chance a random positive outranks a random negative, with ties counted as half.' },
  { id: 'separate', label: 'Separation', duration: 8, caption: 'Pull the classes apart and the curve bows to the top-left corner (AUC → 1). Give both classes identical scores and each positive ties exactly one negative: 45 pairs won, 45 lost, 10 tied, so AUC = 0.45 + ½ × 0.10 = ½. The curve is the exact diagonal, a coin flip.' },
];
export const ROC_TIMELINE = new Timeline(ROC_BEATS);
export const ROC_HOLDS = [ROC_TIMELINE.end('threshold')] as const;
export const ROC_EXPLORE_CAPTION = 'Your turn: move the threshold to pick an operating point, and the separation to change the model. The curve and AUC are recomputed from the scores each time.';

export interface Vertex { readonly fpr: number; readonly tpr: number }
export interface RocFrame {
  readonly beat: number; readonly caption: string; readonly separation: number; readonly scores: readonly number[];
  readonly appear: readonly number[]; readonly threshold: number | null; readonly thresholdOpacity: number;
  readonly counts: { tp: number; fp: number; tn: number; fn: number } | null;
  readonly path: readonly Vertex[]; readonly dot: Vertex | null; readonly rocOpacity: number;
  /** area: revealed FPR fraction; aucShown: the exact area under the curve up to that fraction (equals auc once complete). */
  readonly area: number; readonly auc: number; readonly aucShown: number;
  readonly ranks: readonly (number | null)[]; readonly rankReveal: number;
  readonly guessable: boolean; readonly explorable: boolean;
}

const tl = ROC_TIMELINE, SLIDE = .03; // score units over which the dot slides between two staircase vertices

/** Separation during the last beat: apart, merge, hold at exactly d = 0 (identical class scores: the diagonal), back to the base model. */
export const SEPARATE_PHASES = { apart: .28, merge: .5, hold: .78 } as const;
function separationAt(t: number): number {
  const p = tl.progress('separate', t), { apart, merge, hold } = SEPARATE_PHASES;
  if (p <= 0 || p >= 1) return BASE_SEPARATION;
  if (p < apart) return lerp(BASE_SEPARATION, MAX_SEPARATION, easeInOutCubic(p / apart));
  if (p < merge) return lerp(MAX_SEPARATION, 0, easeInOutCubic((p - apart) / (merge - apart)));
  if (p < hold) return 0;
  return lerp(0, BASE_SEPARATION, easeInOutCubic((p - hold) / (1 - hold)));
}

/**
 * Descending sweep at threshold thr. `dot` is the exact operating point (the ROC vertex whose counts confusion() gives at thr).
 * Only the drawn trail is animated: its last segment grows from the previous vertex to the dot just after each transition.
 */
export function sweepPath(scores: readonly number[], thr: number | null): { path: Vertex[]; dot: Vertex } {
  const curve = roc(scores, LABELS).points.map(p => ({ threshold: p.threshold, fpr: p.fpr.value!, tpr: p.tpr.value! }));
  let k = 0;
  if (thr !== null) for (let i = 1; i < curve.length; i++) if (curve[i]!.threshold! >= thr) k = i;
  const cur = curve[k]!, prev = curve[Math.max(0, k - 1)]!;
  // The trail finishes before the next transition (scores closer than SLIDE get a shorter one).
  const next = curve[k + 1], span = next ? Math.min(SLIDE, cur.threshold! - next.threshold!) : SLIDE;
  const u = k === 0 || thr === null ? 1 : easeInOutCubic(clamp((cur.threshold! - thr) / span));
  const tip = { fpr: lerp(prev.fpr, cur.fpr, u), tpr: lerp(prev.tpr, cur.tpr, u) };
  return { path: [...curve.slice(0, k).map(({ fpr, tpr }) => ({ fpr, tpr })), tip], dot: { fpr: cur.fpr, tpr: cur.tpr } };
}

/** Exact area under the ROC polyline from FPR 0 to `upTo` (trapezoids, so tied diagonal segments count correctly). */
export function areaUpTo(path: readonly Vertex[], upTo: number): number {
  let area = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!;
    if (a.fpr >= upTo) break;
    const right = Math.min(b.fpr, upTo), width = right - a.fpr;
    if (width <= 0) continue;
    const tprRight = b.fpr === a.fpr ? b.tpr : lerp(a.tpr, b.tpr, width / (b.fpr - a.fpr));
    area += width * (a.tpr + tprRight) / 2;
  }
  return area;
}

export const EXPLORE_DEFAULT = { threshold: .5, separation: BASE_SEPARATION } as const;

export function rocFrame(t: number, explore: { threshold: number; separation: number } | null = null): RocFrame {
  const { index, beat } = tl.locate(t);
  const exploring = t >= tl.total, ex = explore ?? EXPLORE_DEFAULT; // the end frame is the explore view, with its displayed defaults
  const d = exploring ? ex.separation : separationAt(t);
  const scores = scoresAt(d), model = roc(scores, LABELS), auc = model.auc.value!;
  const full = model.points.map(p => ({ fpr: p.fpr.value!, tpr: p.tpr.value! }));
  const appear = scores.map((_, i) => easeOutBack(window01(tl.progress('scores', t), i / scores.length * .7, i / scores.length * .7 + .3)));
  // Model threshold (null = above every score: nothing predicted) and where the line is drawn. The sweep runs linearly from just
  // above the top score to just below the bottom one, so every transition gets screen time.
  const top = Math.min(1, Math.max(...scores) + .04), bottom = Math.max(0, Math.min(...scores) - .04);
  const before = t > tl.start('threshold') && t <= tl.start('sweep'), sweeping = t > tl.start('sweep') && t <= tl.end('ranking');
  let threshold: number | null = null, lineAt: number | null = null;
  if (exploring) threshold = lineAt = ex.threshold;
  else if (before) lineAt = top;
  else if (sweeping) threshold = lineAt = t < tl.end('sweep') ? lerp(top, bottom, tl.progress('sweep', t)) : bottom;
  const thresholdOpacity = exploring ? 1 : t < tl.start('threshold') ? 0 : t < tl.start('separate') ? window01(tl.progress('threshold', t), 0, .3) : 1 - window01(tl.progress('separate', t), 0, .1);
  let path: Vertex[] = [], dot: Vertex | null = null;
  if (exploring) path = full;
  else if (before) { path = [{ fpr: 0, tpr: 0 }]; dot = { fpr: 0, tpr: 0 }; }
  else if (sweeping && t < tl.end('sweep')) ({ path, dot } = sweepPath(scores, threshold));
  else if (t >= tl.end('sweep')) path = full;
  const c = exploring || before || sweeping ? confusion(scores, LABELS, threshold) : null;
  if (c) dot = { fpr: c.fp / N, tpr: c.tp / P }; // the marker is always the operating point the counts describe
  const areaP = exploring ? 1 : t < tl.start('area') ? 0 : t < tl.end('area') ? easeInOutCubic(window01(tl.progress('area', t), 0, .7)) : 1;
  return {
    beat: index, caption: exploring ? ROC_EXPLORE_CAPTION : beat.caption, separation: d, scores, appear,
    threshold: lineAt, thresholdOpacity,
    counts: c ? { tp: c.tp, fp: c.fp, tn: c.tn, fn: c.fn } : null,
    path, dot, rocOpacity: t > tl.start('threshold') ? 1 : 0,
    area: areaP, auc, aucShown: areaP >= 1 ? auc : areaUpTo(full, areaP),
    ranks: rankCounts(scores, LABELS),
    rankReveal: exploring ? 0 : t < tl.start('ranking') ? 0 : t < tl.start('separate') ? window01(tl.progress('ranking', t), 0, .6) : 1 - window01(tl.progress('separate', t), 0, .15),
    guessable: t > tl.start('threshold') && t <= tl.end('threshold') + 1e-9,
    explorable: t >= tl.total,
  };
}
