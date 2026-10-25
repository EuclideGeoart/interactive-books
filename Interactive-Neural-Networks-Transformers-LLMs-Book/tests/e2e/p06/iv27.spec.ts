import { test, expect } from '@playwright/test';
import { allFiveExercises, clearedGrades, control, edit, editLifecycle, frame, inventory, mobileTables, nativeEnd, openLab, projection, questions, records, reset, selectView, state, tensorValues, trace, traceSpeech, unavailable, view } from './support';

const slug = 'separating-attention-heads-and-dimensions';
const answers = [0, 1, 2, 1, 2];
const reasoning = [/Here H is an attention-head axis/, /Reshape gives \[B,T,H,Dk\] without moving flat values/, /Both input features contribute/, /It cannot relabel head 0 or alter WK\/WV/, /Reshape only changes how the same flat sequence is indexed/];
test.setTimeout(180_000);

test('IV27 actual projections, storage-preserving reshape, separate permutation and all five grades — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-27', slug), defaults = await state(lab);
  const groups = lab.locator('details.control-group');
  await expect(groups.locator(':scope > summary')).toHaveText(['Input token rows X', 'Query projection WQ', 'Key projection WK', 'Value projection WV']);
  for (const group of await groups.all()) expect(await group.getAttribute('open')).toBeNull();
  for (const key of ['B', 'T', 'H', 'Dk', 'Dv']) await expect(control(lab, key)).toBeVisible();
  await inventory(lab, 27);
  for (const role of ['Q', 'K', 'V']) {
    expect(await tensorValues(lab, `${role}Concat`)).toEqual([1, 0, 0, 1, 1, 1]);
    expect(await tensorValues(lab, `${role}Split`)).toEqual([1, 0, 0, 1, 1, 1]);
    expect(await tensorValues(lab, `${role}Heads`)).toEqual([1, 0, 1, 0, 1, 1]);
  }
  await projection(lab);
  await trace(lab, 'Q: reshape the packed feature axis');
  expect(await frame(lab, 'Inputs')).toEqual({ B: 1, T: 3, H: 2, F: 1, features: 2, elements: 6 });
  expect(await frame(lab, 'Outputs')).toEqual({ elements: 6 });
  await expect(traceSpeech(lab)).toContainText('Reshaping preserves every flat value and its order');
  await allFiveExercises(lab, answers, reasoning);
  const saved = await lab.getByLabel('Calculation step', { exact: true }).inputValue(), complete = await records(lab);
  await selectView(lab, 0, 1, 2);
  expect(await records(lab)).toEqual(complete); expect(await state(lab)).toEqual(defaults);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue(saved);
  await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('project_Q_0_0_0_0');
  await edit(lab, { x000: 3, x001: 2, wq000: .5, wq100: -1 });
  await clearedGrades(lab); await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(questions(lab).nth(2).locator('legend')).toContainText('products 1.5 and -2');
  await expect(questions(lab).nth(2).locator('label').nth(2)).toHaveText('-0.5');
  await allFiveExercises(lab, answers, reasoning); await projection(lab);
  await reset(lab, defaults);
  await expect(questions(lab).nth(2).locator('label').nth(2)).toHaveText('1');
  await expect(view(lab)).toContainText('H=2 counts heads');
  expect(await records(lab)).not.toHaveProperty('oh0000');
});

