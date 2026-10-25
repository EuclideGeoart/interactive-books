// SOURCE ONLY — imports, producer/native calls, processes and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV61, deriveIV61 } from '../../../src/parts/p15/model/iv61';
import type { DefinedTextResult, TextResult } from '../../../src/parts/p09/model/text';
import { ROOT, defined, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
const canonical = resolve(ROOT, 'code/python/p15/iv61.py');
const authority = resolve(ROOT, 'oracle/p15/iv61_exact.py');
async function admit(state: unknown, record: TextResult) {
  const report = JSON.parse(await python([authority, '--verify', '-'], transport({ state, record })));
  if (record.status === 'defined') {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-61', scope: 'complete-ordered-public-record',
      frames: record.steps.length, tensors: record.tensors.length,
      outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  } else {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-61', scope: 'complete-unavailable-record', code: record.code });
  }
}
async function reject(state: unknown, record: unknown) {
  const result = await launch([authority, '--verify', '-'], transport({ state, record }));
  expect(result.error).toBeUndefined(); expect(result.status).toBe(1);
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-61');
}
async function actuals(state: unknown) {
  // Save BOTH actual roots before their separate whole-record/native admission.
  const ts = deriveIV61(state), py = JSON.parse(await python([canonical, '-'], transport(state))) as TextResult;
  for (const record of [ts, py]) await admit(state, record);
  return [ts, py]; // Each backend retains its OWN admitted elementary leaves.
}

describe('IV61 actual complete roots with own native leaves — SOURCE ONLY, UNRUN', () => {
  const configurations = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 1], [4, 2], [4, 4]];
  const patches: Array<Record<string, number>> = [
    ...configurations.flatMap(([Hq, Hkv]) => [2, 4, 8].map(elementBytes => ({ Hq, Hkv, elementBytes }))),
    ...configurations.map(([Hq, Hkv]) => ({ Hq, Hkv, key1: 0 })),
    { q0: 0 }, { q1: 0 }, { k0: 0 }, { v0: 0 },
    { q0: -0, q1: -0, q2: -0, q3: -0, k0: -0, k1: -0, k2: -0, k3: -0, v0: -0, v1: -0, v2: -0, v3: -0 },
    { q2: -0 }, { Hq: 1, Hkv: 1, q3: -.25, k3: -.5, v3: -.75 },
    { Hq: 4, Hkv: 4, q0: -1, q1: 1, q2: -1, q3: 1, k0: 1, k1: -1, k2: 1, k3: -1, v0: -1, v1: 1, v2: -1, v3: 1 },
  ];
  for (const [index, patch] of patches.entries()) it(`admits both actual whole head/group/byte/operand case ${index} roots before assertions`, async () => {
    for (const record of (await actuals({ ...DEFAULT_IV61, ...patch })).map(defined)) {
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
  it('admits complete faults for invalid head configurations, inactive fields and empty causal rows', async () => {
    for (const state of [null, [], {}, true, { ...DEFAULT_IV61, extra: 0 },
      { ...DEFAULT_IV61, Hq: 4, Hkv: 3 }, { ...DEFAULT_IV61, Hq: 3, Hkv: 2 },
      { ...DEFAULT_IV61, Hq: 1, Hkv: 1, q3: 2 }, { ...DEFAULT_IV61, Hq: 1, Hkv: 1, v3: false },
      { ...DEFAULT_IV61, elementBytes: 3 }, { ...DEFAULT_IV61, key0: 0, key1: 1 },
      { ...DEFAULT_IV61, q0: 0, k0: 0, v0: 0, key0: 0, key1: 0 }]) {
      const records = await actuals(state);
      for (const record of records) expect(record.status).toBe('unavailable');
      expect(records[0]).toEqual(records[1]);
    }
  });
  it('binds structural floating +0 as WORD while integer decisions use VALUE', async () => {
    for (const record of (await actuals(DEFAULT_IV61)).map(defined)) {
      for (const suffix of ['X', 'WQBank', 'Terms', 'Probabilities']) {
        const changed = clone(record), t = changed.tensors.find(t => t.id === 'grouped_' + suffix)!;
        expect(Object.is(t.values[1], 0)).toBe(true); t.values[1] = -0;
        await reject(DEFAULT_IV61, changed);
      }
      const valueZero = clone(record), mask = valueZero.tensors.find(t => t.id === 'grouped_Allowed')!;
      expect(mask.dtype).toBe('int32'); expect(mask.values[1]).toBe(0); mask.values[1] = -0;
      await admit(DEFAULT_IV61, valueZero);
    }
  });
  it('rejects changed public fields only after each original complete root is independently admitted', async () => {
    for (const record of (await actuals(DEFAULT_IV61)).map(defined)) {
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
        expect(transport(changed)).not.toBe(transport(record)); await reject(DEFAULT_IV61, changed);
      }
      await reject(DEFAULT_IV61, { ...record, extra: 0 });
      await reject(DEFAULT_IV61, { outputs: record.outputs, status: record.status, steps: record.steps, tensors: record.tensors, texts: record.texts });
    }
  });
});
