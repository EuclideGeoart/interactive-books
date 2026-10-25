import { test, expect } from '@playwright/test';
import { deriveIV37, DEFAULT_IV37 } from '../../../src/parts/p09/model/iv37';
import { deriveIV38, DEFAULT_IV38 } from '../../../src/parts/p09/model/iv38';
import { deriveIV39, DEFAULT_IV39 } from '../../../src/parts/p09/model/iv39';
import { exercisesIV37 } from '../../../src/parts/p09/IV37Lab';
import { exercisesIV38 } from '../../../src/parts/p09/IV38Lab';
import { exercisesIV39 } from '../../../src/parts/p09/IV39Lab';
import { iv37Controls, iv38Controls } from '../../../src/parts/p09/controls';
import { iv39Controls } from '../../../src/parts/p09/bpeControls';
import { unicodeCases } from '../p09/a_support';
import { exercisesIV43 } from '../../../src/parts/p10/IV43Lab';
import { tinyControls } from '../../../src/parts/p10/tinyControls';
import { DEFAULT_IV43, deriveIV43 } from '../../../src/parts/p10/model/iv43';
import { control, defined, display, edit, exercise, frame, inspector, openLab, picker, projection, questions, reset, state, clearedGrades, unavailable, open, tinyView, tinyProjection } from './b_support';

