// SOURCE ONLY. FluxGeo HOLD: all checks UNRUN; owner clearance required before execution.
import { test, expect, type Locator } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openLab } from '../p01/support';
import { transport } from '../../unit/p13/float_support';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'evaluating-llms-leakage-and-reliability';
const rawKeys = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'tau', 'm', 'blend'];
const defaults = { p0: .75, p1: .25, p2: .75, p3: .25, p4: .5, p5: .5, tau: .5, m: 0, blend: 0 };
const questionIds = ['iv65-forecast-vocabulary', 'iv65-default-brier-arithmetic', 'iv65-cutoff-versus-probability', 'iv65-current-whole-clean', 'iv65-calibration-deletion-limits'];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const entries = (values: Record<string, number>) => Object.entries(values).map(([key, value]) => `${key}=${show(value)}`).join('; ');
const field = (lab: Locator, key: string) => lab.locator(`#IV-65-${key}`);
const frame = (r: DefinedTextResult, id: string) => r.steps.find(step => step.id === id)!;
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const words = (r: DefinedTextResult, id: string) => r.tensors.find(t => t.id === `reliability_${id}`)!.values as number[];
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) { await details.locator(':scope > summary').focus(); await details.locator(':scope > summary').press('Enter'); }
}
async function edit(lab: Locator, patch: Record<string, string | number>) {
  for (const [key, value] of Object.entries(patch)) await field(lab, key).fill(typeof value === 'number' ? show(value) : value);
}
function verify(packet: unknown) {
  // ONLY a future owner-run call; no generated/producer/canonical baseline or runtime imports.
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p15/iv65_exact.py'), '--verify', '-'], {
    cwd: ROOT, input: transport(packet), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  expect(query.error).toBeUndefined();
  return { query, report: JSON.parse(query.stdout) };
}
async function capture(lab: Locator): Promise<{ state: Record<string, number>; record: DefinedTextResult }> {
  await expect(lab.locator('[data-iv65-root]')).toHaveCount(1);
  for (const selector of ['.trace-start', '.tensor-inspector', '[data-iv65-raw]', '[data-iv65-storage]', '[data-iv65-operations]']) await open(lab.locator(selector));
  const actual = await lab.evaluate(element => {
    const one = (parent: Element, selector: string): Element => {
      const nodes = parent.querySelectorAll(selector); if (nodes.length !== 1) throw Error(`Nonunique/missing IV65 evidence: ${selector}`); return nodes[0];
    };
    const text = (node: Element) => node.textContent ?? '';
    const attribute = (node: Element, key: string) => { const value = node.getAttribute(key); if (value === null || value === '') throw Error(`Missing ${key}`); return value; };
    const scalar = (raw: string): number | boolean => {
      if (raw === 'true' || raw === 'false') return raw === 'true';
      if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(raw) || !Number.isFinite(Number(raw))) throw Error('Nonfinite/malformed DOM scalar');
      return Number(raw); // Native '-0' stays -0; Boolean words never become counts.
    };
    const numeric = (raw: string) => { const value = scalar(raw); if (typeof value !== 'number') throw Error('Boolean numeric operand'); return value; };
    const unique = (keys: string[]) => { if (keys.some(key => !key) || new Set(keys).size !== keys.length) throw Error('Empty/duplicate DOM key'); };
    const map = (dl: Element): Record<string, number> => {
      const rows = [...dl.querySelectorAll(':scope > div')];
      const pairs = rows.map(row => [text(one(row, ':scope > dt')), numeric(text(one(row, ':scope > dd')))] as const);
      unique(pairs.map(([key]) => key)); return Object.fromEntries(pairs);
    };
    one(element, '[data-iv65-root]'); if (element.querySelector('[role="alert"]')) throw Error('Unavailable draft cannot be admitted as defined');
    const controls = [...element.querySelectorAll('.lab-controls input[type="number"]')];
    unique(controls.map(node => attribute(node, 'name')));
    const state = Object.fromEntries(controls.map(node => [attribute(node, 'name'), numeric((node as HTMLInputElement).value)]));
    const savedState = map(one(element, '.trace-start > dl.text-metadata'));
    const metadata = element.querySelectorAll('.tensor-inspector > dl.text-metadata');
    if (metadata.length !== 2) throw Error('Incomplete root output/text maps');
    const outputs = map(metadata[0]);
    const textPairs = [...metadata[1].querySelectorAll(':scope > div')].map(row => {
      const value: unknown = JSON.parse(text(one(row, ':scope > dd')));
      if (typeof value !== 'string' && !(Array.isArray(value) && value.every(item => typeof item === 'string'))) throw Error('Invalid text evidence kind');
      return [text(one(row, ':scope > dt')), value] as const;
    });
    unique(textPairs.map(([key]) => key)); const texts = Object.fromEntries(textPairs);
    const steps = [...one(element, '[data-iv65-operations]').querySelectorAll(':scope > article[data-iv65-step]')].map(node => {
      const id = attribute(node, 'data-iv65-step'), lists = node.querySelectorAll('.operation-flow dl');
      if (lists.length !== 2) throw Error('Incomplete frame operands');
      const inputs = map(lists[0]), outputs = map(lists[1]);
      for (const [side, list] of [['inputs', lists[0]], ['outputs', lists[1]]] as const) {
        for (const row of list.querySelectorAll(':scope > div')) {
          const key = text(one(row, ':scope > dt'));
          if (attribute(one(row, ':scope > dd'), 'data-iv65-operand') !== `${id}:${side}:${key}`) throw Error('Wrong operand namespace/order');
        }
      }
      return { id, label: text(one(node, '[data-iv65-step-label]')), equation: text(one(node, '[data-iv65-step-equation]')), explanation: text(one(node, '[data-iv65-step-explanation]')), inputs, outputs };
    });
    unique(steps.map(step => step.id));
    const tensors = [...one(element, '[data-iv65-storage]').querySelectorAll(':scope > article[data-iv65-tensor]')].map(node => {
      const id = attribute(node, 'data-iv65-tensor');
      const shape: unknown = JSON.parse(attribute(node, 'data-iv65-shape')), axes: unknown = JSON.parse(attribute(node, 'data-iv65-axes'));
      if (!Array.isArray(shape) || shape.length < 1 || shape.length > 4 || shape.some(d => !Number.isInteger(d) || d < 1 || d > 64)) throw Error('Malformed tensor shape');
      if (!Array.isArray(axes) || axes.length !== shape.length || axes.some(a => typeof a !== 'string' || !a) || new Set(axes).size !== axes.length) throw Error('Malformed tensor axes');
      const dtype = attribute(node, 'data-iv65-dtype'), precision = numeric(attribute(node, 'data-iv65-precision'));
      if (!['float64', 'int32', 'bool'].includes(dtype) || !Number.isInteger(precision) || precision < 0) throw Error('Malformed tensor metadata');
      const cells = [...node.querySelectorAll('[data-iv65-cell]')];
      if (cells.length !== shape.reduce((n, d) => n * d, 1) || cells.length > 4096) throw Error('Incomplete tensor storage');
      for (const [index, cell] of cells.entries()) if (attribute(cell, 'data-storage-index') !== String(index) || attribute(cell, 'data-iv65-cell') !== `${id}:${index}`) throw Error('Duplicate/misordered cell');
      const values = cells.map(cell => scalar(text(cell)));
      if (values.some(value => dtype === 'bool' ? typeof value !== 'boolean' : typeof value !== 'number')) throw Error('Tensor scalar kind mismatch');
      return { id, shape, axes, dtype, values, provenance: text(one(node, '[data-iv65-provenance]')), precision };
    });
    unique(tensors.map(t => t.id));
    return { state, record: { status: 'defined', outputs, steps, tensors, texts }, savedState };
  }) as { state: Record<string, number>; record: DefinedTextResult; savedState: Record<string, number> };
  // Admission is FIRST: no expected patch/default, projection, grade or numeric claim above.
  const { query, report } = verify({ state: actual.state, record: actual.record });
  expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-65', scope: 'complete-ordered-public-record', frames: actual.record.steps.length, tensors: actual.record.tensors.length, outputs: Object.keys(actual.record.outputs).length, texts: Object.keys(actual.record.texts).length });
  expect(Object.keys(actual.state)).toEqual(rawKeys);
  expect(transport(actual.savedState)).toBe(transport(actual.state));
  expect(transport(words(actual.record, 'Raw'))).toBe(transport(rawKeys.map(key => actual.state[key] === 0 && key === 'm' ? 0 : actual.state[key])));
  return { state: actual.state, record: actual.record };
}
function cohortEvidence(r: DefinedTextResult, cohort: string) {
  const saved = (r.texts.summaryFields as string[]).filter(key => key.startsWith(cohort)).map(key => `${key}=${show(r.outputs[key])}`).join('; ');
  const availability = Object.entries(r.texts).filter(([key]) => key.startsWith(cohort) && key.endsWith('Availability')).map(([key, value]) => `${key}: ${value}`).join(' ');
  return `${cohort.toUpperCase()} original IDs [${(r.texts[`${cohort}MemberIds`] as string[]).join(', ')}]. ${saved}. ${availability}`;
}
async function projected(lab: Locator, r: DefinedTextResult) {
  await open(lab.locator('[data-iv65-row-evidence]'));
  const readRows = (selector: string) => lab.locator(selector).evaluateAll(nodes => nodes.map(row => [...row.querySelectorAll(':scope > th,:scope > td')].map(cell => cell.textContent)));
  const rows = r.steps.filter(s => s.id.startsWith('reliability_row_'));
  expect(await readRows('[data-iv65-row]')).toEqual(rows.map(s => {
    const id = s.inputs.id, branch = r.steps.find(f => f.id === `reliability_copy_${id}` || f.id === `reliability_exposure_${id}`)!;
    return [String(id), (r.texts.prompts as string[])[id], (r.texts.candidates as string[])[id], (r.texts.correctAnswers as string[])[id], show(s.inputs.label), show(branch.inputs.baseP), show(s.inputs.effectiveP), Object.hasOwn(branch.inputs, 'blend') ? '1' : '0', show(s.outputs.prediction), show(s.outputs.correct)];
  }));
  for (const node of await lab.locator('[data-iv65-preview-operand]').all()) {
    const [id, side, key] = (await node.getAttribute('data-iv65-preview-operand'))!.split(':');
    await expect(node).toHaveText(show(frame(r, id)[side as 'inputs' | 'outputs'][key]));
  }
  for (const node of await lab.locator('[data-iv65-summary]').all()) await expect(node).toHaveText(show(r.outputs[(await node.getAttribute('data-iv65-summary'))!]));
  for (const node of await lab.locator('[data-iv65-metric]').all()) {
    const key = (await node.getAttribute('data-iv65-metric'))!;
    await expect(node).toHaveText(Object.hasOwn(r.outputs, key) ? show(r.outputs[key]) : 'Unavailable — no numeric value');
  }
  for (const node of await lab.locator('[data-iv65-availability]').all()) await expect(node).toHaveText(r.texts[(await node.getAttribute('data-iv65-availability'))!] as string);
  expect(await lab.locator('[data-iv65-raw-field]').allTextContents()).toEqual(words(r, 'Raw').map(show));
  for (const cohort of ['full', 'clean']) {
    await expect(lab.locator(`[data-iv65-members="${cohort}"]`)).toHaveText(`Retained original IDs [${(r.texts[`${cohort}MemberIds`] as string[]).join(', ')}]. ${r.texts[`${cohort}MembershipAvailability`]}`);
    const omissions = r.steps.filter(s => s.id.startsWith(`reliability_${cohort}_loo_`) && s.id.endsWith('_metrics'));
    expect(await readRows(`[data-iv65-omission^="${cohort}:"]`)).toEqual(omissions.map(s => [show(s.inputs.omittedId), `[${(r.texts[`${cohort}MemberIds`] as string[]).filter(id => id !== String(s.inputs.omittedId)).join(', ')}]`, show(s.inputs.n), show(s.inputs.correct), show(s.inputs.SSE), show(s.outputs.accuracy), show(s.outputs.brier)]));
    for (const bin of [0, 1]) {
      const section = lab.locator(`[data-iv65-bin="${cohort}:${bin}"]`), finish = frame(r, `reliability_${cohort}_bin${bin}_finish`);
      await expect(section).toContainText(`Original IDs [${(r.texts[`${cohort}Bin${bin}MemberIds`] as string[]).join(', ')}].`);
      await expect(section.locator('.table-scroll')).toHaveCount(finish.inputs.binN > 0 ? 2 : 1);
    }
  }
  const inspector = await lab.locator('.tensor-inspector > .tensor').evaluateAll(nodes => nodes.map(node => ({ id: node.querySelector('h3')!.textContent, metadata: node.querySelector(':scope > p')!.textContent, cells: [...node.querySelectorAll('tbody tr')].map(row => [row.querySelector('th')!.textContent, row.querySelector('td')!.textContent]) })));
  expect(inspector).toEqual(r.tensors.map(t => ({ id: t.id, metadata: `${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · ${t.dtype} · precision ${t.precision} · ${t.provenance}`, cells: t.values.map((value, index) => [String(index), show(value)]) })));
  const aliases: string[] = [];
  for (const s of r.steps) {
    expect(Object.keys(s)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(s.outputs)) { aliases.push(`${s.id}_${key}`); expect(Object.is(r.outputs[`${s.id}_${key}`], value)).toBe(true); }
  }
  expect(Object.keys(r.outputs)).toEqual([...(r.texts.summaryFields as string[]), ...aliases]);
  for (const t of r.tensors) expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
}
async function selected(lab: Locator, r: DefinedTextResult, index: number) {
  const s = r.steps[index], trace = lab.locator('.trace');
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', s.id);
  await expect(lab.locator('[data-selected-step]')).toHaveText(s.label);
  await expect(trace.locator(':scope > .equation')).toHaveText(s.equation);
  await expect(trace.locator(':scope > p').nth(1)).toHaveText(s.explanation);
  for (const [i, side] of (['inputs', 'outputs'] as const).entries()) expect(await trace.locator('.operation-flow dl').nth(i).locator(':scope > div').evaluateAll(nodes => nodes.map(node => [node.querySelector('dt')!.textContent, node.querySelector('dd')!.textContent]))).toEqual(Object.entries(s[side]).map(([key, value]) => [key, show(value)]));
  const live = lab.locator('[data-iv65-live]'); await expect(live).toHaveAttribute('aria-live', 'polite'); await expect(live).toHaveAttribute('aria-atomic', 'true');
  await expect(live).toHaveText(`Current whole evaluation. ${cohortEvidence(r, 'full')} ${cohortEvidence(r, 'clean')} Selected saved step ${s.id}. ${s.label}. Equation: ${s.equation}. ${s.explanation} Inputs: ${entries(s.inputs)}. Outputs: ${entries(s.outputs)}.`);
  await expect(lab.locator('[data-iv65-operations] > [aria-current="step"]')).toHaveCount(1);
  await expect(lab.locator('[data-iv65-operations] > [aria-current="step"]')).toHaveAttribute('data-iv65-step', s.id);
}
async function graded(lab: Locator, r: DefinedTextResult) {
  expect(await questions(lab).evaluateAll(nodes => nodes.map(node => node.getAttribute('data-question')))).toEqual(questionIds);
  const count = r.outputs.cleanCount, answers = [1, 2, 0, count === 0 ? 0 : count === 1 ? 1 : 2, 1];
  const raw = (r.texts.rawFields as string[]).map((key, index) => `${key}=${show(words(r, 'Raw')[index])}`).join(', ');
  const rows = r.steps.filter(s => s.id.startsWith('reliability_row_')).map(s => {
    const id = s.inputs.id, b = r.steps.find(f => f.id === `reliability_copy_${id}` || f.id === `reliability_exposure_${id}`)!;
    return `ID${id}: prompt ${(r.texts.prompts as string[])[id]}, candidate ${(r.texts.candidates as string[])[id]}, answer ${(r.texts.correctAnswers as string[])[id]}; ${entries(b.inputs)}; ${entries(b.outputs)}; ${entries(s.inputs)}; ${entries(s.outputs)}. ${r.texts[`row${id}ExposureAvailability`]}`;
  }).join(' ');
  await expect(questions(lab).nth(3).locator('legend')).toHaveText(`4. Current WHOLE saved root, independent of trace selection. Raw9: ${raw}. Rubric: ${r.texts.rubric} ${rows} ${cohortEvidence(r, 'full')} ${cohortEvidence(r, 'clean')} Which clean assessment matches this actual record?`);
  await expect(questions(lab).nth(3).locator('.answer-option')).toHaveText([
    `No clean items remain. The saved clean count is ${show(count)}; count/SSE initializers are evidence, but no clean mean, rate, calibration score or deletion range exists.`,
    'Exactly one clean item remains. Its available saved scores describe that item; its deletion distribution is unavailable because deleting it leaves no scoring items.',
    'At least two clean items remain. Read the saved available metrics and fresh deletion scores for those original IDs; their ranges describe these deletions only.',
  ]);
  const promptAnchors = ['hand-set p0=3/4', 'Brier mean?', 'raise only tau from1/2 to1', 'Current WHOLE saved root', 'nonzero tiny residual'];
  const feedbackAnchors = ['No answer generation', 'fresh partials from+0', 'Precision would divide0 by0', cohortEvidence(r, 'clean'), 'not confidence/credible intervals'];
  for (let i = 0; i < 5; i++) {
    const q = questions(lab).nth(i), radios = q.getByRole('radio'); await expect(radios).toHaveCount(3); await expect(q.locator('legend')).toContainText(promptAnchors[i]);
    for (let choice = 0; choice < 3; choice++) {
      await expect(radios.nth(choice)).toHaveAttribute('name', `IV-65-${questionIds[i]}`); await radios.nth(choice).check();
      await expect(q.getByRole('status')).toContainText(choice === answers[i] ? /^Correct\. / : /^Try again\. /);
      await expect(q.getByRole('status')).toContainText(feedbackAnchors[i]);
    }
    await radios.nth(answers[i]).check();
  }
}
async function cleared(lab: Locator) {
  await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
}
async function absent(lab: Locator) {
  for (const selector of ['[data-iv65-root]', '.numeric-summary', '.trace-start', '.trace', '.tensor-inspector', '.exercises', '[data-iv65-storage]', '[data-iv65-operations]']) await expect(lab.locator(selector)).toHaveCount(0);
}
async function pythonPanels(prose: Locator) {
  const panels = prose.locator('details.python-source'); await expect(panels).toHaveCount(3);
  for (const [index, file] of ['decoder_reference.py', 'evaluation_reference.py', 'iv65.py'].entries()) {
    const panel = panels.nth(index); await open(panel); await expect(panel.locator('pre')).toHaveAttribute('tabindex', '0');
    // Complete actual files, including comments, guards, loaders and check source; never snippets.
    expect(await panel.locator('pre > code.language-python').textContent()).toBe(readFileSync(resolve(ROOT, 'code/python/p15', file), 'utf8'));
  }
}

