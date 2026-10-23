import { NumericalFault } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { reliabilityState, reliabilityTrace, evaluateReliability } from './evaluation';

export const DEFAULT_IV65 = Object.freeze({ p0: 0.75, p1: 0.25, p2: 0.75, p3: 0.25, p4: 0.5, p5: 0.5, tau: 0.5, m: 0, blend: 0 });

export function deriveIV65(value: unknown): TextResult {
  try {
    const raw = reliabilityState(value), trace = reliabilityTrace();
    trace.add('setup', 'Set up six disclosed rubric forecasts', 'raw=[p0,p1,p2,p3,p4,p5,tau,m,blend]; items=6; bins=2',
      'Capture the complete validated state before scoring. These are hand-set forecasts about fixed arithmetic candidates, not generated answers, measured model behavior or a random test sample.',
      { ...raw }, { ...raw, itemCount: 6, rawInputCount: 9, binCount: 2 });
    const evaluated = evaluateReliability(raw, trace, 'reliability'), tensors = evaluated.tensors;
    const summary: Record<string, number> = {};
    for (const key of ['fullAccuracy', 'fullBrier', 'cleanAccuracy', 'cleanBrier']) {
      if (Object.hasOwn(evaluated.summary, key)) summary[key] = evaluated.summary[key];
    }
    for (const [key, word] of Object.entries(evaluated.summary)) if (!Object.hasOwn(summary, key)) summary[key] = word;
    summary.frames = trace.steps.length + 1; summary.tensorCount = tensors.length;
    trace.add('finish', 'Report the whole saved evaluation and its evidence limits', 'copy defined cohort summaries and descriptive deletion endpoints; omit unavailable metrics',
      'Copy the same complete saved result independently of the selected cursor. Missing clean evidence, empty bins and zero-denominator rates retain their saved reasons. Source frame/tensor counts are not hardware measurements or runtime acceptance.',
      { ...evaluated.summary }, { ...summary });
    const texts: Record<string, string | string[]> = {
      ...evaluated.texts,
      summaryFields: Object.keys(summary),
      graphStages: ['Validated raw forecasts', 'Disclosed exposure blend or word copy', 'Saved row decisions and squared errors', 'Full cohort fresh scoring', 'Clean cohort fresh scoring', 'Fixed two-bin calibration', 'Fresh deletion sensitivity'],
      graphTensorIds: tensors.map(record => record.id),
      tracePolicy: 'reliabilityTrace is exactly the unchanged decoderTrace alias. Each actual frame captures finite operands and outputs once, snapshots detached plain data and enforces unique nonempty IDs and the512 cap. Root aliases frameId_key copy every saved frame output in frame/key order; they never recompute a metric. No StepRecord.state or invented unexecuted arithmetic is added.',
      rolePolicy: 'All float arithmetic operands/results/partials/copies, probability/tau/blend raw cells, labelOperand and bin boundaries are WORD. Raw/state/setup m and all item/bin/omission IDs, rubric labels, flags, counts, endpoint IDs, frames and tensorCount are VALUE. All int32 tensor cells are VALUE; Raw m alone is VALUE inside a float64 tensor. Every other float64 cell is WORD. Aliases inherit their source role; exact literal metadata and key order are binding.',
      validationPolicy: 'SOURCE IMPLEMENTATION ONLY. Every import, test, oracle, canonical parity, syntax/type/build, browser, accessibility and offline check is UNRUN under the human FluxGeo hold. Owner source adoption is separate from runtime validation and acceptance. No V3, native witness, timing or reliability certification is claimed.',
    };
    const outputs: Record<string, number> = { ...summary };
    for (const step of trace.steps) for (const [key, word] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV65 output aliases must be unique.');
      outputs[alias] = word;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors, texts });
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot({ status: 'unavailable', code: error.code, reason: error.message });
    throw error;
  }
}
