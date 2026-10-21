import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { attentionTrace, project, PROJECTION_DEFAULTS, score, validatedState } from './attention';

export const DEFAULT_IV23 = Object.freeze({ ...PROJECTION_DEFAULTS });

export function deriveIV23(state: Record<string, number>): NumericalResult {
  try {
    const s = validatedState(state, false), trace = attentionTrace(), projection = project(s, trace), scored = score(s, projection, trace);
    return { status: 'defined', outputs: { B: s.B, T: s.T, Dk: s.Dk, Dv: s.Dv, ...projection.aliases, ...scored.aliases, ...trace.outputs }, steps: trace.steps, tensors: [...projection.tensors, ...scored.tensors] };
  } catch (error) { return unavailable(error); }
}
