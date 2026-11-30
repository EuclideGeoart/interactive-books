import { test, expect } from '@playwright/test';
import { deriveIV40 as sourceIV40 } from '../../../src/parts/p10/model/iv40';
import { exercisesIV40 } from '../../../src/parts/p10/IV40Lab';
import { iv40Controls } from '../../../src/parts/p10/controls';
import { admittedRecord, boundDerive, controlsLifecycle, defaults40, edit, exact, exercises, frame, inspector, keyboardAndSources, lifecycle, near, openLab, picker, projection, questions, records, reset, state, tensorValues, unavailable, values, view } from './a_support';

const deriveIV40 = boundDerive(sourceIV40);
const slug = 'autoregressive-next-token-prediction';
const ids = ['observed-current-token', 'compact-class-shapes', 'live-conditional-product', 'future-target-edit', 'one-token-counterexample'];
const answers = [1, 2, 1, 0, 2];
const reasons = [/current token x\(t\).*one-token affine model/, /two content rows/, /first token|x0 is given/, /Row0 reads only x0 and row1 only x1/, /last affine gathers E from current token x2/];
const distributionIDs = ['Logits', 'Shifted', 'Terms', 'Max', 'Denominator', 'LogS', 'LSE', 'P', 'NextRows', 'NextIDs'];
const baseIDs = ['ClassIDs', 'EmbeddingIDs', 'E', 'U', 'Bias', 'InputIDs', 'InputRows', 'ReceptiveStart', 'ReceptiveEnd', 'H', ...distributionIDs];
const targetIDs = ['TargetPositions', 'TargetIDs', 'TargetRows', 'TargetLogits', 'TargetProbability', 'NLL', 'Weights', 'Contributions'];
test.setTimeout(300_000);

test('IV40 literal defaults, all 45 selected frames and all 28 full tensors — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-40', slug), result = await projection(lab, deriveIV40(defaults40));
  expect(await state(lab)).toEqual(defaults40); expect(Object.keys(await state(lab))).toEqual(Object.keys(defaults40));
  expect(result.steps).toHaveLength(45); expect(result.tensors.map(t => t.id)).toEqual([...baseIDs, ...targetIDs]);
  expect(Object.keys(result.outputs).slice(0, 6)).toEqual(['contextLength', 'nextID', 'nextProbability', 'conditionalNLL', 'likelihood', 'receptiveField']);
  expect(values(result, 'ClassIDs')).toEqual([97, 98, 512]); expect(values(result, 'EmbeddingIDs')).toEqual([97, 98]);
  expect(result.tensors.find(t => t.id === 'E')!.shape).toEqual([2, 2]);
  expect(values(result, 'E')).toEqual([1, 0, 0, 1]); expect(values(result, 'U')).toEqual([1, 0, 0, 0, 1, 0]); expect(values(result, 'Bias')).toEqual([0, 0, 0]);
  expect(await tensorValues(lab, 'Logits')).toEqual([1, 0, 0, 0, 1, 0, 1, 0, 0]);
  expect(await tensorValues(lab, 'ReceptiveStart')).toEqual([0, 1, 2]); expect(await tensorValues(lab, 'ReceptiveEnd')).toEqual([0, 1, 2]);
  expect(values(result, 'TargetPositions')).toEqual([1, 2]); expect(values(result, 'TargetIDs')).toEqual([98, 97]); expect(values(result, 'TargetRows')).toEqual([1, 0]);
  const Z = Math.E + 2;
  exact(result.outputs.nextID, 97); near(result.outputs.nextProbability, Math.E / Z); near(result.outputs.likelihood, 1 / Z ** 2); near(result.outputs.conditionalNLL, 2 * Math.log(Z));
  for (const nll of await tensorValues(lab, 'NLL')) near(nll, Math.log(Z));
  const affine = result.steps.find(s => s.id === 'row_0_affine_0')!;
  expect(affine.inputs).toEqual({ c: 0, h0: 1, h1: 0, u0: 1, u1: 0, bias: 0 }); expect(affine.outputs).toEqual({ product0: 1, product1: 0, sum: 1, logit: 1 });
  await expect(view(lab)).toContainText('No probability is assigned to the given first token');
});

