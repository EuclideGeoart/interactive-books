import { test, expect, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { DEFAULT_IV50, deriveIV50 } from '../../../src/parts/p12/model/iv50';
import { exercisesIV50, iv50Controls } from '../../../src/parts/p12/IV50Lab';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { openLab } from '../p01/support';
import { open } from '../p10/b_support';
import { operations, table, tensor, values, step, token } from './a_support';

// SOURCE ONLY: 12 literal test declarations. Never import/discover/run under the human hold.
// Same-record DOM consistency only; owner unit/V5 witnesses supply independent mathematics.
test.setTimeout(300_000);
const slug = 'kv-cache-memory-latency-and-invalidation';
const keys = ['B', 'L', 'Hkv', 'T', 'Dk', 'Dv', 'bits', 'editKind', 'delta'];
const questionIDs = ['iv50-live-payload', 'iv50-live-work', 'iv50-probe-evidence', 'iv50-live-invalidation', 'iv50-transfer-rounding'];
const answers = [0, 1, 2, 0, 1];
const view = (lab: Locator) => lab.locator('section.cache-budget-view[data-cache-budget]');
const control = (lab: Locator, key: string) => lab.locator(`#IV-50-${key}`);
const picker = (lab: Locator) => control(lab, 'trace');
const questions = (lab: Locator) => lab.locator('.exercises > fieldset');
const question = (lab: Locator, id: string) => lab.locator(`.exercises > fieldset:has(input[type="radio"][name="IV-50-${id}"])`);
const pairs = (record: Record<string, number>) => Object.entries(record).map(([key, value]) => [key, String(value)]);
async function entries(dl: Locator) {
  return dl.locator(':scope > div').evaluateAll(rows => rows.map(row => [row.querySelector('dt')!.textContent!, row.querySelector('dd')!.textContent!]));
}
function record(patch: Record<string, number> = {}): DefinedTextResult {
  const result = deriveIV50({ ...DEFAULT_IV50, ...patch });
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
async function edit(lab: Locator, patch: Record<string, number | string>) {
  for (const [key, value] of Object.entries(patch)) {
    if (key === 'bits' || key === 'editKind') await control(lab, key).selectOption(String(value));
    else await control(lab, key).fill(String(value));
  }
}
async function cleared(lab: Locator) {
  await expect(questions(lab).getByRole('status')).toHaveCount(0);
  await expect(questions(lab).locator('input:checked')).toHaveCount(0);
}
async function reset(lab: Locator) {
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  for (const key of keys) await expect(control(lab, key)).toHaveValue(String(DEFAULT_IV50[key as keyof typeof DEFAULT_IV50]));
  await expect(picker(lab)).toHaveValue('0');
  await cleared(lab);
}
async function frame(lab: Locator, saved: DefinedTextResult, index: number) {
  const source = saved.steps[index];
  await picker(lab).selectOption(String(index));
  await expect(lab.locator('.trace > h3')).toHaveText(source.label);
  await expect(lab.locator('.trace > .equation')).toHaveText(source.equation);
  await expect(lab.locator('.trace > .equation')).toHaveAccessibleName(`Equation: ${source.equation}`);
  await expect(lab.locator('.trace > p').last()).toHaveText(source.explanation);
  const lists = lab.locator('.trace .operation-flow dl');
  expect(await entries(lists.nth(0))).toEqual(pairs(source.inputs));
  expect(await entries(lists.nth(1))).toEqual(pairs(source.outputs));
  await expect(lab.locator('.trace .operation-flow h4')).toHaveText(['Inputs', 'Outputs']);
  await expect(lab.locator('.sr-only[role="status"]')).toHaveText(`${Object.entries(saved.outputs).slice(0, 4).map(([key, value]) => `${key} ${value}`).join('. ')}. ${source.label}. ${source.explanation}. ${Object.entries(source.outputs).map(([key, value]) => `${key} ${value}`).join('. ')}`);
  await expect(lab.locator('.sr-only[role="status"]')).toHaveAttribute('aria-atomic', 'true');
  await expect(view(lab).locator('[data-cache-selected-step]')).toHaveAttribute('data-cache-selected-step', source.id);
  await cleared(lab);
}
async function fullRecord(lab: Locator, saved: DefinedTextResult, everyFrame = false) {
  const accepted = saved.outputs.reuseAccepted === 1;
  expect(Object.keys(saved)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  expect(saved.steps).toHaveLength(accepted ? 177 : 120);
  expect(saved.tensors).toHaveLength(accepted ? 138 : 71);
  const start = lab.locator('details.trace-start'); await open(start);
  expect(await entries(start.locator('dl'))).toEqual(keys.map(key => [key, String(saved.outputs[key])]));
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(lab.locator('.numeric-summary output')).toHaveCount(4);
  for (const [key, value] of Object.entries(saved.outputs).slice(0, 4)) await expect(lab.locator(`output[data-output="${key}"]`)).toHaveText(String(value));
  const inspector = lab.locator('details.tensor-inspector'); await open(inspector);
  expect(await entries(inspector.locator(':scope > dl'))).toEqual(pairs(saved.outputs));
  await expect(inspector.locator('.tensor > h3')).toHaveText(saved.tensors.map(item => item.id));
  for (const [i, item] of saved.tensors.entries()) {
    const box = inspector.locator('.tensor').nth(i);
    await expect(box.locator(':scope > p')).toHaveText(`${item.axes.map((axis, j) => `${axis}=${item.shape[j]}`).join(' × ')} · ${item.dtype} · display precision ${item.precision} · ${item.provenance}`);
    await expect(box.locator('tbody th')).toHaveText(item.values.map((_, j) => String(j)));
    await expect(box.locator('tbody td')).toHaveText(item.values.map(String));
    await expect(box.getByRole('region')).toHaveAccessibleName(`${item.id} numerical values`);
    expect(item.shape.every(size => size >= 1 && size <= 64)).toBe(true);
    expect(item.values.length).toBe(item.shape.reduce((product, size) => product * size, 1));
  }
  await expect(picker(lab).locator('option')).toHaveText(saved.steps.map((source, i) => `${i + 1}. ${source.label}`));
  const aliases = saved.steps.flatMap(source => Object.entries(source.outputs).map(([key, value]) => [`${source.id}_${key}`, value] as const));
  expect(Object.entries(saved.outputs).slice(accepted ? 57 : 53)).toEqual(aliases);
  if (everyFrame) for (const [i] of saved.steps.entries()) await frame(lab, saved, i);
  await frame(lab, saved, 0);
}
async function texts(lab: Locator, saved: DefinedTextResult) {
  const root = view(lab), t = saved.texts, o = saved.outputs;
  expect(Object.keys(t)).toEqual(['plannerScope', 'storagePolicy', 'workPolicy', 'probeScope', 'editField', 'attemptStatus', 'failureCode', 'failureReason', 'modelIdentityPolicy', 'positionPolicy', 'roundingPolicy', 'cacheTrust', 'payloadMetricNames', 'tokenMetricNames', 'workMetricNames', 'parameterNames']);
  const planner = root.locator('[data-budget-planner]');
  await expect(planner.locator(':scope > p').nth(0)).toHaveText(`${t.plannerScope} ${t.storagePolicy}`);
  await expect(planner).toContainText(String(t.workPolicy));
  await expect(planner.locator(':scope > p').nth(1)).toHaveText(`Separate from the real probe: ${t.probeScope}`);
  await expect(root.locator('[data-budget-probe] > p').first()).toHaveText(`Independent of all seven analytical controls: ${t.probeScope}`);
  for (const [id, names] of [['PlannerPayload', 'payloadMetricNames'], ['PlannerToken', 'tokenMetricNames'], ['PlannerWork', 'workMetricNames']] as const) {
    const node = root.locator(`[data-budget-vector="${id}"]`), item = tensor(saved, id);
    await expect(node.locator(':scope > p')).toHaveText(`${JSON.stringify(item.shape)} · ${item.axes.join(',')} · ${item.dtype} · display precision ${item.precision}. ${item.provenance}`);
    await expect(node.locator('tbody th')).toHaveText(t[names] as string[]);
    for (const [i, name] of (t[names] as string[]).entries()) await expect(node.locator(`[data-budget-metric="${name}"]`).locator('th,td')).toHaveText([name, String(item.values[i])]);
  }
  const parameters = root.getByText('All26 baseline and actual requested parameters, including inactive entries', { exact: true }).locator('..'); await open(parameters);
  await expect(parameters.locator('tbody th')).toHaveText(t.parameterNames as string[]);
  for (const [i, name] of (t.parameterNames as string[]).entries()) await expect(parameters.locator(`[data-budget-parameter="${name}"]`).locator('th,td')).toHaveText([name, String(values(saved, 'ProbeBaselineParameters')[i]), String(values(saved, 'ProbeTargetParameters')[i])]);
  const outcome = root.locator('[data-budget-outcome]');
  await expect(outcome).toHaveAttribute('data-budget-outcome', String(t.attemptStatus));
  await expect(outcome).toContainText(`Request ${t.attemptStatus}. Edit field=${t.editField}; delta used=${o.deltaUsed}; actual represented target=${o.targetValue}; model changed=${o.modelChanged}.`);
  await expect(outcome).toHaveAttribute('aria-live', 'polite'); await expect(outcome).toHaveAttribute('aria-atomic', 'true');
  if (o.reuseAccepted) {
    expect(t.failureCode).toBe(''); expect(t.failureReason).toBe('');
    await expect(root.locator('[data-budget-fault-code], [data-budget-fault-reason]')).toHaveCount(0);
  } else {
    await expect(root.locator('[data-budget-fault-code]')).toHaveText(String(t.failureCode));
    await expect(root.locator('[data-budget-fault-reason]')).toHaveText(String(t.failureReason));
  }
  const rounding = root.getByText('Why a tiny nonzero edit can leave the model unchanged', { exact: true }).locator('..'); await open(rounding);
  await expect(rounding.locator(':scope > p').nth(1)).toHaveText(String(t.roundingPolicy));
  const policy = root.getByText('Cache trust, model identity and numerical limits', { exact: true }).locator('..'); await open(policy);
  for (const [i, name] of ['cacheTrust', 'modelIdentityPolicy', 'positionPolicy'].entries()) await expect(policy.locator(':scope > p').nth(i)).toHaveText(String(t[name]));
  await expect(policy).toContainText('This probe computes no cached/full comparison or difference tensors');
  await expect(policy).toContainText('conditional on their declared math-library error premise');
}
async function cacheRows(lab: Locator, saved: DefinedTextResult, stem: string) {
  const ids = values(saved, `${stem}IDs`), positions = values(saved, `${stem}Positions`);
  const rows = view(lab).locator(`[data-cache-row^="${stem}"]`); await expect(rows).toHaveCount(ids.length);
  for (const [i, id] of ids.entries()) await expect(rows.nth(i).locator('th,td')).toHaveText([String(i), token(id), String(positions[i]), ...values(saved, `${stem}Keys`).slice(i * 2, i * 2 + 2).map(String), ...values(saved, `${stem}Values`).slice(i * 2, i * 2 + 2).map(String)]);
}
async function path(lab: Locator, saved: DefinedTextResult, prefix: 'prefill' | 'probe', query: number, key: number, compact: number) {
  const cached = prefix === 'probe', local = cached ? 0 : query;
  await control(lab, 'path').selectOption(prefix);
  for (const [name, value] of [['query', query], ['key', key], ['class', compact]] as const) await control(lab, name).selectOption(String(value));
  const root = view(lab).locator(`[data-cache-path="${prefix}"]`), get = (id: string) => values(saved, `${prefix}_${id}`);
  const ids = get(cached ? 'AfterIDs' : 'InputIDs'), classes = get('ClassIDs');
  await expect(root.locator('h4')).toHaveText(`${prefix}: actual query at absolute position ${query}`);
  for (const id of ['X', 'LN1', 'AttentionOutput', 'R1', 'LN2', 'F', 'Y']) await expect(root.locator(`[data-cache-feature="${id}"]`).locator('th,td')).toHaveText([id, ...get(id).slice(local * 2, local * 2 + 2).map(String)]);
  for (const [j, id] of ids.entries()) {
    const offset = local * ids.length + j, allowed = tensor(saved, `${prefix}_Attentionallowed`).values[offset];
    await expect(root.locator(`[data-cache-key="${j}"]`).locator('th,td')).toHaveText([`${j} / ${token(id)}`, JSON.stringify(get(cached ? 'AfterKeys' : 'RotatedKHeads').slice(j * 2, j * 2 + 2)), String(get('Attentionraw')[offset]), String(get('Attentionscores')[offset]), allowed ? 'true — allowed' : 'false — masked', String(get('Attentionprobabilities')[offset]), JSON.stringify(get(cached ? 'AfterValues' : 'ProjectionVHeads').slice(j * 2, j * 2 + 2))]);
    expect(allowed).toBe(j <= query); if (!allowed) expect(get('Attentionprobabilities')[offset]).toBe(0);
  }
  await expect(root.locator('[data-cache-key][aria-current="true"]')).toHaveAttribute('data-cache-key', String(key));
  const rotations = table(root, `${prefix} actual rotations`).locator('tbody tr');
  for (const [i, name, position] of [[0, 'Q', local], [1, 'K', cached ? 0 : key]] as const) {
    const rotation = step(saved, `${prefix}_rope_${name}_${position}`);
    await expect(rotations.nth(i).locator('th,td')).toHaveText([name, String(rotation.inputs.position ?? rotation.inputs.t), JSON.stringify([rotation.inputs.x0, rotation.inputs.x1]), ...['angle', 'cos', 'sin'].map(k => String(rotation.outputs[k])), JSON.stringify([rotation.outputs.rotated0, rotation.outputs.rotated1])]);
  }
  const hidden = table(root, `${prefix} complete hidden FFN row`).locator('tbody tr');
  for (let m = 0; m < 3; m++) await expect(hidden.nth(m).locator('th,td')).toHaveText([String(m), String(get('Z')[local * 3 + m]), String(get('Hidden')[local * 3 + m])]);
  const distribution = (id: string) => get(cached ? `Choice${id}` : id);
  for (const [c, id] of classes.entries()) await expect(root.locator(`[data-cache-class="${c}"]`).locator('th,td')).toHaveText([`${c} / ${token(id)}`, String(get('Logits')[local * classes.length + c]), ...['Shifted', 'Terms', 'P'].map(name => String(distribution(name)[local * classes.length + c]))]);
  await expect(root.locator('[data-cache-class][aria-current="true"]')).toHaveAttribute('data-cache-class', String(compact));
  const scalar = (id: string) => distribution(id)[local];
  await expect(root).toContainText(`Saved maximum=${cached ? step(saved, `${prefix}_class_max`).outputs.max : scalar('Max')}, denominator=${scalar('Denominator')}, logS=${scalar('LogS')}, LSE=${scalar('LSE')}. Winner=${token(scalar(cached ? 'NextID' : 'NextIDs'))}; probability=${scalar('NextProbability')}.`);
  const scoreIDs = cached ? [`score_${key}`, 'row', 'mix_0', 'mix_1'] : [`heads_score_0_0_${local}_${key}`, `heads_row_0_0_${local}`, `heads_head_mix_0_0_${local}_0`, `heads_head_mix_0_0_${local}_1`];
  await operations(table(root, `${prefix} selected score and normalization`), scoreIDs.map(id => step(saved, `${prefix}_${id}`)));
  const readoutIDs = cached ? [`readout_${compact}`, 'class_max', `class_exp_${compact}`, 'class_normalize', `class_probability_${compact}`, 'class_argmax'] : [`readout_${local}_${compact}`, `class_${local}_max`, `class_${local}_exp_${compact}`, `class_${local}_normalize`, `class_${local}_probability_${compact}`, `class_${local}_argmax`];
  await operations(table(root, `${prefix} selected readout and stable class normalization`), readoutIDs.map(id => step(saved, `${prefix}_${id}`)));
  await operations(table(root, `${prefix} complete arithmetic`), saved.steps.filter(source => source.id.startsWith(`${prefix}_`)));
  const metadata = root.getByText('All saved path tensor shapes and provenance', { exact: true }).locator('..'); await open(metadata);
  await expect(metadata.locator(':scope > p')).toHaveText(saved.tensors.filter(item => item.id.startsWith(`${prefix}_`)).map(item => `${item.id} ${JSON.stringify(item.shape)} · ${item.axes.join(',')} · ${item.dtype} · precision ${item.precision} · ${item.provenance}`));
}
async function probe(lab: Locator, saved: DefinedTextResult) {
  const root = view(lab), o = saved.outputs;
  await cacheRows(lab, saved, 'prefill_Cache'); await cacheRows(lab, saved, 'attempt_');
  await expect(root.locator('[data-budget-expected-ids]')).toHaveText(JSON.stringify(values(saved, 'ProbeExpectedIDs')));
  const calls = table(root, 'IV-50 actual probe call work').locator('tbody tr');
  await expect(calls).toHaveCount(3);
  for (const [i, cells] of [
    ['One actual full prefill', String(o.prefillQueryRows), String(o.prefillScoreCells)],
    [`Guarded append${o.reuseAccepted ? '' : ' — neural call rejected before work'}`, String(o.appendQueryRows), String(o.appendScoreCells)],
    ['Actual harness total', String(o.actualHarnessRows), String(o.actualHarnessScoreCells)],
  ].entries()) await expect(calls.nth(i).locator('th,td')).toHaveText(cells);
  await operations(table(root, 'IV-50 analytical budget arithmetic'), saved.steps.filter(source => source.id.startsWith('planner_')));
  await operations(table(root, 'IV-50 actual request edit and guarded outcome'), saved.steps.filter(source => source.id === 'probe_edit' || source.id === 'probe_outcome'));
  await operations(table(root, 'IV-50 setup, capture and actual harness counts'), saved.steps.filter(source => ['setup', 'prefill_capture', 'finish'].includes(source.id)));
  if (o.reuseAccepted) {
    await cacheRows(lab, saved, 'probe_Before'); await cacheRows(lab, saved, 'probe_After');
    await operations(table(root, 'IV-50 actual accepted retained copies'), [step(saved, 'probe_append')]);
    await expect(root.locator('[data-budget-append-prediction]')).toHaveText(`Actual append winner=${token(o.appendNextID)}, stored probability=${o.appendNextProbability}; actual retained-copy flag=${o.retainedExact}. Every per-coordinate copy flag is saved in the append operation.`);
  } else {
    await expect(root.locator('[data-budget-append-prediction], [data-cache-row^="probe_"], [data-cache-path="probe"]')).toHaveCount(0);
    await expect(control(lab, 'path').locator('option')).toHaveCount(1);
    await expect(control(lab, 'path').locator('option')).toHaveAttribute('value', 'prefill');
    await expect(control(lab, 'path').locator('option')).toHaveText('Actual full prefill');
    expect(saved.tensors.filter(item => item.id.startsWith('probe_'))).toHaveLength(0);
    expect(saved.steps.filter(source => source.id.startsWith('probe_')).map(source => source.id)).toEqual(['probe_edit', 'probe_outcome']);
    for (const name of ['retainedExact', 'appendNextRow', 'appendNextID', 'appendNextProbability']) expect(Object.hasOwn(saved.outputs, name)).toBe(false);
  }
  await expect(root.locator('[data-cache-comparisons], [data-cache-comparison]')).toHaveCount(0);
}
async function grade(lab: Locator, saved: DefinedTextResult) {
  const sources = exercisesIV50(saved);
  expect(sources.map(source => source.id)).toEqual(questionIDs); expect(sources.map(source => source.answer)).toEqual(answers);
  await expect(questions(lab)).toHaveCount(5);
  for (const [i, source] of sources.entries()) {
    const group = question(lab, source.id), radios = group.getByRole('radio');
    await expect(group).toHaveCount(1); await expect(group.locator('legend')).toHaveText(`${i + 1}. ${source.prompt}`);
    await expect(group.locator('label')).toHaveText(source.options); await expect(radios).toHaveCount(3);
    expect(source.explanation.length).toBeGreaterThan(60);
    for (const [j, option] of source.options.entries()) {
      await expect(radios.nth(j)).toHaveAttribute('name', `IV-50-${source.id}`); await expect(radios.nth(j)).toHaveAccessibleName(option);
      await radios.nth(j).check(); await expect(radios.nth(j)).toBeChecked();
      await expect(group.getByRole('status')).toHaveText(`${j === source.answer ? 'Correct. ' : 'Try again. '}${source.explanation}`);
    }
    await radios.nth(source.answer).check();
  }
}
async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toHaveAttribute('id', 'IV-50-error'); await expect(lab.getByRole('alert')).toContainText(reason);
  for (const key of keys) {
    await expect(control(lab, key)).toHaveAttribute('aria-invalid', 'true');
    await expect(control(lab, key)).toHaveAttribute('aria-describedby', 'IV-50-error');
  }
  await expect(lab.locator('.numeric-summary, .trace-start, .trace, .tensor-inspector, .exercises, .cache-budget-view, .sr-only[role="status"]')).toHaveCount(0);
  await expect(picker(lab)).toHaveCount(0);
}

test('default: all177 frames,138 tensors, aliases,16 texts and real paths reach numeric DOM', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug), saved = record();
  expect(['payloadBytes', 'nextPayloadBytes', 'bytesPerToken', 'reuseAccepted'].map(key => saved.outputs[key])).toEqual([64, 96, 32, 1]);
  await fullRecord(lab, saved, true); await texts(lab, saved); await probe(lab, saved);
  await path(lab, saved, 'probe', 2, 2, 2);
  await path(lab, saved, 'prefill', 1, 1, 1); await path(lab, saved, 'prefill', 0, 1, 2);
  await grade(lab, saved);
});

