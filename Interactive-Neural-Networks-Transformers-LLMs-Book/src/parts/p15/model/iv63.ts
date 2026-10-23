import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { evaluateQuantization, quantizationTrace } from './quantization';

export const DEFAULT_IV63 = Object.freeze({
  bits: 2, mode: 0, clip: 2,
  w00: -1, w01: 0.25, w10: 0, w11: 0.5, w20: 2, w21: 0.75,
  x0: 1, x1: 2, x2: -1,
});

export function deriveIV63(value: unknown): TextResult {
  try {
    const trace = quantizationTrace(), evaluated = evaluateQuantization(value, trace, 'quantization');
    const { state, tensors } = evaluated, { Q: codeMax, groups } = trace.steps[0].outputs;
    const counts = tensors.find(record => record.id === 'quantization_Counts')!.values as number[];
    const summary = {
      bits: state.bits, mode: state.mode, inputFeatures: 3, outputFeatures: 2, groups, codeMax,
      clipped: counts[0], saturated: counts[1], lowEndpoint: counts[2], highEndpoint: counts[3], zeroPointCode: counts[4],
      expCalls: 0, sqrtCalls: 0, nativeElementaryCalls: 0, frames: trace.steps.length + 1, tensorCount: tensors.length,
    };
    trace.add('finish', 'Save the actual quantizer source graph counts', 'output=quantization_reconstructed_Y; counts=quantization_Counts; nativeElementaryCalls=0',
      'Copy the saved whole-tensor decisions and source graph sizes after all three actual affine paths and all six direct error reductions. Source counts do not measure hardware speed, storage or model quality.',
      { bits: state.bits, mode: state.mode, groups, codeMax }, summary);
    const texts: Record<string, string | string[]> = {
      ...evaluated.texts,
      tracePolicy: 'Exact unchanged decoderTrace alias. Empty/duplicate IDs fail before finite operands; the 512-frame cap follows operand capture. Frames are detached finite six-field snapshots. Full raw/domain/prefix preflight precedes the first frame; a positive-span zero-scale fault retains only the actual collector prefix. Every saved frame output is copied to root outputs as frameId_key.',
      summaryPolicy: 'All sixteen primary summary fields and their finish aliases use VALUE choices, dimensions, decisions or source counts. Raw tensor fields0,1 use VALUE and fields2..11 WORD. Other floating operands/results/copies use WORD including -0; explicitly structural integers use VALUE. Helper output is the very same saved reconstructed_Y TensorRecord in its tensors list. No natives field or empty-native tensor.',
      validationPolicy: 'SOURCE IMPLEMENTATION ONLY. All checks UNRUN under the human FluxGeo hold: imports, numerical references/oracles, fixture generation, tests, typecheck, build, browser, accessibility, offline and performance. Source inventory requires owner adoption; runtime validation and chapter acceptance remain pending.',
    };
    const outputs: Record<string, number> = { ...summary };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV63 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
