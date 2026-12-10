import { expect, type Locator, type Page } from '@playwright/test';
import { inspector, records, frame, trace, tensorText, tensorValues, nativeEnd, allFiveExercises, clearedGrades, openLab, traceSpeech } from '../p05/support';
export { inspector, records, frame, trace, tensorText, tensorValues, nativeEnd, allFiveExercises, clearedGrades, openLab, traceSpeech };

// Browser consistency checks only; D and the owner retain numerical authority.
export const exact = (actual: number, expected: number) => expect(actual === expected).toBe(true); // String(-0) is '0'.
export const ROUND = 512 * Number.EPSILON;
export const close = (actual: number, expected: number, scale = Math.abs(expected)) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(ROUND * Math.max(1, scale));
export const view = (lab: Locator) => lab.getByRole('region', { name: /IV-\d+ actual multi-head computation/ });
export const table = (lab: Locator, label: string) => view(lab).getByRole('region', { name: new RegExp(`^IV-\\d+ ${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).getByRole('table');
export const control = (lab: Locator, key: string) => lab.locator(`.lab-controls > label > [name="${key}"]`);
export const questions = (lab: Locator) => lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group');

export async function edit(lab: Locator, patch: Record<string, number | string>) {
  for (const [key, value] of Object.entries(patch)) {
    const field = control(lab, key);
    const group = field.locator('xpath=ancestor::details[@class="control-group"]');
    if (await group.count() && await group.getAttribute('open') === null) await group.locator(':scope > summary').click();
    await expect(field).toBeVisible();
    if (await field.evaluate(element => element.tagName === 'SELECT')) await field.selectOption(String(value));
    else await field.fill(String(value));
  }
}
export async function state(lab: Locator): Promise<Record<string, number>> {
  return Object.fromEntries(await lab.locator('.lab-controls > label > [name]').evaluateAll(elements => elements.map(element => {
    const field = element as HTMLInputElement | HTMLSelectElement;
    return [field.name, Number(field.value)];
  })));
}
export async function selectView(lab: Locator, b = 0, h = 0, i = 0, f = 0, d?: number) {
  for (const [label, value] of [['Batch to inspect', b], ['Head to inspect', h], ['Token / query to inspect', i], ['Within-head value feature to inspect', f], ...(d === undefined ? [] : [['Final output coordinate to inspect', d]])] as [string, number][]) {
    await view(lab).getByRole('combobox', { name: label, exact: true }).selectOption(String(value));
  }
  await expect(view(lab).getByRole('status')).toContainText(`Showing batch ${b}, head ${h}, token/query ${i}, value feature ${f}`);
}
export async function sameNumbers(actual: Record<string, number>, expected: Record<string, number>) {
  expect(Object.keys(actual)).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) exact(actual[key], expected[key]);
}
export async function linked(lab: Locator, id: string, label: string, inputs: Record<string, number>, outputs: Record<string, number>, rows: Locator) {
  await trace(lab, label);
  await sameNumbers(await frame(lab, 'Inputs'), inputs);
  await sameNumbers(await frame(lab, 'Outputs'), outputs);
  // Match from the owning table: repeated row IDs are intentional for softmax/mix/output records.
  expect(await rows.count()).toBeGreaterThan(0);
  for (const row of await rows.all()) {
    await expect(row).toHaveAttribute('data-step', id);
    await expect(row).toHaveAttribute('aria-current', 'true');
  }
  await expect(traceSpeech(lab)).toContainText(label);
  for (const [key, value] of Object.entries(outputs)) await expect(traceSpeech(lab)).toContainText(`${key} ${value}`);
  await expect(view(lab)).toContainText(`Selected trace operation: ${id}.`);
}
export async function matrix(lab: Locator, label: string, values: (number | boolean)[], rows: number, columns: number, selected?: number) {
  const grid = table(lab, label);
  await expect(grid.locator('tbody tr')).toHaveCount(rows);
  await expect(grid.locator('thead th')).toHaveCount(columns + 1);
  await expect(grid.locator('tbody td')).toHaveText(values.map(String));
  await expect(grid.locator('tbody th')).toHaveText(Array.from({ length: rows }, (_, n) => String(n)));
  if (selected !== undefined) await expect(grid.locator('tbody tr[aria-current="true"] th')).toHaveText(String(selected));
}
export async function inventory(lab: Locator, stage: 27 | 28 | 29) {
  const details = await inspector(lab);
  const ids = ['X', 'WQ', 'WK', 'WV', 'QConcat', 'KConcat', 'VConcat', 'QSplit', 'QHeads', 'KSplit', 'KHeads', 'VSplit', 'VHeads',
    ...(stage >= 28 ? ['raw', 'scores', 'allowed', 'logits', 'probabilities', 'OHeads'] : []), ...(stage === 29 ? ['C', 'WO', 'Y'] : [])];
  await expect(details.locator('.tensor > h3')).toHaveText(ids);
  for (const id of ids) {
    const tensor = details.getByRole('heading', { name: id, exact: true }).locator('..');
    const text = await tensor.locator('tbody td').allTextContents();
    await expect(tensor.locator('tbody th')).toHaveText(text.map((_, n) => String(n)));
    expect(text.length).toBeGreaterThan(0);
    expect(text.every(value => id === 'allowed' ? ['true', 'false'].includes(value) : value.trim() !== '' && Number.isFinite(Number(value)))).toBe(true);
    await expect(tensor.locator(':scope > p')).toContainText(` · ${id === 'allowed' ? 'bool' : 'float64'} · display precision 8 · `);
  }
}
export async function projection(lab: Locator) {
  const o = await records(lab), s = await state(lab), { B, T, H, Dk, Dv } = o;
  const X = await tensorValues(lab, 'X');
  expect(X).toEqual(Array.from({ length: B * T * 2 }, (_, n) => s[`x${Math.floor(n / (T * 2))}${Math.floor(n / 2) % T}${n % 2}`]));
  for (const [role, F] of [['Q', Dk], ['K', Dk], ['V', Dv]] as const) {
    const W = await tensorValues(lab, `W${role}`), packed = await tensorValues(lab, `${role}Concat`), split = await tensorValues(lab, `${role}Split`), heads = await tensorValues(lab, `${role}Heads`);
    expect(split).toEqual(packed);
    expect(W).toEqual(Array.from({ length: 2 * H * F }, (_, n) => s[`w${role.toLowerCase()}${Math.floor(n / (H * F))}${Math.floor(n / F) % H}${n % F}`]));
    const tensor = (await inspector(lab)).getByRole('heading', { name: `${role}Split`, exact: true }).locator('..');
    await expect(tensor.locator(':scope > p')).toContainText(`B=${B} × T=${T} × H=${H} × ${role === 'V' ? 'Dv' : 'Dk'}=${F}`);
    const headTensor = (await inspector(lab)).getByRole('heading', { name: `${role}Heads`, exact: true }).locator('..');
    await expect(headTensor.locator(':scope > p')).toContainText(`B=${B} × H=${H} × T=${T} × ${role === 'V' ? 'Dv' : 'Dk'}=${F}`);
    exact(o[`reshape_${role}_elements`], B * T * H * F);
    for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) {
      await selectView(lab, b, h);
      await matrix(lab, `X: batch ${b}`, X.slice(b * T * 2, (b + 1) * T * 2), T, 2, 0);
      await matrix(lab, `W${role}: shared packed weights`, W, 2, H * F);
      await matrix(lab, `${role}Concat: batch ${b}`, packed.slice(b * T * H * F, (b + 1) * T * H * F), T, H * F, 0);
      await matrix(lab, `${role}Heads: batch ${b}, head ${h}`, heads.slice((b * H + h) * T * F, (b * H + h + 1) * T * F), T, F, 0);
      const products = table(lab, `${role} projection products, batch ${b}, head ${h}`).locator('tbody tr');
      const copies = table(lab, `${role} layout copies, batch ${b}, head ${h}`).locator('tbody tr');
      await expect(products).toHaveCount(T * F); await expect(copies).toHaveCount(T * F);
      for (let t = 0; t < T; t++) for (let f = 0; f < F; f++) {
        const c = h * F + f, source = (b * T + t) * H * F + c, dest = ((b * H + h) * T + t) * F + f;
        const x0 = X[(b * T + t) * 2], x1 = X[(b * T + t) * 2 + 1], w0 = W[c], w1 = W[H * F + c];
        const p0 = x0 * w0, p1 = x1 * w1, value = p0 + p1, pid = `project_${role}_${b}_${t}_${h}_${f}`, id = `permute_${role}_${b}_${h}_${t}_${f}`;
        exact(packed[source], value); exact(heads[dest], value); exact(o[`${role.toLowerCase()}${b}${h}${t}${f}`], value);
        exact(o[`${pid}_product0`], p0); exact(o[`${pid}_product1`], p1); exact(o[`${pid}_value`], value); exact(o[`${id}_value`], value);
        const product = products.nth(t * F + f), copy = copies.nth(t * F + f);
        await expect(product).toHaveAttribute('data-step', pid);
        await expect(product.locator('th,td')).toHaveText([pid, t, f, x0, w0, p0, x1, w1, p1, value].map(String));
        await expect(copy).toHaveAttribute('data-step', id);
        await expect(copy.locator('th,td')).toHaveText([id, `[${b},${t},${h},${f}] → [${b},${h},${t},${f}]`, c, source, dest, value, value].map(String));
        if (t === 0 && f === 0) await linked(lab, pid, `${role}[${b},${t},head ${h},feature ${f}]: both input contributions`, { b, t, h, f, x0, x1, w0, w1 }, { product0: p0, product1: p1, value }, product);
        if (t === T - 1 && f === F - 1) await linked(lab, id, `${role}: copy [${b},${t},${h},${f}] to [${b},${h},${t},${f}]`, { b, h, t, f, feature: c, sourceOffset: source, destinationOffset: dest, sourceValue: value }, { value }, copy);
      }
    }
  }
}
export async function attention(lab: Locator) {
  const o = await records(lab), s = await state(lab), { B, H, T, Dk, Dv } = o;
  const Q = await tensorValues(lab, 'QHeads'), K = await tensorValues(lab, 'KHeads'), V = await tensorValues(lab, 'VHeads');
  const raw = await tensorValues(lab, 'raw'), scores = await tensorValues(lab, 'scores'), logits = await tensorValues(lab, 'logits'), P = await tensorValues(lab, 'probabilities'), O = await tensorValues(lab, 'OHeads'), flags = await tensorText(lab, 'allowed');
  for (const id of ['raw', 'scores', 'allowed', 'logits', 'probabilities']) {
    const tensor = (await inspector(lab)).getByRole('heading', { name: id, exact: true }).locator('..');
    await expect(tensor.locator(':scope > p')).toContainText(`B=${B} × H=${H} × Query=${T} × Key=${T}`);
  }
  for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) {
    await selectView(lab, b, h, i);
    const at = ((b * H + h) * T + i) * T, id = `row_${b}_${h}_${i}`, divisor = Math.sqrt(Dk);
    const allowed = Array.from({ length: T }, (_, j) => (!(s.mode === 1 || s.mode === 3) || j <= i) && (!(s.mode === 2 || s.mode === 3) || s[`valid${j}`] === 1));
    expect(flags.slice(at, at + T)).toEqual(allowed.map(String));
    for (const [name, values] of [['raw', raw], ['scores', scores], ['OHeads', O]] as const) {
      const width = name === 'OHeads' ? Dv : T;
      await matrix(lab, `${name}: batch ${b}, head ${h}`, values.slice((b * H + h) * T * width, (b * H + h + 1) * T * width), T, width, i);
    }
    const scoreRows = table(lab, `score products, batch ${b}, head ${h}, query ${i}`).locator('tbody tr');
    const softRows = table(lab, `stable softmax, batch ${b}, head ${h}, query ${i}`).locator('tbody tr');
    await expect(scoreRows).toHaveCount(T); await expect(softRows).toHaveCount(T);
    const rowInputs: Record<string, number> = { b, h, i, mode: s.mode, shift: s.shift };
    const maximum = Math.max(...logits.slice(at, at + T).filter((_, j) => allowed[j]));
    exact(o[`${id}_max`], maximum);
    let denominator = 0, probabilitySum = 0;
    for (let j = 0; j < T; j++) {
      const q0 = Q[((b * H + h) * T + i) * Dk], k0 = K[((b * H + h) * T + j) * Dk], sid = `score_${b}_${h}_${i}_${j}`;
      const inputs: Record<string, number> = { b, h, i, j, Dk, divisor, q0, k0 }, outputs: Record<string, number> = { product0: q0 * k0 };
      const cells = [sid, j, q0, k0, q0 * k0];
      let dot = q0 * k0;
      if (Dk === 2) {
        inputs.q1 = Q[((b * H + h) * T + i) * Dk + 1]; inputs.k1 = K[((b * H + h) * T + j) * Dk + 1];
        outputs.product1 = inputs.q1 * inputs.k1; dot += outputs.product1;
        cells.push(inputs.q1, inputs.k1, outputs.product1);
      } else expect(o).not.toHaveProperty(`${sid}_product1`);
      outputs.raw = dot; outputs.score = dot / divisor;
      for (const [key, value] of Object.entries(outputs)) exact(o[`${sid}_${key}`], value);
      exact(raw[at + j], dot); exact(scores[at + j], dot / divisor); exact(o[`raw${b}${h}${i}${j}`], dot); exact(o[`score${b}${h}${i}${j}`], dot / divisor);
      await expect(scoreRows.nth(j)).toHaveAttribute('data-step', sid);
      await expect(scoreRows.nth(j).locator('th,td')).toHaveText([...cells, dot, divisor, dot / divisor].map(String));
      if (j === T - 1) await linked(lab, sid, `Batch ${b}, head ${h}: query ${i} against key ${j}`, inputs, outputs, scoreRows.nth(j));
      rowInputs[`score${j}`] = scores[at + j];
      const term = o[`${id}_term${j}`], shifted = o[`${id}_shifted${j}`], permit = allowed[j];
      exact(logits[at + j], scores[at + j] + s.shift);
      if (permit) {
        exact(shifted, logits[at + j] - maximum);
        const expectedTerm = Math.exp(shifted);
        if (expectedTerm === 0) exact(term, 0);
        else { expect(term).toBeGreaterThan(0); expect(Math.abs(term - expectedTerm)).toBeLessThanOrEqual(ROUND * expectedTerm); }
      } else { expect(o).not.toHaveProperty(`${id}_shifted${j}`); exact(term, 0); exact(P[at + j], 0); }
      denominator += term; probabilitySum += P[at + j];
      exact(o[`p${b}${h}${i}${j}`], P[at + j]); exact(P[at + j], term / o[`${id}_denominator`]); exact(o[`${id}_p${j}`], P[at + j]);
      await expect(softRows.nth(j).locator('th,td')).toHaveText([String(j), String(permit), String(scores[at + j]), String(logits[at + j]), permit ? String(shifted) : 'Forbidden: no subtraction', permit ? `exp(${shifted})=${term}` : 'Forbidden: 0, no exponential', `${term} / ${o[`${id}_denominator`]} = ${P[at + j]}`]);
    }
    exact(o[`${id}_denominator`], denominator); expect(denominator).toBeGreaterThanOrEqual(1); close(probabilitySum, 1);
    for (let j = 0; j < T; j++) rowInputs[`allowed${j}`] = Number(allowed[j]);
    const rowOutputs: Record<string, number> = { max: maximum, denominator };
    for (let j = 0; j < T; j++) if (allowed[j]) rowOutputs[`shifted${j}`] = o[`${id}_shifted${j}`];
    for (let j = 0; j < T; j++) rowOutputs[`term${j}`] = o[`${id}_term${j}`];
    for (let j = 0; j < T; j++) rowOutputs[`p${j}`] = P[at + j];
    await linked(lab, id, `Batch ${b}, head ${h}, query ${i}: key-axis stable softmax`, rowInputs, rowOutputs, softRows);
    const heat = table(lab, `probability heatmap, batch ${b}, head ${h}`);
    await expect(heat.locator('tbody tr')).toHaveCount(T); await expect(heat.locator('thead th')).toHaveCount(T + 1);
    await expect(heat.locator('tr[aria-current="true"] th')).toHaveText(`Query ${i}`);
    for (let j = 0; j < T; j++) {
      const p = P[at + j], permit = allowed[j], cell = heat.locator('tbody tr').nth(i).locator('td').nth(j);
      expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(1);
      await expect(cell).toHaveAttribute('data-allowed', String(permit)); await expect(cell).toHaveAttribute('data-probability', String(p));
      await expect(cell).toHaveText(permit ? `Allowed: p=${p}${p === 0 ? ' (underflow)' : ''}` : 'Forbidden: p=0');
      const tint = await cell.evaluate(element => (element as HTMLElement).style.backgroundColor);
      if (permit) {
        expect(tint).toContain('color-mix('); expect(tint).toContain('var(--teal)');
        const percent = tint.match(/([\d.e+-]+)%/i); expect(percent).not.toBeNull();
        // CSSOM serialization allowance only; never a probability tolerance.
        expect(Math.abs(Number(percent![1]) - 20 * p)).toBeLessThanOrEqual(.0001);
      } else expect(tint).toBe('var(--soft)');
    }
    for (let f = 0; f < Dv; f++) {
      await selectView(lab, b, h, i, f);
      const mid = `head_mix_${b}_${h}_${i}_${f}`, inputs: Record<string, number> = { b, h, i, f }, products: Record<string, number> = {}, sums: Record<string, number> = {};
      const mixRows = table(lab, `${mid}: real weighted products and running sums`).locator('tbody tr');
      await expect(mixRows).toHaveCount(T);
      let running = 0;
      for (let j = 0; j < T; j++) {
        const p = P[at + j], v = V[((b * H + h) * T + j) * Dv + f], product = p * v; running += product;
        inputs[`p${j}`] = p; inputs[`v${j}`] = v; products[`product${j}`] = product; sums[`running${j}`] = running;
        exact(o[`${mid}_product${j}`], product); exact(o[`${mid}_running${j}`], running);
        await expect(mixRows.nth(j).locator('th,td')).toHaveText([j, p, v, product, running].map(String));
      }
      exact(O[((b * H + h) * T + i) * Dv + f], running); exact(o[`oh${b}${h}${i}${f}`], running); exact(o[`${mid}_value`], running);
      await linked(lab, mid, `OHeads[${b},${h},${i},${f}]: this head’s weighted values`, inputs, { ...products, ...sums, value: running }, mixRows);
    }
  }
}
export async function joined(lab: Locator) {
  const o = await records(lab), s = await state(lab), { B, H, T, Dv } = o;
  const O = await tensorValues(lab, 'OHeads'), C = await tensorValues(lab, 'C'), WO = await tensorValues(lab, 'WO'), Y = await tensorValues(lab, 'Y');
  expect(WO).toEqual(Array.from({ length: H * Dv * 2 }, (_, n) => s[`wo${Math.floor(n / (Dv * 2))}${Math.floor(n / 2) % Dv}${n % 2}`]));
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
    await selectView(lab, b, 0, t);
    const copies = table(lab, `concatenation, batch ${b}, token ${t}`).locator('tbody tr');
    await expect(copies).toHaveCount(H * Dv);
    for (let h = 0; h < H; h++) for (let f = 0; f < Dv; f++) {
      const c = h * Dv + f, source = ((b * H + h) * T + t) * Dv + f, dest = (b * T + t) * H * Dv + c, value = O[source], id = `concat_${b}_${t}_${h}_${f}`;
      exact(C[dest], value); exact(o[`c${b}${t}${c}`], value); exact(o[`${id}_value`], value);
      await expect(copies.nth(c).locator('th,td')).toHaveText([id, h, f, c, source, dest, value, value].map(String));
      await linked(lab, id, `Join head ${h}, feature ${f} into C[${b},${t},${c}]`, { b, t, h, f, concatFeature: c, sourceOffset: source, destinationOffset: dest, sourceValue: value }, { value }, copies.nth(c));
    }
    await matrix(lab, `C: batch ${b}`, C.slice(b * T * H * Dv, (b + 1) * T * H * Dv), T, H * Dv, t);
    await matrix(lab, 'WO: shared output weights', WO, H * Dv, 2);
    await matrix(lab, `Y: batch ${b}`, Y.slice(b * T * 2, (b + 1) * T * 2), T, 2, t);
    for (let d = 0; d < 2; d++) {
      await selectView(lab, b, 0, t, 0, d);
      const id = `output_${b}_${t}_${d}`, inputs: Record<string, number> = { b, t, d }, products: Record<string, number> = {}, sums: Record<string, number> = {};
      const rows = table(lab, `${id}: all output products and running sums`).locator('tbody tr');
      await expect(rows).toHaveCount(H * Dv);
      let running = 0;
      for (let c = 0; c < H * Dv; c++) {
        const value = C[(b * T + t) * H * Dv + c], weight = WO[c * 2 + d], product = value * weight; running += product;
        inputs[`c${c}`] = value; inputs[`w${c}`] = weight; products[`product${c}`] = product; sums[`running${c}`] = running;
        exact(o[`${id}_product${c}`], product); exact(o[`${id}_running${c}`], running);
        await expect(rows.nth(c).locator('th,td')).toHaveText([String(c), `${Math.floor(c / Dv)} / ${c % Dv}`, ...[value, weight, product, running].map(String)]);
      }
      exact(Y[(b * T + t) * 2 + d], running); exact(o[`y${b}${t}${d}`], running); exact(o[`${id}_value`], running);
      await linked(lab, id, `Y[${b},${t},${d}]: explicit output projection`, inputs, { ...products, ...sums, value: running }, rows);
    }
  }
}
export async function unavailable(lab: Locator, code = 'FULLY_MASKED_ROW') {
  await expect(lab.getByRole('alert')).toContainText(code);
  if (code === 'FULLY_MASKED_ROW') await expect(lab.getByRole('alert')).toContainText('Batch 0, head 0, query 0 has no allowed keys; the entire result is unavailable.');
  await expect(view(lab)).toHaveCount(0); await expect(lab.locator('.tensor-inspector')).toHaveCount(0);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveCount(0); await expect(lab.locator('output[data-output]')).toHaveCount(0);
  await expect(lab.getByRole('region', { name: 'Five graded exercises', exact: true })).toHaveCount(0);
  await expect(traceSpeech(lab)).toHaveCount(0);
}
export async function reset(lab: Locator, defaults: Record<string, number>) {
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  expect(await state(lab)).toEqual(defaults);
  await expect(lab.getByRole('alert')).toHaveCount(0); await clearedGrades(lab);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
}
export async function editLifecycle(lab: Locator, count: number, firstAnswer: number) {
  const defaults = await state(lab); expect(Object.keys(defaults)).toHaveLength(count);
  for (const [key, old] of Object.entries(defaults)) {
    await reset(lab, defaults);
    await lab.getByRole('button', { name: 'Next step', exact: true }).click();
    await questions(lab).first().getByRole('radio').nth(firstAnswer).check();
    await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
    const next = key === 'B' || key === 'Dk' || key === 'Dv' ? 2 : key === 'T' ? 2 : key === 'H' ? 1 : key === 'mode' ? 0 : key.startsWith('valid') ? 0 : old === 0 ? 1 : 0;
    await edit(lab, { [key]: next });
    await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0'); await clearedGrades(lab);
    exact((await frame(lab, 'Inputs'))[key], next);
    await expect(traceSpeech(lab)).toContainText('Validate every scalar slot');
  }
  await reset(lab, defaults);
}
export async function mobileTables(page: Page, lab: Locator) {
  await inspector(lab);
  const wrappers = lab.locator('.table-scroll');
  const labels = await wrappers.evaluateAll(elements => elements.map(element => element.getAttribute('aria-label')));
  expect(new Set(labels).size).toBe(labels.length);
  for (const wrapper of await wrappers.all()) {
    await expect(wrapper).toHaveAttribute('role', 'region'); await expect(wrapper).toHaveAttribute('tabindex', '0');
    expect((await wrapper.getAttribute('aria-label'))!.trim()).not.toBe(''); await expect(wrapper.getByRole('table')).toHaveCount(1);
  }
  for (const [width, height] of [[390, 844], [820, 1180], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const wrapper of await wrappers.all()) {
      const box = await wrapper.boundingBox(); expect(box).not.toBeNull(); expect(box!.width).toBeGreaterThan(0); expect(box!.width).toBeLessThanOrEqual(width);
      await wrapper.focus(); await expect(wrapper).toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width === 390) {
      const wide = table(lab, 'Q projection products, batch 0, head 0').locator('..');
      expect(await wide.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
      await wide.evaluate(element => { element.scrollLeft = 0; }); await wide.focus(); await wide.press('ArrowRight');
      await expect.poll(() => wide.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }
  }
}
export async function singleHeadReference(page: Page, slug: string, id: 'IV-28' | 'IV-29') {
  const old = await openLab(page, 'IV-25', 'self-attention-complete-numerical-trace'); await old.getByText('Open the full calculation', { exact: true }).click();
  const expected: Record<string, string[]> = {};
  for (const name of ['X', 'Q', 'K', 'V', 'raw', 'scores', 'allowed', 'logits', 'probabilities', 'O']) expected[name] = await tensorText(old, name);
  const lab = await openLab(page, id, slug); await edit(lab, { H: 1, Dk: 2, Dv: 2 });
  for (const [before, after] of [['X', 'X'], ['Q', 'QHeads'], ['K', 'KHeads'], ['V', 'VHeads'], ['raw', 'raw'], ['scores', 'scores'], ['allowed', 'allowed'], ['logits', 'logits'], ['probabilities', 'probabilities'], ['O', 'OHeads']]) expect(await tensorText(lab, after)).toEqual(expected[before]);
  if (id === 'IV-29') {
    expect(await tensorText(lab, 'Y')).not.toEqual(expected.O);
    await edit(lab, { wo000: 1, wo001: 0, wo010: 0, wo011: 1 });
    expect(await tensorText(lab, 'Y')).toEqual(expected.O);
    await joined(lab);
  }
  return lab;
}
