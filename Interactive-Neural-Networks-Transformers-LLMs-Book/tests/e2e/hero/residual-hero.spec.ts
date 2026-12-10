import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CANCEL, MAIN, REINFORCE, STOPS, TL } from '../../../src/parts/p07/hero/residual-hero';

async function open(page: Page) {
  await page.goto('chapters/residual-connections-and-gradient-paths/');
  const scene = page.locator('[data-hero-scene="residual"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('visits the same-input comparison and both held cases', async ({ page }) => {
    const scene = await open(page), next = scene.locator('[data-hero-next]');
    await scene.locator('[data-hero-chip="forward"]').click();
    const answers = [null, null, MAIN, MAIN, CANCEL, REINFORCE, MAIN];
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      const answer = answers[i];
      if (answer) {
        await expect(scene.locator('[data-shortcut="off"]')).toHaveAttribute('data-total', String(answer[0].total).replace('-', '−'));
        await expect(scene.locator('[data-shortcut="on"]')).toHaveAttribute('data-total', String(answer[1].total));
      } else {
        await expect(scene.locator('[data-total]')).toHaveCount(0);
      }
    }
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('answers a keyboard prediction and explores both negative and positive weights', async ({ page }) => {
    const scene = await open(page), withShortcut = scene.locator('[data-shortcut="on"]');
    const guess = scene.getByRole('button', { name: 'About one unit', exact: true });
    await guess.press('Space');
    await expect(guess).toHaveAttribute('aria-pressed', 'true');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('.rsh-readout')).toContainText('You picked about one unit.');
    await scene.locator('[data-hero-chip="explore"]').click();
    const weight = scene.getByRole('slider', { name: /Branch weight/ });
    await weight.press('Home');
    await expect(withShortcut).toHaveAttribute('data-total', '−0.5');
    await expect(scene.locator('[data-hero-said]')).toContainText('Without shortcut −1.5. With shortcut −0.5.');
    await weight.press('End');
    await expect(withShortcut).toHaveAttribute('data-total', '2');
  });

  test('fits and passes axe in each still', async ({ page }) => {
    const scene = await open(page);
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    await scene.locator('[data-hero-chip="forward"]').click();
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await scene.locator('[data-hero-next]').click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="residual"]').analyze()).violations, String(stop)).toEqual([]);
      expect(await scene.evaluate(element => {
        const box = element.getBoundingClientRect();
        return element.scrollWidth <= element.clientWidth && box.left >= 0 && box.right <= document.documentElement.clientWidth;
      }), String(stop)).toBe(true);
    }
  });
});

test('motion pauses before revealing the two returns', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="forward"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  await expect(scene.locator('[data-total]')).toHaveCount(0);
  await scene.getByRole('button', { name: 'Skip guess · continue' }).click();
  await expect(scene).toHaveAttribute('data-beat', 'return');
  await expect(scene).toHaveAttribute('data-at-rest', 'false');
});
