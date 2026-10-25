// SOURCE ONLY — FluxGeo HOLD. ALL checks UNRUN; no producer/model runtime imports.
import { test, expect, type Locator } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { openLab } from '../p01/support';
import { transport } from '../../unit/p13/float_support';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';

test.setTimeout(240_000); // Future serial verifier budget, not an observed duration.
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'mixture-of-experts-routing';
const defaults = { topK: 2, capacity: 2, x00: 1, x01: 0, x10: 0, x11: 1, x20: 1, x21: 1, r0: 1, r1: 1, r2: 1, b0: 0, b1: 0, b2: 0, e0: 1, e1: 1, e2: 1 };
const rawKeys = Object.keys(defaults);
const show = (v: number | boolean) => Object.is(v, -0) ? '-0' : String(v);
const field = (lab: Locator, key: string) => lab.locator(`#IV-62-${key}`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const tensor = (r: DefinedTextResult, suffix: string) => r.tensors.find(t => t.id === `moe_${suffix}`)!;
const values = (r: DefinedTextResult, suffix: string) => tensor(r, suffix).values as number[];
const arrayText = (v: (number | boolean)[]) => `[${v.map(show).join(', ')}]`;
const rowText = (v: (number | boolean)[], row: number, width: number) => arrayText(v.slice(row * width, (row + 1) * width));
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) { await details.locator(':scope > summary').focus(); await details.locator(':scope > summary').press('Enter'); }
}
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) {
    const control = field(lab, key), group = control.locator('xpath=ancestor::details[@data-control-group]');
    if (await group.count()) await open(group);
    if (key === 'topK' || key === 'capacity') await control.selectOption(String(value));
    else await control.fill(typeof value === 'number' ? show(value) : value);
  }
}
function verify(packet: unknown) {
  // Future execution ONLY after explicit clearance; the supplied DOM root is the baseline.
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p15/iv62_exact.py'), '--verify', '-'], {
    cwd: ROOT, input: transport(packet), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 60_000,
  });
  expect(query.error).toBeUndefined();
  return { query, report: JSON.parse(query.stdout) };
}
async function capture(lab: Locator, expected: TextState): Promise<DefinedTextResult> {
  await expect(lab.locator('[data-moe-root]')).toHaveCount(1);
  for (const selector of ['.trace-start', '[data-moe-operations]', '.tensor-inspector', '[data-moe-storage]']) await open(lab.locator(selector));
  const actual = await lab.evaluate(element => {
    const text = (node: Element | null) => { if (!node) throw Error('Missing IV62 DOM evidence'); return node.textContent ?? ''; };
    const numeric = (node: Element | null) => {
      const source = text(node); if (!source.trim() || !Number.isFinite(Number(source))) throw Error('Empty/nonfinite DOM number');
      return Number(source); // Number('-0') retains its word sign.
    };
    const map = (dl: Element | null): Record<string, number> => {
      if (!dl) throw Error('Missing complete DOM numeric map');
      const pairs = [...dl.querySelectorAll(':scope > div')].map(row => [text(row.querySelector('dt')), numeric(row.querySelector('dd'))] as const);
      if (new Set(pairs.map(p => p[0])).size !== pairs.length) throw Error('Duplicate numeric key');
      return Object.fromEntries(pairs);
    };
    // House projection/inspector exist ONLY in the defined branch; never invent an unavailable root.
    if (element.querySelector('[role="alert"]') || element.querySelectorAll('[data-moe-root]').length !== 1) throw Error('Root is not defined');
    const state = map(element.querySelector('.trace-start dl'));
    const inspector = element.querySelector('.tensor-inspector')!;
    const metadata = inspector.querySelectorAll(':scope > dl.text-metadata');
    if (metadata.length !== 2) throw Error('Missing ALL outputs/texts');
    const outputs = map(metadata[0]), textRows = [...metadata[1].querySelectorAll(':scope > div')];
    if (new Set(textRows.map(row => text(row.querySelector('dt')))).size !== textRows.length) throw Error('Duplicate text key');
    const texts = Object.fromEntries(textRows.map(row => [text(row.querySelector('dt')), JSON.parse(text(row.querySelector('dd')))]));
    const steps = [...element.querySelectorAll('[data-moe-operations] > article[data-moe-step]')].map(node => {
      const lists = node.querySelectorAll('.operation-flow dl');
      if (lists.length !== 2) throw Error('Incomplete ordered operation operands');
      return { id: node.getAttribute('data-moe-step')!, label: text(node.querySelector('[data-moe-step-label]')), equation: text(node.querySelector('[data-moe-step-equation]')), explanation: text(node.querySelector('[data-moe-step-explanation]')), inputs: map(lists[0]), outputs: map(lists[1]) };
    });
    const tensors = [...inspector.querySelectorAll(':scope > .tensor')].map(node => {
      const metadata = text(node.querySelector(':scope > p')).split(' · '), dimensions = metadata[0].split(' × ').map(part => part.split('='));
      return { id: text(node.querySelector('h3')), shape: dimensions.map(d => Number(d[1])), axes: dimensions.map(d => d[0]), dtype: metadata[1], values: [...node.querySelectorAll('tbody td')].map(numeric), provenance: metadata.slice(3).join(' · '), precision: Number(metadata[2].replace('precision ', '')) };
    });
    // Both surfaces must retain duplicates and source order; comparison is after oracle admission.
    return { state, record: { status: 'defined', outputs, steps, tensors, texts } };
  }) as { state: TextState; record: DefinedTextResult };
  const { query, report } = verify(actual);
  expect(query.status, query.stderr || query.stdout).toBe(0);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-62', scope: 'complete-ordered-public-record', frames: actual.record.steps.length, tensors: actual.record.tensors.length, outputs: Object.keys(actual.record.outputs).length, texts: Object.keys(actual.record.texts).length });
  // No numerical, projection or quiz assertion precedes complete actual-root admission above.
  expect(transport(actual.state)).toBe(transport(expected));
  expect(Object.keys(actual.record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  return actual.record;
}

test('IV62 actual M3 default complete browser root — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug), record = await capture(lab, defaults);
  expect(record.steps).toHaveLength(90); expect(record.tensors).toHaveLength(76);
  expect(record.tensors.reduce((sum, t) => sum + t.values.length, 0)).toBe(433);
  expect(Object.keys(record.outputs)).toHaveLength(323); expect(Object.keys(record.texts)).toHaveLength(24);
  await defaultEvidence(lab, record);
  expect(values(record, 'Counts')).toEqual([6, 4, 2, 1, 0]);
});

const questionIds = ['iv62-current-whole-routing', 'iv62-meaningful-hidden-three', 'iv62-top-one-gate', 'iv62-partial-drop-no-redistribution', 'iv62-logits-not-rounded-probabilities'];
const branch = (r: DefinedTextResult) => values(r, 'Counts')[3] > 0 ? 2 : values(r, 'Counts')[2] > 0 ? 1 : 0;
const frame = (r: DefinedTextResult, id: string) => r.steps.find(s => s.id === id)!;
function evidence(r: DefinedTextResult) {
  return `Saved SelectedExperts=${arrayText(values(r, 'SelectedExperts'))}; Gates=${arrayText(values(r, 'Gates'))}; Admitted=${arrayText(values(r, 'Admitted'))}; Slots=${arrayText(values(r, 'Slots'))}; Loads=${arrayText(values(r, 'Loads'))}; FullyLost=${arrayText(values(r, 'FullyLost'))}; PartiallyDropped=${arrayText(values(r, 'PartiallyDropped'))}; Y rows=${[0, 1, 2].map(t => rowText(values(r, 'Y'), t, 2)).join('; ')}.`;
}
async function currentQuestion(lab: Locator, r: DefinedTextResult) {
  const raw = values(r, 'Raw'), counts = values(r, 'Counts'), saved = evidence(r), question = questions(lab).first();
  const description = (r.texts.rawFields as string[]).map((key, i) => `${key}=${show(raw[i])}`).join(', ');
  await expect(question.locator('legend')).toHaveText(`1. Current WHOLE saved root: ${description}. ${saved} Which statement describes capacity admission for this complete computation? Use the saved flags, independently of the selected trace step.`);
  await expect(question.locator('.answer-option')).toHaveText(['No selected assignment was dropped', 'Some assignments were dropped, but every original token still has an admitted assignment', 'At least one original token lost all of its selected assignments']);
  await question.getByRole('radio').nth(branch(r)).check();
  await expect(question.getByRole('status')).toHaveText(`Correct. Read Counts: ${show(counts[0])} selected assignments, ${show(counts[1])} admitted, ${show(counts[2])} dropped, ${show(counts[3])} fully lost tokens and ${show(counts[4])} partially dropped tokens. Option 1 requires zero drops. Option 2 requires at least one drop and no fully lost token. Option 3 requires at least one FullyLost flag. These cases are disjoint. ${saved} A zero Y can also come from zero expert gains or cancellation; it does not establish a lost token. Neither controls nor the playback cursor supply the answer; it comes from this saved whole root.`);
}
const fixed = [
  { prompt: 'Fixed default expert worksheet: original token 0 has X=[1,0], expert 0 uses the disclosed W1 and +0 biases. What is its full three-coordinate ReLU hidden vector?', options: ['[1,0], because there are only two input features', '[1,0,1], because the third affine coordinate is 1*1+0*(-1)+0=1', '[1,1,0], because all zero weights can be skipped'], feedback: 'producing [1,0,1]' },
  { prompt: 'Fixed topK=1 worksheet: all inputs are valid and the full three-expert probabilities are positive. What is the selected gate BEFORE the capacity decision?', options: ['Exactly 1, because the selected probability is divided by itself; it stays a pre-drop gate even if the assignment is dropped', 'The original full three-expert probability, because selecting one expert never renormalizes', 'Zero whenever capacity is zero, because the router must be skipped'], feedback: 'gate=P/P=1' },
  { prompt: 'Fixed changed-default worksheet: topK=2, capacity=2, all defaults except r2=-1. At original token2, expert2 is full and drops; expert0 still admits its second slot. Let g be the saved pre-drop gate of surviving expert0, whose postgain output is [1,1]. What is this token output?', options: ['[1,1], because a surviving gate must be raised to 1', '[0,0], because dropping one assignment always loses the whole token', '[g,g], because the original surviving gate is retained'], feedback: 'giving [g,g]' },
  { prompt: 'Fixed rounding counterexample: all X and router gains are zero; b0=0, b1=the smallest positive binary64 number, b2=-1, topK=1. Even if full probabilities P0 and P1 round to the same value, which expert must rank first?', options: ['Expert0, because a displayed probability tie always chooses the lowest ID', 'Expert1, because its actual computed logit is strictly larger than expert0 logit', 'Expert2, because capacity changes the ranking'], feedback: 'expert1 wins' },
];
async function graded(lab: Locator, r: DefinedTextResult) {
  expect(await questions(lab).evaluateAll(nodes => nodes.map(node => node.getAttribute('data-question')))).toEqual(questionIds);
  const answers = [branch(r), 1, 0, 2, 1];
  for (let i = 0; i < 5; i++) {
    const question = questions(lab).nth(i), radios = question.getByRole('radio'); await expect(radios).toHaveCount(3);
    if (i) { await expect(question.locator('legend')).toHaveText(`${i + 1}. ${fixed[i - 1].prompt}`); await expect(question.locator('.answer-option')).toHaveText(fixed[i - 1].options); }
    for (let option = 0; option < 3; option++) {
      await expect(radios.nth(option)).toHaveAttribute('name', `IV-62-${questionIds[i]}`); await radios.nth(option).check();
      await expect(question.getByRole('status')).toContainText(option === answers[i] ? /^Correct\. / : /^Try again\. /);
      await expect(question.getByRole('status')).toContainText(i ? fixed[i - 1].feedback : evidence(r));
    }
    await radios.nth(answers[i]).check();
  }
  await currentQuestion(lab, r);
}
async function selected(lab: Locator, r: DefinedTextResult, index: number) {
  const s = r.steps[index], trace = lab.locator('.trace');
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', s.id);
  await expect(lab.locator('[data-selected-step]')).toHaveText(s.label);
  await expect(trace.locator(':scope > .equation')).toHaveText(s.equation);
  await expect(trace.locator(':scope > p').nth(1)).toHaveText(s.explanation);
  for (const [i, side] of (['inputs', 'outputs'] as const).entries()) {
    expect(await trace.locator('.operation-flow dl').nth(i).locator(':scope > div').evaluateAll(rows => rows.map(row => [row.querySelector('dt')!.textContent, row.querySelector('dd')!.textContent]))).toEqual(Object.entries(s[side]).map(([key, value]) => [key, show(value)]));
  }
  const live = lab.locator('[data-moe-live-step]');
  await expect(live).toHaveAttribute('data-moe-live-step', s.id); await expect(live).toHaveAttribute('aria-live', 'polite'); await expect(live).toHaveAttribute('aria-atomic', 'true');
  await expect(live).toHaveText(`Selected saved step ${s.id}. ${s.label}. Equation: ${s.equation}. ${s.explanation} Saved inputs: ${Object.entries(s.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Saved outputs: ${Object.entries(s.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.`);
  await expect(lab.locator('[data-moe-step][aria-current="step"]')).toHaveAttribute('data-moe-step', s.id);
}
async function projected(lab: Locator, r: DefinedTextResult) {
  const K = values(r, 'Raw')[0], A = values(r, 'Counts')[1];
  expect(r.steps).toHaveLength(16 + 15 * K + 11 * A); expect(r.tensors).toHaveLength(36 + 10 * A);
  expect(r.tensors.reduce((sum, t) => sum + t.values.length, 0)).toBe(247 + 21 * K + 36 * A);
  expect(Object.keys(r.outputs)).toHaveLength(117 + 33 * K + 35 * A); expect(Object.keys(r.texts)).toHaveLength(24);
  expect(r.texts.rawFields).toEqual(rawKeys); expect(r.outputs.expCalls).toBe(9); expect(r.outputs.sqrtCalls).toBe(0);
  const primary = ['topK', 'capacity', 'tokens', 'experts', 'hiddenWidth', 'selectedAssignments', 'acceptedAssignments', 'droppedAssignments', 'fullyLostTokens', 'partiallyDroppedTokens', 'expCalls', 'sqrtCalls', 'nativeElementaryCalls', 'frames', 'tensorCount'];
  const aliases: string[] = [];
  for (const s of r.steps) {
    expect(Object.keys(s)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(s.outputs)) { const alias = `${s.id}_${key}`; aliases.push(alias); expect(Object.is(r.outputs[alias], value)).toBe(true); }
  }
  expect(Object.keys(r.outputs)).toEqual([...primary, ...aliases]);
  for (const t of r.tensors) expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
  for (const selector of ['[data-moe-storage]', '[data-moe-graph]', '[data-moe-native]', '[data-moe-operations]']) await open(lab.locator(selector));
  const stored = await lab.locator('[data-moe-tensor]').evaluateAll(nodes => nodes.map(node => ({
    id: node.getAttribute('data-moe-tensor'), shape: node.getAttribute('data-moe-shape'), axes: node.getAttribute('data-moe-axes'), dtype: node.getAttribute('data-moe-dtype'), precision: node.getAttribute('data-moe-precision'),
    label: node.querySelector('h4')!.textContent, metadata: node.querySelector(':scope > p')!.textContent, provenance: node.querySelector('[data-moe-provenance]')!.textContent,
    cells: [...node.querySelectorAll('[data-moe-cell]')].map(cell => [cell.getAttribute('data-moe-cell'), cell.getAttribute('data-storage-index'), cell.textContent]),
  })));
  expect(stored).toEqual(r.tensors.map(t => ({ id: t.id, shape: JSON.stringify(t.shape), axes: JSON.stringify(t.axes), dtype: t.dtype, precision: String(t.precision), label: t.id,
    metadata: `${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · shape [${t.shape.join(',')}] · ${t.dtype} · declared display precision ${t.precision}`, provenance: t.provenance,
    cells: t.values.map((value, index) => [`${t.id}:${index}`, String(index), show(value)]),
  })));
  const rows = (selector: string) => lab.locator(selector).evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll(':scope > th,:scope > td')].map(cell => cell.textContent)));
  expect(await rows('[data-moe-raw]')).toEqual(rawKeys.map((key, i) => [String(i), key, show(values(r, 'Raw')[i])]));
  expect(await rows('[data-moe-token]')).toEqual([0, 1, 2].map(t => [String(t), rowText(values(r, 'X'), t, 2), rowText(values(r, 'Logits'), t, 3), rowText(values(r, 'Probabilities'), t, 3), rowText(values(r, 'SelectedExperts'), t, K), rowText(values(r, 'Gates'), t, K), rowText(values(r, 'Admitted'), t, K), rowText(values(r, 'Slots'), t, K), `${show(values(r, 'KeptMass')[t])} / ${show(values(r, 'LostMass')[t])}`, `${show(values(r, 'FullyLost')[t])} / ${show(values(r, 'PartiallyDropped')[t])}`, rowText(values(r, 'Y'), t, 2)]));
  expect(await lab.locator('[data-moe-stage]').allTextContents()).toEqual(r.texts.graphStages);
  expect(await lab.locator('[data-moe-graph-tensor]').evaluateAll(nodes => nodes.map(node => [node.getAttribute('data-moe-graph-tensor'), node.textContent]))).toEqual((r.texts.graphTensorIds as string[]).map(id => [id, id]));
  const prefixes = r.texts.invocationPrefixes as string[];
  expect(await rows('[data-moe-invocation]')).toEqual(prefixes.map(prefix => {
    const v = (suffix: string) => r.tensors.find(t => t.id === `${prefix}_${suffix}`)!.values;
    return [prefix, arrayText(v('Context').slice(0, 4)), arrayText(v('Context').slice(4)), arrayText(v('Input')), arrayText(v('ffn_Hidden')), arrayText(v('ffn_F')), arrayText(v('PostGain'))];
  }));
  await expect(lab.locator('[data-moe-no-invocations]')).toHaveCount(A === 0 ? 1 : 0);
  expect(await rows('[data-moe-native-row]')).toEqual((r.texts.nativeIds as string[]).map((id, i) => [String(i), id, (r.texts.nativeKinds as string[])[i], show(values(r, 'NativeArguments')[2 * i]), show(values(r, 'NativeArguments')[2 * i + 1])]));
  for (const key of ['capacityPolicy', 'invocationPolicy', 'combinePolicy', 'nativePolicy', 'nativeAdmissionPolicy', 'zeroPolicy', 'tracePolicy', 'limitsPolicy']) await expect(lab.locator('[data-moe-root]')).toContainText(r.texts[key] as string);
  await expect(lab.locator('[data-moe-summary]')).toContainText(`${show(values(r, 'Counts')[0])} selected assignments`);
  // The COMPLETE root was already admitted; now bind every duplicate operation surface exactly.
  for (const s of r.steps) {
    const node = lab.locator(`[data-moe-step="${s.id}"]`); await expect(node.locator('[data-moe-step-label]')).toHaveText(s.label);
    await expect(node.locator('[data-moe-step-equation]')).toHaveText(s.equation); await expect(node.locator('[data-moe-step-explanation]')).toHaveText(s.explanation);
    for (const side of ['inputs', 'outputs'] as const) for (const [key, value] of Object.entries(s[side])) await expect(node.locator(`[data-moe-operand="${s.id}:${side}:${key}"]`)).toHaveText(show(value));
  }
}
async function withheld(lab: Locator) {
  await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:');
  for (const selector of ['[data-moe-root]', '.trace-start', '.trace', '.tensor-inspector', '.numeric-summary', '.exercises']) await expect(lab.locator(selector)).toHaveCount(0);
  // A house draft refusal is NOT a model root; do not synthesize one for --verify.
}
async function pythonPanels(lab: Locator) {
  const panels = lab.page().locator('.lesson-prose details.python-source');
  await expect(panels).toHaveCount(3);
  for (const [i, path] of ['code/python/p15/decoder_reference.py', 'code/python/p15/moe_reference.py', 'code/python/p15/iv62.py'].entries()) {
    await open(panels.nth(i)); expect(await panels.nth(i).locator('pre code.language-python').textContent()).toBe(readFileSync(resolve(ROOT, path), 'utf8'));
  }
}

