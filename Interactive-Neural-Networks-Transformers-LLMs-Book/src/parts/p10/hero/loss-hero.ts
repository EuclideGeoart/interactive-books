import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV42, deriveIV42 } from '../model/iv42';
import { distribution, languageTrace, targetLoss } from '../model/language';

export const TOKENS = ['a', 'b', 'stop'] as const;
export type Gaps = readonly [number, number, number];
export const GAP_LIMIT = 80;
export const EXPLORE_START: Gaps = [Math.LN2, Math.log(6), Math.log(8)];
const MISS_GAP = Math.log(2 / 99);

// These authored score differences split the chapter's allowed logit range symmetrically.
const logits = (gap: number, target: number) => [0, 1, 2].map(c => c === target ? gap / 2 : -gap / 2);
export function lossCase(gaps: Gaps) {
  const inputs: Record<string, number> = { ...DEFAULT_IV42 };
  gaps.forEach((gap, t) => logits(gap, t).forEach((z, c) => { inputs[`z${t}${c}`] = z; }));
  const result = deriveIV42(inputs);
  if (result.status !== 'defined') throw new Error(result.reason);
  const values = (id: string) => result.tensors.find(tensor => tensor.id === id)!.values as number[];
  const p = values('P'), chance = values('TargetProbability'), nll = values('NLL');
  return {
    rows: chance.map((probability, t) => ({ probability, nll: nll[t]!, shares: p.slice(3 * t, 3 * t + 3) })),
    sum: result.outputs.lossSum!, count: result.outputs.validCount!,
    mean: result.outputs.meanNLL!, perplexity: result.outputs.perplexity!,
  };
}
export type LossCase = ReturnType<typeof lossCase>;

const firstGap = (gap: number): Gaps => [gap, EXPLORE_START[1], EXPLORE_START[2]];
export const BASE = lossCase(EXPLORE_START);
export const MISS = lossCase(firstGap(MISS_GAP));
export const MINIMUM = lossCase(firstGap(-GAP_LIMIT));
export const MAXIMUM = lossCase(firstGap(GAP_LIMIT));
export const UNIFORM = lossCase([0, 0, 0]);

function curvePoint(gap: number) {
  const trace = languageTrace();
  const row = distribution(logits(gap, 0), 'curve', trace);
  return targetLoss(row, DEFAULT_IV42.y0, 1, 'curve', trace);
}
export const CURVE = [
  ...Array.from({ length: 111 }, (_, i) => curvePoint(-5 + i / 10)),
  curvePoint(GAP_LIMIT),
];

// Give the middle of the slider more room while retaining both chapter logit extremes.
export const gapFromControl = (value: number) => GAP_LIMIT * value ** 5;
export const controlFromGap = (gap: number) => Math.sign(gap) * (Math.abs(gap) / GAP_LIMIT) ** .2;

type BeatId = 'target' | 'guess' | 'curve' | 'average' | 'perplexity' | 'mistake' | 'limit' | 'explore';
export const TL = new Timeline<BeatId>([
  { id: 'target', label: 'Find the true token', duration: 4, caption: 'The model gave a chance to each possible next token. Only the chance it gave the token that actually came next sets the penalty.' },
  { id: 'guess', label: 'Predict', duration: 3, caption: 'The true token’s chance will drop from about one half to about one in a hundred. How much will its penalty grow?' },
  { id: 'curve', label: 'Follow the curve', duration: 5, caption: 'As the true token’s bar shrinks, its dot climbs the curve. The penalty gets steep near zero chance.' },
  { id: 'average', label: 'Level the penalties', duration: 6, caption: 'Each position has a penalty block. Stack them and spread the same total evenly across the three positions.' },
  { id: 'perplexity', label: 'Compare perplexity', duration: 5, caption: 'Convert the mean loss to perplexity. Compare with equal chances across the same choices at the same positions.' },
  { id: 'mistake', label: 'One confident mistake', duration: 6, caption: 'Keep two predictions as they were and shrink the first chance. One confident mistake now contributes most of the total penalty.' },
  { id: 'limit', label: 'Tiny chances', duration: 5, caption: 'At the smallest chance this scene can reach, the bar is too short to see. The stored chance is still positive, and the penalty is finite.' },
  { id: 'explore', label: 'Explore', duration: 4, caption: 'Pick a position and change its true token’s chance. Watch its penalty block and the overall loss move together.' },
]);
export const STACK_STOP = TL.start('average') + 2.5;
export const MISTAKE_STOP = TL.start('mistake') + 3.1;
export const STOPS = [
  TL.end('target'), TL.end('guess'), TL.end('curve'), STACK_STOP, TL.end('average'),
  TL.end('perplexity'), MISTAKE_STOP, TL.end('mistake'), TL.end('limit'), TL.total,
];

export function lossFrame(t: number, gaps: Gaps = EXPLORE_START) {
  const { beat, index, p } = TL.locate(t);
  const id = beat.id, elapsed = p * beat.duration, explorable = t >= TL.total;
  const change = id === 'curve' || id === 'mistake' ? ease(window01(elapsed, .15, 2.35)) : 0;
  let run = change === 0 ? BASE : change === 1 ? MISS : lossCase(firstGap(lerp(EXPLORE_START[0], MISS_GAP, change)));
  if (id === 'limit' || (id === 'explore' && !explorable)) run = MINIMUM;
  if (explorable) run = lossCase(gaps);

  const stack = id === 'average' ? ease(window01(elapsed, .3, 1.9))
    : id === 'mistake' ? ease(window01(elapsed, 3.6, 4.35))
    : id === 'perplexity' ? 1 : 0;
  const level = id === 'average' ? ease(window01(elapsed, 3.2, 4.8))
    : id === 'mistake' ? ease(window01(elapsed, 4.45, 5.45))
    : id === 'perplexity' ? 1 : 0;
  const atRest = [change, stack, level].every(amount => amount === 0 || amount === 1);
  return {
    id, caption: beat.caption, run, stack, level, atRest, explorable,
    graph: index <= 2, guessing: id === 'guess', revealed: id === 'curve',
  };
}
