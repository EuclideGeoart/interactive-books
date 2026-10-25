import { expect, type Locator, type Page } from '@playwright/test';
import { exact, frame, inspector, nativeEnd, records, shape, tensorText, tensorValues, traceSpeech } from '../p05/support';
import { control, edit, questions, reset, state } from '../p06/support';
export { allFiveExercises, clearedGrades, openLab } from '../p05/support';
export { control, edit, exact, frame, inspector, nativeEnd, questions, records, reset, state, tensorText, tensorValues, traceSpeech };

// Consistency checks and literal hand anchors only; D owns independent numerical assurance.
export const defaults34 = {
  permutation: 4, signal: 0,
  x000: 1, x001: 0, x010: 0, x011: 1, x020: 1, x021: 1,
  wq00: 1, wq01: 0, wq10: 0, wq11: 1,
  wk00: 1, wk01: 0, wk10: 0, wk11: 1,
  wv00: 1, wv01: 0, wv10: 0, wv11: 1,
};
export const defaults35 = {
  kind: 1, base: 10000, p0: 0, p1: 1, p2: 2,
  x00: 1, x01: 0, x02: 0, x03: 0,
  x10: 0, x11: 1, x12: 0, x13: 0,
  x20: 0, x21: 0, x22: 1, x23: 0,
  l00: 0, l01: 0, l02: 0, l03: 0,
  l10: 1, l11: 0, l12: 0, l13: 0,
  l20: 0, l21: 1, l22: 0, l23: 0,
  l30: 0, l31: 0, l32: 1, l33: 0,
};
export const defaults36 = { D: 4, base: 10000, m: 1, n: 3, q0: 1, q1: 2, q2: 0, q3: 1, k0: 3, k1: -1, k2: 2, k3: 0 };
export const permutations = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
export const view = (lab: Locator) => lab.getByRole('region', { name: /^IV-\d+ saved positional computation$/ });
export const grid = (lab: Locator, label: string) => view(lab).getByRole('region', { name: `IV-${label}`, exact: true }).getByRole('table');
export const table = (lab: Locator, chapter: number, label: string) => grid(lab, `${chapter} ${label}`);
export const coordinates = (rows: number, columns: number) => Array.from({ length: rows }, (_, t) => Array.from({ length: columns }, (_, d) => [t, d] as const)).flat();
export const labels = async (lab: Locator) => (await lab.getByLabel('Calculation step', { exact: true }).getByRole('option').allTextContents()).map(text => text.slice(text.indexOf('. ') + 2));

export async function disclosures(lab: Locator) {
  for (const summary of await view(lab).locator('details > summary').all()) {
    if (await summary.locator('..').getAttribute('open') === null) {
      await summary.focus(); await summary.press('Enter');
      await expect(summary.locator('..')).toHaveAttribute('open', '');
    }
  }
}
export type TensorSpec = [id: string, axes: string, count: number, dtype?: string];
export async function inventory(lab: Locator, specs: TensorSpec[]) {
  const details = await inspector(lab);
  await expect(details.locator('.tensor > h3')).toHaveText(specs.map(([id]) => id));
  for (const [id, axes, count, dtype = 'float64'] of specs) {
    await shape(lab, id, axes, count, dtype);
    const values = await tensorText(lab, id);
    expect(values.every(value => dtype === 'bool' ? ['true', 'false'].includes(value) : value.trim() !== '' && Number.isFinite(Number(value)))).toBe(true);
    const tensor = details.getByRole('heading', { name: id, exact: true }).locator('..');
    await expect(tensor.locator(':scope > p')).toContainText(' · display precision 8 · ');
    expect((await tensor.locator(':scope > p').textContent())!.split(' · ').at(-1)!.trim()).not.toBe('');
    await expect(tensor.locator('tbody th')).toHaveText(values.map((_, index) => String(index)));
    const matrix = view(lab).locator(`[data-tensor="${id}"]`);
    await expect(matrix).toHaveCount(1);
    await expect(matrix.locator('tbody td')).toHaveText(values);
    await expect(matrix.locator('caption')).toContainText(`${id}; saved values shown without display rounding`);
  }
}

