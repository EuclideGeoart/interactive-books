import { test, expect, type Locator } from '@playwright/test';
import { allFiveExercises, attentionGrid, attentionView, blockGrid, blockView, clearedGrades, control, controlsLifecycle, edit, ffnGrid, ffnLabels, ffnSelection, ffnView, frame, inventory, matrix, nativeEnd, openBlock, openLab, operations, questions, records, reset, saved, savedFfn, state, tables, tensorText, tensorValues, traceLabels, unavailable } from './b_support';

const slug = 'a-complete-transformer-block';
const answers = [1, 2, 0, 2, 1];
const reasoning = [/first skip retains original X/, /no averaging or broadcasting/, /saved second residual reads skip=R1/, /WO acts after the actual per-head weighted values/, /Zero W2 kills every hidden-to-output product/];
const groups = ['Input token rows X', 'Query projection WQ', 'Key projection WK', 'Value projection WV', 'Output projection WO', 'FFN weights W1', 'FFN bias b1', 'FFN weights W2', 'FFN bias b2', 'LN1 feature scales and offsets', 'LN2 feature scales and offsets'];
test.setTimeout(300_000);

async function stageSelection(lab: Locator, b: number, t: number) {
  await blockView(lab).getByRole('combobox', { name: 'Block batch to inspect', exact: true }).selectOption(String(b));
  await blockView(lab).getByRole('combobox', { name: 'Block token to inspect', exact: true }).selectOption(String(t));
}
async function savedBlock(lab: Locator) {
  await openBlock(lab); await inventory(lab, true);
  const o = await records(lab), s = await state(lab), { B, T } = o, labels = await traceLabels(lab);
  const normLabels = (stage: string) => Array.from({ length: B }, (_, b) => Array.from({ length: T }, (_, t) => [
    `${stage}_${b}_${t}: feature-only mean and population variance`, `${stage}_${b}_${t}: affine feature 0`, `${stage}_${b}_${t}: affine feature 1`,
  ])).flat(2);
  const residualLabels = (id: string) => Array.from({ length: B }, (_, b) => Array.from({ length: T }, (_, t) => [0, 1].map(d => `${id}[${b},${t},${d}]: skip plus branch`))).flat(2);
  const attention = labels.filter(label => label.startsWith('Attention: '));
  expect(new Set(labels).size).toBe(labels.length);
  expect(attention[0]).toBe('Attention: Q[0,0,head 0,feature 0]: both input contributions');
  expect(attention.at(-1)).toBe(`Attention: Y[${B - 1},${T - 1},1]: explicit output projection`);
  expect(attention.some(label => label.includes('Validate every scalar slot'))).toBe(false);
  expect(labels).toEqual(['Validate the complete pre-norm block inputs', ...normLabels('n1'), ...attention, ...residualLabels('R1'), ...normLabels('n2'), ...ffnLabels(B, T), ...residualLabels('Y')]);
  expect(await tensorValues(lab, 'AttnX')).toEqual(await tensorValues(lab, 'N1'));
  const tensors: Record<string, number[]> = {};
  for (const id of ['X', 'N1', 'AttnY', 'R1', 'N2', 'F', 'Y']) tensors[id] = await tensorValues(lab, id);
  for (let b = 0; b < B; b++) {
    for (let t = 0; t < T; t++) {
      await stageSelection(lab, b, t);
      const flow = blockGrid(lab, `complete stage flow, batch ${b}, token ${t}`);
      await expect(flow.locator('thead th')).toHaveText(['Tensor', 'Meaning', 'Shape', 'Feature 0', 'Feature 1']);
      await expect(flow.locator('tbody th')).toHaveText(Object.keys(tensors));
      for (const [n, id] of Object.keys(tensors).entries()) {
        const cells = flow.locator('tbody tr').nth(n).locator('td');
        await expect(cells.nth(1)).toHaveText(`[${B},${T},2]`);
        await expect(cells.nth(2)).toHaveText(String(tensors[id][(b * T + t) * 2]));
        await expect(cells.nth(3)).toHaveText(String(tensors[id][(b * T + t) * 2 + 1]));
      }
      for (const [stage, id, input] of [['n1', 'N1', 'X'], ['n2', 'N2', 'R1']] as const) {
        const frames = await operations(lab, blockGrid(lab, `${id} statistics and feature affines, batch ${b}, token ${t}`), [
          [`${stage}_${b}_${t}_statistics`, `${stage}_${b}_${t}: feature-only mean and population variance`],
          ...[0, 1].map((d): [string, string] => [`${stage}_${b}_${t}_feature_${d}`, `${stage}_${b}_${t}: affine feature ${d}`]),
        ]);
        expect(frames[0].inputs).toEqual({ x0: tensors[input][(b * T + t) * 2], x1: tensors[input][(b * T + t) * 2 + 1], epsilon: s[`${stage}epsilon`] });
        for (const [field, suffix] of [['mean', 'Mean'], ['variance', 'Variance'], ['denominator', 'Denominator']]) expect(frames[0].outputs[field]).toBe((await tensorValues(lab, `${id}${suffix}`))[b * T + t]);
        const centered = await tensorValues(lab, `${id}Centered`), normalized = await tensorValues(lab, `${id}Normalized`);
        const scales = blockGrid(lab, `${id} shared feature scales and offsets`);
        await expect(scales.locator('thead th')).toHaveText(['Feature', 'Gamma', 'Beta']);
        await expect(scales.locator('tbody td')).toHaveText([s[`${stage}gamma0`], s[`${stage}beta0`], s[`${stage}gamma1`], s[`${stage}beta1`]].map(String));
        for (let d = 0; d < 2; d++) {
          const at = (b * T + t) * 2 + d;
          expect(frames[d + 1].inputs).toEqual({ d, source: centered[at], denominator: frames[0].outputs.denominator, gamma: s[`${stage}gamma${d}`], beta: s[`${stage}beta${d}`] });
          expect(frames[d + 1].outputs.normalized).toBe(normalized[at]);
          expect(frames[d + 1].outputs.value).toBe(tensors[id][at]);
          expect(o[`${stage}${b}${t}${d}`]).toBe(tensors[id][at]);
        }
        for (const [suffix, width] of [['Mean', 1], ['Variance', 1], ['Denominator', 1], ['Centered', 2], ['Normalized', 2], ['', 2]] as const)
          await matrix(lab, blockGrid(lab, `${id}${suffix}, batch ${b}`), `${id}${suffix}`, T, width, b * T * width, t);
      }
    }
    for (const [prefix, id, skip, branch, ordinal] of [['r1', 'R1', 'X', 'AttnY', 'first'], ['r2', 'Y', 'R1', 'F', 'second']] as const) {
      const entries: [string, string][] = Array.from({ length: T }, (_, t) => [0, 1].map((d): [string, string] => [`${prefix}_${b}_${t}_${d}`, `${id}[${b},${t},${d}]: skip plus branch`])).flat();
      const frames = await operations(lab, blockGrid(lab, `${ordinal} residual additions, batch ${b}`), entries);
      for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
        const at = (b * T + t) * 2 + d, record = frames[t * 2 + d];
        expect(record.inputs).toEqual({ b, t, d, skip: tensors[skip][at], branch: tensors[branch][at] });
        expect(record.outputs).toEqual({ value: record.inputs.skip + record.inputs.branch });
        expect(record.outputs.value).toBe(tensors[id][at]);
        expect(o[`${prefix === 'r1' ? 'r1' : 'y'}${b}${t}${d}`]).toBe(tensors[id][at]);
      }
    }
  }
  await savedFfn(lab, 33);
}

