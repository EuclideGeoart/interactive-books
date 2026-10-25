// SOURCE ONLY — no import/discovery, model call, browser or assertion has run.
import { test, expect, type Locator } from '@playwright/test';
import { openLab } from '../p01/support';
import { DEFAULT_IV52, deriveIV52 } from '../../../src/parts/p13/model/iv52';
import { TRAINABLE_KEYS } from '../../../src/parts/p13/model/training';
import { exercisesIV52, iv52Controls } from '../../../src/parts/p13/IV52Lab';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';

const slug = 'language-model-training-steps-and-batches';
const defaults: TextState = { ...DEFAULT_IV52 };
// Called only inside future test bodies. DOM/model parity is not independent numerical evidence.
function result(patch: TextState = {}): DefinedTextResult {
  const r = deriveIV52({ ...defaults, ...patch });
  if (r.status !== 'defined') throw Error(r.reason);
  return r;
}
const field = (lab: Locator, key: string) => lab.locator(`[name="${key}"]`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const values = (r: DefinedTextResult, id: string) => r.tensors.find(t => t.id === id)!.values;
const step = (r: DefinedTextResult, id: string) => r.steps.find(s => s.id === id)!;
const table = (lab: Locator, name: string) => lab.getByRole('table', { name, exact: true });
const display = (value: unknown) => Object.is(value, -0) ? '-0' : String(value);
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    await details.locator(':scope > summary').focus();
    await details.locator(':scope > summary').press('Enter');
  }
}
async function groups(lab: Locator) {
  for (const details of await lab.locator('details.control-group').all()) await open(details);
}
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) {
    const node = field(lab, key), control = iv52Controls.find(c => c.key === key);
    if (control?.group) await open(lab.locator(`details[data-control-group="${control.group}"]`));
    if (control?.choices) await node.selectOption(String(value));
    else await node.fill(String(value));
  }
}
async function clear(lab: Locator) {
  await expect(questions(lab).locator('input:checked')).toHaveCount(0);
  await expect(questions(lab).getByRole('status')).toHaveCount(0);
}
async function summaries(lab: Locator, r: DefinedTextResult) {
  for (const key of ['meanNLLBefore', 'meanNLLAfter', 'validTargets', 'completedUpdates'])
    await expect(lab.locator(`[data-output="${key}"]`)).toHaveText(display(r.outputs[key]));
  const o = r.outputs;
  await expect(lab.locator('[data-training-reduction]')).toHaveText(`Before: saved sum ${o.lossSumBefore} / included targets N=${o.validTargets} = ${o.meanNLLBefore}. After: saved sum ${o.lossSumAfter} / the same N=${o.validTargets} = ${o.meanNLLAfter}. Saved change (after−before)=${o.lossChange}.`);
  await expect(lab.locator('[data-training-call-counts]')).toContainText(`Saved tokenizerCalls=${o.tokenizerCalls}; initial fullForwardCalls=${o.fullForwardCalls}; updated postReadoutRows=${o.postReadoutRows}.`);
}
async function rows(lab: Locator, r: DefinedTextResult) {
  await expect(lab.locator('[data-training-row]')).toHaveCount(r.outputs.predictionRows);
  for (let i = 0; i < r.outputs.predictionRows; i++) {
    const node = lab.locator(`[data-training-row="${i}"]`);
    await expect(node.locator('th')).toHaveText(`${i} / ${values(r, 'RowDocIDs')[i] === 0 ? 'A' : 'B'} / ${values(r, 'RowPositions')[i]}`);
    await expect(node.locator('td')).toHaveText([
      `${values(r, 'InputIDs')[i]} → ${values(r, 'TargetIDs')[i]} (${values(r, 'TargetRows')[i]})`,
      `${values(r, 'RequestedMask')[i]} / ${values(r, 'RequestedMask')[i] === 1 ? 'true' : 'false'}`,
      ...['BeforeTargetProbability', 'BeforeNLL', 'BeforeWeightedNLL', 'BeforeLossRunning', 'AfterTargetProbability', 'AfterNLL', 'AfterWeightedNLL', 'AfterLossRunning'].map(id => String(values(r, id)[i])),
    ]);
  }
}
async function parameters(lab: Locator, r: DefinedTextResult) {
  await expect(lab.locator('[data-training-parameter]')).toHaveCount(15);
  for (const [k, key] of TRAINABLE_KEYS.entries()) {
    const node = lab.locator(`[data-training-parameter="${key}"]`);
    await expect(node.locator('th')).toHaveText(key);
    await expect(node.locator('td')).toHaveText([
      step(r, `gradient_parameter_${k}`).inputs.active === 1 ? 'true' : 'false',
      String(values(r, 'ThetaBefore')[k]), String(values(r, 'Gradient')[k]),
      String(step(r, `optimizer_parameter_${k}`).outputs.delta),
      ...['ThetaAfter', 'MBefore', 'MAfter', 'VBefore', 'VAfter'].map(id => String(values(r, id)[k])),
    ]);
  }
  const counters = table(lab, 'Actual shared optimizer counters for the fifteen-coordinate update');
  await expect(counters.locator('tbody th')).toHaveText(['Adam-only tAdam', 'Global completedUpdates']);
  await expect(counters.locator('tbody td')).toHaveText([0, 1].flatMap(i => [String(values(r, 'CountersBefore')[i]), String(values(r, 'CountersAfter')[i])]));
}
async function operations(lab: Locator, r: DefinedTextResult, ids: string[]) {
  for (const id of ids) {
    const node = lab.locator(`[data-training-step="${id}"]`).last(), saved = step(r, id);
    await open(node.locator('xpath=ancestor::details[1]'));
    await expect(node.locator('h4')).toHaveText(`${id}: ${saved.label}`);
    await expect(node.locator('.equation')).toHaveText(saved.equation);
    await expect(node.locator(':scope > p').nth(1)).toHaveText(saved.explanation);
    for (const [i, side] of (['inputs', 'outputs'] as const).entries()) {
      const list = node.locator('dl').nth(i);
      await expect(list.locator('dt')).toHaveText(Object.keys(saved[side]));
      await expect(list.locator('dd')).toHaveText(Object.values(saved[side]).map(String));
    }
  }
}
async function savedRecord(lab: Locator, r: DefinedTextResult) {
  const inspector = lab.locator('.tensor-inspector'); await open(inspector);
  await expect(inspector.locator(':scope > summary')).toHaveText('Inspect all stored values, text metadata and tensor storage');
  await expect(inspector.locator('.tensor')).toHaveCount(r.tensors.length);
  for (const [i, tensor] of r.tensors.entries()) {
    const node = inspector.locator('.tensor').nth(i);
    await expect(node.locator(':scope > h3')).toHaveText(tensor.id);
    await expect(node.locator(':scope > p')).toHaveText(`${tensor.axes.map((axis, k) => `${axis}=${tensor.shape[k]}`).join(' × ')} · ${tensor.dtype} · precision ${tensor.precision} · ${tensor.provenance}`);
    await expect(node.locator('thead th').nth(1)).toHaveText('Stored value');
    await expect(node.locator('tbody td')).toHaveText(tensor.values.map(display));
  }
  for (const [i, data] of [r.outputs, r.texts].entries()) {
    const list = inspector.locator(':scope > dl').nth(i);
    await expect(list.locator('dt')).toHaveText(Object.keys(data));
    await expect(list.locator('dd')).toHaveText(Object.values(data).map(v => i === 1 ? JSON.stringify(v) : display(v)));
  }
}
async function graded(lab: Locator, r: DefinedTextResult) {
  const items = exercisesIV52(r);
  expect(items.map(q => q.answer)).toEqual([1, 0, 1, 0, 2]);
  expect(items.map(q => q.id)).toEqual(['iv52-readout-only', 'iv52-reset-hand-case', 'iv52-live-masked-mean', 'iv52-live-optimizer-state', 'iv52-transfer-loss-increase']);
  await expect(questions(lab)).toHaveCount(5);
  for (const [i, item] of items.entries()) {
    expect(item.options).toHaveLength(3); expect(new Set(item.options).size).toBe(3);
    const node = questions(lab).nth(i);
    await expect(node).toHaveAttribute('data-question', item.id);
    await expect(node.locator('legend')).toHaveText(`${i + 1}. ${item.prompt}`);
    await expect(node.locator('label')).toHaveText(item.options);
    for (const wrong of [0, 1, 2].filter(answer => answer !== item.answer)) {
      await node.getByRole('radio').nth(wrong).check();
      await expect(node.getByRole('status')).toHaveText(`Try again. ${item.explanation}`);
    }
    await node.getByRole('radio').nth(item.answer).check();
    await expect(node.getByRole('status')).toHaveText(`Correct. ${item.explanation}`);
  }
}

