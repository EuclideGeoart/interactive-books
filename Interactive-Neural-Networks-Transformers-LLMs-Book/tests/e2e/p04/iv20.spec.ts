import { test, expect } from '@playwright/test';
import { allFiveExercises, clearedGrades, metric, number, openLab, output, selectStep, tableRegions, tensorValues, traceSpeech, uniqueOutputSelectors } from './support';

test('IV20 full/truncated meaning, true sums, boundary stop, fresh full update, reset and all five exercises — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-20', 'recurrent-networks-and-backpropagation-through-time');
  await expect(output(lab, 'initialLoss')).toHaveText(String(49 / 128));
  await expect(lab.locator('[data-gradient-policy="full"]')).toContainText('full original sequence loss');
  expect(await tensorValues(lab, 'gradients')).toEqual([-7 / 32, -21 / 16, -49 / 32, -7 / 64, -7 / 8]);
  expect(await tensorValues(lab, 'updatedParameters')).toEqual([135 / 256, 85 / 128, 49 / 256, 519 / 512, 7 / 64]);
  expect(await tensorValues(lab, 'updated_states')).toEqual([0, 23 / 32, 7059 / 4096, 423887 / 524288]);
  const freshResidual = -19077975 / 268435456; expect(await number(lab, 'finalLoss')).toBe(freshResidual * freshResidual / 2);
  await allFiveExercises(lab, [0, 1, 0, 2, 1], [/same wx identity/, /dividing by 2 gives 49[/]128/, /stored shared sum/, /nonzero boundary adjoint/, /fresh complete forward calculation/]);
  await selectStep(lab, 'Reverse time 2: add shared parameter contributions');
  await expect(traceSpeech(lab)).toContainText('runningWx 0'); await expect(traceSpeech(lab)).toContainText('runningWh -1.3125');
  const reverse = lab.getByRole('region', { name: 'Reverse old-parameter contributions and running shared sums', exact: true }).getByRole('table');
  await expect(reverse.locator('tbody tr')).toHaveCount(3);
  const defaultReverse = [
    [-7/8, 1, -7/8, -1, 5/4, 0.5, 0.5, 7/8, -35/32, -7/8, 7/8, -35/32, -7/8, -7/16, -7/16],
    [-7/16, 1, -7/16, 2, 0.5, 0.5, 0.5, -7/8, -7/32, -7/16, 0, -21/16, -21/16, -7/32, -7/32],
    [-7/32, 1, -7/32, 1, 0, 0.5, 0.5, -7/32, 0, -7/32, -7/32, -21/16, -49/32, -7/64, -7/64],
  ];
  for (const [i, row] of defaultReverse.entries()) expect((await reverse.locator('tbody tr').nth(i).locator('td').allTextContents()).map(Number)).toEqual(row);
  const updateRows = lab.getByRole('region', { name: 'Complete simultaneous parameter update', exact: true }).locator('tbody tr');
  const old = [0.5, 0.5, 0, 1, 0], gradient = await tensorValues(lab, 'gradients'), next = await tensorValues(lab, 'updatedParameters');
  for (let i = 0; i < 5; i++) expect((await updateRows.nth(i).locator('td').allTextContents()).map(Number)).toEqual([old[i], gradient[i], 0.125, gradient[i] / 8, next[i]]);
  await expect(reverse.locator('tr[aria-current="true"] th')).toHaveText('2');
  await lab.getByRole('combobox', { name: 'Backward horizon (last steps differentiated)', exact: true }).selectOption('1');
  await clearedGrades(lab); await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(lab.locator('[data-gradient-policy="truncated"]')).toContainText('hold the current saved boundary h_cut constant');
  await expect(output(lab, 'initialLoss')).toHaveText(String(49 / 128)); await expect(output(lab, 'usedHorizon')).toHaveText('1'); await expect(output(lab, 'cut')).toHaveText('2');
  await expect(await metric(lab, 'dWx')).toHaveText('0.875'); await expect(await metric(lab, 'boundaryAdjoint')).toHaveText('-0.4375'); await expect(await metric(lab, 'dH0')).toHaveText('0');
  expect(await tensorValues(lab, 'dX')).toEqual([0, 0, -7 / 16]); expect(await tensorValues(lab, 'dH')).toEqual([0, 0, -7 / 16, -7 / 8]);
  await expect(reverse.locator('tbody tr')).toHaveCount(1);
  // The displayed final loss uses a FRESH FULL chain, not the saved cut state.
  const updated = await tensorValues(lab, 'updatedParameters'), actual = await tensorValues(lab, 'updated_states');
  let h = 0; const independentlyRecomputed = [0];
  for (const x of [1, 2, -1]) { h = updated[0] * x + updated[1] * h + updated[2]; independentlyRecomputed.push(h); }
  expect(actual).toEqual(independentlyRecomputed); expect(actual[2]).not.toBe(1.25);
  const e = updated[3] * h + updated[4] - 1; expect(await number(lab, 'finalLoss')).toBe(e * e / 2);
  await selectStep(lab, 'Stop propagation at the saved boundary'); await expect(traceSpeech(lab)).toContainText('boundaryAdjoint -0.4375');
  await expect(lab.locator('#IV-20-wx')).toHaveValue('0.5'); await expect(lab.locator('#IV-20-wh')).toHaveValue('0.5');
  await lab.getByLabel('Learning rate eta for one simultaneous update', { exact: true }).fill('0');
  expect(await tensorValues(lab, 'updatedParameters')).toEqual([0.5, 0.5, 0, 1, 0]); expect(await tensorValues(lab, 'updated_states')).toEqual([0, 0.5, 1.25, 0.125]);
  await expect(output(lab, 'finalLoss')).toHaveText(String(49 / 128));
  await lab.getByRole('combobox', { name: 'Active prefix length T', exact: true }).selectOption('1');
  await lab.getByRole('combobox', { name: 'Backward horizon (last steps differentiated)', exact: true }).selectOption('3');
  await expect(output(lab, 'usedHorizon')).toHaveText('1'); await expect(output(lab, 'cut')).toHaveText('0');
  await expect(lab.locator('[data-gradient-policy="full"]')).toBeVisible(); expect(await tensorValues(lab, 'initial_states')).toEqual([0, 0.5]);
  await lab.getByLabel('Fixed real target y', { exact: true }).fill('2.1'); await expect(lab.getByRole('alert')).toContainText('finite number');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.locator('#IV-20-horizon')).toHaveValue('3'); await expect(lab.locator('#IV-20-eta')).toHaveValue('0.125'); await expect(lab.locator('#IV-20-T')).toHaveValue('3');
  await clearedGrades(lab); await tableRegions(lab); await uniqueOutputSelectors(lab);
});
