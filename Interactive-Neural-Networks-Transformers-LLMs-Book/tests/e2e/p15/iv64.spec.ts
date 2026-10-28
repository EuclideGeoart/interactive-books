// SOURCE ONLY — HARD FluxGeo hold. Every scenario and subprocess below is UNRUN.
// Run later against BOTH installed production editions: BOOK_TEST_URL=/ and /neural-networks/.
import { test, expect, type Locator, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { transport } from '../../unit/p13/float_support';

// No model/UI/reference runtime import; the complete actual DOM is the only positive baseline.
test.setTimeout(240_000);
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'inference-systems-throughput-and-latency';
const defaults = { B: 1, L: 2, T: 3, D: 2, M: 4, Hq: 2, Hkv: 1, F: 8, V: 8, weightBits: 16, kvBits: 16 };
type State = typeof defaults;
type Scalar = number | boolean;
interface Frame { id: string; label: string; equation: string; explanation: string; inputs: Record<string, number>; outputs: Record<string, number> }
interface Tensor { id: string; shape: number[]; axes: string[]; dtype: string; values: Scalar[]; provenance: string; precision: number }
interface Record64 { status: 'defined'; outputs: Record<string, number>; steps: Frame[]; tensors: Tensor[]; texts: Record<string, string | string[]> }
const rawKeys = Object.keys(defaults);
const ids = ['iv64-counts-versus-time', 'iv64-dense-allowed-shape', 'iv64-batch-shared-weights', 'iv64-g3-d2-selection', 'iv64-current-whole-planner'];
const show = (value: Scalar) => Object.is(value, -0) ? '-0' : String(value);
const field = (lab: Locator, key: string) => lab.locator(`#IV-64-${key}`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const tensor = (r: Record64, suffix: string) => r.tensors.find(t => t.id === `systems_${suffix}`)!;
const values = (r: Record64, suffix: string) => tensor(r, suffix).values as number[];
async function load(page: Page) {
  await page.goto(`chapters/${slug}/`);
  const lab = page.locator('.lesson-lab[data-lesson="IV-64"]');
  await expect(lab).toHaveCount(1); await expect(lab).toBeVisible();
  await lab.locator('xpath=ancestor::astro-island[1][not(@ssr)]').waitFor({state:'attached'});
  return lab; // Deliberately no Reset: initial NOT_MEASURED must be observable.
}
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) { await details.locator(':scope > summary').focus(); await details.locator(':scope > summary').press('Enter'); }
}
async function edit(lab: Locator, patch: Record<string, number | string>) {
  for (const [key, value] of Object.entries(patch)) {
    if (key === 'weightBits' || key === 'kvBits') await field(lab, key).selectOption(String(value));
    else await field(lab, key).fill(typeof value === 'number' ? show(value) : value);
  }
}
async function capture(lab: Locator, expected: State): Promise<Record64> {
  await expect(lab.locator('[data-iv64-root]')).toHaveCount(1);
  for (const selector of ['.trace-start', '.tensor-inspector', '[data-iv64-storage]', '[data-iv64-operations]']) await open(lab.locator(selector));
  const packet = await lab.evaluate(element => {
    const text = (node: Element | null): string => { if (!node) throw Error('Missing IV64 evidence'); return node.textContent ?? ''; };
    const scalar = (node: Element | null): number | boolean => {
      const raw = text(node); if (raw === 'true' || raw === 'false') return raw === 'true';
      if (!raw.trim() || !Number.isFinite(Number(raw))) throw Error('Invalid DOM scalar');
      return Number(raw); // '-0' remains -0. Booleans remain booleans.
    };
    const map = (dl: Element | null): Record<string, number> => {
      if (!dl) throw Error('Missing complete numeric map');
      const pairs = [...dl.querySelectorAll(':scope > div')].map(row => {
        const value = scalar(row.querySelector('dd')); if (typeof value !== 'number') throw Error('Boolean numeric operand');
        return [text(row.querySelector('dt')), value] as const;
      });
      if (new Set(pairs.map(([key]) => key)).size !== pairs.length) throw Error('Duplicate numeric key');
      return Object.fromEntries(pairs);
    };
    const unique = (selector: string) => {
      const nodes = element.querySelectorAll(selector); if (nodes.length !== 1) throw Error(`Nonunique ${selector}`); return nodes[0];
    };
    if (element.querySelector('[role="alert"]')) throw Error('Unavailable DOM cannot be a defined witness');
    unique('[data-iv64-root]');
    const state = map(unique('.trace-start').querySelector('dl'));
    const inspector = unique('details.tensor-inspector');
    const metadata = inspector.querySelectorAll(':scope > dl.text-metadata');
    if (metadata.length !== 2) throw Error('Missing full root output/text maps');
    const outputs = map(metadata[0]);
    const textRows = [...metadata[1].querySelectorAll(':scope > div')];
    if (new Set(textRows.map(row => text(row.querySelector('dt')))).size !== textRows.length) throw Error('Duplicate text key');
    const texts = Object.fromEntries(textRows.map(row => {
      const value: unknown = JSON.parse(text(row.querySelector('dd.saved-text')));
      if (typeof value !== 'string' && !(Array.isArray(value) && value.every(v => typeof v === 'string'))) throw Error('Invalid text metadata type');
      return [text(row.querySelector('dt')), value];
    }));
    const steps = [...unique('[data-iv64-operations]').querySelectorAll(':scope > article[data-iv64-step]')].map(node => {
      const lists = node.querySelectorAll('.operation-flow dl'); if (lists.length !== 2) throw Error('Incomplete frame operands');
      return { id: node.getAttribute('data-iv64-step')!, label: text(node.querySelector('[data-iv64-step-label]')), equation: text(node.querySelector('[data-iv64-step-equation]')), explanation: text(node.querySelector('[data-iv64-step-explanation]')), inputs: map(lists[0]), outputs: map(lists[1]) };
    });
    // Original-order tensors ONLY from the unique fallback; teaching previews/house copies are excluded here.
    const tensors = [...unique('[data-iv64-storage]').querySelectorAll(':scope > article[data-iv64-tensor]')].map(node => {
      const id = node.getAttribute('data-iv64-tensor')!, cells = [...node.querySelectorAll('[data-iv64-cell]')];
      for (const [index, cell] of cells.entries()) if (cell.getAttribute('data-storage-index') !== String(index) || cell.getAttribute('data-iv64-cell') !== `${id}:${index}`) throw Error('Wrong tensor storage order');
      const precision = node.getAttribute('data-iv64-precision'); if (precision === null) throw Error('Missing precision');
      return { id, shape: JSON.parse(node.getAttribute('data-iv64-shape')!), axes: JSON.parse(node.getAttribute('data-iv64-axes')!), dtype: node.getAttribute('data-iv64-dtype')!, values: cells.map(scalar), provenance: text(node.querySelector('[data-iv64-provenance]')), precision: Number(precision) };
    });
    return { state, record: { status: 'defined', outputs, steps, tensors, texts } };
  }) as { state: State; record: Record64 };
  // WHOLE verification precedes every numeric, projection, quiz, copy or inventory assertion.
  const query = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT, 'oracle/p15/iv64_exact.py'), '--verify', '-'], {
    cwd: ROOT, input: transport(packet), encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 60_000,
  });
  expect(query.error).toBeUndefined(); expect(query.status, query.stderr || query.stdout).toBe(0);
  const report = JSON.parse(query.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-64', scope: 'complete-ordered-public-record', frames: packet.record.steps.length, tensors: packet.record.tensors.length, outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length });
  expect(Object.keys(packet.state)).toEqual(rawKeys); expect(transport(packet.state)).toBe(transport(expected));
  expect(Object.keys(packet.record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  return packet.record;
}
async function projected(lab: Locator, r: Record64, state: State) {
  expect(r.steps).toHaveLength(68 + state.Hq + state.T + 3 * state.D);
  expect(r.tensors).toHaveLength(state.D === 0 ? 32 : 33);
  expect(r.tensors.reduce((sum, t) => sum + t.values.length, 0)).toBe(353 + state.Hq + 3 * state.T + 34 * state.D);
  expect(Object.keys(r.outputs)).toHaveLength(274 + state.Hq + 2 * state.T + 38 * state.D);
  expect(Object.keys(r.texts)).toHaveLength(29); expect(r.texts.rawFields).toEqual(rawKeys);
  expect(r.texts.timingStatus).toBe('NOT_MEASURED'); expect(Object.hasOwn(r, 'natives')).toBe(false);
  const primary = [...r.texts.analyticalFields as string[], 'oneRowChecksum', 'threeRowChecksum', 'frames', 'tensorCount'];
  const aliases: string[] = [];
  for (const s of r.steps) {
    expect(Object.keys(s)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(s.outputs)) { const alias = `${s.id}_${key}`; aliases.push(alias); expect(Object.is(r.outputs[alias], value)).toBe(true); }
  }
  expect(Object.keys(r.outputs)).toEqual([...primary, ...aliases]);
  for (const t of r.tensors) expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
  await open(lab.locator('[data-iv64-raw]'));
  expect(await lab.locator('[data-iv64-raw-field]').evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-iv64-raw-field'), n.textContent]))).toEqual(rawKeys.map(key => [key, show(state[key as keyof State])]));
  expect(await lab.locator('[data-iv64-summary]').evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-iv64-summary'), n.textContent]))).toEqual((r.texts.analyticalFields as string[]).map(key => [key, show(r.outputs[key])]));
  expect(await lab.locator('[data-iv64-head]').allTextContents()).toEqual(values(r, 'HeadToGroup').map(show));
  await expect(lab.locator('[data-iv64-absence]')).toHaveText(r.texts.appendAbsence as string);
  const ledgers = [['ParameterLedger', 'parameterFields'], ['WeightLedger', 'weightFields'], ['CacheLedger', 'cacheFields'], ['CausalRows', 'causalFields'], ['PrefillCounts', 'prefillFields'], ...(state.D > 0 ? [['AppendRows', 'appendFields']] : []), ['AppendTotals', 'appendTotalFields'], ['ScratchLedger', 'scratchFields']];
  for (const [suffix, fields] of ledgers) {
    const columns = r.texts[fields] as string[];
    expect(await lab.locator(`[data-iv64-ledger-row^="${suffix}:"] [data-iv64-ledger-cell]`).evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-iv64-ledger-cell'), n.textContent]))).toEqual(values(r, suffix).map((value, i) => [`${suffix}:${Math.floor(i / columns.length)}:${columns[i % columns.length]}`, show(value)]));
  }
  for (const rows of [1, 3]) {
    const preview = lab.locator(`[data-iv64-preview="${rows}"]`); await open(preview);
    const selected = r.tensors.filter(t => t.id.startsWith(`systems_toy${rows}_`));
    expect(selected).toHaveLength(11);
    expect(await preview.locator('[data-iv64-preview-cell]').evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-iv64-preview-cell'), n.textContent]))).toEqual(selected.flatMap(t => t.values.map((value, index) => [`${t.id}:${index}`, show(value)])));
    await expect(preview).toContainText(`saved checksum ${show(r.outputs[rows === 1 ? 'oneRowChecksum' : 'threeRowChecksum'])}`);
  }
  // Every house duplicate is checked only AFTER the independent whole fallback has been admitted.
  const copies = await lab.locator('.tensor-inspector > .tensor').evaluateAll(nodes => nodes.map(node => ({ id: node.querySelector('h3')!.textContent, metadata: node.querySelector(':scope > p')!.textContent, cells: [...node.querySelectorAll('tbody tr')].map(row => [row.querySelector('th')!.textContent, row.querySelector('td')!.textContent]) })));
  expect(copies).toEqual(r.tensors.map(t => ({ id: t.id, metadata: `${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · ${t.dtype} · precision ${t.precision} · ${t.provenance}`, cells: t.values.map((value, index) => [String(index), show(value)]) })));
}
async function selected(lab: Locator, r: Record64, index: number) {
  const s = r.steps[index], trace = lab.locator('.trace');
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', s.id);
  await expect(lab.locator('[data-selected-step]')).toHaveText(s.label);
  await expect(trace.locator(':scope > .equation')).toHaveText(s.equation);
  await expect(trace.locator(':scope > p').nth(1)).toHaveText(s.explanation);
  for (const [i, side] of (['inputs', 'outputs'] as const).entries()) expect(await trace.locator('.operation-flow dl').nth(i).locator(':scope > div').evaluateAll(nodes => nodes.map(n => [n.querySelector('dt')!.textContent, n.querySelector('dd')!.textContent]))).toEqual(Object.entries(s[side]).map(([key, value]) => [key, show(value)]));
  await expect(lab.locator('[data-iv64-operations] [aria-current="step"]')).toHaveAttribute('data-iv64-step', s.id);
  const live = lab.locator('[data-iv64-live]'); await expect(live).toHaveAttribute('aria-live', 'polite'); await expect(live).toHaveAttribute('aria-atomic', 'true');
  await expect(live).toContainText(`Selected saved step ${s.id}. ${s.label}. Equation: ${s.equation}. ${s.explanation} Inputs: ${Object.entries(s.inputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}. Outputs: ${Object.entries(s.outputs).map(([key, value]) => `${key}=${show(value)}`).join('; ')}.`);
  await expect(live).toContainText(`prefill/append/total MAC ${r.outputs.prefillMAC}/${r.outputs.appendMAC}/${r.outputs.totalMAC}`);
}
async function graded(lab: Locator, r: Record64, state: State) {
  expect(await questions(lab).evaluateAll(nodes => nodes.map(n => n.getAttribute('data-question')))).toEqual(ids);
  const answers = [0, 1, 2, 0, state.D === 0 ? 0 : state.Hkv < state.Hq ? 1 : 2];
  const current = rawKeys.map(key => `${key}=${show(state[key as keyof State])}`).join(', ');
  await expect(questions(lab).nth(4).locator('legend')).toContainText(`Current WHOLE saved planner: ${current}.`);
  for (const key of r.texts.analyticalFields as string[]) await expect(questions(lab).nth(4).locator('legend')).toContainText(`${key}=${show(r.outputs[key])}`);
  for (let i = 0; i < 5; i++) {
    const q = questions(lab).nth(i), radios = q.getByRole('radio'); await expect(radios).toHaveCount(3);
    for (let choice = 0; choice < 3; choice++) {
      await expect(radios.nth(choice)).toHaveAttribute('name', `IV-64-${ids[i]}`); await radios.nth(choice).check();
      await expect(q.getByRole('status')).toContainText(choice === answers[i] ? /^Correct\. / : /^Try again\. /);
      expect((await q.getByRole('status').textContent())!.length).toBeGreaterThan(120);
    }
    await radios.nth(answers[i]).check();
  }
}
async function absent(lab: Locator) {
  for (const selector of ['[data-iv64-root]', '[data-iv64-storage]', '[data-iv64-operations]', '[data-iv64-timing]', '.tensor-inspector', '.trace', '.exercises']) await expect(lab.locator(selector)).toHaveCount(0);
  for (const key of rawKeys) await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true');
}

interface TimingCapture { status: string; reports: { rows: number; title: string; identity: string; trials: Record<string, number>[]; fields: Record<string, number> }[] }
async function timingCapture(lab: Locator): Promise<TimingCapture> {
  return lab.locator('[data-iv64-timing]').evaluate(panel => {
    const text = (node: Element | null) => { if (!node) throw Error('Missing timing evidence'); return node.textContent ?? ''; };
    const numeric = (node: Element | null) => { const raw = text(node); if (!raw.trim() || !Number.isFinite(Number(raw))) throw Error('Invalid saved timing scalar'); return Number(raw); };
    return { status: text(panel.querySelector('[data-iv64-timing-status]')), reports: [...panel.querySelectorAll('[data-iv64-timing-report]')].map(report => {
      const rows = Number(report.getAttribute('data-iv64-timing-report'));
      return { rows, title: text(report.querySelector('h4')), identity: text(report.querySelector('[data-iv64-timing-identity]')),
        trials: [...report.querySelectorAll('[data-iv64-timing-trial]')].map((trial, i) => {
          if (trial.getAttribute('data-iv64-timing-trial') !== `${rows}:${i}`) throw Error('Trial order changed');
          return Object.fromEntries(['beginMs', 'endMs', 'durationMs', 'checksum'].map(key => [key, numeric(trial.querySelector(`[data-iv64-timing-trial-field="${rows}:${i}:${key}"]`))]));
        }),
        fields: Object.fromEntries(['medianMs', 'unitsPerSecond', 'rowEvaluationsPerSecond', 'amortizedMsPerUnit', 'unitsPerTrial', 'warmupUnits', 'trialCount', 'totalUnits', 'totalRowEvaluations'].map(key => [key, numeric(report.querySelector(`[data-iv64-timing-field="${rows}:${key}"]`))])),
      };
    }) };
  });
}
function revision(capture: TimingCapture): number {
  const match = capture.status.match(/Settings revision (\d+)\./); if (!match) throw Error('Missing actual settings revision'); return Number(match[1]);
}
async function measure(lab: Locator, rows: 1 | 3): Promise<TimingCapture> {
  await lab.locator(`[data-iv64-measure="${rows}"]`).click();
  await expect(lab.locator('[data-iv64-timing-status]')).toHaveText(/^(COMPLETE|UNAVAILABLE)\./, { timeout: 10_000 });
  const captured = await timingCapture(lab);
  const report = captured.reports.find(r => r.rows === rows);
  if (captured.status.startsWith('UNAVAILABLE.')) {
    expect(captured.status).toContain('The fixed trial was below clock resolution. No zero-duration rate is reported.');
    expect(report).toBeUndefined(); // These cases make no repeated action for the same preset.
  } else {
    expect(report).toBeDefined(); expect(report!.title).toBe(`${rows}-row MLP: current completed action`);
    expect(report!.identity).toContain(`Algorithm iv64-mlp-ordered-fold-v1; complete batch rows ${rows}; revision ${revision(captured)}; provenance LOCAL_BROWSER.`);
    expect(report!.identity).toContain('descriptive provenance is not hardware attestation');
    expect(report!.identity).not.toContain('SYNTHETIC_HARNESS'); expect(report!.trials).toHaveLength(3);
    let previousEnd = 0;
    for (const trial of report!.trials) {
      expect(Object.keys(trial)).toEqual(['beginMs', 'endMs', 'durationMs', 'checksum']);
      expect([trial.beginMs, trial.endMs, trial.durationMs, trial.checksum].every(Number.isFinite)).toBe(true);
      expect(trial.beginMs).toBeGreaterThanOrEqual(previousEnd); expect(trial.endMs).toBeGreaterThan(trial.beginMs);
      expect(trial.durationMs).toBe(trial.endMs - trial.beginMs); expect(trial.checksum).toBe(rows === 1 ? 384 : 1536); previousEnd = trial.endMs;
    }
    const f = report!.fields, median = report!.trials.map(t => t.durationMs).sort((a, b) => a - b)[1];
    expect(f).toEqual({ medianMs: median, unitsPerSecond: 128000 / median, rowEvaluationsPerSecond: (128000 / median) * rows, amortizedMsPerUnit: median / 128, unitsPerTrial: 128, warmupUnits: 2, trialCount: 3, totalUnits: 386, totalRowEvaluations: 386 * rows });
    expect([f.medianMs, f.unitsPerSecond, f.rowEvaluationsPerSecond, f.amortizedMsPerUnit].every(v => Number.isFinite(v) && v > 0)).toBe(true);
  }
  await expect(lab.locator('[data-iv64-cancel]')).toBeDisabled();
  await expect(lab.locator('[data-iv64-measure="1"]')).toBeEnabled(); await expect(lab.locator('[data-iv64-measure="3"]')).toBeEnabled();
  // Future artifact is an ACTUAL saved DOM observation, never a numeric baseline or hardware attestation.
  await test.info().attach(`iv64-local-${rows}-row-action`, { body: Buffer.from(transport(captured)), contentType: 'application/json' });
  return captured;
}

test('IV64 initial raw11 complete root and NOT_MEASURED without mount autorun — UNRUN', async ({ page }) => {
  const lab = await load(page), r = await capture(lab, defaults);
  await projected(lab, r, defaults);
  expect([r.steps.length, r.tensors.length, r.tensors.reduce((n, t) => n + t.values.length, 0), Object.keys(r.outputs).length, Object.keys(r.texts).length]).toEqual([79, 33, 432, 358, 29]);
  expect((await lab.locator('.lab-controls input,.lab-controls select').evaluateAll(nodes => nodes.map(n => n.getAttribute('name'))))).toEqual(rawKeys);
  for (const key of rawKeys.slice(0, 9)) await expect(field(lab, key)).toHaveAttribute('step', '1');
  for (const key of ['weightBits', 'kvBits']) expect(await field(lab, key).locator('option').evaluateAll(nodes => nodes.map(n => [(n as HTMLOptionElement).value, n.textContent]))).toEqual(['8', '16', '32'].map(v => [v, `${v} bits per scalar`]));
  const initial = await timingCapture(lab); expect(initial).toEqual({ status: 'NOT_MEASURED. Settings revision 0.', reports: [] });
  await expect(lab.locator('[data-iv64-timing-trial-field],[data-iv64-timing-field],[data-iv64-timing-identity]')).toHaveCount(0);
  await expect(lab.locator('[data-iv64-cancel]')).toBeDisabled();
  await lab.locator('#IV-64-trace').selectOption('78'); await capture(lab, defaults); await graded(lab, r, defaults);
  expect(await timingCapture(lab)).toEqual(initial); // Seek, evidence capture and grades never start timing.
});

test('IV64 every control actually changes a complete independent record and Reset restores it — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults);
  for (const [key, value] of Object.entries({ B: 2, L: 3, T: 4, D: 1, M: 6, Hq: 1, Hkv: 2, F: 9, V: 9, weightBits: 8, kvBits: 32 })) {
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
    const state = { ...defaults, [key]: value }; await edit(lab, { [key]: value });
    const r = await capture(lab, state); await projected(lab, r, state); await graded(lab, r, state);
    expect((await timingCapture(lab)).status).toMatch(/^STALE\./); expect((await timingCapture(lab)).reports).toEqual([]);
  }
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await projected(lab, await capture(lab, defaults), defaults);
  await expect(lab.locator('.exercises input:checked')).toHaveCount(0);
});

test('IV64 default hand counts and TWO append folds retain all components — UNRUN', async ({ page }) => {
  const lab = await load(page), r = await capture(lab, defaults); await projected(lab, r, defaults);
  expect(['d', 'J', 'parameters', 'weightBytes', 'prefillCacheBytes', 'finalCacheBytes', 'prefillDenseCells', 'prefillAllowedCells', 'prefillMAC', 'appendMAC', 'totalMAC', 'matrixFLOPs', 'prefillScratchBytes', 'finalScratchBytes'].map(k => r.outputs[k])).toEqual([2, 2, 256, 512, 48, 80, 36, 24, 912, 656, 1568, 3136, 576, 224]);
  expect(values(r, 'AppendRows')).toEqual([1, 4, 16, 320, 32, 32, 64, 208, 784, 16, 320, 2, 5, 20, 336, 40, 40, 80, 224, 816, 36, 656]);
  expect(values(r, 'AppendTotals')).toEqual([36, 36, 9, 512, 72, 72, 656]);
  for (const id of ['systems_append_1', 'systems_append_2', 'systems_appendClosed']) {
    const i = r.steps.findIndex(s => s.id === id); expect(i).toBeGreaterThanOrEqual(0); await lab.locator('#IV-64-trace').selectOption(String(i)); await selected(lab, r, i);
  }
});

test('IV64 D0 real zero aggregate and absent append tensor survive whole-root grading — UNRUN', async ({ page }) => {
  const lab = await load(page), state = { ...defaults, D: 0 }; await capture(lab, defaults); await edit(lab, { D: 0 });
  const r = await capture(lab, state); await projected(lab, r, state); await graded(lab, r, state);
  expect([r.steps.length, r.tensors.length, Object.keys(r.outputs).length]).toEqual([73, 32, 282]);
  expect(r.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(364);
  expect(values(r, 'AppendTotals')).toEqual([0, 0, 0, 0, 0, 0, 0]);
  expect(r.outputs.finalCacheBytes).toBe(r.outputs.prefillCacheBytes); expect(r.outputs.finalScratchBytes).toBe(r.outputs.prefillScratchBytes); expect(r.outputs.totalMAC).toBe(912);
  expect(r.steps.some(s => /^systems_(append_\d|cache_append_|scratch_append_)/.test(s.id))).toBe(false);
  await expect(lab.locator('[data-iv64-tensor="systems_AppendRows"],[data-iv64-ledger-row^="AppendRows:"]')).toHaveCount(0);
  await expect(lab.locator('[data-iv64-absence]')).toContainText('AppendRows and last-append detail are absent');
});

test('IV64 B2 shares weights while work cache and scratch double — UNRUN', async ({ page }) => {
  const lab = await load(page); const a = await capture(lab, defaults); const state = { ...defaults, B: 2 }; await edit(lab, { B: 2 }); const b = await capture(lab, state);
  await projected(lab, b, state); expect(b.outputs.weightBytes).toBe(512);
  for (const key of ['prefillCacheBytes', 'finalCacheBytes', 'totalMAC', 'prefillScratchBytes', 'finalScratchBytes']) expect(b.outputs[key]).toBe(2 * a.outputs[key]);
  expect([b.outputs.finalCacheBytes, b.outputs.totalMAC]).toEqual([160, 3136]); await graded(lab, b, state);
});

test('IV64 MHA endpoint and contiguous GQA retain independent query paths — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults); await edit(lab, { Hkv: 2 });
  const mha = { ...defaults, Hkv: 2 }, a = await capture(lab, mha); await projected(lab, a, mha); await graded(lab, a, mha);
  expect([a.outputs.weightBytes, a.outputs.prefillCacheBytes, a.outputs.finalCacheBytes, a.outputs.totalMAC, a.outputs.prefillDenseCells, a.outputs.prefillAllowedCells]).toEqual([576, 96, 160, 1728, 36, 24]);
  const gqa = { ...defaults, Hq: 4, Hkv: 2 }; await edit(lab, { Hq: 4 }); const b = await capture(lab, gqa); await projected(lab, b, gqa);
  expect(values(b, 'HeadToGroup')).toEqual([0, 0, 1, 1]); await graded(lab, b, gqa);
  await edit(lab, { Hkv: 1, Hq: 1 }); const single = { ...defaults, Hq: 1 }; await graded(lab, await capture(lab, single), single);
});

test('IV64 bits change only disclosed payload assumptions and preserve all toy WORDs — UNRUN', async ({ page }) => {
  const lab = await load(page), original = await capture(lab, defaults);
  for (const bits of [8, 32]) {
    const state = { ...defaults, weightBits: bits, kvBits: bits }; await edit(lab, { weightBits: bits, kvBits: bits }); const r = await capture(lab, state); await projected(lab, r, state);
    expect(r.outputs.weightBytes).toBe(512 * bits / 16); expect(r.outputs.finalCacheBytes).toBe(80 * bits / 16); expect(r.outputs.totalMAC).toBe(1568); expect(r.outputs.prefillScratchBytes).toBe(576); expect(r.outputs.metadataBytes).toBe(0);
    expect(transport(r.tensors.filter(t => t.id.startsWith('systems_toy')))).toBe(transport(original.tensors.filter(t => t.id.startsWith('systems_toy'))));
  }
});

test('IV64 simultaneous upper bound keeps every frame cell and output without truncation — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults);
  const state = { B: 4, L: 4, T: 16, D: 8, M: 16, Hq: 4, Hkv: 4, F: 32, V: 32, weightBits: 32, kvBits: 32 };
  await edit(lab, state); const r = await capture(lab, state); await projected(lab, r, state); await graded(lab, r, state);
  expect([r.steps.length, r.tensors.length, r.tensors.reduce((n, t) => n + t.values.length, 0), Object.keys(r.outputs).length]).toEqual([112, 33, 677, 614]);
  expect(['parameters', 'weightBytes', 'prefillDenseCells', 'appendScoreCells', 'prefillMAC', 'appendMAC', 'totalMAC', 'matrixFLOPs', 'prefillCacheBytes', 'finalCacheBytes', 'prefillScratchBytes', 'finalScratchBytes', 'prefillAccountedBytes', 'finalAccountedBytes'].map(k => r.outputs[k])).toEqual([8704, 34816, 16384, 10496, 688128, 362496, 1050624, 2101248, 32768, 49152, 69632, 5376, 137216, 89344]);
  expect(Math.max(...r.tensors.map(t => t.values.length))).toBe(144);
});

test('IV64 G3 D2 selection differs from forwarding the final selection D3 — UNRUN', async ({ page }) => {
  const lab = await load(page), a = await capture(lab, defaults); expect([a.outputs.selectedOutputsWithoutEOS, a.outputs.finalHistory, a.outputs.finalCacheBytes, a.outputs.totalMAC]).toEqual([3, 5, 80, 1568]);
  await edit(lab, { D: 3 }); const state = { ...defaults, D: 3 }, b = await capture(lab, state); await projected(lab, b, state); await graded(lab, b, state);
  expect([b.outputs.finalHistory, b.outputs.finalCacheBytes, b.outputs.totalMAC]).toEqual([6, 96, 1920]); expect(b.outputs.totalMAC - a.outputs.totalMAC).toBe(352);
});

test('IV64 complete one and three row MLP evidence preserves +0 -0 every product partial and copy — UNRUN', async ({ page }) => {
  const lab = await load(page), r = await capture(lab, defaults); await projected(lab, r, defaults);
  expect(values(r, 'toy1_Y')).toEqual([1, 2]); expect(values(r, 'toy3_Y')).toEqual([1, 2, 0, 3, 2, 4]);
  expect([r.outputs.oneRowChecksum, r.outputs.threeRowChecksum]).toEqual([3, 12]);
  expect(values(r, 'toy1_WorkCounts')).toEqual([8, 8, 2, 2]); expect(values(r, 'toy3_WorkCounts')).toEqual([24, 24, 6, 6]);
  for (const [suffix, index] of [['toy1_Affine2', 7], ['toy3_Affine1', 32], ['toy3_Affine2', 7], ['toy3_Affine2', 47]] as const) {
    expect(Object.is(values(r, suffix)[index], -0)).toBe(true);
    await expect(lab.locator(`[data-iv64-cell="systems_${suffix}:${index}"]`)).toHaveText('-0');
    await expect(lab.locator(`[data-iv64-preview-cell="systems_${suffix}:${index}"]`)).toHaveText('-0');
  }
  for (const id of ['systems_toy1_a2_0_0_1', 'systems_toy3_a1_1_1_0', 'systems_toy3_a2_2_0_1']) {
    const i = r.steps.findIndex(s => s.id === id); expect(Object.is(r.steps[i].outputs.product, -0)).toBe(true);
    await lab.locator('#IV-64-trace').selectOption(String(i)); await selected(lab, r, i);
    await expect(lab.locator(`[data-iv64-operand="${id}:outputs:product"]`)).toHaveText('-0');
  }
  expect(Object.is(values(r, 'toy3_Y')[2], 0)).toBe(true);
  expect(values(r, 'toy3_ChecksumFolds')).toEqual([0, 1, 1, 1, 2, 3, 3, 0, 3, 3, 3, 6, 6, 2, 8, 8, 4, 12]);
});

test('IV64 exactly five graders stay whole-root independent across every cursor — UNRUN', async ({ page }) => {
  const lab = await load(page), state = { ...defaults, B: 2, D: 3, Hkv: 2 }; await capture(lab, defaults); await edit(lab, state);
  const r = await capture(lab, state); await graded(lab, r, state);
  const prompt = await questions(lab).nth(4).locator('legend').textContent(), before = transport(r);
  const i = r.steps.findIndex(s => s.id === 'systems_toy3_a2_1_0_1');
  for (const cursor of [0, i, r.steps.length - 1]) {
    await lab.locator('#IV-64-trace').selectOption(String(cursor)); await selected(lab, r, cursor);
    expect(transport(await capture(lab, state))).toBe(before); await expect(questions(lab).nth(4).locator('legend')).toHaveText(prompt!);
    await expect(lab.locator('.exercises input:checked')).toHaveCount(0); await graded(lab, r, state);
  }
  await open(lab.locator('[data-iv64-raw]')); await expect(lab.locator('.exercises input:checked')).toHaveCount(5);
  await edit(lab, { D: 0 }); const d0 = { ...state, D: 0 }, zero = await capture(lab, d0); await expect(lab.locator('.exercises input:checked')).toHaveCount(0); await graded(lab, zero, d0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await capture(lab, defaults); await expect(lab.locator('.exercises input:checked')).toHaveCount(0);
});

test('IV64 every actual frame selected detail speech and aliases remain exact — UNRUN', async ({ page }) => {
  const lab = await load(page), r = await capture(lab, defaults), whole = transport(r);
  for (let i = 0; i < r.steps.length; i++) { await lab.locator('#IV-64-trace').selectOption(String(i)); await selected(lab, r, i); }
  await expect(lab.getByRole('button', { name: 'Next step', exact: true })).toBeDisabled();
  await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await selected(lab, r, r.steps.length - 2);
  await lab.locator('#IV-64-trace').selectOption('0'); await expect(lab.getByRole('button', { name: 'Previous step', exact: true })).toBeDisabled();
  await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await selected(lab, r, 1);
  expect(transport(await capture(lab, defaults))).toBe(whole);
});

test('IV64 fraction empty and range drafts withhold every projection and recover — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults);
  for (const [key, bad] of [['B', '1.5'], ['D', '-1'], ['T', '0'], ['F', '33'], ['V', '1'], ['M', '17'], ['L', ''], ['Hq', '0'], ['Hkv', '5']]) {
    await edit(lab, { [key]: bad }); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
    await edit(lab, { [key]: defaults[key as keyof State] }); const r = await capture(lab, defaults); await projected(lab, r, defaults);
    expect((await timingCapture(lab)).reports).toEqual([]);
  }
});

test('IV64 incompatible sharing and divisibility fail closed then recover without repaired heads — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults);
  for (const [patch, reason] of [[{ M: 5 }, 'M must be divisible by Hq.'], [{ Hkv: 3 }, 'Hkv must be no greater than Hq.'], [{ M: 6, Hq: 3, Hkv: 2 }, 'Hq must be divisible by Hkv.']] as const) {
    await edit(lab, patch); await expect(lab.getByRole('alert')).toHaveText(`INVALID_INPUT: ${reason}`); await absent(lab);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await capture(lab, defaults);
  }
});

test('IV64 D=-0 is VALUE zero while inactive bit menus still validate — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults); await edit(lab, { D: '-0' });
  const state = { ...defaults, D: -0 }, r = await capture(lab, state); await projected(lab, r, state); await graded(lab, r, state);
  expect(Object.is(values(r, 'RawState')[3], -0)).toBe(true); expect(r.outputs.appendMAC).toBe(0);
  for (const key of ['weightBits', 'kvBits']) {
    // Real native missing selection: no invented menu option or producer API is introduced.
    await field(lab, key).evaluate(node => { (node as HTMLSelectElement).selectedIndex = -1; node.dispatchEvent(new Event('change', { bubbles: true })); });
    await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
    await field(lab, key).selectOption('16'); await capture(lab, state);
  }
});

test('IV64 explicit one and three row LOCAL_BROWSER actions save honest reports or resolution absence — UNRUN', async ({ page }) => {
  const lab = await load(page), r = await capture(lab, defaults), pure = transport(r);
  const one = await measure(lab, 1), three = await measure(lab, 3);
  expect(revision(three)).toBe(revision(one)); expect(three.reports.map(r => r.rows)).toEqual([...one.reports.map(r => r.rows), ...(three.status.startsWith('COMPLETE.') ? [3] : [])]);
  if (one.reports.length) {
    const prior = three.reports.find(r => r.rows === 1)!;
    expect({ ...prior, title: one.reports[0].title }).toEqual(one.reports[0]); expect(prior.title).toBe('1-row MLP: prior completed observation at this same settings revision');
  }
  expect(transport(await capture(lab, defaults))).toBe(pure);
  // No expected elapsed milliseconds, minimum performance, preset ratio or tokens/s assertion.
});

test('IV64 cursor disclosures and grading preserve timing revision and complete saved observations — UNRUN', async ({ page }) => {
  const lab = await load(page), r = await capture(lab, defaults); await measure(lab, 1); await measure(lab, 3);
  const saved = await timingCapture(lab);
  for (const cursor of [0, 12, r.steps.length - 1]) {
    await lab.locator('#IV-64-trace').selectOption(String(cursor)); await selected(lab, r, cursor); await graded(lab, r, defaults);
    await lab.locator('[data-iv64-preview="3"] > summary').press('Enter'); await open(lab.locator('[data-iv64-preview="3"]'));
    expect(await timingCapture(lab)).toEqual(saved); expect(transport(await capture(lab, defaults))).toBe(transport(r));
  }
});

test('IV64 valid RAW edit drops BOTH current reports and does not rerun timing — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults); await measure(lab, 1); await measure(lab, 3); const before = await timingCapture(lab);
  await edit(lab, { B: 2 }); const state = { ...defaults, B: 2 }, r = await capture(lab, state); await projected(lab, r, state);
  const after = await timingCapture(lab); expect(after.status).toMatch(/^STALE\./); expect(revision(after)).toBe(revision(before) + 1); expect(after.reports).toEqual([]);
  await expect(lab.locator('[data-iv64-timing-report],[data-iv64-timing-trial-field],[data-iv64-timing-field]')).toHaveCount(0);
  await graded(lab, r, state); expect(await timingCapture(lab)).toEqual(after);
});

test('IV64 invalid RAW draft drops BOTH reports while projection is absent and recovery stays STALE — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults); await measure(lab, 1); await measure(lab, 3); const before = await timingCapture(lab);
  await edit(lab, { B: '' }); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
  await edit(lab, { B: 1 }); await capture(lab, defaults); const after = await timingCapture(lab);
  expect(after.status).toMatch(/^STALE\./); expect(revision(after)).toBe(revision(before) + 2); expect(after.reports).toEqual([]);
  await expect(lab.locator('[data-iv64-timing-field],[data-iv64-timing-trial-field]')).toHaveCount(0);
});

