import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { HERO_BEATS, HERO_TIMELINE, PC1_ANGLE } from '../../../src/parts/p06/hero';

async function open(page: Page) {
  await page.goto('chapters/pca-eigenvectors-variance/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  const scene = page.locator('[data-hero-scene="pca-spread"]'); await scene.scrollIntoViewIfNeeded(); return scene;
}

// The suite runs with reducedMotion: 'reduce' — the scene must never autoplay and must step between finished beat states.
test('reduced motion: no autoplay; Next step lands on each finished beat, ending at the collapse', async ({ page }) => {
  const scene = await open(page);
  await expect(scene).toHaveAttribute('data-beat', 'center');
  await page.waitForTimeout(600);
  await expect(scene).toHaveAttribute('data-scene-time', HERO_TIMELINE.end('center').toFixed(3));
  const next = scene.locator('[data-hero-next]');
  for (const beat of HERO_BEATS.slice(2)) {
    await next.click();
    await expect(scene).toHaveAttribute('data-beat', beat.id);
    await expect(scene).toHaveAttribute('data-scene-time', HERO_TIMELINE.end(beat.id).toFixed(3));
    await expect(scene.locator('[data-hero-caption]')).toContainText(beat.caption.slice(0, 30));
  }
  await expect(next).toBeDisabled();
  await expect(scene.locator('[data-retained-value]')).toBeVisible();
  await expect(scene.locator('[data-curve-label]')).toHaveAttribute('aria-label', /Peak PC1 .*Trough PC2/);
});

test('a keyboard guess is kept and compared with PC1', async ({ page }) => {
  const scene = await open(page);
  const angle = scene.locator('[data-hero-angle]');
  await angle.focus(); await angle.press('End');
  await expect(scene).toHaveAttribute('data-guess', String(179 * Math.PI / 180));
  await expect(scene.locator('[data-guess-line]')).toHaveCount(1);
  await scene.locator('[data-hero-chip="settle"]').click();
  const gap = Math.round(Math.min(Math.abs(179 * Math.PI / 180 - PC1_ANGLE), Math.PI - Math.abs(179 * Math.PI / 180 - PC1_ANGLE)) * 180 / Math.PI);
  await expect(scene.locator('[data-hero-caption]')).toContainText(`Your guess was ${gap}° from PC1.`);
});

test('after the scene, the reader turns the line and reads vᵀCv', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="collapse"]').click();
  const angle = scene.locator('[data-hero-angle]');
  await angle.fill('90');
  await expect(scene.locator('[data-explore-readout]')).toContainText('θ = 90°');
  await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
  await expect(scene.locator('[data-candidate]')).toHaveAttribute('data-angle', String(Math.PI / 2));
});

test('the scene passes axe and does not overflow the page', async ({ page }) => {
  const scene = await open(page);
  const result = await new AxeBuilder({ page }).include('[data-hero-scene]').analyze();
  expect(result.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await expect(scene.locator('.hero-point')).toHaveCount(24);
});
