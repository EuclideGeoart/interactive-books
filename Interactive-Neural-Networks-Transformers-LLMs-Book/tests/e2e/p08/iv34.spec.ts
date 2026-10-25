import { test, expect } from '@playwright/test';
import { allFiveExercises, clearedGrades, control, controlsLifecycle, coordinates, defaults34, edit, frame, inventory, keyboardViews, nativeEnd, openLab, permutations, questions, records, reset, savedTables, state, summary, table, tables, tensorText, tensorValues, view, type OperationTable, type TensorSpec } from './support';

const slug = 'why-position-matters-to-attention';
const cells = coordinates(3, 2);
const childIds = ['setup', ...['Q', 'K', 'V'].flatMap(role => cells.map(([t, d]) => `project_${role}_0_${t}_${d}`)), ...coordinates(3, 3).map(([i, j]) => `score_0_${i}_${j}`), ...[0, 1, 2].map(i => `row_0_${i}`), ...cells.map(([t, d]) => `mix_0_${t}_${d}`)];
const inputIds = (side: string) => cells.map(([t, d]) => `${side}_input_${t}_${d}`);
const compareIds = cells.map(([t, d]) => `compare_${t}_${d}`);
const order = ['setup', ...inputIds('left'), ...inputIds('right'), ...childIds.map(id => `left_${id}`), ...childIds.map(id => `right_${id}`), ...compareIds];
const groups: OperationTable[] = [
  ['setup', ['setup']], ['left token plus slot signal', inputIds('left')], ['right reordered token plus slot signal', inputIds('right')],
  ...['Left', 'Right'].flatMap(title => {
    const side = title.toLowerCase();
    return [['setup', ['setup']], ['projection operations', childIds.filter(id => id.startsWith('project_'))], ['score operations', childIds.filter(id => id.startsWith('score_'))], ['softmax operations', childIds.filter(id => id.startsWith('row_'))], ['weighted value operations', childIds.filter(id => id.startsWith('mix_'))]].map(([label, ids]) => [`${title} ${label}`, (ids as string[]).map(id => `${side}_${id}`)] as OperationTable);
  }),
  ['right minus gathered left output', compareIds],
];
const specs: TensorSpec[] = [
  ['RawX', 'B=1 × T=3 × D=2', 6], ['SlotSignals', 'B=1 × T=3 × D=2', 6], ['Permutation', 'NewSlot=3', 3, 'int32'],
  ...['Left', 'Right'].flatMap(title => [
    [`${title}X`, 'B=1 × T=3 × D=2', 6], ...['WQ', 'WK'].map(id => [`${title}${id}`, 'D=2 × Dk=2', 4]), [`${title}WV`, 'D=2 × Dv=2', 4],
    ...['Q', 'K'].map(id => [`${title}${id}`, 'B=1 × T=3 × Dk=2', 6]), [`${title}V`, 'B=1 × T=3 × Dv=2', 6],
    ...['raw', 'scores', 'allowed', 'logits', 'probabilities'].map(id => [`${title}${id}`, 'B=1 × Query=3 × Key=3', 9, id === 'allowed' ? 'bool' : 'float64']), [`${title}O`, 'B=1 × Query=3 × Dv=2', 6],
  ] as TensorSpec[]),
  ['Expected', 'B=1 × T=3 × D=2', 6], ['Difference', 'B=1 × T=3 × D=2', 6],
];
test.setTimeout(300_000);

async function correspondence(lab: Parameters<typeof records>[0]) {
  const o = await records(lab), raw = await state(lab), pi = permutations[raw.permutation];
  const left = await tensorValues(lab, 'LeftO'), right = await tensorValues(lab, 'RightO');
  const expected = await tensorValues(lab, 'Expected'), difference = await tensorValues(lab, 'Difference');
  expect(await tensorValues(lab, 'Permutation')).toEqual(pi);
  for (const [t, d] of cells) {
    const at = t * 2 + d, source = pi[t] * 2 + d;
    expect(expected[at]).toBe(left[source]); expect(difference[at]).toBe(right[at] - expected[at]);
    expect(o[`difference${t}${d}`]).toBe(difference[at]); expect(o[`compare_${t}_${d}_difference`]).toBe(difference[at]);
    expect(o[`left_o0${t}${d}`]).toBe(left[at]); expect(o[`right_o0${t}${d}`]).toBe(right[at]);
  }
  expect(o.maxAbsDifference).toBe(Math.max(...difference.map(Math.abs)));
  return o;
}

