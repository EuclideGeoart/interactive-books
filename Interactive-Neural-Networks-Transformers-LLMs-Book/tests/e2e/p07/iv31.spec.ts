import { test, expect, type Locator } from '@playwright/test';
import { allFiveExercises, clearedGrades, control, controlsAndTables, edit, frame, inspector, inventory, matrix, normClose, openLab, operations, questions, records, reset, selectView, state, tensorValues, unavailable } from './a_support';

const slug = 'layer-normalization-and-rms-normalization';
const answers = [1, 2, 0, 2, 1];
const reasoning = [/two features of one token at a time/, /Population variance is \(1\+1\)\/2=1/, /actual saved centered source divided by its denominator/, /standard scale-only form with no beta/, /RMS does not center/];
test.setTimeout(180_000);

async function savedNorm(lab: Locator) {
  const o = await records(lab), { B, T } = o;
  await inventory(lab, 31);
  await matrix(lab, 'gamma', 'shared feature scales', 0, 1, 2);
  await matrix(lab, 'beta', 'LN-only shared offsets', 0, 1, 2);
  const LN = await tensorValues(lab, 'LN'), RMS = await tensorValues(lab, 'RMS');
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
    await selectView(lab, b, t, 1);
    for (const id of ['X', 'centered', 'LNNormalized', 'LN', 'RMSNormalized', 'RMS']) await matrix(lab, id, `batch ${b}`, b * T * 2, T, 2, t);
    for (const id of ['mean', 'variance', 'lnDenominator', 'meanSquare', 'rmsDenominator']) await matrix(lab, id, `batch ${b}`, b * T, T, 1, t);
    await operations(lab, `LN statistics for batch ${b}, token ${t}`, [[`ln_${b}_${t}_statistics`, `ln_${b}_${t}: feature-only mean and population variance`]]);
    await operations(lab, `LN feature affines for batch ${b}, token ${t}`, [0, 1].map((d): [string, string] => [`ln_${b}_${t}_feature_${d}`, `ln_${b}_${t}: affine feature ${d}`]));
    await operations(lab, `RMS statistics for batch ${b}, token ${t}`, [[`rms_${b}_${t}_statistics`, `rms_${b}_${t}: feature-only mean square`]]);
    await operations(lab, `RMS feature scales for batch ${b}, token ${t}`, [0, 1].map((d): [string, string] => [`rms_${b}_${t}_feature_${d}`, `rms_${b}_${t}: affine feature ${d}`]));
    expect(await frame(lab, 'Inputs')).not.toHaveProperty('beta');
    for (let d = 0; d < 2; d++) {
      const at = (b * T + t) * 2 + d;
      expect(LN[at]).toBe(o[`ln${b}${t}${d}`]); expect(LN[at]).toBe(o[`ln_${b}_${t}_feature_${d}_value`]);
      expect(RMS[at]).toBe(o[`rms${b}${t}${d}`]); expect(RMS[at]).toBe(o[`rms_${b}_${t}_feature_${d}_value`]);
    }
    expect(o[`mu${b}${t}`]).toBe(o[`ln_${b}_${t}_statistics_mean`]);
    expect(o[`var${b}${t}`]).toBe(o[`ln_${b}_${t}_statistics_variance`]);
    expect(o[`ms${b}${t}`]).toBe(o[`rms_${b}_${t}_statistics_meanSquare`]);
  }
}

test('IV31 both saved feature statistics, denominators and edited affines match actual tables — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-31', slug);
  expect(await tensorValues(lab, 'mean')).toEqual([2, 2, 0]);
  expect(await tensorValues(lab, 'centered')).toEqual([1, -1, 0, 0, -1, 1]);
  expect(await tensorValues(lab, 'variance')).toEqual([1, 0, 1]);
  expect(await tensorValues(lab, 'meanSquare')).toEqual([5, 4, 1]);
  expect(await tensorValues(lab, 'LN')).toEqual([.5, -.5, 0, 0, -.5, .5]);
  const lnDen = [2, Math.sqrt(3), 2], rmsDen = [Math.sqrt(8), Math.sqrt(7), 2];
  (await tensorValues(lab, 'lnDenominator')).forEach((value, n) => normClose(value, lnDen[n]));
  (await tensorValues(lab, 'rmsDenominator')).forEach((value, n) => normClose(value, rmsDen[n]));
  const defaultRMS = [3 / Math.sqrt(8), 1 / Math.sqrt(8), 2 / Math.sqrt(7), 2 / Math.sqrt(7), -.5, .5];
  (await tensorValues(lab, 'RMS')).forEach((value, n) => normClose(value, defaultRMS[n]));
  expect(await records(lab)).toMatchObject({ ln_0_0_statistics_sum: 4, ln_0_0_statistics_square0: 1, ln_0_0_statistics_square1: 1,
    ln_0_0_statistics_squareSum: 2, ln_0_0_statistics_variancePlusEpsilon: 4,
    rms_0_0_statistics_square0: 9, rms_0_0_statistics_square1: 1, rms_0_0_statistics_squareSum: 10, rms_0_0_statistics_meanSquarePlusEpsilon: 8 });
  await savedNorm(lab);
  await edit(lab, { gamma0: 2, gamma1: -1, beta0: 1, beta1: -1 });
  expect(await tensorValues(lab, 'LN')).toEqual([2, -.5, 1, -1, 0, -1.5]);
  const affineRMS = [6 / Math.sqrt(8), -1 / Math.sqrt(8), 4 / Math.sqrt(7), -2 / Math.sqrt(7), -1, -.5];
  (await tensorValues(lab, 'RMS')).forEach((value, n) => normClose(value, affineRMS[n]));
  await savedNorm(lab);
});