// Deferred test source only. Never import/discover this file during the FluxGeo hold.
test.setTimeout(300_000);
const earlier = [
  { id: 'IV-37', slug: 'from-unicode-text-to-token-ids', initial: DEFAULT_IV37, derive: deriveIV37, exercises: exercisesIV37, controls: iv37Controls, bound: 32, texts: ['text'] },
  { id: 'IV-38', slug: 'subwords-and-vocabulary-trade-offs', initial: DEFAULT_IV38, derive: deriveIV38, exercises: exercisesIV38, controls: iv38Controls, bound: 32, texts: ['text'] },
  { id: 'IV-39', slug: 'byte-pair-encoding-a-full-merge-trace', initial: DEFAULT_IV39, derive: deriveIV39, exercises: exercisesIV39, controls: iv39Controls, bound: 24, texts: ['corpus', 'text'] },
];
for (const chapter of earlier) {
  test(`${chapter.id} shared renderer keeps defaults, actual bounds, integer choices/guidance/copy and lifecycle — UNRUN`, async ({ page }) => {
    const lab = await openLab(page, chapter.id, chapter.slug), result = defined(chapter.derive({ ...chapter.initial }));
    expect(await state(lab)).toEqual(chapter.initial); expect(Object.keys(await state(lab))).toEqual(Object.keys(chapter.initial));
    expect(await lab.locator('textarea').evaluateAll(fields => fields.map(field => field.getAttribute('name')))).toEqual(chapter.texts);
    for (const key of chapter.texts) {
      const label = key === 'corpus' ? 'Training corpus' : 'Input text';
      await expect(control(lab, key)).toHaveAttribute('id', `${chapter.id}-${key}`);
      await expect(control(lab, key)).toHaveAccessibleName(`${label} (exact Unicode; at most ${chapter.bound} UTF-8 bytes)`);
      await expect(lab.locator(`[id="${chapter.id}-${key}-help"]`)).toHaveText('Empty text is valid. Your text is preserved; longer input is reported instead of cut off. UTF-16 storage units, Unicode scalars and UTF-8 bytes count different things. The escaped input below reveals spaces and line breaks; byte tables retain every byte.');
    }
    await expect(lab.locator(':scope > p').first()).toHaveText(`Type text to recompute the complete encoding and its actual reverse decoding. Spaces, combining marks, control characters and a leading BOM are data. Nothing is trimmed or normalized. This tiny lab accepts at most ${chapter.bound} UTF-8 bytes per text field and reports longer input explicitly.`);
    await expect(lab.locator('.control-group, input[type="number"]')).toHaveCount(0);
    expect(await lab.locator('.lab-controls select').evaluateAll(fields => fields.map(field => field.getAttribute('name')))).toEqual(chapter.controls.map(field => field.key));
    for (const field of chapter.controls) {
      await expect(control(lab, field.key)).toHaveAccessibleName(field.label);
      await expect(control(lab, field.key)).toHaveAttribute('id', `${chapter.id}-${field.key}`);
      await expect(control(lab, field.key).locator('option')).toHaveText(field.choices!.map(option => option.label));
      expect(await control(lab, field.key).locator('option').evaluateAll(options => options.map(option => (option as HTMLOptionElement).value))).toEqual(field.choices!.map(option => String(option.value)));
    }
    const details = await inspector(lab);
    await expect(details.locator(':scope > summary')).toHaveText('Inspect all exact integers, text metadata and tensor storage');
    await expect(details).toContainText('These values are exact int32 integers, with no display rounding.');
    await expect(details.locator('.tensor thead th:nth-child(2)')).toHaveText(result.tensors.map(() => 'Exact integer'));
    await projection(lab, result);
    await expect(questions(lab)).toHaveCount(5);
    await exercise(lab, chapter.exercises(result)[2], 2);
    await frame(lab, result.steps[1], 1); await clearedGrades(lab);
    await exercise(lab, chapter.exercises(result)[2], 2);
    await edit(lab, { text: 'a' }); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
    const changed = defined(chapter.derive({ ...chapter.initial, text: 'a' }));
    await projection(lab, changed); await exercise(lab, chapter.exercises(changed)[2], 2);
    await reset(lab, { ...chapter.initial }); await projection(lab, result);
    // Adversarial native select draft: old choices must retain integer-only validation.
    const first = chapter.controls[0];
    await control(lab, first.key).evaluate(select => {
      const option = new Option('invalid fractional draft', '0.5'); select.appendChild(option);
      (select as HTMLSelectElement).value = '0.5'; select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await unavailable(lab, `${first.label}: choose an integer from ${first.min} to ${first.max}.`);
    await reset(lab, { ...chapter.initial });
    // Exact accepted byte boundary and uncropped raw oversize draft.
    await edit(lab, { text: 'a'.repeat(chapter.bound) }); await projection(lab, chapter.derive({ ...chapter.initial, text: 'a'.repeat(chapter.bound) }));
    await edit(lab, { text: 'a'.repeat(chapter.bound + 1) }); await unavailable(lab, 'UNSUPPORTED_SIZE');
    await expect(control(lab, 'text')).toHaveValue('a'.repeat(chapter.bound + 1)); await reset(lab, { ...chapter.initial });
  });
  test(`${chapter.id} exact BOM/combining/control/whitespace preservation survives shared renderer — UNRUN`, async ({ page }) => {
    const lab = await openLab(page, chapter.id, chapter.slug);
    for (const sample of unicodeCases) {
      await edit(lab, { text: sample.text }); await expect(control(lab, 'text')).toHaveValue(sample.text);
      const result = await projection(lab, chapter.derive({ ...chapter.initial, text: sample.text }));
      expect(result.texts.input).toBe(sample.text); expect((await state(lab)).text).toBe(sample.text);
    }
  });
}
for (const chapter of earlier.slice(0, 2)) test(`${chapter.id} empty input remains valid with explicit EOS off/on — UNRUN`, async ({ page }) => {
  const lab = await openLab(page, chapter.id, chapter.slug);
  for (const eos of [0, 1]) {
    const next = { ...chapter.initial, text: '', eos }; await edit(lab, next);
    const result = await projection(lab, chapter.derive(next));
    expect(result.texts.input).toBe(''); await expect(questions(lab)).toHaveCount(5);
    for (const tensor of result.tensors.filter(tensor => /^(TokenIDs|CharacterIDs|ByteIDs|SubwordIDs)$/.test(tensor.id))) expect(tensor.values).toEqual([512]);
    const countKeys = chapter.id === 'IV-37' ? ['tokenCount'] : ['characterTokens', 'byteTokens', 'subwordTokens'];
    for (const key of countKeys) expect(result.outputs[key]).toBe(eos);
    await exercise(lab, chapter.exercises(result)[2], 2);
  }
  await reset(lab, { ...chapter.initial });
});

const slug43 = 'end-to-end-tiny-language-model-objective';
const initial43 = { ...DEFAULT_IV43 };
const tensor43 = (result: ReturnType<typeof defined>, id: string) => {
  const tensor = result.tensors.find(tensor => tensor.id === id); expect(tensor).toBeDefined(); return tensor!;
};
async function selected43(lab: import('@playwright/test').Locator, result: ReturnType<typeof defined>, ids: string[], steps: string[]) {
  const details = await inspector(lab);
  for (const id of ids) await expect(details.getByRole('heading', { name: id, exact: true }).locator('..').locator('tbody td')).toHaveText(tensor43(result, id).values.map(display));
  for (const id of steps) {
    const index = result.steps.findIndex(step => step.id === id); expect(index).toBeGreaterThanOrEqual(0);
    await frame(lab, result.steps[index], index);
  }
  for (const key of ['validCount', 'lossSum', 'meanNLL', 'perplexity']) await expect(lab.locator(`.numeric-summary output[data-output="${key}"]`)).toHaveText(display(result.outputs[key]));
}

test('IV43 default complete ordered outputs/text/tensor metadata/values and every saved frame/operand/speech — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-43', slug43), result = defined(deriveIV43(initial43));
  expect(Object.keys(initial43)).toHaveLength(27); expect(await state(lab)).toEqual(initial43);
  expect(Object.keys(await state(lab))).toEqual(Object.keys(initial43));
  expect(result.steps).toHaveLength(159); expect(result.tensors).toHaveLength(85);
  expect(result.outputs).toMatchObject({ validCount: 2, contextLength: 2, classCount: 3, byteBound: 6, tokenizer_byteBound: 24, tokenizer_vocabularyItems: 257 });
  expect(tensor43(result, 'SequenceIDs').values).toEqual([97, 98, 512]);
  expect(tensor43(result, 'InputIDs').values).toEqual([97, 98]); expect(tensor43(result, 'TargetIDs').values).toEqual([98, 512]);
  expect(tensor43(result, 'Attentionallowed')).toMatchObject({ dtype: 'bool', precision: 8, values: [true, false, true, true] });
  expect(tensor43(result, 'E').shape).toEqual([5, 2]); expect(tensor43(result, 'U').shape).toEqual([2, 5]);
  expect(tensor43(result, 'dU').shape).toEqual([2, 5]); expect(tensor43(result, 'db').shape).toEqual([5]);
  expect(Object.keys(result.steps.find(step => step.id === 'readout_gradient_0_0')!.outputs)).toEqual(['product0', 'running0', 'product1', 'running1', 'gradient']);
  await tinyProjection(lab, result, true);
  await projection(lab, result, true);
  await expect(tinyView(lab).locator('[data-tiny-selected-step]')).toHaveAttribute('data-tiny-selected-step', 'finish');
  const details = await inspector(lab);
  await expect(details.locator(':scope > summary')).toHaveText('Inspect all stored values, text metadata and tensor storage');
  await expect(details).toContainText('These are the stored values, shown without display rounding.');
  await expect(details.locator('.tensor thead th:nth-child(2)')).toHaveText(result.tensors.map(() => 'Stored value'));
});