test('IV40 all fifteen default option choices and all fifteen T1 live-branch choices — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-40', slug);
  await exercises(lab, exercisesIV40(await admittedRecord(lab, deriveIV40(defaults40))), ids, answers, reasons);
  await edit(lab, { T: 1 }); const one = { ...defaults40, T: 1 };
  await exercises(lab, exercisesIV40(await admittedRecord(lab, deriveIV40(one))), ids, answers, reasons);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('likelihood=1, conditionalNLL=0');
  await reset(lab, defaults40); await expect(questions(lab).getByRole('status')).toHaveCount(0);
});

test('IV40 T1 omits every empty target tensor, T2 restores one actual observed transition — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-40', slug);
  await edit(lab, { T: 1 }); let result = await projection(lab, deriveIV40({ ...defaults40, T: 1 }));
  expect(result.steps).toHaveLength(15); expect(result.tensors.map(t => t.id)).toEqual(baseIDs);
  exact(result.outputs.likelihood, 1); exact(result.outputs.conditionalNLL, 0);
  expect(result.steps.some(s => s.id.includes('target') || s.id.startsWith('transition_'))).toBe(false);
  await expect(view(lab)).toContainText('there is no observed next target to score');
  await edit(lab, { T: 2 }); result = await projection(lab, deriveIV40({ ...defaults40, T: 2 }));
  expect(result.steps).toHaveLength(30); expect(result.tensors).toHaveLength(28);
  expect(values(result, 'TargetIDs')).toEqual([98]); expect(values(result, 'NLL')).toHaveLength(1);
  near(result.outputs.likelihood, 1 / (Math.E + 2)); near(result.outputs.conditionalNLL, Math.log(Math.E + 2));
});

test('IV40 later target edits preserve earlier logits and older-prefix edits preserve the final field — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-40', slug), logits = await tensorValues(lab, 'Logits');
  const initialLosses = await tensorValues(lab, 'NLL');
  await edit(lab, { x2: 98 }); const future = await projection(lab, deriveIV40({ ...defaults40, x2: 98 }));
  expect((await tensorValues(lab, 'Logits')).slice(0, 6)).toEqual(logits.slice(0, 6));
  expect(values(future, 'Logits').slice(6)).toEqual([0, 1, 0]);
  near(values(future, 'NLL')[1], initialLosses[1] - 1);
  near(future.outputs.conditionalNLL, 2 * Math.log(Math.E + 2) - 1);
  near(future.outputs.likelihood, Math.E / (Math.E + 2) ** 2);
  await reset(lab, defaults40); await edit(lab, { x0: 98 });
  await projection(lab, deriveIV40({ ...defaults40, x0: 98 }), false);
  expect((await tensorValues(lab, 'Logits')).slice(6)).toEqual(logits.slice(6));
  await view(lab).getByRole('combobox', { name: 'Physical position / loss row to inspect', exact: true }).selectOption('2');
  await expect(view(lab)).toContainText('Saved receptive start/end are 2/2');
});