test('IV62 two menus and every floating control edit and signed zero remain actual raw words — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  expect(await lab.locator('.lab-controls input,.lab-controls select').evaluateAll(nodes => nodes.map(node => (node as HTMLInputElement).name))).toEqual(rawKeys);
  await expect(lab.locator('.lab-controls select')).toHaveCount(2); await expect(lab.locator('.lab-controls input[type=number]')).toHaveCount(15);
  await expect(field(lab, 'topK').locator('option')).toHaveText(['1 expert', '2 experts']);
  await expect(field(lab, 'capacity').locator('option')).toHaveText(['0 slots per expert', '1 slots per expert', '2 slots per expert', '3 slots per expert']);
  for (const key of rawKeys.slice(2)) {
    const bound = key.startsWith('x') || key.startsWith('b') ? 2 : 1;
    await expect(field(lab, key)).toHaveAttribute('min', String(-bound)); await expect(field(lab, key)).toHaveAttribute('max', String(bound)); await expect(field(lab, key)).toHaveAttribute('step', 'any');
    for (const value of [-bound, .25, bound, -0]) {
      const state = { ...defaults, [key]: value }; await edit(lab, state); const r = await capture(lab, state);
      expect(Object.is(values(r, 'Raw')[rawKeys.indexOf(key)], value)).toBe(true);
      await expect(field(lab, key)).toHaveValue(show(value)); await currentQuestion(lab, r);
    }
  }
  // e2 is unused at default, but its word still belongs to the complete current root.
  await edit(lab, { ...defaults, e2: -0 }); const dormant = await capture(lab, { ...defaults, e2: -0 });
  expect((dormant.texts.invocationPrefixes as string[]).some(p => p.includes('_e2_'))).toBe(false); expect(Object.is(values(dormant, 'ExpertGains')[2], -0)).toBe(true);
});

