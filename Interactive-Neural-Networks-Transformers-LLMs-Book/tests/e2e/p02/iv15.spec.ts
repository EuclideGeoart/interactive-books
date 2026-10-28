import { expect, test, type Locator } from '@playwright/test';
import { allFiveExercises, openLab, output, selectStep, spoken, uniqueOutputSelectors } from './vector-test-support';

// Authored expectations only; no source tests have been executed during the hold.
async function closeText(locator: Locator, expected: number) {
  const actual = Number(await locator.textContent());
  expect(Number.isFinite(actual)).toBe(true);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(64 * Number.EPSILON * (1 + Math.abs(expected)));
}
const chain = (lab: Locator) => lab.getByRole('region', { name: 'Actual depth forward and reverse chain', exact: true });
const updates = (lab: Locator) => lab.getByRole('region', { name: 'First simultaneous optimizer comparison', exact: true });

test('IV-15 actual chain, L2, first-step vectors and five corrective exercises — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-15', 'initialization-regularization-and-gradient-pathologies');
  await uniqueOutputSelectors(lab);
  await expect(lab.getByRole('spinbutton')).toHaveCount(9);
  await expect(lab.getByRole('combobox', { name: 'Activation at every layer', exact: true })).toHaveValue('0');
  for (const [key, value] of [['prediction', '0.125'], ['dataLoss', '0.0078125'], ['penalty', '0.09375'], ['objective', '0.1015625'], ['inputGradient', '0.015625']]) await expect(output(lab, key)).toHaveText(value);
  await closeText(output(lab, 'dataGradientNorm'), Math.sqrt(3) / 32);
  await closeText(output(lab, 'totalGradientNorm'), 5 * Math.sqrt(3) / 32);
  const rows = chain(lab).getByRole('row');
  await expect(rows).toHaveCount(4);
  for (let layer = 0; layer < 3; layer++) {
    const cells = rows.nth(layer + 1).getByRole('cell');
    await expect(cells.nth(0)).toHaveText('0.5');
    await expect(cells.nth(1)).toHaveText(String(0.5 ** layer));
    await expect(cells.nth(2)).toHaveText(String(0.5 ** (layer + 1)));
    await expect(cells.nth(4)).toHaveText('1');
    await expect(cells.nth(7)).toHaveText('0.03125');
    await expect(cells.nth(9)).toHaveText('0.15625');
    await closeText(updates(lab).locator(`[data-update="sgdCoupled${layer}"]`), 123 / 256);
    await closeText(updates(lab).locator(`[data-update="sgdDecoupled${layer}"]`), 123 / 256);
    await closeText(updates(lab).locator(`[data-update="adamCoupled${layer}"]`), 31 / 72);
    await closeText(updates(lab).locator(`[data-update="adamW${layer}"]`), 147 / 320);
  }
  await closeText(output(lab, 'sgdDataLoss'), (1860867 / 16777216) ** 2 / 2);
  await closeText(output(lab, 'adamCoupledDataLoss'), (29791 / 373248) ** 2 / 2);
  await closeText(output(lab, 'adamWDataLoss'), (3176523 / 32768000) ** 2 / 2);
  await allFiveExercises(lab, [1, 1, 0, 2, 0], [/own partial derivative/, /Division by the old weight/, /Add the two terms/, /eight real multiplications/, /Coupled Adam includes/]);
  await selectStep(lab, 'Reverse layer 2');
  await expect(spoken(lab)).toContainText('dW1 0.03125');
  await expect(spoken(lab)).toContainText('dH1 0.03125');
  await lab.getByRole('spinbutton', { name: 'Initialization alpha for each distinct weight', exact: true }).fill('2');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(output(lab, 'prediction')).toHaveText('8');
  await expect(output(lab, 'dataLoss')).toHaveText('32');
  await closeText(output(lab, 'dataGradientNorm'), 32 * Math.sqrt(3));
  await expect(chain(lab).locator('[data-chain="dW0"]')).toHaveText('32');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(output(lab, 'prediction')).toHaveText('0.125');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
});

