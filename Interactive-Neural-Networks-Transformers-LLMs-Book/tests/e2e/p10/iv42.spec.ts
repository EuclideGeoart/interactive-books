import { test, expect } from '@playwright/test';
import { deriveIV42 as sourceIV42 } from '../../../src/parts/p10/model/iv42';
import { exercisesIV42 } from '../../../src/parts/p10/IV42Lab';
import { iv42Controls } from '../../../src/parts/p10/controls';
import { admittedRecord, boundDerive, controlsLifecycle, defaults42, edit, exact, exercises, keyboardAndSources, lifecycle, near, openLab, picker, projection, questions, records, reset, state, tensorValues, unavailable, values } from './a_support';
const deriveIV42 = boundDerive(sourceIV42);
const slug = 'cross-entropy-nll-and-perplexity';
const ids = ['nll-and-perplexity-units', 'default-factored-loss', 'live-logit-gradient', 'common-shift-transfer', 'one-active-target-counterexample'];
const answers = [1, 0, 1, 2, 1];
const reasons = [/Natural logarithms.*nats/, /Factored NLL=.*ln\(S\)/, /weight\/effective count/, /common factor exp\(k\)/, /effective count1/];
const zeroLogits = { z00: 0, z01: 0, z02: 0, z10: 0, z11: 0, z12: 0, z20: 0, z21: 0, z22: 0 };
test.setTimeout(300_000);

test('IV42 literal defaults, all47 selected frames, all19 full tensors and nine hand gradient anchors — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug), result = await projection(lab, deriveIV42(defaults42));
  expect(await state(lab)).toEqual(defaults42); expect(Object.keys(await state(lab))).toEqual(Object.keys(defaults42));
  expect(result.steps).toHaveLength(47);
  expect(result.tensors.map(t => t.id)).toEqual(['ClassIDs', 'TargetIDs', 'TargetRows', 'Logits', 'Shifted', 'Terms', 'Max', 'Denominator', 'LogS', 'LSE', 'P', 'NextRows', 'NextIDs', 'TargetLogits', 'TargetProbability', 'NLL', 'Weights', 'Contributions', 'dLogits']);
  expect(values(result, 'ClassIDs')).toEqual([97, 98, 512]); expect(values(result, 'TargetRows')).toEqual([0, 1, 2]); expect(values(result, 'NextIDs')).toEqual([97, 98, 512]);
  expect(values(result, 'Logits')).toEqual([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  expect(result.tensors.find(t => t.id === 'dLogits')!.shape).toEqual([3, 3]); expect(result.tensors.find(t => t.id === 'dLogits')!.axes).toEqual(['Row', 'Class']);
  const S = 1 + 2 / Math.E, Z = Math.E + 2;
  exact(result.outputs.validCount, 3); near(result.outputs.lossSum, 3 * Math.log(S)); near(result.outputs.meanNLL, Math.log(S)); near(result.outputs.perplexity, S);
  for (const nll of values(result, 'NLL')) near(nll, Math.log(S));
  for (let t = 0; t < 3; t++) for (let c = 0; c < 3; c++) near(values(result, 'dLogits')[t * 3 + c], t === c ? (Math.E / Z - 1) / 3 : 1 / (3 * Z));
});

test('IV42 every default option, masked live branch and one-active/changed-indicator live branch — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug);
  await exercises(lab, exercisesIV42(await admittedRecord(lab, deriveIV42(defaults42))), ids, answers, reasons);
  await edit(lab, { m0: 0 }); await exercises(lab, exercisesIV42(await admittedRecord(lab, deriveIV42({ ...defaults42, m0: 0 }))), ids, answers, reasons);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('Why is the saved derivative exactly0?');
  await edit(lab, { m0: 1, m1: 0, m2: 0, y0: 98 });
  await exercises(lab, exercisesIV42(await admittedRecord(lab, deriveIV42({ ...defaults42, m1: 0, m2: 0, y0: 98 }))), ids, answers, reasons);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('target class=1, indicator=0, weight=1, effective count=1');
});