test('IV27 nonsymmetric two-batch/two-feature projections preserve every named slot and flat index — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-27', slug);
  await edit(lab, {
    B: 2, Dk: 2, Dv: 2,
    x000: 2, x001: -1, x010: -1, x011: 3, x020: .5, x021: 2,
    x100: -2, x101: 1, x110: 3, x111: -.5, x120: 1, x121: -3,
    wq000: 1, wq001: -1, wq010: .5, wq011: 2, wq100: .5, wq101: 2, wq110: -2, wq111: 1,
    wk000: 2, wk001: .5, wk010: -1, wk011: 1, wk100: -1, wk101: 1, wk110: 2, wk111: -.5,
    wv000: -1, wv001: 2, wv010: .5, wv011: -2, wv100: .5, wv101: -1, wv110: 1, wv111: 2,
  });
  expect((await tensorValues(lab, 'QConcat')).slice(0, 4)).toEqual([1.5, -4, 3, 3]);
  expect((await tensorValues(lab, 'VConcat')).slice(0, 4)).toEqual([-2.5, 5, 0, -6]);
  await inventory(lab, 27); await projection(lab);
  const before = await tensorValues(lab, 'QHeads');
  await edit(lab, { x100: 1 });
  expect((await tensorValues(lab, 'QHeads')).slice(0, 12)).toEqual(before.slice(0, 12));
  expect((await tensorValues(lab, 'QHeads')).slice(12)).not.toEqual(before.slice(12));
  await edit(lab, { Dk: 1 }); await projection(lab); // Dv=2 is independent of the Q/K width.
  await edit(lab, { H: 1, Dk: 2, Dv: 1 }); await projection(lab);
});

test('IV27 head-specific query edits, inactive-slot validation and active token prefixes — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-27', slug), defaults = await state(lab);
  const K = await tensorValues(lab, 'KHeads'), V = await tensorValues(lab, 'VHeads');
  await edit(lab, { wq010: 2 });
  expect(await tensorValues(lab, 'QHeads')).toEqual([1, 0, 1, 2, 1, 3]);
  expect(await tensorValues(lab, 'KHeads')).toEqual(K); expect(await tensorValues(lab, 'VHeads')).toEqual(V);
  await projection(lab);
  await edit(lab, { H: 1 }); const active = await tensorValues(lab, 'QHeads');
  await edit(lab, { wq010: -3 }); expect(await tensorValues(lab, 'QHeads')).toEqual(active);
  await edit(lab, { T: 2 }); expect(await tensorValues(lab, 'X')).toEqual([1, 0, 0, 1]);
  await edit(lab, { x020: -4 }); expect(await tensorValues(lab, 'QHeads')).toEqual([1, 0]);
  await edit(lab, { wq111: 5 }); await unavailable(lab, 'finite number from -4 to 4');
  await reset(lab, defaults);
  await edit(lab, { x121: '' }); await unavailable(lab, 'finite number from -4 to 4');
  await reset(lab, defaults);
});

test('IV27 native view/dimension keys and clamping preserve saved calculations — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-27', slug);
  for (const key of ['B', 'Dk', 'Dv']) await nativeEnd(control(lab, key), '2');
  const before = await records(lab), inputs = await state(lab);
  for (const [label, expected] of [['Batch to inspect', '1'], ['Head to inspect', '1'], ['Token / query to inspect', '2'], ['Within-head value feature to inspect', '1']]) await nativeEnd(view(lab).getByRole('combobox', { name: label, exact: true }), expected);
  expect(await records(lab)).toEqual(before); expect(await state(lab)).toEqual(inputs);
  await expect(view(lab)).toContainText('VHeads[1,1,2,1]=0. Saved permute_V_1_1_2_1 copies source flat offset 23 to destination flat offset 23');
  await edit(lab, { B: 1, H: 1, T: 1, Dv: 1 });
  for (const label of ['Batch to inspect', 'Head to inspect', 'Token / query to inspect', 'Within-head value feature to inspect']) await expect(view(lab).getByRole('combobox', { name: label, exact: true })).toHaveValue('0');
  await expect(view(lab)).toContainText('VHeads[0,0,0,0]=1. Saved permute_V_0_0_0_0 copies source flat offset 0 to destination flat offset 0');
  const active = await records(lab); expect(active).not.toHaveProperty('q0100'); expect(active).not.toHaveProperty('q1000'); expect(active).not.toHaveProperty('q0010'); expect(active).not.toHaveProperty('v0001');
  await inventory(lab, 27); await projection(lab);
});

test('IV27 all 41 stored controls restart trace/grades and reset exact defaults — UNRUN', async ({ page }) => {
  await editLifecycle(await openLab(page, 'IV-27', slug), 41, answers[0]);
});

test('IV27 separately labelled focusable scroll tables at mobile/tablet/desktop — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-27', slug); await mobileTables(page, lab);
});
