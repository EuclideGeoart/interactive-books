import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV34, deriveIV34 } from '../model/iv34';
import { PERMUTATIONS } from '../model/positions';

export const TOKENS = [0, 1, 2] as const;
export type Token = typeof TOKENS[number];
export const NAMES = ['A', 'B', 'C'] as const;
export const FOCUS = 2;
export const DEFAULT_ORDER = DEFAULT_IV34.permutation!;
export const ORDERS = PERMUTATIONS;
type Pair = readonly [number, number];

export function positionRun(permutation: number, signal: boolean) {
  const result = deriveIV34({ ...DEFAULT_IV34, permutation, signal: Number(signal) });
  if (result.status !== 'defined') throw new Error(result.reason);
  const order = ORDERS[permutation]!, o = result.outputs;
  const read = (prefix: 'left' | 'right', slots: readonly Token[]) => {
    const querySlot = slots.indexOf(FOCUS);
    // Keep an entry per token for animation. The saved probabilities are indexed by slot on both axes.
    return TOKENS.map(token => {
      const slot = slots.indexOf(token);
      const output: Pair = [o[`${prefix}_o0${slot}0`]!, o[`${prefix}_o0${slot}1`]!];
      return { slot, output, share: o[`${prefix}_p0${querySlot}${slot}`]! };
    });
  };
  const slot = order.indexOf(FOCUS);
  const signals = result.tensors.find(tensor => tensor.id === 'SlotSignals')!.values;
  const expected = result.tensors.find(tensor => tensor.id === 'Expected')!.values;
  const right = read('right', order);
  return {
    order, signal, before: read('left', TOKENS), after: right,
    signals: TOKENS.map(i => [Number(signals[2 * i]), Number(signals[2 * i + 1])] as Pair),
    comparison: {
      before: [Number(expected[slot * 2]), Number(expected[slot * 2 + 1])] as Pair,
      after: right[FOCUS]!.output,
      difference: [o[`difference${slot}0`]!, o[`difference${slot}1`]!] as Pair,
    },
  };
}

export const OFF = positionRun(DEFAULT_ORDER, false);
export const ON = positionRun(DEFAULT_ORDER, true);
export interface PositionExplore { readonly permutation: number; readonly signal: boolean }
export const EXPLORE_START: PositionExplore = { permutation: DEFAULT_ORDER, signal: true };

export const TL = new Timeline([
  { id: 'cards', label: 'Meet the cards', duration: 4, caption: 'Every card can look at every card. Follow the three shares C uses to mix the cards into its output.' },
  { id: 'guess', label: 'Predict', duration: 4, caption: 'We’ll move C to the front and slide A and B over. What happens to C’s output?' },
  { id: 'shuffle', label: 'Shuffle', duration: 6, caption: 'Follow C, its connecting arcs, and the output below each card as they move.' },
  { id: 'read', label: 'Read the reorder', duration: 4, caption: 'With no slot signals, each card keeps its own output. The output row reorders with the cards.' },
  { id: 'signal', label: 'Add slot signals', duration: 6, caption: 'Return the cards to their original slots. Now each slot adds its own signal to the card sitting there.' },
  { id: 'shuffle-signal', label: 'Shuffle again', duration: 6, caption: 'Repeat the same shuffle. The slot signals stay pinned while the cards move.' },
  { id: 'compare', label: 'Compare the runs', duration: 5, caption: 'Without slot signals, moving C leaves its output the same. With them, the same move changes it: now order matters.' },
  { id: 'explore', label: 'Explore', duration: 3, caption: 'Choose an order and toggle the slot signals. Compare C’s output before and after each reorder.' },
] as const);
export const STOPS = TL.beats.map(beat => TL.end(beat.id));

export function positionFrame(t: number, explore: PositionExplore = EXPLORE_START) {
  const { beat, p } = TL.locate(t);
  const id = beat.id, explorable = t >= TL.total;
  const run = explorable ? positionRun(explore.permutation, explore.signal) : ON;
  const shuffle = id === 'shuffle' || id === 'shuffle-signal';
  const reset = id === 'signal' && p < .55;
  const travel = reset ? p / .55 : shuffle ? Math.min(1, p / .73) : 1;
  const slide = ease(window01(travel, .18, .77));
  const dip = ease(window01(travel, 0, .18)) * (1 - ease(window01(travel, .77, 1)));
  const signalStrength = id === 'signal' ? ease(window01(p, .55, .81))
    : explorable ? Number(run.signal) : Number(id === 'shuffle-signal' || id === 'compare' || id === 'explore');
  const before = reset ? OFF.after : id === 'shuffle-signal' ? ON.before : OFF.before;
  const after = explorable ? run.after : reset ? OFF.before : id === 'shuffle' || id === 'read' ? OFF.after
    : id === 'signal' ? ON.before : id === 'shuffle-signal' || id === 'compare' || id === 'explore' ? ON.after : OFF.before;
  const moving = travel < 1 || (id === 'signal' && signalStrength < 1);
  const mix = reset || shuffle ? slide : id === 'signal' ? signalStrength : 1;
  return {
    id, caption: beat.caption, explorable, guessable: id === 'guess', atRest: !moving,
    noSignalResult: t >= TL.end('shuffle') || (id === 'shuffle' && !moving),
    signalBaseline: id === 'signal' && !moving || t > TL.end('signal'),
    signalResult: t >= TL.end('shuffle-signal') || (id === 'shuffle-signal' && !moving),
    run, signalStrength,
    cards: TOKENS.map(token => {
      const a = before[token]!, b = after[token]!;
      const output: Pair = mix === 0 ? a.output : mix === 1 ? b.output
        : [lerp(a.output[0], b.output[0], mix), lerp(a.output[1], b.output[1], mix)];
      return { token, output, share: mix === 0 ? a.share : mix === 1 ? b.share : lerp(a.share, b.share, mix), slot: lerp(a.slot, b.slot, mix), lift: (token === FOCUS ? 60 : -34) * dip };
    }),
  };
}
