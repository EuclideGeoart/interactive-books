import { test, expect } from '@playwright/test';
import { allFiveExercises, attention, clearedGrades, close, edit, editLifecycle, exact, inventory, mobileTables, nativeEnd, openLab, projection, questions, records, reset, ROUND, selectView, singleHeadReference, state, table, tensorText, tensorValues, unavailable, view } from './support';

const slug = 'independent-attention-heads';
const answers = [1, 0, 1, 2, 0];
const reasoning = [/Both operands stay in batch b and head h/, /The output retains batch, head, query position and value feature/, /Ascending-key running sums/, /Scores and probabilities use Q\/K, never WV/, /Independence describes separate parameters and computations/];
test.setTimeout(180_000);

test('IV28 default different head maps really drive different outputs, every table and five grades — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-28', slug), defaults = await state(lab), e = Math.exp(1), g = 1 + 2 * e;
  const expectedP = [1, 0, 0, .5, .5, 0, e / g, 1 / g, e / g, 1, 0, 0, 1 / (1 + e), e / (1 + e), 0, 1 / g, e / g, e / g];
  (await tensorValues(lab, 'probabilities')).forEach((p, n) => expectedP[n] === 0 ? exact(p, 0) : close(p, expectedP[n]));
  const expectedO = [1, .5, 2 * e / g, 0, e / (1 + e), 2 * e / g];
  (await tensorValues(lab, 'OHeads')).forEach((value, n) => expectedO[n] === 0 ? exact(value, 0) : close(value, expectedO[n]));
  const P = await tensorValues(lab, 'probabilities'), O = await tensorValues(lab, 'OHeads');
  expect(P.slice(3, 6)).not.toEqual(P.slice(12, 15)); expect(O[1]).not.toBe(O[4]); close(O[2], O[5]);
  await inventory(lab, 28); await projection(lab); await attention(lab);
  await allFiveExercises(lab, answers, reasoning);
  await selectView(lab, 0, 1, 2);
  await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('head_mix_0_0_0_0');
  await edit(lab, { wv000: -2, wv100: .5 });
  await clearedGrades(lab); await expect(questions(lab).nth(2).locator('label').nth(1)).toHaveText('-2');
  await allFiveExercises(lab, answers, reasoning); await attention(lab);
  await reset(lab, defaults);
  await expect(questions(lab).nth(2).locator('label').nth(1)).toHaveText('1');
  await edit(lab, { Dk: 2 });
  const equal = await tensorValues(lab, 'probabilities'); expect(equal.slice(0, 9)).toEqual(equal.slice(9));
  await expect(view(lab)).toContainText('Independent heads can produce equal maps');
  await attention(lab);
});

test('IV28 query-only and value-only edits isolate real head paths rather than repainting maps — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-28', slug), e2 = Math.exp(2);
  const Q = await tensorValues(lab, 'QHeads'), K = await tensorValues(lab, 'KHeads'), V = await tensorValues(lab, 'VHeads'), P = await tensorValues(lab, 'probabilities'), O = await tensorValues(lab, 'OHeads');
  await edit(lab, { wq110: 2 });
  expect((await tensorValues(lab, 'QHeads')).slice(0, 3)).toEqual(Q.slice(0, 3));
  expect((await tensorValues(lab, 'QHeads')).slice(3)).toEqual([0, 2, 2]);
  expect(await tensorValues(lab, 'KHeads')).toEqual(K); expect(await tensorValues(lab, 'VHeads')).toEqual(V);
  const changedP = await tensorValues(lab, 'probabilities'), changedO = await tensorValues(lab, 'OHeads');
  expect(changedP.slice(0, 9)).toEqual(P.slice(0, 9)); expect(changedP.slice(9)).not.toEqual(P.slice(9));
  expect(changedO.slice(0, 3)).toEqual(O.slice(0, 3)); close(changedO[4], e2 / (1 + e2)); close(changedO[5], 2 * e2 / (1 + 2 * e2));
  await attention(lab);
  const fixedQ = await tensorValues(lab, 'QHeads');
  await edit(lab, { wv010: -2 });
  expect(await tensorValues(lab, 'QHeads')).toEqual(fixedQ); expect(await tensorValues(lab, 'KHeads')).toEqual(K);
  expect(await tensorValues(lab, 'probabilities')).toEqual(changedP);
  expect((await tensorValues(lab, 'VHeads')).slice(0, 3)).toEqual(V.slice(0, 3));
  expect((await tensorValues(lab, 'OHeads')).slice(0, 3)).toEqual(changedO.slice(0, 3));
  expect((await tensorValues(lab, 'OHeads')).slice(3)).not.toEqual(changedO.slice(3));
  exact((await tensorValues(lab, 'OHeads'))[3], -2); await attention(lab);
});

