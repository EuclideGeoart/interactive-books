import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SECANT_STOPS, SECANT_TIMELINE as tl } from '../../src/lessons/calculus/secant-hero';

const selector = '[data-stage="hero-secant-tangent"]';
const time = (t: number) => t.toFixed(3);
async function open(page: Page) {
  await page.goto('chapters/derivative-secant-tangent/');
  const scene = page.locator(selector);
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  await scene.evaluate(el => el.scrollIntoView({ block: 'center' }));
  return scene;
}

test('reduced motion steps through the closer pair, the limit and both later tangents', async ({ page }) => {
  const scene = await open(page);
  await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
  await expect(scene.locator('[data-part="tangent"]')).toHaveCount(0);
  await scene.locator('[data-hero-chip="setup"]').click();
  const next = scene.locator('[data-hero-next]');
  const shown = ['2', '1.5', '1.25', '1.25', '0', '−1', '1.25'];
  for (const [i, stop] of SECANT_STOPS.slice(1).entries()) {
    await next.click();
    await expect(scene).toHaveAttribute('data-scene-time', time(stop));
    await expect(scene).toHaveAttribute('data-at-rest', 'true');
    await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', shown[i]!);
  }
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await expect(next).toBeFocused();
});

test('keyboard prediction locks, changes the continue button and reports the gap', async ({ page }) => {
  const scene = await open(page);
  const guess = scene.getByRole('slider', { name: /Your guess for the tangent slope/ });
  await guess.press('ArrowRight');
  await guess.press('Enter');
  await expect(guess).toHaveAttribute('aria-valuetext', 'slope 0.25');
  await expect(scene.locator('[data-hero-said]')).toHaveText('Guess locked at slope 0.25.');
  await scene.getByRole('button', { name: 'Show me', exact: true }).click();
  await expect(scene.locator('[data-part="tangent"]')).toHaveCount(0);
  await scene.locator('[data-hero-next]').click();
  await expect(scene.locator('[data-part="secant"]')).toHaveCount(0);
  await expect(scene.locator('[data-equation]')).toContainText('At h = 0 the quotient is undefined.');
  await scene.locator('[data-hero-next]').click();
  await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess was 1 slope unit away.');
});

test('explore moves both points, announces exact slopes and keeps the drag visible', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="explore"]').click();
  const p = scene.getByRole('button', { name: /^Point P/ });
  const q = scene.getByRole('button', { name: /^Point Q/ });
  await p.press('ArrowRight');
  await expect(scene.locator('[data-hero-said]')).toContainText('Tangent slope 1.5.');
  await q.press('ArrowLeft');
  await expect(scene.locator('[data-hero-said]')).toHaveText('x = 1.5, h = 0.5. Secant slope 1.75. Tangent slope 1.5.');

  const svg = scene.locator('svg[data-plane]');
  await svg.evaluate(el => el.scrollIntoView({ block: 'center' }));
  const scale = Number(await svg.getAttribute('data-scale'));
  const box = (await q.locator('.ring').boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - scale, y, { steps: 6 });
  await expect(scene.locator('[data-equation]')).toHaveText('Values return when it stops.');
  await expect(svg).toHaveAttribute('data-scale', String(scale));
  await page.mouse.up();
  await expect(scene.locator('[data-hero-said]')).toHaveText('x = 1.5, h = −0.5. Secant slope 1.25. Tangent slope 1.5.');
  const plane = (await svg.boundingBox())!, tip = (await q.locator('.ring').boundingBox())!;
  expect(tip.x).toBeGreaterThan(plane.x);
  expect(tip.y).toBeGreaterThan(plane.y);
  expect(tip.x + tip.width).toBeLessThan(plane.x + plane.width);
  expect(tip.y + tip.height).toBeLessThan(plane.y + plane.height);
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

  test('autoplay pauses at prediction and resumes with a number-free approach', async ({ page }) => {
    const scene = await open(page);
    await expect(scene).toHaveAttribute('data-playing', 'true');
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')), { timeout: 12_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await scene.getByRole('button', { name: 'Skip guess · continue' }).click();
    await expect(scene.locator('[data-equation]')).toHaveText('Values return when it stops.');
    await expect(scene.locator('[data-part="q-label"]')).toHaveCount(0);
    await expect(scene.locator('[data-part="tangent"]')).toBeVisible({ timeout: 12_000 });
  });

  test('focusing the guess before the scene is half visible claims the playhead', async ({ page }) => {
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ ...viewport, height: 240 });
    await page.goto('chapters/derivative-secant-tangent/');
    const scene = page.locator(selector);
    await expect(scene).toHaveAttribute('data-hydrated', 'true');
    const guess = scene.getByRole('slider', { name: /Your guess for the tangent slope/ });
    await guess.focus();
    await page.setViewportSize(viewport);
    await scene.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(500);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await expect(guess).toBeFocused();
  });
});
