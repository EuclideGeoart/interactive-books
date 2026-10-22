// SOURCE ONLY — no producer, helper endpoint or numerical operation has run.
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { evaluateLora } from '../../../src/parts/p14/model/lora';
import { transferData, transferTrace } from '../../../src/parts/p14/model/transfer';
const values = (record: DefinedTextResult, id: string) => record.tensors.find(t => t.id === id)!.values as number[];
export function actualIV56GradientPacket(record: DefinedTextResult, stage = 0, factor = 0, coordinate = 0) {
  const prefix = `adapt_stage_${stage}`, h = 2 ** -12;
  const base = values(record, `${prefix}_Base`).slice(), A = values(record, `${prefix}_A`).slice(), B = values(record, `${prefix}_B`).slice();
  const flatData = values(record, 'Data'), data = Array.from({ length: 8 }, (_, i) => flatData.slice(7 * i, 7 * i + 7));
  // Separate fresh construction evidence; BOTH actual endpoint calls consume the copied CENTRAL data.
  const featureTrace = transferTrace(); transferData(featureTrace, 'v3Data');
  const plusA = A.slice(), minusA = A.slice(), plusB = B.slice(), minusB = B.slice();
  (factor === 0 ? plusA : plusB)[coordinate] += h;
  (factor === 0 ? minusA : minusB)[coordinate] -= h;
  const plusTrace = transferTrace(), minusTrace = transferTrace();
  const plusEvaluation = evaluateLora(base, plusA, plusB, data, record.outputs.rank, record.outputs.alpha, plusTrace, 'v3Plus');
  const minusEvaluation = evaluateLora(base, minusA, minusB, data, record.outputs.rank, record.outputs.alpha, minusTrace, 'v3Minus');
  const difference = plusEvaluation.readout.trainHalfMSE - minusEvaluation.readout.trainHalfMSE, denominator = 2 * h;
  return {
    stage, factor, coordinate, h, base, A, B, data, dataSteps: featureTrace.steps,
    plus: { A: plusA, B: plusB, evaluation: plusEvaluation, steps: plusTrace.steps },
    minus: { A: minusA, B: minusB, evaluation: minusEvaluation, steps: minusTrace.steps },
    difference, denominator, central: difference / denominator,
    gradient: values(record, `${prefix}_Gradient${factor === 0 ? 'A' : 'B'}`)[coordinate],
  };
}
