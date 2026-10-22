import { test, expect } from '@playwright/test';
import { DEFAULT_IV49, deriveIV49 } from '../../../src/parts/p12/model/iv49';
import { exercisesIV49 } from '../../../src/parts/p12/IV49Lab';
import { cacheCompareControls } from '../../../src/parts/p12/a_controls';
import { cacheRows, cleared, comparisons, control, controls, defined, edit, frame, grade, gradeInvalidation, invalidInputs, nativeTables, openLab, operations, path, picker, projection, question, questions, rawSources, reset, state, step, table, tensor, unavailable, values, view } from './a_support';

// SOURCE ONLY — never discover/import/run during the human resource hold.
test.setTimeout(300_000);
const initial = { ...DEFAULT_IV49 }, slug = 'cached-versus-uncached-decoding';
const ids = ['iv49-shared-prefill', 'iv49-live-shapes', 'iv49-live-work', 'iv49-live-evidence', 'iv49-transfer-policy'];
const answers = [0, 1, 2, 0, 1];

test('IV49 SCENARIO default complete 375-frame/236-tensor DOM, shared prefill and real cached/full operands/raw sources — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-49', slug), result = defined(deriveIV49(initial));
  await controls(lab, initial, cacheCompareControls); expect(Object.keys(await state(lab))).toEqual(Object.keys(initial));
  // Adopted manual source anchors; no runtime count has been measured.
  expect(result.steps).toHaveLength(375); expect(result.tensors).toHaveLength(236);
  expect(result.outputs).toMatchObject({ promptTokens: 2, cacheEntries: 3, cachedNewQueryRows: 1, comparisonAvailable: 1, stoppedEOS: 0, decodeExecuted: 1, nextID: 97, logicalResultTokens: 3, absoluteAppendPosition: 2, prefillQueryRows: 2, fullNewQueryRows: 3, actualHarnessRows: 6, coldCachedRows: 3, coldFullRows: 5, prefillScoreCells: 4, cachedScoreCells: 3, fullScoreCells: 9, actualHarnessScoreCells: 16, classCount: 3, predictionsEqual: 1, retainedExact: 1, resultByteCount: 3 });
  expect(values(result, 'PromptIDs')).toEqual([97, 98]); expect(values(result, 'ResultIDs')).toEqual([97, 98, 97]); expect(values(result, 'ResultBytes')).toEqual([97, 98, 97]);
  await expect(lab.locator('#IV-49-path')).toHaveValue('cached'); await expect(lab.locator('#IV-49-query')).toHaveValue('2');
  await projection(lab, result, true);
  await expect(view(lab).locator('[data-cache-prompt-ids]')).toHaveText('[97,98]'); await expect(view(lab).locator('[data-cache-result-ids]')).toHaveText('[97,98,97]'); await expect(view(lab).locator('[data-cache-decoded]')).toHaveText('"aba"');
  expect(result.steps.filter(item => item.id === 'prefill_capture')).toHaveLength(1);
  expect(result.steps.filter(item => item.id.startsWith('prefill_input_'))).toHaveLength(2);
  for (const stem of ['prefill_Cache', 'cached_Before', 'cached_After']) await cacheRows(lab, result, stem);
  expect(values(result, 'cached_BeforeKeys')).toEqual(values(result, 'prefill_CacheKeys')); expect(values(result, 'cached_BeforeValues')).toEqual(values(result, 'prefill_CacheValues'));
  expect(values(result, 'cached_AfterKeys').slice(0, 4)).toEqual(values(result, 'cached_BeforeKeys')); expect(values(result, 'cached_AfterValues').slice(0, 4)).toEqual(values(result, 'cached_BeforeValues'));
  await operations(table(view(lab), 'IV-49 real prefill capture'), [step(result, 'prefill_capture')]);
  await operations(table(view(lab), 'IV-49 actual retained copies'), [step(result, 'cached_append')]);
  await path(lab, result, 'cached', true, 2, 2, 2);
  for (let query = 0; query < 3; query++) await path(lab, result, 'uncached', false, query, 2, 2);
  for (let query = 0; query < 2; query++) await path(lab, result, 'prefill', false, query, 1, 2);
  await comparisons(lab, result);
  await expect(view(lab).locator('[data-cache-predictions]')).toHaveText(`Actual cached winner a / ID97, probability=${result.outputs.cachedNextProbability}; full winner a / ID97, probability=${result.outputs.fullNextProbability}. Computed ID agreement=true; exact retained-copy flag=1. ID agreement alone cannot certify numeric equivalence.`);
  const work = table(view(lab), 'IV-49 actual neural work').locator('tbody tr');
  for (const [i, cells] of [['Shared full prefill', '2', '4'], ['Cached append', '1', '3'], ['Independent full append', '3', '9'], ['Actual harness total', '6', '16']].entries()) await expect(work.nth(i).locator('th,td')).toHaveText(cells);
  await operations(table(view(lab), 'IV-49 tokenizer, logical append and actual decoder'), result.steps.filter(item => item.id.startsWith('tokenizer_') || item.id === 'append_decision' || item.id.startsWith('result_') || item.id === 'prediction_comparison' || item.id === 'finish'));
  await rawSources(page, 49);
});

