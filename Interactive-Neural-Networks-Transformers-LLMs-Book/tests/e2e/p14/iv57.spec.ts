// SOURCE ONLY — browsers, DOM reads, native math, subprocesses, accessibility and assertions UNRUN.
import { test, expect, type Locator } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { openLab } from '../p01/support';
import { DEFAULT_IV57 } from '../../../src/parts/p14/model/iv57';
import { exercisesIV57, iv57Controls } from '../../../src/parts/p14/IV57Lab';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';
import { transport } from '../../unit/p13/float_support';
import bookII from '../../../src/curriculum/book-ii.json' with { type: 'json' };
import { chapterHref, externalHref } from '../../../src/curriculum/paths.mjs';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), slug = 'preference-data-and-optimization-objectives';
const show = (x: number) => Object.is(x, -0) ? '-0' : String(x);
const field = (lab: Locator, key: string) => lab.locator(`[name="${key}"]`), questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const values = (r: DefinedTextResult, id: string) => r.tensors.find(t => t.id === id)!.values as number[];
async function open(details: Locator) { if (await details.getAttribute('open') === null) { await details.locator(':scope > summary').focus(); await details.locator(':scope > summary').press('Enter'); } }
async function edit(lab: Locator, patch: TextState) { for (const [key, value] of Object.entries(patch)) { const c = iv57Controls.find(c => c.key === key)!; if (c.choices) await field(lab, key).selectOption(String(value)); else await field(lab, key).fill(typeof value === 'number' ? show(value) : value); } }
async function capture(lab: Locator, state: TextState): Promise<DefinedTextResult> {
  await open(lab.locator('[data-preference-operations]')); await open(lab.locator('.tensor-inspector'));
  // Capture THIS BROWSER'S complete actual record from round-trip text, not a Node-native numerical surrogate.
  const record = await lab.evaluate(element => {
    const text = (node: Element | null) => { if (!node) throw Error('Missing actual evidence'); return node.textContent ?? ''; };
    const number = (node: Element | null) => { const value = text(node); if (!value.trim() || !Number.isFinite(Number(value))) throw Error('Invalid numeric evidence'); return Number(value); };
    const numericMap = (dl: Element) => Object.fromEntries([...dl.querySelectorAll(':scope > div')].map(row => [text(row.querySelector('dt')), number(row.querySelector('dd'))]));
    const inspector = element.querySelector('.tensor-inspector')!;
    const maps = inspector.querySelectorAll(':scope > dl.text-metadata');
    const outputs = numericMap(maps[0]);
    const texts = Object.fromEntries([...maps[1].querySelectorAll(':scope > div')].map(row => [text(row.querySelector('dt')), JSON.parse(text(row.querySelector('dd')))]));
    const steps = [...element.querySelectorAll('[data-preference-operations] > article')].map(article => {
      const id = article.getAttribute('data-preference-step')!, paragraphs = article.querySelectorAll(':scope > p'), maps = article.querySelectorAll('dl');
      const title = text(article.querySelector('h4')); if (!title.startsWith(id + ': ')) throw Error('Invalid operation title');
      return { id, label: title.slice(id.length + 2), equation: text(paragraphs[0]), explanation: text(paragraphs[1]), inputs: numericMap(maps[0]), outputs: numericMap(maps[1]) };
    });
    const tensors = [...inspector.querySelectorAll(':scope > .tensor')].map(node => {
      const metadata = text(node.querySelector(':scope > p')).split(' · '), dimensions = metadata[0].split(' × ').map(axis => axis.split('='));
      return { id: text(node.querySelector('h3')), shape: dimensions.map(d => Number(d[1])), axes: dimensions.map(d => d[0]), dtype: metadata[1], values: [...node.querySelectorAll('tbody td')].map(number), provenance: metadata.slice(3).join(' · '), precision: Number(metadata[2].replace('precision ', '')) };
    });
    return { status: 'defined', outputs, steps, tensors, texts };
  }) as DefinedTextResult;
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p14/iv57_decimal.py'), '--verify', '-'], { cwd: ROOT, input: transport({ state, record }), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  expect(query.error).toBeUndefined(); expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(JSON.parse(query.stdout).scope).toBe('complete-ordered-public-record');
  return record;
}
async function evidence(lab: Locator, r: DefinedTextResult) {
  for (const key of ['preferenceLoss', 'relativeMargin', 'pairwisePreferenceProbability', 'policyChosenGradient']) await expect(lab.locator(`[data-output="${key}"]`)).toHaveText(show(r.outputs[key]));
  const raw = values(r, 'pair_Raw'), probabilities = values(r, 'pair_Probabilities'), masses = values(r, 'pair_Masses');
  for (const [i, key] of (r.texts.rawFields as string[]).entries()) await expect(lab.locator(`[data-preference-raw="${key}"] td`).first()).toHaveText(show(raw[i]));
  for (const [i, key] of (r.texts.modelKeys as string[]).entries()) await expect(lab.locator(`[data-preference-model="${key}"] td`)).toHaveText([raw[2 * i], raw[2 * i + 1], probabilities[2 * i], probabilities[2 * i + 1], masses[2 * i], masses[2 * i + 1]].map(show));
  for (const [suffix, textKey, attr] of [['Relative', 'relativeFields', 'relative'], ['Stable', 'stableFields', 'stable'], ['GradientProducts', 'gradientProductFields', 'product']] as const) for (const [i, key] of (r.texts[textKey] as string[]).entries()) await expect(lab.locator(`[data-preference-${attr}="${key}"] td`)).toHaveText(show(values(r, `pair_${suffix}`)[i]));
  for (const [i, key] of (r.texts.coordinateKeys as string[]).entries()) await expect(lab.locator(`[data-preference-gradient="${key}"] td`)).toHaveText([values(r, 'pair_FormalGradient')[i], values(r, 'pair_Mask')[i], values(r, 'pair_EffectiveGradient')[i]].map(show));
  for (const [i, id] of (r.texts.elementaryIds as string[]).entries()) await expect(lab.locator(`[data-preference-native="${id}"] td`)).toHaveText([(r.texts.elementaryKinds as string[])[i], r.steps.find(s => s.id === id)!.equation, show(values(r, 'pair_Elementary')[2 * i]), show(values(r, 'pair_Elementary')[2 * i + 1])]);
  const fallback = lab.locator('[data-preference-operations]'); await expect(fallback.locator(':scope > article')).toHaveCount(18);
  for (const s of r.steps) { const node = fallback.locator(`[data-preference-step="${s.id}"]`); await expect(node).toBeVisible(); await expect(node.locator('.equation')).toBeVisible(); for (const [i, side] of (['inputs', 'outputs'] as const).entries()) { await expect(node.locator('dl').nth(i)).toBeVisible(); await expect(node.locator('dl').nth(i).locator('dd')).toHaveText(Object.values(s[side]).map(show)); } }
}
async function graded(lab: Locator, r: DefinedTextResult) {
  const items = exercisesIV57(r); await expect(questions(lab)).toHaveCount(5);
  for (const [i, q] of items.entries()) { const node = questions(lab).nth(i); await expect(node.locator('legend')).toHaveText(`${i + 1}. ${q.prompt}`); for (const wrong of [0, 1, 2].filter(index => index !== q.answer)) { await node.getByRole('radio').nth(wrong).check(); await expect(node.getByRole('status')).toHaveText(`Try again. ${q.explanation}`); } await node.getByRole('radio').nth(q.answer).check(); await expect(node.getByRole('status')).toHaveText(`Correct. ${q.explanation}`); }
}
// Fourteen literal future scenarios. Each numerical capture verifies THIS browser independently.
test('IV57 default six controls, complete actual record and authored context — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-57', slug); await expect(lab.locator('input[type=number][name]')).toHaveCount(5); await expect(lab.locator('select[name]')).toHaveCount(1); await expect(lab.locator('textarea')).toHaveCount(0);
  for (const c of iv57Controls) { await expect(field(lab, c.key)).toHaveAccessibleName(c.label); await expect(field(lab, c.key)).toHaveValue(String(DEFAULT_IV57[c.key as keyof typeof DEFAULT_IV57])); }
  const r = await capture(lab, { ...DEFAULT_IV57 }); await evidence(lab, r); await expect(lab.locator('[data-preference-prompt]')).toContainText('Suggest a short break'); await expect(lab.locator('[data-preference-provenance]')).toContainText('Self-authored');
});
test('IV57 favorable relative margin and every actual native occurrence — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug), state = { ...DEFAULT_IV57, policyA: -1 }; await edit(lab, state); const r = await capture(lab, state); expect(r.outputs.relativeMargin).toBe(1); await evidence(lab, r); await expect(lab.locator('[data-preference-branch]')).toContainText('nonnegative branch'); });
test('IV57 reverse label uses negative branch and remaps both formal reference partials — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug), state = { ...DEFAULT_IV57, policyA: -1, preferred: 1 }; await edit(lab, state); const r = await capture(lab, state); expect(r.outputs.relativeMargin).toBe(-1); await evidence(lab, r); await expect(lab.locator('[data-preference-branch]')).toContainText('negative branch'); });
test('IV57 chosen policy ranking can trail the reference ranking — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug), state = { ...DEFAULT_IV57, policyB: -3, referenceA: -1, referenceB: -3 }; await edit(lab, state); const r = await capture(lab, state); expect(values(r, 'pair_Relative')).toEqual([1, 2, -1, -1]); await evidence(lab, r); });
test('IV57 positive-zero beta keeps nonzero formal beta while freezing its effective copy — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug), state = { ...DEFAULT_IV57, policyA: -1, beta: 0 }; await edit(lab, state); const r = await capture(lab, state); expect(values(r, 'pair_FormalGradient')).toEqual([-0, 0, 0, -0, -.5]); await evidence(lab, r); await expect(lab.locator('[data-preference-gradient="beta"] td')).toHaveText(['-0.5', '0', '0']); });
test('IV57 negative-zero beta and enabled signed-zero words survive DOM capture — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug), state = { ...DEFAULT_IV57, policyA: -1, beta: -0 }; await edit(lab, state); const r = await capture(lab, state); expect(Object.is(values(r, 'pair_Raw')[5], -0)).toBe(true); expect(Object.is(values(r, 'pair_EffectiveGradient')[1], -0)).toBe(true); await evidence(lab, r); });
test('IV57 both extreme permitted margins remain finite and retain direct q — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug); for (const preferred of [0, 1]) { const state = { ...DEFAULT_IV57, policyA: -1, policyB: -8, referenceA: -8, referenceB: -1, beta: 2, preferred }; await edit(lab, state); const r = await capture(lab, state); expect(Math.abs(r.outputs.relativeMargin)).toBe(28); await evidence(lab, r); } });
test('IV57 subnormal comparison scale retains all six calls and formal sensitivities — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug), state = { ...DEFAULT_IV57, policyA: -1, beta: Number.MIN_VALUE }; await edit(lab, state); const r = await capture(lab, state); expect(r.outputs.finish_elementaryOccurrences).toBe(6); await evidence(lab, r); });
test('IV57 common shift changes raw mass while equal relative gaps remain zero — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug), a = { ...DEFAULT_IV57 }, b = { ...DEFAULT_IV57, policyA: -3, policyB: -3 }; const before = await capture(lab, a); await edit(lab, b); const after = await capture(lab, b); expect(before.outputs.relativeMargin).toBe(0); expect(after.outputs.relativeMargin).toBe(0); expect(values(after, 'pair_Masses')[0]).toBeLessThan(values(before, 'pair_Masses')[0]); await evidence(lab, after); });
test('IV57 exactly five questions correct every distractor and use current upper-bound beta direction — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug); await graded(lab, await capture(lab, { ...DEFAULT_IV57 })); const state = { ...DEFAULT_IV57, policyA: -1, beta: 2 }; await edit(lab, state); const r = await capture(lab, state); expect(exercisesIV57(r).map(q => q.answer)).toEqual([1, 0, 1, 1, 0]); await graded(lab, r); });
test('IV57 trace navigation clears choices without changing whole-root grading case — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug), r = await capture(lab, { ...DEFAULT_IV57 }), prompt = exercisesIV57(r)[3].prompt; await graded(lab, r); await lab.locator('#IV-57-trace').selectOption('17'); await expect(lab.locator('[data-selected-step="finish"]')).toBeVisible(); await expect(questions(lab).nth(3).locator('legend')).toHaveText(`4. ${prompt}`); await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(lab.locator('[data-preference-operations] [data-preference-step="finish"]')).toHaveAttribute('aria-current', 'step'); });
test('IV57 invalid drafts withhold results and questions; recovery and reset restore actual defaults — UNRUN', async ({ page }) => { const lab = await openLab(page, 'IV-57', slug); for (const value of ['', '2.1', '-0.1']) { await field(lab, 'beta').fill(value); await expect(lab.getByRole('alert')).toBeVisible(); await expect(lab.locator('.preference-view')).toHaveCount(0); await expect(questions(lab)).toHaveCount(0); await expect(field(lab, 'beta')).toHaveAttribute('aria-invalid', 'true'); await field(lab, 'beta').fill('1'); await capture(lab, { ...DEFAULT_IV57 }); } await edit(lab, { policyA: -1, preferred: 1 }); await lab.getByRole('button', { name: 'Reset example' }).click(); const r = await capture(lab, { ...DEFAULT_IV57 }); await evidence(lab, r); await expect(questions(lab).locator('input:checked')).toHaveCount(0); });
test('IV57 named table regions, keyboard disclosures and narrow reduced-motion layout — UNRUN', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 }); await page.emulateMedia({ reducedMotion: 'no-preference' });
  const lab = await openLab(page, 'IV-57', slug); await capture(lab, { ...DEFAULT_IV57 });
  const regions = lab.locator('.preference-view .table-scroll[role=region]'); await expect(regions).toHaveCount(10);
  for (const node of await regions.all()) { await expect(node).toHaveAttribute('aria-label', /.+/); await expect(node).toHaveAttribute('tabindex', '0'); await node.focus(); await expect(node).toBeFocused(); }
  const html = page.locator('html'), themes: string[] = [];
  for (let i = 0; i < 2; i++) {
    await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter');
    const theme = await html.getAttribute('data-theme'); expect(['light', 'dark']).toContain(theme); themes.push(theme!);
    await expect(html).toHaveCSS('color-scheme', theme!);
    await expect(html).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 30, 32)' : 'rgb(246, 242, 233)');
    await expect(lab).toHaveCSS('background-color', theme === 'dark' ? 'rgb(30, 40, 42)' : 'rgb(255, 253, 247)');
  }
  expect(new Set(themes).size).toBe(2);
  const probe = regions.first(); await probe.evaluate(node => node.setAttribute('data-iv57-motion-probe', ''));
  // A lower-specificity test style makes the real reduced-motion override observable.
  const motionStyle = await page.addStyleTag({ content: '[data-iv57-motion-probe]{transition-duration:2s;animation-name:iv57-motion-probe;animation-duration:3s;scroll-behavior:smooth}' });
  await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv57-motion-probe'); await expect(probe).toHaveCSS('scroll-behavior', 'smooth');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(probe).toHaveCSS('transition-duration', '0s'); await expect(probe).toHaveCSS('animation-name', 'none'); await expect(probe).toHaveCSS('scroll-behavior', 'auto');
  await probe.evaluate(node => node.removeAttribute('data-iv57-motion-probe')); await motionStyle.evaluate(node => node.parentNode?.removeChild(node));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
test('IV57 exact prerequisite routes and both complete canonical Python panels — UNRUN', async ({ page }) => {
  await openLab(page, 'IV-57', slug);
  const prose = page.locator('.lesson-prose'), base = new URL('../../', page.url()).pathname;
  const local = prose.getByRole('link', { name: /^IV-55/ }).first();
  await expect(local).toBeVisible(); await expect(local).toHaveAttribute('href', chapterHref('pretraining-fine-tuning-and-transfer', base));
  const external = prose.getByRole('link', { name: /^VII\.1/ }).first();
  await expect(external).toBeVisible();
  await expect(external).toHaveAttribute('href', externalHref(process.env.PUBLIC_BOOK_II_BASE || bookII.defaultBase, bookII.chapters['VII.1'].slug));
  const panels = prose.locator('section[aria-label^="IV57 complete"]'); await expect(panels).toHaveCount(2);
  for (const [index, name] of ['preference_reference.py', 'iv57.py'].entries()) {
    const panel = panels.nth(index); await expect(panel.locator('h3')).toContainText(name);
    await open(panel.locator('details.python-source'));
    const code = panel.locator('code.language-python'); await expect(code).toBeVisible();
    expect(await code.textContent()).toBe(readFileSync(resolve(ROOT, 'code/python/p14', name), 'utf8'));
  }
});