test('IV64 Reset invalidates BOTH reports even when raw defaults were unchanged — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults); await measure(lab, 1); await measure(lab, 3); const before = await timingCapture(lab);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const r = await capture(lab, defaults); await projected(lab, r, defaults);
  const after = await timingCapture(lab); expect(after.status).toMatch(/^STALE\./); expect(revision(after)).toBe(revision(before) + 1); expect(after.reports).toEqual([]);
  await expect(lab.locator('.exercises input:checked')).toHaveCount(0); await expect(lab.locator('#IV-64-trace')).toHaveValue('0');
});

test('IV64 cancellation is claimed ONLY when actual RUNNING is observable — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults);
  // Arm before the real click: RUNNING may render and finish before click() returns.
  const observation = await lab.locator('[data-iv64-timing]').evaluateHandle(panel => {
    const state = { done: false, observed: false, failed: false, error: undefined as unknown };
    const measure = panel.querySelector<HTMLButtonElement>('[data-iv64-measure="3"]')!;
    let started = false;
    const markStarted = () => { started = true; };
    measure.addEventListener('click', markStarted, { capture: true, once: true });
    const observer = new MutationObserver(() => {
      if (!started) return;
      try {
        const status = panel.querySelector('[data-iv64-timing-status]')!.textContent ?? '';
        if (!status.startsWith('RUNNING.')) {
          if (/^(COMPLETE|UNAVAILABLE|CANCELLED|STALE)\./.test(status)) throw Error('Actual action ended without observed rendered RUNNING');
          return;
        }
        const buttons = [...panel.querySelectorAll<HTMLButtonElement>('[data-iv64-measure]')], cancel = panel.querySelector<HTMLButtonElement>('[data-iv64-cancel]')!;
        if (buttons.length !== 2 || buttons.some(b => !b.disabled) || cancel.disabled) throw Error('Actual RUNNING action wiring is inconsistent');
        observer.disconnect();
        cancel.click(); state.observed = true; state.done = true;
      } catch (error) {
        observer.disconnect(); state.error = error; state.failed = true; state.done = true;
      }
    });
    observer.observe(panel, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['disabled'] });
    return { state, disconnect: () => { observer.disconnect(); measure.removeEventListener('click', markStarted, true); } };
  });
  try {
    await lab.locator('[data-iv64-measure="3"]').click();
    await expect.poll(() => observation.evaluate(({ state }) => state.done)).toBe(true);
    const observed = await observation.evaluate(({ state }) => { if (state.failed) throw state.error; return state.observed; });
    expect(observed).toBe(true);
  } finally {
    await observation.evaluate(({ disconnect }) => disconnect()); await observation.dispose();
  }
  await expect(lab.locator('[data-iv64-timing-status]')).toHaveText(/^CANCELLED\./); await expect(lab.locator('[data-iv64-timing-report]')).toHaveCount(0);
  await capture(lab, defaults); await expect(lab.locator('[data-iv64-timing-status]')).toHaveText(/^CANCELLED\./); await expect(lab.locator('[data-iv64-cancel]')).toBeDisabled();
  await test.info().attach('iv64-observed-cancellation', { body: Buffer.from(transport(await timingCapture(lab))), contentType: 'application/json' });
});

