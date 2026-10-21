import { test, expect } from '@playwright/test';
import { DEFAULT_IV46, deriveIV46 } from '../../../src/parts/p11/model/iv46';
import { exercisesIV46 } from '../../../src/parts/p11/IV46Lab';
import { samplingControls } from '../../../src/parts/p11/b_controls';
import { cleared, control, defined, edit, exercise, frame, invalidChoice, nativeControls, openLab, picker, question, questions, rawSources, record46, reset, sampling, scrollRegions, state, tensor, unavailable, values, view46 } from './b_support';

// SOURCE ONLY — no imports, discovery or execution authorized during the resource hold.
test.setTimeout(240_000);
const initial = { ...DEFAULT_IV46 }, slug = 'temperature-top-k-and-nucleus-sampling';
const ids = ['sampling-order', 'live-filter-shapes', 'live-cdf-and-rng', 'live-score-public-order', 'half-open-boundary-transfer'];
const answers = [1, 2, 0, 2, 1];

test('IV46 default full ordered record, every trace operand and final three raw panels — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug), result = defined(deriveIV46(initial));
  expect(await state(lab)).toEqual(initial);
  expect(Object.keys(await state(lab))).toEqual(['V', 'z0', 'z1', 'z2', 'z3', 'z4', 'temperature', 'topK', 'topP', 'seed']);
  // Adopted manual counts, not measured runtime evidence.
  expect(result.steps).toHaveLength(21); expect(result.tensors).toHaveLength(40);
  expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['sampledID', 'sampledProbability', 'candidateCount', 'nextSeed']);
  expect(result.outputs).toMatchObject({ sampledID: 97, candidateCount: 3, nextSeed: 1013904223, drawCount: 1, fallback: 0 });
  expect(values(result, 'RawZ')).toEqual([1, 0, 0, 0, 0]); expect(values(result, 'RankIDs')).toEqual([97, 98, 512]);
  expect(values(result, 'CDFIDs')).toEqual([97, 98, 512]); expect(result.outputs.sampledProbability).toBe(values(result, 'FinalP')[0]);
  await record46(lab, result); await sampling(lab, result);
  for (const step of result.steps) await frame(lab, result, step.id);
  await expect(view46(lab).locator('[data-step][aria-current="true"]')).toHaveCount(0); // finish is outside the sampler table.
  await rawSources(page, ['p11/iv46.py', 'p11/sampling_reference.py', 'p11/choice_reference.py']);
});

test('IV46 all five stable question IDs, every wrong/right option and tied/distinct live feedback — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug);
  for (const patch of [
    { ...initial },
    { ...initial, V: 4, z0: 3, z1: 2, z2: 1, z3: -1, topK: 2, topP: .6 },
    { ...initial, V: 5, z0: 0, z1: 0, z2: 1, z3: 1, topK: 1 },
  ]) {
    await edit(lab, patch); await cleared(lab);
    const result = defined(deriveIV46(patch)), actual = exercisesIV46(result), o = result.outputs;
    expect(actual.map(q => q.id)).toEqual(ids); expect(actual.map(q => q.answer)).toEqual(answers);
    expect(actual[1].options[2]).toBe(`RawZ[5], BaseP/TopKP/FinalP[${o.classCount}], TopKRunning[${o.topK}] and CDFIDs[${o.candidateCount}]; retained masses are ${o.topKMass} then ${o.finalMass}`);
    expect(actual[2].prompt).toContain(`seed=${o.initialSeed}, nextSeed=${o.nextSeed}, u=${o.uniform}`);
    expect(actual[2].prompt).toContain(`cumulative=${JSON.stringify(values(result, 'CDFRunning'))}`);
    expect(actual[2].explanation).toContain('fallback=0');
    expect(actual[3].prompt).toContain(patch.V === 4 ? 'All computed scaled scores are distinct.' : 'At least one exact score tie is present.');
    expect(actual[3].options[2]).toContain(`FinalP[${o.sampledRow}]=${values(result, 'FinalP')[o.sampledRow]}`);
    await expect(questions(lab)).toHaveCount(5); await expect(lab.locator('fieldset[data-question]')).toHaveCount(0);
    for (const [i, q] of actual.entries()) await exercise(lab, q, i);
  }
  // Feedback-only branch probe: NOT a valid numerical witness, fixture or DOM injection.
  // No reachable fallback1 state is claimed; only the corrective-text function receives a marker.
  const base = defined(deriveIV46(initial));
  const fallbackText = exercisesIV46({ ...base, outputs: { ...base.outputs, fallback: 1 } })[2];
  expect(fallbackText.answer).toBe(0); expect(fallbackText.options[0]).toContain('using the recorded last-positive fallback');
  expect(fallbackText.explanation).toContain('fallback=1 selects the actual last positive entry');
  await reset(lab, initial); await cleared(lab);
});

