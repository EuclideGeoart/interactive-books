/**
 * IV-25 hero: self-attention as a weighted average. Pure model: every frame is a function of scene time.
 * All numbers come from the chapter's own deriveIV25 at its reset inputs (causal mask, identity projections);
 * the scene never recomputes softmax or the value mix.
 */
import type { Pt, PlaneWindow } from '../../../ui/hero/HeroPlane';
import { shown } from '../../../ui/hero/format';
import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV25, deriveIV25 } from '../model/iv25';

export interface Row { readonly query: Pt; readonly values: readonly Pt[]; readonly scores: readonly number[]; readonly weights: readonly number[]; readonly output: Pt; readonly seen: number }
const KEYS = [0, 1, 2] as const;
/** One query row of the chapter's attention result. */
export function attentionRow(i: number, patch: Record<string, number> = {}): Row {
  const result = deriveIV25({ ...DEFAULT_IV25, ...patch });
  if (result.status !== 'defined') throw new Error(result.reason);
  const o = result.outputs;
  return { query: { x: o[`q0${i}0`]!, y: o[`q0${i}1`]! }, values: KEYS.map(j => ({ x: o[`v0${j}0`]!, y: o[`v0${j}1`]! })), scores: KEYS.map(j => o[`score0${i}${j}`]!), weights: KEYS.map(j => o[`p0${i}${j}`]!), output: { x: o[`o0${i}0`]!, y: o[`o0${i}1`]! }, seen: i + 1 };
}
export const ROWS = KEYS.map(i => attentionRow(i));
export const MAIN = ROWS[2]!;
/** Token 2's input is (1, 1), so a diagonal WQ sets its query to exactly (x, y) and leaves every key and value alone. */
export const exploreRow = (q: Pt): Row => attentionRow(2, { wq00: q.x, wq11: q.y });
export const EXPLORE_START: Pt = MAIN.query;

const n = (v: number) => shown(v).text;
export const point = (p: Pt) => `(${n(p.x)}, ${n(p.y)})`;
export const nearPoint = (p: Pt) => `${shown(p.x).sign === '=' && shown(p.y).sign === '=' ? '=' : '≈'} ${point(p)}`;

export type BeatId = 'messages' | 'scores' | 'guess' | 'shares' | 'blend' | 'read' | 'mask' | 'explore';
export const TL = new Timeline<BeatId>([
  { id: 'messages', label: 'Three messages', duration: 4, caption: 'Three tokens, three messages. Each arrow is the value vector one token offers to the others.' },
  { id: 'scores', label: 'Compare', duration: 4, caption: `Token 2 asks: whose key matches my query? Longer bar, better match. The best match scores about ${n(Math.max(...MAIN.scores))}.` },
  { id: 'guess', label: 'Predict', duration: 2.5, caption: 'Token 2 will blend the three messages, trusting better matches more. Drag the purple point to where the blend will land.' },
  { id: 'shares', label: 'Scores to shares', duration: 4.5, caption: 'Softmax turns the scores into shares of one whole. A better match takes a bigger slice.' },
  { id: 'blend', label: 'Blend', duration: 6.5, caption: 'Shrink each message to its share, then lay the pieces tip to tail.' },
  { id: 'read', label: 'Read it', duration: 5, caption: `The chain ends at token 2’s output, ${nearPoint(MAIN.output)}. Shares of one whole can never carry it outside the triangle.` },
  { id: 'mask', label: 'Hide the future', duration: 11, caption: 'Now ask the same question for the earlier tokens, which may not look ahead.' },
  { id: 'explore', label: 'Explore', duration: 2.5, caption: 'Your turn. Drag token 2’s query. It steers the shares, and the output moves, but always inside the triangle.' },
]);
/** Earlier queries held still: [from, to] is the still part of the beat. */
export const CASES = [
  { query: 0, from: .14, to: .44, note: `Token 0 sees only itself, so its one share is 1 and its output is its own message, ${point(ROWS[0]!.output)}.` },
  { query: 1, from: .58, to: .88, note: `Token 1 sees two messages, so its output sits on the line between them, at about ${point(ROWS[1]!.output)}.` },
] as const;
export const caseRest = (i: number) => lerp(TL.start('mask'), TL.end('mask'), (CASES[i]!.from + CASES[i]!.to) / 2);
export const STOPS: readonly number[] = [...(['messages', 'scores', 'guess', 'shares', 'blend', 'read'] as const).map(id => TL.end(id)), caseRest(0), caseRest(1), TL.total];

