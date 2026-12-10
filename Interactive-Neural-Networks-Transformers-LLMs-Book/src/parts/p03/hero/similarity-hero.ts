import type { Pt } from '../../../ui/hero/HeroPlane';
import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV17, deriveIV17 } from '../model/iv17';

export const A = { x: DEFAULT_IV17.a0, y: DEFAULT_IV17.a1 };
export const CANDIDATES = [{ x: .375, y: 0 }, { x: 3, y: 2 }, { x: 1, y: -.5 }] as const;
export const NAMES = ['B', 'C', 'D'] as const;
export const RULERS = ['cosine', 'dot', 'distance'] as const;
export type Ruler = typeof RULERS[number];
export const TITLES = { cosine: 'Cosine', dot: 'Dot product', distance: 'Distance' };
export const EXPLORE_START = { x: 0, y: 0 };
export const LIMITS = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 };
const STORY_VIEW = { xMin: -1.45, xMax: 3.55, yMin: -2.25, yMax: 2.75 };
const EXPLORE_VIEW = { xMin: -4.85, xMax: 4.85, yMin: -4.85, yMax: 4.85 };

export function compare(b: Pt) {
  const result = deriveIV17({ a0: A.x, a1: A.y, b0: b.x, b1: b.y });
  if (result.status !== 'defined') throw new Error(result.reason);
  const o = result.outputs;
  const direction = result.steps.find(record => record.id === 'cosine')!.inputs;
  return {
    b, cosine: o.cosine ?? null, dot: o.dot!, distance: o.distance!,
    unitB: o.cosineAvailable ? { x: direction.unitB0!, y: direction.unitB1! } : null,
  };
}

export const START_ROWS = CANDIDATES.map(compare);
type Row = ReturnType<typeof compare>;
export function rank(rows: readonly Row[], ruler: Ruler) {
  return rows.map((row, i) => ({ index: i, value: row[ruler] }))
    .filter((entry): entry is { index: number; value: number } => entry.value !== null)
    .sort((a, b) => ruler === 'distance' ? a.value - b.value : b.value - a.value);
}

export const CASES = [
  { point: { x: 2, y: 0 }, label: 'Same direction', caption: 'B grew along the same ray. Cosine stayed the same while dot product and distance changed.' },
  { point: { x: 0, y: 1 }, label: 'Perpendicular', caption: 'B turns a quarter turn from A. Perpendicular directions have zero cosine.' },
  { point: { x: -1, y: 0 }, label: 'Opposite', caption: 'B points away from A. Dot product and cosine are negative, while distance is positive.' },
  { point: EXPLORE_START, label: 'Zero vector', caption: 'B shrinks to a point with no direction, so cosine is undefined. Dot product and distance still work.' },
].map(example => ({ ...example, row: compare(example.point) }));

export const TL = new Timeline([
  { id: 'arrows', label: 'Four arrows', duration: 3, caption: 'Compare arrows B, C, and D with the dashed arrow A.' },
  { id: 'guess', label: 'Predict', duration: 3, caption: 'Which arrow would you call most similar to A? Pick B, C, or D.' },
  { id: 'cosine', label: 'Same length', duration: 6, caption: 'Slide the tips onto one circle. The lengths change, while the directions stay the same.' },
  { id: 'dot', label: 'Dot product', duration: 5, caption: 'Restore the original lengths. Which tip reaches farthest along A?' },
  { id: 'distance', label: 'Tip to tip', duration: 5, caption: 'Measure straight from A’s tip to each candidate tip. The closest tip wins.' },
  { id: 'cases', label: 'Change B', duration: 13, caption: 'Now compare A with B by all three measures.' },
  { id: 'explore', label: 'Explore', duration: 2, caption: 'Drag B’s tip or use the arrow keys. Watch how the three rankings change.' },
] as const);
export const caseStop = (index: number) => TL.start('cases') + TL.beats[5].duration * (index + 1) / CASES.length;
export const STOPS = [...TL.beats.slice(0, 5).map(beat => TL.end(beat.id)), ...CASES.map((_, i) => caseStop(i)), TL.total];

const mix = (a: Pt, b: Pt, p: number): Pt => p === 0 ? a : p === 1 ? b : { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) };

export function similarityFrame(t: number, explore: Pt = EXPLORE_START) {
  const { beat, p } = TL.locate(t);
  const id = beat.id;
  const ruler = RULERS.find(r => r === id);
  const explorable = t >= TL.total;
  const cases = id === 'cases';
  const single = cases || id === 'explore';
  const caseIndex = Math.max(0, CASES.findIndex((_, i) => t <= caseStop(i)));
  const example = CASES[caseIndex]!;
  const from = CASES[caseIndex - 1]?.point ?? CANDIDATES[0];
  const caseProgress = cases ? ease(window01(t, caseIndex === 0 ? TL.start('cases') : caseStop(caseIndex - 1), caseStop(caseIndex) - 2.3)) : 0;
  const phase = ease(p / .48);
  const moving = cases ? caseProgress < 1 : id === 'explore' ? !explorable : ruler !== undefined && phase < 1;
  const unit = id === 'cosine' ? phase : id === 'dot' ? 1 - ease(p / .27) : 0;
  const tips = START_ROWS.map((row, i) => explorable && i === 0 ? explore
    : single && i === 0 ? id === 'explore' ? EXPLORE_START : mix(from, example.point, caseProgress)
    : mix(row.b, row.unitB!, unit));
  const rows = moving ? null : explorable ? [compare(explore), ...START_ROWS.slice(1)] : cases ? [example.row] : START_ROWS;
  const boardOrder = ruler ? rank(START_ROWS, ruler) : [];
  const previous = id === 'dot' ? rank(START_ROWS, 'cosine') : id === 'distance' ? rank(START_ROWS, 'dot') : [];
  const places = NAMES.map((_, i) => {
    const next = boardOrder.findIndex(entry => entry.index === i);
    const prior = previous.findIndex(entry => entry.index === i);
    return lerp(prior < 0 ? i : prior, next < 0 ? i : next, phase);
  });
  const zoom = id === 'explore' ? ease(p) : 0;
  const view = { xMin: lerp(STORY_VIEW.xMin, EXPLORE_VIEW.xMin, zoom), xMax: lerp(STORY_VIEW.xMax, EXPLORE_VIEW.xMax, zoom),
    yMin: lerp(STORY_VIEW.yMin, EXPLORE_VIEW.yMin, zoom), yMax: lerp(STORY_VIEW.yMax, EXPLORE_VIEW.yMax, zoom) };
  return {
    id, caption: cases && !moving ? example.caption : beat.caption, ruler, explorable, guessable: id === 'guess',
    rows, tips, unit, places, view, caseLabel: cases && !moving ? example.label : null,
    others: explorable || !single ? 1 : cases && caseIndex === 0 ? 1 - caseProgress : id === 'explore' ? zoom : 0,
    projection: id === 'dot' ? ease(window01(p, .27, .48)) : 0,
    bridges: id === 'distance' ? phase : 0,
  };
}
