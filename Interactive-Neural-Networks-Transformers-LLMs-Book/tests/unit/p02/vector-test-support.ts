import { expect } from 'vitest';
import { traceFrom } from '../../../src/platform/trace';
import { byId, defined, exact, recordContract, rejected, rejectMalformedScalars, type Derive } from '../p01/support';

export function exactArray(result: ReturnType<typeof defined>, id: string, expected: readonly string[]) {
  const values = byId(result, id).values;
  expect(values).toHaveLength(expected.length);
  expected.forEach((value, index) => exact(values[index], value));
}

export function fixedFields(derive: Derive, defaults: Record<string, number>, selector?: string) {
  rejectMalformedScalars(derive, defaults);
  for (const key of Object.keys(defaults)) {
    const inherited = Object.assign(Object.create({ [key]: defaults[key] }), defaults);
    delete inherited[key];
    rejected(derive, inherited);
    rejected(derive, { ...defaults, [key]: Array(2) });
    for (const value of key === selector ? [0, 1] : [-20, 20]) {
      recordContract(defined(derive, { ...defaults, [key]: value }));
    }
    if (key !== selector) for (const value of [-20.001, 20.001]) rejected(derive, { ...defaults, [key]: value });
  }
  // Fixed axes cannot silently accept a dimension override or matrix replacement.
  for (const patch of [{ width: 3 }, { samples: 3 }, { W: [[1, 2], [3, 4]] }, { x2: 0 }]) {
    rejected(derive, { ...defaults, ...patch });
  }
}

export function detachedTrace(derive: Derive, defaults: Record<string, number>, patch: Record<string, number>) {
  const state = Object.freeze({ ...defaults });
  const original = defined(derive, state);
  const saved = traceFrom(original);
  const before = JSON.stringify(saved);
  defined(derive, { ...state, ...patch });
  expect(derive(state)).toEqual(original);
  expect(state).toEqual(defaults);
  if (saved.status !== 'defined') throw new Error('Defined trace became unavailable.');
  expect(Object.isFrozen(saved.steps[0].outputs)).toBe(true);
  expect(Object.isFrozen(saved.tensors[0].values)).toBe(true);
  original.outputs[Object.keys(original.outputs)[0]] = 999;
  original.steps[0].outputs[Object.keys(original.steps[0].outputs)[0]] = 999;
  original.tensors[0].values[0] = 999;
  expect(JSON.stringify(saved)).toBe(before);
  expect(derive(state)).not.toEqual(original);
}