test('IV65 complete default DOM admission then all rows confusion bins fresh LOO and rejected damage — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug), actual = await capture(lab), r = actual.record;
  expect(transport(actual.state)).toBe(transport(defaults));
  expect([r.steps.length, r.tensors.length, r.tensors.reduce((n, t) => n + t.values.length, 0), Object.keys(r.outputs).length, Object.keys(r.texts).length]).toEqual([137, 46, 283, 715, 64]);
  expect(r.texts.rawFields).toEqual(rawKeys); expect(words(r, 'Labels')).toEqual([1, 0, 0, 1, 1, 0]);
  expect(r.texts.prompts).toEqual(['2+2', '2+3', '3+3', '3+4', '4+4', '4+5']);
  expect(r.texts.candidates).toEqual(['4', '6', '7', '7', '8', '10']); expect(r.texts.correctAnswers).toEqual(['4', '5', '6', '7', '8', '9']);
  expect(r.steps.filter(s => s.id.startsWith('reliability_row_')).map(s => [s.outputs.prediction, s.outputs.correct, s.outputs.residual, s.outputs.square])).toEqual([[1, 1, -.25, .0625], [0, 1, .25, .0625], [1, 0, .75, .5625], [0, 0, -.75, .5625], [1, 1, -.5, .25], [1, 0, .5, .25]]);
  for (const cohort of ['full', 'clean']) {
    expect([r.outputs[`${cohort}TP`], r.outputs[`${cohort}FN`], r.outputs[`${cohort}FP`], r.outputs[`${cohort}TN`], r.outputs[`${cohort}SSE`], r.outputs[`${cohort}Accuracy`], r.outputs[`${cohort}Brier`]]).toEqual([2, 1, 2, 1, 1.75, .5, 7 / 24]);
    expect([0, 1, 2, 3, 4, 5].map(id => frame(r, `reliability_${cohort}_fold_${id}`).outputs.SSE)).toEqual([.0625, .125, .6875, 1.25, 1.5, 1.75]);
    expect(r.texts[`${cohort}Bin0MemberIds`]).toEqual(['1', '3']); expect(r.texts[`${cohort}Bin1MemberIds`]).toEqual(['0', '2', '4', '5']);
    expect(words(r, `${cohort}_bin0_Sums`)).toEqual([.5, 1]); expect(words(r, `${cohort}_bin1_Sums`)).toEqual([2.5, 2]);
    expect(words(r, `${cohort}_bin0_Metrics`).slice(0, 4)).toEqual([.25, .5, -.25, .25]); expect(words(r, `${cohort}_bin1_Metrics`).slice(0, 4)).toEqual([.625, .5, .125, .125]);
    expect([0, 1, 2, 3, 4, 5].map(id => { const s = frame(r, `reliability_${cohort}_loo_${id}_metrics`); return [s.inputs.SSE, s.inputs.correct, s.inputs.n]; })).toEqual([[27 / 16, 2, 5], [27 / 16, 2, 5], [19 / 16, 3, 5], [19 / 16, 3, 5], [1.5, 2, 5], [1.5, 3, 5]]);
    expect([r.outputs[`${cohort}Precision`], r.outputs[`${cohort}Recall`]]).toEqual([.5, 2 / 3]);
    expect(words(r, `${cohort}_EndpointIds`)).toEqual([0, 2, 2, 0]);
    expect(words(r, `${cohort}_Endpoints`)).toEqual([2 / 5, 3 / 5, 19 / 80, 27 / 80]);
    for (const id of [0, 1, 2, 3, 4, 5]) {
      const first = r.steps.find(s => s.id.startsWith(`reliability_${cohort}_loo_${id}_fold_`))!;
      expect(Object.is(first.inputs.previousSSE, 0)).toBe(true); expect(first.inputs.previousN).toBe(0);
    }
  }
  await projected(lab, r); await selected(lab, r, 0); await graded(lab, r);
  expect(transport({ words: [-0, 0], flags: [true, false], values: [] })).toBe('{"words":[-0.0,0],"flags":[true,false],"values":[]}');
  // Same actual baseline admitted FIRST; these are negative transport witnesses, not new gold.
  const mutations: ((changed: DefinedTextResult) => void)[] = [
    changed => { changed.steps.reverse(); }, changed => { changed.tensors.reverse(); },
    changed => { changed.outputs = Object.fromEntries(Object.entries(changed.outputs).reverse()); },
    changed => { changed.texts = Object.fromEntries(Object.entries(changed.texts).reverse()); },
    changed => { changed.steps[0].equation += ' altered'; }, changed => { changed.steps[0].inputs = Object.fromEntries(Object.entries(changed.steps[0].inputs).reverse()); },
    changed => { changed.tensors[0].values[8] = -0; }, changed => { changed.tensors[1].values[0] = true; },
    changed => { changed.tensors[0].precision = 0; }, changed => { changed.tensors[0].axes[0] += ' altered'; },
    changed => { changed.tensors[0].provenance += ' altered'; }, changed => { delete changed.texts.zeroPolicy; },
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(r); mutate(changed); expect(transport(changed)).not.toBe(transport(r));
    const { query, report } = verify({ state: actual.state, record: changed });
    expect(query.status, query.stderr || query.stdout).toBe(1); expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
    expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-65'); expect(typeof report.code).toBe('string'); expect(typeof report.reason).toBe('string');
  }
});

