// SOURCE ONLY — every check UNRUN under the FluxGeo hold. Owner clearance required.
import { test as base, expect, type Locator } from '@playwright/test';
import { sourceSignatureProcess } from '../../support/source-signature-process';
import { createHash } from 'node:crypto';
import { launchAsync } from '../../support/python-process';
import { admitDefinedCapture } from '../../support/iv66-admission-receipts';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openLab } from '../p01/support';
import { transport } from '../../unit/p13/float_support';
import type { DefinedTextResult, TextState } from '../../../src/parts/p09/model/text';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const slug = 'from-text-to-output-full-stack-llm-capstone';
const rawKeys = ['text', 'merges', 'outputs', 'positionScale', 'q1', 'k1', 'v1', 'o1', 'f1', 'q2', 'k2', 'v2', 'o2', 'f2', 'biasA', 'biasB', 'biasAB', 'biasABAB', 'biasEOS'];
const defaults: TextState = { text: 'ab', merges: 1, outputs: 2, positionScale: .5, q1: 1, k1: 1, v1: 1, o1: .5, f1: .5, q2: 1, k2: 1, v2: 1, o2: .25, f2: .25, biasA: 0, biasB: 0, biasAB: 0, biasABAB: 0, biasEOS: 0 };
const zeroOutputs = { o1: 0, f1: 0, o2: 0, f2: 0 };
const questionIds = ['iv66-id-row', 'iv66-bpe', 'iv66-position', 'iv66-whole-stop', 'iv66-limits'];
const show = (value: unknown) => Object.is(value, -0) ? '-0' : String(value);
const vector = (values: unknown[]) => `[${values.map(show).join(', ')}]`;
const entries = (values: Record<string, number>) => Object.entries(values).map(([key, value]) => `${key}=${show(value)}`).join('; ');
const field = (lab: Locator, key: string) => lab.locator(`#IV-66-${key}`);
const questions = (lab: Locator) => lab.locator('.exercises > fieldset[data-question]');
const frame = (r: DefinedTextResult, id: string) => { const item = r.steps.find(s => s.id === id); if (!item) throw Error(`Missing admitted frame ${id}`); return item; };
const tensor = (r: DefinedTextResult, id: string) => { const item = r.tensors.find(t => t.id === id); if (!item) throw Error(`Missing admitted tensor ${id}`); return item; };
const values = (r: DefinedTextResult, suffix: string) => tensor(r, `capstone_${suffix}`).values;
const selections = (r: DefinedTextResult) => r.steps.filter(s => /^capstone_forward[01]_select$/.test(s.id));
async function open(details: Locator) {
  if (await details.getAttribute('open') === null) { await details.locator(':scope > summary').focus(); await details.locator(':scope > summary').press('Enter'); }
}
async function edit(lab: Locator, patch: TextState) {
  for (const [key, value] of Object.entries(patch)) await field(lab, key).fill(typeof value === 'number' ? show(value) : value);
}
type RegisterCleanup = Parameters<typeof launchAsync>[5];
type Packet = { state: TextState; record: DefinedTextResult };
type Verify = (packet: unknown) => Promise<Awaited<ReturnType<typeof verifyWire>>>;
const oracleArgs = [resolve(ROOT, 'oracle/p15/iv66_exact.py'), '--verify', '-'];
const oracleTimeout = 180_000, oracleBuffer = 16 * 1024 * 1024;
async function sourceSignature(registerCleanup: RegisterCleanup): Promise<string> {
  const { stdout, stderr } = await sourceSignatureProcess(ROOT, registerCleanup);
  expect(stderr).toBe(''); expect(stdout).toMatch(/^[0-9a-f]{64}$/); return stdout;
}
async function verifyWire(wire: string, registerCleanup: RegisterCleanup) {
  // Ordinary original packet, its OWN saved native leaves; never --self-check or a generated baseline.
  const query = await launchAsync(oracleArgs, wire, ROOT, oracleTimeout, oracleBuffer, registerCleanup);
  expect(query.error, query.stderr || query.stdout).toBeUndefined();
  expect(query.signal, query.stderr || query.stdout).toBeNull();
  expect(query.stdinError, query.stderr || query.stdout).toBeUndefined();
  expect([0, 1], query.stderr || query.stdout).toContain(query.status);
  const report = JSON.parse(query.stdout);
  if (query.status === 1) {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
    expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-66');
    expect(typeof report.code).toBe('string'); expect(typeof report.reason).toBe('string');
  }
  return { query, report };
}
const test = base.extend<{ admission: { capture: (lab: Locator) => Promise<Packet>; verify: Verify } }>({
  admission: [async ({}, use, testInfo) => {
    const receipts = new Map<string, string>(), cleanups: (() => Promise<void>)[] = [];
    const registerCleanup: RegisterCleanup = cleanup => { cleanups.push(cleanup); };
    const binding = () => ({ python: process.env.BOOK_PYTHON || 'python3', args: ['-E', ...oracleArgs], cwd: ROOT,
      timeout: oracleTimeout, maxBuffer: oracleBuffer,
      environment: createHash('sha256').update(JSON.stringify(process.env)).digest('hex') });
    const frozenBinding = transport(binding());
    let before: string | undefined;
    const failures: unknown[] = [];
    try {
      expect(testInfo.config.workers).toBe(1); expect(testInfo.config.fullyParallel).toBe(false);
      before = await sourceSignature(registerCleanup);
      // shortcut: endpoint signatures miss transient/external writers; receipts require the owner's exclusive freeze.
      const assertBinding = () => { expect(transport(binding()), 'Python/environment/options changed during admission').toBe(frozenBinding); };
      const verify: Verify = packet => { assertBinding(); return verifyWire(transport(packet), registerCleanup); };
      await use({
        capture: lab => { assertBinding(); return capture(lab, receipts, async wire => {
          assertBinding(); const { query } = await verifyWire(wire, registerCleanup);
          expect(query.status, query.stderr || query.stdout).toBe(0); return query.stdout;
        }); },
        // Fault and damaged-packet callers ALWAYS run the actual full oracle.
        verify,
      });
    } catch (error) { failures.push(error); } finally {
      const cleanupResults = await Promise.allSettled(cleanups.map(cleanup => cleanup()));
      receipts.clear();
      try {
        if (before !== undefined) {
          const after = await sourceSignature(registerCleanup);
          await testInfo.attach('iv66-admission-freeze', { contentType: 'application/json', body: JSON.stringify({
            before, after, binding: JSON.parse(frozenBinding),
            invocation: { project: testInfo.project.name, edition: testInfo.project.use.baseURL, retry: testInfo.retry, repeat: testInfo.repeatEachIndex },
            roles: { capture: 'fresh actual DOM only; successful defined packets only; test-local exact wire/report strings',
              oracle: 'ordinary independent iv66_exact --verify; own witnesses; no test source/dependency/callback writers',
              ownerPremises: 'REQUIRED, not attested by endpoint hashes: exclusive frozen campaign: oracle entry/A/five supports, interpreter/stdlib/site, paths/cwd and installed production build; CPU locks held; no concurrent source/fault-repair authors',
              scope: 'equivalent numerical/projection evidence only; invocation/audit/resource-failure counts change; endpoint equality cannot exclude transient writers' },
          }, null, 2) });
          expect(after, 'Source drift invalidates all receipts and this campaign').toBe(before);
          expect(transport(binding()), 'Python/environment/options drift invalidates this campaign').toBe(frozenBinding);
        }
      } catch (error) { failures.push(error); } finally {
        // Includes the after-signature child; teardown also runs after callback timeout.
        const finalResults = await Promise.allSettled(cleanups.map(cleanup => cleanup()));
        for (const result of [...cleanupResults, ...finalResults]) if (result.status === 'rejected') failures.push(result.reason);
        const errors = [...new Set(failures)];
        if (errors.length === 1) throw errors[0];
        if (errors.length > 1) throw new AggregateError(errors, 'IV66 source-signature/fixture cleanup failures.', { cause: errors[0] });
      }
    }
  }, { scope: 'test', timeout: 150_000 }],
});
async function capture(lab: Locator, receipts: Map<string, string>, submit: (wire: string) => Promise<string>): Promise<Packet> {
  await expect(lab.locator('[data-iv66-root]')).toHaveCount(1);
  for (const selector of ['.trace-start', '.tensor-inspector', '[data-iv66-storage]', '[data-iv66-operations]']) await open(lab.locator(selector));
  const actual = await lab.evaluate(element => {
    const one = (parent: Element, selector: string): Element => {
      const nodes = parent.querySelectorAll(selector); if (nodes.length !== 1) throw Error(`Missing/nonunique evidence ${selector}`); return nodes[0];
    };
    const text = (node: Element) => node.textContent ?? '';
    const attribute = (node: Element, key: string) => { const value = node.getAttribute(key); if (value === null || value === '') throw Error(`Missing ${key}`); return value; };
    const unique = (keys: string[]) => { if (keys.some(key => !key) || new Set(keys).size !== keys.length) throw Error('Empty/duplicate evidence key'); };
    const scalar = (raw: string): number | boolean => {
      if (raw === 'true' || raw === 'false') return raw === 'true';
      if (!/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(raw) || !Number.isFinite(Number(raw))) throw Error('Malformed/nonfinite saved scalar');
      return Number(raw); // Preserve native -0. Boolean cells stay Boolean.
    };
    const numeric = (raw: string) => { const value = scalar(raw); if (typeof value !== 'number') throw Error('Boolean numeric operand'); return value; };
    const map = (dl: Element) => {
      const pairs = [...dl.querySelectorAll(':scope > div')].map(row => [text(one(row, ':scope > dt')), numeric(text(one(row, ':scope > dd')))] as const);
      unique(pairs.map(([key]) => key)); return Object.fromEntries(pairs);
    };
    one(element, '[data-iv66-root]'); if (element.querySelector('[role="alert"]')) throw Error('Unavailable input cannot be captured as defined');
    const controls = [...element.querySelectorAll('textarea[name],.lab-controls input[type="number"]')];
    unique(controls.map(node => attribute(node, 'name')));
    const state = Object.fromEntries(controls.map(node => [attribute(node, 'name'), node.tagName === 'TEXTAREA' ? (node as HTMLTextAreaElement).value : numeric((node as HTMLInputElement).value)]));
    const savedPairs = [...one(element, '.trace-start > dl.text-metadata').querySelectorAll(':scope > div')].map(row => {
      const key = text(one(row, ':scope > dt')), raw = text(one(row, ':scope > dd'));
      const value: unknown = key === 'text' ? JSON.parse(raw) : numeric(raw);
      if (key === 'text' && typeof value !== 'string') throw Error('Saved prompt is not text');
      return [key, value] as const;
    });
    unique(savedPairs.map(([key]) => key)); const savedState = Object.fromEntries(savedPairs);
    const metadata = element.querySelectorAll('.tensor-inspector > dl.text-metadata');
    if (metadata.length !== 2) throw Error('Missing complete output/text maps');
    const outputs = map(metadata[0]);
    const textPairs = [...metadata[1].querySelectorAll(':scope > div')].map(row => {
      const value: unknown = JSON.parse(text(one(row, ':scope > dd')));
      if (typeof value !== 'string' && !(Array.isArray(value) && value.every(item => typeof item === 'string'))) throw Error('Invalid saved text kind');
      return [text(one(row, ':scope > dt')), value] as const;
    });
    unique(textPairs.map(([key]) => key)); const texts = Object.fromEntries(textPairs);
    // Complete namespaces only: previews deliberately repeat saved tensors and frames.
    const steps = [...one(element, '[data-iv66-operations]').querySelectorAll(':scope > article[data-iv66-step]')].map(node => {
      const id = attribute(node, 'data-iv66-step'), lists = node.querySelectorAll('.operation-flow dl');
      if (lists.length !== 2) throw Error('Missing frame operand maps');
      const inputs = map(lists[0]), outputs = map(lists[1]);
      for (const [side, list] of [['inputs', lists[0]], ['outputs', lists[1]]] as const) for (const row of list.querySelectorAll(':scope > div')) {
        const key = text(one(row, ':scope > dt'));
        if (attribute(one(row, ':scope > dd'), 'data-iv66-operand') !== `${id}:${side}:${key}`) throw Error('Wrong operand namespace');
      }
      return { id, label: text(one(node, '[data-iv66-step-label]')), equation: text(one(node, '[data-iv66-step-equation]')), explanation: text(one(node, '[data-iv66-step-explanation]')), inputs, outputs };
    });
    unique(steps.map(s => s.id));
    const tensors = [...one(element, '[data-iv66-storage]').querySelectorAll(':scope > article[data-iv66-tensor]')].map(node => {
      const id = attribute(node, 'data-iv66-tensor'), shape: unknown = JSON.parse(attribute(node, 'data-iv66-shape')), axes: unknown = JSON.parse(attribute(node, 'data-iv66-axes'));
      if (!Array.isArray(shape) || shape.length < 1 || shape.length > 4 || shape.some(d => !Number.isInteger(d) || d < 1 || d > 64)) throw Error('Malformed tensor shape');
      if (!Array.isArray(axes) || axes.length !== shape.length || axes.some(a => typeof a !== 'string' || !a) || new Set(axes).size !== axes.length) throw Error('Malformed tensor axes');
      const dtype = attribute(node, 'data-iv66-dtype'), precision = numeric(attribute(node, 'data-iv66-precision'));
      if (!['float64', 'int32', 'bool'].includes(dtype) || !Number.isInteger(precision) || precision < 0) throw Error('Malformed tensor metadata');
      const cells = [...node.querySelectorAll('[data-iv66-cell]')];
      if (cells.length !== shape.reduce((n, d) => n * d, 1) || cells.length > 4096) throw Error('Incomplete tensor storage');
      for (const [index, cell] of cells.entries()) {
        if (attribute(cell, 'data-iv66-cell') !== `${id}:${index}` || text(one(cell.parentElement!, 'th[scope="row"]')) !== String(index)) throw Error('Duplicate/misordered tensor cell');
      }
      const values = cells.map(cell => scalar(text(cell)));
      if (values.some(value => dtype === 'bool' ? typeof value !== 'boolean' : typeof value !== 'number')) throw Error('Tensor scalar kind mismatch');
      return { id, shape, axes, dtype, values, provenance: text(one(node, '[data-iv66-provenance]')), precision };
    });
    unique(tensors.map(t => t.id));
    return { state, savedState, record: { status: 'defined', outputs, steps, tensors, texts } };
  }) as { state: TextState; savedState: TextState; record: DefinedTextResult };
  // Whole original admission FIRST: no expected state, numeric gold, native reconstruction or grader assertion above.
  const wire = transport({ state: actual.state, record: actual.record });
  await admitDefinedCapture(receipts, wire, submit, reportWire => {
    const report = JSON.parse(reportWire);
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-66', scope: 'complete-ordered-public-record', frames: actual.record.steps.length, tensors: actual.record.tensors.length, outputs: Object.keys(actual.record.outputs).length, texts: Object.keys(actual.record.texts).length });
    expect(Object.keys(actual.state)).toEqual(rawKeys); expect(transport(actual.savedState)).toBe(transport(actual.state));
    expect(actual.record.texts.rawFields).toEqual(rawKeys); expect(actual.record.texts.input).toBe(actual.state.text);
    expect(transport(values(actual.record, 'Raw'))).toBe(transport(rawKeys.slice(1).map(key => key === 'merges' && actual.state[key] === 0 ? 0 : actual.state[key])));
  });
  return { state: actual.state, record: actual.record };
}
function wholeEvidence(r: DefinedTextResult) {
  const raw = values(r, 'Raw');
  return `Raw19: text=${JSON.stringify(r.texts.input)}; ${(r.texts.rawNumericFields as string[]).map((key, i) => `${key}=${show(raw[i])}`).join('; ')}. Prompt IDs ${vector(values(r, 'tokenizer_TargetIDs'))}; logical IDs ${vector(values(r, 'LogicalIds'))}; selected IDs ${vector(values(r, 'SelectedIds'))}; decoded bytes ${vector(values(r, 'DecodedBytes'))}; decoded text ${JSON.stringify(r.texts.decoded)}; stopReason=${r.texts.stopReason}. Complete saved summary: ${(r.texts.summaryFields as string[]).map(key => `${key}=${show(r.outputs[key])}`).join('; ')}. ${selections(r).map(s => `${s.id}: candidates ${entries(s.inputs)}; selected ${entries(s.outputs)}`).join('. ')}.`;
}
async function projected(lab: Locator, r: DefinedTextResult) {
  for (const selector of ['[data-iv66-raw]', '[data-iv66-summary]', '[data-iv66-natives]']) await open(lab.locator(selector));
  await expect(lab.locator('[data-iv66-decoded]')).toHaveText(JSON.stringify(r.texts.decoded));
  await expect(lab.locator('[data-iv66-prompt]')).toHaveText(JSON.stringify(r.texts.input));
  await expect(lab.locator('[data-iv66-logical]')).toHaveText(vector(values(r, 'LogicalIds')));
  await expect(lab.locator('[data-iv66-decoded-bytes]')).toHaveText(vector(values(r, 'DecodedBytes')));
  await expect(lab.locator('[data-iv66-stop]')).toHaveText(r.texts.stopReason as string);
  expect(await lab.locator('[data-iv66-raw-field]').allTextContents()).toEqual([JSON.stringify(r.texts.input), ...values(r, 'Raw').map(show)]);
  expect(await lab.locator('[data-iv66-summary-field]').evaluateAll(nodes => nodes.map(node => [node.getAttribute('data-iv66-summary-field'), node.textContent]))).toEqual((r.texts.summaryFields as string[]).map(key => [key, show(r.outputs[key])]));
  expect(await lab.locator('[data-iv66-readout]').evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll('th,td')].map(cell => cell.textContent)))).toEqual(r.steps.filter(s => /^capstone_forward[01]_readout_/.test(s.id)).map(s => {
    const prefix = s.id.split('_readout_')[0], soft = frame(r, `${prefix}_softmax_${s.inputs.t}`);
    return [s.inputs.t, s.inputs.c, s.inputs.tokenId, soft.inputs[`allowed${s.inputs.c}`], s.outputs.product0, s.outputs.product1, s.outputs.sum, s.outputs.logit, soft.outputs[`p${s.inputs.c}`]].map(show);
  }));
  for (const s of selections(r)) {
    const prefix = s.id.slice(0, -'_select'.length);
    await expect(lab.locator(`[data-iv66-observed="${prefix}"]`)).toHaveText(vector(tensor(r, `${prefix}_ObservedIds`).values));
    await expect(lab.locator(`[data-iv66-selected="${prefix}"]`)).toHaveText(show(s.outputs.tokenId));
    await expect(lab.locator(`[data-iv66-disposition="${prefix}"]`)).toHaveText(`${frame(r, `${prefix}_disposition`).explanation} Actual after IDs ${vector(tensor(r, `${prefix}_AfterIds`).values)}.`);
    for (const block of ['block1', 'block2']) await expect(lab.locator(`[data-iv66-block="${prefix}_${block}"]`)).toHaveCount(1);
  }
  const nativeRows: string[][] = [], tensorIds = r.texts.nativeTensorIds as string[], nativeIds = r.texts.nativeIds as string[], kinds = r.texts.nativeKinds as string[];
  for (let pair = 0; pair < tensorIds.length; pair += 2) {
    const args = tensor(r, tensorIds[pair]), codes = tensor(r, tensorIds[pair + 1]);
    for (let local = 0; local < codes.values.length; local++) {
      const i = nativeRows.length;
      nativeRows.push([String(i), nativeIds[i], kinds[i], show(codes.values[local]), show(args.values[2 * local]), show(args.values[2 * local + 1]), `${args.id} / ${codes.id}; local ${local}`]);
    }
  }
  expect(await lab.locator('[data-iv66-natives] [data-iv66-native]').evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll('th,td')].map(cell => cell.textContent)))).toEqual(nativeRows);
  const inspector = await lab.locator('.tensor-inspector > .tensor').evaluateAll(nodes => nodes.map(node => ({ id: node.querySelector('h3')!.textContent, metadata: node.querySelector(':scope > p')!.textContent, cells: [...node.querySelectorAll('tbody tr')].map(row => [row.querySelector('th')!.textContent, row.querySelector('td')!.textContent]) })));
  expect(inspector).toEqual(r.tensors.map(t => ({ id: t.id, metadata: `${t.axes.map((axis, i) => `${axis}=${t.shape[i]}`).join(' × ')} · ${t.dtype} · precision ${t.precision} · ${t.provenance}`, cells: t.values.map((value, i) => [String(i), show(value)]) })));
  const aliases: string[] = [];
  for (const s of r.steps) {
    expect(Object.keys(s)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    for (const [key, value] of Object.entries(s.outputs)) { aliases.push(`${s.id}_${key}`); expect(Object.is(r.outputs[`${s.id}_${key}`], value)).toBe(true); }
  }
  expect(Object.keys(r.outputs)).toEqual([...(r.texts.summaryFields as string[]), ...aliases]);
  for (const t of r.tensors) expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
}
async function selected(lab: Locator, r: DefinedTextResult, index: number) {
  const s = r.steps[index], trace = lab.locator('.trace');
  await expect(lab.locator('[data-selected-step]')).toHaveAttribute('data-selected-step', s.id);
  await expect(lab.locator('[data-selected-step]')).toHaveText(s.label);
  await expect(trace.locator(':scope > .equation')).toHaveText(s.equation); await expect(trace.locator(':scope > p').nth(1)).toHaveText(s.explanation);
  for (const [i, side] of (['inputs', 'outputs'] as const).entries()) expect(await trace.locator('.operation-flow dl').nth(i).locator(':scope > div').evaluateAll(nodes => nodes.map(node => [node.querySelector('dt')!.textContent, node.querySelector('dd')!.textContent]))).toEqual(Object.entries(s[side]).map(([key, value]) => [key, show(value)]));
  const live = lab.locator('[data-iv66-live]'); await expect(live).toHaveAttribute('aria-live', 'polite'); await expect(live).toHaveAttribute('aria-atomic', 'true');
  const summary = (r.texts.summaryFields as string[]).map(key => `${key}=${show(r.outputs[key])}`).join('; ');
  await expect(live).toHaveText(`Current whole run. Decoded text ${JSON.stringify(r.texts.decoded)}. Selected IDs ${vector(values(r, 'SelectedIds'))}. Stop ${r.texts.stopReason}. ${summary}. Selected saved step ${s.id}. ${s.label}. Equation: ${s.equation}. ${s.explanation} Inputs: ${entries(s.inputs)}. Outputs: ${entries(s.outputs)}.`);
  await expect(lab.locator('[data-iv66-operations] > [aria-current="step"]')).toHaveCount(1);
  await expect(lab.locator('[data-iv66-operations] > [aria-current="step"]')).toHaveAttribute('data-iv66-step', s.id);
}
async function graded(lab: Locator, r: DefinedTextResult) {
  expect(await questions(lab).evaluateAll(nodes => nodes.map(node => node.getAttribute('data-question')))).toEqual(questionIds);
  const { eos, budgetReached, decisions } = r.outputs;
  const d = eos === 1 && budgetReached === 0 && (decisions === 1 || decisions === 2) ? 0 : eos === 0 && budgetReached === 1 && decisions === 1 ? 1 : eos === 0 && budgetReached === 1 && decisions === 2 ? 2 : -1;
  expect(d).toBeGreaterThanOrEqual(0); const answers = [0, 0, 0, d, 0];
  await expect(questions(lab).nth(3).locator('legend')).toHaveText(`4. Current WHOLE saved root, independent of trace selection. ${wholeEvidence(r)} Which stopping account matches this current whole saved run, regardless of the replay cursor?`);
  await expect(questions(lab).nth(3).locator('.answer-option')).toHaveText(['EOS ended the run; the selected EOS contributes no bytes and is never forwarded.', 'The one-decision budget ended the run; its final selected ID is not forwarded.', 'The two-decision budget ended the run; its final selected ID is not forwarded.']);
  const anchors = ['Public IDs name pieces', 'rank 0 creates 256=(97,98)', 'Block 2 consumes the real block-1 feature words', wholeEvidence(r), 'strict-greater scanning keeps 97'];
  for (let i = 0; i < 5; i++) {
    const q = questions(lab).nth(i), radios = q.getByRole('radio'); await expect(radios).toHaveCount(3);
    for (let choice = 0; choice < 3; choice++) {
      await expect(radios.nth(choice)).toHaveAttribute('name', `IV-66-${questionIds[i]}`); await radios.nth(choice).check();
      await expect(q.getByRole('status')).toContainText(choice === answers[i] ? /^Correct\. / : /^Try again\. /); await expect(q.getByRole('status')).toContainText(anchors[i]);
    }
    await radios.nth(answers[i]).check();
  }
}
async function cleared(lab: Locator) { await expect(questions(lab).locator('input:checked')).toHaveCount(0); await expect(questions(lab).getByRole('status')).toHaveCount(0); }
async function absent(lab: Locator) {
  for (const selector of ['[data-iv66-root]', '.numeric-summary', '.trace-start', '.trace', '.tensor-inspector', '.exercises', '[data-iv66-storage]', '[data-iv66-operations]', '[data-iv66-live]']) await expect(lab.locator(selector)).toHaveCount(0);
}
async function pythonPanels(prose: Locator) {
  const panels = prose.locator('details.python-source'); await expect(panels).toHaveCount(6);
  const paths = ['code/python/p09/token_reference.py', 'code/python/p09/bpe_reference.py', 'code/python/p09/iv39.py', 'code/python/p15/decoder_reference.py', 'code/python/p15/capstone_reference.py', 'code/python/p15/iv66.py'];
  for (const [i, path] of paths.entries()) {
    const panel = panels.nth(i); await open(panel); await expect(panel.locator('pre')).toHaveAttribute('tabindex', '0');
    expect(await panel.locator('pre > code.language-python').textContent()).toBe(readFileSync(resolve(ROOT, path), 'utf8'));
  }
}

