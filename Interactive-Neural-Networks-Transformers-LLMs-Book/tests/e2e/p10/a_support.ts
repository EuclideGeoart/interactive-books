import { expect, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { transport } from '../../unit/p13/float_support';
import type { NumericControl, Exercise } from '../../../src/ui/LessonLab';
import type { NumericalResult, StepRecord } from '../../../src/platform/numerics';
import { exact, frame, nativeEnd, records } from '../p05/support';
import { inspector, tensorValues, clearedGrades, traceSpeech } from '../p03/support';
export { openLab } from '../p01/support';
export { exact, frame, nativeEnd, records, inspector, tensorValues, clearedGrades, traceSpeech };

// SOURCE ONLY. Production-model consistency is not D's independent numerical authority.
export const parameters = { e00: 1, e01: 0, e10: 0, e11: 1, u00: 1, u01: 0, u02: 0, u10: 0, u11: 1, u12: 0, b0: 0, b1: 0, b2: 0 };
export const defaults40 = { T: 3, x0: 97, x1: 98, x2: 97, ...parameters };
export const defaults41 = { s0: 97, s1: 98, s2: 512, s3: 768, m0: 1, m1: 1, m2: 1, ...parameters };
export const defaults42 = { z00: 1, z01: 0, z02: 0, z10: 0, z11: 1, z12: 0, z20: 0, z21: 0, z22: 1, y0: 97, y1: 98, y2: 512, m0: 1, m1: 1, m2: 1 };
export const picker = (lab: Locator) => lab.getByLabel('Calculation step', { exact: true });
export const control = (lab: Locator, key: string) => lab.locator(`[name="${key}"]`);
export const questions = (lab: Locator) => lab.locator('.exercises > fieldset');
export const view = (lab: Locator) => lab.locator('section[aria-label$="actual language computation"]');
export const table = (lab: Locator, chapter: number, label: string) => view(lab).getByRole('region', { name: `IV-${chapter} ${label}`, exact: true }).getByRole('table');
export const values = (result: NumericalResult, id: string): number[] => defined(result).tensors.find(t => t.id === id)!.values as number[];
export function defined(result: NumericalResult) {
  expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
// A relative budget for nonzero hand anchors: tiny positive values cannot pass as zero.
export function near(actual: number, expected: number) {
  if (expected === 0) exact(actual, 0);
  else expect(Math.abs(actual - expected)).toBeLessThanOrEqual(128 * Number.EPSILON * Math.abs(expected));
}
export function numericRecord(actual: Record<string, number>, expected: Record<string, number>) {
  expect(Object.keys(actual)).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) expect(actual[key] === expected[key], `${key}: actual=${actual[key]}, expected=${expected[key]}`).toBe(true);
}
export async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    const summary = details.locator(':scope > summary'); await summary.focus(); await summary.press('Enter');
    await expect(details).toHaveAttribute('open', '');
  }
}
export async function state(lab: Locator): Promise<Record<string, number>> {
  const details = lab.locator('details.trace-start'); await open(details);
  return Object.fromEntries(await details.locator('dl > div').evaluateAll(rows => rows.map(row => [row.querySelector('dt')!.textContent!, Number(row.querySelector('dd')!.textContent)])));
}
export async function edit(lab: Locator, patch: Record<string, number | string>) {
  for (const [key, value] of Object.entries(patch)) {
    const field = control(lab, key), group = field.locator('xpath=ancestor::details[contains(@class,"control-group")]');
    if (await group.count()) await open(group);
    if (await field.evaluate(element => element.tagName === 'SELECT')) await field.selectOption(String(value));
    else await field.fill(String(value));
  }
}
export async function reset(lab: Locator, initial: Record<string, number>) {
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  for (const [key, value] of Object.entries(initial)) await expect(control(lab, key)).toHaveValue(String(value));
  numericRecord(await state(lab), initial); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
}
export async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toContainText(reason);
  await expect(lab.locator('.trace, .trace-start, .tensor-inspector, output[data-output], .exercises')).toHaveCount(0);
  await expect(view(lab)).toHaveCount(0); await expect(picker(lab)).toHaveCount(0); await expect(traceSpeech(lab)).toHaveCount(0);
}
async function operation(row: Locator, step: StepRecord) {
  await expect(row.locator('th')).toHaveText(step.id);
  await expect(row.locator('td').nth(0).locator('div')).toHaveText(Object.entries(step.inputs).map(([key, value]) => `${key}=${String(value)}`));
  await expect(row.locator('td').nth(1).locator('div')).toHaveText(Object.entries(step.outputs).map(([key, value]) => `${key}=${String(value)}`));
}
// Bind the test-authored input separately from both derived runtime records.
const requestedStates = new WeakMap<NumericalResult, Record<string, number>>();
export function boundDerive(derive: (state: Record<string, number>) => NumericalResult) {
  return (state: Record<string, number>): NumericalResult => {
    const result = derive(state);
    requestedStates.set(result, { ...state });
    return result;
  };
}