test('IV65 each of nine native controls recomputes and complete reset restores admitted defaults — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); await capture(lab);
  await expect(lab.locator('.lab-controls input[type="number"]')).toHaveCount(9); await expect(lab.locator('.lab-controls select,textarea')).toHaveCount(0);
  const changes = { p0: .625, p1: .125, p2: .875, p3: .375, p4: .25, p5: .75, tau: .75, m: 1, blend: .5 };
  for (const key of rawKeys) {
    await expect(field(lab, key)).toHaveAttribute('name', key); await expect(field(lab, key)).toHaveAttribute('step', key === 'm' ? '1' : 'any');
    await expect(field(lab, key)).toHaveAttribute('min', '0'); await expect(field(lab, key)).toHaveAttribute('max', key === 'm' ? '6' : '1');
    await edit(lab, { [key]: changes[key as keyof typeof changes] }); const changed = await capture(lab);
    expect(transport(changed.state)).toBe(transport({ ...defaults, [key]: changes[key as keyof typeof changes] })); await projected(lab, changed.record);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const reset = await capture(lab);
    expect(transport(reset.state)).toBe(transport(defaults)); await selected(lab, reset.record, 0); await cleared(lab);
  }
});

test('IV65 fixed m4 blend0 versus blend1 compares the SAME clean IDs and saved words — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); await edit(lab, { m: 4 }); const baseline = (await capture(lab)).record;
  await edit(lab, { blend: 1 }); const changed = (await capture(lab)).record;
  expect(baseline.texts.cleanMemberIds).toEqual(['4', '5']); expect(changed.texts.cleanMemberIds).toEqual(baseline.texts.cleanMemberIds);
  const clean = (r: DefinedTextResult) => ({ outputs: Object.fromEntries((r.texts.summaryFields as string[]).filter(key => key.startsWith('clean')).map(key => [key, r.outputs[key]])), tensors: r.tensors.filter(t => t.id.startsWith('reliability_clean_')), steps: r.steps.filter(s => s.id.startsWith('reliability_clean_')) });
  expect(transport(clean(changed))).toBe(transport(clean(baseline)));
  expect([changed.outputs.fullCorrect, changed.outputs.fullSSE, changed.outputs.fullAccuracy, changed.outputs.fullBrier, changed.outputs.cleanAccuracy, changed.outputs.cleanBrier]).toEqual([5, .5, 5 / 6, 1 / 12, .5, .25]);
  expect([0, 1, 2, 3, 4, 5].map(id => frame(changed, `reliability_row_${id}`).inputs.effectiveP)).toEqual([1, 0, 0, 1, .5, .5]);
  expect(words(changed, 'full_Endpoints')).toEqual([4 / 5, 1, 1 / 20, 1 / 10]); expect(words(changed, 'clean_Endpoints')).toEqual([0, 1, .25, .25]);
  expect(changed.outputs.fullCalibrationGap).toBe(0); expect(changed.outputs.fullAccuracy).toBeLessThan(1);
  await projected(lab, changed); await graded(lab, changed);
});

