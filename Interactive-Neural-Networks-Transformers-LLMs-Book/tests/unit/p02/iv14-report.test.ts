import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p02/iv14.json';
import { DEFAULT_IV14, deriveIV14 } from '../../../src/parts/p02/model/iv14';
import { compareIV14Report, parseIV14Report, IV14_REPORT_MAX_BYTES, IV14_REPORT_ATOL, IV14_REPORT_RTOL } from '../../../src/parts/p02/model/iv14-report';
import { defined } from '../p01/support';

// Every report below is TEST DATA — NOT FRAMEWORK EXECUTION EVIDENCE.
const synthetic = () => JSON.parse(JSON.stringify(fixture.syntheticReport));
const parse = (value: unknown) => parseIV14Report(JSON.stringify(value), DEFAULT_IV14);

describe('IV-14 synthetic report trust boundary — authored, unexecuted', () => {
  test('exact input-bound synthetic gradients produce 13 explicit residuals without altering the manual record', () => {
    const manual = defined(deriveIV14, DEFAULT_IV14), before = JSON.stringify(manual);
    const report = parse(synthetic()), rows = compareIV14Report(report, manual);
    expect(IV14_REPORT_ATOL).toBe(128 * Number.EPSILON);
    expect(IV14_REPORT_RTOL).toBe(128 * Number.EPSILON);
    expect(report.producer.version).toBe('SYNTHETIC-NOT-EXECUTED');
    expect(rows.map(row => row.name)).toEqual(['prediction', 'loss', 'x[0]', 'x[1]', 'W[0,0]', 'W[0,1]', 'W[1,0]', 'W[1,1]', 'b[0]', 'b[1]', 'v[0]', 'v[1]', 'c']);
    expect(rows.every(row => row.residual === 0 && row.agrees)).toBe(true);
    expect(rows.every(row => row.budget === IV14_REPORT_ATOL + IV14_REPORT_RTOL * Math.max(Math.abs(row.manual), Math.abs(row.imported)))).toBe(true);
    expect(JSON.stringify(manual)).toBe(before);
    const external = synthetic();
    const detached = parse(external);
    external.inputs.x0 = 7; external.gradients.W[0][0] = 999;
    expect(detached.inputs.x0).toBe(2);
    expect(detached.gradients.W[0][0]).toBe(-0.375);
  });
  test('finite false claims remain visible mismatches, never replaced by manual values', () => {
    const data = synthetic(); data.gradients.W[0][1] = 123; data.loss = 2;
    const manual = defined(deriveIV14, DEFAULT_IV14), rows = compareIV14Report(parse(data), manual);
    const mismatch = rows.find(row => row.name === 'W[0,1]')!;
    expect(mismatch.manual).toBe(3 / 16); expect(mismatch.imported).toBe(123);
    expect(mismatch.residual).toBe(123 - 3 / 16); expect(mismatch.agrees).toBe(false);
    expect(rows.find(row => row.name === 'loss')!.agrees).toBe(false);
    expect(manual.outputs.loss).toBe(9 / 128);
  });
  test('exact manual zero rejects every nonzero claim even inside the absolute budget', () => {
    const state = { ...DEFAULT_IV14, y: 5 / 8 }, data = synthetic();
    data.inputs = state; data.loss = 0;
    data.gradients = { x: [0, 0], W: [[0, 0], [0, 0]], b: [0, 0], v: [0, 0], c: 0 };
    data.gradients.c = IV14_REPORT_ATOL / 2;
    let rows = compareIV14Report(parseIV14Report(JSON.stringify(data), state), defined(deriveIV14, state));
    expect(rows.find(row => row.name === 'c')!.agrees).toBe(false);
    data.gradients.c = 4 * IV14_REPORT_ATOL;
    rows = compareIV14Report(parseIV14Report(JSON.stringify(data), state), defined(deriveIV14, state));
    expect(rows.find(row => row.name === 'c')!.agrees).toBe(false);
  });
  test('all twelve current fields bind at parse AND comparison time, including target and inactive paths', () => {
    for (const key of Object.keys(DEFAULT_IV14) as (keyof typeof DEFAULT_IV14)[]) {
      const state = { ...DEFAULT_IV14, [key]: DEFAULT_IV14[key] + 1 / 8 };
      expect(() => parseIV14Report(JSON.stringify(synthetic()), state)).toThrow(/mismatch|stale/i);
      const report = parse(synthetic());
      expect(() => compareIV14Report(report, defined(deriveIV14, state))).toThrow(/stale/i);
      const inherited = Object.assign(Object.create({ [key]: DEFAULT_IV14[key] }), DEFAULT_IV14);
      delete inherited[key];
      expect(() => parseIV14Report(JSON.stringify(synthetic()), inherited)).toThrow();
    }
    expect(() => compareIV14Report(parse(synthetic()), { status: 'unavailable', code: 'INVALID_INPUT', reason: 'synthetic invalid state' })).toThrow();
  });
  test('exact allowed root/nested keys and protocol metadata, no coercion or ignored extras', () => {
    for (const section of ['', 'producer', 'inputs', 'gradients']) {
      const good = synthetic(), target = section ? good[section] : good;
      for (const key of Object.keys(target)) {
        const bad = synthetic(); delete (section ? bad[section] : bad)[key];
        expect(() => parse(bad), `missing ${section}.${key}`).toThrow();
      }
      const bad = synthetic(); (section ? bad[section] : bad).ignored = 0;
      expect(() => parse(bad)).toThrow();
    }
    for (const [key, values] of Object.entries({ schema: ['wrong', null, 1], model: ['IV08', null], dtype: ['float32', 64], backwardPasses: [0, 2, '1', true] })) {
      for (const value of values) { const bad = synthetic(); bad[key] = value; expect(() => parse(bad)).toThrow(); }
    }
    for (const value of ['', '   ', 1, null, [], {}]) { const bad = synthetic(); bad.producer.version = value; expect(() => parse(bad)).toThrow(); }
    const bad = synthetic(); bad.producer.library = 'numpy'; expect(() => parse(bad)).toThrow();
    expect(() => parseIV14Report(JSON.stringify(synthetic()).replace('"schema":', '"__proto__":{},"schema":'), DEFAULT_IV14)).toThrow();
  });
  test('precise dense gradient shapes; all numeric leaves finite real JSON numbers', () => {
    for (const name of ['x', 'b', 'v', 'W', 'c']) {
      for (const value of [null, true, '1', {}, [], [1], [1, 2, 3], [[1, 2]], Array(2)]) {
        const bad = synthetic(); bad.gradients[name] = value; expect(() => parse(bad)).toThrow();
      }
    }
    for (const invalid of [NaN, Infinity, -Infinity, null, true, '0']) {
      for (const key of ['loss', 'prediction']) { const bad = synthetic(); bad[key] = invalid; expect(() => parse(bad)).toThrow(); }
      for (const key of Object.keys(DEFAULT_IV14)) { const bad = synthetic(); bad.inputs[key] = invalid; expect(() => parse(bad)).toThrow(); }
      for (const name of ['x', 'b', 'v']) { const bad = synthetic(); bad.gradients[name][1] = invalid; expect(() => parse(bad)).toThrow(); }
      const bad = synthetic(); bad.gradients.W[1][0] = invalid; expect(() => parse(bad)).toThrow();
      bad.gradients.W[1][0] = 0; bad.gradients.c = invalid; expect(() => parse(bad)).toThrow();
    }
    for (const W of [[[1, 2], [3]], [[1, 2], [3, 4, 5]], [[1, 2], Array(2)], [Array(2), [3, 4]]]) {
      const bad = synthetic(); bad.gradients.W = W; expect(() => parse(bad)).toThrow();
    }
    expect(() => parseIV14Report(JSON.stringify(synthetic()).replace('"loss":0.0703125', '"loss":1e309'), DEFAULT_IV14)).toThrow();
  });
  test('UTF-8 byte cap is inclusive; oversize, multibyte, truncated and non-object files reject', () => {
    expect(IV14_REPORT_MAX_BYTES).toBe(fixture.reportLimitBytes);
    const text = JSON.stringify(synthetic()), padding = IV14_REPORT_MAX_BYTES - new TextEncoder().encode(text).length;
    expect(() => parseIV14Report(text + ' '.repeat(padding), DEFAULT_IV14)).not.toThrow();
    expect(() => parseIV14Report(text + ' '.repeat(padding + 1), DEFAULT_IV14)).toThrow(/64 KiB/);
    const multibyte = synthetic(); multibyte.producer.version = 'é'.repeat(IV14_REPORT_MAX_BYTES / 2);
    expect(() => parse(multibyte)).toThrow(/64 KiB/);
    for (const text of ['', '{', '{"loss":', '[]', 'null', 'true', '1', '"text"']) expect(() => parseIV14Report(text, DEFAULT_IV14)).toThrow();
  });
});

