import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { evaluateMoe, moeTrace } from './moe';

export const DEFAULT_IV62 = Object.freeze({
  topK: 2, capacity: 2,
  x00: 1, x01: 0, x10: 0, x11: 1, x20: 1, x21: 1,
  r0: 1, r1: 1, r2: 1, b0: 0, b1: 0, b2: 0, e0: 1, e1: 1, e2: 1,
});

export function deriveIV62(value: unknown): TextResult {
  try {
    const trace = moeTrace(), evaluated = evaluateMoe(value, trace, 'moe');
    const { state, tensors, natives } = evaluated;
    const counts = tensors.find(record => record.id === 'moe_Counts')!.values as number[];
    const summary = {
      topK: state.topK, capacity: state.capacity, tokens: 3, experts: 3, hiddenWidth: 3,
      selectedAssignments: counts[0], acceptedAssignments: counts[1], droppedAssignments: counts[2], fullyLostTokens: counts[3], partiallyDroppedTokens: counts[4],
      expCalls: natives.length, sqrtCalls: 0, nativeElementaryCalls: natives.length,
      frames: trace.steps.length + 1, tensorCount: tensors.length,
    };
    trace.add('finish', 'Retain every original token and disclose routing losses', 'output=moe_Y; counts=moe_Counts; no post-drop redistribution',
      'Copy the saved dispatch counts after all router, admitted expert and combine work. A fully lost token has no admitted assignment; a zero output can also be real expert cancellation. Source graph counts are not measured hardware performance.',
      { topK: state.topK, capacity: state.capacity, tokens: 3, experts: 3, hiddenWidth: 3, selectedAssignments: counts[0], acceptedAssignments: counts[1], droppedAssignments: counts[2], fullyLostTokens: counts[3], partiallyDroppedTokens: counts[4] }, summary);
    const texts: Record<string, string | string[]> = {
      ...evaluated.texts,
      graphStages: ['Fixed router and full meaningful M3 expert banks', 'All nine router logits', 'Full stable three-expert probabilities', 'Computed-logit ranking and pre-drop selected gates', 'Token/rank first-come per-expert capacity', 'Only admitted actual M3 expert invocations', 'Expert post-output gains', 'Original-token feature/rank gated combine and explicit drop messages'],
      graphTensorIds: ['moe_X', 'moe_RouterWeights', 'moe_Logits', 'moe_Probabilities', 'moe_Ranking', 'moe_SelectedExperts', 'moe_Gates', 'moe_Admitted', 'moe_Slots', 'moe_Loads', 'moe_KeptMass', 'moe_LostMass', 'moe_GatedContributions', 'moe_Y', 'moe_Counts'],
      tracePolicy: 'Exact unchanged decoderTrace factory alias: detached finite frame operands captured once; empty/duplicate IDs rejected before operands; 512-frame cap after operands. No frame precedes full raw/domain/prefix preflight. All numerical frames precede finish. Every frame output is copied to root outputs as frameId_key.',
      summaryPolicy: 'All fifteen primary summary fields use VALUE dimensions, choices or source counts. Dispatch counts copy moe_Counts; nine native exp and zero sqrt occur even at capacity zero. All other floating operands/results/copies use WORD including -0, except explicitly structural integers. Helper output is the same saved Y TensorRecord in its tensor list.',
      validationPolicy: 'SOURCE IMPLEMENTATION ONLY. Tests, independent authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Owner adoption and validation are pending; no runtime acceptance or freeze is claimed.',
    };
    const outputs: Record<string, number> = { ...summary };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV62 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