// Sixteen literal declarations; no parametrized test registration or imported spec.
test('IV52 reset root5, 217 steps, 211 tensors, raw28 and complete saved evidence — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug), r = result();
  expect(Object.keys(r)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  expect(r.steps).toHaveLength(217); expect(r.tensors).toHaveLength(211);
  expect(r.outputs.frames).toBe(217); expect(r.outputs.tensorCount).toBe(211);
  expect(typeof r.texts.docA).toBe('string'); expect(typeof r.texts.docB).toBe('string');
  await groups(lab);
  await expect(lab.locator('textarea[name]')).toHaveCount(2);
  await expect(lab.locator('input[type="number"][name]')).toHaveCount(19);
  await expect(lab.locator('select[name]')).toHaveCount(7);
  expect(await lab.locator('textarea[name], input[type="number"][name], select[name]').evaluateAll(nodes => nodes.map(node => node.getAttribute('name')))).toEqual(Object.keys(defaults));
  await expect(lab.locator('.training-inspection select')).toHaveCount(3);
  expect(await lab.locator('#IV-52-trace').getAttribute('name')).toBeNull();
  expect(iv52Controls).toHaveLength(26); expect(Object.keys(defaults)).toHaveLength(28);
  for (const key of ['docA', 'docB']) {
    await expect(field(lab, key)).toHaveValue(String(defaults[key]));
    await expect(field(lab, key)).toHaveAccessibleName(`Document ${key === 'docA' ? 'A' : 'B'} — authored toy text (exact Unicode; at most 2 UTF-8 bytes)`);
    await expect(field(lab, key)).toHaveAttribute('aria-describedby', `IV-52-${key}-help`);
  }
  for (const control of iv52Controls) {
    const node = field(lab, control.key);
    await expect(node).toHaveValue(String(defaults[control.key])); await expect(node).toHaveAccessibleName(control.label);
    await expect(node).toHaveAttribute('aria-invalid', 'false');
    if (control.choices) {
      await expect(node.locator('option')).toHaveText(control.choices.map(c => c.label));
      expect(await node.locator('option').evaluateAll(options => options.map(o => (o as HTMLOptionElement).value))).toEqual(control.choices.map(c => String(c.value)));
    } else {
      await expect(node).toHaveAttribute('min', String(control.min)); await expect(node).toHaveAttribute('max', String(control.max));
      await expect(node).toHaveAttribute('step', String(control.step ?? 'any'));
    }
  }
  await expect(lab.locator('#IV-52-trace option')).toHaveCount(217);
  await expect(lab.locator('#IV-52-trace option')).toHaveText(r.steps.map((saved, i) => `${i + 1}. ${saved.label}`));
  for (const [id, selected, options] of [
    ['row', '0', ['0', '1']], ['parameter', '0', TRAINABLE_KEYS.map((_, i) => String(i))], ['class', '2', ['0', '1', '2', '3', '4']],
  ] as const) {
    await expect(lab.locator(`#IV-52-${id}`)).toHaveValue(selected);
    expect(await lab.locator(`#IV-52-${id} option`).evaluateAll(nodes => nodes.map(node => (node as HTMLOptionElement).value))).toEqual(options);
  }
  await expect(lab.locator('[data-training-active-ids]')).toHaveText('[97,98,512]');
  await summaries(lab, r); await rows(lab, r); await parameters(lab, r); await savedRecord(lab, r);
});

