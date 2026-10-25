// SOURCE ONLY — ALL checks UNRUN under the FluxGeo HOLD. Zero nested agents.
import { test, expect, type Locator } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { openLab } from '../p01/support';
import { transport } from '../../unit/p13/float_support';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';

// Future serial authority queries; budget only, not an observed runtime.
test.setTimeout(240_000);
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'multi-query-and-grouped-query-attention';
const defaults = { Hq: 4, Hkv: 2, elementBytes: 2, q0: 1, q1: 1, q2: 1, q3: 1, k0: 1, k1: 1, k2: 1, k3: 1, v0: 1, v1: 1, v2: 1, v3: 1, key0: 1, key1: 1 };
const rawKeys = Object.keys(defaults);
const gains = rawKeys.slice(3, 15);
const pairs = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 1], [4, 2], [4, 4]];
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const field = (lab: Locator, key: string) => lab.locator(`#IV-61-${key}`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const tensor = (record: DefinedTextResult, suffix: string) => record.tensors.find(t => t.id === `grouped_${suffix}`)!;
const values = (record: DefinedTextResult, suffix: string) => tensor(record, suffix).values as number[];
const frame = (record: DefinedTextResult, id: string) => record.steps.find(s => s.id === id)!;
const rowText = (array: (number | boolean)[], i: number, width: number) => `[${array.slice(i * width, (i + 1) * width).map(show).join(', ')}]`;
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    const summary = details.locator(':scope > summary'); await summary.focus(); await summary.press('Enter');
  }
}
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) {
    const control = field(lab, key), group = control.locator('xpath=ancestor::details[@data-control-group]');
    if (await group.count()) await open(group);
    if (['Hq', 'Hkv', 'elementBytes', 'key0', 'key1'].includes(key)) await control.selectOption(String(value));
    else await control.fill(typeof value === 'number' ? show(value) : value);
  }
}
function verify(packet: unknown) {
  // NEVER invoked during HOLD; own browser leaves, no canonical/producer baseline.
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p15/iv61_exact.py'), '--verify', '-'], {
    cwd: ROOT, input: transport(packet), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 60_000,
  });
  expect(query.error).toBeUndefined();
  return { query, report: JSON.parse(query.stdout) };
}
async function capture(lab: Locator, expected: TextState): Promise<DefinedTextResult> {
  await expect(lab.locator('[data-grouped-root]')).toHaveCount(1);
  await open(lab.locator('.trace-start')); await open(lab.locator('[data-grouped-operations]')); await open(lab.locator('.tensor-inspector'));
  const actual = await lab.evaluate(element => {
    const text = (node: Element | null): string => { if (!node) throw Error('Missing IV61 DOM evidence'); return node.textContent ?? ''; };
    const number = (node: Element | null): number => {
      const source = text(node); if (!source.trim() || !Number.isFinite(Number(source))) throw Error('Nonfinite/empty DOM number');
      return Number(source); // Preserve literal -0; transport emits -0.0.
    };
    const numericMap = (dl: Element): Record<string, number> => {
      const pairs = [...dl.querySelectorAll(':scope > div')].map(row => [text(row.querySelector('dt')), number(row.querySelector('dd'))] as const);
      if (new Set(pairs.map(pair => pair[0])).size !== pairs.length) throw Error('Duplicate DOM numeric key');
      return Object.fromEntries(pairs);
    };
    const state = numericMap(element.querySelector('.trace-start dl')!);
    const inspector = element.querySelector('.tensor-inspector')!, maps = inspector.querySelectorAll(':scope > dl.text-metadata');
    if (maps.length !== 2) throw Error('Expected complete scalar and text metadata maps');
    const outputs = numericMap(maps[0]), textRows = [...maps[1].querySelectorAll(':scope > div')];
    if (new Set(textRows.map(row => text(row.querySelector('dt')))).size !== textRows.length) throw Error('Duplicate DOM text key');
    const texts = Object.fromEntries(textRows.map(row => [text(row.querySelector('dt')), JSON.parse(text(row.querySelector('dd')))]));
    const steps = [...element.querySelectorAll('[data-grouped-operations] > article')].map(article => {
      const id = article.getAttribute('data-grouped-step')!, title = text(article.querySelector('h4'));
      if (!title.startsWith(id + ': ')) throw Error('Invalid operation title');
      const paragraphs = article.querySelectorAll(':scope > p'), lists = article.querySelectorAll('dl');
      return { id, label: title.slice(id.length + 2), equation: text(paragraphs[0]), explanation: text(paragraphs[1]), inputs: numericMap(lists[0]), outputs: numericMap(lists[1]) };
    });
    const tensors = [...inspector.querySelectorAll(':scope > .tensor')].map(node => {
      const metadata = text(node.querySelector(':scope > p')).split(' · '), dimensions = metadata[0].split(' × ').map(axis => axis.split('='));
      return { id: text(node.querySelector('h3')), shape: dimensions.map(d => Number(d[1])), axes: dimensions.map(d => d[0]), dtype: metadata[1], values: [...node.querySelectorAll('tbody td')].map(number), provenance: metadata.slice(3).join(' · '), precision: Number(metadata[2].replace('precision ', '')) };
    });
    return { state, record: { status: 'defined', outputs, steps, tensors, texts } };
  }) as { state: TextState; record: DefinedTextResult };
  // Admission of this COMPLETE actual root precedes ANY numerical/projection/quiz claim.
  const { query, report } = verify(actual);
  expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-61', scope: 'complete-ordered-public-record', frames: actual.record.steps.length, tensors: 28, outputs: Object.keys(actual.record.outputs).length, texts: 20 });
  expect(transport(actual.state)).toBe(transport(expected));
  expect(Object.keys(actual.record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  return actual.record;
}

const tensorSuffixes = ['Raw', 'X', 'WQBank', 'WKBank', 'WVBank', 'HeadToGroup', 'QProjection', 'KProjection', 'VProjection', 'Q', 'KCache', 'VCache', 'ScoreEvidence', 'Scores', 'Allowed', 'RowMaxima', 'AllowedCoordinates', 'Shifted', 'Terms', 'Denominators', 'Probabilities', 'WeightedProducts', 'WeightedPartials', 'HeadOutputs', 'Joined', 'CacheCounts', 'NativeArguments', 'NativeKinds'];
const textKeys = ['rawFields', 'projectionFields', 'scoreFields', 'allowedCoordinateFields', 'cacheFields', 'nativeIds', 'nativeKinds', 'nativeFields', 'mappingPolicy', 'projectionPolicy', 'attentionPolicy', 'nativePolicy', 'zeroPolicy', 'cachePolicy', 'limitsPolicy', 'graphStages', 'graphTensorIds', 'tracePolicy', 'summaryPolicy', 'validationPolicy'];
const primaryKeys = ['Hq', 'Hkv', 'joinedWidth', 'keyElements', 'valueElements', 'totalElements', 'logicalBytes', 'queryElements', 'scoreCells', 'sqrtCalls', 'expCalls', 'nativeElementaryCalls', 'frames', 'tensorCount'];
const questionIds = ['iv61-current-whole-sharing', 'iv61-legal-joined-shape', 'iv61-cache-units', 'iv61-query-gain-edit', 'iv61-contiguous-counterexample'];
const liveOptions = ['Single-head endpoint: one query path and one KV group; MHA and MQA endpoint descriptions coincide', 'MQA with multiple query heads: all query paths share one KV group', 'Intermediate GQA: multiple KV groups are each shared by a contiguous set of query heads', 'MHA with multiple query heads: each query head has its own KV group'];
const branch = (record: DefinedTextResult) => values(record, 'Raw')[0] === 1 ? 0 : values(record, 'Raw')[1] === 1 ? 1 : values(record, 'Raw')[1] === values(record, 'Raw')[0] ? 3 : 2;
function liveEvidence(record: DefinedTextResult) {
  const counts = values(record, 'CacheCounts'), joined = tensor(record, 'Joined');
  return `Saved head-to-group map=[${values(record, 'HeadToGroup').map(show).join(', ')}]; K=${show(counts[0])} scalars, V=${show(counts[1])} scalars, total=${show(counts[2])} scalars, logical payload=${show(counts[3])} bytes under the saved byte assumption. Joined shape=[${joined.shape.join(',')}], row0=${rowText(joined.values, 0, joined.shape[2])}, row1=${rowText(joined.values, 1, joined.shape[2])}.`;
}
async function currentQuestion(lab: Locator, record: DefinedTextResult) {
  const raw = values(record, 'Raw'), evidence = liveEvidence(record), map = `[${values(record, 'HeadToGroup').map(show).join(', ')}]`;
  const description = (record.texts.rawFields as string[]).map((key, i) => `${key}=${show(raw[i])}`).join(', '), question = questions(lab).first();
  await expect(question.locator('legend')).toHaveText(`1. Current WHOLE saved root: ${description}. ${evidence} Which description identifies the saved query paths and K/V sharing? Use this complete root independently of the selected trace step.`);
  await expect(question.locator('.answer-option')).toHaveText(liveOptions);
  await question.getByRole('radio').nth(branch(record)).check();
  await expect(question.getByRole('status')).toHaveText(`Correct. Read saved Raw Hq=${show(raw[0])}, Hkv=${show(raw[1])} and HeadToGroup=${map}. Option 1 applies only to 1/1; labelling that case exclusively MQA or exclusively MHA would be ambiguous. Option 2 requires Hq>1 and Hkv=1: sharing K/V does not merge queries. Option 3 requires 1<Hkv<Hq, the intermediate grouping (4/2 in this bounded domain). Option 4 requires Hq=Hkv>1, so the mapping gives a different KV group to every query head. ${evidence} Gains may make values equal or zero without changing these architectural identities. Byte width changes analytical payload only. Neither controls nor the playback cursor supply the answer.`);
}
async function answerAll(lab: Locator, record: DefinedTextResult) {
  for (const [i, answer] of [branch(record), 1, 1, 0, 0].entries()) await questions(lab).nth(i).getByRole('radio').nth(answer).check();
}
async function graded(lab: Locator, record: DefinedTextResult) {
  expect(await questions(lab).evaluateAll(nodes => nodes.map(node => node.getAttribute('data-question')))).toEqual(questionIds);
  await fixedQuestions(lab);
  const answers = [branch(record), 1, 1, 0, 0];
  const feedback = [liveEvidence(record), 'three two-feature messages join to six features', '16*2=32 bytes, then 16*4=64 bytes', 'setting k0=0 would tie row1 scores for BOTH mapped heads0/1', 'correct [0,0,1,1] differs from modulo [0,1,0,1]'];
  for (let i = 0; i < 5; i++) {
    const question = questions(lab).nth(i), radios = question.getByRole('radio');
    await expect(radios).toHaveCount(i === 0 ? 4 : 3);
    for (let option = 0; option < (i === 0 ? 4 : 3); option++) {
      await expect(radios.nth(option)).toHaveAttribute('name', `IV-61-${questionIds[i]}`);
      await radios.nth(option).check();
      await expect(question.getByRole('status')).toContainText(option === answers[i] ? /^Correct\. / : /^Try again\. /);
      await expect(question.getByRole('status')).toContainText(feedback[i]);
      for (const number of (i === 0 ? [1, 2, 3, 4] : [1, 2, 3])) await expect(question.getByRole('status')).toContainText(new RegExp(`[Oo]ption ${number}`));
    }
  }
  for (const i of [1, 2, 3, 4]) await expect(questions(lab).nth(i).locator('legend')).toContainText(/^\d\. Fixed /);
  await currentQuestion(lab, record);
}
async function selected(lab: Locator, record: DefinedTextResult, index: number) {
  const step = record.steps[index], selected = lab.locator('.trace');
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', step.id);
  await expect(lab.locator('[data-selected-step]')).toHaveText(step.label);
  await expect(selected.locator(':scope > .equation')).toHaveText(step.equation);
  await expect(selected.locator(':scope > p').last()).toHaveText(step.explanation);
  for (const [i, side] of (['inputs', 'outputs'] as const).entries()) {
    const pairs = await selected.locator('.operation-flow dl').nth(i).locator(':scope > div').evaluateAll(nodes => nodes.map(node => [node.querySelector('dt')!.textContent, node.querySelector('dd')!.textContent]));
    expect(pairs).toEqual(Object.entries(step[side]).map(([key, value]) => [key, show(value)]));
  }
  const live = lab.locator('[data-grouped-live-step]');
  await expect(live).toHaveAttribute('data-grouped-live-step', step.id);
  await expect(live).toHaveAttribute('aria-live', 'polite'); await expect(live).toHaveAttribute('aria-atomic', 'true');
  await expect(live).toHaveText(`Selected saved step ${step.id}. ${step.label}. Equation: ${step.equation}. ${step.explanation} Saved inputs: ${Object.entries(step.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Saved outputs: ${Object.entries(step.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.`);
  await expect(lab.locator('[data-grouped-step][aria-current="step"]')).toHaveAttribute('data-grouped-step', step.id);
}
async function projected(lab: Locator, record: DefinedTextResult) {
  const raw = values(record, 'Raw'), H = raw[0], K = raw[1], c = raw[16], A = H * (2 + c);
  expect(record.tensors.map(t => t.id)).toEqual(tensorSuffixes.map(id => `grouped_${id}`));
  expect(Object.keys(record.texts)).toEqual(textKeys); expect(record.texts.rawFields).toEqual(rawKeys);
  expect(record.steps).toHaveLength(23 * H + 8 * K + 3);
  expect(Object.keys(record.outputs)).toHaveLength(35 + (67 + c) * H + 32 * K);
  expect(record.tensors.reduce((sum, t) => sum + t.values.length, 0)).toBe(78 + 77 * H + 40 * K + 7 * A);
  for (const t of record.tensors) expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
  const aliases: string[] = [];
  for (const step of record.steps) {
    expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(step.outputs)) { const alias = `${step.id}_${key}`; aliases.push(alias); expect(Object.is(record.outputs[alias], value)).toBe(true); }
  }
  expect(Object.keys(record.outputs)).toEqual([...primaryKeys, ...aliases]);
  const order: string[] = [];
  for (let h = 0; h < H; h++) order.push(`grouped_map_${h}`);
  for (const kind of ['q', 'k', 'v']) for (let n = 0; n < (kind === 'q' ? H : K); n++) for (let i = 0; i < 2; i++) for (let d = 0; d < 2; d++) order.push(`grouped_${kind}_${n}_${i}_${d}`);
  order.push('grouped_sqrt');
  for (let h = 0; h < H; h++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) order.push(`grouped_score_${h}_${i}_${j}`);
  for (let h = 0; h < H; h++) for (let i = 0; i < 2; i++) order.push(`grouped_row_${h}_${i}`);
  for (let h = 0; h < H; h++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let d = 0; d < 2; d++) order.push(`grouped_weighted_${h}_${i}_${j}_${d}`);
  for (let i = 0; i < 2; i++) for (let h = 0; h < H; h++) for (let d = 0; d < 2; d++) order.push(`grouped_join_${i}_${h}_${d}`);
  order.push('grouped_cache', 'finish'); expect(record.steps.map(step => step.id)).toEqual(order);
  for (const suffix of ['HeadToGroup', 'Allowed', 'AllowedCoordinates', 'CacheCounts', 'NativeKinds']) {
    expect(tensor(record, suffix).dtype).toBe('int32'); expect(tensor(record, suffix).precision).toBe(0);
  }
  await open(lab.locator('[data-grouped-storage]')); await open(lab.locator('[data-grouped-policies]')); await open(lab.locator('[data-grouped-graph]'));
  const stored = await lab.locator('[data-grouped-tensor]').evaluateAll(nodes => nodes.map(node => ({
    id: node.getAttribute('data-grouped-tensor'), metadata: [...node.querySelectorAll(':scope > p')].map(p => p.textContent),
    cells: [...node.querySelectorAll('[data-grouped-cell]')].map(cell => [cell.getAttribute('data-grouped-cell'), cell.getAttribute('data-storage-index'), cell.textContent]),
  })));
  expect(stored).toEqual(record.tensors.map(t => ({ id: t.id, metadata: [`${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · shape [${t.shape.join(',')}] · ${t.dtype} · declared display precision ${t.precision} · ${t.values.length} stored cells`, t.provenance], cells: t.values.map((value, index) => [`${t.id}:${index}`, String(index), show(value)]) })));
  const rows = async (selector: string) => lab.locator(selector).evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll(':scope > th,:scope > td')].map(cell => cell.textContent)));
  expect(await rows('[data-grouped-raw]')).toEqual(rawKeys.map((key, i) => [String(i), key, show(raw[i])]));
  expect(await lab.locator('[data-grouped-stage]').allTextContents()).toEqual(record.texts.graphStages);
  const graph = await lab.locator('[data-grouped-graph-tensor]').evaluateAll(nodes => nodes.map(node => [node.getAttribute('data-grouped-graph-tensor'), node.textContent]));
  expect(graph).toEqual((record.texts.graphTensorIds as string[]).map(id => {
    const t = record.tensors.find(t => t.id === id)!;
    return [id, `${id} · ${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · [${t.shape.join(',')}] · ${t.values.map(show).join(', ')}`];
  }));
  await expect(lab.locator('[data-grouped-basis]')).toHaveText(`Saved X rows: ${rowText(values(record, 'X'), 0, 2)}; ${rowText(values(record, 'X'), 1, 2)}. Row-feature storage uses X[i,f] times W[n,f,d]. Both products and their direct sum execute; the gain multiplies that saved sum afterwards.`);
  const banks: string[][] = [], heads: string[][] = [], caches: string[][] = [], projections: string[][] = [], scores: string[][] = [], weighted: string[][] = [], joins: string[][] = [];
  for (const bank of ['WQBank', 'WKBank', 'WVBank']) for (let n = 0; n < 4; n++) for (let f = 0; f < 2; f++) banks.push([bank, String(n), String(f), rowText(values(record, bank), n * 2 + f, 2)]);
  expect(await rows('[data-grouped-bank]')).toEqual(banks);
  for (let h = 0; h < H; h++) heads.push([String(h), show(values(record, 'HeadToGroup')[h]), show(frame(record, `grouped_map_${h}`).inputs.groupWidth), rowText(values(record, 'Q'), h * 2, 2), rowText(values(record, 'Q'), h * 2 + 1, 2), rowText(values(record, 'HeadOutputs'), h * 2, 2), rowText(values(record, 'HeadOutputs'), h * 2 + 1, 2)]);
  expect(await rows('[data-grouped-head]')).toEqual(heads);
  for (let g = 0; g < K; g++) for (let j = 0; j < 2; j++) caches.push([String(g), String(j), String((g * 2 + j) * 2), rowText(values(record, 'KCache'), g * 2 + j, 2), rowText(values(record, 'VCache'), g * 2 + j, 2)]);
  expect(await rows('[data-grouped-cache]')).toEqual(caches);
  for (const kind of ['Q', 'K', 'V']) for (let n = 0; n < (kind === 'Q' ? H : K); n++) for (let i = 0; i < 2; i++) for (let d = 0; d < 2; d++) {
    const s = frame(record, `grouped_${kind.toLowerCase()}_${n}_${i}_${d}`);
    projections.push([kind, String(n), String(i), String(d), `[${show(s.inputs.x0)}, ${show(s.inputs.x1)}]`, `[${show(s.inputs.w0)}, ${show(s.inputs.w1)}]`, show(s.inputs.gain), ...['product0', 'product1', 'unscaled', 'value'].map(key => show(s.outputs[key]))]);
  }
  expect(await rows('[data-grouped-projection]')).toEqual(projections);
  for (let h = 0; h < H; h++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const at = (h * 2 + i) * 2 + j, s = frame(record, `grouped_score_${h}_${i}_${j}`), r = frame(record, `grouped_row_${h}_${i}`);
    scores.push([String(h), show(s.inputs.g), String(i), String(j), String(at), `[${show(s.inputs.q0)}, ${show(s.inputs.q1)}]`, `[${show(s.inputs.k0)}, ${show(s.inputs.k1)}]`, show(s.outputs.product0), show(s.outputs.product1), show(s.outputs.dot), show(s.inputs.divisor), show(values(record, 'Scores')[at]), show(values(record, 'Allowed')[at]), show(values(record, 'RowMaxima')[h * 2 + i]), Object.hasOwn(r.outputs, `shifted${j}`) ? show(r.outputs[`shifted${j}`]) : 'Absent: forbidden key; no exponential', show(values(record, 'Terms')[at]), show(values(record, 'Denominators')[h * 2 + i]), show(values(record, 'Probabilities')[at])]);
    for (let d = 0; d < 2; d++) {
      const at = ((h * 2 + i) * 2 + j) * 2 + d, s = frame(record, `grouped_weighted_${h}_${i}_${j}_${d}`);
      weighted.push([String(h), show(s.inputs.g), String(i), String(j), String(d), String(at), show(s.inputs.probability), show(s.inputs.value), show(s.inputs.previous), show(values(record, 'WeightedProducts')[at]), show(values(record, 'WeightedPartials')[at])]);
    }
  }
  expect(await rows('[data-grouped-score]')).toEqual(scores); expect(await rows('[data-grouped-weighted]')).toEqual(weighted);
  for (let i = 0; i < 2; i++) for (let h = 0; h < H; h++) for (let d = 0; d < 2; d++) {
    const s = frame(record, `grouped_join_${i}_${h}_${d}`);
    joins.push([String(i), String(h), String(d), show(s.inputs.sourceOffset), show(s.inputs.destinationOffset), show(s.inputs.value), show(values(record, 'Joined')[s.inputs.destinationOffset])]);
  }
  expect(await rows('[data-grouped-join]')).toEqual(joins);
  expect(await rows('[data-grouped-output]')).toEqual([0, 1].map(i => [String(i), rowText(values(record, 'Joined'), i, 2 * H)]));
  const units = ['K scalars retained', 'V scalars retained', 'K+V scalars retained', 'Analytical bytes for one layer', 'Q activation scalars; excluded from KV payload', 'Dense query/key score cells; excluded from KV payload'];
  expect(await rows('[data-grouped-count]')).toEqual((record.texts.cacheFields as string[]).map((key, i) => [key, show(values(record, 'CacheCounts')[i]), units[i]]));
  expect(await rows('[data-grouped-summary]')).toEqual(primaryKeys.map(key => [key, show(record.outputs[key])]));
  for (const [key, value] of Object.entries(record.texts)) if (typeof value === 'string') await expect(lab.locator(`[data-grouped-policy="${key}"]`)).toHaveText(`${key}: ${value}`);
  expect(await rows('[data-grouped-native]')).toEqual((record.texts.nativeIds as string[]).map((id, i) => [String(i), id, (record.texts.nativeKinds as string[])[i], show(values(record, 'NativeKinds')[i]), show(values(record, 'NativeArguments')[2 * i]), show(values(record, 'NativeArguments')[2 * i + 1])]));
  await expect(lab.locator('[data-grouped-logical-bytes]')).toHaveText(`${show(record.outputs.logicalBytes)} bytes`);
}
function nativeCopies(record: DefinedTextResult) {
  const raw = values(record, 'Raw'), coordinates = values(record, 'AllowedCoordinates'), args = values(record, 'NativeArguments'), kinds = values(record, 'NativeKinds'), ids = record.texts.nativeIds as string[];
  expect(ids[0]).toBe('grouped_sqrt'); expect(kinds[0]).toBe(0); expect(Object.is(args[0], 2)).toBe(true);
  expect(Object.is(args[1], frame(record, 'grouped_sqrt').outputs.divisor)).toBe(true);
  expect(Object.is(args[1], record.outputs.grouped_sqrt_divisor)).toBe(true);
  const expectedIds = ['grouped_sqrt']; let e = 0;
  for (let h = 0; h < raw[0]; h++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const at = (h * 2 + i) * 2 + j, row = frame(record, `grouped_row_${h}_${i}`), score = frame(record, `grouped_score_${h}_${i}_${j}`);
    expect(Object.is(score.inputs.divisor, args[1])).toBe(true);
    expect(Object.is(score.outputs.score, values(record, 'Scores')[at])).toBe(true);
    if (j <= i && (j === 0 || raw[16] === 1)) {
      const id = `grouped_exp_${h}_${i}_${j}`; expectedIds.push(id);
      expect(coordinates.slice(3 * e, 3 * e + 3)).toEqual([h, i, j]); expect(kinds[e + 1]).toBe(1);
      for (const value of [values(record, 'Shifted')[e], row.outputs[`shifted${j}`], record.outputs[`grouped_row_${h}_${i}_shifted${j}`]]) expect(Object.is(value, args[2 * (e + 1)])).toBe(true);
      for (const value of [values(record, 'Terms')[at], row.outputs[`term${j}`], record.outputs[`grouped_row_${h}_${i}_term${j}`]]) expect(Object.is(value, args[2 * (e + 1) + 1])).toBe(true);
      e++;
    } else {
      expect(Object.is(values(record, 'Terms')[at], 0)).toBe(true); expect(Object.is(values(record, 'Probabilities')[at], 0)).toBe(true);
      expect(row.outputs).not.toHaveProperty(`shifted${j}`);
      for (let d = 0; d < 2; d++) expect(frame(record, `grouped_weighted_${h}_${i}_${j}_${d}`).outputs).toHaveProperty('sum');
    }
  }
  expect(ids).toEqual(expectedIds); expect(record.texts.nativeKinds).toEqual(ids.map((_, i) => i ? 'exp' : 'sqrt'));
  expect(ids).toHaveLength(1 + raw[0] * (2 + raw[16]));
}
async function withheld(lab: Locator) {
  for (const selector of ['[data-grouped-root]', '.numeric-summary', '.trace-start', '.trace', '.tensor-inspector', '.exercises']) await expect(lab.locator(selector)).toHaveCount(0);
  for (const key of rawKeys) { await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true'); await expect(field(lab, key)).toHaveAttribute('aria-describedby', 'IV-61-error'); }
}
async function fault(lab: Locator, expected: TextState, code: string, reason: string) {
  const state = await lab.locator('.lab-controls input,.lab-controls select').evaluateAll(nodes => Object.fromEntries(nodes.map(node => [(node as HTMLInputElement).name, Number((node as HTMLInputElement).value)])));
  const message = await lab.locator('#IV-61-error[role="alert"]').textContent();
  if (!message || !message.includes(': ')) throw Error('Missing captured fault');
  const actual = { state, record: { status: 'unavailable', code: message.slice(0, message.indexOf(': ')), reason: message.slice(message.indexOf(': ') + 2) } };
  const { query, report } = verify(actual);
  expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
  expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-61', scope: 'complete-unavailable-record', code });
  expect(transport(state)).toBe(transport(expected)); await expect(lab.locator('#IV-61-error')).toHaveText(`${code}: ${reason}`); await withheld(lab);
}
async function pythonPanels(lab: Locator) {
  const prose = lab.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," lesson-prose ")]');
  const panels = prose.locator('details.python-source'); await expect(panels).toHaveCount(3);
  for (const [i, path] of ['code/python/p15/decoder_reference.py', 'code/python/p15/grouped_reference.py', 'code/python/p15/iv61.py'].entries()) {
    await open(panels.nth(i));
    await expect(panels.nth(i).locator('pre code')).toBeVisible(); await expect(panels.nth(i).locator('pre')).toHaveAttribute('tabindex', '0');
    const actual = await panels.nth(i).locator('pre code').textContent();
    expect(actual).toBe(readFileSync(resolve(ROOT, path), 'utf8')); // FULL body, no trim/substring.
  }
}

