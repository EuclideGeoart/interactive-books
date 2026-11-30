import { test, expect, type Locator } from '@playwright/test';
import { deriveIV37 } from '../../../src/parts/p09/model/iv37';
import { choice, clearedGrades, defined, edit, exercises, frame, invalidChoices, keyboardAndSources, lifecycle, openLab, picker, projection, questions, records, reset, state, stream, tensorValues, textControl, unicodeCases, unavailable } from './a_support';

const initial = { text: 'Aé🦊', eos: 0 };
const slug = 'from-unicode-text-to-token-ids';
const ids = ['scalar-versus-grapheme', 'utf8-e-233', 'live-byte-id', 'explicit-eos', 'normalization-counterexample'];
const prompts = [
  'What does this lab mean by a Unicode scalar?',
  'Scalar é is 233=3×64+41. Which actual UTF-8 bytes encode it?',
  'Saved byte_token_0 has byte=65. Which ID and mechanism apply to this current first source byte?',
  'Keep a valid text input fixed and switch EOS from off to on. What changes?',
  'Compare precomposed é with e followed by a combining acute accent. What does exact preservation require?',
];
const reasons = [/excluding 0xD800..0xDFFF/, /192\|3=195.*128\|41=169/, /saved lookup is id=byte=65/, /exactly once at the tail/, /U\+0065 followed by U\+0301/];
const numbered = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}_${i}`);
test.setTimeout(300_000);

async function live(lab: Locator, byte: number) {
  const question = questions(lab).nth(2);
  await expect(question.locator('legend')).toHaveText(`3. Saved byte_token_0 has byte=${byte}. Which ID and mechanism apply to this current first source byte?`);
  await expect(question.locator('label')).toHaveText([
    `${byte}: treat its numeric size as semantic similarity`,
    `${byte}: look up the declared byte vocabulary, where ID equals the byte value`,
    '512: replace every first byte with EOS automatically',
  ]);
  await question.getByRole('radio').nth(0).check(); await expect(question.getByRole('status')).toContainText('Try again.');
  await expect(question.getByRole('status')).toContainText(`saved lookup is id=byte=${byte}`);
  await question.getByRole('radio').nth(1).check(); await expect(question.getByRole('status')).toContainText('Correct.');
}

test('IV37 default complete record, every saved operation/trace/tensor/text and literal UTF-8 intermediates — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-37', slug), result = defined(deriveIV37(initial));
  expect(await state(lab)).toEqual(initial); expect(Object.keys(await state(lab))).toEqual(['text', 'eos']);
  expect(Object.keys(result.outputs).slice(0, 6)).toEqual(['utf16Units', 'scalarCount', 'byteCount', 'tokenCount', 'eos', 'EOS']);
  expect(result.outputs).toMatchObject({ utf16Units: 4, scalarCount: 3, byteCount: 7, tokenCount: 7, eos: 0, EOS: 512 });
  expect(result.steps.map(step => step.id)).toEqual(['setup', ...numbered('source_scalar', 3), ...numbered('byte_token', 7), ...numbered('byte_expand', 7), ...numbered('byte_decode', 3), 'roundtrip']);
  expect(result.steps).toHaveLength(22);
  expect(result.tensors.map(tensor => [tensor.id, tensor.axes])).toEqual([
    ['CodePoints', ['Scalars']], ['UTF16Offsets', ['Scalars']], ['Bytes', ['Bytes']], ['TokenIDs', ['Tokens']], ['DecodedBytes', ['Bytes']],
  ]);
  expect(Object.keys(result.texts)).toEqual(['input', 'decoded', 'byteLabels', 'byteExpansions']);
  await projection(lab, result);
  expect(await tensorValues(lab, 'CodePoints')).toEqual([65, 233, 129418]); expect(await tensorValues(lab, 'UTF16Offsets')).toEqual([0, 1, 2]);
  for (const tensor of ['Bytes', 'TokenIDs', 'DecodedBytes']) expect(await tensorValues(lab, tensor)).toEqual([65, 195, 169, 240, 159, 166, 138]);
  const sourceE = result.steps.find(step => step.id === 'source_scalar_1')!;
  expect(sourceE.inputs).toEqual({ scalarIndex: 1, utf16Offset: 1, utf16Width: 1, codePoint: 233, unit0: 233 });
  expect(sourceE.outputs).toEqual({ byteOffset: 1, byteWidth: 2, payload0: 3, payload1: 41, byte0: 195, byte1: 169 });
  const sourceFox = result.steps.find(step => step.id === 'source_scalar_2')!;
  expect(sourceFox.inputs).toEqual({ scalarIndex: 2, utf16Offset: 2, utf16Width: 2, codePoint: 129418, unit0: 55358, unit1: 56714 });
  expect(sourceFox.outputs).toEqual({ byteOffset: 3, byteWidth: 4, payload0: 0, payload1: 31, payload2: 38, payload3: 10, byte0: 240, byte1: 159, byte2: 166, byte3: 138 });
  expect(result.steps.find(step => step.id === 'byte_decode_1')!.outputs).toEqual({ payload0: 3, accumulator0: 3, payload1: 41, accumulator1: 233, codePoint: 233, utf16Width: 1, unit0: 233 });
  expect(result.steps.find(step => step.id === 'byte_decode_2')!.outputs).toEqual({ payload0: 0, accumulator0: 0, payload1: 31, accumulator1: 31, payload2: 38, accumulator2: 2022, payload3: 10, accumulator3: 129418, codePoint: 129418, utf16Width: 2, unit0: 55358, unit1: 56714 });
  expect(result.texts.byteLabels).toEqual(['byte 65', 'byte 195', 'byte 169', 'byte 240', 'byte 159', 'byte 166', 'byte 138']);
  expect(result.texts.byteExpansions).toEqual(['[65]', '[195]', '[169]', '[240]', '[159]', '[166]', '[138]']);
  await expect(picker(lab)).toHaveValue('21'); expect(await frame(lab, 'outputs')).toEqual({ tokenCount: 7, equal: 1 });
});

test('IV37 all five exact prompts, both wrong options and correct corrective answers, live edits and reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-37', slug);
  await exercises(lab, ids, prompts, reasons);
  for (const [text, firstByte] of [['猫', 231], ['\u0000', 0], ['é', 195]] as const) {
    await edit(lab, { text }); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
    await projection(lab, deriveIV37({ text, eos: 0 }), false); await live(lab, firstByte);
    await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await clearedGrades(lab); await live(lab, firstByte);
  }
  await reset(lab, initial); await live(lab, 65); await exercises(lab, ids, prompts, reasons);
});

for (const sample of unicodeCases) test(`IV37 exact ${sample.name} roundtrip and literal bytes, with and without explicit EOS — UNRUN`, async ({ page }) => {
  const lab = await openLab(page, 'IV-37', slug);
  for (const eos of [0, 1]) {
    const next = { text: sample.text, eos }; await edit(lab, next);
    await expect(textControl(lab)).toHaveValue(sample.text); expect(await state(lab)).toEqual(next);
    const result = await projection(lab, deriveIV37(next), false);
    expect(result.outputs).toMatchObject({ utf16Units: sample.units, scalarCount: sample.points.length, byteCount: sample.bytes.length, tokenCount: sample.bytes.length + eos });
    expect(await tensorValues(lab, 'CodePoints')).toEqual(sample.points); expect(await tensorValues(lab, 'Bytes')).toEqual(sample.bytes);
    expect(await tensorValues(lab, 'DecodedBytes')).toEqual(sample.bytes);
    expect(await tensorValues(lab, 'TokenIDs')).toEqual(eos ? [...sample.bytes, 512] : sample.bytes);
    expect(result.texts.input).toBe(sample.text); expect(result.texts.decoded).toBe(sample.text);
    expect(result.steps.filter(step => step.id === 'byte_eos').length).toBe(eos);
    expect(result.steps.filter(step => step.id === 'byte_strip_eos').length).toBe(eos);
    if (eos) {
      await expect(stream(lab, 'byte').locator('tbody tr').last().locator('th,td')).toHaveText([String(sample.bytes.length), '512', 'EOS (explicit control)', '[]']);
      expect(result.steps.findIndex(step => step.id === 'byte_eos')).toBeLessThan(result.steps.findIndex(step => step.id === 'byte_expand_0'));
      expect(result.steps.findIndex(step => step.id === 'byte_strip_eos')).toBeLessThan(result.steps.findIndex(step => step.id === 'byte_decode_0'));
    }
  }
});

for (const eos of [0, 1]) test(`IV37 empty EOS=${eos}: exact absence, no padding and five meaningful live questions — UNRUN`, async ({ page }) => {
  const lab = await openLab(page, 'IV-37', slug), next = { text: '', eos };
  await edit(lab, next); const result = await projection(lab, deriveIV37(next));
  expect(result.outputs).toMatchObject({ utf16Units: 0, scalarCount: 0, byteCount: 0, tokenCount: eos });
  expect(result.steps.map(step => step.id)).toEqual(eos ? ['setup', 'byte_eos', 'byte_strip_eos', 'roundtrip'] : ['setup', 'roundtrip']);
  expect(result.tensors.map(tensor => [tensor.id, tensor.values])).toEqual(eos ? [['TokenIDs', [512]]] : []);
  expect(result.texts).toEqual({ input: '', decoded: '', byteLabels: eos ? ['EOS (explicit control)'] : [], byteExpansions: eos ? ['[]'] : [] });
  const emptyPrompt = `Current input has byteCount=0 and tokenCount=${eos}. What happened to the first source-byte token?`;
  await exercises(lab, ids, prompts.map((prompt, i) => i === 2 ? emptyPrompt : prompt), reasons.map((reason, i) => i === 2 ? /no byte_token_0 record/ : reason));
  await expect(questions(lab).nth(2).locator('label').nth(1)).toHaveText(`No source-byte token: byteCount is 0; the ${eos} total token(s) come only from the explicit EOS setting`);
  await edit(lab, { text: 'A' }); await clearedGrades(lab); await live(lab, 65);
  await reset(lab, initial); await expect(questions(lab).nth(2).locator('legend')).toHaveText(`3. ${prompts[2]}`);
});

test('IV37 exact 32-byte boundary, oversize hides old views/grades, invalid UTF-16 and recovery — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-37', slug);
  for (const [text, oversize, reason] of [['a'.repeat(32), 'a'.repeat(33), 'More than 32 UTF-16 units'], ['🦊'.repeat(8), '🦊'.repeat(8) + 'a', 'The actual UTF-8 encoding exceeds 32 bytes']] as const) {
    await edit(lab, { text, eos: 1 }); const result = await projection(lab, deriveIV37({ text, eos: 1 }), false);
    expect(result.outputs.byteCount).toBe(32); expect(result.outputs.tokenCount).toBe(33);
    await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await questions(lab).first().getByRole('radio').nth(0).check();
    await edit(lab, { text: oversize }); await unavailable(lab, `UNSUPPORTED_SIZE: ${reason}`); await expect(textControl(lab)).toHaveValue(oversize);
    expect(await textControl(lab).getAttribute('maxlength')).toBeNull();
    await edit(lab, { text }); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab); await expect(textControl(lab)).toHaveAttribute('aria-invalid', 'false');
    expect((await records(lab)).byteCount).toBe(32);
  }
  for (const code of [0xd800, 0xdc00]) {
    await textControl(lab).evaluate((element, unit) => {
      (element as HTMLTextAreaElement).value = String.fromCharCode(unit); element.dispatchEvent(new Event('input', { bubbles: true }));
    }, code);
    await unavailable(lab, code === 0xd800 ? 'Unpaired high surrogate' : 'Unpaired low surrogate');
    await edit(lab, { text: 'A' }); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
  }
  await reset(lab, initial); await projection(lab, deriveIV37(initial), false);
});

test('IV37 edits/seek/reset clear cursor and grades; native EOS drafts reject unsupported values — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-37', slug);
  await lifecycle(lab, initial, deriveIV37); await invalidChoices(lab, initial);
  await choice(lab, 'eos').selectOption('1'); await expect(picker(lab)).toHaveValue('0');
  expect((await records(lab)).tokenCount).toBe(8); await reset(lab, initial);
});

test('IV37 labelled native keyboard controls, trace navigation, accessible scroll tables and complete maintained Python source — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-37', slug); await keyboardAndSources(page, lab, 37);
});
