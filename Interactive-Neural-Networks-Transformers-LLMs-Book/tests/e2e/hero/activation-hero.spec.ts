import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { INPUT, STOPS, TL, activationFrame } from '../../../src/parts/p01/hero/activation-hero';
import { shown } from '../../../src/ui/hero/format';

async function open(page: Page) {
  await page.goto('chapters/activations-derivatives-and-saturation/');
  const scene = page.locator('[data-hero-scene="activation"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('reads every stop including both same-input comparisons', async ({ page }) => {
    const scene = await open(page), next = scene.locator('[data-hero-next]');
    await scene.locator('[data-hero-chip="curve"]').click();
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(scene.locator('[data-board]')).toHaveAttribute('data-signal', shown(activationFrame(stop).row!.slope, 8).text);
      if (stop === TL.end('kink')) await expect(scene.getByText('No unique tangent.', { exact: false }).last()).toBeVisible();
    }
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('announces a guess and measures it at the tail', async ({ page }) => {
    const scene = await open(page);
    await scene.getByRole('slider', { name: /How much signal gets through/ }).press('ArrowRight');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess set at 51 percent.');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-board]')).toContainText('50.01 percentage points away.');
  });

  test('explores either side of the ReLU kink', async ({ page }) => {
    const scene = await open(page), board = scene.locator('[data-board]');
    await scene.locator('[data-hero-chip="explore"]').click();
    await scene.getByLabel('Activation', { exact: true }).selectOption('relu');
    await expect(scene.locator('[data-hero-said]')).toContainText('No unique tangent.');
    await expect(board).toHaveAttribute('data-signal', '0');
    const input = scene.getByRole('slider', { name: /Input z/ });
    await input.press('ArrowRight');
    await expect(input).toHaveValue(String(INPUT.step));
    await expect(board).toHaveAttribute('data-signal', '1');
    await input.click({ position: { x: 10, y: 22 } });
    expect(Number(await input.inputValue())).toBeLessThan(0);
    await expect(board).toHaveAttribute('data-signal', '0');
    await expect(scene.locator('[data-hero-said]')).not.toContainText('No unique tangent.');
  });

  test('fits and passes axe in each still', async ({ page }) => {
    const scene = await open(page);
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    await scene.locator('[data-hero-chip="curve"]').click();
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await scene.locator('[data-hero-next]').click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="activation"]').analyze()).violations, String(stop)).toEqual([]);
      expect(await scene.evaluate(element => {
        const box = element.getBoundingClientRect();
        return element.scrollWidth <= element.clientWidth && box.left >= 0 && box.right <= document.documentElement.clientWidth;
      }), String(stop)).toBe(true);
    }
  });
});

test('motion pauses at the guess before the tangent flattens', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="curve"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  await scene.getByRole('button', { name: 'Skip guess · continue' }).click();
  await expect(scene).toHaveAttribute('data-beat', 'slide');
  await expect(scene).toHaveAttribute('data-at-rest', 'false');
  await expect(scene.locator('[data-board]')).not.toHaveAttribute('data-signal', '1');
});
