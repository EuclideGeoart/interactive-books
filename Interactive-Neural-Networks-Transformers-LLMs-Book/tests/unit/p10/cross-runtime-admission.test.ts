import { describe, expect, test } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { deriveIV40 } from '../../../src/parts/p10/model/iv40';
import { deriveIV41 } from '../../../src/parts/p10/model/iv41';
import { deriveIV42 } from '../../../src/parts/p10/model/iv42';
import type { NumericalResult } from '../../../src/platform/numerics';
import { transport } from '../p13/float_support';

type Defined = Extract<NumericalResult, { status: 'defined' }>;
const python = process.env.BOOK_PYTHON || 'python3';
const checker = fileURLToPath(new URL('../../e2e/p10/admission/check.py', import.meta.url));
const nativeTests = fileURLToPath(new URL('../../e2e/p10/admission/test_native.py', import.meta.url));
const params = { e00: 1, e01: 0, e10: 0, e11: 1, u00: 1, u01: 0, u02: 0, u10: 0, u11: 1, u12: 0, b0: 0, b1: 0, b2: 0 };
const state40 = { T: 3, x0: 97, x1: 98, x2: 97, ...params };
const state41 = { s0: 97, s1: 98, s2: 512, s3: 768, m0: 1, m1: 1, m2: 1, ...params };
const state42 = { z00: 1, z01: 0, z02: 0, z10: 0, z11: 1, z12: 0, z20: 0, z21: 0, z22: 1, y0: 97, y1: 98, y2: 512, m0: 1, m1: 1, m2: 1 };
function defined(result: NumericalResult): Defined {
  if (result.status !== 'defined') throw new Error(result.reason);
  return result;
}
function run(chapter: number, state: Record<string, number>, node: NumericalResult, browser: NumericalResult) {
  return spawnSync(python, ['-E', checker], {
    cwd: process.cwd(), input: transport({ chapter, state, node, browser }), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
}
function rejected(result: ReturnType<typeof run>, message: string | RegExp) {
  expect(result.error).toBeUndefined();
  expect(result.signal).toBeNull();
  expect(result.status).not.toBeNull();
  expect(result.status).not.toBe(0);
  expect(result.stderr).toMatch(message);
}
function step(record: Defined, id: string) {
  const item = record.steps.find(value => value.id === id);
  if (!item) throw new Error(`Missing step ${id}`);
  return item;
}
function nextUpPositive(value: number): number {
  if (!(value > 0) || !Number.isFinite(value)) throw new Error('Expected positive finite value');
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value); view.setBigUint64(0, view.getBigUint64(0) + 1n);
  return view.getFloat64(0);
}
function tensor(record: Defined, id: string) {
  const item = record.tensors.find(value => value.id === id);
  if (!item) throw new Error(`Missing tensor ${id}`);
  return item;
}

describe('Book IV independent cross-runtime admission', () => {
  test('four-step binary64 comparator, special values and original IV40 logarithm', () => {
    const run = spawnSync(python, ['-E', nativeTests], { cwd: process.cwd(), encoding: 'utf8' });
    expect(run.status, run.stderr).toBe(0);
  });

  test('admits defined IV40, IV41 and IV42 records independently', () => {
    for (const [chapter, state, record] of [
      [40, state40, deriveIV40(state40)], [41, state41, deriveIV41(state41)], [42, state42, deriveIV42(state42)],
    ] as const) {
      const result = run(chapter, state, record, structuredClone(record));
      expect(result.status, result.stderr).toBe(0);
    }
  });

  test('admits the same independently supplied state in a different key order', () => {
    const { T, ...rest } = state40;
    const reordered = { ...rest, T };
    const record = deriveIV40(reordered);
    const result = run(40, reordered, record, structuredClone(record));
    expect(result.status, result.stderr).toBe(0);
  });

  test('rejects invalid fields, arithmetic, stored copies and wrong requested scenarios', () => {
    const original = defined(deriveIV42(state42));
    const edits: Array<[string, RegExp, (record: Defined) => void]> = [
      ['summary', /summary meanNLL/, r => { r.outputs.meanNLL = 0; }],
      ['ordinary arithmetic', /row_0_target\/gap/, r => { step(r, 'row_0_target').outputs.gap = 1; r.outputs.row_0_target_gap = 1; }],
      ['one-word stored tensor copy', /P tensor/, r => { const values = tensor(r, 'P').values; values[0] = nextUpPositive(Number(values[0])); }],
      ['target', /row_0 targetRow/, r => { step(r, 'row_0_target').inputs.targetRow = 1; }],
      ['mask', /row_0 weight/, r => { step(r, 'row_0_target').inputs.weight = 0; }],
      ['tensor metadata', /canonical complete.*axes/, r => { tensor(r, 'P').axes[0] = 'Wrong'; }],
      ['step ordering', /step identities\/order/, r => { [r.steps[1], r.steps[2]] = [r.steps[2], r.steps[1]]; }],
      ['record key ordering', /canonical complete\/outputs keys/, r => {
        const entries = Object.entries(r.outputs);
        [entries[0], entries[1]] = [entries[1], entries[0]];
        r.outputs = Object.fromEntries(entries);
      }],
      ['ID', /ClassIDs/, r => { tensor(r, 'ClassIDs').values[0] = 98; }],
    ];
    for (const [name, detail, edit] of edits) {
      const changed = structuredClone(original); edit(changed);
      rejected(run(42, state42, original, changed), detail);
      rejected(run(42, state42, changed, original), detail);
    }
    rejected(run(42, { ...state42, y0: 98 }, original, original), /scenario/);
  }, 30_000);

  test('rejects a coherently propagated native result outside the approved bound', () => {
    const original = defined(deriveIV42(state42));
    const savedExp = Math.exp;
    let corrupted: Defined;
    try {
      Math.exp = value => {
        let result = savedExp(value);
        if (value === -1) for (let i = 0; i < 10; i++) result = nextUpPositive(result);
        return result;
      };
      corrupted = defined(deriveIV42(state42));
    } finally { Math.exp = savedExp; }
    rejected(run(42, state42, original, corrupted), /outside four representable steps/);
    rejected(run(42, state42, corrupted, original), /outside four representable steps/);
  });

  test('preserves tiny positive probabilities and signed structural zeros', () => {
    const tinyState = { ...state42, z00: -40, z01: 40, z02: -40, y0: 98 };
    const tiny = defined(deriveIV42(tinyState)), corrupted = structuredClone(tiny);
    expect(Number(tensor(tiny, 'P').values[0])).toBeGreaterThan(0);
    expect(run(42, tinyState, tiny, tiny).status).toBe(0);
    step(corrupted, 'row_0_probability_0').outputs.probability = 0;
    corrupted.outputs.row_0_probability_0_probability = 0;
    tensor(corrupted, 'P').values[0] = 0;
    const gradient = step(corrupted, 'gradient_0_0');
    gradient.inputs.probability = 0; gradient.outputs.difference = 0; gradient.outputs.gradient = 0;
    corrupted.outputs.gradient_0_0_difference = 0; corrupted.outputs.gradient_0_0_gradient = 0;
    tensor(corrupted, 'dLogits').values[0] = 0;
    rejected(run(42, tinyState, tiny, corrupted), /P must stay positive/);
    rejected(run(42, tinyState, corrupted, tiny), /P must stay positive/);
    const oneState = { ...state40, T: 1 }, one = defined(deriveIV40(oneState)), signed = structuredClone(one);
    expect(run(40, oneState, one, one).status).toBe(0);
    step(signed, 'setup').outputs.transitionCount = -0;
    signed.outputs.setup_transitionCount = -0;
    rejected(run(40, oneState, one, signed), /transitionCount/);
  }, 30_000);
});
