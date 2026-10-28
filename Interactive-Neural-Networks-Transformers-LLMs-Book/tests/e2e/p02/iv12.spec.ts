import { expect, test } from '@playwright/test';
import { allFiveExercises, openLab, output, selectStep, spoken, uniqueOutputSelectors } from './vector-test-support';

test('IV-12 full-batch versus ordered single-sample paths, fresh losses and starting controls — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-12', 'gradient-descent-sgd-and-mini-batches');
  await uniqueOutputSelectors(lab);
  await expect(lab.getByRole('spinbutton')).toHaveCount(3);
  await expect(lab.getByRole('combobox', { name: 'Batch size', exact: true })).toHaveValue('2');
  const summary = lab.getByLabel('Complete results from starting inputs', { exact: true });
  expect(await summary.locator('output[data-output]').evaluateAll(elements => elements.map(element => element.getAttribute('data-output'))))
    .toEqual(['finalW', 'finalLoss', 'initialLoss', 'totalLossChange']);
  await expect(output(lab, 'finalW')).toHaveText('0.171875');
  await expect(output(lab, 'finalLoss')).toHaveText(String(3293 / 16384));
  await expect(output(lab, 'path_0_loss')).toHaveText('0.25');
  await expect(output(lab, 'path_1_w')).toHaveText('0.125');
  await expect(output(lab, 'path_1_loss')).toHaveText('0.20703125');
  await allFiveExercises(lab, [1, 0, 2, 0, 1], [
    /whole number of examples/, /raw selected sum once/, /Subtract the signed amount/,
    /reverse order/, /nonzero minimum/,
  ]);
  await selectStep(lab, 'Update 2: samples 0, 1');
  await expect(output(lab, 'trace_currentW')).toHaveText('0.125');
  await expect(output(lab, 'trace_nextW')).toHaveText('0.171875');
  await expect(output(lab, 'trace_update_2_batchGradientSum')).toHaveText('-0.375');
  await expect(output(lab, 'trace_update_2_divisor')).toHaveText('2');
  await expect(output(lab, 'trace_update_2_gradient')).toHaveText('-0.1875');
  await expect(spoken(lab)).toContainText('nextW 0.171875');
  await expect(lab.getByRole('spinbutton', { name: 'Starting parameter w', exact: true })).toHaveValue('0');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(output(lab, 'trace_currentW')).toHaveText('0');
  await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Learning rate eta', exact: true }).fill('0');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(output(lab, 'finalW')).toHaveText('0');
  await expect(output(lab, 'finalLoss')).toHaveText('0.25');

  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('combobox', { name: 'Batch size', exact: true }).selectOption('1');
  await expect(output(lab, 'path_1_w')).toHaveText('0.25');
  await expect(output(lab, 'path_1_loss')).toHaveText('0.203125');
  await expect(output(lab, 'path_2_w')).toHaveText('0');
  await selectStep(lab, 'Update 1: samples 0');
  await expect(output(lab, 'trace_update_1_batchLoss')).toHaveText('0.5');
  await expect(output(lab, 'trace_update_1_fullLossAfter')).toHaveText('0.203125');
  await selectStep(lab, 'Update 2: samples 1');
  await expect(output(lab, 'trace_update_2_batchLoss')).toHaveText('0.125');
  await expect(output(lab, 'trace_update_2_fullLossAfter')).toHaveText('0.25');
  await lab.getByRole('combobox', { name: 'Single-sample order', exact: true }).selectOption('1');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(output(lab, 'path_1_w')).toHaveText('0');
  await expect(output(lab, 'path_2_w')).toHaveText('0.25');
  await expect(output(lab, 'finalLoss')).toHaveText('0.203125');
  await lab.getByRole('spinbutton', { name: 'Number of updates', exact: true }).fill('1.5');
  await expect(lab.getByRole('alert')).toContainText('integer');
  await expect(output(lab, 'finalW')).toHaveCount(0);

  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Learning rate eta', exact: true }).fill('1');
  await expect(output(lab, 'path_1_loss')).toHaveText('0.3125');
  await expect(output(lab, 'path_2_loss')).toHaveText('0.453125');
  await expect(output(lab, 'totalLossChange')).toHaveText('0.203125');
  await lab.getByRole('spinbutton', { name: 'Number of updates', exact: true }).fill('1');
  await lab.getByRole('spinbutton', { name: 'Starting parameter w', exact: true }).fill('10');
  await lab.getByRole('spinbutton', { name: 'Learning rate eta', exact: true }).fill('2');
  await expect(output(lab, 'finalW')).toHaveText('-39');
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(lab.getByRole('spinbutton', { name: 'Starting parameter w', exact: true })).toHaveValue('10');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(output(lab, 'finalW')).toHaveText('0.171875');
  await expect(lab.getByRole('combobox', { name: 'Batch size', exact: true })).toHaveValue('2');
  await expect(lab.getByRole('combobox', { name: 'Single-sample order', exact: true })).toHaveValue('0');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await uniqueOutputSelectors(lab);
});