// Use full saved IDs/labels in the main trace and stripped IDs in the child tables.
async function savedAttention(lab: Locator, b = 0, h = 0, i = 2, f = 0, d = 0) {
  await openBlock(lab);
  const { T, H, Dk, Dv } = await records(lab), view = attentionView(lab);
  for (const [label, value] of [['Batch to inspect', b], ['Head to inspect', h], ['Token / query to inspect', i], ['Within-head value feature to inspect', f], ['Final output coordinate to inspect', d]] as const) await view.getByRole('combobox', { name: label, exact: true }).selectOption(String(value));
  async function linked(id: string, label: string, rows?: Locator) {
    const record = await saved(lab, `attn_${id}`, `Attention: ${label}`, rows, id);
    await expect(view).toContainText(`Selected trace operation: ${id}.`);
    return record;
  }
  await matrix(lab, attentionGrid(lab, `X: batch ${b}`), 'AttnX', T, 2, b * T * 2, i);
  for (const [role, width] of [['Q', Dk], ['K', Dk], ['V', Dv]] as const) {
    for (const [id, context, rows, columns, offset, selected] of [
      [`W${role}`, 'shared packed weights', 2, H * width, 0, undefined],
      [`${role}Concat`, `batch ${b}`, T, H * width, b * T * H * width, i],
      [`${role}Heads`, `batch ${b}, head ${h}`, T, width, (b * H + h) * T * width, i],
    ] as const) await matrix(lab, attentionGrid(lab, `${id}: ${context}`), `Attn${id}`, rows, columns, offset, selected);
    expect(await tensorValues(lab, `Attn${role}Split`)).toEqual(await tensorValues(lab, `Attn${role}Concat`));
    await linked(`reshape_${role}`, `${role}: reshape the packed feature axis`);
    const products = attentionGrid(lab, `${role} projection products, batch ${b}, head ${h}`);
    const copies = attentionGrid(lab, `${role} layout copies, batch ${b}, head ${h}`);
    await expect(products.locator('tbody tr')).toHaveCount(T * width);
    const X = await tensorValues(lab, 'N1'), W = await tensorValues(lab, `AttnW${role}`), heads = await tensorValues(lab, `Attn${role}Heads`);
    for (let t = 0; t < T; t++) for (let feature = 0; feature < width; feature++) {
      const id = `project_${role}_${b}_${t}_${h}_${feature}`, row = products.locator(`[data-step="${id}"]`);
      const record = await linked(id, `${role}[${b},${t},head ${h},feature ${feature}]: both input contributions`, row), a = record.inputs, z = record.outputs;
      expect(a).toEqual({ b, t, h, f: feature, x0: X[(b * T + t) * 2], x1: X[(b * T + t) * 2 + 1], w0: W[h * width + feature], w1: W[H * width + h * width + feature] });
      await expect(row.locator('th,td')).toHaveText([id, t, feature, a.x0, a.w0, z.product0, a.x1, a.w1, z.product1, z.value].map(String));
      const copyId = `permute_${role}_${b}_${h}_${t}_${feature}`, copyRow = copies.locator(`[data-step="${copyId}"]`);
      const copy = await linked(copyId, `${role}: copy [${b},${t},${h},${feature}] to [${b},${h},${t},${feature}]`, copyRow), c = copy.inputs;
      expect(copy.outputs.value).toBe(heads[((b * H + h) * T + t) * width + feature]);
      await expect(copyRow.locator('th,td')).toHaveText([copyId, `[${b},${t},${h},${feature}] → [${b},${h},${t},${feature}]`, ...[c.feature, c.sourceOffset, c.destinationOffset, c.sourceValue, copy.outputs.value].map(String)]);
    }
  }
  for (const id of ['raw', 'scores', 'OHeads']) await matrix(lab, attentionGrid(lab, `${id}: batch ${b}, head ${h}`), `Attn${id}`, T, id === 'OHeads' ? Dv : T, (b * H + h) * T * (id === 'OHeads' ? Dv : T), i);
  for (let j = 0; j < T; j++) {
    const id = `score_${b}_${h}_${i}_${j}`, row = attentionGrid(lab, `score products, batch ${b}, head ${h}, query ${i}`).locator(`[data-step="${id}"]`);
    const { inputs: a, outputs: z } = await linked(id, `Batch ${b}, head ${h}: query ${i} against key ${j}`, row);
    await expect(row.locator('th,td')).toHaveText([id, j, a.q0, a.k0, z.product0, ...(Dk === 2 ? [a.q1, a.k1, z.product1] : []), z.raw, a.divisor, z.score].map(String));
  }
  const rowId = `row_${b}_${h}_${i}`, soft = attentionGrid(lab, `stable softmax, batch ${b}, head ${h}, query ${i}`);
  const { inputs: a, outputs: z } = await linked(rowId, `Batch ${b}, head ${h}, query ${i}: key-axis stable softmax`, soft.locator('tbody tr'));
  const mask = await tensorText(lab, 'Attnallowed'), P = await tensorValues(lab, 'Attnprobabilities'), logits = await tensorValues(lab, 'Attnlogits');
  for (let head = 0; head < H; head++) {
    const heat = attentionGrid(lab, `probability heatmap, batch ${b}, head ${head}`);
    await expect(heat.locator('tbody tr')).toHaveCount(T);
    for (let q = 0; q < T; q++) for (let j = 0; j < T; j++) {
      const at = ((b * H + head) * T + q) * T + j, cell = heat.locator('tbody tr').nth(q).locator('td').nth(j), permit = mask[at] === 'true';
      await expect(cell).toHaveAttribute('data-allowed', String(permit)); await expect(cell).toHaveAttribute('data-probability', String(P[at]));
      await expect(cell).toHaveText(permit ? `Allowed: p=${P[at]}${P[at] === 0 ? ' (underflow)' : ''}` : 'Forbidden: p=0');
      if (!permit) expect(P[at]).toBe(0);
    }
  }
  for (let j = 0; j < T; j++) {
    const at = ((b * H + h) * T + i) * T + j, permit = mask[at] === 'true';
    expect(P[at]).toBe(z[`p${j}`]);
    if (!permit) expect(z).not.toHaveProperty(`shifted${j}`);
    await expect(soft.locator('tbody tr').nth(j).locator('th,td')).toHaveText([String(j), String(permit), String(a[`score${j}`]), String(logits[at]), permit ? String(z[`shifted${j}`]) : 'Forbidden: no subtraction', permit ? `exp(${z[`shifted${j}`]})=${z[`term${j}`]}` : 'Forbidden: 0, no exponential', `${z[`term${j}`]} / ${z.denominator} = ${z[`p${j}`]}`]);
  }
  const mixId = `head_mix_${b}_${h}_${i}_${f}`, mixes = attentionGrid(lab, `${mixId}: real weighted products and running sums`);
  const mix = await linked(mixId, `OHeads[${b},${h},${i},${f}]: this head’s weighted values`, mixes.locator('tbody tr'));
  for (let j = 0; j < T; j++) await expect(mixes.locator('tbody tr').nth(j).locator('th,td')).toHaveText([j, mix.inputs[`p${j}`], mix.inputs[`v${j}`], mix.outputs[`product${j}`], mix.outputs[`running${j}`]].map(String));
  const O = await tensorValues(lab, 'AttnOHeads'), C = await tensorValues(lab, 'AttnC'), WO = await tensorValues(lab, 'AttnWO');
  expect(mix.outputs.value).toBe(O[((b * H + h) * T + i) * Dv + f]);
  const joins = attentionGrid(lab, `concatenation, batch ${b}, token ${i}`);
  await expect(joins.locator('tbody tr')).toHaveCount(H * Dv);
  for (let head = 0; head < H; head++) for (let feature = 0; feature < Dv; feature++) {
    const c = head * Dv + feature, id = `concat_${b}_${i}_${head}_${feature}`, row = joins.locator(`[data-step="${id}"]`);
    const copy = await linked(id, `Join head ${head}, feature ${feature} into C[${b},${i},${c}]`, row), x = copy.inputs;
    expect(copy.outputs.value).toBe(C[(b * T + i) * H * Dv + c]);
    expect(copy.outputs.value).toBe(O[x.sourceOffset]);
    await expect(row.locator('th,td')).toHaveText([id, head, feature, c, x.sourceOffset, x.destinationOffset, x.sourceValue, copy.outputs.value].map(String));
  }
  await matrix(lab, attentionGrid(lab, `C: batch ${b}`), 'AttnC', T, H * Dv, b * T * H * Dv, i);
  await matrix(lab, attentionGrid(lab, 'WO: shared output weights'), 'AttnWO', H * Dv, 2);
  await matrix(lab, attentionGrid(lab, `Y: batch ${b}`), 'AttnY', T, 2, b * T * 2, i);
  const outputId = `output_${b}_${i}_${d}`, products = attentionGrid(lab, `${outputId}: all output products and running sums`);
  const output = await linked(outputId, `Y[${b},${i},${d}]: explicit output projection`, products.locator('tbody tr'));
  for (let c = 0; c < H * Dv; c++) {
    expect(output.inputs[`c${c}`]).toBe(C[(b * T + i) * H * Dv + c]); expect(output.inputs[`w${c}`]).toBe(WO[c * 2 + d]);
    await expect(products.locator('tbody tr').nth(c).locator('th,td')).toHaveText([String(c), `${Math.floor(c / Dv)} / ${c % Dv}`, ...[output.inputs[`c${c}`], output.inputs[`w${c}`], output.outputs[`product${c}`], output.outputs[`running${c}`]].map(String)]);
  }
  expect(output.outputs.value).toBe((await tensorValues(lab, 'AttnY'))[(b * T + i) * 2 + d]);
}

