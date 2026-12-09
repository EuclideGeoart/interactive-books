import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BASE_SEPARATION, LABELS, ROC_BEATS, ROC_TIMELINE, scoresAt } from '../../../src/parts/p02/roc-hero';
import { roc } from '../../../src/parts/p02/model/classification';

const AUC = roc(scoresAt(BASE_SEPARATION), LABELS).auc.value!;
async function open(page: Page) {
  await page.goto('chapters/precision-recall-roc/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  const scene = page.locator('[data-hero-scene="roc-sweep"]'); await scene.scrollIntoViewIfNeeded(); return scene;
}

// The suite runs with reducedMotion: 'reduce': no autoplay, Next step lands on finished beats.
test('reduced motion: steps through every beat to the finished curve', async ({ page }) => {
  const scene = await open(page);
  await page.waitForTimeout(600);
  await expect(scene).toHaveAttribute('data-scene-time', ROC_TIMELINE.end('threshold').toFixed(3));
  await expect(scene.locator('[data-counts]')).toHaveAttribute('data-counts', JSON.stringify({ tp: 0, fp: 0, tn: 10, fn: 10 }));
  await expect(scene.locator('[data-sr-order]')).toHaveText(/^Scores from highest to lowest: /);
  await expect(scene).not.toHaveAttribute('data-auc', /.+/);
  const next = scene.locator('[data-hero-next]');
  for (const beat of ROC_BEATS.slice(2)) {
    await next.click();
    await expect(scene).toHaveAttribute('data-beat', beat.id);
    // The last beat's end is the explore view, which narrates the reader's turn.
    await expect(scene.locator('[data-hero-caption]')).toContainText(beat.id === 'separate' ? 'Your turn' : beat.caption.slice(0, 25));
    if (beat.id === 'area') await expect(scene.locator('[data-auc-shown]')).toHaveText(`AUC = ${AUC.toFixed(2)}`);
    if (beat.id === 'ranking') {
      await expect(scene.locator('[data-rank-total]')).toHaveAttribute('data-rank-total', String(Math.round(AUC * 200) / 2));
      await expect(scene.locator('[data-sr-ranks]')).toHaveText(/^Positives outscoring each negative/);
    }
  }
  await expect(next).toBeDisabled();
  await expect(scene.locator('[data-counts]')).toBeVisible();
  await expect(scene.locator('[data-roc-dot]')).toBeVisible();
});

test('a keyboard AUC guess is compared with the real AUC', async ({ page }) => {
  const scene = await open(page);
  const guess = scene.locator('[data-hero-guess]');
  await guess.focus(); await guess.press('End');
  await expect(scene).toHaveAttribute('data-guess', '1');
  await scene.locator('[data-hero-chip="area"]').click();
  await scene.locator('[data-hero-chip="ranking"]').click();
  await expect(scene.locator('[data-hero-caption]')).toContainText(`Your guess was 1.00; the AUC is ${AUC.toFixed(2)}.`);
});

test('explore: separation 0 gives AUC ½ and the threshold sets the operating point', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="separate"]').click();
  await scene.locator('[data-hero-separation]').fill('0');
  await expect(scene).toHaveAttribute('data-auc', '0.5');
  await scene.locator('[data-hero-threshold]').fill('0');
  await expect(scene.locator('[data-roc-dot]')).toHaveAttribute('data-tpr', '1');
  await expect(scene.locator('[data-hero-caption]')).toContainText('Your turn');
});

test('the ROC scene passes axe and does not overflow the page', async ({ page }) => {
  const scene = await open(page);
  expect((await new AxeBuilder({ page }).include('[data-hero-scene]').analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await expect(scene.locator('.roc-pos, .roc-neg')).toHaveCount(20);
});