type RuntimeVNode = {
  props?: { id?: string; derive?: unknown };
  __k?: Array<RuntimeVNode | null>;
  __c?: { __H?: { __?: Array<{ __?: unknown }> } };
};

async function capturedRecord(lab: Locator, chapter: number): Promise<NumericalResult> {
  return lab.evaluate((element, lessonId) => {
    const island = element.closest('astro-island') as (HTMLElement & { __k?: RuntimeVNode }) | null;
    if (!island?.__k) throw new Error('Hydrated lesson island not found');
    const stack: RuntimeVNode[] = [island.__k], matches: NumericalResult[] = [];
    while (stack.length) {
      const vnode = stack.pop()!;
      if (vnode.props?.id === lessonId && typeof vnode.props.derive === 'function') {
        for (const hook of vnode.__c?.__H?.__ ?? []) {
          const candidate = hook.__ as NumericalResult | undefined;
          if (candidate?.status === 'defined' && Array.isArray(candidate.steps) && Array.isArray(candidate.tensors)) matches.push(candidate);
        }
      }
      for (const child of vnode.__k ?? []) if (child) stack.push(child);
    }
    if (matches.length !== 1) throw new Error(`Expected one live lesson record; found ${matches.length}`);
    return matches[0];
  }, `IV-${chapter}`);
}

export async function admittedRecord(lab: Locator, node: NumericalResult) {
  const scenario = requestedStates.get(node);
  if (!scenario) throw new Error('Projection requires a separately bound test scenario');
  const chapter = Number((await lab.getAttribute('data-lesson'))!.slice(3));
  await expect.poll(async () => {
    try {
      const live = defined(await capturedRecord(lab, chapter));
      const actual = live.steps[0].inputs;
      return Object.keys(actual).length === Object.keys(scenario).length && Object.keys(scenario).every(
        key => Object.hasOwn(actual, key) && Object.is(actual[key], scenario[key]),
      );
    } catch { return false; }
  }, { message: 'Wait for the live lesson record to match the independently authored scenario', timeout: 10_000 }).toBe(true);
  const browser = defined(await capturedRecord(lab, chapter));
  const checker = fileURLToPath(new URL('./admission/check.py', import.meta.url));
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', checker], {
    cwd: process.cwd(), input: transport({ chapter, state: scenario, node, browser }), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  if (run.error || run.status !== 0) throw new Error(`Independent runtime admission failed: ${run.error ?? run.stderr}`);
  return browser;
}

