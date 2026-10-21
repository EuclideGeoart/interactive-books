import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { fixedState, RECURRENT_DEFAULTS, RECURRENT_BOUNDS, RECURRENT_INTEGERS, recurrentForward, recurrentTrace } from './recurrent';

export const DEFAULT_IV19 = Object.freeze({ ...RECURRENT_DEFAULTS });

export function deriveIV19(state: Record<string, number>): NumericalResult {
  try {
    const s = fixedState(state, DEFAULT_IV19, RECURRENT_BOUNDS, RECURRENT_INTEGERS), trace = recurrentTrace();
    const forward = recurrentForward(s, trace);
    const states = Object.fromEntries(forward.states.map((value, t) => [`h${t}`, value]));
    return { status: 'defined', outputs: { finalState: forward.states[s.T], T: s.T, activation: s.activation, order: s.order, ...states, ...trace.outputs }, steps: trace.steps, tensors: forward.tensors };
  } catch (error) { return unavailable(error); }
}