test('IV61 default complete ordered DOM root and every saved projection — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug), record = await capture(lab, defaults);
  expect(record.steps).toHaveLength(111); expect(record.tensors).toHaveLength(28);
  expect(record.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(550);
  expect(Object.keys(record.outputs)).toHaveLength(371); expect(Object.keys(record.texts)).toHaveLength(20);
  expect(values(record, 'HeadToGroup')).toEqual([0, 0, 1, 1]);
  expect(values(record, 'Joined').slice(0, 8)).toEqual([1, 0, 1, 0, 2, 0, 2, 0]);
  expect(values(record, 'CacheCounts')).toEqual([8, 8, 16, 32, 16, 16]);
  expect(frame(record, 'grouped_cache').inputs).toEqual({ B: 1, Tq: 2, Tk: 2, Hq: 4, Hkv: 2, Dk: 2, Dv: 2, elementBytes: 2 });
  await projected(lab, record); nativeCopies(record); await selected(lab, record, 0); await graded(lab, record);
});

test('IV61 all eight pairs and both key1 branches retain every original group and joined head — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  const maps = [[0], [0, 0], [0, 1], [0, 0, 0], [0, 1, 2], [0, 0, 0, 0], [0, 0, 1, 1], [0, 1, 2, 3]];
  for (const [index, [Hq, Hkv]] of pairs.entries()) for (const key1 of [0, 1]) {
    const state = { ...defaults, Hq, Hkv, key1 }; await edit(lab, state); const record = await capture(lab, state);
    expect(values(record, 'HeadToGroup')).toEqual(maps[index]);
    expect(tensor(record, 'Q').shape).toEqual([1, Hq, 2, 2]);
    for (const name of ['KCache', 'VCache']) { expect(tensor(record, name).shape).toEqual([1, Hkv, 2, 2]); expect(values(record, name)).toHaveLength(4 * Hkv); }
    expect(tensor(record, 'Scores').axes).toEqual(['B', 'Hq', 'Tq', 'Tk']);
    expect(tensor(record, 'Joined').shape).toEqual([1, 2, 2 * Hq]);
    for (let i = 0; i < 2; i++) for (let h = 0; h < Hq; h++) for (let d = 0; d < 2; d++) {
      const source = (h * 2 + i) * 2 + d, destination = (i * Hq + h) * 2 + d, s = frame(record, `grouped_join_${i}_${h}_${d}`);
      expect(s.inputs.sourceOffset).toBe(source); expect(s.inputs.destinationOffset).toBe(destination);
      for (const word of [s.inputs.value, s.outputs.value, values(record, 'Joined')[destination], record.outputs[`${s.id}_value`]]) expect(Object.is(word, values(record, 'HeadOutputs')[source])).toBe(true);
    }
    await projected(lab, record); nativeCopies(record); await currentQuestion(lab, record);
  }
});