type Saved = { inputs: Record<string, number>; outputs: Record<string, number> };
export type OperationTable = [label: string, ids: string[]];
// Read the rendered saved tables, then compare every record with trace, speech and flattened aliases.
export async function savedTables(lab: Locator, chapter: number, groups: OperationTable[], order: string[]) {
  await disclosures(lab);
  const saved: Record<string, Saved> = {}, rows: Record<string, Locator> = {};
  for (const [label, ids] of groups) {
    const sheet = table(lab, chapter, label);
    await expect(sheet.locator('tbody th')).toHaveText(ids);
    const headers = await sheet.locator('thead th').allTextContents();
    expect(headers[0]).toBe('Saved operation');
    const inputKeys = headers.filter(key => key.startsWith('Input ')).map(key => key.slice(6));
    const outputKeys = headers.filter(key => key.startsWith('Result ')).map(key => key.slice(7));
    expect(headers).toEqual(['Saved operation', ...inputKeys.map(key => `Input ${key}`), ...outputKeys.map(key => `Result ${key}`)]);
    for (const [index, id] of ids.entries()) {
      expect(saved).not.toHaveProperty(id);
      const row = sheet.locator('tbody tr').nth(index), cells = await row.locator('td').allTextContents();
      await expect(row).toHaveAttribute('data-step', id);
      expect(cells).toHaveLength(inputKeys.length + outputKeys.length);
      const numeric = (keys: string[], values: string[]) => Object.fromEntries(keys.flatMap((key, at) => {
        if (values[at] === 'Not used') return [];
        expect(values[at].trim()).not.toBe(''); expect(Number.isFinite(Number(values[at]))).toBe(true);
        return [[key, Number(values[at])]];
      }));
      saved[id] = { inputs: numeric(inputKeys, cells.slice(0, inputKeys.length)), outputs: numeric(outputKeys, cells.slice(inputKeys.length)) };
      rows[id] = row;
    }
    expect(inputKeys).toEqual([...new Set(ids.flatMap(id => Object.keys(saved[id].inputs)))]);
    expect(outputKeys).toEqual([...new Set(ids.flatMap(id => Object.keys(saved[id].outputs)))]);
  }
  expect(new Set(order).size).toBe(order.length);
  expect(Object.keys(saved).sort()).toEqual([...order].sort());
  const stepLabels = await labels(lab), all = await records(lab), picker = lab.getByLabel('Calculation step', { exact: true });
  expect(stepLabels).toHaveLength(order.length);
  for (const [index, id] of order.entries()) {
    await picker.selectOption(String(index));
    expect(await frame(lab, 'Inputs')).toEqual(saved[id].inputs);
    expect(await frame(lab, 'Outputs')).toEqual(saved[id].outputs);
    await expect(rows[id]).toHaveAttribute('aria-current', 'true');
    await expect(view(lab)).toContainText(`The selected trace operation is ${id};`);
    await expect(traceSpeech(lab)).toContainText(stepLabels[index]);
    for (const [key, value] of Object.entries(saved[id].outputs)) {
      expect(all[`${id}_${key}`]).toBe(value);
      await expect(traceSpeech(lab)).toContainText(`${key} ${value}`);
    }
  }
  await expect(lab.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
  return saved;
}
export async function summary(lab: Locator, keys: string[]) {
  const o = await records(lab);
  expect(Object.keys(o).slice(0, keys.length)).toEqual(keys);
  await expect(lab.locator('output[data-output]')).toHaveCount(4);
  for (const key of keys.slice(0, 4)) await expect(lab.locator(`output[data-output="${key}"]`)).toHaveText(String(o[key]));
}
export async function unavailable(lab: Locator, reason: string) {
  await expect(lab.getByRole('alert')).toContainText(reason);
  await expect(view(lab)).toHaveCount(0);
  await expect(lab.locator('.trace, .tensor-inspector, .trace-start, output[data-output]')).toHaveCount(0);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveCount(0);
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true })).toHaveCount(0);
  await expect(traceSpeech(lab)).toHaveCount(0);
}

