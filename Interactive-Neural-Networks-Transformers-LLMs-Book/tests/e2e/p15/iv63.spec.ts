// SOURCE ONLY — FluxGeo HOLD. ALL checks UNRUN. No model/UI runtime imports.
import { test, expect, type Locator } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { openLab } from '../p01/support';
import { transport } from '../../unit/p13/float_support';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';

test.setTimeout(240_000); // Future owner-run budget, never an observed timing.
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'quantization-and-numerical-approximation';
const defaults = { bits: 2, mode: 0, clip: 2, w00: -1, w01: .25, w10: 0, w11: .5, w20: 2, w21: .75, x0: 1, x1: 2, x2: -1 };
const rawKeys = Object.keys(defaults);
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const arrayText = (values: (number | boolean)[]) => `[${values.map(show).join(', ')}]`;
const field = (lab: Locator, key: string) => lab.locator(`#IV-63-${key}`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const tensor = (r: DefinedTextResult, suffix: string) => r.tensors.find(t => t.id === `quantization_${suffix}`)!;
const values = (r: DefinedTextResult, suffix: string) => tensor(r, suffix).values as number[];
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) { const summary = details.locator(':scope > summary'); await summary.focus(); await summary.press('Enter'); }
}
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) {
    const control = field(lab, key), group = control.locator('xpath=ancestor::details[@data-control-group]');
    if (await group.count()) await open(group);
    if (key === 'bits' || key === 'mode') await control.selectOption(String(value));
    else await control.fill(typeof value === 'number' ? show(value) : value);
  }
}
function verify(packet: unknown) {
  // Future execution ONLY after human clearance: actual same-browser DOM is the baseline.
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p15/iv63_exact.py'), '--verify', '-'], {
    cwd: ROOT, input: transport(packet), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 60_000,
  });
  expect(query.error).toBeUndefined();
  return { query, report: JSON.parse(query.stdout) };
}
async function capture(lab: Locator, expected: TextState): Promise<DefinedTextResult> {
  await expect(lab.locator('[data-quantization-root]')).toHaveCount(1);
  for (const selector of ['.trace-start', '.tensor-inspector', '[data-quantization-storage]', '[data-quantization-operations]']) await open(lab.locator(selector));
  const actual = await lab.evaluate(element => {
    const text = (node: Element | null) => { if (!node) throw Error('Missing IV63 DOM evidence'); return node.textContent ?? ''; };
    const number = (node: Element | null): number | boolean => {
      const raw = text(node); if (raw === 'true' || raw === 'false') return raw === 'true';
      if (!raw.trim() || !Number.isFinite(Number(raw))) throw Error('Empty/nonfinite DOM number');
      return Number(raw); // Retains '-0'; booleans never become 0/1.
    };
    const map = (dl: Element | null): Record<string, number> => {
      if (!dl) throw Error('Missing complete numeric map');
      const pairs = [...dl.querySelectorAll(':scope > div')].map(row => {
        const value = number(row.querySelector('dd')); if (typeof value !== 'number') throw Error('Boolean scalar map operand');
        return [text(row.querySelector('dt')), value] as const;
      });
      if (new Set(pairs.map(([key]) => key)).size !== pairs.length) throw Error('Duplicate numeric key');
      return Object.fromEntries(pairs);
    };
    if (element.querySelector('[role="alert"]') || element.querySelectorAll('[data-quantization-root]').length !== 1) throw Error('Root is not defined');
    const state = map(element.querySelector('.trace-start dl'));
    const metadata = element.querySelectorAll('.tensor-inspector > dl.text-metadata');
    if (metadata.length !== 2) throw Error('Missing all root outputs/texts');
    const outputs = map(metadata[0]), rows = [...metadata[1].querySelectorAll(':scope > div')];
    if (new Set(rows.map(row => text(row.querySelector('dt')))).size !== rows.length) throw Error('Duplicate text key');
    const texts = Object.fromEntries(rows.map(row => [text(row.querySelector('dt')), JSON.parse(text(row.querySelector('dd')))]));
    const steps = [...element.querySelectorAll('[data-quantization-operations] > article[data-quantization-step]')].map(node => {
      const lists = node.querySelectorAll('.operation-flow dl'); if (lists.length !== 2) throw Error('Incomplete operation operands');
      return { id: node.getAttribute('data-quantization-step')!, label: text(node.querySelector('[data-quantization-step-label]')), equation: text(node.querySelector('[data-quantization-step-equation]')), explanation: text(node.querySelector('[data-quantization-step-explanation]')), inputs: map(lists[0]), outputs: map(lists[1]) };
    });
    // Scope to the COMPLETE original-order list: group/raw views repeat tensors.
    const tensors = [...element.querySelectorAll('[data-quantization-storage] > article[data-quantization-tensor]')].map(node => {
      const cells = [...node.querySelectorAll('[data-quantization-cell]')];
      const id = node.getAttribute('data-quantization-tensor')!;
      for (const [index, cell] of cells.entries()) {
        if (cell.getAttribute('data-storage-index') !== String(index) || cell.getAttribute('data-quantization-cell') !== `${id}:${index}`) throw Error('Wrong saved storage index/order');
      }
      return { id, shape: JSON.parse(node.getAttribute('data-quantization-shape')!), axes: JSON.parse(node.getAttribute('data-quantization-axes')!), dtype: node.getAttribute('data-quantization-dtype')!, values: cells.map(number), provenance: text(node.querySelector('[data-quantization-provenance]')), precision: Number(node.getAttribute('data-quantization-precision')) };
    });
    return { state, record: { status: 'defined', outputs, steps, tensors, texts } };
  }) as { state: TextState; record: DefinedTextResult };
  const { query, report } = verify(actual);
  expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-63', scope: 'complete-ordered-public-record', frames: actual.record.steps.length, tensors: actual.record.tensors.length, outputs: Object.keys(actual.record.outputs).length, texts: Object.keys(actual.record.texts).length });
  // Complete independent binding ABOVE precedes ALL numerical/projection/quiz claims.
  expect(Object.keys(actual.state)).toEqual(rawKeys); expect(transport(actual.state)).toBe(transport(expected));
  expect(Object.keys(actual.record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  return actual.record;
}

const questionIds = ['iv63-zero-point-vocabulary', 'iv63-default-half-code-output', 'iv63-clip-three-error-references', 'iv63-cancellation-counterexample', 'iv63-current-whole-output-error'];
const branch = (r: DefinedTextResult) => values(r, 'output_total_Summary')[1] === 0 ? 0 : values(r, 'output_total_Summary')[0] === 0 ? 1 : 2;
const frame = (r: DefinedTextResult, id: string) => r.steps.find(s => s.id === id)!;
const zeroWeights = { w00: 0, w01: 0, w10: 0, w11: 0, w20: 0, w21: 0 };
const tinyState = { ...defaults, ...zeroWeights, w10: Number.MIN_VALUE, w20: 3e-323, x0: 0, x1: 1, x2: 0 };
const cancellation = { ...defaults, w01: -.5, w10: .5, w11: .25, w21: 1 };
function evidence(r: DefinedTextResult) {
  return `Saved original_Y=${arrayText(values(r, 'original_Y'))}; clipped_Y=${arrayText(values(r, 'clipped_Y'))}; reconstructed_Y=${arrayText(values(r, 'reconstructed_Y'))}; output_total_Summary [sse,maxAbs]=${arrayText(values(r, 'output_total_Summary'))}; output_total_SquaredUnderflow=${arrayText(values(r, 'output_total_SquaredUnderflow'))}.`;
}
async function graded(lab: Locator, r: DefinedTextResult) {
  expect(await questions(lab).evaluateAll(nodes => nodes.map(node => node.getAttribute('data-question')))).toEqual(questionIds);
  const answers = [1, 2, 0, 1, branch(r)];
  const fixedPrompts = [
    'Fixed default global worksheet: bits=2, mode=0, clip=2, W=[[-1,1/4],[0,1/2],[2,3/4]], x=[1,2,-1]. How can unsigned code 0 represent weight -1?',
    'Fixed default global worksheet: bits=2, mode=0, clip=2, W=[[-1,1/4],[0,1/2],[2,3/4]], x=[1,2,-1]. What happens to W[1,1]=1/2, and what is reconstructed output column1?',
    'Fixed clipping intervention: default W=[[-1,1/4],[0,1/2],[2,3/4]], x=[1,2,-1], bits=2, mode=0, clip=3/4. In order, what are yClipped-yOriginal, yReconstructed-yClipped and yReconstructed-yOriginal?',
    'Fixed changed-matrix worksheet: W=[[-1,-1/2],[1/2,1/4],[2,1]], x=[1,2,-1], bits=2, clip=2. What happens when mode changes from global0 to per-output1?',
  ];
  const fixedFeedback = ['Here s=1 and z=1', 'RNE(1/2)=0', 'output SSEs are 9/4,0,9/4', 'weight SSE improves from9/16 to5/16'];
  const dynamicOptions = ['The saved total output maxAbs is zero: numeric output agreement for this input', 'The saved total output SSE is zero but maxAbs is positive: squared residuals underflowed', 'The saved total output SSE is positive: the stored squared-error aggregate is nonzero'];
  const raw = values(r, 'Raw'), description = (r.texts.rawFields as string[]).map((key, i) => `${key}=${show(raw[i])}`).join(', ');
  for (let i = 0; i < 5; i++) {
    const q = questions(lab).nth(i), radios = q.getByRole('radio'); await expect(radios).toHaveCount(3);
    await expect(q.locator('legend')).toHaveText(i < 4 ? `${i + 1}. ${fixedPrompts[i]}` : `5. Current WHOLE saved root: ${description}. ${evidence(r)} Which statement describes this saved total output error? Read these saved values, independently of the selected trace step.`);
    if (i === 4) await expect(q.locator('.answer-option')).toHaveText(dynamicOptions);
    for (let choice = 0; choice < 3; choice++) {
      await expect(radios.nth(choice)).toHaveAttribute('name', `IV-63-${questionIds[i]}`); await radios.nth(choice).check();
      await expect(q.getByRole('status')).toContainText(choice === answers[i] ? /^Correct\. / : /^Try again\. /);
      await expect(q.getByRole('status')).toContainText(i < 4 ? fixedFeedback[i] : evidence(r));
    }
    await radios.nth(answers[i]).check();
  }
}
async function selected(lab: Locator, r: DefinedTextResult, index: number) {
  const s = r.steps[index], trace = lab.locator('.trace');
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', s.id); await expect(lab.locator('[data-selected-step]')).toHaveText(s.label);
  await expect(trace.locator(':scope > .equation')).toHaveText(s.equation); await expect(trace.locator(':scope > p').nth(1)).toHaveText(s.explanation);
  for (const [i, side] of (['inputs', 'outputs'] as const).entries()) {
    expect(await trace.locator('.operation-flow dl').nth(i).locator(':scope > div').evaluateAll(rows => rows.map(row => [row.querySelector('dt')!.textContent, row.querySelector('dd')!.textContent]))).toEqual(Object.entries(s[side]).map(([key, value]) => [key, show(value)]));
  }
  const live = lab.locator('[data-quantization-live]'); await expect(live).toHaveAttribute('aria-live', 'polite'); await expect(live).toHaveAttribute('aria-atomic', 'true');
  await expect(live).toHaveText(`Saved whole outputs: original ${arrayText(values(r, 'original_Y'))}; clipped ${arrayText(values(r, 'clipped_Y'))}; reconstructed ${arrayText(values(r, 'reconstructed_Y'))}. Total output SSE,maxAbs ${arrayText(values(r, 'output_total_Summary'))}; squared-underflow flags ${arrayText(values(r, 'output_total_SquaredUnderflow'))}. Selected saved step ${s.id}. ${s.label}. Equation: ${s.equation}. ${s.explanation} Inputs: ${Object.entries(s.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Outputs: ${Object.entries(s.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.`);
  await expect(lab.locator('[data-quantization-operations] [aria-current="step"]')).toHaveAttribute('data-quantization-step', s.id);
}
async function projected(lab: Locator, r: DefinedTextResult) {
  const groups = r.outputs.groups, H = r.tensors.filter(t => /_ZeroGroup$/.test(t.id) && t.values[0] === 0).length, M = (groups === 1 ? 6 : 3) * H;
  expect(r.steps).toHaveLength(63 + 3 * groups + H); expect(r.tensors).toHaveLength(55 + 7 * groups + 4 * H);
  expect(r.tensors.reduce((sum, t) => sum + t.values.length, 0)).toBe(302 + 12 * groups + 3 * H + 5 * M);
  expect(Object.keys(r.outputs)).toHaveLength(279 + 9 * groups + 3 * H + 4 * M); expect(Object.keys(r.texts)).toHaveLength(23);
  expect(r.texts.rawFields).toEqual(rawKeys); expect([r.outputs.expCalls, r.outputs.sqrtCalls, r.outputs.nativeElementaryCalls]).toEqual([0, 0, 0]);
  const primary = ['bits', 'mode', 'inputFeatures', 'outputFeatures', 'groups', 'codeMax', 'clipped', 'saturated', 'lowEndpoint', 'highEndpoint', 'zeroPointCode', 'expCalls', 'sqrtCalls', 'nativeElementaryCalls', 'frames', 'tensorCount'];
  const aliases: string[] = [];
  for (const s of r.steps) {
    expect(Object.keys(s)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(s.outputs)) { const alias = `${s.id}_${key}`; aliases.push(alias); expect(Object.is(r.outputs[alias], value)).toBe(true); }
  }
  expect(Object.keys(r.outputs)).toEqual([...primary, ...aliases]);
  for (const t of r.tensors) { expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']); expect(t.values.length).toBeGreaterThan(0); expect(t.shape.every(n => n > 0)).toBe(true); }
  // Bind the independent house duplicate too, AFTER complete admission of the stable storage list.
  const inspector = await lab.locator('.tensor-inspector > .tensor').evaluateAll(nodes => nodes.map(node => ({
    id: node.querySelector('h3')!.textContent,
    metadata: node.querySelector(':scope > p')!.textContent,
    cells: [...node.querySelectorAll('tbody tr')].map(row => [row.querySelector('th')!.textContent, row.querySelector('td')!.textContent]),
  })));
  expect(inspector).toEqual(r.tensors.map(t => ({ id: t.id, metadata: `${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · ${t.dtype} · precision ${t.precision} · ${t.provenance}`, cells: t.values.map((v, i) => [String(i), show(v)]) })));
  await duplicateTensors(lab, r);
  const stored = await lab.locator('[data-quantization-storage] > [data-quantization-tensor]').evaluateAll(nodes => nodes.map(node => ({
    id: node.getAttribute('data-quantization-tensor'), label: node.querySelector('h4')!.textContent, metadata: node.querySelector(':scope > p')!.textContent,
  })));
  expect(stored).toEqual(r.tensors.map(t => ({ id: t.id, label: t.id, metadata: `Shape [${t.shape.join(', ')}] · ${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · ${t.dtype} · declared display precision ${t.precision}` })));
  for (const [suffix, selector] of [['original_Y', 'original-y'], ['clipped_Y', 'clipped-y'], ['reconstructed_Y', 'reconstructed-y']]) await expect(lab.locator(`[data-quantization-${selector}]`)).toHaveText(arrayText(values(r, suffix)));
  await expect(lab.locator('[data-quantization-output-sse]')).toHaveText(show(values(r, 'output_total_Summary')[0]));
  await expect(lab.locator('[data-quantization-output-maxabs]')).toHaveText(show(values(r, 'output_total_Summary')[1]));
  const rows = (selector: string) => lab.locator(selector).evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll(':scope > th,:scope > td')].map(cell => cell.textContent)));
  expect(await rows('[data-quantization-weight]')).toEqual(['[0,0]', '[0,1]', '[1,0]', '[1,1]', '[2,0]', '[2,1]'].map((cell, i) => [cell, show(values(r, 'WOriginal')[i]), show(values(r, 'WClipped')[i]), show(values(r, 'WReconstructed')[i]), show(values(r, 'CellGroups')[i]), show(values(r, 'Codes')[i]), show(values(r, 'ClipFlags')[i]), arrayText(values(r, 'CodeFlags').slice(4 * i, 4 * i + 4))]));
  await open(lab.locator('[data-quantization-raw]'));
  expect(await rows('[data-quantization-raw-field]')).toEqual(rawKeys.map((key, i) => [key, show(values(r, 'Raw')[i])]));
  const policies = r.texts.groupPolicies as string[];
  for (let g = 0; g < groups; g++) {
    const section = lab.locator(`[data-quantization-group="${g}"]`); await expect(section).toContainText(policies[g]); await open(section.locator(':scope > details'));
    expect(await section.locator('[data-quantization-tensor]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-quantization-tensor')))).toEqual(r.tensors.filter(t => t.id.startsWith(`quantization_g${g}_`)).map(t => t.id));
    const fit = values(r, `g${g}_Calibration`);
    expect(await rows(`[data-quantization-group="${g}"] > .table-scroll tbody tr`)).toEqual([...(r.texts.calibrationFields as string[]).map((key, i) => [key, show(fit[i])]), ['zeroGroup (1=assigned zero policy)', show(values(r, `g${g}_ZeroGroup`)[0])], ['zeroPoint', show(values(r, `g${g}_ZeroPoint`)[0])]]);
  }
  const uncomputed = r.texts.uncomputed as string[]; await expect(lab.locator('[data-quantization-uncomputed]')).toHaveCount(uncomputed.length ? 1 : 0);
  if (uncomputed.length) expect(await lab.locator('[data-quantization-uncomputed] li').allTextContents()).toEqual(uncomputed);
  expect(await rows('[data-quantization-affine]')).toEqual((r.texts.affinePaths as string[]).flatMap(path => [0, 1].map(j => [String(j), arrayText([0, 2, 4].map(i => values(r, `${path}_Products`)[i + j])), arrayText([0, 2, 4].map(i => values(r, `${path}_Partials`)[i + j])), show(values(r, `${path}_Y`)[j])])));
  for (const kind of ['weight', 'output']) for (const family of r.texts.errorFamilies as string[]) {
    const prefix = `${kind}_${family}`, details = lab.locator(`[data-quantization-error="${prefix}"]`), summary = values(r, `${prefix}_Summary`);
    await open(details); await expect(details.locator(':scope > summary')).toHaveText(`${kind} ${family}: saved SSE=${show(summary[0])}; maxAbs=${show(summary[1])}`);
    expect(await rows(`[data-quantization-error="${prefix}"] tbody tr`)).toEqual(values(r, `${prefix}_Difference`).map((v, i) => [String(i), show(v), show(values(r, `${prefix}_Squares`)[i]), show(values(r, `${prefix}_Absolute`)[i]), show(values(r, `${prefix}_SquaredUnderflow`)[i]), show(values(r, `${prefix}_ReductionPartials`)[2 * i]), show(values(r, `${prefix}_ReductionPartials`)[2 * i + 1])]));
  }
  for (const key of ['limitsPolicy', 'roundingPolicy', 'zeroPolicy', 'arithmeticPolicy', 'errorPolicy', 'rawPolicy', 'summaryPolicy', 'tracePolicy']) await expect(lab.locator('[data-quantization-root]')).toContainText(r.texts[key] as string);
}
async function absent(lab: Locator) {
  for (const selector of ['[data-quantization-root]', '.numeric-summary', '.trace-start', '.trace', '.tensor-inspector', '.exercises', '[data-quantization-storage]', '[data-quantization-operations]']) await expect(lab.locator(selector)).toHaveCount(0);
}
async function modelFault(lab: Locator, expected: TextState) {
  // Whole unavailable root is exposed as alert text only; no fictitious helper-prefix capture.
  const actual = await lab.evaluate(element => {
    const state = Object.fromEntries([...element.querySelectorAll('.lab-controls input,.lab-controls select')].map(node => [node.getAttribute('name')!, Number((node as HTMLInputElement).value)]));
    const alert = element.querySelector('[role="alert"]'); if (!alert) throw Error('Missing typed fault');
    const text = alert.textContent ?? '', separator = text.indexOf(': '); if (separator < 0) throw Error('Missing fault code/reason');
    return { state, record: { status: 'unavailable', code: text.slice(0, separator), reason: text.slice(separator + 2) } };
  });
  const { query, report } = verify(actual); expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']); expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-63', scope: 'complete-unavailable-record', code: 'UNAVAILABLE' });
  expect(transport(actual.state)).toBe(transport(expected)); await expect(lab.getByRole('alert')).toHaveText('UNAVAILABLE: A nonzero calibration span produced a zero scale; choose a larger span or fewer bits.'); await absent(lab);
}
async function pythonPanels(prose: Locator) {
  const panels = prose.locator('details.python-source'); await expect(panels).toHaveCount(3);
  for (const [i, file] of ['decoder_reference.py', 'quantization_reference.py', 'iv63.py'].entries()) {
    const panel = panels.nth(i); await open(panel); await expect(panel.locator('pre')).toHaveAttribute('tabindex', '0');
    expect(await panel.locator('pre code.language-python').textContent()).toBe(readFileSync(resolve(ROOT, 'code/python/p15', file), 'utf8'));
  }
}