test('IV43 edited nonidentity E/U/bias and unused EOS row reflect actual dependent records — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-43', slug43);
  const patch = { e00: .25, e01: -.5, e10: 1.25, e11: .75, u00: -.5, u01: .75, u10: .25, u11: -1, b2: .5 };
  await edit(lab, patch); const result = defined(deriveIV43({ ...initial43, ...patch }));
  await tinyProjection(lab, result);
  const ids = ['E', 'U', 'Bias', 'X', 'LN1', 'RotatedQHeads', 'Attentionprobabilities', 'R1', 'LN2', 'F', 'Y', 'Logits', 'P', 'NLL', 'dU', 'db'];
  await selected43(lab, result, ids, ['rope_Q_1', 'readout_1_2', 'loss_1', 'readout_gradient_1_2']);
  expect((await state(lab)).e00).toBe(.25);
  const eosPatch = { e20: -1.25, e21: 1.75 }; await edit(lab, eosPatch);
  const changed = defined(deriveIV43({ ...initial43, ...patch, ...eosPatch }));
  for (const id of ['Y', 'Logits', 'P', 'NLL', 'dLogits', 'dU', 'db']) expect(tensor43(changed, id).values).toEqual(tensor43(result, id).values);
  expect(tensor43(changed, 'E').values).not.toEqual(tensor43(result, 'E').values);
  await selected43(lab, changed, ['E', 'Y', 'Logits', 'NLL', 'dU'], ['setup', 'loss_1']);
});

