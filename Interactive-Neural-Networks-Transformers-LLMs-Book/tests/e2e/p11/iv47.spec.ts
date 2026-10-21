import { test, expect } from '@playwright/test';
import { DEFAULT_IV47, deriveIV47 } from '../../../src/parts/p11/model/iv47';
import { exercisesIV47 } from '../../../src/parts/p11/IV47Lab';
import { generationControls } from '../../../src/parts/p11/b_controls';
import type { TextState } from '../../../src/parts/p09/model/text';
import { cleared, control, definedText, edit, exercise, frame, generation, invalidChoice, nativeControls, openLab, picker, question, questions, rawSources, record47, reset, sample47, state, tensor, textUnits, traceSpeech, unavailable, values, view47 } from './b_support';

// SOURCE ONLY — no imports, discovery or execution authorized during the resource hold.
test.setTimeout(300_000);
const initial = { ...DEFAULT_IV47 }, slug = 'complete-autoregressive-generation-trace';
const ids = ['generation-loop-meaning', 'live-emitted-consumed-work', 'live-selected-probabilities', 'live-stop-and-pending', 'fixed-boundary-repetition-transfer'];
const answers = [0, 2, 1, 0, 2];
// Raw controls, not precomputed model tensors. These factories execute only in the deferred tests.
const zeroReadout = () => Object.fromEntries(Object.keys(initial).filter(key => key.startsWith('u')).map(key => [key, 0]));
const zeroEmbeddings = () => Object.fromEntries(Object.keys(initial).filter(key => key.startsWith('e')).map(key => [key, 0]));
const forceClass = (c: number) => ({ ...zeroReadout(), b0: -4, b1: -4, b2: -4, b3: -4, b4: -4, [`b${c}`]: 4 });

test('IV47 default full ordered record/texts, all trace operands and final eleven raw panels — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug), result = definedText(deriveIV47(initial));
  expect(await state(lab)).toEqual(initial); expect(Object.keys(await state(lab))).toEqual(Object.keys(initial));
  expect(Object.keys(initial)).toHaveLength(33);
  expect(Object.keys(result.outputs).slice(0, 4)).toEqual(['generatedTokens', 'modelCalls', 'workTokens', 'finalSeed']);
  // These are adopted manual source counts, never measured acceptance evidence.
  expect(result.steps).toHaveLength(236); expect(result.tensors).toHaveLength(227);
  expect(result.outputs).toMatchObject({ generatedTokens: 2, modelCalls: 2, workTokens: 3, finalSeed: 1196435762, newTokensConsumed: 1, rngDrawCount: 2, scoreCells: 5, pendingID: 97, pendingPosition: 2, stopCode: 2, cacheUsed: 0, cacheEntries: 0 });
  expect(values(result, 'PromptIDs')).toEqual([97]); expect(values(result, 'Call0InputIDs')).toEqual([97]); expect(values(result, 'Call1InputIDs')).toEqual([97, 97]);
  expect(values(result, 'GeneratedIDs')).toEqual([97, 97]); expect(values(result, 'ResultIDs')).toEqual([97, 97, 97]);
  expect(values(result, 'ConsumedGenerated')).toEqual([1, 0]); expect(values(result, 'CallLengths')).toEqual([1, 2]);
  expect(values(result, 'Call0SampleRNGState')).toEqual([0, 1013904223]); expect(values(result, 'Call1SampleRNGState')).toEqual([1013904223, 1196435762]);
  expect(result.texts.decoded).toBe('aaa'); expect(result.texts.stopReason).toBe('TOKEN_BUDGET');
  expect(result.tensors.some(t => t.id.startsWith('Call2'))).toBe(false); expect(result.steps.some(step => step.id.startsWith('call2_'))).toBe(false);
  expect(values(result, 'Call1RoPEAngles')).toEqual([0, 1]);
  await record47(lab, result); await generation(lab, result, true);
  // Every trace frame binds label/equation/explanation and complete ordered input/output fields.
  for (const step of result.steps) await frame(lab, result, step.id);
  await rawSources(page, ['p11/iv47.py', 'p11/generation_reference.py', 'p11/sampling_reference.py', 'p11/choice_reference.py', 'p10/tiny_reference.py', 'p09/iv39.py', 'p09/bpe_reference.py', 'p09/token_reference.py', 'p06/head_reference.py', 'p07/component_reference.py', 'p07/ffn_reference.py']);
});