test('IV63 complete default root and independent rejection of damaged same-browser evidence — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug), r = await capture(lab, defaults);
  expect([r.steps.length, r.tensors.length, r.tensors.reduce((n, t) => n + t.values.length, 0), Object.keys(r.outputs).length, Object.keys(r.texts).length]).toEqual([67, 66, 347, 315, 23]);
  expect(values(r, 'Codes')).toEqual([0, 1, 1, 1, 3, 2]); expect(values(r, 'WReconstructed')).toEqual([-1, 0, 0, 0, 2, 1]);
  expect(values(r, 'original_Y')).toEqual([-3, .5]); expect(values(r, 'reconstructed_Y')).toEqual([-3, -1]);
  expect(values(r, 'weight_total_Summary')).toEqual([.375, .5]); expect(values(r, 'output_total_Summary')).toEqual([2.25, 1.5]);
  await projected(lab, r); await selected(lab, r, 0); await graded(lab, r);
  expect(transport({ words: [-0, 0], flags: [true, false], index: 0 })).toBe('{"words":[-0.0,0],"flags":[true,false],"index":0}');
  // Supplied complete baseline was admitted FIRST; no generated public gold.
  const mutations: ((changed: DefinedTextResult) => void)[] = [
    changed => { changed.steps.reverse(); }, changed => { changed.tensors.reverse(); },
    changed => { changed.outputs = Object.fromEntries(Object.entries(changed.outputs).reverse()); },
    changed => { changed.texts = Object.fromEntries(Object.entries(changed.texts).reverse()); },
    changed => { changed.steps[0].label += ' altered'; }, changed => { changed.steps[0].equation += ' altered'; }, changed => { changed.steps[0].explanation += ' altered'; },
    changed => { changed.steps[0].inputs = Object.fromEntries(Object.entries(changed.steps[0].inputs).reverse()); },
    changed => { tensor(changed, 'Raw').values[5] = -0; }, changed => { tensor(changed, 'Codes').values[0] = true; },
    changed => { tensor(changed, 'WOriginal').shape = [2, 3]; }, changed => { tensor(changed, 'WOriginal').axes.reverse(); },
    changed => { tensor(changed, 'Codes').dtype = 'float64'; }, changed => { tensor(changed, 'X').precision = 0; },
    changed => { tensor(changed, 'X').provenance += ' altered'; }, changed => { tensor(changed, 'X').values[0] = 1.0000000000000002; },
    changed => { changed.outputs.quantization_original_0_0_product = 0; }, changed => { delete changed.texts.zeroPolicy; }, changed => { changed.tensors.pop(); },
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(r); mutate(changed); expect(transport(changed)).not.toBe(transport(r));
    const { query, report } = verify({ state: defaults, record: changed }); expect(query.status, query.stderr || query.stdout).toBe(1);
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']); expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-63'); expect(report.code).toEqual(expect.any(String)); expect(report.reason).toEqual(expect.any(String));
  }
});