test('IV49 SCENARIO five three-option actual questions/answers and live N/V/nonEOS/EOS corrective branches — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-49', slug);
  for (const patch of [{ text: 'ab', merges: 0, nextID: 97 }, { text: 'a', merges: 0, nextID: 98 }, { text: 'ab', merges: 0, nextID: 512 }, { text: 'ab', merges: 1, nextID: 256 }, { text: 'abab', merges: 2, nextID: 512 }, { text: 'ab', merges: 2, nextID: 257 }]) {
    await edit(lab, patch); await cleared(lab);
    const result = defined(deriveIV49({ ...initial, ...patch })), actual = exercisesIV49(result), o = result.outputs;
    expect(actual.map(item => item.id)).toEqual(ids); expect(actual.map(item => item.answer)).toEqual(answers); await expect(questions(lab)).toHaveCount(5);
    expect(actual[0].prompt).toBe('What does the shared prefill do before this controlled append?');
    expect(actual[0].options[0]).toBe(`Compute the actual ${o.promptTokens}-token prompt once and capture its rotated K and unrotated V`);
    expect(actual[0].explanation).toContain(`nextID=${o.nextID}`); expect(actual[0].explanation).toContain(`prefill argmax ID${o.prefillNextID}`);
    expect(actual[2].prompt).toBe(`Current N=${o.promptTokens}, nextID=${o.nextID}, stoppedEOS=${o.stoppedEOS}. Which actual harness counts are saved?`);
    expect(actual[2].options[2]).toBe(`Prefill rows=${o.prefillQueryRows}; cached new rows=${o.cachedNewQueryRows}; full append rows=${o.fullNewQueryRows}; harness rows=${o.actualHarnessRows}; append score cells=${o.cachedScoreCells} cached / ${o.fullScoreCells} full`);
    if (o.stoppedEOS) {
      expect(actual[1].prompt).toBe(`EOS is selected at logical slot N=${o.promptTokens}. Which shapes and cache contents actually exist?`);
      expect(actual[1].options[1]).toBe(`Prefill K=${JSON.stringify(tensor(result, 'prefill_CacheKeys').shape)}; cache entries=${o.cacheEntries}; no cached/full append tensors exist`);
      expect(actual[2].explanation).toContain(`Only the ${o.prefillQueryRows} prefill rows are neural work.`);
      expect(actual[3].prompt).toBe(`Prefill predicts ID${o.prefillNextID} with probability=${o.prefillNextProbability}; the supplied ID is EOS. Which interpretation is valid?`);
      expect(actual[3].options[0]).toBe('The prefill prediction is real; the external stop has no append prediction or numerical comparison');
      expect(actual[3].explanation).toContain('Comparison keys and append predictions are absent, not zero-filled.');
    } else {
      expect(actual[1].prompt).toBe(`For N=${o.promptTokens} and V=${o.classCount}, which saved shapes describe the genuine cached append?`);
      expect(actual[1].options[1]).toBe(`Q=${JSON.stringify(tensor(result, 'cached_RotatedQHeads').shape)}, scores=${JSON.stringify(tensor(result, 'cached_Attentionscores').shape)}, class P=${JSON.stringify(tensor(result, 'cached_ChoiceP').shape)}, Logits=${JSON.stringify(tensor(result, 'cached_Logits').shape)}`);
      expect(actual[1].explanation).toContain(`absolute N=${o.absoluteAppendPosition}`);
      expect(actual[2].explanation).toContain(`Cold logical alternatives ${o.coldCachedRows} and ${o.coldFullRows} overlap that prefill`);
      expect(actual[3].prompt).toBe(`Cached/full winners are ID${o.cachedNextID}/ID${o.fullNextID}, probabilities=${o.cachedNextProbability}/${o.fullNextProbability}; YMaxError=${o.YMaxError}, PMaxError=${o.PMaxError}. Which interpretation is valid?`);
      expect(actual[3].explanation).toContain(`K=${o.KMaxError}, V=${o.VMaxError}, attention=${o.AttentionMaxError}, logits=${o.LogitsMaxError}`);
    }
    expect(actual[4].options[1]).toBe('Reject an actual parameter change under the conservative full-26 identity policy; shape/finite checks still do not certify arbitrary K/V');
    for (const [i, source] of actual.entries()) await grade(lab, source, i);
  }
});