test('IV62 invalid drafts including inactive operands and fractional menus withhold and recover without fake root — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  for (const key of rawKeys.slice(2)) {
    const base = { ...defaults, capacity: 0 }; await edit(lab, base); await capture(lab, base);
    const bound = key.startsWith('x') || key.startsWith('b') ? 2 : 1;
    for (const draft of ['', String(bound + .25), String(-bound - .25), '1e309']) {
      await edit(lab, { [key]: draft }); await withheld(lab); await expect(lab.getByRole('alert')).toContainText(`(${key}; includes -0)`);
      await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true'); await expect(field(lab, key)).toHaveAttribute('aria-describedby', 'IV-62-error');
      await edit(lab, { [key]: defaults[key as keyof typeof defaults] }); const r = await capture(lab, base);
      await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'false'); await expect(lab.getByRole('alert')).toHaveCount(0); await currentQuestion(lab, r);
    }
  }
  for (const key of ['topK', 'capacity']) for (const draft of ['1.5', '-0', '99', '']) {
    // Exercise the house draft boundary, without calling a model or creating fake numerical evidence.
    await field(lab, key).evaluate((node, value) => { const option = document.createElement('option'); option.value = value; option.textContent = 'invalid draft probe'; option.dataset.iv62Probe = ''; (node as HTMLSelectElement).append(option); (node as HTMLSelectElement).value = value; node.dispatchEvent(new Event('change', { bubbles: true })); }, draft);
    await withheld(lab); await field(lab, key).selectOption(String(defaults[key as 'topK' | 'capacity']));
    const state = { ...defaults, capacity: key === 'capacity' ? 2 : 0 }; await capture(lab, state);
    await field(lab, key).locator('[data-iv62-probe]').evaluateAll(nodes => nodes.forEach(node => node.remove()));
  }
  await edit(lab, defaults); await capture(lab, defaults); await edit(lab, { e2: '', x00: .25 }); await withheld(lab);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await selected(lab, await capture(lab, defaults), 0);
});

