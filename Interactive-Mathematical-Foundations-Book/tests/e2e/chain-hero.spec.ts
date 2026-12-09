import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CHAIN_STOPS, CHAIN_TIMELINE as tl } from '../../src/lessons/calculus/chain-hero';

const selector = '[data-stage="hero-chain-rule"]';
const time = (t: number) => t.toFixed(3);
async function open(page: Page) {
  await page.goto('chapters/chain-rule/');
  const scene = page.locator(selector);
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  await scene.evaluate(el => el.scrollIntoView({ block: 'center' }));
  return scene;
}

test('reduced motion steps through the two landings, the reversal and the flat output', async ({ page }) => {
  const scene = await open(page);
  await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
  await expect(scene.locator('[data-part="dy"]')).toHaveCount(0);
  await scene.locator('[data-hero-chip="setup"]').click();
  const next = scene.locator('[data-hero-next]');
  const shown = [undefined, '3', '15/4', '15/4', '−15/4', '0', '15/4'];
  for (const [i, stop] of CHAIN_STOPS.slice(1).entries()) {
    await next.click();
    await expect(scene).toHaveAttribute('data-scene-time', time(stop));
    await expect(scene).toHaveAttribute('data-at-rest', 'true');
    const result = shown[i];
    if (result !== undefined) await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', result);
    if (result === '−15/4') {
      const start = Number(await scene.locator('[data-part="du-start"]').getAttribute('cx'));
      const end = Number(await scene.locator('[data-part="du-end"]').getAttribute('cx'));
      expect(end).toBeLessThan(start);
    }
    if (result === '0') await expect(scene.locator('[data-part="dy"]')).toHaveCount(0);
  }
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await expect(next).toBeFocused();
});

test('keyboard prediction changes the drawn interval, locks the guess and reports the gap', async ({ page }) => {
  const scene = await open(page);
  const guess = scene.getByRole('slider', { name: /Your guess for the combined stretch/ });
  const arrow = scene.locator('[data-part="guess-interval"] path');
  const before = await arrow.getAttribute('d');
  await guess.press('ArrowRight');
  await guess.press('Enter');
  await expect(guess).toHaveAttribute('aria-valuetext', 'factor 1.75');
  await expect(arrow).not.toHaveAttribute('d', before!);
  await expect(scene.locator('[data-hero-said]')).toHaveText('Guess locked at factor 1.75.');
  await scene.getByRole('button', { name: 'Show me', exact: true }).click();
  await expect(scene.locator('[data-part="du"]')).toBeVisible();
  await expect(scene.locator('[data-part="dy"]')).toHaveCount(0);
  await scene.locator('[data-hero-next]').click();
  await scene.locator('[data-hero-next]').click();
  await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess was off by 2.');
});

test('explore updates the input and the nudge and compares the two exact rates', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="explore"]').click();
  const input = scene.getByRole('button', { name: /^Input x/ });
  const nudge = scene.getByRole('button', { name: /^Nudge size/ });
  await input.press('ArrowLeft');
  await expect(scene.locator('[data-hero-said]')).toContainText('Local rate 45/32. Finite ratio 319/128.');
  await nudge.press('ArrowLeft');
  await expect(scene.locator('[data-hero-said]')).toContainText('nudge 3/16. Local rate 45/32. Finite ratio 17931/8192.');

  const svg = scene.locator('svg[data-plane]');
  await svg.evaluate(el => el.scrollIntoView({ block: 'center' }));
  const scale = Number(await svg.getAttribute('data-scale'));
  const box = (await nudge.locator('.ring').boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - scale / 8, y, { steps: 6 });
  await expect(scene.locator('[data-equation]')).toHaveText('Values return when it stops.');
  await expect(svg).toHaveAttribute('data-scale', String(scale));
  await page.mouse.up();
  await expect(scene.locator('[data-hero-said]')).toHaveText('x = 5/4, nudge 1/16. Local rate 45/32. Finite ratio 13489/8192.');
  await expect(scene.locator('[data-equation]')).toHaveAttribute('data-equation', '45/32');
  const plane = (await svg.boundingBox())!, tip = (await scene.locator('[data-part="finite-end"]').boundingBox())!;
  expect(tip.x).toBeGreaterThan(plane.x);
  expect(tip.x + tip.width).toBeLessThan(plane.x + plane.width);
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

  test('autoplay pauses at prediction and resumes with a number-free transfer', async ({ page }) => {
    const scene = await open(page);
    await expect(scene).toHaveAttribute('data-playing', 'true');
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')), { timeout: 12_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await scene.getByRole('button', { name: 'Skip guess · continue' }).click();
    await expect(scene.locator('[data-part="transfer"]')).toBeVisible();
    await expect(scene.locator('[data-equation]')).toHaveText('Values return when it stops.');
    await expect(scene.locator('[data-part="dy"]')).toBeVisible({ timeout: 12_000 });
  });

  test('focusing the guess before the scene is half visible claims the playhead', async ({ page }) => {
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ ...viewport, height: 240 });
    await page.goto('chapters/chain-rule/');
    const scene = page.locator(selector);
    await expect(scene).toHaveAttribute('data-hydrated', 'true');
    const guess = scene.getByRole('slider', { name: /Your guess for the combined stretch/ });
    await guess.focus();
    await page.setViewportSize(viewport);
    await scene.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(500);
    await expect(scene).toHaveAttribute('data-scene-time', time(tl.end('guess')));
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await expect(guess).toBeFocused();
  });
});
