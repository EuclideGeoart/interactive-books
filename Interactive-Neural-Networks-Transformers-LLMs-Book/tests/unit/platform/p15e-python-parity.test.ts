// FIRST source before actual A metadata adoption. Every import/capture/process/assertion UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { DEFAULT_IV63, deriveIV63 } from '../../../src/parts/p15/model/iv63';

const canonical = resolve(ROOT, 'code/python/p15/iv63.py');
const authority = resolve(ROOT, 'oracle/p15/iv63_exact.py');
async function admit(state: unknown, record: any) {
  const report = JSON.parse(await python([authority, '--verify', '-'], transport({ state, record })));
  const expected = record.status === 'defined'
    ? { status: 'verified', chapter: 'IV-63', scope: 'complete-ordered-public-record', frames: record.steps.length,
      tensors: record.tensors.length, outputs: Object.keys(record.outputs).length, texts: Object.keys(record.texts).length }
    : { status: 'verified-expected-fault', chapter: 'IV-63', scope: 'complete-unavailable-record', code: record.code };
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
}
const zero = { ...DEFAULT_IV63, w00: 0, w01: 0, w10: 0, w11: 0, w20: 0, w21: 0 };
const cases: unknown[] = [DEFAULT_IV63, { ...DEFAULT_IV63, mode: 1 }, zero, { ...zero, mode: 1, w00: -0, x1: -0 },
  { ...zero, w00: Number.MIN_VALUE }, { ...DEFAULT_IV63, mode: 1, w01: 0, w11: 0, w21: 0 },
  { ...DEFAULT_IV63, mode: 1, w00: -1.5, w10: 0, w20: 1.5, w01: 0, w11: 0, w21: 0, x0: 1, x1: 1, x2: 1 },
  { ...DEFAULT_IV63, w00: 0, w10: 1 - 2 ** -53, w20: 2, w01: 0, w11: 0, w21: 0, x0: 0, x1: 1, x2: 0 },
  { ...DEFAULT_IV63, w00: -1, w01: -0.5, w10: 0.5, w11: 0.25, w20: 2, w21: 1 },
  { ...DEFAULT_IV63, mode: 1, w00: -1, w01: -0.5, w10: 0.5, w11: 0.25, w20: 2, w21: 1 },
  { ...DEFAULT_IV63, w00: -0, x0: -0, mode: -0 }, null, [], {}, { ...DEFAULT_IV63, bits: 1 },
  { ...DEFAULT_IV63, mode: false }, { ...DEFAULT_IV63, extra: 0 }];
for (const bits of [2, 3, 4, 8]) for (const mode of [0, 1]) for (const clip of [0.25, 1, 4])
  cases.push({ ...DEFAULT_IV63, bits, mode, clip });
it('admits BOTH actual TS and separate canonical complete roots before any parity/copy projection — UNRUN', async () => {
  for (const state of cases) {
    const actual: any = deriveIV63(state); // derive this actual TS root once.
    const reference = JSON.parse(await python([canonical, '-'], transport(state)));
    await admit(state, actual); await admit(state, reference);
    // Both complete records bind the same primitive-RN graph; VALUE zero signs may legitimately differ.
    expect(reference.status).toBe(actual.status);
    expect(Object.keys(reference)).toEqual(Object.keys(actual));
    if (actual.status !== 'defined') continue;
    // Full independent root binding above establishes metadata and every contextual WORD/VALUE role.
    for (const frame of actual.steps) for (const [key, value] of Object.entries(frame.outputs))
      expect(Object.is(actual.outputs[frame.id + '_' + key], value)).toBe(true);
    const changed = clone(actual); changed.steps[0].label += ' changed';
    const result = await launch([authority, '--verify', '-'], transport({ state, record: changed }));
    expect(result.status).toBe(1); expect(JSON.parse(result.stdout).status).toBe('verification-failed');
  }
}, 300_000);
