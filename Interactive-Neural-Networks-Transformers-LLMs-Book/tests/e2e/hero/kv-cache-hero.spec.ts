import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STOPS, TL } from '../../../src/parts/p12/hero/kv-cache-hero';

async function open(page: Page) {
  await page.goto('chapters/keys-values-and-the-cache-invariant/');
  const scene = page.locator('[data-hero-scene="kv-cache"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  await scene.scrollIntoViewIfNeeded();
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('starts with no guess, reveals pairs and compares the two outputs', async ({ page }) => {
    const scene = await open(page);
    await expect(scene.getByRole('radio', { checked: true })).toHaveCount(0);
    await scene.getByRole('radio', { name: 'Start over 6 · cache 3', exact: true }).press('Space');
    await expect(scene.locator('[data-hero-said]')).toContainText('Start over 6 · cache 3');
    const next = scene.locator('[data-hero-next]');
    for (const stop of STOPS.filter(t => t > TL.end('guess'))) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      if (stop === TL.end('third')) {
        await expect(scene.getByText('6 pairs made', { exact: true })).toBeVisible();
        await expect(scene.getByText('Your prediction matched.')).toBeVisible();
      }
      if (stop === TL.end('edit')) {
        await expect(scene.locator('[data-kv-rebuild]')).toHaveAttribute('data-kv-rebuild', '6');
        await expect(scene.getByText('3 + 3 = 6 pairs', { exact: true })).toBeVisible();
        await expect(scene.locator('.kv-ghost')).toHaveCount(4);
        await expect(scene.locator('[data-cache-token="a"]:not(.role-a), [data-cache-token="b"]:not(.role-b)')).toHaveCount(0);
      }
      if (stop === TL.end('compare')) await expect(scene.locator('[data-probability-gap]')).toHaveAttribute('data-probability-gap', '0');
    }
  });

  test('changes the processed prefix and its first token with a keyboard', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const controls = scene.locator('[data-kv-work]');
    await expect(controls).toHaveAttribute('data-kv-work', '6:3:3');
    await scene.getByRole('slider', { name: 'Tokens processed' }).press('Home');
    await expect(controls).toHaveAttribute('data-kv-work', '1:1:1');
    const first = scene.getByRole('combobox', { name: 'First token' });
    await expect(first).toHaveValue('b');
    await first.press('Home');
    await first.press('Enter');
    await expect(scene.locator('.kv-picture desc')).toContainText('Both paths have processed a.');
    await expect(scene.locator('[data-hero-said]')).toContainText('Cache makes 1 and stores 1.');
  });

  test('passes axe and stays inside the viewport', async ({ page }) => {
    const scene = await open(page);
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    for (const chip of ['guess', 'compare', 'memory', 'edit', 'explore']) {
      await scene.locator(`[data-hero-chip="${chip}"]`).click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="kv-cache"]').analyze()).violations, chip).toEqual([]);
      expect(await scene.evaluate(node => {
        const { left, right } = node.getBoundingClientRect();
        return left >= 0 && right <= document.documentElement.clientWidth && node.scrollWidth <= node.clientWidth;
      }), chip).toBe(true);
    }
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('holds for the prediction and moves the new pairs before showing totals', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="setup"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 16_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await scene.locator('[data-hero-play]').click();
    await expect(scene).toHaveAttribute('data-beat', 'second');
    await expect(scene).toHaveAttribute('data-at-rest', 'false');
    await expect(scene.locator('.kv-total')).toHaveCount(0);
    await expect(scene.getByText('3 pairs made', { exact: true })).toBeVisible({ timeout: 8_000 });
  });
});