test('IV64 native keyboard controls radios replay and disclosure focus — UNRUN', async ({ page }) => {
  const lab = await load(page); await capture(lab, defaults);
  await field(lab, 'B').focus(); await field(lab, 'B').press('ArrowUp'); await expect(field(lab, 'B')).toHaveValue('2');
  const state = { ...defaults, B: 2 }, r = await capture(lab, state);
  await field(lab, 'weightBits').focus(); await field(lab, 'weightBits').press('ArrowDown'); await expect(field(lab, 'weightBits')).toHaveValue('32');
  const bits = { ...state, weightBits: 32 }; await capture(lab, bits);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).focus(); await lab.getByRole('button', { name: 'Reset example', exact: true }).press('Enter');
  const reset = await capture(lab, defaults); await lab.locator('#IV-64-trace').focus(); await lab.locator('#IV-64-trace').press('End'); await selected(lab, reset, reset.steps.length - 1);
  await lab.locator('#IV-64-trace').press('Home'); await selected(lab, reset, 0);
  await questions(lab).first().getByRole('radio').first().focus(); await questions(lab).first().getByRole('radio').first().press('Space');
  await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
  await questions(lab).first().getByRole('radio').first().press('ArrowRight'); await expect(questions(lab).first().getByRole('radio').nth(1)).toBeChecked(); await expect(questions(lab).first().getByRole('status')).toContainText('Try again.');
  const summary = lab.locator('[data-iv64-preview="3"] > summary'); await summary.focus(); await expect(summary).toBeFocused();
  expect(await summary.evaluate(node => Number.parseFloat(getComputedStyle(node).outlineWidth))).toBeGreaterThanOrEqual(3);
  const before = await lab.locator('[data-iv64-preview="3"]').getAttribute('open'); await summary.press('Enter'); expect(await lab.locator('[data-iv64-preview="3"]').getAttribute('open')).not.toBe(before);
  expect(r.outputs.weightBytes).toBe(512);
});