test('IV31 beta-only edits preserve RMS/statistics; token and batch statistics stay separate — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-31', slug); await edit(lab, { B: 2 });
  const LN = await tensorValues(lab, 'LN'), unchanged: Record<string, number[]> = {};
  for (const id of ['X', 'gamma', 'mean', 'variance', 'lnDenominator', 'centered', 'LNNormalized', 'meanSquare', 'rmsDenominator', 'RMSNormalized', 'RMS']) unchanged[id] = await tensorValues(lab, id);
  await edit(lab, { beta0: 1 });
  for (const id of Object.keys(unchanged)) expect(await tensorValues(lab, id)).toEqual(unchanged[id]);
  const offsetLN = await tensorValues(lab, 'LN');
  for (let n = 0; n < LN.length; n++) expect(offsetLN[n]).toBe(LN[n] + (n % 2 === 0 ? 1 : 0));
  const ids = ['mean', 'variance', 'meanSquare', 'lnDenominator', 'rmsDenominator', 'LN', 'RMS'];
  const before: Record<string, number[]> = {};
  for (const id of ids) before[id] = await tensorValues(lab, id);
  await edit(lab, { x100: 3 });
  for (const id of ids) {
    const width = ['LN', 'RMS'].includes(id) ? 2 : 1, values = await tensorValues(lab, id);
    expect(values.slice(0, 3 * width)).toEqual(before[id].slice(0, 3 * width));
    expect(values.slice(4 * width)).toEqual(before[id].slice(4 * width));
    expect(values.slice(3 * width, 4 * width)).not.toEqual(before[id].slice(3 * width, 4 * width));
  }
  expect((await tensorValues(lab, 'mean')).slice(3)).toEqual([1, 0, .5]);
  expect((await tensorValues(lab, 'variance')).slice(3)).toEqual([4, 0, 6.25]);
  expect((await tensorValues(lab, 'meanSquare')).slice(3)).toEqual([5, 0, 6.5]);
  await selectView(lab, 1, 0, 1);
  await operations(lab, 'LN statistics for batch 1, token 0', [['ln_1_0_statistics', 'ln_1_0: feature-only mean and population variance']]);
  expect(await frame(lab, 'Inputs')).toEqual({ x0: 3, x1: -1, epsilon: 3 });
});

test('IV31 constant/zero rows, positive epsilon limits and tiny nonzero relative budget — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-31', slug), defaults = await state(lab);
  await edit(lab, { B: 2 });
  expect((await tensorValues(lab, 'LN')).slice(2, 4)).toEqual([0, 0]);
  (await tensorValues(lab, 'RMS')).slice(2, 4).forEach(value => normClose(value, 2 / Math.sqrt(7)));
  expect((await tensorValues(lab, 'LN')).slice(8, 10)).toEqual([0, 0]);
  expect((await tensorValues(lab, 'RMS')).slice(8, 10)).toEqual([0, 0]);
  await edit(lab, { beta0: 1, beta1: -1, epsilon: 4 });
  expect((await tensorValues(lab, 'LN')).slice(2, 4)).toEqual([1, -1]);
  expect((await tensorValues(lab, 'LN')).slice(8, 10)).toEqual([1, -1]);
  expect((await tensorValues(lab, 'RMS')).slice(8, 10)).toEqual([0, 0]);
  expect((await tensorValues(lab, 'lnDenominator'))[4]).toBe(2);
  expect((await tensorValues(lab, 'rmsDenominator'))[4]).toBe(2);
  await edit(lab, { epsilon: 1e-8, beta0: 0, beta1: 0, x000: 1e-12, x001: -1e-12 });
  const tiny = 1e-12 / Math.sqrt(1e-8 + 1e-24);
  for (const id of ['LN', 'RMS']) {
    const values = await tensorValues(lab, id);
    normClose(values[0], tiny); normClose(values[1], -tiny);
  }
  for (const epsilon of [0, -1, 5]) {
    await edit(lab, { epsilon }); await unavailable(lab, 'finite number from 1e-8 to 4');
    await reset(lab, defaults);
  }
});

test('IV31 all five corrective answers, named live affine edit and reset independent of view — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-31', slug), defaults = await state(lab);
  await allFiveExercises(lab, answers, reasoning);
  await selectView(lab, 0, 2, 1); await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('saved ln_0_0_feature_0 has source=1');
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText('0.5');
  await edit(lab, { gamma0: 2, beta0: 1 }); await clearedGrades(lab);
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText('2');
  await allFiveExercises(lab, answers, reasoning); await reset(lab, defaults);
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText('0.5');
});

test('IV31 inactive raw input edits preserve results, invalid inactive values reject in closed groups — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-31', slug), defaults = await state(lab);
  const before = await records(lab), tensors = await (await inspector(lab)).locator('.tensor').allTextContents();
  await edit(lab, { x121: -3 });
  expect(await records(lab)).toEqual(before);
  expect(await (await inspector(lab)).locator('.tensor').allTextContents()).toEqual(tensors);
  expect((await frame(lab, 'Inputs')).x121).toBe(-3);
  await edit(lab, { x121: 5 });
  await control(lab, 'x121').locator('xpath=ancestor::details[@class="control-group"]').locator(':scope > summary').click();
  await expect(control(lab, 'x121')).toBeHidden(); await unavailable(lab, 'finite number from -4 to 4');
  await reset(lab, defaults);
});

test('IV31 grouped edits, native view keys/clamping and distinct focusable statistics tables — UNRUN', async ({ page }) => {
  await controlsAndTables(page, await openLab(page, 'IV-31', slug), 31, answers[0], ['Input token rows X', 'Feature scales gamma', 'LayerNorm offsets beta']);
});