test('IV33 full pre-norm order, separate norms, both real residuals and saved child attention — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-33', slug);
  expect(await frame(lab, 'Inputs')).toEqual(await state(lab));
  expect(await frame(lab, 'Outputs')).toEqual({ B: 1, T: 3, D: 2, H: 2, Dk: 1, Dv: 1, M: 3, mode: 1, n1epsilon: 3, n2epsilon: 3 });
  expect(await traceLabels(lab)).toHaveLength(136);
  expect(await tensorValues(lab, 'N1')).toEqual([.5, -.5, 0, 0, -.5, .5]);
  expect((await tensorValues(lab, 'AttnY')).slice(0, 4)).toEqual([0, 1, 0, .5]);
  expect((await tensorValues(lab, 'R1')).slice(0, 4)).toEqual([3, 2, 2, 2.5]);
  const P = await tensorValues(lab, 'Attnprobabilities'), O = await tensorValues(lab, 'AttnOHeads');
  expect(P.slice(0, 9)).toEqual(P.slice(9));
  expect(O.slice(0, 3)).toEqual(O.slice(3).map(value => -value));
  // Hand-derived conditioned default anchors; no general sqrt/exp/normalization engine here.
  const u = 1 / Math.sqrt(13), Y = await tensorValues(lab, 'Y'), R1 = await tensorValues(lab, 'R1'), F = await tensorValues(lab, 'F');
  for (const [at, expected] of [[0, 3 + u], [1, 2 + u / 2], [2, 2], [3, 17 / 7]]) expect(Math.abs(Y[at] - expected)).toBeLessThanOrEqual(8192 * Number.EPSILON * Math.max(1, Math.abs(R1[at]) + Math.abs(F[at])));
  await savedBlock(lab); await savedAttention(lab); await savedAttention(lab, 0, 1, 2);
});