test('IV49 SCENARIO cached→full MUST select query2, older full query0 then path switch restores2; grades and clamps — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-49', slug), result = defined(deriveIV49(initial)), source = exercisesIV49(result)[0];
  await expect(lab.locator('#IV-49-query')).toHaveValue('2'); await picker(lab).selectOption('1'); await grade(lab, source, 0);
  const before = await state(lab), selected = await lab.locator('[data-selected-step]').getAttribute('data-selected-step');
  await lab.locator('#IV-49-path').selectOption('uncached'); await expect(lab.locator('#IV-49-query')).toHaveValue('2');
  await lab.locator('#IV-49-query').selectOption('0'); await expect(lab.locator('#IV-49-query')).toHaveValue('0');
  await lab.locator('#IV-49-path').selectOption('cached'); await expect(lab.locator('#IV-49-query')).toHaveValue('2');
  await lab.locator('#IV-49-path').selectOption('uncached'); await expect(lab.locator('#IV-49-query')).toHaveValue('2');
  await path(lab, result, 'uncached', false, 2, 2, 2); await path(lab, result, 'cached', true, 2, 2, 2);
  await lab.locator('#IV-49-path').selectOption('prefill'); await expect(lab.locator('#IV-49-query')).toHaveValue('1');
  await expect(question(lab, source.id).getByRole('status')).toHaveText(`Correct. ${source.explanation}`);
  expect(await state(lab)).toEqual(before); await expect(picker(lab)).toHaveValue('1'); await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', selected!);
  await edit(lab, { merges: 2 }); await cleared(lab); await lab.locator('#IV-49-path').selectOption('uncached'); await lab.locator('#IV-49-class').selectOption('4'); await lab.locator('#IV-49-key').selectOption('1');
  await edit(lab, { text: 'a', merges: 0 }); await cleared(lab); await expect(lab.locator('#IV-49-class')).toHaveValue('2');
  await lab.locator('#IV-49-query').selectOption('1'); await edit(lab, { nextID: 512 });
  for (const key of ['query', 'key']) await expect(lab.locator(`#IV-49-${key}`)).toHaveValue('0'); await expect(lab.locator('#IV-49-path')).toHaveValue('prefill');
  await edit(lab, { nextID: 97 }); await expect(lab.locator('#IV-49-path')).toHaveValue('uncached'); await expect(lab.locator('#IV-49-query')).toHaveValue('1');
  await reset(lab, initial); await gradeInvalidation(lab, initial, source);
});

test('IV49 SCENARIO EOS141/82 has only actual prefill and logical decoding, no append/prediction/comparison/phantom tensors — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-49', slug); await edit(lab, { nextID: 512 });
  const result = defined(deriveIV49({ ...initial, nextID: 512 }));
  expect(result.steps).toHaveLength(141); expect(result.tensors).toHaveLength(82);
  expect(result.outputs).toMatchObject({ promptTokens: 2, cacheEntries: 2, stoppedEOS: 1, decodeExecuted: 0, comparisonAvailable: 0, cachedNewQueryRows: 0, fullNewQueryRows: 0, cachedScoreCells: 0, fullScoreCells: 0, actualHarnessRows: 2, actualHarnessScoreCells: 4, resultByteCount: 2 });
  expect(values(result, 'ResultIDs')).toEqual([97, 98, 512]); expect(values(result, 'ResultBytes')).toEqual([97, 98]); expect(result.texts.decoded).toBe('ab');
  for (const prefix of ['cached_', 'uncached_', 'Compare']) expect(result.tensors.filter(item => item.id.startsWith(prefix))).toHaveLength(0);
  for (const prefix of ['cached_', 'uncached_', 'compare_', 'prediction_comparison']) expect(result.steps.filter(item => item.id.startsWith(prefix))).toHaveLength(0);
  for (const key of ['cachedNextRow', 'cachedNextID', 'cachedNextProbability', 'fullNextRow', 'fullNextID', 'fullNextProbability', 'retainedExact', 'predictionsEqual', 'KMaxError', 'VMaxError', 'AttentionMaxError', 'YMaxError', 'LogitsMaxError', 'PMaxError']) expect(Object.hasOwn(result.outputs, key)).toBe(false);
  expect(result.steps.filter(item => item.id.startsWith('prefill_input_'))).toHaveLength(2); expect(result.steps.some(item => item.id === 'result_strip_eos')).toBe(true);
  await projection(lab, result, true); await cacheRows(lab, result, 'prefill_Cache'); await path(lab, result, 'prefill', false, 1, 1, 2);
  await expect(lab.locator('#IV-49-path option')).toHaveText(['Shared full prefill']);
  await expect(view(lab).locator('[data-cache-predictions], [data-cache-comparisons], [data-cache-row^="cached_"], [data-cache-path="cached"], [data-cache-path="uncached"]')).toHaveCount(0);
  await expect(view(lab).locator('[data-cache-eos-stop="true"]')).toContainText('No cached append, full append, EOS neural row, retained-copy comparison, append prediction or comparison magnitude exists.');
  await expect(view(lab).locator('[data-cache-decoded]')).toHaveText('"ab"');
  for (const [i, cells] of [['Shared full prefill', '2', '4'], ['Cached append — absent on EOS', '0', '0'], ['Independent full append — absent on EOS', '0', '0'], ['Actual harness total', '2', '4']].entries()) await expect(table(view(lab), 'IV-49 actual neural work').locator('tbody tr').nth(i).locator('th,td')).toHaveText(cells);
  await edit(lab, { e20: -1.25, e21: 1.75 }); const changed = defined(deriveIV49({ ...initial, nextID: 512, e20: -1.25, e21: 1.75 }));
  for (const id of ['prefill_CacheKeys', 'prefill_CacheValues', 'prefill_Y', 'prefill_Logits', 'prefill_P']) expect(values(changed, id)).toEqual(values(result, id));
  expect(values(changed, 'prefill_E')).not.toEqual(values(result, 'prefill_E')); await projection(lab, changed);
});

