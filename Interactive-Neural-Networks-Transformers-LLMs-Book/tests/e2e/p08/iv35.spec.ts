import { test, expect } from '@playwright/test';
import { allFiveExercises, clearedGrades, control, controlsLifecycle, coordinates, defaults35, edit, frame, inventory, keyboardViews, nativeEnd, openLab, questions, records, reset, savedTables, state, summary, table, tables, tensorValues, unavailable, view, type OperationTable, type TensorSpec } from './support';

const slug = 'learned-and-sinusoidal-position-embeddings';
const cells = coordinates(3, 4), pairCells = coordinates(3, 2);
const additions = cells.map(([t, d]) => `add_${t}_${d}`);
const sinusoidal = pairCells.map(([t, r]) => `sinusoid_${t}_${r}`);
const lookups = cells.map(([t, d]) => `lookup_${t}_${d}`);
const groups = (learned = false): OperationTable[] => [['setup', ['setup']], [learned ? 'learned position lookups' : 'sinusoidal position pairs', learned ? lookups : sinusoidal], ['coordinate additions', additions]];
const specs: TensorSpec[] = [['X', 'T=3 × D=4', 12], ['LearnedTable', 'Position=4 × D=4', 16], ['Positions', 'T=3', 3, 'int32'], ['PE', 'T=3 × D=4', 12], ['Y', 'T=3 × D=4', 12]];
test.setTimeout(300_000);

async function additive(lab: Parameters<typeof records>[0], learned = false) {
  const saved = await savedTables(lab, 35, groups(learned), ['setup', ...(learned ? lookups : sinusoidal), ...additions]);
  const o = await records(lab), s = await state(lab), X = await tensorValues(lab, 'X'), PE = await tensorValues(lab, 'PE'), Y = await tensorValues(lab, 'Y');
  expect(saved.setup.inputs).toEqual(s);
  expect(saved.setup.outputs).toEqual({ T: 3, D: 4, kind: learned ? 0 : 1, tableRows: 4, base: s.base });
  expect(X).toEqual(cells.map(([t, d]) => s[`x${t}${d}`]));
  expect(await tensorValues(lab, 'Positions')).toEqual([s.p0, s.p1, s.p2]);
  expect(await tensorValues(lab, 'LearnedTable')).toEqual(coordinates(4, 4).map(([p, d]) => s[`l${p}${d}`]));
  for (const [t, d] of cells) {
    const at = t * 4 + d, add = saved[`add_${t}_${d}`];
    expect(add.inputs).toEqual({ t, d, token: X[at], position: PE[at] });
    expect(add.outputs).toEqual({ value: Y[at] }); expect(Y[at]).toBe(X[at] + PE[at]);
    expect(o[`y${t}${d}`]).toBe(Y[at]); expect(o[`pe${t}${d}`]).toBe(PE[at]);
    if (learned) {
      const lookup = saved[`lookup_${t}_${d}`], position = s[`p${t}`], source = s[`l${position}${d}`];
      expect(lookup.inputs).toEqual({ t, d, position, offset: position * 4 + d, source });
      expect(lookup.outputs).toEqual({ value: source }); expect(PE[at]).toBe(source);
    }
  }
  if (!learned) for (const [t, pair] of pairCells) {
    const record = saved[`sinusoid_${t}_${pair}`];
    expect(record.inputs).toEqual({ t, pair, position: s[`p${t}`], base: s.base, exponent: pair === 0 ? 0 : -.5 });
    expect(Object.keys(record.outputs)).toEqual(['frequency', 'angle', 'sine', 'cosine']);
    expect(record.outputs.angle).toBe(record.inputs.position * record.outputs.frequency);
    expect(PE[t * 4 + pair * 2]).toBe(record.outputs.sine); expect(PE[t * 4 + pair * 2 + 1]).toBe(record.outputs.cosine);
  }
  return saved;
}

