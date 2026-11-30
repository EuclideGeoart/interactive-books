import { test, expect } from '@playwright/test';
import { allFiveExercises, clearedGrades, close, control, EPS_BUDGET, frame, nativeEnd, number, openLab, preset, probabilityAlignment, projectionAlignment, records, resetDefaults, responsiveTables, scoreAlignment, shape, table, tensorText, tensorValues, trace, traceSpeech, uniqueOutputSelectors, view } from './support';

const slug = 'masking-and-numerically-stable-softmax';
const causal = [[true, false, false], [true, true, false], [true, true, true]];
const allKeys = [[true, true, true], [true, true, true], [true, true, true]];
const padding = [[true, false, true], [true, false, true], [true, false, true]];
const combined = [[true, false, false], [true, false, false], [true, false, true]];

test('IV24 causal ratios, actual row/trace operands, all five grades and live denominator edits — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-24', slug);
  // Owner's direct exponential-ratio identities, not a second stable-softmax implementation.
  const r = Math.exp(1 / Math.sqrt(2));
  const expected = [1, 0, 0, 1 / (1 + r), r / (1 + r), 0, 1 / (2 + r), 1 / (2 + r), r / (2 + r)];
  const actual = await tensorValues(lab, 'probabilities');
  actual.forEach((value, index) => expected[index] === 0 ? expect(value).toBe(0) : close(value, expected[index]));
  await projectionAlignment(lab, 0); await scoreAlignment(lab, 0, 0); await probabilityAlignment(lab, causal);
  await allFiveExercises(lab, [1, 2, 2, 0, 0], [/mask selects permitted key columns/, /key 2 is forbidden/, /Sum the stored terms in increasing key order/, /exact real arithmetic/, /rejects the whole derivation/]);
  await nativeEnd(view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true }), '2');
  await trace(lab, 'Batch 0: masked key-axis softmax for query 2'); await clearedGrades(lab);
  const rowRecords = await records(lab);
  expect(await frame(lab, 'Outputs')).toEqual(Object.fromEntries(Object.entries(rowRecords).filter(([key]) => key.startsWith('row_0_2_')).map(([key, value]) => [key.slice('row_0_2_'.length), value])));
  expect(await frame(lab, 'Inputs')).toEqual({ b: 0, i: 2, mode: 1, shift: 0, score0: 1 / Math.sqrt(2), score1: 1 / Math.sqrt(2), score2: 2 / Math.sqrt(2), allowed0: 1, allowed1: 1, allowed2: 1 });
  await expect(traceSpeech(lab)).toContainText('denominator ');
  await expect(table(lab, 'batch 0 query 2 stable softmax arithmetic').locator('tr[aria-current="true"]')).toHaveCount(3);
  await probabilityAlignment(lab, causal, 0, 2); await scoreAlignment(lab, 0, 2);
  await view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true }).selectOption('0');
  await expect(table(lab, 'batch 0 probability heatmap and allowed cells').locator('tr[aria-current="true"] th')).toHaveText('Query 0 (selected)');
  // The independent trace still points at query 2; query 0 must not inherit its highlight.
  await expect(table(lab, 'batch 0 query 0 stable softmax arithmetic').locator('tr[aria-current="true"]')).toHaveCount(0);
  await control(lab, 'mode').selectOption('0'); await control(lab, 'x000').fill('0');
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group').nth(2).locator('legend')).toContainText('terms are [1, 1, 1]');
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group').nth(2).getByRole('radio').nth(2).locator('..')).toHaveText('3');
  await lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group').nth(2).getByRole('radio').nth(2).check();
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group').nth(2).getByRole('status')).toContainText('1 + 1 + 1 = 3');
  expect(await number(lab, 'row_0_0_denominator')).toBe(3);
  expect((await tensorValues(lab, 'probabilities')).slice(0, 3)).toEqual([1 / 3, 1 / 3, 1 / 3]);
  await probabilityAlignment(lab, allKeys);
  await control(lab, 'x000').fill('2'); await clearedGrades(lab);
  expect(await number(lab, 'row_0_0_denominator')).not.toBe(3);
  await probabilityAlignment(lab, allKeys);
  await resetDefaults(lab, true); await uniqueOutputSelectors(lab);
});

