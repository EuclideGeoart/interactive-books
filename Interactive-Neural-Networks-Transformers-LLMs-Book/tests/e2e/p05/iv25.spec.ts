import { test, expect, type Locator } from '@playwright/test';
import { allFiveExercises, clearedGrades, close, control, frame, inspector, nativeEnd, openLab as openShort, preset, probabilityAlignment, projectionAlignment, records, resetDefaults, responsiveTables, scoreAlignment, tensorValues, uniqueOutputSelectors, view } from './support';
import { contributions, outputSelection, resetB, valueView, weightedAlignment, weightedTrace } from './b_support';

const slug = 'self-attention-complete-numerical-trace';
// These checks cover the full calculation, which starts closed behind the short version.
async function openLab(...args: Parameters<typeof openShort>) {
  const lab = await openShort(...args); await lab.getByText('Open the full calculation', { exact: true }).click(); return lab;
}
const traceSpeech = (lab: Locator) => lab.locator(':scope > [data-full-calculation] > p[role="status"][aria-live="polite"]');
const causal = [[true, false, false], [true, true, false], [true, true, true]];

test('IV25 default full reference, every output coordinate and ten-way trace/record projections — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-25', slug), r = Math.exp(1 / Math.sqrt(2));
  const expected = [1, 0, 1 / (1 + r), r / (1 + r), (1 + r) / (2 + r), (1 + r) / (2 + r)];
  (await tensorValues(lab, 'O')).forEach((value, at) => expected[at] === 0 ? expect(value).toBe(0) : close(value, expected[at]));
  await expect(view(lab)).toContainText('This complete result also contains weighted value products');
  await expect(view(lab)).not.toContainText('no value mixing is performed here');
  await projectionAlignment(lab, 0); await probabilityAlignment(lab, causal);
  await allFiveExercises(lab, [2, 1, 1, 0, 0], [/Keep batch b, query i and value feature f fixed/, /leaving \[B,Query,Dv\]/, /running sums in ascending key order/, /changing only WV cannot alter P/, /−3\/2\+1=−1\/2/]);
  for (let i = 0; i < 3; i++) for (let f = 0; f < 2; f++) {
    await outputSelection(lab, 0, i, f); await weightedAlignment(lab, 0, i, f); await weightedTrace(lab, 0, i, f);
    await expect(contributions(lab, 0, i, f).locator('tr[aria-current="true"]')).toHaveCount(3);
    await expect(traceSpeech(lab)).toContainText('including actual 0 times V');
  }
  await clearedGrades(lab);
  // Independent presentation selectors must label their own actual coordinates.
  await expect(view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true })).toHaveValue('0');
  await probabilityAlignment(lab, causal); await scoreAlignment(lab, 0, 0);
  await outputSelection(lab, 0, 0, 0);
  await expect(contributions(lab).locator('tr[aria-current="true"]')).toHaveCount(0);
  await resetDefaults(lab, true); await uniqueOutputSelectors(lab);
});

test('IV25 every actual table remains contained, focusable and scrollable at all reference widths', async ({ page }) => {
  const lab = await openLab(page, 'IV-25', slug);
  await inspector(lab); await responsiveTables(page, lab);
});