test('IV66 default complete original DOM admission then full projections and damaged-record rejection — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(8 * oracleTimeout + 300_000); // Fresh N<=8: default + seven damage probes; final exact recapture is a hit; allowance is DOM/freeze work.
  const { capture, verify } = admission;
  const lab = await openLab(page, 'IV-66', slug), actual = await capture(lab), r = actual.record;
  expect(transport(actual.state)).toBe(transport(defaults));
  expect([r.steps.length, r.tensors.length, r.tensors.reduce((n, t) => n + t.values.length, 0), Object.keys(r.outputs).length, Object.keys(r.texts).length, r.outputs.nativeElementaryCalls]).toEqual([317, 257, 1157, 1309, 80, 36]);
  expect(values(r, 'VocabularyIds')).toEqual([97, 98, 256, 257, 512]); expect(values(r, 'SelectedIds')).toEqual([256, 256]); expect(r.texts.decoded).toBe('ababab');
  await projected(lab, r); await selected(lab, r, 0);
  // Each mutation starts only AFTER admission of this actual browser baseline.
  for (const damage of [
    (copy: DefinedTextResult) => { copy.tensors[0].values[2] = .75; },
    (copy: DefinedTextResult) => { copy.tensors[0].provenance += ' damaged'; },
    (copy: DefinedTextResult) => { copy.steps[0].explanation += ' damaged'; },
    (copy: DefinedTextResult) => { copy.texts.decoded = 'invented'; },
    (copy: DefinedTextResult) => { copy.tensors.reverse(); },
    (copy: DefinedTextResult) => { copy.outputs.lastTokenId = 97; },
    (copy: DefinedTextResult) => { const args = tensor(copy, 'capstone_NativeArguments0'); args.values[0] = -1; },
  ]) {
    const copy = structuredClone(r); damage(copy); const rejected = await verify({ state: actual.state, record: copy });
    expect(rejected.query.status, rejected.query.stderr || rejected.query.stdout).toBe(1);
    expect(Object.keys(rejected.report)).toEqual(['status', 'chapter', 'code', 'reason']); expect(rejected.report.status).toBe('verification-failed'); expect(rejected.report.chapter).toBe('IV-66');
  }
  expect(transport((await capture(lab)).record)).toBe(transport(r));
});

