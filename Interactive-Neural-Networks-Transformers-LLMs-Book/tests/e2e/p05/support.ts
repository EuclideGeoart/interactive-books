import { expect, type Locator, type Page } from '@playwright/test';
import { inspector, tensorValues, tableRegions } from '../p04/support';
export { allFiveExercises, clearedGrades, inspector, number, openLab, output, selectStep, tensorValues, traceSpeech, uniqueOutputSelectors } from '../p04/support';

// Owner budgets, declared before execution; these browser checks own no oracle.
export const EPS_BUDGET = 128 * Number.EPSILON;
// DOM String(-0) is '0'; exact numeric equality deliberately identifies signed zeros.
export const exact = (actual: number, expected: number) => expect(actual === expected).toBe(true);
export const close = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(EPS_BUDGET * Math.max(1, Math.abs(expected)));
export const view = (lab: Locator) => lab.getByRole('region', { name: /IV-\d+ actual attention operands/ });
export const table = (lab: Locator, suffix: string) => view(lab).getByRole('region', { name: new RegExp(` ${suffix}$`) }).getByRole('table');
export const preset = (lab: Locator) => lab.getByRole('button', { name: 'Load nonsymmetric example: reset inputs and projection weights', exact: true });
export const control = (lab: Locator, key: string) => lab.locator(`.lab-controls > label > [name="${key}"]`);
export const matrix = (lab: Locator, id: string, b = 0) => table(lab, `${id} ${id.startsWith('W') ? 'shared weights' : `batch ${b}`} matrix`);