test('IV64 three viewports two explicit themes 44px targets named scroll and touch — UNRUN', async ({ page, isMobile }) => {
  const lab = await load(page); await capture(lab, defaults);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    const themes: string[] = [];
    for (let i = 0; i < 2; i++) {
      await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter');
      const r = await capture(lab, defaults); await projected(lab, r, defaults);
      const theme = (await page.locator('html').getAttribute('data-theme'))!; themes.push(theme); expect(['light', 'dark']).toContain(theme);
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
      await expect(page.locator('html')).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 30, 32)' : 'rgb(246, 242, 233)');
      await expect(lab).toHaveCSS('background-color', theme === 'dark' ? 'rgb(30, 40, 42)' : 'rgb(255, 253, 247)');
      for (const target of await lab.locator('.lab-controls input,.lab-controls select,button,summary,.answer-option').all()) {
        if (!await target.isVisible()) continue; const box = await target.boundingBox(); expect(box).not.toBeNull(); expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
      }
      const regions = lab.locator('.iv64-view .table-scroll');
      for (const region of await regions.all()) {
        await expect(region).toHaveAttribute('role', 'region'); await expect(region).toHaveAttribute('tabindex', '0'); expect((await region.getAttribute('aria-label'))!.length).toBeGreaterThan(0);
        await expect(region.locator('caption')).toHaveCount(1); expect(await region.locator('th[scope="col"]').count()).toBeGreaterThan(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const scrolling = lab.locator('[data-iv64-ledger-row="ScratchLedger:0"]').locator('xpath=ancestor::div[@role="region"]');
      await scrolling.focus(); await expect(scrolling).toBeFocused(); await expect(scrolling).toHaveCSS('overflow-x', 'auto');
      if (viewport.width === 390) {
        expect(await scrolling.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true);
        await scrolling.evaluate(node => { node.scrollLeft = 0; }); await scrolling.press('ArrowRight');
        await expect.poll(() => scrolling.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
      }
    }
    expect(new Set(themes).size).toBe(2);
  }
  if (isMobile) {
    expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await questions(lab).first().locator('.answer-option').first().tap(); await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');
    await lab.getByRole('button', { name: 'Reset example', exact: true }).tap(); await capture(lab, defaults); await expect(lab.locator('.exercises input:checked')).toHaveCount(0);
  } else test.info().annotations.push({ type: 'touch', description: 'Native touch branch is deferred to configured mobile-light/mobile-dark projects.' });
});

test('IV64 reduced motion suppresses an actual CSS motion probe without changing evidence — UNRUN', async ({ page }) => {
  const lab = await load(page), r = await capture(lab, defaults); const probe = lab.locator('[data-iv64-storage] [data-iv64-tensor="systems_RawState"] .table-scroll');
  await probe.evaluate(node => node.setAttribute('data-iv64-motion-probe', ''));
  const style = await page.addStyleTag({ content: '[data-iv64-motion-probe]{transition-duration:2s;animation-name:iv64-probe;animation-duration:3s;scroll-behavior:smooth}' });
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await expect(probe).toHaveCSS('transition-duration', '2s'); await expect(probe).toHaveCSS('animation-duration', '3s');
    await page.emulateMedia({ reducedMotion: 'reduce' }); expect(transport(await capture(lab, defaults))).toBe(transport(r));
    await expect(probe).toHaveCSS('transition-duration', '0s'); await expect(probe).toHaveCSS('animation-name', 'none'); await expect(probe).toHaveCSS('animation-duration', '0s'); await expect(probe).toHaveCSS('scroll-behavior', 'auto');
  } finally { await probe.evaluate(node => node.removeAttribute('data-iv64-motion-probe')); await style.evaluate(node => node.parentNode?.removeChild(node)); await page.emulateMedia({ reducedMotion: 'no-preference' }); }
});

