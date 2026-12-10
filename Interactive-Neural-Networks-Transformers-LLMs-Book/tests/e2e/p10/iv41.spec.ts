import { test, expect } from '@playwright/test';
import { deriveIV41 as sourceIV41 } from '../../../src/parts/p10/model/iv41';
import { exercisesIV41 } from '../../../src/parts/p10/IV41Lab';
import { iv41Controls } from '../../../src/parts/p10/controls';
import { admittedRecord, boundDerive, controlsLifecycle, defaults41, edit, exact, exercises, inspector, keyboardAndSources, lifecycle, near, openLab, picker, projection, questions, records, reset, state, table, tensorValues, unavailable, values, view } from './a_support';
const deriveIV41 = boundDerive(sourceIV41);
const slug = 'teacher-forcing-and-shifted-targets';
const ids = ['teacher-input-not-argmax', 'shifted-default-rows', 'live-manual-mask', 'storage-topology-error', 'all-ignored-counterexample'];
const answers = [1, 2, 1, 2, 0];
const reasons = [/actual observed sequence/, /targetRow=-1/, /computed positions are \[0,1\]/, /EOS is optional/, /no fabricated tensors/];
test.setTimeout(300_000);

test('IV41 literal defaults, 35 complete frames/31 full tensors and actual teacher-forced b input — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug), result = await projection(lab, deriveIV41(defaults41));
  expect(await state(lab)).toEqual(defaults41); expect(Object.keys(await state(lab))).toEqual(Object.keys(defaults41));
  expect(result.steps).toHaveLength(35); expect(result.tensors).toHaveLength(31);
  expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['validCount', 'lossSum', 'meanNLL', 'perplexity']);
  expect(values(result, 'Slots')).toEqual([97, 98, 512, 768]); expect(values(result, 'TargetRows')).toEqual([1, 2, -1]);
  expect(values(result, 'RequestedMask')).toEqual([1, 1, 1]); expect(values(result, 'IsPadding')).toEqual([0, 0, 1]);
  expect(values(result, 'Computed')).toEqual([1, 1, 0]); expect(values(result, 'EffectiveMask')).toEqual([1, 1, 0]); expect(values(result, 'ComputedPositions')).toEqual([0, 1]);
  expect(values(result, 'InputRows')).toEqual([0, 1]); expect(values(result, 'Logits')).toEqual([1, 0, 0, 0, 1, 0]);
  expect(values(result, 'NextIDs')).toEqual([97, 98]); expect(values(result, 'InputIDs')).toEqual([97, 98, 512]);
  expect(values(result, 'NLL')).toHaveLength(2); expect(result.steps.filter(s => s.id.startsWith('row_2_')).map(s => s.id)).toEqual(['row_2_alignment']);
  exact(result.outputs.validCount, 2); near(result.outputs.lossSum, 2 * Math.log(Math.E + 2)); near(result.outputs.meanNLL, Math.log(Math.E + 2)); near(result.outputs.perplexity, Math.E + 2);
  await view(lab).getByRole('combobox', { name: 'Physical position / loss row to inspect', exact: true }).selectOption('1');
  await expect(view(lab)).toContainText('row1 reads observed b');
});

test('IV41 all default answer options and masked live question options give exact corrective feedback — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug);
  await exercises(lab, exercisesIV41(await admittedRecord(lab, deriveIV41(defaults41))), ids, answers, reasons);
  await edit(lab, { m0: 0 });
  await exercises(lab, exercisesIV41(await admittedRecord(lab, deriveIV41({ ...defaults41, m0: 0 }))), ids, answers, reasons);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('Why is this still a computed row?');
});

test('IV41 PAD absence differs from a real manual-zero row, with full masked frames and weighted denominator — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug), original = await tensorValues(lab, 'NLL');
  await edit(lab, { m0: 0 }); const masked = await projection(lab, deriveIV41({ ...defaults41, m0: 0 }));
  expect(await tensorValues(lab, 'NLL')).toEqual(original); expect(values(masked, 'ComputedPositions')).toEqual([0, 1]);
  expect(values(masked, 'Weights')).toEqual([0, 1]); exact(values(masked, 'Contributions')[0], 0); exact(masked.outputs.validCount, 1);
  await view(lab).getByRole('combobox', { name: 'Physical position / loss row to inspect', exact: true }).selectOption('0');
  await expect(view(lab)).toContainText('manually masked row is computed but excluded');
  await expect(table(lab, 41, 'Probability row for physical position 0')).toBeVisible();
  await view(lab).getByRole('combobox', { name: 'Physical position / loss row to inspect', exact: true }).selectOption('2');
  await expect(view(lab).locator('[data-language-uncomputed]')).toContainText('Ignored / PAD target');
  await expect(view(lab).getByRole('region', { name: /^IV-41 Probability row/ })).toHaveCount(0);
  await edit(lab, { s2: 98 }); const unequal = await projection(lab, deriveIV41({ ...defaults41, s2: 98, m0: 0 }));
  exact(unequal.outputs.validCount, 1); near(unequal.outputs.meanNLL, Math.log(Math.E + 2) - 1); near(unequal.outputs.perplexity, 1 + 2 / Math.E);
});