test('IV61 independent head menus and every invalid pair/dormant draft withhold stale roots — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  expect(await lab.locator('.lab-controls input,.lab-controls select').evaluateAll(nodes => nodes.map(node => (node as HTMLInputElement).name))).toEqual(rawKeys);
  await expect(lab.locator('.lab-controls select')).toHaveCount(5); await expect(lab.locator('.lab-controls input[type=number]')).toHaveCount(12);
  for (const key of ['Hq', 'Hkv']) await expect(field(lab, key).locator('option')).toHaveText(['1', '2', '3', '4']);
  for (const [Hq, Hkv] of [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 2], [3, 4], [4, 3]]) {
    const state = { ...defaults, Hq, Hkv }; await edit(lab, state);
    await fault(lab, state, 'INVALID_INPUT', 'Hq must be divisible by Hkv, with Hkv no greater than Hq.');
    await expect(field(lab, 'Hq')).toHaveValue(String(Hq)); await expect(field(lab, 'Hkv')).toHaveValue(String(Hkv));
    await edit(lab, { Hkv: 1 }); await currentQuestion(lab, await capture(lab, { ...state, Hkv: 1 }));
  }
  // Hq-only edits retain Hkv rather than silently repairing the pair.
  await edit(lab, defaults); await capture(lab, defaults); await edit(lab, { Hq: 3 });
  await fault(lab, { ...defaults, Hq: 3 }, 'INVALID_INPUT', 'Hq must be divisible by Hkv, with Hkv no greater than Hq.');
  for (const key of gains) {
    const state = { ...defaults, Hq: 1, Hkv: 1 }; await edit(lab, state); await capture(lab, state);
    for (const draft of ['', '-1.5', '1.5', '1e309']) {
      await edit(lab, { [key]: draft }); await expect(lab.getByRole('alert')).toContainText(`(${key}; includes -0)`); await withheld(lab);
      await edit(lab, { [key]: 1 }); const recovered = await capture(lab, state);
      await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'false'); await expect(field(lab, key)).not.toHaveAttribute('aria-describedby', /.+/);
      await currentQuestion(lab, recovered);
    }
  }
  await edit(lab, { ...defaults, Hq: 1, Hkv: 1, q3: '', v3: 1.5, q0: .25 }); await withheld(lab);
  await expect(lab.getByRole('alert')).toContainText('q3'); await edit(lab, { q3: 1 });
  await expect(lab.getByRole('alert')).toContainText('v3'); await withheld(lab);
  await edit(lab, { Hq: 4, Hkv: 4 }); await expect(lab.getByRole('alert')).toContainText('v3'); await withheld(lab);
  await edit(lab, { v3: 1 }); const retained = await capture(lab, { ...defaults, Hkv: 4, q0: .25 });
  expect(values(retained, 'Raw')[3]).toBe(.25);
  const input = field(lab, 'q0'); await input.focus(); await input.press('ControlOrMeta+A'); await input.press('Backspace'); await input.pressSequentially('1e');
  await withheld(lab); await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await capture(lab, defaults);
});

