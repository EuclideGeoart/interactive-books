import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { POSITION_EMBEDDING_DEFAULTS, positionState, positionTrace } from './positions';

export const DEFAULT_IV35 = Object.freeze({ ...POSITION_EMBEDDING_DEFAULTS });
export function deriveIV35(state: Record<string, number>): NumericalResult {
  try {
    const s = positionState(state, 35), trace = positionTrace(), { kind, base } = s;
    trace.add('setup', 'Validate all inputs and choose an additive position scheme', 'T=3; D=4; tableRows=4; kind=0 learned, kind=1 sinusoidal',
      'Both the table and sinusoidal inputs are validated even when inactive. Learned positions are restricted to 0..3; sinusoidal positions may use 0..8. No parameters are trained here.',
      s, { T: 3, D: 4, kind, tableRows: 4, base });
    const X: number[] = [], LearnedTable: number[] = [], Positions = [s.p0, s.p1, s.p2], PE: number[] = [], Y: number[] = [];
    for (let t = 0; t < 3; t++) for (let d = 0; d < 4; d++) X.push(s[`x${t}${d}`]);
    for (let p = 0; p < 4; p++) for (let d = 0; d < 4; d++) LearnedTable.push(s[`l${p}${d}`]);
    if (kind === 1) {
      for (let t = 0; t < 3; t++) for (let pair = 0; pair < 2; pair++) {
        const position = Positions[t], exponent = -2 * pair / 4;
        const frequency = finite(base ** exponent, 'sinusoidal frequency'), angle = finite(position * frequency, 'sinusoidal angle');
        const sine = finite(Math.sin(angle), 'sinusoidal sine'), cosine = finite(Math.cos(angle), 'sinusoidal cosine');
        PE.push(sine, cosine);
        trace.add(`sinusoid_${t}_${pair}`, `Position vector: token ${t}, adjacent pair ${pair}`,
          'exponent=-2*pair/4; frequency=base**exponent; angle=position*frequency; PE[2*pair]=sin(angle); PE[2*pair+1]=cos(angle)',
          'Angles are in radians. Pair 0 has frequency 1; pair 1 has frequency 1/sqrt(base). At base=1 the frequencies coincide, which is valid but less varied.',
          { t, pair, position, base, exponent }, { frequency, angle, sine, cosine });
      }
    } else {
      for (let t = 0; t < 3; t++) for (let d = 0; d < 4; d++) {
        const position = Positions[t], offset = position * 4 + d, source = LearnedTable[offset];
        PE.push(source);
        trace.add(`lookup_${t}_${d}`, `Learned table lookup: token ${t}, feature ${d}`, 'offset=position*4+d; value=LearnedTable[offset]',
          'Gather one actual editable table coordinate. Repeated positions reuse the same parameter row. No interpolation, wrapping or learning update is hidden.',
          { t, d, position, offset, source }, { value: source });
      }
    }
    const yAliases: Record<string, number> = {}, peAliases: Record<string, number> = {};
    for (let t = 0; t < 3; t++) for (let d = 0; d < 4; d++) {
      const offset = t * 4 + d, token = X[offset], position = PE[offset], value = finite(token + position, 'token plus position coordinate');
      Y.push(value); yAliases[`y${t}${d}`] = value; peAliases[`pe${t}${d}`] = position;
      trace.add(`add_${t}_${d}`, `Add position to token ${t}, feature ${d}`, 'value=token+position',
        'The input named position in this addition record is a position-vector coordinate, not a position index. Addition preserves the [T,D]=[3,4] shape.',
        { t, d, token, position }, { value });
    }
    const positions = tensor('Positions', [3], ['T'], Positions, 'Integer position index per token, independent of the token vector.');
    positions.dtype = 'int32';
    return { status: 'defined', outputs: { ...yAliases, T: 3, D: 4, kind, base, ...peAliases, ...trace.outputs }, steps: trace.steps, tensors: [
      tensor('X', [3, 4], ['T', 'D'], X, 'Editable token feature rows before positional addition.'),
      tensor('LearnedTable', [4, 4], ['Position', 'D'], LearnedTable, 'Four editable parameter rows indexed 0..3; stored even in sinusoidal mode. No training is performed.'),
      positions,
      tensor('PE', [3, 4], ['T', 'D'], PE, 'Actual gathered or sinusoidal position vectors, in token and feature order.'),
      tensor('Y', [3, 4], ['T', 'D'], Y, 'Coordinatewise X+PE, with all 12 additions saved in the trace.'),
    ] };
  } catch (error) { return unavailable(error); }
}
