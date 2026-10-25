import { expect, type Locator } from '@playwright/test';
import type { DefinedTextResult, TextResult, TextState } from '../../../src/parts/p09/model/text';
import type { StepRecord } from '../../../src/platform/numerics';
import type { Exercise } from '../../../src/ui/LessonLab';
export { openLab } from '../p01/support';
export { traceSpeech } from '../p03/support';
import { traceSpeech } from '../p03/support';

// SOURCE ONLY: exact DOM/model consistency; D owns independent numerical truth.
export const picker = (lab: Locator) => lab.getByLabel('Calculation step', { exact: true });
export const control = (lab: Locator, key: string) => lab.locator(`[name="${key}"]`);
export const questions = (lab: Locator) => lab.locator('fieldset[data-question]');
export async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    await details.locator(':scope > summary').focus();
    await details.locator(':scope > summary').press('Enter');
    await expect(details).toHaveAttribute('open', '');
  }
}
export async function entries(dl: Locator): Promise<[string, string][]> {
  return dl.locator(':scope > div').evaluateAll(rows => rows.map(row => [row.querySelector('dt')!.textContent!, row.querySelector('dd')!.textContent!] as [string, string]));
}
export function defined(result: TextResult): DefinedTextResult {
  expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
// TextLessonLab preserves zero signs; numeric LessonLab and local views still use String.
export const display = (value: unknown) => Object.is(value, -0) ? '-0' : String(value);
export const numericEntries = (record: Record<string, number>) => Object.entries(record).map(([key, value]) => [key, String(value)]);
export async function inspector(lab: Locator) { const details = lab.locator('details.tensor-inspector'); await open(details); return details; }
export async function state(lab: Locator): Promise<TextState> {
  const details = lab.locator('details.trace-start'); await open(details);
  return Object.fromEntries((await entries(details.locator('dl'))).map(([key, raw]) => [key, key === 'text' || key === 'corpus' ? JSON.parse(raw) : Number(raw)]));
}
export async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) {
    const field = control(lab, key), group = field.locator('xpath=ancestor::details[contains(@class,"control-group")]');
    if (await group.count()) await open(group);
    if (await field.evaluate(element => element.tagName === 'SELECT')) await field.selectOption(String(value));
    else await field.fill(String(value));
  }
}
export async function clearedGrades(lab: Locator) {
  await expect(questions(lab).getByRole('status')).toHaveCount(0);
  await expect(questions(lab).locator('input:checked')).toHaveCount(0);
}
export async function reset(lab: Locator, initial: TextState) {
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  // Hidden controls still have to reset; their disclosures need not be opened.
  for (const [key, value] of Object.entries(initial)) await expect(control(lab, key)).toHaveValue(String(value));
  expect(await state(lab)).toEqual(initial); expect(Object.keys(await state(lab))).toEqual(Object.keys(initial));
  await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
}
export async function frame(lab: Locator, step: StepRecord, index: number) {
  await picker(lab).selectOption(String(index));
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', step.id);
  await expect(lab.locator('[data-selected-step]')).toHaveText(step.label);
  await expect(lab.locator('.trace .equation')).toHaveText(step.equation);
  await expect(lab.locator('.trace .equation')).toHaveAccessibleName(`Equation: ${step.equation}`);
  await expect(lab.locator('.trace > p').last()).toHaveText(step.explanation);
  for (const [heading, values] of [['Saved inputs', step.inputs], ['Saved outputs', step.outputs]] as const) {
    const dl = lab.locator('.trace').getByRole('heading', { name: heading, exact: true }).locator('..').locator('dl');
    expect(await entries(dl)).toEqual(Object.entries(values).map(([key, value]) => [key, display(value)]));
  }
  await expect(traceSpeech(lab)).toContainText(step.label); await expect(traceSpeech(lab)).toContainText(step.explanation);
  await expect(traceSpeech(lab)).toHaveAttribute('aria-atomic', 'true'); await clearedGrades(lab);
}
export async function projection(lab: Locator, result: TextResult, everyTrace = false) {
  const expected = defined(result), details = await inspector(lab);
  expect(Object.keys(expected)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  await expect(lab.getByRole('alert')).toHaveCount(0);
  expect(await entries(details.locator(':scope > dl').nth(0))).toEqual(Object.entries(expected.outputs).map(([key, value]) => [key, display(value)]));
  expect(await entries(details.locator(':scope > dl').nth(1))).toEqual(Object.entries(expected.texts).map(([key, value]) => [key, JSON.stringify(value)]));
  await expect(lab.locator('.numeric-summary output[data-output]')).toHaveCount(4);
  for (const [key, value] of Object.entries(expected.outputs).slice(0, 4)) {
    await expect(lab.locator(`.numeric-summary output[data-output="${key}"]`)).toHaveText(display(value));
    await expect(traceSpeech(lab)).toContainText(`${key} ${display(value)}`);
  }
  await expect(details.locator('.tensor > h3')).toHaveText(expected.tensors.map(tensor => tensor.id));
  for (const tensor of expected.tensors) {
    expect(Object.keys(tensor)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
    expect(tensor.values.length).toBe(tensor.shape.reduce((product, length) => product * length, 1));
    const box = details.getByRole('heading', { name: tensor.id, exact: true }).locator('..');
    await expect(box.locator(':scope > p')).toHaveText(`${tensor.axes.map((axis, i) => `${axis}=${tensor.shape[i]}`).join(' × ')} · ${tensor.dtype} · precision ${tensor.precision} · ${tensor.provenance}`);
    await expect(box.locator('tbody th')).toHaveText(tensor.values.map((_, i) => String(i)));
    // Bool storage must stay true/false; Number('true') is NaN. Floats are unrounded.
    await expect(box.locator('tbody td')).toHaveText(tensor.values.map(display));
    for (const value of tensor.values) {
      if (tensor.dtype === 'bool') expect(typeof value).toBe('boolean');
      else { expect(typeof value).toBe('number'); expect(Number.isFinite(value)).toBe(true); }
    }
    await expect(box.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
  }
  await expect(picker(lab).locator('option')).toHaveText(expected.steps.map((step, i) => `${i + 1}. ${step.label}`));
  for (const [index, step] of expected.steps.entries()) {
    expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(step.outputs)) expect(expected.outputs[`${step.id}_${key}`] === value).toBe(true);
    if (everyTrace) await frame(lab, step, index);
  }
  return expected;
}
export async function exercise(lab: Locator, question: Exercise, index: number) {
  const group = lab.locator(`[data-question="${question.id}"]`), radios = group.getByRole('radio');
  await expect(group.locator('legend')).toHaveText(`${index + 1}. ${question.prompt}`);
  await expect(group.locator('label')).toHaveText(question.options); await expect(radios).toHaveCount(question.options.length);
  const chapter = await lab.getAttribute('data-lesson');
  for (const [option, label] of question.options.entries()) {
    await expect(radios.nth(option)).toHaveAccessibleName(label);
    await expect(radios.nth(option)).toHaveAttribute('name', `${chapter}-${question.id}`);
    await radios.nth(option).check(); await expect(radios.nth(option)).toBeChecked();
    await expect(group.getByRole('status')).toHaveText(`${option === question.answer ? 'Correct. ' : 'Try again. '}${question.explanation}`);
  }
}
export async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toContainText(reason);
  const chapter = await lab.getAttribute('data-lesson');
  for (const field of await lab.locator('textarea, .lab-controls select, .lab-controls input').all()) {
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAttribute('aria-describedby', new RegExp(`${chapter}-error$`));
  }
  await expect(lab.locator('.numeric-summary, .trace, .trace-start, .tensor-inspector, .exercises, .tiny-language-view, [data-token-stream], [data-decoded], [data-operation], [data-scan], [data-text]')).toHaveCount(0);
  await expect(picker(lab)).toHaveCount(0); await expect(traceSpeech(lab)).toHaveCount(0);
}

export const tinyView = (lab: Locator) => lab.getByRole('region', { name: 'IV-43 actual tiny decoder computation', exact: true });
const tokenNames: Record<number, string> = { 97: 'a', 98: 'b', 512: 'EOS', 256: 'ab', 257: 'abab' };
const token = (id: number) => `${tokenNames[id]} (ID${id})`;
export async function tinyProjection(lab: Locator, result: DefinedTextResult, allPositions = false) {
  const view = tinyView(lab), T = result.outputs.contextLength, V = result.outputs.classCount;
  const values = (id: string) => result.tensors.find(tensor => tensor.id === id)!.values;
  const step = (id: string) => result.steps.find(step => step.id === id)!;
  const table = (label: string) => view.getByRole('region', { name: `IV-43 ${label}`, exact: true, includeHidden: true }).getByRole('table', { includeHidden: true });
  const operations = async (label: string, steps: StepRecord[]) => {
    const grid = table(label), disclosure = grid.locator('xpath=ancestor::details'); await open(disclosure);
    await expect(grid).toBeVisible();
    await expect(grid.locator('tbody th')).toHaveText(steps.map(step => step.id));
    for (const source of steps) {
      const row = grid.locator(`[data-step="${source.id}"]`);
      await expect(row.locator('td').nth(0).locator('div')).toHaveText(Object.entries(source.inputs).map(([key, value]) => `${key}=${String(value)}`));
      await expect(row.locator('td').nth(1).locator('div')).toHaveText(Object.entries(source.outputs).map(([key, value]) => `${key}=${String(value)}`));
    }
  };
  const ids = values('InputIDs') as number[], classIDs = values('ClassIDs') as number[];
  await expect(table('Tokens and shifted targets').locator('tbody tr')).toHaveCount(T);
  for (const [t, id] of ids.entries()) await expect(view.locator(`[data-tiny-position="${t}"]`).locator('th,td')).toHaveText([
    String(t), token(id), String(values('InputRows')[t]), token(values('TargetIDs')[t] as number), String(values('TargetRows')[t]), String(values('NLL')[t]),
  ]);
  await expect(view).toContainText(`The raw input is ${JSON.stringify(result.texts.input)}; strict BPE decoding reconstructed ${JSON.stringify(result.texts.decoded)}.`);
  await expect(view).toContainText(`The first piece ${token(values('SequenceIDs')[0] as number)} is given.`);
  await expect(view).toContainText(`last-row prediction is ${token(result.outputs.nextID)} with probability ${String(result.outputs.nextProbability)}`);
  for (const t of allPositions ? ids.map((_, t) => t) : [T - 1]) {
    await view.getByRole('combobox', { name: 'Observed position / attention query to inspect', exact: true }).selectOption(String(t));
    for (const id of ['X', 'LN1', 'AttentionOutput', 'R1', 'LN2', 'F', 'Y']) {
      await expect(view.locator(`[data-tiny-stage="${id}"] td`).nth(0)).toHaveText(String(values(id)[t * 2]));
      await expect(view.locator(`[data-tiny-stage="${id}"] td`).nth(1)).toHaveText(String(values(id)[t * 2 + 1]));
    }
    await operations('Saved normalization and residual arithmetic', result.steps.filter(entry => entry.id.startsWith(`ln1_${t}_`) || entry.id.startsWith(`ln2_${t}_`) || entry.id.startsWith(`residual1_${t}_`) || entry.id.startsWith(`residual2_${t}_`)));
    for (const j of allPositions ? ids.map((_, j) => j) : [T - 1]) {
      await view.getByRole('combobox', { name: 'Attention key position to inspect', exact: true }).selectOption(String(j));
      const rotation = table('Query and selected key pair rotations').locator('tbody tr');
      for (const [row, name, at] of [[0, 'Q', t], [1, 'K', j]] as const) {
        const rope = step(`rope_${name}_${at}`);
        await expect(rotation.nth(row).locator('th,td')).toHaveText([name, String(at), String(values(`Projection${name}Heads`)[at * 2]), String(values(`Projection${name}Heads`)[at * 2 + 1]), ...['angle', 'cos', 'sin'].map(key => String(rope.outputs[key])), String(values(`Rotated${name}Heads`)[at * 2]), String(values(`Rotated${name}Heads`)[at * 2 + 1])]);
      }
      for (const [key, id] of ids.entries()) await expect(view.locator(`[data-tiny-key="${key}"]`).locator('th,td')).toHaveText([
        `${key} / ${token(id)}`, ...['Attentionraw', 'Attentionscores', 'Attentionallowed', 'Attentionprobabilities'].map(name => String(values(name)[t * T + key])), String(values('ProjectionVHeads')[key * 2]), String(values('ProjectionVHeads')[key * 2 + 1]),
      ]);
      await expect(view.locator('[data-tiny-key][aria-current="true"]')).toHaveAttribute('data-tiny-key', String(j));
      await operations('Saved RoPE arithmetic', [step(`rope_Q_${t}`), step(`rope_K_${j}`)]);
      await operations('Saved attention arithmetic', [step(`heads_score_0_0_${t}_${j}`), step(`heads_row_0_0_${t}`), step(`heads_head_mix_0_0_${t}_0`), step(`heads_head_mix_0_0_${t}_1`), step(`heads_output_0_${t}_0`), step(`heads_output_0_${t}_1`)]);
    }
    for (let m = 0; m < 3; m++) await expect(table(`FFN hidden coordinates at position ${t}`).locator('tbody tr').nth(m).locator('th,td')).toHaveText([String(m), String(values('Z')[t * 3 + m]), String(values('Hidden')[t * 3 + m])]);
    await operations('Saved FFN arithmetic', result.steps.filter(entry => entry.id.startsWith(`ffn_hidden_0_${t}_`) || entry.id.startsWith(`ffn_relu_0_${t}_`) || entry.id.startsWith(`ffn_output_0_${t}_`)));
    for (const c of allPositions ? classIDs.map((_, c) => c) : [V - 1]) {
      await view.getByRole('combobox', { name: 'Active compact readout class to inspect', exact: true }).selectOption(String(c));
      await expect(view.getByRole('status')).toContainText(`Inspecting observed position ${t}, key ${T - 1} and compact class ${c}.`);
      for (const [col, id] of classIDs.entries()) await expect(view.locator(`[data-tiny-class="${col}"]`).locator('th,td')).toHaveText([
        `${col} / ${token(id)}`, ...['Logits', 'Shifted', 'Terms', 'P'].map(name => String(values(name)[t * V + col])), values('TargetRows')[t] === col ? 'Yes' : 'No', String(values('dLogits')[t * V + col]),
      ]);
      await expect(view.locator('[data-tiny-class][aria-current="true"]')).toHaveAttribute('data-tiny-class', String(c));
      const loss = step(`loss_${t}`), affine = step(`readout_${t}_${c}`), chosen = step(`class_${t}_argmax`), gradient = step(`gradient_${t}_${c}`);
      await expect(view).toContainText(`Selected readout ${affine.id}: feature products ${affine.outputs.product0} and ${affine.outputs.product1} sum to ${affine.outputs.sum}, then bias ${affine.inputs.bias} gives logit ${affine.outputs.logit}.`);
      await expect(view).toContainText(`Maximum=${values('Max')[t]}; denominator S=${values('Denominator')[t]}; ln(S)=${values('LogS')[t]}; saved LSE=${values('LSE')[t]}. Computed logits select ${token(chosen.outputs.nextID)} with stored probability ${chosen.outputs.nextProbability}`);
      await expect(view.locator(`[data-tiny-loss="${t}"]`)).toHaveText(`The observed target is ${token(loss.inputs.targetID)}, compact row ${loss.inputs.targetRow}. Saved gap ${loss.outputs.gap} plus logS ${loss.inputs.logS} gives NLL ${loss.outputs.nll} nats. Total lossSum=${result.outputs.lossSum} over ${result.outputs.validCount} scored targets gives meanNLL=${result.outputs.meanNLL} and perplexity=${result.outputs.perplexity}.`);
      await expect(view).toContainText(`indicator ${gradient.outputs.indicator}, probability-minus-indicator ${gradient.outputs.difference}, derivative ${gradient.outputs.gradient}`);
      await operations('Saved class and loss arithmetic', [affine, step(`class_${t}_max`), step(`class_${t}_exp_${c}`), step(`class_${t}_normalize`), step(`class_${t}_probability_${c}`), chosen, step(`target_lookup_${t}`), loss, ...result.steps.filter(entry => entry.id.startsWith('reduce_')), step('reduction'), gradient]);
      await operations('Saved readout contractions', [step(`readout_gradient_0_${c}`), step(`readout_gradient_1_${c}`), step(`bias_gradient_${c}`)]);
    }
  }
  for (const [c, id] of (values('AllClassIDs') as number[]).entries()) await expect(view.locator(`[data-tiny-gradient-class="${c}"]`).locator('th,td')).toHaveText([
    `${c} / ${token(id)}`, c < V ? 'Active class contraction' : 'Inactive raw column: structural zero', String(values('dU')[c]), String(values('dU')[5 + c]), String(values('db')[c]),
  ]);
  await operations('Saved tokenizer arithmetic', result.steps.filter(entry => entry.id.startsWith('tokenizer_')));
  for (const key of ['tokenizer_ruleLabels', 'tokenizer_targetLabels', 'tokenizer_targetExpansions']) await expect(view).toContainText(JSON.stringify(result.texts[key]));
}