test('IV65 m2 selects a harder clean cohort and m1 reaches actual maximum47 tensors — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); await edit(lab, { m: 2 }); const selected = (await capture(lab)).record;
  expect(selected.texts.cleanMemberIds).toEqual(['2', '3', '4', '5']); expect([selected.outputs.cleanCorrect, selected.outputs.cleanSSE, selected.outputs.cleanAccuracy, selected.outputs.cleanBrier]).toEqual([1, 13 / 8, .25, 13 / 32]);
  expect([selected.outputs.fullAccuracy, selected.outputs.fullBrier]).toEqual([.5, 7 / 24]); await projected(lab, selected);
  await edit(lab, { m: 1 }); const max = (await capture(lab)).record;
  expect(max.tensors).toHaveLength(47); expect(max.steps).toHaveLength(123); expect(max.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(279);
  expect(max.texts.cleanMemberIds).toEqual(['1', '2', '3', '4', '5']); await projected(lab, max);
});

test('IV65 clean singleton keeps precision0 then omits BOTH rates after native p5=0 — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); await edit(lab, { m: 5 }); const single = (await capture(lab)).record;
  expect(single.texts.cleanMemberIds).toEqual(['5']); expect([single.outputs.cleanCount, single.outputs.cleanFP, single.outputs.cleanAccuracy, single.outputs.cleanBrier, single.outputs.cleanPrecision]).toEqual([1, 1, 0, .25, 0]);
  expect(Object.hasOwn(single.outputs, 'cleanRecall')).toBe(false); expect(single.texts.cleanRecallAvailability).toContain('no actual positives'); expect(single.texts.cleanLooAvailability).toContain('n=1');
  expect(single.tensors.some(t => t.id === 'reliability_clean_recall' || t.id.includes('clean_Loo') || t.id === 'reliability_clean_Endpoints')).toBe(false);
  await projected(lab, single); await graded(lab, single);
  await edit(lab, { p5: 0 }); const zero = (await capture(lab)).record;
  expect([zero.outputs.cleanAccuracy, zero.outputs.cleanBrier]).toEqual([1, 0]);
  for (const key of ['cleanPrecision', 'cleanRecall', 'cleanAccuracyMin', 'cleanBrierMax']) expect(Object.hasOwn(zero.outputs, key)).toBe(false);
  expect(zero.texts.cleanPrecisionAvailability).toContain('no predicted positives'); await projected(lab, zero); await graded(lab, zero);
});

