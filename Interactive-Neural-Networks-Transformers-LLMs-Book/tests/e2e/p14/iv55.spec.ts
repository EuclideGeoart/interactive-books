// SOURCE ONLY — all imports, numerical computations, assertions and browsers UNRUN.
import { test, expect, type Locator } from '@playwright/test';
import { openLab } from '../p01/support';
import bookII from '../../../src/curriculum/book-ii.json' with { type: 'json' };
import bookIII from '../../../src/curriculum/book-iii.json' with { type: 'json' };
import { chapterHref, externalHref } from '../../../src/curriculum/paths.mjs';
import { DEFAULT_IV55, deriveIV55 } from '../../../src/parts/p14/model/iv55';
import { exercisesIV55, iv55Controls } from '../../../src/parts/p14/IV55Lab';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';
const slug = 'pretraining-fine-tuning-and-transfer';
const show = (x: number) => Object.is(x, -0) ? '-0' : String(x);
const result = (patch: TextState = {}): DefinedTextResult => {
  const r = deriveIV55({ ...DEFAULT_IV55, ...patch });
  if (r.status !== 'defined') throw Error(r.reason);
  return r;
};
const values = (r: DefinedTextResult, id: string) => r.tensors.find(t => t.id === id)!.values as number[];
const field = (lab: Locator, key: string) => lab.locator(`[name="${key}"]`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) {
    const control = iv55Controls.find(c => c.key === key)!;
    if (control.choices) await field(lab, key).selectOption(String(value));
    else await field(lab, key).fill(Object.is(value, -0) ? '-0' : String(value));
  }
}
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    await details.locator(':scope > summary').focus();
    await details.locator(':scope > summary').press('Enter');
  }
}
async function operations(lab: Locator, r: DefinedTextResult, ids: string[]) {
  for (const id of ids) {
    const node = lab.locator(`[data-transfer-step="${id}"]`).first(), saved = r.steps.find(s => s.id === id)!;
    await open(node.locator('xpath=ancestor::details[1]'));
    await expect(node.locator('h4')).toHaveText(`${id}: ${saved.label}`);
    await expect(node.locator('.equation')).toHaveText(saved.equation);
    await expect(node.locator(':scope > p').nth(1)).toHaveText(saved.explanation);
    for (const [i, side] of (['inputs', 'outputs'] as const).entries()) {
      const dl = node.locator('dl').nth(i);
      await expect(dl.locator('dt')).toHaveText(Object.keys(saved[side]));
      await expect(dl.locator('dd')).toHaveText(Object.values(saved[side]).map(show));
    }
  }
}
async function stages(lab: Locator, r: DefinedTextResult) {
  await expect(lab.locator('[data-transfer-stage]')).toHaveCount(r.outputs.stageCount);
  for (const key of ['pre', 'adapt', 'fresh']) {
    const weights = values(r, `${key}_StageWeights`), means = values(r, `${key}_StageMetrics`);
    for (let s = 0; s < means.length / 2; s++) {
      await expect(lab.locator(`[data-transfer-stage="${key}-${s}"] td`)).toHaveText([
        ...weights.slice(4 * s, 4 * s + 4), ...means.slice(2 * s, 2 * s + 2),
      ].map(show));
    }
  }
}
async function graded(lab: Locator, r: DefinedTextResult) {
  const items = exercisesIV55(r);
  expect(items.map(q => q.answer)).toEqual([1, 0, 1, 1, 2]);
  await expect(questions(lab)).toHaveCount(5);
  for (const [i, q] of items.entries()) {
    const node = questions(lab).nth(i);
    await expect(node.locator('legend')).toHaveText(`${i + 1}. ${q.prompt}`);
    await expect(node.locator('label')).toHaveText(q.options);
    for (const wrong of [0, 1, 2].filter(n => n !== q.answer)) {
      await node.getByRole('radio').nth(wrong).check();
      await expect(node.getByRole('status')).toHaveText(`Try again. ${q.explanation}`);
    }
    await node.getByRole('radio').nth(q.answer).check();
    await expect(node.getByRole('status')).toHaveText(`Correct. ${q.explanation}`);
  }
}
// Fourteen literal future scenarios; UI/producer parity is separate from the independent mathematical authority.
test('IV55 default raw controls, three real trajectories and selected sample operands — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug), r = result();
  await expect(lab.locator('textarea')).toHaveCount(0);
  await expect(lab.locator('select[name]')).toHaveCount(3);
  await expect(lab.locator('input[type=number][name]')).toHaveCount(1);
  await expect(lab.locator('.transfer-inspection select')).toHaveCount(4);
  expect(await lab.locator('input[type=number][name],select[name]').evaluateAll(nodes => nodes.map(n => n.getAttribute('name')))).toEqual(Object.keys(DEFAULT_IV55));
  for (const c of iv55Controls) {
    await expect(field(lab, c.key)).toHaveAccessibleName(c.label);
    await expect(field(lab, c.key)).toHaveValue(String(DEFAULT_IV55[c.key as keyof typeof DEFAULT_IV55]));
  }
  await stages(lab, r);
  await expect(lab.locator('#IV-55-cohort')).toHaveValue('1');
  await expect(lab.locator('#IV-55-stage')).toHaveValue('0');
  await expect(lab.locator('[data-transfer-sample]')).toHaveCount(8);
  await expect(lab.locator('[data-transfer-work="frames"]')).toHaveText('228');
  await expect(lab.locator('[data-transfer-work="tensorCount"]')).toHaveText('100');
  await operations(lab, r, ['data_0', 'adapt_stage_0_forward_0', 'adapt_stage_0_loss_0', 'adapt_stage_0_mean_0', 'adapt_stage_0_mean_1']);
});
test('IV55 diagonal freezing computes the nonzero cross derivative and preserves OLD — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug); await edit(lab, { scope: 1 });
  const r = result({ scope: 1 }); await stages(lab, r);
  await lab.locator('#IV-55-coordinate').selectOption('1');
  await expect(lab.locator('[data-transfer-gradient="1"] td')).toHaveText(['0', '0', '-0.15625', '0']);
  await expect(lab.locator('[data-transfer-update="1"] td')).toHaveText(values(r, 'adapt_update_1_Update').slice(7, 14).map(show));
  await operations(lab, r, ['adapt_stage_0_gradient_1', 'adapt_stage_0_mask', 'adapt_update_1_coordinate_1', 'adapt_update_1_commit']);
  await graded(lab, r);
});
test('IV55 P0 labels no pretraining and prepared/fresh trajectories coincide — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug); await edit(lab, { preUpdates: 0, updates: 3 });
  const r = result({ preUpdates: 0, updates: 3 }); await stages(lab, r);
  expect(values(r, 'adapt_StageWeights')).toEqual(values(r, 'fresh_StageWeights'));
  await expect(lab.locator('#IV-55-cohort option:checked')).toContainText('no pretraining steps');
  await expect(lab.locator('[data-transfer-work="pretrainingStages"]')).toHaveText('1');
  await operations(lab, r, ['adapt_initial', 'adapt_stage_0_stats']); await graded(lab, r);
});
test('IV55 U0 evaluates both ADAPT starts with diagnostics and no ADAPT update — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug); await edit(lab, { updates: 0 });
  const r = result({ updates: 0 }); await stages(lab, r);
  await expect(lab.locator('[data-transfer-no-update]')).toBeVisible();
  await expect(lab.locator('[data-transfer-update]')).toHaveCount(0);
  await expect(lab.locator('[data-transfer-work="stageCount"]')).toHaveText('5');
  await expect(lab.locator('[data-transfer-work="optimizerBatches"]')).toHaveText('2');
  await expect(lab.locator('[data-transfer-work="forwardSampleEvaluations"]')).toHaveText('40');
  await operations(lab, r, ['adapt_stage_0_stats']); await lab.locator('#IV-55-cohort').selectOption('2');
  await operations(lab, r, ['fresh_initial']); await graded(lab, r);
});
test('IV55 eta signed zero keeps all requested work and visible negative-zero delta — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug); await edit(lab, { preUpdates: 3, updates: 3, scope: 1, eta: 0 });
  await stages(lab, result({ preUpdates: 3, updates: 3, scope: 1, eta: 0 }));
  for (const [name, count] of Object.entries({ optimizerBatches: 9, stageCount: 12, gradientRowContributions: 48, gradientProducts: 192 }))
    await expect(lab.locator(`[data-transfer-work="${name}"]`)).toHaveText(String(count));
  await edit(lab, { eta: -0 }); const r = result({ preUpdates: 3, updates: 3, scope: 1, eta: -0 });
  await stages(lab, r); await lab.locator('#IV-55-coordinate').selectOption('1');
  await operations(lab, r, ['adapt_update_1_coordinate_1']);
  await expect(lab.locator('[data-transfer-update="1"] td').nth(4)).toHaveText('-0');
  await open(lab.locator('.trace-start'));
  await expect(lab.locator('.trace-start dt').filter({ hasText: /^eta$/ }).locator('..').locator('dd')).toHaveText('-0');
  await expect(lab.locator('.trace .operation-flow dl').first().locator('dd').last()).toHaveText('-0');
  await open(lab.locator('.tensor-inspector'));
  const tensor = lab.locator('.tensor-inspector .tensor > h3').filter({ hasText: /^adapt_update_1_Update$/ }).locator('..');
  await expect(tensor.locator('tbody tr').nth(11).locator('td')).toHaveText('-0'); await graded(lab, r);
});
test('IV55 tiny positive eta can retain weights without certifying improvement — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug); await edit(lab, { eta: Number.MIN_VALUE, updates: 3 });
  const r = result({ eta: Number.MIN_VALUE, updates: 3 }); await stages(lab, r);
  await expect(field(lab, 'eta')).toHaveValue(String(Number.MIN_VALUE));
  await expect(lab.locator('[data-transfer-work="optimizerBatches"]')).toHaveText('8');
  await graded(lab, r); await expect(questions(lab).nth(3).getByRole('status')).toContainText('both ADAPT final weight vectors equal their starts numerically');
});
test('IV55 dictionary hit uses actual physical target indices and all 32 comparisons — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug), r = result(); await lab.locator('#IV-55-sample').selectOption('1');
  await expect(lab.locator('[data-transfer-dictionary]')).toHaveCount(4);
  await expect(lab.locator('[data-transfer-selection="1"] td')).toHaveText(values(r, 'memorizer_Selections').slice(9, 18).map(show));
  await expect(lab.locator('[data-transfer-selection="1"] td').nth(3)).toHaveText('4');
  await expect(lab.locator('[data-transfer-selection="1"] td').nth(4)).toHaveText('5');
  const region = lab.getByRole('region', { name: 'Memorizer: all 32 comparisons and first-match decisions', exact: true });
  await open(region.locator('xpath=ancestor::details[1]')); await expect(lab.locator('[data-transfer-comparison]')).toHaveCount(32);
  for (let j = 0; j < 4; j++) await expect(lab.locator(`[data-transfer-comparison="1-${j}"] td`)).toHaveText(values(r, 'memorizer_Comparisons').slice((4 + j) * 5, (4 + j) * 5 + 5).map(show));
  await operations(lab, r, ['memorizer_dictionary', 'memorizer_scan_1', 'memorizer_select_1']);
});
test('IV55 dictionary miss copies same-sample PRE values independently of fine updates — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug), r = result(); await lab.locator('#IV-55-sample').selectOption('6');
  await expect(lab.locator('[data-transfer-selection="6"] td')).toHaveText(values(r, 'memorizer_Selections').slice(54, 63).map(show));
  await expect(lab.locator('[data-transfer-selection="6"] td').nth(3)).toHaveText('12');
  await expect(lab.locator('[data-transfer-selection="6"] td').nth(4)).toHaveText('13');
  await operations(lab, r, ['memorizer_scan_6', 'memorizer_select_6', 'memorizer_loss_6']);
  const select = lab.locator('[data-transfer-step="memorizer_select_6"]');
  for (const key of ['matchedDictionary0', 'matchedDictionary1']) await expect(select.locator('dl').first().locator('dt').filter({ hasText: new RegExp(`^${key}$`) })).toHaveCount(0);
  const before = await lab.locator('[data-transfer-final="memorizer"] td').allTextContents();
  await edit(lab, { updates: 3 }); await stages(lab, result({ updates: 3 }));
  expect(await lab.locator('[data-transfer-final="memorizer"] td').allTextContents()).toEqual(before);
});
test('IV55 PRE final stage uses PRE targets and has no extra optimizer proposal — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug), r = result();
  await lab.locator('#IV-55-cohort').selectOption('0'); await lab.locator('#IV-55-stage').selectOption('2');
  await lab.locator('#IV-55-sample').selectOption('7'); await lab.locator('#IV-55-coordinate').selectOption('3');
  await expect(lab.locator('[data-transfer-no-update]')).toContainText('pre stage 2');
  await expect(lab.locator('[data-transfer-update]')).toHaveCount(0);
  await expect(lab.locator('[data-transfer-sample="7"] td')).toHaveText([
    ...values(r, 'Data').slice(49, 56), ...values(r, 'pre_stage_2_Predictions').slice(14, 16),
    r.steps.find(s => s.id === 'pre_stage_2_loss_7')!.outputs.sampleLoss,
  ].map(show));
  await operations(lab, r, ['data_7', 'pre_stage_2_forward_7', 'pre_stage_2_loss_7', 'pre_stage_2_gradient_3', 'pre_stage_2_stats']);
});
test('IV55 reducing either update count bounds remembered inspection before lookup — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug); await edit(lab, { preUpdates: 3, updates: 3 });
  await lab.locator('#IV-55-stage').selectOption('3'); await edit(lab, { updates: 0 });
  await expect(lab.locator('#IV-55-stage')).toHaveValue('0'); await expect(lab.locator('[data-transfer-no-update]')).toBeVisible();
  await lab.locator('#IV-55-cohort').selectOption('0'); await expect(lab.locator('#IV-55-stage')).toHaveValue('3');
  await edit(lab, { preUpdates: 0 }); await expect(lab.locator('#IV-55-stage')).toHaveValue('0');
  await expect(lab.locator('[data-transfer-sample]')).toHaveCount(8); await stages(lab, result({ preUpdates: 0, updates: 0 }));
});
test('IV55 invalid and empty eta hide stale projection and graded questions — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug); await field(lab, 'eta').fill('2.1');
  await expect(lab.getByRole('alert')).toBeVisible(); await expect(lab.locator('.transfer-view')).toHaveCount(0); await expect(questions(lab)).toHaveCount(0);
  await field(lab, 'eta').fill(''); await expect(lab.getByRole('alert')).toBeVisible();
  await field(lab, 'eta').fill('0.5'); await expect(lab.getByRole('alert')).toHaveCount(0); await stages(lab, result());
});
test('IV55 five corrective questions preserve inspection answers and clear on trace/edit/reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-55', slug); await expect(lab.locator('.exercises > p')).toContainText('Use the inputs stated in each question. Live questions use the current calculation.');
  await expect(lab.locator('.exercises > p')).toContainText('local inspection selectors preserve them'); await graded(lab, result());
  for (const [id, value] of Object.entries({ cohort: '0', stage: '1', sample: '7', coordinate: '3' })) await lab.locator(`#IV-55-${id}`).selectOption(value);
  await expect(questions(lab).locator('input:checked')).toHaveCount(5);
  await lab.locator('#IV-55-trace').selectOption('1'); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await graded(lab, result()); await edit(lab, { scope: 1 }); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(field(lab, 'scope')).toHaveValue('0'); await expect(lab.locator('#IV-55-trace')).toHaveValue('0'); await stages(lab, result());
});
test('IV55 narrow reduced-motion UI exposes named keyboard-scroll evidence and prose tables — UNRUN', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  const lab = await openLab(page, 'IV-55', slug);
  for (const c of iv55Controls) await expect(field(lab, c.key)).toHaveAccessibleName(c.label);
  for (const id of ['cohort', 'stage', 'sample', 'coordinate']) {
    const control = lab.locator(`#IV-55-${id}`); await control.focus(); await expect(control).toBeFocused();
  }
  const evidence = lab.getByRole('region', { name: 'adapt stage 0: all eight samples, targets, predictions and losses', exact: true });
  await evidence.focus(); await expect(evidence).toBeFocused(); await operations(lab, result(), ['adapt_stage_0_forward_0']);
  const comparisons = lab.getByRole('region', { name: 'Memorizer: all 32 comparisons and first-match decisions', exact: true });
  await open(comparisons.locator('xpath=ancestor::details[1]')); await comparisons.focus(); await expect(comparisons).toBeFocused();
  for (const label of ['IV55 four raw controls, exact labels, domains and defaults', 'All prepared initial adaptation predictions and errors', 'Every dictionary key comparison, selection and prediction source', 'IV55 complete wrapper tensor shapes, axes and meanings', 'IV55 all ten evaluation tensors with complete shapes and axes', 'IV55 all eight memorizer tensors with complete shapes and axes']) {
    const prose = page.getByRole('region', { name: label, exact: true }); await prose.focus(); await expect(prose).toBeFocused();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
test('IV55 complete canonical pair in order and exact published prerequisite destinations — UNRUN', async ({ page }) => {
  await openLab(page, 'IV-55', slug); const panels = page.locator('.python-source'); await expect(panels).toHaveCount(2);
  for (const [i, marker] of ['mechanics_experiment', 'derive_iv55'].entries()) {
    const panel = panels.nth(i); await expect(panel).toBeVisible(); await open(panel); await expect(panel.locator('code')).toBeVisible(); await expect(panel.locator('code')).toContainText(marker);
  }
  const ownBase = new URL('../../', page.url()).pathname;
  await expect(page.getByRole('link').filter({ hasText: 'IV-52' }).first()).toHaveAttribute('href', chapterHref('language-model-training-steps-and-batches', ownBase));
  for (const [book, base, ids] of [[bookII, process.env.PUBLIC_BOOK_II_BASE || bookII.defaultBase, ['II.9', 'II.10']], [bookIII, process.env.PUBLIC_BOOK_III_BASE || bookIII.defaultBase, ['III-04', 'III-07', 'III-09', 'III-35']]] as const) {
    for (const id of ids) {
      const item = (book.chapters as Record<string, { slug: string }>)[id];
      await expect(page.getByRole('link').filter({ hasText: id }).first()).toHaveAttribute('href', externalHref(base, item.slug));
    }
  }
});
