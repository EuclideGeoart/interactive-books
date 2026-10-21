import { expect, type Locator } from '@playwright/test';
export { allFiveExercises, uniqueOutputSelectors } from '../p02/dag-test-support';
export { openLab, output } from '../p01/support';
export { selectStep } from '../p02/vector-test-support';

// Geometry has another polite status: select LessonLab's trace announcement only.
export const traceSpeech = (lab: Locator) => lab.locator(':scope > p[role="status"][aria-live="polite"]');
export async function inspector(lab: Locator) {
  const details = lab.locator('details.tensor-inspector');
  if (await details.getAttribute('open') === null) await details.locator(':scope > summary').click();
  return details;
}
export async function metric(lab: Locator, key: string) {
  const details = await inspector(lab);
  return details.locator(':scope > dl').getByText(key, { exact: true }).locator('..').locator('dd');
}
export async function number(lab: Locator, key: string) {
  const text = await (await metric(lab, key)).textContent();
  expect(text?.trim().length).toBeGreaterThan(0);
  const value = Number(text);
  expect(Number.isFinite(value)).toBe(true); return value;
}
export async function tensorValues(lab: Locator, id: string) {
  const details = await inspector(lab);
  const tensor = details.getByRole('heading', { name: id, exact: true }).locator('..');
  await expect(tensor).toHaveCount(1); await expect(tensor).toHaveClass('tensor');
  const text = await tensor.locator('tbody td').allTextContents();
  expect(text.length).toBeGreaterThan(0); expect(text.every(value => value.trim().length > 0)).toBe(true);
  const values = text.map(Number);
  expect(values.every(Number.isFinite)).toBe(true); return values;
}
export async function clearedGrades(lab: Locator) {
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('status')).toHaveCount(0);
}
