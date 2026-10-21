import { test, expect } from '@playwright/test';
import { DEFAULT_IV44, deriveIV44 } from '../../../src/parts/p11/model/iv44';
import { exercisesIV44 } from '../../../src/parts/p11/IV44Lab';
import { inferenceControls } from '../../../src/parts/p11/a_controls';
import { cleared, control, edit, exercise, frame44, inspector, open, openLab, operations44, phase44, picker, question, questions, rawSources, record44, reset, scrollRegions, state, tensor, unavailable, values, view44 } from './a_support';
import { defined } from '../p10/b_support';

// SOURCE ONLY — do not import/discover/run during the FluxGeo resource hold.
test.setTimeout(180_000);
const initial = { ...DEFAULT_IV44 }, slug = 'prefill-and-single-token-decode';
const ids = ['prefill-meaning', 'live-novel-versus-work', 'live-position-and-score-cells', 'external-choice-and-causality', 'fixed-token-boundary-transfer'];
const answers = [0, 2, 1, 0, 1];

test('IV44 default actual full record, absolute decode2, causal operands and nine raw sources — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-44', slug), result = defined(deriveIV44(initial));
  expect(await state(lab)).toEqual(initial); expect(Object.keys(await state(lab))).toEqual(Object.keys(initial));
  // Adopted manual source counts, not measured execution results.
  expect(result.steps).toHaveLength(318); expect(result.tensors).toHaveLength(146);
  expect(result.outputs).toMatchObject({ promptTokens: 2, newTokensConsumed: 1, prefillWorkTokens: 2, decodeWorkTokens: 3, newPosition: 2, cacheUsed: 0, cacheEntries: 0, prefillNextID: 98, decodeNextID: 97 });
  expect(values(result, 'PromptIDs')).toEqual([97, 98]); expect(values(result, 'ResultIDs')).toEqual([97, 98, 97]);
  expect(values(result, 'DecodePositions')).toEqual([0, 1, 2]); expect(result.texts.decoded).toBe('aba');
  await record44(lab, result);
  await expect(view44(lab).locator('[data-prefill-prompt-ids]')).toHaveText('[97,98]');
  await expect(view44(lab).locator('[data-prefill-result-ids]')).toHaveText('[97,98,97]');
  await expect(view44(lab).locator('[data-prefill-decoded]')).toHaveText('"aba"');
  await phase44(lab, result, 'Prefill', 0, 1, 2);
  await expect(view44(lab).locator('[data-prefill-key="1"] td').nth(2)).toHaveText('false');
  await expect(view44(lab).locator('[data-prefill-key="1"] td').nth(3)).toHaveText('0');
  await phase44(lab, result, 'Decode', 2, 2, 2);
  expect(result.steps.find(step => step.id === 'decode_rope_Q_2')!.outputs.angle).toBe(2);
  const comparisons = result.steps.filter(step => step.id.startsWith('compare_'));
  expect(comparisons).toHaveLength(6); await operations44(lab, comparisons);
  for (const id of ['Y', 'Logits', 'P']) {
    expect(values(result, `Prefix${id}After`)).toEqual(values(result, `Prefix${id}Before`));
    expect(values(result, `Prefix${id}AbsDiff`).every(value => value === 0)).toBe(true);
  }
  for (const id of ['setup', 'prefill_rope_Q_1', 'decode_rope_Q_2', 'compare_P_1', 'result_decode_2', 'finish']) {
    const index = result.steps.findIndex(step => step.id === id); expect(index).toBeGreaterThanOrEqual(0);
    await frame44(lab, result.steps[index], index);
    await expect(view44(lab).locator('[data-prefill-selected-step]')).toHaveAttribute('data-prefill-selected-step', id);
  }
  await rawSources(page, ['p11/iv44.py', 'p11/inference_reference.py', 'p10/tiny_reference.py', 'p09/iv39.py', 'p09/bpe_reference.py', 'p09/token_reference.py', 'p06/head_reference.py', 'p07/component_reference.py', 'p07/ffn_reference.py']);
});