test('IV47 all five stable IDs, every wrong/right option and sampling/greedy/EOS/context/budget branches — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug);
  for (const patch of [
    { ...initial },
    { ...initial, strategy: 0 },
    { ...initial, ...forceClass(2), topK: 1, maxNew: 1 },
    { ...initial, ...forceClass(0), text: 'aaa', topK: 1 },
    { ...initial, ...forceClass(0), text: 'aaa', topK: 1, maxNew: 1 },
  ]) {
    await edit(lab, patch); await cleared(lab);
    const result = definedText(deriveIV47(patch)), actual = exercisesIV47(result), o = result.outputs;
    expect(actual.map(q => q.id)).toEqual(ids); expect(actual.map(q => q.answer)).toEqual(answers);
    expect(actual[1].prompt).toContain(`call lengths=${JSON.stringify(values(result, 'CallLengths'))}`);
    expect(actual[1].options[2]).toContain(`generatedTokens=${o.generatedTokens}, modelCalls=${o.modelCalls}, workTokens=${o.workTokens}, newTokensConsumed=${o.newTokensConsumed}`);
    expect(actual[2].prompt).toContain(o.strategy === 1 ? `temperature-base P=${o.selectedTemperatureBaseProbability}, final sampling-policy P=${o.selectedSamplingProbability}` : `finalSeed=${o.finalSeed} and drawCount=0`);
    expect(actual[2].options[1]).toContain(o.strategy === 1 ? 'filtered final-policy P are separate' : 'no sampled probability or RNG draw');
    expect(actual[3].options[0]).toContain(o.stoppedEOS ? 'EOS won' : o.stoppedContext ? 'further observed-prefix call would exceed context3' : 'new-token budget stopped after append');
    expect(actual[3].prompt).toContain(`pending ID${o.pendingID} is at slot${o.pendingPosition}`);
    await expect(questions(lab)).toHaveCount(5); await expect(lab.locator('fieldset[data-question]')).toHaveCount(5);
    for (const [i, q] of actual.entries()) {
      await expect(question(lab, `IV-47-${q.id}`)).toHaveAttribute('data-question', ids[i]);
      await exercise(lab, q, i);
    }
  }
  await reset(lab, initial); await cleared(lab);
});

test('IV47 all thirty-three raw native fields edit complete exact saved state and reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug), current: TextState = { ...initial };
  const changes: TextState = {
    text: 'ab', merges: 2,
    e00: .5, e01: -.25, e10: .75, e11: .25, e20: -.5, e21: .5, e30: -.25, e31: .75, e40: .25, e41: -.5,
    u00: .25, u01: -.5, u02: .75, u03: -.25, u04: .5, u10: -.75, u11: .5, u12: -.25, u13: .25, u14: -.5,
    b0: .5, b1: -.25, b2: -.5, b3: .75, b4: -.75,
    strategy: 0, temperature: 2, topK: 4, topP: .8, seed: 4294967295, maxNew: 1,
  };
  expect(Object.keys(changes)).toEqual(Object.keys(initial));
  for (const [key, value] of Object.entries(changes)) {
    await edit(lab, { [key]: value }); current[key] = value;
    expect(await state(lab)).toEqual(current); await expect(control(lab, key)).toHaveValue(String(value));
    await expect(picker(lab)).toHaveValue('0'); await cleared(lab);
  }
  const result = definedText(deriveIV47(current)); await record47(lab, result); await generation(lab, result);
  await reset(lab, initial); await record47(lab, definedText(deriveIV47(initial)));
});

