// SOURCE ONLY — every record, endpoint, arithmetic operation and check UNRUN.
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { evaluateRubric, rubricTrace, type RubricState } from '../../../src/parts/p14/model/rubric';
const values = (record: DefinedTextResult, id: string) => record.tensors.find(t => t.id === id)!.values as number[];
export function actualIV58GradientPacket(record: DefinedTextResult) {
  const h = 2 ** -10, fields = record.texts.rawFields as string[], raw = values(record, 'rubric_Raw');
  const state = Object.fromEntries(fields.map((key, index) => [key, raw[index]])) as unknown as RubricState;
  const plusState = { ...state, w: state.w + h }, minusState = { ...state, w: state.w - h };
  const plusTrace = rubricTrace(), minusTrace = rubricTrace();
  // Complete ACTUAL endpoint helpers and fresh traces are captured before any verdict.
  const plusEvaluation = evaluateRubric(plusState, plusTrace, 'v3Plus');
  const minusEvaluation = evaluateRubric(minusState, minusTrace, 'v3Minus');
  const plusTargets = [...plusEvaluation.scores, ...plusEvaluation.means], minusTargets = [...minusEvaluation.scores, ...minusEvaluation.means];
  const difference = plusTargets.map((value, index) => value - minusTargets[index]), denominator = 2 * h;
  return {
    h, state,
    plus: { state: plusState, evaluation: plusEvaluation, steps: plusTrace.steps },
    minus: { state: minusState, evaluation: minusEvaluation, steps: minusTrace.steps },
    difference, denominator, central: difference.map(value => value / denominator),
    gradient: [...values(record, 'rubric_WeightGradient')],
  };
}
