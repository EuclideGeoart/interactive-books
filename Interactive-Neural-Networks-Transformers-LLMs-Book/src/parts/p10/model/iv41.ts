import { tensor, type NumericalResult } from '../../../platform/numerics';
import { PAD, PARAMETER_DEFAULTS, affineDistribution, classTensors, distributionTensors, intTensor, languageResult, languageState, languageTrace, languageUnavailable, parameterTensors, reduceLoss, targetLoss, targetTensors, type AffineDistribution, type TargetLoss } from './language';

export const DEFAULT_IV41 = Object.freeze({ s0: 97, s1: 98, s2: 512, s3: 768, m0: 1, m1: 1, m2: 1, ...PARAMETER_DEFAULTS });
export function deriveIV41(state: Record<string, number>): NumericalResult {
  try {
    const s = languageState(state, DEFAULT_IV41, 41), trace = languageTrace();
    const slots = [s.s0, s.s1, s.s2, s.s3], inputIDs: number[] = [], targetIDs: number[] = [], targetRows: number[] = [];
    const requested: number[] = [], padding: number[] = [], computed: number[] = [], effective: number[] = [], positions: number[] = [];
    const rows: AffineDistribution[] = [], losses: TargetLoss[] = [];
    trace.add('setup', 'Validate four physical slots and three requested masks', 'physicalSlots=4; physicalRows=3; classCount=3; receptiveField=1',
      'Non-PAD tokens form a prefix starting with a/b; optional EOS is the last non-PAD token. PAD is storage only. All thirteen parameters are validated, including unused rows.',
      s, { physicalSlots: 4, physicalRows: 3, classCount: 3, receptiveField: 1 });
    for (let t = 0; t < 3; t++) {
      const inputID = slots[t], targetID = slots[t + 1], requestedMask = s[`m${t}`], isPadding = targetID === PAD ? 1 : 0;
      // The PAD sentinel decides whether a row exists; no target class or loss enters the causal affine.
      const row = isPadding ? undefined : affineDistribution(s, t, inputID, `row_${t}`, trace);
      const loss = row ? targetLoss(row, targetID, requestedMask, `row_${t}`, trace) : undefined;
      const targetRow = loss ? loss.targetRow : -1, isComputed = row ? 1 : 0, effectiveMask = row ? requestedMask : 0;
      inputIDs.push(inputID); targetIDs.push(targetID); targetRows.push(targetRow); requested.push(requestedMask);
      padding.push(isPadding); computed.push(isComputed); effective.push(effectiveMask);
      trace.add(`row_${t}_alignment`, `Physical row ${t}: observed input and next target`, 'inputID=s[t]; targetID=s[t+1]; computed=1-isPadding; effectiveMask=computed*requestedMask',
        row ? 'This row uses the actual observed input, even if the preceding prediction disagrees. Manual mask 0 preserves its true logits, probability and NLL, then excludes its contribution and count.' : 'The target is PAD: no embedding gather, class probability or NLL is computed. targetRow=-1 is metadata, never a gather index. An EOS input in this ignored physical row needs no embedding.',
        { t, inputID, targetID, requestedMask }, { targetRow, isPadding, computed: isComputed, effectiveMask });
      if (row && loss) { positions.push(t); rows.push(row); losses.push(loss); }
    }
    const summary = reduceLoss(losses, trace), k = rows.length;
    return languageResult(summary, trace, [
      ...classTensors(), ...parameterTensors(s),
      intTensor('Slots', [4], ['PhysicalSlot'], slots, 'All four physical storage slots, including the untrimmed PAD tail.'),
      intTensor('InputIDs', [3], ['PhysicalRow'], inputIDs, 'Physical row t reads actual slot s[t], not a previous argmax.'),
      intTensor('TargetIDs', [3], ['PhysicalRow'], targetIDs, 'Physical row t targets s[t+1]; PAD768 remains visible storage metadata.'),
      intTensor('TargetRows', [3], ['PhysicalRow'], targetRows, 'Compact target class for non-PAD rows; -1 marks PAD and is never gathered.'),
      intTensor('RequestedMask', [3], ['PhysicalRow'], requested, 'All three learner-requested numeric 0/1 masks, before structural PAD exclusion.'),
      intTensor('IsPadding', [3], ['PhysicalRow'], padding, '1 exactly when the physical row targets PAD768.'),
      intTensor('Computed', [3], ['PhysicalRow'], computed, '1 for a real non-PAD target, including a manually masked row; 0 for uncomputed PAD.'),
      intTensor('EffectiveMask', [3], ['PhysicalRow'], effective, 'Requested mask for a computed row; zero for PAD. Both numerator and denominator use this mask.'),
      intTensor('ComputedPositions', [k], ['ComputedRow'], positions, 'Explicit compact computed-row index to physical row t map; no fake PAD numeric rows.'),
      intTensor('InputRows', [k], ['ComputedRow'], rows.map(row => row.inputRow), 'Compact a/b embedding rows for computed positions only.'),
      tensor('H', [k, 2], ['ComputedRow', 'Feature'], rows.flatMap(row => row.h), 'Current observed input embeddings for computed positions only; no EOS or PAD embedding.'),
      ...distributionTensors(rows, 'ComputedRow'), ...targetTensors(losses, 'ComputedRow'),
    ]);
  } catch (error) { return languageUnavailable(error); }
}
