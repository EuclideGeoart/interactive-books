import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { ATTENTION_HEAD_DEFAULTS, attendHeads, headState, headTrace, projectHeads } from './heads';

export const DEFAULT_IV28 = Object.freeze({ ...ATTENTION_HEAD_DEFAULTS });
export function deriveIV28(state: Record<string, number>): NumericalResult {
  try {
    const s = headState(state, 28), trace = headTrace(), projected = projectHeads(s, trace), attended = attendHeads(s, projected, trace);
    return { status: 'defined', outputs: { B: s.B, T: s.T, H: s.H, Dk: s.Dk, Dv: s.Dv, ...projected.aliases, ...attended.aliases, ...trace.outputs }, steps: trace.steps, tensors: [...projected.tensors, ...attended.tensors] };
  } catch (error) { return unavailable(error); }
}
