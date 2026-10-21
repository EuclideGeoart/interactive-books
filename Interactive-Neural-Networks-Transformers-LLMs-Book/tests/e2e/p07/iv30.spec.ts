import { test, expect, type Locator } from '@playwright/test';
import { allFiveExercises, clearedGrades, control, controlsAndTables, edit, frame, inspector, inventory, matrix, openLab, operations, questions, records, reset, selectView, state, tensorValues, trace, unavailable } from './a_support';

const slug = 'residual-connections-and-gradient-paths';
const answers = [0, 2, 1, 1, 0];
const reasoning = [/fixed upstream derivative dL\/dY of a linear probe/, /sameShapeAdd rejects this with SHAPE_MISMATCH/, /sameShapeAdd output at \[0,0,0\]/, /F=XW\+b has no residual switch/, /the two paths cancel/];
test.setTimeout(180_000);

async function savedResidual(lab: Locator) {
  const o = await records(lab), { B, T } = o;
  await inventory(lab, 30);
  const tensors: Record<string, number[]> = {};
  for (const id of ['F', 'Skip', 'Y', 'dXBranch', 'dXSkip', 'dX']) tensors[id] = await tensorValues(lab, id);
  for (let b = 0; b < B; b++) {
    await selectView(lab, b);
    for (const id of ['X', 'F', 'Skip', 'Y', 'dXBranch', 'dXSkip', 'dX']) await matrix(lab, id, `batch ${b}`, b * T * 2, T, 2, 0);
    await matrix(lab, 'g', `batch ${b}; upstream derivative`, b * T * 2, T, 2, 0);
    const branch: [string, string][] = [], residual: [string, string][] = [], backward: [string, string][] = [];
    for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const at = (b * T + t) * 2 + d;
      expect(tensors.Y[at]).toBe(o[`y${b}${t}${d}`]);
      expect(o[`y${b}${t}${d}`]).toBe(o[`residual_${b}_${t}_${d}_value`]);
      expect(tensors.dX[at]).toBe(o[`dx${b}${t}${d}`]);
      expect(tensors.F[at]).toBe(o[`branch_${b}_${t}_${d}_branch`]);
      expect(tensors.Skip[at]).toBe(o[`residual_${b}_${t}_${d}_skip`]);
      expect(tensors.dXBranch[at]).toBe(o[`backward_${b}_${t}_${d}_branchGradient`]);
      expect(tensors.dXSkip[at]).toBe(o[`backward_${b}_${t}_${d}_skipGradient`]);
      expect(o[`dx${b}${t}${d}`]).toBe(o[`backward_${b}_${t}_${d}_gradient`]);
      branch.push([`branch_${b}_${t}_${d}`, `F[${b},${t},${d}]: two products and a bias`]);
      residual.push([`residual_${b}_${t}_${d}`, `Y[${b},${t},${d}]: add equal named shapes`]);
      backward.push([`backward_${b}_${t}_${d}`, `dX[${b},${t},${d}]: combine branch and identity VJPs`]);
    }
    await operations(lab, `branch products and bias additions, batch ${b}`, branch);
    await operations(lab, `residual additions, batch ${b}`, residual);
    await operations(lab, `input VJP products and additions, batch ${b}`, backward);
  }
  await matrix(lab, 'W', 'shared row weights'); await matrix(lab, 'b', 'shared bias', 0, 1, 2);
  await matrix(lab, 'dW', 'shared gradient'); await matrix(lab, 'db', 'shared gradient', 0, 1, 2);
  const probe: [string, string][] = [], weights: [string, string][] = [], bias: [string, string][] = [];
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++)
    probe.push([`probe_${b}_${t}_${d}`, `L: accumulate g[${b},${t},${d}] times Y`]);
  for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) for (let b = 0; b < B; b++) for (let t = 0; t < T; t++)
    weights.push([`weight_grad_${b}_${t}_${d}_${e}`, `dW[${d},${e}]: add batch ${b}, token ${t}`]);
  for (let e = 0; e < 2; e++) for (let b = 0; b < B; b++) for (let t = 0; t < T; t++)
    bias.push([`bias_grad_${b}_${t}_${e}`, `db[${e}]: add batch ${b}, token ${t}`]);
  await operations(lab, 'linear probe products and running sums', probe);
  await operations(lab, 'shared weight gradient products and running sums', weights);
  await operations(lab, 'shared bias gradient running sums', bias);
  expect(o.L).toBe(o[`probe_${B - 1}_${T - 1}_1_running`]);
  for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) expect(o[`gw${d}${e}`]).toBe(o[`weight_grad_${B - 1}_${T - 1}_${d}_${e}_running`]);
  for (let e = 0; e < 2; e++) expect(o[`gb${e}`]).toBe(o[`bias_grad_${B - 1}_${T - 1}_${e}_running`]);
  expect(await tensorValues(lab, 'dW')).toEqual([o.gw00, o.gw01, o.gw10, o.gw11]);
  expect(await tensorValues(lab, 'db')).toEqual([o.gb0, o.gb1]);
}

