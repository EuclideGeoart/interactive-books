import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STOPS, TL } from '../../../src/parts/p08/hero/position-hero';

async function open(page: Page) {
  await page.goto('chapters/why-position-matters-to-attention/');
  const scene = page.locator('[data-hero-scene="position"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('predicts, follows C across both runs, and compares corresponding outputs', async ({ page }) => {
    const scene = await open(page);
    const guess = scene.getByRole('group', { name: 'Predict what happens to C’s output' });
    await expect(guess.getByRole('button', { pressed: false })).toHaveCount(3);
    await guess.getByRole('button', { name: 'Moves unchanged' }).press('Space');
    await expect(guess.getByRole('button', { pressed: true })).toHaveText('Moves unchanged');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Prediction: Moves unchanged.');
    const c = scene.locator('[data-card="C"]');
    await expect(c).toHaveAttribute('data-slot', '2');
    const before = (await c.getAttribute('data-output'))!;
    await scene.locator('[data-hero-chip="shuffle"]').click();
    await expect(c).toHaveAttribute('data-slot', '0');
    await expect(c).toHaveAttribute('data-output', before);
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('You called it');
    await scene.locator('[data-hero-chip="signal"]').click();
    await expect(c).toHaveAttribute('data-slot', '2');
    await expect(c).toHaveAttribute('data-output', '≈ (1, 1.72)');
    await scene.locator('[data-hero-chip="shuffle-signal"]').click();
    await expect(c).toHaveAttribute('data-slot', '0');
    await expect(c).toHaveAttribute('data-output', '= (1, 1)');
    await expect(scene.locator('[data-comparison="No signals"] strong')).toHaveText([before, before]);
    await expect(scene.locator('[data-comparison="Slot signals"] strong')).toHaveText(['≈ (1, 1.72)', '= (1, 1)']);
  });

  test('changes the order and slot signal with native controls', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const order = scene.getByRole('combobox', { name: 'Card order' }), signal = scene.getByRole('checkbox', { name: 'Slot signals' });
    await expect(order).toHaveValue('4');
    await order.press('Home');
    await expect(scene.locator('[data-card="C"]')).toHaveAttribute('data-slot', '2');
    await expect(scene.locator('[data-comparison="Slot signals"] strong')).toHaveText(['≈ (1, 1.72)', '≈ (1, 1.72)']);
    await signal.press('Space');
    await expect(scene.locator('[data-slot-signal]')).toHaveCount(0);
    await expect(scene.locator('[data-hero-said]')).toContainText('Order A, B, C. Slot signals off.');
  });

  test('steps through all stills and passes axe without horizontal overflow', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="cards"]').click();
    const next = scene.locator('[data-hero-next]');
    // Axe resolves a different Playwright declaration with two extra Page members.
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    for (const [i, stop] of STOPS.entries()) {
      if (i) await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="position"]').analyze()).violations, String(stop)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });
});

test('holds the prediction and hides the readouts while shuffling', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="cards"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  await scene.locator('[data-hero-play]').click();
  await expect(scene).toHaveAttribute('data-at-rest', 'false');
  await expect(scene.locator('.ph-output-label')).toHaveCount(0);
  await expect(scene.locator('.ph-token-name')).toHaveCount(0);
  await expect(scene.locator('[data-card="C"]')).toHaveAttribute('data-slot', '0');
});