test('IV61 analytical bytes and all twelve active/inactive gain controls preserve their distinct scopes — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  await expect(field(lab, 'elementBytes').locator('option')).toHaveText(['2 bytes — analytical assumption', '4 bytes — analytical assumption', '8 bytes — analytical assumption']);
  for (const [Hq, Hkv] of pairs) {
    const base = { ...defaults, Hq, Hkv }; await edit(lab, base); const baseline = await capture(lab, base);
    for (const elementBytes of [2, 4, 8]) {
      await edit(lab, { elementBytes }); const record = await capture(lab, { ...base, elementBytes });
      expect(values(record, 'CacheCounts')).toEqual([4 * Hkv, 4 * Hkv, 8 * Hkv, 8 * Hkv * elementBytes, 4 * Hq, 4 * Hq]);
      for (const name of ['Q', 'KCache', 'VCache', 'Scores', 'Probabilities', 'HeadOutputs', 'Joined', 'NativeArguments']) expect(transport(values(record, name))).toBe(transport(values(baseline, name)));
      await expect(lab.locator('[data-grouped-root]')).toContainText('All actual scalar calculations remain binary64 at every byte choice.');
      await currentQuestion(lab, record);
    }
  }
  for (const key of gains) {
    await edit(lab, defaults); const baseline = await capture(lab, defaults);
    const control = field(lab, key); await expect(control).toHaveAttribute('step', 'any'); await expect(control).toHaveAttribute('min', '-1'); await expect(control).toHaveAttribute('max', '1');
    for (const value of [-1, .25, 1]) {
      await edit(lab, { [key]: value }); const record = await capture(lab, { ...defaults, [key]: value });
      expect(Object.is(values(record, 'Raw')[rawKeys.indexOf(key)], value)).toBe(true);
      expect(record.steps.map(s => s.id)).toEqual(baseline.steps.map(s => s.id));
    }
    const base = { ...defaults, Hq: 1, Hkv: 1 }; await edit(lab, base); const single = await capture(lab, base);
    if (!key.endsWith('0')) {
      await edit(lab, { [key]: -.25 }); const dormant = await capture(lab, { ...base, [key]: -.25 });
      for (const name of ['Q', 'KCache', 'VCache', 'Scores', 'Probabilities', 'Joined']) expect(transport(values(dormant, name))).toBe(transport(values(single, name)));
      expect(transport(values(dormant, 'Raw'))).not.toBe(transport(values(single, 'Raw')));
      await projected(lab, dormant); await currentQuestion(lab, dormant);
    }
  }
});