test('IV66 every raw19 native control continuous domains and complete reset — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(20 * oracleTimeout + 300_000); // Fresh N<=20: default + nineteen single-control edits; all resets are exact hits; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug); await capture(lab);
  expect(await lab.locator('textarea[name],.lab-controls input[type="number"]').evaluateAll(nodes => nodes.map(node => node.getAttribute('name')))).toEqual(rawKeys);
  await expect(field(lab, 'text')).not.toHaveAttribute('maxlength', /.+/);
  const changes: TextState = { text: 'ba', merges: 2, outputs: 1, positionScale: .375, q1: -.375, k1: .625, v1: -.625, o1: .375, f1: -.375, q2: -.625, k2: .375, v2: .625, o2: -.375, f2: .625, biasA: .375, biasB: -.375, biasAB: .625, biasABAB: -.625, biasEOS: -.375 };
  for (const key of rawKeys) {
    await expect(field(lab, key)).toHaveAttribute('name', key);
    if (key !== 'text') {
      await expect(field(lab, key)).toHaveAttribute('step', ['merges', 'outputs'].includes(key) ? '1' : 'any');
      await expect(field(lab, key)).toHaveAttribute('min', key === 'outputs' ? '1' : ['merges', 'positionScale'].includes(key) ? '0' : key.startsWith('bias') ? '-2' : '-1');
      await expect(field(lab, key)).toHaveAttribute('max', ['merges', 'outputs'].includes(key) || key.startsWith('bias') ? '2' : '1');
    }
    await edit(lab, { [key]: changes[key] }); const changed = await capture(lab);
    expect(transport(changed.state)).toBe(transport({ ...defaults, [key]: changes[key] })); await cleared(lab);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const reset = await capture(lab);
    expect(transport(reset.state)).toBe(transport(defaults)); await selected(lab, reset.record, 0); await cleared(lab);
  }
});