test('IV44 all five actual questions/options/corrections and live EOS/nonEOS N1/N2 branches — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-44', slug);
  for (const patch of [{ text: 'ab', merges: 0, nextID: 97 }, { text: 'ab', merges: 0, nextID: 512 }, { text: 'ab', merges: 1, nextID: 256 }, { text: 'ab', merges: 2, nextID: 512 }]) {
    await edit(lab, patch); await cleared(lab);
    const result = defined(deriveIV44({ ...initial, ...patch })), actual = exercisesIV44(result), o = result.outputs;
    expect(actual.map(q => q.id)).toEqual(ids); expect(actual.map(q => q.answer)).toEqual(answers);
    expect(actual[1].prompt).toContain(`promptTokens=${o.promptTokens}, nextID=${o.nextID}, stoppedEOS=${o.stoppedEOS}`);
    expect(actual[1].options[2]).toContain(o.stoppedEOS ? 'EOS stops without a second call' : 'one new ID, full extended-prefix recomputation');
    expect(actual[2].options[1]).toContain(o.stoppedEOS ? 'no decode positions or score cells are computed' : `decode positions0..${o.newPosition}`);
    expect(actual[3].options[0]).toContain(o.stoppedEOS ? 'no decode prediction or comparison exists' : 'actual prior-row Y/logit/P comparisons');
    await expect(questions(lab)).toHaveCount(5);
    for (const [i, q] of actual.entries()) await exercise(lab, q, i);
  }
  await reset(lab, initial); await cleared(lab);
});

test('IV44 selectors preserve grades, clamp current shapes and EOS fallback; trace/raw/reset clear grades — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-44', slug), source = exercisesIV44(defined(deriveIV44(initial)))[2];
  await exercise(lab, source, 2);
  await phase44(lab, defined(deriveIV44(initial)), 'Decode', 2, 2, 2);
  await expect(question(lab, `IV-44-${source.id}`).getByRole('status')).toHaveText(`Correct. ${source.explanation}`);
  await expect(question(lab, `IV-44-${source.id}`).locator('legend')).toHaveText(`3. ${source.prompt}`);
  await edit(lab, { merges: 2 }); await cleared(lab); await lab.locator('#IV-44-class').selectOption('4');
  await edit(lab, { text: 'a', merges: 0 }); await cleared(lab);
  await expect(lab.locator('#IV-44-position')).toHaveValue('1'); await expect(lab.locator('#IV-44-key')).toHaveValue('1');
  await expect(lab.locator('#IV-44-class')).toHaveValue('2');
  await edit(lab, { nextID: 512 }); await expect(lab.locator('#IV-44-phase')).toHaveValue('Prefill');
  await expect(lab.locator('#IV-44-position')).toHaveValue('0'); await expect(lab.locator('#IV-44-key')).toHaveValue('0');
  await edit(lab, { nextID: 97 }); await expect(lab.locator('#IV-44-phase')).toHaveValue('Decode');
  await reset(lab, initial);
  const q = exercisesIV44(defined(deriveIV44(initial)))[0];
  await exercise(lab, q, 0); await picker(lab).selectOption('1'); await cleared(lab);
  await exercise(lab, q, 0); await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await cleared(lab);
  await exercise(lab, q, 0); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await cleared(lab);
  await exercise(lab, q, 0); await edit(lab, { nextID: 98 }); await cleared(lab); await expect(picker(lab)).toHaveValue('0');
  await exercise(lab, exercisesIV44(defined(deriveIV44({ ...initial, nextID: 98 })))[0], 0);
  await reset(lab, initial); await cleared(lab);
  // Reset restores raw state/trace/grades; view preferences are deliberately independent.
});

