import { test, expect } from '@playwright/test';
import { allFiveExercises, close, control, EPS_BUDGET, openLab, probabilityAlignment, projectionAlignment, responsiveTables, tensorText, tensorValues, view } from './support';
import { contributions, outputSelection, resetB, unavailable, weightedAlignment, weightedTrace } from './b_support';

const slug = 'causal-bidirectional-and-padding-attention';
const all = [[true, true, true], [true, true, true], [true, true, true]];
const causal = [[true, false, false], [true, true, false], [true, true, true]];
const padded = [[true, true, false], [true, true, false], [true, true, false]];
const combined = [[true, false, false], [true, true, false], [true, true, false]];

test('IV26 four mask families perform actual full recomputation and all five corrective grades — UNRUN', async ({ page }) => {
  test.setTimeout(180_000);
  const lab = await openLab(page, 'IV-26', slug), r = Math.exp(1 / Math.sqrt(2));
  await allFiveExercises(lab, [0, 2, 2, 1, 1], [/including the query’s own position/, /all-key probabilities are/, /count is 3/, /cannot undo upstream leakage/, /FULLY_MASKED_ROW/]);
  const projections: Record<string, number[]> = {};
  for (const id of ['Q', 'K', 'V', 'scores']) projections[id] = await tensorValues(lab, id);
  const cases = [
    { mode: 0, valid2: 1, mask: all, O: [2 * r / (1 + 2 * r), (1 + r) / (1 + 2 * r), (1 + r) / (1 + 2 * r), 2 * r / (1 + 2 * r), (1 + r) / (2 + r), (1 + r) / (2 + r)] },
    { mode: 1, valid2: 1, mask: causal, O: [1, 0, 1 / (1 + r), r / (1 + r), (1 + r) / (2 + r), (1 + r) / (2 + r)] },
    { mode: 2, valid2: 0, mask: padded, O: [r / (1 + r), 1 / (1 + r), 1 / (1 + r), r / (1 + r), 1 / 2, 1 / 2] },
    { mode: 3, valid2: 0, mask: combined, O: [1, 0, 1 / (1 + r), r / (1 + r), 1 / 2, 1 / 2] },
  ];
  for (const example of cases) {
    await control(lab, 'mode').selectOption(String(example.mode)); await control(lab, 'valid2').selectOption(String(example.valid2));
    for (const id of ['Q', 'K', 'V', 'scores']) expect(await tensorValues(lab, id)).toEqual(projections[id]);
    (await tensorValues(lab, 'O')).forEach((value, at) => example.O[at] === 0 ? expect(value).toBe(0) : close(value, example.O[at]));
    for (let i = 0; i < 3; i++) {
      await view(lab).getByRole('combobox', { name: 'Query row to inspect', exact: true }).selectOption(String(i)); await probabilityAlignment(lab, example.mask, 0, i);
      for (let f = 0; f < 2; f++) { await outputSelection(lab, 0, i, f); await weightedAlignment(lab, 0, i, f); }
    }
  }
  await weightedTrace(lab, 0, 2, 1); await expect(contributions(lab, 0, 2, 1).locator('tr[aria-current="true"]')).toHaveCount(3);
  await resetB(lab, 0); await responsiveTables(page, lab);
});

test('IV26 full-masked and invalid states remove all stale probability/output/grade records and recover — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-26', slug);
  await control(lab, 'mode').selectOption('3'); await control(lab, 'valid0').selectOption('0'); await unavailable(lab);
  await control(lab, 'mode').selectOption('2'); await weightedAlignment(lab); // Future valid keys keep query zero alive.
  await control(lab, 'valid1').selectOption('0'); await control(lab, 'valid2').selectOption('0'); await unavailable(lab);
  await control(lab, 'mode').selectOption('0'); await probabilityAlignment(lab, all); await weightedAlignment(lab);
  await control(lab, 'mode').selectOption('1'); await probabilityAlignment(lab, causal); await weightedAlignment(lab);
  await control(lab, 'shift').fill('10000.1'); await unavailable(lab, 'finite number from -10000 to 10000');
  await control(lab, 'shift').fill('0'); await weightedAlignment(lab);
  await control(lab, 'T').selectOption('1'); await control(lab, 'wv11').fill('5'); await unavailable(lab, 'finite number from -4 to 4');
  await control(lab, 'wv11').fill('1'); await weightedAlignment(lab);
  await resetB(lab, 0);
});