test('IV66 real BPE all three budgets retain rules before-after passes and true roundtrips — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(3 * oracleTimeout + 300_000); // Fresh N<=3: three BPE budgets; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug);
  for (const merges of [0, 1, 2]) {
    await edit(lab, { merges, outputs: 1 }); const r = (await capture(lab)).record;
    expect(values(r, 'tokenizer_SourceBytes')).toEqual([97, 98]); expect(values(r, 'tokenizer_EncodeInitialIDs')).toEqual([97, 98]);
    expect(values(r, 'tokenizer_TargetIDs')).toEqual(merges === 0 ? [97, 98] : [256]);
    expect(values(r, 'tokenizer_TargetDecodedBytes')).toEqual([97, 98]); expect(values(r, 'ActiveMask')).toEqual([true, true, merges >= 1, merges === 2, true]);
    if (merges === 0) {
      expect(r.tensors.some(t => t.id === 'capstone_tokenizer_RuleIDs')).toBe(false); expect(r.texts.capstone_tokenizer_ruleLabels).toEqual([]);
    } else {
      expect(values(r, 'tokenizer_RuleIDs')).toEqual(merges === 1 ? [256] : [256, 257]);
      expect(values(r, 'tokenizer_RuleLeft')).toEqual(merges === 1 ? [97] : [97, 256]); expect(values(r, 'tokenizer_RuleRight')).toEqual(merges === 1 ? [98] : [98, 256]);
      expect(values(r, 'tokenizer_Rule256Bytes')).toEqual([97, 98]);
      if (merges === 2) expect(values(r, 'tokenizer_Rule257Bytes')).toEqual([97, 98, 97, 98]);
      for (let rank = 0; rank < merges; rank++) for (const side of ['Before', 'After']) expect(r.tensors.some(t => t.id === `capstone_tokenizer_EncodeR${rank}${side}`)).toBe(true);
    }
    await expect(lab.locator('[data-iv66-rules]')).toContainText(JSON.stringify(r.texts.capstone_tokenizer_ruleLabels)); await projected(lab, r);
  }
});

