/**
 * IV-66 hero: one short text travels through the whole model. Pure model: every frame is a function of scene time.
 * Every number comes from the chapter's own deriveIV66 at its reset settings, with the prompt changed to "ba":
 * the reset prompt "ab" is a single piece, so its first pass gives attention nothing to mix.
 */
import type { PlaneWindow, Pt, Role } from '../../../ui/hero/HeroPlane';
import { shown } from '../../../ui/hero/format';
import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV66, deriveIV66 } from '../model/iv66';

export interface Piece { readonly id: number; readonly name: string; readonly role: Role }
const PIECES: Readonly<Record<number, Piece>> = { 97: { id: 97, name: 'a', role: 'a' }, 98: { id: 98, name: 'b', role: 'b' }, 256: { id: 256, name: 'ab', role: 'c' }, 512: { id: 512, name: 'stop', role: 'ink' } };
export const pieceOf = (id: number): Piece => { const piece = PIECES[id]; if (!piece) throw new RangeError(`No piece ${id} with one merge.`); return piece; };
export interface Choice extends Piece { readonly arrow: Pt; readonly score: number; readonly share: number }
/** One pass through the model. stages: embedding, + position, then after attention and feed-forward in each block. */
export interface Pass { readonly pieces: readonly Piece[]; readonly stages: readonly (readonly Pt[])[]; readonly listening: readonly (readonly number[])[]; readonly choices: readonly Choice[]; readonly pick: Piece }
export interface Run { readonly prompt: string; readonly passes: readonly Pass[]; readonly text: string }

export function runModel(prompt: string): Run {
  const result = deriveIV66({ ...DEFAULT_IV66, text: prompt });
  if (result.status !== 'defined') throw new Error(result.reason);
  const find = (id: string) => result.tensors.find(t => t.id === `capstone_${id}`);
  const need = (id: string) => { const t = find(id); if (!t) throw new Error(`Missing tensor ${id}.`); return t.values as readonly number[]; };
  const vocabulary = need('VocabularyIds'), active = need('ActiveIndices'), U = need('U'), V = vocabulary.length;
  const passes: Pass[] = [];
  for (let f = 0; find(`forward${f}_ObservedIds`); f++) {
    const at = (id: string) => need(`forward${f}_${id}`), pieces = at('ObservedIds').map(pieceOf), T = pieces.length;
    const points = (id: string): Pt[] => { const v = at(id); return pieces.map((_, t) => ({ x: v[t * 2]!, y: v[t * 2 + 1]! })); };
    const last = (id: string, width: number) => at(id).slice((T - 1) * width, T * width), scores = last('Logits', V), shares = last('Probabilities', V);
    passes.push({ pieces, stages: ['Embeddings', 'Features', 'block1_R1', 'block1_Output', 'block2_R1', 'block2_Output'].map(points),
      listening: [1, 2].map(b => last(`block${b}_attn_probabilities`, T)),
      choices: active.map(c => ({ ...pieceOf(vocabulary[c]!), arrow: { x: U[c]!, y: U[V + c]! }, score: scores[c]!, share: shares[c]! })), pick: pieceOf(at('Selection')[1]!) });
  }
  const text = String.fromCharCode(...need('DecodedBytes'));
  return { prompt, passes, text };
}
export const PROMPTS = ['ba', 'ab', 'a', 'b', 'aa', 'bb'] as const;
export type Prompt = typeof PROMPTS[number];
export const RUNS = Object.fromEntries(PROMPTS.map(p => [p, runModel(p)])) as Readonly<Record<Prompt, Run>>;
export const MAIN = RUNS.ba;
const [FIRST, SECOND] = MAIN.passes as readonly [Pass, Pass];
export const n = (v: number) => shown(v, 2).text;
export const point = (p: Pt) => `(${n(p.x)}, ${n(p.y)})`;
export const tip = (pass: Pass): Pt => pass.stages[5]!.at(-1)!;
const choice = (pass: Pass, name: string) => pass.choices.find(c => c.name === name)!;
const percent = (v: number) => `${Math.round(v * 100)}%`;

export type BeatId = 'split' | 'arrows' | 'block1' | 'block2' | 'guess' | 'score' | 'again' | 'explore';
export const TL = new Timeline<BeatId>([
  { id: 'split', label: 'Cut into pieces', duration: 4, caption: 'This tiny model knows four pieces: a, b, ab and stop. It reads “ba” as two of them, b then a.' },
  { id: 'arrows', label: 'Become arrows', duration: 5, caption: 'Each piece becomes an arrow. Then its place in line nudges it: the second arrow moves up by half.' },
  { id: 'block1', label: 'Block 1', duration: 8, caption: '' },
  { id: 'block2', label: 'Block 2', duration: 6, caption: 'Block 2 makes the same two moves again: listen, then think alone. Stacking blocks keeps reshaping the arrows.' },
  { id: 'guess', label: 'Predict', duration: 3, caption: 'The last arrow now chooses the next piece. Each dashed arrow is a candidate. Which one will score highest?' },
  { id: 'score', label: 'Score', duration: 6, caption: `“ab” wins with ${percent(choice(FIRST, 'ab').share)}. The last arrow leans towards a, but ab collects a score from both directions: ${n(tip(FIRST).x)} + ${n(tip(FIRST).y)} ≈ ${n(choice(FIRST, 'ab').score)}.` },
  { id: 'again', label: 'Feed it back', duration: 13, caption: '' },
  { id: 'explore', label: 'Explore', duration: 2, caption: 'Your turn. Change the starting text and watch where the last arrow ends up, and what the model writes.' },
]);
const BLOCK1 = [
  { until: .56, caption: `Listen (attention): a gives ${percent(FIRST.listening[0]![0]!)} of its attention to b and ${percent(FIRST.listening[0]![1]!)} to itself. b came first, so it hears only itself. What they hear shifts their arrows.` },
  { until: 1, caption: 'Think (feed-forward): a small network looks at each arrow on its own and pushes it a little further.' },
] as const;
const AGAIN = [
  { until: .34, caption: 'The chosen piece joins the text, and the whole model runs again on three pieces.' },
  { until: .84, caption: 'Same arrows, same two blocks. Now the newest piece, ab, is last, so its arrow will choose.' },
  { until: 1, caption: `“${SECOND.pick.name}” wins again with ${percent(choice(SECOND, SECOND.pick.name).share)}. The text grew from “${MAIN.prompt}” to “${MAIN.text}”, one piece at a time. That loop is how a language model writes.` },
] as const;
const inside = (id: BeatId, p: number) => lerp(TL.start(id), TL.end(id), p);
export const STOPS: readonly number[] = [TL.end('split'), TL.end('arrows'), inside('block1', .5), TL.end('block1'), TL.end('block2'), TL.end('guess'), TL.end('score'), inside('again', .3), TL.total - TL.beats.at(-1)!.duration, TL.total];