test('IV61 all twelve WORD negative-zero gains, fixed positive zeros and actual native copy chains — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  for (const [Hq, Hkv] of [[4, 4], [1, 1]]) for (const key of gains) {
    const state = { ...defaults, Hq, Hkv, [key]: -0 }; await edit(lab, state); const record = await capture(lab, state);
    const offset = rawKeys.indexOf(key); expect(Object.is(values(record, 'Raw')[offset], -0)).toBe(true);
    expect(transport({ state, record })).toContain('-0.0');
    const kind = key[0], n = Number(key[1]), active = n < (kind === 'q' ? state.Hq : state.Hkv);
    if (active) for (let i = 0; i < 2; i++) for (let d = 0; d < 2; d++) expect(Object.is(frame(record, `grouped_${kind}_${n}_${i}_${d}`).inputs.gain, -0)).toBe(true);
    for (const name of ['X', 'WQBank', 'WKBank', 'WVBank']) for (const word of values(record, name)) if (word === 0) expect(Object.is(word, 0)).toBe(true);
    nativeCopies(record); await projected(lab, record); await currentQuestion(lab, record);
  }
  await edit(lab, { ...defaults, q0: -0 }); const direct = await capture(lab, { ...defaults, q0: -0 });
  expect(values(direct, 'Q').slice(0, 4).map(show)).toEqual(['-0', '-0', '-0', '-0']);
  expect(Object.is(frame(direct, 'grouped_score_0_0_0').outputs.dot, -0)).toBe(true);
  await edit(lab, { ...defaults, q2: -0 }); const tied = await capture(lab, { ...defaults, q2: -0 });
  expect(values(tied, 'Scores').slice(10, 12).map(show)).toEqual(['-0', '0']);
  expect(Object.is(values(tied, 'RowMaxima')[5], 0)).toBe(true);
  expect(['shifted0', 'shifted1'].map(key => show(frame(tied, 'grouped_row_2_1').outputs[key]))).toEqual(['-0', '0']);
  nativeCopies(tied);
  await edit(lab, { ...defaults, Hkv: 4 }); const mha = await capture(lab, { ...defaults, Hkv: 4 });
  expect(Object.is(values(mha, 'WeightedProducts')[19], -0)).toBe(true); // h2,i0,j1,d1: +0 * -1.
  nativeCopies(mha); await projected(lab, mha);
});