test('IV62 capacity zero for both K keeps nine exp, all banks and positive tensor axes but no expert work — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  for (const topK of [1, 2]) {
    const state = { ...defaults, topK, capacity: 0 }; await edit(lab, state); const r = await capture(lab, state);
    expect(values(r, 'Counts')).toEqual([3 * topK, 0, 3 * topK, 3, 0]); expect(values(r, 'Loads')).toEqual([0, 0, 0]);
    expect(values(r, 'FullyLost')).toEqual([1, 1, 1]); expect(values(r, 'Slots')).toEqual(Array(3 * topK).fill(-1));
    expect(r.texts.invocationPrefixes).toEqual([]); expect(r.steps.some(s => s.id.includes('_ffn_'))).toBe(false);
    for (const t of r.tensors) expect(t.shape.every(n => n > 0)).toBe(true);
    for (const value of values(r, 'Y')) expect(Object.is(value, 0)).toBe(true);
    for (const name of ['ExpertW1', 'ExpertB1', 'ExpertW2', 'ExpertB2']) expect(tensor(r, name)).toBeDefined();
    await projected(lab, r); await currentQuestion(lab, r);
  }
});

test('IV62 capacity three exposes genuine M3 cancellation and zero expert gains do not lose tokens — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug), start = await capture(lab, defaults);
  const state = { ...defaults, capacity: 3 }; await edit(lab, state); const r = await capture(lab, state);
  expect(values(r, 'Counts')).toEqual([6, 6, 0, 0, 0]); expect(values(r, 'Y').slice(4)).toEqual([0, 1.5]);
  expect(values(r, 'Gates').slice(4)).toEqual([.5, .5]); expect(values(r, 'FullyLost')).toEqual([0, 0, 0]);
  for (const name of ['Logits', 'Probabilities', 'Gates']) expect(transport(values(r, name))).toBe(transport(values(start, name)));
  expect(r.tensors.find(t => t.id === 'moe_t2_r0_e0_s2_ffn_F')!.values).toEqual([1, 1]);
  expect(r.tensors.find(t => t.id === 'moe_t2_r1_e1_s2_ffn_F')!.values).toEqual([-1, 2]);
  expect(frame(r, 'moe_combine_2_0_0').outputs.contribution).toBe(.5); expect(frame(r, 'moe_combine_2_0_1').outputs.contribution).toBe(-.5);
  await projected(lab, r); await currentQuestion(lab, r);
  const zero = { ...state, e0: 0, e1: 0, e2: 0 }; await edit(lab, zero); const z = await capture(lab, zero);
  expect(values(z, 'Y').every(v => v === 0)).toBe(true); expect(values(z, 'FullyLost')).toEqual([0, 0, 0]); expect(branch(z)).toBe(0);
  expect(z.texts.invocationPrefixes).toEqual(r.texts.invocationPrefixes); expect(z.steps.map(s => s.id)).toEqual(r.steps.map(s => s.id));
  expect(z.tensors.find(t => t.id === 'moe_t2_r1_e1_s2_ffn_F')!.values).toEqual([-1, 2]); await projected(lab, z); await currentQuestion(lab, z);
});