test('rejection: all120 frames,71 tensors and exact prefix fault retain only genuine prefill', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug); await edit(lab, { editKind: 2 }); const saved = record({ editKind: 2 });
  await fullRecord(lab, saved, true); await texts(lab, saved); await probe(lab, saved);
  await path(lab, saved, 'prefill', 0, 1, 2); await path(lab, saved, 'prefill', 1, 0, 0); await grade(lab, saved);
});

test('T0 and maximum: exact large counts render in fixed vectors without planner-sized neural evidence', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug), baseline = record();
  const cases: [Record<string, number>, number[]][] = [
    [{ T: 0 }, [0, 32, 32, 1, 1]],
    [{ B: 4, L: 64, Hkv: 32, T: 8192, Dk: 256, Dv: 256 }, [274877906944, 274911461376, 33554432, 67117056, 549890039808]],
  ];
  for (const [patch, expected] of cases) {
    await reset(lab); await edit(lab, patch); const saved = record(patch);
    expect(['payloadBytes', 'nextPayloadBytes', 'bytesPerToken', 'cachedScoreCells', 'fullScoreCells'].map(key => saved.outputs[key])).toEqual(expected);
    expect(saved.tensors.slice(3)).toEqual(baseline.tensors.slice(3));
    expect(saved.steps.filter(source => source.id.startsWith('prefill_') || source.id.startsWith('probe_'))).toEqual(baseline.steps.filter(source => source.id.startsWith('prefill_') || source.id.startsWith('probe_')));
    expect(saved.tensors.slice(0, 3).map(item => [item.shape, item.dtype, item.precision])).toEqual([[[8], 'float64', 0], [[6], 'float64', 0], [[6], 'float64', 0]]);
    await fullRecord(lab, saved); await texts(lab, saved); await probe(lab, saved); await grade(lab, saved);
  }
});

