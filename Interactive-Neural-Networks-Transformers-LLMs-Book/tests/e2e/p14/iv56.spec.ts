// SOURCE ONLY — imports, numerical producers, assertions, browser and accessibility behavior UNRUN.
import { test, expect, type Locator } from '@playwright/test';
import { openLab } from '../p01/support';
import bookII from '../../../src/curriculum/book-ii.json' with { type: 'json' };
import { chapterHref, externalHref } from '../../../src/curriculum/paths.mjs';
import { DEFAULT_IV56, deriveIV56 } from '../../../src/parts/p14/model/iv56';
import { exercisesIV56, iv56Controls } from '../../../src/parts/p14/IV56Lab';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';
const slug = 'low-rank-adaptation-lora', show = (x: number) => Object.is(x, -0) ? '-0' : String(x);
const result = (patch: TextState = {}): DefinedTextResult => { const r = deriveIV56({ ...DEFAULT_IV56, ...patch }); if (r.status !== 'defined') throw Error(r.reason); return r; };
const values = (r: DefinedTextResult, id: string) => r.tensors.find(t => t.id === id)!.values as number[];
const field = (lab: Locator, key: string) => lab.locator(`[name="${key}"]`), questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
async function edit(lab: Locator, patch: TextState) { for (const [key, value] of Object.entries(patch)) { const control = iv56Controls.find(c => c.key === key)!; if (control.choices) await field(lab, key).selectOption(String(value)); else await field(lab, key).fill(Object.is(value, -0) ? '-0' : String(value)); } }
async function open(details: Locator) { if (await details.getAttribute('open') === null) { await details.locator(':scope > summary').focus(); await details.locator(':scope > summary').press('Enter'); } }
async function reveal(node: Locator): Promise<void> {
  const parent = node.locator('xpath=ancestor::details[1]');
  if (await parent.count()) { await reveal(parent); await open(parent); } // PRE operations have more than one enclosing disclosure.
}
async function operations(lab: Locator, r: DefinedTextResult, ids: string[]) {
  for (const id of ids) { const node = lab.locator(`[data-lora-step="${id}"]`).first(), saved = r.steps.find(s => s.id === id)!; await reveal(node); await expect(node).toBeVisible(); await expect(node.locator('.equation')).toBeVisible();
    await expect(node.locator('h4')).toHaveText(`${id}: ${saved.label}`); await expect(node.locator('.equation')).toHaveText(saved.equation); await expect(node.locator(':scope > p').nth(1)).toHaveText(saved.explanation);
    for (const [i, side] of (['inputs', 'outputs'] as const).entries()) { const dl = node.locator('dl').nth(i); await expect(dl).toBeVisible(); await expect(dl.locator('dt')).toHaveText(Object.keys(saved[side])); await expect(dl.locator('dd')).toHaveText(Object.values(saved[side]).map(show)); }
  }
}
async function stages(lab: Locator, r: DefinedTextResult) { await expect(lab.locator('[data-lora-stage]')).toHaveCount(r.outputs.stageCount); for (const key of ['pre', 'adapt']) { const metrics = values(r, `${key}_StageMetrics`), weights = values(r, `${key}_StageWeights`); for (let s = 0; s < metrics.length / 2; s++) await expect(lab.locator(`[data-lora-stage="${key}-${s}"] td`)).toHaveText([...weights.slice(4 * s, 4 * s + 4), ...metrics.slice(2 * s, 2 * s + 2)].map(show)); } }
async function graded(lab: Locator, r: DefinedTextResult) { const items = exercisesIV56(r); expect(items.map(q => q.answer)).toEqual([1, 0, 1, 1, 0]); await expect(questions(lab)).toHaveCount(5); for (const [i, q] of items.entries()) { const node = questions(lab).nth(i); await expect(node.locator('legend')).toHaveText(`${i + 1}. ${q.prompt}`); await expect(node.locator('label')).toHaveText(q.options); for (const wrong of [0, 1, 2].filter(n => n !== q.answer)) { await node.getByRole('radio').nth(wrong).check(); await expect(node.getByRole('status')).toHaveText(`Try again. ${q.explanation}`); } await node.getByRole('radio').nth(q.answer).check(); await expect(node.getByRole('status')).toHaveText(`Correct. ${q.explanation}`); } }
// Fourteen literal future scenarios. UI/producer agreement is separate from independent mathematical acceptance.
test('IV56 default five raw inputs, four inspection selectors and actual complete trajectories — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug), r = result(); await expect(lab.locator('textarea')).toHaveCount(0); await expect(lab.locator('select[name]')).toHaveCount(4); await expect(lab.locator('input[type=number][name]')).toHaveCount(1); await expect(lab.locator('.lora-inspection select')).toHaveCount(4);
  expect(await lab.locator('input[type=number][name],select[name]').evaluateAll(nodes => nodes.map(n => n.getAttribute('name')))).toEqual(Object.keys(DEFAULT_IV56));
  for (const c of iv56Controls) { await expect(field(lab, c.key)).toHaveAccessibleName(c.label); await expect(field(lab, c.key)).toHaveValue(String(DEFAULT_IV56[c.key as keyof typeof DEFAULT_IV56])); }
  await stages(lab, r); for (const [key, value] of Object.entries({ frames: 163, tensorCount: 92, adapterTrainableParameters: 4, fullFineTuneParameters: 4, frozenBaseParameters: 4 })) await expect(lab.locator(`[data-lora-summary="${key}"]`)).toHaveText(String(value));
  await expect(lab.locator('[data-lora-product]')).toHaveCount(4); await expect(lab.locator('[data-lora-factor]')).toHaveCount(4); await operations(lab, r, ['adapt_stage_0_materialize_0', 'adapt_stage_0_readout_forward_0', 'adapt_stage_0_gradientA_0', 'adapt_stage_0_gradientB_0']);
});
test('IV56 rank2 changes actual factor shapes, contractions, counts and effective first update — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await edit(lab, { rank: 2, alpha: 2 }); const r = result({ rank: 2, alpha: 2 }); await stages(lab, r);
  await expect(lab.locator('[data-lora-case]')).toContainText('A:[2,2], B:[2,2]'); await expect(lab.locator('[data-lora-product]')).toHaveCount(8); await expect(lab.locator('[data-lora-factor]')).toHaveCount(8); await expect(lab.locator('#IV-56-coordinate option')).toHaveCount(4);
  await expect(lab.locator('[data-lora-summary="adapterTrainableParameters"]')).toHaveText('8'); await expect(lab.locator('[data-lora-summary="fullFineTuneParameters"]')).toHaveText('4');
  await lab.locator('#IV-56-factor').selectOption('1'); await lab.locator('#IV-56-coordinate').selectOption('3'); await operations(lab, r, ['adapt_stage_0_gradientB_3', 'adapt_update_1_B_3', 'adapt_update_1_commit']);
  await lab.locator('#IV-56-stage').selectOption('1'); const prefix = 'adapt_stage_1';
  for (let c = 0; c < 4; c++) {
    const saved = r.steps.find(step => step.id === `${prefix}_materialize_${c}`)!;
    for (let k = 0; k < 2; k++) await expect(lab.locator(`[data-lora-product="${c}-${k}"] td`)).toHaveText([saved.inputs[`b${k}`], saved.inputs[`a${k}`], ...values(r, `${prefix}_ProductRows`).slice((2 * c + k) * 3, (2 * c + k) * 3 + 3)].map(show));
    await expect(lab.locator(`[data-lora-materialize="${c}"] td`)).toHaveText([saved.inputs.base, saved.outputs.product, saved.inputs.scale, saved.outputs.delta, saved.outputs.weight].map(show));
  }
  const contraction = r.steps.find(step => step.id === `${prefix}_gradientB_3`)!;
  for (let term = 0; term < 2; term++) await expect(lab.locator(`[data-lora-contraction="${term}"] td`)).toHaveText([contraction.inputs[`g${term}`], contraction.inputs[`a${term}`], ...values(r, `${prefix}_GradientRowsB`).slice((6 + term) * 3, (6 + term) * 3 + 3)].map(show));
  await expect(lab.locator('[data-lora-contraction-result]')).toHaveText(`Completed contraction=${show(contraction.outputs.contraction)}; multiply AFTER both terms by c=${show(contraction.inputs.scale)} to get B[1,1] gradient=${show(contraction.outputs.gradient)}.`);
  await graded(lab, r);
});
test('IV56 rank2 scale comparison uses two c factors and actual materialized words — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await edit(lab, { rank: 2, alpha: 1 }); const half = result({ rank: 2, alpha: 1 }); await stages(lab, half); await expect(lab.locator('[data-lora-summary="scale"]')).toHaveText('0.5');
  await lab.locator('#IV-56-stage').selectOption('1'); await expect(lab.locator('[data-lora-materialize="1"] td').last()).toHaveText(show(5 / 256)); await operations(lab, half, ['adapt_stage_1_materialize_1']);
  await edit(lab, { alpha: 2 }); const full = result({ rank: 2, alpha: 2 }); await stages(lab, full); await expect(lab.locator('[data-lora-materialize="1"] td').last()).toHaveText(show(5 / 64)); await expect(lab.locator('[data-lora-scale-limit]')).toContainText('one quarter'); await graded(lab, full);
});
test('IV56 actual PRE states and transitions expose nested saved sample and gradient operations — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug), r = result(); await lab.locator('#IV-56-sample').selectOption('7');
  await operations(lab, r, ['pre_initial', 'pre_stage_0_forward_7', 'pre_stage_0_loss_7', 'pre_stage_2_gradient_3', 'pre_stage_2_stats', 'pre_update_1_coordinate_0', 'pre_update_2_commit']);
  await expect(lab.locator('[data-lora-base]')).toHaveCount(4); for (let c = 0; c < 4; c++) await expect(lab.locator(`[data-lora-base="${c}"] td`).nth(2)).toHaveText(show(values(r, 'FrozenBase')[c]));
  await expect(lab.locator('[data-lora-sample="pre_stage_2-7"] td')).toHaveText([...values(r, 'Data').slice(49, 56), ...values(r, 'pre_stage_2_Predictions').slice(14, 16), values(r, 'pre_stage_2_Loss')[71]].map(show));
});
test('IV56 both-zero branch performs every requested stage while the readout gradient stays nonzero — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await edit(lab, { rank: 2, alpha: 2, initialization: 1, updates: 3, eta: 2 }); const r = result({ rank: 2, alpha: 2, initialization: 1, updates: 3, eta: 2 }); await stages(lab, r);
  await expect(lab.locator('[data-lora-zero-policy]')).toContainText('Both-zero factors actually stall'); await expect(lab.locator('[data-lora-summary="factorCoordinateUpdates"]')).toHaveText('24');
  for (const name of ['A', 'B']) for (let c = 0; c < 4; c++) await expect(lab.locator(`[data-lora-factor="${name}-${c}"] td`)).toHaveText(['0', '0']);
  await lab.locator('#IV-56-stage').selectOption('3'); await expect(lab.locator('[data-lora-no-update]')).toBeVisible(); await graded(lab, r); await expect(questions(lab).nth(3).getByRole('status')).toContainText('G_A and G_B remain zero although G_W=');
});
test('IV56 U0 retains real PRE2 and one complete adapter diagnostic without an adapter proposal — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await edit(lab, { updates: 0 }); const r = result({ updates: 0 }); await stages(lab, r);
  await expect(lab.locator('[data-lora-no-update]')).toBeVisible(); await expect(lab.locator('[data-lora-update]')).toHaveCount(0);
  for (const [key, count] of Object.entries({ preOptimizerBatches: 2, adapterOptimizerBatches: 0, stageCount: 4, forwardSampleEvaluations: 32 })) await expect(lab.locator(`[data-lora-summary="${key}"]`)).toHaveText(String(count));
  await operations(lab, r, ['adapt_initial', 'adapt_stage_0_stats']); await graded(lab, r);
});
test('IV56 signed-zero eta preserves work and visible negative-zero products in trace and tensors — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await edit(lab, { updates: 3, eta: 0 }); await stages(lab, result({ updates: 3, eta: 0 }));
  await edit(lab, { eta: -0 }); const r = result({ updates: 3, eta: -0 }); await stages(lab, r); await lab.locator('#IV-56-coordinate').selectOption('1');
  await expect(lab.locator('[data-lora-summary="eta"]')).toHaveText('-0'); await expect(lab.locator('[data-lora-summary="factorCoordinateUpdates"]')).toHaveText('12'); await expect(lab.locator('[data-lora-update="A-1"] td').nth(2)).toHaveText('-0');
  await operations(lab, r, ['adapt_update_1_A_1']); await open(lab.locator('.trace-start')); await expect(lab.locator('.trace-start dt').filter({ hasText: /^eta$/ }).locator('..').locator('dd')).toHaveText('-0');
  await expect(lab.locator('.trace .operation-flow dl').first().locator('dd').last()).toHaveText('-0'); await open(lab.locator('.tensor-inspector'));
  const tensor = lab.locator('.tensor-inspector .tensor > h3').filter({ hasText: /^adapt_update_1_UpdateA$/ }).locator('..'); await expect(tensor.locator('tbody tr').nth(7).locator('td')).toHaveText('-0'); await graded(lab, r);
});
test('IV56 smallest positive eta need not move a represented factor or guarantee improvement — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await edit(lab, { eta: Number.MIN_VALUE, updates: 3 }); const r = result({ eta: Number.MIN_VALUE, updates: 3 }); await stages(lab, r); await expect(field(lab, 'eta')).toHaveValue('5e-324');
  await graded(lab, r); await expect(questions(lab).nth(3).getByRole('status')).toContainText('counts alone imply no strict improvement');
});
test('IV56 A receives a real later gradient and second proposals use the same old pair — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await edit(lab, { updates: 2 }); const r = result({ updates: 2 }); await lab.locator('#IV-56-stage').selectOption('1');
  await expect(lab.locator('[data-lora-factor="A-0"] td')).toHaveText(['1', show(-535669875 / 17179869184)]); await operations(lab, r, ['adapt_stage_1_gradientA_0', 'adapt_update_2_A_0', 'adapt_update_2_B_0', 'adapt_update_2_commit']);
  await lab.locator('#IV-56-stage').selectOption('2'); await expect(lab.locator('[data-lora-no-update]')).toBeVisible(); await expect(lab.locator('[data-lora-update]')).toHaveCount(0); await stages(lab, r);
});
test('IV56 reducing rank and update count bounds remembered local indices before lookup — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await edit(lab, { rank: 2, updates: 3 }); await lab.locator('#IV-56-stage').selectOption('3'); await lab.locator('#IV-56-factor').selectOption('1'); await lab.locator('#IV-56-coordinate').selectOption('3');
  await edit(lab, { rank: 1, updates: 0 }); await expect(lab.locator('#IV-56-stage')).toHaveValue('0'); await expect(lab.locator('#IV-56-coordinate')).toHaveValue('1'); await expect(lab.locator('[data-lora-no-update]')).toBeVisible();
  await edit(lab, { rank: 2, updates: 3 }); await expect(lab.locator('#IV-56-stage')).toHaveValue('3'); await expect(lab.locator('#IV-56-coordinate')).toHaveValue('3'); await expect(lab.locator('[data-lora-inspection]')).toContainText('B[1,1]');
});
test('IV56 invalid and empty eta remove unavailable projections and questions before recovery — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await field(lab, 'eta').fill('2.1'); await expect(lab.getByRole('alert')).toBeVisible(); await expect(lab.locator('.lora-view')).toHaveCount(0); await expect(questions(lab)).toHaveCount(0);
  await field(lab, 'eta').fill(''); await expect(lab.getByRole('alert')).toBeVisible(); await field(lab, 'eta').fill('0.5'); await expect(lab.getByRole('alert')).toHaveCount(0); await stages(lab, result());
});
test('IV56 all five corrective questions preserve inspection answers and clear on trace, raw edit and reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-56', slug); await graded(lab, result()); for (const [id, value] of Object.entries({ stage: '1', sample: '7', factor: '1', coordinate: '1' })) await lab.locator(`#IV-56-${id}`).selectOption(value);
  await expect(questions(lab).locator('input:checked')).toHaveCount(5); await lab.locator('#IV-56-trace').selectOption('1'); await expect(questions(lab).locator('input:checked')).toHaveCount(0); await graded(lab, result());
  await edit(lab, { initialization: 1 }); await expect(questions(lab).locator('input:checked')).toHaveCount(0); await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await expect(field(lab, 'initialization')).toHaveValue('0'); await expect(lab.locator('#IV-56-trace')).toHaveValue('0'); await stages(lab, result());
});
test('IV56 narrow reduced-motion interface keeps named keyboard-scroll evidence and prose — UNRUN', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' }); const lab = await openLab(page, 'IV-56', slug);
  for (const c of iv56Controls) await expect(field(lab, c.key)).toHaveAccessibleName(c.label); for (const id of ['stage', 'sample', 'factor', 'coordinate']) { const control = lab.locator(`#IV-56-${id}`); await control.focus(); await expect(control).toBeFocused(); }
  const region = lab.getByRole('region', { name: 'adapt_stage_0: every BA product and ordered partial sum', exact: true }); await region.focus(); await expect(region).toBeFocused(); await operations(lab, result(), ['pre_stage_2_gradient_3']);
  for (const label of ['LoRA symbols, meanings and row by column shapes', 'All eight inputs, fixed features, PRE targets and ADAPT targets', 'Default first factor gradients, learning-rate products and simultaneous proposals', 'All eight exact predictions, errors and sample losses after the default first adapter step', 'Exact trainable coordinate counts and separately retained base storage']) { const prose = page.getByRole('region', { name: label, exact: true }); await prose.focus(); await expect(prose).toBeFocused(); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
test('IV56 four complete actual Python sources in dependency order and exact prerequisite routes — UNRUN', async ({ page }) => {
  await openLab(page, 'IV-56', slug); const panels = page.locator('.python-source'); await expect(panels).toHaveCount(4);
  for (const [i, marker] of ['mechanics_experiment', 'derive_iv55', 'evaluate_lora_mechanics', 'derive_iv56'].entries()) { const panel = panels.nth(i); await expect(panel).toBeVisible(); await open(panel); await expect(panel.locator('code')).toBeVisible(); await expect(panel.locator('code')).toContainText(marker); }
  const ownBase = new URL('../../', page.url()).pathname; await expect(page.getByRole('link').filter({ hasText: 'IV-55' }).first()).toHaveAttribute('href', chapterHref('pretraining-fine-tuning-and-transfer', ownBase));
  await expect(page.getByRole('link').filter({ hasText: 'II.10' }).first()).toHaveAttribute('href', externalHref(process.env.PUBLIC_BOOK_II_BASE || bookII.defaultBase, bookII.chapters['II.10'].slug));
});
