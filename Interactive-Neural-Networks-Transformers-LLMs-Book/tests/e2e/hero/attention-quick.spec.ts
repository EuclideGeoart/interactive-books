import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';

test.use({ reducedMotion: 'reduce' });
async function open(page: Page) {
  await page.goto('chapters/self-attention-complete-numerical-trace/'); await expect(page.locator('[data-hero-scene="attention"]')).toHaveAttribute('data-hydrated', 'true');
  const lab = page.locator('[data-lesson="IV-25"]'); await expect(page.locator('astro-island[ssr]')).toHaveCount(0); return lab;
}
const shares = (patch: Record<string, number>) => { const r = deriveIV25({ ...DEFAULT_IV25, ...patch }); if (r.status !== 'defined') throw new Error(r.reason); return (q: number, j: number) => String(Number(r.outputs[`p0${q}${j}`]!.toFixed(3))); };

test('starts with the picture, with the full calculation one click away and the exercises in view', async ({ page }) => {
  const lab = await open(page), full = lab.locator('[data-full-calculation]');
  await expect(full).not.toHaveAttribute('open'); await expect(lab.locator('[name="wq00"]')).toBeHidden(); await expect(lab.getByRole('region', { name: 'Five graded exercises' })).toBeVisible();
  await full.locator('summary').first().press('Enter'); await expect(lab.locator('[name="wq00"]')).toBeVisible();
});
test('the three controls drive the lab’s own inputs and result', async ({ page }) => {
  const lab = await open(page), cell = (q: number, j: number) => lab.locator(`[data-share="${q}${j}"]`), output = lab.locator('[data-quick-output]');
  await expect(cell(0, 1)).toHaveText('hidden'); await expect(cell(2, 2)).toHaveText(shares({})(2, 2));
  await lab.getByRole('button', { name: 'Token 0', exact: true }).click(); await expect(output).toContainText('Token 0’s output = 1·(1, 0) = (1, 0)');
  await lab.getByLabel('Let tokens look ahead').check(); await expect(cell(0, 1)).toHaveText(shares({ mode: 0 })(0, 1)); await expect(lab.locator('[name="mode"]')).toHaveValue('0');
  const dial = lab.getByRole('slider', { name: /How picky/ });
  await dial.press('Home'); for (let j = 0; j < 3; j++) await expect(cell(0, j)).toHaveText('0.333');
  await dial.press('End'); await expect(cell(2, 2)).toHaveText(shares({ mode: 0, wq00: 4, wq11: 4 })(2, 2)); await expect(lab.locator('[name="wq11"]')).toHaveValue('4');
  await expect(lab.locator('[data-quick-said]')).toContainText('Token 0 listens to token 0');
  await lab.getByRole('button', { name: 'Reset example' }).click(); await expect(cell(0, 1)).toHaveText('hidden');
});
test('follows edits made in the full calculation, including an invalid one', async ({ page }) => {
  const lab = await open(page); await lab.locator('[data-full-calculation] > summary').click();
  await lab.locator('[name="wq01"]').fill('2'); await expect(lab.locator('.quick-focus strong')).toHaveText('custom');
  await lab.locator('[name="T"]').selectOption('2'); await expect(lab.locator('[data-share]')).toHaveCount(4);
  await lab.locator('[name="wq01"]').fill('99'); await expect(lab.locator('.quick-lab')).toContainText('returns when every input'); await expect(lab.getByRole('alert')).toBeVisible();
});
test('passes axe and fits the page', async ({ page }) => {
  const lab = await open(page); await lab.getByLabel('Let tokens look ahead').check();
  expect((await new AxeBuilder({ page }).include('[data-quick-lab]').analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