test('IV30 defaults and edited nonsymmetric dyadic branch/probe/VJPs/shared sums match saved tables — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-30', slug);
  expect(await tensorValues(lab, 'F')).toEqual([.5, 0, 0, -.5, .5, -.5]);
  expect(await tensorValues(lab, 'Y')).toEqual([1.5, 0, 0, .5, 1.5, .5]);
  expect(await tensorValues(lab, 'dXBranch')).toEqual([.5, -1, .5, -1, .5, -1]);
  expect(await tensorValues(lab, 'dXSkip')).toEqual([1, 2, 1, 2, 1, 2]);
  expect(await tensorValues(lab, 'dX')).toEqual([1.5, 1, 1.5, 1, 1.5, 1]);
  expect(await tensorValues(lab, 'dW')).toEqual([2, 4, 2, 4]); expect(await tensorValues(lab, 'db')).toEqual([3, 6]);
  expect((await records(lab)).L).toBe(5);
  await savedResidual(lab);
  await edit(lab, { B: 2, T: 2, x000: 2, x001: -1, x010: -1, x011: 3, x100: -2, x101: 1, x110: 3, x111: -.5,
    w00: .5, w01: -1, w10: 1, w11: .25, b0: .25, b1: -.5,
    g000: 1, g001: -2, g010: -.5, g011: 1, g100: 2, g101: .5, g110: -1, g111: 3 });
  // Literal hand arithmetic; no production import or independent browser oracle.
  expect(await tensorValues(lab, 'F')).toEqual([.25, -2.75, 2.75, 1.25, .25, 1.75, 1.25, -3.625]);
  expect(await tensorValues(lab, 'Y')).toEqual([2.25, -3.75, 1.75, 4.25, -1.75, 2.75, 4.25, -4.125]);
  expect(await tensorValues(lab, 'dXBranch')).toEqual([2.5, .5, -1.25, -.25, .5, 2.125, -3.5, -.25]);
  expect(await tensorValues(lab, 'dX')).toEqual([3.5, -1.5, -1.75, .75, 2.5, 2.625, -4.5, 2.75]);
  expect(await tensorValues(lab, 'dW')).toEqual([-4.5, 3, 0, 4]); expect(await tensorValues(lab, 'db')).toEqual([1.5, 2.5]);
  expect((await records(lab)).L).toBe(-5.625);
  await savedResidual(lab);
  const fixed: Record<string, number[]> = {};
  for (const id of ['F', 'dW', 'db']) fixed[id] = await tensorValues(lab, id);
  await edit(lab, { residual: 0 });
  for (const id of Object.keys(fixed)) expect(await tensorValues(lab, id)).toEqual(fixed[id]);
  expect(await tensorValues(lab, 'Y')).toEqual(fixed.F);
  expect(await tensorValues(lab, 'dX')).toEqual(await tensorValues(lab, 'dXBranch'));
  expect(await tensorValues(lab, 'dXSkip')).toEqual(Array(8).fill(0));
  expect((await records(lab)).L).not.toBe(-5.625);
});