test('IV61 key masks empty the whole root or retain all forbidden score/product work and recover — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  for (const [Hq, Hkv] of pairs) for (const key1 of [0, 1]) {
    const bad = { ...defaults, Hq, Hkv, key0: 0, key1 }; await edit(lab, bad);
    await fault(lab, bad, 'FULLY_MASKED_ROW', 'This query has no allowed keys; no probability distribution exists.');
    await edit(lab, { q0: 0, k0: 0, v0: 0 });
    await fault(lab, { ...bad, q0: 0, k0: 0, v0: 0 }, 'FULLY_MASKED_ROW', 'This query has no allowed keys; no probability distribution exists.');
    const state = { ...defaults, Hq, Hkv, key1 }; await edit(lab, state); const record = await capture(lab, state);
    nativeCopies(record);
    expect(values(record, 'Allowed')).toEqual(Array.from({ length: Hq }, () => [1, 0, 1, key1]).flat());
    if (key1 === 0) for (let h = 0; h < Hq; h++) for (let i = 0; i < 2; i++) {
      const g = values(record, 'HeadToGroup')[h];
      expect(values(record, 'HeadOutputs').slice((h * 2 + i) * 2, (h * 2 + i) * 2 + 2)).toEqual(values(record, 'VCache').slice(g * 4, g * 4 + 2));
    }
    await projected(lab, record); await currentQuestion(lab, record);
  }
});

test('IV61 q1, shared k0 and shared v0 edits produce different head-local effects — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); const baseline = await capture(lab, defaults);
  for (const key of ['q1', 'k0', 'v0']) {
    const state = { ...defaults, [key]: 0 }; await edit(lab, state); const record = await capture(lab, state);
    expect(values(record, 'HeadToGroup')).toEqual([0, 0, 1, 1]); expect(values(record, 'CacheCounts')).toEqual(values(baseline, 'CacheCounts'));
    for (const name of ['Probabilities', 'HeadOutputs']) expect(transport(values(record, name).slice(8))).toBe(transport(values(baseline, name).slice(8)));
    if (key === 'q1') {
      for (const name of ['KCache', 'VCache']) expect(transport(values(record, name))).toBe(transport(values(baseline, name)));
      expect(transport(values(record, 'Probabilities').slice(0, 4))).toBe(transport(values(baseline, 'Probabilities').slice(0, 4)));
      expect(values(record, 'Probabilities').slice(6, 8)).toEqual([.5, .5]); expect(values(record, 'HeadOutputs').slice(6, 8)).toEqual([.5, .5]);
    } else if (key === 'k0') {
      for (const name of ['Q', 'VCache']) expect(transport(values(record, name))).toBe(transport(values(baseline, name)));
      for (const start of [2, 6]) expect(values(record, 'Probabilities').slice(start, start + 2)).toEqual([.5, .5]);
    } else {
      for (const name of ['Q', 'KCache', 'Scores', 'Probabilities', 'NativeArguments']) expect(transport(values(record, name))).toBe(transport(values(baseline, name)));
      expect(values(record, 'HeadOutputs').slice(0, 8).every(word => word === 0)).toBe(true);
    }
    expect(transport(values(record, 'Joined'))).not.toBe(transport(values(baseline, 'Joined')));
    nativeCopies(record); await projected(lab, record); await graded(lab, record);
  }
});

test('IV61 exactly five corrective graders cover all four live classes and fixed premises after edits — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  for (const [Hq, Hkv] of [[1, 1], [4, 1], [4, 2], [4, 4]]) for (const key1 of [0, 1]) {
    const state = { ...defaults, Hq, Hkv, key1, elementBytes: 8, q1: -.25, k0: .5, v0: -.5 };
    await edit(lab, state); const record = await capture(lab, state); await graded(lab, record);
    const fixed = await questions(lab).locator('legend').allTextContents();
    await edit(lab, { v0: .25 }); const changed = await capture(lab, { ...state, v0: .25 }); await graded(lab, changed);
    expect((await questions(lab).locator('legend').allTextContents()).slice(1)).toEqual(fixed.slice(1));
    await expect(questions(lab).first().locator('legend')).not.toHaveText(fixed[0]);
  }
});

test('IV61 cursor families, every raw edit, reset and disclosures preserve the correct grading lifecycle — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  for (const [Hq, Hkv] of [[1, 1], [4, 1], [4, 2], [4, 4]]) {
    const state = { ...defaults, Hq, Hkv }; await edit(lab, state); const baseline = await capture(lab, state);
    const prompt = await questions(lab).first().locator('legend').textContent();
    const families = ['grouped_map_', 'grouped_q_', 'grouped_k_', 'grouped_v_', 'grouped_sqrt', 'grouped_score_', 'grouped_row_', 'grouped_weighted_', 'grouped_join_', 'grouped_cache', 'finish'];
    const indices = [...new Set([...families.map(prefix => baseline.steps.findIndex(step => step.id.startsWith(prefix))), baseline.steps.length - 2])];
    for (const index of indices) {
      await answerAll(lab, baseline); await lab.locator('#IV-61-trace').selectOption(String(index));
      const same = await capture(lab, state); expect(transport(same)).toBe(transport(baseline));
      await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
      await selected(lab, same, index); await expect(questions(lab).first().locator('legend')).toHaveText(prompt!); await currentQuestion(lab, same);
    }
  }
  for (const key of rawKeys) {
    await edit(lab, defaults); const baseline = await capture(lab, defaults); await answerAll(lab, baseline);
    const value = key === 'Hq' ? 2 : key === 'Hkv' ? 1 : key === 'elementBytes' ? 4 : key.startsWith('key') ? 0 : .25;
    const state = { ...defaults, [key]: value }; await edit(lab, { [key]: value });
    if (key === 'key0') { await fault(lab, state, 'FULLY_MASKED_ROW', 'This query has no allowed keys; no probability distribution exists.'); continue; }
    const record = await capture(lab, state);
    await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
    await selected(lab, record, 0); await currentQuestion(lab, record);
  }
  await edit(lab, defaults); const record = await capture(lab, defaults); await answerAll(lab, record);
  for (const details of await lab.locator('[data-control-group],[data-grouped-graph],[data-grouped-storage],[data-grouped-operations],[data-grouped-policies],.tensor-inspector,.trace-start').all()) {
    const summary = details.locator(':scope > summary'); await summary.focus(); await summary.press('Enter'); await summary.press('Enter');
    await expect(questions(lab).locator('input:checked')).toHaveCount(5);
  }
  for (const [button, index] of [['Next step', 1], ['Previous step', 0]] as const) {
    await answerAll(lab, record); await lab.getByRole('button', { name: button, exact: true }).click();
    await selected(lab, await capture(lab, defaults), index); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  }
  await answerAll(lab, record); await edit(lab, { q3: -.25 }); const edited = await capture(lab, { ...defaults, q3: -.25 }); await answerAll(lab, edited);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  const reset = await capture(lab, defaults); await selected(lab, reset, 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  for (const [key, value] of Object.entries(defaults)) await expect(field(lab, key)).toHaveValue(show(value));
});