async function pythonPanels(prose: Locator) {
  const panels = prose.locator('details.python-source'); await expect(panels).toHaveCount(3);
  for (const [i, path] of ['code/python/p15/decoder_reference.py', 'code/python/p15/systems_reference.py', 'code/python/p15/iv64.py'].entries()) {
    await open(panels.nth(i)); await expect(panels.nth(i).locator('pre')).toHaveAttribute('tabindex', '0');
    // Full text equality, including every line/comment/check; no imports or execution of Python.
    expect(await panels.nth(i).locator('pre > code.language-python').textContent()).toBe(readFileSync(resolve(ROOT, path), 'utf8'));
  }
}

test('IV64 root or subpath edition has ONE island THREE full Python panels and real external II III links — UNRUN', async ({ page, baseURL }) => {
  if (!baseURL) throw Error('Supply production BOOK_TEST_URL at / or /neural-networks/.');
  const base = new URL(baseURL); expect(['/', '/neural-networks/']).toContain(base.pathname);
  const lab = await load(page); await capture(lab, defaults); const prose = page.locator('.lesson-prose');
  expect(new URL(page.url()).pathname).toBe(new URL(`chapters/${slug}/`, base).pathname);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inference Systems: Throughput and Latency');
  await expect(lab.locator('xpath=ancestor::astro-island')).toHaveCount(1); await expect(prose.locator('astro-island')).toHaveCount(1); await expect(prose.locator('.exercises fieldset')).toHaveCount(5);
  for (const [id, path] of [['IV-50', 'kv-cache-memory-latency-and-invalidation'], ['IV-61', 'multi-query-and-grouped-query-attention'], ['IV-63', 'quantization-and-numerical-approximation']]) {
    await expect(prose.getByRole('link', { name: new RegExp(`^${id} —`) })).toHaveAttribute('href', new URL(`chapters/${path}/`, base).pathname);
  }
  const ii = process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/', iii = process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/';
  for (const [id, path, origin] of [['II.4', 'vector-dot-product', ii], ['II.10', 'matrix-composition', ii], ['VIII.1', 'floating-point-representation', ii], ['III-02', 'samples-features-labels-targets', iii], ['III-41', 'composition-learned-representations', iii], ['III-39', 'reproducibility-numerical-reliability', iii]]) {
    const url = new URL(`chapters/${path}/`, origin.endsWith('/') ? origin : `${origin}/`);
    await expect(prose.getByRole('link', { name: new RegExp(`^${id.replace('.', '\\.')} —`) })).toHaveAttribute('href', url.href); expect(url.origin).not.toBe(base.origin);
  }
  await pythonPanels(prose); await page.goto('contents/'); await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-64');
  const link = page.getByRole('link', { name: 'Inference Systems: Throughput and Latency', exact: true }); await expect(link).toHaveAttribute('href', new URL(`chapters/${slug}/`, base).pathname); await link.click(); await capture(lab, defaults);
  await test.info().attach('iv64-production-edition-base', { body: Buffer.from(base.href), contentType: 'text/plain' });
});

