import { Timeline, easeInOutCubic as ease, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV39, deriveIV39 } from '../model/iv39';

export type Explore = { corpus: string; merges: number };
export const EXPLORE_START: Explore = { corpus: 'aabababb', merges: DEFAULT_IV39.merges };
export type Pair = { left: number; right: number };
export type Rule = Pair & { id: number; bytes: number[] };
type Visit = Pair & { position: number; countAfter: number };
type Replacement = { position: number; consumed: number; id: number };
type Pass = { before: number[]; after: number[]; replacements: Replacement[]; rule: Rule };
type TrainingPass = Pass & { candidates: (Pair & { frequency: number })[]; visits: Visit[] };

export function bpeRun({ corpus, merges }: Explore) {
  const result = deriveIV39({ ...DEFAULT_IV39, corpus, merges });
  if (result.status !== 'defined') return result;
  const { steps } = result;
  const values = (id: string) => (result.tensors.find(tensor => tensor.id === id)?.values ?? []) as number[];
  const left = values('RuleLeft'), right = values('RuleRight');
  const rules = values('RuleIDs').map((id, rank): Rule => ({
    id, left: left[rank]!, right: right[rank]!, bytes: values(`Rule${id}Bytes`),
  }));
  function pass(rule: Rule, rank: number, kind: 'train' | 'encode'): Pass {
    const stem = `${kind === 'train' ? 'Train' : 'Encode'}R${rank}`;
    return {
      rule,
      before: values(`${stem}Before`), after: values(`${stem}After`),
      replacements: steps.filter(step => step.id.startsWith(`${kind}_replace_${rank}_`)).map(({ inputs, outputs }) => ({
        position: inputs.position!, consumed: outputs.consumed!, id: outputs.id!,
      })),
    };
  }
  const training = rules.map((rule, rank): TrainingPass => {
    const stem = `TrainR${rank}Candidate`, frequency = values(`${stem}Frequency`), rights = values(`${stem}Right`);
    return {
      ...pass(rule, rank, 'train'),
      candidates: values(`${stem}Left`).map((left, i) => ({ left, right: rights[i]!, frequency: frequency[i]! })),
      visits: steps.filter(step => step.id.startsWith(`train_count_${rank}_`)).map(({ inputs, outputs }) => ({
        left: inputs.left!, right: inputs.right!, position: inputs.position!, countAfter: outputs.countAfter!,
      })),
    };
  });
  return {
    status: 'defined' as const, rules, training, encoding: rules.map((rule, rank) => pass(rule, rank, 'encode')),
    initial: values('TrainInitialIDs'), final: values('CorpusIDs'),
  };
}

export type Run = Extract<ReturnType<typeof bpeRun>, { status: 'defined' }>;
function example(state: Explore): Run {
  const run = bpeRun(state);
  if (run.status !== 'defined') throw new Error(run.reason);
  return run;
}
export const MAIN = example(EXPLORE_START);
export const TIE = example({ corpus: 'bbaa', merges: 1 });
export const samePair = (a: Pair, b: Pair) => a.left === b.left && a.right === b.right;

export function pieceLabel(id: number, rules: readonly Rule[]): string {
  const bytes = id < 256 ? [id] : rules.find(rule => rule.id === id)!.bytes;
  if (bytes.length <= 4 && bytes.every(byte => byte >= 32 && byte <= 126)) {
    return String.fromCharCode(...bytes).replaceAll(' ', '␠');
  }
  return id < 256 ? id.toString(16).padStart(2, '0').toUpperCase() + 'ₕ' : `#${id}`;
}
export const pairLabel = (pair: Pair, rules: readonly Rule[]) => `${pieceLabel(pair.left, rules)} + ${pieceLabel(pair.right, rules)}`;