test('IV46 all ten native raw fields edit actual saved inputs without inspector mutation — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug), current: Record<string, number> = { ...initial };
  const changes = { V: 5, z0: -.75, z1: .5, z2: -1, z3: 1.25, z4: -.25, temperature: 2, topK: 4, topP: .8, seed: 4294967295 };
  expect(Object.keys(changes)).toEqual(Object.keys(initial));
  for (const [key, value] of Object.entries(changes)) {
    await edit(lab, { [key]: value }); current[key] = value;
    expect(await state(lab)).toEqual(current); await expect(control(lab, key)).toHaveValue(String(value));
    await expect(picker(lab)).toHaveValue('0'); await cleared(lab);
  }
  const result = defined(deriveIV46(current)); await record46(lab, result); await sampling(lab, result);
  await reset(lab, initial); await record46(lab, defined(deriveIV46(initial)));
});

test('IV46 inspector grades persist and shape clamps; trace/raw/reset clear and invalid unmount resets view — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug), result = defined(deriveIV46(initial)), q = exercisesIV46(result)[2];
  await exercise(lab, q, 2); await lab.locator('#IV-46-class').selectOption('2');
  await expect(question(lab, `IV-46-${q.id}`).getByRole('status')).toHaveText(`Correct. ${q.explanation}`);
  await expect(question(lab, `IV-46-${q.id}`).locator('legend')).toHaveText(`3. ${q.prompt}`);
  await edit(lab, { V: 5 }); await lab.locator('#IV-46-class').selectOption('4');
  await edit(lab, { V: 3 }); await expect(lab.locator('#IV-46-class')).toHaveValue('2'); await cleared(lab);
  await exercise(lab, q, 2); await frame(lab, result, 'sample_cdf'); await cleared(lab);
  await exercise(lab, q, 2); await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await cleared(lab);
  await exercise(lab, q, 2); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await cleared(lab);
  await exercise(lab, q, 2); await edit(lab, { z0: 2 }); await cleared(lab); await expect(picker(lab)).toHaveValue('0');
  await exercise(lab, exercisesIV46(defined(deriveIV46({ ...initial, z0: 2 })))[2], 2);
  await reset(lab, initial); await cleared(lab); await expect(lab.locator('#IV-46-class')).toHaveValue('2');
  await exercise(lab, q, 2); await edit(lab, { z4: '' }); await unavailable(lab, 'Raw logit z4');
  await edit(lab, { z4: 0 }); await cleared(lab); await expect(lab.locator('#IV-46-class')).toHaveValue('0');
  await expect(picker(lab)).toHaveValue('0'); await record46(lab, result);
});

test('IV46 inactive validated raw slots stay metadata until explicitly activated — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug), original = defined(deriveIV46(initial));
  await edit(lab, { z3: -40, z4: 40 }); const inactive = defined(deriveIV46({ ...initial, z3: -40, z4: 40 }));
  for (const id of ['InputLogits', 'BaseP', 'TopKP', 'FinalP', 'SampledID', 'RNGState']) expect(values(inactive, id)).toEqual(values(original, id));
  expect(values(inactive, 'RawZ')).toEqual([1, 0, 0, -40, 40]);
  await record46(lab, inactive); await sampling(lab, inactive); await expect(view46(lab).locator('[data-sampling-class="4"]')).toHaveCount(0);
  await edit(lab, { V: 5, topK: 1 }); const active = defined(deriveIV46({ ...initial, V: 5, z3: -40, z4: 40, topK: 1 }));
  expect(active.outputs.sampledID).toBe(257); expect(tensor(active, 'FinalP').shape).toEqual([5]);
  await record46(lab, active); await sampling(lab, active);
});

test('IV46 public-ID exact ties differ from compact greedy and uniform k3 keeps compact013 — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug), equal = { ...initial, V: 5, z0: 0, topK: 3 };
  await edit(lab, equal); const uniform = defined(deriveIV46(equal));
  expect(values(uniform, 'RankIDs')).toEqual([97, 98, 256, 257, 512]);
  expect(values(uniform, 'TopKMask')).toEqual([1, 1, 0, 1, 0]); expect(values(uniform, 'CDFIDs')).toEqual([97, 98, 256]);
  expect(values(uniform, 'FinalP')[2]).toBe(0); expect(values(uniform, 'FinalP')[4]).toBe(0);
  await record46(lab, uniform); await sampling(lab, uniform);
  const tied = { ...equal, z2: 1, z3: 1, topK: 1 }; await edit(lab, tied); const result = defined(deriveIV46(tied));
  expect(result.outputs).toMatchObject({ baseGreedyRow: 2, baseGreedyID: 512, sampledRow: 3, sampledID: 256, sampledProbability: 1, candidateCount: 1, drawCount: 1, nextSeed: 1013904223 });
  expect(values(result, 'RankIDs').slice(0, 2)).toEqual([256, 512]); await record46(lab, result); await sampling(lab, result);
});

