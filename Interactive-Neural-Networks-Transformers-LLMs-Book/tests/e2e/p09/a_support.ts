import { expect, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { DefinedTextResult, TextResult, TextState } from '../../../src/parts/p09/model/text';
import { inspector, tensorValues, clearedGrades, traceSpeech } from '../p03/support';
import { nativeEnd } from '../p05/support';
export { openLab } from '../p01/support';
export { inspector, tensorValues, clearedGrades, traceSpeech, nativeEnd };

// Source only: no discovery/import/evaluation until the owner lifts the resource hold.
// DOM/model consistency is separate from D's independent codec/oracle authority.
export const questions = (lab: Locator) => lab.locator('fieldset[data-question]');
export const picker = (lab: Locator) => lab.getByLabel('Calculation step', { exact: true });
export const textControl = (lab: Locator) => lab.getByRole('textbox', { name: 'Input text (exact Unicode; at most 32 UTF-8 bytes)', exact: true });
export const choice = (lab: Locator, key: string) => lab.locator(`select[name="${key}"]`);
export const view = (lab: Locator) => lab.locator('section[aria-label$="complete token computation"]');
export const stream = (lab: Locator, key: string) => lab.locator(`[data-token-stream="${key}"]`);
export const grid = (lab: Locator, label: string) => lab.getByRole('region', { name: label, exact: true }).getByRole('table');
export function defined(result: TextResult): DefinedTextResult {
  expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    const summary = details.locator(':scope > summary');
    await summary.focus(); await summary.press('Enter');
    await expect(details).toHaveAttribute('open', '');
  }
}
async function entries(dl: Locator): Promise<[string, string][]> {
  return dl.locator(':scope > div').evaluateAll(elements => elements.map(element => [element.querySelector('dt')!.textContent!, element.querySelector('dd')!.textContent!] as [string, string]));
}
async function integers(dl: Locator) {
  const pairs = await entries(dl);
  for (const [, raw] of pairs) expect(raw).toMatch(/^-?\d+$/);
  const record = Object.fromEntries(pairs.map(([key, raw]) => [key, Number(raw)]));
  expect(Object.keys(record)).toHaveLength(pairs.length);
  for (const value of Object.values(record)) {
    expect(Number.isInteger(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(-2147483648); expect(value).toBeLessThanOrEqual(2147483647);
  }
  return record;
}
export async function state(lab: Locator): Promise<TextState> {
  const details = lab.locator('details.trace-start'); await open(details);
  // Only text is JSON; numeric controls stay numbers. Never Number(Unicode text).
  return Object.fromEntries((await entries(details.locator('dl'))).map(([key, raw]) => [key, key === 'text' ? JSON.parse(raw) : Number(raw)]));
}
export async function records(lab: Locator) {
  return integers((await inspector(lab)).locator(':scope > dl').nth(0));
}
export async function frame(lab: Locator, side: 'inputs' | 'outputs') {
  return integers(lab.locator('.trace .operation-flow > div').nth(side === 'inputs' ? 0 : 1).locator('dl'));
}
export async function edit(lab: Locator, values: TextState) {
  for (const [key, value] of Object.entries(values)) {
    if (key === 'text') await textControl(lab).fill(String(value));
    else await choice(lab, key).selectOption(String(value));
  }
}
export async function reset(lab: Locator, initial: TextState) {
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(textControl(lab)).toHaveValue(initial.text as string);
  for (const [key, value] of Object.entries(initial).filter(([key]) => key !== 'text')) await expect(choice(lab, key)).toHaveValue(String(value));
  await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
  expect(await state(lab)).toEqual(initial); expect(Object.keys(await state(lab))).toEqual(Object.keys(initial));
}
export async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toContainText(reason);
  await expect(textControl(lab)).toHaveAttribute('aria-invalid', 'true');
  const id = await lab.getAttribute('data-lesson');
  await expect(textControl(lab)).toHaveAttribute('aria-describedby', `${id}-text-help ${id}-error`);
  await expect(lab.locator('.trace, .trace-start, .tensor-inspector, output[data-output], [data-token-stream], [data-decoded], [data-text], [data-operation], fieldset[data-question]')).toHaveCount(0);
  await expect(view(lab)).toHaveCount(0); await expect(picker(lab)).toHaveCount(0); await expect(traceSpeech(lab)).toHaveCount(0);
}

export async function projection(lab: Locator, result: TextResult, everyTrace = true) {
  const expected = defined(result), details = await inspector(lab);
  expect(Object.keys(expected)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(details.locator(":scope > dl").nth(0).locator("dd")).toHaveText(Object.values(expected.outputs).map(String));
  const numeric = await records(lab);
  expect(Object.keys(numeric)).toEqual(Object.keys(expected.outputs)); expect(numeric).toEqual(expected.outputs);
  await expect(lab.locator('output[data-output]')).toHaveCount(4);
  for (const [key, value] of Object.entries(expected.outputs).slice(0, 4)) await expect(lab.locator(`output[data-output="${key}"]`)).toHaveText(String(value));
  const texts = await entries(details.locator(':scope > dl').nth(1));
  expect(texts).toEqual(Object.entries(expected.texts).map(([key, value]) => [key, JSON.stringify(value)]));
  await expect(lab.locator('[data-text="input"]')).toHaveText(JSON.stringify(expected.texts.input));
  await expect(details.locator('.tensor > h3')).toHaveText(expected.tensors.map(tensor => tensor.id));
  for (const tensor of expected.tensors) {
    expect(Object.keys(tensor)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
    expect(tensor.dtype).toBe('int32'); expect(tensor.precision).toBe(0);
    expect(tensor.shape).toEqual([tensor.values.length]); expect(tensor.values.length).toBeGreaterThan(0);
    const box = details.getByRole('heading', { name: tensor.id, exact: true }).locator('..');
    await expect(box.locator(':scope > p')).toHaveText(`${tensor.axes[0]}=${tensor.shape[0]} · int32 · precision 0 · ${tensor.provenance}`);
    await expect(box.locator('tbody th')).toHaveText(tensor.values.map((_, i) => String(i)));
    expect(await tensorValues(lab, tensor.id)).toEqual(tensor.values);
  }
  if (expected.tensors.length === 0) await expect(details).toContainText('No nonempty tensors exist for this input.');
  const is37 = await lab.getAttribute('data-lesson') === 'IV-37';
  const streams = is37 ? [['byte', 'TokenIDs', 'decoded']] : [['character', 'CharacterIDs', 'characterDecoded'], ['byte', 'ByteIDs', 'byteDecoded'], ['subword', 'SubwordIDs', 'subwordDecoded']];
  await expect(lab.locator('[data-token-stream]')).toHaveCount(streams.length);
  for (const [key, tensorID, decodedKey] of streams) {
    const ids = expected.tensors.find(tensor => tensor.id === tensorID)?.values ?? [];
    const section = stream(lab, key);
    await expect(section.locator(`[data-decoded="${decodedKey}"]`)).toHaveText(JSON.stringify(expected.texts[decodedKey]));
    if (ids.length === 0) {
      await expect(section.getByRole('table')).toHaveCount(0);
      await expect(section).toContainText('Empty stream: zero token IDs, zero expansions, no padding.');
    } else {
      await expect(section.locator('tbody tr')).toHaveCount(ids.length);
      for (const [i, id] of ids.entries()) await expect(section.locator('tbody tr').nth(i).locator('th,td')).toHaveText([
        String(i), String(id), (expected.texts[`${key}Labels`] as string[])[i], (expected.texts[`${key}Expansions`] as string[])[i],
      ]);
    }
  }
  const scalarSteps = expected.steps.filter(step => step.id.startsWith('source_scalar_'));
  if (scalarSteps.length === 0) await expect(view(lab)).toContainText('The input is empty: no scalar, offset or byte exists to inspect.');
  else {
    const table = grid(lab, 'Unicode scalar positions and byte expansions');
    await expect(table.locator('tbody tr')).toHaveCount(scalarSteps.length);
    for (const [i, step] of scalarSteps.entries()) await expect(table.locator('tbody tr').nth(i).locator('th,td')).toHaveText([
      step.inputs.scalarIndex, step.inputs.codePoint, step.inputs.utf16Offset, step.inputs.utf16Width, step.outputs.byteOffset, step.outputs.byteWidth,
      Object.entries(step.outputs).filter(([key]) => /^byte\d+$/.test(key)).map(([, value]) => value).join(', '),
    ].map(String));
  }
  if (!is37) {
    const vocab = expected.tensors.filter(tensor => tensor.id.startsWith('Vocab'));
    if (vocab.length === 0) await expect(view(lab)).toContainText('No subword entry is active.');
    else {
      const table = grid(lab, 'Active fixed subword dictionary');
      await expect(table.locator('tbody tr')).toHaveCount(vocab.length);
      for (const [i, tensor] of vocab.entries()) await expect(table.locator('tbody tr').nth(i).locator('th,td')).toHaveText([
        tensor.id.slice(5, -5), (expected.texts.vocabularyLabels as string[])[i], tensor.values.join(', '),
      ]);
    }
    await expect(grid(lab, 'Vocabulary and current token counts').locator('tbody td')).toHaveText([
      expected.outputs.characterVocabularyItems, expected.outputs.characterTokens, expected.outputs.byteVocabularyItems, expected.outputs.byteTokens,
      expected.outputs.subwordVocabularyItems, expected.outputs.subwordTokens,
    ].map(String));
  }
  for (const disclosure of await lab.locator('details.token-operations').all()) await open(disclosure);
  const operationIDs = await lab.locator('[data-operation]').evaluateAll(elements => elements.map(element => element.getAttribute('data-operation')));
  expect(operationIDs).toEqual(expected.steps.filter(step => step.id !== 'setup').map(step => step.id));
  await expect(picker(lab).locator('option')).toHaveText(expected.steps.map((step, i) => `${i + 1}. ${step.label}`));
  for (const [index, step] of expected.steps.entries()) {
    expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(step.outputs)) expect(numeric[`${step.id}_${key}`]).toBe(value);
    if (step.id !== 'setup') {
      const article = lab.locator(`[data-operation="${step.id}"]`);
      await expect(article.locator('h4')).toHaveText(`${step.id}: ${step.label}`);
      await expect(article.locator('p').nth(0)).toHaveText(step.equation);
      await expect(article.locator('p').nth(1)).toHaveText(step.explanation);
      await expect(article.locator('tbody th, tbody td')).toHaveText((['inputs', 'outputs'] as const).flatMap(side => Object.entries(step[side]).flatMap(([key, value]) => [side, key, String(value)])));
    }
    if (everyTrace) {
      await picker(lab).selectOption(String(index));
      await expect(lab.locator(`[data-selected-step="${step.id}"]`)).toHaveText(step.label);
      await expect(lab.locator('.trace .equation')).toHaveText(step.equation);
      expect(await frame(lab, 'inputs')).toEqual(step.inputs); expect(await frame(lab, 'outputs')).toEqual(step.outputs);
      await expect(traceSpeech(lab)).toContainText(step.label); await expect(traceSpeech(lab)).toContainText(step.explanation);
      await expect(lab.locator('[data-operation][aria-current="step"]')).toHaveCount(step.id === 'setup' ? 0 : 1);
      if (step.id !== 'setup') await expect(lab.locator(`[data-operation="${step.id}"]`)).toHaveAttribute('aria-current', 'step');
    }
  }
  return expected;
}

export async function exercises(lab: Locator, ids: string[], prompts: string[], reasons: RegExp[]) {
  const groups = questions(lab), answers = [0, 2, 1, 0, 2];
  await expect(groups).toHaveCount(5); expect(ids).toHaveLength(5); expect(prompts).toHaveLength(5); expect(reasons).toHaveLength(5);
  expect(await groups.evaluateAll(elements => elements.map(element => element.getAttribute('data-question')))).toEqual(ids);
  await expect(groups.locator('legend')).toHaveText(prompts.map((prompt, i) => `${i + 1}. ${prompt}`));
  const lesson = await lab.getAttribute('data-lesson');
  for (let i = 0; i < 5; i++) {
    const group = groups.nth(i), radios = group.getByRole('radio');
    await expect(radios).toHaveCount(3);
    for (const radio of await radios.all()) { await expect(radio).toHaveAttribute('name', `${lesson}-${ids[i]}`); await expect(radio).toHaveAccessibleName(/\S/); }
    for (let option = 0; option < 3; option++) {
      await radios.nth(option).check(); await expect(radios.nth(option)).toBeChecked();
      await expect(group.getByRole('status')).toContainText(option === answers[i] ? 'Correct.' : 'Try again.');
      await expect(group.getByRole('status')).toContainText(reasons[i]);
    }
    await radios.nth(answers[i]).check(); await expect(group.getByRole('status')).toContainText('Correct.');
  }
}

export async function lifecycle(lab: Locator, initial: TextState, derive: (s: TextState) => TextResult) {
  for (const [key, value] of Object.entries(initial)) {
    await reset(lab, initial); await lab.getByRole('button', { name: 'Next step', exact: true }).click();
    await questions(lab).first().getByRole('radio').nth(0).check();
    await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
    const next = key === 'text' ? '猫' : value === 0 ? 1 : 0;
    await edit(lab, { [key]: next }); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
    expect(await state(lab)).toEqual({ ...initial, [key]: next });
    await projection(lab, derive({ ...initial, [key]: next }), false);
  }
  await reset(lab, initial);
  const before = await records(lab), prompt = await questions(lab).nth(2).locator('legend').textContent();
  await questions(lab).first().getByRole('radio').nth(0).check();
  await nativeEnd(picker(lab), String((await picker(lab).locator('option').count()) - 1));
  await clearedGrades(lab); await expect(lab.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
  expect(await state(lab)).toEqual(initial); expect(await records(lab)).toEqual(before);
  await expect(questions(lab).nth(2).locator('legend')).toHaveText(prompt!);
  await picker(lab).press('Home'); await picker(lab).press('Enter');
  await expect(picker(lab)).toHaveValue('0'); await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
  await questions(lab).first().getByRole('radio').nth(0).check();
  await lab.getByRole('button', { name: 'Next step', exact: true }).focus();
  await lab.getByRole('button', { name: 'Next step', exact: true }).press('Enter'); await clearedGrades(lab);
  await expect(picker(lab)).toHaveValue('1');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await expect(picker(lab)).toHaveValue('0');
  await edit(lab, { text: 'edited', eos: 1 }); await reset(lab, initial);
}

export async function invalidChoices(lab: Locator, initial: TextState) {
  for (const key of Object.keys(initial).filter(key => key !== 'text')) {
    const field = choice(lab, key), max = key === 'vocabLimit' ? 8 : 1;
    await expect(field).toHaveAccessibleName(key === 'eos' ? 'Append explicit end-of-sequence (EOS)' : 'Active prefix of the fixed subword dictionary');
    expect(await field.locator('option').evaluateAll(elements => elements.map(element => (element as HTMLOptionElement).value))).toEqual(Array.from({ length: max + 1 }, (_, i) => String(i)));
    for (const raw of ['', '-1', '0.5', '01', '1e0', 'NaN', String(max + 1)]) {
      await lab.getByRole('button', { name: 'Next step', exact: true }).click();
      await questions(lab).first().getByRole('radio').nth(0).check();
      // Inject only a raw native option; exercise the real change handler and recovery.
      await field.evaluate((element, value) => (element as HTMLSelectElement).add(new Option('Invalid test choice', value)), raw);
      await field.selectOption(raw); await unavailable(lab, 'INVALID_INPUT:');
      await expect(field).toHaveValue(raw); await expect(field).toHaveAttribute('aria-invalid', 'true');
      await expect(field).toHaveAttribute('aria-describedby', `${await lab.getAttribute('data-lesson')}-error`);
      await field.selectOption(String(initial[key]));
      await field.locator('option').filter({ hasText: 'Invalid test choice' }).evaluateAll(elements => elements.forEach(element => element.remove()));
      await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
      await expect(field).toHaveAttribute('aria-invalid', 'false'); await expect(textControl(lab)).toHaveAttribute('aria-invalid', 'false');
      expect(await state(lab)).toEqual(initial);
    }
  }
}

export async function keyboardAndSources(page: Page, lab: Locator, chapter: 37 | 38) {
  const text = textControl(lab);
  expect(await text.evaluate(element => element.tagName)).toBe('TEXTAREA'); expect(await text.getAttribute('maxlength')).toBeNull();
  await text.focus(); await text.press('ControlOrMeta+A'); await page.keyboard.insertText('猫');
  await expect(text).toBeFocused(); await expect(text).toHaveValue('猫');
  await nativeEnd(choice(lab, 'eos'), '1');
  if (chapter === 38) {
    await nativeEnd(choice(lab, 'vocabLimit'), '8');
    await choice(lab, 'vocabLimit').press('Home'); await choice(lab, 'vocabLimit').press('Enter');
    await expect(choice(lab, 'vocabLimit')).toHaveValue('0');
  }
  const radio = questions(lab).first().getByRole('radio').nth(0);
  await radio.focus(); await radio.press('Space'); await expect(radio).toBeChecked();
  await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
  await nativeEnd(picker(lab), String((await picker(lab).locator('option').count()) - 1)); await clearedGrades(lab);
  await picker(lab).press('Home'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('0');
  for (const disclosure of await lab.locator('details').all()) await open(disclosure);
  const wrappers = lab.locator('.table-scroll');
  const names = await wrappers.evaluateAll(elements => elements.map(element => element.getAttribute('aria-label')));
  expect(new Set(names).size).toBe(names.length); expect(names.length).toBeGreaterThan(0);
  for (const wrapper of await wrappers.all()) {
    await expect(wrapper).toHaveAttribute('role', 'region'); await expect(wrapper).toHaveAttribute('tabindex', '0');
    await expect(wrapper).toHaveAccessibleName(/\S/); await expect(wrapper.getByRole('table')).toHaveCount(1);
    await wrapper.focus(); await expect(wrapper).toBeFocused();
    await expect(wrapper.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
  }
  for (const [width, height] of [[390, 844], [820, 1180], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    for (const wrapper of await wrappers.all()) {
      const box = await wrapper.boundingBox(); expect(box).not.toBeNull(); expect(box!.width).toBeGreaterThan(0); expect(box!.width).toBeLessThanOrEqual(width);
    }
    if (width === 390) {
      const scalarScroll = grid(lab, 'Unicode scalar positions and byte expansions').locator('..');
      expect(await scalarScroll.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
      await scalarScroll.evaluate(element => { element.scrollLeft = 0; }); await scalarScroll.focus(); await scalarScroll.press('ArrowRight');
      await expect.poll(() => scalarScroll.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }
  }
  const sources = page.locator('details.python-source'); await expect(sources).toHaveCount(2);
  for (const [i, filename] of [`iv${chapter}.py`, 'token_reference.py'].entries()) {
    const disclosure = sources.nth(i); await open(disclosure);
    const raw = await readFile(new URL(`../../../code/python/p09/${filename}`, import.meta.url), 'utf8');
    expect(await disclosure.locator('pre code').textContent()).toBe(raw);
    const pre = disclosure.locator('pre'); await expect(pre).toHaveAttribute('tabindex', '0'); await pre.focus(); await expect(pre).toBeFocused();
  }
}

// Independent literal anchors, never computed with a second encoder or segmenter.
export const unicodeCases = [
  { name: 'precomposed', text: 'é', points: [233], units: 1, bytes: [195, 169] },
  { name: 'combining', text: 'e\u0301', points: [101, 769], units: 2, bytes: [101, 204, 129] },
  { name: 'fox', text: '🦊', points: [129418], units: 2, bytes: [240, 159, 166, 138] },
  { name: 'cat', text: '猫', points: [29483], units: 1, bytes: [231, 140, 171] },
  { name: 'ZWJ', text: '👩\u200d💻', points: [128105, 8205, 128187], units: 5, bytes: [240, 159, 145, 169, 226, 128, 141, 240, 159, 146, 187] },
  { name: 'whitespace', text: ' \t\n ', points: [32, 9, 10, 32], units: 4, bytes: [32, 9, 10, 32] },
  { name: 'NUL', text: '\u0000', points: [0], units: 1, bytes: [0] },
  { name: 'leading BOM', text: '\ufeffA', points: [65279, 65], units: 2, bytes: [239, 187, 191, 65] },
  { name: 'literal EOS', text: '<eos>', points: [60, 101, 111, 115, 62], units: 5, bytes: [60, 101, 111, 115, 62] },
  { name: 'noncharacters', text: '\uffff\u{10ffff}', points: [65535, 1114111], units: 3, bytes: [239, 191, 191, 244, 143, 191, 191] },
];