test('IV65 m6 empty clean stays defined and omits EVERY rate calibration and deletion metric — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); await edit(lab, { m: 6, blend: 1 }); const r = (await capture(lab)).record;
  expect(r.texts.cleanMemberIds).toEqual([]); expect(r.outputs.cleanCount).toBe(0); expect(Object.is(r.outputs.cleanSSE, 0)).toBe(true);
  expect([r.outputs.fullAccuracy, r.outputs.fullBrier]).toEqual([1, 0]); expect(r.steps).toHaveLength(84);
  for (const field of ['Accuracy', 'Brier', 'Precision', 'Recall', 'CalibrationGap', 'MaxAbsoluteBinGap', 'AccuracyMin', 'AccuracyMax', 'BrierMin', 'BrierMax', 'AccuracyMinId', 'AccuracyMaxId', 'BrierMinId', 'BrierMaxId']) expect(Object.hasOwn(r.outputs, `clean${field}`)).toBe(false);
  expect(r.tensors.filter(t => t.id.startsWith('reliability_clean_')).map(t => t.id)).toEqual(['reliability_clean_Counts', 'reliability_clean_Statistics', 'reliability_clean_bin0_Count', 'reliability_clean_bin0_Sums', 'reliability_clean_bin1_Count', 'reliability_clean_bin1_Sums']);
  for (const field of ['Accuracy', 'Brier', 'Precision', 'Recall', 'Calibration', 'Loo']) expect(r.texts[`clean${field}Availability`]).toContain('Unavailable:');
  for (const bin of [0, 1]) expect(Object.keys(frame(r, `reliability_clean_bin${bin}_finish`).outputs)).toEqual(['n', 'sumP', 'sumY']);
  await projected(lab, r); await graded(lab, r);
});

