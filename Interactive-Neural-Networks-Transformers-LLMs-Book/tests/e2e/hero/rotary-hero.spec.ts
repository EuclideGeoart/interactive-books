import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BEFORE, EXPLORE_START, STOPS, TL, rotaryFrame, rotaryRow } from '../../../src/parts/p08/hero/rotary-hero';
import { shown } from '../../../src/ui/hero/format';

const url = 'chapters/rotary-position-embeddings-rotary-position/';
const display = (score: number) => { const { sign, text } = shown(score); return `${sign} ${text}`; };

async function open(page: Page) {
  await page.goto(url);
  const scene = page.locator('[data-hero-scene="rotary"]');
  await expect(scene).toHaveAttribute('data-hydrated', 'true');
  return scene;
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('walks every held picture and reads the model score after predicting', async ({ page }) => {
    const scene = await open(page), board = scene.locator('[data-score]');
    await scene.locator('[data-hero-chip="turn"]').click();
    await expect(board).toHaveAttribute('data-score', 'question');
    const next = scene.locator('[data-hero-next]');
    for (const stop of STOPS.slice(1)) {
      const frame = rotaryFrame(stop);
      await next.click();
      await expect(scene).toHaveAttribute('data-scene-time', stop.toFixed(3));
      await expect(scene).toHaveAttribute('data-at-rest', 'true');
      await expect(scene.locator('.rh-hand-label')).toHaveText(['query', 'key']);
      await expect(board).toHaveAttribute('data-score', frame.revealed ? display(frame.still!.score) : 'question');
    }
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).toBeFocused();
  });

  test('accepts and announces a keyboard prediction', async ({ page }) => {
    const scene = await open(page);
    const options = scene.getByRole('group', { name: 'Predict the score change' });
    await expect(options.getByRole('button', { pressed: false })).toHaveCount(3);
    await options.getByRole('button', { name: 'Fall' }).press('Enter');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Prediction: Fall.');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('You predicted a fall');
    await expect(scene.locator('[data-hero-caption]')).toContainText('only the gap between the tokens matters.');
    await scene.locator('[data-hero-chip="guess"]').click();
    await options.getByRole('button', { name: 'Stay the same' }).press('Space');
    await expect(options.getByRole('button', { pressed: true })).toHaveText('Stay the same');
    await expect(scene.locator('[data-hero-said]')).toHaveText('Prediction: Stay the same.');
    await scene.locator('[data-hero-chip="read"]').click();
    await expect(scene.locator('[data-hero-caption]')).toContainText('You called it');
    await expect(scene.locator('[data-score]')).toContainText(`Before shift ${display(BEFORE.score)}`);
  });

  test('moves both explore positions and announces the resulting score', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const board = scene.locator('[data-score]');
    const query = scene.getByRole('slider', { name: 'Query position' });
    const key = scene.getByRole('slider', { name: 'Key position' });
    await query.press('End');
    await expect(board).toHaveAttribute('data-score', display(rotaryRow({ ...EXPLORE_START, m: 8 }).score));
    await key.press('Home');
    await expect(board).toHaveAttribute('data-score', display(rotaryRow({ m: 8, n: 0 }).score));
    await expect(scene.locator('[data-hero-said]')).toContainText('Query position 8, key position 0. Signed gap -8.');
    const box = (await key.boundingBox())!;
    await key.click({ position: { x: box.width - 2, y: box.height / 2 } });
    await expect(key).toHaveValue('8');
    await expect(board).toHaveAttribute('data-score', display(rotaryRow({ m: 8, n: 8 }).score));
  });

  test('keeps both tip labels in view at every explored position', async ({ page }) => {
    const scene = await open(page);
    await scene.locator('[data-hero-chip="explore"]').click();
    const defects = await scene.evaluate(async root => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      const range = [...root.querySelectorAll<HTMLInputElement>('.rh-lane input')];
      const defects: string[] = [];
      for (let m = 0; m <= 8; m++) {
        for (let n = 0; n <= 8; n++) {
          set.call(range[0], String(m));
          range[0]!.dispatchEvent(new Event('input', { bubbles: true }));
          await new Promise(requestAnimationFrame);
          set.call(range[1], String(n));
          range[1]!.dispatchEvent(new Event('input', { bubbles: true }));
          await new Promise(requestAnimationFrame);
          const labels = [...root.querySelectorAll<SVGTextElement>('.rh-hand-label')].map(el => el.getBBox());
          const [a, b] = labels;
          if (!a || !b || labels.some(box => box.x < -83 || box.y < -83 || box.x + box.width > 83 || box.y + box.height > 83) ||
            (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height)) defects.push(`${m},${n}`);
        }
      }
      return defects;
    });
    expect(defects).toEqual([]);
  });

  test('passes axe and fits the page at every scene stop', async ({ page }) => {
    const scene = await open(page);
    // Axe resolves a different Playwright declaration with two extra Page members.
    const axePage = page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page'];
    for (const { id } of TL.beats) {
      await scene.locator(`[data-hero-chip="${id}"]`).click();
      expect((await new AxeBuilder({ page: axePage }).include('[data-hero-scene="rotary"]').analyze()).violations, id).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), id).toBe(true);
    }
  });
});

test('plays to the prediction hold and hides numerical readouts while turning', async ({ page }) => {
  const scene = await open(page);
  await scene.locator('[data-hero-chip="turn"]').click();
  await expect(scene).toHaveAttribute('data-scene-time', TL.end('guess').toFixed(3), { timeout: 20_000 });
  await expect(scene).toHaveAttribute('data-playing', 'false');
  await scene.locator('[data-hero-play]').click();
  await expect(scene.locator('[data-score]')).toHaveAttribute('data-score', 'moving');
  await expect(scene.locator('.rh-clock figcaption span')).toHaveText(['', '']);
  await expect(scene.locator('.rh-lane-label b')).toHaveCount(0);
  await expect(scene.locator('.rh-hand-label')).toHaveCount(0);
  await expect(scene.locator('[data-score]')).toHaveAttribute('data-score', display(BEFORE.score));
});