test('IV62 top one capacity one two three uses P over P and preserves original token slots — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  for (const capacity of [1, 2, 3]) {
    const state = { ...defaults, topK: 1, capacity }; await edit(lab, state); const r = await capture(lab, state);
    expect(values(r, 'SelectedExperts')).toEqual([0, 1, 0]); expect(values(r, 'Gates')).toEqual([1, 1, 1]);
    expect(values(r, 'Loads')).toEqual(capacity === 1 ? [1, 1, 0] : [2, 1, 0]);
    expect(values(r, 'Slots')).toEqual(capacity === 1 ? [0, 0, -1] : [0, 0, 1]);
    expect(values(r, 'Y')).toEqual(capacity === 1 ? [2, 1, 0, 2, 0, 0] : [2, 1, 0, 2, 1, 1]);
    expect(values(r, 'Counts')).toEqual(capacity === 1 ? [3, 2, 1, 1, 0] : [3, 3, 0, 0, 0]);
    await projected(lab, r); await currentQuestion(lab, r);
  }
});

test('IV62 r2 reversal executes expert two and retains a rank-one surviving partial gate — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  const state = { ...defaults, r2: -1 }; await edit(lab, state); const r = await capture(lab, state);
  expect(values(r, 'Logits')).toEqual([1, 0, 1, 0, 1, 1, 1, 1, 2]); expect(values(r, 'SelectedExperts')).toEqual([0, 2, 1, 2, 2, 0]);
  expect(values(r, 'Loads')).toEqual([2, 1, 2]); expect(values(r, 'Admitted')).toEqual([1, 1, 1, 1, 0, 1]); expect(values(r, 'Slots')).toEqual([0, 0, 0, 1, -1, 1]);
  expect(values(r, 'Counts')).toEqual([6, 5, 1, 0, 1]); expect(values(r, 'FullyLost')).toEqual([0, 0, 0]);
  expect(r.tensors.find(t => t.id === 'moe_t0_r1_e2_s0_ffn_Hidden')!.values).toEqual([1, 0, 1]);
  expect(r.tensors.find(t => t.id === 'moe_t0_r1_e2_s0_ffn_F')!.values).toEqual([.5, 1.5]);
  expect(r.tensors.find(t => t.id === 'moe_t1_r1_e2_s1_ffn_F')!.values).toEqual([1.5, -.5]);
  expect((r.texts.invocationPrefixes as string[])).toEqual(['moe_t0_r0_e0_s0', 'moe_t0_r1_e2_s0', 'moe_t1_r0_e1_s0', 'moe_t1_r1_e2_s1', 'moe_t2_r1_e0_s1']);
  const g = values(r, 'Gates')[5]; expect(g).toBeGreaterThan(0); expect(g).toBeLessThan(1); expect(values(r, 'Y').slice(4)).toEqual([g, g]);
  expect(Object.keys(frame(r, 'moe_combine_2_0_0').inputs)).toEqual(['t', 'rank', 'expert', 'd', 'admitted', 'previous']);
  expect(Object.keys(frame(r, 'moe_combine_2_0_1').inputs)).toEqual(['t', 'rank', 'expert', 'd', 'admitted', 'gate', 'expertOutput', 'previous']);
  await projected(lab, r); await currentQuestion(lab, r);
});