export async function controlsLifecycle(lab: Locator, chapter: 34 | 35 | 36, defaults: Record<string, number>, groupNames: string[], firstAnswer: number) {
  expect(await state(lab)).toEqual(defaults);
  expect(Object.keys(await state(lab))).toEqual(Object.keys(defaults));
  await expect(lab.locator('details.control-group > summary')).toHaveText(groupNames);
  for (const group of await lab.locator('details.control-group').all()) {
    expect(await group.getAttribute('open')).toBeNull();
    const toggle = group.locator(':scope > summary');
    await toggle.focus(); await toggle.press('Enter'); await expect(group).toHaveAttribute('open', '');
    await toggle.press('Space'); expect(await group.getAttribute('open')).toBeNull();
  }
  for (const [key, old] of Object.entries(defaults)) {
    await reset(lab, defaults);
    await lab.getByRole('button', { name: 'Next step', exact: true }).click();
    await questions(lab).first().getByRole('radio').nth(firstAnswer).check();
    await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
    const next = key === 'base' ? 1 : key === 'D' ? 2 : old === 0 ? 1 : 0;
    await edit(lab, { [key]: next });
    await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
    await expect(questions(lab).getByRole('status')).toHaveCount(0);
    expect(await frame(lab, 'Inputs')).toEqual({ ...defaults, [key]: next });
    const field = control(lab, key), select = await field.evaluate(element => element.tagName === 'SELECT');
    await expect(field).toHaveAccessibleName(/\S/);
    const min = key === 'base' ? 1 : key === 'D' ? 2 : select ? 0 : chapter === 34 ? -2 : -4;
    const max = key === 'base' ? 10000 : key === 'D' ? 4 : key === 'permutation' ? 5 : ['kind', 'signal'].includes(key) ? 1 : select ? 8 : chapter === 34 ? 2 : 4;
    if (select) expect(await field.locator('option').evaluateAll(elements => elements.map(element => Number((element as HTMLOptionElement).value)))).toEqual(Array.from({ length: max - min + 1 }, (_, n) => min + n));
    else {
      await expect(field).toHaveAttribute('type', 'number');
      await expect(field).toHaveAttribute('min', String(min)); await expect(field).toHaveAttribute('max', String(max)); await expect(field).toHaveAttribute('step', 'any');
    }
    for (const endpoint of [min, max]) {
      await edit(lab, { [key]: endpoint });
      await expect(lab.getByRole('alert')).toHaveCount(0);
      expect(await frame(lab, 'Inputs')).toEqual({ ...defaults, [key]: endpoint });
    }
    for (const invalid of select ? [String(min - 1), String(max + 1), '0.5'] : [String(min - 1), String(max + 1), '']) {
      if (select) {
        // Inject a raw invalid option only; exercise the real native change handler, never model internals.
        await field.evaluate((element, value) => (element as HTMLSelectElement).add(new Option('Invalid test choice', value)), invalid);
        await field.selectOption(invalid);
      } else await edit(lab, { [key]: invalid });
      await expect(field).toHaveAttribute('aria-invalid', 'true');
      await expect(field).toHaveAttribute('aria-describedby', `IV-${chapter}-error`);
      await unavailable(lab, select ? 'choose ' : 'enter a finite number');
      await edit(lab, { [key]: next });
      if (select) await field.locator('option').filter({ hasText: 'Invalid test choice' }).evaluateAll(elements => elements.forEach(element => element.remove()));
      await expect(field).toHaveAttribute('aria-invalid', 'false');
      await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
      expect(await frame(lab, 'Inputs')).toEqual({ ...defaults, [key]: next });
    }
  }
  await reset(lab, defaults);
}
export async function keyboardViews(lab: Locator, selectors: [string, string][]) {
  const before = await records(lab), raw = await state(lab), prompt = await questions(lab).nth(2).locator('legend').textContent();
  for (const [label, last] of selectors) await nativeEnd(view(lab).getByRole('combobox', { name: label, exact: true }), last);
  expect(await records(lab)).toEqual(before); expect(await state(lab)).toEqual(raw);
  await expect(questions(lab).nth(2).locator('legend')).toHaveText(prompt!);
  const picker = lab.getByLabel('Calculation step', { exact: true });
  await nativeEnd(picker, String((await labels(lab)).length - 1));
  await expect(lab.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
  await picker.press('Home'); await picker.press('Enter'); await expect(picker).toHaveValue('0');
  await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
}
export async function tables(page: Page, lab: Locator, wide: Locator) {
  await disclosures(lab); await inspector(lab);
  const wrappers = lab.locator('.table-scroll'), names = await wrappers.evaluateAll(elements => elements.map(element => element.getAttribute('aria-label')));
  expect(new Set(names).size).toBe(names.length);
  for (const wrapper of await wrappers.all()) {
    await expect(wrapper).toHaveAttribute('role', 'region'); await expect(wrapper).toHaveAttribute('tabindex', '0');
    expect((await wrapper.getAttribute('aria-label'))?.trim().length).toBeGreaterThan(0);
    await expect(wrapper.getByRole('table')).toHaveCount(1); await expect(wrapper).toBeVisible();
    await wrapper.focus(); await expect(wrapper).toBeFocused();
  }
  for (const [width, height] of [[390, 844], [820, 1180], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const wrapper of await wrappers.all()) {
      const box = await wrapper.boundingBox(); expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(0); expect(box!.width).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width === 390) {
      const scroll = wide.locator('..'); expect(await scroll.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
      await scroll.evaluate(element => { element.scrollLeft = 0; }); await scroll.focus(); await scroll.press('ArrowRight');
      await expect.poll(() => scroll.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }
  }
}