export async function records(lab: Locator): Promise<Record<string, number>> {
  const details = await inspector(lab);
  const entries = await details.locator(':scope > dl > div').evaluateAll(elements => elements.map(element => [element.querySelector('dt')!.textContent!, element.querySelector('dd')!.textContent!]));
  expect(entries.length).toBeGreaterThan(0);
  expect(entries.every(([key, value]) => key.trim().length > 0 && value.trim().length > 0)).toBe(true);
  const values = Object.fromEntries(entries.map(([key, value]) => [key, Number(value)]));
  expect(Object.values(values).every(Number.isFinite)).toBe(true);
  return values;
}
export async function frame(lab: Locator, side: 'Inputs' | 'Outputs') {
  const panel = lab.locator('.trace .operation-flow').getByRole('heading', { name: side, exact: true }).locator('..');
  const entries = await panel.locator('dl > div').evaluateAll(elements => elements.map(element => [element.querySelector('dt')!.textContent!, element.querySelector('dd')!.textContent!]));
  expect(entries.length).toBeGreaterThan(0);
  expect(entries.every(([key, value]) => key.trim().length > 0 && value.trim().length > 0)).toBe(true);
  const values = Object.fromEntries(entries.map(([key, value]) => [key, Number(value)]));
  expect(Object.values(values).every(Number.isFinite)).toBe(true); return values;
}
export async function tensorText(lab: Locator, id: string) {
  const details = await inspector(lab);
  return details.getByRole('heading', { name: id, exact: true }).locator('..').locator('tbody td').allTextContents();
}
export async function shape(lab: Locator, id: string, axes: string, count: number, dtype = 'float64') {
  const details = await inspector(lab), tensor = details.getByRole('heading', { name: id, exact: true }).locator('..');
  await expect(tensor.locator(':scope > p')).toContainText(`${axes} · ${dtype}`);
  await expect(tensor.locator('tbody tr')).toHaveCount(count);
}
export async function trace(lab: Locator, label: string) {
  const picker = lab.getByLabel('Calculation step', { exact: true });
  const labels = await picker.getByRole('option').allTextContents();
  const index = labels.findIndex(text => text.slice(text.indexOf('. ') + 2) === label);
  expect(index, `Trace step ${label}`).toBeGreaterThanOrEqual(0);
  await picker.selectOption(String(index));
}
export async function nativeEnd(select: Locator, expected: string) {
  await select.focus(); await select.press('End'); await select.press('Enter');
  await expect(select).toBeFocused(); await expect(select).toHaveValue(expected);
}
export async function projectionAlignment(lab: Locator, b: number) {
  const o = await records(lab), T = o.T, Dk = o.Dk, Dv = o.Dv;
  const X = await tensorValues(lab, 'X');
  for (const [id, width] of [['X', 2], ['Q', Dk], ['K', Dk], ['V', Dv]] as const) {
    const values = await tensorValues(lab, id);
    await shape(lab, id, `B=${o.B} × T=${T} × ${id === 'X' ? 'D' : id === 'V' ? 'Dv' : 'Dk'}=${width}`, o.B * T * width);
    await expect(matrix(lab, id, b).locator('tbody td')).toHaveText(values.slice(b * T * width, (b + 1) * T * width).map(String));
    await expect(matrix(lab, id, b).locator('tbody tr')).toHaveCount(T);
    await expect(matrix(lab, id, b).locator('thead th')).toHaveCount(width + 1);
  }
  const rows = table(lab, `batch ${b} projection operands and products`).locator('tbody tr');
  await expect(rows).toHaveCount(T * (Dk * 2 + Dv));
  let index = 0;
  for (const [role, width] of [['Q', Dk], ['K', Dk], ['V', Dv]] as const) {
    const weights = await tensorValues(lab, `W${role}`), projected = await tensorValues(lab, role);
    await shape(lab, `W${role}`, `D=2 × ${role === 'V' ? 'Dv' : 'Dk'}=${width}`, 2 * width);
    await expect(matrix(lab, `W${role}`).locator('tbody td')).toHaveText(weights.map(String));
    for (let t = 0; t < T; t++) for (let f = 0; f < width; f++) {
      const x0 = X[(b * T + t) * 2], x1 = X[(b * T + t) * 2 + 1], w0 = weights[f], w1 = weights[width + f];
      const id = `project_${role}_${b}_${t}_${f}`, value = projected[(b * T + t) * width + f];
      exact(o[`${id}_product0`], x0 * w0); exact(o[`${id}_product1`], x1 * w1);
      exact(value, x0 * w0 + x1 * w1); exact(o[`${id}_value`], value);
      exact(o[`${role.toLowerCase()}${b}${t}${f}`], value);
      await expect(rows.nth(index++).locator('th, td')).toHaveText([`${role},${b},${t},${f}`, x0, w0, x0 * w0, x1, w1, x1 * w1, value].map(String));
    }
  }
}
export async function scoreAlignment(lab: Locator, b: number, i: number) {
  const o = await records(lab), T = o.T, Dk = o.Dk;
  const Q = await tensorValues(lab, 'Q'), K = await tensorValues(lab, 'K');
  for (const id of ['raw', 'scores']) {
    await shape(lab, id, `B=${o.B} × Query=${T} × Key=${T}`, o.B * T * T);
    const values = await tensorValues(lab, id);
    await expect(matrix(lab, id, b).locator('tbody td')).toHaveText(values.slice(b * T * T, (b + 1) * T * T).map(String));
    const current = matrix(lab, id, b).locator('tbody tr[aria-current="true"]');
    await expect(current).toHaveCount(1); await expect(current.locator('th')).toHaveText(String(i));
  }
  const rows = table(lab, `batch ${b} query ${i} score operands`).locator('tbody tr');
  await expect(rows).toHaveCount(T);
  for (let j = 0; j < T; j++) {
    const q0 = Q[(b * T + i) * Dk], k0 = K[(b * T + j) * Dk], id = `score_${b}_${i}_${j}`;
    const operands = [q0, k0, q0 * k0];
    exact(o[`${id}_product0`], q0 * k0);
    let raw = q0 * k0;
    if (Dk === 2) {
      const q1 = Q[(b * T + i) * Dk + 1], k1 = K[(b * T + j) * Dk + 1];
      operands.push(q1, k1, q1 * k1); raw += q1 * k1;
      exact(o[`${id}_product1`], q1 * k1);
    } else expect(o).not.toHaveProperty(`${id}_product1`);
    exact(o[`raw${b}${i}${j}`], raw); exact(o[`${id}_raw`], raw);
    close(o[`score${b}${i}${j}`], raw / Math.sqrt(Dk));
    exact(o[`${id}_score`], o[`score${b}${i}${j}`]);
    await expect(rows.nth(j).locator('td')).toHaveText([...operands, raw, Math.sqrt(Dk), o[`score${b}${i}${j}`]].map(String));
  }
}
export async function probabilityAlignment(lab: Locator, mask: boolean[][], b = 0, i = 0) {
  const o = await records(lab), T = o.T;
  const allowed = await tensorText(lab, 'allowed'), p = await tensorValues(lab, 'probabilities');
  const logits = await tensorValues(lab, 'logits'), scores = await tensorValues(lab, 'scores');
  const heat = table(lab, `batch ${b} probability heatmap and allowed cells`);
  await shape(lab, 'allowed', `B=${o.B} × Query=${T} × Key=${T}`, o.B * T * T, 'bool');
  for (const id of ['logits', 'probabilities']) await shape(lab, id, `B=${o.B} × Query=${T} × Key=${T}`, o.B * T * T);
  expect(mask).toHaveLength(T);
  expect(allowed).toEqual(Array.from({ length: o.B }, () => mask.flat().map(String)).flat());
  await expect(heat.locator('tbody tr')).toHaveCount(T);
  await expect(heat.locator('thead th')).toHaveCount(T + 1);
  await expect(heat.locator('tr[aria-current="true"]')).toHaveCount(1);
  await expect(heat.locator('tr[aria-current="true"] th')).toHaveText(`Query ${i} (selected)`);
  for (let q = 0; q < T; q++) {
    let sum = 0;
    for (let j = 0; j < T; j++) {
      const at = (b * T + q) * T + j, permit = mask[q][j], value = p[at];
      const cell = heat.locator('tbody tr').nth(q).locator('td').nth(j);
      expect(Number.isFinite(value)).toBe(true); expect(value).toBeGreaterThanOrEqual(0); expect(value).toBeLessThanOrEqual(1);
      expect(o[`p${b}${q}${j}`]).toBe(value); expect(o[`row_${b}_${q}_p${j}`]).toBe(value);
      await expect(cell).toHaveAttribute('data-allowed', String(permit)); await expect(cell).toHaveAttribute('data-probability', String(value));
      await expect(cell).toHaveText(permit ? `Allowed: p=${value}${value === 0 ? ' (underflow)' : ''}` : 'Forbidden: p=0');
      const tint = await cell.evaluate(element => (element as HTMLElement).style.backgroundColor);
      if (permit) {
        expect(tint).toContain('color-mix('); expect(tint).toContain('var(--teal)');
        const percent = tint.match(/([\d.e+-]+)%/i); expect(percent).not.toBeNull();
        // CSSOM may serialize percentages with fewer digits than the binary64 data attribute.
        expect(Math.abs(Number(percent![1]) - value * 20)).toBeLessThanOrEqual(0.0001);
      } else { expect(value).toBe(0); expect(tint).toBe('var(--soft)'); }
      sum += value;
    }
    close(sum, 1);
  }
  const arithmetic = table(lab, `batch ${b} query ${i} stable softmax arithmetic`).locator('tbody tr');
  await expect(arithmetic).toHaveCount(T);
  const id = `row_${b}_${i}`, maximum = o[`${id}_max`], denominator = o[`${id}_denominator`];
  expect(maximum).toBe(Math.max(...logits.slice((b * T + i) * T, (b * T + i + 1) * T).filter((_, j) => mask[i][j])));
  expect(denominator).toBeGreaterThanOrEqual(1);
  const shift = Number(await control(lab, 'shift').inputValue());
  let terms = 0;
  for (let j = 0; j < T; j++) {
    const at = (b * T + i) * T + j, permit = mask[i][j], term = o[`${id}_term${j}`], shifted = o[`${id}_shifted${j}`];
    exact(logits[at], scores[at] + shift); exact(p[at], term / denominator); terms += term;
    if (permit) { exact(shifted, logits[at] - maximum); expect(shifted).toBeLessThanOrEqual(0); if (shifted === 0) expect(term).toBe(1); }
    else { expect(o).not.toHaveProperty(`${id}_shifted${j}`); expect(term).toBe(0); }
    await expect(arithmetic.nth(j).locator('td')).toHaveText([
      String(permit), String(scores[at]), `${scores[at]} + ${shift} = ${logits[at]}`,
      permit ? `${logits[at]} − ${maximum} = ${shifted}` : 'Forbidden: no subtraction',
      permit ? `exp(${shifted}) = ${term}` : 'Forbidden: term=0, no exponential', `${term} / ${denominator} = ${p[at]}`,
    ]);
  }
  expect(denominator).toBe(terms);
}
export async function responsiveTables(page: Page, lab: Locator) {
  await inspector(lab); await tableRegions(lab);
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const wrapper of await lab.locator('.table-scroll').all()) {
      const box = await wrapper.boundingBox(); expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(0); expect(box!.width).toBeLessThanOrEqual(width);
      await wrapper.focus(); await expect(wrapper).toBeFocused();
    }
    if (width === 390) {
      const wide = table(lab, 'projection operands and products').locator('..');
      expect(await wide.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
      await wide.evaluate(element => { element.scrollLeft = 0; });
      await wide.focus(); await wide.press('ArrowRight');
      await expect.poll(() => wide.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }
  }
}

export async function resetDefaults(lab: Locator, attention = false) {
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  const defaults = {
    B: 1, T: 3, Dk: 2, Dv: 2,
    x000: 1, x001: 0, x010: 0, x011: 1, x020: 1, x021: 1,
    x100: 1, x101: 1, x110: -1, x111: 0, x120: 0, x121: 2,
    wq00: 1, wq01: 0, wq10: 0, wq11: 1,
    wk00: 1, wk01: 0, wk10: 0, wk11: 1,
    wv00: 1, wv01: 0, wv10: 0, wv11: 1,
    ...(attention ? { mode: 1, valid0: 1, valid1: 1, valid2: 1, shift: 0 } : {}),
  };
  for (const [key, value] of Object.entries(defaults)) await expect(control(lab, key)).toHaveValue(String(value));
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('status')).toHaveCount(0);
  await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(view(lab).getByRole('button', { name: 'Load nonsymmetric example: reset inputs and projection weights', exact: true })).toBeVisible();
}