test('IV43 actual merges1/2 transfers and six-byte compressed contexts retain real streams/classes/loss — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-43', slug43);
  for (const sample of [
    { text: 'ab', merges: 1, sequence: [256, 512], T: 1, V: 4, y: [.5, .5] },
    { text: 'abab', merges: 2, sequence: [257, 512], T: 1, V: 5, y: [1, 1] },
    { text: 'ababab', merges: 1, sequence: [256, 256, 256, 512], T: 3, V: 4 },
    { text: 'ababab', merges: 2, sequence: [257, 256, 512], T: 2, V: 5 },
  ]) {
    await edit(lab, { text: sample.text, merges: sample.merges });
    const result = defined(deriveIV43({ ...initial43, text: sample.text, merges: sample.merges }));
    expect(result.outputs).toMatchObject({ contextLength: sample.T, validCount: sample.T, classCount: sample.V, tokenizer_byteCount: sample.text.length });
    expect(result.steps.length).toBeLessThanOrEqual(287); expect(result.tensors).toHaveLength(sample.merges === 1 ? 96 : 104);
    expect(tensor43(result, 'SequenceIDs').values).toEqual(sample.sequence);
    expect(tensor43(result, 'InputIDs').values).toEqual(sample.sequence.slice(0, -1)); expect(tensor43(result, 'TargetIDs').values).toEqual(sample.sequence.slice(1));
    if (sample.y) expect(tensor43(result, 'Y').values).toEqual(sample.y);
    await tinyProjection(lab, result);
    await selected43(lab, result, ['SequenceIDs', 'InputIDs', 'TargetIDs', 'ClassIDs', 'Y', 'Logits', 'P', 'NLL', 'dU', 'db'], ['class_map', 'target_lookup_0', 'loss_0', 'reduction']);
  }
  await edit(lab, { merges: 0 }); await unavailable(lab, 'actual BPE sequence exceeds 3 observed input positions');
  await expect(control(lab, 'text')).toHaveValue('ababab');
  await edit(lab, { text: 'bbbbbb', merges: 2 }); await unavailable(lab, 'actual BPE sequence exceeds 3 observed input positions');
  await reset(lab, initial43);
});

test('IV43 alphabet/empty/UTF16/UTF8 boundary faults preserve raw text and hide all successes — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-43', slug43);
  for (const sample of [
    { text: '', reason: 'UNAVAILABLE: Empty text has no observed first token and no conditional target.' },
    ...['A', ' ab', 'ab ', 'a\nb', '\ufeffab', 'e\u0301', 'ééé'].map(text => ({ text, reason: 'UNAVAILABLE: This toy model supports only raw a and b letters' })),
    { text: 'aaaaaaa', reason: 'UNSUPPORTED_SIZE: text: more than 6 UTF-16 units' },
    { text: '🦊🦊', reason: 'UNSUPPORTED_SIZE: text: the actual UTF-8 encoding exceeds 6 bytes.' },
  ]) {
    await questions(lab).first().getByRole('radio').nth(1).check();
    await edit(lab, { text: sample.text }); await unavailable(lab, sample.reason);
    await expect(control(lab, 'text')).toHaveValue(sample.text); await expect(control(lab, 'text')).not.toHaveAttribute('maxlength', /.+/);
    await reset(lab, initial43); await clearedGrades(lab);
  }
  for (const unit of [0xd800, 0xdc00]) {
    await control(lab, 'text').evaluate((field, code) => {
      (field as HTMLTextAreaElement).value = String.fromCharCode(code); field.dispatchEvent(new Event('input', { bubbles: true }));
    }, unit);
    await unavailable(lab, unit === 0xd800 ? 'Unpaired high surrogate at UTF-16 offset 0.' : 'Unpaired low surrogate at UTF-16 offset 0.');
    expect(await control(lab, 'text').evaluate(field => (field as HTMLTextAreaElement).value.charCodeAt(0))).toBe(unit);
    await reset(lab, initial43);
  }
});

