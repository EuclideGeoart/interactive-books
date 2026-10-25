import { test, expect } from '@playwright/test';
import { allFiveExercises, clearedGrades, control, controlsLifecycle, edit, ffnGrid, ffnLabels, ffnSelection, ffnView, frame, inventory, nativeEnd, openLab, questions, records, reset, savedFfn, state, tables, tensorValues, trace, traceLabels, unavailable } from './b_support';

const slug = 'position-wise-feed-forward-networks';
const answers = [1, 2, 0, 2, 1];
const reasoning = [/same 17 scalar parameters/, /contracts the hidden width 3/, /actual saved computation multiplies h0=/, /No sum over tokens/, /output equality|need not be one-to-one/];
const groups = ['Input token rows X', 'FFN weights W1', 'FFN bias b1', 'FFN weights W2', 'FFN bias b2'];
test.setTimeout(300_000);

test('IV32 two actual affines, ReLU including zero, signed outputs and saved table/trace links — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-32', slug);
  await inventory(lab);
  expect(await traceLabels(lab)).toEqual(['Validate all position-wise FFN inputs', ...ffnLabels(1, 3)]);
  expect(await frame(lab, 'Inputs')).toEqual(await state(lab));
  expect(await frame(lab, 'Outputs')).toEqual({ B: 1, T: 3, D: 2, M: 3 });
  expect(await tensorValues(lab, 'W1')).toEqual([1, 0, 1, 0, 1, -1]);
  expect(await tensorValues(lab, 'W2')).toEqual([.5, 0, 0, -.5, .25, .25]);
  expect(await tensorValues(lab, 'Z')).toEqual([3, 1, 2, 2, 2, 0, -1, 1, -2]);
  expect(await tensorValues(lab, 'Hidden')).toEqual([3, 1, 2, 2, 2, 0, 0, 1, 0]);
  expect(await tensorValues(lab, 'F')).toEqual([2, 0, 1, -1, 0, -.5]);
  expect(Object.keys(await records(lab)).slice(0, 6)).toEqual(['f000', 'f001', 'f010', 'f011', 'f020', 'f021']);
  await savedFfn(lab, 32);
  await trace(lab, 'Hidden affine [0,0,2]');
  expect(await frame(lab, 'Outputs')).toEqual({ product0: 3, product1: -1, sum: 2, preactivation: 2 });
  await trace(lab, 'ReLU [0,1,2]'); expect(await frame(lab, 'Outputs')).toEqual({ activation: 0 });
  await trace(lab, 'FFN output [0,0,0]');
  expect(await frame(lab, 'Outputs')).toEqual({ product0: 1.5, product1: 0, product2: .5, running0: 1.5, running1: 1.5, running2: 2, sum: 2, value: 2 });
  await trace(lab, 'FFN output [0,0,1]');
  expect(await frame(lab, 'Outputs')).toEqual({ product0: 0, product1: -.5, product2: .5, running0: 0, running1: -.5, running2: 0, sum: 0, value: 0 });
  await edit(lab, { fb10: -1, fb12: .5, fb20: .25 });
  await savedFfn(lab, 32);
  await trace(lab, 'Hidden affine [0,0,0]');
  expect(await frame(lab, 'Outputs')).toEqual({ product0: 3, product1: 0, sum: 3, preactivation: 2 });
  await trace(lab, 'FFN output [0,0,0]');
  expect(await frame(lab, 'Outputs')).toEqual({ product0: 1, product1: 0, product2: .625, running0: 1, running1: 1, running2: 1.625, sum: 1.625, value: 1.875 });
});

