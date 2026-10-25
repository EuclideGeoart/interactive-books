// SOURCE ONLY — imports, producer/native calls, processes and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV60, deriveIV60 } from '../../../src/parts/p15/model/iv60';
import type { DefinedTextResult, TextResult } from '../../../src/parts/p09/model/text';
import { ROOT, defined, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
const canonical = resolve(ROOT, 'code/python/p15/iv60.py');
const authority = resolve(ROOT, 'oracle/p15/iv60_exact.py');
async function admit(state: unknown, record: TextResult) {
  const report = JSON.parse(await python([authority, '--verify', '-'], transport({ state, record })));
  if (record.status === 'defined') {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-60', scope: 'complete-ordered-public-record',
      frames: record.steps.length, tensors: record.tensors.length,
      outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  } else {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-60', scope: 'complete-unavailable-record', code: record.code });
  }
}
async function reject(state: unknown, record: unknown) {
  const result = await launch([authority, '--verify', '-'], transport({ state, record }));
  expect(result.error).toBeUndefined(); expect(result.status).toBe(1);
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-60');
}
async function actuals(state: unknown) {
  // Save BOTH actual roots before their separate whole-record/native admission.
  const ts = deriveIV60(state), py = JSON.parse(await python([canonical, '-'], transport(state))) as TextResult;
  for (const record of [ts, py]) await admit(state, record);
  return [ts, py]; // Each backend retains its OWN admitted elementary leaves.
}

describe('IV60 actual complete roots with own native leaves — SOURCE ONLY, UNRUN', () => {
  const patches = [
    { mode: 0 }, { mode: 1 }, { mode: 2 },
    { mode: 0, key0: 0, key1: 0, key2: 1 }, { mode: 2, key0: 0, key1: 0, key2: 1 },
    { mode: 0, key1: 0 }, { mode: 1, key1: 0 }, { mode: 2, key1: 0 },
    { mode: 2, memory20: 2 }, { mode: 1, query10: 1 },
    { mode: 2, q: 0 }, { mode: 2, k: 0 }, { mode: 2, v: 0 },
    { mode: 2, q: -0, k: -0, v: -0, query00: -0, memory21: -0 },
    { mode: 0, q: -1, k: 1, v: -1, memory00: -4, memory01: 4, memory10: 4, memory11: -4, memory20: 4, memory21: 4 },
  ];
  for (const [index, patch] of patches.entries()) it(`admits whole actual mode/padding/operand case ${index} before assertions`, async () => {
    for (const record of (await actuals({ ...DEFAULT_IV60, ...patch })).map(defined)) {
      expect(Object.keys(record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
      expect(record.steps.length).toBeGreaterThan(0); expect(record.steps.length).toBeLessThanOrEqual(512);
      expect(new Set(record.steps.map(step => step.id)).size).toBe(record.steps.length);
      expect(new Set(record.tensors.map(tensor => tensor.id)).size).toBe(record.tensors.length);
      for (const tensor of record.tensors) {
        expect(tensor.shape.length).toBeGreaterThanOrEqual(1); expect(tensor.shape.length).toBeLessThanOrEqual(4);
        expect(tensor.values.length).toBe(tensor.shape.reduce((a, b) => a * b, 1));
        expect(tensor.axes.length).toBe(tensor.shape.length); expect(new Set(tensor.axes).size).toBe(tensor.axes.length);
      }
    }
  });
  it('admits complete semantic faults including inactive inputs and causal empty rows', async () => {
    for (const state of [null, [], {}, true, { ...DEFAULT_IV60, extra: 0 },
      { ...DEFAULT_IV60, mode: 3 }, { ...DEFAULT_IV60, mode: 0, query00: 5 },
      { ...DEFAULT_IV60, mode: 1, memory21: false }, { ...DEFAULT_IV60, mode: 1, key2: 2 },
      { ...DEFAULT_IV60, mode: 1, key0: 0, key1: 1, key2: 1 },
      { ...DEFAULT_IV60, mode: 2, q: 0, k: 0, v: 0, key0: 0, key1: 0, key2: 0 }]) {
      const records = await actuals(state);
      for (const record of records) expect(record.status).toBe('unavailable');
      expect(records[0]).toEqual(records[1]);
    }
  });
  it('rejects changed public fields only after each original whole root is admitted', async () => {
    for (const record of (await actuals(DEFAULT_IV60)).map(defined)) {
      const edits: Array<(copy: DefinedTextResult) => void> = [
        r => { const key = Object.keys(r.outputs)[0]; r.outputs[key] = r.outputs[key] !== 0 ? 0 : 1; },
        r => { r.steps[0].label += ' altered'; }, r => { r.steps[0].equation += ' altered'; },
        r => { r.steps[0].explanation += ' altered'; }, r => { r.steps.shift(); }, r => { r.steps.reverse(); },
        r => { r.tensors.pop(); }, r => { r.tensors.reverse(); },
        r => { r.tensors[0].provenance += ' altered'; }, r => { r.tensors[0].precision++; },
        r => { const t = r.tensors[0]; t.values[0] = typeof t.values[0] === 'boolean' ? !t.values[0] : t.values[0] !== 0 ? 0 : 1; },
        r => { r.outputs = Object.fromEntries(Object.entries(r.outputs).reverse()); },
        r => { r.texts = Object.fromEntries(Object.entries(r.texts).reverse()); },
        r => { const key = Object.keys(r.texts)[0]; delete r.texts[key]; },
      ];
      for (const edit of edits) {
        const changed = clone(record); expect(transport(changed)).toBe(transport(record)); edit(changed);
        expect(transport(changed)).not.toBe(transport(record)); await reject(DEFAULT_IV60, changed);
      }
      await reject(DEFAULT_IV60, { ...record, extra: 0 });
      await reject(DEFAULT_IV60, { outputs: record.outputs, status: record.status, steps: record.steps, tensors: record.tensors, texts: record.texts });
    }
  });
});
