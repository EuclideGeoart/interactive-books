import { tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { EMBEDDING_DEFAULTS, embeddingRows, embeddingState, embeddingTrace } from './embedding';

export const DEFAULT_IV16 = Object.freeze({ ...EMBEDDING_DEFAULTS, B: 1, T: 3, i00: 2, i01: 0, i02: 2, i10: 1, i11: 2, i12: 0 });

export function deriveIV16(state: Record<string, number>): NumericalResult {
  try {
    const bounds: Record<string, [number, number]> = Object.fromEntries(Object.keys(EMBEDDING_DEFAULTS).map(k => [k, [-4, 4]]));
    const idKeys = ['i00', 'i01', 'i02', 'i10', 'i11', 'i12'];
    idKeys.forEach(k => { bounds[k] = [0, 2]; });
    const s = embeddingState(state, DEFAULT_IV16, { ...bounds, B: [1, 2], T: [1, 3] }, ['B', 'T', ...idKeys]);
    const E = embeddingRows(s), ids: number[] = [], X: number[] = [];
    const { outputs, steps, add } = embeddingTrace();
    for (let b = 0; b < s.B; b++) for (let t = 0; t < s.T; t++) {
      const id = s[`i${b}${t}`]; ids.push(id);
      for (let d = 0; d < 2; d++) {
        const value = E[id * 2 + d]; X.push(value);
        add(`gather_${b}_${t}_${d}`, `Gather batch ${b}, position ${t}, feature ${d}`, 'X[b,t,d]=E[ID[b,t],d]', 'The integer ID selects one parameter row. Repeated IDs copy the same row values into detached output storage; the magnitude of the ID is not a multiplier.',
          { b, t, ID: id, row: id, feature: d, rowValue: value }, { [`x${b}${t}${d}`]: value });
      }
    }
    const idsTensor = tensor('ids', [s.B, s.T], ['B', 'T'], ids, 'Validated discrete IDs; vocabulary 0=oak, 1=river, 2=sun.'); idsTensor.dtype = 'int32';
    return { status: 'defined', outputs: { B: s.B, T: s.T, D: 2, lookupCount: s.B * s.T, ...outputs }, steps, tensors: [
      idsTensor,
      tensor('E', [3, 2], ['Vocab', 'D'], E, 'One parameter row per vocabulary entry; no semantic claim.'),
      tensor('X', [s.B, s.T, 2], ['B', 'T', 'D'], X, 'Feature-last row-major gathered copies, not aliases of E.'),
    ] };
  } catch (error) { return unavailable(error); }
}
