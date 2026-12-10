import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BASE, MISS, MINIMUM, STOPS, TL } from '../../../src/parts/p10/hero/loss-hero';

async function open(page: Page) {
  await page.goto('chapters/cross-entropy-nll-and-perplexity/');
  const scene = page.locator('[data-hero-scene="loss"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  await scene.scrollIntoViewIfNeeded();
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('reads a prediction and steps through the curve, mean and comparison', async ({ page }) => {
    const scene = await open(page);
    await expect(scene.getByRole('radio', { checked: true })).toHaveCount(0);
    await expect(scene.locator('[data-lh-ratio]')).toHaveCount(0);
    await scene.getByRole('radio', { name: 'About 50×', exact: true }).press('Space');
    await expect(scene.locator('[data-hero-said]')).toContainText('About 50 times');
    const next = scene.locator('[data-hero-next]');
    for (const stop of STOPS.filter(t => t > TL.end('guess'))) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      if (stop === TL.end('curve')) {
        const reveal = scene.locator('[data-lh-ratio]');
        await expect(reveal).toBeVisible();
        expect(Number(await reveal.getAttribute('data-lh-ratio'))).toBeCloseTo(MISS.rows[0]!.nll / BASE.rows[0]!.nll, 12);
        await expect(scene.getByText('You predicted about 50×.')).toBeVisible();
      }
      if (stop === TL.end('average')) await expect(scene.locator('[data-lh-mean]')).toBeVisible();
      if (stop === TL.end('perplexity')) await expect(scene.getByText(/Equal chances over three choices give perplexity 3/)).toBeVisible();
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('edits different positions and shows what the model records at both extremes', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const slider = scene.getByRole('slider', { name: 'True token’s chance' }), position = scene.getByRole('combobox', { name: 'Position' });
    await position.selectOption('1');
    await slider.press('Home');
    await expect(slider).toHaveAttribute('aria-valuetext', 'under 0.01%');
    const value = Number(await scene.locator('[data-lh-explore]').getAttribute('data-lh-explore'));
    expect(value).toBeCloseTo(MINIMUM.rows[0]!.nll, 12);
    await expect(scene.locator('[data-hero-said]')).toContainText('b chance');
    await slider.press('End');
    await expect(scene.locator('[data-lh-explore]')).toHaveAttribute('data-lh-explore', '0');
    await expect(scene.getByText(/other chances are still positive/)).toBeVisible();
    await position.selectOption('0');
    await expect(slider).toHaveAttribute('aria-valuetext', '50%');
  });

  test('passes axe and stays inside the viewport through the worked cases', async ({ page }) => {
    const scene = await open(page);
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    for (const chip of ['guess', 'curve', 'perplexity', 'limit', 'explore']) {
      await scene.locator(`[data-hero-chip="${chip}"]`).click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="loss"]').analyze()).violations, chip).toEqual([]);
      expect(await scene.evaluate(node => {
        const { left, right } = node.getBoundingClientRect();
        return left >= 0 && right <= document.documentElement.clientWidth && node.scrollWidth <= node.clientWidth;
      }), chip).toBe(true);
    }
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('holds for the prediction, then moves along the curve without exposing intermediate numbers', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="target"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 16_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await scene.locator('[data-hero-play]').click();
    await expect(scene).toHaveAttribute('data-beat', 'curve');
    await expect(scene).toHaveAttribute('data-at-rest', 'false');
    await expect(scene.locator('.lh-number')).toHaveCount(0);
    await expect(scene.locator('[data-lh-ratio]')).toBeVisible({ timeout: 8_000 });
  });
});
