import { test, expect } from '@playwright/test';
import { allFiveExercises, attention, clearedGrades, close, control, edit, editLifecycle, exact, inventory, joined, mobileTables, nativeEnd, openLab, projection, questions, records, reset, ROUND, selectView, singleHeadReference, state, tensorText, tensorValues, unavailable, view } from './support';

const slug = 'head-concatenation-and-output-projection';
const answers = [1, 0, 2, 0, 1];
const reasoning = [/Concatenation preserves every indexed value/, /C contains H\*Dv=4 joined value features/, /Start at 0 and accumulate in ascending c order/, /WO is consumed only after the attention outputs/, /Neither head values, C nor final Y must be probabilities/];
test.setTimeout(180_000);

test('IV29 actual head concatenation, every WO product/running/Y and all five grades — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-29', slug), defaults = await state(lab), e = Math.exp(1), r = e / (1 + e), a = 2 * e / (1 + 2 * e);
  await expect(lab.locator('details.control-group > summary')).toHaveText(['Input token rows X', 'Query projection WQ', 'Key projection WK', 'Value projection WV', 'Output projection WO']);
  const expectedC = [1, 0, .5, r, a, a], expectedY = [1, 1, .5 + r, .5 - r, 2 * a, 0];
  (await tensorValues(lab, 'C')).forEach((value, n) => expectedC[n] === 0 ? exact(value, 0) : close(value, expectedC[n]));
  (await tensorValues(lab, 'Y')).forEach((value, n) => expectedY[n] === 0 ? exact(value, 0) : close(value, expectedY[n], Math.abs(expectedC[Math.floor(n / 2) * 2]) + Math.abs(expectedC[Math.floor(n / 2) * 2 + 1])));
  expect((await tensorValues(lab, 'Y'))[3]).toBeLessThan(0);
  expect((await tensorValues(lab, 'Y')).slice(0, 2)).toEqual([1, 1]); // No output probability normalization.
  await inventory(lab, 29); await projection(lab); await attention(lab); await joined(lab);
  await allFiveExercises(lab, answers, reasoning);
  await selectView(lab, 0, 1, 2, 0, 1);
  await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('output_0_0_0');
  await edit(lab, { wo000: -2 }); await clearedGrades(lab);
  await expect(questions(lab).nth(2).locator('label').nth(2)).toHaveText('-2');
  await allFiveExercises(lab, answers, reasoning); await joined(lab);
  await reset(lab, defaults); await expect(questions(lab).nth(2).locator('label').nth(2)).toHaveText('1');
});

test('IV29 Dv widening retains head/feature identity, h*Dv+f order and two output coordinates — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-29', slug), beforeP = await tensorValues(lab, 'probabilities');
  await edit(lab, { Dv: 2 });
  expect(await tensorValues(lab, 'probabilities')).toEqual(beforeP);
  expect(await tensorValues(lab, 'WO')).toEqual([1, 1, .5, 0, 1, -1, 0, .5]);
  expect((await tensorValues(lab, 'C')).slice(0, 4)).toEqual([1, 0, 0, 1]);
  expect((await tensorValues(lab, 'Y')).slice(0, 2)).toEqual([1, 1.5]);
  await joined(lab);
  await edit(lab, { wo100: 3 }); expect((await tensorValues(lab, 'WO')).slice(4, 6)).toEqual([3, -1]);
  await edit(lab, { Dv: 1 }); expect(await tensorValues(lab, 'WO')).toEqual([1, 1, 3, -1]); await joined(lab);
  await edit(lab, { Dk: 2 }); await attention(lab); await joined(lab);
});