test('IV52 unequal document lengths use a masked token mean before and after — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug), patch = { docB: 'aa' }; await edit(lab, patch);
  const r = result(patch); expect(r.outputs.predictionRows).toBe(3); expect(r.outputs.validTargets).toBe(3);
  expect(r.outputs.meanNLLBefore).toBe(r.outputs.lossSumBefore / 3); expect(r.outputs.meanNLLAfter).toBe(r.outputs.lossSumAfter / 3);
  await summaries(lab, r); await rows(lab, r);
  await operations(lab, r, ['count', 'before_mean', 'gradient_count', 'after_mean']);
  await edit(lab, { mB1: 0 }); const masked = result({ ...patch, mB1: 0 });
  expect(masked.outputs.validTargets).toBe(2); await summaries(lab, masked); await rows(lab, masked); await graded(lab, masked);
});

test('IV52 batch1 still tokenizes B and unused masks create no neural rows — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug), patch = { batchSize: 1, docB: 'aa', mA1: 0, mB0: 0, mB1: 0 };
  await edit(lab, patch); const r = result(patch);
  expect(r.outputs.tokenizerCalls).toBe(2); expect(r.outputs.fullForwardCalls).toBe(1); expect(r.outputs.postReadoutRows).toBe(1);
  expect(r.steps.some(s => s.id.startsWith('forwardB_'))).toBe(false); expect(r.tensors.some(t => t.id.startsWith('forwardB_'))).toBe(false);
  await expect(lab.locator('[data-training-document="docB"]')).toContainText('one-EOS sequence [97,97,512]');
  await expect(lab.locator('[data-training-document="docB"]')).toContainText('Selected: false. B was validated and tokenized, but has no neural outputs, losses or gradients in this batch.');
  await expect(lab.locator('#IV-52-row')).toHaveValue('0'); await expect(lab.locator('#IV-52-row option')).toHaveCount(1);
  await summaries(lab, r); await rows(lab, r); await savedRecord(lab, r);
  await edit(lab, { mA1: 1, mB0: 1, mB1: 1 }); await summaries(lab, result({ ...patch, mA1: 1, mB0: 1, mB1: 1 }));
});

