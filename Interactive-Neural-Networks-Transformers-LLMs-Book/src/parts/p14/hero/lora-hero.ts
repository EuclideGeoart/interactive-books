import { Timeline, easeInOutCubic as ease, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV56, deriveIV56 } from '../model/iv56';
import { evaluateLora } from '../model/lora';
import { transferTrace } from '../model/transfer';

const initial = deriveIV56({ ...DEFAULT_IV56, updates: 0 });
if (initial.status !== 'defined') throw new Error(initial.reason);
const saved = (id: string) => initial.tensors.find(tensor => tensor.id === id)!;
const base = saved('FrozenBase').values.map(Number);
const [rows, columns] = saved('FrozenBase').shape;
const samples = saved('Data'), [sampleCount, fields] = samples.shape;
const data = Array.from({ length: sampleCount }, (_, row) => samples.values.slice(fields * row, fields * (row + 1)).map(Number));
export const MODEL = { rows, columns, rank: initial.outputs.rank, full: initial.outputs.fullFineTuneParameters, factors: initial.outputs.adapterTrainableParameters };
export const INITIAL = {
  base, A: saved('adapt_InitialA').values.map(Number), B: saved('adapt_InitialB').values.map(Number),
  product: saved('adapt_stage_0_Product').values.map(Number), delta: saved('adapt_stage_0_Delta').values.map(Number),
  weights: saved('adapt_stage_0_Weights').values.map(Number), scale: initial.outputs.scale,
};
// At the two unit-feature inputs, the saved initial errors are base minus target, one column at a time.
export const TARGET = [0, 1].flatMap(output => [3, 0].map(sample =>
  -initial.outputs[`adapt_stage_0_readout_loss_${sample}_error${output}`],
));

export const FACTORS = { a: { min: -1.5, max: 1.5, step: .25 }, b: { min: -1, max: 1, step: .25 } };
export const EXPLORE_START = { a: 1, b: -.5, alpha: 1 };
export type Explore = typeof EXPLORE_START;
export const SIZES = [2, 3, 4, 8, 16, 32, 64, 256, 1024, 4096];
export const SIZE_START = SIZES.length - 1;
export const BIG_SIDE = SIZES[SIZE_START];
export const COUNT_GUESSES = ['About 8 thousand', 'About 800 thousand', 'About 8 million'] as const;
export const counts = (side: number) => ({ full: side * side, factors: MODEL.rank * (side + side) });

export function exploreRow({ a, b, alpha }: Explore) {
  return evaluateLora(base, [.5, a], [1, b], data, MODEL.rank, alpha, transferTrace(), 'hero');
}
export const EXAMPLE = exploreRow(EXPLORE_START);
export const CELLS = [0, 1, 2, 3] as const;

export const TL = new Timeline([
  { id: 'setup', label: 'Keep the base', duration: 4, caption: 'Lock the old weight grid. The two colored strips can learn a change to add on top.' },
  { id: 'count', label: 'Count the toy', duration: 3.5, caption: 'In this tiny model, the two strips have exactly as many numbers to train as the whole grid.' },
  { id: 'guess', label: 'Predict', duration: 2.5, caption: `Now the grid is ${BIG_SIDE} by ${BIG_SIDE}. How many numbers do the strips need?` },
  { id: 'grow', label: 'Grow the grid', duration: 5.5, caption: 'Watch the two counts as the grid grows. The full grid gains rows and columns, while each strip grows in just one direction.' },
  { id: 'multiply', label: 'Fill the change', duration: 8, caption: 'Try a hand-set pair of strips. Each cell takes its row’s green number times its column’s blue number.' },
  { id: 'overlay', label: 'Lay it over', duration: 4.5, caption: 'Scale the product, then lay the change over a copy of the frozen grid. Add each pair of cells to get the weights in use.' },
  { id: 'limit', label: 'A shape it can’t make', duration: 4.5, caption: 'Both rows are made from the same blue strip, so one row is always a scaled copy of the other. This task needs two rows that are not.' },
  { id: 'explore', label: 'Explore', duration: 2, caption: 'Edit the highlighted number in either strip. Change the scale to make the whole addition stronger.' },
] as const);
const cellStops = [1.75, 3.75, 5.75].map(offset => TL.start('multiply') + offset);
export const STOPS = TL.beats.flatMap(({ id }) => id === 'multiply' ? [...cellStops, TL.end(id)] : [TL.end(id)]);

export function loraFrame(t: number, explore: Explore = EXPLORE_START, sizeIndex = SIZE_START) {
  const { beat, p } = TL.locate(t), id = beat.id;
  const explorable = t >= TL.total;
  const row = explorable ? exploreRow(explore) : t > TL.end('grow') ? EXAMPLE : INITIAL;
  const size = SIZES[sizeIndex]!;
  const growing = id === 'grow' && p < .7;
  const visibleSize = growing ? Math.round(MODEL.rows * (size / MODEL.rows) ** ease(window01(p, 0, .7))) : size;
  const fill = CELLS.map(i => window01(4 * p, i, i + .62));
  const cell = Math.min(3, Math.floor(4 * p));
  const sliding = id === 'overlay' && p < .82;
  return {
    id, caption: beat.caption, guessable: id === 'guess' && p === 1, explorable, row,
    atRest: !growing && !sliding && (id !== 'multiply' || fill[cell] === 1),
    size, visibleSize, fill, cell,
    separate: ease(window01(p, 0, .23)), merge: ease(window01(p, .28, .72)), fuse: window01(p, .70, .82),
  };
}
