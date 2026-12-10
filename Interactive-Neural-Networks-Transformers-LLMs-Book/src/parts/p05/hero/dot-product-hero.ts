import type { Pt } from '../../../ui/hero/HeroPlane';
import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV23, deriveIV23 } from '../model/iv23';

export const KEYS = ['A', 'B', 'C'] as const;
export const EXPLORE_START = { x: 1, y: .5 };
export const QUERY_LIMITS = { xMin: -1, xMax: 1, yMin: -1, yMax: 1 };

export function scoreRow(query: Pt, width: 1 | 2 = 2) {
  // Query row 0 starts from X=(1,0), so WQ's first row sets it without moving any keys.
  const result = deriveIV23({
    ...DEFAULT_IV23, Dk: width, x010: -1.5, x011: 1.5, wq00: query.x, wq01: query.y,
  });
  if (result.status !== 'defined') throw new Error(result.reason);
  const traces = result.steps.filter(s => s.id.startsWith('score_0_0_'));
  const pairs = KEYS.map((name, j) => {
    const { inputs, outputs } = traces[j]!;
    return {
      name,
      key: { x: inputs.k0!, y: inputs.k1 ?? 0 },
      products: width === 1 ? [outputs.product0!] : [outputs.product0!, outputs.product1!],
      raw: outputs.raw!, scaled: outputs.score!,
    };
  });
  return { query: { x: result.outputs.q000!, y: result.outputs.q001 ?? 0 }, pairs, width, divisor: traces[0]!.inputs.divisor! };
}

export const MAIN = scoreRow(EXPLORE_START);
export const ONE = scoreRow(EXPLORE_START, 1);
export const SIGNED = scoreRow({ x: 1, y: -1 });
export const WINNER = MAIN.pairs.reduce((best, pair) => pair.raw > best.raw ? pair : best).name;

/** Foot of the perpendicular on the query line, derived from IV-23's raw score. */
export function shadowPoint(query: Pt, raw: number): Pt {
  const lengthSquared = query.x ** 2 + query.y ** 2;
  const fraction = lengthSquared === 0 ? 0 : raw / lengthSquared;
  return { x: query.x * fraction, y: query.y * fraction };
}

export const TL = new Timeline([
  { id: 'vectors', label: 'Meet the arrows', duration: 4, caption: 'Follow the dashed query arrow. Each colored key points in a different direction.' },
  { id: 'guess', label: 'Predict', duration: 4, caption: 'Which key agrees most with the query?' },
  { id: 'products', label: 'Cast the shadows', duration: 6, caption: 'Drop each key tip onto the query’s line. A shadow points forward for agreement and backward for disagreement.' },
  { id: 'read', label: 'Read the score', duration: 4, caption: 'Multiply the signed shadow length by the query’s length to get the raw score.' },
  { id: 'scale', label: 'Scale together', duration: 5, caption: 'Every bar shrinks by the same factor, so the order stays. More features give more terms to add.' },
  { id: 'width', label: 'Use one feature', duration: 5, caption: 'Keep just the horizontal feature. One term remains, and dividing by √1 leaves it unchanged.' },
  { id: 'signed', label: 'Cross zero', duration: 6, caption: 'Turn the query down. The scores follow as the products change.' },
  { id: 'explore', label: 'Explore', duration: 2, caption: 'Drag the query tip. Watch the shadows and scaled scores follow.' },
] as const);

export const STOPS = TL.beats.map(beat => TL.end(beat.id));

const scaledMain = { row: MAIN, scaled: true };
const rawMain = { row: MAIN, scaled: false };
const oneFeature = { row: ONE, scaled: true };
const signed = { row: SIGNED, scaled: true };

export function dotProductFrame(t: number, query = EXPLORE_START) {
  const { beat, p } = TL.locate(t);
  const id = beat.id;
  const explorable = t >= TL.total;
  const reveal = TL.progress('products', t);
  const transitions = {
    vectors: [rawMain, rawMain, 0],
    guess: [rawMain, rawMain, 0],
    products: [rawMain, rawMain, 0],
    read: [rawMain, rawMain, 0],
    scale: [rawMain, scaledMain, ease(window01(p, .06, .69))],
    width: [scaledMain, oneFeature, ease(window01(p, .06, .61))],
    signed: [oneFeature, signed, ease(window01(p, .05, .48))],
    explore: [signed, scaledMain, ease(window01(p, .05, .86))],
  } as const;
  const explored = { row: explorable ? scoreRow(query) : MAIN, scaled: true };
  const [from, to, mix] = explorable ? [explored, explored, 0] as const : transitions[id];
  const current = mix === 0 ? from : to;
  const atRest = (reveal === 0 || reveal >= .87) && (mix === 0 || mix === 1);
  const mixPoint = (a: Pt, b: Pt): Pt => ({ x: lerp(a.x, b.x, mix), y: lerp(a.y, b.y, mix) });
  const diagramQuery = mixPoint(from.row.query, to.row.query);
  const bars = from.row.pairs.map((a, j) => {
    const b = to.row.pairs[j]!;
    const projection = ease(window01(reveal, .03 + j * .09, .27 + j * .09));
    const transfer = ease(window01(reveal, .29 + j * .12, .57 + j * .15));
    const endpoint = lerp(from.scaled ? a.scaled : a.raw, to.scaled ? b.scaled : b.raw, mix);
    const raw = lerp(a.raw, b.raw, mix);
    return { raw, projection, transfer, shadow: shadowPoint(diagramQuery, raw), score: endpoint * window01(transfer, .5, 1) };
  });
  const wider = id === 'signed' ? mix : id === 'explore' ? 1 : 0;
  return {
    id, explorable, keys: from.row.pairs.map((pair, j) => mixPoint(pair.key, to.row.pairs[j]!.key)),
    query: diagramQuery, bars, atRest, range: lerp(1.7, 2.25, wider),
    shownRow: atRest && reveal >= .87 ? current.row : null, scaled: current.scaled,
    guessable: id === 'guess',
    caption: id === 'signed' && mix === 1
      ? 'B points straight back. C meets the query at a right angle, so its shadow collapses to zero.' : beat.caption,
  };
}
