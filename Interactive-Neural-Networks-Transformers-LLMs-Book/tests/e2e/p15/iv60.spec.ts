// SOURCE ONLY — ALL checks UNRUN under the FluxGeo hold.
import { test, expect, type Locator } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { openLab } from '../p01/support';
import { transport } from '../../unit/p13/float_support';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';

// Complete independent queries are intentionally serial; this is a budget, not a timing claim.
test.setTimeout(180_000);
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'encoder-decoder-and-cross-attention-variants';
const defaults = { mode: 2, query00: 1, query01: 0, query10: 0, query11: 1, memory00: 1, memory01: 0, memory10: 0, memory11: 1, memory20: 1, memory21: 1, q: 1, k: 1, v: 1, key0: 1, key1: 1, key2: 1 };
const rawKeys = Object.keys(defaults);
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const field = (lab: Locator, key: string) => lab.locator(`#IV-60-${key}`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const tensor = (record: DefinedTextResult, suffix: string) => record.tensors.find(t => t.id === `variant_${suffix}`)!;
const values = (record: DefinedTextResult, suffix: string) => tensor(record, suffix).values as number[];
const frame = (record: DefinedTextResult, id: string) => record.steps.find(s => s.id === id)!;
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    await details.locator(':scope > summary').focus();
    await details.locator(':scope > summary').press('Enter');
  }
}
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) {
    const control = field(lab, key), group = control.locator('xpath=ancestor::details[@data-control-group]');
    if (await group.count()) await open(group);
    if (key === 'mode' || key.startsWith('key')) await control.selectOption(String(value));
    else await control.fill(typeof value === 'number' ? show(value) : value);
  }
}
function verify(packet: unknown) {
  // Future owner execution only. No producer import/canonical answer baseline.
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p15/iv60_exact.py'), '--verify', '-'], {
    cwd: ROOT, input: transport(packet), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  expect(query.error).toBeUndefined();
  return { query, report: JSON.parse(query.stdout) };
}
async function capture(lab: Locator, expected: TextState): Promise<DefinedTextResult> {
  await open(lab.locator('.trace-start'));
  await open(lab.locator('[data-variant-operations]'));
  await open(lab.locator('.tensor-inspector'));
  const actual = await lab.evaluate(element => {
    const text = (node: Element | null): string => {
      if (!node) throw Error('Missing actual IV60 DOM evidence');
      return node.textContent ?? '';
    };
    const number = (node: Element | null): number => {
      const source = text(node);
      if (!source.trim() || !Number.isFinite(Number(source))) throw Error('Invalid numeric DOM evidence');
      return Number(source); // Literal -0 survives; no JSON round-trip in the browser.
    };
    const numericMap = (dl: Element): Record<string, number> => {
      const pairs = [...dl.querySelectorAll(':scope > div')].map(row => [text(row.querySelector('dt')), number(row.querySelector('dd'))] as const);
      if (new Set(pairs.map(pair => pair[0])).size !== pairs.length) throw Error('Duplicate numeric evidence key');
      return Object.fromEntries(pairs);
    };
    const state = numericMap(element.querySelector('.trace-start dl')!);
    const inspector = element.querySelector('.tensor-inspector')!;
    const maps = inspector.querySelectorAll(':scope > dl.text-metadata');
    const outputs = numericMap(maps[0]);
    const textRows = [...maps[1].querySelectorAll(':scope > div')];
    if (new Set(textRows.map(row => text(row.querySelector('dt')))).size !== textRows.length) throw Error('Duplicate text evidence key');
    const texts = Object.fromEntries(textRows.map(row => [text(row.querySelector('dt')), JSON.parse(text(row.querySelector('dd')))]));
    const steps = [...element.querySelectorAll('[data-variant-operations] > article')].map(article => {
      const id = article.getAttribute('data-variant-step')!;
      const title = text(article.querySelector('h4'));
      if (!title.startsWith(id + ': ')) throw Error('Invalid operation title');
      const paragraphs = article.querySelectorAll(':scope > p'), lists = article.querySelectorAll('dl');
      return { id, label: title.slice(id.length + 2), equation: text(paragraphs[0]), explanation: text(paragraphs[1]), inputs: numericMap(lists[0]), outputs: numericMap(lists[1]) };
    });
    // The house inspector preserves original root tensor order, independent of layout groups.
    const tensors = [...inspector.querySelectorAll(':scope > .tensor')].map(node => {
      const metadata = text(node.querySelector(':scope > p')).split(' · ');
      const dimensions = metadata[0].split(' × ').map(axis => axis.split('='));
      const dtype = metadata[1];
      const words = [...node.querySelectorAll('tbody td')].map(cell => {
        if (dtype !== 'bool') return number(cell);
        const source = text(cell);
        if (source !== 'true' && source !== 'false') throw Error('Invalid saved boolean');
        return source === 'true';
      });
      return { id: text(node.querySelector('h3')), shape: dimensions.map(d => Number(d[1])), axes: dimensions.map(d => d[0]), dtype, values: words, provenance: metadata.slice(3).join(' · '), precision: Number(metadata[2].replace('precision ', '')) };
    });
    return { state, record: { status: 'defined', outputs, steps, tensors, texts } };
  }) as { state: TextState; record: DefinedTextResult };
  // Admit THIS complete DOM root with ITS OWN actual native leaves before numeric,
  // projection, shape, copy or quiz assertions. Authority owns CAP4 and exact RN replay.
  const { query, report } = verify(actual);
  expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-60', scope: 'complete-ordered-public-record', frames: actual.record.steps.length, tensors: 32, outputs: Object.keys(actual.record.outputs).length, texts: 27 });
  expect(transport(actual.state)).toBe(transport(expected));
  expect(Object.keys(actual.record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  return actual.record;
}
const tensorSuffixes = ['Raw', 'Query', 'Memory', 'KeyValidity', 'SourceOrigins', 'QuerySource', 'KeyValueSource', 'QuerySourceOffsets', 'KeyValueSourceOffsets', 'WQ', 'WK', 'WV', 'QProducts', 'KProducts', 'VProducts', 'Q', 'K', 'V', 'Divisor', 'ScoreProducts', 'Dots', 'Scores', 'Allowed', 'Maxima', 'Terms', 'Denominators', 'Probabilities', 'WeightedProducts', 'WeightedPartials', 'Output', 'NativeArguments', 'NativeKinds'];
const questionIds = ['iv60-cross-origins', 'iv60-unequal-shapes', 'iv60-default-decoder-products', 'iv60-memory-edit-provenance', 'iv60-current-whole-root-rule'];
const rowText = (array: (number | boolean)[], i: number, width: number) => `[${array.slice(i * width, (i + 1) * width).map(show).join(', ')}]`;
function rowsText(record: DefinedTextResult) {
  return Array.from({ length: record.outputs.Tq }, (_, i) => `row ${i}: allowed=${rowText(tensor(record, 'Allowed').values, i, record.outputs.Tk)}, P=${rowText(values(record, 'Probabilities'), i, record.outputs.Tk)}, O=${rowText(values(record, 'Output'), i, 2)}`).join('; ');
}
async function currentQuestion(lab: Locator, record: DefinedTextResult) {
  const raw = values(record, 'Raw'), mode = raw[0], { Tq, Tk } = record.outputs, rows = rowsText(record);
  const description = (record.texts.rawFields as string[]).map((key, i) => `${key}=${show(raw[i])}`).join(', ');
  const question = questions(lab).nth(4);
  await expect(question.locator('legend')).toHaveText(`5. Current WHOLE saved root: ${description}. Saved mode=${record.texts.modeName}; Q source=${record.texts.querySource}; K/V source=${record.texts.keyValueSource}; Tq=${show(Tq)}, Tk=${show(Tk)}. ${rows}. Which source and key-eligibility rule produced this complete record? Use the saved root, independently of the selected trace step.`);
  await question.getByRole('radio').nth(mode).check();
  await expect(question.getByRole('status')).toHaveText(`Correct. The saved raw mode is ${show(mode)} (${record.texts.modeName}), with Q from ${record.texts.querySource} and K/V from ${record.texts.keyValueSource}. The actual mask/P/output rows are ${rows}. ${record.texts.inactivePolicy} Padding excludes keys and retains ALL query rows. An empty allowed row yields FULLY_MASKED_ROW: This query has no allowed keys; no probability distribution exists. It is never repaired by uniform weights. Concrete counterexample: key=(0,1,1) fails decoder row0 because key0 is excluded and future key1 is forbidden; inactive key2 cannot rescue it. In cross mode the same bits leave memory keys1,2 eligible for both query rows, so the sublayer is defined, including query0/key2. The answer follows the whole saved mode and source rule, never controls, assumed defaults, rounded values or the trace cursor.`);
}
async function answerAll(lab: Locator, record: DefinedTextResult) {
  for (const [i, answer] of [1, 2, 0, 1, values(record, 'Raw')[0]].entries()) await questions(lab).nth(i).getByRole('radio').nth(answer).check();
}
async function graded(lab: Locator, record: DefinedTextResult) {
  expect(await questions(lab).evaluateAll(nodes => nodes.map(node => node.getAttribute('data-question')))).toEqual(questionIds);
  const answers = [1, 2, 0, 1, values(record, 'Raw')[0]];
  for (let i = 0; i < 5; i++) {
    const question = questions(lab).nth(i), radios = question.getByRole('radio');
    await expect(radios).toHaveCount(3);
    for (let option = 0; option < 3; option++) {
      await expect(radios.nth(option)).toHaveAttribute('name', `IV-60-${questionIds[i]}`);
      await radios.nth(option).check();
      await expect(question.getByRole('status')).toContainText(option === answers[i] ? /^Correct\. / : /^Try again\. /);
      expect((await question.getByRole('status').textContent())!.length).toBeGreaterThan(120);
    }
  }
  for (const i of [0, 1, 2, 3]) await expect(questions(lab).nth(i).locator('legend')).toContainText(/Fixed (default|DEFAULT)/);
  await currentQuestion(lab, record);
}
async function selected(lab: Locator, record: DefinedTextResult, index: number) {
  const step = record.steps[index];
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', step.id);
  await expect(lab.locator('[data-selected-step]')).toHaveText(step.label);
  const selected = lab.locator('.trace');
  await expect(selected.locator(':scope > .equation')).toHaveText(step.equation);
  await expect(selected.locator(':scope > p').last()).toHaveText(step.explanation);
  for (const [sideIndex, side] of (['inputs', 'outputs'] as const).entries()) {
    const pairs = await selected.locator('.operation-flow dl').nth(sideIndex).locator(':scope > div').evaluateAll(nodes => nodes.map(node => [node.querySelector('dt')!.textContent, node.querySelector('dd')!.textContent]));
    expect(pairs).toEqual(Object.entries(step[side]).map(([key, value]) => [key, show(value)]));
  }
  const live = lab.locator('[data-variant-live-step]');
  await expect(live).toHaveAttribute('data-variant-live-step', step.id);
  await expect(live).toHaveAttribute('aria-live', 'polite'); await expect(live).toHaveAttribute('aria-atomic', 'true');
  await expect(live).toHaveText(`Selected saved step ${step.id}. ${step.label}. Equation: ${step.equation}. ${step.explanation} Saved inputs: ${Object.entries(step.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Saved outputs: ${Object.entries(step.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.`);
  await expect(lab.locator('[data-variant-step][aria-current="step"]')).toHaveAttribute('data-variant-step', step.id);
}
async function projected(lab: Locator, record: DefinedTextResult) {
  const { Tq, Tk } = record.outputs;
  expect(record.tensors.map(t => t.id)).toEqual(tensorSuffixes.map(id => `variant_${id}`));
  for (const t of record.tensors) expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
  for (const step of record.steps) expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
  expect(record.texts.rawFields).toEqual(rawKeys);
  expect(tensor(record, 'Allowed').dtype).toBe('bool'); expect(tensor(record, 'Allowed').precision).toBe(0);
  await open(lab.locator('[data-variant-storage]')); await open(lab.locator('[data-variant-counts]'));
  const stored = await lab.locator('[data-variant-tensor]').evaluateAll(nodes => nodes.map(node => ({
    id: node.getAttribute('data-variant-tensor'), metadata: [...node.querySelectorAll(':scope > p')].map(p => p.textContent),
    cells: [...node.querySelectorAll('[data-variant-cell]')].map(cell => [cell.getAttribute('data-variant-cell'), cell.getAttribute('data-storage-index'), cell.textContent]),
  })));
  expect(stored).toEqual(record.tensors.map(t => ({ id: t.id, metadata: [`${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · shape [${t.shape.join(',')}] · ${t.dtype} · declared display precision ${t.precision} · ${t.values.length} stored cells`, t.provenance], cells: t.values.map((value, index) => [`${t.id}:${index}`, String(index), show(value)]) })));
  const graph = await lab.locator('[data-variant-stage]').evaluateAll(nodes => nodes.map(node => ({ id: node.getAttribute('data-variant-stage'), label: node.querySelector('strong')!.textContent, words: node.querySelector('[data-variant-stage-values]')!.textContent, text: node.textContent })));
  expect(graph.map(g => g.id)).toEqual(record.texts.graphTensorIds);
  expect(graph.map(g => g.label)).toEqual(record.texts.graphStages);
  for (const [i, id] of (record.texts.graphTensorIds as string[]).entries()) {
    const t = record.tensors.find(t => t.id === id)!;
    expect(graph[i].words).toBe(t.values.map(show).join(', '));
    expect(graph[i].text).toContain(t.axes.map((axis, index) => `${axis}=${t.shape[index]}`).join(' × '));
  }
  await expect(lab.locator('[data-variant-origins]')).toContainText(`Q (query projection) uses ${record.texts.querySource}; K (key projection) and V (value projection) use ${record.texts.keyValueSource}. Tq=${Tq} counts retained query rows; Tk=${Tk} counts key/value rows.`);
  await expect(lab.locator('[data-variant-inactive]')).toHaveText(`${record.texts.inactivePolicy} Inactive fields: ${(record.texts.inactiveFields as string[]).join(', ') || 'none'}. All remain editable and validated.`);
  const tableRows = async (selector: string) => lab.locator(selector).evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll(':scope > th,:scope > td')].map(cell => cell.textContent)));
  const sourceRows: string[][] = [];
  for (const source of ['Query', 'Memory']) for (let i = 0; i < tensor(record, source).shape[1]; i++) {
    const roles = [record.texts.querySource === source.toLowerCase() ? 'Q' : '', record.texts.keyValueSource === source.toLowerCase() ? 'K/V' : ''].filter(Boolean).join(' and ') || 'Inactive numerically; still captured and validated';
    sourceRows.push([source, String(i), rowText(values(record, source), i, 2), roles]);
  }
  expect(await tableRows('[data-variant-source]')).toEqual(sourceRows);
  const projections: string[][] = [], attention: string[][] = [], weighted: string[][] = [], output: string[][] = [];
  for (const name of ['Q', 'K', 'V']) for (let i = 0; i < tensor(record, name).shape[2]; i++) for (let d = 0; d < 2; d++) {
    const step = frame(record, `variant_project_${name}_${i}_${d}`), index = 2 * i + d;
    projections.push([name, String(name === 'Q' ? record.texts.querySource : record.texts.keyValueSource), String(i), String(d), `${step.inputs.rawOffset0}, ${step.inputs.rawOffset1}`, `[${show(step.inputs.x0)}, ${show(step.inputs.x1)}]`, show(values(record, `${name}Products`)[2 * index]), show(values(record, `${name}Products`)[2 * index + 1]), show(values(record, name)[index])]);
  }
  for (let i = 0; i < Tq; i++) {
    const row = frame(record, `variant_row_${i}`);
    for (let j = 0; j < Tk; j++) {
      const index = i * Tk + j;
      attention.push([String(i), String(j), String(index), show(values(record, 'ScoreProducts')[2 * index]), show(values(record, 'ScoreProducts')[2 * index + 1]), show(values(record, 'Dots')[index]), show(values(record, 'Divisor')[0]), show(values(record, 'Scores')[index]), show(tensor(record, 'Allowed').values[index]), show(values(record, 'Maxima')[i]), Object.hasOwn(row.outputs, `shifted${j}`) ? show(row.outputs[`shifted${j}`]) : 'Not evaluated: forbidden key', show(values(record, 'Terms')[index]), show(values(record, 'Denominators')[i]), show(values(record, 'Probabilities')[index])]);
      for (let d = 0; d < 2; d++) {
        const offset = index * 2 + d, step = frame(record, `variant_weighted_${i}_${j}_${d}`);
        weighted.push([String(i), String(j), String(d), String(offset), show(step.inputs.probability), show(step.inputs.value), show(step.inputs.previous), show(values(record, 'WeightedProducts')[offset]), show(values(record, 'WeightedPartials')[offset])]);
      }
    }
    output.push([String(i), `${record.texts.querySource} ${i}`, rowText(values(record, 'Probabilities'), i, Tk), rowText(values(record, 'Output'), i, 2)]);
  }
  expect(await tableRows('[data-variant-projection]')).toEqual(projections);
  expect(await tableRows('[data-variant-attention]')).toEqual(attention);
  expect(await tableRows('[data-variant-weighted]')).toEqual(weighted);
  expect(await tableRows('[data-variant-output]')).toEqual(output);
  expect(await tableRows('[data-variant-native]')).toEqual((record.texts.nativeIds as string[]).map((id, i) => [String(i), id, (record.texts.nativeKinds as string[])[i], show(values(record, 'NativeArguments')[2 * i]), show(values(record, 'NativeArguments')[2 * i + 1])]));
  expect(await tableRows('[data-variant-count]')).toEqual(Object.entries(record.outputs).slice(0, 13).map(([key, value]) => [key, show(value)]));
}
async function withheld(lab: Locator) {
  for (const selector of ['[data-variant-root]', '.numeric-summary', '.trace-start', '.trace', '.tensor-inspector', '.exercises']) await expect(lab.locator(selector)).toHaveCount(0);
  for (const key of rawKeys) { await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true'); await expect(field(lab, key)).toHaveAttribute('aria-describedby', 'IV-60-error'); }
}
async function masked(lab: Locator, expected: TextState) {
  const reason = 'This query has no allowed keys; no probability distribution exists.';
  await expect(lab.locator('#IV-60-error[role="alert"]')).toHaveText(`FULLY_MASKED_ROW: ${reason}`);
  const state = await lab.locator('.lab-controls input,.lab-controls select').evaluateAll(nodes => Object.fromEntries(nodes.map(node => [(node as HTMLInputElement).name, Number((node as HTMLInputElement).value)])));
  const message = await lab.locator('#IV-60-error').textContent();
  const actual = { state, record: { status: 'unavailable', code: message!.slice(0, message!.indexOf(':')), reason: message!.slice(message!.indexOf(':') + 2) } };
  const { query, report } = verify(actual);
  expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
  expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-60', scope: 'complete-unavailable-record', code: 'FULLY_MASKED_ROW' });
  expect(transport(state)).toBe(transport(expected)); await withheld(lab);
}
async function pythonPanels(lab: Locator) {
  const panels = lab.page().locator('.lesson-prose details.python-source'); await expect(panels).toHaveCount(3);
  for (const [i, name] of ['decoder_reference.py', 'variants_reference.py', 'iv60.py'].entries()) {
    await open(panels.nth(i)); const code = panels.nth(i).locator('code.language-python');
    await expect(code).toBeVisible(); expect(await code.textContent()).toBe(readFileSync(resolve(ROOT, 'code/python/p15', name), 'utf8'));
    await expect(panels.nth(i).locator('pre')).toHaveAttribute('tabindex', '0');
  }
}

test('IV60 all three complete actual mode roots and every saved projection — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug);
  for (const [mode, frames, cells, outputs, natives] of [[0, 51, 264, 225, 10], [1, 29, 161, 145, 4], [2, 39, 208, 180, 7]]) {
    const state = { ...defaults, mode }; await edit(lab, state); const record = await capture(lab, state);
    expect(record.steps).toHaveLength(frames); expect(record.tensors).toHaveLength(32);
    expect(record.tensors.reduce((sum, t) => sum + t.values.length, 0)).toBe(cells);
    expect(Object.keys(record.outputs)).toHaveLength(outputs); expect(Object.keys(record.texts)).toHaveLength(27);
    expect(record.texts.nativeIds).toHaveLength(natives);
    const { Tq, Tk } = record.outputs, order = ['variant_setup'];
    for (const name of ['Q', 'K', 'V']) for (let i = 0; i < (name === 'Q' ? Tq : Tk); i++) for (let d = 0; d < 2; d++) order.push(`variant_project_${name}_${i}_${d}`);
    order.push('variant_scale');
    for (let i = 0; i < Tq; i++) for (let j = 0; j < Tk; j++) order.push(`variant_score_${i}_${j}`);
    for (let i = 0; i < Tq; i++) order.push(`variant_row_${i}`);
    for (let i = 0; i < Tq; i++) for (let j = 0; j < Tk; j++) for (let d = 0; d < 2; d++) order.push(`variant_weighted_${i}_${j}_${d}`);
    order.push('finish'); expect(record.steps.map(step => step.id)).toEqual(order);
    expect(tensor(record, 'Scores').shape).toEqual([1, 1, Tq, Tk]);
    if (mode === 1) { expect(values(record, 'Output')).toEqual([1, 1, .5, 1]); expect(values(record, 'WeightedProducts').slice(4)).toEqual([.5, .5, 0, .5]); expect(values(record, 'WeightedPartials').slice(4)).toEqual([.5, .5, .5, 1]); }
    await projected(lab, record); await selected(lab, record, 0); await graded(lab, record);
  }
});
test('IV60 exact raw17 controls, bounds and every operand/choice edit — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug); await capture(lab, defaults);
  expect(await lab.locator('.lab-controls input,.lab-controls select').evaluateAll(nodes => nodes.map(n => (n as HTMLInputElement).name))).toEqual(rawKeys);
  await expect(lab.locator('.lab-controls select')).toHaveCount(4); await expect(lab.locator('.lab-controls input[type="number"]')).toHaveCount(13);
  await expect(field(lab, 'mode').locator('option')).toHaveText(['0 — encoder: memory Q/K/V, bidirectional', '1 — decoder: query Q/K/V, causal', '2 — cross: query Q, memory K/V']);
  for (const key of rawKeys) {
    const control = field(lab, key); await expect(control).toBeEnabled();
    if (key === 'mode' || key.startsWith('key')) {
      if (key.startsWith('key')) await expect(control.locator('option')).toHaveText(['0 — key excluded', '1 — key valid']);
      continue;
    }
    const bound = ['q', 'k', 'v'].includes(key) ? 1 : 4;
    await expect(control).toHaveAttribute('step', 'any'); await expect(control).toHaveAttribute('min', String(-bound)); await expect(control).toHaveAttribute('max', String(bound));
    for (const value of [-bound, .25, bound]) {
      const state = { ...defaults, [key]: value }; await edit(lab, state); const record = await capture(lab, state);
      expect(Object.is(values(record, 'Raw')[rawKeys.indexOf(key)], value)).toBe(true); await projected(lab, record);
    }
  }
  for (const key of ['key0', 'key1', 'key2']) for (const value of [0, 1]) {
    const state = { ...defaults, [key]: value }; await edit(lab, state); await projected(lab, await capture(lab, state));
  }
});
test('IV60 origin edits, unequal axes, inactive raw retention and causal independence — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug);
  for (const mode of [0, 1, 2]) {
    const state = { ...defaults, mode }; await edit(lab, state); const baseline = await capture(lab, state);
    expect(values(baseline, 'SourceOrigins')).toEqual(mode === 0 ? [1, 1] : mode === 1 ? [0, 0] : [0, 1]);
    expect(values(baseline, 'QuerySourceOffsets')).toEqual(mode === 0 ? [5, 6, 7, 8, 9, 10] : [1, 2, 3, 4]);
    expect(values(baseline, 'KeyValueSourceOffsets')).toEqual(mode === 1 ? [1, 2, 3, 4] : [5, 6, 7, 8, 9, 10]);
    await edit(lab, { memory20: 2 }); const memory = await capture(lab, { ...state, memory20: 2 });
    if (mode === 1) for (const name of ['Q', 'K', 'V', 'Scores', 'Probabilities', 'Output']) expect(transport(values(memory, name))).toBe(transport(values(baseline, name)));
    else { expect(values(memory, 'K').slice(4)).toEqual([2, 1]); expect(values(memory, 'V').slice(4)).toEqual([2, 3]); expect(values(memory, 'Output')).not.toEqual(values(baseline, 'Output')); }
    if (mode === 2) { expect(values(memory, 'Q')).toEqual(values(baseline, 'Q')); expect(values(memory, 'Probabilities')[2]).toBeGreaterThan(0); }
    if (mode === 0) expect(values(memory, 'Q').slice(4)).toEqual([3, 1]);
    expect(values(memory, 'Raw')[9]).toBe(2); expect(transport(memory)).not.toBe(transport(baseline));
    await edit(lab, { ...state, query10: 1 }); const query = await capture(lab, { ...state, query10: 1 });
    if (mode === 0) for (const name of ['Q', 'K', 'V', 'Scores', 'Probabilities', 'Output']) expect(transport(values(query, name))).toBe(transport(values(baseline, name)));
    else { expect(values(query, 'Output').slice(0, 2)).toEqual(values(baseline, 'Output').slice(0, 2)); expect(values(query, 'Output').slice(2)).not.toEqual(values(baseline, 'Output').slice(2)); }
    if (mode === 1) { expect(frame(query, 'variant_score_0_1').outputs).toHaveProperty('score'); expect(frame(query, 'variant_row_0').outputs).not.toHaveProperty('shifted1'); expect(values(query, 'Probabilities')[1]).toBe(0); }
    if (mode === 2) for (const name of ['K', 'V']) expect(values(query, name)).toEqual(values(baseline, name));
    await projected(lab, query); await currentQuestion(lab, query);
  }
});
test('IV60 every mode and all eight padding patterns retain queries or fault completely — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug);
  for (const mode of [0, 1, 2]) for (const [key0, key1, key2] of [[0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1], [1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1]]) {
    const state = { ...defaults, mode, key0, key1, key2 }; await edit(lab, state);
    if (mode === 1 ? key0 === 0 : key0 + key1 + key2 === 0) { await masked(lab, state); continue; }
    const record = await capture(lab, state), { Tq, Tk } = record.outputs;
    const bits = [key0, key1, key2], mask: boolean[] = [], ids = ['variant_sqrt'];
    for (let i = 0; i < Tq; i++) for (let j = 0; j < Tk; j++) {
      const allowed = bits[j] === 1 && (mode !== 1 || j <= i); mask.push(allowed);
      if (allowed) ids.push(`variant_exp_${i}_${j}`);
      else { expect(Object.is(values(record, 'Terms')[i * Tk + j], 0)).toBe(true); expect(Object.is(values(record, 'Probabilities')[i * Tk + j], 0)).toBe(true); expect(frame(record, `variant_row_${i}`).outputs).not.toHaveProperty(`shifted${j}`); }
      expect(frame(record, `variant_score_${i}_${j}`).outputs).toHaveProperty('score');
    }
    expect(tensor(record, 'Allowed').values).toEqual(mask); expect(record.texts.nativeIds).toEqual(ids);
    expect(record.steps).toHaveLength(mode === 0 ? 51 : mode === 1 ? 29 : 39);
    expect(record.tensors).toHaveLength(32); expect(tensor(record, 'Output').shape[2]).toBe(mode === 0 ? 3 : 2);
    expect(Object.keys(record.outputs)).toHaveLength((mode === 0 ? 216 : mode === 1 ? 142 : 174) + ids.length - 1);
    expect(record.tensors.reduce((sum, t) => sum + t.values.length, 0)).toBe(45 + 14 * Tq + 16 * Tk + 11 * Tq * Tk + 3 * ids.length);
    if (key0 === 0 && key1 === 0 && key2 === 1) expect(values(record, 'Output')).toEqual(Array.from({ length: Tq }, () => [1, 2]).flat());
    if (mode === 2 && key0 === 1 && key1 === 0 && key2 === 1) expect(values(record, 'Output').slice(0, 2)).toEqual([1, 1.5]);
    await projected(lab, record); await currentQuestion(lab, record);
  }
  const state = { ...defaults, mode: 1, key0: 0, q: 0, k: 0, v: 0 }; await edit(lab, state); await masked(lab, state);
});
test('IV60 all thirteen negative-zero raw words, literal weight zeros, masked products and max ties — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug);
  for (const [i, key] of rawKeys.entries()) {
    if (i < 1 || i > 13) continue;
    const state = { ...defaults, [key]: -0 }; await edit(lab, state); const record = await capture(lab, state);
    expect(Object.is(values(record, 'Raw')[i], -0)).toBe(true);
    expect(Object.is(frame(record, 'variant_setup').inputs[key], -0)).toBe(true); expect(Object.is(record.outputs[`variant_setup_${key}`], -0)).toBe(true);
    expect(transport({ state, record })).toContain('-0.0');
    for (const [gain, name, slots, zeros] of [['q', 'WQ', [0, 2, 3], [1]], ['k', 'WK', [0, 3], [1, 2]], ['v', 'WV', [0, 1, 3], [2]]] as const) {
      for (const slot of slots) expect(Object.is(values(record, name)[slot], state[gain])).toBe(true);
      for (const slot of zeros) expect(Object.is(values(record, name)[slot], 0)).toBe(true);
    }
    await projected(lab, record); await currentQuestion(lab, record);
  }
  const state = { ...defaults, query00: -0, query01: -0, memory10: 0, memory11: -1 };
  await edit(lab, state); const tied = await capture(lab, state);
  expect(Object.is(values(tied, 'Q')[0], -0)).toBe(true);
  expect(values(tied, 'Scores').slice(0, 3).map(show)).toEqual(['-0', '0', '-0']);
  expect(Object.is(values(tied, 'Maxima')[0], 0)).toBe(true);
  expect([0, 1, 2].map(j => show(frame(tied, 'variant_row_0').outputs[`shifted${j}`]))).toEqual(['-0', '0', '-0']);
  await edit(lab, { key1: 0 }); const maskedValue = await capture(lab, { ...state, key1: 0 });
  expect(Object.is(values(maskedValue, 'WeightedProducts')[3], -0)).toBe(true); await projected(lab, maskedValue);
});
test('IV60 separate zero q, k and v preserve the complete valid traversal — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug);
  for (const mode of [0, 1, 2]) {
    const base = { ...defaults, mode }; await edit(lab, base); const baseline = await capture(lab, base);
    for (const key of ['q', 'k', 'v']) {
      const state = { ...base, [key]: 0 }; await edit(lab, state); const record = await capture(lab, state);
      expect(record.steps.map(s => s.id)).toEqual(baseline.steps.map(s => s.id)); expect(record.texts.nativeIds).toEqual(baseline.texts.nativeIds);
      if (key === 'v') { expect(transport(values(record, 'Probabilities'))).toBe(transport(values(baseline, 'Probabilities'))); expect(values(record, 'Output').every(value => value === 0)).toBe(true); }
      else if (mode === 1) expect(values(record, 'Probabilities')).toEqual([1, 0, .5, .5]);
      else expect(values(record, 'Probabilities')).toEqual(Array(mode === 0 ? 9 : 6).fill(1 / 3));
      await projected(lab, record); await graded(lab, record);
    }
  }
});
test('IV60 exactly five real graders follow all current-whole-root mode branches at every cursor — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug);
  for (const mode of [0, 1, 2]) {
    const state = { ...defaults, mode, memory20: 2, query01: -.25 }; await edit(lab, state); const record = await capture(lab, state);
    await graded(lab, record);
    const prompt = await questions(lab).nth(4).locator('legend').textContent();
    for (let index = 0; index < record.steps.length; index++) {
      await lab.locator('#IV-60-trace').selectOption(String(index)); const same = await capture(lab, state);
      expect(transport(same)).toBe(transport(record)); await selected(lab, same, index);
      await expect(questions(lab).locator('input:checked')).toHaveCount(0);
      await expect(questions(lab).nth(4).locator('legend')).toHaveText(prompt!); await currentQuestion(lab, same);
    }
  }
});
test('IV60 every edit/seek/reset clears grades and disclosures preserve them — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug); let state: TextState = { ...defaults }, record = await capture(lab, state);
  for (const key of rawKeys) {
    state = { ...defaults }; await edit(lab, state); record = await capture(lab, state);
    await answerAll(lab, record);
    const value = key === 'mode' || key.startsWith('key') ? 0 : .25;
    await edit(lab, { [key]: value }); state = { ...state, [key]: value }; record = await capture(lab, state);
    await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
    await selected(lab, record, 0); await currentQuestion(lab, record);
  }
  await answerAll(lab, record);
  for (const disclosure of await lab.locator('[data-variant-storage],[data-variant-operations],[data-variant-counts],.tensor-inspector,.trace-start,[data-control-group]').all()) {
    const summary = disclosure.locator(':scope > summary'); await summary.focus(); await summary.press('Enter'); await summary.press('Enter');
    await expect(questions(lab).locator('input:checked')).toHaveCount(5);
  }
  for (const index of [record.steps.length - 1, 1, 0]) {
    await answerAll(lab, record); await lab.locator('#IV-60-trace').selectOption(String(index)); const same = await capture(lab, state);
    expect(transport(same)).toBe(transport(record)); await selected(lab, same, index);
    await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
  }
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await selected(lab, await capture(lab, state), 1); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await selected(lab, await capture(lab, state), 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  const reset = await capture(lab, defaults); await selected(lab, reset, 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  for (const [key, value] of Object.entries(defaults)) await expect(field(lab, key)).toHaveValue(show(value));
});
test('IV60 invalid and unfinished drafts withhold evidence, validate inactive sources and retain valid edits — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug); await capture(lab, defaults);
  for (const mode of [0, 1, 2]) {
    const base = { ...defaults, mode }; await edit(lab, base); await capture(lab, base);
    for (const key of rawKeys.slice(1, 14)) {
      const control = field(lab, key), bound = ['q', 'k', 'v'].includes(key) ? 1 : 4;
      for (const draft of ['', String(-bound - .5), String(bound + .5), '1e309']) {
        await edit(lab, { [key]: draft }); await expect(lab.getByRole('alert')).toContainText(key); await withheld(lab);
        await edit(lab, { [key]: defaults[key as keyof typeof defaults] }); const recovered = await capture(lab, base);
        await expect(control).toHaveAttribute('aria-invalid', 'false'); await expect(control).not.toHaveAttribute('aria-describedby', /.+/);
        await currentQuestion(lab, recovered);
      }
    }
  }
  await edit(lab, { ...defaults, mode: 1, memory00: '', query00: .25 });
  await expect(lab.getByRole('alert')).toContainText('memory00'); await withheld(lab);
  await edit(lab, { mode: 0 }); await expect(lab.getByRole('alert')).toContainText('memory00'); await withheld(lab);
  await edit(lab, { memory00: 1 }); const retained = { ...defaults, mode: 0, query00: .25 };
  const recovered = await capture(lab, retained); expect(values(recovered, 'Raw')[1]).toBe(.25); await graded(lab, recovered);
  await edit(lab, { query00: '', v: 2 }); await expect(lab.getByRole('alert')).toContainText('query00');
  await edit(lab, { query00: 1 }); await expect(lab.getByRole('alert')).toContainText('v'); await withheld(lab);
  await edit(lab, { v: 1 }); await capture(lab, { ...defaults, mode: 0 });
  const partial = field(lab, 'q'); await open(partial.locator('xpath=ancestor::details[@data-control-group]'));
  await partial.focus(); await partial.press('ControlOrMeta+A'); await partial.press('Backspace'); await partial.pressSequentially('1e');
  await expect(lab.getByRole('alert')).toContainText('q'); await withheld(lab);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await capture(lab, defaults);
});
test('IV60 native keyboard controls, visible focus, table scrolling and 44px touch targets — UNRUN', async ({ page, isMobile }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const lab = await openLab(page, 'IV-60', slug), record = await capture(lab, defaults);
  for (const details of await lab.locator('[data-control-group],[data-variant-storage],[data-variant-operations],[data-variant-counts]').all()) await open(details);
  await answerAll(lab, record);
  for (const key of rawKeys) { await field(lab, key).focus(); await expect(field(lab, key)).toBeFocused(); }
  const mode = field(lab, 'mode'); await mode.focus(); await mode.press('Home'); await mode.press('Enter');
  await capture(lab, { ...defaults, mode: 0 });
  const operand = field(lab, 'query00'); await operand.focus(); await operand.press('ControlOrMeta+A'); await operand.press('Backspace');
  await withheld(lab); await operand.pressSequentially('0.25'); await capture(lab, { ...defaults, mode: 0, query00: .25 });
  const scroll = lab.locator('[data-variant-tensor="variant_Raw"] .table-scroll');
  await open(lab.locator('[data-variant-storage]')); await scroll.focus(); await scroll.press('ArrowRight');
  await expect(scroll).toBeFocused(); await expect(scroll).toHaveCSS('outline-style', 'solid'); await expect(scroll).toHaveCSS('outline-width', '3px');
  expect(await scroll.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  await expect.poll(() => scroll.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  const regions = await lab.locator('.variant-view .table-scroll').evaluateAll(nodes => nodes.map(node => ({ label: node.getAttribute('aria-label'), caption: node.querySelector('caption')?.textContent, tab: node.getAttribute('tabindex'), role: node.getAttribute('role') })));
  for (const region of regions) { expect(region.label).toBeTruthy(); expect(region.caption).toBe(region.label); expect(region.tab).toBe('0'); expect(region.role).toBe('region'); }
  for (const target of await lab.locator('.lab-controls input,.lab-controls select,button,summary,.answer-option').all()) {
    const box = await target.boundingBox(); expect(box).not.toBeNull(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  const reset = lab.getByRole('button', { name: 'Reset example', exact: true });
  if (isMobile) await reset.tap(); else { await reset.focus(); await reset.press('Enter'); }
  await selected(lab, await capture(lab, defaults), 0);
  await lab.getByRole('button', { name: 'Next step', exact: true }).focus(); await lab.getByRole('button', { name: 'Next step', exact: true }).press('Enter');
  await selected(lab, await capture(lab, defaults), 1);
  await questions(lab).first().getByRole('radio').first().focus(); await questions(lab).first().getByRole('radio').first().press('ArrowRight');
  await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
test('IV60 three viewports, both actual themes and observable reduced motion — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport); const themes: string[] = [];
    for (let i = 0; i < 2; i++) {
      await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter');
      const record = await capture(lab, defaults), theme = await page.locator('html').getAttribute('data-theme');
      expect(['light', 'dark']).toContain(theme); themes.push(theme!);
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme!);
      await expect(page.locator('html')).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 30, 32)' : 'rgb(246, 242, 233)');
      await expect(lab).toHaveCSS('background-color', theme === 'dark' ? 'rgb(30, 40, 42)' : 'rgb(255, 253, 247)');
      await projected(lab, record); await currentQuestion(lab, record);
      for (const details of await lab.locator('[data-control-group],[data-variant-storage],[data-variant-operations]').all()) await open(details);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (viewport.width === 390) {
        expect(await lab.locator('.lab-controls').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
        expect(await lab.locator('.variant-view .operation-flow').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
      }
    }
    expect(new Set(themes).size).toBe(2);
  }
  const probe = lab.locator('[data-variant-tensor="variant_Raw"] .table-scroll');
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await probe.evaluate(node => node.setAttribute('data-iv60-motion-probe', ''));
  const style = await page.addStyleTag({ content: '[data-iv60-motion-probe]{transition-duration:2s;animation-name:iv60-probe;animation-duration:3s;scroll-behavior:smooth}' });
  try {
    await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv60-probe');
    await expect(probe).toHaveCSS('animation-duration', '3s'); await expect(probe).toHaveCSS('scroll-behavior', 'smooth');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await capture(lab, defaults);
    await expect(probe).toHaveCSS('transition-duration', '0s'); await expect(probe).toHaveCSS('animation-name', 'none');
    await expect(probe).toHaveCSS('animation-duration', '0s'); await expect(probe).toHaveCSS('scroll-behavior', 'auto');
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await expect(probe).toHaveCSS('transition-duration', '2s');
  } finally { await probe.evaluate(node => node.removeAttribute('data-iv60-motion-probe')); await style.evaluate(node => node.parentNode?.removeChild(node)); await page.emulateMedia({ reducedMotion: 'no-preference' }); }
});
test('IV60 actual single mount, root/subpath route, prerequisites and three FULL Python bodies — UNRUN', async ({ page, baseURL }) => {
  if (!baseURL) throw Error('Owner must configure root or /neural-networks/ production BOOK_TEST_URL.');
  const base = new URL(baseURL), externalRequests: string[] = [];
  page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) externalRequests.push(url.href); });
  const lab = await openLab(page, 'IV-60', slug); await capture(lab, defaults);
  await expect(page.locator('[data-lesson="IV-60"]')).toHaveCount(1); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Encoder, Decoder and Cross-Attention Variants');
  expect(new URL(page.url()).pathname).toBe(new URL(`chapters/${slug}/`, base).pathname);
  const prose = page.locator('.lesson-prose');
  for (const [id, target] of [['IV-59', 'decoder-only-transformer-anatomy'], ['IV-25', 'self-attention-complete-numerical-trace']]) {
    const link = prose.getByRole('link', { name: new RegExp(`^${id}`) }).first(); await expect(link).toBeVisible(); await expect(link).toHaveAttribute('href', new URL(`chapters/${target}/`, base).pathname);
  }
  for (const [id, target, origin] of [
    ['II.9', 'matrix-vector', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['II.10', 'matrix-composition', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['II.11', 'matrix-transpose-orthogonality', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['VII.6', 'logits-softmax', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['VII.7', 'stable-logsumexp', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['VIII.1', 'floating-point-representation', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['VIII.2', 'rounding-representation-error', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['III-16', 'softmax-regression', process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/'],
    ['III-41', 'composition-learned-representations', process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/'],
  ]) {
    const link = prose.getByRole("link", { name: new RegExp("^" + id.replaceAll(".", "[.]") + " — ") }).first(); await expect(link).toBeVisible(); await expect(link).toHaveAttribute("href", new URL(`chapters/${target}/`, origin.endsWith("/") ? origin : origin + "/").href);
  }
  await pythonPanels(lab); await expect(prose.locator('.exercises fieldset')).toHaveCount(5); expect(externalRequests).toEqual([]);
  await page.goto('contents/'); await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-60');
  const chapter = page.getByRole('link', { name: 'Encoder, Decoder and Cross-Attention Variants', exact: true });
  await expect(chapter).toHaveAttribute('href', new URL(`chapters/${slug}/`, base).pathname); await chapter.click(); await capture(page.locator('[data-lesson="IV-60"]'), defaults);
});
test('IV60 installed production edition admits its own complete offline edits and reset — UNRUN', async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Owner must serve the complete production edition at BOOK_TEST_URL.');
  const lab = await openLab(page, 'IV-60', slug); await capture(lab, defaults);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  const online = await capture(lab, defaults); await context.setOffline(true);
  try {
    await page.reload(); const offline = await capture(lab, defaults); expect(transport(offline)).toBe(transport(online));
    const cross = { ...defaults, memory20: 2, key1: 0, q: -.25 }; await edit(lab, cross);
    const changed = await capture(lab, cross); await projected(lab, changed); await graded(lab, changed);
    const decoder = { ...cross, mode: 1 }; await edit(lab, { mode: 1 }); await projected(lab, await capture(lab, decoder));
    const failed = { ...decoder, key0: 0 }; await edit(lab, { key0: 0 }); await masked(lab, failed);
    await edit(lab, { key0: 1 }); await graded(lab, await capture(lab, decoder)); await pythonPanels(lab);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await projected(lab, await capture(lab, defaults));
  } finally { await context.setOffline(false); }
});
test('IV60 complete-baseline-FIRST authority rejects omitted, reordered and corrupted DOM evidence with exact failure protocol — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-60', slug); const record = await capture(lab, defaults);
  // Admission above MUST precede every clone/mutation; no generated baseline is used.
  const mutations: ((r: DefinedTextResult) => void)[] = [
    r => { r.tensors.pop(); }, r => { r.tensors.reverse(); }, r => { r.steps.pop(); },
    r => { r.tensors[22].precision = 8; }, r => { r.tensors[22].values[0] = false; },
    r => { r.tensors[30].values[1] = 0; }, r => { r.tensors[30].values[0] = 1; },
    r => { r.outputs.output00 = 0; }, r => { delete r.outputs.variant_setup_query00; },
    r => { r.steps[0].explanation += ' altered'; }, r => { r.steps[1].inputs.x0 = 0; },
    r => { r.texts.nativeIds = [...(r.texts.nativeIds as string[])].reverse(); },
    r => { r.texts.nativePolicy += ' altered'; }, r => { r.texts.inactiveFields = ['query00']; },
    r => { r.steps = [...r.steps].reverse(); }, r => { r.steps[0].outputs.query00 = 0; },
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(record); mutate(changed); const { query, report } = verify({ state: defaults, record: changed });
    expect(query.status, query.stderr || query.stdout).toBe(1); expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
    expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-60'); expect(typeof report.code).toBe('string'); expect(report.code.length).toBeGreaterThan(0); expect(typeof report.reason).toBe('string'); expect(report.reason.length).toBeGreaterThan(0);
  }
  const state = { ...defaults, query00: -0 }; await edit(lab, state); const negative = await capture(lab, state);
  const erased = structuredClone(negative); erased.tensors[0].values[1] = 0;
  const rejected = verify({ state, record: erased }); expect(rejected.query.status).toBe(1);
  expect(Object.keys(rejected.report)).toEqual(['status', 'chapter', 'code', 'reason']); expect(rejected.report.status).toBe('verification-failed'); expect(rejected.report.chapter).toBe('IV-60');
});
