import { test, expect } from '@playwright/test';
import { allFiveExercises, clearedGrades, openLab, output, selectStep, tableRegions, tensorValues, traceSpeech, uniqueOutputSelectors } from './support';

test('IV19 actual adjacent moves, every prefix, initialization, raw source and all five exercises — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-19', 'sequences-order-and-recurrent-state');
  await expect(output(lab, 'finalState')).toHaveText('0.125');
  expect(await tensorValues(lab, 'states')).toEqual([0, 0.5, 1.25, 0.125]);
  await allFiveExercises(lab, [0, 1, 2, 0, 1], [/same parameter identities/, /Linear h1/, /current final state/, /ordered values become/, /Earlier state has no influence/]);
  await expect(lab.getByRole('button', { name: 'Move x0 left', exact: true })).toBeDisabled();
  await expect(lab.getByRole('button', { name: 'Move x2 right', exact: true })).toBeDisabled();
  await selectStep(lab, 'Current: forward time 2');
  const table = lab.getByRole('region', { name: 'Current actual recurrent computation', exact: true }).getByRole('table');
  const defaultRows = [
    ['x0', '1', '0', '0.5', '0', '0.5', '0', '0.5', '0.5', '1'],
    ['x1', '2', '0.5', '1', '0.25', '1.25', '0', '1.25', '1.25', '1'],
    ['x2', '-1', '1.25', '-0.5', '0.625', '0.125', '0', '0.125', '0.125', '1'],
  ];
  for (const [i, row] of defaultRows.entries()) expect(await table.locator('tbody tr').nth(i + 1).locator('td').allTextContents()).toEqual(row);
  await expect(table.locator('tr[aria-current="true"]')).toHaveCount(1);
  await expect(traceSpeech(lab)).toContainText('state 1.25');
  // Keyboard button and native selector traverse the same actual discrete input.
  const move = lab.getByRole('button', { name: 'Move x1 left', exact: true }); await move.focus(); await page.keyboard.press('Enter');
  await expect(lab.locator('#IV-19-order')).toHaveValue('2'); await clearedGrades(lab);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  expect(await tensorValues(lab, 'sourceIds')).toEqual([1, 0, 2]); expect(await tensorValues(lab, 'states')).toEqual([0, 1, 1, 0]);
  await lab.getByRole('button', { name: 'Move x1 right', exact: true }).click();
  expect(await tensorValues(lab, 'states')).toEqual([0, 0.5, 1.25, 0.125]);
  await lab.getByRole('button', { name: 'Move x0 right', exact: true }).click();
  expect(await tensorValues(lab, 'sourceIds')).toEqual([1, 0, 2]);
  await lab.getByRole('button', { name: 'Move x0 left', exact: true }).click();
  await lab.getByRole('button', { name: 'Move x2 left', exact: true }).click();
  expect(await tensorValues(lab, 'sourceIds')).toEqual([0, 2, 1]);
  await lab.getByRole('button', { name: 'Move x2 right', exact: true }).click();
  expect(await tensorValues(lab, 'sourceIds')).toEqual([0, 1, 2]);
  const order = lab.getByRole('combobox', { name: 'Source item order before selecting the active prefix', exact: true });
  const expected = [[0, 0.5, 1.25, 0.125], [0, 0.5, -0.25, 0.875], [0, 1, 1, 0], [0, 1, 0, 0.5], [0, -0.5, 0.25, 1.125], [0, -0.5, 0.75, 0.875]];
  for (let i = 0; i < 6; i++) { await order.selectOption(String(i)); expect(await tensorValues(lab, 'states')).toEqual(expected[i]); }
  await order.selectOption('0');
  await lab.getByRole('combobox', { name: 'Active prefix length T', exact: true }).selectOption('1');
  expect(await tensorValues(lab, 'X')).toEqual([1]); expect(await tensorValues(lab, 'states')).toEqual([0, 0.5]);
  await expect(table.locator('tbody tr')).toHaveCount(2);
  const positions = lab.getByRole('region', { name: 'Current full ordered source positions', exact: true });
  await expect(positions.getByText('Inactive — skipped', { exact: true })).toHaveCount(2);
  await lab.getByRole('button', { name: 'Move x2 left', exact: true }).click(); await lab.getByRole('button', { name: 'Move x2 left', exact: true }).click();
  expect(await tensorValues(lab, 'sourceIds')).toEqual([2, 0, 1]); expect(await tensorValues(lab, 'states')).toEqual([0, -0.5]);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByLabel('Shared recurrent weight wh', { exact: true }).fill('0');
  await order.selectOption('2'); await expect(output(lab, 'finalState')).toHaveText('-0.5');
  await order.selectOption('1'); await expect(output(lab, 'finalState')).toHaveText('1');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByLabel('Explicit initial state h0', { exact: true }).fill('1');
  await order.selectOption('2'); await order.selectOption('0'); expect(await tensorValues(lab, 'states')).toEqual([1, 1, 1.5, 0.25]);
  await lab.getByRole('combobox', { name: 'Active prefix length T', exact: true }).selectOption('1');
  await lab.getByLabel('Source item x2 value (validated even if inactive)', { exact: true }).fill('4.1');
  await expect(lab.getByRole('alert')).toContainText('finite number'); await expect(output(lab, 'finalState')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.locator('#IV-19-h0')).toHaveValue('0'); await expect(lab.locator('#IV-19-order')).toHaveValue('0'); await expect(lab.locator('#IV-19-T')).toHaveValue('3');
  await clearedGrades(lab); await tableRegions(lab); await uniqueOutputSelectors(lab);
  await expect(page.locator('pre').filter({ hasText: 'def derive' }).first()).toBeAttached();
});