test('IV49 SCENARIO every model/external-ID control binds saved source, including inactive full-26 identity policy — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-49', slug); await controls(lab, initial, cacheCompareControls);
  for (const spec of cacheCompareControls) {
    const value = spec.key === 'merges' ? 1 : spec.key === 'nextID' ? 98 : .25;
    await edit(lab, { [spec.key]: value }); await cleared(lab); const result = defined(deriveIV49({ ...initial, [spec.key]: value }));
    expect(await state(lab)).toEqual({ ...initial, [spec.key]: value }); expect(step(result, 'setup').inputs[spec.key]).toBe(value);
    await projection(lab, result); await path(lab, result, 'cached', true, result.outputs.absoluteAppendPosition, 0, 0); await reset(lab, initial);
  }
  await edit(lab, { u04: .75, b4: -.5, e40: -.25 }); const changed = defined(deriveIV49({ ...initial, u04: .75, b4: -.5, e40: -.25 }));
  expect(changed.outputs.classCount).toBe(3); expect(values(changed, 'cached_ChoiceP')).toHaveLength(3);
  await projection(lab, changed); await comparisons(lab, changed);
});

test('IV49 SCENARIO all invalid numeric drafts/active IDs precede strict text guards even on EOS; error ARIA/native validity — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-49', slug); await invalidInputs(lab, initial, cacheCompareControls);
  for (const nextID of [256, 257]) {
    await edit(lab, { nextID, text: '' }); await unavailable(lab, 'nextID must be an active public ID'); await reset(lab, initial);
  }
  for (const key of ['e40', 'u04', 'b4', 'e20']) {
    const spec = cacheCompareControls.find(item => item.key === key)!;
    await edit(lab, { nextID: 512, [key]: spec.max + 1, text: '' }); await unavailable(lab, `${spec.label}: enter a finite number from ${spec.min} to ${spec.max}.`);
    expect(await control(lab, key).evaluate(element => (element as HTMLInputElement).validity.rangeOverflow)).toBe(true);
    await edit(lab, { [key]: '' }); await unavailable(lab, spec.label); await reset(lab, initial);
  }
  await edit(lab, { merges: 2, nextID: 257 }); await edit(lab, { merges: 1, text: 'aaa' }); await unavailable(lab, 'nextID must be an active public ID');
  await edit(lab, { nextID: 256, text: 'ababab' }); await unavailable(lab, 'actual BPE prompt exceeds 2 tokens'); await expect(control(lab, 'text')).toHaveValue('ababab');
  await reset(lab, initial);
});

