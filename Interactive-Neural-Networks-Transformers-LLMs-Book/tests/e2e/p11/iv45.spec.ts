import { test, expect } from '@playwright/test';
import { DEFAULT_IV45, deriveIV45 } from '../../../src/parts/p11/model/iv45';
import { exercisesIV45 } from '../../../src/parts/p11/IV45Lab';
import { choiceControls } from '../../../src/parts/p11/a_controls';
import { choice45, cleared, control, defined, edit, exercise, frame45, openLab, picker, question, questions, rawSources, record45, reset, scrollRegions, state, tensor, unavailable, values, view45 } from './a_support';

// SOURCE ONLY — do not import/discover/run during the FluxGeo resource hold.
test.setTimeout(180_000);
const initial = { ...DEFAULT_IV45 }, slug = 'from-logits-to-the-next-token';
const ids = ['logit-probability-greedy', 'live-active-storage-shapes', 'live-stable-normalization', 'live-logit-tie-rule', 'minimum-positive-logit-transfer'];
const answers = [1, 2, 0, 2, 1];

test('IV45 default ordered full record, actual stable arithmetic/trace and two raw sources — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-45', slug), result = defined(deriveIV45(initial));
  expect(await state(lab)).toEqual(initial); expect(Object.keys(await state(lab))).toEqual(['V', 'z0', 'z1', 'z2', 'z3', 'z4']);
  expect(result.steps).toHaveLength(11); expect(result.tensors).toHaveLength(12);
  expect(result.outputs).toMatchObject({ nextID: 97, nextRow: 0, classCount: 3, rawLogitCount: 5 });
  expect(values(result, 'RawZ')).toEqual([1, 0, 0, 0, 0]); expect(values(result, 'ClassIDs')).toEqual([97, 98, 512]);
  expect(values(result, 'Shifted')).toEqual([0, -1, -1]);
  await record45(lab, result); await choice45(lab, result);
  for (const step of result.steps) await frame45(lab, result, step.id);
  await expect(view45(lab).locator('[data-step][aria-current="true"]')).toHaveCount(0); // finish is a trace frame, not a displayed class operation.
  await rawSources(page, ['p11/iv45.py', 'p11/choice_reference.py']);
});

test('IV45 all five actual prompts/options/corrections; live V3/V4/V5 and unique/tied maximum branches — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-45', slug);
  for (const patch of [
    { V: 3, z0: 1, z1: 0, z2: 0, z3: 0, z4: 0 },
    { V: 4, z0: 0, z1: 2, z2: 0, z3: 0, z4: 0 },
    { V: 5, z0: 0, z1: 0, z2: 1, z3: 1, z4: 0 },
  ]) {
    await edit(lab, patch); await cleared(lab);
    const result = defined(deriveIV45(patch)), actual = exercisesIV45(result), o = result.outputs;
    expect(actual.map(q => q.id)).toEqual(ids); expect(actual.map(q => q.answer)).toEqual(answers);
    expect(actual[1].options[2]).toBe(`RawZ[5], ClassIDs[${patch.V}], Z[${patch.V}] and P[${patch.V}]; inactive logits remain raw metadata only`);
    const exp = result.steps.find(step => step.id === `choice_exp_${o.nextRow}`)!;
    expect(actual[2].prompt).toContain(`logit=${exp.inputs.logit}, max=${exp.inputs.max}, shifted=${exp.outputs.shifted}, term=${exp.outputs.term}`);
    expect(actual[3].prompt).toContain(patch.V === 5 ? 'At least two classes share the highest computed logit.' : 'There is one highest computed input logit.');
    expect(actual[3].options[2]).toContain(`compact row${o.nextRow}, public ID${o.nextID}`);
    await expect(questions(lab)).toHaveCount(5);
    for (const [i, q] of actual.entries()) await exercise(lab, q, i);
  }
  await reset(lab, initial); await cleared(lab);
});

