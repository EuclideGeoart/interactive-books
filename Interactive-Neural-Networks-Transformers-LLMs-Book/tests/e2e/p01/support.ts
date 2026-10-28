import { expect,type Locator,type Page } from '@playwright/test';
export async function openLab(page:Page,id:string,slug:string){
  // Relative navigation retains the owner's BOOK_TEST_URL root or subpath.
  await page.goto(`chapters/${slug}/`);
  const lab=page.locator(`[data-lesson="${id}"]`);await expect(lab).toBeVisible();
  // SSR controls precede their handlers; wait for this lesson to finish hydration.
  await lab.locator('xpath=ancestor::astro-island[1][not(@ssr)]').waitFor({state:'attached'});
  await lab.getByRole('button',{name:'Reset example',exact:true}).click();return lab;
}
export const output=(lab:Locator,key:string)=>lab.locator(`output[data-output="${key}"]`);
export const spoken=(lab:Locator)=>lab.locator('p[role="status"][aria-live="polite"]');
export async function numeric(lab:Locator,key:string){
  const text=await output(lab,key).textContent();expect(text?.trim().length).toBeGreaterThan(0);
  const value=Number(text);expect(Number.isFinite(value)).toBe(true);return value;
}
export async function fiveExercises(lab:Locator){
  const exercises=lab.getByRole('region',{name:'Five graded exercises',exact:true});
  await expect(exercises.getByRole('group')).toHaveCount(5);
  await exercises.getByRole('radio').first().check();
  await expect(exercises.getByRole('status')).toContainText(/Correct\.|Try again\./);
}
export async function selectStep(lab:Locator,label:string){
  const select=lab.getByLabel('Calculation step',{exact:true});
  const value=await select.getByRole('option',{name:new RegExp(`\\. ${label}$`)}).getAttribute('value');
  if(value===null)throw new Error(`Missing trace option ${label}`);await select.selectOption(value);
}
