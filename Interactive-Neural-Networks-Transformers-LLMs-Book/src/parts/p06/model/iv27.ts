import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { HEAD_DEFAULTS, headState, headTrace, projectHeads } from './heads';

export const DEFAULT_IV27 = Object.freeze({ ...HEAD_DEFAULTS });
export function deriveIV27(state: Record<string, number>): NumericalResult {
  try {
    const s = headState(state, 27), trace = headTrace(), projected = projectHeads(s, trace);
    return { status: 'defined', outputs: { B: s.B, T: s.T, H: s.H, Dk: s.Dk, Dv: s.Dv, ...projected.aliases, ...trace.outputs }, steps: trace.steps, tensors: [...projected.tensors] };
  } catch (error) { return unavailable(error); }
}