test('IV45 inspection preserves grades and clamps V; trace, raw edits, invalid drafts and reset clear grades — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-45', slug), result = defined(deriveIV45(initial)), source = exercisesIV45(result)[2];
  await exercise(lab, source, 2); await lab.locator('#IV-45-class').selectOption('2');
  await expect(question(lab, `IV-45-${source.id}`).getByRole('status')).toHaveText(`Correct. ${source.explanation}`);
  await expect(question(lab, `IV-45-${source.id}`).locator('legend')).toHaveText(`3. ${source.prompt}`);
  await edit(lab, { V: 5 }); await cleared(lab); await lab.locator('#IV-45-class').selectOption('4');
  await edit(lab, { V: 3 }); await expect(lab.locator('#IV-45-class')).toHaveValue('2'); await cleared(lab);
  await exercise(lab, source, 2); await frame45(lab, result, 'choice_normalize'); await cleared(lab);
  await exercise(lab, source, 2); await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await cleared(lab);
  await exercise(lab, source, 2); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await cleared(lab);
  await exercise(lab, source, 2); await edit(lab, { z0: 2 }); await cleared(lab); await expect(picker(lab)).toHaveValue('0');
  await exercise(lab, exercisesIV45(defined(deriveIV45({ ...initial, z0: 2 })))[2], 2);
  await reset(lab, initial); await cleared(lab);
  await exercise(lab, source, 2); await edit(lab, { z4: '' }); await unavailable(lab, 'Raw logit z4');
  await edit(lab, { z4: 0 }); await cleared(lab); await expect(picker(lab)).toHaveValue('0'); await record45(lab, result);
});

test('IV45 inactive raw storage is validated and never padded into P; activation changes actual classes — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-45', slug), original = defined(deriveIV45(initial));
  await edit(lab, { z4: 40 });
  const inactive = defined(deriveIV45({ ...initial, z4: 40 }));
  for (const id of ['Z', 'P', 'NextRow', 'NextID', 'NextProbability']) expect(values(inactive, id)).toEqual(values(original, id));
  expect(values(inactive, 'RawZ')).toEqual([1, 0, 0, 0, 40]);
  await record45(lab, inactive); await choice45(lab, inactive);
  await expect(view45(lab).locator('[data-choice-class="4"]')).toContainText('No probability');
  await edit(lab, { V: 5 });
  const active = defined(deriveIV45({ ...initial, V: 5, z4: 40 })); expect(active.outputs.nextID).toBe(257);
  expect(tensor(active, 'P').shape).toEqual([5]); await record45(lab, active); await choice45(lab, active);
  await reset(lab, initial);
  for (const raw of ['', '41', '-41', '1e309']) {
    await exercise(lab, exercisesIV45(original)[0], 0);
    await edit(lab, { z4: raw }); await unavailable(lab, 'Raw logit z4 — abab / ID257 (active only when V>=5): enter a finite number from -40 to 40.');
    if (raw !== '1e309') await expect(control(lab, 'z4')).toHaveValue(raw); // Native number inputs may sanitize overflow to empty.
    await reset(lab, initial); await cleared(lab);
  }
  await control(lab, 'V').evaluate(select => { select.appendChild(new Option('invalid fractional V', '3.5')); (select as HTMLSelectElement).value = '3.5'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  await unavailable(lab, 'Active class count V (compact prefix): choose'); await reset(lab, initial);
});

test('IV45 uniform compact tie and EOS512 before smaller public ID256 bind saved decision — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-45', slug), uniform = { V: 5, z0: 0, z1: 0, z2: 0, z3: 0, z4: 0 };
  await edit(lab, uniform); const equal = defined(deriveIV45(uniform));
  expect(values(equal, 'P')).toEqual([.2, .2, .2, .2, .2]); expect(equal.outputs.nextID).toBe(97);
  expect(values(equal, 'Terms')).toEqual([1, 1, 1, 1, 1]);
  expect(equal.steps.find(step => step.id === 'choice_normalize')!.outputs).toMatchObject({ running0: 1, running1: 2, running2: 3, running3: 4, running4: 5, denominator: 5 });
  await record45(lab, equal); await choice45(lab, equal);
  const patch = { ...uniform, z2: 1, z3: 1 }; await edit(lab, patch);
  const tie = defined(deriveIV45(patch)); expect(tie.outputs).toMatchObject({ nextRow: 2, nextID: 512 });
  expect(values(tie, 'ClassIDs')).toEqual([97, 98, 512, 256, 257]);
  expect(values(tie, 'P')[2]).toBe(values(tie, 'P')[3]);
  await record45(lab, tie); await choice45(lab, tie); await frame45(lab, tie, 'choice_argmax');
  await expect(view45(lab).locator('[data-step][aria-current="true"]')).toHaveAttribute('data-step', 'choice_argmax');
  await exercise(lab, exercisesIV45(tie)[3], 3);
});

