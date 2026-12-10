import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CANCEL, EXPLORE_START, FLAT, MAIN, STOPS, TL, WEIGHT, reverseRow } from '../../../src/parts/p02/hero/reverse-hero';
import { shown } from '../../../src/ui/hero/format';

const CHAPTER = 'chapters/reverse-mode-chain-rule-and-gradient-accumulation/';
async function open(page: Page) {
  await page.goto(CHAPTER);
  const scene = page.locator('[data-hero-scene="reverse"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('visits the whole trace in stills and keeps the focus on Next', async ({ page }) => {
    const scene = await open(page), next = scene.locator('[data-hero-next]'), board = scene.locator('[data-board]');
    const select = (beat: string) => scene.locator(`[data-hero-chip="${beat}"]`).click();
    await select('forward');
    const answers = [null, null, null, MAIN, MAIN, FLAT, CANCEL, MAIN];
    for (const [i, stop] of STOPS.entries()) {
      if (i > 0) await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(board).toHaveAttribute('data-equation', answers[i] ? shown(answers[i]!.adjoint('q')).text : 'question');
    }
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
  });

  test('announces a keyboard guess and compares it after the reveal', async ({ page }) => {
    const scene = await open(page), guess = scene.getByRole('slider', { name: /Your guess for q/ });
    await guess.press('ArrowRight');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Guess set at 0.5.');
    await expect(scene.locator('[data-board]')).toHaveAttribute('data-equation', 'question');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('Your guess was 5.5 away.');
    expect(await scene.locator('.rvh-factor').allTextContents()).toEqual(['×2', '×0.5', '×1', '×1', '×1']);
  });

  test('explore updates the four inputs by keyboard and pointer', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const weight = scene.getByRole('slider', { name: /Weight w/ }), board = scene.locator('[data-board]');
    await weight.press('ArrowRight');
    await expect(weight).toHaveValue(String(EXPLORE_START + WEIGHT.step));
    await weight.press('ArrowLeft');
    await weight.press('ArrowLeft');
    const w = EXPLORE_START - WEIGHT.step;
    await expect(board).toHaveAttribute('data-equation', shown(reverseRow(w).adjoint('q')).text);
    await expect(scene.locator('[data-hero-said]')).toContainText(/Weight .* Sensitivity at q .* x .* w .* b .* y /);
    await weight.click({ position: { x: 10, y: 22 } });
    await expect(weight).not.toHaveValue(String(w));
    const moved = Number(await weight.inputValue());
    await expect(board).toHaveAttribute('data-equation', shown(reverseRow(moved).adjoint('q')).text);
  });

  test('fits and passes axe in each interactive or revealed stop', async ({ page }) => {
    const scene = await open(page);
    // Axe resolves a different Playwright Core declaration than the test runner.
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    for (const beat of ['forward', 'guess', 'seed', 'collect', 'read', 'flat', 'cancel', 'explore']) {
      await scene.locator(`[data-hero-chip="${beat}"]`).click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="reverse"]').analyze()).violations, beat).toEqual([]);
      expect(await scene.evaluate(element => {
        const box = element.getBoundingClientRect();
        return element.scrollWidth <= element.clientWidth && box.left >= 0 && box.right <= document.documentElement.clientWidth;
      }), beat).toBe(true);
    }
  });
});

test('motion starts from forward and pauses before the answer', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="forward"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  const guess = scene.getByRole('slider', { name: /Your guess for q/ });
  await guess.press('ArrowRight');
  await scene.getByRole('button', { name: 'Show me' }).click();
  await expect(scene).toHaveAttribute('data-beat', 'seed');
  await expect(scene.locator('[data-board]')).toHaveAttribute('data-equation', 'question');
  await expect(scene).toHaveAttribute('data-at-rest', 'false');
  await expect(scene.locator('.rvh-name')).toHaveCount(10);
  await expect(scene.locator('.rvh-value')).toHaveCount(0);
});
