import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STOPS, TL } from '../../../src/parts/p05/hero/dot-product-hero';

const slug = 'dot-product-attention-scores-and-scaling';
async function open(page: Page) {
  await page.goto(`chapters/${slug}/`);
  const scene = page.locator('[data-hero-scene="dot-product"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('advances through every held score and announces a keyboard guess', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.getByRole('button', { name: 'Key A', exact: true });
    const next = scene.getByRole('button', { name: 'Next scene step' });
    const scores = scene.locator('[data-score]');
    await expect(scores).toHaveCount(0);
    await expect(scene.locator('[aria-pressed="true"]')).toHaveCount(0);
    const stage = scene.locator('[data-stage]');
    const height = (await stage.boundingBox())!.height;
    await guess.focus();
    await guess.press('Enter');
    await expect(guess).toHaveAttribute('aria-pressed', 'true');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess set to key A.');

    const results = [
      ['= 1', '= −0.75', '= 1.5'],
      ['= 1', '= −0.75', '= 1.5'],
      ['≈ 0.707', '≈ −0.53', '≈ 1.061'],
      ['= 1', '= −1.5', '= 1'],
      ['≈ 0.707', '≈ −2.121', '= 0'],
      ['≈ 0.707', '≈ −0.53', '≈ 1.061'],
    ];
    for (const [j, stop] of STOPS.slice(2).entries()) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(scores).toHaveText(results[j]!);
      expect((await stage.boundingBox())!.height).toBe(height);
      if (stop === TL.end('read')) await expect(scene.locator('[data-readout]')).toContainText('You picked A. C reaches farther forward.');
    }
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('recomputes the score with keyboard and pointer query changes', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const query = scene.getByRole('button', { name: /^Query / });
    const score = scene.locator('[data-score="C"]');
    await query.focus();
    await query.press('ArrowLeft');
    await expect(score).toHaveText('≈ 0.884');
    await expect(scene.locator('[data-hero-said]')).toContainText('Query (0.75, 0.5).');
    await query.scrollIntoViewIfNeeded();
    const ring = await query.locator('.hp-ring').boundingBox();
    if (!ring) throw new Error('Missing query handle');
    const x = ring.x + ring.width / 2, y = ring.y + ring.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 58, y + 38, { steps: 5 });
    await page.mouse.up();
    await expect(score).not.toHaveText('≈ 0.884');
  });

  test('passes axe and stays within the viewport at every stop', async ({ page }) => {
    const scene = await open(page);
    for (const stop of STOPS) {
      await scene.locator('[data-hero-scrub]').fill(String(stop));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      // Axe and the project resolve different Playwright Page declarations.
      const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="dot-product"]').analyze()).violations, String(stop)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
  });
});

test('plays to the prediction hold and reveals without numeric labels in motion', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="vectors"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  const play = scene.getByRole('button', { name: 'Skip guess · continue' });
  await expect(play).toBeVisible();
  await play.click();
  await expect(scene).toHaveAttribute('data-at-rest', 'false');
  await expect(scene.locator('[data-score]')).toHaveCount(0);
  await expect(scene.locator('[data-shadow="A"]')).toBeAttached();
  await expect(scene.locator('.dph-transfer').first()).toBeVisible();
  await expect(scene.locator('[data-score="C"]')).toHaveText('= 1.5', { timeout: 12_000 });
});
