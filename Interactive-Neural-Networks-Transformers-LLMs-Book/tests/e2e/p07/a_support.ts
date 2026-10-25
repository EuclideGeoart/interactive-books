import { expect, type Locator, type Page } from '@playwright/test';
import { records, frame, trace, inspector, tensorValues, nativeEnd, traceSpeech } from '../p05/support';
import { control, edit, questions, reset, state } from '../p06/support';
export { allFiveExercises, clearedGrades, openLab } from '../p05/support';
export { records, frame, trace, inspector, tensorValues, nativeEnd, traceSpeech, control, edit, questions, reset, state };

// Browser consistency only; D/owner retain mathematical authority. String(-0) is '0'.
export const exact = (actual: number, expected: number) => expect(actual === expected).toBe(true);
export const ROUND = 512 * Number.EPSILON;
export function normClose(actual: number, expected: number, scale = Math.abs(expected)) {
  expect(Number.isFinite(actual)).toBe(true);
  if (expected === 0) exact(actual, 0);
  else if (Math.abs(expected) < 1e-6) {
    expect(actual).not.toBe(0);
    expect(Math.abs((actual - expected) / expected)).toBeLessThanOrEqual(ROUND);
  } else expect(Math.abs(actual - expected)).toBeLessThanOrEqual(ROUND * Math.max(1, scale));
}
export const view = (lab: Locator) => lab.getByRole('region', { name: /IV-(30|31) actual component computation/, exact: true });
export const table = (lab: Locator, label: string) => view(lab).getByRole('region', { name: new RegExp(`^IV-(30|31) ${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).getByRole('table');

export async function selectView(lab: Locator, b = 0, t = 0, d = 0) {
  for (const [label, value] of [['Batch to inspect', b], ['Token to inspect', t], ['Output / feature coordinate to inspect', d]] as const)
    await view(lab).getByRole('combobox', { name: label, exact: true }).selectOption(String(value));
  await expect(view(lab).getByRole('status')).toContainText(`Showing batch ${b}, token ${t}, feature ${d}.`);
}

export async function matrix(lab: Locator, id: string, context: string, offset = 0, rows = 2, columns = 2, selected?: number) {
  const grid = table(lab, `${id}: ${context}`), values = await tensorValues(lab, id);
  await expect(grid.locator('tbody tr')).toHaveCount(rows);
  await expect(grid.locator('thead th')).toHaveCount(columns + 1);
  await expect(grid.locator('tbody th')).toHaveText(Array.from({ length: rows }, (_, n) => String(n)));
  await expect(grid.locator('tbody td')).toHaveText(values.slice(offset, offset + rows * columns).map(String));
  if (selected !== undefined) await expect(grid.locator('tbody tr[aria-current="true"] th')).toHaveText(String(selected));
}

// Compare saved operands/results with their actual generic table columns; no second math engine.
export async function operations(lab: Locator, label: string, entries: [string, string][]) {
  const grid = table(lab, label), o = await records(lab);
  await expect(grid.locator('tbody tr')).toHaveCount(entries.length);
  await expect(grid.locator('tbody th')).toHaveText(entries.map(([id]) => id));
  for (const [id, stepLabel] of entries) {
    await trace(lab, stepLabel);
    const inputs = await frame(lab, 'Inputs'), outputs = await frame(lab, 'Outputs');
    await expect(grid.locator('thead th')).toHaveText(['Saved step', ...Object.keys(inputs).map(key => `Input ${key}`), ...Object.keys(outputs).map(key => `Result ${key}`)]);
    const row = grid.locator(`tbody tr[data-step="${id}"]`);
    await expect(row).toHaveAttribute('aria-current', 'true');
    await expect(row.locator('th,td')).toHaveText([id, ...Object.values(inputs), ...Object.values(outputs)].map(String));
    for (const [key, value] of Object.entries(outputs)) exact(o[`${id}_${key}`], value);
    await expect(traceSpeech(lab)).toContainText(stepLabel);
    await expect(view(lab)).toContainText(`Selected trace operation: ${id}.`);
  }
}

export async function inventory(lab: Locator, stage: 30 | 31) {
  const { B, T } = await records(lab), details = await inspector(lab);
  const vectors = stage === 30 ? ['b', 'db'] : ['gamma', 'beta'];
  const statistics = ['mean', 'variance', 'lnDenominator', 'meanSquare', 'rmsDenominator'];
  const ids = stage === 30 ? ['X', 'W', 'b', 'g', 'F', 'Skip', 'Y', 'dXBranch', 'dXSkip', 'dX', 'dW', 'db']
    : ['X', 'gamma', 'beta', 'mean', 'variance', 'lnDenominator', 'centered', 'LNNormalized', 'LN', 'meanSquare', 'rmsDenominator', 'RMSNormalized', 'RMS'];
  await expect(details.locator('.tensor > h3')).toHaveText(ids);
  for (const id of ids) {
    const tensor = details.getByRole('heading', { name: id, exact: true }).locator('..');
    const axes = id === 'W' || id === 'dW' ? 'InputD=2 × OutputD=2' : vectors.includes(id) ? (stage === 30 ? 'OutputD=2' : 'D=2')
      : statistics.includes(id) ? `B=${B} × T=${T} × Statistic=1` : `B=${B} × T=${T} × D=2`;
    const count = id === 'W' || id === 'dW' ? 4 : vectors.includes(id) ? 2 : B * T * (statistics.includes(id) ? 1 : 2);
    await expect(tensor.locator(':scope > p')).toContainText(`${axes} · float64 · display precision 8 · `);
    expect(await tensorValues(lab, id)).toHaveLength(count);
  }
}

export async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toContainText(reason);
  await expect(view(lab)).toHaveCount(0);
  await expect(lab.locator('.tensor-inspector, output[data-output]')).toHaveCount(0);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveCount(0);
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true })).toHaveCount(0);
  await expect(traceSpeech(lab)).toHaveCount(0);
}

export async function controlsAndTables(page: Page, lab: Locator, stage: 30 | 31, answer: number, groups: string[]) {
  const defaults = await state(lab);
  expect(Object.keys(defaults)).toHaveLength(stage === 30 ? 33 : 19);
  await expect(lab.locator('details.control-group > summary')).toHaveText(groups);
  for (const group of await lab.locator('details.control-group').all()) expect(await group.getAttribute('open')).toBeNull();
  for (const key of ['B', 'T', stage === 30 ? 'residual' : 'epsilon']) await expect(control(lab, key)).toBeVisible();
  // Every input edit, including an inactive slot, restarts the trace and clears grades.
  for (const [key, old] of Object.entries(defaults)) {
    await reset(lab, defaults);
    await lab.getByRole('button', { name: 'Next step', exact: true }).click();
    await questions(lab).first().getByRole('radio').nth(answer).check();
    await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
    const next = key === 'B' || key === 'T' ? 2 : key === 'epsilon' ? 4 : old === 0 ? 1 : 0;
    await edit(lab, { [key]: next });
    await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
    await expect(questions(lab).getByRole('status')).toHaveCount(0);
    exact((await frame(lab, 'Inputs'))[key], next);
  }
  await reset(lab, defaults);
  await nativeEnd(control(lab, 'B'), '2');
  const before = await records(lab), inputs = await state(lab), prompt = await questions(lab).nth(2).locator('legend').textContent();
  for (const [label, value] of [['Batch to inspect', '1'], ['Token to inspect', '2'], ['Output / feature coordinate to inspect', '1']])
    await nativeEnd(view(lab).getByRole('combobox', { name: label, exact: true }), value);
  expect(await records(lab)).toEqual(before); expect(await state(lab)).toEqual(inputs);
  await expect(questions(lab).nth(2).locator('legend')).toHaveText(prompt!);
  await trace(lab, stage === 30 ? 'F[0,0,0]: two products and a bias' : 'ln_0_0: feature-only mean and population variance');
  await expect(view(lab).getByRole('status')).toContainText('Showing batch 1, token 2, feature 1.');
  for (const B of [1, 2]) for (const T of [1, 2, 3]) {
    await edit(lab, { B, T }); await inventory(lab, stage);
  }
  await selectView(lab, 1, 2, 1); await edit(lab, { B: 1, T: 1 });
  await expect(view(lab).getByRole('combobox', { name: 'Batch to inspect', exact: true })).toHaveValue('0');
  await expect(view(lab).getByRole('combobox', { name: 'Token to inspect', exact: true })).toHaveValue('0');
  await expect(view(lab).getByRole('combobox', { name: 'Output / feature coordinate to inspect', exact: true })).toHaveValue('1');
  expect(await records(lab)).not.toHaveProperty(stage === 30 ? 'y010' : 'ln010');
  await reset(lab, defaults); await selectView(lab); await inspector(lab);
  const wrappers = lab.locator('.table-scroll');
  const labels = await wrappers.evaluateAll(elements => elements.map(element => element.getAttribute('aria-label')));
  expect(new Set(labels).size).toBe(labels.length);
  for (const wrapper of await wrappers.all()) {
    await expect(wrapper).toHaveAttribute('role', 'region'); await expect(wrapper).toHaveAttribute('tabindex', '0');
    expect((await wrapper.getAttribute('aria-label'))?.trim().length).toBeGreaterThan(0);
    await expect(wrapper.getByRole('table')).toHaveCount(1);
    await wrapper.focus(); await expect(wrapper).toBeFocused();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const wide = table(lab, stage === 30 ? 'branch products and bias additions, batch 0' : 'LN statistics for batch 0, token 0').locator('..');
  expect(await wide.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  await wide.evaluate(element => { element.scrollLeft = 0; }); await wide.focus(); await wide.press('ArrowRight');
  await expect.poll(() => wide.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
}