test('IV34 all 93 saved steps, both complete unmasked child records and 31 tensor projections agree — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-34', slug);
  expect(await state(lab)).toEqual(defaults34); expect(await frame(lab, 'Inputs')).toEqual(defaults34);
  await summary(lab, ['maxAbsDifference', 'difference00', 'difference01', 'difference10', 'difference11', 'difference20', 'difference21', 'B', 'T', 'D', 'permutation', 'signal']);
  expect(specs).toHaveLength(31); await inventory(lab, specs);
  expect(order).toHaveLength(93); expect(childIds).toHaveLength(37);
  const saved = await savedTables(lab, 34, groups, order), o = await correspondence(lab);
  expect(saved.setup.inputs).toEqual(defaults34);
  expect(saved.setup.outputs).toEqual({ B: 1, T: 3, D: 2, permutation: 4, signal: 0 });
  expect(await tensorValues(lab, 'RawX')).toEqual([1, 0, 0, 1, 1, 1]);
  expect(await tensorValues(lab, 'SlotSignals')).toEqual([0, 0, 0, 0, 0, 0]);
  expect(await tensorValues(lab, 'Leftraw')).toEqual([1, 0, 1, 0, 1, 1, 1, 1, 2]);
  for (const [title, side] of [['Left', 'left'], ['Right', 'right']]) {
    const child = saved[`${side}_setup`];
    expect(Object.keys(child.inputs)).toHaveLength(33);
    expect(child.inputs).toMatchObject({ B: 1, T: 3, Dk: 2, Dv: 2, mode: 0, valid0: 1, valid1: 1, valid2: 1, shift: 0 });
    expect(child.outputs).toEqual({ B: 1, T: 3, D: 2, Dk: 2, Dv: 2 });
    expect(await tensorText(lab, `${title}allowed`)).toEqual(Array(9).fill('true'));
    const X = await tensorValues(lab, `${title}X`);
    for (const id of ['Q', 'K', 'V']) expect(await tensorValues(lab, `${title}${id}`)).toEqual(X);
    for (const [t, d] of cells) {
      const assembly = saved[`${side}_input_${t}_${d}`];
      expect(assembly.inputs).toEqual({ t, d, sourceIndex: side === 'left' ? t : permutations[4][t], token: X[t * 2 + d], signal: 0 });
      expect(assembly.outputs.value).toBe(X[t * 2 + d]);
      for (const role of ['q', 'k', 'v']) expect(o[`${side}_${role}0${t}${d}`]).toBe(X[t * 2 + d]);
    }
    for (const [i, j] of coordinates(3, 3)) {
      expect(o[`${side}_raw0${i}${j}`]).toBe(o[`${side}_score_0_${i}_${j}_raw`]);
      expect(o[`${side}_score0${i}${j}`]).toBe(o[`${side}_score_0_${i}_${j}_score`]);
      expect(o[`${side}_p0${i}${j}`]).toBe(o[`${side}_row_0_${i}_p${j}`]);
    }
  }
  // A fixed-scale identity smoke bound for this literal example; D owns full error budgets.
  expect(o.maxAbsDifference).toBeLessThanOrEqual(1e-12);
  await expect(view(lab)).toContainText('A fixed causal mask does not meet the arbitrary-permutation premise unless the mask is permuted too.');
});

test('IV34 all six permutations compare corresponding rows with nonidentity nonsymmetric projections — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-34', slug);
  await edit(lab, { x000: -.5, x011: 1.5, wq00: 1.5, wq01: -.5, wq10: .25, wq11: 1, wk00: -.5, wk01: 1, wk10: .75, wk11: .25, wv00: 1, wv01: -.5, wv10: .25, wv11: 1.5 });
  const baseline = await tensorValues(lab, 'LeftO');
  for (let permutation = 0; permutation < 6; permutation++) {
    await edit(lab, { permutation });
    const o = await correspondence(lab);
    expect(await tensorValues(lab, 'LeftO')).toEqual(baseline);
    expect(o.maxAbsDifference).toBeLessThanOrEqual(1e-12);
    if (permutation === 0) expect(await tensorValues(lab, 'Difference')).toEqual(Array(6).fill(0));
  }
  expect(await tensorValues(lab, 'RightO')).not.toEqual(baseline);
  await savedTables(lab, 34, groups, order);
});

