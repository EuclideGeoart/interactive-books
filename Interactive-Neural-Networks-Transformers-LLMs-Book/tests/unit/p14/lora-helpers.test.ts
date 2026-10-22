// SOURCE ONLY — all helper imports, matrix computations and assertions UNRUN.
import { describe, expect, it } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import type { TransferTrace } from '../../../src/parts/p14/model/transfer';
import { evaluateLora, loraSGD } from '../../../src/parts/p14/model/lora';
import { transferData, transferTrace } from '../../../src/parts/p14/model/transfer';
const base = [295 / 1024, 0, 0, 295 / 1024];
const data = () => transferData(transferTrace(), 'data');
const evaluate = (A: number[], B: number[], rank = 1, alpha = 1) => evaluateLora(base, A, B, data(), rank, alpha, transferTrace(), 'adapter');
describe('IV56 factor materialization, chain rule and simultaneous SGD — SOURCE ONLY, UNRUN', () => {
  it('returns the complete thirteen fields and the actual unchanged readout contract', () => {
    const r = evaluate([1, 0], [0, 0]);
    expect(Object.keys(r)).toEqual(['base', 'A', 'B', 'rank', 'alpha', 'scale', 'product', 'delta', 'weights', 'readout', 'gradientA', 'gradientB', 'tensors']);
    expect(Object.keys(r.readout)).toEqual(['weights', 'predictions', 'trainHalfMSE', 'validationHalfMSE', 'mathematicalGradient', 'effectiveGradient', 'mask', 'tensors']);
    expect(r.readout.tensors).toHaveLength(10); expect(r.weights).toEqual(base); expect(r.readout.weights).toEqual(r.weights);
    expect(r.scale).toBe(1); expect(r.readout.trainHalfMSE).toBe(3967925 / 16777216); expect(r.readout.validationHalfMSE).toBe(3967925 / 33554432);
    expect(r.readout.mathematicalGradient).toEqual([-3645 / 16384, -5 / 32, 5 / 32, -3645 / 16384]);
    expect(r.gradientA).toEqual([0, 0]); expect(r.gradientB).toEqual([-3645 / 16384, 5 / 32]);
  });
  it('moves B while initially zero GA preserves A, then evaluates both output losses', () => {
    const old = evaluate([1, 0], [0, 0]);
    const next = loraSGD(old.A, old.B, old.gradientA, old.gradientB, 1, .5, transferTrace(), 'update');
    expect(Object.keys(next)).toEqual(['A', 'B', 'tensors']); expect(next.A).toEqual([1, 0]); expect(next.B).toEqual([3645 / 32768, -5 / 64]);
    const after = evaluate(next.A, next.B);
    expect(after.weights).toEqual([13085 / 32768, 0, -5 / 64, 295 / 1024]);
    expect(after.readout.trainHalfMSE).toBe(6955772525 / 34359738368); expect(after.readout.validationHalfMSE).toBe(6955772525 / 68719476736);
    expect(after.gradientA).toEqual([-535669875 / 17179869184, 0]); expect(after.gradientB).toEqual([-98415 / 524288, 135 / 1024]);
    const second = loraSGD(after.A, after.B, after.gradientA, after.gradientB, 1, .5, transferTrace(), 'second');
    expect(second.A).toEqual([1 + 535669875 / 34359738368, 0]); expect(second.B).toEqual([215055 / 1048576, -295 / 2048]);
  });
  it('changes both rank and initial effective step scale when alpha remains fixed', () => {
    const A = [1, 0, 0, 1], B = [0, 0, 0, 0];
    const old = evaluate(A, B, 2, 2), next = loraSGD(old.A, old.B, old.gradientA, old.gradientB, 2, .5, transferTrace(), 'full');
    expect(next.A).toEqual(A); expect(next.B).toEqual([3645 / 32768, 5 / 64, -5 / 64, 3645 / 32768]);
    const full = evaluate(next.A, next.B, 2, 2); expect(full.weights).toEqual([13085 / 32768, 5 / 64, -5 / 64, 13085 / 32768]);
    expect(full.readout.trainHalfMSE).toBe(2892617325 / 17179869184);
    const scaled = evaluate(A, B, 2, 1), smaller = loraSGD(scaled.A, scaled.B, scaled.gradientA, scaled.gradientB, 2, .5, transferTrace(), 'scaled');
    const after = evaluate(smaller.A, smaller.B, 2, 1); expect(after.scale).toBe(.5);
    expect(after.weights).toEqual([41405 / 131072, 5 / 256, -5 / 256, 41405 / 131072]);
    expect(after.readout.trainHalfMSE).toBe(60030737325 / 274877906944); expect(after.readout.validationHalfMSE).toBe(60030737325 / 549755813888);
  });
  it('allows rank1 alpha2 without silently treating it as the prior V3 c1 scope', () => {
    const old = evaluate([1, 0], [0, 0], 1, 2), next = loraSGD(old.A, old.B, old.gradientA, old.gradientB, 1, .5, transferTrace(), 'scale2');
    expect(old.scale).toBe(2); expect(next.B).toEqual([3645 / 16384, -5 / 32]);
    const after = evaluate(next.A, next.B, 1, 2); expect(after.weights).toEqual([6005 / 8192, 0, -5 / 16, 295 / 1024]);
    expect(after.readout.trainHalfMSE).toBe((3967925 / 16777216) * (73 / 128));
  });
  it('computes the real both-zero stalled branch despite a nonzero readout gradient', () => {
    for (const rank of [1, 2]) {
      const zero = Array(2 * rank).fill(0), old = evaluate(zero, zero, rank, 1);
      expect(old.gradientA).toEqual(zero); expect(old.gradientB).toEqual(zero); expect(old.readout.mathematicalGradient.some(value => value !== 0)).toBe(true);
      const next = loraSGD(old.A, old.B, old.gradientA, old.gradientB, rank, 2, transferTrace(), 'stalled');
      expect(next.A).toEqual(zero); expect(next.B).toEqual(zero); expect(evaluate(next.A, next.B, rank, 1).weights).toEqual(base);
    }
  });
  it('distinguishes exact structural rank from rounded materialization and a misleading float determinant', () => {
    const epsilon = 2 ** -27, A = [1, 1 + epsilon], B = [1, 1 + epsilon];
    const actual = evaluateLora([0, 0, 0, 0], A, B, data(), 1, 1, transferTrace(), 'rankLimit');
    expect(actual.product).toEqual([1, 1 + epsilon, 1 + epsilon, 1 + 2 * epsilon]);
    // These integers are extracted from the ACTUAL stored words, whose common denominator is 2^27.
    const n = actual.product.map(value => BigInt(value * 2 ** 27));
    expect(n[0] * n[3] - n[1] * n[2]).toBe(-1n); // Exact determinant is -1 / 2^54.
    expect(Object.is(actual.product[0] * actual.product[3] - actual.product[1] * actual.product[2], 0)).toBe(true);
  });
});

