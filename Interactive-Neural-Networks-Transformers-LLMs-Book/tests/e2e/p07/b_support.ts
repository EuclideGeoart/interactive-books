import { expect, type Locator, type Page } from '@playwright/test';
import { records, frame, trace, inspector, tensorText, tensorValues, shape, nativeEnd, traceSpeech } from '../p05/support';
import { control, edit, questions, reset, state } from '../p06/support';
export { allFiveExercises, clearedGrades, openLab } from '../p05/support';
export { records, frame, trace, inspector, tensorText, tensorValues, nativeEnd, traceSpeech, control, edit, questions, reset, state };

// DOM consistency and hand anchors only; independent D oracles and owner V3/V5 remain authoritative.
export const ffnView = (lab: Locator, chapter: 32 | 33) => lab.getByRole('region', { name: `IV-${chapter} actual position-wise FFN computation`, exact: true });
export const blockView = (lab: Locator) => lab.getByRole('region', { name: 'IV-33 actual complete pre-norm block', exact: true });
export const attentionView = (lab: Locator) => lab.getByRole('region', { name: 'IV-33-attention actual multi-head computation', exact: true });
export const grid = (scope: Locator, label: string) => scope.getByRole('region', { name: label, exact: true }).getByRole('table');
export const ffnGrid = (lab: Locator, chapter: 32 | 33, label: string) => grid(ffnView(lab, chapter), `IV-${chapter} FFN ${label}`);
export const blockGrid = (lab: Locator, label: string) => grid(blockView(lab), `IV-33 ${label}`);
export const attentionGrid = (lab: Locator, label: string) => grid(attentionView(lab), `IV-33-attention ${label}`);

export async function disclosure(scope: Locator, summary: string) {
  const details = scope.getByText(summary, { exact: true }).locator('..');
  await expect(details).toHaveCount(1);
  if (await details.getAttribute('open') === null) await details.locator(':scope > summary').click();
}
export async function openBlock(lab: Locator) {
  for (const summary of [
    'LN1 before attention: full feature-only statistics and affine results',
    'Actual attention: Q/K/V, scores, masks, probabilities, head outputs, concatenation and WO',
    'LN2 before the FFN: full feature-only statistics and affine results',
    'Actual FFN: all hidden affine, ReLU and output affine records',
  ]) await disclosure(blockView(lab), summary);
}
export async function ffnSelection(lab: Locator, chapter: 32 | 33, b = 0, t = 0, d = 0) {
  const view = ffnView(lab, chapter);
  for (const [label, value] of [['FFN batch to inspect', b], ['FFN token to inspect', t], ['FFN output coordinate to inspect', d]] as const)
    await view.getByRole('combobox', { name: label, exact: true }).selectOption(String(value));
  await expect(view.getByRole('status')).toContainText(`Showing FFN batch ${b}, token ${t}, output ${d}.`);
}
export async function traceLabels(lab: Locator) {
  return (await lab.getByLabel('Calculation step', { exact: true }).getByRole('option').allTextContents()).map(text => text.slice(text.indexOf('. ') + 2));
}
export async function saved(lab: Locator, id: string, label: string, rows?: Locator, localId = id) {
  await trace(lab, label);
  const inputs = await frame(lab, 'Inputs'), outputs = await frame(lab, 'Outputs'), o = await records(lab);
  for (const [key, value] of Object.entries(outputs)) expect(o[`${id}_${key}`]).toBe(value);
  await expect(traceSpeech(lab)).toContainText(label);
  if (rows) {
    expect(await rows.count()).toBeGreaterThan(0);
    for (const row of await rows.all()) {
      await expect(row).toHaveAttribute('data-step', localId);
      await expect(row).toHaveAttribute('aria-current', 'true');
    }
  }
  return { inputs, outputs };
}

