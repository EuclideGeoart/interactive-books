import { shown } from '../../../ui/hero/format';
import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV46, deriveIV46 } from '../model/iv46';

export const TOKENS = ['a', 'b', 'stop', 'ab'] as const;
export interface Explore { temperature: number; topP: number; seed: number }
export const EXPLORE_START: Explore = { temperature: 1, topP: .8, seed: DEFAULT_IV46.seed };
export const INITIAL = { ...DEFAULT_IV46, V: TOKENS.length, z3: 1.5 };

export function samplingRow({ temperature, topP, seed }: Explore) {
  const result = deriveIV46({ ...INITIAL, temperature, topP, seed });
  if (result.status !== 'defined') throw new Error(result.reason);
  const values = (id: string) => result.tensors.find(tensor => tensor.id === id)!.values as number[];
  const o = result.outputs;
  return {
    temperature, topP, seed, topK: o.topK!, base: values('BaseP'), rank: values('RankCompact'),
    ids: values('RankIDs'),
    topKP: values('TopKP'), topKMass: o.topKMass!,
    kept: values('NucleusCompact'), finalMass: o.finalMass!, finalP: values('FinalP'),
    cdf: values('CDFCompact'), before: values('CDFBefore'), running: values('CDFRunning'),
    draw: o.uniform!, nextSeed: o.nextSeed!, picked: o.sampledRow!, pickedID: o.sampledID!,
  };
}
export const BATCH_SIZE = 20;
export function drawBatch(current: ReturnType<typeof samplingRow>) {
  const { temperature, topP } = current;
  const counts = TOKENS.map(() => 0);
  const draws = Array.from({ length: BATCH_SIZE }, () => {
    current = samplingRow({ temperature, topP, seed: current.nextSeed });
    counts[current.picked]!++;
    return current;
  });
  return { draws, counts, last: current };
}

export const MAIN = samplingRow(EXPLORE_START);
export const COOL = samplingRow({ ...EXPLORE_START, temperature: .25 });
export const WARM = samplingRow({ ...EXPLORE_START, temperature: 4 });
export const FAVOURITE = MAIN.rank[0]!;
export const share = (v: number) => {
  const s = shown(100 * v, 1);
  return `${s.sign === '≈' ? '≈ ' : ''}${s.text}%`;
};

type BeatId = 'shares' | 'guess' | 'cool' | 'warm' | 'top-k' | 'nucleus' | 'draw' | 'explore';
export const TL = new Timeline<BeatId>([
  { id: 'shares', label: 'Share one whole', duration: 4, caption: 'Each bar shows one token’s chance of coming next. Put the pieces end to end and they fill one whole.' },
  { id: 'guess', label: 'Predict', duration: 3, caption: `Turn the temperature from ${MAIN.temperature} down to ${COOL.temperature}. What share will the favourite, “${TOKENS[FAVOURITE]}”, take?` },
  { id: 'cool', label: 'Cool it', duration: 5, caption: 'Watch the favourite take space from the other tokens as the temperature falls.' },
  { id: 'warm', label: 'Warm it', duration: 6, caption: 'Turn the temperature up. Low temperature makes the next token more predictable, while high temperature gives more varied draws.' },
  { id: 'top-k', label: 'Cut by rank', duration: 6, caption: 'Top-k draws a line after a fixed number of tokens. The shares above the line stretch to fill the whole.' },
  { id: 'nucleus', label: 'Cut by share', duration: 6, caption: 'Top-p starts at the left of the refilled strip. Keep the entire piece that reaches the line, then refill again.' },
  { id: 'draw', label: 'Land the draw', duration: 5, caption: 'Lay the final shares out in token ID order. A draw lands on the strip to pick the next token.' },
  { id: 'explore', label: 'Explore', duration: 3, caption: 'Change temperature or the top-p line. Try a single draw or draw twenty times.' },
]);
export const WARM_STOP = TL.start('warm') + 2.5;
export const CUT_STOP = TL.start('top-k') + 2.5;
export const NUCLEUS_STOP = TL.start('nucleus') + 3;
export const STOPS = [
  TL.end('shares'), TL.end('guess'), TL.end('cool'), WARM_STOP, TL.end('warm'),
  CUT_STOP, TL.end('top-k'), NUCLEUS_STOP, TL.end('nucleus'), TL.end('draw'), TL.total,
];

