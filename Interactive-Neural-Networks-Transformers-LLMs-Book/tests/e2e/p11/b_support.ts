import { expect, type Locator } from '@playwright/test';
import type { StepRecord } from '../../../src/platform/numerics';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import type { NumericControl } from '../../../src/ui/LessonLab';
import { display, entries, projection } from '../p10/b_support';
import { traceSpeech } from '../p03/support';
import { cleared, control, open, picker, record45, tensor, values } from './a_support';
export { openLab, control, edit, reset, state, open, picker, inspector, defined, tensor, values, question, questions, exercise, cleared, rawSources, scrollRegions } from './a_support';
export { defined as definedText } from '../p10/b_support';
export { traceSpeech } from '../p03/support';

// SOURCE ONLY: never import/discover/run under the hold. DOM binding is not independent numerical authority.
export const view46 = (lab: Locator) => lab.getByRole('region', { name: 'IV-46 actual filtering and seeded selection', exact: true });
export const view47 = (lab: Locator) => lab.getByRole('region', { name: 'IV-47 actual bounded generation loop', exact: true });
export const sample47 = (lab: Locator) => lab.getByRole('region', { name: 'IV-47-sample actual filtering and seeded selection', exact: true });
export const record46 = record45;
export const record47 = projection;
const names: Record<number, string> = { 97: 'a', 98: 'b', 512: 'EOS', 256: 'ab', 257: 'abab' };
type Defined = Parameters<typeof values>[0];
export const samplerIDs = ['InputLogits', 'ScaledLogits', 'BaseClassIDs', 'BaseZ', 'BaseShifted', 'BaseTerms', 'BaseDenominator', 'BaseLogS', 'BaseLSE', 'BaseP', 'BaseNextRow', 'BaseNextID', 'BaseNextProbability', 'RankCompact', 'RankIDs', 'TopKMask', 'TopKRunning', 'TopKMass', 'TopKP', 'NucleusCompact', 'NucleusIDs', 'NucleusBefore', 'NucleusRunning', 'NucleusCrossed', 'NucleusContinue', 'FinalMask', 'FinalRunning', 'FinalMass', 'FinalP', 'CDFCompact', 'CDFIDs', 'CDFBefore', 'CDFRunning', 'RNGState', 'RNGArithmetic', 'Uniform', 'SampledRow', 'SampledID', 'SampledProbability'];

