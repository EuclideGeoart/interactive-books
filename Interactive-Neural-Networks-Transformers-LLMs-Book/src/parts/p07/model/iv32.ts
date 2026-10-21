import { tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { componentTrace } from './components';
import { feedForward, FFN_DEFAULTS, ffnState } from './ffn';

export const DEFAULT_IV32 = Object.freeze({ ...FFN_DEFAULTS });
export function deriveIV32(state: Record<string, number>): NumericalResult {
  try {
    const s = ffnState(state), trace = componentTrace(), { B, T } = s;
    trace.add('setup', 'Validate all position-wise FFN inputs', 'D=2; M=3; F=ReLU(X W1+b1) W2+b2',
      'All 31 stored fields are validated, including inactive token slots. The 17 parameters are shared across every batch and token; sharing does not mix forward token rows.',
      s, { B, T, D: 2, M: 3 });
    const values: number[] = [];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) values.push(s[`x${b}${t}${d}`]);
    const X = tensor('X', [B, T, 2], ['B', 'T', 'D'], values, 'Active feature-last input rows; D=2.'), ffn = feedForward(s, X, trace);
    const final: Record<string, number> = {}, hidden: Record<string, number> = {};
    for (const [key, value] of Object.entries(ffn.aliases)) (key.startsWith('f') ? final : hidden)[key] = value;
    return { status: 'defined', outputs: { ...final, B, T, M: 3, ...hidden, ...trace.outputs }, steps: trace.steps, tensors: [X, ...ffn.tensors] };
  } catch (error) { return unavailable(error); }
}