test('IV46 top-p visits include first crossing, exact equality and p1 all-k tail — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug);
  for (const [p, count] of [[Number.MIN_VALUE, 1], [.5, 2], [.50001, 3], [1, 4]]) {
    const raw = { ...initial, V: 4, z0: 0, topK: 4, topP: p }; await edit(lab, raw);
    const result = defined(deriveIV46(raw)); expect(result.outputs.candidateCount).toBe(count);
    expect(values(result, 'NucleusCompact')).toEqual([0, 1, 3, 2].slice(0, count));
    expect(values(result, 'NucleusRunning')).toEqual([.25, .5, .75, 1].slice(0, count));
    expect(values(result, 'NucleusCrossed')[count - 1]).toBe(1); expect(values(result, 'NucleusContinue')[count - 1]).toBe(0);
    await record46(lab, result); await sampling(lab, result);
  }
  // Filtering order matters: with reset logits and k2, normalized first mass exceeds 2/3.
  const raw = { ...initial, topK: 2, topP: 2 / 3 }; await edit(lab, raw); const ordered = defined(deriveIV46(raw));
  expect(values(ordered, 'BaseP')[0]).toBeLessThan(raw.topP); expect(values(ordered, 'TopKP')[0]).toBeGreaterThan(raw.topP);
  expect(ordered.outputs.candidateCount).toBe(1); await record46(lab, ordered); await sampling(lab, ordered);
});

test('IV46 exact half-open seed2782269413 boundary and uint32 endpoints bind one real draw — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug), raw = { ...initial, z0: 0, z2: -1, topK: 2, seed: 2782269413 };
  await edit(lab, raw); const half = defined(deriveIV46(raw));
  expect(half.outputs).toMatchObject({ uniform: .5, nextSeed: 2147483648, sampledID: 98, sampledRow: 1, selectedCDFIndex: 1, fallback: 0, drawCount: 1 });
  expect(values(half, 'FinalP')).toEqual([.5, .5, 0]); expect(values(half, 'CDFIDs')).toEqual([97, 98]); expect(values(half, 'CDFRunning')).toEqual([.5, 1]);
  expect(values(half, 'RNGState')).toEqual([2782269413, 2147483648]);
  expect(half.steps.find(step => step.id === 'sample_select')!.outputs).toMatchObject({ positive0: 1, below0: 0, take0: 0, positive1: 1, below1: 1, take1: 1 });
  await record46(lab, half); await sampling(lab, half); await frame(lab, half, 'sample_select');
  for (const [seed, next, uniform] of [[634785765, 0, 0], [4294967295, 1012239698, 1012239698 / 4294967296]]) {
    await edit(lab, { seed, topK: 1 }); const result = defined(deriveIV46({ ...raw, seed, topK: 1 }));
    expect(result.outputs).toMatchObject({ candidateCount: 1, sampledProbability: 1, drawCount: 1, nextSeed: next, uniform, fallback: 0 });
    expect(values(result, 'RNGState')).toEqual([seed, next]);
    if (seed === 4294967295) expect(values(result, 'RNGArithmetic')).toEqual([-1664525, 1013904223, 1012239698]);
    await record46(lab, result); await sampling(lab, result);
  }
});

test('IV46 p1 preserves tiny positive raw tails and ranking follows computed scaled scores — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug), raw = { ...initial, z0: 40, z1: -40, z2: -40, temperature: .25 };
  await edit(lab, raw); const thin = defined(deriveIV46(raw));
  expect(values(thin, 'ScaledLogits')).toEqual([160, -160, -160]); expect(values(thin, 'BaseShifted')).toEqual([0, -320, -320]);
  expect(values(thin, 'NucleusCompact')).toEqual([0, 1, 2]); expect(values(thin, 'NucleusCrossed')).toEqual([1, 1, 1]);
  expect(values(thin, 'NucleusContinue')).toEqual([1, 1, 0]); expect(thin.outputs.candidateCount).toBe(3);
  for (const c of [1, 2]) { expect(values(thin, 'FinalP')[c]).toBeGreaterThan(0); expect(values(thin, 'FinalP')[c]).toBeLessThan(Number.EPSILON); }
  await record46(lab, thin); await sampling(lab, thin);
  const tiny = { ...initial, z0: 0, z1: Number.MIN_VALUE, temperature: 4, topK: 1 }; await edit(lab, { ...tiny, z1: '5e-324' });
  const collapsed = defined(deriveIV46(tiny)); expect(values(collapsed, 'InputLogits')).toEqual([0, Number.MIN_VALUE, 0]);
  expect(values(collapsed, 'ScaledLogits')).toEqual([0, 0, 0]); expect(collapsed.outputs.sampledID).toBe(97);
  await record46(lab, collapsed); await sampling(lab, collapsed);
});

