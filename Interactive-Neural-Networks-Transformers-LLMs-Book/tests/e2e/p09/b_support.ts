import { expect, type Locator } from '@playwright/test';
import type { DefinedTextResult, TextResult, TextState } from '../../../src/parts/p09/model/text';
import { inspector, tensorValues, traceSpeech } from '../p03/support';
export { openLab } from '../p01/support';
export { nativeEnd } from '../p05/support';
export { inspector, tensorValues, traceSpeech };

// Source only. DOM/model consistency is separate from D's independent BPE/codec authority.
export const picker = (lab: Locator) => lab.getByLabel('Calculation step', { exact: true });
export const questions = (lab: Locator) => lab.locator('fieldset[data-question]');
export const choice = (lab: Locator, key: string) => lab.locator(`select[name="${key}"]`);
export const textControl = (lab: Locator, key: 'corpus' | 'text') => lab.getByRole('textbox', {
  name: `${key === 'corpus' ? 'Training corpus' : 'Input text'} (exact Unicode; at most 24 UTF-8 bytes)`, exact: true,
});
export async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    await details.locator(':scope > summary').focus(); await details.locator(':scope > summary').press('Enter');
    await expect(details).toHaveAttribute('open', '');
  }
}
export async function entries(dl: Locator): Promise<[string, string][]> {
  return dl.locator(':scope > div').evaluateAll(elements => elements.map(element => [
    element.querySelector('dt')!.textContent!, element.querySelector('dd')!.textContent!,
  ] as [string, string]));
}
// Arithmetic equality permits legitimate -0, retaining every ordered object key and array entry.
export function exact(actual: unknown, expected: unknown): void {
  if (typeof expected === 'number') { expect(typeof actual).toBe('number'); expect(actual === expected).toBe(true); }
  else if (Array.isArray(expected)) {
    expect(Array.isArray(actual)).toBe(true);
    const values = actual as unknown[]; expect(values.length).toBe(expected.length);
    expected.forEach((value, i) => exact(values[i], value));
  } else if (expected !== null && typeof expected === 'object') {
    expect(actual !== null && typeof actual === 'object').toBe(true);
    const record = actual as Record<string, unknown>; expect(Object.keys(record)).toEqual(Object.keys(expected));
    for (const [key, value] of Object.entries(expected)) exact(record[key], value);
  } else expect(actual).toBe(expected);
}
async function integers(dl: Locator) {
  const pairs = await entries(dl);
  for (const [, raw] of pairs) expect(raw).toMatch(/^-?\d+$/);
  const record = Object.fromEntries(pairs.map(([key, raw]) => [key, Number(raw)]));
  expect(Object.keys(record)).toHaveLength(pairs.length);
  for (const value of Object.values(record)) {
    expect(Number.isInteger(value)).toBe(true); expect(value >= -2147483648 && value <= 2147483647).toBe(true);
  }
  return record;
}
export async function state(lab: Locator): Promise<TextState> {
  const details = lab.locator('details.trace-start'); await open(details);
  // BOTH text fields are JSON strings; only numeric controls pass through Number.
  return Object.fromEntries((await entries(details.locator('dl'))).map(([key, raw]) => [
    key, key === 'corpus' || key === 'text' ? JSON.parse(raw) : Number(raw),
  ]));
}
export async function records(lab: Locator) { return integers((await inspector(lab)).locator(':scope > dl').nth(0)); }
export async function frame(lab: Locator, side: 'inputs' | 'outputs') {
  return integers(lab.locator('.trace .operation-flow > div').nth(side === 'inputs' ? 0 : 1).locator('dl'));
}
export async function edit(lab: Locator, values: TextState) {
  for (const [key, value] of Object.entries(values)) {
    if (key === 'corpus' || key === 'text') await textControl(lab, key).fill(String(value));
    else await choice(lab, key).selectOption(String(value));
  }
}
export async function clearedGrades(lab: Locator) {
  await expect(questions(lab).getByRole('status')).toHaveCount(0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
}
export async function reset(lab: Locator, initial: TextState) {
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  for (const key of ['corpus', 'text'] as const) await expect(textControl(lab, key)).toHaveValue(String(initial[key]));
  for (const key of ['merges', 'eos']) await expect(choice(lab, key)).toHaveValue(String(initial[key]));
  exact(await state(lab), initial); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
}
export function defined(result: TextResult): DefinedTextResult {
  expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
export async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toContainText(reason);
  for (const key of ['corpus', 'text'] as const) {
    await expect(textControl(lab, key)).toHaveAttribute('aria-invalid', 'true');
    await expect(textControl(lab, key)).toHaveAttribute('aria-describedby', `IV-39-${key}-help IV-39-error`);
  }
  for (const key of ['merges', 'eos']) {
    await expect(choice(lab, key)).toHaveAttribute('aria-invalid', 'true');
    await expect(choice(lab, key)).toHaveAttribute('aria-describedby', 'IV-39-error');
  }
  await expect(lab.locator('.numeric-summary, .trace, .trace-start, .tensor-inspector, [data-training-round], [data-rule], [data-scan], [data-token-stream], [data-text], fieldset[data-question]')).toHaveCount(0);
  await expect(lab.getByRole('region', { name: 'IV-39 complete learned byte-pair computation', exact: true })).toHaveCount(0);
  await expect(picker(lab)).toHaveCount(0); await expect(traceSpeech(lab)).toHaveCount(0);
}

export async function projection(lab: Locator, result: TextResult, everyTrace = true) {
  const expected = defined(result), details = await inspector(lab);
  expect(Object.keys(expected)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  await expect(lab.getByRole('alert')).toHaveCount(0);
  const numeric = await records(lab); exact(numeric, expected.outputs);
  await expect(details.locator(':scope > dl').nth(0).locator('dd')).toHaveText(Object.values(expected.outputs).map(String));
  await expect(lab.locator('output[data-output]')).toHaveCount(4);
  for (const [key, value] of Object.entries(expected.outputs).slice(0, 4)) await expect(lab.locator(`[data-output="${key}"]`)).toHaveText(String(value));
  expect(await entries(details.locator(':scope > dl').nth(1))).toEqual(Object.entries(expected.texts).map(([key, value]) => [key, JSON.stringify(value)]));
  for (const key of ['corpus', 'input']) await expect(lab.locator(`[data-text="${key}"]`)).toHaveText(JSON.stringify(expected.texts[key]));
  await expect(details.locator('.tensor > h3')).toHaveText(expected.tensors.map(tensor => tensor.id));
  const values = (id: string) => expected.tensors.find(tensor => tensor.id === id)?.values ?? [];
  for (const tensor of expected.tensors) {
    expect(Object.keys(tensor)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
    expect(tensor.dtype).toBe('int32'); expect(tensor.precision).toBe(0);
    exact(tensor.shape, [tensor.values.length]); expect(tensor.values.length > 0 && tensor.values.length <= 64).toBe(true);
    const box = details.getByRole('heading', { name: tensor.id, exact: true }).locator('..');
    await expect(box.locator(':scope > p')).toHaveText(`${tensor.axes[0]}=${tensor.shape[0]} · int32 · precision 0 · ${tensor.provenance}`);
    await expect(box.locator('tbody th')).toHaveText(tensor.values.map((_, i) => String(i))); exact(await tensorValues(lab, tensor.id), tensor.values);
  }
  for (const [prefix, tensor, decoded, bytes] of [
    ['corpus', 'CorpusIDs', 'corpusDecoded', 'CorpusDecodedBytes'], ['target', 'TargetIDs', 'decoded', 'TargetDecodedBytes'],
  ]) {
    await expect(lab.locator(`[data-decoded="${decoded}"]`)).toHaveText(JSON.stringify(expected.texts[decoded]));
    await expect(lab.locator(`[data-expanded-bytes="${prefix}"]`)).toHaveText(JSON.stringify(values(bytes)));
    const rows = lab.locator(`[data-token-stream="${prefix}"] tbody tr`); await expect(rows).toHaveCount(values(tensor).length);
    for (const [i, id] of values(tensor).entries()) await expect(rows.nth(i).locator('th,td')).toHaveText([
      String(i), String(id), (expected.texts[`${prefix}Labels`] as string[])[i], (expected.texts[`${prefix}Expansions`] as string[])[i],
    ]);
    if (!values(tensor).length) await expect(lab.locator(`[data-token-stream="${prefix}"]`)).toContainText('Empty stream: zero content tokens');
    await expect(lab.locator(`[data-source-bytes="${prefix}"]`)).toHaveText(JSON.stringify(values(prefix === 'corpus' ? 'CorpusBytes' : 'SourceBytes')));
  }
  await expect(lab.locator('[data-token-stream]')).toHaveCount(2);
  await expect(lab.locator('[data-vocabulary-items]')).toHaveText(String(expected.outputs.vocabularyItems));
  await expect(lab.locator('[data-training-stop]')).toContainText(expected.texts.trainingStop as string);
  const selected = expected.steps.filter(step => step.id.startsWith('train_select_'));
  await expect(lab.locator('[data-training-round]')).toHaveCount(selected.length); await expect(lab.locator('[data-rule]')).toHaveCount(selected.length);
  await expect(lab.locator('[data-no-training]')).toHaveCount(selected.length ? 0 : 1);
  for (const selection of selected) {
    const r = selection.inputs.rank, stem = `TrainR${r}Candidate`, left = values(`${stem}Left`);
    await expect(lab.locator(`[data-training-round="${r}"] > h4`)).toHaveText(`Round ${r}: ID ${selection.outputs.id} for pair (${selection.outputs.left},${selection.outputs.right}), frequency ${selection.outputs.frequency}`);
    expect(selection.inputs.candidateCount === left.length).toBe(true);
    await expect(lab.locator(`[data-training-round="${r}"] [data-candidate]`)).toHaveCount(left.length);
    for (const [i, id] of left.entries()) await expect(lab.locator(`[data-candidate="${r}-${i}"]`).locator('th,td')).toHaveText([
      String(i), String(id), String(values(`${stem}Right`)[i]), String(values(`${stem}Frequency`)[i]),
    ]);
    await expect(lab.locator(`[data-rule="${r}"]`).locator('th,td')).toHaveText([
      String(r), String(selection.outputs.id), String(values('RuleLeft')[r]), String(values('RuleRight')[r]),
      (expected.texts.ruleLabels as string[])[r], (expected.texts.ruleExpansions as string[])[r],
    ]);
    for (const stage of ['train', 'encode']) for (const side of ['Before', 'After']) {
      const id = `${stage === 'train' ? 'Train' : 'Encode'}R${r}${side}`;
      await expect(lab.locator(`[data-snapshot="${id}"]`)).toHaveText(JSON.stringify(values(id)));
    }
  }
  for (const disclosure of await lab.locator('details.token-operations').all()) await open(disclosure);
  const evidence = lab.locator('[data-operation], [data-scan]');
  expect(await evidence.evaluateAll(elements => elements.map(element => element.getAttribute('data-operation') ?? element.getAttribute('data-scan')))).toEqual(expected.steps.filter(step => step.id !== 'setup').map(step => step.id));
  await expect(picker(lab).locator('option')).toHaveText(expected.steps.map((step, i) => `${i + 1}. ${step.label}`));
  for (const [index, step] of expected.steps.entries()) {
    expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(step.outputs)) expect(numeric[`${step.id}_${key}`] === value).toBe(true);
    if (/^(train|encode)_replace_/.test(step.id)) {
      await expect(lab.locator(`[data-scan="${step.id}"]`).locator('th,td')).toHaveText([
        step.inputs.position, step.inputs.currentID, step.inputs.nextID, step.outputs.matched,
        step.outputs.id, step.outputs.consumed, step.outputs.nextPosition, step.outputs.outputLength,
      ].map(String));
    } else if (step.id !== 'setup') {
      const article = lab.locator(`[data-operation="${step.id}"]`);
      await expect(article.locator('h4')).toHaveText(`${step.id}: ${step.label}`);
      await expect(article.locator('p').nth(0)).toHaveText(step.equation); await expect(article.locator('p').nth(1)).toHaveText(step.explanation);
      expect(await entries(article.locator('dl'))).toEqual((['inputs', 'outputs'] as const).flatMap(side => Object.entries(step[side]).map(([key, value]) => [`${side}.${key}`, String(value)])));
    }
    if (everyTrace) {
      await picker(lab).selectOption(String(index));
      await expect(lab.locator(`[data-selected-step="${step.id}"]`)).toHaveText(step.label);
      await expect(lab.locator('.trace .equation')).toHaveText(step.equation);
      exact(await frame(lab, 'inputs'), step.inputs); exact(await frame(lab, 'outputs'), step.outputs);
      await expect(traceSpeech(lab)).toContainText(step.label); await expect(traceSpeech(lab)).toContainText(step.explanation);
      // Replacement rows and operation articles share selection semantics; setup has no duplicate.
      await expect(lab.locator('[data-operation][aria-current="step"], [data-scan][aria-current="step"]')).toHaveCount(step.id === 'setup' ? 0 : 1);
      if (step.id !== 'setup') await expect(lab.locator(`[data-operation="${step.id}"], [data-scan="${step.id}"]`)).toHaveAttribute('aria-current', 'step');
      await clearedGrades(lab);
    }
  }
  // Conditional actual-k bound covers every fewer-rule/empty/stop branch, maximum 507 at k=4.
  const k = expected.outputs.actualMerges;
  expect(expected.steps.length).toBeLessThanOrEqual(149 + 94 * k - 3 * k * (k - 1) / 2);
  expect(expected.steps.length).toBeLessThan(512);
  return expected;
}

export interface QuestionSource { id: string; prompt: string; options: string[]; answer: number; feedback: string[] }
export async function exercise(lab: Locator, source: QuestionSource, index: number) {
  const group = lab.locator(`[data-question="${source.id}"]`), radios = group.getByRole('radio');
  await expect(group.locator('legend')).toHaveText(`${index + 1}. ${source.prompt}`);
  await expect(group.locator('label')).toHaveText(source.options); await expect(radios).toHaveCount(3);
  for (let option = 0; option < 3; option++) {
    await expect(radios.nth(option)).toHaveAttribute('name', `IV-39-${source.id}`);
    await expect(radios.nth(option)).toHaveAccessibleName(source.options[option]);
    await radios.nth(option).check(); await expect(radios.nth(option)).toBeChecked();
    await expect(group.getByRole('status')).toContainText(option === source.answer ? 'Correct.' : 'Try again.');
    for (const mechanism of source.feedback) await expect(group.getByRole('status')).toContainText(mechanism);
  }
  await radios.nth(source.answer).check(); await expect(group.getByRole('status')).toContainText('Correct.');
}