test('IV35 default six saved sinusoidal pairs and twelve additions agree with tensors, aliases and trace — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-35', slug);
  expect(await state(lab)).toEqual(defaults35); expect(await frame(lab, 'Inputs')).toEqual(defaults35);
  await summary(lab, [...cells.map(([t, d]) => `y${t}${d}`), 'T', 'D', 'kind', 'base', ...cells.map(([t, d]) => `pe${t}${d}`)]);
  await inventory(lab, specs);
  const saved = await additive(lab);
  expect(['setup', ...sinusoidal, ...additions]).toHaveLength(19);
  expect(saved.sinusoid_0_0.outputs).toEqual({ frequency: 1, angle: 0, sine: 0, cosine: 1 });
  expect(saved.sinusoid_0_1.outputs).toEqual({ frequency: .01, angle: 0, sine: 0, cosine: 1 });
  expect((await tensorValues(lab, 'PE')).slice(0, 4)).toEqual([0, 1, 0, 1]);
  expect((await tensorValues(lab, 'Y')).slice(0, 4)).toEqual([1, 1, 0, 1]);
  expect(saved.sinusoid_1_0.outputs.frequency).toBe(1); expect(saved.sinusoid_1_1.outputs.frequency).toBe(.01);
  expect(saved.sinusoid_2_0.outputs.angle).toBe(2); expect(saved.sinusoid_2_1.outputs.angle).toBe(.02);
  expect(await lab.getByLabel('Calculation step', { exact: true }).getByRole('option').count()).toBe(19);
});

test('IV35 learned mode gathers literal rows and shared-row edits change only matching features — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-35', slug);
  await edit(lab, { kind: 0 }); await inventory(lab, specs); await additive(lab, true);
  expect(await tensorValues(lab, 'Y')).toEqual([1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0]);
  expect(await lab.getByLabel('Calculation step', { exact: true }).getByRole('option').count()).toBe(25);
  await edit(lab, { p0: 1, p1: 2, p2: 1 });
  const before = await tensorValues(lab, 'Y'), tableBefore = await tensorValues(lab, 'LearnedTable');
  await edit(lab, { l10: 2.5 });
  const after = await tensorValues(lab, 'Y'), pe = await tensorValues(lab, 'PE');
  expect(pe.slice(0, 4)).toEqual(pe.slice(8, 12)); expect(after[0]).toBe(3.5); expect(after[8]).toBe(2.5);
  for (let at = 0; at < 12; at++) if (at !== 0 && at !== 8) expect(after[at]).toBe(before[at]);
  expect(await tensorValues(lab, 'LearnedTable')).toEqual(tableBefore.map((value, at) => at === 4 ? 2.5 : value));
  await additive(lab, true);
  await expect(view(lab)).toContainText('these edits perform no training');
});

test('IV35 inactive table/base remain validated and saved; learned p4 is unavailable with no fabricated rows — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-35', slug);
  const pe = await tensorValues(lab, 'PE'), y = await tensorValues(lab, 'Y'), before = await tensorValues(lab, 'LearnedTable');
  await edit(lab, { l33: 2 });
  expect(await tensorValues(lab, 'PE')).toEqual(pe); expect(await tensorValues(lab, 'Y')).toEqual(y);
  expect(await frame(lab, 'Inputs')).toEqual({ ...defaults35, l33: 2 });
  expect(await tensorValues(lab, 'LearnedTable')).toEqual(before.map((value, at) => at === 15 ? 2 : value));
  await edit(lab, { l33: 5 }); await unavailable(lab, 'enter a finite number from -4 to 4');
  await edit(lab, { l33: 2, p0: 4 }); await expect(lab.getByRole('alert')).toHaveCount(0);
  expect(await tensorValues(lab, 'Positions')).toEqual([4, 1, 2]);
  await edit(lab, { kind: 0 });
  await unavailable(lab, 'UNSUPPORTED_SIZE');
  await expect(lab.getByRole('alert')).toContainText('rows 0..3 only');
  await expect(lab.getByRole('alert')).toContainText('no clamping, wrapping or extrapolation');
  // Raw native choices are valid; semantic model errors need not set aria-invalid.
  await edit(lab, { p0: 3 }); await additive(lab, true);
  const learned = await tensorValues(lab, 'Y');
  await edit(lab, { base: 1 });
  expect((await frame(lab, 'Inputs')).base).toBe(1); expect(await tensorValues(lab, 'Y')).toEqual(learned);
  await edit(lab, { base: 0 }); await unavailable(lab, 'enter a finite number from 1 to 10000');
  await reset(lab, defaults35); expect(await frame(lab, 'Inputs')).toEqual(defaults35);
});

