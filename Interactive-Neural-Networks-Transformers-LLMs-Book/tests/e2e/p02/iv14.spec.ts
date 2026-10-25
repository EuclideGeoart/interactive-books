import { expect, test, type Locator, type Page } from '@playwright/test';
import fixture from '../../../fixtures/p02/iv14.json' with { type: 'json' };
import { allFiveExercises, openLab, output, selectStep, uniqueOutputSelectors } from './vector-test-support';

// TEST DATA — NOT FRAMEWORK EXECUTION EVIDENCE. Never import or run Torch here.
const synthetic = () => JSON.parse(JSON.stringify(fixture.syntheticReport));
const upload = async (lab: Locator, data: unknown, name = 'SYNTHETIC-NOT-EXECUTION.json') => {
  await lab.getByLabel('Import Torch JSON report (maximum 64 KiB)', { exact: true }).setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)) });
};
const comparison = (lab: Locator) => lab.getByRole('region', { name: 'Manual and imported values with absolute residuals', exact: true });
const framework = (lab: Locator) => lab.locator('[data-framework-status]');

async function holdFileRead(page: Page) {
  await page.evaluate(() => {
    const original = File.prototype.text;
    const gate = { started: false, release: () => {} };
    Object.assign(window, { __iv14ReadGate: gate });
    File.prototype.text = function () {
      const file = this;
      if (!file.name.startsWith('SYNTHETIC-HELD')) return original.call(file);
      return original.call(file).then(text => new Promise<string>(resolve => {
        gate.release = () => resolve(text); gate.started = true;
      }));
    };
  });
}
async function releaseFileRead(page: Page) {
  await page.evaluate(async () => {
    const gate = (window as unknown as { __iv14ReadGate: { release: () => void } }).__iv14ReadGate;
    gate.release();
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}

test('IV-14 complete manual lesson, five corrective exercises and explicit NOT RUN default — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-14', 'pytorch-autograd-as-an-independent-check');
  await expect(lab.getByRole('spinbutton')).toHaveCount(12);
  await expect(framework(lab)).toHaveAttribute('data-framework-status', 'NOT RUN');
  await expect(comparison(lab)).toHaveCount(0);
  await expect(output(lab, 'loss')).toHaveText('0.0703125');
  await expect(output(lab, 'prediction')).toHaveText('0.625');
  await expect(output(lab, 'dX0')).toHaveText('-0.375');
  await expect(output(lab, 'dX1')).toHaveText('0.28125');
  await uniqueOutputSelectors(lab);
  await allFiveExercises(lab, [1, 0, 2, 1, 0], [/graph leaves/, /dW01=dZ0\*x1/, /hidden,input/, /all twelve fields/, /cannot prove execution/]);
  await selectStep(lab, 'Outer product: dW[0,1]');
  const traceSpeech = lab.locator(':scope > p[role="status"][aria-live="polite"]');
  await expect(traceSpeech).toHaveCount(1);
  await expect(traceSpeech).toContainText('dW01 0.1875');
  await expect(lab.getByRole('heading', { name: 'Outer product: dW[0,1]', exact: true })).toBeVisible();
  await lab.getByRole('spinbutton', { name: 'Hidden bias b1', exact: true }).fill('2');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(output(lab, 'prediction')).toHaveText('1.125');
  await expect(framework(lab)).toHaveAttribute('data-framework-status', 'NOT RUN');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(output(lab, 'loss')).toHaveText('0.0703125');
});

test('IV-14 synthetic import is labelled; false values stay separate; malformed and stale files hide all comparisons — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-14', 'pytorch-autograd-as-an-independent-check');
  await upload(lab, synthetic());
  await expect(framework(lab)).toHaveAttribute('data-framework-status', 'IMPORTED');
  await expect(lab.getByText(/Producer claims torch SYNTHETIC-NOT-EXECUTED/)).toBeVisible();
  await expect(comparison(lab).getByRole('row')).toHaveCount(14);
  const cell = comparison(lab).getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'W[0,1]', exact: true }) });
  await expect(cell.getByRole('cell').nth(0)).toHaveText('0.1875');
  await expect(cell.getByRole('cell').nth(1)).toHaveText('0.1875');
  await expect(cell.getByRole('cell').nth(2)).toHaveText('0');
  const falseClaim = synthetic(); falseClaim.gradients.W[0][1] = 123;
  await upload(lab, falseClaim);
  await expect(cell.getByRole('cell').nth(0)).toHaveText('0.1875');
  await expect(cell.getByRole('cell').nth(1)).toHaveText('123');
  await expect(cell.getByRole('cell').nth(4)).toHaveText('MISMATCH');
  await expect(lab.getByText(/NUMERICAL MISMATCH/)).toBeVisible();
  await expect(output(lab, 'loss')).toHaveText('0.0703125');
  for (const malformed of ['{', { ...synthetic(), inputs: { ...synthetic().inputs, y: 0 } }, { ...synthetic(), gradients: { ...synthetic().gradients, W: [[1, 2], [3]] } }, { ...synthetic(), loss: null }, { ...synthetic(), ignored: 1 }, ' '.repeat(65537)]) {
    await upload(lab, malformed);
    await expect(lab.getByRole('alert')).toContainText(/Report rejected/);
    await expect(comparison(lab)).toHaveCount(0);
    await expect(framework(lab)).toHaveAttribute('data-framework-status', 'NOT RUN');
    await expect(output(lab, 'prediction')).toHaveText('0.625');
  }
  await lab.getByRole('button', { name: 'Clear imported report', exact: true }).click();
  await expect(lab.getByRole('alert')).toHaveCount(0);
});

