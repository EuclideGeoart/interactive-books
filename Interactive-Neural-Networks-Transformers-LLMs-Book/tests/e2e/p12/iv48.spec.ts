import { test, expect } from '@playwright/test';
import { DEFAULT_IV48, deriveIV48 } from '../../../src/parts/p12/model/iv48';
import { exercisesIV48 } from '../../../src/parts/p12/IV48Lab';
import { cacheGrowthControls } from '../../../src/parts/p12/a_controls';
import { cacheRows, cleared, comparisons, control, controls, defined, edit, frame, grade, gradeInvalidation, invalidInputs, nativeTables, openLab, operations, path, picker, projection, question, questions, rawSources, reset, state, step, table, tensor, unavailable, values, view } from './a_support';

// SOURCE ONLY — never discover/import/run during the human resource hold.
test.setTimeout(300_000);
const initial = { ...DEFAULT_IV48 }, slug = 'keys-values-and-the-cache-invariant';
const ids = ['iv48-cache-meaning', 'iv48-live-shapes', 'iv48-live-work', 'iv48-live-evidence', 'iv48-transfer-equal-values'];
const answers = [0, 1, 2, 0, 1];

test('IV48 SCENARIO default complete 371-frame/306-tensor DOM, all growth/full paths and eleven actual raw sources — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-48', slug), result = defined(deriveIV48(initial));
  await controls(lab, initial, cacheGrowthControls); expect(Object.keys(await state(lab))).toEqual(Object.keys(initial));
  // Counts are adopted manual source anchors, never observed runtime evidence.
  expect(result.steps).toHaveLength(371); expect(result.tensors).toHaveLength(306);
  expect(result.outputs).toMatchObject({ observedTokens: 3, cacheEntries: 3, cachedQueryRows: 3, cachedScoreCells: 6, referenceQueryRows: 3, referenceScoreCells: 9, actualHarnessRows: 6, classCount: 3, retainedExact: 1, lastNextID: 97 });
  expect(values(result, 'ObservedIDs')).toEqual([97, 98, 97]); expect(values(result, 'GrowthQueryRows')).toEqual([1, 1, 1]); expect(values(result, 'GrowthKeyCounts')).toEqual([1, 2, 3]);
  // Reused house check visits EVERY actual default frame and EVERY tensor/scalar/text value.
  await projection(lab, result, true);
  await expect(view(lab).locator('[data-cache-observed-ids]')).toHaveText('[97,98,97]'); await expect(view(lab).locator('[data-cache-decoded]')).toHaveText('"aba"');
  expect(result.tensors.some(item => item.id.startsWith('growth0_Before'))).toBe(false);
  await lab.locator('#IV-48-prefix').selectOption('0');
  await expect(view(lab).locator('[data-cache-empty-before="true"]')).toContainText('IDs=[], positions=[], K=[], V=[] are empty metadata');
  await expect(view(lab).locator('[data-cache-row^="growth0_Before"]')).toHaveCount(0);
  for (let i = 0; i < 3; i++) {
    await path(lab, result, `growth${i}`, true, i, i, 2);
    if (i) { await expect(view(lab).locator('[data-cache-empty-before]')).toHaveCount(0); await cacheRows(lab, result, `growth${i}_Before`); }
    await cacheRows(lab, result, `growth${i}_After`);
    await operations(table(view(lab), 'IV-48 actual retained-copy calculation'), [step(result, `growth${i}_append`)]);
    const count = step(result, `growth_count_${i}`), row = table(view(lab), 'IV-48 actual growth work').locator('tbody tr').nth(i);
    await expect(row.locator('th,td')).toHaveText([String(i), `${i === 1 ? 'b / ID98' : 'a / ID97'}`, '1', String(i + 1), String(count.outputs.cachedScoreCells), 'true']);
  }
  await comparisons(lab, result);
  for (let query = 0; query < 3; query++) await path(lab, result, 'reference', false, query, 2, 2);
  await path(lab, result, 'reference', false, 0, 2, 2);
  await expect(view(lab).locator('[data-cache-path="reference"] [data-cache-key="2"] td').nth(3)).toHaveText('false — masked');
  await operations(table(view(lab), 'IV-48 complete tokenizer evidence'), result.steps.filter(item => item.id.startsWith('tokenizer_')));
  await rawSources(page, 48);
});

