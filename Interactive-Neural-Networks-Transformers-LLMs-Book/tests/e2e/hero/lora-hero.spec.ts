import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { EXPLORE_START, STOPS, TL, exploreRow } from '../../../src/parts/p14/hero/lora-hero';

async function open(page: Page) {
  await page.goto('chapters/low-rank-adaptation-lora/');
  const scene = page.locator('[data-hero-scene="lora"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('visits every still and builds all four products in order', async ({ page }) => {
    const scene = await open(page), next = scene.locator('[data-hero-next]'), board = scene.locator('[data-board]');
    await scene.locator('[data-hero-chip="setup"]').click();
    const cells = [];
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      const cell = await board.getAttribute('data-cell');
      if (cell !== null) cells.push(cell);
    }
    expect(cells).toEqual(['0', '1', '2', '3']);
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('answers the prediction with model counts, then grows the formula grid', async ({ page }) => {
    const scene = await open(page), board = scene.locator('[data-board]');
    await expect(board).not.toHaveAttribute('data-count');
    await scene.getByRole('slider', { name: /Numbers to train/ }).press('ArrowRight');
    await expect(scene.locator('[data-hero-said]')).toHaveText('You guessed 1.');
    await scene.locator('[data-hero-chip="count"]').click();
    await expect(board).toHaveAttribute('data-count', '4/4');
    await expect(board).toContainText('Your guess was off by 3.');
    await scene.locator('[data-hero-chip="grow"]').click();
    await expect(board).toHaveAttribute('data-count', '16/64');
    await scene.getByRole('slider', { name: /Grid side/ }).press('End');
    await expect(board).toHaveAttribute('data-count', '8192/16777216');
    await expect(scene.locator('[data-hero-said]')).toContainText('4,096 per side.');
  });

  test('explores both strips with the keyboard and changes scale', async ({ page }) => {
    const scene = await open(page), board = scene.locator('[data-board]');
    await scene.locator('[data-hero-chip="explore"]').click();
    const handle = scene.getByRole('button', { name: /Strip values A two/ });
    await handle.press('ArrowLeft');
    await handle.press('ArrowUp');
    const changed = { ...EXPLORE_START, a: .75, b: -.25 };
    await expect(board).toHaveAttribute('data-weights', JSON.stringify(exploreRow(changed).weights));
    await expect(scene.locator('[data-hero-said]')).toContainText('A two 0.75. B two −0.25.');
    await scene.getByRole('combobox', { name: /Scale/ }).selectOption('2');
    await expect(board).toHaveAttribute('data-weights', JSON.stringify(exploreRow({ ...changed, alpha: 2 }).weights));
  });

  test('fits and passes axe in each still', async ({ page }) => {
    const scene = await open(page);
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    await scene.locator('[data-hero-chip="setup"]').click();
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await scene.locator('[data-hero-next]').click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="lora"]').analyze()).violations, String(stop)).toEqual([]);
      expect(await scene.evaluate(element => {
        const box = element.getBoundingClientRect();
        return element.scrollWidth <= element.clientWidth && box.left >= 0 && box.right <= document.documentElement.clientWidth;
      }), String(stop)).toBe(true);
    }
  });
});

test('motion pauses before revealing the count', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="setup"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  await expect(scene.locator('[data-board]')).not.toHaveAttribute('data-count');
});
