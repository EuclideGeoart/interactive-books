import { snapshot } from '../../../platform/trace';
import type { TextResult } from '../../p09/model/text';
import { CapstoneFault, capstoneTrace, evaluateCapstone } from './capstone';

export const DEFAULT_IV66 = Object.freeze({
  text: 'ab', merges: 1, outputs: 2, positionScale: 0.5,
  q1: 1, k1: 1, v1: 1, o1: 0.5, f1: 0.5,
  q2: 1, k2: 1, v2: 1, o2: 0.25, f2: 0.25,
  biasA: 0, biasB: 0, biasAB: 0, biasABAB: 0, biasEOS: 0,
});

export function deriveIV66(value: unknown): TextResult {
  try {
    const trace = capstoneTrace(), evaluated = evaluateCapstone(value, trace, 'capstone');
    const outputs: Record<string, number> = { ...evaluated.summary };
    for (const step of trace.steps) for (const [key, word] of Object.entries(step.outputs)) {
      const alias = `${step.id}_${key}`;
      if (Object.hasOwn(outputs, alias)) throw new Error('IV66 output aliases must be unique.');
      outputs[alias] = word;
    }
    return snapshot({ status: 'defined', outputs, steps: trace.steps, tensors: evaluated.tensors, texts: evaluated.texts });
  } catch (error) {
    if (error instanceof CapstoneFault && Object.getPrototypeOf(error) === CapstoneFault.prototype) {
      const code = Object.getOwnPropertyDescriptor(error, 'code'), message = Object.getOwnPropertyDescriptor(error, 'message');
      if (code && Object.hasOwn(code, 'value') && ['INVALID_INPUT', 'NONFINITE', 'UNSUPPORTED_SIZE', 'UNAVAILABLE'].includes(code.value) && message && Object.hasOwn(message, 'value') && typeof message.value === 'string' && message.value.length > 0)
        return snapshot({ status: 'unavailable', code: code.value, reason: message.value });
    }
    throw error;
  }
}