test('IV29 nonsymmetric B2/H2/Dk2/Dv2 join has every offset, signed product and running sum — UNRUN', async ({ page }) => {
  test.setTimeout(600_000);
  const lab = await openLab(page, 'IV-29', slug);
  await edit(lab, { B: 2, Dk: 2, Dv: 2,
    x000: 2, x001: -1, x010: -1, x011: 3, x020: .5, x021: 2,
    x100: -2, x101: 1, x110: 3, x111: -.5, x120: 1, x121: -3,
    wq000: 1, wq001: -1, wq010: .5, wq011: 2, wq100: .5, wq101: 2, wq110: -2, wq111: 1,
    wk000: 2, wk001: .5, wk010: -1, wk011: 1, wk100: -1, wk101: 1, wk110: 2, wk111: -.5,
    wv000: -1, wv001: 2, wv010: .5, wv011: -2, wv100: .5, wv101: -1, wv110: 1, wv111: 2,
    wo000: 2, wo001: -1, wo010: -.5, wo011: 1, wo100: 1.5, wo101: -2, wo110: -1, wo111: .5,
  });
  expect((await tensorValues(lab, 'C')).slice(0, 4)).toEqual([-2.5, 5, 0, -6]);
  expect((await tensorValues(lab, 'Y')).slice(0, 2)).toEqual([-1.5, 4.5]);
  await inventory(lab, 29); await projection(lab); await attention(lab); await joined(lab);
  const Y = await tensorValues(lab, 'Y'), P = await tensorValues(lab, 'probabilities');
  await edit(lab, { x100: 1 });
  expect((await tensorValues(lab, 'Y')).slice(0, 6)).toEqual(Y.slice(0, 6));
  expect((await tensorValues(lab, 'Y')).slice(6)).not.toEqual(Y.slice(6));
  expect((await tensorValues(lab, 'probabilities')).slice(0, 18)).toEqual(P.slice(0, 18));
  const beforePrefix = await tensorValues(lab, 'Y');
  await edit(lab, { x020: -4, x021: -2 }); const afterFuture = await tensorValues(lab, 'Y');
  expect(afterFuture.slice(0, 4)).toEqual(beforePrefix.slice(0, 4));
  await edit(lab, { T: 2 }); const prefix = await tensorValues(lab, 'Y');
  for (let b = 0; b < 2; b++) expect(prefix.slice(b * 4, (b + 1) * 4)).toEqual(afterFuture.slice(b * 6, b * 6 + 4));
  await joined(lab);
});

test('IV29 WO-only changes leave every upstream tensor and summary record fixed — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-29', slug), old = await records(lab), Y = await tensorValues(lab, 'Y');
  const ids = ['X', 'WQ', 'WK', 'WV', 'QConcat', 'KConcat', 'VConcat', 'QSplit', 'QHeads', 'KSplit', 'KHeads', 'VSplit', 'VHeads', 'raw', 'scores', 'allowed', 'logits', 'probabilities', 'OHeads', 'C'];
  const upstream: Record<string, string[]> = {};
  for (const id of ids) upstream[id] = await tensorText(lab, id);
  await edit(lab, { wo101: 0 });
  for (const id of ids) expect(await tensorText(lab, id)).toEqual(upstream[id]);
  const current = await records(lab);
  for (const key of Object.keys(old).filter(key => !/^y\d|^output_/.test(key))) exact(current[key], old[key]);
  const changed = await tensorValues(lab, 'Y');
  for (let t = 0; t < 3; t++) exact(changed[t * 2], Y[t * 2]);
  exact(changed[1], Y[1]); exact(changed[3], .5); expect(changed[5]).toBeGreaterThan(0);
  await joined(lab);
  await edit(lab, { wo000: 0, wo001: 0, wo100: 0, wo101: 0 });
  expect(await tensorValues(lab, 'Y')).toEqual([0, 0, 0, 0, 0, 0]);
  expect(await tensorText(lab, 'C')).toEqual(upstream.C); await joined(lab);
});

