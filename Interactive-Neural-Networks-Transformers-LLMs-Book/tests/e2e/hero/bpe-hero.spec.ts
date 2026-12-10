import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STOPS, TL } from '../../../src/parts/p09/hero/bpe-hero';

async function open(page: Page) {
  await page.goto('chapters/byte-pair-encoding-a-full-merge-trace/');
  const scene = page.locator('[data-hero-scene="bpe"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  await scene.scrollIntoViewIfNeeded();
  return scene;
}
test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('announces a guess, follows every stop and reveals the actual tie and rank order', async ({ page }) => {
    const scene = await open(page);
    await expect(scene.getByRole('radio', { checked: true })).toHaveCount(0);
    await expect(scene.locator('[data-bp-selected]')).toHaveCount(0);
    await scene.getByRole('radio', { name: 'b + a', exact: true }).press('Space');
    await expect(scene.locator('[data-hero-said]')).toContainText('b + a');
    const next = scene.locator('[data-hero-next]');
    for (const stop of STOPS.filter(t => t > TL.end('guess'))) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      if (stop === TL.end('first')) await expect(scene.getByText('Your pair got 2 tallies. The winner got 3.')).toBeVisible();
      if (stop === TL.end('tie')) await expect(scene.locator('[data-bp-selected]')).toContainText('a + a');
      if (stop === TL.end('encode')) await expect(scene.locator('[data-bp-rank]')).toHaveAttribute('data-bp-rank', '1');
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('explores valid bytes, early stop, zero budget and recovery from invalid text', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const text = scene.getByRole('textbox', { name: 'Training text' }), budget = scene.getByRole('slider', { name: 'Merge budget' });
    await text.fill('aaaa');
    await budget.press('End');
    await expect(scene.locator('[data-bp-learned]')).toHaveAttribute('data-bp-learned', '2');
    await budget.press('Home');
    await expect(scene.locator('[data-bp-learned]')).toHaveAttribute('data-bp-learned', '0');
    await text.fill('é'.repeat(13));
    await expect(scene.locator('.bp-explore-status')).toContainText('24');
    await expect(scene.locator('[data-bp-learned]')).toHaveCount(0);
    await text.fill('猫');
    await budget.press('ArrowRight');
    await expect(scene.locator('[data-bp-learned]')).toHaveAttribute('data-bp-learned', '1');
    await expect(scene.locator('[data-hero-said]')).toContainText('Learned 1 rule.');
  });

  test('passes axe and stays inside the viewport through the worked cases', async ({ page }) => {
    const scene = await open(page);
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    for (const chip of ['guess', 'first', 'tie', 'encode', 'explore']) {
      await scene.locator(`[data-hero-chip="${chip}"]`).click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="bpe"]').analyze()).violations, chip).toEqual([]);
      expect(await scene.evaluate(node => {
        const { left, right } = node.getBoundingClientRect();
        return left >= 0 && right <= document.documentElement.clientWidth && node.scrollWidth <= node.clientWidth;
      }), chip).toBe(true);
    }
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('holds for prediction before tallying and visibly joins the winning pair', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="look"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 16_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await scene.locator('[data-hero-play]').click();
    await expect(scene).toHaveAttribute('data-beat', 'first');
    await expect(scene).toHaveAttribute('data-at-rest', 'false');
    await expect(scene.locator('.bp-count')).toHaveCount(0);
    await expect(scene.getByText('8 cards → 5 cards')).toBeVisible({ timeout: 9_000 });
  });
});