test('IV28 all mask families share key validity across B/H, retain queries and reject the whole empty result — UNRUN', async ({ page }) => {
  test.setTimeout(900_000);
  const lab = await openLab(page, 'IV-28', slug), defaults = await state(lab);
  await edit(lab, { B: 2, Dv: 2, valid2: 0 });
  const scores = await tensorValues(lab, 'scores'), projections = await tensorValues(lab, 'VHeads');
  for (const mode of [0, 1, 2, 3]) {
    await edit(lab, { mode }); await attention(lab);
    expect(await tensorValues(lab, 'scores')).toEqual(scores); expect(await tensorValues(lab, 'VHeads')).toEqual(projections);
    const flags = await tensorText(lab, 'allowed');
    const family = Array.from({ length: 9 }, (_, n) => String((mode === 0 || mode === 2 || n % 3 <= Math.floor(n / 3)) && (mode < 2 || n % 3 !== 2)));
    for (let slice = 0; slice < 4; slice++) expect(flags.slice(slice * 9, (slice + 1) * 9)).toEqual(family);
    expect(await tensorValues(lab, 'OHeads')).toHaveLength(24);
    if (mode === 3) {
      const e = Math.exp(1), result = await tensorValues(lab, 'OHeads');
      close(result[4], e / (1 + e)); close(result[10], e / (1 + e));
    }
  }
  await questions(lab).first().getByRole('radio').nth(answers[0]).check();
  await edit(lab, { valid0: 0 }); await unavailable(lab);
  await edit(lab, { mode: 2 }); await attention(lab); // key 1 keeps even query 0 alive.
  await edit(lab, { valid1: 0 }); await unavailable(lab);
  await edit(lab, { mode: 0 }); await attention(lab); // validity does not affect all-key mode.
  await edit(lab, { mode: 1 }); await attention(lab); // nor causal-only mode.
  await edit(lab, { shift: 10000.1 }); await unavailable(lab, 'finite number from -10000 to 10000');
  await edit(lab, { shift: 0 }); await attention(lab);
  await reset(lab, defaults);
  await edit(lab, { H: 1, Dk: 1, Dv: 1, wv111: 5 }); await unavailable(lab, 'finite number from -4 to 4');
  await reset(lab, defaults);
});

