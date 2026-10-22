// SOURCE ONLY — imports, native/model calls, subprocesses and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { NumericalFault } from '../../../src/platform/numerics';
import { decoderState, decoderTrace, decoderBlock, evaluateDecoder } from '../../../src/parts/p15/model/decoder';
import { DEFAULT_IV59, deriveIV59 } from '../../../src/parts/p15/model/iv59';
import { ROOT, launch } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
const authorityPath = resolve(ROOT, 'oracle/p15/iv59_exact.py');
type TraceCall = { id: string; label: string; equation: string; explanation: string; inputs: Record<string, number>; outputs: Record<string, number> };
type Selector = { helper: 'decoderState'; value: unknown } | { helper: 'DEFAULT_IV59' }
  | { helper: 'decoderBlock'; features: unknown; gains: unknown; prefix: string }
  | { helper: 'evaluateDecoder'; value: unknown; prefix: string }
  | { helper: 'decoderTrace'; calls: TraceCall[] };
function actual(selector: Selector): unknown {
  const needsTrace = ['decoderBlock', 'evaluateDecoder', 'decoderTrace'].includes(selector.helper);
  const trace = decoderTrace();
  const saved = () => ({ outputs: trace.outputs, steps: trace.steps });
  try {
    switch (selector.helper) {
      case 'decoderState': return decoderState(selector.value);
      case 'DEFAULT_IV59': return DEFAULT_IV59;
      case 'decoderBlock': return { result: decoderBlock(selector.features, selector.gains, trace, selector.prefix), trace: saved() };
      case 'evaluateDecoder': return { result: evaluateDecoder(selector.value, trace, selector.prefix), trace: saved() };
      case 'decoderTrace':
        for (const call of selector.calls) trace.add(call.id, call.label, call.equation, call.explanation, call.inputs, call.outputs);
        return saved();
    }
  } catch (error) {
    if (!(error instanceof NumericalFault)) throw error;
    const known = { error: { code: error.code, reason: error.message } };
    return needsTrace ? { ...known, trace: saved() } : known;
  }
}
function admit(state: Selector, record: unknown, faultCode?: string) {
  const query = launch([authorityPath, '--verify', '-'], transport({ state, record }));
  expect(query.error).toBeUndefined(); expect(query.status, query.stderr).toBe(0);
  const report = JSON.parse(query.stdout); expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', faultCode ? 'code' : 'helper']);
  expect(report).toEqual(faultCode
    ? { status: 'verified-expected-helper-fault', chapter: 'IV-59', scope: 'complete-captured-helper-fault', code: faultCode }
    : { status: 'verified-helper', chapter: 'IV-59', scope: 'complete-ordered-public-helper', helper: state.helper });
}
function reject(state: Selector, record: unknown) {
  const query = launch([authorityPath, '--verify', '-'], transport({ state, record }));
  expect(query.error).toBeUndefined(); expect(query.status).toBe(1);
  expect(JSON.parse(query.stdout).status).toBe('verification-failed');
}
const gains = { q: 1, k: .5, v: 1, o: .25, f: .25 };
const call = (id: string): TraceCall => ({ id, label: 'Saved words', equation: 'y=x', explanation: 'Literal trace witness; no arithmetic is recomputed.', inputs: { x: -0 }, outputs: { y: -0 } });

describe('IV59 complete actual helper captures independently admitted — SOURCE ONLY, UNRUN', () => {
  const selectors: Selector[] = [
    { helper: 'DEFAULT_IV59' }, { helper: 'decoderState', value: { ...DEFAULT_IV59, q1: -0, biasEOS: -0 } },
    { helper: 'decoderBlock', features: [1, -0], gains, prefix: 'one' },
    { helper: 'decoderBlock', features: [-16, 16, 0, -0], gains: { ...gains, v: -1, o: -0 }, prefix: 'two' },
    { helper: 'decoderBlock', features: [-16, 16, 0, 0, 16, -16], gains, prefix: 'three' },
    { helper: 'evaluateDecoder', value: DEFAULT_IV59, prefix: 'whole' },
    { helper: 'evaluateDecoder', value: { ...DEFAULT_IV59, o1: 0, f1: 0, o2: 0, f2: 0 }, prefix: 'zero' },
    { helper: 'decoderTrace', calls: [call('first'), call('second')] },
  ];
  for (const [index, state] of selectors.entries()) it(`admits actual helper and complete collector ${index}`, () => {
    const record = actual(state); admit(state, record);
  });
  it('admits only complete actual captured known helper faults, retaining partial trace', () => {
    const cases: Array<[Selector, string]> = [
      [{ helper: 'decoderState', value: { ...DEFAULT_IV59, token0: 256 } }, 'INVALID_INPUT'],
      [{ helper: 'decoderBlock', features: [17, 0], gains, prefix: 'bad' }, 'INVALID_INPUT'],
      [{ helper: 'decoderBlock', features: [1, 0], gains, prefix: 'bad-prefix' }, 'INVALID_INPUT'],
      [{ helper: 'evaluateDecoder', value: {}, prefix: 'bad' }, 'INVALID_INPUT'],
      [{ helper: 'decoderTrace', calls: [call('same'), call('same')] }, 'INVALID_INPUT'],
    ];
    for (const [state, code] of cases) { const record = actual(state); admit(state, record, code); }
    const state: Selector = { helper: 'decoderTrace', calls: [call('same'), call('same')] };
    const record = actual(state) as { trace: { outputs: unknown; steps: unknown[] } };
    const bad = clone(record); bad.trace.steps = []; reject(state, bad);
  });
  it('rejects omitted collectors and isolated native, tensor, frame and signed-zero copy changes', () => {
    const state: Selector = { helper: 'decoderBlock', features: [1, 0, 1, .5], gains, prefix: 'capture' };
    const record = actual(state) as any; admit(state, record);
    reject(state, record.result); reject(state, { result: record.result });
    for (const edit of [
      (r: any) => { r.result.tensors[0].provenance += ' changed'; },
      (r: any) => { r.result.natives[0].kind = 'exp'; },
      (r: any) => { r.trace.steps[0].label += ' changed'; },
      (r: any) => { const key = Object.keys(r.trace.outputs)[0]; delete r.trace.outputs[key]; },
    ]) { const bad = clone(record); edit(bad); expect(transport(bad)).not.toBe(transport(record)); reject(state, bad); }
    const traceState: Selector = { helper: 'decoderTrace', calls: [call('capture')] };
    const traceRecord = actual(traceState) as any; admit(traceState, traceRecord);
    const changed = clone(traceRecord); changed.steps[0].inputs.x = 0; reject(traceState, changed);
  });
  it('preserves ordinary raw-root invalid-input semantics when helper is an extra raw field', () => {
    const state = { ...DEFAULT_IV59, helper: 'decoderState', value: {} }, record = deriveIV59(state);
    expect(record.status).toBe('unavailable');
    const query = launch([authorityPath, '--verify', '-'], transport({ state, record }));
    expect(query.error).toBeUndefined(); expect(query.status, query.stderr).toBe(0);
    expect(JSON.parse(query.stdout)).toEqual({ status: 'verified-expected-fault', chapter: 'IV-59', scope: 'complete-unavailable-record', code: 'INVALID_INPUT' });
  });
});