test('IV52 numeric drafts reject inactive Adam and class fields plus an unused mask — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug); await groups(lab);
  for (const [key, raw] of [['eta', ''], ['u04', '2.1'], ['b4', '4.1'], ['beta1', '1'], ['beta2', '1'], ['epsilon', '0']]) {
    const control = iv52Controls.find(c => c.key === key)!;
    await field(lab, key).fill(raw);
    // TextLessonLab's numeric draft parser rejects first; this is not the raw model NONFINITE message.
    await expect(lab.getByRole('alert')).toHaveText(`INVALID_INPUT: ${control.label}: enter a finite number from ${control.min} to ${control.max}.`);
    await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true'); await expect(field(lab, key)).toHaveAttribute('aria-describedby', 'IV-52-error');
    await expect(lab.locator('[data-output]')).toHaveCount(0); await expect(questions(lab)).toHaveCount(0);
    await field(lab, key).fill(String(defaults[key])); await expect(lab.getByRole('alert')).toHaveCount(0);
  }
  // DOM-only malformed choice exercises the existing change handler for an unused slot.
  await field(lab, 'mA1').evaluate(node => { const select = node as HTMLSelectElement; select.add(new Option('invalid test value', '2')); select.value = '2'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  await expect(lab.getByRole('alert')).toHaveText('INVALID_INPUT: Loss mask mA1: document A, position 1: choose an integer from 0 to 1.');
  await edit(lab, { mA1: 1 }); await summaries(lab, result());
});

test('IV52 both string fields retain empty, alphabet, byte and surrogate errors including unselected B — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug); await edit(lab, { batchSize: 1 });
  for (const key of ['docA', 'docB']) {
    for (const [raw, code] of [['', 'UNAVAILABLE'], ['é', 'UNAVAILABLE'], ['a ', 'UNAVAILABLE'], ['aaa', 'UNSUPPORTED_SIZE'], ['😀', 'UNSUPPORTED_SIZE']]) {
      await field(lab, key).fill(raw); await expect(field(lab, key)).toHaveValue(raw);
      await expect(lab.getByRole('alert')).toContainText(`${code}: ${key}:`);
      await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true');
      await expect(field(lab, key)).toHaveAttribute('aria-describedby', `IV-52-${key}-help IV-52-error`);
      await expect(questions(lab)).toHaveCount(0); await expect(lab.locator('[data-training-row]')).toHaveCount(0);
    }
    await field(lab, key).evaluate(node => { (node as HTMLTextAreaElement).value = String.fromCharCode(0xD800); node.dispatchEvent(new Event('input', { bubbles: true })); });
    await expect(lab.getByRole('alert')).toHaveText(`INVALID_INPUT: ${key}: Unpaired high surrogate at UTF-16 offset 0.`);
    await field(lab, key).fill(String(defaults[key])); await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'false');
  }
  await summaries(lab, result({ batchSize: 1 }));
});

