import { expect, test } from '@playwright/test';
import { allFiveExercises, openLab, output, selectStep, spoken, uniqueOutputSelectors } from './vector-test-support';

test('IV-09 actual outer products, neuron accumulation, inactive/kink edits and reset — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-09', 'backpropagation-through-a-multi-neuron-layer');
  await uniqueOutputSelectors(lab);
  await expect(lab.getByRole('spinbutton')).toHaveCount(12);
  const summary = lab.getByLabel('Complete results from starting inputs', { exact: true });
  expect(await summary.locator('output[data-output]').evaluateAll(elements => elements.map(element => element.getAttribute('data-output'))))
    .toEqual(['loss', 'prediction', 'dX0', 'dX1']);
  for (const [key, value] of [['loss', '0.0703125'], ['prediction', '0.625'], ['dX0', '-0.375'], ['dX1', '0.28125']]) {
    await expect(output(lab, key)).toHaveText(value);
  }
  for (const [index, value] of ['-0.375', '0.1875', '0.75', '-0.375'].entries()) {
    await expect(output(lab, `tensor_dW_${index}`)).toHaveText(value);
  }
  for (const [index, value] of ['-0.1875', '-0.1875', '-0.09375', '0.375'].entries()) {
    await expect(output(lab, `tensor_dXContributions_${index}`)).toHaveText(value);
  }
  await expect(lab.getByRole('region', { name: 'Hidden-layer shapes and completed gradients: W', exact: true })).toContainText('0.5');
  await expect(output(lab, 'tensor_W_1')).toHaveText('0.5');
  await expect(output(lab, 'tensor_WTranspose_1')).toHaveText('-0.5');
  await allFiveExercises(lab, [1, 0, 2, 1, 2], [
    /same hidden-by-input axes/, /outer-product cell.*0.1875/s,
    /-0.09375.*0.375.*0.28125/s, /Prediction becomes 9\/8/, /left slope 0 and right slope 1/,
  ]);
  await selectStep(lab, 'Accumulate both neurons into input 1');
  await expect(spoken(lab)).toContainText('dX1From0 -0.09375');
  await expect(spoken(lab)).toContainText('dX1From1 0.375');
  await expect(spoken(lab)).toContainText('dX1 0.28125');
  await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(spoken(lab)).toContainText('dX1ViaJacobian 0.28125');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(spoken(lab)).toContainText('Accumulate both neurons into input 1');

  await lab.getByRole('spinbutton', { name: 'Hidden bias b1', exact: true }).fill('0.5');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(spoken(lab)).toContainText('Hidden neuron 0: dot then bias');
  for (const [key, value] of [['prediction', '1.125'], ['loss', '0.0078125'], ['dX0', '0.0625'], ['dX1', '0.03125'], ['tensor_dW_0', '0.125'], ['tensor_dW_1', '-0.0625'], ['tensor_dW_2', '0'], ['tensor_dW_3', '0'], ['tensor_dV_1', '0']]) {
    await expect(output(lab, key)).toHaveText(value);
  }
  await selectStep(lab, 'One scalar half-square loss');
  await expect(spoken(lab)).toContainText('dC 0.125');
  await lab.getByRole('spinbutton', { name: 'Hidden bias b1', exact: true }).fill('2');
  await selectStep(lab, 'Hidden neuron 1: ReLU and local slope');
  await expect(spoken(lab)).toContainText('slope1 0');
  await expect(spoken(lab)).toContainText('mathematical derivative is undefined');
  await expect(output(lab, 'tensor_dW_2')).toHaveText('0');
  await expect(output(lab, 'loss')).toHaveText('0.0078125');

  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Hidden bias b0', exact: true }).fill('-2');
  await lab.getByRole('spinbutton', { name: 'Hidden bias b1', exact: true }).fill('0.5');
  await expect(output(lab, 'prediction')).toHaveText('0.25');
  await expect(output(lab, 'loss')).toHaveText('0.28125');
  for (const key of ['dX0', 'dX1', 'tensor_dW_0', 'tensor_dW_1', 'tensor_dW_2', 'tensor_dW_3']) await expect(output(lab, key)).toHaveText('0');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Scalar target y', exact: true }).fill('0.625');
  await expect(output(lab, 'loss')).toHaveText('0');
  await expect(output(lab, 'tensor_outputJacobian_0')).toHaveText('1');
  await expect(output(lab, 'tensor_outputJacobian_1')).toHaveText('-0.75');
  await lab.getByRole('spinbutton', { name: 'Input coordinate x0', exact: true }).fill('');
  await expect(lab.getByRole('alert')).toContainText('finite number from -20 to 20');
  await expect(output(lab, 'loss')).toHaveCount(0);
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true })).toHaveCount(0);
  await lab.getByRole('spinbutton', { name: 'Input coordinate x0', exact: true }).fill('21');
  await expect(lab.getByRole('alert')).toBeVisible();
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(output(lab, 'loss')).toHaveText('0.0703125');
  await expect(lab.getByRole('spinbutton', { name: 'Hidden bias b1', exact: true })).toHaveValue('2.5');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await uniqueOutputSelectors(lab);
});
