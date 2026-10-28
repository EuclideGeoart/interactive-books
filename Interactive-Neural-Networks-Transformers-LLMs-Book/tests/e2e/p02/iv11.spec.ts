import { expect, test } from '@playwright/test';
import { allFiveExercises, openLab, output, selectStep, spoken, uniqueOutputSelectors } from './vector-test-support';

test('IV-11 actual sweep, selected dyadic arithmetic, zeros, kinks and unresolved h — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-11', 'gradient-checking-and-kinks');
  const diagnostic = lab.getByRole('region', { name: 'Actual epsilon sweep diagnostics', exact: true });
  const table = lab.getByRole('region', { name: 'Epsilon sweep numerical table', exact: true });
  const selected = table.locator('tr[aria-current="true"]');
  const cell = (key: string) => selected.locator(`output[data-output$="_${key}"]`);
  await uniqueOutputSelectors(lab);
  await expect(lab.getByRole('spinbutton')).toHaveCount(3);
  await expect(lab.getByRole('combobox', { name: 'Loss mode', exact: true })).toHaveValue('0');
  const summary = lab.getByLabel('Complete results from starting inputs', { exact: true });
  expect(await summary.locator('output[data-output]').evaluateAll(elements => elements.map(element => element.getAttribute('data-output'))))
    .toEqual(['analyticGradient', 'selectedH', 'loss', 'selectedComparisonValid']);
  await expect(output(lab, 'analyticGradient')).toHaveText('2');
  await expect(output(lab, 'selectedH')).toHaveText('0.125');
  await expect(output(lab, 'selectedComparisonValid')).toHaveText('1');
  await expect(table.getByRole('row')).toHaveCount(18);
  await expect(selected).toHaveCount(1);
  await expect(cell('lossPlus')).toHaveText('0.8009033203125');
  await expect(cell('lossMinus')).toHaveText('0.2930908203125');
  await expect(cell('central')).toHaveText('2.03125');
  await expect(cell('absResidual')).toHaveText('0.03125');
  await expect(cell('truncationMagnitude')).toHaveText('0.03125');
  await expect(diagnostic.getByRole('img')).toHaveCount(1);
  await expect(diagnostic).toContainText('crosses are theoretical quartic truncation magnitudes');
  await expect(diagnostic.locator('svg g').filter({ hasText: 'theoretical truncation magnitude=' })).toHaveCount(17);
  await allFiveExercises(lab, [0, 1, 2, 1, 2], [
    /fresh forward evaluations/, /Do not reuse the baseline loss/, /chosen activation slope 0 is a convention/,
    /finite-precision subtraction/, /composed loss is differentiable/,
  ]);
  await selectStep(lab, 'Selected h: epsilon sweep h=0.125');
  await expect(spoken(lab)).toContainText('central 2.03125');
  await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(lab.getByRole('spinbutton', { name: 'Perturbation epsilon (h)', exact: true })).toHaveValue('0.125');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(spoken(lab)).toContainText('absResidual 0.03125');
  await lab.getByRole('spinbutton', { name: 'Perturbation epsilon (h)', exact: true }).fill('0.1');
  await expect(table.getByRole('row')).toHaveCount(17);
  await expect(selected).toContainText('0.1 — selected h');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');

  await lab.getByRole('spinbutton', { name: 'Perturbation epsilon (h)', exact: true }).fill('1e-16');
  await expect(diagnostic.locator('p[role="status"]')).toContainText('Step unresolved');
  await expect(output(lab, 'selectedComparisonValid')).toHaveText('0');
  await expect(cell('central')).toContainText('Unavailable');
  await expect(cell('absResidual')).toContainText('Unavailable');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('combobox', { name: 'Loss mode', exact: true }).selectOption('1');
  await expect(diagnostic.locator('svg g').filter({ hasText: 'theoretical truncation magnitude=' })).toHaveCount(0);
  await lab.getByRole('spinbutton', { name: 'Parameter theta', exact: true }).fill('0');
  await lab.getByRole('spinbutton', { name: 'Target y', exact: true }).fill('1');
  await expect(diagnostic.locator('p[role="status"]')).toContainText('Activation boundary');
  await expect(output(lab, 'selectedComparisonValid')).toHaveText('0');
  await expect(cell('central')).toHaveText('-0.46875');
  await expect(cell('absResidual')).toContainText('Unavailable');
  await expect(cell('truncationMagnitude')).toHaveText('Not a quartic loss');
  await lab.getByRole('spinbutton', { name: 'Parameter theta', exact: true }).fill('0.0625');
  await expect(cell('central')).toHaveText('-0.6796875');
  await expect(diagnostic.locator('p[role="status"]')).toContainText('Activation boundary');
  await lab.getByRole('spinbutton', { name: 'Parameter theta', exact: true }).fill('0.125');
  await expect(cell('central')).toHaveText('-0.875');
  await expect(cell('absResidual')).toContainText('Unavailable');

  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Parameter theta', exact: true }).fill('0');
  await lab.getByRole('spinbutton', { name: 'Target y', exact: true }).fill('1');
  await expect(cell('absResidual')).toHaveText('0');
  await expect(output(lab, 'selectedComparisonValid')).toHaveText('1');
  await expect(diagnostic.locator('svg g').filter({ hasText: /stored absolute residual=0(?:;|$)/ }).locator('rect')).toHaveCount(17);
  await expect(diagnostic).toContainText(/stored zero residual/);
  await lab.getByRole('spinbutton', { name: 'Perturbation epsilon (h)', exact: true }).fill('0');
  await expect(lab.getByRole('alert')).toContainText('finite number');
  await expect(output(lab, 'selectedH')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(output(lab, 'selectedH')).toHaveText('0.125');
  await expect(output(lab, 'selectedComparisonValid')).toHaveText('1');
  await uniqueOutputSelectors(lab);
});