test('IV63 all twelve controls two exact menus ten continuous fields and nine signed-zero operands — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults);
  await expect(lab.locator('.lab-controls select')).toHaveCount(2); await expect(lab.locator('.lab-controls input[type="number"]')).toHaveCount(10);
  expect(await field(lab, 'bits').locator('option').evaluateAll(nodes => nodes.map(n => [(n as HTMLOptionElement).value, n.textContent]))).toEqual([['2', '2 bits'], ['3', '3 bits'], ['4', '4 bits'], ['8', '8 bits']]);
  expect(await field(lab, 'mode').locator('option').allTextContents()).toEqual(['0: one group for the whole tensor', '1: one group per output column']);
  for (const bits of [2, 3, 4, 8]) for (const mode of [0, 1]) {
    const state = { ...defaults, bits, mode }; await edit(lab, state); await projected(lab, await capture(lab, state));
  }
  for (const key of rawKeys.slice(2)) {
    const lower = key === 'clip' ? .25 : -4, upper = 4;
    await expect(field(lab, key)).toHaveAttribute('min', String(lower)); await expect(field(lab, key)).toHaveAttribute('max', '4'); await expect(field(lab, key)).toHaveAttribute('step', 'any');
    for (const value of key === 'clip' ? [lower, .8125, upper] : [lower, .3125, upper, -0]) {
      const state = { ...defaults, [key]: value }; await edit(lab, state); const r = await capture(lab, state);
      expect(Object.is(values(r, 'Raw')[rawKeys.indexOf(key)], value)).toBe(true); await expect(field(lab, key)).toHaveValue(show(value));
    }
  }
});

