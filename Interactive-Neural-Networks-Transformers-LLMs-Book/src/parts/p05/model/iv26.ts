import type { NumericalResult } from '../../../platform/numerics';
import { ATTENTION_DEFAULTS } from './attention';
import { deriveIV25 } from './iv25';

export const DEFAULT_IV26 = Object.freeze({ ...ATTENTION_DEFAULTS, mode: 0 });

export function deriveIV26(state: Record<string, number>): NumericalResult {
  return deriveIV25(state);
}