test('IV47 selected non-greedy a binds all three probabilities at the same actual class — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug);
  const raw = { ...initial, ...zeroEmbeddings(), b1: 1, temperature: 2, topK: 2, topP: 1, seed: 634785765, maxNew: 1 };
  await edit(lab, raw); const result = definedText(deriveIV47(raw)), o = result.outputs;
  expect(values(result, 'Call0Logits')).toEqual([0, 1, 0]); expect(values(result, 'Call0NextIDs')).toEqual([98]);
  expect(values(result, 'GeneratedIDs')).toEqual([97]); expect(values(result, 'SelectedRows')).toEqual([0]);
  expect(o).toMatchObject({ selectedID: 97, rngDrawCount: 1, finalSeed: 0, modelCalls: 1, stoppedBudget: 1 });
  const model = values(result, 'Call0P')[0], base = values(result, 'Call0SampleBaseP')[0], policy = values(result, 'Call0SampleFinalP')[0];
  expect(model).toBeCloseTo(1 / (Math.exp(1) + 2), 14);
  expect(base).toBeCloseTo(1 / (Math.exp(.5) + 2), 14); expect(policy).toBeCloseTo(1 / (Math.exp(.5) + 1), 14);
  expect(model).toBeLessThan(base); expect(base).toBeLessThan(policy); expect(model).not.toBe(values(result, 'Call0NextProbability')[0]);
  for (const [suffix, value] of [['Model', model], ['TemperatureBase', base], ['Sampling', policy]] as const) {
    expect(values(result, `Selected${suffix}Probabilities`)).toEqual([value]);
    expect(o[`selected${suffix}Probability`]).toBe(value); expect(o[`call0Selected${suffix}Probability`]).toBe(value);
    expect(result.steps.find(step => step.id === 'call0_decision')!.outputs[`selected${suffix}Probability`]).toBe(value);
  }
  expect(values(result, 'Call0SampleRNGState')).toEqual([634785765, 0]);
  expect(values(result, 'Call0SampleRankIDs')).toEqual([98, 97, 512]); expect(values(result, 'Call0SampleCDFIDs')).toEqual([97, 98]);
  await record47(lab, result); await generation(lab, result, true);
  await exercise(lab, exercisesIV47(result)[2], 2);
});

test('IV47 greedy retains raw model probability, omits sampler evidence and consumes zero RNG — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug), raw = { ...initial, strategy: 0 };
  await edit(lab, raw); const result = definedText(deriveIV47(raw));
  expect(result.steps).toHaveLength(198); expect(result.tensors).toHaveLength(147);
  expect(result.outputs).toMatchObject({ generatedTokens: 2, rngDrawCount: 0, finalSeed: 0 }); expect(values(result, 'GeneratedIDs')).toEqual([97, 97]);
  await record47(lab, result); await generation(lab, result, true);
  await edit(lab, { temperature: 4, topK: 1, topP: Number.MIN_VALUE, seed: 4294967295 });
  const changed = definedText(deriveIV47({ ...raw, temperature: 4, topK: 1, topP: Number.MIN_VALUE, seed: 4294967295 }));
  expect(changed.outputs).toMatchObject({ finalSeed: 4294967295, rngDrawCount: 0, call0SeedBefore: 4294967295, call0SeedAfter: 4294967295, call1SeedBefore: 4294967295, call1SeedAfter: 4294967295 });
  for (const id of ['GeneratedIDs', 'ResultIDs', 'SelectedModelProbabilities']) expect(values(changed, id)).toEqual(values(result, id));
  expect(changed.tensors.some(t => /Sample|RNG|Uniform|SelectedTemperatureBase|SelectedSampling/.test(t.id))).toBe(false);
  expect(changed.steps.some(step => step.id.includes('_sample_'))).toBe(false);
  expect(Object.keys(changed.outputs).some(key => /SelectedSamplingProbability|SelectedTemperatureBaseProbability|selectedSamplingProbability|selectedTemperatureBaseProbability|Uniform|CandidateCount|Fallback/.test(key))).toBe(false);
  for (const [j, p] of values(changed, 'SelectedModelProbabilities').entries()) { expect(p).toBeGreaterThan(0); expect(p).toBeLessThan(1); expect(p).toBe(values(changed, `Call${j}NextProbability`).at(-1)); }
  await record47(lab, changed); await generation(lab, changed);
});

