import { expect, test } from '@playwright/test';
import fixture from '../../../fixtures/p02/iv13.json' with { type: 'json' };
import { allFiveExercises, openLab, output, selectStep, spoken, uniqueOutputSelectors } from './vector-test-support';

test('IV-13 visible old/new optimizer memory, Adam corrections and complete reset — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-13', 'momentum-adam-and-optimizer-state');
  await uniqueOutputSelectors(lab);
  await expect(lab.getByRole('spinbutton')).toHaveCount(7);
  await expect(lab.getByRole('combobox', { name: 'Optimizer method', exact: true })).toHaveValue('0');
  await expect(output(lab, 'finalW')).toHaveText('0.703125');
  await expect(output(lab, 'finalLoss')).toHaveText(String(2025 / 8192));
  await expect(output(lab, 'path_1_w')).toHaveText('0.875');
  await expect(output(lab, 'path_1_loss')).toHaveText('0.3828125');
  await allFiveExercises(lab, [2, 0, 1, 2, 1], [
    /previous gradients/, /no \(1-beta\) dampening/, /epsilon outside the root/,
    /clears all memory/, /velocity=\(1\/2\)\*1\+0=1\/2/,
  ]);
  await selectStep(lab, 'Classic momentum update 2');
  await expect(output(lab, 'trace_currentW')).toHaveText('0.875');
  await expect(output(lab, 'trace_nextW')).toHaveText('0.703125');
  await expect(output(lab, 'trace_update_2_oldVelocity')).toHaveText('1');
  await expect(output(lab, 'trace_update_2_velocity')).toHaveText('1.375');
  await expect(output(lab, 'trace_update_2_t')).toHaveText('0');
  await expect(lab.getByRole('spinbutton', { name: 'Starting parameter w', exact: true })).toHaveValue('1');
  await expect(spoken(lab)).toContainText('velocity 1.375');

  await lab.getByRole('combobox', { name: 'Optimizer method', exact: true }).selectOption('1');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(output(lab, 'trace_currentW')).toHaveText('1');
  await expect(output(lab, 'path_1_w')).toHaveText(String(8 / 9));
  await selectStep(lab, 'Standard Adam update 1');
  for (const [key, value] of [['oldM', '0'], ['oldV', '0'], ['oldT', '0'], ['m', '0.5'], ['v', '0.5'], ['t', '1'], ['mHat', '1'], ['vHat', '1'], ['denominator', '1.125']]) {
    await expect(output(lab, `trace_update_1_${key}`)).toHaveText(value);
  }
  await selectStep(lab, 'Standard Adam update 2');
  await expect(output(lab, 'trace_update_2_oldM')).toHaveText('0.5');
  await expect(output(lab, 'trace_update_2_oldV')).toHaveText('0.5');
  await expect(output(lab, 'trace_update_2_oldT')).toHaveText('1');
  await expect(output(lab, 'trace_update_2_t')).toHaveText('2');
  await expect(output(lab, 'trace_update_2_correction1')).toHaveText('0.75');
  await expect(output(lab, 'trace_update_2_correction2')).toHaveText('0.75');
  for (const [key, interval] of [
    ['rootVHat', fixture.adamSecond.sqrtVHat], ['denominator', fixture.adamSecond.denominator],
    ['delta', fixture.adamSecond.delta], ['nextW', fixture.adamSecond.w], ['fullLossAfter', fixture.adamSecond.loss],
  ] as const) {
    const value = Number(await output(lab, `trace_update_2_${key}`).textContent());
    expect(value).toBeGreaterThan(Number(interval[0])); expect(value).toBeLessThan(Number(interval[1]));
  }
  await lab.getByRole('spinbutton', { name: 'Learning rate eta', exact: true }).fill('0');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(output(lab, 'finalW')).toHaveText('1');
  await expect(output(lab, 'finalLoss')).toHaveText('0.5');
  await selectStep(lab, 'Standard Adam update 2');
  await expect(output(lab, 'trace_update_2_m')).toHaveText('0.75');
  await expect(output(lab, 'trace_update_2_v')).toHaveText('0.75');
  await expect(output(lab, 'trace_update_2_t')).toHaveText('2');
  await lab.getByRole('spinbutton', { name: 'Starting parameter w', exact: true }).fill('0');
  await expect(output(lab, 'finalW')).toHaveText('0');
  await selectStep(lab, 'Standard Adam update 1');
  await expect(output(lab, 'trace_update_1_m')).toHaveText('0');
  await expect(output(lab, 'trace_update_1_v')).toHaveText('0');
  await expect(output(lab, 'trace_update_1_denominator')).toHaveText('0.125');

  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Learning rate eta', exact: true }).fill('1');
  await expect(output(lab, 'path_1_w')).toHaveText('0');
  await expect(output(lab, 'path_1_loss')).toHaveText('0');
  await expect(output(lab, 'path_2_w')).toHaveText('-0.5');
  await expect(output(lab, 'path_2_loss')).toHaveText('0.125');
  await lab.getByRole('spinbutton', { name: 'Adam first-moment retention beta1', exact: true }).fill('1');
  await expect(lab.getByRole('alert')).toContainText('finite number');
  await expect(output(lab, 'finalW')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(lab.getByRole('combobox', { name: 'Optimizer method', exact: true })).toHaveValue('0');
  await expect(lab.getByRole('spinbutton', { name: 'Starting parameter w', exact: true })).toHaveValue('1');
  await expect(lab.getByRole('spinbutton', { name: 'Learning rate eta', exact: true })).toHaveValue('0.125');
  await expect(lab.getByRole('spinbutton', { name: 'Momentum retention beta', exact: true })).toHaveValue('0.5');
  await expect(lab.getByRole('spinbutton', { name: 'Adam first-moment retention beta1', exact: true })).toHaveValue('0.5');
  await expect(lab.getByRole('spinbutton', { name: 'Adam second-moment retention beta2', exact: true })).toHaveValue('0.5');
  await expect(lab.getByRole('spinbutton', { name: 'Adam epsilon (outside square root)', exact: true })).toHaveValue('0.125');
  await expect(lab.getByRole('spinbutton', { name: 'Number of updates', exact: true })).toHaveValue('2');
  await expect(output(lab, 'finalW')).toHaveText('0.703125');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await uniqueOutputSelectors(lab);
});