test('IV24 every mask family, shared batch validity, retained queries and current row shrinks without stale data — unexecuted', async ({ page }) => {
  test.setTimeout(120_000);
  const lab = await openLab(page, 'IV-24', slug);
  await control(lab, 'valid1').selectOption('0');
  await probabilityAlignment(lab, causal);
  await control(lab, 'mode').selectOption('0'); await probabilityAlignment(lab, allKeys);
  await control(lab, 'mode').selectOption('2'); await probabilityAlignment(lab, padding);
  await view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true }).selectOption('1');
  await probabilityAlignment(lab, padding, 0, 1);
  await expect(table(lab, 'batch 0 probability heatmap and allowed cells').locator('tr[aria-current="true"] th')).toHaveText('Query 1 (selected)');
  await control(lab, 'mode').selectOption('3'); await probabilityAlignment(lab, combined, 0, 1);
  await nativeEnd(control(lab, 'B'), '2');
  await nativeEnd(view(lab).getByRole('combobox', { name: 'Batch to inspect', exact: true }), '1');
  await nativeEnd(view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true }), '2');
  await expect(view(lab).getByRole('status')).toContainText('Showing batch 1, query 2 against all 3 active keys');
  await probabilityAlignment(lab, combined, 1, 2); await scoreAlignment(lab, 1, 2); await projectionAlignment(lab, 1);
  await trace(lab, 'Batch 1: masked key-axis softmax for query 2');
  await expect(table(lab, 'batch 1 query 2 stable softmax arithmetic').locator('tr[aria-current="true"]')).toHaveCount(3);
  await control(lab, 'shift').fill('10000');
  await preset(lab).click();
  for (const [key, value] of Object.entries({ B: '1', T: '3', Dk: '2', Dv: '2', mode: '3', valid1: '0', shift: '10000' })) await expect(control(lab, key)).toHaveValue(value);
  await expect(view(lab).getByRole('combobox', { name: 'Batch to inspect', exact: true })).toHaveValue('0');
  await probabilityAlignment(lab, combined, 0, 2); await projectionAlignment(lab, 0);
  await control(lab, 'T').selectOption('2');
  await expect(view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true })).toHaveValue('1');
  await probabilityAlignment(lab, [[true, false], [true, false]], 0, 1);
  await shape(lab, 'probabilities', 'B=1 × Query=2 × Key=2', 4);
  await control(lab, 'T').selectOption('1'); await control(lab, 'Dk').selectOption('1'); await control(lab, 'Dv').selectOption('1');
  await expect(view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true })).toHaveValue('0');
  await expect(view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true }).getByRole('option')).toHaveCount(1);
  await expect(view(lab).getByRole('heading', { name: /batch 1|query [12]/i })).toHaveCount(0);
  await shape(lab, 'probabilities', 'B=1 × Query=1 × Key=1', 1); await probabilityAlignment(lab, [[true]]);
  await expect(lab.getByLabel('Calculation step', { exact: true }).getByRole('option')).toHaveCount(6);
  const o = await records(lab); expect(o).not.toHaveProperty('p001'); expect(o).not.toHaveProperty('row_0_1_denominator');
  await resetDefaults(lab, true); await responsiveTables(page, lab);
});

