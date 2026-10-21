import { expect, type Locator } from '@playwright/test';
export { openLab, output, selectStep, spoken } from '../p01/support';

// Check every question's wrong AND correct feedback, not just the first radio.
export async function allFiveExercises(lab: Locator, answers: number[], reasoning: RegExp[]) {
  const exercises = lab.getByRole('region', { name: 'Five graded exercises', exact: true });
  const groups = exercises.getByRole('group');
  await expect(groups).toHaveCount(5);
  expect(answers).toHaveLength(5);
  expect(reasoning).toHaveLength(5);
  const prompts = await groups.locator('legend').allTextContents();
  expect(new Set(prompts).size).toBe(5);
  for (let index = 0; index < 5; index++) {
    const group = groups.nth(index);
    const radios = group.getByRole('radio');
    await expect(radios).toHaveCount(3);
    await radios.nth((answers[index] + 1) % 3).check();
    await expect(group.getByRole('status')).toContainText('Try again.');
    await expect(group.getByRole('status')).toContainText(reasoning[index]);
    await radios.nth(answers[index]).check();
    await expect(group.getByRole('status')).toContainText('Correct.');
    await expect(group.getByRole('status')).toContainText(reasoning[index]);
  }
}

export async function uniqueOutputSelectors(lab: Locator) {
  const names = await lab.locator('output[data-output]').evaluateAll(elements => elements.map(element => element.getAttribute('data-output')));
  expect(new Set(names).size, 'Each numerical output selector must identify one displayed value').toBe(names.length);
}
