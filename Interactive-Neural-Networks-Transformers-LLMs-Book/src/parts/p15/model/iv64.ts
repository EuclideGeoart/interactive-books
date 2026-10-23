import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { evaluateSystems, systemsTrace } from './systems';

export const DEFAULT_IV64 = Object.freeze({ B: 1, L: 2, T: 3, D: 2, M: 4, Hq: 2, Hkv: 1, F: 8, V: 8, weightBits: 16, kvBits: 16 });

export function deriveIV64(value: unknown): TextResult {
  try {
    const trace = systemsTrace(), evaluated = evaluateSystems(value, trace, 'systems');
    const { tensors, texts } = evaluated;
    const summary = { ...evaluated.summary, frames: trace.steps.length + 1, tensorCount: tensors.length };
    trace.add('finish', 'Retain resource counts and real untimed toy correctness separately', 'summary=copied saved analytical counts and toy checksums; frames=helperFrames+1; tensorCount=saved tensors length',
      'All eleven raw fields and the prefix passed before any frame. Analytical integers describe the disclosed hypothetical model. Toy checksum words come from two independent actual one-run previews. No clock, duration, throughput, native elementary function or runtime validation is implied.',
      { oneRowChecksum: evaluated.summary.oneRowChecksum, threeRowChecksum: evaluated.summary.threeRowChecksum, frames: summary.frames, tensorCount: summary.tensorCount }, summary);
    const outputs: Record<string, number> = { ...summary };
    for (const step of trace.steps) for (const [key, entry] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV64 output aliases must be unique.');
      outputs[alias] = entry;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
