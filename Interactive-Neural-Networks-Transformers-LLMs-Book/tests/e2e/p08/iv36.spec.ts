import { test, expect } from '@playwright/test';
import { allFiveExercises, clearedGrades, control, controlsLifecycle, defaults36, edit, exact, frame, inventory, keyboardViews, nativeEnd, openLab, questions, records, reset, savedTables, state, summary, table, tables, tensorText, tensorValues, unavailable, view, type OperationTable, type TensorSpec } from './support';

const slug = 'rotary-position-embeddings-rotary-position';
const pairIds = (prefix: string, D: number) => Array.from({ length: D / 2 }, (_, pair) => `${prefix}_${pair}`);
const stages = [['query pair rotations', 'q_rotate'], ['key pair rotations', 'k_rotate'], ['relative key pair rotations', 'relative_rotate'], ['rotated dot products', 'dot'], ['relative dot products', 'relative_dot'], ['pair squared norms', 'norm']];
const groups = (D: number): OperationTable[] => [['setup', ['setup']], ...stages.map(([label, prefix]) => [label, pairIds(prefix, D)] as OperationTable), ['final scaling and identity/norm residuals', ['summary']]];
const order = (D: number) => ['setup', ...stages.flatMap(([, prefix]) => pairIds(prefix, D)), 'summary'];
const specs = (D: number): TensorSpec[] => [...['Q', 'K', 'RotatedQ', 'RotatedK', 'RelativeK'].map(id => [id, `Feature=${D}`, D] as TensorSpec), ['Frequencies', `Pair=${D / 2}`, D / 2], ['Angles', `Route=3 × Pair=${D / 2}`, 3 * D / 2]];
test.setTimeout(300_000);

