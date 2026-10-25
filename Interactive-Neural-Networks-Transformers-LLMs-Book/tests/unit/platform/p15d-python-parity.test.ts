// SOURCE ONLY — producer imports/native work/processes/checks/assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV62, deriveIV62 } from '../../../src/parts/p15/model/iv62';
import type { DefinedTextResult, TextResult } from '../../../src/parts/p09/model/text';
import { ROOT, defined, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
const canonical = resolve(ROOT, 'code/python/p15/iv62.py');
const authority = resolve(ROOT, 'oracle/p15/iv62_exact.py');
async function admit(state: unknown, record: TextResult) {
  const report = JSON.parse(await python([authority, '--verify', '-'], transport({ state, record })));
  if (record.status === 'defined') {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-62', scope: 'complete-ordered-public-record',
      frames: record.steps.length, tensors: record.tensors.length,
      outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  } else {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-62', scope: 'complete-unavailable-record', code: record.code });
  }
}
async function reject(state: unknown, record: unknown) {
  const result = await launch([authority, '--verify', '-'], transport({ state, record }));
  expect(result.error).toBeUndefined(); expect(result.status).toBe(1);
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-62');
}
async function actuals(state: unknown) {
  const ts = deriveIV62(state), py = JSON.parse(await python([canonical, '-'], transport(state))) as TextResult;
  for (const record of [ts, py]) await admit(state, record);
  return [ts, py]; // Each actual backend's OWN native outputs receive complete admission first.
}

describe('IV62 complete own-native roots, variable real expert calls — SOURCE ONLY, UNRUN', () => {
  const cases: Array<Record<string, number>> = [
    ...[1, 2].flatMap(topK => [0, 1, 2, 3].map(capacity => ({ topK, capacity }))),
    { r2: -1 }, { r2: -1, capacity: 1 }, { r2: -1, capacity: 3 },
    { e0: 0 }, { e1: -1 }, { e2: -1, r2: -1 },
    { x00: -2, x01: 2, x10: 2, x11: -2, x20: -2, x21: -2 },
    { r0: 0, r1: 0, r2: 0, b0: 0, b1: 0, b2: 0 },
    { topK: 1, x00: 0, x01: 0, x10: 0, x11: 0, x20: 0, x21: 0,
      r0: 0, r1: 0, r2: 0, b0: 0, b1: Number.MIN_VALUE, b2: -1 },
    { x00: -0, x01: -0, x10: -0, x11: -0, x20: -0, x21: -0,
      r0: -0, r1: -0, r2: -0, b0: -0, b1: -0, b2: -0, e0: -0, e1: -0, e2: -0 },
    { capacity: -0, e0: -0, e1: -0, e2: -0 },
  ];
  for (const [index, patch] of cases.entries()) it(`admits both actual full routing/MLP/capacity case ${index} records before projections`, async () => {
    for (const record of (await actuals({ ...DEFAULT_IV62, ...patch })).map(defined)) {
      expect(Object.keys(record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
      expect(record.steps.length).toBeGreaterThan(0); expect(record.steps.length).toBeLessThanOrEqual(512);
      expect(new Set(record.steps.map(frame => frame.id)).size).toBe(record.steps.length);
      expect(new Set(record.tensors.map(t => t.id)).size).toBe(record.tensors.length);
      for (const t of record.tensors) {
        expect(t.shape.length).toBeGreaterThanOrEqual(1); expect(t.shape.length).toBeLessThanOrEqual(4);
        expect(t.shape.every(d => Number.isInteger(d) && d > 0)).toBe(true);
        expect(t.shape.reduce((a, b) => a * b, 1)).toBe(t.values.length);
        expect(t.axes.length).toBe(t.shape.length); expect(new Set(t.axes).size).toBe(t.axes.length);
      }
    }
  });
  it('admits complete invalid records even when the offending expert is not selected or capacity is zero', async () => {
    for (const state of [null, [], {}, true, { ...DEFAULT_IV62, extra: 0 }, { ...DEFAULT_IV62, topK: 3 },
      { ...DEFAULT_IV62, topK: 1.5 }, { ...DEFAULT_IV62, capacity: -.5 }, { ...DEFAULT_IV62, capacity: 4 },
      { ...DEFAULT_IV62, topK: 1, e2: 2 }, { ...DEFAULT_IV62, capacity: 0, x21: 3 },
      { ...DEFAULT_IV62, capacity: 0, e2: false }, { ...DEFAULT_IV62, b2: -3 }, { ...DEFAULT_IV62, r0: '1' }]) {
      const records = await actuals(state); for (const record of records) expect(record.status).toBe('unavailable');
      expect(records[0]).toEqual(records[1]);
    }
  });
  it('mutates the actual saved whole record only after baseline admission, with guaranteed distinct replacements', async () => {
    for (const record of (await actuals(DEFAULT_IV62)).map(defined)) {
      const edits: Array<(copy: DefinedTextResult) => void> = [
        r => { const key = Object.keys(r.outputs)[0]; r.outputs[key] = r.outputs[key] === 0 ? 1 : 0; },
        r => { r.steps[0].label += ' changed'; }, r => { r.steps[0].equation += ' changed'; },
        r => { r.steps[0].explanation += ' changed'; }, r => { r.steps.shift(); }, r => { r.steps.reverse(); },
        r => { r.tensors.pop(); }, r => { r.tensors.reverse(); }, r => { r.tensors[0].provenance += ' changed'; },
        r => { r.tensors[0].precision++; },
        r => { const t = r.tensors[0]; t.values[0] = typeof t.values[0] === 'boolean' ? !t.values[0] : t.values[0] === 0 ? 1 : 0; },
        r => { r.outputs = Object.fromEntries(Object.entries(r.outputs).reverse()); },
        r => { r.texts = Object.fromEntries(Object.entries(r.texts).reverse()); },
        r => { const key = Object.keys(r.texts)[0]; delete r.texts[key]; },
      ];
      for (const edit of edits) {
        const changed = clone(record); expect(transport(changed)).toBe(transport(record)); edit(changed);
        expect(transport(changed)).not.toBe(transport(record)); await reject(DEFAULT_IV62, changed);
      }
      await reject(DEFAULT_IV62, { ...record, extra: 0 });
      await reject(DEFAULT_IV62, { outputs: record.outputs, status: record.status, steps: record.steps, tensors: record.tensors, texts: record.texts });
    }
  });
});
