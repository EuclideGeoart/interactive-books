import { expect, type Locator } from '@playwright/test';
import { control, exact, frame, records, shape, tensorText, tensorValues, trace } from './support';
export const valueView = (lab: Locator) => lab.getByRole('region', { name: /IV-\d+ actual weighted value operands/ });
export const valueTable = (lab: Locator, suffix: string) => valueView(lab).getByRole('region', { name: new RegExp(` ${suffix}$`) }).getByRole('table');
export const contributions = (lab: Locator, b = 0, i = 0, f = 0) => valueTable(lab, `batch ${b} query ${i} feature ${f} weighted contributions`);

export async function outputSelection(lab: Locator, b: number, i: number, f: number) {
  await valueView(lab).getByRole('combobox', { name: 'Output batch to inspect', exact: true }).selectOption(String(b));
  await valueView(lab).getByRole('combobox', { name: 'Output query to inspect', exact: true }).selectOption(String(i));
  await valueView(lab).getByRole('combobox', { name: 'Output value feature to inspect', exact: true }).selectOption(String(f));
}
export async function weightedAlignment(lab: Locator, b = 0, i = 0, f = 0) {
  const o = await records(lab), B = o.B, T = o.T, Dv = o.Dv, id = `mix_${b}_${i}_${f}`;
  const V = await tensorValues(lab, 'V'), P = await tensorValues(lab, 'probabilities'), O = await tensorValues(lab, 'O'), allowed = await tensorText(lab, 'allowed');
  await shape(lab, 'O', `B=${B} × Query=${T} × Dv=${Dv}`, B * T * Dv);
  await expect(valueView(lab).locator('p[role="status"][aria-live="polite"]')).toContainText(`Output inspector: batch ${b}, query ${i}, value feature ${f}`);
  const matrix = valueTable(lab, `batch ${b} complete O matrix`);
  await expect(matrix.locator('tbody tr')).toHaveCount(T); await expect(matrix.locator('thead th')).toHaveCount(Dv + 1);
  await expect(matrix.locator('tr[aria-current="true"] th')).toHaveText(`Query ${i} (selected)`);
  for (let q = 0; q < T; q++) for (let feature = 0; feature < Dv; feature++) {
    const coordinate = `o${b}${q}${feature}`, value = O[(b * T + q) * Dv + feature];
    exact(o[coordinate], value); exact(o[`mix_${b}_${q}_${feature}_value`], value);
    await expect(matrix.locator(`[data-coordinate="${coordinate}"]`)).toHaveText(`${value}${q === i && feature === f ? ' (selected coordinate)' : ''}`);
  }
  const rows = contributions(lab, b, i, f).locator('tbody tr'); await expect(rows).toHaveCount(T);
  let running = 0;
  for (let j = 0; j < T; j++) {
    const at = (b * T + i) * T + j, p = P[at], v = V[(b * T + j) * Dv + f], permitted = allowed[at] === 'true';
    const product = p * v, before = running; running += product;
    exact(o[`${id}_product${j}`], product); exact(o[`${id}_running${j}`], running);
    if (!permitted) expect(p === 0 && product === 0).toBe(true);
    await expect(rows.nth(j).locator('th, td')).toHaveText([String(j), permitted ? 'Allowed' : 'Forbidden', `${p}${permitted && p === 0 ? ' (allowed probability rounded to zero)' : ''}`, String(v), String(product), j === 0 ? '0 (start)' : String(before), String(running)]);
  }
  exact(O[(b * T + i) * Dv + f], running);
  await expect(valueView(lab).locator(`output[data-output="o${b}${i}${f}"]`)).toHaveText(String(running));
}
export async function weightedTrace(lab: Locator, b = 0, i = 0, f = 0) {
  const o = await records(lab), T = o.T, Dv = o.Dv;
  await trace(lab, `O[${b},${i},${f}]: weighted value coordinate`);
  const P = await tensorValues(lab, 'probabilities'), V = await tensorValues(lab, 'V');
  const expected: Record<string, number> = { b, i, f };
  for (let j = 0; j < T; j++) { expected[`p${j}`] = P[(b * T + i) * T + j]; expected[`v${j}`] = V[(b * T + j) * Dv + f]; }
  expect(await frame(lab, 'Inputs')).toEqual(expected);
  const prefix = `mix_${b}_${i}_${f}_`;
  const outputs = Object.fromEntries(Object.entries(o).filter(([key]) => key.startsWith(prefix)).map(([key, value]) => [key.slice(prefix.length), value]));
  expect(Object.keys(outputs)).toEqual([...Array.from({ length: T }, (_, j) => `product${j}`), ...Array.from({ length: T }, (_, j) => `running${j}`), 'value']);
  expect(await frame(lab, 'Outputs')).toEqual(outputs);
}
export async function unavailable(lab: Locator, code = 'FULLY_MASKED_ROW') {
  await expect(lab.getByRole('alert')).toContainText(code);
  if (code === 'FULLY_MASKED_ROW') await expect(lab.getByRole('alert')).toContainText('Batch 0, query 0');
  await expect(valueView(lab)).toHaveCount(0); await expect(lab.locator('.tensor-inspector')).toHaveCount(0);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveCount(0);
  await expect(lab.locator('output[data-output]')).toHaveCount(0);
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true })).toHaveCount(0);
}
export async function resetB(lab: Locator, mode: number) {
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(control(lab, 'mode')).toHaveValue(String(mode));
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('status')).toHaveCount(0);
}