test('IV24 large common translations respect the predeclared owner bound and causal prefix excludes future edits — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-24', slug);
  const baseline = await tensorValues(lab, 'probabilities'), scores = await tensorValues(lab, 'scores');
  const mask = await tensorText(lab, 'allowed');
  for (const shift of [10000, -10000]) {
    await control(lab, 'shift').fill(String(shift));
    const shifted = await tensorValues(lab, 'probabilities'), logits = await tensorValues(lab, 'logits');
    expect(await tensorValues(lab, 'scores')).toEqual(scores);
    expect(await tensorText(lab, 'allowed')).toEqual(mask);
    for (let i = 0; i < 3; i++) {
      const allowedLogits = logits.slice(i * 3, i * 3 + 3).filter((_, j) => causal[i][j]);
      const bound = EPS_BUDGET + 8 * Number.EPSILON * (1 + Math.max(...allowedLogits.map(Math.abs)));
      for (let j = 0; j < 3; j++) {
        const at = i * 3 + j;
        if (!causal[i][j]) expect(shifted[at]).toBe(0);
        else expect(Math.abs(shifted[at] - baseline[at])).toBeLessThanOrEqual(bound);
      }
      await view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true }).selectOption(String(i));
      await probabilityAlignment(lab, causal, 0, i);
    }
  }
  await control(lab, 'shift').fill('0');
  await control(lab, 'x020').fill('-4'); await control(lab, 'x021').fill('4');
  expect((await tensorValues(lab, 'probabilities')).slice(0, 6)).toEqual(baseline.slice(0, 6));
  expect(await number(lab, 'score012')).not.toBe(scores[5]);
  await view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true }).selectOption('1');
  await probabilityAlignment(lab, causal, 0, 1);
  await control(lab, 'shift').fill('10000.1'); await expect(lab.getByRole('alert')).toContainText('finite number from -10000 to 10000');
  await expect(view(lab)).toHaveCount(0); await control(lab, 'shift').fill('0'); await probabilityAlignment(lab, causal);
});

test('IV24 fully masked whole-result unavailability, recovery and distinct allowed-underflow zeros — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-24', slug);
  const unavailable = async () => {
    await expect(lab.getByRole('alert')).toContainText('FULLY_MASKED_ROW');
    await expect(lab.getByRole('alert')).toContainText('Batch 0, query 0');
    await expect(view(lab)).toHaveCount(0); await expect(lab.locator('.tensor-inspector')).toHaveCount(0);
    await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveCount(0);
    await expect(lab.locator('output[data-output]')).toHaveCount(0);
    await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true })).toHaveCount(0);
  };
  await control(lab, 'mode').selectOption('3'); await control(lab, 'valid0').selectOption('0'); await unavailable();
  await control(lab, 'mode').selectOption('1'); await probabilityAlignment(lab, causal); // Causal mode ignores validity.
  await control(lab, 'mode').selectOption('2');
  await probabilityAlignment(lab, [[false, true, true], [false, true, true], [false, true, true]]);
  await control(lab, 'valid1').selectOption('0'); await control(lab, 'valid2').selectOption('0'); await unavailable();
  await control(lab, 'mode').selectOption('0'); await probabilityAlignment(lab, allKeys); // All-key mode also ignores validity.
  await control(lab, 'mode').selectOption('2'); await unavailable();
  await control(lab, 'valid0').selectOption('1');
  await probabilityAlignment(lab, [[true, false, false], [true, false, false], [true, false, false]]);
  await resetDefaults(lab, true);
  await control(lab, 'mode').selectOption('0');
  // Owner's allowed domain admits score gaps beyond binary64's exponential range.
  for (const [key, value] of Object.entries({ x000: 4, x001: 4, x010: -4, x011: -4, x020: -4, x021: -4,
    wq00: 4, wq01: 4, wq10: 4, wq11: 4, wk00: 4, wk01: 4, wk10: 4, wk11: 4 })) await control(lab, key).fill(String(value));
  expect((await tensorValues(lab, 'probabilities')).slice(0, 3)).toEqual([1, 0, 0]);
  await probabilityAlignment(lab, allKeys);
  const zero = table(lab, 'batch 0 probability heatmap and allowed cells').locator('tbody tr').first().locator('td').nth(1);
  await expect(zero).toHaveAttribute('data-allowed', 'true'); await expect(zero).toHaveText('Allowed: p=0 (underflow)');
  await resetDefaults(lab, true); await probabilityAlignment(lab, causal);
  await expect(table(lab, 'batch 0 probability heatmap and allowed cells').locator('tbody tr').first().locator('td').nth(1)).toHaveText('Forbidden: p=0');
});