const mix = (from: readonly number[], to: readonly number[], progress: number) =>
  from.map((value, i) => lerp(value, to[i]!, progress));

export function samplingFrame(t: number, explore: Explore = EXPLORE_START) {
  const { beat, p } = TL.locate(t);
  const id = beat.id, elapsed = p * beat.duration;
  const explorable = t >= TL.total;
  const row = explorable ? samplingRow(explore)
    : id === 'cool' ? COOL
    : id === 'warm' && elapsed < 4.8 ? WARM
    : MAIN;
  let temperature = row.temperature, bars = row.base, atRest = true, caption = beat.caption;
  let cutoff = t > TL.end('warm') ? 1 : 0, refill = t > TL.end('top-k') ? 1 : 0;
  let threshold = t > TL.end('top-k') ? row.topP : null;
  let final = t > TL.end('nucleus') ? 1 : 0;
  const drawProgress = TL.progress('draw', t);
  const reorder = ease(window01(drawProgress, .12, .32));
  const lift = ease(window01(drawProgress, 0, .12)) - ease(window01(drawProgress, .32, .44));
  const landing = ease(window01(drawProgress, .48, .72));
  const stripArrival = ease(window01(TL.progress('shares', t), 0, .48));

  if (id === 'shares') atRest = stripArrival === 1;
  if (id === 'cool') {
    const turn = ease(window01(elapsed, 0, 2.4));
    temperature = lerp(MAIN.temperature, COOL.temperature, turn);
    bars = mix(MAIN.base, COOL.base, turn);
    atRest = turn === 1;
    if (atRest) caption = 'A colder setting gives the favourite a much larger share. The total stays the same.';
  }
  if (id === 'warm') {
    const up = ease(window01(elapsed, 0, 1.7)), back = ease(window01(elapsed, 3.4, 4.8));
    temperature = lerp(lerp(COOL.temperature, WARM.temperature, up), MAIN.temperature, back);
    bars = mix(mix(COOL.base, WARM.base, up), MAIN.base, back);
    atRest = up === 1 && (back === 0 || back === 1);
    if (back === 1) caption = 'Back at the starting temperature, we can compare the two filters on the same scores.';
  }
  if (id === 'top-k') {
    cutoff = ease(window01(elapsed, 0, 1.6));
    refill = ease(window01(elapsed, 3, 4.7));
    atRest = cutoff === 1 && (refill === 0 || refill === 1);
    if (atRest && refill === 0) caption = 'The tied scores for “b” and “stop” straddle the cut. The smaller token ID goes first.';
  }
  if (t > TL.end('warm')) {
    const cut = row.base.map((v, token) => row.rank.indexOf(token) < row.topK ? v : v * (1 - cutoff));
    bars = mix(cut, row.topKP, refill);
  }
  if (id === 'nucleus') {
    const sweep = ease(window01(elapsed, 0, 1.8));
    threshold = lerp(1, row.topP, sweep);
    final = ease(window01(elapsed, 3.6, 5.1));
    atRest = sweep === 1 && (final === 0 || final === 1);
  }
  if (id === 'draw') {
    atRest = landing === 1;
    if (atRest) caption = 'The draw lands inside one piece. A larger piece gives a token more room to be picked.';
  }

  // The filtering strip remains in score order. The draw strip uses the saved CDF endpoints.
  let start = 0;
  const ranked = row.rank.map(token => {
    const from = start;
    start += bars[token]!;
    return { token, from, to: start };
  });
  const inRankOrder = new Map<number, number>();
  start = 0;
  for (const token of row.kept) {
    inRankOrder.set(token, start);
    start += row.finalP[token]!;
  }
  const intervals = row.cdf.map((token, i) => ({
    token, from: row.before[i]!, to: row.running[i]!, rankFrom: inRankOrder.get(token)!,
  }));
  return {
    id, caption, atRest, temperature, bars, ranked, intervals, row, cutoff, refill, threshold, final, reorder, lift, landing, stripArrival,
    guessable: id === 'guess', explorable, picked: landing === 1 ? row.picked : null,
  };
}