test('each analytical control and all four bit widths refresh live budgets while the probe stays fixed', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug), baseline = record();
  const patches: Record<string, number>[] = [{ B: 2 }, { L: 2 }, { Hkv: 2 }, { T: 3 }, { Dk: 3 }, { Dv: 3 }, { bits: 8 }, { bits: 16 }, { bits: 32 }, { bits: 64 }];
  for (const patch of patches) {
    await reset(lab); await grade(lab, baseline); await edit(lab, patch); await cleared(lab); const saved = record(patch);
    expect(saved.tensors.slice(3)).toEqual(baseline.tensors.slice(3));
    await fullRecord(lab, saved); await texts(lab, saved); await grade(lab, saved);
    if (patch.bits) {
      expect(saved.outputs.payloadBytes).toBe(patch.bits); expect(saved.outputs.nextPayloadBytes).toBe(patch.bits * 1.5);
      expect(saved.outputs.bytesPerToken).toBe(patch.bits / 2);
    }
  }
});

test('all six real requests show exact faults, detached metadata and all five live corrective branches', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug);
  const faults = ['', 'CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===.', 'CACHE_PREFIX_MISMATCH: the requested ordered prefix must equal cache.ids.', 'CACHE_POSITION_MISMATCH: positions must be exact ordered integers 0..N-1.', 'CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===.', 'CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===.'];
  for (const editKind of [0, 1, 2, 3, 4, 5]) {
    await edit(lab, { editKind, delta: 0.5 }); const saved = record({ editKind });
    expect(saved.outputs.reuseAccepted).toBe(editKind === 0 ? 1 : 0);
    expect(saved.texts.failureReason).toBe(faults[editKind]);
    expect(saved.texts.failureCode).toBe(editKind === 0 ? '' : editKind === 3 ? 'INVALID_INPUT' : 'UNAVAILABLE');
    expect(values(saved, 'ProbeExpectedIDs')).toEqual(editKind === 2 ? [98, 97] : [97, 98]);
    expect(values(saved, 'attempt_Positions')).toEqual(editKind === 3 ? [1, 2] : [0, 1]);
    expect(values(saved, 'prefill_CachePositions')).toEqual([0, 1]);
    for (const family of ['IDs', 'Keys', 'Values']) expect(values(saved, `attempt_${family}`)).toEqual(values(saved, `prefill_Cache${family}`));
    await fullRecord(lab, saved); await texts(lab, saved); await probe(lab, saved); await grade(lab, saved);
  }
});

