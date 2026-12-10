import { Timeline, easeInOutCubic as ease, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV48, deriveIV48 } from '../model/iv48';

export const TEXT = DEFAULT_IV48.text;
export const EDITED = 'b' + TEXT.slice(1);
export const MAX_TOKENS = TEXT.length;
export type Explore = { length: number; edited: boolean };
export const EXPLORE_START: Explore = { length: MAX_TOKENS, edited: true };

function prefixRun(text: string) {
  const result = deriveIV48({ ...DEFAULT_IV48, text });
  if (result.status !== 'defined') throw new Error(result.reason);
  const values = (id: string) => result.tensors.find(tensor => tensor.id === id)!.values as number[];
  const o = result.outputs, last = `growth${o.observedTokens! - 1}`;
  function pairs(keys: number[], vals: number[]) {
    return values('ObservedIDs').map((id, i) => ({
      id, token: text[i]!, key: keys.slice(2 * i, 2 * i + 2), value: vals.slice(2 * i, 2 * i + 2),
    }));
  }
  return {
    text, fullRows: o.referenceQueryRows!, cachedRows: o.cachedQueryRows!, entries: o.cacheEntries!,
    retainedExact: o.retainedExact === 1, probabilityGap: o.PMaxError!,
    full: pairs(values('reference_RotatedKHeads'), values('reference_ProjectionVHeads')),
    cached: pairs(values(`${last}_AfterKeys`), values(`${last}_AfterValues`)),
    fullP: values('reference_P').slice(-o.classCount!), cachedP: values(`${last}_ChoiceP`),
  };
}

function runs(text: string) {
  let total = 0;
  return Array.from({ length: text.length }, (_, i) => {
    const run = prefixRun(text.slice(0, i + 1));
    total += run.fullRows;
    return { ...run, fullTotal: total };
  });
}
export const ORIGINAL_RUNS = runs(TEXT);
export const EDITED_RUNS = runs(EDITED);
export type Run = typeof ORIGINAL_RUNS[number];

type BeatId = 'setup' | 'guess' | 'second' | 'third' | 'compare' | 'memory' | 'edit' | 'explore';
export const TL = new Timeline<BeatId>([
  { id: 'setup', label: 'Make a pair', duration: 4, caption: 'Each token gets a key to look it up and a value to read. A cache keeps that pair on a shelf.' },
  { id: 'guess', label: 'Predict', duration: 3, caption: 'Two more tokens will arrive. How many key and value pairs will each path make in total?' },
  { id: 'second', label: 'Add a token', duration: 5, caption: 'A new token arrives. Watch which pairs each path has to make.' },
  { id: 'third', label: 'Grow the row', duration: 5, caption: 'Another token arrives. The cache uses the pairs already on the shelf and makes the last pair.' },
  { id: 'compare', label: 'Compare the answers', duration: 5, caption: 'Both paths now predict what could come next. Compare the chances they give the same three tokens.' },
  { id: 'memory', label: 'Keep a shelf', duration: 4.5, caption: 'Keeping the pairs costs memory. Every new token adds another pair to the shelf.' },
  { id: 'edit', label: 'Change the past', duration: 6, caption: 'Change the first token. Its old pair belongs to the old text, so the app builds a fresh cache.' },
  { id: 'explore', label: 'Explore', duration: 3.5, caption: 'Choose how much text to process, or change the first token. Compare what each path makes and what the shelf keeps.' },
]);
export const STOPS = TL.beats.map(beat => TL.end(beat.id));

export const CORRECT = 1;

export function cacheFrame(t: number, explore: Explore = EXPLORE_START) {
  const { beat, index, p } = TL.locate(t);
  const id = beat.id, elapsed = p * beat.duration, explorable = t >= TL.total;
  const length = explorable ? explore.length : id === 'setup' || id === 'guess' ? 1 : id === 'second' ? 2 : 3;
  const processing = id === 'setup' || id === 'second' || id === 'third';
  const arrival = processing ? ease(window01(elapsed, 0, 1.15)) : 1;
  const make = processing ? ease(window01(elapsed, .95, 2.45)) : 1;
  const edit = id === 'edit' ? window01(elapsed, .55, 3.7) : id === 'explore' && !explorable ? 1 : 0;
  const edited = explorable ? explore.edited : edit >= .5;
  const run = (edited ? EDITED_RUNS : ORIGINAL_RUNS)[length - 1]!;
  // One fresh IV-48 run for the edited text: one final full-prefix reference and cached appends from empty.
  const beforeEdit = ORIGINAL_RUNS[length - 1]!;
  const afterEdit = EDITED_RUNS[length - 1]!;
  const rebuild = edit > 0 ? {
    oldFull: beforeEdit.fullTotal, oldCached: beforeEdit.cachedRows,
    full: afterEdit.fullRows, cached: afterEdit.cachedRows,
    fullTotal: beforeEdit.fullTotal + afterEdit.fullRows,
    cachedTotal: beforeEdit.cachedRows + afterEdit.cachedRows,
  } : null;
  const previous = length > 1 ? (edited ? EDITED_RUNS : ORIGINAL_RUNS)[length - 2]! : null;
  const atRest = make === 1 && (edit === 0 || edit === 1);
  const caption = id === 'second' && atRest ? 'The first pair is already on the shelf. Starting over makes it a second time.'
    : id === 'edit' && edit === 1 ? 'The old shelf was discarded. Building a fresh cache makes a pair for every token again.'
    : beat.caption;
  return {
    id, caption, run, previous, arrival, make, edit, rebuild, atRest, explorable,
    guessable: id === 'guess', reveal: index >= 2,
    compare: index >= 4, memory: id === 'memory',
  };
}
