import { unavailable } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import type { TextResult, TextState } from '../../p09/model/text';
import { GENERATION_DEFAULTS, generationRecord } from './generation';

export const DEFAULT_IV47 = GENERATION_DEFAULTS;
export function deriveIV47(state: TextState): TextResult {
  try { return generationRecord(state); }
  catch (error) { return snapshot(unavailable(error)); }
}
