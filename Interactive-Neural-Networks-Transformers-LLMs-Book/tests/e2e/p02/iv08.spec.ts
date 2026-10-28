import { expect, test, type Locator } from '@playwright/test';
import fixture from '../../../fixtures/p02/iv08.json' with { type: 'json' };

// Owner runs later against BOOK_TEST_URL ending in '/' or '/neural-networks/'.
// Relative navigation preserves that base; no browser is launched by authoring.
const chapter = 'chapters/one-training-step-hand-derived-backpropagation/';
const canonical = fixture.cases.find(example => example.id === 'canonical')!;
const rational = (value: string): number => {
  const [numerator, denominator = '1'] = value.split('/');
  return Number(numerator) / Number(denominator);
};
const output = (lab: Locator, key: string) => lab.locator(`output[data-output="${key}"]`);
const announcement = (lab: Locator) => lab.locator('p[role="status"][aria-live="polite"]');

async function selectStep(lab: Locator, label: string) {
  const select = lab.getByLabel('Calculation step', { exact: true });
  const value = await select.getByRole('option', { name: new RegExp(`\\. ${label}$`) }).getAttribute('value');
  if (value === null) throw new Error(`Trace option has no value: ${label}`);
  await select.selectOption(value);
}

test.beforeEach(async ({ page }) => {
  await page.goto(chapter);
  await expect(page.locator('[data-lesson="IV-08"]')).toBeVisible();
  await page.locator('[data-lesson="IV-08"]').locator('xpath=ancestor::astro-island[1][not(@ssr)]').waitFor({state:'attached'});
  await page.locator('[data-lesson="IV-08"]').getByRole('button', { name: 'Reset example', exact: true }).click();
});

test('the solved example exposes exact summary, inspector and accessible controls', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  for (const name of ['Input x', 'Target y', 'First weight w1', 'First bias b1', 'Output weight w2', 'Output bias b2', 'Learning rate eta']) {
    await expect(lab.getByRole('spinbutton', { name, exact: true })).toBeVisible();
  }
  for (const key of ['prediction', 'loss', 'nextPrediction', 'nextLoss'] as const) {
    await expect(output(lab, key)).toHaveText(String(rational(canonical.expected[key])));
  }
  await lab.locator('details.tensor-inspector > summary').click();
  const inspector = lab.locator('details.tensor-inspector');
  for (const [key, expected] of Object.entries(canonical.expected)) {
    const row = inspector.locator('dl > div').filter({ has: page.locator('dt').filter({ hasText: new RegExp(`^${key}$`) }) });
    await expect(row.locator('dd')).toHaveText(String(rational(expected)));
  }
  await expect(announcement(lab)).toContainText('First affine layer');
  await expect(announcement(lab)).toContainText('z1 2');
});

test('editing actual controls recomputes, announces and resets the same numbers', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  const x = lab.getByRole('spinbutton', { name: 'Input x', exact: true });
  await x.fill('3');
  await x.press('Tab');
  // Old parameters: z1=3, prediction=-5/4, error=-9/4, loss=81/32.
  await expect(output(lab, 'prediction')).toHaveText(String(-5 / 4));
  await expect(output(lab, 'loss')).toHaveText(String(81 / 32));
  await expect(announcement(lab)).toContainText('z1 3');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(x).toHaveValue('2');
  await expect(output(lab, 'loss')).toHaveText(String(49 / 32));
  await expect(output(lab, 'nextLoss')).toHaveText(String(405769 / 2097152));
});

test('zero rate is a no-op and a large finite rate can increase loss', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  const rate = lab.getByRole('spinbutton', { name: 'Learning rate eta', exact: true });
  await rate.fill('0');
  await expect(output(lab, 'nextPrediction')).toHaveText(String(-3 / 4));
  await expect(output(lab, 'nextLoss')).toHaveText(String(49 / 32));
  await rate.fill('2');
  await expect(output(lab, 'loss')).toHaveText(String(49 / 32));
  await expect(output(lab, 'nextPrediction')).toHaveText(String(15 / 4));
  await expect(output(lab, 'nextLoss')).toHaveText(String(121 / 32));
  await selectStep(lab, 'Fresh loss');
  await expect(announcement(lab)).toContainText('nextLoss 3.78125');
});

test('inactive and kink cases remain explicit selected computations', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  const bias = lab.getByRole('spinbutton', { name: 'First bias b1', exact: true });
  await bias.fill('-3');
  await expect(output(lab, 'prediction')).toHaveText(String(1 / 4));
  await expect(output(lab, 'nextLoss')).toHaveText(String(441 / 2048));
  await bias.fill('-2');
  await selectStep(lab, 'Through ReLU');
  await expect(announcement(lab)).toContainText('subgradient 0');
  await expect(announcement(lab)).toContainText('dZ1 0');
});