async function rotary(lab: Parameters<typeof records>[0]) {
  const s = await state(lab), { D, base, m, n } = s, saved = await savedTables(lab, 36, groups(D), order(D));
  const o = await records(lab), Q = await tensorValues(lab, 'Q'), K = await tensorValues(lab, 'K');
  const qR = await tensorValues(lab, 'RotatedQ'), kR = await tensorValues(lab, 'RotatedK'), relative = await tensorValues(lab, 'RelativeK');
  const frequencies = await tensorValues(lab, 'Frequencies'), angles = await tensorValues(lab, 'Angles');
  expect(saved.setup.inputs).toEqual(s); expect(saved.setup.outputs).toEqual({ D, pairs: D / 2, base, m, n });
  expect(Q).toEqual(Array.from({ length: D }, (_, d) => s[`q${d}`])); expect(K).toEqual(Array.from({ length: D }, (_, d) => s[`k${d}`]));
  for (const [routeIndex, [route, position, input, result]] of ([['q', m, Q, qR], ['k', n, K, kR], ['relative', n - m, K, relative]] as const).entries()) {
    for (let pair = 0; pair < D / 2; pair++) {
      const record = saved[`${route}_rotate_${pair}`], x = input[2 * pair], y = input[2 * pair + 1], r = record.outputs;
      expect(record.inputs).toEqual({ pair, position, base, D, x, y, exponent: pair === 0 ? 0 : -.5 });
      expect(Object.keys(r)).toEqual(['frequency', 'angle', 'cosine', 'sine', 'product0', 'product1', 'product2', 'product3', 'value0', 'value1']);
      expect(r.frequency).toBe(frequencies[pair]); expect(r.angle).toBe(angles[routeIndex * D / 2 + pair]);
      exact(r.angle, position * r.frequency);
      // Check the saved scalar arithmetic; do not implement another trigonometric engine.
      exact(r.product0, x * r.cosine); exact(r.product1, y * r.sine);
      exact(r.product2, x * r.sine); exact(r.product3, y * r.cosine);
      exact(r.value0, r.product0 - r.product1); exact(r.value1, r.product2 + r.product3);
      expect(result.slice(2 * pair, 2 * pair + 2)).toEqual([r.value0, r.value1]);
    }
  }
  for (const [prefix, q, k, alias] of [['dot', qR, kR, 'dot'], ['relative_dot', Q, relative, 'relativeDot']] as const) {
    let previous = 0;
    for (let pair = 0; pair < D / 2; pair++) {
      const record = saved[`${prefix}_${pair}`], r = record.outputs;
      expect(record.inputs).toEqual({ pair, q0: q[2 * pair], q1: q[2 * pair + 1], k0: k[2 * pair], k1: k[2 * pair + 1], previous });
      expect(Object.keys(r)).toEqual(['product0', 'product1', 'pairDot', 'running']);
      exact(r.product0, record.inputs.q0 * record.inputs.k0); exact(r.product1, record.inputs.q1 * record.inputs.k1);
      exact(r.pairDot, r.product0 + r.product1); exact(r.running, previous + r.pairDot); previous = r.running;
    }
    exact(o[alias], previous);
  }
  const totals = { qBeforeSquared: 0, qAfterSquared: 0, kBeforeSquared: 0, kAfterSquared: 0 };
  for (let pair = 0; pair < D / 2; pair++) {
    const record = saved[`norm_${pair}`], i = record.inputs;
    expect(i).toEqual({ pair, q0: Q[2 * pair], q1: Q[2 * pair + 1], k0: K[2 * pair], k1: K[2 * pair + 1], qR0: qR[2 * pair], qR1: qR[2 * pair + 1], kR0: kR[2 * pair], kR1: kR[2 * pair + 1] });
    expect(record.outputs).toEqual({ qBeforeSquared: i.q0 * i.q0 + i.q1 * i.q1, qAfterSquared: i.qR0 * i.qR0 + i.qR1 * i.qR1, kBeforeSquared: i.k0 * i.k0 + i.k1 * i.k1, kAfterSquared: i.kR0 * i.kR0 + i.kR1 * i.kR1 });
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += record.outputs[key];
  }
  const last = saved.summary;
  expect(last.inputs).toEqual({ dot: o.dot, relativeDot: o.relativeDot, D, ...totals });
  expect(last.outputs).toEqual({ score: o.score, relativeScore: o.relativeScore, difference: o.dot - o.relativeDot, normQError: totals.qAfterSquared - totals.qBeforeSquared, normKError: totals.kAfterSquared - totals.kBeforeSquared });
  expect(o.difference).toBe(last.outputs.difference); expect(o.normQError).toBe(last.outputs.normQError); expect(o.normKError).toBe(last.outputs.normKError);
  const normRows = table(lab, 36, 'total squared norm evidence').locator('tbody tr');
  await expect(normRows.nth(0).locator('th,td')).toHaveText(['Q', totals.qBeforeSquared, totals.qAfterSquared, o.normQError].map(String));
  await expect(normRows.nth(1).locator('th,td')).toHaveText(['K', totals.kBeforeSquared, totals.kAfterSquared, o.normKError].map(String));
  return saved;
}

test('IV36 default fourteen saved operations expose both dot routes, all products and actual norm residuals — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-36', slug);
  expect(await state(lab)).toEqual(defaults36); expect(await frame(lab, 'Inputs')).toEqual(defaults36);
  await summary(lab, ['dot', 'relativeDot', 'score', 'difference', 'relativeScore', 'normQError', 'normKError', 'D', 'm', 'n', 'base']);
  await inventory(lab, specs(4)); expect(order(4)).toHaveLength(14);
  const saved = await rotary(lab), o = await records(lab);
  expect(await tensorValues(lab, 'Frequencies')).toEqual([1, .01]);
  expect(await tensorValues(lab, 'Angles')).toEqual([1, .01, 3, .03, 2, .02]);
  expect(saved.summary.inputs.qBeforeSquared).toBe(6); expect(saved.summary.inputs.kBeforeSquared).toBe(14);
  exact(o.score, o.dot / 2); exact(o.relativeScore, o.relativeDot / 2);
  await expect(table(lab, 36, 'Angles').locator('tbody th')).toHaveText(['Q at m', 'K at n', 'Relative K at n−m']);
  await expect(view(lab)).toContainText('leaves value vectors unrotated');
});