test('IV63 global versus per-output default complete variable inventories and zero numeric output error — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug), global = await capture(lab, defaults); await projected(lab, global);
  const state = { ...defaults, mode: 1 }; await edit(lab, state); const channel = await capture(lab, state); await projected(lab, channel);
  expect([channel.steps.length, channel.tensors.length, channel.tensors.reduce((n, t) => n + t.values.length, 0), Object.keys(channel.outputs).length]).toEqual([71, 77, 362, 327]);
  expect(values(channel, 'g0_Calibration')).toEqual([-1, 2, 3, 1]); expect(values(channel, 'g1_Calibration')).toEqual([0, .75, .75, .25]);
  expect(values(channel, 'Codes')).toEqual([0, 1, 1, 2, 3, 3]); expect(values(channel, 'reconstructed_Y')).toEqual([-3, .5]);
  for (const kind of ['weight', 'output']) for (const family of ['clipping', 'quantization', 'total']) expect(values(channel, `${kind}_${family}_Summary`)).toEqual([0, 0]);
  expect(branch(channel)).toBe(0); await graded(lab, channel);
});

test('IV63 clip .75 preserves three independent affine paths and all six error families — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults); const state = { ...defaults, clip: .75 }; await edit(lab, state); const r = await capture(lab, state);
  expect(values(r, 'WClipped')).toEqual([-.75, .25, 0, .5, .75, .75]); expect(values(r, 'Codes')).toEqual([0, 2, 2, 3, 3, 3]);
  expect(values(r, 'WReconstructed')).toEqual([-1, 0, 0, .5, .5, .5]); expect(values(r, 'ClipFlags')).toEqual([1, 0, 0, 0, 1, 0]);
  expect([r.outputs.clipped, r.outputs.saturated, r.outputs.lowEndpoint, r.outputs.highEndpoint]).toEqual([2, 2, 1, 3]);
  expect(values(r, 'original_Y')).toEqual([-3, .5]); expect(values(r, 'clipped_Y')).toEqual([-1.5, .5]); expect(values(r, 'reconstructed_Y')).toEqual([-1.5, .5]);
  expect(values(r, 'weight_clipping_Summary')).toEqual([1.625, 1.25]); expect(values(r, 'weight_quantization_Summary')).toEqual([.25, .25]); expect(values(r, 'weight_total_Summary')).toEqual([2.375, 1.5]);
  expect(values(r, 'output_clipping_Difference')).toEqual([1.5, 0]); expect(values(r, 'output_quantization_Difference')).toEqual([0, 0]); expect(values(r, 'output_total_Difference')).toEqual([1.5, 0]);
  await projected(lab, r); await graded(lab, r);
});

