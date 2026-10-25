// SOURCE ONLY — imports, native calls, arithmetic and assertions UNRUN.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { DEFAULT_IV57 } from '../../../src/parts/p14/model/iv57';
import { evaluatePreference, preferenceState, preferenceTrace, type PreferenceTrace, type PreferenceState } from '../../../src/parts/p14/model/preference';
const evaluate = (patch = {}) => evaluatePreference({ ...DEFAULT_IV57, ...patch }, preferenceTrace(), 'sample');
afterEach(() => vi.restoreAllMocks());
function fault(run: () => unknown, code: string) {
  try { run(); } catch (error) { expect(error).toBeInstanceOf(NumericalFault); if (!(error instanceof NumericalFault)) throw error; expect(error.code).toBe(code); return; }
  throw Error('Expected a known helper fault');
}
describe('IV57 preference mathematics and native occurrences — SOURCE ONLY, UNRUN', () => {
  it('retains the complete ten-field helper and default formal versus effective gradients', () => {
    const r = evaluate();
    expect(Object.keys(r)).toEqual(['state', 'loss', 'margin', 'probability', 'complement', 'formalGradient', 'effectiveGradient', 'mask', 'elementary', 'tensors']);
    expect(r.margin).toBe(0); expect(r.probability).toBe(.5); expect(r.complement).toBe(.5);
    expect(r.loss).toBe(Math.log1p(1));
    expect(r.formalGradient).toEqual([-.5, .5, .5, -.5, -0]);
    expect(Object.is(r.formalGradient[4], -0)).toBe(true);
    expect(r.effectiveGradient).toEqual([-.5, .5, 0, 0, 0]);
    expect(r.effectiveGradient.slice(2).every(value => Object.is(value, 0))).toBe(true);
    expect(r.mask).toEqual([1, 1, 0, 0, 0]);
  });
  it('records exactly five actual exponentials and one log1p, including beta zero', () => {
    for (const beta of [1, 0, -0]) {
      const exp = vi.spyOn(Math, 'exp'), log1p = vi.spyOn(Math, 'log1p');
      const trace = preferenceTrace(), r = evaluatePreference({ ...DEFAULT_IV57, beta }, trace, 'sample');
      expect(exp).toHaveBeenCalledTimes(5); expect(log1p).toHaveBeenCalledTimes(1);
      expect(r.elementary.map(e => e.kind)).toEqual(['exp', 'exp', 'exp', 'exp', 'exp', 'log1p']);
      expect(r.elementary.slice(0, 4).map(e => e.input)).toEqual([-2, -2, -2, -2]);
      expect(Object.is(r.elementary[4].input, -0)).toBe(true); expect(r.elementary[4].output).toBe(1);
      for (const e of r.elementary) {
        expect(Object.keys(e)).toEqual(['id', 'kind', 'input', 'output']);
        const frame = trace.steps.find(s => s.id === e.id)!;
        expect(frame.inputs).toEqual({ argument: e.input }); expect(frame.outputs).toEqual({ value: e.output });
      }
      vi.restoreAllMocks();
    }
  });
  it('reverses raw-coordinate gradients with the preference label while keeping a tied loss', () => {
    const r = evaluate({ preferred: 1 });
    expect(r.loss).toBe(evaluate().loss); expect(r.formalGradient).toEqual([.5, -.5, -.5, .5, -0]);
    expect(r.effectiveGradient).toEqual([.5, -.5, 0, 0, 0]);
  });
  it('distinguishes zero beta policy sensitivity from nonzero formal beta sensitivity', () => {
    for (const beta of [0, -0]) {
      const r = evaluate({ policyA: -1, beta });
      expect(r.loss).toBe(Math.log1p(1)); expect(r.complement).toBe(.5); expect(r.formalGradient[4]).toBe(-.5);
      expect(Object.is(r.formalGradient[0], beta === 0 && !Object.is(beta, -0) ? -0 : 0)).toBe(true);
      expect(Object.is(r.formalGradient[1], beta)).toBe(true);
      expect(r.effectiveGradient.slice(2).every(value => Object.is(value, 0))).toBe(true);
    }
  });
  it('retains direct stable complement and finite loss at both extreme permitted margins', () => {
    for (const preferred of [0, 1]) {
      const r = evaluate({ policyA: -1, policyB: -8, referenceA: -8, referenceB: -1, beta: 2, preferred });
      expect(Math.abs(r.margin)).toBe(28); expect(Number.isFinite(r.loss)).toBe(true); expect(r.loss).toBeGreaterThan(0);
      const t = r.elementary[4].output, d = 1 + t;
      expect(Object.is(r.complement, r.margin >= 0 ? t / d : 1 / d)).toBe(true);
      expect(r.probability).toBeGreaterThan(0); expect(r.complement).toBeGreaterThan(0);
    }
  });
  it('keeps relative policy gaps while raw probability displays change under a common score shift', () => {
    const a = evaluate({ policyA: -2, policyB: -3 }), b = evaluate({ policyA: -2.5, policyB: -3.5 });
    expect(a.margin).toBe(b.margin); expect(Object.is(a.loss, b.loss)).toBe(true);
    expect(Object.is(a.elementary[0].output, b.elementary[0].output)).toBe(false);
    for (const r of [a, b]) expect(r.elementary[0].output + r.elementary[1].output).toBeLessThan(1);
  });
});
describe('IV57 helper observers and detached copies — SOURCE ONLY, UNRUN', () => {
  it('validates raw input before prefix, without invoking accessors', () => {
    fault(() => evaluatePreference({ ...DEFAULT_IV57, beta: NaN }, preferenceTrace(), ''), 'NONFINITE');
    for (const prefix of ['', '1bad', 'bad-prefix', 'ä', 'pair\n', 'pair\r', 'pair\r\n', 'pair\u2028', 'pair\u2029']) fault(() => evaluatePreference(DEFAULT_IV57, preferenceTrace(), prefix), 'INVALID_INPUT');
    const captured = preferenceState({ ...DEFAULT_IV57, beta: -0 }); expect(Object.is(captured.beta, -0)).toBe(true);
  });
  it('propagates an unknown structural observer error and does not mutate input', () => {
    const sentinel = new Error('unknown observer'), trace: PreferenceTrace = { steps: [], add() { throw sentinel; } };
    expect(() => evaluatePreference(DEFAULT_IV57, trace, 'sample')).toThrow(sentinel);
    const raw: PreferenceState = { ...DEFAULT_IV57 }, r = evaluatePreference(raw, preferenceTrace(), 'sample'); raw.policyA = -3;
    expect(r.state.policyA).toBe(-2); expect(Object.isFrozen(r)).toBe(true); expect(Object.isFrozen(r.formalGradient)).toBe(true);
  });
  it('rejects nonnumeric/nonfinite observer operands on both sides before retaining any frame', () => {
    for (const bad of [true, false, null, '0', NaN, Infinity, -Infinity, 1n]) for (const side of ['inputs', 'outputs']) {
      const trace = preferenceTrace(), inputs = side === 'inputs' ? { bad } : { good: 0 }, outputs = side === 'outputs' ? { bad } : { good: 0 };
      fault(() => trace.add('operand', 'Title', 'x=x', 'Text', inputs as unknown as Record<string, number>, outputs as unknown as Record<string, number>), 'NONFINITE');
      expect(trace.steps).toHaveLength(0);
    }
  });
  it('captures each numeric accessor once and saves the validated value on both sides', () => {
    for (const side of ['inputs', 'outputs']) {
      let reads = 0; const changing = Object.defineProperty({}, 'value', { enumerable: true, get() { reads++; return reads === 1 ? -0 : NaN; } }) as Record<string, number>;
      const trace = preferenceTrace();
      trace.add('captured', 'Title', 'x=x', 'Text', side === 'inputs' ? changing : { value: 1 }, side === 'outputs' ? changing : { value: 1 });
      expect(reads).toBe(1); expect(trace.steps).toHaveLength(1);
      expect(Object.is((side === 'inputs' ? trace.steps[0].inputs : trace.steps[0].outputs).value, -0)).toBe(true);
      expect(Object.isFrozen(trace.steps[0].inputs)).toBe(true); expect(Object.isFrozen(trace.steps[0].outputs)).toBe(true);
    }
  });
  it('rejects duplicate IDs and enforces the existing 512-frame bound without a partial save', () => {
    const duplicate = preferenceTrace(); duplicate.add('same', 'Title', 'x=x', 'Text', { x: 0 }, { y: 0 });
    expect(() => duplicate.add('same', 'Title', 'x=x', 'Text', { x: 1 }, { y: 1 })).toThrow(); expect(duplicate.steps).toHaveLength(1);
    const cap = preferenceTrace(); for (let i = 0; i < 512; i++) cap.add(`step_${i}`, 'Title', 'x=x', 'Text', { x: 0 }, { y: 0 });
    expect(() => cap.add('overflow', 'Title', 'x=x', 'Text', { x: 0 }, { y: 0 })).toThrow(); expect(cap.steps).toHaveLength(512);
  });
});