test('three model fields follow signed zero, asymmetric RN ties, changed neighbors, subnormals and endpoints', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug);
  const anchors = [
    ['0', 0, 1, 1], ['-0', -0, 1, 1], ['1.1102230246251565e-16', 2 ** -53, 1, 1],
    ['-5.551115123125783e-17', -(2 ** -54), 1, 1], ['5e-324', Number.MIN_VALUE, 1, 1], ['-5e-324', -Number.MIN_VALUE, 1, 1],
    ['2.220446049250313e-16', 2 ** -52, 1.0000000000000002, 0], ['-1.1102230246251565e-16', -(2 ** -53), 0.9999999999999999, 0],
    ['-1', -1, 0, 0], ['1', 1, 2, 0],
  ] as const;
  for (const [editKind, field] of [[1, 'e00'], [4, 'u00'], [5, 'e40']] as const) for (const [raw, delta, target, accepted] of anchors) {
    await edit(lab, { editKind, delta: raw }); const saved = record({ editKind, delta });
    expect(saved.outputs.targetValue).toBe(target); expect(saved.outputs.reuseAccepted).toBe(accepted); expect(saved.outputs.modelChanged).toBe(1 - accepted);
    expect(saved.texts.editField).toBe(field);
    await expect(control(lab, 'delta')).toHaveValue(raw);
    await texts(lab, saved); await probe(lab, saved);
    await expect(picker(lab).locator('option')).toHaveCount(accepted ? 177 : 120);
    await grade(lab, saved);
  }
});