test('IV63 negative half ties round before zero-point addition and stored scale rounds quotient before RNE — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug), start = await capture(lab, defaults);
  expect(frame(start, 'quantization_g0_quantize_3').outputs).toMatchObject({ scaled: .5, rounded: 0, candidate: 1, code: 1, reconstructed: 0 });
  const halves = { ...defaults, ...zeroWeights, w00: -1.5, w01: -.5, w10: .5, w11: 1.5 }; await edit(lab, halves); const r = await capture(lab, halves);
  expect(values(r, 'g0_Calibration')).toEqual([-1.5, 1.5, 3, 1]);
  expect([0, 1, 2, 3].map(i => frame(r, `quantization_g0_quantize_${i}`).outputs.rounded)).toEqual([-2, 0, 0, 2]); await projected(lab, r);
  const widerHalves = { ...defaults, bits: 3, clip: 4, w00: -3.5, w01: -2.5, w10: -1.5, w11: .5, w20: 2.5, w21: 3.5 };
  await edit(lab, widerHalves); const w = await capture(lab, widerHalves);
  expect(values(w, "g0_Calibration")).toEqual([-3.5, 3.5, 7, 1]);
  expect([0, 1, 2, 3, 4, 5].map(i => frame(w, `quantization_g0_quantize_${i}`).outputs.rounded)).toEqual([-4, -2, -2, 0, 2, 4]); await projected(lab, w);
  const boundary = { ...defaults, ...zeroWeights, w10: .9999999999999999, w20: 2, x0: 0, x1: 1, x2: 0 }; await edit(lab, boundary); const b = await capture(lab, boundary);
  expect(values(b, 'g0_Scaled')[2]).toBe(1.5); expect(values(b, 'Codes')).toEqual([0, 0, 2, 0, 3, 0]);
  expect(values(b, 'WReconstructed')[2]).toBe(1.3333333333333333); await projected(lab, b); await graded(lab, b);
});