function fault(run: () => unknown, code: string) {
  try { run(); } catch (error) {
    expect(error).toBeInstanceOf(NumericalFault); if (!(error instanceof NumericalFault)) throw error;
    expect(error.code).toBe(code); return;
  }
  throw Error('Expected a known numerical helper fault');
}
describe('IV56 ambient helper boundaries and represented zero arithmetic — SOURCE ONLY, UNRUN', () => {
  it('validates the dimension selector before dependent shapes, then every descriptor before values', () => {
    fault(() => evaluateLora(null, null, null, null, NaN, 1, transferTrace(), 'bad'), 'NONFINITE');
    fault(() => evaluateLora(null, null, null, null, 3, 1, transferTrace(), 'bad'), 'INVALID_INPUT');
    fault(() => evaluateLora(base, [1], [0, 0], data(), 1, 1, transferTrace(), 'bad'), 'SHAPE_MISMATCH');
    const hole = [1, 0]; delete hole[1];
    fault(() => evaluateLora([NaN, 0, 0, 0], hole, [0, 0], data(), 1, 1, transferTrace(), 'bad'), 'INVALID_INPUT');
    const accessor = [1, 0]; let reads = 0; Object.defineProperty(accessor, '0', { get() { reads++; return 1; } });
    fault(() => evaluateLora(base, accessor, [0, 0], data(), 1, 1, transferTrace(), 'bad'), 'INVALID_INPUT'); expect(reads).toBe(0);
    const exotic = [1, 0]; Object.setPrototypeOf(exotic, null);
    fault(() => evaluateLora(base, exotic, [0, 0], data(), 1, 1, transferTrace(), 'bad'), 'INVALID_INPUT');
    const rows = data().map(row => row.slice()); delete rows[7][6];
    fault(() => evaluateLora([NaN, 0, 0, 0], [1, 0], [0, 0], rows, 1, 1, transferTrace(), 'bad'), 'INVALID_INPUT');
  });
  it('checks all captured numbers before alpha or eta policy, including inactive computations', () => {
    fault(() => evaluateLora(base, [1, 0], [NaN, 0], data(), 1, 3, transferTrace(), 'bad'), 'NONFINITE');
    fault(() => evaluateLora(base, [1, 0], [0, 0], data(), 1, true, transferTrace(), 'bad'), 'NONFINITE');
    fault(() => evaluateLora(base, [1, 0], [0, 0], data(), 1, 3, transferTrace(), 'bad'), 'INVALID_INPUT');
    fault(() => loraSGD([1, 0], [0, 0], [NaN, 0], [0, 0], 1, 3, transferTrace(), 'bad'), 'NONFINITE');
    fault(() => loraSGD([1, 0], [0, 0], [0, 0], [0, 0], 1, NaN, transferTrace(), 'bad'), 'NONFINITE');
    fault(() => loraSGD([1, 0], [0, 0], [0, 0], [0, 0], 1, 3, transferTrace(), 'bad'), 'INVALID_INPUT');
  });
  it('accepts finite ambient factors and reports actual intermediate overflow', () => {
    expect(evaluate([2, -3], [.25, -.5]).A).toEqual([2, -3]);
    fault(() => evaluate([Number.MAX_VALUE, 0], [2, 0]), 'NONFINITE');
    fault(() => loraSGD([1, 0], [0, 0], [Number.MAX_VALUE, 0], [0, 0], 1, 2, transferTrace(), 'overflow'), 'NONFINITE');
  });
  it('retains old/delta/proposed signed words while publishing both factors together', () => {
    const A = [-0, 2], B = [3, -0], trace = transferTrace();
    const next = loraSGD(A, B, [0, -0], [-0, 0], 1, -0, trace, 'signed');
    expect(Object.is(A[0], -0)).toBe(true); expect(Object.is(B[1], -0)).toBe(true);
    const a = trace.steps.find(step => step.id === 'signed_A_0')!;
    expect(Object.is(a.inputs.old, -0)).toBe(true); expect(Object.is(a.outputs.delta, -0)).toBe(true); expect(Object.is(a.outputs.proposed, 0)).toBe(true);
    expect(Object.is(next.A[0], 0)).toBe(true); expect(next.A[1]).toBe(2); expect(next.B[0]).toBe(3); expect(Object.is(next.B[1], 0)).toBe(true);
    expect(trace.steps.map(step => step.id)).toEqual(['signed_A_0', 'signed_A_1', 'signed_B_0', 'signed_B_1', 'signed_commit']);
    expect(Object.is(trace.steps.at(-1)!.inputs.oldA0, -0)).toBe(true); expect(Object.is(trace.steps.at(-1)!.inputs.oldB1, -0)).toBe(true);
  });
  it('uses the existing trusted observer contract and propagates unknown observer failures', () => {
    const sentinel = new Error('unknown IV56 observer'), observer: TransferTrace = { steps: [], add() { throw sentinel; } };
    expect(() => evaluateLora(base, [1, 0], [0, 0], data(), 1, 1, observer, 'observed')).toThrow(sentinel);
    expect(() => loraSGD([1, 0], [0, 0], [0, 0], [0, 0], 1, .5, observer, 'observed')).toThrow(sentinel);
  });
});

