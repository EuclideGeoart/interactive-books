import { Timeline, window01 } from '../../../ui/hero/timeline';
import { DEFAULT_IV30, deriveIV30 } from '../model/iv30';

export const STRENGTH = { min: -1.5, max: 1, step: 1 / 16 };
export const WEAK = 1 / 16;

// One token, diagonal W, zero bias. Feature zero is an independent slice of the chapter's trace.
export function residualRow(weight: number, shortcut: boolean) {
  const result = deriveIV30({ ...DEFAULT_IV30, T: 1, x000: 2, w00: weight, w11: weight, residual: Number(shortcut) });
  if (result.status !== 'defined') throw new Error(result.reason);
  const forward = result.steps.find(step => step.id === 'residual_0_0_0')!;
  const backward = result.steps.find(step => step.id === 'backward_0_0_0')!;
  return {
    weight: backward.inputs.w0,
    shortcut, factor: backward.inputs.residual, x: forward.inputs.x, y: forward.outputs.value,
    branch: forward.inputs.branch, skip: forward.outputs.skip, upstream: backward.inputs.g,
    branchReturn: backward.outputs.branchGradient, skipReturn: backward.outputs.skipGradient, total: backward.outputs.gradient,
  };
}
const pair = (weight: number) => [residualRow(weight, false), residualRow(weight, true)] as const;
export const MAIN = pair(WEAK);
export const CANCEL = pair(-1);
export const REINFORCE = pair(1);

export const TL = new Timeline([
  { id: 'forward', label: 'Fork and add', duration: 4.5, caption: 'The branch changes the input. The straight shortcut carries the original value to the join, where the two values add.' },
  { id: 'guess', label: 'Predict', duration: 2, caption: 'The branch passes almost nothing back. If one unit of signal arrives at the output, how much reaches the input with the shortcut?' },
  { id: 'return', label: 'Send it back', duration: 6.5, caption: 'Send a full copy up each open path. The branch shrinks its copy, while the shortcut carries its copy through unchanged.' },
  { id: 'read', label: 'Compare', duration: 4.5, caption: 'Both branches do the same work. The shortcut brings an extra copy back to the input, where the two returns add.' },
  { id: 'cancel', label: 'Cancel', duration: 5.5, caption: 'A negative branch can undo what the shortcut brings back. Watch the two returns cancel at the input.' },
  { id: 'reinforce', label: 'Reinforce', duration: 4, caption: 'Now both copies arrive at full strength with the same sign. The shortcut and branch reinforce each other.' },
  { id: 'explore', label: 'Explore', duration: 2.5, caption: 'Change the branch strength and compare what reaches the input. Try a negative weight and watch the dashed pipe.' },
] as const);
export const STOPS = TL.beats.map(beat => TL.end(beat.id));

export function residualFrame(t: number, weight = WEAK) {
  const { beat, p } = TL.locate(t), id = beat.id;
  const explorable = t >= TL.total;
  const backward = t > TL.end('guess');
  const picture = explorable ? pair(weight) : id === 'cancel' ? CANCEL : id === 'reinforce' || id === 'explore' ? REINFORCE : MAIN;
  const move = !backward ? TL.progress('forward', t)
    : id === 'cancel' || id === 'reinforce' ? window01(p, 0, .61)
      : TL.progress('return', t);
  const first = window01(move, 0, .18);
  const fork = window01(move, .18, .4);
  const shortcut = window01(move, .18, .55);
  const branch = window01(move, .4, .72);
  const last = window01(move, .75, .94);
  const atRest = last === 1;
  return {
    id, caption: beat.caption, guessable: id === 'guess' && p >= 1, explorable, backward, atRest,
    first, fork, shortcut, branch, last, picture, rows: atRest ? picture : null,
  };
}