test('IV28 nonsymmetric scores, batch isolation, causal prefix, independent widths, keyboard and clamping — UNRUN', async ({ page }) => {
  test.setTimeout(600_000);
  const lab = await openLab(page, 'IV-28', slug);
  await edit(lab, { B: 2, Dk: 2, Dv: 2, wq000: 2, wq100: -.5, wk010: 1.5, wk110: -.5, wv001: -2, wv101: .5 });
  await projection(lab); await attention(lab);
  const P = await tensorValues(lab, 'probabilities'), O = await tensorValues(lab, 'OHeads');
  await edit(lab, { x100: -2, x101: 3 });
  expect((await tensorValues(lab, 'probabilities')).slice(0, 18)).toEqual(P.slice(0, 18));
  expect((await tensorValues(lab, 'OHeads')).slice(0, 12)).toEqual(O.slice(0, 12));
  expect((await tensorValues(lab, 'OHeads')).slice(12)).not.toEqual(O.slice(12));
  const prefix = await tensorValues(lab, 'OHeads');
  await edit(lab, { x020: -3, x021: 2 }); const edited = await tensorValues(lab, 'OHeads');
  for (let slice = 0; slice < 4; slice++) expect(edited.slice(slice * 6, slice * 6 + 4)).toEqual(prefix.slice(slice * 6, slice * 6 + 4));
  await edit(lab, { T: 2 }); const shorter = await tensorValues(lab, 'OHeads');
  for (let slice = 0; slice < 4; slice++) expect(shorter.slice(slice * 4, (slice + 1) * 4)).toEqual(edited.slice(slice * 6, slice * 6 + 4));
  await edit(lab, { T: 3 });
  for (const [label, value] of [['Batch to inspect', '1'], ['Head to inspect', '1'], ['Token / query to inspect', '2'], ['Within-head value feature to inspect', '1']]) await nativeEnd(view(lab).getByRole('combobox', { name: label, exact: true }), value);
  const scoreBefore = await tensorValues(lab, 'scores');
  await edit(lab, { Dv: 1 }); expect(await tensorValues(lab, 'scores')).toEqual(scoreBefore);
  await expect(view(lab).getByRole('combobox', { name: 'Within-head value feature to inspect', exact: true })).toHaveValue('0');
  await edit(lab, { Dk: 1 }); await attention(lab);
  await edit(lab, { T: 1 });
  expect(await tensorValues(lab, 'probabilities')).toEqual([1, 1, 1, 1]);
  expect(await tensorValues(lab, 'OHeads')).toEqual(await tensorValues(lab, 'VHeads'));
  await expect(view(lab).getByRole('combobox', { name: 'Token / query to inspect', exact: true })).toHaveValue('0');
  await edit(lab, { B: 1, H: 1 });
  for (const label of ['Batch to inspect', 'Head to inspect']) await expect(view(lab).getByRole('combobox', { name: label, exact: true })).toHaveValue('0');
  const active = await records(lab); expect(active).not.toHaveProperty('oh0100'); expect(active).not.toHaveProperty('p1000'); expect(active).not.toHaveProperty('row_0_0_1_p0');
  await attention(lab);
  await edit(lab, { mode: 2, valid0: 0 }); await unavailable(lab);
});

test('IV28 allowed underflow, forbidden zeros, representable tails and signed values stay distinct — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-28', slug);
  await edit(lab, { H: 1, T: 2, mode: 0, x000: 4, x001: 4, x010: -4, x011: -4, wq000: 4, wq100: 4, wk000: 4, wk100: 4, wv000: -1, wv100: 0 });
  expect(await tensorValues(lab, 'probabilities')).toEqual([1, 0, 0, 1]);
  expect(await tensorText(lab, 'allowed')).toEqual(['true', 'true', 'true', 'true']);
  expect(await tensorValues(lab, 'OHeads')).toEqual([-4, 4]);
  await attention(lab);
  await expect(table(lab, 'probability heatmap, batch 0, head 0').locator('tbody tr').first().locator('td').nth(1)).toHaveText('Allowed: p=0 (underflow)');
  await edit(lab, { mode: 1 }); await attention(lab);
  await expect(table(lab, 'probability heatmap, batch 0, head 0').locator('tbody tr').first().locator('td').nth(1)).toHaveText('Forbidden: p=0');
  await edit(lab, { mode: 0, wq100: 0, wk100: 0 });
  const tail = (await tensorValues(lab, 'probabilities'))[1], expected = Math.exp(-512) / (1 + Math.exp(-512));
  expect(tail).toBeGreaterThan(0); expect(Math.abs(tail - expected)).toBeLessThanOrEqual(ROUND * expected);
  await attention(lab);
  // A zero input row is valid unless its explicit key flag says otherwise.
  await edit(lab, { x000: 0, x001: 0 }); expect((await tensorValues(lab, 'probabilities')).slice(0, 2)).toEqual([.5, .5]);
  await edit(lab, { mode: 2, valid0: 0 }); expect((await tensorValues(lab, 'probabilities')).slice(0, 2)).toEqual([0, 1]);
  await attention(lab);
});

test('IV28 H1 Dk=Dv2 matches protected IV25 only after squeezing the head axis — UNRUN', async ({ page }) => {
  await attention(await singleHeadReference(page, slug, 'IV-28'));
});

test('IV28 every stored scalar restarts trace/grades and exact defaults — UNRUN', async ({ page }) => {
  await editLifecycle(await openLab(page, 'IV-28', slug), 46, answers[0]);
});

test('IV28 heatmaps and arithmetic tables are separately labelled keyboard scroll regions — UNRUN', async ({ page }) => {
  await mobileTables(page, await openLab(page, 'IV-28', slug));
});
