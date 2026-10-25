// Contract-FIRST source. All imports/processes/records/assertions UNRUN; final metadata admission waits owner adoption.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { DEFAULT_IV64, deriveIV64 } from '../../../src/parts/p15/model/iv64';

const canonical = resolve(ROOT, 'code/python/p15/iv64.py');
const authority = resolve(ROOT, 'oracle/p15/iv64_exact.py');
async function admit(state: unknown, record: any) {
  const report = JSON.parse(await python([authority, '--verify', '-'], transport({ state, record })));
  const expected = record.status === 'defined'
    ? { status: 'verified', chapter: 'IV-64', scope: 'complete-ordered-public-record', frames: record.steps.length,
      tensors: record.tensors.length, outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length }
    : { status: 'verified-expected-fault', chapter: 'IV-64', scope: 'complete-unavailable-record', code: record.code };
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
}
const cases: unknown[] = [DEFAULT_IV64, { ...DEFAULT_IV64, D: 0 }, { ...DEFAULT_IV64, D: -0 },
  { ...DEFAULT_IV64, B: 2 }, { ...DEFAULT_IV64, Hkv: 2 }, { ...DEFAULT_IV64, Hq: 1, Hkv: 1 },
  { ...DEFAULT_IV64, M: 6, Hq: 3, Hkv: 1 }, { ...DEFAULT_IV64, D: 3 },
  { B: 4, L: 4, T: 16, D: 8, M: 16, Hq: 4, Hkv: 4, F: 32, V: 32, weightBits: 32, kvBits: 32 },
  null, [], {}, { ...DEFAULT_IV64, B: true }, { ...DEFAULT_IV64, D: 0.5 },
  { ...DEFAULT_IV64, M: 3 }, { ...DEFAULT_IV64, Hkv: 3 }, { ...DEFAULT_IV64, M: 6, Hq: 3, Hkv: 2 },
  { ...DEFAULT_IV64, extra: 0 }];
for (const weightBits of [8, 16, 32]) for (const kvBits of [8, 16, 32])
  cases.push({ ...DEFAULT_IV64, weightBits, kvBits });
it('independently admits each actual TS and separate canonical WHOLE root before parity/copy claims — UNRUN', async () => {
  for (const state of cases) {
    const actual: any = deriveIV64(state); // capture the actual TS root ONCE, never generated numerical gold.
    const reference = JSON.parse(await python([canonical, '-'], transport(state)));
    await admit(state, actual); await admit(state, reference);
    expect(reference.status).toBe(actual.status); expect(Object.keys(reference)).toEqual(Object.keys(actual));
    if (actual.status !== 'defined') continue;
    // Complete admission above covers all contextual VALUE planner counts and WORD toy operands/copies.
    for (const frame of actual.steps) for (const [key, value] of Object.entries(frame.outputs))
      expect(Object.is(actual.outputs[frame.id + '_' + key], value)).toBe(true);
    const changed = clone(actual); changed.steps[0].label += ' changed';
    const result = await launch([authority, '--verify', '-'], transport({ state, record: changed }));
    expect(result.status).toBe(1); expect(JSON.parse(result.stdout).status).toBe('verification-failed');
  }
}, 300_000);