test('IV63 both all-zero grouping branches omit exactly four arithmetic tensors per group with explicit reasons — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults);
  for (const mode of [0, 1]) {
    const state = { ...defaults, ...zeroWeights, mode, w00: -0, w11: -0, x0: -0 }; await edit(lab, state); const r = await capture(lab, state); await projected(lab, r);
    expect([r.steps.length, r.tensors.length, r.tensors.reduce((n, t) => n + t.values.length, 0), Object.keys(r.outputs).length]).toEqual(mode === 0 ? [66, 62, 314, 288] : [69, 69, 326, 297]);
    expect(Object.is(values(r, 'WOriginal')[0], -0)).toBe(true); expect(Object.is(values(r, 'WClipped')[3], -0)).toBe(true);
    expect(values(r, 'WReconstructed').every(v => Object.is(v, 0))).toBe(true); expect(branch(r)).toBe(0);
    for (let g = 0; g <= mode; g++) {
      expect(values(r, `g${g}_ZeroGroup`)).toEqual([1]); expect(values(r, `g${g}_Calibration`)[3]).toBe(1);
      for (const suffix of ['ZeroPointOperands', 'RoundedZero', 'Scaled', 'IntegerStages']) {
        expect(r.tensors.some(t => t.id === `quantization_g${g}_${suffix}`)).toBe(false);
        expect(r.texts.uncomputed).toContain(`quantization_g${g}_${suffix}: omitted because this all-zero group assigns policy values without the corresponding arithmetic.`);
      }
      expect(r.steps.some(s => s.id === `quantization_g${g}_scale`)).toBe(false);
    }
    await graded(lab, r);
  }
});

test('IV63 mixed zero column and dyadic strict saturation retain distinct clipping and endpoint flags — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults);
  const state = { ...defaults, ...zeroWeights, mode: 1, w00: -1.5, w20: 1.5, x0: 1, x1: 1, x2: 1 }; await edit(lab, state); const r = await capture(lab, state);
  expect([r.steps.length, r.tensors.length, r.tensors.reduce((n, t) => n + t.values.length, 0), Object.keys(r.outputs).length]).toEqual([70, 73, 344, 312]);
  expect(values(r, 'WReconstructed')).toEqual([-2, 0, 0, 0, 1, 0]); expect(values(r, 'g1_ZeroGroup')).toEqual([1]);
  expect(frame(r, 'quantization_g0_quantize_4').outputs).toMatchObject({ candidate: 4, code: 3, saturated: 1 });
  expect(values(r, 'ClipFlags')).toEqual([0, 0, 0, 0, 0, 0]); expect(r.outputs.saturated).toBe(1); expect(values(r, 'reconstructed_Y')).toEqual([-1, 0]);
  expect(values(r, 'weight_total_Summary')).toEqual([.5, .5]); expect(values(r, 'output_total_Summary')).toEqual([1, 1]); await projected(lab, r);
});

test('IV63 all four typed scale-zero failures withhold whole results and recover; invalid drafts hide all graders — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults); const zero = { ...defaults, ...zeroWeights };
  for (const state of [{ ...zero, w20: Number.MIN_VALUE }, { ...zero, mode: 1, w20: Number.MIN_VALUE }, { ...zero, mode: 1, w00: -1, w20: 2, w21: Number.MIN_VALUE }, { ...zero, mode: 1, w21: Number.MIN_VALUE }]) {
    await edit(lab, state); await modelFault(lab, state); await edit(lab, defaults); await projected(lab, await capture(lab, defaults));
  }
  for (const key of rawKeys.slice(2)) {
    for (const draft of ['', key === 'clip' ? '.125' : '4.125', '1e309']) {
      await edit(lab, { [key]: draft }); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
      await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true'); await expect(field(lab, key)).toHaveAttribute('aria-describedby', 'IV-63-error');
      await edit(lab, { [key]: defaults[key as keyof typeof defaults] }); await capture(lab, defaults);
    }
  }
  // Empty selects are real draft failures; do not fabricate unavailable API calls or option values.
  for (const key of ['bits', 'mode']) {
    await field(lab, key).evaluate(node => { (node as HTMLSelectElement).selectedIndex = -1; node.dispatchEvent(new Event('change', { bubbles: true })); });
    await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
    await field(lab, key).selectOption(String(defaults[key as 'bits' | 'mode'])); await capture(lab, defaults);
  }
});

test('IV63 saved nonzero residual survives squared-error underflow in weights and outputs — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults); await edit(lab, tinyState); const r = await capture(lab, tinyState);
  expect(values(r, 'g0_Calibration')[3]).toBe(1e-323); expect(values(r, 'weight_total_Difference')[2]).toBe(-Number.MIN_VALUE);
  expect(values(r, 'weight_total_Summary')).toEqual([0, Number.MIN_VALUE]); expect(values(r, 'output_total_Summary')).toEqual([0, Number.MIN_VALUE]);
  expect(values(r, 'output_total_SquaredUnderflow')).toEqual([1, 0]); expect(branch(r)).toBe(1); await projected(lab, r); await graded(lab, r);
});

test('IV63 cancellation improves weight SSE while worsening output SSE and zero input gives numeric agreement — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults); await edit(lab, cancellation); const global = await capture(lab, cancellation);
  expect(values(global, 'weight_total_Summary')[0]).toBe(.5625); expect(values(global, 'output_total_Summary')[0]).toBe(1); await projected(lab, global);
  const channelState = { ...cancellation, mode: 1 }; await edit(lab, channelState); const channel = await capture(lab, channelState);
  expect(values(channel, 'weight_total_Summary')[0]).toBe(.3125); expect(values(channel, 'output_total_Summary')[0]).toBe(1.25); await projected(lab, channel);
  const zeroInput = { ...cancellation, x0: 0, x1: 0, x2: 0 }; await edit(lab, zeroInput); const zero = await capture(lab, zeroInput);
  expect(values(zero, 'weight_total_Summary')[0]).toBe(.5625); expect(values(zero, 'output_total_Summary')).toEqual([0, 0]); await projected(lab, zero); await graded(lab, zero);
});

test('IV63 exact five graders fixed keys and whole-root d0 d1 d2 independent of saved cursor — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug); const start = await capture(lab, defaults); expect(branch(start)).toBe(2); await graded(lab, start);
  for (const [state, d] of [[{ ...defaults, mode: 1 }, 0], [tinyState, 1], [cancellation, 2]] as const) {
    await edit(lab, state); const r = await capture(lab, state); expect(branch(r)).toBe(d); await graded(lab, r);
    for (const index of [r.steps.length - 1, Math.floor(r.steps.length / 2), 0]) {
      await lab.getByLabel('Calculation step', { exact: true }).selectOption(String(index)); const same = await capture(lab, state);
      expect(transport(same)).toBe(transport(r)); await selected(lab, same, index); await expect(questions(lab).locator('input:checked')).toHaveCount(0); await graded(lab, same);
    }
  }
});

