// SOURCE ONLY — no model, endpoint, native call or numerical operation has run.
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { evaluatePreference, preferenceTrace, type ElementaryRecord, type PreferenceState } from '../../../src/parts/p14/model/preference';
const values = (record: DefinedTextResult, id: string) => record.tensors.find(t => t.id === id)!.values as number[];
export function actualIV57GradientPacket(record: DefinedTextResult, coordinate = 0) {
  const h = 2 ** -10, fields = record.texts.rawFields as string[], raw = values(record, 'pair_Raw');
  const state = Object.fromEntries(fields.map((key, index) => [key, raw[index]])) as unknown as PreferenceState;
  const ids = record.texts.elementaryIds as string[], kinds = record.texts.elementaryKinds as ElementaryRecord['kind'][];
  const native = values(record, 'pair_Elementary');
  // These detached copies come from the ACTUAL complete central root, not an analytic proxy.
  const elementary: ElementaryRecord[] = ids.map((id, i) => ({ id, kind: kinds[i], input: native[2 * i], output: native[2 * i + 1] }));
  const key = fields[coordinate] as keyof PreferenceState;
  const plusState = { ...state, [key]: state[key] + h }, minusState = { ...state, [key]: state[key] - h };
  const plusTrace = preferenceTrace(), minusTrace = preferenceTrace();
  // Both complete actual helper returns and fresh traces exist BEFORE any oracle verdict.
  const plusEvaluation = evaluatePreference(plusState, plusTrace, 'v3Plus');
  const minusEvaluation = evaluatePreference(minusState, minusTrace, 'v3Minus');
  const difference = plusEvaluation.loss - minusEvaluation.loss, denominator = 2 * h;
  return {
    coordinate, h, state, elementary,
    plus: { state: plusState, evaluation: plusEvaluation, steps: plusTrace.steps },
    minus: { state: minusState, evaluation: minusEvaluation, steps: minusTrace.steps },
    difference, denominator, central: difference / denominator,
    gradient: values(record, 'pair_FormalGradient')[coordinate],
  };
}