test('IV33 independent norm edits, unbounded derived N1, causal prefixes and batch isolation — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-33', slug), defaults = await state(lab);
  const upstream: Record<string, string[]> = {};
  for (const id of ['X', 'N1', 'AttnX', 'AttnQHeads', 'Attnprobabilities', 'AttnY', 'R1']) upstream[id] = await tensorText(lab, id);
  const oldN2 = await tensorValues(lab, 'N2');
  await edit(lab, { n2epsilon: 1, n2gamma0: .5, n2beta1: .25 });
  for (const id of Object.keys(upstream)) expect(await tensorText(lab, id)).toEqual(upstream[id]);
  expect(await tensorValues(lab, 'N2')).not.toEqual(oldN2);
  await reset(lab, defaults); await edit(lab, { n1gamma0: 4, n1beta0: 4 });
  await expect(lab.getByRole('alert')).toHaveCount(0);
  expect((await tensorValues(lab, 'N1')).slice(0, 2)).toEqual([6, -.5]);
  expect(await tensorValues(lab, 'AttnX')).toEqual(await tensorValues(lab, 'N1'));
  expect((await tensorValues(lab, 'AttnQHeads'))[0]).toBe(6);
  expect((await tensorValues(lab, 'AttnY')).slice(0, 2)).toEqual([5.5, 6.5]);
  expect((await tensorValues(lab, 'R1')).slice(0, 2)).toEqual([8.5, 7.5]);
  expect((await state(lab)).x000).toBe(3);
  await savedAttention(lab, 0, 0, 0);
  await reset(lab, defaults); await edit(lab, { B: 2 });
  const Y = await tensorValues(lab, 'Y'); await edit(lab, { x020: 4, x021: -3 });
  const future = await tensorValues(lab, 'Y');
  expect(future.slice(0, 4)).toEqual(Y.slice(0, 4)); expect(future.slice(6)).toEqual(Y.slice(6));
  expect(future.slice(4, 6)).not.toEqual(Y.slice(4, 6));
  await edit(lab, { x100: 4, x101: 3 });
  expect((await tensorValues(lab, 'Y')).slice(0, 6)).toEqual(future.slice(0, 6));
  expect((await tensorValues(lab, 'Y')).slice(6)).not.toEqual(future.slice(6));
});

