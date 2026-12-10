import { expect, test } from '@playwright/test';
const chapters = [
  'activations-derivatives-and-saturation', 'computational-graphs-and-local-derivatives', 'reverse-mode-chain-rule-and-gradient-accumulation',
  'temperature-top-k-and-nucleus-sampling', 'cached-versus-uncached-decoding', 'scaling-limits-and-generalization',
  'low-rank-adaptation-lora', 'mixture-of-experts-routing', 'from-text-to-output-full-stack-llm-capstone',
];
for (const slug of chapters) test(`${slug} never scrolls sideways`, async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(`chapters/${slug}/`);
  await expect(page.locator('.lesson-lab').first()).toBeVisible();
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await fits(), 'as loaded').toBeLessThanOrEqual(0);
  await page.evaluate(() => document.querySelectorAll('details').forEach(node => { node.open = true; }));
  expect(await fits(), 'with every panel open').toBeLessThanOrEqual(0);
  const bare = await page.locator('.lesson-prose table').evaluateAll(nodes => nodes.filter(node => !node.closest('.lesson-lab, [data-hero-scene], .table-scroll[role=region][aria-label][tabindex="0"]')).length);
  expect(bare, 'lesson tables without a scroll region').toBe(0);
});
