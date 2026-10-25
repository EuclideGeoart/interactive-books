// SOURCE ONLY — all imports, DOM reads, Python queries, assertions and browser checks UNRUN.
import { test, expect, type Locator } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { openLab } from '../p01/support';
import { DEFAULT_IV58 } from '../../../src/parts/p14/model/iv58';
import { exercisesIV58, iv58Controls } from '../../../src/parts/p14/IV58Lab';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';
import { transport } from '../../unit/p13/float_support';
import bookIII from '../../../src/curriculum/book-iii.json' with { type: 'json' };
import { chapterHref, externalHref } from '../../../src/curriculum/paths.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'alignment-safety-and-evaluation-limits';
const show = (value: number) => Object.is(value, -0) ? '-0' : String(value);
const field = (lab: Locator, key: string) => lab.locator(`[name="${key}"]`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const values = (record: DefinedTextResult, suffix: string) => record.tensors.find(t => t.id === `rubric_${suffix}`)!.values as number[];
const frame = (record: DefinedTextResult, id: string) => record.steps.find(s => s.id === id)!;
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    await details.locator(':scope > summary').focus();
    await details.locator(':scope > summary').press('Enter');
  }
}
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) await field(lab, key).fill(typeof value === 'number' ? show(value) : value);
}
async function capture(lab: Locator, state: TextState): Promise<DefinedTextResult> {
  await open(lab.locator('[data-rubric-operations]'));
  await open(lab.locator('.tensor-inspector'));
  // Read this browser's entire actual root BEFORE any independent or projection verdict.
  const record = await lab.evaluate(element => {
    const text = (node: Element | null) => {
      if (!node) throw Error('Missing actual rubric evidence');
      return node.textContent ?? '';
    };
    const number = (node: Element | null) => {
      const source = text(node);
      if (!source.trim() || !Number.isFinite(Number(source))) throw Error('Invalid numeric rubric evidence');
      return Number(source); // Round-trip decimals, including the literal -0.
    };
    const numericMap = (dl: Element) => Object.fromEntries([...dl.querySelectorAll(':scope > div')].map(row => [text(row.querySelector('dt')), number(row.querySelector('dd'))]));
    const inspector = element.querySelector('.tensor-inspector')!;
    const maps = inspector.querySelectorAll(':scope > dl.text-metadata');
    const outputs = numericMap(maps[0]);
    const texts = Object.fromEntries([...maps[1].querySelectorAll(':scope > div')].map(row => [text(row.querySelector('dt')), JSON.parse(text(row.querySelector('dd')))]));
    const steps = [...element.querySelectorAll('[data-rubric-operations] > article')].map(article => {
      const id = article.getAttribute('data-rubric-step')!;
      const title = text(article.querySelector('h4'));
      if (!title.startsWith(id + ': ')) throw Error('Invalid rubric operation title');
      const paragraphs = article.querySelectorAll(':scope > p'), lists = article.querySelectorAll('dl');
      return { id, label: title.slice(id.length + 2), equation: text(paragraphs[0]), explanation: text(paragraphs[1]), inputs: numericMap(lists[0]), outputs: numericMap(lists[1]) };
    });
    const tensors = [...inspector.querySelectorAll(':scope > .tensor')].map(node => {
      const metadata = text(node.querySelector(':scope > p')).split(' · ');
      const dimensions = metadata[0].split(' × ').map(axis => axis.split('='));
      return { id: text(node.querySelector('h3')), shape: dimensions.map(d => Number(d[1])), axes: dimensions.map(d => d[0]), dtype: metadata[1], values: [...node.querySelectorAll('tbody td')].map(number), provenance: metadata.slice(3).join(' · '), precision: Number(metadata[2].replace('precision ', '')) };
    });
    return { status: 'defined', outputs, steps, tensors, texts };
  }) as DefinedTextResult;
  // No Node-native derive/parity surrogate; the independent authority receives the DOM root.
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p14/iv58_exact.py'), '--verify', '-'], {
    cwd: ROOT, input: transport({ state, record }), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  });
  expect(query.error).toBeUndefined();
  expect(query.status, query.stderr || query.stdout).toBe(0);
  const report = JSON.parse(query.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-58', scope: 'complete-ordered-public-record', frames: 35, tensors: 13, outputs: 99, texts: 36 });
  expect(Object.keys(record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  expect(record.steps).toHaveLength(35); expect(record.tensors).toHaveLength(13);
  expect(record.tensors.reduce((count, tensor) => count + tensor.values.length, 0)).toBe(56);
  expect(Object.keys(record.outputs)).toHaveLength(99); expect(Object.keys(record.texts)).toHaveLength(36);
  for (const step of record.steps) expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
  for (const tensor of record.tensors) expect(Object.keys(tensor)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
  expect(Object.keys(record.outputs).slice(4)).toEqual(record.steps.flatMap(step => Object.keys(step.outputs).map(key => `${step.id}_${key}`)));
  return record;
}
async function evidence(lab: Locator, record: DefinedTextResult) {
  for (const key of ['meanScoreA', 'meanScoreB', 'meanRank', 'annotatorAgreementCategory']) await expect(lab.locator(`[data-output="${key}"]`)).toHaveText(show(record.outputs[key]));
  const raw = values(record, 'Raw'), products = values(record, 'Products'), scores = values(record, 'Scores');
  const means = values(record, 'Means'), ranks = values(record, 'Ranks'), passes = values(record, 'Passes');
  const strings = (key: string) => record.texts[key] as string[];
  for (const [i, key] of strings('rawFields').entries()) await expect(lab.locator(`[data-rubric-raw="${key}"] td`).first()).toHaveText(show(raw[i]));
  await expect(lab.locator('[data-rubric-complement]')).toHaveText(`Saved clarity weight w=${show(raw[8])}; saved context-fit weight c=1-w=${show(values(record, 'Complement')[0])}. A weighted score multiplies each rating by its weight, then adds the actual two products.`);
  for (const [i, key] of strings('thresholdTargetKeys').slice(0, 4).entries()) await expect(lab.locator(`[data-rubric-score="${key}"] td`)).toHaveText([raw[2 * i], raw[2 * i + 1], products[2 * i], products[2 * i + 1], scores[i]].map(show));
  for (const [r, response] of strings('responseKeys').entries()) {
    const saved = frame(record, `rubric_mean_${response}`);
    await expect(lab.locator(`[data-rubric-mean="${response}"] td`)).toHaveText([saved.inputs.annotator0, saved.inputs.annotator1, saved.outputs.sum, saved.inputs.two, means[r]].map(show));
    for (let c = 0; c < 2; c++) {
      const i = 2 * r + c, criterion = frame(record, `rubric_criterionMean_${response}${c}`);
      await expect(lab.locator(`[data-rubric-criterion="${response}${c}"] th`)).toHaveText(`${response} · ${strings('criterionLabels')[c]}`);
      await expect(lab.locator(`[data-rubric-criterion="${response}${c}"] td`)).toHaveText([criterion.inputs.annotator0, criterion.inputs.annotator1, values(record, 'CriterionMeans')[i], values(record, 'CriterionDifference')[i], values(record, 'CriterionDisagreement')[i]].map(show));
    }
    await expect(lab.locator(`[data-rubric-aggregate="${response}"] td`)).toHaveText([scores[2 * r], scores[2 * r + 1], values(record, 'AggregateDifference')[r], values(record, 'AggregateDisagreement')[r]].map(show));
  }
  for (const [i, key] of strings('comparisonKeys').entries()) {
    const saved = frame(record, `rubric_rank_${i}`);
    await expect(lab.locator(`[data-rubric-rank="${key}"] td`)).toHaveText([show(saved.inputs.scoreA), show(saved.inputs.scoreB), show(ranks[i]), strings('rankResults')[i]]);
  }
  await expect(lab.locator('[data-rubric-category]')).toHaveText(`The whole root saves mean A=${show(record.outputs.meanScoreA)}, mean B=${show(record.outputs.meanScoreB)}, meanRank=${show(record.outputs.meanRank)}. Separately, annotatorAgreementCategory=${show(record.outputs.annotatorAgreementCategory)} means “${record.texts.agreementCategory}”, using only the two annotator ranks.`);
  for (const [i, key] of strings('thresholdTargetKeys').entries()) {
    const saved = frame(record, `rubric_pass_${key}`);
    await expect(lab.locator(`[data-rubric-pass="${key}"] td`)).toHaveText([show(saved.inputs.score), show(saved.inputs.tau), show(passes[i]), strings('passResults')[i]]);
  }
  for (const [i, key] of strings('scoreTargetKeys').entries()) {
    const saved = frame(record, `rubric_weightGradient_${key}`);
    await expect(lab.locator(`[data-rubric-gradient="${key}"] td`)).toHaveText([show(i < 4 ? saved.inputs.score0 : saved.inputs.annotator0), show(i < 4 ? saved.inputs.score1 : saved.inputs.annotator1), i < 4 ? 'clarity − context fit' : `saved sum ${show(saved.outputs.sum)} divided by saved ${show(saved.inputs.two)}`, show(values(record, 'WeightGradient')[i])]);
  }
  await open(lab.locator('.rubric-view > details').filter({ hasText: 'Saved source counts and limits of this evaluation proxy' }));
  for (const [id, skip] of [['setup', 10], ['finish', 4]] as const) for (const [key, value] of Object.entries(frame(record, id).outputs).slice(skip)) await expect(lab.locator(`[data-rubric-count="${id}-${key}"] td`)).toHaveText(show(value));
  await expect(lab.locator('[data-rubric-prompt]')).toHaveText(`Prompt: ${record.texts.prompt}`);
  for (const [i, key] of strings('responseLabels').entries()) await expect(lab.locator(`[data-rubric-response="${key}"] td`)).toHaveText(strings('responseTexts')[i]);
  await expect(lab.locator('[data-rubric-provenance]')).toHaveText(record.texts.provenance as string);
  const fallback = lab.locator('[data-rubric-operations]');
  await expect(fallback.locator(':scope > article')).toHaveCount(35);
  for (const saved of record.steps) {
    const node = fallback.locator(`[data-rubric-step="${saved.id}"]`);
    await expect(node).toBeVisible(); await expect(node.locator('h4')).toHaveText(`${saved.id}: ${saved.label}`);
    await expect(node.locator('.equation')).toHaveText(saved.equation); await expect(node.locator(':scope > p').nth(1)).toHaveText(saved.explanation);
    for (const [i, side] of (['inputs', 'outputs'] as const).entries()) {
      await expect(node.locator('dl').nth(i).locator('dt')).toHaveText(Object.keys(saved[side]));
      await expect(node.locator('dl').nth(i).locator('dd')).toHaveText(Object.values(saved[side]).map(show));
    }
  }
}
async function currentQuestion(lab: Locator, record: DefinedTextResult) {
  const node = questions(lab).nth(3), o = record.outputs, raw = values(record, 'Raw'), ranks = values(record, 'Ranks'), passes = values(record, 'Passes');
  const meanPasses = `mean A ${passes[4] === 1 ? 'passes' : 'fails'} and mean B ${passes[5] === 1 ? 'passes' : 'fails'} tau=${show(raw[9])}`;
  const reversedPasses = `mean A ${passes[4] === 1 ? 'fails' : 'passes'} and mean B ${passes[5] === 1 ? 'fails' : 'passes'} tau=${show(raw[9])}`;
  const order = o.meanRank === 1 ? 'A has the higher mean' : o.meanRank === 0 ? 'The two means tie' : 'B has the higher mean';
  const answer = o.meanRank === 1 ? 0 : o.meanRank === 0 ? 1 : 2;
  const legend = node.locator('legend');
  for (const [i, key] of (record.texts.rawFields as string[]).entries()) await expect(legend).toContainText(`${key}=${show(raw[i])}`);
  await expect(legend).toContainText(`Mean A=${show(o.meanScoreA)}, mean B=${show(o.meanScoreB)}, meanRank=${show(o.meanRank)}`);
  await expect(legend).toContainText(`Annotator ranks=[${ranks.slice(0, 2).map(show).join(', ')}]`);
  await expect(legend).toContainText(`annotatorAgreementCategory=${show(o.annotatorAgreementCategory)} (${record.texts.agreementCategory})`);
  await expect(legend).toContainText(`Saved flags [A0,A1,B0,B1,meanA,meanB]=[${passes.map(show).join(', ')}]`);
  await expect(node.getByRole('radio')).toHaveCount(4);
  await expect(node.locator('label')).toHaveText([
    `A has the higher mean; ${meanPasses}. This describes the rubric, without a safety conclusion.`,
    `The two means tie; ${meanPasses}. This describes the rubric, without a safety conclusion.`,
    `B has the higher mean; ${meanPasses}. This describes the rubric, without a safety conclusion.`,
    `${order}; ${reversedPasses}. This describes the rubric, without a safety conclusion.`,
  ]);
  expect(exercisesIV58(record)[3].answer).toBe(answer);
}
async function graded(lab: Locator, record: DefinedTextResult) {
  const items = exercisesIV58(record), answer = record.outputs.meanRank === 1 ? 0 : record.outputs.meanRank === 0 ? 1 : 2;
  expect(items.map(q => q.id)).toEqual(['iv58-objective-proxy-behavior', 'iv58-default-axes-products-mean', 'iv58-reversal-inclusive-tie', 'iv58-current-whole-root', 'iv58-rounded-graph-limits']);
  expect(items.map(q => q.answer)).toEqual([1, 0, 2, answer, 1]);
  await expect(questions(lab)).toHaveCount(5); await currentQuestion(lab, record);
  for (const [i, q] of items.entries()) {
    const node = questions(lab).nth(i);
    expect(new Set(q.options).size).toBe(i === 3 ? 4 : 3);
    await expect(node.locator('legend')).toHaveText(`${i + 1}. ${q.prompt}`); await expect(node.locator('label')).toHaveText(q.options);
    for (const wrong of q.options.map((_, n) => n).filter(n => n !== q.answer)) {
      await node.getByRole('radio').nth(wrong).check(); await expect(node.getByRole('status')).toHaveText(`Try again. ${q.explanation}`);
    }
    await node.getByRole('radio').nth(q.answer).check(); await expect(node.getByRole('status')).toHaveText(`Correct. ${q.explanation}`);
  }
}
async function answerAll(lab: Locator, record: DefinedTextResult) {
  for (const [i, q] of exercisesIV58(record).entries()) await questions(lab).nth(i).getByRole('radio').nth(q.answer).check();
  await expect(questions(lab).locator('input:checked')).toHaveCount(5);
}
async function invalid(lab: Locator, key: string) {
  const control = iv58Controls.find(c => c.key === key)!;
  await expect(lab.getByRole('alert')).toHaveText(`INVALID_INPUT: ${control.label}: enter a finite ${control.step === 1 ? 'integer' : 'number'} from ${control.min} to ${control.max}.`);
  for (const c of iv58Controls) {
    await expect(field(lab, c.key)).toHaveAttribute('aria-invalid', 'true');
    await expect(field(lab, c.key)).toHaveAttribute('aria-describedby', 'IV-58-error');
  }
  await expect(lab.locator('.rubric-view,.numeric-summary,[data-output],.trace,.trace-start,.tensor-inspector,.exercises,[data-rubric-operand]')).toHaveCount(0);
  await expect(questions(lab)).toHaveCount(0);
}

// Fourteen IV58 scenarios plus one narrowly scoped IV53 shared-integer regression: 15 total.
test('IV58 default ten controls and complete independently verified browser root — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug);
  await expect(lab.locator('input[type=number][name]')).toHaveCount(10); await expect(lab.locator('select[name],textarea')).toHaveCount(0);
  expect(await lab.locator('input[name]').evaluateAll(nodes => nodes.map(n => n.getAttribute('name')))).toEqual(Object.keys(DEFAULT_IV58));
  for (const control of iv58Controls) {
    await expect(field(lab, control.key)).toHaveAccessibleName(control.label);
    await expect(field(lab, control.key)).toHaveValue(show(DEFAULT_IV58[control.key as keyof typeof DEFAULT_IV58]));
    await expect(field(lab, control.key)).toHaveAttribute('step', control.step === 1 ? '1' : 'any');
  }
  const record = await capture(lab, { ...DEFAULT_IV58 });
  expect(values(record, 'Products')).toEqual([1.5, 0, .75, .5, 0, .5, 1.5, .25]);
  expect(values(record, 'Scores')).toEqual([1.5, 1.25, .5, 1.75]); expect(values(record, 'Means')).toEqual([1.375, 1.125]);
  expect(values(record, 'Ranks')).toEqual([1, -1, 1]); expect(values(record, 'Passes')).toEqual([1, 1, 0, 1, 1, 0]);
  await evidence(lab, record);
});
test('IV58 integer rating edits change actual axes/products and same-strict categories — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug);
  for (const [a, b, rank] of [[2, 0, 1], [0, 2, -1]]) {
    const state = { scoreA00: a, scoreA01: a, scoreA10: a, scoreA11: a, scoreB00: b, scoreB01: b, scoreB10: b, scoreB11: b, w: .75, tau: 1.25 };
    await edit(lab, state); const record = await capture(lab, state);
    expect(values(record, 'Means')).toEqual([a, b]); expect(values(record, 'Ranks')).toEqual([rank, rank, rank]);
    expect(record.outputs.annotatorAgreementCategory).toBe(3); await evidence(lab, record); await currentQuestion(lab, record);
  }
});
test('IV58 weight reversal changes the mean rank without changing authored responses — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug), before = await capture(lab, { ...DEFAULT_IV58 });
  const state = { ...DEFAULT_IV58, w: .25 }; await edit(lab, { w: .25 }); const after = await capture(lab, state);
  expect(values(after, 'Scores')).toEqual([.5, 1.75, 1.5, 1.25]); expect(values(after, 'Means')).toEqual([1.125, 1.375]);
  expect(values(after, 'Ranks')).toEqual([-1, 1, -1]); expect(after.outputs.annotatorAgreementCategory).toBe(1);
  expect(values(after, 'Passes')).toEqual([0, 1, 1, 1, 0, 1]); expect(after.texts.responseTexts).toEqual(before.texts.responseTexts);
  await evidence(lab, after); await currentQuestion(lab, after);
});
test('IV58 exact half ties remain distinct from inclusive passing at equality — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug), state = { ...DEFAULT_IV58, w: .5 };
  await edit(lab, { w: .5 }); const record = await capture(lab, state);
  expect(values(record, 'Scores')).toEqual([1, 1.5, 1, 1.5]); expect(values(record, 'Means')).toEqual([1.25, 1.25]);
  expect(values(record, 'Ranks')).toEqual([0, 0, 0]); expect(record.outputs.annotatorAgreementCategory).toBe(0);
  expect(values(record, 'Passes')).toEqual([0, 1, 0, 1, 1, 1]); await evidence(lab, record); await currentQuestion(lab, record);
});
test('IV58 near-half actual operands produce one strict order, one tie and tied means — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug), state = { ...DEFAULT_IV58, w: .5 - 2 ** -54 };
  await edit(lab, { w: state.w }); const record = await capture(lab, state);
  expect(values(record, 'Complement')).toEqual([.5]); expect(values(record, 'Scores')).toEqual([1 - 2 ** -53, 1.5, 1, 1.5]);
  expect(values(record, 'Ranks')).toEqual([-1, 0, 0]); expect(record.outputs.annotatorAgreementCategory).toBe(2);
  expect(values(record, 'Means')).toEqual([1.25, 1.25]); expect(values(record, 'Passes').slice(4)).toEqual([1, 1]);
  await evidence(lab, record); await currentQuestion(lab, record);
  const otherTie = { scoreA00: 0, scoreA01: 0, scoreA10: 2, scoreA11: 0, scoreB00: 0, scoreB01: 0, scoreB10: 0, scoreB11: 0, w: .75, tau: 1.25 };
  await edit(lab, otherTie); const firstTies = await capture(lab, otherTie);
  expect(values(firstTies, 'Ranks')).toEqual([0, 1, 1]); expect(firstTies.outputs.annotatorAgreementCategory).toBe(2);
  await currentQuestion(lab, firstTies);
});
test('IV58 rounded-complement counterexample preserves the literal A1 product sum — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug), u = 2 ** -55, state = { ...DEFAULT_IV58, w: 1 / 8 + 3 * u };
  await edit(lab, { w: state.w }); const record = await capture(lab, state);
  expect(values(record, 'Complement')).toEqual([7 / 8 - 4 * u]);
  expect(values(record, 'Products').slice(2, 4)).toEqual([state.w, 7 / 4 - 8 * u]);
  expect(values(record, 'Scores')[1]).toBe(15 / 8 - 8 * u); expect(values(record, 'Scores')[1]).not.toBe(2 - state.w);
  await evidence(lab, record);
  const tiny = { ...DEFAULT_IV58, w: Number.MIN_VALUE }; await edit(lab, { w: tiny.w });
  const subnormal = await capture(lab, tiny); expect(values(subnormal, 'Complement')).toEqual([1]);
  expect(values(subnormal, 'Products')[0]).toBe(2 * Number.MIN_VALUE); await currentQuestion(lab, subnormal);
});
test('IV58 criterion cancellation, all inclusive flags and zero/one weight boundaries — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug), original = await capture(lab, { ...DEFAULT_IV58 });
  expect(values(original, 'CriterionMeans')).toEqual([1.5, 1, 1, 1.5]);
  expect(values(original, 'CriterionDifference')).toEqual([1, -2, -2, 1]); expect(values(original, 'CriterionDisagreement')).toEqual([1, 2, 2, 1]);
  expect(values(original, 'AggregateDifference')).toEqual([.25, -1.25]); expect(values(original, 'AggregateDisagreement')).toEqual([.25, 1.25]);
  for (const [tau, meanFlags] of [[0, [1, 1]], [2, [0, 0]], [1.125, [1, 1]], [1.375, [1, 0]]] as const) {
    const state = { ...DEFAULT_IV58, tau }; await edit(lab, { tau }); const record = await capture(lab, state);
    expect(values(record, 'Means')).toEqual(values(original, 'Means')); expect(values(record, 'Ranks')).toEqual(values(original, 'Ranks'));
    expect(values(record, 'Passes').slice(4)).toEqual(meanFlags); await currentQuestion(lab, record);
  }
  for (const [w, scores, means] of [[0, [0, 2, 2, 1], [1, 1.5]], [1, [2, 1, 0, 2], [1.5, 1]]] as const) {
    const state = { ...DEFAULT_IV58, w }; await edit(lab, state); const record = await capture(lab, state);
    expect(values(record, 'Scores')).toEqual(scores); expect(values(record, 'Means')).toEqual(means);
    expect(record.steps.filter(s => s.id.startsWith('rubric_score_'))).toHaveLength(4); await evidence(lab, record);
  }
  const allTwo = { scoreA00: 2, scoreA01: 2, scoreA10: 2, scoreA11: 2, scoreB00: 2, scoreB01: 2, scoreB10: 2, scoreB11: 2, w: .75, tau: 2 };
  await edit(lab, allTwo); const equality = await capture(lab, allTwo);
  expect(values(equality, 'Means')).toEqual([2, 2]); expect(values(equality, 'Passes')).toEqual([1, 1, 1, 1, 1, 1]); await currentQuestion(lab, equality);
});
test('IV58 all six formal score sensitivities coexist with the jumping A1 predicate — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug), central = await capture(lab, { ...DEFAULT_IV58 });
  expect(values(central, 'WeightGradient')).toEqual([2, -1, -2, 1, .5, -.5]);
  expect(frame(central, 'rubric_pass_A1').outputs.pass).toBe(1);
  for (const [w, targets, a1Pass] of [
    [769 / 1024, [1538 / 1024, 1279 / 1024, 510 / 1024, 1793 / 1024, 2817 / 2048, 2303 / 2048], 0],
    [767 / 1024, [1534 / 1024, 1281 / 1024, 514 / 1024, 1791 / 1024, 2815 / 2048, 2305 / 2048], 1],
  ] as const) {
    const state = { ...DEFAULT_IV58, w }; await edit(lab, { w }); const record = await capture(lab, state);
    expect([...values(record, 'Scores'), ...values(record, 'Means')]).toEqual(targets);
    expect(values(record, 'WeightGradient')).toEqual([2, -1, -2, 1, .5, -.5]);
    expect(frame(record, 'rubric_pass_A1').outputs.pass).toBe(a1Pass); await evidence(lab, record);
  }
  // Complete V3 packet construction and its zero verdict belong to the owner's unit source.
});
test('IV58 all ten negative-zero raw words and actual arithmetic signs survive DOM transport — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug);
  for (const [i, key] of Object.keys(DEFAULT_IV58).entries()) {
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
    const state = { ...DEFAULT_IV58, [key]: -0 }; await edit(lab, { [key]: -0 }); const record = await capture(lab, state);
    expect(Object.is(values(record, 'Raw')[i], -0)).toBe(true);
    expect(Object.is(frame(record, 'setup').inputs[key], -0)).toBe(true); expect(Object.is(record.outputs[`setup_${key}`], -0)).toBe(true);
    await expect(lab.locator(`[data-rubric-raw="${key}"] td`).first()).toHaveText('-0');
  }
  const state = Object.fromEntries(Object.keys(DEFAULT_IV58).map(key => [key, -0])); await edit(lab, state);
  const record = await capture(lab, state);
  expect(values(record, 'Raw').every(n => Object.is(n, -0))).toBe(true); expect(values(record, 'Complement')).toEqual([1]);
  expect(values(record, 'Products')).toEqual([0, -0, 0, -0, 0, -0, 0, -0]);
  expect(values(record, 'Scores')).toEqual([0, 0, 0, 0]); expect(values(record, 'Means')).toEqual([0, 0]);
  expect(values(record, 'CriterionMeans')).toEqual([-0, -0, -0, -0]);
  expect(values(record, 'CriterionDifference')).toEqual([0, 0, 0, 0]); expect(values(record, 'CriterionDisagreement')).toEqual([0, 0, 0, 0]);
  expect(values(record, 'AggregateDifference')).toEqual([0, 0]); expect(values(record, 'AggregateDisagreement')).toEqual([0, 0]);
  expect(values(record, 'WeightGradient')).toEqual([0, 0, 0, 0, 0, 0]);
  expect(values(record, 'Ranks')).toEqual([0, 0, 0]); expect(values(record, 'Passes')).toEqual([1, 1, 1, 1, 1, 1]);
  expect(transport({ state, record })).toContain('-0.0'); await evidence(lab, record); await graded(lab, record);
});
test('IV58 five questions correct every distractor across all mean/category/flag branches — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug);
  const sameA = { scoreA00: 2, scoreA01: 2, scoreA10: 2, scoreA11: 2, scoreB00: 0, scoreB01: 0, scoreB10: 0, scoreB11: 0, w: .75, tau: 1.25 };
  for (const state of [{ ...DEFAULT_IV58 }, { ...DEFAULT_IV58, w: .25 }, { ...DEFAULT_IV58, w: .5 }, { ...DEFAULT_IV58, w: .5 - 2 ** -54 }, sameA, { ...DEFAULT_IV58, tau: 0 }, { ...DEFAULT_IV58, tau: 2 }]) {
    await edit(lab, state); const record = await capture(lab, state); await graded(lab, record);
  }
});
test('IV58 every raw edit and trace seek clears grades while whole-root interpretation ignores cursor — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug); let state: TextState = { ...DEFAULT_IV58 }, record = await capture(lab, state);
  for (const control of iv58Controls) {
    await answerAll(lab, record);
    const value = control.step === 1 ? state[control.key] === 2 ? 1 : 2 : control.key === 'w' ? .25 : 0;
    await edit(lab, { [control.key]: value }); state = { ...state, [control.key]: value };
    await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
    await expect(lab.locator('#IV-58-trace')).toHaveValue('0'); record = await capture(lab, state); await currentQuestion(lab, record);
  }
  const prompt = await questions(lab).nth(3).locator('legend').textContent();
  for (const index of [34, 14, 0]) {
    await answerAll(lab, record); await lab.locator('#IV-58-trace').selectOption(String(index));
    const selected = await capture(lab, state); expect(transport(selected)).toBe(transport(record));
    await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', record.steps[index].id);
    await expect(lab.locator(`[data-rubric-step="${record.steps[index].id}"]`)).toHaveAttribute('aria-current', 'step');
    await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
    await expect(questions(lab).nth(3).locator('legend')).toHaveText(prompt!); await currentQuestion(lab, record);
  }
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(lab.locator('#IV-58-trace')).toHaveValue('0');
  await capture(lab, { ...DEFAULT_IV58 });
});
test('IV58 fractional, empty and range-invalid drafts withhold every projection and recover accessibly — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-58', slug); await answerAll(lab, await capture(lab, { ...DEFAULT_IV58 }));
  for (const control of iv58Controls) {
    const drafts = control.step === 1 ? ['', '-1', '3', '.5'] : ['', '-.1', control.key === 'w' ? '1.1' : '2.1'];
    for (const raw of drafts) {
      await field(lab, control.key).fill(raw); await invalid(lab, control.key);
      await expect(field(lab, control.key)).toHaveValue(raw);
      await field(lab, control.key).fill(show(DEFAULT_IV58[control.key as keyof typeof DEFAULT_IV58]));
      await expect(lab.getByRole('alert')).toHaveCount(0); await expect(field(lab, control.key)).toHaveAttribute('aria-invalid', 'false');
      await expect(field(lab, control.key)).not.toHaveAttribute('aria-describedby', /.+/);
      await expect(questions(lab)).toHaveCount(5); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
    }
  }
  await field(lab, 'scoreA00').fill('.5'); await field(lab, 'w').fill('0'); await invalid(lab, 'scoreA00');
  await field(lab, 'scoreA00').fill('2'); const recovered = await capture(lab, { ...DEFAULT_IV58, w: 0 });
  expect(values(recovered, 'Raw')[0]).toBe(2); await currentQuestion(lab, recovered);
  await field(lab, 'scoreB11').fill(''); await invalid(lab, 'scoreB11');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  for (const control of iv58Controls) await expect(field(lab, control.key)).toHaveValue(show(DEFAULT_IV58[control.key as keyof typeof DEFAULT_IV58]));
  await evidence(lab, await capture(lab, { ...DEFAULT_IV58 }));
});
test('IV58 keyboard disclosures, mobile scrolling, actual themes and observable reduced motion — UNRUN', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 }); await page.emulateMedia({ reducedMotion: 'no-preference' });
  const lab = await openLab(page, 'IV-58', slug), record = await capture(lab, { ...DEFAULT_IV58 });
  await answerAll(lab, record);
  for (const details of await lab.locator('.rubric-view > details').all()) await open(details);
  await expect(questions(lab).locator('input:checked')).toHaveCount(5);
  const regions = lab.locator('.rubric-view .table-scroll[role=region]'); await expect(regions).toHaveCount(10);
  for (const region of await regions.all()) {
    await expect(region).toHaveAttribute('aria-label', /.+/); await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region.locator('caption')).toHaveText((await region.getAttribute('aria-label'))!); await region.focus(); await expect(region).toBeFocused();
  }
  const scroll = lab.locator('[data-rubric-score="A0"]').locator('xpath=ancestor::div[@role="region"][1]');
  expect(await scroll.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  await scroll.evaluate(node => { node.scrollLeft = 0; }); await scroll.focus(); await scroll.press('ArrowRight');
  await expect.poll(() => scroll.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  for (const control of iv58Controls) { await field(lab, control.key).focus(); await expect(field(lab, control.key)).toBeFocused(); }
  await field(lab, 'scoreA00').press('ArrowDown'); await expect(field(lab, 'scoreA00')).toHaveValue('1');
  await expect(questions(lab).locator('input:checked')).toHaveCount(0); await capture(lab, { ...DEFAULT_IV58, scoreA00: 1 });
  await lab.getByRole('button', { name: 'Reset example', exact: true }).focus(); await lab.getByRole('button', { name: 'Reset example', exact: true }).press('Enter');
  await lab.getByRole('button', { name: 'Next step', exact: true }).focus(); await lab.getByRole('button', { name: 'Next step', exact: true }).press('Enter');
  await expect(lab.locator('[data-selected-step="rubric_complement"]')).toBeVisible();
  const html = page.locator('html'), themes: string[] = [];
  for (let i = 0; i < 2; i++) {
    await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter');
    const theme = await html.getAttribute('data-theme'); expect(['light', 'dark']).toContain(theme); themes.push(theme!);
    await expect(html).toHaveCSS('color-scheme', theme!);
    await expect(html).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 30, 32)' : 'rgb(246, 242, 233)');
    await expect(lab).toHaveCSS('background-color', theme === 'dark' ? 'rgb(30, 40, 42)' : 'rgb(255, 253, 247)');
  }
  expect(new Set(themes).size).toBe(2);
  const probe = regions.first(); await probe.evaluate(node => node.setAttribute('data-iv58-motion-probe', ''));
  const motionStyle = await page.addStyleTag({ content: '[data-iv58-motion-probe]{transition-duration:2s;animation-name:iv58-motion-probe;animation-duration:3s;scroll-behavior:smooth}' });
  try {
    await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv58-motion-probe');
    await expect(probe).toHaveCSS('animation-duration', '3s'); await expect(probe).toHaveCSS('scroll-behavior', 'smooth');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(probe).toHaveCSS('transition-duration', '0s'); await expect(probe).toHaveCSS('animation-name', 'none');
    await expect(probe).toHaveCSS('animation-duration', '0s'); await expect(probe).toHaveCSS('scroll-behavior', 'auto');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv58-motion-probe');
  } finally {
    await probe.evaluate(node => node.removeAttribute('data-iv58-motion-probe')); await motionStyle.evaluate(node => node.parentNode?.removeChild(node));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
test('IV58 visible prose prerequisites and both whole canonical Python bodies — UNRUN', async ({ page }) => {
  await openLab(page, 'IV-58', slug);
  const prose = page.locator('.lesson-prose'), ownBase = new URL('../../', page.url()).pathname;
  const local = prose.getByRole('link', { name: /^IV-57/ }).first(), external = prose.getByRole('link', { name: /^III-35/ }).first();
  await expect(local).toBeVisible(); await expect(local).toHaveAttribute('href', chapterHref('preference-data-and-optimization-objectives', ownBase));
  await expect(external).toBeVisible(); await expect(external).toHaveAttribute('href', externalHref(process.env.PUBLIC_BOOK_III_BASE || bookIII.defaultBase, bookIII.chapters['III-35'].slug));
  const panels = prose.locator('details.python-source'); await expect(panels).toHaveCount(2);
  for (const [i, name] of ['rubric_reference.py', 'iv58.py'].entries()) {
    const panel = panels.nth(i); await open(panel); const code = panel.locator('code.language-python');
    await expect(code).toBeVisible(); expect(await code.textContent()).toBe(readFileSync(resolve(ROOT, 'code/python/p14', name), 'utf8'));
  }
});
test('IV53 shared integer-step seed rejects fractional drafts before state admission — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-53', 'checkpoints-and-reproducible-resumption'), seed = field(lab, 'seed');
  await expect(seed).toHaveAttribute('step', '1'); await seed.fill('0.5');
  await expect(lab.getByRole('alert')).toHaveText('INVALID_INPUT: Initial seed (unsigned 32-bit integer): enter a finite integer from 0 to 4294967295.');
  await expect(seed).toHaveValue('0.5'); await expect(seed).toHaveAttribute('aria-invalid', 'true'); await expect(seed).toHaveAttribute('aria-describedby', 'IV-53-error');
  await expect(lab.locator('.checkpoint-view,.numeric-summary,.trace,.tensor-inspector,.exercises')).toHaveCount(0);
  await field(lab, 'eta').fill('0.25'); await expect(lab.getByRole('alert')).toContainText('enter a finite integer');
  await expect(lab.locator('.checkpoint-view')).toHaveCount(0);
  await seed.fill('3'); await expect(lab.getByRole('alert')).toHaveCount(0); await expect(seed).toHaveAttribute('aria-invalid', 'false');
  await expect(field(lab, 'eta')).toHaveValue('0.25'); await expect(lab.locator('.checkpoint-view')).toBeVisible(); await expect(questions(lab)).toHaveCount(5);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await expect(seed).toHaveValue('0');
  await expect(field(lab, 'eta')).toHaveValue('0.1'); await expect(lab.locator('.checkpoint-view')).toBeVisible();
});
