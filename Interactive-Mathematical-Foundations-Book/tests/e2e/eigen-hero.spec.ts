import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { EIG_STOPS, EIG_TIMELINE as tl } from '../../src/lessons/linear-algebra/eigen-hero';

async function open(page: Page) {
  await page.goto('chapters/eigenvalues-eigenvectors/');
  const scene = page.locator('[data-hero-scene="eigen"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true'); await scene.scrollIntoViewIfNeeded(); return scene;
}
const time = (t: number) => t.toFixed(3);
const afterGuess = EIG_STOPS.filter(s => s > tl.end('guess'));

test.describe('reduced motion', () => {
  test('steps through the sweep, the reading, the whole plane, three cases, then explore', async ({ page }) => {
    const scene = await open(page);
    await page.waitForTimeout(500);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '(−1, 2)→(3, −1)');
    await expect(scene.locator('[data-part^="eigen-line"]')).toHaveCount(0);
    const next = scene.locator('[data-hero-next]');
    const expected = ['(1, −2)→(−3, 1)', 'pairs', 'pairs', 'rotation', 'shear', 'scale', '(−1, 2)→(3, −1)'];
    expect(afterGuess).toHaveLength(expected.length);
    for (const [i, stop] of afterGuess.entries()) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', time(stop));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', expected[i]!);
      if (i === 0) await expect(scene.locator('[data-part^="eigen-line"]')).toHaveCount(2);
      if (expected[i] === 'rotation') await expect(scene.locator('[data-part^="eigen-line"]')).toHaveCount(0);
      if (expected[i] === 'shear') await expect(scene.locator('[data-part^="held-eigen"]')).toHaveCount(1);
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).toBeFocused();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
  });

  test('a keyboard guess is locked, announced and scored against the nearest eigen-line', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.getByRole('button', { name: /Your guess for a direction/ });
    await guess.focus();
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown']) await guess.press(key);
    await expect(scene).toHaveAttribute('data-guess', '2,1.5');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess locked: the line through (2, 1.5).');
    await scene.locator('[data-hero-chip="read"]').click();
    // The line through (2, 1.5) is 10° from the eigen-line along (2, 1).
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess was 10° away from the nearest eigen-line.');
  });

  test('Enter locks the starting direction (the y-axis)', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.getByRole('button', { name: /Your guess for a direction/ });
    await guess.focus(); await guess.press('Enter');
    await expect(scene).toHaveAttribute('data-guess', '0,2');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess was 45° away');
  });

  test('explore: moving v onto an eigen-line is announced with its eigenvalue; columns move the lines', async ({ page }) => {
    const scene = await open(page);
    for (let i = 0; i < afterGuess.length; i++) await scene.locator('[data-hero-next]').click();
    const v = scene.getByRole('button', { name: /^v tip/ });
    await v.focus();
    for (let i = 0; i < 6; i++) await v.press('ArrowRight');
    for (let i = 0; i < 2; i++) await v.press('ArrowDown');
    await expect(v).toHaveAttribute('aria-label', 'v tip (2, 1)');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Av = (4, 2). On v’s line: λ = 2.');
    await v.press('ArrowDown');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Av = (3, 2). Off v’s line.');
    const a2 = scene.getByRole('button', { name: /Ae₂ tip/ });
    await a2.focus(); for (let i = 0; i < 4; i++) await a2.press('ArrowLeft');
    // Ae₂ = (0, 0): A = [1, 0; 1, 0] sends v = (2, 0.5) to (2, 2), and its eigen-lines move with it.
    await expect(scene.locator('[data-hero-said]')).toHaveText('Av = (2, 2). Off v’s line.');
    await expect(scene.locator('[data-part^="eigen-line"]')).toHaveCount(2);
  });
});

for (const theme of ['light', 'dark'] as const) test.describe('accessibility ' + theme, () => {
  test.use({ colorScheme: theme });
  test('the scene passes axe at the guess, the reading, a held case and in explore', async ({ page }) => {
    const scene = await open(page);
    expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, 'guess').toEqual([]);
    await scene.locator('[data-hero-chip="read"]').click();
    expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, 'read').toEqual([]);
    await scene.locator('[data-hero-chip="cases"]').click();
    expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, 'rotation').toEqual([]);
    for (let i = 0; i < 3; i++) await scene.locator('[data-hero-next]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
    expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, 'explore').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('focusing the guess stops autoplay from rewinding under the reader', async ({ page }) => {
    await page.goto('chapters/eigenvalues-eigenvectors/');
    const scene = page.locator('[data-hero-scene="eigen"]');
    await expect(scene).toHaveAttribute('data-hydrated', 'true');
    const guess = scene.getByRole('button', { name: /Your guess for a direction/ });
    await guess.focus();
    await page.waitForTimeout(800);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
    await expect(guess).toBeFocused();
  });

  test('playing from the start pauses at the guess', async ({ page }) => {
    test.setTimeout(30_000);
    const scene = await open(page);
    await scene.locator('[data-hero-chip="turn"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')), { timeout: 12_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await expect(scene.locator('[data-hero-play]')).toHaveText('Skip guess · continue');
  });
});