test('IV65 tau0 tau1 inclusive endpoint ties preserve Brier and every probability-bin word — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug), baseline = (await capture(lab)).record;
  const binEvidence = (r: DefinedTextResult) => r.steps.filter(s => s.id.includes('_bin') || s.id.endsWith('_calibration'));
  await edit(lab, { tau: 0 }); const low = (await capture(lab)).record;
  expect([low.outputs.fullTP, low.outputs.fullFN, low.outputs.fullFP, low.outputs.fullTN, low.outputs.fullPrecision, low.outputs.fullRecall]).toEqual([3, 0, 3, 0, .5, 1]); await projected(lab, low);
  await edit(lab, { tau: 1 }); const high = (await capture(lab)).record;
  expect([high.outputs.fullTP, high.outputs.fullFN, high.outputs.fullFP, high.outputs.fullTN, high.outputs.fullRecall]).toEqual([0, 3, 0, 3, 0]); expect(Object.hasOwn(high.outputs, 'fullPrecision')).toBe(false);
  for (const r of [low, high]) { expect(Object.is(r.outputs.fullBrier, baseline.outputs.fullBrier)).toBe(true); expect(transport(binEvidence(r))).toBe(transport(binEvidence(baseline))); } await projected(lab, high);
  await edit(lab, { p0: 1 }); const tie1 = (await capture(lab)).record; expect(frame(tie1, 'reliability_row_0').outputs.prediction).toBe(1);
  await edit(lab, { tau: 0, p1: 0 }); const tie0 = (await capture(lab)).record; expect(frame(tie0, 'reliability_row_1').outputs.prediction).toBe(1);
  await edit(lab, { tau: .5, p1: .5 }); const half = (await capture(lab)).record; expect([frame(half, 'reliability_row_1').outputs.prediction, frame(half, 'reliability_row_1').outputs.bin]).toEqual([1, 1]);
});

test('IV65 constant half and three-quarter forecasts expose zero coarse-gap counterexamples — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); await edit(lab, { p0: .5, p1: .5, p2: .5, p3: .5, p4: .5, p5: .5 }); const half = (await capture(lab)).record;
  expect([half.outputs.fullAccuracy, half.outputs.fullBrier, half.outputs.fullCalibrationGap]).toEqual([.5, .25, 0]);
  expect(half.texts.fullBin0MemberIds).toEqual([]); expect(Object.keys(frame(half, 'reliability_full_bin0_finish').outputs)).toEqual(['n', 'sumP', 'sumY']);
  expect(half.tensors.some(t => t.id === 'reliability_full_bin0_Metrics')).toBe(false); await projected(lab, half);
  await edit(lab, { p0: .75, p1: .75, p2: .75, p3: .75, p4: .75, p5: .75 }); const threeQuarter = (await capture(lab)).record;
  expect([threeQuarter.outputs.fullAccuracy, threeQuarter.outputs.fullBrier, threeQuarter.outputs.fullCalibrationGap]).toEqual([.5, 5 / 16, .25]); await projected(lab, threeQuarter); await graded(lab, threeQuarter);
});

test('IV65 actual native negative-zero inputs retain copied WORDs and separate exposed zero arithmetic — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); await field(lab, 'p1').fill('-0'); const copy = (await capture(lab)).record;
  expect(Object.is(words(copy, 'Raw')[1], -0)).toBe(true); expect(Object.is(frame(copy, 'reliability_copy_1').outputs.effectiveP, -0)).toBe(true); expect(Object.is(frame(copy, 'reliability_row_1').outputs.residual, -0)).toBe(true); expect(Object.is(frame(copy, 'reliability_row_1').outputs.square, 0)).toBe(true);
  await edit(lab, { m: 2, blend: 0 }); const exposed = (await capture(lab)).record;
  expect(Object.is(frame(exposed, 'reliability_exposure_1').inputs.baseP, -0)).toBe(true);
  for (const key of ['delta', 'taint', 'effectiveP']) expect(Object.is(frame(exposed, 'reliability_exposure_1').outputs[key], 0)).toBe(true);
  await field(lab, 'blend').fill('-0'); const negativeBlend = (await capture(lab)).record;
  expect(Object.is(frame(negativeBlend, 'reliability_exposure_1').outputs.taint, -0)).toBe(true); expect(Object.is(frame(negativeBlend, 'reliability_exposure_1').outputs.effectiveP, -0)).toBe(true);
  await field(lab, 'tau').fill('-0'); const negativeTau = (await capture(lab)).record; expect(Object.is(words(negativeTau, 'Raw')[6], -0)).toBe(true);
  await field(lab, 'm').fill('-0'); const valueZero = await capture(lab); expect(Object.is(valueZero.state.m, -0)).toBe(true); expect(Object.is(words(valueZero.record, 'Raw')[7], 0)).toBe(true);
  await projected(lab, valueZero.record); // No DOM assignment, patched model or fabricated negative-zero output.
});

test('IV65 native 5e-324 preserves residual and bin-gap evidence when products underflow — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug);
  await edit(lab, { p0: 1, p1: '5e-324', p2: 0, p3: 1, p4: 1, p5: 0 }); const r = (await capture(lab)).record;
  const row = frame(r, 'reliability_row_1'); expect(row.outputs.residual).toBe(Number.MIN_VALUE); expect(Object.is(row.outputs.square, 0)).toBe(true); expect(row.outputs.squareUnderflow).toBe(1);
  expect(r.outputs.fullBrier).toBe(0); expect(r.outputs.fullMaxAbsoluteResidual).toBe(Number.MIN_VALUE); expect(r.outputs.fullSquareUnderflowCount).toBe(1); await projected(lab, r);
  await edit(lab, { p2: .5, p5: .5 }); const contribution = (await capture(lab)).record, bin = frame(contribution, 'reliability_full_bin0_finish');
  expect(bin.outputs.absoluteGap).toBe(Number.MIN_VALUE); expect(Object.is(bin.outputs.contribution, 0)).toBe(true); expect(bin.outputs.contributionUnderflow).toBe(1); expect(contribution.outputs.fullContributionUnderflowCount).toBe(1);
  await projected(lab, contribution); await graded(lab, contribution);
});

