import { finite, tensor, type NumericalResult } from '../../../platform/numerics';
import { classTensors, distribution, distributionTensors, intTensor, languageResult, languageState, languageTrace, languageUnavailable, reduceLoss, targetLoss, targetTensors, type Distribution, type TargetLoss } from './language';

export const DEFAULT_IV42 = Object.freeze({
  z00: 1, z01: 0, z02: 0, z10: 0, z11: 1, z12: 0, z20: 0, z21: 0, z22: 1,
  y0: 97, y1: 98, y2: 512, m0: 1, m1: 1, m2: 1,
});
export function deriveIV42(state: Record<string, number>): NumericalResult {
  try {
    const s = languageState(state, DEFAULT_IV42, 42), trace = languageTrace(), rows: Distribution[] = [], losses: TargetLoss[] = [];
    trace.add('setup', 'Validate direct logits, target IDs and numeric masks', 'rowCount=3; classCount=3; logits in [-40,40]; masks in {0,1}',
      'Every row is computed, even with manual mask zero. Public IDs map to three compact prediction classes; PAD is not available here.',
      s, { rowCount: 3, classCount: 3 });
    for (let t = 0; t < 3; t++) {
      const logits = [s[`z${t}0`], s[`z${t}1`], s[`z${t}2`]];
      trace.add(`row_${t}_logits`, `Read all three logits for row ${t}`, 'z=[z_t0,z_t1,z_t2]',
        'These are editable finite scores, not probabilities. The target is consulted only after the complete probability distribution is computed.',
        { t, z0: logits[0], z1: logits[1], z2: logits[2] }, { z0: logits[0], z1: logits[1], z2: logits[2] });
      const row = distribution(logits, `row_${t}`, trace);
      rows.push(row); losses.push(targetLoss(row, s[`y${t}`], s[`m${t}`], `row_${t}`, trace));
    }
    const summary = reduceLoss(losses, trace), gradient: number[] = [];
    for (let t = 0; t < 3; t++) for (let c = 0; c < 3; c++) {
      const { weight, targetRow } = losses[t], probability = rows[t].probabilities[c];
      const indicator = c === targetRow ? 1 : 0, factor = finite(weight / summary.validCount, 'mean-gradient factor');
      const difference = finite(probability - indicator, 'probability minus one-hot');
      const value = weight === 0 ? 0 : finite(factor * difference, 'logit gradient');
      gradient.push(value);
      trace.add(`gradient_${t}_${c}`, `Mean-loss derivative for row ${t}, class ${c}`, 'indicator=1(c==targetRow); factor=weight/count; difference=P-indicator; gradient=factor*difference',
        'One-hot means 1 at the target class and 0 elsewhere. A masked row has exact zero derivatives. This analytic derivative is a calculation, not independent numerical validation or a parameter update.',
        { t, c, weight, validCount: summary.validCount, probability, targetRow }, { indicator, factor, difference, gradient: value });
    }
    return languageResult(summary, trace, [
      ...classTensors(),
      intTensor('TargetIDs', [3], ['Row'], losses.map(loss => loss.targetID), 'Observed public target IDs for the three direct-logit rows; no PAD.'),
      intTensor('TargetRows', [3], ['Row'], losses.map(loss => loss.targetRow), 'Public targets mapped explicitly to compact class rows 0,1,2.'),
      ...distributionTensors(rows, 'Row'), ...targetTensors(losses, 'Row'),
      tensor('dLogits', [3, 3], ['Row', 'Class'], gradient, 'Analytic weighted-mean NLL derivative (weight/count)*(P-oneHot); exact zero on masked rows, no parameter update.'),
    ]);
  } catch (error) { return languageUnavailable(error); }
}