test('IV47 EOS wins after append over budget/context with no EOS gather or second call — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug);
  for (const strategy of [1, 0]) {
    const raw = { ...initial, ...forceClass(2), text: 'aaa', strategy, topK: 1, maxNew: 1 };
    await edit(lab, raw); const result = definedText(deriveIV47(raw)), o = result.outputs;
    expect(o).toMatchObject({ modelCalls: 1, generatedTokens: 1, newTokensConsumed: 0, workTokens: 3, logicalResultTokenCount: 4, stopCode: 1, stoppedEOS: 1, stoppedBudget: 0, stoppedContext: 0, pendingID: 512, pendingPosition: 3, rngDrawCount: strategy });
    expect(result.texts.stopReason).toBe('EOS'); expect(result.texts.decoded).toBe('aaa');
    expect(values(result, 'ResultIDs')).toEqual([97, 97, 97, 512]); expect(values(result, 'ConsumedGenerated')).toEqual([0]);
    expect(values(result, 'Call0InputIDs')).toEqual([97, 97, 97]); expect(values(result, 'Call0InputRows')).toEqual([0, 0, 0]);
    expect(result.steps.find(step => step.id === 'call0_append')!.outputs).toMatchObject({ stoppedEOS: 1, budgetReached: 1, contextExceeded: 1, stopCode: 1, continueLoop: 0 });
    expect(result.steps.some(step => step.id === 'result_strip_eos')).toBe(true);
    expect(result.tensors.some(t => t.id.startsWith('Call1'))).toBe(false); expect(Object.hasOwn(o, 'call1SelectedID')).toBe(false);
    expect(o.selectedModelProbability).toBeLessThan(1);
    if (strategy === 1) expect(o.selectedSamplingProbability).toBe(1);
    await record47(lab, result); await generation(lab, result, true);
    await expect(lab.locator('#IV-47-call option')).toHaveText(['0 — Prefill']);
  }
});

test('IV47 context and budget stop only after append; logical fourth tail has no extra neural row — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug);
  for (const strategy of [1, 0]) for (const maxNew of [2, 1]) {
    const raw = { ...initial, ...forceClass(0), text: 'aaa', strategy, topK: 1, maxNew };
    await edit(lab, raw); const result = definedText(deriveIV47(raw)), o = result.outputs;
    expect(o).toMatchObject({ modelCalls: 1, workTokens: 3, scoreCells: 9, generatedTokens: 1, newTokensConsumed: 0, logicalResultTokenCount: 4, currentObservedLength: 3, pendingPosition: 3, pendingID: 97, stopCode: maxNew === 1 ? 2 : 3, rngDrawCount: strategy });
    expect(result.texts.stopReason).toBe(maxNew === 1 ? 'TOKEN_BUDGET' : 'CONTEXT_LIMIT');
    expect(values(result, 'Call0InputIDs')).toEqual([97, 97, 97]); expect(values(result, 'ObservedIDs')).toEqual([97, 97, 97]);
    expect(values(result, 'ResultIDs')).toEqual([97, 97, 97, 97]); expect(values(result, 'Call0RoPEAngles')).toEqual([0, 1, 2]);
    expect(tensor(result, 'Call0Y').shape).toEqual([1, 3, 2]); expect(tensor(result, 'Call0P').shape).toEqual([3, 3]);
    expect(result.steps.find(step => step.id === 'call0_append')!.outputs).toMatchObject({ stoppedEOS: 0, budgetReached: maxNew === 1 ? 1 : 0, contextExceeded: 1, continueLoop: 0 });
    expect(result.steps.some(step => step.id.startsWith('call1_') || step.id === 'call0_rope_Q_3')).toBe(false);
    expect(result.tensors.some(t => t.id.startsWith('Call1'))).toBe(false);
    await record47(lab, result); await generation(lab, result, true);
  }
});

test('IV47 fixed BPE ID256 repeats without decode-retokenize and bounded14byte path retains all evidence — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug), raw = { ...initial, ...forceClass(3), text: 'ab', merges: 2, strategy: 0 };
  await edit(lab, raw); const result = definedText(deriveIV47(raw));
  expect(values(result, 'PromptIDs')).toEqual([256]); expect(values(result, 'GeneratedIDs')).toEqual([256, 256]);
  expect(values(result, 'ResultIDs')).toEqual([256, 256, 256]); expect(values(result, 'Call0InputIDs')).toEqual([256]); expect(values(result, 'Call1InputIDs')).toEqual([256, 256]);
  expect(values(result, 'Call1RoPEAngles')).toEqual([0, 1]); expect(values(result, 'ConsumedGenerated')).toEqual([1, 0]);
  expect(result.texts.decoded).toBe('ababab'); expect(result.outputs).toMatchObject({ rngDrawCount: 0, finalSeed: 0, pendingID: 256, pendingPosition: 2, workTokens: 3 });
  expect(result.steps.filter(step => step.id === 'tokenizer_setup')).toHaveLength(1);
  await record47(lab, result); await generation(lab, result, true); await exercise(lab, exercisesIV47(result)[4], 4);
  const maximum = { ...initial, ...forceClass(4), text: 'ababab', merges: 2, topK: 1 };
  await edit(lab, maximum); const bounded = definedText(deriveIV47(maximum));
  expect(values(bounded, 'PromptIDs')).toEqual([257, 256]); expect(values(bounded, 'CallLengths')).toEqual([2, 3]);
  expect(values(bounded, 'GeneratedIDs')).toEqual([257, 257]); expect(values(bounded, 'ResultIDs')).toEqual([257, 256, 257, 257]);
  expect(bounded.texts.decoded).toBe('ababababababab'); expect(bounded.outputs.resultByteCount).toBe(14);
  expect(tensor(bounded, 'ResultBytes').shape).toEqual([14]); expect(bounded.steps.length).toBeLessThanOrEqual(436);
  expect(values(bounded, 'Call1RoPEAngles')).toEqual([0, 1, 2]); expect(bounded.outputs.pendingPosition).toBe(3);
  await record47(lab, bounded); await generation(lab, bounded, true);
});