test('IV65 fresh omission retains a tiny square lost by rounded-total subtraction — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug);
  await edit(lab, { p0: 0, p1: '7.450580596923828e-9', p2: 0, p3: 1, p4: 1, p5: 0 }); const r = (await capture(lab)).record;
  expect(r.outputs.fullSSE).toBe(1); expect(frame(r, 'reliability_row_1').outputs.square).toBe(2 ** -54);
  expect(frame(r, 'reliability_full_loo_0_metrics').inputs.SSE).toBe(2 ** -54); expect(frame(r, 'reliability_full_loo_0_metrics').outputs.brier).toBeGreaterThan(0); await projected(lab, r);
});

test('IV65 EVERY default selected frame equation explanation operands live alias and whole-root invariance — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug), initial = await capture(lab), r = initial.record;
  const whole = await lab.locator('[data-iv65-cohort]').allTextContents(), legend = await questions(lab).nth(3).locator('legend').textContent();
  // Raw remains unchanged: admit once, inspect every saved selection, then fully recapture.
  for (let index = 0; index < r.steps.length; index++) {
    await lab.locator('#IV-65-trace').selectOption(String(index)); await selected(lab, r, index); await cleared(lab);
    expect(await lab.locator('[data-iv65-cohort]').allTextContents()).toEqual(whole); expect(await questions(lab).nth(3).locator('legend').textContent()).toBe(legend);
  }
  const final = await capture(lab); expect(transport(final.record)).toBe(transport(r)); expect(transport(final.state)).toBe(transport(initial.state));
});

test('IV65 five graders current WHOLE branches and edit reset seek clearing — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); let r = (await capture(lab)).record; await graded(lab, r);
  await open(lab.locator('[data-iv65-row-evidence]')); await expect(questions(lab).locator('input:checked')).toHaveCount(5);
  await lab.locator('#IV-65-trace').selectOption('1'); await cleared(lab); await graded(lab, r);
  await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await cleared(lab);
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await cleared(lab);
  for (const m of [5, 6, 4]) {
    await edit(lab, { m }); r = (await capture(lab)).record; await cleared(lab); await graded(lab, r);
    const prompt = await questions(lab).nth(3).locator('legend').textContent(); await lab.locator('#IV-65-trace').selectOption(String(r.steps.length - 1)); await cleared(lab);
    expect(await questions(lab).nth(3).locator('legend').textContent()).toBe(prompt); await graded(lab, r);
  }
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const reset = await capture(lab); expect(transport(reset.state)).toBe(transport(defaults)); await cleared(lab); await selected(lab, reset.record, 0);
});

test('IV65 empty fractional range and inactive-blend drafts withhold stale evidence and recover — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-65', slug); await capture(lab);
  const drafts: [string, string][] = [['p0', ''], ['m', '1.5'], ['m', '-1'], ['m', '7'], ['p1', '-.1'], ['p2', '1.1'], ['tau', '2'], ['blend', '2']];
  for (const [key, value] of drafts) {
    await field(lab, key).fill(value); await expect(lab.getByRole('alert')).toContainText(/INVALID_INPUT:/); await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true'); await expect(field(lab, key)).toHaveAttribute('aria-describedby', 'IV-65-error'); await absent(lab);
    await field(lab, key).fill(show(defaults[key as keyof typeof defaults])); const repaired = await capture(lab); expect(transport(repaired.state)).toBe(transport(defaults)); await cleared(lab);
  }
  for (const m of [0, 6]) {
    await edit(lab, { m }); await capture(lab); await field(lab, 'blend').fill(''); await absent(lab); await expect(lab.getByRole('alert')).toContainText('finite number');
    await field(lab, 'blend').fill('2'); await absent(lab); await expect(lab.getByRole('alert')).toContainText('finite number');
    await field(lab, 'blend').fill('0'); await capture(lab);
  }
  await field(lab, 'p0').fill(''); await absent(lab); await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const reset = await capture(lab); expect(transport(reset.state)).toBe(transport(defaults)); await cleared(lab);
});

