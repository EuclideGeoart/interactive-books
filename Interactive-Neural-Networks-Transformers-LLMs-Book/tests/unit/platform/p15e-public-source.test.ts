// SOURCE ONLY — FluxGeo hold. ALL imports, captures, subprocesses and checks UNRUN.
import { expect, it, vi } from 'vitest';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { DEFAULT_IV63, deriveIV63 } from '../../../src/parts/p15/model/iv63';
import { evaluateQuantization, quantizationState, quantizationTrace, roundTiesToEven } from '../../../src/parts/p15/model/quantization';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { NumericalFault } from '../../../src/platform/numerics';

type Packet = { state: any; record: any };
const canonical = resolve(ROOT, 'code/python/p15/iv63.py');
const authority = resolve(ROOT, 'oracle/p15/iv63_exact.py');
const RAW = ['bits', 'mode', 'clip', 'w00', 'w01', 'w10', 'w11', 'w20', 'w21', 'x0', 'x1', 'x2'];
const WEIGHTS = ['w00', 'w01', 'w10', 'w11', 'w20', 'w21'];
// FIRST manual cutoffs saved before implementation reads; never serialized baselines.
const SCALE_ZERO = 'A nonzero calibration span produced a zero scale; choose a larger span or fewer bits.';
const SCALE_PREFIX_CASES = [
  { name: 'global', mode: 0, weights: [0, 0, 0, 0, Number.MIN_VALUE, 0], frames: 15, aliases: 29 },
  { name: 'first channel', mode: 1, weights: [0, 1, 0, 0, Number.MIN_VALUE, 0], frames: 12, aliases: 23 },
  { name: 'second after nonzero', mode: 1, weights: [-1, 0, 0, 0, 2, Number.MIN_VALUE], frames: 22, aliases: 71 },
  { name: 'second after zero', mode: 1, weights: [0, 0, 0, 0, 0, Number.MIN_VALUE], frames: 21, aliases: 56 },
] as const;
const selectors: Record<string, string[]> = {
  DEFAULT_IV63: ['helper'], quantizationState: ['helper', 'value'], roundTiesToEven: ['helper', 'value'],
  evaluateQuantization: ['helper', 'value', 'prefix'], quantizationTrace: ['helper', 'calls'],
};
function selected(state: any): string | undefined {
  if (!state || Array.isArray(state) || typeof state !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(state))) return;
  const name = state.helper;
  if (typeof name === 'string' && Object.hasOwn(selectors, name)
    && Reflect.ownKeys(state).length === selectors[name].length && selectors[name].every(key => Object.hasOwn(state, key))) return name;
}
async function admit(packet: Packet): Promise<void> {
  const run = await launch(['-B', authority, '--verify', '-'], transport(packet));
  expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0); expect(run.stderr).toBe('');
  // Complete independent admission precedes every projection, count comparison or mutation.
  const report = JSON.parse(run.stdout), helper = selected(packet.state);
  const expected = helper ? packet.record.error
    ? { status: 'verified-expected-helper-fault', chapter: 'IV-63', scope: 'complete-captured-helper-fault', code: packet.record.error.code }
    : { status: 'verified-helper', chapter: 'IV-63', scope: 'complete-ordered-public-helper', helper }
    : packet.record.status === 'unavailable'
      ? { status: 'verified-expected-fault', chapter: 'IV-63', scope: 'complete-unavailable-record', code: packet.record.code }
      : { status: 'verified', chapter: 'IV-63', scope: 'complete-ordered-public-record', frames: packet.record.steps.length,
        tensors: packet.record.tensors.length, outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length };
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
}
async function reject(packet: Packet): Promise<void> {
  const run = await launch(['-B', authority, '--verify', '-'], transport(packet));
  expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(1); expect(run.stderr).toBe('');
  const report = JSON.parse(run.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-63');
  expect(typeof report.code).toBe('string'); expect(report.code).not.toBe('OWNER_ADOPTION_REQUIRED');
  expect(typeof report.reason).toBe('string'); expect(report.reason.length).toBeGreaterThan(0);
}
async function changed(packet: Packet, mutate: (record: any) => void, accepted = false): Promise<void> {
  await admit(packet); // BEFORE clone, traversal or mutation callback.
  const copy = clone(packet); mutate(copy.record);
  if (accepted) await admit(copy); else await reject(copy);
}
async function captureTs(state: any): Promise<Packet> {
  const helper = selected(state), trace = quantizationTrace(); let record: any;
  try {
    if (!helper) record = deriveIV63(state);
    else if (helper === 'DEFAULT_IV63') record = DEFAULT_IV63;
    else if (helper === 'quantizationState') record = quantizationState(state.value);
    else if (helper === 'roundTiesToEven') record = roundTiesToEven(state.value);
    else if (helper === 'evaluateQuantization') {
      const result = evaluateQuantization(state.value, trace, state.prefix);
      record = { result, trace: { outputs: trace.outputs, steps: trace.steps } };
    } else {
      for (const call of state.calls) trace.add(call.id, call.label, call.equation, call.explanation, call.inputs, call.outputs);
      record = { outputs: trace.outputs, steps: trace.steps };
    }
  } catch (error) {
    if (!(error instanceof NumericalFault)) throw error;
    record = { error: { code: error.code, reason: error.message } };
    if (helper === 'evaluateQuantization' || helper === 'quantizationTrace') record.trace = { outputs: trace.outputs, steps: trace.steps };
  }
  const packet = { state, record }; await admit(packet); return packet;
}
// Separate process, actual adjacent entry source, actual Python objects. No TS record is a Python gold.
const canonicalLoad = String.raw`
if not __debug__:raise RuntimeError("Explicit canonical capture refuses -O.")
import importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
path=Path(sys.argv[1]).resolve()/'code/python/p15/iv63.py'
spec=importlib.util.spec_from_file_location('_iv63_p_public_capture',path)
c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
`;
const canonicalCapture = canonicalLoad + String.raw`
state=c.strict_json(sys.stdin.read())
selectors={'DEFAULT_IV63':{'helper'},'quantizationState':{'helper','value'},
           'roundTiesToEven':{'helper','value'},'evaluateQuantization':{'helper','value','prefix'},
           'quantizationTrace':{'helper','calls'}}
name=state.get('helper') if type(state) is dict else None
helper=name if type(name) is str and name in selectors and set(state)==selectors[name] else None
trace=None
try:
    if helper=='DEFAULT_IV63':record=c.DEFAULT_IV63
    elif helper=='quantizationState':record=c.quantization_state(state['value'])
    elif helper=='roundTiesToEven':record=c.round_ties_to_even(state['value'])
    elif helper=='evaluateQuantization':
        trace=c.quantization_trace()
        result=c.evaluate_quantization(state['value'],trace,state['prefix'])
        record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
    elif helper=='quantizationTrace':
        trace=c.quantization_trace()
        for call in state['calls']:
            trace.add(*(call[key] for key in ('id','label','equation','explanation','inputs','outputs')))
        record=dict(outputs=trace.outputs,steps=trace.steps)
    else:record=c.derive_iv63(state)
except c.NumericalFault as error:
    if type(error) is not c.NumericalFault:raise
    record=dict(error=dict(code=error.code,reason=error.reason))
    if trace is not None:record['trace']=dict(outputs=trace.outputs,steps=trace.steps)
print(json.dumps(dict(state=state,record=record),allow_nan=False))
`;
async function captureCanonical(state: any): Promise<Packet> {
  const packet = JSON.parse(await python(['-B', '-c', canonicalCapture, ROOT], transport(state)));
  await admit(packet); return packet;
}
const backends = { TypeScript: captureTs, canonical: captureCanonical };
const call = (id: string, inputs: any = {}, outputs: any = {}) => ({ id, label: 'Capture', equation: 'y=x', explanation: 'Copy actual operands.', inputs, outputs });
function rawWeights(weights: readonly number[], mode: number): any {
  return { ...DEFAULT_IV63, mode, ...Object.fromEntries(WEIGHTS.map((key, i) => [key, weights[i]])) };
}
function savedTensor(record: any, id: string): any {
  const tensor = record.tensors.find((item: any) => item.id === id); expect(tensor, id).toBeDefined(); return tensor;
}

// Hand operands and results only. These projections are compared AFTER whole-record admission.
function handPrefix(index: number): any[] {
  const entry = SCALE_PREFIX_CASES[index], u = Number.MIN_VALUE;
  const frames = [{ id: 'p_inputs', inputs: rawWeights(entry.weights, entry.mode), outputs: { Q: 3, groups: entry.mode === 0 ? 1 : 2 } }];
  for (let cell = 0; cell < 6; cell++) frames.push({ id: `p_clip_${cell}`,
    inputs: { cell, original: entry.weights[cell], clip: 2 }, outputs: { clipped: entry.weights[cell], clippedFlag: 0 } } as any);
  const fit = (group: number, cell: number, previousLower: number, previousUpper: number, clipped: number, lower: number, upper: number) =>
    frames.push({ id: `p_g${group}_fit_${cell}`, inputs: { group, cell, previousLower, previousUpper, clipped }, outputs: { lower, upper } } as any);
  const span = (group: number, lower: number, upper: number, value: number, zeroGroup: number) =>
    frames.push({ id: `p_g${group}_span`, inputs: { group, lower, upper }, outputs: { span: value, zeroGroup } } as any);
  const scale = (group: number, value: number, result: number) =>
    frames.push({ id: `p_g${group}_scale`, inputs: { group, span: value, Q: 3 }, outputs: { scale: result } } as any);
  if (index === 0) {
    fit(0, 0, 0, 0, 0, 0, 0); fit(0, 1, 0, 0, 0, 0, 0); fit(0, 2, 0, 0, 0, 0, 0);
    fit(0, 3, 0, 0, 0, 0, 0); fit(0, 4, 0, 0, u, 0, u); fit(0, 5, 0, u, 0, 0, u);
    span(0, 0, u, u, 0); scale(0, u, 0);
  } else if (index === 1) {
    fit(0, 0, 0, 0, 0, 0, 0); fit(0, 2, 0, 0, 0, 0, 0); fit(0, 4, 0, 0, u, 0, u);
    span(0, 0, u, u, 0); scale(0, u, 0);
  } else {
    if (index === 2) {
      fit(0, 0, 0, 0, -1, -1, 0); fit(0, 2, -1, 0, 0, -1, 0); fit(0, 4, -1, 0, 2, -1, 2);
      span(0, -1, 2, 3, 0); scale(0, 3, 1);
      frames.push({ id: 'p_g0_zero_point', inputs: { group: 0, lower: -1, scale: 1, Q: 3 }, outputs: { negativeLower: 1, zeroRatio: 1, roundedZero: 1, zeroPoint: 1 } } as any);
      // Tuple order: cell,clipped,scaled,rounded,candidate,code,centered,reconstructed,low,high,zeroCode.
      for (const [cell, clipped, scaled, rounded, candidate, code, centered, reconstructed, lowEndpoint, highEndpoint, zeroPointCode] of [
        [0, -1, -1, -1, 0, 0, -1, -1, 1, 0, 0], [2, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1], [4, 2, 2, 2, 3, 3, 2, 2, 0, 1, 0],
      ]) frames.push({ id: `p_g0_quantize_${cell}`, inputs: { group: 0, cell, clipped, scale: 1, zeroPoint: 1, Q: 3 },
        outputs: { scaled, rounded, candidate, code, centered, reconstructed, saturated: 0, lowEndpoint, highEndpoint, zeroPointCode } } as any);
      frames.push({ id: 'p_g0_counts', inputs: { group: 0, cells: 3 }, outputs: { clipped: 0, saturated: 0, lowEndpoint: 1, highEndpoint: 1, zeroPointCode: 1 } } as any);
    } else {
      fit(0, 0, 0, 0, 0, 0, 0); fit(0, 2, 0, 0, 0, 0, 0); fit(0, 4, 0, 0, 0, 0, 0); span(0, 0, 0, 0, 1);
      frames.push({ id: 'p_g0_zero_policy', inputs: { group: 0, lower: 0, upper: 0, span: 0 }, outputs: { scale: 1, zeroPoint: 0 } } as any);
      for (const cell of [0, 2, 4]) frames.push({ id: `p_g0_policy_${cell}`, inputs: { group: 0, cell, clipped: 0 },
        outputs: { code: 0, reconstructed: 0, saturated: 0, lowEndpoint: 1, highEndpoint: 0, zeroPointCode: 1 } } as any);
      frames.push({ id: 'p_g0_counts', inputs: { group: 0, cells: 3 }, outputs: { clipped: 0, saturated: 0, lowEndpoint: 3, highEndpoint: 0, zeroPointCode: 3 } } as any);
    }
    fit(1, 1, 0, 0, 0, 0, 0); fit(1, 3, 0, 0, 0, 0, 0); fit(1, 5, 0, 0, u, 0, u);
    span(1, 0, u, u, 0); scale(1, u, 0);
  }
  return frames;
}
function expectPrefix(trace: any, index: number): void {
  const expected = handPrefix(index), limits = SCALE_PREFIX_CASES[index];
  expect(trace.steps.length).toBe(limits.frames); expect(Object.keys(trace.outputs).length).toBe(limits.aliases);
  expect(trace.steps.map(({ id, inputs, outputs }: any) => ({ id, inputs, outputs }))).toEqual(expected);
  const aliases = Object.fromEntries(expected.flatMap(frame => Object.entries(frame.outputs).map(([key, value]) => [`${frame.id}_${key}`, value])));
  expect(Object.keys(trace.outputs)).toEqual(Object.keys(aliases)); expect(trace.outputs).toEqual(aliases);
  for (const frame of trace.steps) expect(Object.keys(frame)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
  expect(Object.is(trace.steps.at(-1).outputs.scale, 0)).toBe(true);
}

for (const [backend, capture] of Object.entries(backends)) {
  it(`${backend}: admits all five exact public helper shapes and saved current arithmetic — UNRUN`, async () => {
    const defaults = await capture({ helper: 'DEFAULT_IV63' });
    expect(Object.keys(defaults.record)).toEqual(RAW);
    expect(defaults.record).toEqual({ bits: 2, mode: 0, clip: 2, w00: -1, w01: 0.25, w10: 0, w11: 0.5, w20: 2, w21: 0.75, x0: 1, x1: 2, x2: -1 });
    const state = await capture({ helper: 'quantizationState', value: defaults.record });
    expect(Object.keys(state.record)).toEqual(RAW);
    const scalar = await capture({ helper: 'roundTiesToEven', value: -1.5 }); expect(scalar.record).toBe(-2);
    const empty = await capture({ helper: 'quantizationTrace', calls: [] }); expect(empty.record).toEqual({ outputs: {}, steps: [] });
    const helper = await capture({ helper: 'evaluateQuantization', value: defaults.record, prefix: 'p' });
    expect(Object.keys(helper.record)).toEqual(['result', 'trace']);
    expect(Object.keys(helper.record.result)).toEqual(['state', 'output', 'tensors', 'texts']);
    const result = helper.record.result;
    expect(result.output).toEqual(savedTensor(result, 'p_reconstructed_Y'));
    if (backend === 'TypeScript') expect(result.output).toBe(result.tensors.at(-37));
    expect(result.output.values).toEqual([-3, -1]);
    expect(savedTensor(result, 'p_original_Y').values).toEqual([-3, 0.5]);
    expect(savedTensor(result, 'p_WReconstructed').values).toEqual([-1, 0, 0, 0, 2, 1]);
    expect(savedTensor(result, 'p_weight_total_Summary').values).toEqual([0.375, 0.5]);
    expect(savedTensor(result, 'p_output_total_Summary').values).toEqual([2.25, 1.5]);
    const root = await capture(defaults.record);
    expect(Object.keys(root.record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
    expect(root.record.outputs).toMatchObject({ expCalls: 0, sqrtCalls: 0, nativeElementaryCalls: 0 });
    expect(savedTensor(root.record, 'quantization_reconstructed_Y').values).toEqual([-3, -1]);
    for (const tensor of result.tensors) expect(Object.keys(tensor)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
    for (const query of [{ helper: 'DEFAULT_IV63', extra: 0 }, { helper: 'evaluateQuantization', value: defaults.record },
      { helper: 'roundTiesToEven', value: 0, extra: 0 }, { helper: 'quantizationState' }, { helper: 'quantizationTrace' },
      { helper: 'unknown' }, { ...defaults.record, helper: 'DEFAULT_IV63' }]) {
      const packet = await capture(query); expect(Object.keys(packet.record)).toEqual(['status', 'code', 'reason']); expect(packet.record.status).toBe('unavailable');
    }
    // Selector property order is unrestricted; successful record order stays exact.
    await capture({ value: defaults.record, helper: 'quantizationState' });
    await changed(helper, record => { delete record.trace; });
    await changed(helper, record => { record.result.natives = []; });
    await changed(state, record => { record.trace = { outputs: {}, steps: [] }; });
  }, 600_000);

  for (let index = 0; index < SCALE_PREFIX_CASES.length; index++) it(`${backend}: complete scale0 prefix ${SCALE_PREFIX_CASES[index].name} — UNRUN`, async () => {
    const entry = SCALE_PREFIX_CASES[index], raw = rawWeights(entry.weights, entry.mode);
    const packet = await capture({ helper: 'evaluateQuantization', value: raw, prefix: 'p' });
    expect(Object.keys(packet.record)).toEqual(['error', 'trace']);
    expect(Object.keys(packet.record.error)).toEqual(['code', 'reason']);
    expect(packet.record.error).toEqual({ code: 'UNAVAILABLE', reason: SCALE_ZERO });
    expectPrefix(packet.record.trace, index);
    const root = await capture(raw);
    expect(Object.keys(root.record)).toEqual(['status', 'code', 'reason']);
    expect(root.record).toEqual({ status: 'unavailable', code: 'UNAVAILABLE', reason: SCALE_ZERO });
    await changed(packet, record => { record.trace.steps.pop(); });
    await changed(packet, record => { delete record.trace.outputs[Object.keys(record.trace.outputs)[0]]; });
    await changed(packet, record => { record.trace.steps.at(-1).outputs.scale = -0; });
    await changed(packet, record => { record.trace.outputs[`${record.trace.steps.at(-1).id}_scale`] = -0; });
    await changed(packet, record => { record.trace.steps[7].outputs.lower = 1; });
    await changed(packet, record => { record.trace = { outputs: {}, steps: [] }; });
    await changed(root, record => { record.steps = []; });
  }, 600_000);

  it(`${backend}: state and prefix preflight wins before any collector frame — UNRUN`, async () => {
    for (const [value, prefix, code, reason] of [
      [{}, '!', 'INVALID_INPUT', 'state must have exactly bits, mode, clip, w00, w01, w10, w11, w20, w21, x0, x1, x2 as own fields.'],
      [{ ...DEFAULT_IV63, bits: 0, x2: 'bad' }, '!', 'NONFINITE', 'state.x2 must be finite.'],
      [{ ...DEFAULT_IV63, bits: 0 }, '!', 'INVALID_INPUT', 'bits must be an integer in {2,3,4,8}.'],
      [DEFAULT_IV63, '!', 'INVALID_INPUT', 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.'],
      [DEFAULT_IV63, 'p\n', 'INVALID_INPUT', 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.'],
    ] as const) {
      const packet = await capture({ helper: 'evaluateQuantization', value, prefix });
      expect(packet.record).toEqual({ error: { code, reason }, trace: { outputs: {}, steps: [] } });
    }
    for (const helper of ['quantizationState', 'roundTiesToEven']) {
      const packet = await capture({ helper, value: null });
      expect(Object.keys(packet.record)).toEqual(['error']); expect(Object.keys(packet.record.error)).toEqual(['code', 'reason']);
    }
  }, 600_000);

  it(`${backend}: RNE negative halves, represented neighbors, VALUE zero and guards — UNRUN`, async () => {
    for (const [value, expected] of [[-512, -512], [-2.5, -2], [-1.5, -2], [-0.5, 0], [-0, 0], [0.5, 0], [1.5, 2], [2.5, 2],
      [0.49999999999999994, 0], [0.5000000000000001, 1], [-0.5000000000000001, -1], [-0.49999999999999994, 0], [512, 512]]) {
      const packet = await capture({ helper: 'roundTiesToEven', value }); expect(packet.record).toBe(expected);
      if (expected === 0) {
        expect(Object.is(packet.record, 0)).toBe(true);
        await admit({ state: packet.state, record: -0 }); // RNE result is VALUE, operands remain WORD.
      }
    }
    for (const value of [-513, 513, true, '1', null]) {
      const packet = await capture({ helper: 'roundTiesToEven', value });
      expect(packet.record.error).toEqual(typeof value === 'number'
        ? { code: 'INVALID_INPUT', reason: 'roundTiesToEven input must be between -512 and 512.' }
        : { code: 'NONFINITE', reason: 'roundTiesToEven input must be finite.' });
    }
  }, 600_000);

  it(`${backend}: contextual mode VALUE versus raw float WORD zero copies — UNRUN`, async () => {
    const raw = { ...DEFAULT_IV63, mode: -0, w10: -0, x0: -0 };
    const state = await capture({ helper: 'quantizationState', value: raw });
    await changed(state, record => { record.mode = Object.is(record.mode, -0) ? 0 : -0; }, true);
    await changed(state, record => { record.w10 = 0; }); await changed(state, record => { record.x0 = 0; });
    const root = await capture(raw);
    const rawTensor = savedTensor(root.record, 'quantization_Raw');
    expect(Object.is(rawTensor.values[5], -0)).toBe(true); expect(Object.is(rawTensor.values[9], -0)).toBe(true);
    await changed(root, record => { record.outputs.mode = Object.is(record.outputs.mode, -0) ? 0 : -0; }, true);
    await changed(root, record => { savedTensor(record, 'quantization_Raw').values[1] = Object.is(savedTensor(record, 'quantization_Raw').values[1], -0) ? 0 : -0; }, true);
    await changed(root, record => { record.steps[0].inputs.mode = Object.is(record.steps[0].inputs.mode, -0) ? 0 : -0; }, true);
    await changed(root, record => { savedTensor(record, 'quantization_Raw').values[5] = 0; });
    await changed(root, record => { savedTensor(record, 'quantization_X').values[0] = 0; });
    await changed(root, record => { record.steps[0].inputs.w10 = 0; });
    await changed(root, record => { record.outputs.quantization_clip_2_clipped = 0; });
    await changed(root, record => { record.steps.find((frame: any) => frame.id === 'quantization_clip_2').outputs.clipped = 0; });
  }, 600_000);

  it(`${backend}: actual zero policies omit exactly four arithmetic tensors with reasons — UNRUN`, async () => {
    for (const [weights, mode, zeroGroups] of [
      [[0, -0, 0, 0, 0, 0], 0, [0]], [[0, -0, 0, 0, 0, 0], 1, [0, 1]],
      [[0, 0.25, 0, 0.5, 0, 0.75], 1, [0]], [[-1, 0, 0, -0, 2, 0], 1, [1]],
      [[-1, 0.25, 0, 0.5, 2, 0.75], 1, []],
    ] as const) {
      const packet = await capture({ helper: 'evaluateQuantization', value: rawWeights(weights, mode), prefix: 'p' }), result = packet.record.result;
      const reasons = zeroGroups.flatMap(group => ['ZeroPointOperands', 'RoundedZero', 'Scaled', 'IntegerStages'].map(suffix =>
        `p_g${group}_${suffix}: omitted because this all-zero group assigns policy values without the corresponding arithmetic.`));
      expect(result.texts.uncomputed).toEqual(reasons);
      for (let group = 0; group < (mode === 0 ? 1 : 2); group++) {
        const zero = (zeroGroups as readonly number[]).includes(group);
        expect(savedTensor(result, `p_g${group}_ZeroGroup`).values).toEqual([zero ? 1 : 0]);
        for (const suffix of ['ZeroPointOperands', 'RoundedZero', 'Scaled', 'IntegerStages'])
          expect(result.tensors.some((tensor: any) => tensor.id === `p_g${group}_${suffix}`)).toBe(!zero);
      }
      expect(result.tensors.every((tensor: any) => tensor.values.length > 0 && tensor.shape.every((size: number) => size > 0))).toBe(true);
      if (zeroGroups.length) await changed(packet, record => { record.result.texts.uncomputed.pop(); });
    }
  }, 600_000);

  it(`${backend}: exact decoderTrace alias semantics, index/proto order, collisions, finite-before-cap — UNRUN`, async () => {
    const operands = Object.fromEntries([['beta', 1], ['10', -0], ['2', 2], ['01', 3], ['0', 4], ['4294967294', 5],
      ['4294967295', 6], ['-0', 7], ['1e0', 8], ['__proto__', -0]]);
    const packet = await capture({ helper: 'quantizationTrace', calls: [call('Order', operands, { y: -0 }),
      call('_', {}, { proto__: -0, keep: 2 }), call('a', {}, { b_c: -0 }), call('a_b', {}, { c: 1 })] });
    expect(Object.keys(packet.record)).toEqual(['outputs', 'steps']);
    expect(Object.keys(packet.record.steps[0].inputs)).toEqual(['0', '2', '10', '4294967294', 'beta', '01', '4294967295', '-0', '1e0', '__proto__']);
    expect(Object.is(packet.record.steps[0].inputs.__proto__, -0)).toBe(true);
    expect(Object.hasOwn(packet.record.outputs, '__proto__')).toBe(false);
    expect(Object.keys(packet.record.outputs)).toEqual(['Order_y', '__keep', 'a_b_c']);
    expect(packet.record.outputs.a_b_c).toBe(1); // Last alias assignment; earlier frame remains intact.
    expect(Object.is(packet.record.steps[2].outputs.b_c, -0)).toBe(true);
    await changed(packet, record => { record.steps[0].inputs.__proto__ = 0; });
    await changed(packet, record => { record.outputs.Order_y = 0; });
    await changed(packet, record => { record.outputs.a_b_c = 2; });
    const capped = Array.from({ length: 512 }, (_, i) => call(`Cap${i}`));
    for (const [calls, code, reason, length] of [
      [[call('same'), call('same', { bad: true })], 'INVALID_INPUT', 'Trace IDs must be nonempty and unique.', 1],
      [[call('', { bad: true })], 'INVALID_INPUT', 'Trace IDs must be nonempty and unique.', 0],
      [[...capped, call('Bad', { value: true })], 'NONFINITE', 'Bad.inputs.value must be an actual finite number.', 512],
      [[...capped, call('Bad', {}, { value: true })], 'NONFINITE', 'Bad.outputs.value must be an actual finite number.', 512],
      [[...capped, call('TooMany')], 'UNSUPPORTED_SIZE', 'At most 512 operations are supported.', 512],
    ] as const) {
      const failed = await capture({ helper: 'quantizationTrace', calls });
      expect(Object.keys(failed.record)).toEqual(['error', 'trace']);
      expect(failed.record.error).toEqual({ code, reason }); expect(failed.record.trace.steps.length).toBe(length);
    }
    // Trace operands are WORD even when spelled as JSON integers; choice roles do not leak here.
    const words = await capture({ helper: 'quantizationTrace', calls: [call('Word', { mode: -0 }, { code: -0 })] });
    await changed(words, record => { record.steps[0].inputs.mode = Object.is(record.steps[0].inputs.mode, -0) ? 0 : -0; });
    await changed(words, record => { record.steps[0].outputs.code = 0; });
    await changed(words, record => { record.outputs.Word_code = 0; });
  }, 600_000);
}

it('canonical run/0 uses its own actual default and full replacement/stdin roots, each admitted FIRST — UNRUN', async () => {
  const defaults = (await captureCanonical({ helper: 'DEFAULT_IV63' })).record;
  for (const args of [[], [transport(defaults)], ['-']]) {
    const run = await launch(['-B', canonical, ...args], args[0] === '-' ? transport(defaults) : undefined);
    expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0); expect(run.stderr).toBe('');
    const packet = { state: defaults, record: JSON.parse(run.stdout) }; await admit(packet);
    expect(savedTensor(packet.record, 'quantization_reconstructed_Y').values).toEqual([-3, -1]);
  }
}, 600_000);

it('direct TS: alias identity, all raw descriptors/finite preflight before collector, zero native calls — UNRUN', async () => {
  expect(quantizationTrace).toBe(decoderTrace);
  const native = [vi.spyOn(Math, 'exp'), vi.spyOn(Math, 'sqrt'), vi.spyOn(Math, 'log')];
  try {
    await captureTs(DEFAULT_IV63);
    for (const entry of SCALE_PREFIX_CASES) await captureTs({ helper: 'evaluateQuantization', value: rawWeights(entry.weights, entry.mode), prefix: 'p' });
    for (const spy of native) expect(spy).not.toHaveBeenCalled();
  } finally { for (const spy of native) spy.mockRestore(); }
  let touched = 0;
  const trace = { outputs: {}, steps: [], add() { touched++; throw new Error('Collector must not be reached.'); } };
  for (const state of [{ ...DEFAULT_IV63, x2: NaN }, { ...DEFAULT_IV63, x2: Infinity }, { ...DEFAULT_IV63, x2: -Infinity }])
    expect(() => evaluateQuantization(state, trace, '!')).toThrow('state.x2 must be finite.');
  for (const value of [NaN, Infinity, -Infinity]) expect(() => roundTiesToEven(value)).toThrow('roundTiesToEven input must be finite.');
  const fields: string[] = [], marker = new Error('Getter must not execute.');
  const own = { ...DEFAULT_IV63, bits: 0 };
  Object.defineProperty(own, 'x2', { get() { throw marker; }, enumerable: true });
  const raw = new Proxy(own, { getOwnPropertyDescriptor(target, key) { fields.push(String(key)); return Reflect.getOwnPropertyDescriptor(target, key); } });
  expect(() => evaluateQuantization(raw, trace, '!')).toThrow('state.x2 must be an own data field, not an accessor.');
  expect(fields).toEqual(RAW); expect(touched).toBe(0);
});

// Capture grammar has no existing-collector selector. These identity/reuse cases are DIRECT TS only.
it('direct TS: empty/used collector, detached frozen reuse, same-prefix collision and fresh-prefix continuation — UNRUN', async () => {
  const trace = quantizationTrace(), inputs = { x: -0 }, outputs = { y: -0 };
  trace.add('saved', 'Saved', 'y=x', 'Snapshot supplied operands.', inputs, outputs);
  const first = trace.steps[0]; inputs.x = 1; outputs.y = 2;
  const seed = { state: { helper: 'quantizationTrace', calls: trace.steps }, record: { outputs: trace.outputs, steps: trace.steps } };
  // Use ACTUAL saved frames as trace-query inputs, never an invented expected record.
  await admit(seed);
  expect(Object.is(first.inputs.x, -0)).toBe(true); expect(Object.is(first.outputs.y, -0)).toBe(true);
  expect(Object.isFrozen(first)).toBe(true); expect(Object.isFrozen(first.inputs)).toBe(true);
  const actual = evaluateQuantization(DEFAULT_IV63, trace, 'reuse');
  const savedCalls = trace.steps.slice(); await admit({ state: { helper: 'quantizationTrace', calls: savedCalls }, record: { outputs: trace.outputs, steps: trace.steps } });
  expect(actual.output).toBe(actual.tensors.at(-37)); expect(Object.isFrozen(actual.output.values)).toBe(true);
  const before = trace.steps.slice(), aliases = { ...trace.outputs };
  expect(() => evaluateQuantization(DEFAULT_IV63, trace, 'reuse')).toThrow('Trace IDs must be nonempty and unique.');
  await admit({ state: { helper: 'quantizationTrace', calls: before }, record: { outputs: trace.outputs, steps: trace.steps } });
  expect(trace.steps).toEqual(before); expect(trace.outputs).toEqual(aliases);
  evaluateQuantization(DEFAULT_IV63, trace, 'fresh');
  await admit({ state: { helper: 'quantizationTrace', calls: trace.steps }, record: { outputs: trace.outputs, steps: trace.steps } });
  expect(trace.steps[0]).toBe(first); expect(Object.is(first.outputs.y, -0)).toBe(true);
});

it('unknown TS collector marker keeps identity and separate trace-only prefix; never a known numeric fault envelope — UNRUN', async () => {
  const trace = quantizationTrace(), marker = new Error('Unknown observer marker'), raw = rawWeights(SCALE_PREFIX_CASES[0].weights, 0);
  const observed = { outputs: trace.outputs, steps: trace.steps, add(...args: Parameters<typeof trace.add>) {
    if (args[0] === 'p_g0_scale') throw marker;
    trace.add(...args);
  } };
  try { evaluateQuantization(raw, observed, 'p'); throw new Error('Expected observer marker.'); }
  catch (error) { expect(error).toBe(marker); }
  const packet = { state: { helper: 'quantizationTrace', calls: trace.steps }, record: { outputs: trace.outputs, steps: trace.steps } }; await admit(packet);
  expect(trace.steps.map(({ id, inputs, outputs }) => ({ id, inputs, outputs }))).toEqual(handPrefix(0).slice(0, -1));
  // The known numeric query is independently captured/admitted separately with ITS scale0 frame.
  const known = await captureTs({ helper: 'evaluateQuantization', value: raw, prefix: 'p' }); expectPrefix(known.record.trace, 0);
});

it('unknown canonical collector marker escapes by identity while flushing the stopped private prefix — UNRUN', async () => {
  const source = canonicalLoad + String.raw`
if not __debug__:raise RuntimeError('Explicit observer identity check refuses -O.')
raw=dict(c.DEFAULT_IV63,w00=0.0,w01=0.0,w10=0.0,w11=0.0,w20=float.fromhex('0x0.0000000000001p-1022'),w21=0.0)
trace=c.quantization_trace();marker=RuntimeError('Unknown observer marker')
class Observer:
    outputs=trace.outputs
    steps=trace.steps
    def add(self,*args):
        if not __debug__:raise RuntimeError('Explicit observer hook refuses -O.')
        if args[0]=='p_g0_scale':raise marker
        return trace.add(*args)
try:c.evaluate_quantization(raw,Observer(),'p')
except BaseException as caught:
    if caught is not marker:raise AssertionError('Unknown collector identity changed.') from caught
else:raise AssertionError('Unknown collector failure was swallowed.')
print(json.dumps(dict(state=dict(helper='quantizationTrace',calls=trace.steps),record=dict(outputs=trace.outputs,steps=trace.steps)),allow_nan=False))
`;
  const packet = JSON.parse(await python(['-B', '-c', source, ROOT])); await admit(packet);
  expect(packet.record.steps.map(({ id, inputs, outputs }: any) => ({ id, inputs, outputs }))).toEqual(handPrefix(0).slice(0, -1));
  const known = await captureCanonical({ helper: 'evaluateQuantization', value: rawWeights(SCALE_PREFIX_CASES[0].weights, 0), prefix: 'p' });
  expectPrefix(known.record.trace, 0);
}, 600_000);

const mutationChecks = String.raw`
import importlib.util,sys
from pathlib import Path
if not __debug__:raise RuntimeError('Explicit public mutation checks refuse -O.')
sys.dont_write_bytecode=True
path=Path(sys.argv[1]).resolve()/'oracle/p15/iv63_exact.py'
spec=importlib.util.spec_from_file_location('_iv63_p_mutation_checks',path)
e=importlib.util.module_from_spec(spec);sys.modules[spec.name]=e;spec.loader.exec_module(e)
p=e.strict_json(sys.stdin.read());a=e._authority()
a.check_whole_binding(p['state'],p['record'])
called=[]
def mutate(record):
    if not __debug__:raise RuntimeError('Explicit mutation callback refuses -O.')
    called.append(True)
    record['outputs']['quantization_reconstructed_0_0_product']+=1
# Actual supplied baseline FIRST is also required inside each public hook.
a.check_public_mutation(p['state'],p['record'],mutate)
if called!=[True]:raise AssertionError('Admitted baseline did not reach mutation callback once.')
from copy import deepcopy
bad=deepcopy(p['record']);bad['outputs']['quantization_reconstructed_0_0_product']+=1
called.clear()
try:a.check_public_mutation(p['state'],bad,mutate)
except a.Fault:
    if called:raise AssertionError('Invalid baseline reached mutation callback.')
else:raise AssertionError('Invalid supplied baseline admitted.')
print('complete supplied-baseline checks')
`;
it('both actual roots reach full numerical mutation hooks only AFTER independent complete baseline admission — UNRUN', async () => {
  for (const capture of Object.values(backends)) {
    const packet = await capture(DEFAULT_IV63); await admit(packet);
    expect(await python(['-B', '-c', mutationChecks, ROOT], transport(packet))).toBe('complete supplied-baseline checks');
  }
}, 600_000);