type BeatId = 'look' | 'guess' | 'first' | 'again' | 'tie' | 'encode' | 'explore';
export const TL = new Timeline<BeatId>([
  { id: 'look', label: 'Find neighbours', duration: 4, caption: 'Start with one card per byte. Every pair of neighbours gets a tally, even when two pairs share a card.' },
  { id: 'guess', label: 'Predict', duration: 3, caption: 'Which pair occurs most often? Count neighbours on the row, then choose the first pair to merge.' },
  { id: 'first', label: 'Count and merge', duration: 6, caption: 'Watch every neighbouring pair add to its stack. The pair with the most marks snaps together wherever it can.' },
  { id: 'again', label: 'Count again', duration: 6, caption: 'Count again on the shorter row. A learned piece can be half of a new pair.' },
  { id: 'tie', label: 'Break a tie', duration: 5, caption: 'Here the counts tie. Compare the left token IDs first, then the right IDs if the left IDs are equal.' },
  { id: 'encode', label: 'Use the pieces', duration: 9, caption: 'Back to our first set of pieces. On new text, use the rules in the order they were learned.' },
  { id: 'explore', label: 'Explore', duration: 4, caption: 'Change the training text or how many rules it can learn. The pieces come from counting neighbours.' },
]);
export const FIRST_COUNT = TL.start('first') + 2.2;
export const AGAIN_COUNT = TL.start('again') + 2.2;
export const TIE_COUNT = TL.start('tie') + 1.8;
export const ENCODE_FIRST = TL.start('encode') + 3;
export const STOPS = [
  TL.end('look'), TL.end('guess'), FIRST_COUNT, TL.end('first'), AGAIN_COUNT, TL.end('again'),
  TIE_COUNT, TL.end('tie'), ENCODE_FIRST, TL.end('encode'), TL.total,
];

export function bpeFrame(t: number, explore: Explore = EXPLORE_START) {
  const { beat, p } = TL.locate(t);
  const id = beat.id, elapsed = p * beat.duration;
  const run = id === 'tie' ? TIE : MAIN;
  const training = id !== 'encode' && id !== 'explore';
  const gathering = id === 'first' || id === 'again' || id === 'tie';
  const rank = id === 'again' || (id === 'encode' && elapsed >= 4) ? 1 : 0;
  const pass = (training ? run.training : run.encoding)[rank]!;
  const tally = training ? run.training[rank]! : null;
  const count = gathering ? window01(elapsed, .15, id === 'tie' ? 1.5 : 2) : 0;
  const merge = gathering
    ? window01(elapsed, id === 'tie' ? 2.05 : 2.75, id === 'tie' ? 3.65 : 4.65)
    : id === 'encode' ? window01(elapsed, rank === 0 ? .7 : 4.45, rank === 0 ? 2.4 : 6.05) : 0;
  const learned = training ? rank + Number(merge === 1) : run.rules.length;
  const atRest = (count === 0 || count === 1) && (merge === 0 || merge === 1);
  let caption = beat.caption;
  if (id === 'again' && merge === 1) caption = 'Two counted pairs shared a card. Only one of those matches can be joined.';
  if (id === 'encode' && rank === 1) caption = 'The first rule made the pieces the second rule needs. Apply the second rule, starting at the left.';
  return {
    id, caption, run, pass, tally, count, merge, learned, atRest, rank, guessing: id === 'guess',
    exploration: t >= TL.total ? bpeRun(explore) : null,
  };
}

const X = 16, STEP = 41;
export const tileX = (i: number) => X + i * STEP;
export function motionTiles(pass: Pass, progress: number) {
  if (progress === 0) return pass.before.map((id, i) => ({ id, x: tileX(i), key: i }));
  if (progress === 1) return pass.after.map((id, i) => ({ id, x: tileX(i), key: i }));
  const close = ease(window01(progress, 0, .45)), slide = ease(window01(progress, .45, 1));
  return pass.replacements.flatMap(({ id, position, consumed }, i) => {
    const start = tileX(position), joined = start + (consumed === 2 ? STEP / 2 : 0);
    if (consumed === 2 && progress < .45) {
      return [
        { id: pass.before[position]!, x: start + close * 3, key: position },
        { id: pass.before[position + 1]!, x: start + STEP - close * 3, key: position + 1 },
      ];
    }
    return [{ id, x: joined + (tileX(i) - joined) * slide, key: position }];
  });
}