const NEAR_VIEW: PlaneWindow = { xMin: -.35, xMax: 1.6, yMin: -.3, yMax: 1.4 }, WIDE_VIEW: PlaneWindow = { xMin: -2.5, xMax: 2.5, yMin: -2.5 * 1.7 / 1.95, yMax: 2.5 * 1.7 / 1.95 };
export interface Frame {
  readonly id: BeatId; readonly caption: string; readonly atRest: boolean;
  /** Opacity of each message arrow. */ readonly messages: readonly number[];
  /** 0..1 growth of score bars and of the share strip. */ readonly scores: number; readonly shares: number;
  /** How much of each weighted piece has been laid down, 0..1 per token. */ readonly pieces: readonly number[];
  readonly weights: readonly number[]; readonly output: Pt | null;
  /** The exact model row this still frame shows; null while anything moves. */ readonly row: Row | null;
  /** Which token is asking, when the frame is about exactly one. */ readonly query: number | null;
  readonly hull: number; readonly view: PlaneWindow; readonly guessable: boolean; readonly explorable: boolean;
}
export function attentionFrame(t: number, q: Pt = EXPLORE_START): Frame {
  const { beat, p } = TL.locate(t), id = beat.id, done = (b: BeatId) => TL.progress(b, t);
  const explorable = t >= TL.total, settled = p >= 1;
  let row: Row | null = explorable ? exploreRow(q) : settled || id === 'guess' || id === 'read' ? MAIN : null;
  let weights = MAIN.weights, query: number | null = id === 'messages' ? null : 2, caption = beat.caption;
  if (id === 'mask') {
    const path = [2, 0, 1, 2], edges = [0, CASES[0].from, CASES[0].to, CASES[1].from, CASES[1].to, 1];
    const held = CASES.find(c => p >= c.from && p <= c.to);
    if (held) { row = ROWS[held.query]!; weights = row.weights; query = held.query; caption = held.note; }
    else if (!settled) {
      const leg = p < edges[1]! ? 0 : p < edges[3]! ? 1 : 2, k = ease(window01(p, edges[leg * 2]!, edges[leg * 2 + 1]!));
      const from = ROWS[path[leg]!]!.weights, to = ROWS[path[leg + 1]!]!.weights;
      weights = from.map((w, j) => lerp(w, to[j]!, k)); query = null;
    }
  }
  if (explorable) weights = row!.weights;
  const blended = TL.progress('blend', t), pieces = KEYS.map(j => ease(window01(blended, .08 + j * .28, .32 + j * .28)));
  const zoom = ease(done('explore')), view = { xMin: lerp(NEAR_VIEW.xMin, WIDE_VIEW.xMin, zoom), xMax: lerp(NEAR_VIEW.xMax, WIDE_VIEW.xMax, zoom), yMin: lerp(NEAR_VIEW.yMin, WIDE_VIEW.yMin, zoom), yMax: lerp(NEAR_VIEW.yMax, WIDE_VIEW.yMax, zoom) };
  // The blend is linear in the shares, so a mix of two share rows lands on the straight line between their outputs.
  const output = blended < 1 ? null : row ? row.output : { x: weights.reduce((s, w, j) => s + w * MAIN.values[j]!.x, 0), y: weights.reduce((s, w, j) => s + w * MAIN.values[j]!.y, 0) };
  return { id, caption, atRest: row !== null, messages: KEYS.map(j => ease(window01(done('messages'), j * .25, j * .25 + .3))), scores: ease(window01(done('scores'), .05, .8)), shares: ease(window01(done('shares'), .05, .85)),
    pieces, weights, output, row, query, hull: ease(window01(done('read'), 0, .35)), view, guessable: t === TL.end('guess') || (id === 'guess' && p > .5), explorable };
}