test('IV44 EOS has only real prefill and no Decode/comparison/unused EOS gather — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-44', slug); await edit(lab, { nextID: 512 });
  const result = defined(deriveIV44({ ...initial, nextID: 512 }));
  expect(result.steps).toHaveLength(142); expect(result.tensors).toHaveLength(79);
  expect(result.outputs).toMatchObject({ promptTokens: 2, newTokensConsumed: 0, prefillWorkTokens: 2, decodeWorkTokens: 0, decodeScoreCells: 0, stoppedEOS: 1 });
  expect(values(result, 'ResultIDs')).toEqual([97, 98, 512]); expect(values(result, 'PrefillInputRows')).toEqual([0, 1]);
  expect(result.tensors.some(t => t.id.startsWith('Decode') || t.id.startsWith('Prefix'))).toBe(false);
  expect(Object.hasOwn(result.outputs, 'decodeNextID')).toBe(false); expect(Object.hasOwn(result.outputs, 'prefixPMaxDiff')).toBe(false);
  await record44(lab, result); await phase44(lab, result, 'Prefill', 1, 1, 2);
  await expect(lab.locator('#IV-44-phase option')).toHaveText(['Prefill — original prompt']);
  await expect(view44(lab).locator('[data-prefill-phase="Decode"], [data-prefill-comparison]')).toHaveCount(0);
  await expect(view44(lab).locator('[data-prefill-eos-stop]')).toContainText('No Decode tensor, EOS embedding gather, decode probability or prefix comparison was computed.');
  await expect(view44(lab).locator('[data-prefill-decoded]')).toHaveText('"ab"');
  await edit(lab, { e20: -1.25, e21: 1.75 });
  const changed = defined(deriveIV44({ ...initial, nextID: 512, e20: -1.25, e21: 1.75 }));
  for (const id of ['PrefillY', 'PrefillLogits', 'PrefillP']) expect(values(changed, id)).toEqual(values(result, id));
  expect(values(changed, 'PrefillE')).not.toEqual(values(result, 'PrefillE'));
  await record44(lab, changed);
});

test('IV44 fixed-ID256 boundary and accepted six-byte prompt/ten-byte result retain bounded real evidence — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-44', slug); await edit(lab, { merges: 2, nextID: 256 });
  const transfer = defined(deriveIV44({ ...initial, merges: 2, nextID: 256 }));
  expect(values(transfer, 'PromptIDs')).toEqual([256]); expect(values(transfer, 'ResultIDs')).toEqual([256, 256]);
  expect(transfer.texts.decoded).toBe('abab'); expect(values(transfer, 'DecodeY')).toEqual([.5, .5, .5, .5]);
  await record44(lab, transfer); await phase44(lab, transfer, 'Decode', 1, 1, 4);
  await expect(view44(lab).locator('[data-prefill-result-ids]')).toHaveText('[256,256]');
  await expect(view44(lab).locator('[data-prefill-decoded]')).toHaveText('"abab"');
  await edit(lab, { text: 'ababab', nextID: 257 });
  const maximum = defined(deriveIV44({ ...initial, text: 'ababab', merges: 2, nextID: 257 }));
  expect(values(maximum, 'PromptIDs')).toEqual([257, 256]); expect(values(maximum, 'ResultIDs')).toEqual([257, 256, 257]);
  expect(maximum.outputs.resultByteCount).toBe(10); expect(maximum.texts.decoded).toBe('ababababab');
  expect(maximum.steps.length).toBeLessThanOrEqual(390); expect(maximum.tensors.length).toBeLessThanOrEqual(165);
  expect(tensor(maximum, 'ResultBytes').shape).toEqual([10]);
  await record44(lab, maximum); await phase44(lab, maximum, 'Decode', 2, 2, 4);
  await edit(lab, { merges: 1 }); await unavailable(lab, 'nextID must be an active public ID');
  await edit(lab, { nextID: 256 }); await unavailable(lab, 'actual BPE prompt exceeds 2 tokens');
  await expect(control(lab, 'text')).toHaveValue('ababab');
});