test('IV52 all masked is unavailable; unused slots cannot rescue N and a real target recovers — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug); await edit(lab, { mA0: 0, mA1: 0, mB0: 0, mB1: 0 });
  const patches: TextState[] = [{ mA1: 1 }, { mB1: 1 }, { batchSize: 1, mB0: 1 }];
  for (const patch of patches) {
    await edit(lab, patch);
    await expect(lab.getByRole('alert')).toHaveText('UNAVAILABLE: No selected real target has mask 1; the masked mean is undefined.');
    await expect(lab.locator('[data-output]')).toHaveCount(0); await expect(lab.locator('.trace, .training-view, .tensor-inspector')).toHaveCount(0); await expect(questions(lab)).toHaveCount(0);
  }
  await edit(lab, { mA0: 1 }); const r = result({ batchSize: 1 });
  await expect(lab.getByRole('alert')).toHaveCount(0); await summaries(lab, r); await parameters(lab, r);
});

test('IV52 wholly masked selected B retains both neural rows, NLL and zero derivatives — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug), patch = { docB: 'aa', mB0: 0, mB1: 0 };
  await edit(lab, patch); const r = result(patch);
  expect(r.outputs.fullForwardCalls).toBe(2); expect(r.outputs.predictionRows).toBe(3); expect(r.outputs.validTargets).toBe(1);
  expect(values(r, 'dLogits').slice(5).every(v => v === 0)).toBe(true);
  await summaries(lab, r); await rows(lab, r); await savedRecord(lab, r);
  await lab.locator('#IV-52-row').selectOption('2');
  await expect(lab.locator('[data-training-inspection]')).toContainText('saved row 2, document B, position 1');
  const features = table(lab, 'Document B: actual initial encoder features and fixed block intermediates');
  await expect(features.locator('tbody tr')).toHaveCount(2);
  for (let t = 0; t < 2; t++) await expect(features.locator('tbody tr').nth(t).locator('td')).toHaveText(['X', 'LN1', 'R1', 'LN2', 'Hidden', 'F', 'Y'].map(id => JSON.stringify(values(r, `forwardB_${id}`).slice(t * (id === 'Hidden' ? 3 : 2), (t + 1) * (id === 'Hidden' ? 3 : 2)))));
  await expect(table(lab, 'Document B: actual old causal permissions [B,H,Query,Key]=[1,1,T,T]').locator('tbody td')).toHaveText(['true', 'false', 'true', 'true']);
  await operations(lab, r, ['forwardB_loss_1', 'gradient_row_2', 'postB_1_loss', 'forwardB_readout_1_2', 'postB_1_readout_2']);
});

test('IV52 inactive slots 3/4 differ from active unseen ID257 and actual learned ab — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug);
  for (const slot of ['3', '4']) {
    await lab.locator('#IV-52-class').selectOption(slot);
    await expect(lab.locator('[data-training-inactive-class]')).toContainText('No logit, normalized probability, exponential or target indicator was computed');
    await expect(table(lab, `Saved gradient operands for row 0, compact class ${slot}`).locator('tbody td')).toHaveText(['Absent: inactive class', 'Not computed', 'Not computed', 'Not computed', '0 (structural zero)']);
  }
  await edit(lab, { merges: 2 }); const r = result({ merges: 2 });
  await expect(lab.locator('[data-training-active-ids]')).toHaveText('[97,98,512,256,257]');
  expect(values(r, 'TargetIDs')).not.toContain(257); expect(values(r, 'docA_ContentIDs')).not.toContain(257);
  await expect(lab.locator('[data-training-inactive-class]')).toHaveCount(0);
  const distribution = table(lab, 'Saved active class 4, ID257: initial and updated distributions');
  await expect(distribution.locator('tbody tr').nth(0).locator('td').last()).toHaveText(String(values(r, 'forwardA_P')[4]));
  await expect(distribution.locator('tbody tr').nth(1).locator('td').last()).toHaveText(String(values(r, 'postA_0_P')[4]));
  expect(values(r, 'forwardA_P')[4]).toBeGreaterThan(0); await parameters(lab, r);
  await edit(lab, { docA: 'ab', merges: 1 });
  await expect(lab.locator('[data-training-document="docA"]')).toContainText('actual content IDs [256]; one-EOS sequence [256,512]');
  await summaries(lab, result({ docA: 'ab', merges: 1 }));
});