test('IV66 separate zero-output worksheet still computes two full blocks all positions and hidden coordinate3 — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(1 * oracleTimeout + 300_000); // Fresh N<=1: one zero-output worksheet; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug); await edit(lab, zeroOutputs); const r = (await capture(lab)).record;
  expect(values(r, 'forward0_Logits')).toEqual([1, 1, 2, 0, 0]); expect(values(r, 'forward1_Logits')).toEqual([1, 1, 2, 0, 0, 1, 1.5, 2.5, .5, 0]);
  expect(values(r, 'forward1_Features')).toEqual([1, 1, 1, 1.5]); expect(values(r, 'LogicalIds')).toEqual([256, 256, 256]); expect(r.texts.decoded).toBe('ababab');
  for (const d of [0, 1]) for (const b of [1, 2]) {
    const prefix = `capstone_forward${d}_block${b}`, T = d + 1;
    expect(r.tensors.filter(t => t.id.startsWith(`${prefix}_`))).toHaveLength(47);
    expect(transport(tensor(r, `${prefix}_Output`).values)).toBe(transport(values(r, `forward${d}_Features`)));
    expect(tensor(r, `${prefix}_ffn_Hidden`).shape).toEqual([1, T, 3]);
    for (let t = 0; t < T; t++) expect(tensor(r, `${prefix}_ffn_Hidden`).values[3 * t + 2]).toBe(0);
  }
  expect(r.outputs.nativeElementaryCalls).toBe(36); await projected(lab, r);
});

test('IV66 nonzero default actual block1 handoff and causal earlier row under changed later token — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(3 * oracleTimeout + 300_000); // Fresh N<=3: default + aa + ab causal captures; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug), r = (await capture(lab)).record;
  for (const d of [0, 1]) {
    expect(transport(values(r, `forward${d}_block1_Output`))).toBe(transport(values(r, `forward${d}_block2_Features`)));
    expect(transport(values(r, `forward${d}_Features`))).toBe(transport(values(r, `forward${d}_block1_Features`)));
  }
  expect(transport(values(r, 'forward1_block1_Output'))).not.toBe(transport(values(r, 'forward1_Features')));
  await edit(lab, { text: 'aa', merges: 0, outputs: 1 }); const aa = (await capture(lab)).record;
  await edit(lab, { text: 'ab' }); const ab = (await capture(lab)).record;
  for (const b of [1, 2]) {
    expect(transport(values(aa, `forward0_block${b}_Output`).slice(0, 2))).toBe(transport(values(ab, `forward0_block${b}_Output`).slice(0, 2)));
    expect(values(ab, `forward0_block${b}_attn_allowed`)).toEqual([true, false, true, true]);
    expect(values(ab, `forward0_block${b}_attn_probabilities`).slice(0, 2)).toEqual([1, 0]);
  }
  expect(transport(values(aa, 'forward0_Logits').slice(0, 5))).toBe(transport(values(ab, 'forward0_Logits').slice(0, 5)));
  expect(transport(values(aa, 'forward0_block2_Output').slice(2))).not.toBe(transport(values(ab, 'forward0_block2_Output').slice(2))); await projected(lab, ab);
});

test('IV66 EOS beats coincident budget and unused budget with no EOS bytes or forward — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(2 * oracleTimeout + 300_000); // Fresh N<=2: two EOS budgets; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug);
  for (const outputs of [1, 2]) {
    await edit(lab, { ...zeroOutputs, outputs, biasAB: -2, biasEOS: 2 }); const r = (await capture(lab)).record;
    expect(values(r, 'forward0_Logits')).toEqual([1, 1, 0, 0, 2]); expect(values(r, 'SelectedIds')).toEqual([512]); expect(values(r, 'LogicalIds')).toEqual([256, 512]);
    expect([r.outputs.eos, r.outputs.budgetReached, r.outputs.decisions, r.outputs.forwardPasses]).toEqual([1, 0, 1, 1]); expect(r.texts.decoded).toBe('ab'); expect(values(r, 'DecodedBytes')).toEqual([97, 98]);
    expect(r.steps.some(s => s.id.startsWith('capstone_forward1_'))).toBe(false); expect(r.steps.some(s => s.id === 'capstone_decode_strip_eos')).toBe(true);
    await graded(lab, r); await projected(lab, r);
  }
});

test('IV66 inactive largest257 loses active97 tie then actual second rule activates257 — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(2 * oracleTimeout + 300_000); // Fresh N<=2: masked then active 257; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug); await edit(lab, { ...zeroOutputs, outputs: 1, biasAB: -2, biasABAB: 2 });
  const masked = (await capture(lab)).record;
  expect(values(masked, 'forward0_Logits')).toEqual([1, 1, 0, 2, 0]); expect(values(masked, 'SelectedIds')).toEqual([97]); expect(masked.texts.decoded).toBe('aba');
  const soft = frame(masked, 'capstone_forward0_softmax_0'); expect(soft.inputs.allowed3).toBe(0); expect(Object.hasOwn(soft.outputs, 'shifted3')).toBe(false);
  expect([soft.outputs.term3, soft.outputs.p3]).toEqual([0, 0]); expect((masked.texts.nativeIds as string[]).some(id => id === 'capstone_forward0_head_exp_0_3')).toBe(false);
  await edit(lab, { merges: 2 }); const active = (await capture(lab)).record;
  expect(values(active, 'forward0_Logits')).toEqual(values(masked, 'forward0_Logits')); expect(values(active, 'SelectedIds')).toEqual([257]); expect(values(active, 'LogicalIds')).toEqual([256, 257]); expect(active.texts.decoded).toBe('ababab');
  expect((active.texts.nativeIds as string[])).toContain('capstone_forward0_head_exp_0_3'); await projected(lab, active); await graded(lab, active);
});