test('IV42 target edits change only gathers/one-hot corrections; all allowed target IDs use compact rows — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug), originalP = await tensorValues(lab, 'P'), originalLogits = await tensorValues(lab, 'Logits');
  for (const [target, row] of [[97, 0], [98, 1], [512, 2]]) {
    await edit(lab, { y0: target }); const result = await projection(lab, deriveIV42({ ...defaults42, y0: target }), false);
    expect(await tensorValues(lab, 'P')).toEqual(originalP); expect(await tensorValues(lab, 'Logits')).toEqual(originalLogits);
    exact(values(result, 'TargetRows')[0], row);
    for (let c = 0; c < 3; c++) exact(result.outputs[`gradient_0_${c}_indicator`], c === row ? 1 : 0);
    if (target !== 97) near(result.outputs.meanNLL, Math.log(1 + 2 / Math.E) + 1 / 3);
  }
  await edit(lab, { y0: 98, m1: 0, m2: 0 });
  const one = await projection(lab, deriveIV42({ ...defaults42, y0: 98, m1: 0, m2: 0 }));
  exact(one.outputs.validCount, 1); near(one.outputs.meanNLL, Math.log(Math.E + 2)); near(one.outputs.perplexity, Math.E + 2);
  exact(one.outputs.gradient_0_0_factor, 1); near(values(one, 'dLogits')[0], Math.E / (Math.E + 2));
});

test('IV42 uniform logits/one middle target use denominator1, compute every NLL and zero excluded gradients — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug); await edit(lab, { ...zeroLogits, m0: 0, m2: 0 });
  const result = await projection(lab, deriveIV42({ ...defaults42, ...zeroLogits, m0: 0, m2: 0 }));
  expect(values(result, 'P')).toEqual(Array(9).fill(1 / 3)); expect(values(result, 'Denominator')).toEqual([3, 3, 3]);
  for (const loss of values(result, 'NLL')) near(loss, Math.log(3));
  exact(result.outputs.validCount, 1); near(result.outputs.lossSum, Math.log(3)); near(result.outputs.meanNLL, Math.log(3)); near(result.outputs.perplexity, 3);
  const gradient = values(result, 'dLogits'); for (const at of [0, 1, 2, 6, 7, 8]) exact(gradient[at], 0);
  near(gradient[3], 1 / 3); near(gradient[4], 1 / 3 - 1); near(gradient[5], 1 / 3); exact(result.outputs.gradient_1_1_factor, 1);
  for (const y1 of [97, 512]) {
    await edit(lab, { y1 }); const other = await projection(lab, deriveIV42({ ...defaults42, ...zeroLogits, m0: 0, m2: 0, y1 }), false);
    near(other.outputs.meanNLL, Math.log(3)); near(other.outputs.perplexity, 3);
  }
});

test('IV42 representable common shift keeps P/NLL/gradient but moves saved LSE — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug), before = await records(lab);
  const original = await Promise.all(['P', 'NLL', 'dLogits'].map(id => tensorValues(lab, id)));
  await edit(lab, { z00: 11, z01: 10, z02: 10 });
  await projection(lab, deriveIV42({ ...defaults42, z00: 11, z01: 10, z02: 10 }));
  for (const [i, id] of ['P', 'NLL', 'dLogits'].entries()) expect(await tensorValues(lab, id)).toEqual(original[i]);
  near((await records(lab)).row_0_normalize_lse - before.row_0_normalize_lse, 10);
});

test('IV42 all masked is UNAVAILABLE, hides stale grades/tensors and recovers at count1 — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug);
  await questions(lab).first().getByRole('radio').nth(answers[0]).check(); await edit(lab, { m0: 0, m1: 0, m2: 0 });
  await unavailable(lab, 'UNAVAILABLE: No valid target remains');
  await edit(lab, { m1: 1 }); await expect(picker(lab)).toHaveValue('0'); await expect(questions(lab).getByRole('status')).toHaveCount(0);
  const result = await projection(lab, deriveIV42({ ...defaults42, m0: 0, m2: 0 }), false);
  exact(result.outputs.validCount, 1); near(result.outputs.meanNLL, Math.log(1 + 2 / Math.E));
});

