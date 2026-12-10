import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CASES, STOPS, TL, caseStop } from '../../../src/parts/p03/hero/similarity-hero';

async function open(page: Page) {
  await page.goto('chapters/embedding-geometry-and-similarity/');
  const scene = page.locator('[data-hero-scene="similarity"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('predicts by keyboard, changes winners, and holds all four cases', async ({ page }) => {
    const scene = await open(page), board = scene.locator('[data-winner]'), next = scene.locator('[data-hero-next]');
    const guesses = scene.getByRole('group', { name: 'Predict which arrow is most similar' });
    await expect(guesses.getByRole('button', { pressed: false })).toHaveCount(3);
    await guesses.getByRole('button', { name: 'B', exact: true }).press('Space');
    await expect(guesses.getByRole('button', { pressed: true })).toHaveText('B');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Prediction: B.');
    for (const [i, winner] of ['B', 'C', 'D'].entries()) {
      await next.click();
      await expect(board).toHaveAttribute('data-winner', winner);
      await expect(scene).toHaveAttribute('data-scene-time', STOPS[i + 2]!.toFixed(3));
    }
    await expect(scene.locator('[data-hero-caption]')).toHaveText('Three rulers, three winners. “Most similar” depends on what you measure. Cosine agrees with your pick of B.');
    for (const [i, example] of CASES.entries()) {
      await next.click();
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(board.locator('.eh-heading')).toHaveText(example.label);
      await expect(scene).toHaveAttribute('data-scene-time', caseStop(i).toFixed(3));
    }
    await expect(board.locator('[data-ruler="cosine"]')).toContainText('Undefined');
    await next.click();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('updates all rulers when B moves with keyboard and pointer', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const handle = scene.getByRole('button', { name: /Candidate B/ });
    await expect(handle).toHaveAccessibleName(/0\.375, 0\.125/);
    await expect(scene.locator('[data-ruler="cosine"]')).toContainText('B › D › C');
    for (let i = 0; i < 3; i++) await handle.press('ArrowLeft');
    await handle.press('ArrowDown');
    await expect(scene.locator('[data-hero-said]')).toContainText('B at (0, 0). Cosine Undefined. Dot product = 0. Distance = 1.');
    await handle.scrollIntoViewIfNeeded();
    const box = (await handle.locator('.hp-ring').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 45, box.y - 36, { steps: 4 });
    await page.mouse.up();
    await expect(handle).not.toHaveAccessibleName(/\(0, 0\)/);
    await expect(scene.locator('[data-hero-said]')).not.toContainText('B at (0, 0)');
  });

  test('fits and passes axe at each resting state', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="arrows"]').click();
    const next = scene.locator('[data-hero-next]');
    // Axe resolves a different Playwright declaration with two extra Page members.
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="similarity"]').analyze()).violations, String(stop)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
  });
});

test('holds the prediction and hides score labels while the arrows resize', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="arrows"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 15_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  await scene.locator('[data-hero-play]').click();
  await expect(scene).toHaveAttribute('data-beat', 'cosine');
  await expect(scene).toHaveAttribute('data-at-rest', 'false');
  await expect(scene.locator('.eh-rank span')).toHaveText(['', '', '']);
  await expect(scene.locator('.hp-label')).toHaveCount(0);
  await expect(scene.locator('[data-winner]')).toHaveAttribute('data-winner', 'B');
});