test('IV36 exact zero-angle hand anchor and equal-position relative route retain the original dot — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-36', slug);
  await edit(lab, { m: 0, n: 0 });
  const saved = await rotary(lab);
  expect(await tensorValues(lab, 'RotatedQ')).toEqual([1, 2, 0, 1]);
  expect(await tensorValues(lab, 'RotatedK')).toEqual([3, -1, 2, 0]);
  expect(await tensorValues(lab, 'RelativeK')).toEqual([3, -1, 2, 0]);
  expect(saved.dot_0.outputs).toEqual({ product0: 3, product1: -2, pairDot: 1, running: 1 });
  expect(saved.dot_1.outputs).toEqual({ product0: 0, product1: 0, pairDot: 0, running: 1 });
  expect(saved.summary.outputs).toEqual({ score: .5, relativeScore: .5, difference: 0, normQError: 0, normKError: 0 });
  await edit(lab, { m: 5, n: 5 });
  const o = await records(lab);
  expect(o.relativeDot).toBe(1); expect(o.relativeScore).toBe(.5);
  expect(await tensorValues(lab, 'RelativeK')).toEqual([3, -1, 2, 0]);
  // Only this fixed moderate-scale hand example uses a browser identity smoke bound.
  expect(Math.abs(o.dot - 1)).toBeLessThanOrEqual(1e-12);
});

test('IV36 both widths share pair0; inactive second pair validates without changing active tensors, and oddD recovers — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-36', slug);
  const wideQ = await tensorValues(lab, 'RotatedQ'), wideK = await tensorValues(lab, 'RotatedK'), wide = await records(lab);
  await edit(lab, { D: 2 }); await inventory(lab, specs(2));
  expect(order(2)).toHaveLength(8); await rotary(lab);
  expect(await tensorValues(lab, 'RotatedQ')).toEqual(wideQ.slice(0, 2));
  expect(await tensorValues(lab, 'RotatedK')).toEqual(wideK.slice(0, 2));
  expect(await tensorValues(lab, 'Frequencies')).toEqual([1]);
  expect((await records(lab)).score).not.toBe(wide.score);
  const tensors = Object.fromEntries(await Promise.all(specs(2).map(async ([id]) => [id, await tensorText(lab, id)])));
  for (const key of ['q2', 'q3', 'k2', 'k3']) {
    await edit(lab, { [key]: 4 });
    expect((await frame(lab, 'Inputs'))[key]).toBe(4);
    for (const [id, values] of Object.entries(tensors)) expect(await tensorText(lab, id)).toEqual(values);
    await edit(lab, { [key]: 5 }); await unavailable(lab, 'enter a finite number from -4 to 4');
    await edit(lab, { [key]: 4 }); await expect(lab.getByRole('alert')).toHaveCount(0);
  }
  await edit(lab, { D: 3 }); await unavailable(lab, 'SHAPE_MISMATCH');
  await expect(lab.getByRole('alert')).toContainText('D must be even (2 or 4)');
  // D=3 is a supported raw option whose semantic result is unavailable, not a raw-draft error.
  await edit(lab, { D: 4 }); await inventory(lab, specs(4)); await rotary(lab);
  await reset(lab, defaults36); expect(await frame(lab, 'Inputs')).toEqual(defaults36);
});