test('IV42 extreme finite80-nat NLL preserves tiny positive probability and finite perplexity — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug);
  const patch = { z00: 40, z01: -40, z02: -40, y0: 98, m1: 0, m2: 0 };
  await edit(lab, patch); const result = await projection(lab, deriveIV42({ ...defaults42, ...patch }));
  exact(values(result, 'NLL')[0], 80); exact(result.outputs.meanNLL, 80); exact(result.outputs.validCount, 1);
  near(result.outputs.perplexity, Math.exp(80)); expect(Number.isFinite(result.outputs.perplexity)).toBe(true);
  const tinyP = (await tensorValues(lab, 'P'))[1]; expect(tinyP).toBeGreaterThan(0); near(tinyP, Math.exp(-80));
  expect(tinyP).toBeLessThan(1e-30); near(values(result, 'TargetProbability')[0], Math.exp(-80));
  expect(values(result, 'Terms')[1]).toBeGreaterThan(0); exact(result.outputs.row_0_target_gap, 80);
});

test('IV42 dominant target has stored zero NLL/PPL1 beside positive tiny off-target P and derivatives — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug), patch = { z00: 40, z01: -40, z02: -40, m1: 0, m2: 0 };
  await edit(lab, patch); const result = await projection(lab, deriveIV42({ ...defaults42, ...patch }));
  exact(result.outputs.validCount, 1); exact(values(result, 'Denominator')[0], 1); exact(values(result, 'P')[0], 1);
  exact(values(result, 'NLL')[0], 0); exact(result.outputs.meanNLL, 0); exact(result.outputs.perplexity, 1);
  exact(values(result, 'dLogits')[0], 0);
  for (const at of [1, 2]) { expect(values(result, 'P')[at]).toBeGreaterThan(0); near(values(result, 'P')[at], Math.exp(-80)); near(values(result, 'dLogits')[at], Math.exp(-80)); }
  // No claim that individually rounded gradient entries sum exactly to zero.
});

test('IV42 literal MIN_VALUE logit wins b despite equal storedP; exact/signed-zero ties pick a — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug);
  for (const [raw, winner] of [['5e-324', 98], ['0', 97], ['-0', 97]] as const) {
    await edit(lab, { z00: 0, z01: raw, z02: 0 });
    const numeric = raw === '5e-324' ? Number.MIN_VALUE : raw === '-0' ? -0 : 0;
    const result = await projection(lab, deriveIV42({ ...defaults42, z00: 0, z01: numeric, z02: 0 }));
    expect(values(result, 'P').slice(0, 3)).toEqual([1 / 3, 1 / 3, 1 / 3]); exact(values(result, 'NextIDs')[0], winner);
    exact(result.outputs.row_0_argmax_nextID, winner); exact(result.outputs.row_0_argmax_nextProbability, 1 / 3);
    exact(result.steps.find(s => s.id === 'row_0_argmax')!.inputs.z1, numeric);
  }
});

test('IV42 every raw field/group/bound validates even masked logits and recovers with correct cursor/grades — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug); await controlsLifecycle(lab, defaults42, iv42Controls, answers[0]);
  await edit(lab, { m0: 0, z02: 41 }); await unavailable(lab, 'enter a finite number');
  await edit(lab, { z02: 40 }); await expect(picker(lab)).toHaveValue('0'); exact((await records(lab)).validCount, 2);
  await reset(lab, defaults42);
});

test('IV42 view/trace/input/reset lifecycle plus native keyboard/mobile light+dark and exact two Python disclosures — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-42', slug); await lifecycle(lab, defaults42, answers[0]); await keyboardAndSources(page, lab, 42);
});