test('IV49 SCENARIO fixed ID boundaries [256,256] versus [257], six-byte/ten-byte maxima and maximum EOS — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-49', slug); await edit(lab, { merges: 2, nextID: 256 });
  const retained = defined(deriveIV49({ ...initial, merges: 2, nextID: 256 }));
  expect(values(retained, 'PromptIDs')).toEqual([256]); expect(values(retained, 'ResultIDs')).toEqual([256, 256]); expect(retained.texts.decoded).toBe('abab');
  expect(values(retained, 'cached_AfterIDs')).toEqual([256, 256]); await projection(lab, retained); await path(lab, retained, 'cached', true, 1, 1, 4); await comparisons(lab, retained);
  await expect(view(lab).locator('[data-cache-result-ids]')).toHaveText('[256,256]'); await expect(view(lab).locator('[data-cache-decoded]')).toHaveText('"abab"');
  await edit(lab, { text: 'abab', nextID: 97 }); const retokenizedPrompt = defined(deriveIV49({ ...initial, text: 'abab', merges: 2, nextID: 97 }));
  expect(values(retokenizedPrompt, 'PromptIDs')).toEqual([257]); await projection(lab, retokenizedPrompt); await expect(view(lab).locator('[data-cache-prompt-ids]')).toHaveText('[257]');
  await edit(lab, { text: 'ababab', nextID: 257 }); const maximum = defined(deriveIV49({ ...initial, text: 'ababab', merges: 2, nextID: 257 }));
  expect(maximum.steps).toHaveLength(442); expect(maximum.tensors).toHaveLength(255); expect(maximum.steps.length).toBeLessThanOrEqual(453);
  expect(values(maximum, 'PromptIDs')).toEqual([257, 256]); expect(values(maximum, 'ResultIDs')).toEqual([257, 256, 257]);
  expect(maximum.outputs.resultByteCount).toBe(10); expect(tensor(maximum, 'ResultBytes').shape).toEqual([10]); expect(maximum.texts.decoded).toBe('ababababab');
  await projection(lab, maximum); await path(lab, maximum, 'cached', true, 2, 2, 4); await path(lab, maximum, 'uncached', false, 2, 2, 4); await comparisons(lab, maximum);
  await expect(view(lab).locator('[data-cache-decoded]')).toHaveText('"ababababab"');
  await operations(table(view(lab), 'IV-49 tokenizer, logical append and actual decoder'), maximum.steps.filter(item => item.id.startsWith('tokenizer_') || item.id === 'append_decision' || item.id.startsWith('result_') || item.id === 'prediction_comparison' || item.id === 'finish'));
  await edit(lab, { nextID: 512 }); const eos = defined(deriveIV49({ ...initial, text: 'ababab', merges: 2, nextID: 512 }));
  expect(eos.steps).toHaveLength(181); expect(eos.tensors).toHaveLength(101); expect(eos.outputs.cacheEntries).toBe(2); expect(eos.outputs.resultByteCount).toBe(6);
  await projection(lab, eos); await expect(lab.locator('#IV-49-path option')).toHaveCount(1); await expect(view(lab).locator('[data-cache-decoded]')).toHaveText('"ababab"');
});

test('IV49 SCENARIO native text/model/radio/select focus, retained current operation and semantic table regions — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-49', slug); await controls(lab, initial, cacheCompareControls);
  const field = control(lab, 'e00'); await field.focus(); await field.press('ControlOrMeta+A'); await field.pressSequentially('0.25'); await expect(field).toBeFocused(); await field.press('Tab'); await expect(control(lab, 'e01')).toBeFocused();
  await reset(lab, initial); await control(lab, 'nextID').focus(); await control(lab, 'nextID').press('ArrowDown'); await control(lab, 'nextID').press('Enter'); await expect(control(lab, 'nextID')).toHaveValue('98');
  await reset(lab, initial); await lab.locator('#IV-49-path').focus(); await lab.locator('#IV-49-path').press('ArrowDown'); await lab.locator('#IV-49-path').press('Enter'); await expect(lab.locator('#IV-49-path')).toHaveValue('uncached'); await expect(lab.locator('#IV-49-query')).toHaveValue('2');
  const result = defined(deriveIV49(initial)), source = exercisesIV49(result)[0], radio = question(lab, source.id).getByRole('radio').nth(0);
  await radio.focus(); await radio.press('Space'); await expect(radio).toBeFocused(); await expect(radio).toBeChecked();
  await path(lab, result, 'cached', true, 2, 2, 2); const current = step(result, 'cached_readout_2'); await frame(lab, current, result.steps.indexOf(current));
  await expect(view(lab).locator('[data-cache-selected-step]')).toHaveAttribute('data-cache-selected-step', current.id);
  await expect(table(view(lab).locator('[data-cache-path="cached"]'), 'cached selected readout and stable class normalization').locator(`[data-cache-step="${current.id}"]`)).toHaveAttribute('aria-current', 'true');
  await nativeTables(lab);
});
