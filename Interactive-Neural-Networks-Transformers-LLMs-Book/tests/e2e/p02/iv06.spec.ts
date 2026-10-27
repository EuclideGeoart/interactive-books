import { expect, test } from '@playwright/test';
import { allFiveExercises, openLab, output, selectStep, spoken, uniqueOutputSelectors } from './dag-test-support';

test('IV-06 editable shared graph, local edges, seek/reset and five corrective exercises — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-06', 'computational-graphs-and-local-derivatives');
  await uniqueOutputSelectors(lab);
  await expect(output(lab, 'loss')).toHaveText('2');
  await expect(output(lab, 'prediction')).toHaveText('3');
  await expect(output(lab, 'node_q')).toHaveText('1');
  await expect(output(lab, 'local_s_left')).toHaveText('1');
  await expect(output(lab, 'local_s_right')).toHaveText('1');
  await expect(lab.getByRole('img', { name: /^Scalar DAG with two distinct square operand edges/ })).toBeVisible();
  await expect(lab.locator('svg [data-node="q"]')).toHaveCount(1);
  await expect(lab.locator('svg [data-edge="s_left"]')).toHaveCount(1);
  await expect(lab.locator('svg [data-edge="s_right"]')).toHaveCount(1);
  await allFiveExercises(lab, [0, 1, 2, 1, 1], [
    /same value.*Each slot/s, /q=w\*x=1/, /factor is right=q=1/, /never reads y/, /linear r branch remains/,
  ]);
  await selectStep(lab, 'Local derivative: s_left');
  await expect(spoken(lab)).toContainText('localFactor 1');
  await expect(lab.getByRole('region', { name: 'IV-06 local derivative table', exact: true }).locator('tr[aria-current="step"]')).toContainText('s_left');
  await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(spoken(lab)).toContainText('Local derivative: s_right');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(spoken(lab)).toContainText('Local derivative: s_left');
  await lab.getByRole('combobox', { name: 'Inspect operand edge', exact: true }).selectOption('q_w');
  await expect(lab.locator('[data-edge-detail="q_w"]')).toContainText('local factor = 2');

  // An edit during a local step restarts the trace and clears old grading.
  await lab.getByRole('spinbutton', { name: 'Target y', exact: true }).fill('4');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
  await expect(spoken(lab)).toContainText('Forward: shared product q');
  await expect(output(lab, 'prediction')).toHaveText('3');
  await expect(output(lab, 'loss')).toHaveText('0.5');
  await expect(output(lab, 'node_error')).toHaveText('-1');
  await expect(output(lab, 'local_loss_error')).toHaveText('-1');
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('status')).toHaveCount(0);
  await selectStep(lab, 'Forward: signed error');
  await expect(spoken(lab)).toContainText('error -1');

  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Weight w', exact: true }).fill('-0.25');
  await expect(output(lab, 'loss')).toHaveText('0.03125');
  await expect(output(lab, 'local_s_left')).toHaveText('-0.5');
  await expect(output(lab, 'local_s_right')).toHaveText('-0.5');
  await selectStep(lab, 'Local derivative: loss_error');
  await expect(spoken(lab)).toContainText('localFactor -0.25');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Weight w', exact: true }).fill('0');
  await lab.getByRole('spinbutton', { name: 'Bias b', exact: true }).fill('0');
  await expect(output(lab, 'local_s_left')).toHaveText('0');
  await expect(output(lab, 'local_s_right')).toHaveText('0');
  await expect(output(lab, 'local_r_q')).toHaveText('1');
  await expect(output(lab, 'loss')).toHaveText('0.5');

  await lab.getByRole('spinbutton', { name: 'Input x', exact: true }).fill('101');
  await expect(lab.getByRole('alert')).toContainText(/finite number from -100 to 100/);
  await expect(output(lab, 'loss')).toHaveCount(0);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveCount(0);
  await lab.getByRole('spinbutton', { name: 'Input x', exact: true }).fill('');
  await expect(lab.getByRole('alert')).toBeVisible();
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(output(lab, 'loss')).toHaveText('2');
  await expect(lab.getByRole('spinbutton', { name: 'Weight w', exact: true })).toHaveValue('0.5');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
});