export async function unavailable(lab: Locator, reason: string, origin: 'draft' | 'model' = 'draft') {
  await expect(lab.getByRole('alert')).toContainText(reason);
  await expect(lab.locator('.numeric-summary, .trace, .trace-start, .tensor-inspector, .exercises, .sampling-view, .generation-view')).toHaveCount(0);
  await expect(picker(lab)).toHaveCount(0); await expect(traceSpeech(lab)).toHaveCount(0);
  const chapter = await lab.getAttribute('data-lesson');
  for (const field of await lab.locator('textarea, .lab-controls input, .lab-controls select').all()) {
    await expect(field).toHaveAttribute('aria-invalid', chapter === 'IV-46' && origin === 'model' ? 'false' : 'true');
    await expect(field).toHaveAttribute('aria-describedby', new RegExp(`${chapter}-error$`));
  }
}
export async function nativeControls(lab: Locator, controls: NumericControl[]) {
  const chapter = await lab.getAttribute('data-lesson');
  for (const group of await lab.locator('.control-group').all()) await open(group);
  for (const spec of controls) {
    const field = control(lab, spec.key);
    await expect(field).toHaveAccessibleName(spec.label); await expect(field).toHaveAttribute('id', `${chapter}-${spec.key}`);
    if (spec.choices) await expect(field.locator('option')).toHaveText(spec.choices.map(option => option.label));
    else {
      await expect(field).toHaveAttribute('type', 'number'); await expect(field).toHaveAttribute('min', String(spec.min));
      await expect(field).toHaveAttribute('max', String(spec.max)); await expect(field).toHaveAttribute('step', String(spec.step ?? 'any'));
    }
  }
}
export async function invalidChoice(lab: Locator, key: string, raw: string) {
  await control(lab, key).evaluate((field, value) => {
    const select = field as HTMLSelectElement; select.appendChild(new Option('invalid domain test value', value));
    select.value = value; select.dispatchEvent(new Event('change', { bubbles: true }));
  }, raw);
}
// Build ill-formed strings in-page from UTF16 units: protocol transport must not replace lone surrogates.
export async function textUnits(lab: Locator, units: number[]) {
  await control(lab, 'text').evaluate((field, codes) => {
    (field as HTMLTextAreaElement).value = String.fromCharCode(...codes);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }, units);
  expect(await control(lab, 'text').evaluate(field => Array.from({ length: (field as HTMLTextAreaElement).value.length }, (_, i) => (field as HTMLTextAreaElement).value.charCodeAt(i)))).toEqual(units);
}
export async function frame(lab: Locator, result: Defined, id: string) {
  const index = result.steps.findIndex(step => step.id === id); expect(index).toBeGreaterThanOrEqual(0);
  const step = result.steps[index], text = await lab.getAttribute('data-lesson') === 'IV-47';
  await picker(lab).selectOption(String(index));
  await expect(lab.locator('.trace > h3')).toHaveText(step.label);
  await expect(lab.locator('.trace .equation')).toHaveText(step.equation);
  await expect(lab.locator('.trace .equation')).toHaveAccessibleName(`Equation: ${step.equation}`);
  await expect(lab.locator('.trace > p').last()).toHaveText(step.explanation);
  for (const [heading, record] of [[text ? 'Saved inputs' : 'Inputs', step.inputs], [text ? 'Saved outputs' : 'Outputs', step.outputs]] as const) {
    expect(await entries(lab.locator('.trace').getByRole('heading', { name: heading, exact: true }).locator('..').locator('dl'))).toEqual(Object.entries(record).map(([key, value]) => [key, text ? display(value) : String(value)]));
  }
  if (text) await expect(lab.locator('.trace [data-selected-step]')).toHaveAttribute('data-selected-step', id);
  await expect((text ? view47(lab) : view46(lab)).locator(text ? '[data-generation-selected-step]' : '[data-sampling-selected-step]')).toHaveAttribute(text ? 'data-generation-selected-step' : 'data-sampling-selected-step', id);
  await expect(traceSpeech(lab)).toContainText(step.label); await expect(traceSpeech(lab)).toContainText(step.explanation);
  await expect(traceSpeech(lab)).toHaveAttribute('aria-live', 'polite'); await expect(traceSpeech(lab)).toHaveAttribute('aria-atomic', 'true');
  const view = text ? view47(lab) : view46(lab), matching = view.locator(`[data-step="${id}"]`);
  await expect(view.locator('[data-step][aria-current="true"]')).toHaveCount(await matching.count());
  for (const row of await matching.all()) await expect(row).toHaveAttribute('aria-current', 'true');
  await cleared(lab);
}
async function operations(region: Locator, label: string, steps: StepRecord[]) {
  const grid = region.getByRole('region', { name: label, exact: true, includeHidden: true }).locator('table');
  for (const details of await grid.locator('xpath=ancestor::details').all()) await open(details);
  await expect(grid.locator('tbody > tr')).toHaveCount(steps.length);
  for (const [i, source] of steps.entries()) {
    const row = grid.locator('tbody > tr').nth(i); await expect(row).toHaveAttribute('data-step', source.id);
    await expect(row.locator('th')).toHaveText(`${source.id}${source.equation}`);
    await expect(row.locator('td').nth(0)).toHaveText(source.explanation);
    await expect(row.locator('td').nth(1).locator('div')).toHaveText(Object.entries(source.inputs).map(([key, value]) => `${key}=${String(value)}`));
    await expect(row.locator('td').nth(2).locator('div')).toHaveText(Object.entries(source.outputs).map(([key, value]) => `${key}=${String(value)}`));
  }
}
export async function sampling(lab: Locator, result: Defined, call?: number) {
  const direct = call === undefined, region = direct ? view46(lab) : sample47(lab), stem = direct ? '' : `Call${call}Sample`, prefix = direct ? 'sample' : `call${call}_sample`, id = direct ? 'IV-46' : 'IV-47-sample';
  const get = (name: string) => values(result, `${stem}${name}`), step = (suffix: string) => result.steps.find(entry => entry.id === `${prefix}_${suffix}`)!;
  const ids = get('BaseClassIDs'), ranks = get('RankCompact'), nucleus = get('NucleusCompact'), cdf = get('CDFCompact'), choice = step('select').outputs, rng = step('rng');
  expect(result.tensors.filter(t => samplerIDs.some(name => t.id === `${stem}${name}`)).map(t => t.id)).toEqual(samplerIDs.map(name => `${stem}${name}`));
  await expect(region.locator('[data-sampling-choice]')).toHaveText(`Sampled ${names[choice.sampledID]} (ID${choice.sampledID}), compact class${choice.sampledRow}, final policy probability ${String(choice.sampledProbability)}. Retained entries=${choice.candidateCount}; positive entries=${step('cdf').outputs.positiveCount}. Full scaled-distribution greedy evidence instead names ID${get('BaseNextID')[0]}; it is a separate decision.`);
  await expect(region.locator('[data-sampling-class]')).toHaveCount(ids.length);
  for (const [c, publicID] of ids.entries()) await expect(region.locator(`[data-sampling-class="${c}"]`).locator('th,td')).toHaveText([
    `${c} / ${names[publicID]} ID${publicID}`, ...['InputLogits', 'ScaledLogits', 'BaseP'].map(name => String(get(name)[c])), get('TopKMask')[c] === 1 ? 'Yes' : 'No', String(get('TopKP')[c]), get('FinalMask')[c] === 1 ? 'Yes' : 'No', String(get('FinalP')[c]), choice.sampledRow === c ? 'Yes' : 'No',
  ]);
  await expect(region.locator('[data-sampling-rank]')).toHaveCount(ranks.length);
  for (const [r, c] of ranks.entries()) {
    const visit = nucleus.indexOf(c);
    await expect(region.locator(`[data-sampling-rank="${r}"]`).locator('th,td')).toHaveText([String(r), `${c} / ID${ids[c]}`, String(get('ScaledLogits')[c]), String(get('BaseP')[c]), r < get('TopKRunning').length ? String(get('TopKRunning')[r]) : 'Not retained or summed', ...['NucleusBefore', 'NucleusRunning', 'NucleusCrossed', 'NucleusContinue'].map((name, i) => visit >= 0 ? String(get(name)[visit]) : i < 2 ? 'Not visited' : 'Not evaluated')]);
  }
  await expect(region.locator('[data-sampling-cdf]')).toHaveCount(cdf.length);
  for (const [i, c] of cdf.entries()) await expect(region.locator(`[data-sampling-cdf="${i}"]`).locator('th,td')).toHaveText([String(i), `${c} / ID${ids[c]}`, String(get('FinalP')[c]), String(get('CDFBefore')[i]), String(get('CDFRunning')[i]), ...['positive', 'below', 'take'].map(name => String(choice[`${name}${i}`]))]);
  await expect(region.locator('[data-sampling-cdf][aria-current="true"]')).toHaveAttribute('data-sampling-cdf', String(choice.selectedCDFIndex));
  await expect(region.locator('[data-sampling-rng]')).toHaveText(`LCG seed ${rng.inputs.seed}: signed low product ${rng.outputs.signedProduct} + increment ${rng.inputs.increment} = integer sum ${rng.outputs.sum}; unsigned nextSeed ${rng.outputs.nextSeed}; u=${String(rng.outputs.uniform)}. Draw count=${rng.outputs.drawCount}, including a one-candidate decision. RNGState is exact integer-valued float64 with precision0, so unsigned values above 2³¹−1 stay intact.`);
  await expect(region.locator('[data-sampling-fallback]')).toContainText(`Actual fallback=${choice.fallback}.`);
  for (const name of ['RNGState', 'RNGArithmetic']) { expect(tensor(result, `${stem}${name}`).dtype).toBe('float64'); expect(tensor(result, `${stem}${name}`).precision).toBe(0); }
  if (direct) await expect(region.locator('[data-sampling-raw]')).toContainText(JSON.stringify(values(result, 'RawZ')));
  else await expect(region.locator('[data-sampling-raw]')).toHaveCount(0);
  for (const [c, publicID] of ids.entries()) {
    await lab.locator(`#${id}-class`).selectOption(String(c));
    await expect(region.locator('[data-sampling-class][aria-current="true"]')).toHaveAttribute('data-sampling-class', String(c));
    await expect(region.getByRole('status')).toHaveText(`Inspecting saved compact class${c}, public ID${publicID}. This selector reads the record and leaves exercise answers unchanged.`);
  }
  await expect(region.getByRole('status')).toHaveAttribute('aria-live', 'polite'); await expect(region.getByRole('status')).toHaveAttribute('aria-atomic', 'true');
  await operations(region, `${id} Complete sampler operations`, result.steps.filter(entry => entry.id.startsWith(`${prefix}_`)));
}
export async function generation(lab: Locator, result: DefinedTextResult, everyPosition = false) {
  const region = view47(lab), o = result.outputs, get = (id: string) => values(result, id), samplingMode = o.strategy === 1;
  for (const [hook, id] of [['prompt', 'PromptIDs'], ['emissions', 'GeneratedIDs'], ['result', 'ResultIDs']] as const) await expect(region.locator(`[data-generation-${hook}]`)).toHaveText(JSON.stringify(get(id)));
  await expect(region.locator('[data-generation-decoded]')).toHaveText(JSON.stringify(result.texts.decoded));
  await expect(region.locator('[data-generation-stop]')).toHaveText(`Stop reason: ${result.texts.stopReason}, code${o.stopCode}. After each append the order is EOS, then new-token budget, then whether another call would exceed three observed tokens. Model calls=${o.modelCalls}; total token rows recomputed=${o.workTokens}; full raw score cells=${o.scoreCells}; generated IDs actually consumed by later calls=${o.newTokensConsumed}.`);
  await expect(region.locator('[data-generation-pending]')).toContainText(`Final processed prefix ${JSON.stringify(get('ObservedIDs'))}; pending logical tail ID${o.pendingID} at slot${o.pendingPosition}.`);
  await expect(region.locator('[data-generation-call]')).toHaveCount(o.modelCalls);
  await expect(lab.locator('#IV-47-call option')).toHaveText(get('CallLengths').map((_, i) => `${i} — ${i === 0 ? 'Prefill' : 'Uncached full-prefix decode'}`));
  for (const [j, publicID] of get('GeneratedIDs').entries()) {
    const prefix = `call${j}`, stem = `Call${j}`, numbers = (id: string) => get(`${stem}${id}`), ids = numbers('InputIDs'), classes = numbers('ClassIDs'), T = ids.length, V = classes.length;
    const callSteps = result.steps.filter(entry => entry.id.startsWith(`${prefix}_`) && !entry.id.startsWith(`${prefix}_sample_`));
    expect(numbers('RoPEAngles')).toEqual(ids.map((_, i) => i));
    if (samplingMode) {
      const lastLogits = numbers('Logits').slice((T - 1) * V), lastP = numbers('P').slice((T - 1) * V);
      expect(get(`${stem}SampleInputLogits`)).toEqual(lastLogits);
      if (o.temperature === 1) expect(get(`${stem}SampleBaseP`)).toEqual(lastP);
    }
    if (j > 0) for (const name of ['Y', 'Logits', 'P']) {
      const prior = get(`Call${j - 1}${name}`);
      expect(numbers(name).slice(0, prior.length)).toEqual(prior);
    }
    expect(result.tensors.filter(t => t.id.startsWith(stem) && !t.id.startsWith(`${stem}Sample`))).toHaveLength(57);
    await expect(region.locator(`[data-generation-call="${j}"]`).locator('th,td')).toHaveText([`${j} / ${j === 0 ? 'Prefill' : 'Uncached decode'}`, JSON.stringify(ids), String(get('CallLastRows')[j]), String(get('OutputPositions')[j]), `${names[publicID]} / ID${publicID}`, String(get('SelectedModelProbabilities')[j]), samplingMode ? String(get('SelectedTemperatureBaseProbabilities')[j]) : 'Not sampled', samplingMode ? String(get('SelectedSamplingProbabilities')[j]) : 'Not sampled', get('ConsumedGenerated')[j] === 1 ? 'Yes' : 'No — final pending tail', `${get('CallLengths')[j]} / ${get('WorkRunning')[j]}`, `${o[`${prefix}SeedBefore`]} → ${o[`${prefix}SeedAfter`]}`, String(o[`${prefix}StopCode`])]);
    await lab.locator('#IV-47-call').selectOption(String(j));
    await expect(region.locator('[data-generation-phase]')).toHaveAttribute('data-generation-phase', String(j));
    await expect(region.locator('[data-generation-call][aria-current="true"]')).toHaveAttribute('data-generation-call', String(j));
    for (const [t, id] of ids.entries()) await expect(region.locator(`[data-generation-position="${t}"]`).locator('th,td')).toHaveText([String(t), `${names[id]} / ID${id}`, String(numbers('InputRows')[t]), String(numbers('NextIDs')[t]), String(numbers('NextProbability')[t])]);
    for (const t of everyPosition ? ids.map((_, i) => i) : [T - 1]) {
      await lab.locator('#IV-47-position').selectOption(String(t));
      await expect(region.locator('[data-generation-position][aria-current="true"]')).toHaveAttribute('data-generation-position', String(t));
      for (const id of ['X', 'LN1', 'AttentionOutput', 'R1', 'LN2', 'F', 'Y']) for (const d of [0, 1]) await expect(region.locator(`[data-generation-stage="${id}"] td`).nth(d)).toHaveText(String(numbers(id)[t * 2 + d]));
      const hidden = region.getByRole('region', { name: `IV-47 Call${j} position${t} actual FFN hidden features`, exact: true });
      for (const m of [0, 1, 2]) await expect(hidden.locator('tbody tr').nth(m).locator('th,td')).toHaveText([String(m), String(numbers('Z')[t * 3 + m]), String(numbers('Hidden')[t * 3 + m])]);
      for (const k of everyPosition ? ids.map((_, i) => i) : [T - 1]) {
        await lab.locator('#IV-47-key').selectOption(String(k));
        await expect(region.locator('[data-generation-key][aria-current="true"]')).toHaveAttribute('data-generation-key', String(k));
        const rotations = region.getByRole('region', { name: `IV-47 Call${j} actual Q/K rotations`, exact: true }).locator('tbody tr');
        for (const [i, name, at] of [[0, 'Q', t], [1, 'K', k]] as const) {
          const rope = result.steps.find(step => step.id === `${prefix}_rope_${name}_${at}`)!;
          await expect(rotations.nth(i).locator('th,td')).toHaveText([`${name} / ${at}`, JSON.stringify(numbers(`Projection${name}Heads`).slice(at * 2, at * 2 + 2)), String(rope.outputs.angle), `${rope.outputs.cos} / ${rope.outputs.sin}`, JSON.stringify(numbers(`Rotated${name}Heads`).slice(at * 2, at * 2 + 2))]);
        }
        for (const [key, id] of ids.entries()) await expect(region.locator(`[data-generation-key="${key}"]`).locator('th,td')).toHaveText([`${key} / ID${id}`, ...['Attentionraw', 'Attentionscores', 'Attentionallowed', 'Attentionprobabilities'].map(name => String(numbers(name)[t * T + key])), JSON.stringify(numbers('ProjectionVHeads').slice(key * 2, key * 2 + 2))]);
      }
      for (const [c, id] of classes.entries()) {
        await lab.locator('#IV-47-class').selectOption(String(c));
        await expect(region.locator('[data-generation-class][aria-current="true"]')).toHaveAttribute('data-generation-class', String(c));
        await expect(region.locator(`[data-generation-class="${c}"]`).locator('th,td')).toHaveText([`${c} / ${names[id]} ID${id}`, ...['Logits', 'Shifted', 'Terms', 'P'].map(name => String(numbers(name)[t * V + c]))]);
      }
    }
    await operations(region, `IV-47 Call${j} last-row decision and stopping operands`, ['decision', 'append'].map(id => result.steps.find(step => step.id === `${prefix}_${id}`)!));
    await operations(region, `IV-47 Call${j} full saved forward and outer decision operations`, callSteps);
    if (samplingMode) await sampling(lab, result, j);
  }
  await expect(region.getByRole('status', { exact: true }).filter({ hasText: /^Inspecting saved call/ })).toHaveAttribute('aria-live', 'polite');
  await expect(region.getByRole('status').filter({ hasText: /^Inspecting saved call/ })).toHaveAttribute('aria-atomic', 'true');
  if (samplingMode) await expect(region.locator('[data-generation-greedy]')).toHaveCount(0);
  else { await expect(sample47(lab)).toHaveCount(0); await expect(lab.locator('#IV-47-sample-class')).toHaveCount(0); await expect(region.locator('[data-generation-greedy]')).toContainText('The seed is unchanged.'); }
  await operations(region, 'IV-47 Complete prompt and reverse-decoder evidence', result.steps.filter(step => step.id.startsWith('tokenizer_') || step.id.startsWith('result_')));
}
