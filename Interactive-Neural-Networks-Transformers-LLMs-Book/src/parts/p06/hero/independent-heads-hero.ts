import { Timeline, easeInOutCubic as ease, lerp, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV28, deriveIV28 } from '../model/iv28';

export const TOKENS = [0, 1, 2] as const;
export type Token = typeof TOKENS[number];
export const HEADS = [0, 1] as const;
interface HeadSettings { asking: Token; weight: number }
export const EXPLORE_START: HeadSettings = { asking: 2, weight: DEFAULT_IV28.wq110 };

export function headRows({ asking, weight }: HeadSettings) {
  const result = deriveIV28({ ...DEFAULT_IV28, wq110: weight });
  if (result.status !== 'defined') throw new Error(result.reason);
  const o = result.outputs;
  const heads = HEADS.map(h => {
    const mix = result.steps.find(s => s.id === `head_mix_0_${h}_${asking}_0`)!;
    return {
      shares: TOKENS.map(j => o[`p0${h}${asking}${j}`]!),
      values: TOKENS.map(j => o[`v0${h}${j}0`]!),
      products: TOKENS.map(j => mix.outputs[`product${j}`]!),
      output: mix.outputs.value!,
    };
  });
  return { asking, weight, heads };
}

export const MAIN = headRows({ asking: 1, weight: EXPLORE_START.weight });
export const EDITED = headRows({ asking: MAIN.asking, weight: -1 });
export const LAST = headRows(EXPLORE_START);

export const TL = new Timeline([
  { id: 'tokens', label: 'One input', duration: 4, caption: 'Three tokens feed both heads. Token 1 asks, and head 0 splits its attention between the first two.' },
  { id: 'guess', label: 'Predict', duration: 4, caption: 'Head 1 sees the same tokens but has its own weights. Where will it look?' },
  { id: 'reveal', label: 'Two views', duration: 6, caption: 'Thicker arcs carry a bigger share. The two heads look at the same row of tokens.' },
  { id: 'read', label: 'Two blends', duration: 5, caption: 'Each head uses its shares to blend its own values. For this token, the two outputs differ.' },
  { id: 'edit', label: 'Change one head', duration: 7, caption: 'Change head 1’s query weight. Watch which arcs and which output move.' },
  { id: 'equal', label: 'Ask from the end', duration: 7, caption: 'Reset the weight and ask from the last token. Now all three keys are available.' },
  { id: 'explore', label: 'Explore', duration: 3, caption: 'Choose the asking token or move head 1’s query weight. Both heads keep their own outputs.' },
] as const);

export const STOPS = TL.beats.map(beat => TL.end(beat.id));

export function independentHeadsFrame(t: number, explore = EXPLORE_START) {
  const { beat, p } = TL.locate(t);
  const id = beat.id;
  const explorable = t >= TL.total;
  const live = explorable ? headRows(explore) : MAIN;
  const from = id === 'equal' ? EDITED : id === 'explore' ? explorable ? live : LAST : MAIN;
  const to = id === 'edit' ? EDITED : id === 'equal' ? LAST : from;
  const mix = id === 'edit' || id === 'equal' ? ease(window01(p, .06, .48)) : 0;
  const growth = [ease(window01(TL.progress('tokens', t), .13, .78)), ease(window01(TL.progress('reveal', t), .05, .57))];
  const blend = [ease(window01(TL.progress('tokens', t), .48, .85)), ease(window01(TL.progress('reveal', t), .44, .85))];
  const atRest = [...growth, ...blend, mix].every(progress => progress === 0 || progress === 1);
  const row = mix === 0 ? from : to;
  return {
    id, explorable, atRest, asking: lerp(from.asking, to.asking, mix),
    visible: HEADS.map(h => growth[h] === 1 && blend[h] === 1 && (mix === 0 || mix === 1 || (id === 'edit' && h === 0)) ? row.heads[h]! : null),
    heads: HEADS.map(h => ({
      growth: growth[h]!,
      shares: TOKENS.map(j => lerp(from.heads[h]!.shares[j]!, to.heads[h]!.shares[j]!, mix)),
      pieces: TOKENS.map(j => lerp(from.heads[h]!.products[j]!, to.heads[h]!.products[j]!, mix) * blend[h]!),
    })),
    caption: id === 'edit' && mix === 1 ? 'Head 1 now leans toward token 0. Head 0 stayed exactly where it was.'
      : id === 'equal' && mix === 1 ? 'The arcs differ, and the two outputs happen to agree. Each head got there with its own shares.'
      : beat.caption,
    guessable: id === 'guess',
    row: atRest ? row : null,
  };
}
