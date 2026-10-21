import { test,expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('contents, keyboard navigation and theme',async({page})=>{
  await page.goto('contents/');await expect(page.getByRole('heading',{level:1})).toHaveText('Contents');
  await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-08');
  await expect(page.locator('[data-chapter]:visible')).toHaveCount(1);
  await expect(page.getByRole('link',{name:'One Training Step: Hand-Derived Backpropagation'})).toBeVisible();
  await page.getByRole('button',{name:'Switch color theme'}).click();
  expect(await page.locator('html').getAttribute('data-theme')).toMatch(/light|dark/);
  expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
});
test('installed edition reloads its reference offline',async({page,context})=>{
  await page.goto('chapters/one-training-step-hand-derived-backpropagation/');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await page.reload();await expect(page.locator('[data-lesson="IV-08"]')).toBeVisible();
  await context.setOffline(true);await page.reload();
  await expect(page.locator('[data-output="loss"]')).toHaveText('1.53125');
});