test('IV62 computed-logit ties and strict reversal survive rounded probability ties and admitted native reversal — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  const tie = { ...defaults, capacity: 3, r0: 0, r1: 0, r2: 0 }; await edit(lab, tie); const tied = await capture(lab, tie);
  expect(values(tied, 'Ranking')).toEqual([0, 1, 2, 0, 1, 2, 0, 1, 2]); await currentQuestion(lab, tied);
  const epsilon = { ...tie, topK: 1, x00: 0, x01: 0, x10: 0, x11: 0, x20: 0, x21: 0, b1: Number.MIN_VALUE, b2: -1 };
  await edit(lab, epsilon); const strict = await capture(lab, epsilon);
  expect(values(strict, 'SelectedExperts')).toEqual([1, 1, 1]); expect(values(strict, 'Logits').slice(0, 3)).toEqual([0, Number.MIN_VALUE, -1]);
  // Ordinary admitted native words may tie or differ; the saved logits choose expert1 in either case.
  await currentQuestion(lab, strict);
  // Future controlled browser-native witness, within the signed CAP4 protocol; no Node model execution.
  await page.addInitScript(() => { const original = Math.exp; Math.exp = x => x === -Number.MIN_VALUE ? 1 + 2 ** -51 : original(x); });
  const changedLab = await openLab(page, 'IV-62', slug); await capture(changedLab, defaults);
  const reversed = { ...epsilon, b2: 0 }; await edit(changedLab, reversed); const r = await capture(changedLab, reversed);
  expect(values(r, 'Probabilities')[0]).toBeGreaterThan(values(r, 'Probabilities')[1]); expect(values(r, 'SelectedExperts')).toEqual([1, 1, 1]);
  expect(values(r, 'Denominators')[0]).toBeGreaterThan(3); await projected(changedLab, r); await currentQuestion(changedLab, r);
});

test('IV62 exact five IDs and fixed premises across every current-WHOLE branch including zero without loss — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug); const baseline = await capture(lab, defaults); await graded(lab, baseline); expect(branch(baseline)).toBe(2);
  for (const state of [{ ...defaults, capacity: 3 }, { ...defaults, r2: -1 }, { ...defaults, capacity: 0 }, { ...defaults, capacity: 3, e0: 0, e1: 0, e2: 0 }]) {
    await edit(lab, state); const r = await capture(lab, state); await graded(lab, r);
    for (const index of [r.steps.length - 1, Math.floor(r.steps.length / 2), 0]) {
      await lab.getByLabel('Calculation step', { exact: true }).selectOption(String(index)); const same = await capture(lab, state);
      expect(transport(same)).toBe(transport(r)); await expect(questions(lab).locator('input:checked')).toHaveCount(0); await selected(lab, same, index); await currentQuestion(lab, same);
    }
  }
});

test('IV62 edit seek reset clear answers while local disclosures preserve answers and whole root — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug), r = await capture(lab, defaults); await graded(lab, r);
  for (const selector of ['[data-moe-native]', '[data-moe-storage]', '[data-moe-operations]', '[data-moe-graph]', '.tensor-inspector', '.trace-start', '[data-control-group]']) {
    for (const details of await lab.locator(selector).all()) { await details.locator(':scope > summary').click(); const same = await capture(lab, defaults); expect(transport(same)).toBe(transport(r)); await expect(questions(lab).locator('input:checked')).toHaveCount(5); }
  }
  await lab.getByRole('button', { name: 'Next step', exact: true }).click(); let same = await capture(lab, defaults); await selected(lab, same, 1); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await currentQuestion(lab, same); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); same = await capture(lab, defaults); await selected(lab, same, 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await graded(lab, same); await edit(lab, { x00: -.25 }); const state = { ...defaults, x00: -.25 }, edited = await capture(lab, state); await selected(lab, edited, 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await graded(lab, edited); await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await selected(lab, await capture(lab, defaults), 0); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  for (const [key, value] of Object.entries(defaults)) await expect(field(lab, key)).toHaveValue(show(value));
});