test('accepted-to-rejected-to-accepted transitions remove stale append evidence and clamp inspection safely', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug);
  await path(lab, record(), 'probe', 2, 2, 2);
  for (const editKind of [1, 2, 3, 4, 5]) {
    await edit(lab, { editKind, delta: 0.5 }); const rejected = record({ editKind });
    await probe(lab, rejected); await expect(control(lab, 'path')).toHaveValue('prefill');
    await expect(control(lab, 'query')).toHaveValue('1'); await expect(control(lab, 'key')).toHaveValue('1');
    await expect(view(lab).locator('[data-cache-path="prefill"]')).toBeVisible();
    await expect(lab.locator('.tensor-inspector .tensor > h3')).toHaveCount(71);
    await edit(lab, { editKind: 0 }); await probe(lab, record());
    await expect(control(lab, 'path')).toHaveValue('probe'); await expect(control(lab, 'query')).toHaveValue('2');
    await expect(lab.locator('.tensor-inspector .tensor > h3')).toHaveCount(138);
  }
});

test('invalid numeric drafts and fractional model errors describe every raw control and remove stale results', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug);
  for (const spec of iv50Controls.filter(item => !item.choices)) for (const raw of ['', String(spec.min - 1), String(spec.max + 1)]) {
    await grade(lab, record()); await edit(lab, { [spec.key]: raw });
    await unavailable(lab, `${spec.label}: enter a finite number from ${spec.min} to ${spec.max}.`);
    await expect(control(lab, spec.key)).toHaveValue(raw); await reset(lab);
  }
  // Fractional values are in native min/max range: this is the MODEL-error ARIA regression.
  for (const [key, reason] of [['B', 'B must be an integer from 1 to 4.'], ['Dk', 'Dk must be an integer from 1 to 256.']] as const) {
    await edit(lab, { [key]: '1.5' }); await unavailable(lab, reason); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT');
    await edit(lab, { [key]: 1 }); await expect(lab.getByRole('alert')).toHaveCount(0);
    for (const name of keys) { await expect(control(lab, name)).toHaveAttribute('aria-invalid', 'false'); await expect(control(lab, name)).not.toHaveAttribute('aria-describedby', /.+/); }
    await cleared(lab); await reset(lab);
  }
  for (const editKind of [0, 2, 3]) {
    await edit(lab, { editKind }); await expect(control(lab, 'delta')).toBeEnabled();
    await edit(lab, { delta: '' }); await unavailable(lab, 'delta — model edit amount (always validated)');
    await edit(lab, { delta: -2 }); await unavailable(lab, 'delta — model edit amount (always validated)');
    await edit(lab, { delta: 1 }); await expect(lab.getByRole('alert')).toHaveCount(0);
    const saved = record({ editKind, delta: 1 }); await texts(lab, saved); await grade(lab, saved);
    await reset(lab);
  }
});