test('IV48 SCENARIO exactly five three-option questions, literal IDs/answers and live N/V/shape/work/evidence/counterexample — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-48', slug);
  for (const patch of [{ text: 'aba', merges: 0 }, { text: 'a', merges: 0 }, { text: 'ab', merges: 1 }, { text: 'abab', merges: 2 }, { text: 'aaa', merges: 0 }]) {
    await edit(lab, patch); await cleared(lab);
    const result = defined(deriveIV48({ ...initial, ...patch })), actual = exercisesIV48(result), o = result.outputs, last = `growth${o.observedTokens - 1}`;
    expect(actual.map(item => item.id)).toEqual(ids); expect(actual.map(item => item.answer)).toEqual(answers); await expect(questions(lab)).toHaveCount(5);
    expect(actual[0].prompt).toBe('Which past tensors does this one-layer KV cache retain?');
    expect(actual[0].options[0]).toBe('Already rotated keys and unrotated values, in observed-prefix order');
    expect(actual[1].prompt).toBe(`The current record has N=${o.observedTokens} observed tokens and V=${o.classCount} active classes. Which final-append shapes are actually saved?`);
    expect(actual[1].options[1]).toBe(`Q=${JSON.stringify(tensor(result, `${last}_RotatedQHeads`).shape)}, K=${JSON.stringify(tensor(result, `${last}_AfterKeys`).shape)}, attention P=${JSON.stringify(tensor(result, `${last}_Attentionprobabilities`).shape)}, class P=${JSON.stringify(tensor(result, `${last}_ChoiceP`).shape)}`);
    expect(actual[1].explanation).toContain(`Logits has shape ${JSON.stringify(tensor(result, `${last}_Logits`).shape)}`);
    expect(actual[2].options[2]).toBe(`Cached rows=${o.cachedQueryRows}, reference rows=${o.referenceQueryRows}, harness rows=${o.actualHarnessRows}; cached score cells=${o.cachedScoreCells}, reference score cells=${o.referenceScoreCells}`);
    expect(actual[3].prompt).toBe(`The saved final winner is ID${o.lastNextID}, probability=${o.lastNextProbability}; YMaxError=${o.YMaxError}, PMaxError=${o.PMaxError}. What do these values establish?`);
    expect(actual[3].explanation).toContain(`K=${o.KMaxError}, V=${o.VMaxError}, attention=${o.AttentionMaxError} and logits=${o.LogitsMaxError}`);
    expect(actual[4].options[1]).toBe('Yes: identical unrotated V rows can give the same weighted value despite different scores; inspect rotated K and scores too');
    for (const [i, source] of actual.entries()) await grade(lab, source, i);
  }
});

test('IV48 SCENARIO matching growth2/full query2, explicit older query0, clamps and preserved grades/trace/raw — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-48', slug), result = defined(deriveIV48(initial)), source = exercisesIV48(result)[0];
  await picker(lab).selectOption('1'); await grade(lab, source, 0);
  const before = await state(lab), selected = await lab.locator('[data-selected-step]').getAttribute('data-selected-step');
  await lab.locator('#IV-48-prefix').selectOption('2'); await lab.locator('#IV-48-path').selectOption('reference');
  await expect(lab.locator('#IV-48-query')).toHaveValue('2');
  await lab.locator('#IV-48-query').selectOption('0'); await expect(lab.locator('#IV-48-query')).toHaveValue('0');
  await lab.locator('#IV-48-path').selectOption('cached'); await expect(lab.locator('#IV-48-query')).toHaveValue('2');
  await lab.locator('#IV-48-path').selectOption('reference'); await expect(lab.locator('#IV-48-query')).toHaveValue('2');
  await path(lab, result, 'growth2', true, 2, 2, 2); await path(lab, result, 'reference', false, 2, 2, 2);
  await expect(question(lab, source.id).getByRole('status')).toHaveText(`Correct. ${source.explanation}`);
  expect(await state(lab)).toEqual(before); await expect(picker(lab)).toHaveValue('1'); await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', selected!);
  await edit(lab, { text: 'ababaa', merges: 2 }); await cleared(lab); await lab.locator('#IV-48-class').selectOption('4');
  await lab.locator('#IV-48-prefix').selectOption('2'); await lab.locator('#IV-48-query').selectOption('2'); await lab.locator('#IV-48-key').selectOption('2');
  await edit(lab, { text: 'a', merges: 0 }); await cleared(lab);
  for (const key of ['prefix', 'query', 'key']) await expect(lab.locator(`#IV-48-${key}`)).toHaveValue('0'); await expect(lab.locator('#IV-48-class')).toHaveValue('2');
  await expect(lab.locator('#IV-48-class option')).toHaveCount(3);
  await reset(lab, initial); await gradeInvalidation(lab, initial, source);
});

test('IV48 SCENARIO all 26 numeric controls actually bind model/trace including inactive parameters — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-48', slug); await controls(lab, initial, cacheGrowthControls);
  for (const spec of cacheGrowthControls) {
    const value = spec.key === 'merges' ? 1 : .25;
    await edit(lab, { [spec.key]: value }); await cleared(lab);
    const expected = defined(deriveIV48({ ...initial, [spec.key]: value }));
    expect(await state(lab)).toEqual({ ...initial, [spec.key]: value }); expect(step(expected, 'setup').inputs[spec.key]).toBe(value);
    await projection(lab, expected); await path(lab, expected, 'growth0', true, 0, 0, 0);
    await reset(lab, initial);
  }
});