test('IV46 native draft and integer/domain faults validate inactive inputs in fixed priority — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-46', slug);
  for (const [key, raw] of [['z0', '41'], ['z1', '-41'], ['z2', '1e309'], ['z3', '41'], ['z4', ''], ['temperature', '0'], ['temperature', '4.01'], ['topK', '0'], ['topK', '6'], ['topP', '0'], ['topP', '1.01'], ['seed', '-1'], ['seed', '4294967296']]) {
    await exercise(lab, exercisesIV46(defined(deriveIV46(initial)))[0], 0);
    await edit(lab, { [key]: raw }); const spec = samplingControls.find(control => control.key === key)!;
    await unavailable(lab, `${spec.label}: enter a finite number from ${spec.min} to ${spec.max}.`);
    if (raw !== '1e309') await expect(control(lab, key)).toHaveValue(raw);
    await reset(lab, initial); await cleared(lab);
  }
  const excessK = deriveIV46({ ...initial, topK: 4 });
  if (excessK.status !== 'unavailable') throw new Error('Expected active-V topK domain fault.');
  expect(excessK.code).toBe('INVALID_INPUT');
  for (const [key, raw, reason] of [['topK', '1.5', 'topK must be an integer'], ['topK', '4', excessK.reason], ['seed', '.5', 'seed must be an unsigned 32-bit integer']]) {
    await edit(lab, { [key]: raw }); await unavailable(lab, reason, 'model'); await reset(lab, initial);
  }
  await invalidChoice(lab, 'V', '3.5'); await edit(lab, { z4: '41' }); await unavailable(lab, 'Active class count V (compact prefix): choose');
  await control(lab, 'V').selectOption('3'); await unavailable(lab, 'Raw logit z4'); await reset(lab, initial);
  await edit(lab, { z4: '41', temperature: '0' }); await unavailable(lab, 'Raw logit z4');
  await edit(lab, { z4: 0 }); await unavailable(lab, 'Temperature τ');
  await reset(lab, initial); await record46(lab, defined(deriveIV46(initial)));
});

test('IV46 native keyboard/radio focus, captioned scroll tables and polite reduced-motion updates — UNRUN', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 390, height: 844 });
  const lab = await openLab(page, 'IV-46', slug); await nativeControls(lab, samplingControls);
  await control(lab, 'z1').focus(); await control(lab, 'z1').press('ControlOrMeta+A'); await control(lab, 'z1').pressSequentially('2');
  await expect(control(lab, 'z1')).toHaveValue('2'); await expect(control(lab, 'z1')).toBeFocused();
  await control(lab, 'z1').press('Tab'); await expect(control(lab, 'z2')).toBeFocused();
  await control(lab, 'V').focus(); await control(lab, 'V').press('ArrowDown'); await control(lab, 'V').press('Enter'); await expect(control(lab, 'V')).toHaveValue('4');
  const result = defined(deriveIV46({ ...initial, V: 4, z1: 2 })), q = exercisesIV46(result)[0];
  const group = question(lab, `IV-46-${q.id}`), radio = group.getByRole('radio').nth(q.answer);
  await radio.focus(); await radio.press('Space'); await expect(radio).toBeChecked(); await expect(group.getByRole('status')).toHaveText(`Correct. ${q.explanation}`);
  await lab.locator('#IV-46-class').focus(); await lab.locator('#IV-46-class').press('End'); await lab.locator('#IV-46-class').press('Enter');
  await expect(lab.locator('#IV-46-class')).toHaveValue('3'); await expect(group.getByRole('status')).toHaveText(`Correct. ${q.explanation}`);
  await picker(lab).focus(); await picker(lab).press('ArrowDown'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('1'); await cleared(lab);
  await sampling(lab, result); await scrollRegions(view46(lab), 46);
  const button = lab.getByRole('button', { name: 'Reset example', exact: true }); await button.focus(); await button.press('Enter');
  expect(await state(lab)).toEqual(initial); await cleared(lab);
});