const exerciseIDs43 = ['causal-target-separation', 'full-model-compact-shapes', 'live-factored-objective', 'unused-eos-embedding', 'tokenizer-transfer-limit'];
test('IV43 all five actual prompts/options/answers/corrections and live T1/T2/T3,V3/V4/V5 branches; edits/seek/reset clear grades — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-43', slug43), result = defined(deriveIV43(initial43)), actual = exercisesIV43(result);
  expect(actual.map(question => question.id)).toEqual(exerciseIDs43); expect(actual.map(question => question.answer)).toEqual([1, 2, 1, 0, 2]);
  await expect(questions(lab)).toHaveCount(5);
  for (const [index, question] of actual.entries()) await exercise(lab, question, index);
  await frame(lab, result.steps[1], 1); await clearedGrades(lab);
  for (const patch of [{ text: 'a', merges: 0 }, { text: 'ab', merges: 1 }, { text: 'abab', merges: 2 }, { text: 'ababab', merges: 1 }, { text: 'ababab', merges: 2 }]) {
    await edit(lab, patch); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
    const live = defined(deriveIV43({ ...initial43, ...patch })), source = exercisesIV43(live), loss = live.steps.find(step => step.id === 'loss_0')!;
    expect(source.map(question => question.answer)).toEqual([1, 2, 1, 0, 2]);
    expect(source[1].prompt).toContain(`T=${live.outputs.contextLength} observed positions and V=${live.outputs.classCount}`);
    expect(source[2].prompt).toContain(`gap=${loss.outputs.gap}, logS=${loss.inputs.logS}, nll=${loss.outputs.nll}`);
    expect(source[2].prompt.startsWith('This record has one target.')).toBe(live.outputs.contextLength === 1);
    if (patch.text === 'a') expect(source[2].explanation).toContain('first encoded piece is given');
    await exercise(lab, source[1], 1); await exercise(lab, source[2], 2);
    // View-only selectors preserve both the answers and original question operands.
    await tinyView(lab).getByRole('combobox', { name: 'Observed position / attention query to inspect', exact: true }).selectOption(String(live.outputs.contextLength - 1));
    await tinyView(lab).getByRole('combobox', { name: 'Attention key position to inspect', exact: true }).selectOption(String(live.outputs.contextLength - 1));
    await tinyView(lab).getByRole('combobox', { name: 'Active compact readout class to inspect', exact: true }).selectOption(String(live.outputs.classCount - 1));
    await expect(questions(lab).getByRole('status')).toHaveCount(2);
    await expect(questions(lab).nth(2).locator('legend')).toHaveText(`3. ${source[2].prompt}`);
    await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await clearedGrades(lab);
    await exercise(lab, source[2], 2);
  }
  // Shrink T3/V4 to T1/V3; selectors clamp, without requiring a remount/reset.
  await edit(lab, { text: 'ababab', merges: 1 });
  await tinyView(lab).getByRole('combobox', { name: 'Observed position / attention query to inspect', exact: true }).selectOption('2');
  await tinyView(lab).getByRole('combobox', { name: 'Attention key position to inspect', exact: true }).selectOption('2');
  await tinyView(lab).getByRole('combobox', { name: 'Active compact readout class to inspect', exact: true }).selectOption('3');
  await edit(lab, { text: 'a', merges: 0 });
  await expect(tinyView(lab).getByRole('combobox', { name: 'Observed position / attention query to inspect', exact: true })).toHaveValue('0');
  await expect(tinyView(lab).getByRole('combobox', { name: 'Attention key position to inspect', exact: true })).toHaveValue('0');
  await expect(tinyView(lab).getByRole('combobox', { name: 'Active compact readout class to inspect', exact: true })).toHaveValue('2');
  await reset(lab, initial43);
  for (const [index, question] of actual.entries()) await exercise(lab, question, index);
  await reset(lab, initial43); await clearedGrades(lab);
});