test('IV-14 edit and reset synchronously invalidate imported numbers, including exact numeric restoration — authored, unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-14', 'pytorch-autograd-as-an-independent-check');
  await upload(lab, synthetic());
  await expect(comparison(lab)).toBeVisible();
  // A post-render effect alone can leave an old table with new manual inputs.
  // Observe committed DOM combinations as well as the eventual hidden state.
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { __iv14StaleFrames: seen });
    new MutationObserver(() => {
      const lab = document.querySelector('[data-lesson="IV-14"]');
      const table = lab?.querySelector('[aria-label="Manual and imported values with absolute residuals"]');
      const target = lab?.querySelector<HTMLInputElement>('#IV-14-y');
      if (table && target?.value !== '1') seen.push(`stale target ${target?.value}`);
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  });
  await lab.getByRole('spinbutton', { name: 'Scalar target y', exact: true }).fill('0');
  await expect(comparison(lab)).toHaveCount(0);
  await expect(output(lab, 'loss')).toHaveText('0.1953125');
  await lab.getByRole('spinbutton', { name: 'Scalar target y', exact: true }).fill('1');
  await expect(comparison(lab)).toHaveCount(0);
  await expect(framework(lab)).toHaveAttribute('data-framework-status', 'NOT RUN');
  expect(await page.evaluate(() => (window as unknown as { __iv14StaleFrames: string[] }).__iv14StaleFrames)).toEqual([]);
  await upload(lab, synthetic());
  await expect(comparison(lab)).toBeVisible();
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(comparison(lab)).toHaveCount(0);
  await expect(framework(lab)).toHaveAttribute('data-framework-status', 'NOT RUN');
  await upload(lab, synthetic());
  await expect(comparison(lab)).toBeVisible();
  await lab.getByRole('spinbutton', { name: 'Scalar target y', exact: true }).fill('');
  await expect(lab.getByRole('alert')).toContainText('finite number');
  await expect(comparison(lab)).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(framework(lab)).toHaveAttribute('data-framework-status', 'NOT RUN');
});

for (const action of ['edit', 'reset', 'clear', 'newer-file'] as const) {
  test(`IV-14 async read cannot resurrect a comparison after ${action} — authored, unexecuted`, async ({ page }) => {
    const lab = await openLab(page, 'IV-14', 'pytorch-autograd-as-an-independent-check');
    await holdFileRead(page);
    await upload(lab, synthetic(), 'SYNTHETIC-HELD-NOT-EXECUTION.json');
    await expect.poll(() => page.evaluate(() => (window as unknown as { __iv14ReadGate: { started: boolean } }).__iv14ReadGate.started)).toBe(true);
    if (action === 'edit') {
      await lab.getByRole('spinbutton', { name: 'Scalar target y', exact: true }).fill('0');
      await lab.getByRole('spinbutton', { name: 'Scalar target y', exact: true }).fill('1');
    } else if (action === 'reset') await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
    else if (action === 'clear') await lab.getByRole('button', { name: 'Clear imported report', exact: true }).click();
    else {
      const newer = synthetic(); newer.gradients.c = 123;
      await upload(lab, newer);
      await expect(lab.getByText(/NUMERICAL MISMATCH/)).toBeVisible();
    }
    await releaseFileRead(page);
    if (action === 'newer-file') {
      const row = comparison(lab).getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'c', exact: true }) });
      await expect(row.getByRole('cell').nth(1)).toHaveText('123');
      await expect(row.getByRole('cell').nth(4)).toHaveText('MISMATCH');
    } else {
      await expect(comparison(lab)).toHaveCount(0);
      await expect(framework(lab)).toHaveAttribute('data-framework-status', 'NOT RUN');
    }
    await expect(output(lab, 'prediction')).toHaveText('0.625');
  });
}