test('IV61 native keyboard, visible focus, table scrolling and 44px/touch controls — UNRUN', async ({ page, isMobile }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  for (const details of await lab.locator('[data-control-group],[data-grouped-storage],[data-grouped-operations],[data-grouped-policies],[data-grouped-graph]').all()) await open(details);
  for (const key of rawKeys) { await field(lab, key).focus(); await expect(field(lab, key)).toBeFocused(); }
  await field(lab, 'Hkv').focus(); await field(lab, 'Hkv').press('Home'); await field(lab, 'Hkv').press('Enter');
  await capture(lab, { ...defaults, Hkv: 1 });
  await field(lab, 'Hq').focus(); await field(lab, 'Hq').press('Home'); await field(lab, 'Hq').press('Enter');
  await currentQuestion(lab, await capture(lab, { ...defaults, Hq: 1, Hkv: 1 }));
  const gain = field(lab, 'q0'); await gain.focus(); await gain.press('ControlOrMeta+A'); await gain.press('Backspace'); await withheld(lab);
  await gain.pressSequentially('0.25'); await capture(lab, { ...defaults, Hq: 1, Hkv: 1, q0: .25 });
  const scroll = lab.locator('[data-grouped-tensor="grouped_Raw"] .table-scroll'); await open(lab.locator('[data-grouped-storage]'));
  await scroll.focus(); await scroll.press('ArrowRight'); await expect(scroll).toBeFocused();
  await expect(scroll).toHaveCSS('outline-style', 'solid'); await expect(scroll).toHaveCSS('outline-width', '3px');
  expect(await scroll.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  await expect.poll(() => scroll.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  const regions = await lab.locator('.grouped-view .table-scroll').evaluateAll(nodes => nodes.map(node => ({ label: node.getAttribute('aria-label'), caption: node.querySelector('caption')?.textContent, tab: node.getAttribute('tabindex'), role: node.getAttribute('role') })));
  for (const region of regions) { expect(region.label).toBeTruthy(); expect(region.caption).toBe(region.label); expect(region.tab).toBe('0'); expect(region.role).toBe('region'); }
  for (const target of await lab.locator('.lab-controls input,.lab-controls select,button,summary,.answer-option').all()) {
    const box = await target.boundingBox(); expect(box).not.toBeNull(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  const reset = lab.getByRole('button', { name: 'Reset example', exact: true });
  if (isMobile) { expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0); await reset.tap(); }
  else { await reset.focus(); await reset.press('Enter'); }
  await selected(lab, await capture(lab, defaults), 0);
  const next = lab.getByRole('button', { name: 'Next step', exact: true }); await next.focus(); await next.press('Enter');
  await selected(lab, await capture(lab, defaults), 1);
  const radio = questions(lab).first().getByRole('radio').first(); await radio.focus(); await radio.press('ArrowRight'); await radio.press('ArrowRight');
  await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
  if (isMobile) { await questions(lab).nth(1).locator('.answer-option').nth(1).tap(); await expect(questions(lab).nth(1).getByRole('status')).toContainText('Correct.'); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('IV61 three viewports, two actual themes and observable reduced-motion behavior — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport); const themes: string[] = [];
    for (let i = 0; i < 2; i++) {
      await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter');
      const record = await capture(lab, defaults), theme = await page.locator('html').getAttribute('data-theme');
      expect(['light', 'dark']).toContain(theme); themes.push(theme!);
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme!);
      await expect(page.locator('html')).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 30, 32)' : 'rgb(246, 242, 233)');
      await expect(lab).toHaveCSS('background-color', theme === 'dark' ? 'rgb(30, 40, 42)' : 'rgb(255, 253, 247)');
      for (const details of await lab.locator('[data-control-group]').all()) await open(details);
      await projected(lab, record); await currentQuestion(lab, record);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (viewport.width === 390) {
        expect(await lab.locator('.lab-controls').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
        expect(await lab.locator('.grouped-view .operation-flow').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
      }
    }
    expect(new Set(themes).size).toBe(2);
  }
  const probe = lab.locator('[data-grouped-tensor="grouped_Raw"] .table-scroll');
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await probe.evaluate(node => node.setAttribute('data-iv61-motion-probe', ''));
  const style = await page.addStyleTag({ content: '[data-iv61-motion-probe]{transition-duration:2s;animation-name:iv61-probe;animation-duration:3s;scroll-behavior:smooth}' });
  try {
    await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv61-probe');
    await expect(probe).toHaveCSS('animation-duration', '3s'); await expect(probe).toHaveCSS('scroll-behavior', 'smooth');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await capture(lab, defaults);
    await expect(probe).toHaveCSS('transition-duration', '0s'); await expect(probe).toHaveCSS('animation-name', 'none');
    await expect(probe).toHaveCSS('animation-duration', '0s'); await expect(probe).toHaveCSS('scroll-behavior', 'auto');
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await expect(probe).toHaveCSS('transition-duration', '2s');
  } finally { await probe.evaluate(node => node.removeAttribute('data-iv61-motion-probe')); await style.evaluate(node => node.parentNode?.removeChild(node)); await page.emulateMedia({ reducedMotion: 'no-preference' }); }
});

test('IV61 single C2 mount, real prerequisites, production root/subpath and three exact FULL Python bodies — UNRUN', async ({ page, baseURL }) => {
  if (!baseURL) throw Error('Owner must supply the root or /neural-networks/ production BOOK_TEST_URL.');
  const base = new URL(baseURL); expect(['/', '/neural-networks/']).toContain(base.pathname);
  const externalRequests: string[] = [];
  page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) externalRequests.push(url.href); });
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  await expect(page.locator('section.lesson-lab[data-lesson="IV-61"]')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Multi-Query and Grouped-Query Attention');
  expect(new URL(page.url()).pathname).toBe(new URL(`chapters/${slug}/`, base).pathname);
  const prose = page.locator('.lesson-prose');
  for (const [id, target] of [['IV-29', 'head-concatenation-and-output-projection'], ['IV-50', 'kv-cache-memory-latency-and-invalidation']]) {
    const link = prose.getByRole('link', { name: new RegExp(`^${id} — `) }).first();
    await expect(link).toBeVisible(); await expect(link).toHaveAttribute('href', new URL(`chapters/${target}/`, base).pathname);
  }
  for (const [id, target, origin] of [
    ['II.4', 'vector-dot-product', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['II.10', 'matrix-composition', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['VIII.2', 'rounding-representation-error', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['III-16', 'softmax-regression', process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/'],
    ['III-41', 'composition-learned-representations', process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/'],
  ]) {
    const link = prose.getByRole('link', { name: new RegExp('^' + id.replaceAll('.', '[.]') + ' — ') }).first();
    await expect(link).toBeVisible(); await expect(link).toHaveAttribute('href', new URL(`chapters/${target}/`, origin.endsWith('/') ? origin : origin + '/').href);
  }
  await pythonPanels(lab); await expect(prose.locator('.exercises fieldset')).toHaveCount(5); expect(externalRequests).toEqual([]);
  await page.goto('contents/'); await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-61');
  const chapter = page.getByRole('link', { name: 'Multi-Query and Grouped-Query Attention', exact: true });
  await expect(chapter).toHaveAttribute('href', new URL(`chapters/${slug}/`, base).pathname); await chapter.click();
  await capture(page.locator('[data-lesson="IV-61"]'), defaults);
});

test('IV61 installed production edition reloads and recomputes actual offline edits without network — UNRUN', async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Owner must serve a complete production edition with its installed service worker.');
  const lab = await openLab(page, 'IV-61', slug); await capture(lab, defaults);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(new URL(scope).pathname).toBe(new URL(baseURL).pathname);
  const online = await capture(lab, defaults); const external: string[] = [], origin = new URL(baseURL).origin;
  page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) external.push(url.href); });
  await context.setOffline(true);
  try {
    await page.reload(); expect(await page.evaluate(() => navigator.onLine)).toBe(false);
    const offline = await capture(lab, defaults); expect(transport(offline)).toBe(transport(online));
    const edited = { ...defaults, Hq: 3, Hkv: 1, q1: -.25, k0: .5, v0: -.5, elementBytes: 8, key1: 0 };
    await edit(lab, edited); const changed = await capture(lab, edited);
    expect(transport(changed)).not.toBe(transport(offline)); await projected(lab, changed); await graded(lab, changed);
    await edit(lab, { Hkv: 2 }); await fault(lab, { ...edited, Hkv: 2 }, 'INVALID_INPUT', 'Hq must be divisible by Hkv, with Hkv no greater than Hq.');
    await edit(lab, { Hkv: 3 }); const odd = await capture(lab, { ...edited, Hkv: 3 }); await projected(lab, odd); await graded(lab, odd);
    await edit(lab, { key0: 0 }); await fault(lab, { ...edited, Hkv: 3, key0: 0 }, 'FULLY_MASKED_ROW', 'This query has no allowed keys; no probability distribution exists.');
    await edit(lab, { key0: 1 }); await currentQuestion(lab, await capture(lab, { ...edited, Hkv: 3 })); await pythonPanels(lab);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await projected(lab, await capture(lab, defaults));
    expect(external).toEqual([]); expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  } finally { await context.setOffline(false); }
});

test('IV61 whole-browser-baseline FIRST rejects changed leaves, omissions/order and WORD zero loss while VALUE zero remains legal — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-61', slug), baseline = await capture(lab, defaults);
  // capture() has verified the WHOLE actual supplied baseline before any clone/traversal/mutation.
  const changedNumber = (value: number | boolean): number => value === 0 ? 1 : 0;
  const reject = (state: TextState, original: DefinedTextResult, mutate: (record: DefinedTextResult) => void) => {
    const changed = structuredClone(original); mutate(changed);
    expect(transport(changed)).not.toBe(transport(original)); // Guaranteed distinct finite leaf/structural mutation.
    const { query, report } = verify({ state, record: changed });
    expect(query.status, query.stderr || query.stdout).toBe(1);
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
    expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-61');
    expect(typeof report.code).toBe('string'); expect(report.code.length).toBeGreaterThan(0); expect(typeof report.reason).toBe('string'); expect(report.reason.length).toBeGreaterThan(0);
  };
  // One actual finite value in EACH tensor, plus every kind of saved metadata.
  for (let index = 0; index < baseline.tensors.length; index++) {
    reject(defaults, baseline, record => { record.tensors[index].values[0] = changedNumber(record.tensors[index].values[0]); });
    reject(defaults, baseline, record => { record.tensors[index].provenance += ' altered'; });
  }
  const mutations: ((record: DefinedTextResult) => void)[] = [
    record => { record.tensors.pop(); }, record => { record.tensors.reverse(); }, record => { record.steps.pop(); }, record => { record.steps.reverse(); },
    record => { tensor(record, 'Q').shape = [1, 2, 4, 2]; }, record => { tensor(record, 'KCache').axes = ['B', 'Hq', 'Tk', 'Dk']; },
    record => { tensor(record, 'Allowed').dtype = 'float64'; }, record => { tensor(record, 'Allowed').precision = 8; },
    record => { delete record.outputs.grouped_q_0_0_0_value; }, record => { record.outputs.grouped_sqrt_divisor = changedNumber(record.outputs.grouped_sqrt_divisor); },
    record => { record.outputs = Object.fromEntries(Object.entries(record.outputs).reverse()); },
    record => { frame(record, 'grouped_cache').inputs = { B: 1, Tk: 2, Hq: 4, Hkv: 2, Dk: 2, Dv: 2, elementBytes: 2 }; },
    record => { frame(record, 'grouped_q_0_0_0').inputs.x0 = 0; }, record => { frame(record, 'grouped_q_0_0_0').outputs.value = 0; },
    record => { frame(record, 'grouped_score_3_0_1').inputs.k0 = changedNumber(frame(record, 'grouped_score_3_0_1').inputs.k0); },
    record => { frame(record, 'grouped_weighted_3_1_1_1').outputs.sum = changedNumber(frame(record, 'grouped_weighted_3_1_1_1').outputs.sum); },
    record => { frame(record, 'grouped_join_1_3_1').inputs.sourceOffset = 0; },
    record => { record.steps[0].label += ' altered'; }, record => { record.steps[0].equation += ' altered'; }, record => { record.steps[0].explanation += ' altered'; },
    record => { record.texts.nativeIds = [...(record.texts.nativeIds as string[])].reverse(); },
    record => { record.texts = Object.fromEntries(Object.entries(record.texts).reverse()); },
    record => { delete record.texts.validationPolicy; }, record => { record.texts.mappingPolicy += ' altered'; },
    record => { frame(record, 'grouped_row_0_0').outputs.shifted1 = 0; },
    record => { tensor(record, 'X').values[1] = -0; }, record => { tensor(record, 'WQBank').values[1] = -0; },
    record => { tensor(record, 'WKBank').values[1] = -0; }, record => { tensor(record, 'WVBank').values[1] = -0; },
    record => { tensor(record, 'Terms').values[1] = -0; }, record => { tensor(record, 'Probabilities').values[1] = -0; },
    record => { frame(record, 'grouped_row_0_0').outputs.term1 = -0; }, record => { record.outputs.grouped_row_0_0_probability1 = -0; },
    record => { frame(record, 'grouped_weighted_0_0_1_0').inputs.probability = -0; },
  ];
  for (const mutate of mutations) reject(defaults, baseline, mutate);
  // Each admitted actual occurrence's input AND output must reject finite changed words.
  for (let index = 0; index < values(baseline, 'NativeArguments').length; index++) reject(defaults, baseline, record => {
    tensor(record, 'NativeArguments').values[index] = changedNumber(tensor(record, 'NativeArguments').values[index]);
  });
  const signedState = { ...defaults, q0: -0 }; await edit(lab, signedState); const signed = await capture(lab, signedState);
  reject(signedState, signed, record => { tensor(record, 'Raw').values[3] = 0; });
  reject(signedState, signed, record => { frame(record, 'grouped_score_0_0_0').outputs.dot = 0; });
  const keyState = { ...defaults, key1: 0 }; await edit(lab, keyState); const keyZero = await capture(lab, keyState);
  const valueZero = structuredClone(keyZero); tensor(valueZero, 'Raw').values[16] = -0;
  tensor(valueZero, 'Allowed').values[1] = -0; tensor(valueZero, 'HeadToGroup').values[0] = -0;
  frame(valueZero, 'grouped_row_0_0').inputs.allowed1 = -0; frame(valueZero, 'grouped_map_0').outputs.group = -0; valueZero.outputs.grouped_map_0_group = -0;
  expect(transport(valueZero)).not.toBe(transport(keyZero));
  const accepted = verify({ state: keyState, record: valueZero });
  expect(accepted.query.status, accepted.query.stderr || accepted.query.stdout).toBe(0);
  expect(Object.keys(accepted.report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(accepted.report).toEqual({ status: 'verified', chapter: 'IV-61', scope: 'complete-ordered-public-record', frames: keyZero.steps.length, tensors: 28, outputs: Object.keys(keyZero.outputs).length, texts: 20 });
});

async function fixedQuestions(lab: Locator) {
  const fixed = [
    { prompt: 'Fixed shape worksheet: B=1, Tq=Tk=2, Dk=Dv=2; every gain is 1 and both key bits are 1. Which head setting and joined shape are both legal?', options: ['Hq=4, Hkv=3; Joined [1,2,8]', 'Hq=3, Hkv=3; Joined [1,2,6]', 'Hq=3, Hkv=1; Joined [1,2,2]'] },
    { prompt: 'Fixed GQA worksheet: B=1, Tk=2, Hq=4, Hkv=2, Dk=Dv=2, all gains 1, both keys valid. How many one-layer logical cache bytes at 2 bytes per scalar, then at 4 bytes per scalar?', options: ['16 then 32 bytes', '32 then 64 bytes', '64 then 128 bytes'] },
    { prompt: 'Fixed default GQA4/2 worksheet: all twelve gains start at 1, both keys are valid. Change ONLY q1 to 0 (the post-projection gain for query head 1, at BOTH rows). What happens at query row 1?', options: ['Only head 1 gets tied scores and P=[1/2,1/2], O=[1/2,1/2]; its group remains 0 and K/V storage is unchanged', 'Both heads 0 and 1 get tied scores because they share group 0', 'Head 1 moves to group 1 because its query is zero'] },
    { prompt: 'Fixed default GQA4/2 worksheet: unit gains, both keys valid, fixed head/group labels. Can h mod Hkv replace the contiguous map without changing outputs?', options: ['No: head 1 switches from group 0 to group 1, changing even its causal row0 output from [1,0] to [2,0]', 'Yes: both maps assign two query heads to each group', 'Yes: fewer KV groups always losslessly compress arbitrary MHA'] },
  ];
  for (const [i, item] of fixed.entries()) {
    const question = questions(lab).nth(i + 1);
    await expect(question.locator('legend')).toHaveText(`${i + 2}. ${item.prompt}`);
    await expect(question.locator('.answer-option')).toHaveText(item.options);
  }
}
