import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { ATTENTION_DEFAULTS, attentionTrace, normalize, project, score, validatedState } from './attention';

export const DEFAULT_IV24 = Object.freeze({ ...ATTENTION_DEFAULTS });

export function deriveIV24(state: Record<string, number>): NumericalResult {
  try {
    const s = validatedState(state, true), trace = attentionTrace(), projection = project(s, trace), scored = score(s, projection, trace), normalized = normalize(s, scored, trace);
    return { status: 'defined', outputs: { B: s.B, T: s.T, Dk: s.Dk, Dv: s.Dv, ...projection.aliases, ...scored.aliases, ...normalized.aliases, ...trace.outputs }, steps: trace.steps, tensors: [...projection.tensors, ...scored.tensors, ...normalized.tensors] };
  } catch (error) { return unavailable(error); }
}