describe('IV56 reused trace factory operand boundary — SOURCE ONLY, UNRUN', () => {
  it('rejects nonnumeric/nonfinite inputs and outputs before saving any operation', () => {
    for (const bad of [true, false, null, '0', NaN, Infinity, -Infinity, 1n]) for (const side of ['inputs', 'outputs']) {
      const trace = transferTrace(), inputs = (side === 'inputs' ? { n: bad } : {}) as unknown as Record<string, number>, outputs = (side === 'outputs' ? { n: bad } : {}) as unknown as Record<string, number>;
      fault(() => trace.add('bad', '', '', '', inputs, outputs), 'NONFINITE'); expect(trace.steps).toHaveLength(0);
    }
  });
});

it('keeps the existing ASCII prefix guard after LoRA numeric admission — SOURCE ONLY, UNRUN', () => {
  const rows = data();
  for (const prefix of ['', '1bad', 'bad-prefix', 'ä', 'pair\n', 'pair\r', 'pair\r\n', 'pair\u2028', 'pair\u2029']) {
    fault(() => evaluateLora(base, [1, 0], [0, 0], rows, 1, 1, transferTrace(), prefix), 'INVALID_INPUT');
    fault(() => loraSGD([1, 0], [0, 0], [0, 0], [0, 0], 1, .5, transferTrace(), prefix), 'INVALID_INPUT');
  }
  fault(() => evaluateLora(base, [1, 0], [NaN, 0], rows, 1, 1, transferTrace(), ''), 'NONFINITE');
  fault(() => loraSGD([1, 0], [0, 0], [NaN, 0], [0, 0], 1, .5, transferTrace(), ''), 'NONFINITE');
  const trace = transferTrace(); loraSGD([1, 0], [0, 0], [0, 0], [0, 0], 1, .5, trace, 'A_09'); expect(trace.steps.every(s => s.id.startsWith('A_09_'))).toBe(true);
});
