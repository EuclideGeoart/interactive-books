import { describe, expect, test } from 'vitest';
import fixture from '../../../fixtures/p07/iv31.json';
import { DEFAULT_IV31, deriveIV31 } from '../../../src/parts/p07/model/iv31';
import { componentState, componentTrace, featureNorm } from '../../../src/parts/p07/model/components';
import { boundaries, close, defined, detachedTrace, exact, fault, fullContract, rejected, values } from './a_support';

describe('IV31 independent D2 difference-square identities and literal symbolic roots — UNRUN', () => {
  test.each(fixture.cases)('$id', example => {
    const s = { ...DEFAULT_IV31, ...example.patch }, r = defined(deriveIV31, s); fullContract(r, s, 31);
    for (const id of ['mean', 'variance', 'meanSquare', 'centered'] as const) values(r, id).forEach((a, i) => close(a, example[id][i]));
    // The tagged tiny case uses rounded literal radicands; the Decimal oracle retains their positive q² term.
    for (const [kind, id] of [['ln', 'LN'], ['rms', 'RMS']] as const) {
      const roots = kind === 'ln' ? example.lnRadicands : example.rmsRadicands, numerators = kind === 'ln' ? example.lnNumerators : example.rmsNumerators;
      values(r, id).forEach((a, i) => {
        const scaled = numerators[i]/Math.sqrt(roots[Math.floor(i/2)]), addend = kind === 'ln' ? (i%2 ? s.beta1 : s.beta0) : 0;
        close(a, scaled+addend, Math.abs(scaled)+Math.abs(addend));
      });
    }
    if ('LNExact' in example && example.LNExact) exact(values(r, 'LN'), example.LNExact);
    for (let n = 0; n < s.B*s.T; n++) {
      const [a, b] = values(r, 'X').slice(2*n, 2*n+2), mean = (a+b)/2, variance = (a-b)**2/4, ms = (a*a+b*b)/2;
      close(values(r, 'mean')[n], mean); close(values(r, 'variance')[n], variance); close(values(r, 'meanSquare')[n], ms);
      const normalized = values(r, 'LNNormalized').slice(2*n, 2*n+2);
      close((normalized[0]**2+normalized[1]**2)/2, variance/(variance+s.epsilon));
      close(normalized[0]+normalized[1], 0); close(ms, variance+mean*mean);
    }
  });
  test('all 19 own bounded scalars and inactive inputs; exact supported stage', () => {
    expect(DEFAULT_IV31).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV31)).toHaveLength(19);
    boundaries(deriveIV31, DEFAULT_IV31); fixture.badPatches.forEach(p => rejected(deriveIV31, { ...DEFAULT_IV31, ...p }));
    detachedTrace(deriveIV31, DEFAULT_IV31, { B: 2, T: 1, gamma0: -1 });
    fault(() => componentState(DEFAULT_IV31, 32 as 31), 'INVALID_INPUT');
    const s = { ...DEFAULT_IV31, T: 1 }, original = defined(deriveIV31, s), inactive = defined(deriveIV31, { ...s, x121: -4 });
    expect(inactive.outputs).toEqual(original.outputs); expect(inactive.tensors).toEqual(original.tensors); expect(inactive.steps.slice(1)).toEqual(original.steps.slice(1));
    expect(inactive.steps[0].inputs).toEqual({ ...s, x121: -4 }); expect(inactive.steps[0].inputs).not.toEqual(original.steps[0].inputs);
    rejected(deriveIV31, { ...s, x121: NaN }); rejected(deriveIV31, { ...s, beta1: Infinity });
  });
  test('all six B/T combinations and isolated token/batch feature statistics', () => {
    for (const B of [1, 2]) for (const T of [1, 2, 3]) {
      const s = { ...DEFAULT_IV31, B, T }, a = defined(deriveIV31, s); fullContract(a, s, 31); expect(a.steps).toHaveLength(1+6*B*T);
    }
    const s = { ...DEFAULT_IV31, B: 2 }, a = defined(deriveIV31, s), b = defined(deriveIV31, { ...s, x100: 3 });
    for (const id of ['LN', 'RMS', 'centered', 'LNNormalized', 'RMSNormalized']) {
      exact(values(a, id).slice(0, 6), values(b, id).slice(0, 6)); exact(values(a, id).slice(8), values(b, id).slice(8));
    }
    for (const id of ['mean', 'variance', 'meanSquare', 'lnDenominator', 'rmsDenominator']) {
      exact(values(a, id).slice(0, 3), values(b, id).slice(0, 3)); exact(values(a, id).slice(4), values(b, id).slice(4));
    }
  });
  test('real LN shift identity, epsilon scale counterexample and RMS affine distinctions', () => {
    const s = { ...DEFAULT_IV31, T: 1, epsilon: 1 }, a = defined(deriveIV31, s);
    const shift = defined(deriveIV31, { ...s, x000: 4, x001: 2 });
    exact(values(a, 'LN'), values(shift, 'LN')); expect(values(a, 'RMS')).not.toEqual(values(shift, 'RMS'));
    const scale = defined(deriveIV31, { ...s, x000: 1.5, x001: 0.5 });
    expect(values(a, 'LN')).not.toEqual(values(scale, 'LN')); expect(values(a, 'RMS')).not.toEqual(values(scale, 'RMS'));
    const affine = defined(deriveIV31, { ...s, gamma0: 2, gamma1: -1, beta0: 0.5, beta1: -0.5 });
    values(a, 'LNNormalized').forEach((v, i) => close(values(affine, 'LN')[i], (i ? -1 : 2)*v+(i ? -0.5 : 0.5)));
    const beta = defined(deriveIV31, { ...s, beta0: 2, beta1: -3 }); exact(values(beta, 'RMS'), values(a, 'RMS'));
    const constant = defined(deriveIV31, { ...s, x000: 2, x001: 2, beta0: 1, beta1: -1 });
    exact(values(constant, 'LN'), [1, -1]); expect(values(constant, 'RMS').every(x => x !== 0)).toBe(true);
    const zero = defined(deriveIV31, { ...s, x000: 0, x001: 0, beta0: 1, beta1: -1 }); exact(values(zero, 'LN'), [1, -1]); exact(values(zero, 'RMS'), [0, 0]);
    close(values(a, 'LNNormalized')[0]**2, 0.5); expect(values(a, 'LNNormalized')[0]**2).toBeLessThan(1);
  });
  test('shared kernel accepts derived rows beyond raw bounds and rejects malformed complete inputs', () => {
    const kernel = (kind: 'layer' | 'rms', x = [1, -1], gamma = [1, 1], beta = [0, 0], epsilon = 1) => featureNorm(kind, 'direct', x, gamma, beta, epsilon, componentTrace());
    for (const kind of ['layer', 'rms'] as const) {
      const r = kernel(kind, [8, -8], [2, -1], [9, 10], 8); expect(r.values.every(Number.isFinite)).toBe(true);
      const sparse = [1, 2]; delete sparse[1];
      for (const bad of [[], [1], [1, 2, 3], sparse, new Float64Array([1, 2])]) for (const slot of [0, 1, 2]) {
        const args = [[1, -1], [1, 1], [0, 0]]; args[slot] = bad as number[];
        fault(() => kernel(kind, args[0], args[1], args[2]), 'SHAPE_MISMATCH');
      }
      for (const value of [NaN, Infinity, -Infinity, true, '1']) for (const slot of [0, 1, 2]) {
        const args = [[1, -1], [1, 1], [0, 0]]; args[slot] = [value, 0] as number[];
        fault(() => kernel(kind, args[0], args[1], args[2]), 'NONFINITE');
      }
      for (const epsilon of [0, -1]) fault(() => kernel(kind, [1, -1], [1, 1], [0, 0], epsilon), 'INVALID_INPUT');
      for (const epsilon of [NaN, Infinity]) fault(() => kernel(kind, [1, -1], [1, 1], [0, 0], epsilon), 'NONFINITE');
      fault(() => kernel(kind, [Number.MAX_VALUE, Number.MAX_VALUE]), 'NONFINITE');
    }
    fault(() => kernel('other' as 'layer'), 'INVALID_INPUT');
    const trace = componentTrace(), x = [3, 1], gamma = [1, 1], beta = [0, 0];
    const result = featureNorm('layer', 'copy', x, gamma, beta, 3, trace); x[0] = 0; gamma[0] = 0; beta[0] = 4;
    exact(result.values, [0.5, -0.5]); expect(trace.steps[0].inputs.x0).toBe(3);
    result.statistics.mean = 99; result.values[0] = 99; result.normalized[0] = 99;
    expect(trace.steps[0].outputs.mean).toBe(2); expect(trace.steps[1].outputs.value).toBe(0.5);
  });
});