test('IV66 G1 versus G2 actual append without retokenization and no post-tail neural state — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(2 * oracleTimeout + 300_000); // Fresh N<=2: one- then two-decision budget; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug); await edit(lab, { ...zeroOutputs, outputs: 1 }); const one = (await capture(lab)).record;
  expect(values(one, 'LogicalIds')).toEqual([256, 256]); expect(one.texts.decoded).toBe('abab'); expect(one.outputs.observedTokens).toBe(1);
  await edit(lab, { outputs: 2 }); const two = (await capture(lab)).record;
  expect(values(two, 'forward1_ObservedIds')).toEqual([256, 256]); expect(values(two, 'LogicalIds')).toEqual([256, 256, 256]); expect(two.outputs.observedTokens).toBe(2);
  for (const r of [one, two]) {
    expect(selections(r)).toHaveLength(r.outputs.decisions); expect(r.outputs.forwardPasses).toBe(r.outputs.decisions);
    expect(r.tensors.some(t => t.id.startsWith(`capstone_forward${r.outputs.decisions}_`))).toBe(false);
    expect(r.steps.filter(s => /^capstone_forward[01]_disposition$/.test(s.id))).toHaveLength(r.outputs.decisions);
    expect(r.steps.filter(s => s.id === 'capstone_tokenizer_setup')).toHaveLength(1);
    await projected(lab, r);
  }
});

test('IV66 all five graders three current whole Q4 branches independent of early cursor and clearing — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(4 * oracleTimeout + 300_000); // Fresh N<=4: three stop branches + default reset; cursor recaptures are hits; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug);
  const patches: TextState[] = [{ ...zeroOutputs, outputs: 2, biasAB: 0, biasEOS: 0 }, { outputs: 1 }, { biasAB: -2, biasEOS: 2 }];
  for (const patch of patches) {
    await edit(lab, patch); const r = (await capture(lab)).record; await cleared(lab); await graded(lab, r);
    const legend = await questions(lab).nth(3).locator('legend').textContent();
    for (const index of [r.steps.length - 1, 0]) {
      await lab.locator('#IV-66-trace').selectOption(String(index)); await cleared(lab); await selected(lab, r, index);
      expect(await questions(lab).nth(3).locator('legend').textContent()).toBe(legend); await graded(lab, r);
    }
    await lab.getByRole('button', { name: 'Next step', exact: true }).click(); await cleared(lab);
    await graded(lab, r); await lab.getByRole('button', { name: 'Previous step', exact: true }).click(); await cleared(lab);
    expect(transport((await capture(lab)).record)).toBe(transport(r));
  }
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const reset = await capture(lab); expect(transport(reset.state)).toBe(transport(defaults)); await cleared(lab);
});

test('IV66 every saved frame selected equation operands speech aliases and immutable whole record — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(1 * oracleTimeout + 900_000); // Fresh N<=1: before/after ONLY; every saved frame still checked, not 317 admissions; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug), initial = await capture(lab), r = initial.record;
  const legend = await questions(lab).nth(3).locator('legend').textContent();
  for (let index = 0; index < r.steps.length; index++) {
    await lab.locator('#IV-66-trace').selectOption(String(index)); await selected(lab, r, index); await cleared(lab);
    expect(await questions(lab).nth(3).locator('legend').textContent()).toBe(legend);
  }
  const final = await capture(lab); expect(transport(final)).toBe(transport(initial));
});

test('IV66 invalid numeric drafts including inactive bias withhold stale evidence then repair/reset — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(1 * oracleTimeout + 300_000); // Fresh N<=1: default; all repaired/reset captures are exact hits; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug); await capture(lab);
  const drafts = [['merges', '1.5'], ['outputs', '0'], ['outputs', '3'], ['merges', '-1'], ['merges', '3'], ['positionScale', '-.1'], ['positionScale', '1.1'], ['q1', '-1.1'], ['f2', '1.1'], ['biasABAB', '2.1'], ['biasEOS', '-2.1'], ['q2', '']];
  for (const [key, draft] of drafts) {
    await field(lab, key).fill(draft); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
    await expect(field(lab, key)).toHaveAttribute('aria-invalid', 'true'); await expect(field(lab, key)).toHaveAttribute('aria-describedby', 'IV-66-error');
    await expect(field(lab, key)).toHaveValue(draft); await field(lab, key).fill(show(defaults[key])); const repaired = await capture(lab);
    expect(transport(repaired.state)).toBe(transport(defaults)); await cleared(lab);
  }
  await field(lab, 'q1').fill(''); await field(lab, 'biasEOS').fill('2'); await absent(lab); await expect(field(lab, 'q1')).toHaveValue('');
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); expect(transport((await capture(lab)).state)).toBe(transport(defaults)); await cleared(lab);
});