test('IV45 MIN_VALUE raw-logit winner survives tied stored P and thin positive tails survive formatting — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-45', slug), minimum = { ...initial, z0: 0, z1: Number.MIN_VALUE };
  await edit(lab, { z0: 0, z1: '5e-324' });
  const tiny = defined(deriveIV45(minimum)); expect(tiny.outputs).toMatchObject({ nextRow: 1, nextID: 98 });
  expect(values(tiny, 'Z')).toEqual([0, Number.MIN_VALUE, 0]);
  expect(values(tiny, 'P')).toEqual([1 / 3, 1 / 3, 1 / 3]);
  await expect(control(lab, 'z1')).toHaveValue('5e-324');
  await record45(lab, tiny); await choice45(lab, tiny);
  const actual = exercisesIV45(tiny); expect(actual[3].prompt).toContain('There is one highest computed input logit.');
  await exercise(lab, actual[3], 3); await exercise(lab, actual[4], 4);
  await edit(lab, { z0: -40, z1: 40, z2: -40 });
  const thin = defined(deriveIV45({ ...initial, z0: -40, z1: 40, z2: -40 }));
  expect(values(thin, 'Shifted')).toEqual([-80, 0, -80]);
  for (const c of [0, 2]) { expect(values(thin, 'P')[c]).toBeGreaterThan(0); expect(values(thin, 'P')[c]).toBeLessThan(Number.EPSILON); }
  expect(thin.outputs.nextID).toBe(98); await record45(lab, thin); await choice45(lab, thin);
  for (const c of [0, 2]) await expect(view45(lab).locator(`[data-choice-class="${c}"] td`).nth(5)).toHaveText(String(values(thin, 'P')[c]));
});

test('IV45 native labelled keyboard controls, radio feedback, trace navigation and scroll regions — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-45', slug);
  await expect(lab.locator('textarea')).toHaveCount(0);
  for (const spec of choiceControls) {
    await expect(control(lab, spec.key)).toHaveAccessibleName(spec.label); await expect(control(lab, spec.key)).toHaveAttribute('id', `IV-45-${spec.key}`);
    if (spec.choices) await expect(control(lab, spec.key).locator('option')).toHaveText(spec.choices.map(option => option.label));
    else { await expect(control(lab, spec.key)).toHaveAttribute('type', 'number'); await expect(control(lab, spec.key)).toHaveAttribute('step', 'any'); await expect(control(lab, spec.key)).toHaveAttribute('min', '-40'); await expect(control(lab, spec.key)).toHaveAttribute('max', '40'); }
  }
  await control(lab, 'z1').focus(); await control(lab, 'z1').press('ControlOrMeta+A'); await control(lab, 'z1').pressSequentially('2');
  await expect(control(lab, 'z1')).toHaveValue('2'); await expect(control(lab, 'z1')).toBeFocused();
  await control(lab, 'z1').press('Tab'); await expect(control(lab, 'z2')).toBeFocused();
  await control(lab, 'V').focus(); await control(lab, 'V').press('ArrowDown'); await control(lab, 'V').press('Enter'); await expect(control(lab, 'V')).toHaveValue('4');
  await lab.locator('#IV-45-class').focus(); await lab.locator('#IV-45-class').press('End'); await lab.locator('#IV-45-class').press('Enter'); await expect(lab.locator('#IV-45-class')).toHaveValue('3');
  const result = defined(deriveIV45({ ...initial, V: 4, z1: 2 })), q = exercisesIV45(result)[0];
  const group = question(lab, `IV-45-${q.id}`), correct = group.getByRole('radio').nth(q.answer);
  await correct.focus(); await correct.press('Space'); await expect(correct).toBeChecked(); await expect(group.getByRole('status')).toHaveText(`Correct. ${q.explanation}`);
  await picker(lab).focus(); await picker(lab).press('ArrowDown'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('1'); await cleared(lab);
  const previous = lab.getByRole('button', { name: 'Previous step', exact: true }); await previous.focus(); await previous.press('Enter'); await expect(picker(lab)).toHaveValue('0');
  await choice45(lab, result); await scrollRegions(view45(lab), 45);
  const resetButton = lab.getByRole('button', { name: 'Reset example', exact: true }); await resetButton.focus(); await resetButton.press('Enter');
  expect(await state(lab)).toEqual(initial); await cleared(lab); await expect(picker(lab)).toHaveValue('0');
});
