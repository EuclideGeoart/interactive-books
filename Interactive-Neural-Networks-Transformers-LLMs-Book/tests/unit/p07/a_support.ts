import { expect } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { byId, defined, recordContract, rejected, type Derive } from '../p01/support';
import { fields } from '../p03/support';
export { byId, defined, rejected };
export { detachedTrace } from '../p02/vector-test-support';
export type Result = ReturnType<typeof defined>;
export const values = (r: Result, id: string) => byId(r, id).values as number[];
export const EPS = 512 * Number.EPSILON;
export function exact(a: readonly unknown[], e: readonly unknown[]) {
  expect(a).toHaveLength(e.length); e.forEach((v, i) => expect(a[i] === v, `coordinate ${i}`).toBe(true));
}
export function close(a: number, e: number, scale = Math.abs(e), tiny = 0 < Math.abs(e) && Math.abs(e) < 1e-12) {
  expect(Number.isFinite(a)).toBe(true);
  if (tiny) { expect(a !== 0).toBe(true); expect(Math.abs(a-e)).toBeLessThanOrEqual(EPS*Math.abs(e)); }
  else expect(Math.abs(a-e)).toBeLessThanOrEqual(EPS*Math.max(1, scale));
}
export function fault(action: () => unknown, code: string) {
  try { action(); } catch (error) { expect(error).toBeInstanceOf(NumericalFault); expect((error as NumericalFault).code).toBe(code); return; }
  throw new Error(`Expected ${code}`);
}
export function boundaries(derive: Derive, defaults: Record<string, number>) {
  const bounds = Object.fromEntries(Object.keys(defaults).map(key => [key, key === 'B' ? [1, 2] : key === 'T' ? [1, 3]
    : key === 'residual' ? [0, 1] : key === 'epsilon' ? [1e-8, 4] : [-4, 4]])) as Record<string, [number, number]>;
  fields(derive, defaults, bounds, ['B', 'T', 'residual']);
  for (const [key, [low, high]] of Object.entries(bounds)) for (const value of [low, high]) recordContract(defined(derive, { ...defaults, [key]: value }));
  const hidden = { ...defaults }; Object.defineProperty(hidden, 'extra', { value: 0 }); rejected(derive, hidden);
  const symbol = { ...defaults, [Symbol('extra')]: 0 }; rejected(derive, symbol);
  expect(derive(Object.assign(Object.create(null), defaults))).toEqual(derive(defaults));
  expect(Object.isFrozen(defaults)).toBe(true);
}

// Independent scalar polynomial/partials; not a forward-then-dot production translation.
export function expanded(s: Record<string, number>) {
  let L = 0; const dX: number[] = [], dW = [0, 0, 0, 0], db = [0, 0];
  const p = s.w00, q = s.w01, r = s.w10, w = s.w11, z = s.residual;
  for (let b = 0; b < s.B; b++) for (let t = 0; t < s.T; t++) {
    const a = s[`x${b}${t}0`], c = s[`x${b}${t}1`], u = s[`g${b}${t}0`], v = s[`g${b}${t}1`];
    L += a*u*p+c*u*r+u*s.b0+z*a*u+a*v*q+c*v*w+v*s.b1+z*c*v;
    dX.push(u*(p+z)+v*q, u*r+v*(w+z));
    [a*u, a*v, c*u, c*v].forEach((value, i) => { dW[i] += value; }); db[0] += u; db[1] += v;
  }
  return { L, dX, dW, db };
}