test('IV64 installed production edition reloads and recomputes offline without external runtime — UNRUN', async ({ page, context, baseURL }) => {
  if (!baseURL) throw Error('Supply production BOOK_TEST_URL at / or /neural-networks/.'); const base = new URL(baseURL);
  const external: string[] = []; page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) external.push(url.href); });
  const lab = await load(page); await capture(lab, defaults); await pythonPanels(page.locator('.lesson-prose'));
  await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  expect(new URL(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)).pathname).toBe(base.pathname);
  const online = await capture(lab, defaults); expect(external).toEqual([]); await context.setOffline(true);
  try {
    await page.reload(); expect(await page.evaluate(() => navigator.onLine)).toBe(false); const offline = await capture(lab, defaults); expect(transport(offline)).toBe(transport(online));
    for (const state of [{ ...defaults, B: 2 }, { ...defaults, D: 0 }, { ...defaults, Hkv: 2 }]) { await edit(lab, state); const r = await capture(lab, state); await projected(lab, r, state); await graded(lab, r, state); }
    await edit(lab, { B: '' }); await absent(lab); await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); await capture(lab, defaults); await pythonPanels(page.locator('.lesson-prose'));
    // Offline is a real installed browser path; this explicit measurement still accepts resolution absence.
    await measure(lab, 1); expect(external).toEqual([]); expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  } finally { await context.setOffline(false); }
});