test('IV40 edited affine class, EOS exact tie and signed-zero operands keep class namespaces compact — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-40', slug);
  await edit(lab, { u02: 1 }); const result = await projection(lab, deriveIV40({ ...defaults40, u02: 1 }));
  expect(values(result, 'Logits').slice(0, 3)).toEqual([1, 0, 1]); exact(result.outputs.nextID, 97);
  near(values(result, 'P')[2], Math.E / (2 * Math.E + 1));
  await edit(lab, { e01: '-0', u10: -1, b0: '-0' });
  const signed = await projection(lab, deriveIV40({ ...defaults40, u02: 1, e01: -0, u10: -1, b0: -0 }));
  const product = signed.steps.find(s => s.id === 'row_0_affine_1')!;
  exact(product.outputs.product0, 0); exact(product.outputs.product1, 0);
  // DOM String(-0) is 0; numericRecord intentionally compares with ===, not Object.is.
  exact((await records(lab)).row_0_affine_1_product1, product.outputs.product1);
  await reset(lab, defaults40);
  for (const sign of [1, -1]) {
    const bound = { e00: 2, e01: 2, e10: 2, e11: 2, u00: sign * 2, u01: sign * 2, u02: sign * 2, u10: sign * 2, u11: sign * 2, u12: sign * 2, b0: sign * 4, b1: sign * 4, b2: sign * 4 };
    await edit(lab, bound); const edge = await projection(lab, deriveIV40({ ...defaults40, ...bound }), false);
    for (const logit of values(edge, "Logits")) exact(logit, sign * 12);
    for (const loss of values(edge, "NLL")) near(loss, Math.log(3));
  }
});

test('IV40 view selectors retain grades; trace seek/input/reset follow the numeric LessonLab lifecycle — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-40', slug); await lifecycle(lab, defaults40, answers[0]);
  // An off-view selected operation has no invented current marker.
  const result = deriveIV40(defaults40); const index = result.status === 'defined' ? result.steps.findIndex(s => s.id === 'row_0_affine_0') : -1;
  await picker(lab).selectOption(String(index));
  await view(lab).getByRole('combobox', { name: 'Physical position / loss row to inspect', exact: true }).selectOption('2');
  await expect(view(lab).locator('[data-step][aria-current="true"]')).toHaveCount(0);
  await view(lab).getByRole('combobox', { name: 'Physical position / loss row to inspect', exact: true }).selectOption('0');
  await expect(view(lab).locator('[data-step="row_0_affine_0"]')).toHaveAttribute('aria-current', 'true');
});

test('IV40 every raw field/group rejects invalid drafts and recovers, including inactive x2 and unused embedding b — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-40', slug); await controlsLifecycle(lab, defaults40, iv40Controls, answers[0]);
  await edit(lab, { T: 1 }); const before = await tensorValues(lab, 'P');
  await edit(lab, { e11: 2, x2: 98 });
  expect(await tensorValues(lab, 'P')).toEqual(before); expect((await frame(lab, 'Inputs')).e11).toBe(2);
  await edit(lab, { e11: 3 }); await unavailable(lab, 'enter a finite number');
  await edit(lab, { e11: 2 }); await expect(picker(lab)).toHaveValue('0');
  await reset(lab, defaults40);
});

test('IV40 native keyboard, named/scoped tables, mobile/tablet/desktop light+dark and both raw Python disclosures — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-40', slug); await keyboardAndSources(page, lab, 40);
});

test('protected IV08 bounded shared-inspector header and rendering regression, without model edits — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-08', 'one-training-step-hand-derived-backpropagation');
  await expect(lab.locator('output[data-output="loss"]')).toHaveText(String(49 / 32));
  await expect(lab.locator('output[data-output="nextLoss"]')).toHaveText(String(405769 / 2097152));
  const details = await inspector(lab); const tensors = details.locator('.tensor');
  expect(await tensors.count()).toBeGreaterThan(0);
  for (const tensor of await tensors.all()) {
    await expect(tensor.locator('thead th')).toHaveText(['Storage index', 'Value']);
    await expect(tensor.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
    await expect(tensor.locator('tbody tr')).toHaveCount(1);
  }
  await expect(lab.getByRole('list', { name: 'Forward network, from input through hidden ReLU to prediction and loss' })).toBeVisible();
  await expect(lab.getByRole('region', { name: 'Original parameter, loss gradient, updated parameter', exact: true }).getByRole('table')).toBeVisible();
  await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await expect(lab.locator('.trace > h3')).toBeVisible();
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await expect(picker(lab)).toHaveValue('0');
  const first = tensors.first().getByRole('region'); await first.focus(); await expect(first).toBeFocused();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' }); await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(first.getByRole('table')).toBeVisible();
  }
});