test('IV43 every numeric group validates while closed, including unused EOS/inactive E/U/bias; raw drafts and recovery — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-43', slug43);
  await expect(lab.locator('.control-group')).toHaveCount(3);
  for (const group of await lab.locator('.control-group').all()) expect(await group.getAttribute('open')).toBeNull();
  for (const sample of [{ key: 'e40', raw: '3' }, { key: 'u04', raw: '-3' }, { key: 'b4', raw: '5' }, { key: 'e20', raw: '' }, { key: 'u14', raw: '1e309' }]) {
    const specification = tinyControls.find(field => field.key === sample.key)!;
    await questions(lab).first().getByRole('radio').nth(1).check();
    await edit(lab, { [sample.key]: sample.raw });
    const field = control(lab, sample.key), group = field.locator('xpath=ancestor::details[contains(@class,"control-group")]');
    await group.locator(':scope > summary').focus(); await group.locator(':scope > summary').press('Enter');
    expect(await group.getAttribute('open')).toBeNull();
    await unavailable(lab, `${specification.label}: enter a finite number from ${specification.min} to ${specification.max}.`);
    await expect(tinyView(lab)).toHaveCount(0);
    // Invalid numeric draft takes precedence over empty-text semantics, even closed.
    await control(lab, 'text').fill('');
    await unavailable(lab, `${specification.label}: enter a finite number from ${specification.min} to ${specification.max}.`);
    expect(await group.getAttribute('open')).toBeNull();
    if (sample.raw !== '1e309') await expect(field).toHaveValue(sample.raw);
    // Native number inputs may sanitize an overflowing lexical draft to empty.
    await edit(lab, { [sample.key]: initial43[sample.key as keyof typeof initial43] });
    await unavailable(lab, 'Empty text has no observed first token');
    await reset(lab, initial43); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
  }
  await control(lab, 'merges').evaluate(select => {
    select.appendChild(new Option('unsupported merge draft', '0.5'));
    (select as HTMLSelectElement).value = '0.5'; select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await unavailable(lab, 'Learned BPE merges from fixed corpus abab: choose an integer from 0 to 2.');
  await reset(lab, initial43);
});

