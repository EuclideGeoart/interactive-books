import type { NumericalResult } from '../../../platform/numerics';
import { DEFAULT_IV09, deriveIV09 } from './iv09';

export const DEFAULT_IV14 = DEFAULT_IV09;

/** IV14 teaches comparison; its manual numerical authority is unchanged IV09. */
export function deriveIV14(state: Record<string, number>): NumericalResult {
  const manual = deriveIV09(state);
  if (manual.status !== 'defined') return manual;
  return {
    ...manual,
    steps: manual.steps.map(step => ({ ...step, explanation: `IV-14 manual calculation, reused unchanged from IV-09. ${step.explanation}` })),
    tensors: manual.tensors.map(t => ({ ...t, provenance: `IV-14 manual record; unchanged IV-09 mathematics. ${t.provenance}` })),
  };
}