test('IV52 eta0 SGD preserves all weights, zero moments and Adam counter but completes an update — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug); await edit(lab, { eta: 0 }); const r = result({ eta: 0 });
  expect(values(r, 'ThetaAfter')).toEqual(values(r, 'ThetaBefore')); expect(values(r, 'MAfter')).toEqual(Array(15).fill(0)); expect(values(r, 'VAfter')).toEqual(Array(15).fill(0));
  expect(values(r, 'CountersAfter')).toEqual([0, 1]); expect(r.outputs.meanNLLAfter).toBe(r.outputs.meanNLLBefore);
  await summaries(lab, r); await parameters(lab, r); await graded(lab, r);
  await expect(lab.locator('[data-training-optimizer-branch]')).toContainText('Saved optimizer: SGD; η=0.');
  await operations(lab, r, ['gradient_parameter_0', 'optimizer_setup', 'optimizer_parameter_0']);
});

test('IV52 Adam records all moments, bias corrections, outside-sqrt epsilon and eta0 state — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug);
  for (const eta of [0.1, 0]) {
    await edit(lab, { optimizer: 1, eta }); const r = result({ optimizer: 1, eta });
    expect(values(r, 'CountersAfter')).toEqual([1, 1]);
    expect(values(r, 'MAfter').some(v => v !== 0)).toBe(true); expect(values(r, 'VAfter').some(v => v !== 0)).toBe(true);
    if (eta === 0) { expect(values(r, 'ThetaAfter')).toEqual(values(r, 'ThetaBefore')); expect(r.outputs.meanNLLAfter).toBe(r.outputs.meanNLLBefore); }
    await summaries(lab, r); await parameters(lab, r); await graded(lab, r);
    for (const [k] of TRAINABLE_KEYS.entries()) {
      await lab.locator('#IV-52-parameter').selectOption(String(k));
      await operations(lab, r, [`gradient_parameter_${k}`, 'optimizer_setup', `optimizer_parameter_${k}`]);
    }
    await expect(lab.locator('[data-training-optimizer-branch]')).toContainText(`Saved optimizer: Adam; η=${eta}.`);
  }
});

test('IV52 real transfer computes a loss increase and finite b1 below the initial raw bound — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug);
  const patch: TextState = { docA: 'a', docB: 'aa', merges: 0, batchSize: 2, ...Object.fromEntries(TRAINABLE_KEYS.map(key => [key, 0])), b0: 1, b1: -4, b2: -1, eta: 1, optimizer: 0, mA0: 1, mA1: 1, mB0: 1, mB1: 0 };
  await edit(lab, patch); const r = result(patch);
  expect(r.outputs.validTargets).toBe(2); expect(r.outputs.predictionRows).toBe(3);
  expect(r.outputs.meanNLLAfter).toBeGreaterThan(r.outputs.meanNLLBefore); expect(r.outputs.lossChange).toBeGreaterThan(0);
  expect(values(r, 'BiasAfter')[1]).toBeLessThan(-4); expect(Number.isFinite(Number(values(r, 'BiasAfter')[1]))).toBe(true);
  await expect(lab.getByRole('alert')).toHaveCount(0); await expect(field(lab, 'b1')).toHaveValue('-4');
  await summaries(lab, r); await rows(lab, r); await parameters(lab, r);
  await expect(lab.locator('[data-training-parameter="b1"] td').nth(4)).toHaveText(String(values(r, 'BiasAfter')[1]));
  await lab.locator('#IV-52-row').selectOption('2'); await operations(lab, r, ['forwardB_loss_1', 'gradient_row_2', 'postB_1_loss']);
  await graded(lab, r);
});