test('IV43 actual labels, keyboard editing/disclosures/focus/trace, dense-table scroll and both theme labels — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-43', slug43);
  await expect(control(lab, 'text')).toHaveAccessibleName('Input text (exact Unicode; at most 6 UTF-8 bytes)');
  await expect(lab.locator('#IV-43-text-help')).toHaveText('Use only raw a/b letters, at most six UTF-8 bytes. Empty text is UNAVAILABLE because there is no observed first piece. Actual BPE input context must contain one to three positions; merges can compress some strings. Nothing is trimmed, normalized or cropped. This hand-set network is untrained.');
  await expect(lab.locator(':scope > p').first()).toContainText('hand-set, untrained parameters');
  await expect(lab.locator(':scope > p').first()).toContainText('empty text has no conditional target');
  await expect(lab.locator('.control-group > summary')).toHaveText(['Full embedding E [5,2]', 'Full readout U [2,5]', 'Full readout biases [5]']);
  for (const group of await lab.locator('.control-group').all()) await open(group);
  for (const field of tinyControls) {
    await expect(control(lab, field.key)).toHaveAccessibleName(field.label);
    await expect(control(lab, field.key)).toHaveAttribute('id', `IV-43-${field.key}`);
    if (field.choices) await expect(control(lab, field.key).locator('option')).toHaveText(field.choices.map(option => option.label));
    else {
      await expect(control(lab, field.key)).toHaveAttribute('type', 'number'); await expect(control(lab, field.key)).toHaveAttribute('step', 'any');
      await expect(control(lab, field.key)).toHaveAttribute('min', String(field.min)); await expect(control(lab, field.key)).toHaveAttribute('max', String(field.max));
    }
  }
  for (const group of await lab.locator('.control-group').all()) await group.locator(':scope > summary').press('Enter');
  const embedding = lab.locator('.control-group').first(), summary = embedding.locator(':scope > summary');
  await summary.focus(); await summary.press('Enter'); await expect(embedding).toHaveAttribute('open', '');
  await summary.press('Tab'); await expect(control(lab, 'e00')).toBeFocused();
  await control(lab, 'e00').press('ControlOrMeta+A'); await control(lab, 'e00').pressSequentially('-0.25');
  await expect(control(lab, 'e00')).toHaveValue('-0.25'); await expect(control(lab, 'e00')).toBeFocused();
  expect((await state(lab)).e00).toBe(-.25); await expect(picker(lab)).toHaveValue('0');
  await control(lab, 'e00').focus(); await control(lab, 'e00').press('Tab'); await expect(control(lab, 'e01')).toBeFocused();
  await summary.focus(); await summary.press('Enter'); expect(await embedding.getAttribute('open')).toBeNull(); await expect(summary).toBeFocused();
  // step=any: use typed fractional input; no assumed native spinner increment.
  await reset(lab, initial43);
  await control(lab, 'merges').focus(); await control(lab, 'merges').press('ArrowDown'); await control(lab, 'merges').press('Enter');
  await expect(control(lab, 'merges')).toHaveValue('1'); await expect(picker(lab)).toHaveValue('0');
  await picker(lab).focus(); await picker(lab).press('ArrowDown'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('1');
  await lab.getByRole('button', { name: 'Previous step', exact: true }).focus(); await lab.getByRole('button', { name: 'Previous step', exact: true }).press('Enter'); await expect(picker(lab)).toHaveValue('0');
  const result = defined(deriveIV43({ ...initial43, merges: 1 })); await tinyProjection(lab, result);
  // Mark only operations present in the current inspection. Setup has no saved row.
  await frame(lab, result.steps[0], 0); await expect(tinyView(lab).locator('[data-step][aria-current="true"]')).toHaveCount(0);
  const target = result.steps.findIndex(step => step.id === 'readout_0_3');
  await frame(lab, result.steps[target], target);
  await expect(tinyView(lab).locator('[data-step][aria-current="true"]')).toHaveCount(1);
  await expect(tinyView(lab).locator('[data-step][aria-current="true"]')).toHaveAttribute('data-step', 'readout_0_3');
  const scrollRegions = tinyView(lab).locator('.table-scroll');
  for (const region of await scrollRegions.all()) {
    await expect(region).toHaveAttribute('role', 'region'); await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region).toHaveAttribute('aria-label', /^IV-43 .+/); await expect(region.locator('caption')).toContainText('saved values without display rounding');
    await expect(region.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
    if (await region.evaluate(element => element.scrollWidth > element.clientWidth)) {
      await region.evaluate(element => { element.scrollLeft = 0; }); await region.focus(); await expect(region).toBeFocused();
      await region.press('ArrowRight'); await expect.poll(() => region.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }
  }
  const originalTheme = await page.evaluate(() => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const toggle = page.locator('#theme-toggle'); await expect(toggle).toHaveAccessibleName('Switch color theme');
  await toggle.focus(); await toggle.press('Enter');
  const otherTheme = originalTheme === 'dark' ? 'light' : 'dark';
  await expect(page.locator('html')).toHaveAttribute('data-theme', otherTheme); await expect(toggle).toHaveAccessibleName(`Switch to ${originalTheme} theme`);
  await toggle.press('Enter'); await expect(page.locator('html')).toHaveAttribute('data-theme', originalTheme); await expect(toggle).toHaveAccessibleName(`Switch to ${otherTheme} theme`);
  await expect(toggle).toBeFocused();
});