test('IV33 WO and FFN identity counterexamples retain the correct residual skip and biases — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-33', slug), defaults = await state(lab), before: Record<string, string[]> = {};
  for (const id of ['N1', 'AttnQHeads', 'AttnKHeads', 'AttnVHeads', 'Attnprobabilities', 'AttnOHeads', 'AttnC']) before[id] = await tensorText(lab, id);
  const zeroWO = Object.fromEntries(Object.keys(defaults).filter(key => key.startsWith('wo')).map(key => [key, 0]));
  await edit(lab, zeroWO);
  for (const id of Object.keys(before)) expect(await tensorText(lab, id)).toEqual(before[id]);
  expect(await tensorValues(lab, 'AttnY')).toEqual(Array(6).fill(0));
  expect(await tensorValues(lab, 'R1')).toEqual(await tensorValues(lab, 'X'));
  expect((await tensorValues(lab, 'Y')).slice(0, 2)).toEqual([3.5, 1.25]);
  expect(await tensorValues(lab, 'Y')).not.toEqual(await tensorValues(lab, 'X'));
  await reset(lab, defaults);
  const zeroFFN = Object.fromEntries(Object.keys(defaults).filter(key => /^f2\d\d$|^fb2\d$/.test(key)).map(key => [key, 0]));
  await edit(lab, zeroFFN);
  expect(await tensorValues(lab, 'F')).toEqual(Array(6).fill(0));
  expect(await tensorValues(lab, 'Y')).toEqual(await tensorValues(lab, 'R1'));
  expect(await tensorValues(lab, 'Y')).not.toEqual(await tensorValues(lab, 'X'));
  await edit(lab, { fb20: .25 }); expect((await tensorValues(lab, 'F'))[0]).toBe(.25);
  expect(await tensorValues(lab, 'Y')).not.toEqual(await tensorValues(lab, 'R1'));
  await reset(lab, defaults);
  await edit(lab, { ...Object.fromEntries(Object.keys(defaults).filter(key => /^f1\d\d$/.test(key)).map(key => [key, 0])), fb10: 1 });
  expect(await tensorValues(lab, 'F')).toEqual([.5, 0, .5, 0, .5, 0]);
});