test('IV25 nonsymmetric signed values, WV dependency and causal future exclusion use actual outputs — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-25', slug), r = Math.exp(1 / Math.sqrt(2));
  await preset(lab).click();
  const expected = [1, -1, (r + 2) / (r + 1), -r / (r + 1), (r * r + 2 + 3 * r ** 3) / (1 + r * r + r ** 3), -(r * r + r ** 3) / (1 + r * r + r ** 3)];
  (await tensorValues(lab, 'O')).forEach((value, at) => close(value, expected[at]));
  await outputSelection(lab, 0, 2, 1); await weightedAlignment(lab, 0, 2, 1); await weightedTrace(lab, 0, 2, 1);
  const before = Object.fromEntries(await Promise.all(['Q', 'K', 'probabilities', 'O'].map(async id => [id, await tensorValues(lab, id)])));
  await control(lab, 'wv00').fill('-2');
  for (const id of ['Q', 'K', 'probabilities']) expect(await tensorValues(lab, id)).toEqual(before[id]);
  expect(await tensorValues(lab, 'O')).not.toEqual(before.O);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await weightedAlignment(lab, 0, 2, 1);
  await resetB(lab, 1); const causalBefore = await tensorValues(lab, 'O');
  await control(lab, 'x020').fill('-4'); await control(lab, 'x021').fill('3');
  expect((await tensorValues(lab, 'O')).slice(0, 4)).toEqual(causalBefore.slice(0, 4));
  await control(lab, 'mode').selectOption('0'); const allBefore = await tensorValues(lab, 'O');
  await control(lab, 'x020').fill('1'); expect((await tensorValues(lab, 'O')).slice(0, 2)).not.toEqual(allBefore.slice(0, 2));
});

test('IV25 B2, unequal widths, keyboard selectors, T1 and clamping expose only active records — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-25', slug);
  await nativeEnd(control(lab, 'B'), '2');
  await nativeEnd(valueView(lab).getByRole('combobox', { name: 'Output batch to inspect', exact: true }), '1');
  await nativeEnd(valueView(lab).getByRole('combobox', { name: 'Output query to inspect', exact: true }), '2');
  await nativeEnd(valueView(lab).getByRole('combobox', { name: 'Output value feature to inspect', exact: true }), '1');
  await weightedAlignment(lab, 1, 2, 1); await weightedTrace(lab, 1, 2, 1);
  await control(lab, 'Dk').selectOption('1'); await weightedAlignment(lab, 1, 2, 1);
  await control(lab, 'Dv').selectOption('1');
  await expect(valueView(lab).getByRole('combobox', { name: 'Output value feature to inspect', exact: true })).toHaveValue('0');
  await weightedAlignment(lab, 1, 2, 0);
  await control(lab, 'T').selectOption('1');
  await expect(valueView(lab).getByRole('combobox', { name: 'Output query to inspect', exact: true })).toHaveValue('0');
  await weightedAlignment(lab, 1, 0, 0); expect(await tensorValues(lab, 'O')).toEqual(await tensorValues(lab, 'V'));
  await control(lab, 'B').selectOption('1'); await weightedAlignment(lab);
  const actual = await records(lab); expect(actual).not.toHaveProperty('o100'); expect(actual).not.toHaveProperty('mix_0_1_0_value');
  await expect(valueView(lab).getByRole('heading', { name: /O\[[^\]]*,[12],/ })).toHaveCount(0);
});

for (let start = 0; start < 33; start += 6) test(`IV25 editable scalar coverage ${start + 1}–${Math.min(start + 6, 33)} of 33 resets trace and answers, including inactive inputs`, async ({ page }) => {
  const lab = await openLab(page, 'IV-25', slug);
  const controls = control(lab, 'B').locator('..').locator('..').locator(':scope > label > [name]');
  await expect(controls).toHaveCount(33);
  const keys = await controls.evaluateAll(elements => elements.map(element => element.getAttribute('name')!));
  for (const key of keys.slice(start, start + 6)) {
    await resetB(lab, 1);
    await weightedTrace(lab, 0, 2, 1);
    const question = lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group').first();
    await question.getByRole('radio').nth(2).check();
    await expect(question.getByRole('status')).toContainText('Correct.');
    const field = control(lab, key), old = Number(await field.inputValue());
    const value = key === 'B' ? 2 : key === 'T' ? 2 : key === 'Dk' || key === 'Dv' ? 1 : key === 'mode' ? 0 : key.startsWith('valid') ? 0 : old === 0 ? 1 : 0;
    if (await field.evaluate(element => element.tagName === 'SELECT')) await field.selectOption(String(value)); else await field.fill(String(value));
    await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0'); await clearedGrades(lab);
    expect((await frame(lab, 'Inputs'))[key]).toBe(value);
  }
});