test('IV52 exactly five actual prompts/options and every wrong/correct feedback branch — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug);
  for (const patch of [{ optimizer: 0, eta: 0.1 }, { optimizer: 0, eta: 0 }, { optimizer: 1, eta: 0.1 }, { optimizer: 1, eta: 0 }]) {
    await edit(lab, patch); const r = result(patch); await clear(lab); await graded(lab, r);
    const optimizer = questions(lab).nth(3);
    await expect(optimizer.locator('legend')).toContainText(`optimizer=${patch.optimizer === 1 ? 'Adam (1)' : 'SGD (0)'}, η=${patch.eta}`);
    await expect(optimizer.locator('label').first()).toContainText(patch.optimizer === 1 ? 'sqrt(vHat)+ε' : 'θNew=θ−ηg');
    if (patch.eta === 0) await expect(optimizer.getByRole('status')).toContainText('Zero learning rate does not mean an unavailable objective or a cancelled completed-update counter.');
  }
});

test('IV52 input edits, trace picker/buttons and reset clear all grades and restore raw defaults — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug);
  for (const action of ['text', 'numeric', 'picker', 'next', 'previous', 'reset']) {
    if (action === 'previous') await lab.locator('#IV-52-trace').selectOption('2');
    await graded(lab, result(action === 'text' ? {} : action === 'numeric' ? { docA: 'aa' } : { docA: 'aa', eta: 0 }));
    if (action === 'text') await edit(lab, { docA: 'aa' });
    else if (action === 'numeric') await edit(lab, { eta: 0 });
    else if (action === 'picker') await lab.locator('#IV-52-trace').selectOption('1');
    else if (action === 'next') await lab.getByRole('button', { name: 'Next step', exact: true }).click();
    else if (action === 'previous') await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
    else await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
    await clear(lab);
    if (['text', 'numeric', 'reset'].includes(action)) await expect(lab.locator('#IV-52-trace')).toHaveValue('0');
  }
  await groups(lab); for (const [key, value] of Object.entries(defaults)) await expect(field(lab, key)).toHaveValue(String(value));
  await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
  await lab.locator('#IV-52-trace').selectOption('216'); await expect(lab.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
});

test('IV52 row/parameter/class inspection preserves grades/trace and row shrink clamps — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug), patch = { docA: 'aa', docB: 'aa' }; await edit(lab, patch);
  const r = result(patch), traceIndex = r.steps.findIndex(s => s.id === 'gradient_parameter_14');
  await lab.locator('#IV-52-trace').selectOption(String(traceIndex)); await graded(lab, r);
  for (const [id, value] of [['row', '3'], ['parameter', '14'], ['class', '4']]) {
    await lab.locator(`#IV-52-${id}`).selectOption(value); await expect(lab.locator(`#IV-52-${id}`)).toHaveValue(value);
    await expect(lab.locator('#IV-52-trace')).toHaveValue(String(traceIndex)); await expect(questions(lab).locator('input:checked')).toHaveCount(5);
    await expect(questions(lab).getByRole('status')).toHaveText(exercisesIV52(r).map(q => `Correct. ${q.explanation}`));
  }
  await expect(lab.locator('[data-training-inspection]')).toContainText('saved row 3, document B, position 1; parameter b4; class slot 4, active=false');
  await operations(lab, r, ['gradient_parameter_14', 'optimizer_setup', 'optimizer_parameter_14']);
  await expect(lab.locator('[data-training-step="gradient_parameter_14"]')).toHaveAttribute('aria-current', 'step');
  await expect(lab.locator('[data-training-selected-step]')).toHaveAttribute('data-training-selected-step', 'gradient_parameter_14');
  await edit(lab, { batchSize: 1 }); await expect(lab.locator('#IV-52-row')).toHaveValue('1'); await clear(lab);
  await edit(lab, { docA: 'a' }); await expect(lab.locator('#IV-52-row')).toHaveValue('0');
  await expect(lab.locator('#IV-52-row option')).toHaveCount(1); await expect(lab.locator('[data-training-inspection]')).toContainText('saved row 0, document A, position 0');
  await summaries(lab, result({ docB: 'aa', batchSize: 1 }));
});