test('IV48 SCENARIO invalid every numeric draft, inactive fields and exact Unicode/byte/context priority — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-48', slug); await grade(lab, exercisesIV48(defined(deriveIV48(initial)))[0], 0);
  await invalidInputs(lab, initial, cacheGrowthControls);
  // DOM rejects invalid drafts before derive; valid numeric controls preserve strict raw text guards.
  await edit(lab, { e40: '3', u04: '-3', b4: '5', text: '' });
  await unavailable(lab, 'E[4,0]'); await edit(lab, { e40: 1 }); await unavailable(lab, 'U[0,4]');
  await edit(lab, { u04: 0 }); await unavailable(lab, 'Bias[4]'); await edit(lab, { b4: 0 }); await unavailable(lab, 'An empty prompt');
  await reset(lab, initial);
});

test('IV48 SCENARIO learned merges, six-byte maximum and all-a transfer retain actual six-family operands — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-48', slug);
  for (const patch of [{ text: 'ab', merges: 1 }, { text: 'abab', merges: 2 }, { text: 'aaa', merges: 0 }, { text: 'ababaa', merges: 2 }]) {
    await edit(lab, patch); const result = defined(deriveIV48({ ...initial, ...patch }));
    if (patch.text === 'ababaa') { expect(result.steps).toHaveLength(431); expect(result.tensors).toHaveLength(325); expect(values(result, 'ObservedIDs')).toEqual([257, 97, 97]); }
    if (patch.text === 'abab') expect(values(result, 'ObservedIDs')).toEqual([257]);
    if (patch.text === 'ab') expect(values(result, 'ObservedIDs')).toEqual([256]);
    if (patch.text === 'aaa') {
      expect(values(result, 'growth2_AfterValues')).toEqual([...values(result, 'growth0_AfterValues'), ...values(result, 'growth0_AfterValues'), ...values(result, 'growth0_AfterValues')]);
      expect(values(result, 'growth2_Attentionscores')[0]).not.toBe(values(result, 'growth2_Attentionscores')[2]);
    }
    expect(result.steps.length).toBeLessThanOrEqual(439); expect(result.tensors.length).toBeLessThanOrEqual(325);
    await projection(lab, result); await comparisons(lab, result);
    const last = result.outputs.observedTokens - 1; await path(lab, result, `growth${last}`, true, last, last, result.outputs.classCount - 1);
    await operations(table(view(lab), 'IV-48 complete tokenizer evidence'), result.steps.filter(item => item.id.startsWith('tokenizer_')));
  }
});

test('IV48 SCENARIO native editing/radio/select keyboard focus, described errors and captioned table regions — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-48', slug); await controls(lab, initial, cacheGrowthControls);
  const field = control(lab, 'e00'); await field.focus(); await field.press('ControlOrMeta+A'); await field.pressSequentially('0.25');
  await expect(field).toHaveValue('0.25'); await expect(field).toBeFocused(); await field.press('Tab'); await expect(control(lab, 'e01')).toBeFocused();
  await field.fill('3'); expect(await field.evaluate(element => (element as HTMLInputElement).validity.rangeOverflow)).toBe(true); await unavailable(lab, 'E[0,0]');
  await reset(lab, initial); await control(lab, 'merges').focus(); await control(lab, 'merges').press('ArrowDown'); await control(lab, 'merges').press('Enter'); await expect(control(lab, 'merges')).toHaveValue('1');
  await picker(lab).focus(); await picker(lab).press('ArrowDown'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('1');
  const source = exercisesIV48(defined(deriveIV48({ ...initial, merges: 1 })))[0], radio = question(lab, source.id).getByRole('radio').nth(0);
  await radio.focus(); await radio.press('Space'); await expect(radio).toBeChecked(); await expect(radio).toBeFocused();
  const result = defined(deriveIV48({ ...initial, merges: 1 })); await path(lab, result, 'growth1', true, 1, 1, 3);
  const current = step(result, 'growth1_readout_3'); await frame(lab, current, result.steps.indexOf(current));
  await expect(view(lab).locator('[data-cache-selected-step]')).toHaveAttribute('data-cache-selected-step', current.id);
  const selectedTable = table(view(lab).locator('[data-cache-path="growth1"]'), 'growth1 selected readout and stable class normalization');
  await expect(selectedTable.locator(`[data-cache-step="${current.id}"]`)).toHaveAttribute('aria-current', 'true');
  await nativeTables(lab);
});