test('IV47 inactive full E/U/bias storage stays validated while model arrays use active classes — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug), base = definedText(deriveIV47(initial));
  const patch = { e40: -1.25, e41: 1.75, u04: 1.5, u14: -.5, b4: 4 }; await edit(lab, patch);
  const inactive = definedText(deriveIV47({ ...initial, ...patch }));
  for (const j of [0, 1]) for (const id of ['InputIDs', 'Y', 'Logits', 'P']) expect(values(inactive, `Call${j}${id}`)).toEqual(values(base, `Call${j}${id}`));
  expect(tensor(inactive, 'Call0E').shape).toEqual([5, 2]); expect(tensor(inactive, 'Call0U').shape).toEqual([2, 5]); expect(tensor(inactive, 'Call0Bias').shape).toEqual([5]);
  expect(tensor(inactive, 'Call0P').shape).toEqual([1, 3]); expect(values(inactive, 'Call0E').slice(8)).toEqual([-1.25, 1.75]);
  expect(values(inactive, 'GeneratedIDs')).toEqual(values(base, 'GeneratedIDs'));
  await record47(lab, inactive); await generation(lab, inactive);
  await edit(lab, { merges: 2 }); const active = definedText(deriveIV47({ ...initial, ...patch, merges: 2 }));
  expect(tensor(active, 'Call0P').shape).toEqual([1, 5]); expect(values(active, 'Call0ClassIDs')).toEqual([97, 98, 512, 256, 257]);
  await record47(lab, active); await generation(lab, active);
});

test('IV47 inspector preferences preserve grades and clamp call/query/key/model/sample shapes; invalid unmount resets — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug), raw = { ...initial, ...forceClass(0), text: 'ababab', merges: 2, topK: 1 };
  await edit(lab, raw); const result = definedText(deriveIV47(raw)), q = exercisesIV47(result)[1]; await exercise(lab, q, 1);
  for (const [key, value] of [['call', '1'], ['position', '2'], ['key', '2'], ['class', '4'], ['sample-class', '4']]) await lab.locator(`#IV-47-${key}`).selectOption(value);
  await expect(question(lab, `IV-47-${q.id}`).getByRole('status')).toHaveText(`Correct. ${q.explanation}`);
  await expect(question(lab, `IV-47-${q.id}`).locator('legend')).toHaveText(`2. ${q.prompt}`);
  await edit(lab, { text: 'a', merges: 0 }); await cleared(lab);
  for (const [key, value] of [['call', '1'], ['position', '1'], ['key', '1'], ['class', '2'], ['sample-class', '2']]) await expect(lab.locator(`#IV-47-${key}`)).toHaveValue(value);
  await edit(lab, { maxNew: 1 });
  for (const key of ['call', 'position', 'key']) await expect(lab.locator(`#IV-47-${key}`)).toHaveValue('0');
  await edit(lab, { strategy: 0 }); await expect(lab.locator('#IV-47-sample-class')).toHaveCount(0);
  await edit(lab, { strategy: 1 }); await expect(lab.locator('#IV-47-sample-class')).toHaveValue('0'); // sampling component remounted.
  await reset(lab, initial); await expect(lab.locator('#IV-47-call')).toHaveValue('1'); await expect(lab.locator('#IV-47-position')).toHaveValue('1');
  const defaultResult = definedText(deriveIV47(initial)), live = exercisesIV47(defaultResult)[0];
  await exercise(lab, live, 0); await frame(lab, defaultResult, 'call0_decision'); await cleared(lab);
  await exercise(lab, live, 0); await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await cleared(lab);
  await exercise(lab, live, 0); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await cleared(lab);
  await exercise(lab, live, 0); await edit(lab, { temperature: 2 }); await cleared(lab); await expect(picker(lab)).toHaveValue('0');
  await exercise(lab, exercisesIV47(definedText(deriveIV47({ ...initial, temperature: 2 })))[0], 0);
  await reset(lab, initial); await cleared(lab);
  await edit(lab, { b4: '' }); await unavailable(lab, 'Bias[4]'); await edit(lab, { b4: 0 }); await cleared(lab);
  for (const key of ['call', 'position', 'key', 'class', 'sample-class']) await expect(lab.locator(`#IV-47-${key}`)).toHaveValue('0');
  await expect(picker(lab)).toHaveValue('0'); await record47(lab, defaultResult);
});

