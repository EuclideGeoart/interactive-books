import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { EXPLORE_START, ROWS, STOPS, TL, exploreRow, point } from '../../../src/parts/p05/hero/attention-hero';

async function open(page: Page) {
  await page.goto('chapters/self-attention-complete-numerical-trace/');
  const scene = page.locator('[data-hero-scene="attention"]'); await expect(scene).toHaveAttribute('data-hydrated', 'true'); await scene.scrollIntoViewIfNeeded(); return scene;
}
const after = STOPS.filter(stop => stop > TL.end('guess'));

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('steps through every still picture with the model’s own output', async ({ page }) => {
    const scene = await open(page), next = scene.locator('[data-hero-next]'), board = scene.locator('[data-board]');
    await expect(board).toHaveAttribute('data-equation', 'question');
    const queries = [null, 2, 2, 0, 1, 2]; expect(after).toHaveLength(queries.length);
    for (const [i, stop] of after.entries()) {
      await next.click(); await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3)); await expect(scene).toHaveAttribute('data-at-rest', 'true');
      const q = queries[i]!; await expect(board).toHaveAttribute('data-equation', q === null ? 'question' : `${q}:${point(ROWS[q]!.output)}`);
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true'); await expect(next).toBeFocused();
  });
  test('a keyboard guess is announced, then measured', async ({ page }) => {
    const scene = await open(page), guess = scene.getByRole('button', { name: /Your guess for the blend/ });
    await guess.focus(); await guess.press('Shift+ArrowRight'); for (let i = 0; i < 11; i++) await guess.press('ArrowUp');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess set at (0.75, 0.75).');
    await scene.locator('[data-hero-chip="read"]').click(); await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess was right there.');
  });
  test('explore follows the query by keyboard and by pointer', async ({ page }) => {
    const scene = await open(page); await scene.locator('[data-hero-chip="explore"]').click();
    const query = scene.getByRole('button', { name: /Token 2’s query/ }), board = scene.locator('[data-board]');
    await query.focus(); await query.press('ArrowRight'); const moved = { x: EXPLORE_START.x + .25, y: EXPLORE_START.y };
    await expect(board).toHaveAttribute('data-equation', `2:${point(exploreRow(moved).output)}`); await expect(scene.locator('[data-hero-said]')).toContainText(`Query ${point(moved)}`);
    await query.scrollIntoViewIfNeeded(); const before = await board.getAttribute('data-equation'), ring = (await query.locator('.hp-ring').boundingBox())!;
    const x = ring.x + ring.width / 2, y = ring.y + ring.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 60, y + 60, { steps: 5 }); await page.mouse.up();
    await expect(board).not.toHaveAttribute('data-equation', before!);
  });
  test('passes axe and fits the page at the guess, reading, mask and explore steps', async ({ page }) => {
    const scene = await open(page);
    for (const chip of ['guess', 'read', 'mask', 'explore']) {
      await scene.locator(`[data-hero-chip="${chip}"]`).click();
      expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, chip).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
  });
});
test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('plays from the start and waits at the prediction', async ({ page }) => {
    const scene = await open(page); await scene.locator('[data-hero-chip="messages"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 }); await expect(scene).toHaveAttribute('data-playing', 'false');
    await expect(scene.locator('[data-hero-play]')).toHaveText('Skip guess · continue');
  });
  test('focusing the guess stops autoplay from rewinding', async ({ page }) => {
    // Autoplay needs half the scene on screen: a short window prevents it until the reader has taken control.
    const size = page.viewportSize()!; await page.setViewportSize({ width: size.width, height: 300 });
    await page.goto('chapters/self-attention-complete-numerical-trace/'); const scene = page.locator('[data-hero-scene="attention"]'); await expect(scene).toHaveAttribute('data-hydrated', 'true');
    const guess = scene.getByRole('button', { name: /Your guess for the blend/ }); await guess.focus();
    await page.setViewportSize({ width: size.width, height: 1400 }); await page.waitForTimeout(600);
    await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3)); await expect(guess).toBeFocused();
  });
});
