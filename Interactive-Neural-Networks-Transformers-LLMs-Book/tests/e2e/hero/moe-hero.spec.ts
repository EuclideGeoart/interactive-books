import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { MAIN, ROOM, STOPS, TL } from '../../../src/parts/p15/hero/moe-hero';

async function open(page: Page) {
  await page.goto('chapters/mixture-of-experts-routing/');
  const scene = page.locator('[data-hero-scene="moe"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('visits every still and distinguishes stored experts from each set that runs', async ({ page }) => {
    const scene = await open(page), next = scene.locator('[data-hero-next]'), board = scene.locator('[data-board]');
    await scene.locator('[data-hero-chip="arrive"]').click();
    const rows = [null, null, MAIN.tokens[0], MAIN.tokens[0], MAIN.tokens[1], MAIN.tokens[2], ROOM.tokens[2], MAIN.tokens[2]];
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      const row = rows[i];
      if (row) {
        await expect(board).toHaveAttribute('data-routes', row.routes.filter(route => route.kept).map(route => route.expert).join(','));
        await expect(board).toHaveAttribute('data-output', JSON.stringify(row.output));
        await expect(scene.locator('.moh-key')).toContainText(`3 experts stored · ${row.used} ran for this token`);
      } else {
        await expect(board).not.toHaveAttribute('data-routes');
      }
    }
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('answers a guess and shows the blocked route beside the surviving route', async ({ page }) => {
    const scene = await open(page);
    const group = scene.getByRole('group', { name: /Predict the experts/ });
    await expect(group.getByRole('button', { pressed: false })).toHaveCount(3);
    await group.getByRole('button', { name: '0 and 1', exact: true }).press('Space');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-board]')).toContainText('You picked 0 and 1. Experts 0 and 2 ran.');
    await scene.locator('[data-hero-chip="full"]').click();
    await expect(scene.locator('[data-expert="2"]')).toHaveAttribute('data-state', 'full');
    await expect(scene.locator('[data-expert="0"]')).toContainText('Gate ≈0.269');
  });

  test('edits the token and the number of selected experts', async ({ page }) => {
    const scene = await open(page), board = scene.locator('[data-board]');
    await scene.locator('[data-hero-chip="explore"]').click();
    await scene.getByRole('slider', { name: /Token 2 first feature/ }).press('Home');
    await expect(board).toHaveAttribute('data-routes', '1');
    await scene.getByRole('slider', { name: /Token 2 first feature/ }).press('End');
    await scene.getByRole('combobox', { name: /Experts to keep/ }).selectOption('1');
    await expect(board).toHaveAttribute('data-routes', '2');
    await expect(scene.locator('[data-hero-said]')).toContainText('1 expert');
  });

  test('fits and passes axe in each still', async ({ page }) => {
    const scene = await open(page);
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    await scene.locator('[data-hero-chip="arrive"]').click();
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await scene.locator('[data-hero-next]').click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="moe"]').analyze()).violations, String(stop)).toEqual([]);
      expect(await scene.evaluate(element => {
        const box = element.getBoundingClientRect();
        return element.scrollWidth <= element.clientWidth && box.left >= 0 && box.right <= document.documentElement.clientWidth;
      }), String(stop)).toBe(true);
    }
  });
});

test('motion pauses on the scores before routing', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="arrive"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  await expect(scene.locator('[data-board]')).not.toHaveAttribute('data-output');
});