test('invalid drafts hide defined projections and resetting restores the last valid example', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  const rate = lab.getByRole('spinbutton', { name: 'Learning rate eta', exact: true });
  await rate.fill('-0.125');
  await expect(lab.getByRole('alert')).toContainText('Learning rate eta');
  await expect(rate).toHaveAttribute('aria-invalid', 'true');
  await expect(output(lab, 'loss')).toHaveCount(0);
  await rate.fill('0.125');
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(output(lab, 'loss')).toHaveText(String(49 / 32));
  const x = lab.getByRole('spinbutton', { name: 'Input x', exact: true });
  await x.fill('');
  await expect(lab.getByRole('alert')).toContainText('Input x');
  await expect(output(lab, 'loss')).toHaveCount(0);
  await x.fill('1e308');
  await expect(lab.getByRole('alert')).toBeVisible();
  await expect(output(lab, 'loss')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(output(lab, 'nextLoss')).toHaveText(String(405769 / 2097152));
});

test('seeking preserves a saved step and editing forks from the displayed updated parameters', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  await selectStep(lab, 'Simultaneous SGD');
  await expect(lab.getByRole('spinbutton', { name: 'First weight w1', exact: true })).toHaveValue(String(25 / 32));
  const saved = await announcement(lab).textContent();
  if (saved === null) throw new Error('Selected step has no announced explanation.');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(announcement(lab)).toHaveText(saved);
  await lab.getByRole('spinbutton', { name: 'Input x', exact: true }).fill('3');
  // Forked theta=(25/32,-7/64,-1/16,15/32): z1=143/64,
  // prediction=337/1024, error=-687/1024, loss=471969/2097152.
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(output(lab, 'prediction')).toHaveText(String(337 / 1024));
  await expect(output(lab, 'loss')).toHaveText(String(471969 / 2097152));
  await expect(announcement(lab)).toContainText(`z1 ${143 / 64}`);
});

test('updated saved controls cannot be graded against the trace starting state', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  const exercises = lab.getByRole('region', { name: 'Five graded exercises', exact: true });
  await expect(exercises.getByRole('group')).toHaveCount(5);
  await exercises.getByRole('radio').first().check();
  await selectStep(lab, 'Simultaneous SGD');
  await expect(lab.getByRole('spinbutton', { name: 'First weight w1', exact: true })).toHaveValue(String(25 / 32));
  await expect(lab.getByRole('spinbutton', { name: 'First bias b1', exact: true })).toHaveValue(String(-7 / 64));
  await expect(exercises).toHaveCount(0);
  await expect(lab.getByRole('heading', { name: 'Complete results from this trace’s starting inputs', exact: true })).toBeVisible();
  await expect(output(lab, 'prediction')).toHaveText(String(-3 / 4));
  const starting = lab.locator('details.trace-start');
  await starting.locator('summary').click();
  for (const [key, expected] of [['w1', '1'], ['b1', '0']]) {
    const row = starting.locator('dl > div').filter({ has: page.locator('dt').filter({ hasText: new RegExp(`^${key}$`) }) });
    await expect(row.locator('dd')).toHaveText(expected);
  }
  await lab.getByRole('button', { name: 'Return to starting inputs', exact: true }).click();
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(lab.getByRole('spinbutton', { name: 'First weight w1', exact: true })).toHaveValue('1');
  await expect(lab.getByRole('spinbutton', { name: 'First bias b1', exact: true })).toHaveValue('0');
  await expect(exercises.getByRole('group')).toHaveCount(5);
  await expect(exercises.locator('input[type="radio"]:checked')).toHaveCount(0);
});

test('a selected derivative diagnostic announces a residual or an explicit kink exclusion', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  await selectStep(lab, 'Optional numerical diagnostic: w1');
  await expect(announcement(lab)).toContainText('centralDifference 1.75');
  await expect(announcement(lab)).toContainText('absoluteResidual 0');
  await lab.getByRole('spinbutton', { name: 'First bias b1', exact: true }).fill('-2');
  await selectStep(lab, 'Optional numerical diagnostic: w1');
  await expect(announcement(lab)).toContainText('Skipped:');
  await expect(announcement(lab)).not.toContainText('absoluteResidual');
});

test('ideal update direction is distinguished from a rounded unchanged parameter', async ({ page }) => {
  const lab = page.locator('[data-lesson="IV-08"]');
  for (const [name, value] of [
    ['Input x', '0'], ['Target y', '0.9999999999999998'],
    ['First weight w1', '0'], ['First bias b1', '-1'],
    ['Output weight w2', '0'], ['Output bias b2', '1'], ['Learning rate eta', '0.125'],
  ]) await lab.getByRole('spinbutton', { name, exact: true }).fill(value);
  await lab.locator('details.tensor-inspector > summary').click();
  const inspector = lab.locator('details.tensor-inspector');
  const valueOf = (key: string) => inspector.locator('dl > div').filter({ has: page.locator('dt').filter({ hasText: new RegExp(`^${key}$`) }) }).locator('dd');
  await expect(valueOf('dB2')).toHaveText(String(2 ** -52));
  await expect(valueOf('nextB2')).toHaveText('1');
  const question = lab.getByRole('group').filter({ hasText: 'In ideal real arithmetic' });
  await question.getByRole('radio', { name: 'decrease', exact: true }).check();
  await expect(question.getByRole('status')).toContainText('Correct.');
  await expect(question.getByRole('status')).toContainText('actual stored nextB2 is 1');
  await expect(question.getByRole('status')).toContainText('Rounding can leave the stored value unchanged even with positive eta');
});