test('IV47 every numeric native domain, inactive fields and greedy sampling faults keep priority over text — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug);
  expect(generationControls).toHaveLength(32);
  for (const spec of generationControls) {
    await edit(lab, { strategy: 0, ...forceClass(2) });
    if (spec.choices) { await invalidChoice(lab, spec.key, '0.5'); await unavailable(lab, `${spec.label}: choose an integer`); }
    else { await edit(lab, { [spec.key]: spec.max + 1 }); await unavailable(lab, `${spec.label}: enter a finite number from ${spec.min} to ${spec.max}.`); }
    await edit(lab, { text: '' }); await unavailable(lab, spec.label); // No Unicode/empty/EOS/greedy bypass.
    await reset(lab, initial);
  }
  const excessK = deriveIV47({ ...initial, strategy: 0, topK: 4 });
  if (excessK.status !== 'unavailable') throw new Error('Expected active-V topK domain fault even in greedy.');
  expect(excessK.code).toBe('INVALID_INPUT');
  for (const [key, raw, reason] of [['topK', '4', excessK.reason], ['topK', '1.5', 'topK must be an integer'], ['seed', '.5', 'seed must be an unsigned'], ['maxNew', '1.5', 'maxNew must be an integer']]) {
    await edit(lab, { strategy: 0, [key]: raw }); await unavailable(lab, reason, 'model'); await reset(lab, initial);
  }
  for (const [key, raw] of [['temperature', '0'], ['topP', '0'], ['seed', '-1'], ['u04', '1e309'], ['e40', ''], ['b4', '-5']]) {
    await edit(lab, { strategy: 0, [key]: raw }); await unavailable(lab, generationControls.find(spec => spec.key === key)!.label); await reset(lab, initial);
  }
  await edit(lab, { e40: '3', temperature: '0' }); await textUnits(lab, [0xd800]); await unavailable(lab, 'E[4,0]');
  await edit(lab, { e40: 1 }); await unavailable(lab, 'Temperature τ');
  await edit(lab, { temperature: 1 }); await unavailable(lab, 'Unpaired high surrogate');
  await reset(lab, initial);
});

test('IV47 exact raw text UTF16/surrogate/byte/alphabet/empty/token-cap priority without normalization — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-47', slug);
  for (const sample of [
    { text: '', reason: 'An empty prompt has no observed first token' },
    { text: 'aaaa', reason: 'actual BPE prompt exceeds 3 tokens' },
    { text: 'aaaaaaa', reason: 'outer 6 UTF-16-unit guard' },
    { text: '🦊🦊', reason: 'actual UTF-8 prompt exceeds 6 bytes' },
    { text: 'éééa', reason: 'actual UTF-8 prompt exceeds 6 bytes' },
    ...['A', ' ab', 'ab ', 'a\nb', '\ufeffab', 'e\u0301', 'ééé', ' aaaaa'].map(text => ({ text, reason: 'raw a/b letters only' })),
  ]) {
    await exercise(lab, exercisesIV47(definedText(deriveIV47(initial)))[0], 0);
    await edit(lab, { text: sample.text }); await unavailable(lab, sample.reason);
    await expect(control(lab, 'text')).toHaveValue(sample.text); await expect(control(lab, 'text')).not.toHaveAttribute('maxlength', /.+/);
    await reset(lab, initial); await cleared(lab);
  }
  for (const [units, reason] of [
    [[0xd800], 'Unpaired high surrogate'], [[0xdc00], 'Unpaired low surrogate'],
    [[97, 97, 97, 97, 97, 97, 0xd800], 'outer 6 UTF-16-unit guard'],
    [[0xd800, 233, 233, 233], 'Unpaired high surrogate'],
  ] as const) { await textUnits(lab, [...units]); await unavailable(lab, reason); await reset(lab, initial); }
  // Six valid raw bytes become three actual BPE tokens, not a cropped three-byte prompt.
  const raw = { ...initial, ...forceClass(0), text: 'ababab', merges: 1, topK: 1 };
  await edit(lab, raw); const accepted = definedText(deriveIV47(raw));
  expect(values(accepted, 'PromptIDs')).toEqual([256, 256, 256]); expect(accepted.outputs.promptTokens).toBe(3);
  expect(accepted.texts.input).toBe('ababab'); await record47(lab, accepted); await generation(lab, accepted);
  await edit(lab, { merges: 0 }); await unavailable(lab, 'actual BPE prompt exceeds 3 tokens'); await expect(control(lab, 'text')).toHaveValue('ababab');
  await reset(lab, initial);
});

