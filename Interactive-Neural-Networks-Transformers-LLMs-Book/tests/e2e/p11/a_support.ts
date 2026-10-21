import { expect, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { NumericalResult, StepRecord } from '../../../src/platform/numerics';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import type { Exercise } from '../../../src/ui/LessonLab';
import { open, entries, numericEntries, inspector, picker } from '../p10/b_support';
import { traceSpeech } from '../p03/support';
export { openLab } from '../p01/support';
export { control, edit, state, reset, projection as record44, frame as frame44 } from '../p10/b_support';
export { open, inspector, picker };

// Deferred SOURCE ONLY. DOM/model binding is not independent numerical authority.
export const questions = (lab: Locator) => lab.locator('.exercises > fieldset');
export const view44 = (lab: Locator) => lab.getByRole('region', { name: 'IV-44 actual prefill and single-token decode', exact: true });
export const view45 = (lab: Locator) => lab.getByRole('region', { name: 'IV-45 actual direct logits and greedy decision', exact: true });
export function defined(result: NumericalResult) {
  expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
export const tensor = (result: ReturnType<typeof defined>, id: string) => {
  const found = result.tensors.find(record => record.id === id); expect(found, id).toBeDefined(); return found!;
};
export const values = (result: ReturnType<typeof defined>, id: string) => tensor(result, id).values as number[];
export const question = (lab: Locator, id: string) => lab.locator(`input[name="${id}"]`).first().locator('xpath=ancestor::fieldset');
export async function cleared(lab: Locator) {
  await expect(questions(lab).getByRole('status')).toHaveCount(0);
  await expect(questions(lab).locator('input:checked')).toHaveCount(0);
}
export async function exercise(lab: Locator, source: Exercise, index: number) {
  const chapter = await lab.getAttribute('data-lesson'), group = question(lab, `${chapter}-${source.id}`), radios = group.getByRole('radio');
  await expect(group.locator('legend')).toHaveText(`${index + 1}. ${source.prompt}`);
  await expect(group.locator('label')).toHaveText(source.options);
  await expect(radios).toHaveCount(3);
  for (const [option, label] of source.options.entries()) {
    await expect(radios.nth(option)).toHaveAccessibleName(label);
    await radios.nth(option).check(); await expect(radios.nth(option)).toBeChecked();
    await expect(group.getByRole('status')).toHaveText(`${option === source.answer ? 'Correct. ' : 'Try again. '}${source.explanation}`);
  }
  await radios.nth(source.answer).check();
  await expect(group.getByRole('status')).toHaveText(`Correct. ${source.explanation}`);
}
export async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toContainText(reason);
  await expect(lab.locator('.numeric-summary, .trace, .trace-start, .tensor-inspector, .exercises')).toHaveCount(0);
  await expect(view44(lab)).toHaveCount(0); await expect(view45(lab)).toHaveCount(0);
  await expect(picker(lab)).toHaveCount(0); await expect(traceSpeech(lab)).toHaveCount(0);
  const chapter = await lab.getAttribute('data-lesson');
  for (const field of await lab.locator('textarea, .lab-controls input, .lab-controls select').all()) {
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAttribute('aria-describedby', new RegExp(`${chapter}-error$`));
  }
}
export async function record45(lab: Locator, result: NumericalResult) {
  const expected = defined(result), details = await inspector(lab);
  expect(Object.keys(expected)).toEqual(['status', 'outputs', 'steps', 'tensors']);
  expect(await entries(details.locator(':scope > dl'))).toEqual(numericEntries(expected.outputs));
  await expect(lab.locator('output[data-output]')).toHaveCount(4);
  for (const [key, value] of Object.entries(expected.outputs).slice(0, 4)) await expect(lab.locator(`output[data-output="${key}"]`)).toHaveText(String(value));
  await expect(details.locator('.tensor > h3')).toHaveText(expected.tensors.map(record => record.id));
  for (const record of expected.tensors) {
    const box = details.getByRole('heading', { name: record.id, exact: true }).locator('..');
    await expect(box.locator(':scope > p')).toHaveText(`${record.axes.map((axis, i) => `${axis}=${record.shape[i]}`).join(' × ')} · ${record.dtype} · display precision ${record.precision} · ${record.provenance}`);
    await expect(box.locator('tbody th')).toHaveText(record.values.map((_, i) => String(i)));
    await expect(box.locator('tbody td')).toHaveText(record.values.map(String));
    expect(record.values).toHaveLength(record.shape.reduce((a, b) => a * b, 1));
    expect(Object.keys(record)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
  }
  await expect(picker(lab).locator('option')).toHaveText(expected.steps.map((step, i) => `${i + 1}. ${step.label}`));
  for (const step of expected.steps) for (const [key, value] of Object.entries(step.outputs)) expect(expected.outputs[`${step.id}_${key}`]).toBe(value);
  return expected;
}
export async function frame45(lab: Locator, result: ReturnType<typeof defined>, id: string) {
  const index = result.steps.findIndex(step => step.id === id); expect(index).toBeGreaterThanOrEqual(0);
  const step = result.steps[index]; await picker(lab).selectOption(String(index));
  await expect(lab.locator('.trace > h3')).toHaveText(step.label);
  await expect(lab.locator('.trace .equation')).toHaveText(step.equation);
  await expect(lab.locator('.trace .equation')).toHaveAccessibleName(`Equation: ${step.equation}`);
  await expect(lab.locator('.trace > p').last()).toHaveText(step.explanation);
  for (const [heading, record] of [['Inputs', step.inputs], ['Outputs', step.outputs]] as const) {
    const dl = lab.locator('.trace').getByRole('heading', { name: heading, exact: true }).locator('..').locator('dl');
    expect(await entries(dl)).toEqual(numericEntries(record));
  }
  await expect(traceSpeech(lab)).toContainText(step.label); await expect(traceSpeech(lab)).toContainText(step.explanation);
  await expect(view45(lab).locator('[data-choice-selected-step]')).toHaveAttribute('data-choice-selected-step', id);
  await cleared(lab);
}
const names: Record<number, string> = { 97: 'a', 98: 'b', 512: 'EOS', 256: 'ab', 257: 'abab' };
const token = (id: number) => `${names[id]} (ID${id})`;
export async function operations44(lab: Locator, steps: StepRecord[]) {
  for (const step of steps) {
    const row = view44(lab).locator(`[data-step="${step.id}"]`), disclosure = row.locator('xpath=ancestor::details');
    if (await disclosure.count()) await open(disclosure);
    await expect(row.locator('th')).toHaveText(step.id);
    await expect(row.locator('td').nth(0).locator('div')).toHaveText(Object.entries(step.inputs).map(([key, value]) => `${key}=${String(value)}`));
    await expect(row.locator('td').nth(1).locator('div')).toHaveText(Object.entries(step.outputs).map(([key, value]) => `${key}=${String(value)}`));
  }
}
export async function phase44(lab: Locator, result: DefinedTextResult, phase: 'Prefill' | 'Decode', t: number, j: number, c: number) {
  const view = view44(lab), get = (id: string) => values(result, `${phase}${id}`), ids = get('InputIDs'), classes = get('ClassIDs'), T = ids.length, V = classes.length;
  await lab.locator('#IV-44-phase').selectOption(phase);
  for (const [key, value] of [['position', t], ['key', j], ['class', c]] as const) await lab.locator(`#IV-44-${key}`).selectOption(String(value));
  await expect(view.locator('[data-prefill-phase]')).toHaveAttribute('data-prefill-phase', phase);
  await expect(view.locator('[data-prefill-position][aria-current="true"]')).toHaveAttribute('data-prefill-position', String(t));
  for (const [i, id] of ids.entries()) await expect(view.locator(`[data-prefill-position="${i}"]`).locator('th,td')).toHaveText([String(i), token(id), String(get('InputRows')[i]), token(get('NextIDs')[i]), String(get('NextProbability')[i])]);
  for (const id of ["X", "LN1", "AttentionOutput", "R1", "LN2", "F", "Y"]) {
    for (const d of [0, 1]) await expect(view.locator(`[data-prefill-stage="${id}"] td`).nth(d)).toHaveText(String(get(id)[t * 2 + d]));
  }
  for (const [key, id] of ids.entries()) await expect(view.locator(`[data-prefill-key="${key}"]`).locator('th,td')).toHaveText([`${key} / ${token(id)}`, ...['Attentionraw', 'Attentionscores', 'Attentionallowed', 'Attentionprobabilities'].map(name => String(get(name)[t * T + key])), JSON.stringify(get('ProjectionVHeads').slice(key * 2, key * 2 + 2))]);
  for (const [col, id] of classes.entries()) await expect(view.locator(`[data-prefill-class="${col}"]`).locator('th,td')).toHaveText([`${col} / ${token(id)}`, ...['Logits', 'Shifted', 'Terms', 'P'].map(name => String(get(name)[t * V + col]))]);
  await expect(view.locator('[data-prefill-key][aria-current="true"]')).toHaveAttribute('data-prefill-key', String(j));
  await expect(view.locator('[data-prefill-class][aria-current="true"]')).toHaveAttribute('data-prefill-class', String(c));
  const prefix = phase.toLowerCase();
  await operations44(lab, [`rope_Q_${t}`, `rope_K_${j}`, `heads_score_0_0_${t}_${j}`, `heads_row_0_0_${t}`, `readout_${t}_${c}`, `class_${t}_normalize`].map(id => result.steps.find(step => step.id === `${prefix}_${id}`)!));
}
export async function choice45(lab: Locator, result: ReturnType<typeof defined>) {
  const view = view45(lab), ids = values(result, 'ClassIDs'), o = result.outputs;
  await expect(view.locator('[data-choice-winner]')).toContainText(`compact row ${o.nextRow}, ${token(o.nextID)}, with stored probability ${String(o.nextProbability)}`);
  for (let c = 0; c < 5; c++) await expect(view.locator(`[data-choice-class="${c}"]`).locator('th,td')).toHaveText([
    String(c), String(values(result, 'RawZ')[c]), c < ids.length ? `${names[ids[c]]} / ID${ids[c]}` : 'Inactive raw slot',
    ...['Z', 'Shifted', 'Terms'].map(id => c < ids.length ? String(values(result, id)[c]) : 'Not computed'),
    c < ids.length ? String(values(result, 'P')[c]) : 'No probability', c < ids.length ? (o.nextRow === c ? 'Yes' : 'No') : 'Not eligible',
  ]);
  for (const c of [0, ids.length - 1]) {
    await lab.locator('#IV-45-class').selectOption(String(c));
    await expect(view.locator('[data-choice-class][aria-current="true"]')).toHaveAttribute('data-choice-class', String(c));
    for (const id of ['choice_max', `choice_exp_${c}`, 'choice_normalize', `choice_probability_${c}`, 'choice_argmax']) {
      const step = result.steps.find(step => step.id === id)!, row = view.locator(`[data-step="${id}"]`);
      await expect(row.locator('td').nth(1).locator('div')).toHaveText(Object.entries(step.inputs).map(([key, value]) => `${key}=${String(value)}`));
      await expect(row.locator('td').nth(2).locator('div')).toHaveText(Object.entries(step.outputs).map(([key, value]) => `${key}=${String(value)}`));
    }
  }
}
export async function rawSources(page: Page, paths: string[]) {
  const panels = page.locator('details.python-source'); await expect(panels).toHaveCount(paths.length);
  for (const [i, path] of paths.entries()) {
    const panel = panels.nth(i); await open(panel);
    expect(await panel.locator('pre code').textContent()).toBe(await readFile(new URL(`../../../code/python/${path}`, import.meta.url), 'utf8'));
    await expect(panel.locator('pre')).toHaveAttribute('tabindex', '0');
  }
}
export async function scrollRegions(view: Locator, chapter: number) {
  const regions = view.locator('.table-scroll'); expect(await regions.count()).toBeGreaterThan(0);
  for (const region of await regions.all()) {
    const disclosure = region.locator('xpath=ancestor::details'); if (await disclosure.count()) await open(disclosure);
    await expect(region).toHaveAttribute('role', 'region'); await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region).toHaveAttribute('aria-label', new RegExp(`^IV-${chapter} .+`));
    await expect(region.locator('caption')).not.toBeEmpty();
    await expect(region.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
    await region.focus(); await expect(region).toBeFocused();
    if (await region.evaluate(element => element.scrollWidth > element.clientWidth)) {
      await region.evaluate(element => { element.scrollLeft = 0; }); await region.press('ArrowRight');
      await expect.poll(() => region.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }
  }
}