test('IV44 invalid inactive parameters/IDs, empty and strict Unicode/byte/context bounds suppress stale success — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-44', slug);
  for (const sample of [
    { text: '', reason: 'An empty prompt has no observed first token' },
    { text: 'aba', reason: 'actual BPE prompt exceeds 2 tokens' },
    { text: 'aaaaaaa', reason: 'outer 6 UTF-16-unit guard' },
    { text: '🦊🦊', reason: 'actual UTF-8 prompt exceeds 6 bytes' },
    ...['A', ' ab', 'ab ', 'a\nb', '\ufeffab', 'e\u0301', 'ééé'].map(text => ({ text, reason: 'raw a/b letters only' })),
  ]) {
    await exercise(lab, exercisesIV44(defined(deriveIV44(initial)))[0], 0);
    await edit(lab, { text: sample.text }); await unavailable(lab, sample.reason);
    await expect(control(lab, 'text')).toHaveValue(sample.text); await expect(control(lab, 'text')).not.toHaveAttribute('maxlength', /.+/);
    await reset(lab, initial); await cleared(lab);
  }
  for (const unit of [0xd800, 0xdc00]) {
    await control(lab, 'text').evaluate((field, code) => { (field as HTMLTextAreaElement).value = String.fromCharCode(code); field.dispatchEvent(new Event('input', { bubbles: true })); }, unit);
    await unavailable(lab, unit === 0xd800 ? 'Unpaired high surrogate' : 'Unpaired low surrogate');
    expect(await control(lab, 'text').evaluate(field => (field as HTMLTextAreaElement).value.charCodeAt(0))).toBe(unit);
    await reset(lab, initial);
  }
  await edit(lab, { nextID: 256 }); await unavailable(lab, 'nextID must be an active public ID'); await reset(lab, initial);
  for (const sample of [{ key: 'e40', raw: '3' }, { key: 'u04', raw: '-3' }, { key: 'b4', raw: '5' }, { key: 'e20', raw: '' }]) {
    await edit(lab, { nextID: 512, [sample.key]: sample.raw });
    const spec = inferenceControls.find(field => field.key === sample.key)!, group = control(lab, sample.key).locator('xpath=ancestor::details');
    await group.locator(':scope > summary').press('Enter');
    await unavailable(lab, `${spec.label}: enter a finite number from ${spec.min} to ${spec.max}.`);
    await edit(lab, { text: '' }); await unavailable(lab, spec.label); // Raw numeric validation precedes text semantics even on EOS.
    await reset(lab, initial);
  }
});

test('IV44 native keyboard controls, labelled scroll regions and selected actual operation — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-44', slug);
  await expect(control(lab, 'text')).toHaveAccessibleName('Input text (exact Unicode; at most 6 UTF-8 bytes)');
  for (const group of await lab.locator('.control-group').all()) await open(group);
  for (const spec of inferenceControls) {
    await expect(control(lab, spec.key)).toHaveAccessibleName(spec.label); await expect(control(lab, spec.key)).toHaveAttribute('id', `IV-44-${spec.key}`);
    if (spec.choices) await expect(control(lab, spec.key).locator('option')).toHaveText(spec.choices.map(option => option.label));
    else { await expect(control(lab, spec.key)).toHaveAttribute('min', String(spec.min)); await expect(control(lab, spec.key)).toHaveAttribute('max', String(spec.max)); await expect(control(lab, spec.key)).toHaveAttribute('step', 'any'); }
  }
  const field = control(lab, 'e00'); await field.focus(); await field.press('ControlOrMeta+A'); await field.pressSequentially('0.25');
  await expect(field).toHaveValue('0.25'); await expect(field).toBeFocused(); await field.press('Tab'); await expect(control(lab, 'e01')).toBeFocused();
  await reset(lab, initial); await control(lab, 'merges').focus(); await control(lab, 'merges').press('ArrowDown'); await control(lab, 'merges').press('Enter'); await expect(control(lab, 'merges')).toHaveValue('1');
  await picker(lab).focus(); await picker(lab).press('ArrowDown'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('1');
  await lab.locator('#IV-44-phase').focus(); await lab.locator('#IV-44-phase').press('ArrowDown'); await lab.locator('#IV-44-phase').press('Enter'); await expect(lab.locator('#IV-44-phase')).toHaveValue('Decode');
  const result = defined(deriveIV44({ ...initial, merges: 1 })); await phase44(lab, result, 'Decode', 1, 1, 3);
  const index = result.steps.findIndex(step => step.id === 'decode_readout_1_3'); await frame44(lab, result.steps[index], index);
  await expect(view44(lab).locator('[data-step][aria-current="true"]')).toHaveAttribute('data-step', 'decode_readout_1_3');
  await scrollRegions(view44(lab), 44);
  await inspector(lab); await expect(lab.locator('.tensor-inspector')).toContainText('stored values, shown without display rounding');
});
