import { test, expect, type Locator } from '@playwright/test';
import { deriveIV38 } from '../../../src/parts/p09/model/iv38';
import { clearedGrades, defined, edit, exercises, grid, inspector, invalidChoices, keyboardAndSources, lifecycle, openLab, picker, projection, questions, records, reset, state, stream, tensorValues, textControl, unicodeCases, unavailable } from './a_support';

const initial = { text: 'lower low', vocabLimit: 8, eos: 0 };
const slug = 'subwords-and-vocabulary-trade-offs';
const ids = ['three-streams', 'longest-reset', 'live-subword-choice', 'vocabulary-prefix', 'unicode-fallback'];
const prompts = [
  'What is compared by the three streams in this lab?',
  'For lower low, all eight subwords active and EOS off, which greedy ID sequence is produced?',
  'Saved subword_decision_0 starts at byteOffset=0 with candidateMatches=2. Which current choice and mechanism are correct?',
  'Keep lower low fixed with EOS off. Set vocabLimit from 8 to 1. What happens?',
  'With the fixed ASCII dictionary and EOS off, how is 猫 represented by the three schemes?',
];
const reasons = [/Every stream is computed and decoded/, /space byte 32 matches no dictionary entry/, /chosen actual ID is 385; byteWidth=5/, /only ID384 low is active/, /payloads \[7,12,43\]/];
const numbered = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}_${i}`);
const vocabulary = [
  [384, 'low', [108, 111, 119]], [385, 'lower', [108, 111, 119, 101, 114]],
  [386, 'lowest', [108, 111, 119, 101, 115, 116]], [387, 'er', [101, 114]],
  [388, 'est', [101, 115, 116]], [389, 'ing', [105, 110, 103]], [390, 'a', [97]], [391, 'ab', [97, 98]],
] as const;
test.setTimeout(300_000);

async function live(lab: Locator, matches: number, id: number, width: number) {
  const question = questions(lab).nth(2);
  await expect(question.locator('legend')).toHaveText(`3. Saved subword_decision_0 starts at byteOffset=0 with candidateMatches=${matches}. Which current choice and mechanism are correct?`);
  await expect(question.locator('label')).toHaveText([
    `${id}: treat the chosen ID as the number of source characters to skip`,
    `${id}, width ${width}: use the longest active matching expansion (lower ID on equal length), or one-byte fallback if none matches`,
    '512, width 0: infer EOS from any unmatched source byte',
  ]);
  await question.getByRole('radio').nth(0).check(); await expect(question.getByRole('status')).toContainText('Try again.');
  await expect(question.getByRole('status')).toContainText(`chosen actual ID is ${id}; byteWidth=${width}`);
  await question.getByRole('radio').nth(1).check(); await expect(question.getByRole('status')).toContainText('Correct.');
}

test('IV38 full default model/DOM projection, all 71 saved steps, three independent reconstructions and exact vocabulary — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug), result = defined(deriveIV38(initial));
  expect(await state(lab)).toEqual(initial); expect(Object.keys(await state(lab))).toEqual(['text', 'vocabLimit', 'eos']);
  expect(Object.keys(result.outputs).slice(0, 12)).toEqual(['byteCount', 'characterTokens', 'byteTokens', 'subwordTokens', 'scalarCount', 'utf16Units', 'activeSubwordEntries', 'characterVocabularyItems', 'byteVocabularyItems', 'subwordVocabularyItems', 'eos', 'EOS']);
  expect(result.outputs).toMatchObject({ byteCount: 9, characterTokens: 9, byteTokens: 9, subwordTokens: 3, scalarCount: 9, utf16Units: 9, activeSubwordEntries: 8, characterVocabularyItems: 1112065, byteVocabularyItems: 257, subwordVocabularyItems: 265, eos: 0, EOS: 512 });
  expect(result.steps.map(step => step.id)).toEqual([
    'setup', ...numbered('source_scalar', 9), ...numbered('char_token', 9), ...numbered('byte_token', 9), ...numbered('subword_decision', 3),
    ...numbered('char_inverse', 9), ...numbered('byte_expand', 9), ...numbered('byte_decode', 9), ...numbered('subword_expand', 3), ...numbered('subword_decode', 9), 'roundtrip',
  ]);
  expect(result.steps).toHaveLength(71);
  expect(result.tensors.map(tensor => tensor.id)).toEqual(['CodePoints', 'Bytes', 'CharacterIDs', 'ByteIDs', 'SubwordIDs', ...vocabulary.map(([id]) => `Vocab${id}Bytes`)]);
  expect(result.tensors.map(tensor => tensor.axes[0])).toEqual(['Scalars', 'Bytes', 'CharacterTokens', 'ByteTokens', 'SubwordTokens', ...vocabulary.map(() => 'PieceBytes')]);
  expect(Object.keys(result.texts)).toEqual(['input', 'characterDecoded', 'byteDecoded', 'subwordDecoded', 'characterLabels', 'characterExpansions', 'byteLabels', 'byteExpansions', 'subwordLabels', 'subwordExpansions', 'vocabularyLabels']);
  await projection(lab, result);
  expect(await tensorValues(lab, 'CodePoints')).toEqual([108, 111, 119, 101, 114, 32, 108, 111, 119]);
  for (const tensor of ['Bytes', 'ByteIDs']) expect(await tensorValues(lab, tensor)).toEqual([108, 111, 119, 101, 114, 32, 108, 111, 119]);
  expect(await tensorValues(lab, 'CharacterIDs')).toEqual([1132, 1135, 1143, 1125, 1138, 1056, 1132, 1135, 1143]);
  expect(await tensorValues(lab, 'SubwordIDs')).toEqual([385, 32, 384]);
  for (const [id, label, bytes] of vocabulary) {
    expect(await tensorValues(lab, `Vocab${id}Bytes`)).toEqual(bytes);
    expect(result.texts.vocabularyLabels).toContain(JSON.stringify(label));
  }
  const decisions = result.steps.filter(step => step.id.startsWith('subword_decision_'));
  expect(decisions.map(step => step.inputs)).toEqual([
    { byteOffset: 0, remaining: 9, candidateMatches: 2, candidate0ID: 384, candidate0Width: 3, candidate1ID: 385, candidate1Width: 5 },
    { byteOffset: 5, remaining: 4, candidateMatches: 0 },
    { byteOffset: 6, remaining: 3, candidateMatches: 1, candidate0ID: 384, candidate0Width: 3 },
  ]);
  expect(decisions.map(step => step.outputs)).toEqual([{ id: 385, byteWidth: 5, nextByteOffset: 5 }, { id: 32, byteWidth: 1, nextByteOffset: 6 }, { id: 384, byteWidth: 3, nextByteOffset: 9 }]);
  expect(result.texts.subwordLabels).toEqual(['"lower"', 'byte 32', '"low"']);
  expect(result.texts.subwordExpansions).toEqual(['[108,111,119,101,114]', '[32]', '[108,111,119]']);
  expect(result.steps.at(-1)!.outputs).toEqual({ characterTokens: 9, byteTokens: 9, subwordTokens: 3, characterEqual: 1, byteEqual: 1, subwordEqual: 1 });
});

test('IV38 all five exact prompts and every wrong/correct corrective answer follow live edits and reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug);
  await exercises(lab, ids, prompts, reasons);
  for (const [text, vocabLimit, matches, id, width] of [['猫', 8, 0, 231, 1], ['a', 7, 1, 390, 1], ['ab', 8, 2, 391, 2], ['\u0000', 0, 0, 0, 1]] as const) {
    await edit(lab, { text, vocabLimit }); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
    await projection(lab, deriveIV38({ text, vocabLimit, eos: 0 }), false); await live(lab, matches, id, width);
    await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await clearedGrades(lab); await live(lab, matches, id, width);
  }
  await reset(lab, initial); await exercises(lab, ids, prompts, reasons);
});

test('IV38 every active prefix 0..8 has exactly its dictionary tensors, counts and literal lower low stream — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug);
  const streams = [[108, 111, 119, 101, 114, 32, 108, 111, 119], [384, 101, 114, 32, 384], [385, 32, 384], [385, 32, 384], [385, 32, 384], [385, 32, 384], [385, 32, 384], [385, 32, 384], [385, 32, 384]];
  for (let vocabLimit = 0; vocabLimit <= 8; vocabLimit++) {
    const next = { ...initial, vocabLimit }; await edit(lab, { vocabLimit });
    const result = await projection(lab, deriveIV38(next), false);
    expect(await tensorValues(lab, 'SubwordIDs')).toEqual(streams[vocabLimit]);
    expect(result.outputs).toMatchObject({ characterTokens: 9, byteTokens: 9, subwordTokens: streams[vocabLimit].length, activeSubwordEntries: vocabLimit, subwordVocabularyItems: 257 + vocabLimit });
    expect(result.tensors.filter(tensor => tensor.id.startsWith('Vocab')).map(tensor => tensor.id)).toEqual(vocabulary.slice(0, vocabLimit).map(([id]) => `Vocab${id}Bytes`));
    expect(result.texts.vocabularyLabels).toEqual(vocabulary.slice(0, vocabLimit).map(([, label]) => JSON.stringify(label)));
    if (vocabLimit) await expect(grid(lab, 'Active fixed subword dictionary').locator('tbody tr')).toHaveCount(vocabLimit);
    else await expect(lab.getByRole('region', { name: 'Active fixed subword dictionary', exact: true })).toHaveCount(0);
  }
});

const activationCases = [
  { text: 'low', limit: 1, inactive: [108, 111, 119], active: [384] },
  { text: 'lower', limit: 2, inactive: [384, 101, 114], active: [385] },
  { text: 'lowest', limit: 3, inactive: [384, 101, 115, 116], active: [386] },
  { text: 'er', limit: 4, inactive: [101, 114], active: [387] },
  { text: 'est', limit: 5, inactive: [101, 115, 116], active: [388] },
  { text: 'ing', limit: 6, inactive: [105, 110, 103], active: [389] },
  { text: 'a', limit: 7, inactive: [97], active: [390] },
  { text: 'ab', limit: 8, inactive: [390, 98], active: [391] },
];
for (const sample of activationCases) test(`IV38 ${sample.text} becomes an actual dictionary token exactly at prefix ${sample.limit} — UNRUN`, async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug);
  for (const [vocabLimit, expected] of [[sample.limit - 1, sample.inactive], [sample.limit, sample.active]] as const) {
    const next = { text: sample.text, vocabLimit, eos: 0 }; await edit(lab, next);
    await projection(lab, deriveIV38(next), false); expect(await tensorValues(lab, 'SubwordIDs')).toEqual(expected);
  }
});

test('IV38 lowest at limits 1/2 keeps fallback suffix; one-byte a wins fallback and ab wins only when active — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug);
  for (const vocabLimit of [1, 2]) {
    const next = { text: 'lowest', vocabLimit, eos: 0 }; await edit(lab, next);
    const result = await projection(lab, deriveIV38(next), false);
    expect(await tensorValues(lab, 'SubwordIDs')).toEqual([384, 101, 115, 116]);
    expect(result.steps.find(step => step.id === 'subword_decision_0')!.inputs).toEqual({ byteOffset: 0, remaining: 6, candidateMatches: 1, candidate0ID: 384, candidate0Width: 3 });
  }
  for (const [text, vocabLimit, expected, candidates] of [['a', 6, [97], 0], ['a', 7, [390], 1], ['a', 8, [390], 1], ['ab', 6, [97, 98], 0], ['ab', 7, [390, 98], 1], ['ab', 8, [391], 2]] as const) {
    const next = { text, vocabLimit, eos: 0 }; await edit(lab, next);
    const result = await projection(lab, deriveIV38(next), false), first = result.steps.find(step => step.id === 'subword_decision_0')!;
    expect(await tensorValues(lab, 'SubwordIDs')).toEqual(expected); expect(first.inputs.candidateMatches).toBe(candidates);
    if (candidates) expect(first.inputs).toMatchObject({ candidate0ID: 390, candidate0Width: 1 });
    if (candidates === 2) {
      expect(first.inputs).toMatchObject({ candidate1ID: 391, candidate1Width: 2 });
      expect(first.outputs).toEqual({ id: 391, byteWidth: 2, nextByteOffset: 2 });
    }
    await live(lab, candidates, expected[0], text === 'ab' && vocabLimit === 8 ? 2 : 1);
  }
  await edit(lab, { text: 'LOW low', vocabLimit: 8 }); await projection(lab, deriveIV38({ text: 'LOW low', vocabLimit: 8, eos: 0 }), false);
  expect(await tensorValues(lab, 'SubwordIDs')).toEqual([76, 79, 87, 32, 384]);
});

for (const sample of unicodeCases) test(`IV38 ${sample.name}: all three exact reconstructions and literal fallback bytes, EOS off/on — UNRUN`, async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug);
  for (const eos of [0, 1]) {
    const next = { text: sample.text, vocabLimit: 8, eos }; await edit(lab, next);
    const result = await projection(lab, deriveIV38(next), false);
    expect(await state(lab)).toEqual(next); await expect(textControl(lab)).toHaveValue(sample.text);
    expect(result.outputs).toMatchObject({ byteCount: sample.bytes.length, scalarCount: sample.points.length, utf16Units: sample.units, characterTokens: sample.points.length + eos, byteTokens: sample.bytes.length + eos, subwordTokens: sample.bytes.length + eos });
    expect(await tensorValues(lab, 'CodePoints')).toEqual(sample.points); expect(await tensorValues(lab, 'Bytes')).toEqual(sample.bytes);
    for (const tensor of ['ByteIDs', 'SubwordIDs']) expect(await tensorValues(lab, tensor)).toEqual(eos ? [...sample.bytes, 512] : sample.bytes);
    // This namespace offset is an ID projection, not a second UTF-8 codec.
    expect(await tensorValues(lab, 'CharacterIDs')).toEqual([...sample.points.map(cp => 1024 + cp), ...(eos ? [512] : [])]);
    for (const key of ['input', 'characterDecoded', 'byteDecoded', 'subwordDecoded']) expect(result.texts[key]).toBe(sample.text);
    for (const key of ['char', 'byte', 'subword']) {
      expect(result.steps.filter(step => step.id === `${key}_eos`).length).toBe(eos);
      expect(result.steps.filter(step => step.id === `${key}_strip_eos`).length).toBe(eos);
    }
    if (eos) for (const key of ['character', 'byte', 'subword']) await expect(stream(lab, key).locator('tbody tr').last().locator('td')).toHaveText(['512', 'EOS (explicit control)', '[]']);
    if (sample.name === 'cat') {
      expect(result.steps.find(step => step.id === 'source_scalar_0')!.outputs).toEqual({ byteOffset: 0, byteWidth: 3, payload0: 7, payload1: 12, payload2: 43, byte0: 231, byte1: 140, byte2: 171 });
      for (const key of ['byte', 'subword']) expect(result.steps.find(step => step.id === `${key}_decode_0`)!.outputs).toEqual({ payload0: 7, accumulator0: 7, payload1: 12, accumulator1: 460, payload2: 43, accumulator2: 29483, codePoint: 29483, utf16Width: 1, unit0: 29483 });
    }
  }
});

for (const vocabLimit of [0, 8]) for (const eos of [0, 1]) test(`IV38 empty prefix=${vocabLimit} EOS=${eos}: exact tensor omission, explicit tails and five live questions — UNRUN`, async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug), next = { text: '', vocabLimit, eos }; await edit(lab, next);
  const result = await projection(lab, deriveIV38(next));
  expect(result.outputs).toMatchObject({ byteCount: 0, scalarCount: 0, utf16Units: 0, characterTokens: eos, byteTokens: eos, subwordTokens: eos, activeSubwordEntries: vocabLimit });
  expect(result.steps.map(step => step.id)).toEqual(eos ? ['setup', 'char_eos', 'byte_eos', 'subword_eos', 'char_strip_eos', 'byte_strip_eos', 'subword_strip_eos', 'roundtrip'] : ['setup', 'roundtrip']);
  expect(result.tensors.map(tensor => tensor.id)).toEqual([...(eos ? ['CharacterIDs', 'ByteIDs', 'SubwordIDs'] : []), ...vocabulary.slice(0, vocabLimit).map(([id]) => `Vocab${id}Bytes`)]);
  if (eos) for (const tensor of ['CharacterIDs', 'ByteIDs', 'SubwordIDs']) expect(await tensorValues(lab, tensor)).toEqual([512]);
  for (const key of ['input', 'characterDecoded', 'byteDecoded', 'subwordDecoded']) expect(result.texts[key]).toBe('');
  for (const key of ['character', 'byte', 'subword']) {
    expect(result.texts[`${key}Labels`]).toEqual(eos ? ['EOS (explicit control)'] : []);
    expect(result.texts[`${key}Expansions`]).toEqual(eos ? ['[]'] : []);
  }
  const emptyPrompt = `Current byteCount=0 and subwordTokens=${eos}. Why is there no subword_decision_0?`;
  await exercises(lab, ids, prompts.map((prompt, i) => i === 2 ? emptyPrompt : prompt), reasons.map((reason, i) => i === 2 ? /greedy loop has no byte offset to visit/ : reason));
  await expect(questions(lab).nth(2).locator('label').nth(1)).toHaveText(`There are 0 source bytes to consume; ${eos} total token(s) arise only from explicit EOS, without a greedy content decision`);
  await edit(lab, { text: '猫' }); await clearedGrades(lab); await live(lab, 0, 231, 1);
  await reset(lab, initial); await expect(questions(lab).nth(2).locator('legend')).toHaveText(`3. ${prompts[2]}`);
});

test('IV38 explicit EOS placement changes only tails/counts on the default three streams — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug), next = { ...initial, eos: 1 }; await edit(lab, { eos: 1 });
  const result = await projection(lab, deriveIV38(next));
  expect(result.steps).toHaveLength(77);
  expect(result.outputs).toMatchObject({ byteCount: 9, characterTokens: 10, byteTokens: 10, subwordTokens: 4 });
  expect(await tensorValues(lab, 'SubwordIDs')).toEqual([385, 32, 384, 512]);
  expect(result.steps.map(step => step.id)).toEqual([
    'setup', ...numbered('source_scalar', 9), ...numbered('char_token', 9), 'char_eos', ...numbered('byte_token', 9), 'byte_eos', ...numbered('subword_decision', 3), 'subword_eos',
    ...numbered('char_inverse', 9), 'char_strip_eos', ...numbered('byte_expand', 9), 'byte_strip_eos', ...numbered('byte_decode', 9), ...numbered('subword_expand', 3), 'subword_strip_eos', ...numbered('subword_decode', 9), 'roundtrip',
  ]);
  for (const key of ['characterDecoded', 'byteDecoded', 'subwordDecoded']) expect(result.texts[key]).toBe(initial.text);
  await edit(lab, { eos: 0 }); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
  expect(await tensorValues(lab, 'SubwordIDs')).toEqual([385, 32, 384]);
});

test('IV38 32 actual bytes/33 EOS IDs, oversize removes every old stream/dictionary/question and recovery is fresh — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug);
  for (const [text, oversize, reason] of [['a'.repeat(32), 'a'.repeat(33), 'More than 32 UTF-16 units'], ['🦊'.repeat(8), '🦊'.repeat(8) + 'a', 'The actual UTF-8 encoding exceeds 32 bytes']] as const) {
    const next = { text, vocabLimit: 8, eos: 1 }; await edit(lab, next);
    const result = await projection(lab, deriveIV38(next), false);
    expect(result.outputs.byteCount).toBe(32); expect(result.outputs.byteTokens).toBe(33); expect(result.steps.length).toBeLessThanOrEqual(296);
    await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await questions(lab).first().getByRole('radio').nth(0).check();
    await edit(lab, { text: oversize }); await unavailable(lab, `UNSUPPORTED_SIZE: ${reason}`); await expect(textControl(lab)).toHaveValue(oversize);
    await expect(lab.locator('.tensor, [data-token-stream]')).toHaveCount(0); expect(await textControl(lab).getAttribute('maxlength')).toBeNull();
    await edit(lab, { text }); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
    await expect(textControl(lab)).toHaveAttribute('aria-invalid', 'false'); expect((await records(lab)).byteCount).toBe(32);
  }
  await reset(lab, initial);
  // No decoded-byte tensor is part of IV38's adopted serialized contract.
  await expect((await inspector(lab)).locator('.tensor > h3')).not.toContainText(['DecodedBytes']);
  await projection(lab, deriveIV38(initial), false);
});

test('IV38 all raw edits and view-only seeks/reset clear grades/cursor; both numeric selectors reject invalid drafts — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug); await lifecycle(lab, initial, deriveIV38); await invalidChoices(lab, initial);
});

test('IV38 native labelled keyboard text/prefix/EOS/trace controls, every scroll table and both full maintained source disclosures — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-38', slug); await keyboardAndSources(page, lab, 38);
});
