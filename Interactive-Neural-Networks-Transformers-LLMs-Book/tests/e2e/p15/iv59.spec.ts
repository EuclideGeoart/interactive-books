// SOURCE ONLY — imports, DOM reads, authority queries and every browser assertion UNRUN.
import { test, expect, type Locator } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { openLab } from '../p01/support';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';
import { transport } from '../../unit/p13/float_support';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'decoder-only-transformer-anatomy';
// Literal owner-authored inputs, never a producer/model/canonical answer baseline.
const defaults = { token0: 97, token1: 97, positionScale: .5, q1: 1, k1: 1, v1: 1, o1: .5, f1: .5, q2: 1, k2: .5, v2: 1, o2: .25, f2: .25, biasA: 0, biasB: 0, biasEOS: 0 };
const zeroBranches = { o1: 0, f1: 0, o2: 0, f2: 0 };
const show = (value: number | boolean) => Object.is(value, -0) ? '-0' : String(value);
const field = (lab: Locator, key: string) => lab.locator(`[name="${key}"]`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const tensor = (record: DefinedTextResult, id: string) => record.tensors.find(t => t.id === id)!;
const values = (record: DefinedTextResult, suffix: string) => tensor(record, `decoder_${suffix}`).values as number[];
const frame = (record: DefinedTextResult, id: string) => record.steps.find(s => s.id === id)!;
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) {
    await details.locator(':scope > summary').focus();
    await details.locator(':scope > summary').press('Enter');
  }
}
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) {
    const control = field(lab, key), group = control.locator('xpath=ancestor::details[@data-control-group]');
    if (await group.count()) await open(group);
    if (key === 'token0' || key === 'token1') await control.selectOption(String(value));
    else await control.fill(typeof value === 'number' ? show(value) : value);
  }
}
async function capture(lab: Locator, expected: TextState): Promise<DefinedTextResult> {
  await open(lab.locator('.trace-start'));
  await open(lab.locator('[data-decoder-operations]'));
  await open(lab.locator('.tensor-inspector'));
  // Capture THIS browser state's entire actual root, metadata and native copies first.
  const actual = await lab.evaluate(element => {
    const text = (node: Element | null) => {
      if (!node) throw Error('Missing actual decoder evidence');
      return node.textContent ?? '';
    };
    const number = (node: Element | null) => {
      const source = text(node);
      if (!source.trim() || !Number.isFinite(Number(source))) throw Error('Invalid numeric decoder evidence');
      return Number(source); // Round-trip decimal, including literal -0.
    };
    const numericMap = (dl: Element) => {
      const pairs = [...dl.querySelectorAll(':scope > div')].map(row => [text(row.querySelector('dt')), number(row.querySelector('dd'))]);
      if (new Set(pairs.map(pair => pair[0])).size !== pairs.length) throw Error('Duplicate numeric evidence key');
      return Object.fromEntries(pairs);
    };
    const state = numericMap(element.querySelector('.trace-start dl')!);
    const inspector = element.querySelector('.tensor-inspector')!;
    const maps = inspector.querySelectorAll(':scope > dl.text-metadata');
    const outputs = numericMap(maps[0]);
    const textRows = [...maps[1].querySelectorAll(':scope > div')];
    if (new Set(textRows.map(row => text(row.querySelector('dt')))).size !== textRows.length) throw Error('Duplicate text evidence key');
    const texts = Object.fromEntries(textRows.map(row => [text(row.querySelector('dt')), JSON.parse(text(row.querySelector('dd')))]));
    const steps = [...element.querySelectorAll('[data-decoder-operations] > article')].map(article => {
      const id = article.getAttribute('data-decoder-step')!;
      const title = text(article.querySelector('h4'));
      if (!title.startsWith(id + ': ')) throw Error('Invalid decoder operation title');
      const paragraphs = article.querySelectorAll(':scope > p'), lists = article.querySelectorAll('dl');
      return { id, label: title.slice(id.length + 2), equation: text(paragraphs[0]), explanation: text(paragraphs[1]), inputs: numericMap(lists[0]), outputs: numericMap(lists[1]) };
    });
    // Inspector retains original root order; projection groups are physically 47+47+21.
    const tensors = [...inspector.querySelectorAll(':scope > .tensor')].map(node => {
      const metadata = text(node.querySelector(':scope > p')).split(' · ');
      const dimensions = metadata[0].split(' × ').map(axis => axis.split('='));
      const dtype = metadata[1];
      const words = [...node.querySelectorAll('tbody td')].map(cell => {
        if (dtype !== 'bool') return number(cell);
        const source = text(cell);
        if (source !== 'true' && source !== 'false') throw Error('Invalid saved boolean');
        return source === 'true';
      });
      return { id: text(node.querySelector('h3')), shape: dimensions.map(d => Number(d[1])), axes: dimensions.map(d => d[0]), dtype, values: words, provenance: metadata.slice(3).join(' · '), precision: Number(metadata[2].replace('precision ', '')) };
    });
    return { state, record: { status: 'defined', outputs, steps, tensors, texts } };
  }) as { state: TextState; record: DefinedTextResult };
  // STRICT complete admission precedes any numeric, shape, grading or projection verdict.
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p15/iv59_exact.py'), '--verify', '-'], {
    cwd: ROOT, input: transport(actual), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  expect(query.error).toBeUndefined();
  expect(query.status, query.stderr || query.stdout).toBe(0);
  const report = JSON.parse(query.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-59', scope: 'complete-ordered-public-record', frames: 198, tensors: 115, outputs: 642, texts: 25 });
  expect(transport(actual.state)).toBe(transport(expected));
  const record = actual.record;
  expect(Object.keys(record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  expect(record.steps).toHaveLength(198); expect(record.tensors).toHaveLength(115);
  expect(record.tensors.reduce((count, t) => count + t.values.length, 0)).toBe(640);
  expect(Object.keys(record.outputs)).toHaveLength(642); expect(Object.keys(record.texts)).toHaveLength(25);
  for (const step of record.steps) expect(Object.keys(step)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
  for (const t of record.tensors) expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
  expect(Object.keys(record.outputs).slice(12)).toEqual(record.steps.flatMap(step => Object.keys(step.outputs).map(key => `${step.id}_${key}`)));
  return record;
}
async function evidence(lab: Locator, record: DefinedTextResult) {
  for (const details of await lab.locator('[data-decoder-block-storage],[data-decoder-root-storage],[data-decoder-counts]').all()) await open(details);
  // Compare every alternate saved-tensor projection with the admitted inspector root.
  const storage = await lab.locator('[data-decoder-tensor]').evaluateAll(nodes => nodes.map(node => ({
    id: node.getAttribute('data-decoder-tensor'), heading: node.querySelector('h4')?.textContent,
    metadata: node.querySelectorAll(':scope > p')[0]?.textContent, provenance: node.querySelectorAll(':scope > p')[1]?.textContent,
    cells: [...node.querySelectorAll('[data-decoder-cell]')].map(cell => ({ selector: cell.getAttribute('data-decoder-cell'), index: cell.getAttribute('data-storage-index'), word: cell.textContent })),
  })));
  expect(storage).toHaveLength(115);
  for (const t of record.tensors) {
    const node = storage.find(s => s.id === t.id)!;
    expect(node.heading).toBe(t.id);
    expect(node.metadata).toBe(`${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · shape [${t.shape.join(',')}] · ${t.dtype} · declared display precision ${t.precision} · ${t.values.length} stored cells`);
    expect(node.provenance).toBe(t.provenance);
    expect(node.cells).toEqual(t.values.map((word, i) => ({ selector: `${t.id}:${i}`, index: String(i), word: show(word) })));
  }
  for (const [key, value] of Object.entries(record.outputs).slice(0, 4)) await expect(lab.locator(`[data-output="${key}"]`)).toHaveText(show(value));
  for (const [key, value] of Object.entries(record.outputs).slice(0, 12)) await expect(lab.locator(`[data-decoder-count="${key}"] td`)).toHaveText(show(value));
  const list = (key: string) => record.texts[key] as string[];
  const graphIds = list('graphTensorIds');
  expect(await lab.locator('[data-decoder-stage]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-decoder-stage')))).toEqual(graphIds);
  for (const [i, id] of graphIds.entries()) {
    const stage = lab.locator(`[data-decoder-stage="${id}"]`), t = tensor(record, id);
    await expect(stage.locator('strong')).toHaveText(list('graphStages')[i]);
    await expect(stage).toContainText(`[${t.shape.join(',')}]`);
    await expect(stage.locator('[data-decoder-stage-values]')).toHaveText(t.values.map(show).join(', '));
  }
  const row = (suffix: string, position: number, width: number) => `[${values(record, suffix).slice(width * position, width * position + width).map(show).join(', ')}]`;
  for (const position of [0, 1]) {
    await expect(lab.locator(`[data-decoder-position="${position}"] td`)).toHaveText([show(values(record, 'TokenIds')[position]), row('Embeddings', position, 2), row('Positions', position, 2), row('Features', position, 2)]);
    await expect(lab.locator(`[data-decoder-handoff="${position}"] td`)).toHaveText([row('block1_Output', position, 2), row('block2_Features', position, 2)]);
    await expect(lab.locator(`[data-decoder-selection="${position}"] td`)).toHaveText([
      show(values(record, 'ArgmaxIndices')[position]), show(values(record, 'ArgmaxIds')[position]), show(values(record, 'SelectedProbabilities')[position]),
      position === 1 ? 'Last observed row: next-token recommendation' : 'Inspectable earlier-row prediction',
    ]);
    for (const [c, id] of values(record, 'VocabularyIds').entries()) {
      const index = 3 * position + c, readout = values(record, 'Readout');
      await expect(lab.locator(`[data-decoder-readout="${position}:${id}"] td`)).toHaveText([
        `${list('vocabularyLabels')[c]} / ${show(id)}`, ...readout.slice(4 * index, 4 * index + 3).map(show), show(values(record, 'Bias')[c]),
        ...['Logits', 'ClassShifted', 'ClassTerms'].map(key => show(values(record, key)[index])), show(values(record, 'ClassDenominators')[position]), show(values(record, 'Probabilities')[index]),
      ]);
    }
  }
  for (const block of ['block1', 'block2']) {
    await expect(lab.locator(`[data-decoder-block-storage="decoder_${block}"] [data-decoder-tensor]`)).toHaveCount(47);
    for (const suffix of ['Features', 'n1_Output', 'attn_Y', 'R1', 'n2_Output', 'ffn_Z', 'ffn_Hidden', 'ffn_F', 'Output']) {
      const width = suffix === 'ffn_Z' || suffix === 'ffn_Hidden' ? 3 : 2;
      await expect(lab.locator(`[data-decoder-boundary="decoder_${block}_${suffix}"] td`)).toHaveText([row(`${block}_${suffix}`, 0, width), row(`${block}_${suffix}`, 1, width)]);
    }
    for (const query of [0, 1]) for (const key of [0, 1]) {
      const index = 2 * query + key;
      await expect(lab.locator(`[data-decoder-attention="decoder_${block}:${query}:${key}"] td`)).toHaveText([
        String(key), ...['attn_raw', 'attn_scores', 'attn_allowed', 'attn_logits', 'attn_probabilities'].map(suffix => show(tensor(record, `decoder_${block}_${suffix}`).values[index])),
      ]);
    }
  }
  await expect(lab.locator('[data-decoder-root-storage] [data-decoder-tensor]')).toHaveCount(21);
  const native = values(record, 'NativeArguments');
  await expect(lab.locator('[data-decoder-native]')).toHaveCount(22);
  expect(await lab.locator('[data-decoder-native]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-decoder-native')))).toEqual(list('nativeIds'));
  for (const [i, id] of list('nativeIds').entries()) await expect(lab.locator(`[data-decoder-native="${id}"] td`)).toHaveText([id, list('nativeKinds')[i], show(native[2 * i]), show(native[2 * i + 1])]);
  await expect(lab.locator('[data-decoder-recommendation]')).toHaveText(`Current whole-root nextTokenId=${show(record.outputs.nextTokenId)}; nextTokenProbability=${show(record.outputs.nextTokenProbability)}. No token is appended. The trace cursor selects an explanation; it does not change this complete-root result or the fifth question’s answer.`);
  const fallback = await lab.locator('[data-decoder-step]').evaluateAll(nodes => nodes.map(node => ({
    id: node.getAttribute('data-decoder-step'), title: node.querySelector('h4')?.textContent,
    equation: node.querySelector('.equation')?.textContent, aria: node.querySelector('.equation')?.getAttribute('aria-label'),
    explanation: node.querySelectorAll(':scope > p')[1]?.textContent,
    operands: [...node.querySelectorAll('dl')].map(dl => [...dl.querySelectorAll(':scope > div')].map(pair => ({
      key: pair.querySelector('dt')?.textContent, word: pair.querySelector('dd')?.textContent, selector: pair.querySelector('dd')?.getAttribute('data-decoder-operand'),
    }))),
  })));
  expect(fallback).toEqual(record.steps.map(step => ({
    id: step.id, title: `${step.id}: ${step.label}`, equation: step.equation, aria: `Equation: ${step.equation}`, explanation: step.explanation,
    operands: (['inputs', 'outputs'] as const).map(side => Object.entries(step[side]).map(([key, word]) => ({ key, word: show(word), selector: `${step.id}:${side}:${key}` }))),
  })));
}
const questionIds = ['iv59-feature-handoff', 'iv59-position-arithmetic', 'iv59-hidden-width-three', 'iv59-future-row-causality', 'iv59-current-whole-root'];
function answers(record: DefinedTextResult) {
  const lastId = values(record, 'ArgmaxIds')[1];
  const choice = [97, 98, 512].indexOf(lastId); // Map the saved ID; never recompute argmax.
  expect(choice).toBeGreaterThanOrEqual(0);
  return [1, 0, 2, 1, choice];
}
async function currentQuestion(lab: Locator, record: DefinedTextResult) {
  const node = questions(lab).nth(4), raw = values(record, 'Raw');
  const row = (suffix: string, position: number) => `[${values(record, suffix).slice(3 * position, 3 * position + 3).map(show).join(', ')}]`;
  const description = (record.texts.rawFields as string[]).map((key, i) => `${key}=${show(raw[i])}`).join(', ');
  await expect(node.locator('legend')).toHaveText(`5. Current WHOLE saved root: ${description}. Class order is [97,98,512]. Position 0 logits=${row('Logits', 0)}, probabilities=${row('Probabilities', 0)}; position 1 logits=${row('Logits', 1)}, probabilities=${row('Probabilities', 1)}. Which public token ID supplies the next-token recommendation from the LAST observed row? Use exact saved logits and the smallest-ID exact-tie rule, independently of the selected trace step.`);
  await expect(node.locator('label')).toHaveText(['ID 97 (a), selected from the last observed row', 'ID 98 (b), selected from the last observed row', 'ID 512 (EOS), selected from the last observed row']);
}
async function graded(lab: Locator, record: DefinedTextResult) {
  expect(await questions(lab).evaluateAll(nodes => nodes.map(n => n.getAttribute('data-question')))).toEqual(questionIds);
  await expect(questions(lab)).toHaveCount(5); await currentQuestion(lab, record);
  await expect(questions(lab).nth(1).locator('label').first()).toHaveText('1/2, from embedding value 0 plus position value 1/2 at feature coordinate 1');
  const reasons = ['Block 2 consumes decoder_block1_Output', 'E(a)[1]+P1[1]=0+1/2=1/2', 'B,T,HiddenFeature=[1,2,3]', 'Row 0 allows only key 0 in both blocks', `decoder_ArgmaxIds[1]=${show(values(record, 'ArgmaxIds')[1])}`];
  for (const [i, answer] of answers(record).entries()) {
    const node = questions(lab).nth(i); await expect(node.getByRole('radio')).toHaveCount(3);
    expect(await node.getByRole('radio').evaluateAll(nodes => nodes.map(n => n.getAttribute('name')))).toEqual(Array(3).fill(`IV-59-${questionIds[i]}`));
    for (const choice of [0, 1, 2]) {
      await node.getByRole('radio').nth(choice).check();
      await expect(node.getByRole('status')).toContainText(choice === answer ? 'Correct. ' : 'Try again. ');
      await expect(node.getByRole('status')).toContainText(reasons[i]);
      if (i === 4) {
        await expect(node.getByRole('status')).toContainText(`outputs.nextTokenId=${show(record.outputs.nextTokenId)}`);
        await expect(node.getByRole('status')).toContainText(`selected class index is ${show(values(record, 'ArgmaxIndices')[1])}`);
        await expect(node.getByRole('status')).toContainText(`unchanged selected probability is ${show(record.outputs.nextTokenProbability)}`);
        await expect(node.getByRole('status')).toContainText('recommending EOS here does not append a token or implement stopping');
      }
    }
    await node.getByRole('radio').nth(answer).check();
  }
}
async function answerAll(lab: Locator, record: DefinedTextResult) {
  for (const [i, choice] of answers(record).entries()) await questions(lab).nth(i).getByRole('radio').nth(choice).check();
  await expect(questions(lab).locator('input:checked')).toHaveCount(5);
}
async function selected(lab: Locator, record: DefinedTextResult, index: number) {
  const step = record.steps[index];
  await expect(lab.locator('#IV-59-trace')).toHaveValue(String(index));
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', step.id);
  await expect(lab.locator('.trace > .equation')).toHaveText(step.equation);
  await expect(lab.locator('.trace > .equation')).toHaveAttribute('aria-label', `Equation: ${step.equation}`);
  const live = lab.locator(`[data-decoder-live-step="${step.id}"]`);
  await expect(live).toHaveAttribute('aria-live', 'polite'); await expect(live).toHaveAttribute('aria-atomic', 'true');
  await expect(live).toHaveText(`Selected saved step ${step.id}. ${step.label}. Equation: ${step.equation}. ${step.explanation} Saved inputs: ${Object.entries(step.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Saved outputs: ${Object.entries(step.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.`);
  await expect(lab.locator(`[data-decoder-step="${step.id}"]`)).toHaveAttribute('aria-current', 'step');
  await expect(lab.locator('[data-decoder-step][aria-current="step"]')).toHaveCount(1);
  for (const [i, side] of (['inputs', 'outputs'] as const).entries()) {
    await expect(lab.locator('.trace dl').nth(i).locator('dt')).toHaveText(Object.keys(step[side]));
    await expect(lab.locator('.trace dl').nth(i).locator('dd')).toHaveText(Object.values(step[side]).map(show));
  }
}
async function invalid(lab: Locator, key: string) {
  const control = field(lab, key), label = await control.evaluate(node => (node as HTMLInputElement).labels?.[0].textContent?.trim());
  const min = await control.getAttribute('min'), max = await control.getAttribute('max');
  await expect(lab.getByRole('alert')).toHaveText(`INVALID_INPUT: ${label}: enter a finite number from ${min} to ${max}.`);
  for (const rawKey of Object.keys(defaults)) {
    await expect(field(lab, rawKey)).toHaveAttribute('aria-invalid', 'true');
    await expect(field(lab, rawKey)).toHaveAttribute('aria-describedby', 'IV-59-error');
  }
  await expect(lab.locator('[data-decoder-root],.numeric-summary,.trace,.trace-start,.tensor-inspector,.exercises,[data-decoder-operand]')).toHaveCount(0);
}