test('IV-15 depth1/8, zero-weight derivatives and dynamic probe errors — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-15', 'initialization-regularization-and-gradient-pathologies');
  const depth = lab.getByRole('spinbutton', { name: 'Depth (integer layers 1–8)', exact: true });
  const probe = lab.getByRole('spinbutton', { name: 'Probe index (zero-based, smaller than depth)', exact: true });
  await depth.fill('1');
  await expect(output(lab, 'objective')).toHaveText('0.15625');
  await expect(chain(lab).locator('[data-chain="dW0"]')).toHaveText('0.5');
  await expect(chain(lab).locator('[data-chain="totalGradient0"]')).toHaveText('0.625');
  await closeText(updates(lab).locator('[data-update="adamCoupled0"]'), 19 / 48);
  await closeText(updates(lab).locator('[data-update="adamW0"]'), 123 / 320);
  await depth.fill('8');
  await expect(output(lab, 'prediction')).toHaveText('0.00390625');
  await expect(chain(lab).getByRole('row')).toHaveCount(9);
  await expect(chain(lab).locator('[data-chain="dW7"]')).toHaveText(String(1 / 32768));
  await probe.fill('7');
  await depth.fill('3');
  await expect(lab.getByRole('alert')).toContainText(/probeIndex.*smaller than depth/);
  await expect(probe).toHaveValue('7');
  await expect(output(lab, 'prediction')).toHaveCount(0);
  await expect(chain(lab)).toHaveCount(0);
  await probe.fill('0');
  await expect(output(lab, 'prediction')).toHaveText('0.125');
  await lab.getByRole('spinbutton', { name: 'Target y', exact: true }).fill('1');
  await lab.getByRole('spinbutton', { name: 'Probe delta added only to selected weight', exact: true }).fill('-0.5');
  await expect(output(lab, 'prediction')).toHaveText('0');
  await expect(output(lab, 'dataLoss')).toHaveText('0.5');
  await expect(output(lab, 'inputGradient')).toHaveText('0');
  await expect(chain(lab).locator('[data-chain="dW0"]')).toHaveText('-0.25');
  await expect(chain(lab).locator('[data-chain="dW1"]')).toHaveText('0');
  await expect(chain(lab).locator('[data-chain="dW2"]')).toHaveText('0');
  await lab.getByRole('combobox', { name: 'Activation at every layer', exact: true }).selectOption('1');
  await expect(chain(lab).locator('[data-chain="slope0"]')).toHaveText('0');
  await expect(chain(lab).locator('[data-chain="dW0"]')).toHaveText('0');
  await expect(chain(lab).locator('[data-chain="totalGradient1"]')).toHaveText('0.125');
  await expect(lab.getByText(/ReLU selects backward slope 0 at zero/)).toBeVisible();
});

test('IV-15 lambda/eta edits, saturation, invalid input and full reset — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-15', 'initialization-regularization-and-gradient-pathologies');
  await lab.getByRole('spinbutton', { name: 'L2 / weight decay coefficient lambda', exact: true }).fill('0');
  await expect(output(lab, 'prediction')).toHaveText('0.125');
  await expect(output(lab, 'dataLoss')).toHaveText('0.0078125');
  await expect(output(lab, 'penalty')).toHaveText('0');
  await expect(output(lab, 'objective')).toHaveText('0.0078125');
  await closeText(updates(lab).locator('[data-update="adamCoupled0"]'), 19 / 40);
  await closeText(updates(lab).locator('[data-update="adamW0"]'), 19 / 40);
  await lab.getByRole('spinbutton', { name: 'First-step learning rate eta', exact: true }).fill('0');
  for (const key of ['sgdCoupled0', 'sgdDecoupled0', 'adamCoupled0', 'adamW0']) await expect(updates(lab).locator(`[data-update="${key}"]`)).toHaveText('0.5');
  await lab.getByRole('combobox', { name: 'Activation at every layer', exact: true }).selectOption('2');
  await lab.getByRole('spinbutton', { name: 'Depth (integer layers 1–8)', exact: true }).fill('1');
  await lab.getByRole('spinbutton', { name: 'Input x', exact: true }).fill('10');
  await lab.getByRole('spinbutton', { name: 'Initialization alpha for each distinct weight', exact: true }).fill('4');
  await lab.getByRole('spinbutton', { name: 'Probe delta added only to selected weight', exact: true }).fill('4');
  await expect(output(lab, 'prediction')).toHaveText('1');
  await expect(chain(lab).locator('[data-chain="slope0"]')).toHaveText('0');
  await expect(lab.getByText(/tanh uses stored binary64 slope/)).toBeVisible();
  await lab.getByRole('spinbutton', { name: 'Adam epsilon outside square root', exact: true }).fill('0');
  await expect(lab.getByRole('alert')).toContainText('finite number');
  await expect(output(lab, 'prediction')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.getByRole('alert')).toHaveCount(0);
  for (const [key, value] of Object.entries({ x: '1', y: '0', depth: '3', alpha: '0.5', probeIndex: '0', probeDelta: '0', lambda: '0.25', eta: '0.125', epsilon: '0.125' })) await expect(lab.locator(`#IV-15-${key}`)).toHaveValue(value);
  await expect(lab.getByRole('combobox', { name: 'Activation at every layer', exact: true })).toHaveValue('0');
  await expect(output(lab, 'objective')).toHaveText('0.1015625');
  await uniqueOutputSelectors(lab);
});