test('IV63 seek edit reset clear answers while every local disclosure preserves saved root and grades — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-63', slug), r = await capture(lab, defaults); await projected(lab, r); await graded(lab, r);
  for (const details of await lab.locator('details').all()) {
    await details.locator(':scope > summary').click(); const same = await capture(lab, defaults); expect(transport(same)).toBe(transport(r)); await expect(questions(lab).locator('input:checked')).toHaveCount(5);
  }
  await lab.getByRole('button', { name: 'Next step', exact: true }).click(); let same = await capture(lab, defaults); await selected(lab, same, 1); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await graded(lab, same); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); same = await capture(lab, defaults); await selected(lab, same, 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await graded(lab, same); const state = { ...defaults, x0: -.3125 }; await edit(lab, { x0: state.x0 }); const edited = await capture(lab, state); await selected(lab, edited, 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await graded(lab, edited); await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const reset = await capture(lab, defaults); await selected(lab, reset, 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  for (const [key, value] of Object.entries(defaults)) await expect(field(lab, key)).toHaveValue(show(value));
});

test('IV63 native keyboard 44px targets ten teaching tables three viewports two themes and reduced motion — UNRUN', async ({ page, isMobile }) => {
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults);
  const worksheetNames = [
    'Twelve selected quantization inputs and their bounds', 'Nearest-even decisions at negative and positive halfway values',
    'Every default weight through clipping quantization and reconstruction', 'Complete default original clipped and reconstructed products and partial sums',
    'Default weight errors and ordered squared-error reductions', 'Default output errors with distinct reference paths',
    'Every cell in the symmetric clipping intervention', 'Clipping intervention output products and partial sums',
    'Clipping intervention direct weight errors and squared units', 'Cancellation counterexample comparing weight and output errors',
  ];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport); const themes: string[] = [];
    for (let themeIndex = 0; themeIndex < 2; themeIndex++) {
      await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter'); const r = await capture(lab, defaults);
      await projected(lab, r); await selected(lab, r, 0);
      // Open ALL teaching, lab and Python disclosures BEFORE containment or table keyboard checks.
      for (const details of await page.locator('.lesson-prose details').all()) await open(details);
      const theme = await page.locator('html').getAttribute('data-theme'); expect(['light', 'dark']).toContain(theme); themes.push(theme!);
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme!); await expect(page.locator('html')).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 30, 32)' : 'rgb(246, 242, 233)');
      await expect(lab).toHaveCSS('background-color', theme === 'dark' ? 'rgb(30, 40, 42)' : 'rgb(255, 253, 247)');
      const worksheets = await page.locator('.lesson-prose table').evaluateAll(nodes => nodes.filter(node => !node.closest('.lesson-lab')).map(table => {
        const region = table.closest('.table-scroll');
        return { label: region?.getAttribute('aria-label'), role: region?.getAttribute('role'), tab: region?.getAttribute('tabindex') };
      }));
      expect(worksheets.map(row => row.label)).toEqual(worksheetNames); expect(new Set(worksheets.map(row => row.label)).size).toBe(10);
      for (const worksheet of worksheets) { expect(worksheet.role).toBe('region'); expect(worksheet.tab).toBe('0'); }
      const regions = await lab.locator('.quantization-view .table-scroll').evaluateAll(nodes => nodes.map(node => ({ label: node.getAttribute('aria-label'), role: node.getAttribute('role'), tab: node.getAttribute('tabindex'), caption: node.querySelector('caption')?.textContent, scopes: [...node.querySelectorAll('thead th')].map(th => th.getAttribute('scope')) })));
      for (const region of regions) { expect(region.label).toBeTruthy(); expect(region.role).toBe('region'); expect(region.tab).toBe('0'); expect(region.caption).toBe(region.label); expect(region.scopes.every(scope => scope === 'col')).toBe(true); }
      for (const name of worksheetNames) {
        const region = page.getByRole('region', { name, exact: true }); await region.focus(); await expect(region).toBeFocused(); await expect(region).toHaveCSS('outline-style', 'solid'); await expect(region).toHaveCSS('outline-width', '3px');
        if (await region.evaluate(node => node.scrollWidth > node.clientWidth)) { await region.evaluate(node => { node.scrollLeft = 0; }); await region.press('ArrowRight'); await expect.poll(() => region.evaluate(node => node.scrollLeft)).toBeGreaterThan(0); }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (viewport.width === 390) {
        expect(await lab.locator('.lab-controls').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
        expect(await lab.locator('.quantization-view .operation-flow').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
        const wide = page.getByRole('region', { name: worksheetNames[2], exact: true }); expect(await wide.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
      }
    }
    expect(new Set(themes).size).toBe(2);
  }
  for (const key of rawKeys) { await field(lab, key).focus(); await expect(field(lab, key)).toBeFocused(); await expect(field(lab, key)).toHaveAccessibleName(new RegExp(key)); }
  await field(lab, 'bits').focus(); await field(lab, 'bits').press('End'); await field(lab, 'bits').press('Enter'); await capture(lab, { ...defaults, bits: 8 });
  await field(lab, 'mode').focus(); await field(lab, 'mode').press('End'); await field(lab, 'mode').press('Enter'); await capture(lab, { ...defaults, bits: 8, mode: 1 });
  await field(lab, 'x0').focus(); await field(lab, 'x0').press('ControlOrMeta+A'); await field(lab, 'x0').press('Backspace'); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
  await field(lab, 'x0').pressSequentially('0.25'); await capture(lab, { ...defaults, bits: 8, mode: 1, x0: .25 });
  const reset = lab.getByRole('button', { name: 'Reset example', exact: true });
  if (isMobile) { expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0); await reset.tap(); } else { await reset.focus(); await reset.press('Enter'); }
  const r = await capture(lab, defaults); await projected(lab, r); await selected(lab, r, 0);
  for (const details of await page.locator('.lesson-prose details').all()) await open(details);
  for (const target of await lab.locator('.lab-controls input,.lab-controls select,button,summary,.answer-option').all()) {
    const box = await target.boundingBox(); expect(box).not.toBeNull(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  const radio = questions(lab).first().getByRole('radio'); await radio.first().focus(); await radio.first().press('ArrowRight'); await expect(radio.nth(1)).toBeChecked(); await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
  if (isMobile) { await questions(lab).nth(1).locator('.answer-option').nth(2).tap(); await expect(questions(lab).nth(1).getByRole('status')).toContainText('Correct.'); }
  const probe = lab.locator('[data-quantization-storage] [data-quantization-tensor="quantization_Raw"] .table-scroll');
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await probe.evaluate(node => node.setAttribute('data-iv63-motion-probe', ''));
  const style = await page.addStyleTag({ content: '[data-iv63-motion-probe]{transition-duration:2s;animation-name:iv63-probe;animation-duration:3s;scroll-behavior:smooth}' });
  try {
    await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv63-probe'); await expect(probe).toHaveCSS('animation-duration', '3s'); await expect(probe).toHaveCSS('scroll-behavior', 'smooth');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await capture(lab, defaults);
    await expect(probe).toHaveCSS('transition-duration', '0s'); await expect(probe).toHaveCSS('animation-name', 'none'); await expect(probe).toHaveCSS('animation-duration', '0s'); await expect(probe).toHaveCSS('scroll-behavior', 'auto');
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await expect(probe).toHaveCSS('transition-duration', '2s');
  } finally { await probe.evaluate(node => node.removeAttribute('data-iv63-motion-probe')); await style.evaluate(node => node.parentNode?.removeChild(node)); await page.emulateMedia({ reducedMotion: 'no-preference' }); }
});

test('IV63 root/subpath prerequisites three full Python panels and installed production offline recomputation — UNRUN', async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Owner must supply a complete production BOOK_TEST_URL at / or /neural-networks/.');
  const base = new URL(baseURL); expect(['/', '/neural-networks/']).toContain(base.pathname);
  const external: string[] = []; page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) external.push(url.href); });
  const lab = await openLab(page, 'IV-63', slug); await capture(lab, defaults); const prose = page.locator('.lesson-prose');
  await expect(page.locator('section.lesson-lab[data-lesson="IV-63"]')).toHaveCount(1); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quantization and Numerical Approximation');
  expect(new URL(page.url()).pathname).toBe(new URL(`chapters/${slug}/`, base).pathname);
  await expect(prose.getByRole('link', { name: 'IV-59, Decoder-Only Transformer Anatomy', exact: true })).toHaveAttribute('href', new URL('chapters/decoder-only-transformer-anatomy/', base).pathname);
  const bookII = process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/';
  await expect(prose.getByRole('link', { name: 'Book II VIII.1, Floating-point representation', exact: true })).toHaveAttribute('href', new URL('chapters/floating-point-representation/', bookII.endsWith('/') ? bookII : bookII + '/').href);
  const bookIII = process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/';
  await expect(prose.getByRole('link', { name: 'Book III III-35, Cross-Validation and Hyperparameter Tuning', exact: true })).toHaveAttribute('href', new URL('chapters/cross-validation-hyperparameter-tuning/', bookIII.endsWith('/') ? bookIII : bookIII + '/').href);
  await pythonPanels(prose); await expect(prose.locator('.exercises fieldset')).toHaveCount(5); expect(external).toEqual([]);
  await page.goto('contents/'); await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-63'); const chapter = page.getByRole('link', { name: 'Quantization and Numerical Approximation', exact: true });
  await expect(chapter).toHaveAttribute('href', new URL(`chapters/${slug}/`, base).pathname); await chapter.click(); await capture(lab, defaults);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  expect(new URL(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)).pathname).toBe(base.pathname);
  const online = await capture(lab, defaults); await context.setOffline(true);
  try {
    await page.reload(); expect(await page.evaluate(() => navigator.onLine)).toBe(false); const offline = await capture(lab, defaults); expect(transport(offline)).toBe(transport(online));
    for (const state of [{ ...defaults, mode: 1 }, tinyState, cancellation]) { await edit(lab, state); const r = await capture(lab, state); await projected(lab, r); await graded(lab, r); }
    const failed = { ...defaults, ...zeroWeights, w20: Number.MIN_VALUE }; await edit(lab, failed); await modelFault(lab, failed);
    await edit(lab, defaults); const recovered = await capture(lab, defaults); await graded(lab, recovered);
    await edit(lab, { w10: '' }); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await projected(lab, await capture(lab, defaults)); await pythonPanels(prose);
    expect(external).toEqual([]); expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  } finally { await context.setOffline(false); }
});