test('IV33 all mask modes preserve queries; fully masked failure hides the whole block even with WO zero — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-33', slug), defaults = await state(lab);
  for (const mode of [0, 1, 2, 3]) {
    await edit(lab, { mode, valid1: 0 });
    const expected = Array.from({ length: 2 }, () => Array.from({ length: 3 }, (_, i) => Array.from({ length: 3 }, (_, j) => (mode !== 1 && mode !== 3 || j <= i) && (mode !== 2 && mode !== 3 || j !== 1)))).flat(2);
    expect(await tensorText(lab, 'Attnallowed')).toEqual(expected.map(String));
    expect(await tensorValues(lab, 'Y')).toHaveLength(6);
    await savedAttention(lab, 0, 1, 2);
  }
  await allFiveExercises(lab, answers, reasoning);
  await edit(lab, { ...Object.fromEntries(Object.keys(defaults).filter(key => key.startsWith('wo')).map(key => [key, 0])), mode: 3, valid0: 0, valid1: 1 });
  await unavailable(lab, 'FULLY_MASKED_ROW');
  await expect(lab.getByRole('alert')).toContainText('Batch 0, head 0, query 0 has no allowed keys; the entire result is unavailable.');
  await edit(lab, { valid0: 1 });
  await clearedGrades(lab); await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  expect((await frame(lab, 'Inputs')).valid0).toBe(1);
  expect(await tensorValues(lab, 'R1')).toEqual(await tensorValues(lab, 'X'));
  await reset(lab, defaults); expect(await tensorValues(lab, 'Y')).not.toEqual(await tensorValues(lab, 'X'));
});