const NEAR: PlaneWindow = { xMin: -1.15, xMax: 2.25, yMin: -.45, yMax: -.45 + 3.4 * 2.9 / 3.2 };
const WIDE: PlaneWindow = { xMin: -1.6, xMax: 2.9, yMin: -.8, yMax: -.8 + 4.5 * 2.9 / 3.2 };
const TALL_VIEW: PlaneWindow = { xMin: -1.6, xMax: 2.9, yMin: -.45, yMax: -.45 + 4.5 * 2.9 / 3.2 };
const between = (a: PlaneWindow, b: PlaneWindow, k: number): PlaneWindow => ({ xMin: lerp(a.xMin, b.xMin, k), xMax: lerp(a.xMax, b.xMax, k), yMin: lerp(a.yMin, b.yMin, k), yMax: lerp(a.yMax, b.yMax, k) });

export interface Frame {
  readonly id: BeatId; readonly caption: string; readonly atRest: boolean; readonly pass: Pass; readonly run: Run;
  /** 0..1: the text separates into cards; a picked piece slides in as the newest card. */ readonly cut: number; readonly joined: number;
  readonly grow: number; /** Position along the six stages, 0..5. */ readonly stage: number; readonly tips: readonly Pt[];
  /** Which block is listening, with the last row's shares; null otherwise. */ readonly listening: readonly number[] | null;
  readonly candidates: number; readonly scores: number; readonly view: PlaneWindow; readonly written: string; readonly guessable: boolean; readonly explorable: boolean;
}
const tipsAt = (pass: Pass, stage: number): Pt[] => {
  const i = Math.min(4, Math.floor(stage)), k = stage - i;
  return pass.pieces.map((_, t) => { const a = pass.stages[i]![t]!, b = pass.stages[i + 1]![t]!; return k === 0 ? a : k === 1 ? b : { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; });
};
export function journeyFrame(t: number, prompt: Prompt = 'ba'): Frame {
  const { beat, p } = TL.locate(t), id = beat.id, explorable = t >= TL.total, at = (b: BeatId, from: number, to: number) => ease(window01(TL.progress(b, t), from, to));
  const again = id === 'again', leaving = id === 'explore' && !explorable, second = again && p >= .16;
  const run = explorable ? RUNS[prompt] : MAIN, pass = second ? SECOND : explorable ? run.passes[0]! : FIRST;
  const caption = id === 'block1' ? BLOCK1.find(c => p <= c.until)!.caption : again ? AGAIN.find(c => p <= c.until)!.caption : beat.caption;
  const stage = second ? at('again', .36, .45) + at('again', .45, .54) + at('again', .56, .65) + at('again', .65, .74) + 1
    : at('arrows', .5, .9) + at('block1', .08, .42) + at('block1', .6, .92) + at('block2', .08, .42) + at('block2', .52, .9);
  const grow = second ? at('again', .16, .26) : leaving ? ease(p) : at('arrows', .05, .4) * (again ? 1 - at('again', .08, .16) : 1);
  const scores = second ? at('again', .76, .86) : again ? 1 - at('again', 0, .08) : leaving ? ease(p) : at('score', .05, .6);
  const still = (from: number, to: number) => p >= from && p <= to;
  const atRest = explorable || p >= 1 || (id === 'block1' && still(.42, .6)) || (again && (still(.26, .36) || p >= .86)) || (id === 'score' && p >= .6) || id === 'guess' && p >= .5;
  const view = id === 'explore' ? between(TALL_VIEW, WIDE, ease(p)) : again ? between(NEAR, TALL_VIEW, at('again', .08, .2)) : NEAR;
  const written = explorable ? run.text : again ? p >= .86 ? MAIN.text : MAIN.prompt + FIRST.pick.name : id === 'score' && p >= .6 ? MAIN.prompt + FIRST.pick.name : leaving ? MAIN.text : MAIN.prompt;
  return { id, caption, atRest, pass, run, cut: at('split', .3, .8), joined: again ? at('again', 0, .16) : 0, grow, stage, tips: tipsAt(pass, stage),
    listening: stage > 1 && stage < 3 ? pass.listening[0]! : stage > 3 && stage < 5 ? pass.listening[1]! : null,
    candidates: second ? at('again', .74, .8) : again ? 1 - at('again', 0, .08) : leaving ? ease(p) : at('guess', .05, .5), scores, view, written,
    guessable: id === 'guess' && p >= .5, explorable };
}