// Norm tables union statistics and affine keys. Missing fields really display 'Not used'.
export async function operations(lab: Locator, table: Locator, entries: [string, string][]) {
  await expect(table).toBeVisible();
  await expect(table.locator('tbody th')).toHaveText(entries.map(([id]) => id));
  const frames = [];
  for (const [id, label] of entries) {
    const record = await saved(lab, id, label, table.locator(`tbody tr[data-step="${id}"]`));
    frames.push(record);
  }
  const inputs = [...new Set(frames.flatMap(record => Object.keys(record.inputs)))];
  const outputs = [...new Set(frames.flatMap(record => Object.keys(record.outputs)))];
  await expect(table.locator('thead th')).toHaveText(['Saved step', ...inputs.map(key => `Input ${key}`), ...outputs.map(key => `Result ${key}`)]);
  for (let n = 0; n < entries.length; n++) {
    const record = frames[n];
    await expect(table.locator('tbody tr').nth(n).locator('th,td')).toHaveText([
      entries[n][0], ...inputs.map(key => Object.hasOwn(record.inputs, key) ? String(record.inputs[key]) : 'Not used'),
      ...outputs.map(key => Object.hasOwn(record.outputs, key) ? String(record.outputs[key]) : 'Not used'),
    ]);
  }
  return frames;
}
export async function matrix(lab: Locator, table: Locator, id: string, rows: number, columns: number, offset = 0, selected?: number) {
  const values = await tensorValues(lab, id);
  await expect(table).toBeVisible();
  await expect(table.locator('tbody tr')).toHaveCount(rows);
  await expect(table.locator('thead th')).toHaveCount(columns + 1);
  await expect(table.locator('tbody th')).toHaveText(Array.from({ length: rows }, (_, n) => String(n)));
  await expect(table.locator('tbody td')).toHaveText(values.slice(offset, offset + rows * columns).map(String));
  if (selected !== undefined) await expect(table.locator('tbody tr[aria-current="true"] th')).toHaveText(String(selected));
}
export const ffnLabels = (B: number, T: number) => ['hidden', 'relu', 'output'].flatMap(stage =>
  Array.from({ length: B }, (_, b) => Array.from({ length: T }, (_, t) =>
    Array.from({ length: stage === 'output' ? 2 : 3 }, (_, d) => `${stage === 'hidden' ? 'Hidden affine' : stage === 'relu' ? 'ReLU' : 'FFN output'} [${b},${t},${d}]`))).flat(2));

