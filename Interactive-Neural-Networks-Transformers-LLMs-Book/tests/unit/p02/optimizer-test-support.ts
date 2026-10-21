import { expect } from 'vitest';
import { defined, recordContract, rejected, rejectMalformedScalars, type Derive } from '../p01/support';

// All editor scalars are required own fields, including inactive strategies.
export function startingFields(derive: Derive, defaults: Record<string, number>, bounds: Record<string, readonly [number, number]>, integers: readonly string[]) {
  rejectMalformedScalars(derive, defaults);
  for (const [key, [low, high]] of Object.entries(bounds)) {
    const inherited = Object.assign(Object.create({ [key]: defaults[key] }), defaults);
    delete inherited[key];
    rejected(derive, inherited);
    rejected(derive, { ...defaults, [key]: Array(2) });
    for (const value of [low, high]) recordContract(defined(derive, { ...defaults, [key]: value }));
    for (const value of [low - 1, high + 1]) rejected(derive, { ...defaults, [key]: value });
    if (integers.includes(key)) rejected(derive, { ...defaults, [key]: low + 0.5 });
  }
  for (const patch of [{ oldM: 1 }, { oldT: 1 }, { velocity: 1 }, { samples: 3 }, { ignored: 0 }]) rejected(derive, { ...defaults, ...patch });
}

// Short, bounded Adam histories include sqrt and non-dyadic division. This
// 64-epsilon abs+relative envelope is fixed in advance, never widened on failure.
export function rounded(actual: number, expected: number) {
  expect(Number.isFinite(actual)).toBe(true);
  if (expected === 0) { expect(actual === 0).toBe(true); return; }
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(64 * Number.EPSILON * (1 + Math.abs(expected)));
}
