import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { TRANSFORM_STOPS, TRANSFORM_TIMELINE as tl } from '../../src/lessons/linear-algebra/transform-hero';

async function open(page: Page) {
  await page.goto('chapters/matrix-transformations/');
  const scene = page.locator('[data-hero-scene="matrix-transform"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true'); await scene.scrollIntoViewIfNeeded(); return scene;
}
const time = (t: number) => t.toFixed(3);

// The suite runs with reducedMotion: 'reduce': no autoplay; Next step lands on finished states.
test.describe('reduced motion', () => {
  test('steps through the reading, both varied recipes, then explore', async ({ page }) => {
    const scene = await open(page);
    await page.waitForTimeout(500);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('columns')));
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', 'recipe');
    const next = scene.locator('[data-hero-next]');
    // A(2, 1) = (5/2, 2); A(−1, 2) = (−5/2, 3/2); A(1, −3/2) = (9/4, −1); explore starts again from x = (2, 1).
    const expected = ['(2.5, 2)', '(2.5, 2)', '(−2.5, 1.5)', '(2.25, −1)', '(2.5, 2)'];
    const stops = TRANSFORM_STOPS.filter(s => s > tl.end('columns'));
    expect(stops).toHaveLength(expected.length);
    for (const [i, stop] of stops.entries()) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', time(stop));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', expected[i]!);
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).toBeFocused(); // the button stays in place, so focus is not dropped at the end
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
  });

  test('a keyboard guess is kept and compared with the exact Ax', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.getByRole('button', { name: /Your guess for Ax/ });
    await guess.focus(); await guess.press('ArrowUp');
    await expect(scene).toHaveAttribute('data-guess', '2,1.5');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess locked at (2, 1.5).');
    await scene.locator('[data-hero-chip="morph"]').click();
    await expect(scene.locator('[data-guess-mark]')).toHaveCount(1);
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess (2, 1.5) was 0.71 away from Ax = (2.5, 2).');
  });

  test('Enter locks in a guess without moving it (x itself is a valid guess)', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.getByRole('button', { name: /Your guess for Ax/ });
    await guess.focus(); await guess.press('Enter');
    await expect(scene).toHaveAttribute('data-guess', '2,1');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess (2, 1) was 1.12 away');
  });

  test('explore: keyboard edits are announced; a drag past the view refits the plane to keep Ax visible', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="read"]').click();
    for (let i = 0; i < 3; i++) await scene.locator('[data-hero-next]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
    const a1 = scene.getByRole('button', { name: /Ae₁ tip/ });
    await expect(a1).toHaveAttribute('aria-label', 'Ae₁ tip (1.5, 0.5)');
    await a1.focus(); await expect(a1).toBeFocused(); await a1.press('ArrowRight');
    await expect(a1).toHaveAttribute('aria-label', 'Ae₁ tip (2, 0.5)');
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '(3.5, 2)');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Ae₁ = (2, 0.5). Now Ax = (3.5, 2).');

    const plane = scene.locator('svg[data-plane]'), before = Number(await plane.getAttribute('data-scale'));
    const box = (await a1.boundingBox())!, cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + before * 1.5, cy, { steps: 6 }); await page.mouse.up();
    await expect(a1).toHaveAttribute('aria-label', 'Ae₁ tip (3.5, 0.5)');
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '(6.5, 2)');
    await expect.poll(async () => Number(await plane.getAttribute('data-scale'))).toBeLessThan(before);
    const inside = await scene.evaluate(root => {
      const svg = root.querySelector('svg[data-plane]')!.getBoundingClientRect(), head = root.querySelector('[data-part="x"]')!.getBoundingClientRect();
      return head.left >= svg.left - 1 && head.right <= svg.right + 1 && head.top >= svg.top - 1 && head.bottom <= svg.bottom + 1;
    });
    expect(inside).toBe(true);
  });
});

for (const theme of ['light', 'dark'] as const) test.describe('accessibility ' + theme, () => {
  test.use({ colorScheme: theme });
  test('the scene passes axe at the guess, mid-reading and in explore', async ({ page }) => {
    const scene = await open(page);
    for (const chip of [null, 'read', 'any'] as const) {
      if (chip) await scene.locator(`[data-hero-chip="${chip}"]`).click();
      expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, chip ?? 'guess').toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('focusing the guess handle stops autoplay from rewinding under the reader', async ({ page }) => {
    await page.goto('chapters/matrix-transformations/');
    const scene = page.locator('[data-hero-scene="matrix-transform"]');
    await expect(scene).toHaveAttribute('data-hydrated', 'true');
    const guess = scene.getByRole('button', { name: /Your guess for Ax/ });
    await guess.focus(); // focus scrolls the scene into view; the focusin claim must land before autoplay could start
    await page.waitForTimeout(800);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('columns')));
    await expect(guess).toBeFocused();
  });

  test('revisiting Columns pauses at the prediction again', async ({ page }) => {
    test.setTimeout(30_000);
    const scene = await open(page);
    await scene.locator('[data-hero-chip="columns"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('columns')), { timeout: 8_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await scene.locator('[data-hero-play]').click(); // skip the guess: the hold is now consumed
    await expect(scene).toHaveAttribute('data-beat', 'morph');
    await scene.locator('[data-hero-chip="columns"]').click(); // seeking back re-arms it
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('columns')), { timeout: 8_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
  });
});