test('IV36 n-minus-m is signed, common shifts preserve the relative route, and base1 is valid — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-36', slug), original = await records(lab);
  const relative = await tensorValues(lab, 'RelativeK'), q = await tensorValues(lab, 'RotatedQ');
  await edit(lab, { m: 3, n: 5 });
  expect(await tensorValues(lab, 'RelativeK')).toEqual(relative);
  expect(await tensorValues(lab, 'RotatedQ')).not.toEqual(q);
  const shifted = await records(lab); expect(shifted.relativeDot).toBe(original.relativeDot);
  expect(Math.abs(shifted.dot - original.dot)).toBeLessThanOrEqual(1e-12);
  await edit(lab, { m: 3, n: 1 });
  const saved = await rotary(lab);
  expect(saved.relative_rotate_0.inputs.position).toBe(-2); expect(saved.relative_rotate_0.outputs.angle).toBe(-2);
  expect(saved.relative_rotate_1.outputs.angle).toBe(-.02);
  expect((await records(lab)).relativeDot).not.toBe(original.relativeDot);
  await edit(lab, { base: 1 });
  expect(await tensorValues(lab, 'Frequencies')).toEqual([1, 1]);
  expect(await tensorValues(lab, 'Angles')).toEqual([3, 3, 1, 1, -2, -2]);
  await rotary(lab);
  await expect(view(lab)).toContainText('Greater distance need not lower a score');
});

test('IV36 all twelve raw inputs enforce bounds and reset cursor/grades after recovery — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-36', slug);
  await controlsLifecycle(lab, 36, defaults36, ['Original query Q', 'Original key K'], 2);
});

test('IV36 native selectors clamp pair view on width reduction and every saved table supports keyboard scrolling — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-36', slug);
  await nativeEnd(control(lab, 'D'), '4'); await nativeEnd(control(lab, 'm'), '8'); await nativeEnd(control(lab, 'n'), '8');
  await keyboardViews(lab, [['Adjacent pair to inspect', '1']]);
  await edit(lab, { D: 2 }); await expect(view(lab).getByRole('combobox', { name: 'Adjacent pair to inspect', exact: true })).toHaveValue('0');
  await expect(view(lab).locator(':scope > p[role="status"][aria-live="polite"]')).toContainText('Inspecting pair 0.');
  await tables(page, lab, table(lab, 36, 'query pair rotations'));
  await edit(lab, { D: 4 }); await tables(page, lab, table(lab, 36, 'query pair rotations'));
});

test('IV36 all five actual corrective answers and fixed q_rotate_0 live options include the saved operation — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-36', slug);
  const answers = [2, 0, 1, 2, 0], reasoning = [/leaving V unrotated/, /R_m\^T R_n=R_\(n−m\)/, /subtracts the saved products/, /common shift cancels/, /frequency=base\^0=1/];
  const ids = ['rotary-pairs', 'relative-sign', 'live-rotation', 'common-position-shift', 'width-counterexample'];
  for (const [index, id] of ids.entries()) for (const radio of await questions(lab).nth(index).getByRole('radio').all()) await expect(radio).toHaveAttribute('name', `IV-36-${id}`);
  async function liveOptions() {
    const o = await records(lab), p0 = o.q_rotate_0_product0, p1 = o.q_rotate_0_product1, value = o.q_rotate_0_value0;
    const labels = [`${p0}: use x×cos(angle) alone and omit the cross term`, `${value}: subtract saved product1 from product0`, `${p1}: use y×sin(angle) alone and omit x×cos(angle)`];
    await expect(questions(lab).nth(2).locator('legend')).toHaveText(`3. Using the current starting inputs, saved q_rotate_0 has product0=${p0} and product1=${p1}. What value and operation produce RotatedQ[0]?`);
    await expect(questions(lab).nth(2).locator('label')).toHaveText(labels); expect(new Set(labels).size).toBe(3);
    expect(value).toBe((await tensorValues(lab, 'RotatedQ'))[0]);
  }
  await liveOptions(); await allFiveExercises(lab, answers, reasoning);
  await nativeEnd(view(lab).getByRole('combobox', { name: 'Adjacent pair to inspect', exact: true }), '1');
  await liveOptions(); await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await edit(lab, { m: 0, q0: 2, q1: -1 }); await clearedGrades(lab); await liveOptions();
  expect((await records(lab)).q_rotate_0_value0).toBe(2); await allFiveExercises(lab, answers, reasoning);
  await edit(lab, { D: 2, m: 2 }); await clearedGrades(lab); await liveOptions(); await allFiveExercises(lab, answers, reasoning);
  await reset(lab, defaults36); await liveOptions();
});
