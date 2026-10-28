import { expect, test } from '@playwright/test';
import { allFiveExercises, openLab, output, selectStep, spoken, uniqueOutputSelectors } from './vector-test-support';

test('IV-10 raw sample tables, objective scaling, independent VJP/JVP and trace edits — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-10', 'jacobians-vjps-and-batch-gradients');
  await uniqueOutputSelectors(lab);
  await expect(lab.getByRole('spinbutton')).toHaveCount(18);
  await expect(lab.getByRole('combobox', { name: 'Batch objective reduction', exact: true })).toHaveValue('1');
  const summary = lab.getByLabel('Complete results from starting inputs', { exact: true });
  expect(await summary.locator('output[data-output]').evaluateAll(elements => elements.map(element => element.getAttribute('data-output'))))
    .toEqual(['loss', 'reductionFactor', 'vjp0', 'jvp0']);
  for (const [key, value] of [['loss', '9.28125'], ['reductionFactor', '0.5'], ['vjp0', '-1'], ['jvp0', '-1.5']]) await expect(output(lab, key)).toHaveText(value);
  for (const [id, values] of [
    ['P', ['5.5', '-0.25', '1.5', '1.25']],
    ['perSampleDW', ['5.5', '11', '-1.25', '-2.5', '-0.5', '0.5', '-2.25', '2.25']],
    ['dW', ['2.5', '5.75', '-1.75', '-0.125']], ['dB', ['3', '0.5']],
    ['dX', ['3.375', '5.1875', '-0.875', '1.0625']],
    ['vjp', ['-1', '3']], ['vjpColumn', ['-1', '3']], ['jvp', ['-1.5', '-1']],
  ] as const) for (const [index, value] of values.entries()) await expect(output(lab, `tensor_${id}_${index}`)).toHaveText(value);
  await expect(output(lab, 'tensor_W_1')).toHaveText('2');
  await expect(output(lab, 'tensor_WRow_1')).toHaveText('-1');
  await allFiveExercises(lab, [1, 1, 2, 0, 1], [
    /contracts the output axis/, /-1.25.*precedes sample reduction/s,
    /11.5.*0.5.*5.75/s, /dW, dB and dX/, /residual rows E/,
  ]);
  await selectStep(lab, 'Raw sample 0: weight gradient [0,1]');
  await expect(spoken(lab)).toContainText('sampleDW001 11');
  await selectStep(lab, 'Accumulate shared weight [0,1] over samples');
  await expect(spoken(lab)).toContainText('sumDW01 11.5');
  await expect(spoken(lab)).toContainText('dW01 5.75');
  await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(spoken(lab)).toContainText('Reduce broadcast bias gradient 0');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(spoken(lab)).toContainText('dW01 5.75');

  await lab.getByRole('combobox', { name: 'Batch objective reduction', exact: true }).selectOption('0');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(spoken(lab)).toContainText('Convert column-map weights to row-batch weights');
  await expect(output(lab, 'loss')).toHaveText('18.5625');
  await expect(output(lab, 'reductionFactor')).toHaveText('1');
  for (const [id, values] of [
    ['P', ['5.5', '-0.25', '1.5', '1.25']],
    ['perSampleDW', ['5.5', '11', '-1.25', '-2.5', '-0.5', '0.5', '-2.25', '2.25']],
    ['dW', ['5', '11.5', '-3.5', '-0.25']], ['dB', ['6', '1']],
    ['dX', ['6.75', '10.375', '-1.75', '2.125']],
  ] as const) for (const [index, value] of values.entries()) await expect(output(lab, `tensor_${id}_${index}`)).toHaveText(value);
  await lab.getByRole('spinbutton', { name: 'Independent VJP row seed g0', exact: true }).fill('0');
  await lab.getByRole('spinbutton', { name: 'Independent VJP row seed g1', exact: true }).fill('0');
  await expect(output(lab, 'vjp0')).toHaveText('0');
  await expect(output(lab, 'tensor_vjp_1')).toHaveText('0');
  await expect(output(lab, 'loss')).toHaveText('18.5625');
  await expect(output(lab, 'tensor_dW_1')).toHaveText('11.5');
  await lab.getByRole('spinbutton', { name: 'Independent JVP column direction v0', exact: true }).fill('0');
  await lab.getByRole('spinbutton', { name: 'Independent JVP column direction v1', exact: true }).fill('0');
  await expect(output(lab, 'jvp0')).toHaveText('0');
  await expect(output(lab, 'tensor_jvp_1')).toHaveText('0');
  await expect(output(lab, 'tensor_dB_0')).toHaveText('6');

  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  for (const [label, value] of [['Independent VJP row seed g0', '-2'], ['Independent VJP row seed g1', '0.5'], ['Independent JVP column direction v0', '-1'], ['Independent JVP column direction v1', '2']]) {
    await lab.getByRole('spinbutton', { name: label, exact: true }).fill(value);
  }
  await expect(output(lab, 'vjp0')).toHaveText('-2.5');
  await expect(output(lab, 'tensor_vjp_1')).toHaveText('-3.75');
  await expect(output(lab, 'jvp0')).toHaveText('3');
  await expect(output(lab, 'tensor_jvp_1')).toHaveText('2');
  await expect(output(lab, 'loss')).toHaveText('9.28125');
  await expect(output(lab, 'tensor_dW_1')).toHaveText('5.75');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByRole('spinbutton', { name: 'Sample 0 target output 0 (y00)', exact: true }).fill('5.5');
  await expect(output(lab, 'loss')).toHaveText('1.71875');
  await expect(output(lab, 'tensor_dW_0')).toHaveText('-0.25');
  await expect(output(lab, 'tensor_dW_1')).toHaveText('0.25');
  await expect(output(lab, 'tensor_dW_2')).toHaveText('-1.75');
  await expect(output(lab, 'vjp0')).toHaveText('-1');
  await lab.getByRole('spinbutton', { name: 'Independent VJP row seed g0', exact: true }).fill('21');
  await expect(lab.getByRole('alert')).toContainText('finite number from -20 to 20');
  await expect(output(lab, 'loss')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(output(lab, 'loss')).toHaveText('9.28125');
  await expect(lab.getByRole('combobox', { name: 'Batch objective reduction', exact: true })).toHaveValue('1');
  await expect(lab.getByRole('spinbutton', { name: 'Independent VJP row seed g0', exact: true })).toHaveValue('1');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await uniqueOutputSelectors(lab);
});