async function duplicateTensors(lab: Locator, r: DefinedTextResult) {
  // Raw X/group details repeat saved records. Admit unique storage FIRST, then bind every copy.
  for (const details of await lab.locator('[data-quantization-group] > details,[data-quantization-raw]').all()) await open(details);
  const copies = await lab.locator('[data-quantization-tensor]').evaluateAll(nodes => nodes.map(node => ({
    id: node.getAttribute('data-quantization-tensor'), shape: node.getAttribute('data-quantization-shape'), axes: node.getAttribute('data-quantization-axes'), dtype: node.getAttribute('data-quantization-dtype'), precision: node.getAttribute('data-quantization-precision'), provenance: node.querySelector('[data-quantization-provenance]')!.textContent,
    cells: [...node.querySelectorAll('[data-quantization-cell]')].map(cell => [cell.getAttribute('data-quantization-cell'), cell.getAttribute('data-storage-index'), cell.textContent]),
  })));
  for (const copy of copies) {
    const saved = r.tensors.find(t => t.id === copy.id); expect(saved).toBeDefined();
    expect(copy).toEqual({ id: saved!.id, shape: JSON.stringify(saved!.shape), axes: JSON.stringify(saved!.axes), dtype: saved!.dtype, precision: String(saved!.precision), provenance: saved!.provenance, cells: saved!.values.map((value, index) => [`${saved!.id}:${index}`, String(index), show(value)]) });
  }
}
