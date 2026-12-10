import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { MAIN, PROMPTS, RUNS, STOPS, TL, journeyFrame, n, point, tip } from '../../../src/parts/p15/hero/journey-hero';

async function open(page: Page) {
  await page.goto('chapters/from-text-to-output-full-stack-llm-capstone/');
  const scene = page.locator('[data-hero-scene="journey"]'); await expect(scene).toHaveAttribute('data-hydrated', 'true'); await scene.scrollIntoViewIfNeeded(); return scene;
}
const key = (pass: typeof MAIN.passes[number]) => `${pass.pick.name}:${point(tip(pass))}`;

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('steps through every still picture with the model’s own picks', async ({ page }) => {
    const scene = await open(page), next = scene.locator('[data-hero-next]'), board = scene.locator('[data-board]'), tape = scene.locator('[data-tape]');
    await scene.locator('[data-hero-chip="split"]').click(); await expect(tape).toHaveAttribute('data-tape', 'ba');
    for (const stop of STOPS.slice(1)) {
      await next.click(); await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3)); await expect(scene).toHaveAttribute('data-at-rest', 'true');
      const f = journeyFrame(stop); await expect(board).toHaveAttribute('data-result', f.scores >= 1 ? key(f.pass) : 'question'); await expect(tape).toHaveAttribute('data-tape', f.written);
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true'); await expect(next).toBeFocused();
  });
  test('a prediction is announced, then answered', async ({ page }) => {
    const scene = await open(page), guesses = scene.getByRole('group', { name: 'Your prediction' }).getByRole('button');
    await expect(guesses).toHaveText(['a', 'b', 'ab', 'stop']); for (const b of await guesses.all()) await expect(b).toHaveAttribute('aria-pressed', 'false');
    await guesses.first().press('Enter'); await expect(scene.locator('[data-hero-said]')).toHaveText('You picked a.');
    await scene.locator('[data-hero-chip="score"]').click(); await expect(scene.locator('[data-hero-caption]')).toContainText('You picked a.');
    const ab = MAIN.passes[0]!.choices.find(c => c.name === 'ab')!; await expect(scene.locator('[data-choice="ab"]')).toContainText(n(ab.share)); await expect(scene.locator('[data-choice="ab"]')).toContainText(`score ${n(ab.score)}`);
  });
  test('explore shows what the model writes from every starting text', async ({ page }) => {
    const scene = await open(page); await scene.locator('[data-hero-chip="explore"]').click();
    for (const prompt of PROMPTS) {
      await scene.getByRole('group', { name: 'Starting text' }).getByRole('button', { name: prompt, exact: true }).click(); const run = RUNS[prompt];
      await expect(scene.locator('[data-board]')).toHaveAttribute('data-result', key(run.passes[0]!)); await expect(scene.locator('.jh-writes')).toContainText(`The model writes ${run.text}`); await expect(scene.locator('[data-hero-said]')).toContainText(`The model writes ${run.text}.`);
    }
  });
  test('agrees with the lab below for the same text', async ({ page }) => {
    await open(page); const lab = page.locator('[data-lesson="IV-66"]'); await lab.locator('textarea').fill('ba'); await expect(lab).toContainText(MAIN.text);
  });
  test('passes axe and fits the page at every step', async ({ page }) => {
    test.setTimeout(120_000); // Axe needs 2–3 s per step here: the lab below has over 40,000 elements.
    const scene = await open(page);
    for (const beat of TL.beats) {
      await scene.locator(`[data-hero-chip="${beat.id}"]`).click();
      expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations, beat.id).toEqual([]);
      expect(await scene.evaluate(e => e.scrollWidth <= e.clientWidth), beat.id).toBe(true);
    }
  });
});
test.describe('normal motion', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('plays from the start and waits at the prediction', async ({ page }) => {
    const scene = await open(page); await scene.locator('[data-hero-chip="block2"]').click();
    await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 }); await expect(scene).toHaveAttribute('data-playing', 'false');
    await expect(scene.locator('[data-hero-play]')).toHaveText('Skip guess · continue');
  });
});