// Fourteen literal scenarios; every valid state is independently admitted with its own leaves.
test('IV59 default raw16 controls and complete saved graph/storage/native/frame evidence — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug), record = await capture(lab, defaults);
  await expect(lab.locator('select[name]')).toHaveCount(2); await expect(lab.locator('input[type=number][name]')).toHaveCount(14);
  await expect(lab.locator('textarea')).toHaveCount(0);
  for (const group of await lab.locator('[data-control-group]').all()) await expect(group).not.toHaveAttribute('open');
  expect(await lab.locator('input[type=number][name],select[name]').evaluateAll(nodes => nodes.map(n => n.getAttribute('name')))).toEqual(Object.keys(defaults));
  for (const [key, value] of Object.entries(defaults)) {
    const control = field(lab, key), group = control.locator('xpath=ancestor::details[@data-control-group]');
    if (await group.count()) await open(group);
    await expect(control).toHaveAttribute('id', `IV-59-${key}`); await expect(control).toHaveValue(show(value));
    await expect(control).toHaveAccessibleName(new RegExp(key));
    if (key.startsWith('token')) {
      expect(await control.locator('option').evaluateAll(nodes => nodes.map(n => n.getAttribute('value')))).toEqual(['97', '98', '512']);
      await expect(control.locator('option')).toHaveText(['a — ID 97', 'b — ID 98', 'EOS — ID 512 (observed input)']);
    } else {
      await expect(control).toHaveAttribute('step', 'any');
      await expect(control).toHaveAttribute('min', key === 'positionScale' ? '0' : key.startsWith('bias') ? '-2' : '-1');
      await expect(control).toHaveAttribute('max', key.startsWith('bias') ? '2' : '1');
    }
  }
  expect(values(record, 'TokenIds')).toEqual([97, 97]); expect(values(record, 'Features')).toEqual([1, 0, 1, .5]);
  expect(values(record, 'block2_Features')).toEqual(values(record, 'block1_Output'));
  expect(values(record, 'ArgmaxIds')).toEqual([97, 97]);
  await evidence(lab, record); await selected(lab, record, 0); await graded(lab, record);
});
test('IV59 all ten independent gain controls and three head biases reach actual saved copies — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug);
  const state = { ...defaults, q1: -.5, k1: .25, v1: -.75, o1: -1, f1: .125, q2: .5, k2: -1, v2: -.25, o2: .75, f2: -.5, biasA: -2, biasB: 1, biasEOS: 2 };
  await edit(lab, state); const record = await capture(lab, state);
  for (const layer of [1, 2]) {
    expect(values(record, `block${layer}_Gains`)).toEqual(['q', 'k', 'v', 'o', 'f'].map(key => state[`${key}${layer}` as keyof typeof state]));
    for (const [key, suffix] of [['q', 'attn_WQ'], ['k', 'attn_WK'], ['v', 'attn_WV'], ['o', 'attn_WO']]) {
      const gain = state[`${key}${layer}` as keyof typeof state];
      expect(values(record, `block${layer}_${suffix}`)).toEqual([gain, 0, 0, gain]);
    }
    expect(values(record, `block${layer}_ffn_W2`)).toEqual([state[`f${layer}` as keyof typeof state], 0, 0, state[`f${layer}` as keyof typeof state], 0, 0]);
  }
  expect(values(record, 'Bias')).toEqual([-2, 1, 2]); await evidence(lab, record); await graded(lab, record);
});
test('IV59 zero output gains give the hand identity while both full branches still exist — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug), state = { ...defaults, ...zeroBranches };
  await edit(lab, zeroBranches); const record = await capture(lab, state);
  expect(values(record, 'Features')).toEqual([1, 0, 1, .5]);
  expect(values(record, 'Logits')).toEqual([1, 0, 0, 1, .5, 0]);
  for (const block of ['block1', 'block2']) {
    expect(values(record, `${block}_Output`)).toEqual(values(record, 'Features'));
    expect(values(record, `${block}_R1`)).toEqual(values(record, 'Features'));
    expect(values(record, `${block}_attn_Y`)).toEqual([0, 0, 0, 0]); expect(values(record, `${block}_ffn_F`)).toEqual([0, 0, 0, 0]);
    expect(tensor(record, `decoder_${block}_ffn_Hidden`).shape).toEqual([1, 2, 3]);
    expect(values(record, `${block}_ffn_Hidden`)[0]).toBeGreaterThan(0);
    for (const t of [0, 1]) {
      expect(frame(record, `decoder_${block}_ffn_hidden_0_${t}_2`).outputs.preactivation).toBe(0);
      expect(frame(record, `decoder_${block}_ffn_relu_0_${t}_2`).outputs.activation).toBe(0);
      for (const d of [0, 1]) expect(Object.keys(frame(record, `decoder_${block}_ffn_output_0_${t}_${d}`).outputs)).toContain('product2');
    }
    expect(values(record, `${block}_attn_probabilities`)[1]).toBe(0);
  }
  await evidence(lab, record); await graded(lab, record);
});
test('IV59 repeated IDs retain position-specific actual Y1 handoff as positionScale changes — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug);
  for (const positionScale of [.5, 0, 1]) {
    const state = { ...defaults, positionScale }; await edit(lab, { positionScale }); const record = await capture(lab, state);
    expect(values(record, 'TokenIds')).toEqual([97, 97]); expect(values(record, 'Embeddings')).toEqual([1, 0, 1, 0]);
    expect(values(record, 'Features')).toEqual([1, 0, 1, positionScale]);
    expect(values(record, 'block2_Features')).toEqual(values(record, 'block1_Output'));
    if (positionScale === .5) expect(values(record, 'block1_Output').slice(0, 2)).not.toEqual(values(record, 'block1_Output').slice(2));
    expect(values(record, 'block2_Features')).not.toEqual(values(record, 'Embeddings'));
    for (const position of [0, 1]) await expect(lab.locator(`[data-decoder-handoff="${position}"] td`)).toHaveText([
      `[${values(record, 'block1_Output').slice(2 * position, 2 * position + 2).map(show).join(', ')}]`,
      `[${values(record, 'block2_Features').slice(2 * position, 2 * position + 2).map(show).join(', ')}]`,
    ]);
    await currentQuestion(lab, record);
  }
});
test('IV59 changing only the future observed token preserves first-row causal logits — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug), before = await capture(lab, defaults);
  for (const token1 of [98, 512]) {
    const state = { ...defaults, token1 }; await edit(lab, { token1 }); const record = await capture(lab, state);
    expect(values(record, 'Logits').slice(0, 3)).toEqual(values(before, 'Logits').slice(0, 3));
    expect(values(record, 'Logits').slice(3)).not.toEqual(values(before, 'Logits').slice(3));
    for (const block of ['block1', 'block2']) {
      expect(tensor(record, `decoder_${block}_attn_allowed`).values).toEqual([true, false, true, true]);
      expect(Object.is(values(record, `${block}_attn_probabilities`)[1], 0)).toBe(true);
      expect(frame(record, `decoder_${block}_attn_score_0_0_0_1`).outputs).toHaveProperty('raw');
      expect(frame(record, `decoder_${block}_attn_row_0_0_0`).outputs).not.toHaveProperty('shifted1');
    }
    await graded(lab, record);
  }
});
test('IV59 observed EOS at either position remains a full input rather than a stop — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug);
  for (const patch of [{ token0: 512 }, { token1: 512 }, { token0: 512, token1: 512 }]) {
    const state = { ...defaults, ...patch }; await edit(lab, state); const record = await capture(lab, state);
    expect(values(record, 'TokenIds')).toEqual([state.token0, state.token1]);
    for (const position of [0, 1]) if ([state.token0, state.token1][position] === 512) expect(values(record, 'Embeddings').slice(2 * position, 2 * position + 2)).toEqual([0, 0]);
    expect(record.outputs.observedPositions).toBe(2); expect(values(record, 'Logits')).toHaveLength(6);
    await expect(lab.locator('[data-decoder-stage]')).toHaveCount(8); await expect(lab.locator('[data-decoder-selection]')).toHaveCount(2);
    await expect(lab.locator('[data-decoder-recommendation]')).toContainText('No token is appended.');
    await graded(lab, record);
  }
});
test('IV59 lowest-ID exact ties and all three current-whole-root quiz branches — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug);
  for (const [biasA, biasB, biasEOS, row, winner] of [
    [0, 0, 0, [0, 0, 0], 97], [0, 1, 0, [0, 1, 0], 98], [0, 0, 1, [0, 0, 1], 512], [0, 1, 1, [0, 1, 1], 98],
  ] as const) {
    const state = { ...defaults, ...zeroBranches, token0: 512, token1: 512, positionScale: 0, biasA, biasB, biasEOS };
    await edit(lab, state); const record = await capture(lab, state);
    expect(values(record, 'Logits')).toEqual([...row, ...row]); expect(record.outputs.nextTokenId).toBe(winner);
    expect(values(record, 'ArgmaxIds')).toEqual([winner, winner]); expect(answers(record)).toEqual([1, 0, 2, 1, [97, 98, 512].indexOf(winner)]);
    await graded(lab, record);
    const prompt = await questions(lab).nth(4).locator('legend').textContent();
    await lab.locator('#IV-59-trace').selectOption('197'); const selectedRoot = await capture(lab, state);
    expect(transport(selectedRoot)).toBe(transport(record)); await selected(lab, selectedRoot, 197);
    await expect(questions(lab).nth(4).locator('legend')).toHaveText(prompt!); await graded(lab, selectedRoot);
  }
});
test('IV59 every admitted numeric negative zero survives native input, DOM and copied storage — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug);
  for (const [i, key] of Object.keys(defaults).entries()) {
    if (i < 2) continue;
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
    const state = { ...defaults, [key]: -0 }; await edit(lab, { [key]: -0 }); const record = await capture(lab, state);
    expect(Object.is(values(record, 'Raw')[i], -0)).toBe(true);
    expect(Object.is(frame(record, 'setup').inputs[key], -0)).toBe(true); expect(Object.is(record.outputs[`setup_${key}`], -0)).toBe(true);
    await expect(lab.locator(`[data-decoder-cell="decoder_Raw:${i}"]`)).toHaveText('-0');
    if (key === 'positionScale') expect(Object.is(values(record, 'Positions')[3], -0)).toBe(true);
    if (key.startsWith('bias')) expect(Object.is(values(record, 'Bias')[['biasA', 'biasB', 'biasEOS'].indexOf(key)], -0)).toBe(true);
    if (/^[qkvof][12]$/.test(key)) {
      const layer = key[1], gainIndex = ['q', 'k', 'v', 'o', 'f'].indexOf(key[0]);
      expect(Object.is(values(record, `block${layer}_Gains`)[gainIndex], -0)).toBe(true);
      const suffix = ({ q: 'attn_WQ', k: 'attn_WK', v: 'attn_WV', o: 'attn_WO', f: 'ffn_W2' } as Record<string, string>)[key[0]];
      const matrix = values(record, `block${layer}_${suffix}`);
      expect(Object.is(matrix[0], -0)).toBe(true); expect(Object.is(matrix[3], -0)).toBe(true);
      expect(Object.is(matrix[1], 0)).toBe(true); expect(Object.is(matrix[2], 0)).toBe(true);
    }
    expect(transport({ state, record })).toContain('-0.0'); await currentQuestion(lab, record);
  }
  const state = { ...defaults, ...Object.fromEntries(Object.keys(defaults).slice(2).map(key => [key, -0])) };
  await edit(lab, state); const record = await capture(lab, state);
  expect(values(record, 'Raw').slice(2).every(word => Object.is(word, -0))).toBe(true); await graded(lab, record);
});
test('IV59 every edit, reset and seek clears grades while details preserve them — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug); let state: TextState = { ...defaults }, record = await capture(lab, state);
  for (const key of Object.keys(defaults)) {
    await answerAll(lab, record);
    const value = key.startsWith('token') ? 98 : key === 'positionScale' ? 1 : key.startsWith('bias') ? .5 : -.5;
    await edit(lab, { [key]: value }); state = { ...state, [key]: value }; record = await capture(lab, state);
    await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
    await selected(lab, record, 0); await currentQuestion(lab, record);
  }
  await answerAll(lab, record);
  for (const details of await lab.locator('[data-decoder-block-storage],[data-decoder-root-storage],[data-decoder-counts]').all()) await open(details);
  await expect(questions(lab).locator('input:checked')).toHaveCount(5);
  for (const index of [197, 90, 1, 0]) {
    await answerAll(lab, record); await lab.locator('#IV-59-trace').selectOption(String(index)); const sameRoot = await capture(lab, state);
    expect(transport(sameRoot)).toBe(transport(record)); await selected(lab, sameRoot, index); await currentQuestion(lab, sameRoot);
    await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0);
  }
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(questions(lab).locator('input:checked')).toHaveCount(0); await selected(lab, await capture(lab, state), 1);
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(questions(lab).locator('input:checked')).toHaveCount(0); await selected(lab, await capture(lab, state), 0);
  await answerAll(lab, record); await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  const reset = await capture(lab, defaults); await selected(lab, reset, 0);
  await expect(questions(lab).locator('input:checked')).toHaveCount(0);
});
test('IV59 invalid drafts withhold the entire root, respect earliest invalid field and recover — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug); await answerAll(lab, await capture(lab, defaults));
  for (const key of Object.keys(defaults).slice(2)) {
    await edit(lab, { [key]: defaults[key as keyof typeof defaults] });
    const control = field(lab, key), min = Number(await control.getAttribute('min')), max = Number(await control.getAttribute('max'));
    for (const draft of ['', String(min - .5), String(max + .5), '1e309']) {
      await control.fill(draft); await invalid(lab, key);
      await edit(lab, { [key]: defaults[key as keyof typeof defaults] }); await capture(lab, defaults);
      await expect(lab.getByRole('alert')).toHaveCount(0); await expect(control).toHaveAttribute('aria-invalid', 'false');
      await expect(control).not.toHaveAttribute('aria-describedby', /.+/); await expect(questions(lab).locator('input:checked')).toHaveCount(0);
    }
  }
  await edit(lab, { positionScale: '' }); await edit(lab, { f2: 2 }); await invalid(lab, 'positionScale');
  await edit(lab, { positionScale: .5 }); await invalid(lab, 'f2');
  await edit(lab, { f2: .25, q1: '' }); await edit(lab, { o1: 0 }); await invalid(lab, 'q1');
  await edit(lab, { q1: 1 }); const recovered = await capture(lab, { ...defaults, o1: 0 }); await graded(lab, recovered);
  await edit(lab, { biasEOS: '' }); await invalid(lab, 'biasEOS');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await capture(lab, defaults);
  for (const [key, value] of Object.entries(defaults)) await expect(field(lab, key)).toHaveValue(show(value));
});
test('IV59 native keyboard, disclosures, table scrolling and touch targets — UNRUN', async ({ page, isMobile }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const lab = await openLab(page, 'IV-59', slug), record = await capture(lab, defaults);
  await answerAll(lab, record);
  for (const details of await lab.locator('[data-control-group],[data-decoder-block-storage],[data-decoder-root-storage]').all()) await open(details);
  await expect(questions(lab).locator('input:checked')).toHaveCount(5);
  for (const key of Object.keys(defaults)) { await field(lab, key).focus(); await expect(field(lab, key)).toBeFocused(); }
  const scroll = lab.locator('[data-decoder-tensor="decoder_block1_n1_Statistics"] .table-scroll');
  await expect(scroll).toHaveAttribute('tabindex', '0'); await expect(scroll).toHaveAttribute('role', 'region');
  expect(await scroll.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
  await scroll.evaluate(node => { node.scrollLeft = 0; }); await scroll.focus(); await scroll.press('ArrowRight');
  await expect.poll(() => scroll.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  const regions = await lab.locator('.decoder-view .table-scroll').evaluateAll(nodes => nodes.map(node => ({
    label: node.getAttribute('aria-label'), caption: node.querySelector('caption')?.textContent, tab: node.getAttribute('tabindex'), role: node.getAttribute('role'),
  })));
  for (const region of regions) { expect(region.label).toBeTruthy(); expect(region.caption).toBe(region.label); expect(region.tab).toBe('0'); expect(region.role).toBe('region'); }
  for (const target of await lab.locator('.lab-controls input,.lab-controls select,button,summary,.answer-option').all()) {
    const box = await target.boundingBox(); expect(box).not.toBeNull(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  await field(lab, 'token0').focus(); await field(lab, 'token0').press('ArrowDown');
  const changed = await capture(lab, { ...defaults, token0: 98 }); await expect(field(lab, 'token0')).toHaveValue('98'); await graded(lab, changed);
  await field(lab, 'positionScale').focus(); await field(lab, 'positionScale').press('ControlOrMeta+A'); await field(lab, 'positionScale').press('Backspace');
  await invalid(lab, 'positionScale'); await field(lab, 'positionScale').pressSequentially('0.25');
  await capture(lab, { ...defaults, token0: 98, positionScale: .25 });
  const reset = lab.getByRole('button', { name: 'Reset example', exact: true });
  if (isMobile) await reset.tap(); else { await reset.focus(); await reset.press('Enter'); }
  const restored = await capture(lab, defaults); await selected(lab, restored, 0);
  await lab.getByRole('button', { name: 'Next step', exact: true }).focus(); await lab.getByRole('button', { name: 'Next step', exact: true }).press('Enter');
  await selected(lab, await capture(lab, defaults), 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
test('IV59 three required viewports, explicit shared themes and observable reduced motion — UNRUN', async ({ page }) => {
  const lab = await openLab(page, 'IV-59', slug);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport); const themes: string[] = [];
    for (let i = 0; i < 2; i++) {
      await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter');
      const record = await capture(lab, defaults), theme = await page.locator('html').getAttribute('data-theme');
      expect(['light', 'dark']).toContain(theme); themes.push(theme!);
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme!);
      await expect(page.locator('html')).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 30, 32)' : 'rgb(246, 242, 233)');
      await expect(lab).toHaveCSS('background-color', theme === 'dark' ? 'rgb(30, 40, 42)' : 'rgb(255, 253, 247)');
      await expect(lab.locator('[data-decoder-recommendation]')).toContainText(`nextTokenId=${show(record.outputs.nextTokenId)}`);
      for (const details of await lab.locator('[data-control-group],[data-decoder-block-storage],[data-decoder-root-storage]').all()) await open(details);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (viewport.width === 390) {
        expect(await lab.locator('.lab-controls').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
        expect(await lab.locator('.decoder-view .operation-flow').first().evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(1);
      }
    }
    expect(new Set(themes).size).toBe(2);
  }
  const probe = lab.locator('[data-decoder-tensor="decoder_block1_n1_Statistics"] .table-scroll');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await probe.evaluate(node => node.setAttribute('data-iv59-motion-probe', ''));
  const style = await page.addStyleTag({ content: '[data-iv59-motion-probe]{transition-duration:2s;animation-name:iv59-motion-probe;animation-duration:3s;scroll-behavior:smooth}' });
  try {
    await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv59-motion-probe');
    await expect(probe).toHaveCSS('animation-duration', '3s'); await expect(probe).toHaveCSS('scroll-behavior', 'smooth');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await capture(lab, defaults);
    await expect(probe).toHaveCSS('transition-duration', '0s'); await expect(probe).toHaveCSS('animation-name', 'none');
    await expect(probe).toHaveCSS('animation-duration', '0s'); await expect(probe).toHaveCSS('scroll-behavior', 'auto');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-name', 'iv59-motion-probe');
  } finally {
    await probe.evaluate(node => node.removeAttribute('data-iv59-motion-probe')); await style.evaluate(node => node.parentNode?.removeChild(node));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
});
test('IV59 actual mount, root/subpath routes, real prerequisites and TWO full Python bodies — UNRUN', async ({ page, baseURL }) => {
  if (!baseURL) throw Error('Owner must configure root or /neural-networks/ BOOK_TEST_URL.');
  const base = new URL(baseURL), externalRequests: string[] = [];
  page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) externalRequests.push(url.href); });
  const lab = await openLab(page, 'IV-59', slug); await capture(lab, defaults);
  await expect(page.locator('[data-lesson="IV-59"]')).toHaveCount(1); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Decoder-Only Transformer Anatomy');
  expect(new URL(page.url()).pathname).toBe(new URL(`chapters/${slug}/`, base).pathname);
  const prose = page.locator('.lesson-prose');
  for (const [id, target] of [['IV-43', 'end-to-end-tiny-language-model-objective'], ['IV-47', 'complete-autoregressive-generation-trace']]) {
    const link = prose.getByRole('link', { name: new RegExp(`^${id}`) }).first(); await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', new URL(`chapters/${target}/`, base).pathname);
  }
  for (const [id, target, origin] of [
    ['II.9', 'matrix-vector', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['II.10', 'matrix-composition', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['VII.6', 'logits-softmax', process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/'],
    ['III-16', 'softmax-regression', process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/'],
    ['III-41', 'composition-learned-representations', process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/'],
  ]) {
    const link = prose.getByRole('link', { name: new RegExp(`^${id.replace('.', '\\.')}`) }).first();
    await expect(link).toBeVisible(); await expect(link).toHaveAttribute('href', new URL(`chapters/${target}/`, origin.endsWith('/') ? origin : origin + '/').href);
  }
  const panels = prose.locator('details.python-source'); await expect(panels).toHaveCount(2);
  for (const [i, name] of ['decoder_reference.py', 'iv59.py'].entries()) {
    const panel = panels.nth(i); await open(panel); const code = panel.locator('code.language-python');
    await expect(code).toBeVisible(); expect(await code.textContent()).toBe(readFileSync(resolve(ROOT, 'code/python/p15', name), 'utf8'));
    await expect(panel.locator('pre')).toHaveAttribute('tabindex', '0');
  }
  await expect(prose.locator('.exercises fieldset')).toHaveCount(5); expect(externalRequests).toEqual([]);
  await page.goto('contents/'); await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-59');
  const chapter = page.getByRole('link', { name: 'Decoder-Only Transformer Anatomy', exact: true });
  await expect(chapter).toHaveAttribute('href', new URL(`chapters/${slug}/`, base).pathname); await chapter.click();
  await capture(page.locator('[data-lesson="IV-59"]'), defaults);
});
test('IV59 installed edition reloads and recomputes its own complete root offline — UNRUN', async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Owner must serve the complete production edition at BOOK_TEST_URL.');
  const lab = await openLab(page, 'IV-59', slug); await capture(lab, defaults);
  // Same installed-edition boundary as platform/shell.spec.ts; no dev-server fallback.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  const online = await capture(lab, defaults);
  await context.setOffline(true);
  try {
    await page.reload(); const offline = await capture(lab, defaults);
    expect(transport(offline)).toBe(transport(online));
    const state = { ...defaults, ...zeroBranches, token1: 512, positionScale: 0, biasEOS: 2 };
    await edit(lab, state); const changed = await capture(lab, state);
    expect(values(changed, 'TokenIds')).toEqual([97, 512]); expect(changed.outputs.nextTokenId).toBe(512);
    await graded(lab, changed);
    const panels = page.locator('.lesson-prose details.python-source'); await expect(panels).toHaveCount(2);
    for (const [i, name] of ['decoder_reference.py', 'iv59.py'].entries()) {
      await open(panels.nth(i)); expect(await panels.nth(i).locator('code.language-python').textContent()).toBe(readFileSync(resolve(ROOT, 'code/python/p15', name), 'utf8'));
    }
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await capture(lab, defaults);
  } finally { await context.setOffline(false); }
});
