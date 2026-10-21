import type { Locator } from '@playwright/test';
export { allFiveExercises, openLab, output, spoken, uniqueOutputSelectors } from './dag-test-support';

// Coordinate labels contain brackets: match their literal text, not a regex class.
export async function selectStep(lab: Locator, label: string) {
  const select = lab.getByLabel('Calculation step', { exact: true });
  const literal = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const value = await select.getByRole('option', { name: new RegExp(`\\. ${literal}$`) }).getAttribute('value');
  if (value === null) throw new Error(`Missing trace option ${label}`);
  await select.selectOption(value);
}