test('all grades reset on raw edits, reset, Previous, Next and direct trace seek', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug), saved = record();
  await grade(lab, saved); await picker(lab).selectOption('1'); await cleared(lab);
  await grade(lab, saved); await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await cleared(lab);
  await grade(lab, saved); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await cleared(lab);
  await grade(lab, saved); await edit(lab, { T: 3 }); await cleared(lab); await expect(picker(lab)).toHaveValue('0');
  await grade(lab, record({ T: 3 })); await reset(lab);
  await grade(lab, saved); await reset(lab);
  await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
  await picker(lab).selectOption('176'); await expect(lab.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
  await frame(lab, saved, 176);
});

test('path/query/key/class inspection preserves cursor, inputs and grades with matching absolute queries', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug), saved = record();
  await frame(lab, saved, saved.steps.findIndex(source => source.id === 'probe_append')); await grade(lab, saved);
  const cursor = await picker(lab).inputValue(), start = await lab.locator('.trace-start dl').textContent();
  await path(lab, saved, 'probe', 2, 2, 2);
  await control(lab, 'path').selectOption('prefill'); await expect(control(lab, 'query')).toHaveValue('1'); await expect(control(lab, 'key')).toHaveValue('1');
  await path(lab, saved, 'prefill', 0, 1, 0);
  await control(lab, 'path').focus(); await control(lab, 'path').press('End'); await control(lab, 'path').press('Tab');
  await expect(control(lab, 'path')).toHaveValue('probe'); await expect(control(lab, 'query')).toHaveValue('2');
  await expect(control(lab, 'query')).toBeFocused();
  await expect(picker(lab)).toHaveValue(cursor); expect(await lab.locator('.trace-start dl').textContent()).toBe(start);
  for (const [i, id] of questionIDs.entries()) { await expect(question(lab, id).getByRole('radio').nth(answers[i])).toBeChecked(); await expect(question(lab, id).getByRole('status')).toContainText('Correct.'); }
  await expect(table(view(lab), 'IV-50 actual accepted retained copies').locator('[data-cache-step="probe_append"]')).toHaveAttribute('aria-current', 'true');
});

