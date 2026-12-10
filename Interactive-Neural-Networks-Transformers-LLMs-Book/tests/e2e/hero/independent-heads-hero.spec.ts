import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STOPS, TL } from '../../../src/parts/p06/hero/independent-heads-hero';

async function open(page: Page) {
  await page.goto('chapters/independent-attention-heads/');
  const scene = page.locator('[data-hero-scene="independent-heads"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('holds each case, announces the guess, and shows two outputs', async ({ page }) => {
    const scene = await open(page);
    const next = scene.getByRole('button', { name: 'Next scene step' });
    const output = scene.locator('[data-output]');
    await expect(output).toHaveText(['= 0.5']);
    await expect(scene.locator('[data-path-head="1"] path')).toHaveCount(0);
    const guess = scene.getByRole('button', { name: 'Even split' });
    await guess.focus();
    await guess.press('Enter');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess set to even split.');

    const results = [
      ['= 0.5', '≈ 0.731'], ['= 0.5', '≈ 0.731'], ['= 0.5', '≈ 0.269'],
      ['≈ 0.845', '≈ 0.845'], ['≈ 0.845', '≈ 0.845'],
    ];
    const firstHead = await scene.locator('[data-path-head="0"]').innerHTML();
    for (const [j, stop] of STOPS.slice(2).entries()) {
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(output).toHaveText(results[j]!);
      if (stop === TL.end('read')) await expect(scene.locator('.ih-feedback')).toContainText('thicker arc to token 1');
      if (stop === TL.end('edit')) {
        expect(await scene.locator('[data-path-head="0"]').innerHTML()).toBe(firstHead);
        await expect(scene.locator('[data-share="1-0"]')).toHaveText('≈73.1%');
      }
    }
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('changes the asking token and drives only head 1 with its weight', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const asking = scene.getByRole('combobox', { name: 'Asking token' });
    await asking.selectOption('1');
    const before = await scene.locator('[data-path-head="0"]').innerHTML();
    const weight = scene.getByRole('slider', { name: /Head 1 query weight/ });
    await weight.focus();
    await weight.press('ArrowRight');
    await expect(scene.locator('[data-output="1"]')).toHaveText('≈ 0.777');
    await expect(scene.locator('[data-output="0"]')).toHaveText('= 0.5');
    expect(await scene.locator('[data-path-head="0"]').innerHTML()).toBe(before);
    await expect(scene.locator('[data-hero-said]')).toContainText('Head 1 query weight 1.25.');
    await asking.selectOption('0');
    await expect(scene.locator('[data-output]')).toHaveText(['= 1', '= 0']);
    await expect(scene.locator('[data-arc]')).toHaveCount(2);
  });

  test('passes axe and fits the viewport at every stop', async ({ page }) => {
    const scene = await open(page);
    const stage = scene.locator('[data-stage]');
    const height = (await stage.boundingBox())!.height;
    for (const stop of STOPS) {
      await scene.locator('[data-hero-scrub]').fill(String(stop));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="independent-heads"]').analyze()).violations, String(stop)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      expect((await stage.boundingBox())!.height).toBe(height);
    }
  });
});

test('draws head 1’s arcs after the prediction hold', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="tokens"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  await expect(scene.locator('[data-path-head="1"] path')).toHaveCount(0);
  await scene.getByRole('button', { name: 'Skip guess · continue' }).click();
  await expect(scene.locator('[data-path-head="1"] path').first()).toHaveAttribute('stroke-dasharray', / 1$/);
  await expect(scene.locator('[data-output="1"]')).toHaveCount(0);
  await expect(scene.locator('[data-output="1"]')).toHaveText('≈ 0.731', { timeout: 12_000 });
});