test('IV35 base1 repeats frequency pairs and sinusoidal positions0..8 remain defined without a generalization claim — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-35', slug);
  await edit(lab, { base: 1, p0: 0, p1: 8, p2: 8 });
  const saved = await additive(lab), pe = await tensorValues(lab, 'PE');
  for (const [t, pair] of pairCells) expect(saved[`sinusoid_${t}_${pair}`].outputs.frequency).toBe(1);
  for (let t = 0; t < 3; t++) expect(pe.slice(t * 4, t * 4 + 2)).toEqual(pe.slice(t * 4 + 2, t * 4 + 4));
  expect(pe.slice(4, 8)).toEqual(pe.slice(8, 12));
  for (let position = 0; position <= 8; position++) {
    await edit(lab, { p0: position });
    await expect(lab.getByRole('alert')).toHaveCount(0); expect((await tensorValues(lab, 'Positions'))[0]).toBe(position);
  }
  await expect(view(lab)).toContainText('does not prove that a trained model generalizes there');
  await expect(view(lab)).toContainText('not a universal uniqueness guarantee');
});

test('IV35 all 33 raw fields, including inactive learned entries, enforce bounds and recover — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-35', slug);
  await controlsLifecycle(lab, 35, defaults35, ['Token feature rows X', 'Learned position table (also validated in sinusoidal mode)'], 0);
});

test('IV35 native selectors, fixed-coordinate view, labelled disclosures and keyboard table scrolling — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-35', slug);
  for (const key of ['p0', 'p1', 'p2']) await nativeEnd(control(lab, key), '8');
  await nativeEnd(control(lab, 'kind'), '1');
  await keyboardViews(lab, [['Token / new slot to inspect', '2'], ['Feature coordinate to inspect', '3']]);
  await expect(view(lab).locator('output[data-position-value="addition"]')).toHaveText(String((await records(lab)).y23));
  await tables(page, lab, table(lab, 35, 'sinusoidal position pairs'));
  await edit(lab, { kind: 0, p0: 0, p1: 1, p2: 2 });
  await tables(page, lab, table(lab, 35, 'learned position lookups'));
});

test('IV35 all five actual corrective answers and live add_0_0 value-plus-mechanism choices follow both schemes — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-35', slug);
  const answers = [0, 2, 1, 0, 2], reasoning = [/Y\[t,d\]=X\[t,d\]\+PE\[t,d\]/, /1\/sqrt\(10000\)=1\/100/, /actual saved coordinates/, /Every token whose position index is 1/, /UNSUPPORTED_SIZE/];
  const ids = ['additive-position', 'sinusoidal-frequency', 'live-addition', 'shared-table-row', 'learned-boundary'];
  for (const [index, id] of ids.entries()) for (const radio of await questions(lab).nth(index).getByRole('radio').all()) await expect(radio).toHaveAttribute('name', `IV-35-${id}`);
  async function liveOptions() {
    const o = await records(lab), token = (await tensorValues(lab, 'X'))[0], position = (await tensorValues(lab, 'PE'))[0];
    const labels = [`${token}: keep only the token coordinate and discard PE`, `${o.add_0_0_value}: add saved token and PE coordinates`, `${position}: replace the token coordinate with PE`];
    await expect(questions(lab).nth(2).locator('legend')).toHaveText(`3. Using the current starting inputs, saved add_0_0 has token=${token} and position-vector coordinate=${position}. What value and operation produce Y[0,0]?`);
    await expect(questions(lab).nth(2).locator('label')).toHaveText(labels); expect(new Set(labels).size).toBe(3);
    expect(o.add_0_0_value).toBe(o.y00);
  }
  await liveOptions(); await allFiveExercises(lab, answers, reasoning);
  await nativeEnd(view(lab).getByRole('combobox', { name: 'Token / new slot to inspect', exact: true }), '2');
  await nativeEnd(view(lab).getByRole('combobox', { name: 'Feature coordinate to inspect', exact: true }), '3');
  await liveOptions(); await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await edit(lab, { kind: 0, p0: 1, l10: 2, x00: .5 }); await clearedGrades(lab); await liveOptions();
  expect((await records(lab)).y00).toBe(2.5); await allFiveExercises(lab, answers, reasoning);
  await edit(lab, { kind: 1, p0: 2 }); await clearedGrades(lab); await liveOptions(); await allFiveExercises(lab, answers, reasoning);
  await reset(lab, defaults35); await liveOptions();
});