test('IV62 semantic native keyboard, touch targets, visible focus and horizontal table scrolling — UNRUN', async ({ page, isMobile }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  for (const details of await lab.locator('[data-control-group],[data-moe-storage],[data-moe-operations],[data-moe-native],[data-moe-graph]').all()) await open(details);
  // Open teaching disclosures too: lab-only containment misses hidden worksheet tables.
  for (const details of await page.locator('.lesson-prose details').all()) await open(details);
  const worksheets = await page.locator('.lesson-prose table').evaluateAll(nodes => nodes.filter(node => !node.closest('.lesson-lab')).map(table => {
    const region = table.closest('.table-scroll');
    return { label: region?.getAttribute('aria-label'), role: region?.getAttribute('role'), tab: region?.getAttribute('tabindex') };
  }));
  expect(worksheets).toHaveLength(13); expect(new Set(worksheets.map(row => row.label)).size).toBe(13);
  for (const worksheet of worksheets) { expect(worksheet.label).toBeTruthy(); expect(worksheet.role).toBe('region'); expect(worksheet.tab).toBe('0'); }
  for (const key of rawKeys) { await field(lab, key).focus(); await expect(field(lab, key)).toBeFocused(); await expect(field(lab, key)).toHaveAccessibleName(new RegExp(key === 'topK' ? 'topK' : key === 'capacity' ? 'capacity' : key)); }
  await field(lab, 'topK').focus(); await field(lab, 'topK').press('Home'); await field(lab, 'topK').press('Enter'); await capture(lab, { ...defaults, topK: 1 });
  await field(lab, 'capacity').focus(); await field(lab, 'capacity').press('Home'); await field(lab, 'capacity').press('Enter'); await capture(lab, { ...defaults, topK: 1, capacity: 0 });
  await field(lab, 'x00').focus(); await field(lab, 'x00').press('ControlOrMeta+A'); await field(lab, 'x00').press('Backspace'); await withheld(lab);
  await field(lab, 'x00').pressSequentially('0.25'); await capture(lab, { ...defaults, topK: 1, capacity: 0, x00: .25 });
  const scroll = lab.locator('[data-moe-tensor="moe_Raw"] .table-scroll'); await open(lab.locator('[data-moe-storage]')); await scroll.focus(); await scroll.press('ArrowRight'); await expect(scroll).toBeFocused();
  await expect(scroll).toHaveCSS('outline-style', 'solid'); await expect(scroll).toHaveCSS('outline-width', '3px');
  expect(await scroll.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true); await expect.poll(() => scroll.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  const regions = await lab.locator('.moe-view .table-scroll').evaluateAll(nodes => nodes.map(node => ({ label: node.getAttribute('aria-label'), caption: node.querySelector('caption')?.textContent, tab: node.getAttribute('tabindex'), role: node.getAttribute('role'), headers: [...node.querySelectorAll('thead th')].map(th => th.getAttribute('scope')) })));
  for (const region of regions) { expect(region.label).toBeTruthy(); expect(region.caption).toBe(region.label); expect(region.tab).toBe('0'); expect(region.role).toBe('region'); expect(region.headers.every(scope => scope === 'col')).toBe(true); }
  // Radios use the full label as the touch target; the glyph itself is intentionally smaller.
  for (const target of await lab.locator('.lab-controls input,.lab-controls select,button,summary,.answer-option').all()) {
    const box = await target.boundingBox(); expect(box).not.toBeNull(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  const reset = lab.getByRole('button', { name: 'Reset example', exact: true });
  if (isMobile) { expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0); await reset.tap(); } else { await reset.focus(); await reset.press('Enter'); }
  const r = await capture(lab, defaults); await selected(lab, r, 0);
  await questions(lab).first().getByRole('radio').first().focus(); await questions(lab).first().getByRole('radio').first().press('ArrowRight'); await questions(lab).first().getByRole('radio').nth(1).press('ArrowRight');
  await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
  if (isMobile) { await questions(lab).nth(1).locator('.answer-option').nth(1).tap(); await expect(questions(lab).nth(1).getByRole('status')).toContainText('Correct.'); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('IV62 three viewports both actual themes and observable reduced motion preserve the full root — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport); const themes: string[] = [];
    for (let i = 0; i < 2; i++) {
      await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter'); const r = await capture(lab, defaults);
      const theme = await page.locator('html').getAttribute('data-theme'); expect(['light', 'dark']).toContain(theme); themes.push(theme!);
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme!); await expect(page.locator('html')).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 30, 32)' : 'rgb(246, 242, 233)');
      await expect(lab).toHaveCSS('background-color', theme === 'dark' ? 'rgb(30, 40, 42)' : 'rgb(255, 253, 247)');
      for (const group of await page.locator('.lesson-prose details').all()) await open(group);
      await projected(lab, r); await currentQuestion(lab, r); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (viewport.width === 390) {
        expect(await lab.locator('.lab-controls').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
        expect(await lab.locator('.moe-view .operation-flow').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
      }
    }
    expect(new Set(themes).size).toBe(2);
  }
  const probe = lab.locator('[data-moe-tensor="moe_Raw"] .table-scroll'); await page.emulateMedia({ reducedMotion: 'no-preference' }); await probe.evaluate(node => node.setAttribute('data-iv62-motion-probe', ''));
  const style = await page.addStyleTag({ content: '[data-iv62-motion-probe]{transition-duration:2s;animation-name:iv62-probe;animation-duration:3s;scroll-behavior:smooth}' });
  try {
    await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv62-probe'); await expect(probe).toHaveCSS('animation-duration', '3s'); await expect(probe).toHaveCSS('scroll-behavior', 'smooth');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await capture(lab, defaults);
    await expect(probe).toHaveCSS('transition-duration', '0s'); await expect(probe).toHaveCSS('animation-name', 'none'); await expect(probe).toHaveCSS('animation-duration', '0s'); await expect(probe).toHaveCSS('scroll-behavior', 'auto');
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await expect(probe).toHaveCSS('transition-duration', '2s');
  } finally { await probe.evaluate(node => node.removeAttribute('data-iv62-motion-probe')); await style.evaluate(node => node.parentNode?.removeChild(node)); await page.emulateMedia({ reducedMotion: 'no-preference' }); }
});

test('IV62 actual single mount root/subpath prerequisites and THREE complete canonical source bodies — UNRUN', async ({ page, baseURL }) => {
  if (!baseURL) throw Error('Owner must supply root or /neural-networks/ production BOOK_TEST_URL.');
  const base = new URL(baseURL); expect(['/', '/neural-networks/']).toContain(base.pathname);
  const external: string[] = []; page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) external.push(url.href); });
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults);
  await expect(page.locator('section.lesson-lab[data-lesson="IV-62"]')).toHaveCount(1); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mixture-of-Experts Routing');
  expect(new URL(page.url()).pathname).toBe(new URL(`chapters/${slug}/`, base).pathname);
  const prose = page.locator('.lesson-prose');
  const local = prose.getByRole('link', { name: /^IV-33 — / }).first(); await expect(local).toHaveAttribute('href', new URL('chapters/a-complete-transformer-block/', base).pathname);
  for (const [id, target, origin] of [
    ['II.4', 'vector-dot-product', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['II.10', 'matrix-composition', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['VIII.2', 'rounding-representation-error', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['III-16', 'softmax-regression', process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/'],
    ['III-41', 'composition-learned-representations', process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/'],
  ]) {
    const link = prose.getByRole('link', { name: new RegExp('^' + id.replaceAll('.', '[.]') + ' — ') }).first(); await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', new URL(`chapters/${target}/`, origin.endsWith('/') ? origin : origin + '/').href);
  }
  await pythonPanels(lab); await expect(prose.locator('.exercises fieldset')).toHaveCount(5); expect(external).toEqual([]);
  await page.goto('contents/'); await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-62'); const chapter = page.getByRole('link', { name: 'Mixture-of-Experts Routing', exact: true });
  await expect(chapter).toHaveAttribute('href', new URL(`chapters/${slug}/`, base).pathname); await chapter.click(); await capture(page.locator('[data-lesson="IV-62"]'), defaults);
});

test('IV62 installed production edition reloads and recomputes all three routing branches offline — UNRUN', async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Owner must serve the complete production edition with its installed service worker.');
  const lab = await openLab(page, 'IV-62', slug); await capture(lab, defaults); await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope); expect(new URL(scope).pathname).toBe(new URL(baseURL).pathname);
  const online = await capture(lab, defaults), external: string[] = [], origin = new URL(baseURL).origin;
  page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) external.push(url.href); });
  await context.setOffline(true);
  try {
    await page.reload(); expect(await page.evaluate(() => navigator.onLine)).toBe(false); const offline = await capture(lab, defaults); expect(transport(offline)).toBe(transport(online));
    for (const state of [{ ...defaults, capacity: 3 }, { ...defaults, r2: -1 }, { ...defaults, capacity: 0 }]) {
      await edit(lab, state); const r = await capture(lab, state); await projected(lab, r); await graded(lab, r);
    }
    await edit(lab, { e2: '' }); await withheld(lab); await edit(lab, { e2: -0 }); const recovered = await capture(lab, { ...defaults, capacity: 0, e2: -0 }); await currentQuestion(lab, recovered);
    await pythonPanels(lab); await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await projected(lab, await capture(lab, defaults));
    expect(external).toEqual([]); expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  } finally { await context.setOffline(false); }
});