// Ordered operand/schema replay is distinct from independent Fraction/Decimal authority.
export function fullContract(r: Result, s: Record<string, number>, stage: 30 | 31) {
  recordContract(r); const { B, T } = s;
  const ids: string[] = [], aliases: Record<string, number> = {};
  const shape = [B, T, 2], axes = ['B', 'T', 'D'];
  const descriptors: [string, number[], string[]][] = stage === 30
    ? [['X', shape, axes], ['W', [2, 2], ['InputD', 'OutputD']], ['b', [2], ['OutputD']], ['g', shape, axes],
      ...['F', 'Skip', 'Y', 'dXBranch', 'dXSkip', 'dX'].map(id => [id, shape, axes] as [string, number[], string[]]),
      ['dW', [2, 2], ['InputD', 'OutputD']], ['db', [2], ['OutputD']]]
    : ['X', 'gamma', 'beta', 'mean', 'variance', 'lnDenominator', 'centered', 'LNNormalized', 'LN', 'meanSquare', 'rmsDenominator', 'RMSNormalized', 'RMS'].map((id): [string, number[], string[]] => {
      if (['gamma', 'beta'].includes(id)) return [id, [2], ['D']];
      return [id, ['mean', 'variance', 'lnDenominator', 'meanSquare', 'rmsDenominator'].includes(id) ? [B, T, 1] : shape,
        ['mean', 'variance', 'lnDenominator', 'meanSquare', 'rmsDenominator'].includes(id) ? ['B', 'T', 'Statistic'] : axes];
    });
  expect(r.tensors.map(t => t.id)).toEqual(descriptors.map(([id]) => id));
  for (const [id, dims, names] of descriptors) {
    const t = byId(r, id); expect(t.shape).toEqual(dims); expect(t.axes).toEqual(names); expect(t.dtype).toBe('float64'); expect(t.precision).toBe(8);
    expect(Object.getPrototypeOf(t.values)).toBe(Array.prototype); expect(Object.keys(t.values)).toHaveLength(t.values.length);
  }
  function step(id: string, inputs: Record<string, number>, outputs: Record<string, number>) {
    const actual = r.steps[ids.length]; ids.push(id); expect(actual.id).toBe(id); expect(actual).not.toHaveProperty('state');
    expect(Object.keys(actual.inputs)).toEqual(Object.keys(inputs)); exact(Object.values(actual.inputs), Object.values(inputs));
    expect(Object.keys(actual.outputs)).toEqual(Object.keys(outputs)); exact(Object.values(actual.outputs), Object.values(outputs));
  }
  const X = values(r, 'X'); exact(X, Array.from({ length: B*T*2 }, (_, n) => s[`x${Math.floor(n/(T*2))}${Math.floor(n/2)%T}${n%2}`]));
  if (stage === 30) {
    const { residual } = s, W = values(r, 'W'), g = values(r, 'g'), bias = values(r, 'b');
    exact(W, [s.w00, s.w01, s.w10, s.w11]); exact(bias, [s.b0, s.b1]);
    exact(g, Array.from({ length: B*T*2 }, (_, n) => s[`g${Math.floor(n/(T*2))}${Math.floor(n/2)%T}${n%2}`]));
    step('setup', s, { B, T, D: 2, residual });
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const n = (b*T+t)*2+d, x0 = X[n-d], x1 = X[n-d+1], w0 = W[d], w1 = W[2+d];
      const product0 = x0*w0, product1 = x1*w1, sum = product0+product1, branch = sum+bias[d];
      step(`branch_${b}_${t}_${d}`, { b, t, d, x0, x1, w0, w1, bias: bias[d] }, { product0, product1, sum, branch });
      expect(values(r, 'F')[n] === branch).toBe(true);
    }
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const n = (b*T+t)*2+d, branch = values(r, 'F')[n], skip = residual*X[n], value = skip+branch;
      step(`residual_${b}_${t}_${d}`, { b, t, d, x: X[n], branch, residual }, { skip, value });
      expect(values(r, 'Skip')[n] === skip).toBe(true); expect(values(r, 'Y')[n] === value).toBe(true);
    }
    let running = 0;
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const n = (b*T+t)*2+d, y = values(r, 'Y')[n], previous = running, product = g[n]*y; running = previous+product;
      step(`probe_${b}_${t}_${d}`, { b, t, d, g: g[n], y, previous }, { product, running });
    }
    expect(r.outputs.L === running).toBe(true);
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const n = (b*T+t)*2+d, g0 = g[n-d], g1 = g[n-d+1], w0 = W[2*d], w1 = W[2*d+1];
      const product0 = g0*w0, product1 = g1*w1, branchGradient = product0+product1, skipGradient = residual*g[n], gradient = branchGradient+skipGradient;
      step(`backward_${b}_${t}_${d}`, { b, t, d, g0, g1, w0, w1, g: g[n], residual }, { product0, product1, branchGradient, skipGradient, gradient });
      for (const [id, value] of [['dXBranch', branchGradient], ['dXSkip', skipGradient], ['dX', gradient]] as const) expect(values(r, id)[n] === value).toBe(true);
    }
    for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) {
      running = 0;
      for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
        const x = X[(b*T+t)*2+d], upstream = g[(b*T+t)*2+e], previous = running, product = x*upstream; running = previous+product;
        step(`weight_grad_${b}_${t}_${d}_${e}`, { b, t, d, e, x, g: upstream, previous }, { product, running });
      }
      expect(values(r, 'dW')[2*d+e] === running).toBe(true);
    }
    for (let e = 0; e < 2; e++) {
      running = 0;
      for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
        const upstream = g[(b*T+t)*2+e], previous = running; running = previous+upstream;
        step(`bias_grad_${b}_${t}_${e}`, { b, t, e, g: upstream, previous }, { running });
      }
      expect(values(r, 'db')[e] === running).toBe(true);
    }
    for (const [name, id] of [['y', 'Y'], ['dx', 'dX']]) for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) aliases[`${name}${b}${t}${d}`] = values(r, id)[(b*T+t)*2+d];
    for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) aliases[`gw${d}${e}`] = values(r, 'dW')[2*d+e];
    for (let e = 0; e < 2; e++) aliases[`gb${e}`] = values(r, 'db')[e];
  } else {
    const { epsilon } = s; exact(values(r, 'gamma'), [s.gamma0, s.gamma1]); exact(values(r, 'beta'), [s.beta0, s.beta1]);
    step('setup', s, { B, T, D: 2, epsilon });
    for (const kind of ['ln', 'rms']) for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
      const n = b*T+t, x0 = X[2*n], x1 = X[2*n+1], output: Record<string, number> = {};
      let source: number[];
      if (kind === 'ln') {
        const sum = x0+x1, mean = sum/2, centered0 = x0-mean, centered1 = x1-mean, square0 = centered0*centered0, square1 = centered1*centered1;
        const squareSum = square0+square1, variance = squareSum/2, variancePlusEpsilon = variance+epsilon, denominator = Math.sqrt(variancePlusEpsilon);
        Object.assign(output, { sum, mean, centered0, centered1, square0, square1, squareSum, variance, variancePlusEpsilon, denominator }); source = [centered0, centered1];
        expect(values(r, 'mean')[n] === mean).toBe(true); expect(values(r, 'variance')[n] === variance).toBe(true);
        exact(values(r, 'centered').slice(2*n, 2*n+2), source); expect(values(r, 'lnDenominator')[n] === denominator).toBe(true);
      } else {
        const square0 = x0*x0, square1 = x1*x1, squareSum = square0+square1, meanSquare = squareSum/2, meanSquarePlusEpsilon = meanSquare+epsilon, denominator = Math.sqrt(meanSquarePlusEpsilon);
        Object.assign(output, { square0, square1, squareSum, meanSquare, meanSquarePlusEpsilon, denominator }); source = [x0, x1];
        expect(values(r, 'meanSquare')[n] === meanSquare).toBe(true); expect(values(r, 'rmsDenominator')[n] === denominator).toBe(true);
      }
      step(`${kind}_${b}_${t}_statistics`, { x0, x1, epsilon }, output);
      for (let d = 0; d < 2; d++) {
        const gamma = s[`gamma${d}`], beta = s[`beta${d}`], denominator = output.denominator, normalized = source[d]/denominator, scaled = gamma*normalized, value = kind === 'ln' ? scaled+beta : scaled;
        step(`${kind}_${b}_${t}_feature_${d}`, { d, source: source[d], denominator, gamma, ...(kind === 'ln' ? { beta } : {}) }, { normalized, scaled, value });
        expect(values(r, kind === 'ln' ? 'LN' : 'RMS')[2*n+d] === value).toBe(true);
        expect(values(r, kind === 'ln' ? 'LNNormalized' : 'RMSNormalized')[2*n+d] === normalized).toBe(true);
      }
    }
    for (const [name, id] of [['ln', 'LN'], ['rms', 'RMS']]) for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) aliases[`${name}${b}${t}${d}`] = values(r, id)[(b*T+t)*2+d];
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
      const n = b*T+t; aliases[`mu${b}${t}`] = values(r, 'mean')[n]; aliases[`var${b}${t}`] = values(r, 'variance')[n]; aliases[`ms${b}${t}`] = values(r, 'meanSquare')[n];
    }
  }
  expect(r.steps.map(step => step.id)).toEqual(ids);
  const outputs: Record<string, number> = stage === 30 ? { L: r.outputs.L, B, T, residual: s.residual, ...aliases } : { B, T, epsilon: s.epsilon, ...aliases };
  for (const step of r.steps) for (const [key, value] of Object.entries(step.outputs)) outputs[`${step.id}_${key}`] = value;
  expect(Object.keys(r.outputs)).toEqual(Object.keys(outputs)); exact(Object.values(r.outputs), Object.values(outputs));
}