test('IV29 large common shifts use the declared probability bound and actual V/WO L1 gains — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-29', slug);
  await edit(lab, { B: 2, Dk: 2, Dv: 2, wv000: -2, wv100: 3, wv011: -1.5, wo000: -2, wo010: 3, wo101: -3, wo111: 2 });
  const baselineP = await tensorValues(lab, 'probabilities'), baselineO = await tensorValues(lab, 'OHeads'), baselineC = await tensorValues(lab, 'C'), baselineY = await tensorValues(lab, 'Y');
  const V = await tensorValues(lab, 'VHeads'), WO = await tensorValues(lab, 'WO');
  for (const shift of [10000, -10000]) {
    await edit(lab, { shift });
    const P = await tensorValues(lab, 'probabilities'), O = await tensorValues(lab, 'OHeads'), C = await tensorValues(lab, 'C'), Y = await tensorValues(lab, 'Y'), logits = await tensorValues(lab, 'logits'), flags = await tensorText(lab, 'allowed');
    for (let b = 0; b < 2; b++) for (let i = 0; i < 3; i++) {
      const headBudgets: number[] = [];
      for (let h = 0; h < 2; h++) {
        const at = ((b * 2 + h) * 3 + i) * 3;
        const maximum = Math.max(...logits.slice(at, at + 3).filter((_, j) => flags[at + j] === 'true').map(Math.abs));
        // Inherit Part V's absolute bound; the tint allowance never enters here.
        const delta = 128 * Number.EPSILON + 8 * Number.EPSILON * (1 + maximum);
        for (let j = 0; j < 3; j++) {
          if (flags[at + j] === 'false') exact(P[at + j], 0);
          expect(Math.abs(P[at + j] - baselineP[at + j])).toBeLessThanOrEqual(delta);
        }
        for (let f = 0; f < 2; f++) {
          const gain = [0, 1, 2].reduce((sum, j) => sum + Math.abs(V[((b * 2 + h) * 3 + j) * 2 + f]), 0);
          const budget = delta * gain + ROUND * Math.max(1, gain), atO = ((b * 2 + h) * 3 + i) * 2 + f, atC = (b * 3 + i) * 4 + h * 2 + f;
          headBudgets[h * 2 + f] = budget;
          expect(Math.abs(O[atO] - baselineO[atO])).toBeLessThanOrEqual(budget);
          expect(Math.abs(C[atC] - baselineC[atC])).toBeLessThanOrEqual(budget);
        }
      }
      for (let d = 0; d < 2; d++) {
        let propagated = 0, contributions = 0;
        for (let c = 0; c < 4; c++) {
          propagated += Math.abs(WO[c * 2 + d]) * headBudgets[c];
          contributions += Math.max(Math.abs(C[(b * 3 + i) * 4 + c] * WO[c * 2 + d]), Math.abs(baselineC[(b * 3 + i) * 4 + c] * WO[c * 2 + d]));
        }
        expect(Math.abs(Y[(b * 3 + i) * 2 + d] - baselineY[(b * 3 + i) * 2 + d])).toBeLessThanOrEqual(propagated + ROUND * Math.max(1, contributions));
      }
    }
    await joined(lab);
  }
});

test('IV29 H1 equivalence stops at OHeads until the active WO is explicitly identity — UNRUN', async ({ page }) => {
  const lab = await singleHeadReference(page, slug, 'IV-29'); await attention(lab);
});

test('IV29 native final-coordinate key, shrinking dimensions, T1 and whole-result mask failure — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-29', slug), defaults = await state(lab);
  for (const key of ['B', 'Dk', 'Dv']) await nativeEnd(control(lab, key), '2');
  for (const [label, value] of [['Batch to inspect', '1'], ['Head to inspect', '1'], ['Token / query to inspect', '2'], ['Within-head value feature to inspect', '1'], ['Final output coordinate to inspect', '1']]) await nativeEnd(view(lab).getByRole('combobox', { name: label, exact: true }), value);
  await edit(lab, { B: 1, H: 1, T: 1, Dv: 1 });
  for (const label of ['Batch to inspect', 'Head to inspect', 'Token / query to inspect', 'Within-head value feature to inspect']) await expect(view(lab).getByRole('combobox', { name: label, exact: true })).toHaveValue('0');
  await expect(view(lab).getByRole('combobox', { name: 'Final output coordinate to inspect', exact: true })).toHaveValue('1');
  expect(await tensorValues(lab, 'probabilities')).toEqual([1]); expect(await tensorValues(lab, 'C')).toEqual([1]); expect(await tensorValues(lab, 'Y')).toEqual([1, 1]);
  await joined(lab); await inventory(lab, 29);
  const active = await records(lab); expect(active).not.toHaveProperty('c001'); expect(active).not.toHaveProperty('y010'); expect(active).not.toHaveProperty('concat_0_0_1_0_value');
  await edit(lab, { wo111: 5 }); await unavailable(lab, 'finite number from -4 to 4');
  await reset(lab, defaults);
  await edit(lab, { mode: 3, valid0: 0 }); await unavailable(lab);
  await reset(lab, defaults); await joined(lab);
});

test('IV29 all 54 controls restart saved calculations and corrective answers — UNRUN', async ({ page }) => {
  await editLifecycle(await openLab(page, 'IV-29', slug), 54, answers[0]);
});

test('IV29 concatenation/output tables have separate labels, focus and mobile scrolling — UNRUN', async ({ page }) => {
  await mobileTables(page, await openLab(page, 'IV-29', slug));
});
