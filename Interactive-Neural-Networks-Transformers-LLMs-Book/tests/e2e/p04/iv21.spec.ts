import { test, expect } from '@playwright/test';
import { alignedPlot, allFiveExercises, clearedGrades, openLab, output, selectStep, tableRegions, tensorValues, traceSpeech, uniqueOutputSelectors } from './support';

test('IV21 actual plots/table/trace alignment, signed and zero factors, gate limits, saturation and all five exercises — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-21', 'long-dependencies-and-recurrent-limitations');
  await expect(output(lab, 'sensitivityPlain')).toHaveText(String(1 / 256)); await expect(output(lab, 'sensitivityGate')).toHaveText(String(5764801 / 16777216));
  await allFiveExercises(lab, [1, 0, 2, 1, 1], [/signed derivative|initial sensitivity is 1/, /product, not a sum/, /Add those paths/, /current stored product/, /factor is.*5[/]4/]);
  const historyTable = lab.getByRole('region', { name: 'Actual states, local Jacobians and signed sensitivities', exact: true }).getByRole('table');
  const checkAlignment = async () => {
    const plain = await tensorValues(lab, 'plainStates'), gate = await tensorValues(lab, 'gateStates'), dp = await tensorValues(lab, 'plainSensitivity'), dg = await tensorValues(lab, 'gateSensitivity');
    const jp = await tensorValues(lab, 'plainLocalJacobian'), jg = await tensorValues(lab, 'gateLocalJacobian');
    await expect(historyTable.locator('tbody tr')).toHaveCount(plain.length);
    for (let t = 0; t < plain.length; t++) {
      const cells = await historyTable.locator('tbody tr').nth(t).locator('td').allTextContents();
      expect(cells).toEqual([String(plain[t]), String(gate[t]), t ? String(jp[t - 1]) : 'Initial point', t ? String(jg[t - 1]) : 'Initial point', String(dp[t]), String(dg[t])]);
    }
    await alignedPlot(lab, 'states', plain, gate); await alignedPlot(lab, 'sensitivity', dp, dg);
  };
  await checkAlignment();
  await selectStep(lab, 'Plain chain time 3'); await expect(traceSpeech(lab)).toContainText('sensitivity 0.125');
  await lab.getByLabel('Shared recurrent multiplier alpha', { exact: true }).fill('-0.5'); await lab.getByRole('combobox', { name: 'Actual time steps T', exact: true }).selectOption('3');
  await clearedGrades(lab); await expect(output(lab, 'sensitivityPlain')).toHaveText('-0.125');
  expect(await tensorValues(lab, 'plainSensitivity')).toEqual([1, -0.5, 0.25, -0.125]); await checkAlignment();
  await lab.getByLabel('Shared recurrent multiplier alpha', { exact: true }).fill('0');
  expect(await tensorValues(lab, 'plainSensitivity')).toEqual([1, 0, 0, 0]); await checkAlignment();
  await lab.getByLabel('Fixed retention gate f', { exact: true }).fill('0');
  expect(await tensorValues(lab, 'plainStates')).toEqual(await tensorValues(lab, 'gateStates'));
  expect(await tensorValues(lab, 'plainSensitivity')).toEqual(await tensorValues(lab, 'gateSensitivity'));
  await lab.getByLabel('Fixed retention gate f', { exact: true }).fill('1');
  expect(await tensorValues(lab, 'gateStates')).toEqual([1, 1, 1, 1]); expect(await tensorValues(lab, 'gateSensitivity')).toEqual([1, 1, 1, 1]);
  await lab.getByLabel('Shared recurrent multiplier alpha', { exact: true }).fill('2'); await lab.getByLabel('Fixed retention gate f', { exact: true }).fill('0.75');
  await lab.getByRole('combobox', { name: 'Actual time steps T', exact: true }).selectOption('16'); await expect(output(lab, 'sensitivityPlain')).toHaveText('65536');
  await checkAlignment();
  await lab.getByRole('combobox', { name: 'Actual time steps T', exact: true }).selectOption('2'); await lab.getByRole('combobox', { name: 'Candidate activation', exact: true }).selectOption('1');
  await lab.getByLabel('Shared recurrent multiplier alpha', { exact: true }).fill('4'); await lab.getByLabel('Common initial state h0', { exact: true }).fill('10');
  expect(await tensorValues(lab, 'plainSensitivity')).toEqual([1, 0, 0]);
  await selectStep(lab, 'Plain chain time 1'); await expect(traceSpeech(lab)).toContainText('product 40'); await expect(traceSpeech(lab)).toContainText('activationSlope 0'); await checkAlignment();
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const svg of await lab.getByRole('img').all()) { const box = await svg.boundingBox(); expect(box).not.toBeNull(); expect(box!.width).toBeGreaterThan(0); expect(box!.width).toBeLessThanOrEqual(width); }
  }
  await lab.getByLabel('Common initial state h0', { exact: true }).fill('10.1'); await expect(lab.getByRole('alert')).toContainText('finite number');
  await expect(lab.locator('figure[data-plot]')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.locator('#IV-21-alpha')).toHaveValue('0.5'); await expect(lab.locator('#IV-21-T')).toHaveValue('8'); await expect(lab.locator('#IV-21-h0')).toHaveValue('1');
  await expect(lab.locator('#IV-21-f')).toHaveValue('0.75'); await expect(lab.locator('#IV-21-activation')).toHaveValue('0');
  await clearedGrades(lab); await tableRegions(lab); await uniqueOutputSelectors(lab); await checkAlignment();
});