test('IV65 native keyboard touch focus44px local captioned scroll three viewports explicit themes reduced motion — UNRUN', async ({ page, isMobile }) => {
  const lab = await openLab(page, 'IV-65', slug); await capture(lab);
  await field(lab, 'm').focus(); await field(lab, 'm').press('ArrowUp'); const keyboard = await capture(lab); expect(keyboard.state.m).toBe(1); await expect(field(lab, 'm')).toBeFocused();
  await lab.getByRole('button', { name: 'Reset example', exact: true }).focus(); await lab.getByRole('button', { name: 'Reset example', exact: true }).press('Enter'); await capture(lab);
  if (isMobile) {
    await field(lab, 'm').tap(); await field(lab, 'm').fill('4'); const touch = await capture(lab); expect(touch.state.m).toBe(4);
    await questions(lab).first().locator('.answer-option').nth(1).tap(); await expect(questions(lab).first().getByRole('status')).toContainText(/^Correct\. /);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).tap(); await capture(lab); await cleared(lab);
  }
  const prose = page.locator('.lesson-prose');
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const theme of ['light', 'dark']) {
      // Actual theme button, no injected theme/CSS or test-only controller.
      if (await page.locator('html').getAttribute('data-theme') !== theme) {
        await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter');
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').press('Enter');
      }
      const r = (await capture(lab)).record; await projected(lab, r);
      for (const details of await prose.locator('details').all()) await open(details);
      await pythonPanels(prose);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme); await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
      await expect(page.locator('html')).toHaveCSS('background-color', theme === 'light' ? 'rgb(246, 242, 233)' : 'rgb(23, 30, 32)');
      await expect(lab).toHaveCSS('background-color', theme === 'light' ? 'rgb(255, 253, 247)' : 'rgb(30, 40, 42)');
      for (const control of await lab.locator('.lab-controls input,#IV-65-trace,button,summary,.answer-option').all()) {
        if (!await control.isVisible()) continue;
        const box = await control.boundingBox(); expect(box).not.toBeNull(); expect(box!.height).toBeGreaterThanOrEqual(44);
      }
      for (const key of rawKeys) {
        const control = field(lab, key); await control.focus(); await expect(control).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'solid'); await expect(control).toHaveCSS('outline-width', '3px');
        await expect(lab.locator(`label[for="IV-65-${key}"]`)).toHaveCount(1);
      }
      const regions = lab.locator('.iv65-view .table-scroll');
      for (const region of await regions.all()) {
        await expect(region).toHaveAttribute('role', 'region'); await expect(region).toHaveAttribute('tabindex', '0');
        expect(await region.getAttribute('aria-label')).toBe(await region.locator('table > caption').textContent());
        expect(await region.locator('thead th').evaluateAll(nodes => nodes.every(node => node.getAttribute('scope') === 'col'))).toBe(true);
        expect(await region.locator('tbody tr').evaluateAll(nodes => nodes.every(node => node.querySelector('th[scope="row"]') !== null))).toBe(true);
        await region.focus(); await expect(region).toBeFocused(); await expect(region).toHaveCSS('outline-width', '3px');
        if (await region.evaluate(node => node.scrollWidth > node.clientWidth)) {
          await region.press('Home'); await region.press('ArrowRight'); await expect.poll(() => region.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
        }
      }
      const tables = await prose.locator('table').evaluateAll(nodes => nodes.map(table => {
        const region = table.closest('.table-scroll'); const box = region?.getBoundingClientRect();
        return { contained: !!region, scroll: region ? getComputedStyle(region).overflowX : '', left: box?.left, right: box?.right };
      }));
      expect(tables.length).toBeGreaterThan(0);
      for (const table of tables) { expect(table.contained).toBe(true); expect(['auto', 'scroll']).toContain(table.scroll); expect(table.left).toBeGreaterThanOrEqual(0); expect(table.right).toBeLessThanOrEqual(viewport.width); }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.emulateMedia({ reducedMotion: 'reduce' }); expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
      for (const node of await lab.locator('input,select,button,.table-scroll,.equation').all()) {
        await expect(node).toHaveCSS('animation-name', 'none'); await expect(node).toHaveCSS('transition-duration', '0s'); await expect(node).toHaveCSS('scroll-behavior', 'auto');
      }
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const final = (await capture(lab)).record; expect(transport(final)).toBe(transport(r));
    }
  }
});

test('IV65 separate production root OR subpath campaign actual prerequisites ONE island THREE complete Python panels — UNRUN', async ({ page, baseURL }) => {
  if (!baseURL) throw Error('Owner must supply this production campaign URL at / or /neural-networks/.');
  const base = new URL(baseURL); expect(['/', '/neural-networks/']).toContain(base.pathname);
  const lab = await openLab(page, 'IV-65', slug); await capture(lab);
  expect(new URL(page.url()).pathname).toBe(new URL(`chapters/${slug}/`, base).pathname);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Evaluating LLMs, Leakage and Reliability');
  await expect(page.locator('.lesson-prose astro-island')).toHaveCount(1); await expect(page.locator('.lesson-lab')).toHaveCount(1);
  const prose = page.locator('.lesson-prose'); await expect(prose.locator('.exercises > fieldset')).toHaveCount(5);
  await expect(prose.getByRole('link', { name: 'IV-58 — Alignment, Safety and Evaluation Limits', exact: true })).toHaveAttribute('href', new URL('chapters/alignment-safety-and-evaluation-limits/', base).pathname);
  const bookII = process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/';
  const bookIII = process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/';
  for (const [name, chapter, origin] of [
    ['III-35 — Cross-Validation and Hyperparameter Tuning', 'cross-validation-hyperparameter-tuning', bookIII],
    ['III-39 — Reproducibility and Numerical Reliability', 'reproducibility-numerical-reliability', bookIII],
    ['I.8 — Indexed quantities and summation', 'summation', bookII],
    ['IV.11 — Expectation', 'expectation', bookII],
    ['VIII.1 — Floating-point representation', 'floating-point-representation', bookII],
    ['VIII.2 — Rounding and representation error', 'rounding-representation-error', bookII],
    ['VIII.5 — Overflow and underflow', 'overflow-underflow', bookII],
  ]) {
    const links = prose.getByRole('link', { name, exact: true }); expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) await expect(link).toHaveAttribute('href', new URL(`chapters/${chapter}/`, origin.endsWith('/') ? origin : origin + '/').href);
  }
  await pythonPanels(prose);
  await page.goto('contents/'); await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-65');
  const link = page.getByRole('link', { name: 'Evaluating LLMs, Leakage and Reliability', exact: true });
  await expect(link).toHaveAttribute('href', new URL(`chapters/${slug}/`, base).pathname); await link.click(); await capture(lab);
  // Running this once covers ONLY the actual base above. Owner must run the OTHER edition separately.
});

test('IV65 real installed-edition offline FULL recapture edits all grader branches invalid recovery and panels — UNRUN', async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Owner must supply a production installed-edition campaign URL.');
  const base = new URL(baseURL); expect(['/', '/neural-networks/']).toContain(base.pathname);
  const external: string[] = []; page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) external.push(url.href); });
  const lab = await openLab(page, 'IV-65', slug); await capture(lab); await pythonPanels(page.locator('.lesson-prose'));
  await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  expect(new URL(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)).pathname).toBe(base.pathname);
  const online = await capture(lab); await context.setOffline(true);
  try {
    await page.reload(); expect(await page.evaluate(() => navigator.onLine)).toBe(false); const offline = await capture(lab);
    expect(transport(offline.record)).toBe(transport(online.record)); expect(transport(offline.state)).toBe(transport(online.state)); await projected(lab, offline.record); await graded(lab, offline.record);
    for (const patch of [{ m: 4, blend: 1 }, { m: 5, blend: 0 }, { m: 6, blend: 1 }]) {
      await edit(lab, patch); const r = (await capture(lab)).record; await projected(lab, r); await graded(lab, r);
    }
    await field(lab, 'blend').fill(''); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const reset = await capture(lab);
    expect(transport(reset.state)).toBe(transport(defaults)); await projected(lab, reset.record); await graded(lab, reset.record); await pythonPanels(page.locator('.lesson-prose'));
    expect(external).toEqual([]); expect(await page.evaluate(() => navigator.onLine)).toBe(false);
    expect(transport((await capture(lab)).record)).toBe(transport(reset.record));
  } finally { await context.setOffline(false); }
});
