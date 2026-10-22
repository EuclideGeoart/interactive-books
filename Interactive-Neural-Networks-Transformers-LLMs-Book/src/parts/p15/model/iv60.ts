import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { evaluateVariant, variantTrace } from './variants';

export const DEFAULT_IV60 = Object.freeze({
  mode: 2,
  query00: 1, query01: 0, query10: 0, query11: 1,
  memory00: 1, memory01: 0, memory10: 0, memory11: 1, memory20: 1, memory21: 1,
  q: 1, k: 1, v: 1, key0: 1, key1: 1, key2: 1,
});

export function deriveIV60(value: unknown): TextResult {
  try {
    const trace = variantTrace(), evaluated = evaluateVariant(value, trace, 'variant');
    const { state, output, natives, tensors } = evaluated, setup = trace.steps[0].outputs;
    const { queryOrigin, keyValueOrigin, Tq, Tk } = setup;
    const expCalls = natives.filter(leaf => leaf.kind === 'exp').length;
    const summary: Record<string, number> = {
      mode: state.mode, queryOrigin, keyValueOrigin, Tq, Tk, allowedPairs: expCalls,
      outputRows: output.shape[2], outputFeatures: output.shape[3],
      sqrtCalls: natives.filter(leaf => leaf.kind === 'sqrt').length,
      expCalls, nativeElementaryCalls: natives.length, frames: trace.steps.length + 1, tensorCount: tensors.length,
    };
    for (let i = 0; i < Tq; i++) for (let d = 0; d < 2; d++) summary[`output${i}${d}`] = output.values[2 * i + d] as number;
    trace.add('finish', 'Read the saved attention output for every query', 'output[i,d]=saved weighted sum after the last key; output length=Tq',
      'Copy each actual output word and source-graph count after the complete sublayer. Source origin codes are query=0,memory=1. Counts describe this declared computation, not hardware timing, a full architecture or learned capability.',
      { mode: state.mode, Tq, Tk }, summary);
    const texts: Record<string, string | string[]> = {
      ...evaluated.texts,
      graphStages: ['Raw query rows', 'Raw memory rows', 'Selected Q source', 'Selected K/V source', 'Q projection', 'K projection', 'V projection', 'Every finite score', 'Allowed key mask', 'Stable attention probabilities', 'Weighted-value output'],
      graphTensorIds: ['variant_Query', 'variant_Memory', 'variant_QuerySource', 'variant_KeyValueSource', 'variant_Q', 'variant_K', 'variant_V', 'variant_Scores', 'variant_Allowed', 'variant_Probabilities', 'variant_Output'],
      tracePolicy: 'No wrapper frame precedes raw/prefix/all-row mask preflight. The first helper setup frame carries all raw17 fields. The unchanged decoderTrace factory captures finite operands once, checks nonempty unique IDs before operands and the 512 cap after operands, then saves detached frozen six-field frames. Every frame output appears as frameId_key in root outputs, without recomputing arithmetic.',
      summaryPolicy: 'mode, origins, dimensions, allowed-pair/native/frame/tensor counts and output sizes are VALUE. output00,output01 and later row coordinates are unchanged output WORD copies. All frame-output aliases retain their source VALUE or WORD role. Origin codes are query=0,memory=1; native kind codes are sqrt=0,exp=1.',
      validationPolicy: 'SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Public inventory adoption and validation belong to the owner; this record is not runtime acceptance.',
    };
    const outputs: Record<string, number> = { ...summary };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV60 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