// Shared by the production projection and deliberate stale-render controls.
export async function assertTraceProjection(lab: Locator, step: StepRecord, outputs: Record<string, number>) {
  numericRecord(await frame(lab, 'Inputs'), step.inputs); numericRecord(await frame(lab, 'Outputs'), step.outputs);
  for (const [side, values] of [['Inputs', step.inputs], ['Outputs', step.outputs]] as const) {
    const panel = lab.locator('.trace .operation-flow').getByRole('heading', { name: side, exact: true }).locator('..');
    await expect(panel.locator('dl > div > dt')).toHaveText(Object.keys(values));
    await expect(panel.locator('dl > div > dd')).toHaveText(Object.values(values).map(String));
  }
  const summarySpeech = Object.entries(outputs).slice(0, 4).map(([key, value]) => `${key} ${String(value)}`).join('. ');
  const outputSpeech = Object.entries(step.outputs).map(([key, value]) => `${key} ${String(value)}`).join('. ');
  await expect(traceSpeech(lab)).toHaveText(`${summarySpeech}. ${step.label}. ${step.explanation}. ${outputSpeech}`);
  await expect(traceSpeech(lab)).toContainText(step.label); await expect(traceSpeech(lab)).toContainText(step.explanation);
  for (const [key, value] of Object.entries(step.outputs)) await expect(traceSpeech(lab)).toContainText(`${key} ${String(value)}`);
}