test('IV66 semantic text boundaries preserve original draft and admit actual whole unavailable record — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(9 * oracleTimeout + 300_000); // Fresh N<=9: default + eight fresh semantic-fault probes; all repairs are hits; allowance is DOM/freeze work.
  const { capture, verify } = admission;
  const lab = await openLab(page, 'IV-66', slug); await capture(lab);
  for (const [text, code, reason] of [
    ['', 'UNAVAILABLE', 'A nonempty prompt is required for the first observed row.'],
    ['é', 'UNAVAILABLE', 'This hand-set capstone supports only actual a/b UTF-8 bytes.'],
    ['c', 'UNAVAILABLE', 'This hand-set capstone supports only actual a/b UTF-8 bytes.'],
    ['\uFEFF', 'UNSUPPORTED_SIZE', 'The actual prompt UTF-8 encoding exceeds 2 bytes.'],
    ['🦊', 'UNSUPPORTED_SIZE', 'The actual prompt UTF-8 encoding exceeds 2 bytes.'],
    ['aaa', 'UNSUPPORTED_SIZE', 'text must contain at most 2 UTF-16 units before strict UTF-8 encoding.'],
    ['\ud800', 'INVALID_INPUT', 'Unpaired high surrogate at UTF-16 offset 0.'],
    ['a\udc00', 'INVALID_INPUT', 'Unpaired low surrogate at UTF-16 offset 1.'],
  ]) {
    await field(lab, 'text').fill(text); await expect(lab.getByRole('alert')).toBeVisible();
    const actual = await lab.evaluate(element => {
      const controls = [...element.querySelectorAll('textarea[name],.lab-controls input[type="number"]')];
      const state = Object.fromEntries(controls.map(node => [node.getAttribute('name')!, node.tagName === 'TEXTAREA' ? (node as HTMLTextAreaElement).value : Number((node as HTMLInputElement).value)]));
      const alert = element.querySelector('#IV-66-error')?.textContent; if (!alert) throw Error('Missing actual fault');
      const split = alert.indexOf(': '); if (split < 0) throw Error('Malformed actual fault');
      return { state, record: { status: 'unavailable', code: alert.slice(0, split), reason: alert.slice(split + 2) } };
    });
    const admitted = await verify(actual); expect(admitted.query.status, admitted.query.stderr || admitted.query.stdout).toBe(0);
    expect(Object.keys(admitted.report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(admitted.report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-66', scope: 'complete-unavailable-record', code });
    expect(actual.record).toEqual({ status: 'unavailable', code, reason }); await expect(field(lab, 'text')).toHaveValue(text); await absent(lab);
    await field(lab, 'text').fill('ab'); await capture(lab); await cleared(lab);
  }
});

test('IV66 original negative-zero WORDs booleans and VALUE count normalization survive transport — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(3 * oracleTimeout + 300_000); // Fresh N<=3: signed-zero capture + fresh sign rejection + VALUE-zero capture; allowance is DOM/freeze work.
  const { capture, verify } = admission;
  const lab = await openLab(page, 'IV-66', slug); await edit(lab, { positionScale: '-0', q1: '-0', biasABAB: '-0' }); const actual = await capture(lab), r = actual.record;
  for (const key of ['positionScale', 'q1', 'biasABAB']) {
    expect(Object.is(actual.state[key], -0)).toBe(true); expect(Object.is(values(r, 'Raw')[rawKeys.indexOf(key) - 1], -0)).toBe(true);
    await expect(lab.locator(`[data-iv66-raw-field="${key}"]`)).toHaveText('-0');
  }
  expect(values(r, 'ActiveMask')).toEqual([true, true, true, false, true]);
  const copy = structuredClone(r); tensor(copy, 'capstone_Raw').values[2] = 0; const rejected = await verify({ state: actual.state, record: copy }); expect(rejected.query.status).toBe(1);
  await field(lab, 'merges').fill('-0'); const count = await capture(lab);
  expect(Object.is(count.state.merges, -0)).toBe(true); expect(Object.is(values(count.record, 'Raw')[0], 0)).toBe(true); await projected(lab, count.record);
});

test('IV66 actual67 native occurrences retain complete64+3 chunks input output IDs kinds and full fallback — UNRUN', async ({ page, admission }, testInfo) => {
  testInfo.setTimeout(2 * oracleTimeout + 300_000); // Fresh N<=2: 67-native capture + fresh chunk-input rejection; recapture is a hit; allowance is DOM/freeze work.
  const { capture, verify } = admission;
  const lab = await openLab(page, 'IV-66', slug); await edit(lab, { ...zeroOutputs, text: 'aa', merges: 2, outputs: 2 }); const r = (await capture(lab)).record;
  expect([r.outputs.sqrtCalls, r.outputs.expCalls, r.outputs.nativeElementaryCalls]).toEqual([24, 43, 67]);
  expect(r.texts.nativeTensorIds).toEqual(['capstone_NativeArguments0', 'capstone_NativeKinds0', 'capstone_NativeArguments1', 'capstone_NativeKinds1']);
  expect(tensor(r, 'capstone_NativeArguments0').shape).toEqual([64, 2]); expect(tensor(r, 'capstone_NativeArguments1').shape).toEqual([3, 2]);
  expect(tensor(r, 'capstone_NativeKinds0').shape).toEqual([64]); expect(tensor(r, 'capstone_NativeKinds1').shape).toEqual([3]);
  expect(r.texts.nativeIds).toHaveLength(67); expect(r.texts.nativeKinds).toHaveLength(67); expect(r.steps.length).toBeLessThanOrEqual(510); expect(r.tensors.length).toBeLessThanOrEqual(267);
  await projected(lab, r); await expect(lab.locator('[data-iv66-natives] [data-iv66-native]')).toHaveCount(67);
  const rows = lab.locator('[data-iv66-natives] [data-iv66-native]');
  for (const index of [63, 64, 65, 66]) await expect(rows.nth(index)).toHaveAttribute('data-iv66-native', (r.texts.nativeIds as string[])[index]);
  expect(await rows.nth(64).textContent()).toContain('capstone_NativeArguments1 / capstone_NativeKinds1; local 0');
  await page.setViewportSize({ width: 390, height: 844 });
  const rowHeader = rows.nth(64).locator('th[scope="row"]'); await expect(rowHeader).toHaveText('64');
  const tops = await rowHeader.evaluate(node => {
    const text = node.firstChild;
    if (!text || text.nodeType !== Node.TEXT_NODE || text.textContent !== '64') throw Error('Missing native occurrence 64 text');
    return [0, 1].map(index => {
      const range = document.createRange(); range.setStart(text, index); range.setEnd(text, index + 1);
      const box = range.getBoundingClientRect(); if (box.height <= 0) throw Error('Native occurrence digit has no rendered box'); return box.top;
    });
  });
  expect(tops.every(Number.isFinite)).toBe(true); expect(tops[0]).toBe(tops[1]);
  const copy = structuredClone(r); tensor(copy, 'capstone_NativeArguments1').values[0] = -1; expect((await verify({ state: (await capture(lab)).state, record: copy })).query.status).toBe(1);
});

test('IV66 keyboard touch44px ALL tables three viewports both explicit themes and reduced motion — UNRUN', async ({ page, isMobile, admission }, testInfo) => {
  testInfo.setTimeout(2 * oracleTimeout + 300_000); // Fresh N<=2: default + merges2; reset/touch and all viewport/theme recaptures are hits; allowance is DOM/freeze work.
  const { capture } = admission;
  const lab = await openLab(page, 'IV-66', slug); await capture(lab);
  await field(lab, 'merges').focus(); await field(lab, 'merges').press('ArrowUp'); const keyboard = await capture(lab); expect(keyboard.state.merges).toBe(2); await expect(field(lab, 'merges')).toBeFocused();
  await lab.getByRole('button', { name: 'Reset example', exact: true }).focus(); await lab.getByRole('button', { name: 'Reset example', exact: true }).press('Enter'); await capture(lab);
  await questions(lab).first().getByRole('radio').first().focus(); await questions(lab).first().getByRole('radio').first().press('Space'); await expect(questions(lab).first().getByRole('status')).toContainText(/^Correct\. /);
  if (isMobile) {
    await field(lab, 'merges').tap(); await field(lab, 'merges').fill('2'); const touch = await capture(lab); expect(touch.state.merges).toBe(2);
    await questions(lab).first().locator('.answer-option').first().tap(); await expect(questions(lab).first().getByRole('status')).toContainText(/^Correct\. /);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).tap(); await capture(lab); await cleared(lab);
  }
  const prose = page.locator('.lesson-prose');
  for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const theme of ['light', 'dark']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) {
        await page.locator('#theme-toggle').focus(); await page.locator('#theme-toggle').press('Enter');
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').press('Enter');
      }
      const r = (await capture(lab)).record; await projected(lab, r);
      for (const details of await prose.locator('details').all()) await open(details);
      await pythonPanels(prose);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme); await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
      await expect(page.locator('html')).toHaveCSS('background-color', theme === 'light' ? 'rgb(246, 242, 233)' : 'rgb(23, 30, 32)');
      await expect(lab).toHaveCSS('background-color', theme === 'light' ? 'rgb(255, 253, 247)' : 'rgb(30, 40, 42)');
      for (const control of await lab.locator('.lab-controls input,textarea,#IV-66-trace,button,summary,.answer-option').all()) {
        if (!await control.isVisible()) continue;
        const box = await control.boundingBox(); expect(box).not.toBeNull(); expect(box!.height).toBeGreaterThanOrEqual(44);
      }
      for (const key of rawKeys) {
        const control = field(lab, key); await control.focus(); await expect(control).toBeFocused();
        await expect(control).toHaveCSS('outline-style', 'solid'); await expect(control).toHaveCSS('outline-width', '3px');
        await expect(lab.locator(`label[for="IV-66-${key}"]`)).toHaveCount(1);
      }
      const regions = lab.locator('.iv66-view .table-scroll');
      const semantics = await regions.evaluateAll(nodes => nodes.map(node => ({
        role: node.getAttribute('role'), tab: node.getAttribute('tabindex'), name: node.getAttribute('aria-label'), caption: node.querySelector('table > caption')?.textContent,
        columns: [...node.querySelectorAll('thead th')].every(cell => cell.getAttribute('scope') === 'col'),
        rows: [...node.querySelectorAll('tbody tr')].every(row => row.querySelector('th[scope="row"]') !== null),
      })));
      expect(semantics.length).toBeGreaterThan(0);
      for (const region of semantics) { expect(region.role).toBe('region'); expect(region.tab).toBe('0'); expect(region.name).toBe(region.caption); expect(region.columns && region.rows).toBe(true); }
      // All tables above; keyboard scrolling samples the real tokenizer, full storage and native families.
      for (const region of [lab.locator('[data-iv66-tokenizer] .table-scroll').first(), lab.locator('[data-iv66-storage] .table-scroll').first(), lab.locator('[data-iv66-natives] .table-scroll')]) {
        await region.focus(); await expect(region).toBeFocused(); await expect(region).toHaveCSS('outline-width', '3px');
        if (await region.evaluate(node => node.scrollWidth > node.clientWidth)) {
          await region.press('Home'); await region.press('ArrowRight'); await expect.poll(() => region.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
        }
      }
      const tables = await prose.locator('table').evaluateAll(nodes => nodes.map(table => {
        const region = table.closest('.table-scroll'), box = region?.getBoundingClientRect();
        return { contained: !!region, scroll: region ? getComputedStyle(region).overflowX : '', left: box?.left, right: box?.right };
      }));
      expect(tables.length).toBeGreaterThan(0);
      for (const table of tables) { expect(table.contained).toBe(true); expect(['auto', 'scroll']).toContain(table.scroll); expect(table.left).toBeGreaterThanOrEqual(0); expect(table.right).toBeLessThanOrEqual(viewport.width); }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.emulateMedia({ reducedMotion: 'reduce' }); expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
      for (const node of await lab.locator('input,textarea,select,button,.table-scroll,.equation').all()) {
        await expect(node).toHaveCSS('animation-name', 'none'); await expect(node).toHaveCSS('transition-duration', '0s'); await expect(node).toHaveCSS('scroll-behavior', 'auto');
      }
      await page.emulateMedia({ reducedMotion: 'no-preference' }); expect(transport((await capture(lab)).record)).toBe(transport(r));
    }
  }
});

