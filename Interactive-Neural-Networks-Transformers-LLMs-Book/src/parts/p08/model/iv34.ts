import { finite, NumericalFault, tensor, unavailable, type NumericalResult, type TensorRecord } from '../../../platform/numerics';
import { ATTENTION_DEFAULTS } from '../../p05/model/attention';
import { deriveIV25 } from '../../p05/model/iv25';
import { PERMUTATIONS, POSITION_ATTENTION_DEFAULTS, positionState, positionTrace } from './positions';

export const DEFAULT_IV34 = Object.freeze({ ...POSITION_ATTENTION_DEFAULTS });
export function deriveIV34(state: Record<string, number>): NumericalResult {
  try {
    const s = positionState(state, 34), trace = positionTrace(), pi = PERMUTATIONS[s.permutation];
    trace.add('setup', 'Validate inputs and choose the new-slot to old-row permutation', 'B=1; T=3; D=Dk=Dv=2; pi[new slot]=old row; both attention calls are unmasked',
      'All 20 scalars are checked. Positions stay attached to slots. The comparison permutes the left outputs rather than comparing unchanged row labels.',
      s, { B: 1, T: 3, D: 2, permutation: s.permutation, signal: s.signal });
    const X: number[] = [], P: number[] = [], leftInput: number[] = [], rightInput: number[] = [];
    for (let t = 0; t < 3; t++) for (let d = 0; d < 2; d++) {
      X.push(s[`x0${t}${d}`]);
      P.push(s.signal === 1 && ((t === 1 && d === 0) || (t === 2 && d === 1)) ? 1 : 0);
    }
    for (const [side, target] of [['left', leftInput], ['right', rightInput]] as const) {
      for (let t = 0; t < 3; t++) for (let d = 0; d < 2; d++) {
        const sourceIndex = side === 'left' ? t : pi[t], token = X[sourceIndex * 2 + d], signal = P[t * 2 + d];
        const value = finite(token + signal, `${side} input coordinate`);
        target.push(value);
        trace.add(`${side}_input_${t}_${d}`, `${side === 'left' ? 'Left' : 'Right'} input: slot ${t}, feature ${d}`,
          'value=token+signal; token=RawX[sourceIndex,d]; signal=SlotSignals[t,d]',
          'The right side moves the token row, while the signal belongs to the new slot. The left side keeps the original token order.',
          { t, d, sourceIndex, token, signal }, { value });
      }
    }
    function attention(input: number[]) {
      const child: Record<string, number> = { ...ATTENTION_DEFAULTS, B: 1, T: 3, Dk: 2, Dv: 2, mode: 0, valid0: 1, valid1: 1, valid2: 1, shift: 0 };
      for (let t = 0; t < 3; t++) for (let d = 0; d < 2; d++) child[`x0${t}${d}`] = input[t * 2 + d];
      for (const name of ['wq', 'wk', 'wv']) for (let d = 0; d < 2; d++) for (let f = 0; f < 2; f++)
        child[`${name}${d}${f}`] = s[`${name}${d}${f}`];
      const result = deriveIV25(child);
      if (result.status === 'unavailable') throw new NumericalFault(result.code, result.reason);
      return result;
    }
    const left = attention(leftInput), right = attention(rightInput);
    const childOutputs: Record<string, number> = {}, childTensors: TensorRecord[] = [];
    for (const [prefix, title, child] of [['left', 'Left', left], ['right', 'Right', right]] as const) {
      for (const step of child.steps)
        trace.add(`${prefix}_${step.id}`, `${title}: ${step.label}`, step.equation, step.explanation, step.inputs, step.outputs);
      for (const [key, value] of Object.entries(child.outputs)) childOutputs[`${prefix}_${key}`] = value;
      for (const record of child.tensors) childTensors.push({
        ...record, id: `${title}${record.id}`, shape: [...record.shape], axes: [...record.axes], values: [...record.values],
      });
    }
    const Expected: number[] = [], Difference: number[] = [], differences: Record<string, number> = {};
    let maxAbsDifference = 0;
    for (let t = 0; t < 3; t++) for (let d = 0; d < 2; d++) {
      const sourceIndex = pi[t], expected = left.outputs[`o0${sourceIndex}${d}`], actual = right.outputs[`o0${t}${d}`];
      const difference = finite(actual - expected, 'permutation comparison');
      Expected.push(expected); Difference.push(difference); differences[`difference${t}${d}`] = difference;
      maxAbsDifference = Math.max(maxAbsDifference, Math.abs(difference));
      trace.add(`compare_${t}_${d}`, `Compare right slot ${t}, feature ${d}, with left row ${sourceIndex}`,
        'difference=right-expected; expected=LeftO[pi[t],d]',
        'A real permutation identity can leave a binary64 summation residual. No difference is forced to zero. Fixed slot signals generally break the identity but can still agree for special inputs.',
        { t, d, sourceIndex, right: actual, expected }, { difference });
    }
    const permutation = tensor('Permutation', [3], ['NewSlot'], [...pi], 'pi[new slot] is the old token row, in lexicographic permutation order.');
    permutation.dtype = 'int32';
    return { status: 'defined', outputs: {
      maxAbsDifference, ...differences, B: 1, T: 3, D: 2, permutation: s.permutation, signal: s.signal, ...childOutputs, ...trace.outputs,
    }, steps: trace.steps, tensors: [
      tensor('RawX', [1, 3, 2], ['B', 'T', 'D'], X, 'Original three editable token rows, before slot signals or reordering.'),
      tensor('SlotSignals', [1, 3, 2], ['B', 'T', 'D'], P, 'Fixed slot vectors: all zero, or (0,0),(1,0),(0,1). They do not move with tokens.'),
      permutation, ...childTensors,
      tensor('Expected', [1, 3, 2], ['B', 'T', 'D'], Expected, 'LeftO gathered by pi along the query rows, retaining each value-feature coordinate.'),
      tensor('Difference', [1, 3, 2], ['B', 'T', 'D'], Difference, 'Actual recomputed RightO minus Expected, without rounding or zero suppression.'),
    ] };
  } catch (error) { return unavailable(error); }
}