async function defaultEvidence(lab: Locator, r: DefinedTextResult) {
  expect(values(r, 'Logits')).toEqual([1, 0, -1, 0, 1, -1, 1, 1, -2]); expect(values(r, 'SelectedExperts')).toEqual([0, 1, 1, 0, 0, 1]);
  expect(values(r, 'Loads')).toEqual([2, 2, 0]); expect(values(r, 'FullyLost')).toEqual([0, 0, 1]); expect(values(r, 'Y').slice(4)).toEqual([0, 0]);
  expect(values(r, 'RouterWeights')).toEqual([1, 0, -1, 0, 1, -1]);
  expect(values(r, 'ExpertW1')).toEqual([1, 0, 1, 0, 1, -1, 1, 0, 1, 0, 1, -1, 1, -1, 1, 1, 1, 0]);
  expect(values(r, 'ExpertW2')).toEqual([1, 0, 0, 1, 1, 1, -1, 0, 0, 2, .5, -.5, .5, .5, 1, -1, 0, 1]);
  const calls = [['moe_t0_r0_e0_s0', [1, 0, 1], [2, 1]], ['moe_t0_r1_e1_s0', [1, 0, 1], [-.5, -.5]], ['moe_t1_r0_e1_s1', [0, 1, 0], [0, 2]], ['moe_t1_r1_e0_s1', [0, 1, 0], [0, 1]]] as const;
  for (const [prefix, hidden, output] of calls) {
    expect(r.tensors.find(t => t.id === `${prefix}_ffn_Hidden`)!.values).toEqual(hidden); expect(r.tensors.find(t => t.id === `${prefix}_ffn_F`)!.values).toEqual(output);
  }
  await projected(lab, r); await selected(lab, r, 0); await graded(lab, r);
  // Actual complete baseline was admitted FIRST in capture; only now clone/mutate.
  const mutations: ((changed: DefinedTextResult) => void)[] = [
    changed => { changed.outputs = Object.fromEntries(Object.entries(changed.outputs).reverse()); },
    changed => { changed.steps.reverse(); }, changed => { changed.tensors.reverse(); },
    changed => { changed.texts = Object.fromEntries(Object.entries(changed.texts).reverse()); },
    changed => { changed.steps[0].label += ' changed'; }, changed => { changed.steps[0].equation += ' changed'; }, changed => { changed.steps[0].explanation += ' changed'; },
    changed => { tensor(changed, 'Y').shape = [1, 2, 3]; }, changed => { tensor(changed, 'X').axes = ['B', 'D', 'T']; },
    changed => { tensor(changed, 'Raw').precision = 0; }, changed => { tensor(changed, 'Loads').dtype = 'float64'; }, changed => { tensor(changed, 'X').provenance += ' changed'; },
    changed => { tensor(changed, 'X').values[1] = -0; }, changed => { tensor(changed, 'NativeArguments').values[0] = -1; },
    changed => { changed.outputs.moe_router_0_0_product0 = 0; }, changed => { changed.steps[0].inputs = Object.fromEntries(Object.entries(changed.steps[0].inputs).reverse()); },
    changed => { delete changed.texts.zeroPolicy; }, changed => { changed.tensors.pop(); },
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(r); mutate(changed); expect(transport(changed)).not.toBe(transport(r));
    const { query, report } = verify({ state: defaults, record: changed }); expect(query.status, query.stderr || query.stdout).toBe(1);
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']); expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-62'); expect(report.code).toEqual(expect.any(String)); expect(report.reason).toEqual(expect.any(String));
  }
}