// Predetermined boundary policy: 128 eps, never adjusted from runtime outcomes.
test('nonzero residual boundary uses the fixed mixed budget; either zero sign is exact', () => {
  const manual = defined(deriveIV14, DEFAULT_IV14), initial = synthetic();
  const center = -3 / 8, budget = 128 * Number.EPSILON * (1 + Math.abs(center));
  initial.gradients.c = center + budget / 2;
  let row = compareIV14Report(parse(initial), manual).find(row => row.name === 'c')!;
  expect(row.residual).toBeGreaterThan(0); expect(row.agrees).toBe(true);
  initial.gradients.c = center + 2 * budget;
  row = compareIV14Report(parse(initial), manual).find(row => row.name === 'c')!;
  expect(row.agrees).toBe(false);
  const state = { ...DEFAULT_IV14, y: 5 / 8 }, zero = synthetic();
  zero.inputs = state; zero.loss = 0;
  zero.gradients = { x: [0, -0], W: [[0, 0], [0, 0]], b: [0, 0], v: [0, 0], c: -0 };
  expect(compareIV14Report(parseIV14Report(JSON.stringify(zero), state), defined(deriveIV14, state)).every(row => row.agrees)).toBe(true);
  zero.gradients.c = Number.MIN_VALUE;
  row = compareIV14Report(parseIV14Report(JSON.stringify(zero), state), defined(deriveIV14, state)).find(row => row.name === 'c')!;
  expect(row.budget).toBe(0); expect(row.residual).toBe(Number.MIN_VALUE); expect(row.agrees).toBe(false);
});
