import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { OUTPUT_HEAD_DEFAULTS, attendHeads, headState, headTrace, joinHeads, projectHeads } from './heads';

export const DEFAULT_IV29 = Object.freeze({ ...OUTPUT_HEAD_DEFAULTS });
export function deriveIV29(state: Record<string, number>): NumericalResult {
  try {
    const s = headState(state, 29), trace = headTrace(), projected = projectHeads(s, trace), attended = attendHeads(s, projected, trace), joined = joinHeads(s, attended, trace);
    return { status: 'defined', outputs: { B: s.B, T: s.T, H: s.H, Dk: s.Dk, Dv: s.Dv, ...projected.aliases, ...attended.aliases, ...joined.aliases, ...trace.outputs }, steps: trace.steps, tensors: [...projected.tensors, ...attended.tensors, ...joined.tensors] };
  } catch (error) { return unavailable(error); }
}