test('IV33 all five corrective answers, saved live residual numeric prefix, edits and reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-33', slug), defaults = await state(lab);
  await openBlock(lab); await allFiveExercises(lab, answers, reasoning);
  const prompt = await questions(lab).nth(2).locator('legend').textContent();
  await stageSelection(lab, 0, 2); await ffnSelection(lab, 33, 0, 1, 1);
  await attentionView(lab).getByRole('combobox', { name: 'Head to inspect', exact: true }).selectOption('1');
  await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await expect(questions(lab).nth(2).locator('legend')).toHaveText(prompt!);
  const old = (await records(lab)).r2_0_0_0_value;
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText(`${old}: the saved same-coordinate skip plus FFN branch`);
  await edit(lab, { fb20: .5 }); await clearedGrades(lab);
  const o = await records(lab); expect(o.r2_0_0_0_value).not.toBe(old);
  await expect(questions(lab).nth(2).locator('legend')).toContainText('saved r2_0_0_0');
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText(`${o.r2_0_0_0_value}: the saved same-coordinate skip plus FFN branch`);
  await allFiveExercises(lab, answers, reasoning);
  await expect(questions(lab).nth(2).getByRole('status')).toContainText(`branch=F[0,0,0]=${o.ffn_output_0_0_0_value}`);
  await expect(questions(lab).nth(2).getByRole('status')).toContainText(`actual sum ${o.r2_0_0_0_value}`);
  await reset(lab, defaults);
  await expect(questions(lab).nth(2).locator('label').nth(0)).toHaveText(`${old}: the saved same-coordinate skip plus FFN branch`);
});

