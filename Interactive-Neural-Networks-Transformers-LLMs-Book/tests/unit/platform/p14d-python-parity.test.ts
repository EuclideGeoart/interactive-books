// SOURCE ONLY — every import, subprocess, arithmetic and assertion UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV58, deriveIV58 } from '../../../src/parts/p14/model/iv58';
import type { DefinedTextResult, TextResult } from '../../../src/parts/p09/model/text';
import { ROOT, defined, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
const canonicalPath = resolve(ROOT, 'code/python/p14/iv58.py'), authorityPath = resolve(ROOT, 'oracle/p14/iv58_exact.py');
const defaults: Record<keyof typeof DEFAULT_IV58, number> = { ...DEFAULT_IV58 };
async function verify(state: unknown, record: TextResult) {
  const report = JSON.parse(await python([authorityPath, '--verify', '-'], transport({ state, record })));
  if (record.status === 'defined') {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-58', scope: 'complete-ordered-public-record', frames: 35, tensors: 13, outputs: 99, texts: 36 });
  } else {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-58', scope: 'complete-unavailable-record', code: record.code });
  }
}
async function reject(state: unknown, record: unknown) {
  const query = await launch([authorityPath, '--verify', '-'], transport({ state, record }));
  expect(query.error).toBeUndefined(); expect(query.status).toBe(1); const report = JSON.parse(query.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']); expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-58');
}
async function actuals(state: typeof defaults) {
  // Both COMPLETE producer roots exist before either independent verdict.
  const actual = [deriveIV58(state), JSON.parse(await python([canonicalPath, '-'], transport(state))) as TextResult];
  for (const record of actual) await verify(state, record);
  const [a, b] = actual.map(defined); expect(transport(a)).toBe(transport(b)); return [a, b];
}
describe('IV58 actual TS/canonical full records and independent exact RN admission — SOURCE ONLY, UNRUN', () => {
  for (const patch of [{}, { w: .25 }, { w: .5 }, { w: 0 }, { w: 1 }, { w: -0, tau: -0 }, { w: Number.MIN_VALUE },
    { w: .125 + 3 * 2 ** -55 }, { w: .5 - 2 ** -54 }, { w: .3, tau: 1.2, scoreA00: 1, scoreB11: -0 },
    { tau: 2, scoreA00: 2, scoreA01: 2, scoreA10: 2, scoreA11: 2 }]) it(`whole record ${JSON.stringify(patch)}`, async () => { await actuals({ ...defaults, ...patch }); });
  it('binds negative-zero arithmetic scores and means with positive weights', async () => {
    await actuals({ scoreA00: -0, scoreA01: -0, scoreA10: -0, scoreA11: -0, scoreB00: -0, scoreB01: -0, scoreB10: -0, scoreB11: -0, w: .75, tau: -0 });
  });
  it('binds complete known faults from both producers, including inactive criterion domains', async () => {
    for (const state of [null, [], {}, true, { ...defaults, extra: 0 }, { ...defaults, scoreA00: .5 }, { ...defaults, scoreB11: 3 },
      { ...defaults, w: -1 }, { ...defaults, tau: 3 }, { ...defaults, w: 0, scoreA00: 'inactive is invalid' }, { ...defaults, w: 1, scoreA01: -1 }]) {
      const a = deriveIV58(state), b = JSON.parse(await python([canonicalPath, '-'], transport(state))); expect(a.status).toBe('unavailable'); await verify(state, a); await verify(state, b); expect(a).toEqual(b);
    }
  });
  it('rejects isolated ordered metadata, prose, tensor, operation and alias corruption', async () => {
    for (const record of await actuals(defaults)) {
      const edits: Array<(r: DefinedTextResult) => void> = [
        r => { r.outputs.meanScoreA += .01; }, r => { r.outputs.meanRank = -1; }, r => { r.outputs.annotatorAgreementCategory = 3; },
        r => { r.steps[0].label += ' changed'; }, r => { r.steps[0].equation += ' changed'; }, r => { r.steps[0].explanation += ' changed'; },
        r => { r.steps.pop(); }, r => { r.steps.reverse(); }, r => { r.tensors.pop(); }, r => { r.tensors.reverse(); },
        r => { r.tensors[0].provenance += ' changed'; }, r => { r.tensors[0].precision++; }, r => { r.tensors[2].axes.reverse(); },
        r => { r.tensors[2].values[0] = 0; }, r => { r.tensors[6].values[0] = -1; }, r => { r.tensors[7].values[1] = 0; },
        r => { r.outputs = Object.fromEntries(Object.entries(r.outputs).reverse()); }, r => { r.texts = Object.fromEntries(Object.entries(r.texts).reverse()); },
        r => { r.texts.contextPolicy += ' changed'; }, r => { const s = r.steps[0], key = Object.keys(s.outputs)[0]; s.outputs[key] += 1; },
        r => { const s = r.steps[0], key = Object.keys(s.outputs)[0]; delete r.outputs[`${s.id}_${key}`]; },
      ];
      for (const edit of edits) { const bad = clone(record); expect(transport(bad)).toBe(transport(record)); edit(bad); expect(transport(bad)).not.toBe(transport(record)); await reject(defaults, bad); }
      await reject(defaults, { ...record, extra: 0 }); await reject(defaults, { outputs: record.outputs, status: record.status, steps: record.steps, tensors: record.tensors, texts: record.texts });
    }
  });
  // Owner observed 5181ms for 3 baseline + 2 producers x 10 fields x 4 mutations; allow 12s.
  it('requires signed-zero WORDs for all raw copies, including integer-admitted score copies', async () => {
    const state = { scoreA00: -0, scoreA01: -0, scoreA10: -0, scoreA11: -0, scoreB00: -0, scoreB01: -0, scoreB10: -0, scoreB11: -0, w: -0, tau: -0 };
    for (const record of await actuals(state)) for (const key of Object.keys(state)) {
      const index = Object.keys(state).indexOf(key);
      for (const edit of [(r: DefinedTextResult) => { r.steps[0].inputs[key] = 0; }, (r: DefinedTextResult) => { r.steps[0].outputs[key] = 0; },
        (r: DefinedTextResult) => { r.outputs[`setup_${key}`] = 0; }, (r: DefinedTextResult) => { r.tensors[0].values[index] = 0; }]) {
        const bad = clone(record); edit(bad); expect(transport(bad)).not.toBe(transport(record)); await reject(state, bad);
      }
    }
  },12_000);
  it('keeps decision VALUE equality distinct from promised WORD copies', async () => {
    const state = { ...defaults, w: .5 };
    for (const record of await actuals(state)) {
      const changed = clone(record); changed.outputs.meanRank = -0; changed.outputs.annotatorAgreementCategory = -0;
      changed.tensors.find(t => t.id === 'rubric_Ranks')!.values[0] = -0;
      changed.steps.find(s => s.id === 'rubric_rank_0')!.outputs.rank = -0;
      changed.outputs.rubric_rank_0_rank = -0; await verify(state, changed);
    }
  });
});