export async function projection(lab: Locator, result: NumericalResult, everyFrame = true) {
  const expected = await admittedRecord(lab, result), chapter = Number((await lab.getAttribute('data-lesson'))!.slice(3));
  expect(Object.keys(expected)).toEqual(['status', 'outputs', 'steps', 'tensors']);
  const details = await inspector(lab);
  await expect(lab.getByRole('alert')).toHaveCount(0);
  numericRecord(await records(lab), expected.outputs);
  await expect(details.locator(':scope > dl > div > dd')).toHaveText(Object.values(expected.outputs).map(String));
  await expect(lab.locator('output[data-output]')).toHaveCount(4);
  for (const [key, value] of Object.entries(expected.outputs).slice(0, 4)) await expect(lab.locator(`output[data-output="${key}"]`)).toHaveText(String(value));
  await expect(details.locator('.tensor > h3')).toHaveText(expected.tensors.map(t => t.id));
  for (const tensor of expected.tensors) {
    expect(Object.keys(tensor)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
    expect(new Set(tensor.axes).size).toBe(tensor.axes.length);
    expect(tensor.values.length).toBe(tensor.shape.reduce((a, b) => a * b, 1));
    expect(tensor.precision).toBe(tensor.dtype === 'int32' ? 0 : 8);
    const box = details.getByRole('heading', { name: tensor.id, exact: true }).locator('..');
    await expect(box.locator(':scope > p')).toHaveText(`${tensor.axes.map((axis, i) => `${axis}=${tensor.shape[i]}`).join(' × ')} · ${tensor.dtype} · display precision ${tensor.precision} · ${tensor.provenance}`);
    await expect(box.locator('tbody th')).toHaveText(tensor.values.map((_, i) => String(i)));
    await expect(box.locator('tbody td')).toHaveText(tensor.values.map(String));
    for (const value of tensor.values) { expect(typeof value).toBe('number'); expect(Number.isFinite(value)).toBe(true); if (tensor.dtype === 'int32') expect(Number.isInteger(value)).toBe(true); }
    await expect(box.locator('thead th')).toHaveText(['Storage index', 'Value']);
    await expect(box.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
  }
  // Inspect EVERY physical row and class, including the row with no PAD distribution.
  if (chapter !== 42) {
    await open(view(lab).locator("details"));
    for (const id of ["E", "U", "Bias"]) await expect(table(lab, chapter, `${id} row-major storage`).locator("tbody td")).toHaveText(values(expected, id).map(String));
  }
  const rowCount = chapter === 40 ? expected.outputs.contextLength : 3;
  for (let t = 0; t < rowCount; t++) {
    await view(lab).getByRole('combobox', { name: 'Physical position / loss row to inspect', exact: true }).selectOption(String(t));
    const k = chapter === 41 ? values(expected, 'ComputedPositions').indexOf(t) : t;
    const rowSteps = expected.steps.filter(step => step.id.startsWith(`row_${t}_`));
    const saved = table(lab, chapter, `Saved operations for physical row ${t}`);
    await expect(saved.locator('tbody th')).toHaveText(rowSteps.map(step => step.id));
    for (const step of rowSteps) await operation(saved.locator(`[data-step="${step.id}"]`), step);
    if (chapter === 41) {
      const physical = table(lab, chapter, 'All three physical rows');
      for (let i = 0; i < 3; i++) {
        const labels: Record<number, string> = { 97: 'a', 98: 'b', 512: 'EOS', 768: 'PAD' };
        const input = values(expected, 'InputIDs')[i], target = values(expected, 'TargetIDs')[i];
        await expect(physical.locator('tbody tr').nth(i).locator('th,td')).toHaveText([String(i), `${labels[input]} (${input})`, `${labels[target]} (${target})`, ...['TargetRows', 'RequestedMask', 'IsPadding', 'Computed', 'EffectiveMask'].map(id => String(values(expected, id)[i]))]);
      }
      const map = values(expected, 'ComputedPositions');
      await expect(table(lab, chapter, 'Compact computed rows map back to physical positions').locator('tbody td')).toHaveText(map.map(String));
    }
    for (let c = 0; c < 3; c++) {
      await view(lab).getByRole('combobox', { name: 'Compact prediction class to inspect', exact: true }).selectOption(String(c));
      await expect(view(lab).getByRole('status')).toContainText(`Inspecting physical row ${t}, compact class ${c}.`);
      if (k < 0) {
        await expect(view(lab).locator('[data-language-uncomputed="true"]')).toContainText('There is no class probability, NLL or numeric tensor row');
        await expect(view(lab).getByRole('region', { name: `IV-${chapter} Probability row for physical position ${t}`, exact: true })).toHaveCount(0);
      } else {
        const probability = table(lab, chapter, `Probability row for physical position ${t}`);
        const ids = values(expected, 'ClassIDs'), labels = ['a', 'b', 'EOS'];
        for (let j = 0; j < 3; j++) await expect(probability.locator('tbody tr').nth(j).locator('th,td')).toHaveText([String(j), `${labels[j]} (${ids[j]})`, ...['Logits', 'Shifted', 'Terms', 'P'].map(id => String(values(expected, id)[k * 3 + j]))]);
        await expect(probability.locator('tbody tr[aria-current="true"] th')).toHaveText(String(c));
        await expect(view(lab)).toContainText(`Saved maximum=${String(values(expected, "Max")[k])}; S=${String(values(expected, "Denominator")[k])}; ln(S)=${String(values(expected, "LogS")[k])}; LSE=${String(values(expected, "LSE")[k])}.`);
        const winner = expected.steps.find(s => s.id === `row_${t}_argmax`)!;
        await expect(view(lab)).toContainText(`Highest computed logit selects ${labels[ids.indexOf(winner.outputs.nextID)]} (ID${winner.outputs.nextID}), stored probability ${String(winner.outputs.nextProbability)}.`);
        const affine = expected.steps.find(s => s.id === `row_${t}_affine_${c}`);
        if (affine) await expect(view(lab)).toContainText(`Selected affine ${affine.id}: products ${String(affine.outputs.product0)} and ${String(affine.outputs.product1)} sum to ${String(affine.outputs.sum)}; bias ${String(affine.inputs.bias)} gives logit ${String(affine.outputs.logit)}.`);
        const derivative = expected.steps.find(s => s.id === `gradient_${t}_${c}`);
        if (derivative) await expect(view(lab)).toContainText(`Saved ${derivative.id}: target indicator ${derivative.outputs.indicator}, weight/count factor ${String(derivative.outputs.factor)}, probability-minus-indicator ${String(derivative.outputs.difference)}, derivative ${String(derivative.outputs.gradient)}.`);
        const loss = expected.steps.find(s => s.id === `row_${t}_target`);
        if (loss) await expect(view(lab)).toContainText(`uses saved gap ${String(loss.outputs.gap)} plus saved ln(S) ${String(loss.inputs.logS)}, giving ${String(loss.outputs.nll)} nats. Weight ${String(loss.inputs.weight)} gives contribution ${String(loss.outputs.contribution)}.`);
      }
      if (chapter === 42) await expect(table(lab, chapter, 'Analytic derivative of weighted mean NLL').locator('tbody td')).toHaveText(values(expected, 'dLogits').map(String));
      if (chapter !== 40) for (const step of expected.steps.filter(s => s.id.startsWith('reduce_') || s.id === 'reduction' || s.id === `gradient_${t}_${c}`)) await operation(view(lab).locator(`[data-step="${step.id}"]`), step);
    }
  }
  await expect(picker(lab).locator('option')).toHaveText(expected.steps.map((step, i) => `${i + 1}. ${step.label}`));
  for (const [index, step] of expected.steps.entries()) {
    expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    if (!everyFrame) continue;
    const match = /^row_(\d+)_/.exec(step.id) || /^gradient_(\d+)_/.exec(step.id);
    if (match) await view(lab).getByRole('combobox', { name: 'Physical position / loss row to inspect', exact: true }).selectOption(match[1]);
    const gradient = /^gradient_\d+_(\d+)$/.exec(step.id);
    if (gradient) await view(lab).getByRole('combobox', { name: 'Compact prediction class to inspect', exact: true }).selectOption(gradient[1]);
    await picker(lab).selectOption(String(index));
    await expect(lab.locator('.trace > h3')).toHaveText(step.label);
    await expect(lab.locator('.trace > .equation')).toHaveText(step.equation);
    await expect(lab.locator('.trace > .equation')).toHaveAttribute('aria-label', `Equation: ${step.equation}`);
    await expect(lab.locator('.trace > p').nth(1)).toHaveText(step.explanation);
    await assertTraceProjection(lab, step, expected.outputs);
    const rendered = view(lab).locator(`[data-step="${step.id}"]`);
    if (await rendered.count()) await expect(rendered).toHaveAttribute('aria-current', 'true');
    await expect(view(lab).locator('[data-step][aria-current="true"]')).toHaveCount(await rendered.count());
  }
  return expected;
}
export async function exercises(lab: Locator, list: Exercise[], ids: string[], answers: number[], reasons: RegExp[]) {
  await expect(questions(lab)).toHaveCount(5); expect(list.map(q => q.id)).toEqual(ids); expect(list.map(q => q.answer)).toEqual(answers);
  for (const [i, question] of list.entries()) {
    const group = questions(lab).nth(i), radios = group.getByRole('radio');
    await expect(group.locator('legend')).toHaveText(`${i + 1}. ${question.prompt}`);
    await expect(group.locator('label')).toHaveText(question.options); await expect(radios).toHaveCount(3);
    expect(question.explanation).toMatch(reasons[i]);
    for (let option = 0; option < 3; option++) {
      await expect(radios.nth(option)).toHaveAttribute('name', `${await lab.getAttribute('data-lesson')}-${question.id}`);
      await expect(radios.nth(option)).toHaveAccessibleName(question.options[option]);
      await radios.nth(option).check(); await expect(radios.nth(option)).toBeChecked();
      await expect(group.getByRole('status')).toHaveText(`${option === answers[i] ? 'Correct. ' : 'Try again. '}${question.explanation}`);
    }
    await radios.nth(answers[i]).check();
  }
}
export async function lifecycle(lab: Locator, initial: Record<string, number>, firstAnswer: number) {
  const before = await records(lab), raw = await state(lab), prompt = await questions(lab).nth(2).locator('legend').textContent();
  const radio = questions(lab).first().getByRole('radio').nth(firstAnswer);
  await radio.focus(); await radio.press('Space'); await expect(radio).toBeChecked();
  for (const label of ['Physical position / loss row to inspect', 'Compact prediction class to inspect']) await nativeEnd(view(lab).getByRole('combobox', { name: label, exact: true }), '2');
  await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
  numericRecord(await records(lab), before); numericRecord(await state(lab), raw);
  await expect(questions(lab).nth(2).locator('legend')).toHaveText(prompt!);
  await nativeEnd(picker(lab), String((await picker(lab).locator('option').count()) - 1)); await clearedGrades(lab);
  await expect(lab.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
  numericRecord(await records(lab), before); numericRecord(await state(lab), raw);
  await picker(lab).press('Home'); await picker(lab).press('Enter'); await expect(picker(lab)).toHaveValue('0');
  await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
  await radio.check(); const next = lab.getByRole('button', { name: 'Next step', exact: true });
  await next.focus(); await next.press('Enter'); await expect(picker(lab)).toHaveValue('1'); await clearedGrades(lab);
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await expect(picker(lab)).toHaveValue('0');
  await reset(lab, initial);
}
export async function controlsLifecycle(lab: Locator, initial: Record<string, number>, controls: NumericControl[], firstAnswer: number) {
  expect(controls.map(c => c.key)).toEqual(Object.keys(initial));
  await expect(lab.locator('details.control-group > summary')).toHaveText([...new Set(controls.flatMap(c => c.group ? [c.group] : []))]);
  for (const group of await lab.locator('details.control-group').all()) {
    expect(await group.getAttribute('open')).toBeNull(); const toggle = group.locator(':scope > summary');
    await toggle.focus(); await toggle.press('Enter'); await expect(group).toHaveAttribute('open', '');
    await toggle.press('Space'); expect(await group.getAttribute('open')).toBeNull();
  }
  for (const spec of controls) {
    await reset(lab, initial);
    // Keep storage valid when changing the last slot away from PAD.
    const prepatch: Record<string, number> = spec.key === 's3' ? { s2: 97 } : {};
    await edit(lab, prepatch);
    const field = control(lab, spec.key);
    await expect(field).toHaveAccessibleName(spec.label);
    if (spec.choices) {
      await expect(field.locator('option')).toHaveText(spec.choices.map(c => c.label));
      expect(await field.locator('option').evaluateAll(options => options.map(o => (o as HTMLOptionElement).value))).toEqual(spec.choices.map(c => String(c.value)));
    } else {
      await expect(field).toHaveAttribute('type', 'number'); await expect(field).toHaveAttribute('min', String(spec.min)); await expect(field).toHaveAttribute('max', String(spec.max)); await expect(field).toHaveAttribute('step', 'any');
    }
    await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await questions(lab).first().getByRole('radio').nth(firstAnswer).check();
    const next = spec.key === 's3' ? 98 : spec.choices ? spec.choices.find(c => c.value !== initial[spec.key] && (spec.key[0] !== 's' || c.value === 97 || c.value === 98))!.value : initial[spec.key] === 0 ? .5 : 0;
    await edit(lab, { [spec.key]: next }); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
    numericRecord(await state(lab), { ...initial, ...prepatch, [spec.key]: next });
    if (!spec.choices) for (const endpoint of [spec.min, spec.max]) {
      await edit(lab, { [spec.key]: endpoint }); await expect(lab.getByRole('alert')).toHaveCount(0);
      exact((await frame(lab, 'Inputs'))[spec.key], endpoint);
    }
    for (const invalid of ['', String(spec.min - 1), String(spec.max + 1), ...(spec.choices ? ['0.5', 'NaN'] : ['1e309'])]) {
      if (spec.choices) {
        await field.evaluate((element, raw) => (element as HTMLSelectElement).add(new Option('Invalid test choice', raw)), invalid);
        await field.selectOption(invalid);
      } else await edit(lab, { [spec.key]: invalid });
      await unavailable(lab, spec.choices ? 'choose ' : 'enter a finite number');
      if (invalid === "" && spec.group) {
        const group = lab.locator(`details[data-control-group="${spec.group}"]`);
        await group.locator(":scope > summary").press("Enter");
        expect(await group.getAttribute("open")).toBeNull();
        const other = controls.find(c => !c.group && c.key !== spec.key)!;
        await edit(lab, { [other.key]: initial[other.key] });
        await unavailable(lab, `${spec.label}: enter a finite number`);
        await open(group);
      }
      await expect(field).toHaveAttribute('aria-invalid', 'true'); await expect(field).toHaveAttribute('aria-describedby', `${await lab.getAttribute('data-lesson')}-error`);
      await edit(lab, { [spec.key]: next });
      if (spec.choices) await field.locator('option').filter({ hasText: 'Invalid test choice' }).evaluateAll(options => options.forEach(o => o.remove()));
      await expect(field).toHaveAttribute('aria-invalid', 'false'); await expect(picker(lab)).toHaveValue('0'); await clearedGrades(lab);
      numericRecord(await state(lab), { ...initial, ...prepatch, [spec.key]: next });
    }
  }
  await reset(lab, initial);
}
export async function keyboardAndSources(page: Page, lab: Locator, chapter: 40 | 41 | 42) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await view(lab).getByRole('combobox', { name: "Physical position / loss row to inspect", exact: true }).selectOption("0");
  const choice = control(lab, chapter === 40 ? 'T' : chapter === 41 ? 'm2' : 'y2');
  await nativeEnd(choice, chapter === 40 ? '3' : chapter === 41 ? '1' : '512');
  const key = chapter === 42 ? 'z00' : 'e00'; await edit(lab, { [key]: 0 });
  const input = control(lab, key); await input.focus(); await input.press('ControlOrMeta+A'); await page.keyboard.insertText('1'); await expect(input).toBeFocused(); await expect(input).toHaveValue('1');
  for (const disclosure of await lab.locator('details').all()) await open(disclosure);
  const before = await records(lab), wrappers = lab.locator('.table-scroll');
  const names: string[] = [];
  for (const wrapper of await wrappers.all()) {
    await expect(wrapper).toHaveAttribute('role', 'region'); await expect(wrapper).toHaveAttribute('tabindex', '0'); await expect(wrapper).toHaveAccessibleName(/\S/);
    names.push((await wrapper.getAttribute('aria-label'))!);
    await wrapper.focus(); await expect(wrapper).toBeFocused(); await expect(wrapper.getByRole('table')).toHaveCount(1);
    await expect(wrapper.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
  }
  expect(new Set(names).size).toBe(names.length);
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) {
      // The shell may initially follow media preference without a data-theme attribute.
      await page.locator('#theme-toggle').click();
      if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').click();
    }
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    for (const [width, height] of [[390, 844], [820, 1180], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      for (const wrapper of await wrappers.all()) {
        const box = await wrapper.boundingBox(); expect(box).not.toBeNull(); expect(box!.width).toBeGreaterThan(0); expect(box!.width).toBeLessThanOrEqual(width);
      }
      const scroll = table(lab, chapter, 'Probability row for physical position 0').locator('..');
      if (width === 390 && await scroll.evaluate(e => e.scrollWidth > e.clientWidth)) {
        await scroll.evaluate(e => { e.scrollLeft = 0; }); await scroll.focus(); await scroll.press('ArrowRight'); await expect.poll(() => scroll.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
      }
    }
    numericRecord(await records(lab), before);
  }
  const sources = page.locator('details.python-source'); await expect(sources).toHaveCount(2);
  for (const [i, filename] of [`iv${chapter}.py`, 'language_reference.py'].entries()) {
    const disclosure = sources.nth(i); await open(disclosure);
    expect(await disclosure.locator('pre code').textContent()).toBe(await readFile(new URL(`../../../code/python/p10/${filename}`, import.meta.url), 'utf8'));
    const pre = disclosure.locator('pre'); await expect(pre).toHaveAttribute('tabindex', '0'); await pre.focus(); await expect(pre).toBeFocused();
  }
}
