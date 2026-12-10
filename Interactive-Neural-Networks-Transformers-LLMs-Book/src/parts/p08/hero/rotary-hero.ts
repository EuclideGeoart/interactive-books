import { Timeline, easeInOutCubic, lerp } from '../../../ui/hero/timeline';
import { DEFAULT_IV36, deriveIV36 } from '../model/iv36';

export interface Positions { readonly m: number; readonly n: number }

export const BASE = 16;
export const MAX_POSITION = 8;
export const PAIRS = [0, 1] as const;
export const PAIR_NAMES = ['Fast clock', 'Slow clock'] as const;
export const START: Positions = { m: DEFAULT_IV36.m!, n: DEFAULT_IV36.n! };
const SHIFT = 2;
const TOGETHER = { m: START.m + SHIFT, n: START.n + SHIFT };
const MEET = { m: TOGETHER.m, n: TOGETHER.m };
export const EXPLORE_START: Positions = { m: MEET.m, n: MEET.n - 1 };

export function rotaryRow(positions: Positions) {
  const result = deriveIV36({ ...DEFAULT_IV36, base: BASE, ...positions });
  if (result.status !== 'defined') throw new Error(result.reason);
  const step = (id: string) => result.steps.find(record => record.id === id)!.outputs;
  const hand = (id: string) => {
    const { angle, value0, value1 } = step(id);
    return { turn: angle!, direction: Math.atan2(value1!, value0!), length: Math.hypot(value0!, value1!) };
  };
  return {
    positions,
    offset: result.steps.find(record => record.id === 'relative_rotate_0')!.inputs.position!,
    score: result.outputs.score!,
    width: result.outputs.D!,
    pairs: PAIRS.map(i => ({
      query: hand(`q_rotate_${i}`),
      key: hand(`k_rotate_${i}`),
      rate: step(`q_rotate_${i}`).frequency!,
      dot: step(`dot_${i}`).pairDot!,
    })),
  };
}

const ORIGINAL = rotaryRow({ m: 0, n: 0 });
export const BEFORE = rotaryRow(START);
const SHIFTED = rotaryRow(TOGETHER);
const SAME_POSITION = rotaryRow(MEET);
const KEY_FIRST = rotaryRow(EXPLORE_START);

export const TL = new Timeline([
  { id: 'turn', label: 'Turn', duration: 4, caption: 'Move a token along the sentence. Its arrows turn, one faster than the other.' },
  { id: 'guess', label: 'Predict', duration: 4, caption: `Move both tokens ${SHIFT} places forward. Will their match score fall, stay the same, or rise?` },
  { id: 'shift', label: 'Shift together', duration: 6, caption: 'Follow the orange angle as both tokens move forward.' },
  { id: 'read', label: 'Read the score', duration: 5, caption: 'Both orange angles and the score stayed the same. With these arrows, only the gap between the tokens matters.' },
  { id: 'meet', label: 'Move one', duration: 6, caption: 'Slide only the key back to the query’s position. Watch the angles open.' },
  { id: 'reverse', label: 'Reverse the order', duration: 6, caption: 'Move the key one more place back. It comes first now, so key minus query is negative.' },
  { id: 'explore', label: 'Explore', duration: 2, caption: 'Move either token. Try keeping the signed gap as you move both.' },
] as const);
export const STOPS = TL.beats.map(beat => TL.end(beat.id));

export function rotaryFrame(t: number, explore: Positions = EXPLORE_START) {
  const { beat, p } = TL.locate(t);
  const explorable = t >= TL.total;
  const from = { turn: ORIGINAL, guess: BEFORE, shift: BEFORE, read: SHIFTED, meet: SHIFTED, reverse: SAME_POSITION, explore: KEY_FIRST };
  const to = { turn: BEFORE, guess: BEFORE, shift: SHIFTED, read: SHIFTED, meet: SAME_POSITION, reverse: KEY_FIRST, explore: KEY_FIRST };
  const id = beat.id;
  const target = explorable ? rotaryRow(explore) : to[id];
  const source = explorable ? target : from[id];
  const movement = id === 'meet' || id === 'reverse' ? .5 : .72;
  const progress = easeInOutCubic(p / movement);
  const moving = source !== target && progress > 0 && progress < 1;
  const still = moving ? null : progress === 0 ? source : target;
  const revealed = t > TL.end('guess');
  // Unwrap the model's turn for drawing, so a hand keeps turning through the angular seam.
  const drawHand = (a: typeof ORIGINAL.pairs[number]['query'], b: typeof a) =>
    still ? (still === source ? a : b) : { direction: a.direction + lerp(0, b.turn - a.turn, progress), length: a.length };
  return {
    id,
    caption: beat.caption,
    still,
    revealed,
    guessable: id === 'guess',
    explorable,
    positions: { m: lerp(source.positions.m, target.positions.m, progress), n: lerp(source.positions.n, target.positions.n, progress) },
    clocks: target.pairs.map((pair, i) => ({
      query: drawHand(source.pairs[i]!.query, pair.query),
      key: drawHand(source.pairs[i]!.key, pair.key),
    })),
  };
}
