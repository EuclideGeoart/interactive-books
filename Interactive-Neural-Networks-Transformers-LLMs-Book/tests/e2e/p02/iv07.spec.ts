import { expect, test } from '@playwright/test';
import { allFiveExercises, openLab, output, selectStep, spoken, uniqueOutputSelectors } from './dag-test-support';

test('IV-07 tied-edge sums, complete reverse trace and cancellation — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-07', 'reverse-mode-chain-rule-and-gradient-accumulation');
  await uniqueOutputSelectors(lab);
  const summary = lab.getByLabel('Complete results from starting inputs', { exact: true });
  await expect(summary.locator('output[data-output]')).toHaveCount(4);
  const summaryKeys = await summary.locator('output[data-output]').evaluateAll(elements => elements.map(element => element.getAttribute('data-output')));
  expect(summaryKeys).toEqual(expect.arrayContaining(['adjQ', 'adjW', 'adjX']));
  await expect(output(lab, 'adjQ')).toHaveText('6');
  await expect(output(lab, 'adjW')).toHaveText('12');
  await expect(output(lab, 'adjX')).toHaveText('3');
  await expect(output(lab, 'node_loss')).toHaveText('2');
  await allFiveExercises(lab, [2, 0, 1, 1, 1], [
    /total loss sensitivity/, /0\+2=2.*\+2=4.*\+2=6/s, /adjW=adjQ\*x=12/, /target subtraction supplies -1/, /cancel exactly to zero/,
  ]);
  await selectStep(lab, 'Reverse: seed loss');
  await expect(spoken(lab)).toContainText('adjLoss 1');
  await expect(spoken(lab)).toContainText('adjQ 0');
  for (const [edge, contribution, after] of [['r_q', '2', '2'], ['s_left', '2', '4'], ['s_right', '2', '6']]) {
    await selectStep(lab, `Reverse edge: ${edge}`);
    await expect(spoken(lab)).toContainText(`contribution ${contribution}`);
    await expect(spoken(lab)).toContainText(`accumulator ${after}`);
    await expect(output(lab, `contribution_${edge}`)).toHaveText(contribution);
    await expect(output(lab, `after_${edge}`)).toHaveText(after);
    await expect(lab.getByRole('region', { name: 'Reverse accumulation table', exact: true }).locator('tr[aria-current="step"]')).toContainText(edge);
  }
  await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(spoken(lab)).toContainText('Reverse edge: q_w');
  await expect(spoken(lab)).toContainText('adjW 12');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(spoken(lab)).toContainText('accumulator 6');

  // Editing at a reverse step creates a new forward trace, not another update.
  await lab.getByRole('spinbutton', { name: 'Weight w', exact: true }).fill('-0.25');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(spoken(lab)).toContainText('Forward: shared product q');
  await expect(output(lab, 'node_loss')).toHaveText('0.03125');
  await expect(output(lab, 'adjQ')).toHaveText('0');
  await expect(output(lab, 'adjW')).toHaveText('0');
  await expect(output(lab, 'adjX')).toHaveText('0');
  const nodes = lab.getByRole('region', { name: 'IV-07 forward node values', exact: true });
  await expect(output(nodes, 'final_adjB')).toHaveText('-0.25');
  for (const [edge, contribution, after] of [['r_q', '-0.25', '-0.25'], ['s_left', '0.125', '-0.125'], ['s_right', '0.125', '0']]) {
    await selectStep(lab, `Reverse edge: ${edge}`);
    await expect(spoken(lab)).toContainText(`contribution ${contribution}`);
    await expect(spoken(lab)).toContainText(`accumulator ${after}`);
    await expect(output(lab, `after_${edge}`)).toHaveText(after);
  }
  await lab.getByRole('combobox', { name: 'Inspect operand edge', exact: true }).selectOption('s_right');
  await expect(lab.locator('[data-edge-detail="s_right"]')).toContainText('Completed reverse contribution = 0.125');
  await expect(lab.locator('[data-edge-detail="s_right"]')).toContainText('accumulator -0.125 → 0');
  await lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group').nth(1).getByRole('radio', { name: '0', exact: true }).check();
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group').nth(1).getByRole('status')).toContainText('Correct.');

  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Weight w', exact: true }).fill('0');
  await lab.getByRole('spinbutton', { name: 'Bias b', exact: true }).fill('0');
  await expect(output(lab, 'adjQ')).toHaveText('-1');
  await expect(output(lab, 'adjW')).toHaveText('-2');
  await expect(output(lab, 'contribution_s_left')).toHaveText('0');
  await expect(output(lab, 'contribution_s_right')).toHaveText('0');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Target y', exact: true }).fill('4');
  await expect(output(lab, 'node_prediction')).toHaveText('3');
  await expect(output(lab, 'node_loss')).toHaveText('0.5');
  await expect(output(lab, 'adjQ')).toHaveText('-3');
  await expect(output(lab, 'adjW')).toHaveText('-6');
  await lab.getByRole('spinbutton', { name: 'Target y', exact: true }).fill('-101');
  await expect(lab.getByRole('alert')).toContainText(/finite number from -100 to 100/);
  await expect(output(lab, 'adjQ')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(output(lab, 'adjQ')).toHaveText('6');
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(lab.getByRole('spinbutton', { name: 'Weight w', exact: true })).toHaveValue('0.5');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
});