export async function savedFfn(lab: Locator, chapter: 32 | 33) {
  const o = await records(lab), s = await state(lab), { B, T } = o, inputId = chapter === 32 ? 'X' : 'N2';
  const X = await tensorValues(lab, inputId), Z = await tensorValues(lab, 'Z'), H = await tensorValues(lab, 'Hidden'), F = await tensorValues(lab, 'F');
  for (const [id, context, rows, columns] of [['W1', 'shared input-to-hidden weights', 2, 3], ['b1', 'shared hidden bias', 1, 3], ['W2', 'shared hidden-to-output weights', 3, 2], ['b2', 'shared output bias', 1, 2]] as const)
    await matrix(lab, ffnGrid(lab, chapter, `${id}: ${context}`), id, rows, columns);
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
    await ffnSelection(lab, chapter, b, t, 1);
    for (const [id, context, width] of [[inputId, 'FFN input', 2], ['Z', 'preactivations', 3], ['Hidden', 'activations', 3], ['F', 'outputs', 2]] as const)
      await matrix(lab, ffnGrid(lab, chapter, `${id}: ${context}, batch ${b}`), id, T, width, b * T * width, t);
    const hidden = await operations(lab, ffnGrid(lab, chapter, `hidden affines for batch ${b}, token ${t}`), [0, 1, 2].map(m => [`ffn_hidden_${b}_${t}_${m}`, `Hidden affine [${b},${t},${m}]`]));
    const relu = await operations(lab, ffnGrid(lab, chapter, `ReLU for batch ${b}, token ${t}`), [0, 1, 2].map(m => [`ffn_relu_${b}_${t}_${m}`, `ReLU [${b},${t},${m}]`]));
    const output = await operations(lab, ffnGrid(lab, chapter, `output affines for batch ${b}, token ${t}`), [0, 1].map(d => [`ffn_output_${b}_${t}_${d}`, `FFN output [${b},${t},${d}]`]));
    const alias = chapter === 32 ? '' : 'ff_';
    for (let m = 0; m < 3; m++) {
      expect(hidden[m].inputs).toEqual({ b, t, m, x0: X[(b * T + t) * 2], x1: X[(b * T + t) * 2 + 1], w0: s[`f10${m}`], w1: s[`f11${m}`], bias: s[`fb1${m}`] });
      expect(hidden[m].outputs.preactivation).toBe(Z[(b * T + t) * 3 + m]);
      expect(relu[m].inputs).toEqual({ b, t, m, preactivation: Z[(b * T + t) * 3 + m] });
      expect(relu[m].outputs.activation).toBe(H[(b * T + t) * 3 + m]);
      expect(o[`${alias}pre${b}${t}${m}`]).toBe(hidden[m].outputs.preactivation);
      expect(o[`${alias}h${b}${t}${m}`]).toBe(relu[m].outputs.activation);
    }
    for (let d = 0; d < 2; d++) {
      expect(output[d].inputs).toEqual({ b, t, d, h0: H[(b * T + t) * 3], w0: s[`f20${d}`], h1: H[(b * T + t) * 3 + 1], w1: s[`f21${d}`], h2: H[(b * T + t) * 3 + 2], w2: s[`f22${d}`], bias: s[`fb2${d}`] });
      expect(Object.keys(output[d].outputs)).toEqual(['product0', 'product1', 'product2', 'running0', 'running1', 'running2', 'sum', 'value']);
      expect(output[d].outputs.value).toBe(F[(b * T + t) * 2 + d]);
      expect(o[`${alias}f${b}${t}${d}`]).toBe(output[d].outputs.value);
    }
  }
}