test('IV26 shared padding validity, valid zero vectors, and allowed underflow remain distinguishable — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-26', slug);
  await control(lab, 'x000').fill('0'); const zero = await tensorValues(lab, 'O');
  expect((await tensorValues(lab, 'probabilities'))[0]).toBe(1 / 3);
  await control(lab, 'mode').selectOption('2'); await control(lab, 'valid0').selectOption('0');
  expect((await tensorValues(lab, 'probabilities'))[0]).toBe(0); expect(await tensorValues(lab, 'O')).not.toEqual(zero);
  await control(lab, 'B').selectOption('2'); await control(lab, 'valid2').selectOption('0');
  await view(lab).getByRole('combobox', { name: 'Batch to inspect', exact: true }).selectOption('1');
  await probabilityAlignment(lab, [[false, true, false], [false, true, false], [false, true, false]], 1);
  await projectionAlignment(lab, 1); await outputSelection(lab, 1, 2, 1); await weightedAlignment(lab, 1, 2, 1);
  await resetB(lab, 0); await outputSelection(lab, 0, 0, 0);
  for (const [key, value] of Object.entries({ x000: 4, x001: 4, x010: -4, x011: -4, x020: 0, x021: 0,
    wq00: 4, wq01: 4, wq10: 4, wq11: 4, wk00: 4, wk01: 4, wk10: 4, wk11: 4 })) await control(lab, key).fill(String(value));
  expect((await tensorValues(lab, 'probabilities')).slice(0, 3)).toEqual([1, 0, 0]);
  expect((await tensorText(lab, 'allowed')).every(value => value === 'true')).toBe(true);
  await weightedAlignment(lab); await expect(contributions(lab).locator('tbody tr').nth(1).locator('td').nth(1)).toHaveText('0 (allowed probability rounded to zero)');
  expect((await tensorValues(lab, 'O')).slice(0, 2)).toEqual([4, 4]);
});

test('IV26 common shifts preserve full weighted results within the predeclared value L1 budget — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-26', slug);
  await control(lab, 'wv00').fill('-2'); await control(lab, 'wv10').fill('3');
  const baseline = await tensorValues(lab, 'O'), V = await tensorValues(lab, 'V'), P = await tensorValues(lab, 'probabilities');
  for (const shift of [10000, -10000]) {
    await control(lab, 'shift').fill(String(shift));
    const logits = await tensorValues(lab, 'logits'), allowed = await tensorText(lab, 'allowed'), actual = await tensorValues(lab, 'O'), probabilities = await tensorValues(lab, 'probabilities');
    for (let i = 0; i < 3; i++) {
      const maximum = Math.max(...logits.slice(i * 3, i * 3 + 3).filter((_, j) => allowed[i * 3 + j] === 'true').map(Math.abs));
      const delta = EPS_BUDGET + 8 * Number.EPSILON * (1 + maximum);
      for (let j = 0; j < 3; j++) expect(Math.abs(probabilities[i * 3 + j] - P[i * 3 + j])).toBeLessThanOrEqual(delta);
      for (let f = 0; f < 2; f++) {
        const scale = [0, 1, 2].reduce((sum, j) => sum + Math.abs(V[j * 2 + f]), 0);
        expect(Math.abs(actual[i * 2 + f] - baseline[i * 2 + f])).toBeLessThanOrEqual(EPS_BUDGET * Math.max(1, scale) + delta * scale);
        await outputSelection(lab, 0, i, f); await weightedAlignment(lab, 0, i, f);
      }
    }
  }
});