test('IV33 all 81 raw controls validate and restart, including inactive raw input retention — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-33', slug);
  await controlsLifecycle(lab, true, groups);
  await edit(lab, { H: 1, T: 1, wq010: 5 });
  await lab.locator('details[data-control-group="Query projection WQ"] > summary').click();
  await expect(control(lab, 'wq010')).toBeHidden(); await unavailable(lab, 'enter a finite number from -4 to 4');
});

test('IV33 native view keys, independent selectors, maximum layout, B/T shapes and clamping — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-33', slug); await openBlock(lab);
  for (const key of ['B', 'Dk', 'Dv']) await nativeEnd(control(lab, key), '2');
  expect(await traceLabels(lab)).toHaveLength(364); await inventory(lab, true);
  const before = await records(lab), raw = await state(lab), prompt = await questions(lab).nth(2).locator('legend').textContent();
  for (const [scope, labels] of [
    [blockView(lab), [['Block batch to inspect', '1'], ['Block token to inspect', '2']]],
    [ffnView(lab, 33), [['FFN batch to inspect', '1'], ['FFN token to inspect', '2'], ['FFN output coordinate to inspect', '1']]],
    [attentionView(lab), [['Batch to inspect', '1'], ['Head to inspect', '1'], ['Token / query to inspect', '2'], ['Within-head value feature to inspect', '1'], ['Final output coordinate to inspect', '1']]],
  ] as [Locator, string[][]][]) for (const [label, value] of labels) await nativeEnd(scope.getByRole('combobox', { name: label, exact: true }), value);
  expect(await records(lab)).toEqual(before); expect(await state(lab)).toEqual(raw);
  await expect(questions(lab).nth(2).locator('legend')).toHaveText(prompt!);
  await savedAttention(lab, 1, 1, 2, 1, 1);
  await expect(ffnView(lab, 33).getByRole('combobox', { name: 'FFN batch to inspect', exact: true })).toHaveValue('1');
  await expect(blockView(lab).getByRole('combobox', { name: 'Block batch to inspect', exact: true })).toHaveValue('1');
  for (const B of [1, 2]) for (const T of [1, 2, 3]) { await edit(lab, { B, T }); await inventory(lab, true); }
  await stageSelection(lab, 1, 2); await ffnSelection(lab, 33, 1, 2, 1);
  await attentionView(lab).getByRole('combobox', { name: 'Batch to inspect', exact: true }).selectOption('1');
  await attentionView(lab).getByRole('combobox', { name: 'Token / query to inspect', exact: true }).selectOption('2');
  await edit(lab, { B: 1, T: 1, H: 1, Dk: 1, Dv: 1 });
  for (const [scope, labels] of [[blockView(lab), ['Block batch to inspect', 'Block token to inspect']], [ffnView(lab, 33), ['FFN batch to inspect', 'FFN token to inspect']], [attentionView(lab), ['Batch to inspect', 'Head to inspect', 'Token / query to inspect', 'Within-head value feature to inspect']]] as [Locator, string[]][]) for (const label of labels) await expect(scope.getByRole('combobox', { name: label, exact: true })).toHaveValue('0');
  await expect(ffnView(lab, 33).getByRole('combobox', { name: 'FFN output coordinate to inspect', exact: true })).toHaveValue('1');
  await expect(attentionView(lab).getByRole('combobox', { name: 'Final output coordinate to inspect', exact: true })).toHaveValue('1');
  expect(await records(lab)).not.toHaveProperty('y010'); expect(await records(lab)).not.toHaveProperty('attn_concat_0_0_1_0_value');
  await savedBlock(lab); await savedAttention(lab, 0, 0, 0, 0, 1);
});

test('IV33 expanded norm, child attention, FFN and tensor tables have unique labels, focus and scrolling — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-33', slug); await openBlock(lab);
  await tables(page, lab, blockGrid(lab, 'N1 statistics and feature affines, batch 0, token 0'));
  await expect(ffnGrid(lab, 33, 'output affines for batch 0, token 0')).toBeVisible();
});