test('IV32 token/batch locality, shared weights and equal outputs for distinct inputs — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-32', slug), defaults = await state(lab);
  await edit(lab, { B: 2 });
  const F = await tensorValues(lab, 'F'), W = await tensorValues(lab, 'W1');
  expect(F).toEqual([2, 0, 1, -1, 0, -.5, 1, .5, 0, 0, 0, -1.5]);
  await edit(lab, { x010: 4 });
  const changed = await tensorValues(lab, 'F');
  expect(changed.slice(0, 2)).toEqual(F.slice(0, 2)); expect(changed.slice(4)).toEqual(F.slice(4));
  expect(changed.slice(2, 4)).toEqual([2.5, -.5]); expect(await tensorValues(lab, 'W1')).toEqual(W);
  await reset(lab, defaults); await edit(lab, { B: 2, f200: 1 });
  expect(await tensorValues(lab, 'F')).toEqual([3.5, 0, 2, -1, 0, -.5, 1.5, .5, 0, 0, 0, -1.5]);
  await savedFfn(lab, 32);
  const zero = Object.fromEntries(Object.keys(defaults).filter(key => /^f2\d\d$|^fb2\d$/.test(key)).map(key => [key, 0]));
  await edit(lab, zero);
  expect(await tensorValues(lab, 'F')).toEqual(Array(12).fill(0));
  expect((await tensorValues(lab, 'X')).slice(0, 2)).not.toEqual((await tensorValues(lab, 'X')).slice(2, 4));
  await edit(lab, { fb20: .25, fb21: -.5 });
  expect(await tensorValues(lab, 'F')).toEqual(Array.from({ length: 6 }, () => [.25, -.5]).flat());
});

test('IV32 all five corrective answers and live numeric-choice prefix follow saved output, edits and reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-32', slug), defaults = await state(lab);
  await allFiveExercises(lab, answers, reasoning);
  await ffnSelection(lab, 32, 0, 2, 1);
  await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('saved ffn_output_0_0_0');
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText('2: the last running sum plus the saved output bias');
  await edit(lab, { f200: 1, fb20: .25 }); await clearedGrades(lab);
  const o = await records(lab);
  expect(o.ffn_output_0_0_0_value).toBe(3.75);
  await expect(questions(lab).nth(2).locator('legend')).toContainText(`bias=0.25`);
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText(`${o.ffn_output_0_0_0_value}: the last running sum plus the saved output bias`);
  await allFiveExercises(lab, answers, reasoning);
  await expect(questions(lab).nth(2).getByRole('status')).toContainText(`Adding b2[0]=0.25 gives ${o.ffn_output_0_0_0_value}`);
  await reset(lab, defaults);
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText('2: the last running sum plus the saved output bias');
});

test('IV32 every raw control validates and restarts, including retained inactive setup inputs — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-32', slug);
  await controlsLifecycle(lab, false, groups);
  await edit(lab, { x121: 5 });
  await lab.locator('details[data-control-group="Input token rows X"] > summary').click();
  await expect(control(lab, 'x121')).toBeHidden();
  await unavailable(lab, 'enter a finite number from -4 to 4');
});

test('IV32 native selector keys, view-only state, all B/T shapes and clamping — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-32', slug);
  await nativeEnd(control(lab, 'B'), '2');
  const before = await records(lab), raw = await state(lab), live = await questions(lab).nth(2).locator('legend').textContent();
  for (const [label, value] of [['FFN batch to inspect', '1'], ['FFN token to inspect', '2'], ['FFN output coordinate to inspect', '1']]) await nativeEnd(ffnView(lab, 32).getByRole('combobox', { name: label, exact: true }), value);
  expect(await records(lab)).toEqual(before); expect(await state(lab)).toEqual(raw);
  await expect(questions(lab).nth(2).locator('legend')).toHaveText(live!);
  await trace(lab, 'FFN output [0,0,0]');
  await expect(ffnView(lab, 32).getByRole('status')).toContainText('Showing FFN batch 1, token 2, output 1.');
  for (const B of [1, 2]) for (const T of [1, 2, 3]) {
    await edit(lab, { B, T }); await inventory(lab);
    expect(await traceLabels(lab)).toEqual(['Validate all position-wise FFN inputs', ...ffnLabels(B, T)]);
  }
  await ffnSelection(lab, 32, 1, 2, 1); await edit(lab, { B: 1, T: 1 });
  for (const label of ['FFN batch to inspect', 'FFN token to inspect']) await expect(ffnView(lab, 32).getByRole('combobox', { name: label, exact: true })).toHaveValue('0');
  await expect(ffnView(lab, 32).getByRole('combobox', { name: 'FFN output coordinate to inspect', exact: true })).toHaveValue('1');
  expect(await records(lab)).not.toHaveProperty('f010');
  expect(await records(lab)).not.toHaveProperty('ffn_output_1_2_1_value');
  await nativeEnd(lab.getByLabel('Calculation step', { exact: true }), '8');
  await expect(lab.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('7');
});

test('IV32 actual table regions are separately labelled, keyboard focusable and scrollable — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-32', slug);
  await tables(page, lab, ffnGrid(lab, 32, 'output affines for batch 0, token 0'));
});
