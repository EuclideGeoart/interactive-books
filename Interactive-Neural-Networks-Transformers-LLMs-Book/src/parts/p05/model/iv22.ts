import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { attentionTrace, project, PROJECTION_DEFAULTS, validatedState } from './attention';

export const DEFAULT_IV22 = Object.freeze({ ...PROJECTION_DEFAULTS });

export function deriveIV22(state: Record<string, number>): NumericalResult {
  try {
    const s = validatedState(state, false), trace = attentionTrace(), projection = project(s, trace);
    return { status: 'defined', outputs: { B: s.B, T: s.T, Dk: s.Dk, Dv: s.Dv, ...projection.aliases, ...trace.outputs }, steps: trace.steps, tensors: projection.tensors };
  } catch (error) { return unavailable(error); }
}