test('nine native controls, keyboard grading, captions, headers and labelled focus regions use actual DOM', async ({ page }) => {
  const lab = await openLab(page, 'IV-50', slug);
  expect(Object.keys(DEFAULT_IV50)).toEqual(keys); expect(iv50Controls.map(item => item.key)).toEqual(keys);
  expect(iv50Controls[0].label).toBe('B — sequences in the analytical batch');
  expect(iv50Controls.find(item => item.key === 'bits')!.choices!.map(choice => choice.value)).toEqual([8, 16, 32, 64]);
  expect(iv50Controls.find(item => item.key === 'editKind')!.choices!.map(choice => choice.value)).toEqual([0, 1, 2, 3, 4, 5]);
  await expect(view(lab).locator('[data-budget-planner]')).toContainText('Each batch entry contributes one independent sequence');
  await expect(lab.locator('input[type="number"][name], select[name], textarea[name]')).toHaveCount(9);
  for (const spec of iv50Controls) {
    const field = control(lab, spec.key);
    await expect(field).toHaveAccessibleName(spec.label); await expect(field).toHaveAttribute('name', spec.key); await expect(field).toHaveAttribute('aria-invalid', 'false');
    await field.focus(); await expect(field).toBeFocused();
    if (spec.choices) {
      await expect(field.locator('option')).toHaveText(spec.choices.map(choice => choice.label));
      for (const [i, choice] of spec.choices.entries()) await expect(field.locator('option').nth(i)).toHaveAttribute('value', String(choice.value));
    } else for (const [name, value] of [['type', 'number'], ['min', spec.min], ['max', spec.max], ['step', spec.step ?? 'any']] as const) await expect(field).toHaveAttribute(name, String(value));
  }
  await control(lab, 'B').focus(); await control(lab, 'B').press('ArrowUp'); await expect(control(lab, 'B')).toHaveValue('2');
  await control(lab, 'B').press('Tab'); await expect(control(lab, 'L')).toBeFocused(); await reset(lab);
  const radios = question(lab, questionIDs[0]).getByRole('radio'); await radios.nth(0).focus(); await radios.nth(0).press('Space');
  await expect(question(lab, questionIDs[0]).getByRole('status')).toContainText('Correct.');
  await radios.nth(0).press('ArrowRight'); await expect(radios.nth(1)).toBeChecked(); await expect(question(lab, questionIDs[0]).getByRole('status')).toContainText('Try again.');
  for (const details of await view(lab).locator('details').all()) await open(details);
  for (const region of await view(lab).locator('.table-scroll').all()) {
    const label = await region.getAttribute('aria-label'); expect(label?.length).toBeGreaterThan(0);
    await expect(region).toHaveAttribute('role', 'region'); await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region.locator('caption')).toHaveText(`${label} — stored values without display rounding`);
    await expect(region.locator('thead th')).not.toHaveCount(0); await expect(region.locator('tbody th')).not.toHaveCount(0);
    await expect(region.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
    await region.focus(); await expect(region).toBeFocused();
  }
  const inspector = lab.locator('.tensor-inspector'); await open(inspector);
  for (const region of await inspector.getByRole('region').all()) { await expect(region).toHaveAttribute('tabindex', '0'); await region.focus(); await expect(region).toBeFocused(); }
  for (const [id, label] of [['path', 'Saved neural path (inspection only)'], ['query', 'Saved query'], ['key', 'Attention key'], ['class', 'Active compact class']] as const) await expect(control(lab, id)).toHaveAccessibleName(label);
  await expect(view(lab).locator('[data-budget-planner]')).toHaveAccessibleName('Analytical budget: count a payload without allocating it');
  await expect(view(lab).locator('[data-budget-probe]')).toHaveAccessibleName('Actual fixed probe: reuse, or reject before a new neural row');
});

