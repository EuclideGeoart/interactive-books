import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { DET_STOPS, DET_TIMELINE as tl } from '../../src/lessons/linear-algebra/determinant-hero';

async function open(page: Page) {
  await page.goto('chapters/matrix-determinant/');
  const scene = page.locator('[data-hero-scene="determinant"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true'); await scene.scrollIntoViewIfNeeded(); return scene;
}
const time = (t: number) => t.toFixed(3);

// The suite runs with reducedMotion: 'reduce': no autoplay; Next step lands on finished states.
test.describe('reduced motion', () => {
  test('steps through the reading, the shear, the flat map, the mirror, then explore', async ({ page }) => {
    const scene = await open(page);
    await page.waitForTimeout(500);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('columns')));
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', 'question');
    const next = scene.locator('[data-hero-next]');
    const expected = [['2.75', 'kept'], ['2.75', 'kept'], ['1', 'kept'], ['0', 'collapsed'], ['−2.75', 'flipped'], ['2.75', 'kept']] as const;
    const stops = DET_STOPS.filter(s => s > tl.end('columns'));
    expect(stops).toHaveLength(expected.length);
    for (const [i, stop] of stops.entries()) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', time(stop));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', expected[i]![0]);
      await expect(scene.locator('[data-orientation]')).toHaveText(expected[i]![1]);
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).toBeFocused();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
  });

  test('a keyboard guess is locked, announced and compared with det A', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.locator('[data-guess-input]');
    await guess.focus(); for (let i = 0; i < 6; i++) await guess.press('ArrowRight');
    await expect(scene).toHaveAttribute('data-guess', '2.5');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess locked: area 2.5.');
    await expect(scene.locator('[data-guess-square]')).toHaveCount(1);
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess, 2.5, was 0.25 away.');
    await expect(scene.locator('[data-guess-square]')).toHaveCount(1); // kept beside the answer while reading
  });

  test('Enter locks in the starting value (area unchanged is a valid guess)', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.locator('[data-guess-input]');
    await guess.focus(); await guess.press('Enter');
    await expect(scene).toHaveAttribute('data-guess', '1');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess, 1, was 1.75 away.');
  });

  test('explore: keyboard edits are announced, the sign flips, and a drag refits the plane', async ({ page }) => {
    const scene = await open(page);
    for (let i = 0; i < DET_STOPS.filter(s => s > tl.end('columns')).length; i++) await scene.locator('[data-hero-next]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
    const a1 = scene.getByRole('button', { name: /Ae₁ tip/ }), a2 = scene.getByRole('button', { name: /Ae₂ tip/ });
    await a1.focus(); await a1.press('ArrowLeft');
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '1.75');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Ae₁ = (1, 0.5). Now det A = 1.75, orientation kept.');
    await a2.focus(); for (let i = 0; i < 4; i++) await a2.press('ArrowDown');
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '−0.25');
    await expect(scene.locator('[data-orientation]')).toHaveText('flipped');

    const plane = scene.locator('svg[data-plane]'), before = Number(await plane.getAttribute('data-scale'));
    const box = (await a1.boundingBox())!, cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + before * 2.5, cy, { steps: 8 }); await page.mouse.up();
    await expect(a1).toHaveAttribute('aria-label', 'Ae₁ tip (3.5, 0.5)');
    await expect.poll(async () => Number(await plane.getAttribute('data-scale'))).toBeLessThan(before);
    const inside = await scene.evaluate(root => {
      const svg = root.querySelector('svg[data-plane]')!.getBoundingClientRect();
      return [...root.querySelectorAll('[data-part="square"], [data-part="rect"]')].every(el => {
        const r = el.getBoundingClientRect(); return r.left >= svg.left - 1 && r.right <= svg.right + 1 && r.top >= svg.top - 1 && r.bottom <= svg.bottom + 1;
      });
    });
    expect(inside).toBe(true);
  });
});

for (const theme of ['light', 'dark'] as const) test.describe('accessibility ' + theme, () => {
  test.use({ colorScheme: theme });
  test('the scene passes axe at the guess, the reading, the mirror and in explore', async ({ page }) => {
    const scene = await open(page);
    expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, 'guess').toEqual([]);
    await scene.locator('[data-hero-chip="read"]').click();
    expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, 'read').toEqual([]);
    for (let i = 0; i < 3; i++) await scene.locator('[data-hero-next]').click(); // shear, flat, mirror
    await expect(scene.locator('[data-orientation]')).toHaveText('flipped');
    expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, 'mirror').toEqual([]);
    await scene.locator('[data-hero-next]').click();
    expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, 'explore').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('focusing the guess stops autoplay from rewinding under the reader', async ({ page }) => {
    await page.goto('chapters/matrix-determinant/');
    const scene = page.locator('[data-hero-scene="determinant"]');
    await expect(scene).toHaveAttribute('data-hydrated', 'true');
    const guess = scene.locator('[data-guess-input]');
    await guess.focus();
    await page.waitForTimeout(800);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('columns')));
    await expect(guess).toBeFocused();
  });

  test('playing from the start pauses at the guess', async ({ page }) => {
    test.setTimeout(30_000);
    const scene = await open(page);
    await scene.locator('[data-hero-chip="square"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('columns')), { timeout: 10_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await expect(scene.locator('[data-hero-play]')).toHaveText('Skip guess · continue');
  });
});