export async function inventory(lab: Locator, block = false) {
  const { B, T, H, Dk, Dv } = await records(lab), details = await inspector(lab);
  const tensors: [string, string, number, string?][] = [['X', `B=${B} × T=${T} × D=2`, B * T * 2]];
  const norm = (id: string): [string, string, number][] => [
    [`${id}Gamma`, 'D=2', 2], [`${id}Beta`, 'D=2', 2],
    ...['Mean', 'Variance', 'Denominator'].map((suffix): [string, string, number] => [`${id}${suffix}`, `B=${B} × T=${T} × Statistic=1`, B * T]),
    ...['Centered', 'Normalized', ''].map((suffix): [string, string, number] => [`${id}${suffix}`, `B=${B} × T=${T} × D=2`, B * T * 2]),
  ];
  if (block) {
    tensors.push(...norm('N1'), ['AttnX', `B=${B} × T=${T} × D=2`, B * T * 2]);
    for (const [role, width, axis] of [['Q', Dk, 'QueryFeature'], ['K', Dk, 'KeyFeature'], ['V', Dv, 'ValueFeature']] as const)
      tensors.push([`AttnW${role}`, `D=2 × ${axis}=${H * width}`, 2 * H * width]);
    for (const [role, width, axis] of [['Q', Dk, 'QueryFeature'], ['K', Dk, 'KeyFeature'], ['V', Dv, 'ValueFeature']] as const)
      tensors.push([`Attn${role}Concat`, `B=${B} × T=${T} × ${axis}=${H * width}`, B * T * H * width]);
    for (const [role, width, axis] of [['Q', Dk, 'Dk'], ['K', Dk, 'Dk'], ['V', Dv, 'Dv']] as const)
      tensors.push([`Attn${role}Split`, `B=${B} × T=${T} × H=${H} × ${axis}=${width}`, B * T * H * width], [`Attn${role}Heads`, `B=${B} × H=${H} × T=${T} × ${axis}=${width}`, B * H * T * width]);
    for (const id of ['raw', 'scores', 'allowed', 'logits', 'probabilities']) tensors.push([`Attn${id}`, `B=${B} × H=${H} × Query=${T} × Key=${T}`, B * H * T * T, id === 'allowed' ? 'bool' : 'float64']);
    tensors.push(['AttnOHeads', `B=${B} × H=${H} × Query=${T} × Dv=${Dv}`, B * H * T * Dv], ['AttnC', `B=${B} × T=${T} × JoinedValue=${H * Dv}`, B * T * H * Dv], ['AttnWO', `JoinedValue=${H * Dv} × D=2`, H * Dv * 2], ['AttnY', `B=${B} × T=${T} × D=2`, B * T * 2], ['R1', `B=${B} × T=${T} × D=2`, B * T * 2], ...norm('N2'));
  }
  tensors.push(['W1', 'D=2 × HiddenFeature=3', 6], ['b1', 'HiddenFeature=3', 3], ['Z', `B=${B} × T=${T} × HiddenFeature=3`, B * T * 3], ['Hidden', `B=${B} × T=${T} × HiddenFeature=3`, B * T * 3], ['W2', 'HiddenFeature=3 × D=2', 6], ['b2', 'D=2', 2], ['F', `B=${B} × T=${T} × D=2`, B * T * 2]);
  if (block) tensors.push(['Y', `B=${B} × T=${T} × D=2`, B * T * 2]);
  await expect(details.locator('.tensor > h3')).toHaveText(tensors.map(([id]) => id));
  expect(tensors).toHaveLength(block ? 48 : 8);
  for (const [id, axes, count, dtype = 'float64'] of tensors) {
    await shape(lab, id, axes, count, dtype);
    const text = await tensorText(lab, id);
    expect(text.every(value => dtype === 'bool' ? value === 'true' || value === 'false' : value.trim() !== '' && Number.isFinite(Number(value)))).toBe(true);
  }
}
export async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toContainText(reason);
  await expect(lab.getByRole('region', { name: /actual (position-wise FFN computation|complete pre-norm block|multi-head computation)$/, exact: false })).toHaveCount(0);
  await expect(lab.locator('.tensor-inspector, .trace, output[data-output], .trace-start')).toHaveCount(0);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveCount(0);
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true })).toHaveCount(0);
  await expect(traceSpeech(lab)).toHaveCount(0);
}
function inactive(key: string, s: Record<string, number>) {
  if (/^x\d{3}$/.test(key)) return Number(key[1]) >= s.B || Number(key[2]) >= s.T;
  if (/^w[qkv]\d{3}$/.test(key)) return Number(key[3]) >= s.H || Number(key[4]) >= s[key[1] === 'v' ? 'Dv' : 'Dk'];
  if (/^wo\d{3}$/.test(key)) return Number(key[2]) >= s.H || Number(key[3]) >= s.Dv;
  return key.startsWith('valid') && (s.mode === 0 || s.mode === 1 || Number(key.slice(-1)) >= s.T);
}
export async function controlsLifecycle(lab: Locator, block: boolean, groups: string[]) {
  const defaults = await state(lab);
  expect(Object.keys(defaults)).toHaveLength(block ? 81 : 31);
  await expect(lab.locator('details.control-group > summary')).toHaveText(groups);
  for (const group of await lab.locator('details.control-group').all()) expect(await group.getAttribute('open')).toBeNull();
  for (const key of block ? ['B', 'T', 'H', 'Dk', 'Dv', 'mode', 'valid0', 'valid1', 'valid2', 'shift', 'n1epsilon', 'n2epsilon'] : ['B', 'T']) await expect(control(lab, key)).toBeVisible();
  for (const [key, old] of Object.entries(defaults)) {
    await reset(lab, defaults);
    const before = await records(lab), tensors = await (await inspector(lab)).locator('.tensor').allTextContents();
    await lab.getByRole('button', { name: 'Next step', exact: true }).click();
    await questions(lab).first().getByRole('radio').nth(1).check();
    await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
    const next = ['B', 'Dk', 'Dv'].includes(key) ? 2 : key === 'T' ? 2 : key === 'H' ? 1 : key.endsWith('epsilon') ? 4 : old === 0 ? 1 : 0;
    await edit(lab, { [key]: next });
    await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
    await expect(questions(lab).getByRole('status')).toHaveCount(0);
    expect(await frame(lab, 'Inputs')).toEqual({ ...defaults, [key]: next });
    expect(await state(lab)).toEqual({ ...defaults, [key]: next });
    if (inactive(key, defaults)) {
      expect(await records(lab)).toEqual(before);
      expect(await (await inspector(lab)).locator('.tensor').allTextContents()).toEqual(tensors);
    }
    const field = control(lab, key), select = await field.evaluate(element => element.tagName === 'SELECT');
    await expect(field).toHaveAccessibleName(/\S/);
    const dimension = ['B', 'T', 'H', 'Dk', 'Dv'].includes(key), validity = key.startsWith('valid');
    const min = dimension ? 1 : validity || key === 'mode' ? 0 : key.endsWith('epsilon') ? 1e-8 : key === 'shift' ? -10000 : -4;
    const max = key === 'T' || key === 'mode' ? 3 : dimension ? 2 : validity ? 1 : key === 'shift' ? 10000 : 4;
    if (select) {
      const values = await field.locator('option').evaluateAll(elements => elements.map(element => Number((element as HTMLOptionElement).value)));
      expect(values.sort((a, b) => a - b)).toEqual(Array.from({ length: max - min + 1 }, (_, n) => min + n));
    } else {
      await expect(field).toHaveAttribute('min', String(min)); await expect(field).toHaveAttribute('max', String(max));
      await expect(field).toHaveAttribute('step', 'any');
    }
    for (const invalid of select ? [String(min - 1), String(max + 1), '0.5'] : [String(min - 1), String(max + 1), '']) {
      if (select) {
        // Inject only an option, then use the real onChange path to exercise rejected raw choices.
        await field.evaluate((element, value) => { (element as HTMLSelectElement).add(new Option('Invalid test choice', value)); }, invalid);
        await field.selectOption(invalid);
      } else await edit(lab, { [key]: invalid });
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      await unavailable(lab, select ? 'choose ' : 'enter a finite number');
      await edit(lab, { [key]: next });
      if (select) await field.locator('option').filter({ hasText: 'Invalid test choice' }).evaluateAll(elements => elements.forEach(element => element.remove()));
      await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
      expect(await frame(lab, 'Inputs')).toEqual({ ...defaults, [key]: next });
    }
  }
  await reset(lab, defaults);
}
export async function tables(page: Page, lab: Locator, wide: Locator) {
  await inspector(lab);
  const wrappers = lab.locator('.table-scroll');
  const labels = await wrappers.evaluateAll(elements => elements.map(element => element.getAttribute('aria-label')));
  expect(new Set(labels).size).toBe(labels.length);
  for (const wrapper of await wrappers.all()) {
    await expect(wrapper).toBeVisible();
    await expect(wrapper).toHaveAttribute('role', 'region'); await expect(wrapper).toHaveAttribute('tabindex', '0');
    expect((await wrapper.getAttribute('aria-label'))?.trim().length).toBeGreaterThan(0);
    await expect(wrapper.getByRole('table')).toHaveCount(1);
    await wrapper.focus(); await expect(wrapper).toBeFocused();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const scroll = wide.locator('..');
  expect(await scroll.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  await scroll.evaluate(element => { element.scrollLeft = 0; }); await scroll.focus(); await scroll.press('ArrowRight');
  await expect.poll(() => scroll.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
}