test('IV47 native keyboard selectors/radios, polite updates and captioned scroll tables with reduced motion — UNRUN', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 390, height: 844 });
  const lab = await openLab(page, 'IV-47', slug); await nativeControls(lab, generationControls);
  await expect(control(lab, 'text')).toHaveAccessibleName('Input text (exact Unicode; at most 6 UTF-8 bytes)');
  await control(lab, 'e00').focus(); await control(lab, 'e00').press('ControlOrMeta+A'); await control(lab, 'e00').pressSequentially('0.25');
  await expect(control(lab, 'e00')).toHaveValue('0.25'); await expect(control(lab, 'e00')).toBeFocused();
  await control(lab, 'e00').press('Tab'); await expect(control(lab, 'e01')).toBeFocused();
  await reset(lab, initial);
  for (const [key, label] of [['call', 'Actual model call to inspect'], ['position', 'Observed position / attention query'], ['key', 'Attention key position'], ['class', 'Active compact model class'], ['sample-class', 'Active compact sampling class to inspect']]) await expect(lab.locator(`#IV-47-${key}`)).toHaveAccessibleName(label);
  await lab.locator('#IV-47-call').focus(); await lab.locator('#IV-47-call').press('End'); await lab.locator('#IV-47-call').press('Enter'); await expect(lab.locator('#IV-47-call')).toHaveValue('1');
  for (const key of ['position', 'key', 'class', 'sample-class']) { await lab.locator(`#IV-47-${key}`).focus(); await lab.locator(`#IV-47-${key}`).press('End'); await lab.locator(`#IV-47-${key}`).press('Enter'); await expect(lab.locator(`#IV-47-${key}`)).toBeFocused(); }
  const result = definedText(deriveIV47(initial)), q = exercisesIV47(result)[0], group = question(lab, `IV-47-${q.id}`), radio = group.getByRole('radio').nth(q.answer);
  await radio.focus(); await radio.press('Space'); await expect(radio).toBeChecked(); await expect(group.getByRole('status')).toHaveText(`Correct. ${q.explanation}`);
  await picker(lab).focus(); await picker(lab).press('ArrowDown'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('1'); await cleared(lab);
  await expect(traceSpeech(lab)).toHaveAttribute('aria-atomic', 'true');
  await generation(lab, result);
  for (const region of await view47(lab).locator('.table-scroll').all()) {
    for (const details of await region.locator('xpath=ancestor::details').all()) {
      if (await details.getAttribute('open') === null) { await details.locator(':scope > summary').focus(); await details.locator(':scope > summary').press('Enter'); }
    }
    await expect(region).toHaveAttribute('role', 'region'); await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region).toHaveAttribute('aria-label', /^IV-47(?:-sample)? .+/); await expect(region.locator('caption')).not.toBeEmpty();
    await expect(region.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
    await region.focus(); await expect(region).toBeFocused();
    if (await region.evaluate(element => element.scrollWidth > element.clientWidth)) {
      await region.evaluate(element => { element.scrollLeft = 0; }); await region.press('ArrowRight');
      await expect.poll(() => region.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }
  }
  const button = lab.getByRole('button', { name: 'Reset example', exact: true }); await button.focus(); await button.press('Enter');
  expect(await state(lab)).toEqual(initial); await cleared(lab);
  await expect(sample47(lab)).toHaveCount(1);
});
