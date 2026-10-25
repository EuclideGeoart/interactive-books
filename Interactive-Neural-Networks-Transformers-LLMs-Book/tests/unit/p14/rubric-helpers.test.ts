// SOURCE ONLY — imports, arithmetic, assertions and all validation UNRUN.
import { describe, expect, it } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { DEFAULT_IV58 } from '../../../src/parts/p14/model/iv58';
import { evaluateRubric, rubricState, rubricTrace, type RubricTrace, type RubricState } from '../../../src/parts/p14/model/rubric';
const evaluate = (patch = {}) => evaluateRubric({ ...DEFAULT_IV58, ...patch }, rubricTrace(), 'sample');
function fault(run: () => unknown, code: string) {
  try { run(); } catch (error) { expect(error).toBeInstanceOf(NumericalFault); if (!(error instanceof NumericalFault)) throw error; expect(error.code).toBe(code); return; }
  throw Error('Expected a known helper fault');
}
describe('IV58 independent hand anchors and rounding counterexamples — SOURCE ONLY, UNRUN', () => {
  it('retains the fourteen-field helper and complete default intermediates', () => {
    const trace = rubricTrace(), r = evaluateRubric(DEFAULT_IV58, trace, 'sample');
    expect(Object.keys(r)).toEqual(['state', 'complement', 'products', 'scores', 'means', 'criterionMeans', 'ranks', 'passes', 'criterionDifference', 'criterionDisagreement', 'aggregateDifference', 'aggregateDisagreement', 'weightGradient', 'tensors']);
    expect(r.complement).toBe(.25); expect(r.products).toEqual([1.5, 0, .75, .5, 0, .5, 1.5, .25]);
    expect(r.scores).toEqual([1.5, 1.25, .5, 1.75]); expect(r.means).toEqual([1.375, 1.125]);
    expect(r.criterionMeans).toEqual([1.5, 1, 1, 1.5]); expect(r.ranks).toEqual([1, -1, 1]);
    expect(r.passes).toEqual([1, 1, 0, 1, 1, 0]);
    expect(r.criterionDifference).toEqual([1, -2, -2, 1]); expect(r.criterionDisagreement).toEqual([1, 2, 2, 1]);
    expect(r.aggregateDifference).toEqual([.25, -1.25]); expect(r.aggregateDisagreement).toEqual([.25, 1.25]);
    expect(r.weightGradient).toEqual([2, -1, -2, 1, .5, -.5]);
    expect(trace.steps.find(s => s.id === 'sample_agreement')?.outputs).toEqual({ annotatorAgreementCategory: 1 });
    expect(trace.steps).toHaveLength(33); expect(r.tensors).toHaveLength(13); expect(r.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(56);
  });
  it('changes the rubric preference when the weighting rule changes, with unchanged authored ratings', () => {
    const a = evaluate(), b = evaluate({ w: .25 }); expect(b.means).toEqual([1.125, 1.375]); expect(b.ranks).toEqual([-1, 1, -1]);
    expect(b.criterionMeans).toEqual(a.criterionMeans); expect(b.criterionDisagreement).toEqual(a.criterionDisagreement);
    const tied = evaluate({ w: .5 }); expect(tied.scores).toEqual([1, 1.5, 1, 1.5]); expect(tied.ranks).toEqual([0, 0, 0]);
    expect(tied.means).toEqual([1.25, 1.25]); expect(tied.passes.slice(4)).toEqual([1, 1]); expect(tied.aggregateDisagreement).toEqual([.5, .5]);
  });
  it('computes both criterion products at both endpoints and treats threshold equality inclusively', () => {
    expect(evaluate({ w: 0 }).scores).toEqual([0, 2, 2, 1]); expect(evaluate({ w: 0 }).means).toEqual([1, 1.5]);
    expect(evaluate({ w: 1 }).scores).toEqual([2, 1, 0, 2]); expect(evaluate({ w: 1 }).means).toEqual([1.5, 1]);
    expect(evaluate({ tau: 0 }).passes).toEqual([1, 1, 1, 1, 1, 1]); expect(evaluate({ tau: 2 }).passes).toEqual([0, 0, 0, 0, 0, 0]);
    const allTwos = { scoreA00: 2, scoreA01: 2, scoreA10: 2, scoreA11: 2, scoreB00: 2, scoreB01: 2, scoreB10: 2, scoreB11: 2, tau: 2 };
    expect(evaluate(allTwos).passes).toEqual([1, 1, 1, 1, 1, 1]);
  });
  it('uses the saved rounded complement rather than the real algebraic shortcut', () => {
    const u = 2 ** -55, w = .125 + 3 * u, r = evaluate({ w });
    expect(Object.is(r.complement, .875 - 4 * u)).toBe(true);
    expect(Object.is(r.scores[1], 1.875 - 8 * u)).toBe(true);
    expect(Object.is(2 - w, 1.875)).toBe(true); expect(Object.is(r.scores[1], 2 - w)).toBe(false);
  });
  it('compares actual saved scores near a rounding tie, without ideal-gap substitution', () => {
    const r = evaluate({ w: .5 - 2 ** -54 });
    expect(r.complement).toBe(.5); expect(r.scores).toEqual([1 - 2 ** -53, 1.5, 1, 1.5]);
    expect(r.ranks).toEqual([-1, 0, 0]); expect(r.means).toEqual([1.25, 1.25]);
    const trace = rubricTrace(); evaluateRubric({ ...DEFAULT_IV58, w: .5 - 2 ** -54 }, trace, 'sample');
    expect(trace.steps.find(s => s.id === 'sample_agreement')?.outputs.annotatorAgreementCategory).toBe(2);
  });
  it('traces all four agreement categories without using the mean rank', () => {
    const sameA = { scoreA00: 2, scoreA01: 2, scoreA10: 2, scoreA11: 2, scoreB00: 0, scoreB01: 0, scoreB10: 0, scoreB11: 0 };
    for (const [patch, category] of [[{}, 1], [{ w: .5 }, 0], [{ w: .5 - 2 ** -54 }, 2], [sameA, 3]] as const) {
      const trace = rubricTrace(); evaluateRubric({ ...DEFAULT_IV58, ...patch }, trace, 'sample');
      const step = trace.steps.find(s => s.id === 'sample_agreement')!; expect(Object.keys(step.inputs)).toEqual(['rank0', 'rank1']); expect(step.outputs.annotatorAgreementCategory).toBe(category);
    }
  });
});
describe('IV58 trust boundaries, actual WORD copies and detached observations — SOURCE ONLY, UNRUN', () => {
  it('preserves all ten negative-zero raw words in captured state and storage', () => {
    const raw = { scoreA00: -0, scoreA01: -0, scoreA10: -0, scoreA11: -0, scoreB00: -0, scoreB01: -0, scoreB10: -0, scoreB11: -0, w: -0, tau: -0 };
    const state = rubricState(raw), r = evaluateRubric(raw, rubricTrace(), 'sample');
    for (const value of Object.values(state)) expect(Object.is(value, -0)).toBe(true);
    for (const value of r.tensors.find(t => t.id === 'sample_Raw')!.values) expect(Object.is(value, -0)).toBe(true);
    expect(r.tensors.find(t => t.id === 'sample_Raw')!.dtype).toBe('float64');
    for (const id of ['sample_Ranks', 'sample_Passes']) { const t = r.tensors.find(t => t.id === id)!; expect(t.dtype).toBe('int32'); expect(t.precision).toBe(0); }
  });
  it('checks all raw guards before prefix and never invokes raw accessors', () => {
    fault(() => evaluateRubric({ ...DEFAULT_IV58, tau: NaN }, rubricTrace(), ''), 'NONFINITE');
    for (const prefix of ['', '1bad', 'bad-prefix', 'ä', 'pair\n', 'pair\r', 'pair\r\n', 'pair\u2028', 'pair\u2029']) fault(() => evaluateRubric(DEFAULT_IV58, rubricTrace(), prefix), 'INVALID_INPUT');
    for (const prefix of ['a', 'Z9_ok']) expect(evaluateRubric(DEFAULT_IV58, rubricTrace(), prefix).tensors[0].id).toBe(`${prefix}_Raw`);
  });
  it('propagates unknown observer errors and keeps caller and retained results detached', () => {
    const sentinel = new Error('unknown observer'), observer: RubricTrace = { steps: [], add() { throw sentinel; } };
    expect(() => evaluateRubric(DEFAULT_IV58, observer, 'sample')).toThrow(sentinel);
    const raw: RubricState = { ...DEFAULT_IV58 }, r = evaluateRubric(raw, rubricTrace(), 'sample'); raw.w = 0;
    expect(r.state.w).toBe(.75); expect(Object.isFrozen(r)).toBe(true); expect(Object.isFrozen(r.products)).toBe(true); expect(Object.isFrozen(r.tensors[0].values)).toBe(true);
  });
  it('rejects nonnumeric/nonfinite observer operands on both sides without saving a partial frame', () => {
    for (const bad of [true, false, null, '0', NaN, Infinity, -Infinity, 1n]) for (const side of ['inputs', 'outputs']) {
      const trace = rubricTrace(), inputs = side === 'inputs' ? { bad } : { good: 0 }, outputs = side === 'outputs' ? { bad } : { good: 0 };
      fault(() => trace.add('operand', 'Title', 'x=x', 'Text', inputs as unknown as Record<string, number>, outputs as unknown as Record<string, number>), 'NONFINITE'); expect(trace.steps).toHaveLength(0);
    }
  });
  it('captures changing numeric accessors once and saves the validated operand on each side', () => {
    for (const side of ['inputs', 'outputs']) {
      let reads = 0; const changing = Object.defineProperty({}, 'value', { enumerable: true, get() { reads++; return reads === 1 ? -0 : NaN; } }) as Record<string, number>;
      const trace = rubricTrace(); trace.add('captured', 'Title', 'x=x', 'Text', side === 'inputs' ? changing : { value: 1 }, side === 'outputs' ? changing : { value: 1 });
      expect(reads).toBe(1); expect(Object.is((side === 'inputs' ? trace.steps[0].inputs : trace.steps[0].outputs).value, -0)).toBe(true);
    }
  });
  it('rejects duplicate IDs before operands, and validates operands before the 512-frame capacity', () => {
    const trace = rubricTrace(); trace.add('same', 'Title', 'x=x', 'Text', {}, {});
    const sentinel = new Error('must not read duplicate operand'), unread = Object.defineProperty({}, 'value', { enumerable: true, get() { throw sentinel; } });
    fault(() => trace.add('same', 'Title', 'x=x', 'Text', unread, {}), 'INVALID_INPUT'); expect(trace.steps).toHaveLength(1);
    const cap = rubricTrace(); for (let i = 0; i < 512; i++) cap.add(`step_${i}`, 'Title', 'x=x', 'Text', { x: 0 }, { y: 0 });
    fault(() => cap.add('bad', 'Title', 'x=x', 'Text', { x: NaN }, {}), 'NONFINITE');
    fault(() => cap.add('full', 'Title', 'x=x', 'Text', { x: 0 }, {}), 'UNSUPPORTED_SIZE'); expect(cap.steps).toHaveLength(512);
  });
});

it('keeps negative arithmetic zeros with positive weights, distinct from absolute differences — SOURCE ONLY, UNRUN', () => {
  const r = evaluate({ scoreA00: -0, scoreA01: -0, scoreA10: -0, scoreA11: -0, scoreB00: -0, scoreB01: -0, scoreB10: -0, scoreB11: -0, tau: -0 });
  for (const value of [...r.products, ...r.scores, ...r.means, ...r.criterionMeans]) expect(Object.is(value, -0)).toBe(true);
  for (const value of [...r.criterionDifference, ...r.criterionDisagreement, ...r.aggregateDifference, ...r.aggregateDisagreement]) expect(Object.is(value, 0)).toBe(true);
  expect(r.passes).toEqual([1, 1, 1, 1, 1, 1]);
});