test('IV30 token/batch isolation, fixed upstream edit, cancellation and reinforcement — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-30', slug); await edit(lab, { B: 2 });
  const Y = await tensorValues(lab, 'Y'), dx = await tensorValues(lab, 'dX'), dw = await tensorValues(lab, 'dW'), db = await tensorValues(lab, 'db');
  await edit(lab, { x100: 3 });
  const changedY = await tensorValues(lab, 'Y');
  expect(changedY.slice(0, 6)).toEqual(Y.slice(0, 6)); expect(changedY.slice(8)).toEqual(Y.slice(8));
  expect(changedY.slice(6, 8)).toEqual([4.5, .5]);
  expect(await tensorValues(lab, 'dX')).toEqual(dx); expect(await tensorValues(lab, 'db')).toEqual(db);
  expect(await tensorValues(lab, 'dW')).toEqual([dw[0] + 2, dw[1] + 4, dw[2], dw[3]]);
  await edit(lab, { g111: 3 });
  expect(await tensorValues(lab, 'Y')).toEqual(changedY);
  const changedDX = await tensorValues(lab, 'dX');
  expect(changedDX.slice(0, 8)).toEqual(dx.slice(0, 8)); expect(changedDX.slice(10)).toEqual(dx.slice(10));
  expect(changedDX.slice(8, 10)).toEqual([1.5, 1.5]);
  expect(await tensorValues(lab, 'db')).toEqual([db[0], db[1] + 1]);
  expect(await tensorValues(lab, 'dW')).toEqual([dw[0] + 2, dw[1] + 3, dw[2], dw[3]]);
  await edit(lab, { w00: -1, w01: 0, w10: 0, w11: -1, b0: 0, b1: 0, residual: 1 });
  expect(await tensorValues(lab, 'Y')).toEqual(Array(12).fill(0));
  expect(await tensorValues(lab, 'dX')).toEqual(Array(12).fill(0)); expect((await records(lab)).L).toBe(0);
  await selectView(lab, 1, 1, 1);
  await trace(lab, 'dX[1,1,1]: combine branch and identity VJPs');
  expect(await frame(lab, 'Outputs')).toEqual({ product0: 0, product1: -3, branchGradient: -3, skipGradient: 3, gradient: 0 });
  await edit(lab, { w00: 1, w11: 1 });
  expect(await tensorValues(lab, 'dX')).toEqual([2, 4, 2, 4, 2, 4, 2, 4, 2, 6, 2, 4]);
});

test('IV30 all five corrective answers, named live edit, selector independence and reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-30', slug), defaults = await state(lab);
  await allFiveExercises(lab, answers, reasoning);
  await selectView(lab, 0, 2, 1);
  await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('saved residual_0_0_0 has x=1');
  await expect(questions(lab).nth(2).locator('label').nth(1)).toHaveText('1.5');
  await edit(lab, { x000: 2 }); await clearedGrades(lab);
  await expect(questions(lab).nth(2).locator('label').nth(1)).toHaveText('3');
  await allFiveExercises(lab, answers, reasoning);
  await reset(lab, defaults);
  await expect(questions(lab).nth(2).locator('label').nth(1)).toHaveText('1.5');
});

test('IV30 inactive X/g are validated even in closed groups; valid edits retain numeric results — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-30', slug), defaults = await state(lab);
  const before = await records(lab), tensors = await (await inspector(lab)).locator('.tensor').allTextContents();
  await edit(lab, { x121: -3, g121: -2 });
  expect(await records(lab)).toEqual(before);
  expect(await (await inspector(lab)).locator('.tensor').allTextContents()).toEqual(tensors);
  // Setup intentionally retains all stored fields, including the changed inactive ones.
  expect(await frame(lab, 'Inputs')).toMatchObject({ x121: -3, g121: -2 });
  for (const key of ['x121', 'g121']) {
    await reset(lab, defaults); await edit(lab, { [key]: 5 });
    const group = control(lab, key).locator('xpath=ancestor::details[@class="control-group"]');
    await group.locator(':scope > summary').click(); await expect(control(lab, key)).toBeHidden();
    await unavailable(lab, 'finite number from -4 to 4');
  }
  await reset(lab, defaults);
});

test('IV30 grouped editing, native view keys/clamping and separately labelled focusable scroll tables — UNRUN', async ({ page }) => {
  await controlsAndTables(page, await openLab(page, 'IV-30', slug), 30, answers[0], ['Input token rows X', 'Branch weights W', 'Branch bias b', 'Upstream derivative g']);
});
