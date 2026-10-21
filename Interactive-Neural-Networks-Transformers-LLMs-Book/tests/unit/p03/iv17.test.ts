import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p03/iv17.json';
import { DEFAULT_IV17, deriveIV17 } from '../../../src/parts/p03/model/iv17';
import { byId, contract, defined, detachedTrace, fields, rejected, rounded } from './support';

describe('IV-17 independent vector identities — authored, unexecuted', () => {
  test('four-field defaults and explicit real coordinates', () => {
    expect(DEFAULT_IV17).toEqual(fixture.defaultState);
    expect(Object.keys(DEFAULT_IV17)).toHaveLength(4);
  });
  test.each(fixture.cases)('$id: literal dot, length, distance and cosine authority', example => {
    const state = { ...DEFAULT_IV17, ...example.patch }, result = defined(deriveIV17, state), o = result.outputs;
    contract(result);
    expect(Object.keys(o).slice(0, 4)).toEqual(['dot', 'distance', 'normA', 'normB']);
    expect(byId(result, 'A').values).toEqual([state.a0, state.a1]); expect(byId(result, 'B').values).toEqual([state.b0, state.b1]);
    for (const id of ['A', 'B']) { expect(byId(result, id).shape).toEqual([2]); expect(byId(result, id).axes).toEqual(['D']); }
    expect(o.dot === Number(example.exact.dot)).toBe(true);
    rounded(o.normA, Math.sqrt(Number(example.exact.normASquared)));
    rounded(o.normB, Math.sqrt(Number(example.exact.normBSquared)));
    rounded(o.distance, Math.sqrt(Number(example.exact.distanceSquared)));
    expect(o.cosineAvailable).toBe(Number(example.exact.cosineAvailable));
    const step = result.steps.find(s => s.id === 'cosine')!;
    if ('cosineSquared' in example) rounded(o.cosine, example.cosineSign! * Math.sqrt(Number(example.cosineSquared)));
    else {
      expect(o).not.toHaveProperty('cosine'); expect(step.outputs).not.toHaveProperty('cosine');
      expect(step.outputs.cosineAvailable).toBe(0); expect(step.explanation).toMatch(/unavailable|no cosine/i);
    }
    expect(result.steps.every(s => s.state === undefined)).toBe(true);
  });
  test('positive scaling changes dot/distance while quarter-turn preserves all three scores', () => {
    const original = defined(deriveIV17, DEFAULT_IV17).outputs;
    const scaled = defined(deriveIV17, { ...DEFAULT_IV17, a0: 2 }).outputs;
    expect(scaled.dot).toBe(2); rounded(scaled.cosine, original.cosine); rounded(scaled.distance, Math.sqrt(2));
    const rotated = defined(deriveIV17, { a0: 0, a1: 1, b0: -1, b1: 1 });
    for (const key of ['dot', 'distance', 'normA', 'normB', 'cosine']) rounded(rotated.outputs[key], original[key]);
    expect(byId(rotated, 'A').values).toEqual([0, 1]);
  });
  test('tiny vectors retain direction when raw dot or raw norm products underflow', () => {
    const tiny = 1e-200;
    const result = defined(deriveIV17, { a0: tiny, a1: 0, b0: tiny, b1: tiny });
    expect(result.outputs.dot).toBe(0); expect(result.outputs.normA).toBe(tiny);
    expect(result.outputs.normB).toBeGreaterThan(0); expect(result.outputs.cosineAvailable).toBe(1);
    rounded(result.outputs.distance, tiny); rounded(result.outputs.cosine, 1 / Math.sqrt(2));
    const minimum = Number.MIN_VALUE;
    const subnormal = defined(deriveIV17, { a0: minimum, a1: minimum, b0: minimum, b1: minimum });
    expect(subnormal.outputs.dot).toBe(0); expect(subnormal.outputs.normA).toBe(minimum); expect(subnormal.outputs.normB).toBe(minimum);
    expect(subnormal.outputs.distance).toBe(0); rounded(subnormal.outputs.cosine, 1);
    const inputs = subnormal.steps.find(s => s.id === 'cosine')!.inputs;
    expect(inputs.scaleA).toBe(minimum); expect(inputs.scaledA0).toBe(1); expect(inputs.scaledA1).toBe(1);
    rounded(inputs.unitA0, 1 / Math.sqrt(2)); rounded(inputs.unitA1, 1 / Math.sqrt(2));
    expect(subnormal.steps.find(s => s.id === 'cosine')!.explanation).toMatch(/without clipping/);
    const signed = defined(deriveIV17, { a0: minimum, a1: 0, b0: -minimum, b1: 0 });
    expect(signed.outputs.cosine).toBe(-1);
  });
  test('own fields and all finite bounds; no state or trace mutation', () => {
    fields(deriveIV17, DEFAULT_IV17, { a0: [-4, 4], a1: [-4, 4], b0: [-4, 4], b1: [-4, 4] });
    for (const patch of fixture.badPatches) rejected(deriveIV17, { ...DEFAULT_IV17, ...patch });
    contract(defined(deriveIV17, { a0: -4, a1: 4, b0: 4, b1: -4 }));
    detachedTrace(deriveIV17, DEFAULT_IV17, { a0: 0, a1: 0, b0: -4 });
  });
});
