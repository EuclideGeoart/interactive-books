import { unavailable, type NumericalResult } from '../../../platform/numerics';
import { ATTENTION_DEFAULTS, attentionTrace, normalize, project, score, validatedState } from './attention';
import { mixValues } from './weighted';

export const DEFAULT_IV25 = Object.freeze({ ...ATTENTION_DEFAULTS });

export function deriveIV25(state: Record<string, number>): NumericalResult {
  try {
    const s = validatedState(state, true), trace = attentionTrace(), projection = project(s, trace), scored = score(s, projection, trace), normalized = normalize(s, scored, trace);
    const mixed = mixValues(s, projection, normalized, trace);
    return { status: 'defined', outputs: { B: s.B, T: s.T, Dk: s.Dk, Dv: s.Dv, ...projection.aliases, ...scored.aliases, ...normalized.aliases, ...mixed.aliases, ...trace.outputs }, steps: trace.steps, tensors: [...projection.tensors, ...scored.tensors, ...normalized.tensors, ...mixed.tensors] };
  } catch (error) { return unavailable(error); }
}