test('IV52 native keyboard, ARIA/text flags, eleven actual Python panels and mapped II/III links — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-52', slug);
  await field(lab, 'docA').focus(); await expect(field(lab, 'docA')).toBeFocused(); await field(lab, 'docA').press('Tab'); await expect(field(lab, 'docB')).toBeFocused();
  const group = lab.locator('[data-control-group="Tokenization and isolated batch"]'); await open(group);
  await group.locator(':scope > summary').press('Tab'); await expect(field(lab, 'merges')).toBeFocused();
  await field(lab, 'merges').press('ArrowDown'); await field(lab, 'merges').press('Tab'); await expect(field(lab, 'batchSize')).toBeFocused();
  await expect(field(lab, 'merges')).toHaveValue('1');
  for (const [id, label] of [['row', 'Saved prediction row (inspection only)'], ['parameter', 'Saved parameter contraction and update'], ['class', 'Saved compact vocabulary slot'], ['trace', 'Calculation step']]) await expect(lab.locator(`#IV-52-${id}`)).toHaveAccessibleName(label);
  await expect(lab.locator('[data-training-inspection]')).toHaveAttribute('role', 'status'); await expect(lab.locator('[data-training-inspection]')).toHaveAttribute('aria-live', 'polite'); await expect(lab.locator('[data-training-inspection]')).toHaveAttribute('aria-atomic', 'true');
  await lab.locator('#IV-52-parameter').focus(); await lab.locator('#IV-52-parameter').press('End'); await lab.locator('#IV-52-parameter').press('Tab'); await expect(lab.locator('#IV-52-parameter')).toHaveValue('14');
  await edit(lab, { docA: 'aa' });
  await expect(table(lab, 'Document A: actual old causal permissions [B,H,Query,Key]=[1,1,T,T]').locator('tbody td')).toHaveText(['true', 'false', 'true', 'true']);
  const sources = page.locator('.python-source'); await expect(sources).toHaveCount(11);
  const sourceMarkers = ['def derive_iv52(state):', 'def optimizer_update(state, gradient, config, trace, prefix):', 'def tokenize_documents(state):', 'def derive_iv39(state):', 'def encode_bpe(values, rules, eos, trace, tensors):', 'Part IX: bounded integer tokenization', 'def forward_tiny(numeric_state, input_ids, trace):', 'Part VII component kernels', 'Part VII position-wise FFN', 'Part VI: real NumPy head arrays', 'def direct_distribution(logits, class_ids, trace, prefix="choice"):'];
  for (const [i, source] of (await sources.all()).entries()) {
    await open(source); await expect(source.locator(':scope > summary')).toHaveText('Read the complete executable Python / NumPy source');
    await expect(source.locator('pre')).toHaveAttribute('tabindex', '0'); await expect(source.locator('code')).toContainText(sourceMarkers[i]);
  }
  for (const [name, linkSlug] of [
    ['II.9 — Matrix × vector', 'matrix-vector'],
    ['III.7 — Multivariable functions and partial derivatives', 'partial-derivatives'],
    ['III.8 — Gradient and directional derivatives', 'gradient-directional-derivatives'],
    ['III.14 — Numerical differentiation', 'numerical-differentiation'],
    ['VIII.3 — Error propagation and conditioning', 'error-propagation-conditioning'],
    ['III-05 — Parameters, Hyperparameters, Loss and Optimization', 'parameters-loss-optimization'],
    ['III-16 — Multiclass Classification and Softmax Regression', 'softmax-regression'],
    ['III-04 — Training, Validation, Testing and Generalization', 'training-validation-testing'],
  ]) await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', new RegExp(`/chapters/${linkSlug}/$`));
});

test('IV52 390px reduced-motion view retains captions, focusable scroll regions and grading — UNRUN', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  const lab = await openLab(page, 'IV-52', slug), patch = { docA: 'aa', docB: 'ba', merges: 2, optimizer: 1 };
  await edit(lab, patch); const r = result(patch); await summaries(lab, r); await rows(lab, r); await parameters(lab, r);
  for (const region of await lab.locator('.training-view .table-scroll').all()) {
    const label = await region.getAttribute('aria-label'); expect(label?.trim().length).toBeGreaterThan(0);
    await expect(region).toHaveAttribute('role', 'region'); await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region.locator('caption')).toHaveText(label!); await region.focus(); await expect(region).toBeFocused(); await region.press('ArrowRight');
    await expect(region.locator('thead th').first()).toHaveAttribute('scope', 'col'); await expect(region.locator('tbody th').first()).toHaveAttribute('scope', 'row');
  }
  await open(lab.locator('.tensor-inspector'));
  const tensorRegion = lab.locator('.tensor-inspector .table-scroll').first();
  await expect(tensorRegion).toHaveAttribute('aria-label', /exact values$/); await tensorRegion.focus(); await expect(tensorRegion).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await graded(lab, r);
});
