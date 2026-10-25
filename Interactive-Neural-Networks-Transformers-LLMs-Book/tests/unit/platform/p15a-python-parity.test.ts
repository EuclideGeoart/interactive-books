// SOURCE ONLY — imports, subprocesses, numerical calculations and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV59, deriveIV59 } from '../../../src/parts/p15/model/iv59';
import type { DefinedTextResult, TextResult } from '../../../src/parts/p09/model/text';
import { ROOT, defined, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';

const canonicalPath = resolve(ROOT, 'code/python/p15/iv59.py');
const authorityPath = resolve(ROOT, 'oracle/p15/iv59_exact.py');
async function verify(state: unknown, record: TextResult) {
  const report = JSON.parse(await python([authorityPath, '--verify', '-'], transport({ state, record })));
  if (record.status === 'defined') {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-59', scope: 'complete-ordered-public-record',
      frames: record.steps.length, tensors: record.tensors.length,
      outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length });
  } else {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-59', scope: 'complete-unavailable-record', code: record.code });
  }
}
async function reject(state: unknown, record: unknown) {
  const query = await launch([authorityPath, '--verify', '-'], transport({ state, record }));
  expect(query.error).toBeUndefined(); expect(query.status).toBe(1);
  const report = JSON.parse(query.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-59');
}
async function actuals(state: Record<string, number>) {
  // Capture BOTH complete actual producer roots before independent admission.
  const records = [deriveIV59(state), JSON.parse(await python([canonicalPath, '-'], transport(state))) as TextResult];
  for (const record of records) await verify(state, record);
  // Different admitted sqrt/exp words need not yield identical whole records.
  return records.map(defined);
}

describe('IV59 actual TS/Python roots independently admitted with own native leaves — SOURCE ONLY, UNRUN', () => {
  for (const [index, patch] of [
    {}, { token1: 98 }, { token0: 98, token1: 512 }, { token0: 512, token1: 512, positionScale: 0 },
    { o1: 0, f1: 0, o2: 0, f2: 0 }, { positionScale: -0, q1: -0, f2: -0, biasEOS: -0 },
    { q1: -.75, k1: .25, v1: -1, o1: .75, f1: -.5, q2: .5, k2: -1, v2: .25, o2: -.75, f2: 1, biasEOS: 2 },
  ].entries()) it(`admits complete actual case ${index} before comparing any views`, async () => {
    for (const r of await actuals({ ...DEFAULT_IV59, ...patch })) {
      expect(Object.keys(r)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
      expect(r.steps.length).toBeLessThanOrEqual(512);
      expect(new Set(r.steps.map(s => s.id)).size).toBe(r.steps.length);
      expect(new Set(r.tensors.map(t => t.id)).size).toBe(r.tensors.length);
      for (const t of r.tensors) {
        expect(t.values.length).toBe(t.shape.reduce((a, b) => a * b, 1));
        expect(t.axes.length).toBe(t.shape.length); expect(new Set(t.axes).size).toBe(t.axes.length);
      }
    }
  });
  it('admits complete known faults from both producers without zero-gain bypasses', async () => {
    for (const state of [null, [], {}, true, { ...DEFAULT_IV59, extra: 0 },
      { ...DEFAULT_IV59, token0: 256 }, { ...DEFAULT_IV59, token1: 97.5 },
      { ...DEFAULT_IV59, positionScale: 2 }, { ...DEFAULT_IV59, q1: 2 },
      { ...DEFAULT_IV59, o1: 0, f1: 0, o2: 0, f2: 0, q1: 'inactive is invalid' }]) {
      const a = deriveIV59(state), b = JSON.parse(await python([canonicalPath, '-'], transport(state))) as TextResult;
      expect(a.status).toBe('unavailable'); expect(b.status).toBe('unavailable');
      await verify(state, a); await verify(state, b); expect(a).toEqual(b);
    }
  });
  it('rejects isolated whole-record arithmetic, copy, order, metadata and prose corruption', async () => {
    for (const record of await actuals({ ...DEFAULT_IV59 })) {
      const edits: Array<(r: DefinedTextResult) => void> = [
        r => { const key = Object.keys(r.outputs)[0]; r.outputs[key] += .125; },
        r => { r.steps[0].inputs.q1 = .5; },
        r => { r.steps[0].label += ' altered'; }, r => { r.steps[0].equation += ' altered'; },
        r => { r.steps[0].explanation += ' altered'; }, r => { r.steps.pop(); }, r => { r.steps.reverse(); },
        r => { r.tensors.pop(); }, r => { r.tensors.reverse(); },
        r => { r.tensors[0].provenance += ' altered'; }, r => { r.tensors[0].precision++; },
        r => { r.outputs = Object.fromEntries(Object.entries(r.outputs).reverse()); },
        r => { r.texts = Object.fromEntries(Object.entries(r.texts).reverse()); },
        r => { const key = Object.keys(r.texts).find(k => typeof r.texts[k] === 'string')!; r.texts[key] = String(r.texts[key]) + ' altered'; },
        r => { const s = r.steps[0], key = Object.keys(s.outputs)[0]; delete r.outputs[`${s.id}_${key}`]; },
      ];
      for (const edit of edits) {
        const bad = clone(record); expect(transport(bad)).toBe(transport(record));
        edit(bad); expect(transport(bad)).not.toBe(transport(record)); await reject(DEFAULT_IV59, bad);
      }
      await reject(DEFAULT_IV59, { ...record, extra: 0 });
      await reject(DEFAULT_IV59, { outputs: record.outputs, status: record.status, steps: record.steps, tensors: record.tensors, texts: record.texts });
    }
  });
});
