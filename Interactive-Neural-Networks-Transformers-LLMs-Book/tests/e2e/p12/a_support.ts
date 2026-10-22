import { expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { StepRecord } from '../../../src/platform/numerics';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';
import type { Exercise, NumericControl } from '../../../src/ui/LessonLab';
import { control, edit, open, picker, reset, state, clearedGrades } from '../p10/b_support';
export { openLab } from '../p01/support';
export { control, edit, open, picker, reset, state, frame, projection, defined, inspector } from '../p10/b_support';
export { clearedGrades as cleared } from '../p10/b_support';

// SOURCE ONLY — no imports/discovery/execution until the human clears Book IV validation.
// These assertions bind DOM to the same model record; D owns independent numerical truth.
export const view = (lab: Locator) => lab.locator('section.cache-view');
export const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
export const question = (lab: Locator, id: string) => lab.locator(`[data-question="${id}"]`);
export function tensor(result: DefinedTextResult, id: string) {
  const saved = result.tensors.find(item => item.id === id); expect(saved, id).toBeDefined(); return saved!;
}
export const values = (result: DefinedTextResult, id: string) => tensor(result, id).values as number[];
export function step(result: DefinedTextResult, id: string) {
  const saved = result.steps.find(item => item.id === id); expect(saved, id).toBeDefined(); return saved!;
}
export const token = (id: number) => `${({ 97: 'a', 98: 'b', 512: 'EOS', 256: 'ab', 257: 'abab' } as Record<number, string>)[id]} / ID${id}`;
export const table = (scope: Locator, label: string) => scope.getByRole('region', { name: label, exact: true, includeHidden: true });
async function reveal(node: Locator) {
  for (const ancestor of await node.locator('xpath=ancestor::details').all()) await open(ancestor);
}
export async function operations(region: Locator, expected: StepRecord[]) {
  await reveal(region);
  await expect(region.locator('tbody > tr')).toHaveCount(expected.length);
  for (const source of expected) {
    // The same step can occur in selected operations, complete-path details and retained-copy tables.
    const row = region.locator(`[data-cache-step="${source.id}"]`);
    await expect(row).toHaveCount(1);
    await expect(row.locator('th')).toContainText(source.id);
    await expect(row.locator('th > p')).toHaveText([source.equation, source.explanation]);
    await expect(row.locator('td').nth(0).locator('div')).toHaveText(Object.entries(source.inputs).map(([key, value]) => `${key}=${String(value)}`));
    await expect(row.locator('td').nth(1).locator('div')).toHaveText(Object.entries(source.outputs).map(([key, value]) => `${key}=${String(value)}`));
  }
}
export async function cacheRows(lab: Locator, result: DefinedTextResult, stem: string) {
  const ids = values(result, `${stem}IDs`), positions = values(result, `${stem}Positions`), K = values(result, `${stem}Keys`), V = values(result, `${stem}Values`);
  await expect(view(lab).locator(`[data-cache-row^="${stem}"]`)).toHaveCount(ids.length);
  for (const [j, id] of ids.entries()) await expect(view(lab).locator(`[data-cache-row="${stem}${j}"]`).locator('th,td')).toHaveText([
    String(j), token(id), String(positions[j]), ...K.slice(j * 2, j * 2 + 2).map(String), ...V.slice(j * 2, j * 2 + 2).map(String),
  ]);
  for (const suffix of ['Keys', 'Values']) {
    const record = tensor(result, `${stem}${suffix}`);
    await expect(view(lab)).toContainText(`${record.id} ${JSON.stringify(record.shape)} · ${record.axes.join(',')} · ${record.dtype} · precision ${record.precision} · ${record.provenance}`);
  }
}
export async function path(lab: Locator, result: DefinedTextResult, prefix: string, cached: boolean, query: number, key: number, compact: number) {
  const chapter = await lab.getAttribute('data-lesson'), root = view(lab).locator(`[data-cache-path="${prefix}"]`);
  const get = (id: string) => values(result, `${prefix}_${id}`), T = get(cached ? 'AfterIDs' : 'InputIDs').length, V = get('ClassIDs').length;
  if (chapter === 'IV-48') {
    if (cached) await lab.locator('#IV-48-prefix').selectOption(prefix.slice('growth'.length));
    await lab.locator('#IV-48-path').selectOption(cached ? 'cached' : 'reference');
  } else await lab.locator('#IV-49-path').selectOption(prefix);
  for (const [name, value] of [['query', query], ['key', key], ['class', compact]] as const) await lab.locator(`#${chapter}-${name}`).selectOption(String(value));
  const local = cached ? 0 : query, absolute = cached ? get('AbsoluteQueryPosition')[0] : query;
  await expect(root).toHaveCount(1); await expect(root.locator('h4')).toHaveText(`${prefix}: actual query at absolute position ${absolute}`);
  for (const id of ['X', 'LN1', 'AttentionOutput', 'R1', 'LN2', 'F', 'Y']) await expect(root.locator(`[data-cache-feature="${id}"]`).locator('th,td')).toHaveText([id, ...get(id).slice(local * 2, local * 2 + 2).map(String)]);
  const ids = get(cached ? 'AfterIDs' : 'InputIDs'), classes = get('ClassIDs');
  for (const [j, id] of ids.entries()) {
    const offset = local * T + j, allowed = tensor(result, `${prefix}_Attentionallowed`).values[offset];
    expect(allowed).toBe(j <= absolute);
    if (!allowed) expect(get('Attentionprobabilities')[offset]).toBe(0);
    await expect(root.locator(`[data-cache-key="${j}"]`).locator('th,td')).toHaveText([
      `${j} / ${token(id)}`, JSON.stringify(get(cached ? 'AfterKeys' : 'RotatedKHeads').slice(j * 2, j * 2 + 2)),
      String(get('Attentionraw')[offset]), String(get('Attentionscores')[offset]), allowed ? 'true — allowed' : 'false — masked',
      String(get('Attentionprobabilities')[offset]), JSON.stringify(get(cached ? 'AfterValues' : 'ProjectionVHeads').slice(j * 2, j * 2 + 2)),
    ]);
  }
  await expect(root.locator('[data-cache-key][aria-current="true"]')).toHaveAttribute('data-cache-key', String(key));
  const rotations = table(root, `${prefix} actual rotations`).locator('tbody tr');
  for (const [i, name, at] of [[0, 'Q', local], [1, 'K', cached ? 0 : key]] as const) {
    const rotation = step(result, `${prefix}_rope_${name}_${at}`);
    await expect(rotations.nth(i).locator('th,td')).toHaveText([name, String(rotation.inputs.position ?? rotation.inputs.t),
      JSON.stringify([rotation.inputs.x0, rotation.inputs.x1]), ...['angle', 'cos', 'sin'].map(k => String(rotation.outputs[k])), JSON.stringify([rotation.outputs.rotated0, rotation.outputs.rotated1])]);
  }
  const hidden = table(root, `${prefix} complete hidden FFN row`).locator('tbody tr');
  for (let m = 0; m < 3; m++) await expect(hidden.nth(m).locator('th,td')).toHaveText([String(m), String(get('Z')[local * 3 + m]), String(get('Hidden')[local * 3 + m])]);
  const distribution = (id: string) => get(cached ? `Choice${id}` : id);
  for (const [c, id] of classes.entries()) await expect(root.locator(`[data-cache-class="${c}"]`).locator('th,td')).toHaveText([
    `${c} / ${token(id)}`, String(get('Logits')[local * V + c]), ...['Shifted', 'Terms', 'P'].map(name => String(distribution(name)[local * V + c])),
  ]);
  await expect(root.locator('[data-cache-class][aria-current="true"]')).toHaveAttribute('data-cache-class', String(compact));
  const scalar = (id: string) => distribution(id)[local];
  const maximum = cached ? step(result, `${prefix}_class_max`).outputs.max : scalar('Max');
  await expect(root).toContainText(`Saved maximum=${maximum}, denominator=${scalar('Denominator')}, logS=${scalar('LogS')}, LSE=${scalar('LSE')}. Winner=${token(scalar(cached ? 'NextID' : 'NextIDs'))}; probability=${scalar('NextProbability')}.`);
  const scoreIDs = cached ? [`score_${key}`, 'row', 'mix_0', 'mix_1'] : [`heads_score_0_0_${local}_${key}`, `heads_row_0_0_${local}`, `heads_head_mix_0_0_${local}_0`, `heads_head_mix_0_0_${local}_1`];
  await operations(table(root, `${prefix} selected score and normalization`), scoreIDs.map(id => step(result, `${prefix}_${id}`)));
  const classIDs = cached ? [`readout_${compact}`, 'class_max', `class_exp_${compact}`, 'class_normalize', `class_probability_${compact}`, 'class_argmax'] : [`readout_${local}_${compact}`, `class_${local}_max`, `class_${local}_exp_${compact}`, `class_${local}_normalize`, `class_${local}_probability_${compact}`, `class_${local}_argmax`];
  await operations(table(root, `${prefix} selected readout and stable class normalization`), classIDs.map(id => step(result, `${prefix}_${id}`)));
  await operations(table(root, `${prefix} complete arithmetic`), result.steps.filter(item => item.id.startsWith(`${prefix}_`)));
  const policy = view(lab).getByText('Cache trust, model identity and numerical limits', { exact: true }).locator('..');
  await open(policy);
  await expect(policy.locator(':scope > p').nth(0)).toHaveText(String(result.texts.cacheTrust));
  await expect(policy.locator(':scope > p').nth(1)).toHaveText(String(result.texts.modelIdentityPolicy));
  const metadata = root.getByText('All saved path tensor shapes and provenance', { exact: true }).locator('..');
  await open(metadata);
  await expect(metadata.locator(':scope > p')).toHaveText(result.tensors.filter(item => item.id.startsWith(`${prefix}_`)).map(record => `${record.id} ${JSON.stringify(record.shape)} · ${record.axes.join(',')} · ${record.dtype} · precision ${record.precision} · ${record.provenance}`));
}
export async function comparisons(lab: Locator, result: DefinedTextResult) {
  await expect(view(lab).locator('[data-cache-comparisons]')).toHaveCount(1);
  await expect(view(lab).locator('[data-cache-comparison]')).toHaveCount(6);
  for (const name of ['K', 'V', 'Attention', 'Y', 'Logits', 'P']) {
    const detail = view(lab).locator(`[data-cache-comparison="${name}"]`); await open(detail);
    await expect(detail.locator(':scope > summary')).toHaveText(`${name}: maximum absolute error ${result.outputs[`${name}MaxError`]}`);
    const families = ['Cached', 'Full', 'Delta', 'Abs', 'RunningMax'].map(suffix => values(result, `Compare${name}${suffix}`));
    const rows = table(detail, `${name} actual coordinate errors`).locator('tbody tr'); await expect(rows).toHaveCount(families[0].length);
    for (const [i] of families[0].entries()) await expect(rows.nth(i).locator('th,td')).toHaveText([String(i), ...families.map(family => String(family[i]))]);
    await operations(table(detail, `${name} saved comparison calculation`), [step(result, `compare_${name}`)]);
  }
}
export async function grade(lab: Locator, source: Exercise, index: number) {
  const group = question(lab, source.id), radios = group.getByRole('radio'), chapter = await lab.getAttribute('data-lesson');
  expect(source.options).toHaveLength(3); expect(source.explanation.length).toBeGreaterThan(60);
  await expect(group.locator('legend')).toHaveText(`${index + 1}. ${source.prompt}`);
  await expect(group.locator('label')).toHaveText(source.options); await expect(radios).toHaveCount(3);
  for (const [option, label] of source.options.entries()) {
    await expect(radios.nth(option)).toHaveAccessibleName(label); await expect(radios.nth(option)).toHaveAttribute('name', `${chapter}-${source.id}`);
    await radios.nth(option).check(); await expect(radios.nth(option)).toBeChecked();
    await expect(group.getByRole('status')).toHaveText(`${option === source.answer ? 'Correct. ' : 'Try again. '}${source.explanation}`);
  }
  await radios.nth(source.answer).check(); await expect(group.getByRole('status')).toHaveText(`Correct. ${source.explanation}`);
}
export async function unavailable(lab: Locator, reason: string) {
  const chapter = await lab.getAttribute('data-lesson');
  await expect(lab.locator(`#${chapter}-error`)).toHaveAttribute('role', 'alert'); await expect(lab.getByRole('alert')).toContainText(reason);
  for (const field of await lab.locator('textarea, .lab-controls input, .lab-controls select').all()) {
    await expect(field).toHaveAttribute('aria-invalid', 'true'); await expect(field).toHaveAttribute('aria-describedby', new RegExp(`${chapter}-error$`));
  }
  await expect(lab.locator('.numeric-summary, .trace, .trace-start, .tensor-inspector, .exercises, .cache-view')).toHaveCount(0);
  await expect(picker(lab)).toHaveCount(0); await expect(lab.locator('.sr-only[role="status"]')).toHaveCount(0);
}
export async function rawSources(page: Page, chapter: 48 | 49) {
  const files = [`p12/iv${chapter}.py`, 'p12/cache_reference.py', 'p11/inference_reference.py', 'p11/choice_reference.py', 'p10/tiny_reference.py', 'p09/iv39.py', 'p09/bpe_reference.py', 'p09/token_reference.py', 'p07/component_reference.py', 'p07/ffn_reference.py', 'p06/head_reference.py'];
  const panels = page.locator('details.python-source'); await expect(panels).toHaveCount(11);
  for (const [i, file] of files.entries()) {
    const source = readFileSync(new URL(`../../../code/python/${file}`, import.meta.url), 'utf8'), panel = panels.nth(i); await open(panel);
    expect(await panel.locator('pre code').textContent()).toBe(source); await expect(panel.locator('pre')).toHaveAttribute('tabindex', '0');
    expect(source).not.toContain('P12_ORDERED_INVENTORY_PENDING');
  }
  // Future acceptance: final canonical binding and final C prose must replace the staging paragraph.
  await expect(page.locator('main')).not.toContainText('P12_ORDERED_INVENTORY_PENDING');
  await expect(page.locator('main')).not.toContainText('While ordered serialization is pending');
}
export async function controls(lab: Locator, initial: TextState, specs: NumericControl[]) {
  const chapter = await lab.getAttribute('data-lesson');
  const numericKeys = ['merges', 'e00', 'e01', 'e10', 'e11', 'e20', 'e21', 'e30', 'e31', 'e40', 'e41', 'u00', 'u01', 'u02', 'u03', 'u04', 'u10', 'u11', 'u12', 'u13', 'u14', 'b0', 'b1', 'b2', 'b3', 'b4'];
  expect(Object.keys(initial)).toEqual(['text', ...numericKeys, ...(chapter === 'IV-49' ? ['nextID'] : [])]);
  expect(Object.keys(initial)).toHaveLength(chapter === 'IV-48' ? 27 : 28); expect(specs.map(spec => spec.key)).toEqual(Object.keys(initial).filter(key => key !== 'text'));
  await expect(lab.locator('textarea[name], input[type="number"][name], select[name]')).toHaveCount(Object.keys(initial).length);
  await expect(control(lab, 'text')).toHaveAccessibleName('Input text (exact Unicode; at most 6 UTF-8 bytes)');
  await expect(control(lab, 'text')).not.toHaveAttribute('maxlength', /.+/);
  for (const group of await lab.locator('.control-group').all()) await open(group);
  for (const spec of specs) {
    const field = control(lab, spec.key); await expect(field).toHaveAccessibleName(spec.label); await expect(field).toHaveAttribute('id', `${chapter}-${spec.key}`); await expect(field).toHaveAttribute('aria-invalid', 'false');
    if (spec.choices) await expect(field.locator('option')).toHaveText(spec.choices.map(option => option.label));
    else for (const [attribute, value] of [['min', spec.min], ['max', spec.max], ['step', spec.step ?? 'any']] as const) await expect(field).toHaveAttribute(attribute, String(value));
  }
  expect(await state(lab)).toEqual(initial);
}
export async function invalidInputs(lab: Locator, initial: TextState, specs: NumericControl[]) {
  for (const spec of specs.filter(spec => !spec.choices)) {
    for (const raw of ['', String(spec.min - 1), String(spec.max + 1)]) {
      await edit(lab, { [spec.key]: raw });
      await unavailable(lab, `${spec.label}: enter a finite number from ${spec.min} to ${spec.max}.`);
      await expect(control(lab, spec.key)).toHaveValue(raw);
      await edit(lab, { text: '' }); await unavailable(lab, spec.label); // Numeric draft failure precedes empty text.
      await reset(lab, initial);
    }
  }
  const cap = Object.hasOwn(initial, 'nextID') ? 2 : 3;
  for (const sample of [
    { text: '', reason: 'An empty prompt has no observed first token' }, { text: 'a'.repeat(cap + 1), reason: `actual BPE prompt exceeds ${cap} tokens` },
    { text: 'aaaaaaa', reason: 'outer 6 UTF-16-unit guard' }, { text: '🦊🦊', reason: 'actual UTF-8 prompt exceeds 6 bytes' },
    ...['A', ' ab', 'ab ', 'a\nb', '\ufeffab', 'e\u0301', 'ééé'].map(text => ({ text, reason: 'raw a/b letters only' })),
  ]) {
    await edit(lab, { text: sample.text }); await unavailable(lab, sample.reason); await expect(control(lab, 'text')).toHaveValue(sample.text); await reset(lab, initial);
  }
  for (const [text, reason] of [['\ud800', 'Unpaired high surrogate'], ['\udc00', 'Unpaired low surrogate'], ['aaaaaa\ud800', 'outer 6 UTF-16-unit guard']] as const) {
    await control(lab, 'text').evaluate((field, units) => { (field as HTMLTextAreaElement).value = String.fromCharCode(...units); field.dispatchEvent(new Event('input', { bubbles: true })); }, Array.from(text, char => char.charCodeAt(0)));
    await unavailable(lab, reason);
    expect(await control(lab, 'text').evaluate(field => Array.from((field as HTMLTextAreaElement).value, char => char.charCodeAt(0)))).toEqual(Array.from(text, char => char.charCodeAt(0)));
    await reset(lab, initial);
  }
}
export async function gradeInvalidation(lab: Locator, initial: TextState, source: Exercise) {
  await grade(lab, source, 0); await picker(lab).selectOption('1'); await clearedGrades(lab);
  await grade(lab, source, 0); await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await clearedGrades(lab);
  await grade(lab, source, 0); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await clearedGrades(lab);
  await grade(lab, source, 0); await edit(lab, { e00: .25 }); await clearedGrades(lab); await expect(picker(lab)).toHaveValue('0');
  await reset(lab, initial); await grade(lab, source, 0); await reset(lab, initial);
}
export async function nativeTables(lab: Locator) {
  const root = view(lab);
  for (const details of await root.locator('details').all()) await open(details);
  for (const region of await root.locator('.table-scroll').all()) {
    const label = await region.getAttribute('aria-label'); expect(label?.length).toBeGreaterThan(0);
    await expect(region).toHaveAttribute('role', 'region'); await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region.locator('caption')).toHaveText(`${label} — stored values without display rounding`);
    await expect(region.locator('thead th:not([scope="col"]), tbody th:not([scope="row"])')).toHaveCount(0);
    await expect(region.locator('thead th')).not.toHaveCount(0);
    await region.focus(); await expect(region).toBeFocused();
  }
  const chapter = await lab.getAttribute('data-lesson');
  for (const selector of await root.locator('select').all()) { await selector.focus(); await expect(selector).toBeFocused(); await expect(selector).toHaveAttribute('id', new RegExp(`^${chapter}-(prefix|path|query|key|class)$`)); }
}