test('IV41 future target edits preserve logits, s2 alone keeps K2 and s3 creates the third real row/max50 frames — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug), logits = await tensorValues(lab, 'Logits');
  await edit(lab, { s2: 97 }); const two = await projection(lab, deriveIV41({ ...defaults41, s2: 97 }), false);
  expect(await tensorValues(lab, 'Logits')).toEqual(logits); expect(values(two, 'ComputedPositions')).toEqual([0, 1]);
  expect(two.steps).toHaveLength(35);
  await edit(lab, { s3: 98 }); const full = await projection(lab, deriveIV41({ ...defaults41, s2: 97, s3: 98 }));
  expect(full.steps).toHaveLength(50); expect(full.tensors).toHaveLength(31); expect(values(full, 'ComputedPositions')).toEqual([0, 1, 2]);
  expect(values(full, 'H')).toEqual([1, 0, 0, 1, 1, 0]); exact(full.outputs.validCount, 3);
  near(full.outputs.lossSum, 3 * Math.log(Math.E + 2)); near(full.outputs.meanNLL, Math.log(Math.E + 2));
  await edit(lab, { s3: 512 }); await projection(lab, deriveIV41({ ...defaults41, s2: 97, s3: 512 }), false);
  expect((await tensorValues(lab, 'Logits')).slice(0, 6)).toEqual(logits);
});

test('IV41 no valid targets suppresses entire stale result; requested PAD mask cannot rescue count — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug);
  await questions(lab).first().getByRole('radio').nth(answers[0]).check(); await edit(lab, { m0: 0, m1: 0 });
  await unavailable(lab, 'UNAVAILABLE: No valid target remains');
  await edit(lab, { m2: 0 }); await unavailable(lab, 'No valid target remains');
  await edit(lab, { m1: 1 }); await expect(picker(lab)).toHaveValue('0'); await expect(questions(lab).getByRole('status')).toHaveCount(0);
  exact((await records(lab)).validCount, 1);
  await reset(lab, defaults41); await edit(lab, { s2: 768, s1: 768 });
  await unavailable(lab, 'No valid target remains');
  await edit(lab, { s1: 98 }); const one = await projection(lab, deriveIV41({ ...defaults41, s2: 768 }));
  expect(values(one, 'ComputedPositions')).toEqual([0]); expect(one.steps).toHaveLength(20); expect(values(one, 'NLL')).toHaveLength(1);
});

test('IV41 structural first-token/PAD-gap/EOS errors recover without trimming or invented losses — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug);
  for (const [patch, reason] of [
    [{ s0: 512 }, 'computed input must be'], [{ s0: 768 }, 'computed input must be'],
    [{ s1: 768 }, 'PAD must form a contiguous tail'], [{ s1: 512 }, 'EOS may appear once'],
    [{ s3: 97 }, 'EOS may appear once'], [{ s3: 512 }, 'EOS may appear once'],
  ] as const) {
    await reset(lab, defaults41); await edit(lab, patch); await unavailable(lab, reason);
    for (const [key, value] of Object.entries(patch)) await expect(lab.locator(`[name="${key}"]`)).toHaveValue(String(value));
  }
  await reset(lab, defaults41); await edit(lab, { s2: 768 });
  const noEOS = await projection(lab, deriveIV41({ ...defaults41, s2: 768 }), false); exact(noEOS.outputs.validCount, 1);
  await edit(lab, { s2: 97, s3: 512 }); const lastEOS = await projection(lab, deriveIV41({ ...defaults41, s2: 97, s3: 512 }), false); exact(lastEOS.outputs.validCount, 3);
});

test('IV41 every slot/mask/all13 parameter groups validate invalid drafts and reset the complete state — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug); await controlsLifecycle(lab, defaults41, iv41Controls, answers[0]);
  // Remove b as an active input; unused E[b] is still validated.
  await edit(lab, { s1: 97 }); const before = await tensorValues(lab, 'P'); await edit(lab, { e11: 2 }); expect(await tensorValues(lab, 'P')).toEqual(before);
  await edit(lab, { e11: '' }); await unavailable(lab, 'enter a finite number'); await edit(lab, { e11: 1 }); await expect(picker(lab)).toHaveValue('0');
});

test('IV41 independent PAD view preserves grades, trace navigation clears them, input/reset restores saved inputs — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug); await lifecycle(lab, defaults41, answers[0]);
});

test('IV41 native keyboard/mobile light+dark/named scoped tables and two exact raw Python files — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-41', slug); await keyboardAndSources(page, lab, 41);
});

test('protected IV25 bounded shared-inspector semantic headers and existing rendering regression — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-25', 'self-attention-complete-numerical-trace'); await lab.getByText('Open the full calculation', { exact: true }).click();
  await expect(lab.locator('output[data-output="B"]')).toHaveText('1'); await expect(lab.locator('output[data-output="T"]')).toHaveText('3');
  const details = await inspector(lab); await expect(details.getByRole('heading', { name: 'O', exact: true })).toBeVisible();
  for (const tensor of await details.locator('.tensor').all()) {
    await expect(tensor.locator('thead th')).toHaveText(['Storage index', 'Value']);
    await expect(tensor.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
  }
  const O = await tensorValues(lab, 'O'); expect(O).toHaveLength(6); exact(O[0], 1); exact(O[1], 0);
  await expect(lab.getByRole('combobox', { name: 'Output query to inspect', exact: true })).toBeVisible();
  await expect(lab.getByRole('combobox', { name: 'Output value feature to inspect', exact: true })).toBeVisible();
  await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await expect(lab.locator('.trace > h3')).toBeVisible();
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await expect(picker(lab)).toHaveValue('0');
  const scroll = details.getByRole('region', { name: 'O numerical values', exact: true }); await scroll.focus(); await expect(scroll).toBeFocused();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' }); await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(scroll.getByRole('table')).toBeVisible();
  }
});