test('IV34 fixed slot signal counterexample recomputes both sides, with identity and ignored-value exceptions — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-34', slug);
  const before = await tensorValues(lab, 'RightO');
  await edit(lab, { signal: 1 });
  expect(await tensorValues(lab, 'LeftX')).toEqual([1, 0, 1, 1, 1, 2]);
  expect(await tensorValues(lab, 'RightX')).toEqual([1, 1, 2, 0, 0, 2]);
  expect(await tensorValues(lab, 'SlotSignals')).toEqual([0, 0, 1, 0, 0, 1]);
  expect(await tensorValues(lab, 'Leftraw')).toEqual([1, 1, 1, 1, 2, 3, 1, 3, 5]);
  expect(await tensorValues(lab, 'Rightraw')).toEqual([2, 2, 2, 2, 4, 0, 2, 0, 4]);
  expect(await tensorValues(lab, 'RightO')).not.toEqual(before);
  const o = await correspondence(lab);
  expect(o.difference01).toBeLessThan(0); expect(o.maxAbsDifference).toBeGreaterThan(0);
  await savedTables(lab, 34, groups, order);
  await edit(lab, { permutation: 0 }); expect((await correspondence(lab)).maxAbsDifference).toBe(0);
  await edit(lab, { permutation: 4, wv00: 0, wv01: 0, wv10: 0, wv11: 0 });
  expect(await tensorValues(lab, 'LeftO')).toEqual(Array(6).fill(0));
  expect((await correspondence(lab)).maxAbsDifference).toBe(0);
});

test('IV34 all 20 raw fields validate their bounds and recover through actual controls — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-34', slug);
  await controlsLifecycle(lab, 34, defaults34, ['Original token rows X', 'WQ projection weights', 'WK projection weights', 'WV projection weights'], 1);
});

test('IV34 native input/view/trace keys keep view selection separate from saved computation — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-34', slug);
  await nativeEnd(control(lab, 'permutation'), '5'); await nativeEnd(control(lab, 'signal'), '1');
  await keyboardViews(lab, [['Token / new slot to inspect', '2'], ['Feature coordinate to inspect', '1']]);
  const o = await records(lab);
  await expect(view(lab).locator('output[data-position-value="difference"]')).toHaveText(String(o.difference21));
  await reset(lab, defaults34); expect(await frame(lab, 'Inputs')).toEqual(defaults34);
});

test('IV34 every actual tensor/operation table has a distinct scroll label and native keyboard access — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-34', slug);
  await tables(page, lab, table(lab, 34, 'Left weighted value operations'));
});

test('IV34 all five actual corrective answers and explanatory live options follow compare_0_1 through edits/reset — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-34', slug);
  const answers = [1, 2, 0, 2, 1], reasoning = [/F\(pi X\)=pi F\(X\)/, /Read pi\[0\]=2/, /saved subtraction is right−expected/, /pi X\+P/, /fixed triangular causal mask/];
  const ids = ['equivariance-meaning', 'permutation-gather', 'live-difference', 'slot-signal-edit', 'causal-mask-premise'];
  for (const [index, id] of ids.entries()) for (const radio of await questions(lab).nth(index).getByRole('radio').all()) await expect(radio).toHaveAttribute('name', `IV-34-${id}`);
  async function liveOptions() {
    const o = await records(lab), right = (await tensorValues(lab, 'RightO'))[1], expected = (await tensorValues(lab, 'Expected'))[1];
    const labels = [`${o.compare_0_1_difference}: subtract saved expected from saved right`, `${right}: copy saved right without comparing corresponding rows`, `${expected}: copy the gathered left value without subtracting`];
    await expect(questions(lab).nth(2).locator('legend')).toHaveText(`3. Using the current starting inputs, saved compare_0_1 has right=${right} and expected=${expected}. What value and operation produce Difference[0,0,1]?`);
    await expect(questions(lab).nth(2).locator('label')).toHaveText(labels); expect(new Set(labels).size).toBe(3);
    expect(o.compare_0_1_difference).toBe(o.difference01);
  }
  await liveOptions(); await allFiveExercises(lab, answers, reasoning);
  await nativeEnd(view(lab).getByRole('combobox', { name: 'Token / new slot to inspect', exact: true }), '2');
  await nativeEnd(view(lab).getByRole('combobox', { name: 'Feature coordinate to inspect', exact: true }), '1');
  await liveOptions(); await expect(questions(lab).getByRole('status')).toHaveCount(5);
  await edit(lab, { signal: 1 }); await clearedGrades(lab); await liveOptions();
  expect((await records(lab)).difference01).toBeLessThan(0); await allFiveExercises(lab, answers, reasoning);
  await reset(lab, defaults34); await liveOptions();
});
