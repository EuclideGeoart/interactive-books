import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { EXPLORE_START, STOPS, TL, drawBatch, samplingRow } from '../../../src/parts/p11/hero/sampling-hero';

async function open(page: Page) {
  await page.goto('chapters/temperature-top-k-and-nucleus-sampling/');
  const scene = page.locator('[data-hero-scene="sampling"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  await scene.scrollIntoViewIfNeeded();
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('keyboard prediction and every held step show the intended comparison', async ({ page }) => {
    const scene = await open(page), next = scene.locator('[data-hero-next]');
    const guess = scene.getByRole('slider', { name: /Your guess/ });
    await expect(scene.locator('[data-picked]')).toHaveCount(0);
    await guess.press('ArrowRight');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess set at 51%.');
    const stops = STOPS.filter(t => t > TL.end('guess'));
    for (const stop of stops) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      if (stop === TL.end('cool')) await expect(scene.getByText(/percentage points away/)).toBeVisible();
      if (stop === TL.end('draw')) await expect(scene.locator('[data-picked]')).toHaveAttribute('data-picked', '97');
    }
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('temperature, p and the next recorded draws update the actual selection', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const temp = scene.getByRole('slider', { name: 'Temperature', exact: true });
    const threshold = scene.getByRole('slider', { name: 'Top-p line', exact: true });
    const picked = scene.locator('[data-picked]');
    await expect(picked).toHaveAttribute('data-picked', '97');
    await temp.press('Home');
    await expect(picked).toHaveAttribute('data-picked', '256');
    await expect(scene.locator('[data-hero-said]')).toContainText('token ID 256');
    await temp.fill('1');
    await threshold.press('Home');
    await expect(picked).toHaveAttribute('data-picked', '256');
    await threshold.fill(String(EXPLORE_START.topP));
    let state = EXPLORE_START;
    for (let i = 0; i < 2; i++) {
      state = { ...state, seed: samplingRow(state).nextSeed };
      await scene.getByRole('button', { name: 'Next draw' }).click();
      await expect(picked).toHaveAttribute('data-picked', String(samplingRow(state).pickedID));
    }
    await expect(picked).toHaveAttribute('data-picked', '256');
  });

  test('drops twenty draws, tallies each token and continues the seed chain', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const expected = drawBatch(samplingRow(EXPLORE_START));
    const stage = scene.locator('.sh-stage');
    const before = (await stage.boundingBox())!.height;
    await scene.getByRole('button', { name: 'Draw 20 times' }).click();
    await expect(scene.locator('[data-batch-mark]')).toHaveCount(20);
    expect(await scene.locator('[data-batch-count]').evaluateAll(nodes => nodes.map(node => Number(node.getAttribute('data-batch-count'))))).toEqual(expected.counts);
    await expect(scene.locator('[data-hero-said]')).toContainText('Out of 20 draws');
    expect((await stage.boundingBox())!.height).toBe(before);
    await scene.getByRole('button', { name: 'Next draw' }).click();
    await expect(scene.locator('[data-batch-mark]')).toHaveCount(0);
    const continued = samplingRow({ ...EXPLORE_START, seed: expected.last.nextSeed });
    await expect(scene.locator('[data-picked]')).toHaveAttribute('data-picked', String(continued.pickedID));
  });

  test('passes axe and stays in view at the prediction, filters and explore extremes', async ({ page }) => {
    const scene = await open(page);
    // The hoisted Playwright type differs from axe's bundled Page type.
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    for (const chip of ['guess', 'top-k', 'nucleus', 'draw', 'explore']) {
      await scene.locator(`[data-hero-chip="${chip}"]`).click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="sampling"]').analyze()).violations, chip).toEqual([]);
      const sceneFits = await scene.evaluate(node => {
        const { left, right } = node.getBoundingClientRect();
        return left >= 0 && right <= document.documentElement.clientWidth && node.scrollWidth <= node.clientWidth;
      });
      expect(sceneFits, chip).toBe(true);
    }
    for (const key of ['Home', 'End']) {
      await scene.getByRole('slider', { name: 'Temperature', exact: true }).press(key);
      await scene.getByRole('slider', { name: 'Top-p line', exact: true }).press(key);
      await expect(scene.locator('[data-picked]')).toBeVisible();
      expect(await scene.locator('.sh-stage').evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    }
  });
});

test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('plays the setup, holds for a prediction and resumes through the reveal', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="shares"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 16_000 });
    await expect(scene).toHaveAttribute('data-playing', 'false');
    await scene.getByRole('slider', { name: /Your guess/ }).press('ArrowRight');
    await scene.getByRole('button', { name: 'Show me', exact: true }).click();
    await expect(scene).toHaveAttribute('data-beat', 'cool');
    await expect(scene).toHaveAttribute('data-at-rest', 'false');
    await expect(scene.locator('.sh-value')).toHaveCount(0);
    await expect(scene.getByText(/percentage points away/)).toBeVisible({ timeout: 8_000 });
  });
});
