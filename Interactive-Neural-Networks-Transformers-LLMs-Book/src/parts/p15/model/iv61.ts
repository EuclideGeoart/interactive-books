import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { evaluateGrouped, groupTrace } from './grouped';

export const DEFAULT_IV61 = Object.freeze({
  Hq: 4, Hkv: 2, elementBytes: 2,
  q0: 1, q1: 1, q2: 1, q3: 1,
  k0: 1, k1: 1, k2: 1, k3: 1,
  v0: 1, v1: 1, v2: 1, v3: 1,
  key0: 1, key1: 1,
});

export function deriveIV61(value: unknown): TextResult {
  try {
    const trace = groupTrace(), evaluated = evaluateGrouped(value, trace, 'grouped');
    const { state, tensors, natives } = evaluated;
    const counts = tensors.find(record => record.id === 'grouped_CacheCounts')!.values as number[];
    const summary = {
      Hq: state.Hq, Hkv: state.Hkv, joinedWidth: evaluated.output.shape[2],
      keyElements: counts[0], valueElements: counts[1], totalElements: counts[2], logicalBytes: counts[3], queryElements: counts[4], scoreCells: counts[5],
      sqrtCalls: 1, expCalls: natives.length - 1, nativeElementaryCalls: natives.length,
      frames: trace.steps.length + 1, tensorCount: tensors.length,
    };
    trace.add('finish', 'Retain every query head and count the original shared cache', 'output=grouped_Joined; logicalBytes=grouped_CacheCounts[3]',
      'Copy the actual joined width and saved one-layer logical counts after all numerical work. Head sharing changes the original K/V storage, while each query head retains its own output. Native/frame/tensor counts describe this source graph, not measured hardware work.',
      { Hq: state.Hq, Hkv: state.Hkv, joinedWidth: evaluated.output.shape[2], keyElements: counts[0], valueElements: counts[1], totalElements: counts[2], logicalBytes: counts[3], queryElements: counts[4], scoreCells: counts[5] }, summary);
    const texts: Record<string, string | string[]> = {
      ...evaluated.texts,
      graphStages: ['Basis source and fixed weight banks', 'Contiguous query-head to KV-group mapping', 'Project Q, then shared K, then shared V; apply gains last', 'All head-specific scores', 'Causal and key-valid stable probabilities', 'Every weighted value product and ordered sum', 'Copy every head into the join', 'One-layer logical cache accounting'],
      graphTensorIds: ['grouped_X', 'grouped_HeadToGroup', 'grouped_Q', 'grouped_KCache', 'grouped_VCache', 'grouped_Scores', 'grouped_Allowed', 'grouped_Probabilities', 'grouped_HeadOutputs', 'grouped_Joined', 'grouped_CacheCounts'],
      tracePolicy: 'The exact unchanged decoderTrace factory captures detached finite frame operands once, rejects duplicate or empty IDs before operands, and applies its 512-frame cap after operands. No wrapper frame precedes complete raw, prefix and whole-mask preflight. Every frame output is copied to root outputs as frameId_key; finish is last.',
      summaryPolicy: 'All fourteen primary summary fields are VALUE dimensions or source counts. Cache summaries copy grouped_CacheCounts; joinedWidth copies the actual Joined shape. Binary64 WORD operands/results remain in tensors, natives, frame fields and aliases, including signed zero. Helper output is the same saved Joined TensorRecord exposed in its tensor list.',
      validationPolicy: 'SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Source adoption and validation belong to the owner; this record is not runtime acceptance.',
    };
    const outputs: Record<string, number> = { ...summary };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV61 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