test('chapter50 exact route and all eleven actual raw Python panels match complete maintained source', async ({ page }) => {
  await openLab(page, 'IV-50', slug);
  await expect(page).toHaveURL(/\/chapters\/kv-cache-memory-latency-and-invalidation\/$/);
  const files = ['p12/iv50.py', 'p12/cache_reference.py', 'p11/inference_reference.py', 'p11/choice_reference.py', 'p10/tiny_reference.py', 'p09/iv39.py', 'p09/bpe_reference.py', 'p09/token_reference.py', 'p07/component_reference.py', 'p07/ffn_reference.py', 'p06/head_reference.py'];
  const panels = page.locator('details.python-source'); await expect(panels).toHaveCount(11);
  for (const [i, file] of files.entries()) {
    const source = readFileSync(new URL(`../../../code/python/${file}`, import.meta.url), 'utf8'), panel = panels.nth(i); await open(panel);
    expect(await panel.locator('pre code').textContent()).toBe(source);
    await expect(panel.locator('pre')).toHaveAttribute('tabindex', '0'); await panel.locator('pre').focus(); await expect(panel.locator('pre')).toBeFocused();
    expect(source).not.toContain('P12_ORDERED_INVENTORY_PENDING');
  }
  await expect(page.locator('main')).not.toContainText('While ordered serialization is pending');
  await expect(page.locator('main')).toContainText('source retains112 full-prefill steps');
});