test('IV66 production root OR subpath prerequisites ONE island SIX FULL Python bodies and installed offline — UNRUN', async ({ page, context, baseURL, admission }, testInfo) => {
  testInfo.setTimeout(4 * oracleTimeout + 300_000); // Fresh N<=4: default + three offline stop branches; own reload/reset DOM is reparsed; allowance is DOM/freeze work.
  const { capture } = admission;
  if (!baseURL) throw Error('Owner must supply the production installed-edition URL for / or /neural-networks/.');
  const base = new URL(baseURL); expect(['/', '/neural-networks/']).toContain(base.pathname);
  const external: string[] = []; page.on('request', request => { const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== base.origin) external.push(url.href); });
  const lab = await openLab(page, 'IV-66', slug); await capture(lab);
  expect(new URL(page.url()).pathname).toBe(new URL(`chapters/${slug}/`, base).pathname);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('From Text to Output: Full-Stack LLM Capstone');
  await expect(page.locator('.lesson-prose astro-island:not(:has([data-hero-scene]))')).toHaveCount(1); await expect(page.locator('.lesson-lab')).toHaveCount(1);
  const prose = page.locator('.lesson-prose'); await expect(prose.locator('.exercises > fieldset')).toHaveCount(5); await pythonPanels(prose);
  const local = [
    ['IV-59 — Decoder-Only Transformer Anatomy', 'decoder-only-transformer-anatomy'],
    ['IV-60 — Encoder, Decoder and Cross-Attention Variants', 'encoder-decoder-and-cross-attention-variants'],
    ['IV-61 — Multi-Query and Grouped-Query Attention', 'multi-query-and-grouped-query-attention'],
    ['IV-62 — Mixture-of-Experts Routing', 'mixture-of-experts-routing'],
    ['IV-63 — Quantization and Numerical Approximation', 'quantization-and-numerical-approximation'],
    ['IV-64 — Inference Systems: Throughput and Latency', 'inference-systems-throughput-and-latency'],
    ['IV-65 — Evaluating LLMs, Leakage and Reliability', 'evaluating-llms-leakage-and-reliability'],
  ];
  for (const [name, chapter] of local) {
    const links = prose.getByRole('link', { name, exact: true }); expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) await expect(link).toHaveAttribute('href', new URL(`chapters/${chapter}/`, base).pathname);
  }
  const bookII = process.env.PUBLIC_BOOK_II_BASE || 'https://interactive-math-foundations.pages.dev/';
  const bookIII = process.env.PUBLIC_BOOK_III_BASE || 'https://interactive-machine-learning.pages.dev/';
  for (const [name, chapter, origin] of [
    ['II.4 — Dot product, angle, and orthogonality', 'vector-dot-product', bookII],
    ['II.9 — Matrix × vector', 'matrix-vector', bookII],
    ['II.10 — Matrix × matrix as composition', 'matrix-composition', bookII],
    ['VII.6 — Logits and softmax', 'logits-softmax', bookII],
    ['VIII.1 — Floating-point representation', 'floating-point-representation', bookII],
    ['VIII.2 — Rounding and representation error', 'rounding-representation-error', bookII],
    ['III-04 — Training, Validation, Testing and Generalization', 'training-validation-testing', bookIII],
    ['III-16 — Multiclass Classification and Softmax Regression', 'softmax-regression', bookIII],
    ['III-41 — Composition and Learned Representations', 'composition-learned-representations', bookIII],
    ['III-39 — Reproducibility and Numerical Reliability', 'reproducibility-numerical-reliability', bookIII],
  ]) {
    const links = prose.getByRole('link', { name, exact: true }); expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) await expect(link).toHaveAttribute('href', new URL(`chapters/${chapter}/`, origin.endsWith('/') ? origin : origin + '/').href);
  }
  await page.goto('contents/'); await page.getByLabel('Find a chapter by title, ID or topic').fill('IV-66');
  const link = page.getByRole('link', { name: 'From Text to Output: Full-Stack LLM Capstone', exact: true });
  await expect(link).toHaveAttribute('href', new URL(`chapters/${slug}/`, base).pathname); await link.click(); await capture(lab);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  expect(new URL(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)).pathname).toBe(base.pathname);
  const online = await capture(lab); await context.setOffline(true);
  try {
    await page.reload(); expect(await page.evaluate(() => navigator.onLine)).toBe(false); const offline = await capture(lab);
    expect(transport(offline)).toBe(transport(online)); await projected(lab, offline.record); await graded(lab, offline.record);
    const patches: TextState[] = [{ ...zeroOutputs, outputs: 1 }, { outputs: 2 }, { biasAB: -2, biasEOS: 2 }];
  for (const patch of patches) {
      await edit(lab, patch); const r = (await capture(lab)).record; await projected(lab, r); await graded(lab, r);
    }
    await field(lab, 'biasABAB').fill(''); await expect(lab.getByRole('alert')).toContainText('INVALID_INPUT:'); await absent(lab);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); const reset = await capture(lab);
    expect(transport(reset.state)).toBe(transport(defaults)); await cleared(lab); await projected(lab, reset.record); await graded(lab, reset.record); await pythonPanels(prose);
    expect(external).toEqual([]); expect(await page.evaluate(() => navigator.onLine)).toBe(false); expect(transport((await capture(lab)).record)).toBe(transport(reset.record));
  } finally { await context.setOffline(false); }
  // This invocation covers only the supplied edition. Owner must run the OTHER production base separately.
});
