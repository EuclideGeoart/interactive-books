import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { GD_STOPS, GD_TIMELINE as tl } from '../../src/lessons/optimization/descent-hero';

async function open(page: Page) {
  await page.goto('chapters/gradient-descent/');
  const scene = page.locator('[data-hero-scene="descent"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true'); await scene.scrollIntoViewIfNeeded(); return scene;
}
const time = (t: number) => t.toFixed(3);
const afterGuess = GD_STOPS.filter(s => s > tl.end('guess'));

test.describe('reduced motion', () => {
  test('steps through the first step, the zigzag, both step sizes, then explore', async ({ page }) => {
    const scene = await open(page);
    await page.waitForTimeout(500);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', 'question');
    const next = scene.locator('[data-hero-next]');
    const expected = [
      ['(1.2, −0.6)', '0.4'], ['(1.2, −0.6)', '0.4'], ['θ6=(0.093312, 0.046656)', '0.4'],
      ['θ6=(0.35595703125, 0)', '0.25'], ['θ6=(0.024461180928, 1.586874322944)', '0.52'], ['θ6=(0.093312, 0.046656)', '0.4'],
    ] as const;
    expect(afterGuess).toHaveLength(expected.length);
    for (const [i, stop] of afterGuess.entries()) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', time(stop));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', expected[i]![0]);
      await expect(scene.locator('[data-eta]')).toHaveText(expected[i]![1]);
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).toBeFocused();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
  });

  test('a keyboard guess that hits θ₁ exactly is announced and praised', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.getByRole('button', { name: /Your guess for θ₁/ });
    await guess.focus();
    for (let i = 0; i < 4; i++) await guess.press('ArrowLeft');
    for (let i = 0; i < 8; i++) await guess.press('ArrowDown');
    await expect(scene).toHaveAttribute('data-guess', '1.2,-0.6');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess locked at (1.2, −0.6).');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess was exactly right.');
    await expect(scene.locator('[data-guess-mark]')).toHaveCount(1);
  });

  test('Enter locks θ₀ itself as the guess and reports the distance', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.getByRole('button', { name: /Your guess for θ₁/ });
    await guess.focus(); await guess.press('Enter');
    await expect(scene).toHaveAttribute('data-guess', '2,1');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess (2, 1) was 1.79 away.');
  });

  test('explore: η = 0.5 bounces forever, 0.55 diverges; moving θ₀ is announced', async ({ page }) => {
    const scene = await open(page);
    for (let i = 0; i < afterGuess.length; i++) await scene.locator('[data-hero-next]').click();
    const eta = scene.locator('[data-eta-input]');
    await eta.focus(); await eta.press('ArrowRight');
    await expect(scene.locator('[data-eta]')).toHaveText('0.45');
    await eta.press('ArrowRight');
    await expect(scene.locator('[data-verdict]')).toContainText('Bouncing forever');
    await eta.press('ArrowRight');
    await expect(scene.locator('[data-verdict]')).toContainText('Diverging');
    await expect(scene.locator('[data-hero-said]')).toContainText('η = 0.55 from (2, 1)');
    await eta.press('Home');
    const start = scene.getByRole('button', { name: /Start θ₀/ });
    await start.focus(); await start.press('ArrowLeft');
    await expect(start).toHaveAttribute('aria-label', 'Start θ₀ (1.8, 1)');
    await expect(scene.locator('[data-hero-said]')).toContainText('from (1.8, 1)');
    await expect(scene.locator('[data-verdict]')).toContainText('Settling');
  });
});

for (const theme of ['light', 'dark'] as const) test.describe('accessibility ' + theme, () => {
  test.use({ colorScheme: theme });
  test('the scene passes axe at the guess, the reading, the zigzag table, the blow-up and in explore', async ({ page }) => {
    const scene = await open(page);
    const check = async (label: string) => expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, label).toEqual([]);
    await check('guess');
    await scene.locator('[data-hero-chip="read"]').click(); await check('read');
    await scene.locator('[data-hero-chip="descend"]').click(); await check('descend');
    await scene.locator('[data-hero-chip="cases"]').click(); await scene.locator('[data-hero-next]').click();
    await expect(scene).toHaveAttribute('data-case', 'explode'); await check('explode');
    await scene.locator('[data-hero-next]').click(); await check('explore');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('focusing the guess stops autoplay from rewinding under the reader', async ({ page }) => {
    await page.goto('chapters/gradient-descent/');
    const scene = page.locator('[data-hero-scene="descent"]');
    await expect(scene).toHaveAttribute('data-hydrated', 'true');
    const guess = scene.getByRole('button', { name: /Your guess for θ₁/ });
    await guess.focus();
    await page.waitForTimeout(800);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
    await expect(guess).toBeFocused();
  });

  test('playing from the start pauses at the guess', async ({ page }) => {
    test.setTimeout(30_000);
    const scene = await open(page);
    await scene.locator('[data-hero-chip="map"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')), { timeout: 14_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await expect(scene.locator('[data-hero-play]')).toHaveText('Skip guess · continue');
  });
});
