import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PROJECTION_STOPS, PROJECTION_TIMELINE as tl } from '../../src/lessons/vectors/projection-hero';

const selector = '[data-stage="hero-vector-projection"]';
const time = (t: number) => t.toFixed(3);
async function open(page: Page) {
  await page.goto('chapters/vector-projection/');
  const scene = page.locator(selector);
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  await scene.evaluate(el => el.scrollIntoView({ block: 'center' }));
  return scene;
}

test('reduced motion steps through every exact case and keeps focus at the end', async ({ page }) => {
  const scene = await open(page);
  await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
  await expect(scene.locator('[data-equation]')).toHaveCount(0);
  await expect(scene.locator('[data-given] .formula')).toHaveCount(2);
  await expect(scene.locator('[data-hero-scrub]')).toHaveAttribute('aria-valuetext', '7.0 of 29 seconds, Predict');
  await scene.locator('[data-hero-chip="setup"]').click();
  const next = scene.locator('[data-hero-next]');
  const shadows = [null, '(39/25, 52/25)', '(39/25, 52/25)', '(−24/25, −32/25)', '(0, 0)', '(39/25, 52/25)'];
  for (const [index, stop] of PROJECTION_STOPS.slice(1).entries()) {
    await next.click();
    await expect(scene).toHaveAttribute('data-scene-time', time(stop));
    await expect(scene).toHaveAttribute('data-at-rest', 'true');
    const shadow = shadows[index];
    if (shadow === null) await expect(next).toHaveText('Skip guess · continue');
    else await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', shadow!);
  }
  await expect(next).toHaveText('Next step');
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await expect(next).toBeFocused();
});

test('arrow keys move the guess along the line and Enter locks the point', async ({ page }) => {
  const scene = await open(page);
  const guess = scene.getByRole('button', { name: /Your guess for the shadow foot/ });
  await guess.press('ArrowUp');
  await expect(guess).toHaveAttribute('aria-label', 'Your guess for the shadow foot (0.9, 1.2)');
  await guess.press('Enter');
  await expect(scene.locator('[data-hero-said]')).toHaveText('Guess locked at (0.9, 1.2).');
  await scene.getByRole('button', { name: 'Show me', exact: true }).click();
  await expect(scene.locator('[data-part="guess-mark"]')).toBeVisible();
  await scene.locator('[data-hero-next]').click();
  await expect(scene.locator('[data-dot-product]')).toHaveText('a·b = 3·(−1) + 4·4 = 13');
  await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess was 1.1 units from the shadow foot.');
});

test('Space locks the untouched prediction', async ({ page }) => {
  const scene = await open(page);
  await scene.getByRole('button', { name: /Your guess for the shadow foot/ }).press('Space');
  await expect(scene.locator('[data-hero-said]')).toHaveText('Guess locked at (0.6, 0.8).');
  await expect(scene.locator('[data-hero-next]')).toHaveText('Show me');
});

test('explore updates on keyboard and drag, holding the viewport steady until release', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="explore"]').click();
  const a = scene.getByRole('button', { name: /^a tip/ });
  for (let step = 0; step < 3; step++) await a.press('ArrowLeft');
  await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '(87/73, 232/73)');
  await expect(scene.locator('[data-hero-said]')).toHaveText('a = (1.5, 4). Shadow foot (87/73, 232/73).');

  const svg = scene.locator('svg[data-plane]');
  await svg.evaluate(el => el.scrollIntoView({ block: 'center' }));
  const scale = Number(await svg.getAttribute('data-scale'));
  const box = (await svg.boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x - scale, y - 4 * scale);
  await page.mouse.down();
  await page.mouse.move(x + 4 * scale, y - 4 * scale, { steps: 8 });
  await expect(scene).toHaveAttribute('data-at-rest', 'false');
  await expect(scene.locator('[data-equation]')).toHaveText('Values return when it stops.');
  await expect(scene.locator('[data-part="shadow-label"]')).toHaveCount(0);
  await expect(svg).toHaveAttribute('data-scale', String(scale));
  await page.mouse.up();
  await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '(132/73, 352/73)');
  await expect(scene.locator('[data-hero-said]')).toHaveText('b = (4, 4). Shadow foot (132/73, 352/73).');
  await expect.poll(async () => Number(await svg.getAttribute('data-scale'))).toBeLessThan(scale);
  expect(await svg.evaluate(el => {
    const bounds = el.getBoundingClientRect();
    const foot = el.querySelector('[data-part="shadow-foot"]')!.getBoundingClientRect();
    return foot.left >= bounds.left && foot.right <= bounds.right && foot.top >= bounds.top && foot.bottom <= bounds.bottom;
  })).toBe(true);
});

for (const theme of ['light', 'dark'] as const) test.describe(theme, () => {
  test.use({ colorScheme: theme });
  test('axe passes at prediction, read and explore', async ({ page }) => {
    const scene = await open(page);
    for (const beat of ['guess', 'read', 'explore']) {
      if (beat !== 'guess') await scene.locator('[data-hero-chip="' + beat + '"]').click();
      expect((await new AxeBuilder({ page }).include(selector).analyze()).violations, beat).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('autoplay pauses at the prediction and resumes with a number-free drop', async ({ page }) => {
    const scene = await open(page);
    await expect(scene).toHaveAttribute('data-playing', 'true');
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')), { timeout: 12_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await scene.getByRole('button', { name: 'Skip guess · continue' }).click();
    await expect(scene.locator('[data-equation]')).toHaveText('Values return when it stops.');
    await expect(scene.locator('[data-part="shadow-label"]')).toHaveCount(0);
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '(39/25, 52/25)');
  });

  test('focus before the scene is half visible claims the prediction without rewinding', async ({ page }) => {
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ ...viewport, height: 240 });
    await page.goto('chapters/vector-projection/');
    const scene = page.locator(selector);
    await expect(scene).toHaveAttribute('data-hydrated', 'true');
    const guess = scene.getByRole('button', { name: /Your guess for the shadow foot/ });
    await guess.focus();
    await page.setViewportSize(viewport);
    await scene.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(500);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await expect(guess).toBeFocused();
  });
});
