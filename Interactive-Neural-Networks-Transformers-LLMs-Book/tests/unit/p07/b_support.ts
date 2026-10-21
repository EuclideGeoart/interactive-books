import { expect } from 'vitest';
import { recordContract, type Derive } from '../p01/support';
import { fields } from '../p03/support';
import { fullContract as headContract } from '../p06/support';
import { byId, defined, exact, fault, values, type Result } from './a_support';
export { byId, defined, exact, fault, values };
export { detachedTrace } from './a_support';
export type { Result };
export const EPS = 8192 * Number.EPSILON;
export function close(a: number, e: number, scale = Math.abs(e), tiny = false) {
  expect(Number.isFinite(a)).toBe(true);
  if (tiny && e !== 0) { expect(a !== 0).toBe(true); expect(Math.abs(a-e)).toBeLessThanOrEqual(EPS*Math.abs(e)); }
  else expect(Math.abs(a-e)).toBeLessThanOrEqual(EPS*Math.max(1, scale));
}
export function boundaries(derive: Derive, defaults: Record<string, number>, block = false) {
  const integers = block ? ['B', 'T', 'H', 'Dk', 'Dv', 'mode', 'valid0', 'valid1', 'valid2'] : ['B', 'T'];
  const bounds = Object.fromEntries(Object.keys(defaults).map(k => [k, k === 'T' ? [1, 3] : ['B', 'H', 'Dk', 'Dv'].includes(k) ? [1, 2]
    : k === 'mode' ? [0, 3] : k.startsWith('valid') ? [0, 1] : k.endsWith('epsilon') ? [1e-8, 4] : k === 'shift' ? [-10000, 10000] : [-4, 4]])) as Record<string, [number, number]>;
  fields(derive, defaults, bounds, integers);
  for (const [k, [lo, hi]] of Object.entries(bounds)) for (const v of [lo, hi]) expect(derive({ ...defaults, [k]: v }).status).toBe('defined');
  const hidden = { ...defaults }; Object.defineProperty(hidden, 'extra', { value: 0 }); expect(derive(hidden).status).toBe('unavailable');
  expect(derive(Object.assign(Object.create(null), defaults))).toEqual(derive(defaults)); expect(Object.isFrozen(defaults)).toBe(true);
}

// Independent fixed-region polynomial, distinct from replaying production operations.
export function expanded(s: Record<string, number>, row: readonly number[]) {
  const active = [0, 1, 2].filter(m => row[0]*s[`f10${m}`]+row[1]*s[`f11${m}`]+s[`fb1${m}`] > 0);
  return [0, 1].map(d => row[0]*active.reduce((v, m) => v+s[`f10${m}`]*s[`f2${m}${d}`], 0)
    + row[1]*active.reduce((v, m) => v+s[`f11${m}`]*s[`f2${m}${d}`], 0)
    + active.reduce((v, m) => v+s[`fb1${m}`]*s[`f2${m}${d}`], 0)+s[`fb2${d}`]);
}
export const ffnIds = ['W1', 'b1', 'Z', 'Hidden', 'W2', 'b2', 'F'];
export const headIds = ['X', 'WQ', 'WK', 'WV', 'QConcat', 'KConcat', 'VConcat', 'QSplit', 'QHeads', 'KSplit', 'KHeads', 'VSplit', 'VHeads', 'raw', 'scores', 'allowed', 'logits', 'probabilities', 'OHeads', 'C', 'WO', 'Y'];
export const normIds = (n: string) => ['Gamma', 'Beta', 'Mean', 'Variance', 'Denominator', 'Centered', 'Normalized', ''].map(t => n+t);

export function fullContract(r: Result, s: Record<string, number>, block = false) {
  recordContract({ ...r, tensors: r.tensors.filter(t => t.dtype === 'float64') });
  const { B, T, H, Dk, Dv } = s, ids: string[] = [], aliases: Record<string, number> = {};
  const expectedTensors = block ? ['X', ...normIds('N1'), ...headIds.map(id => `Attn${id}`), 'R1', ...normIds('N2'), ...ffnIds, 'Y'] : ['X', ...ffnIds];
  expect(r.tensors.map(t => t.id)).toEqual(expectedTensors);
  expect(new Set(expectedTensors).size).toBe(expectedTensors.length);
  function shape(id: string, dims: number[], axes: string[], dtype = 'float64') {
    const t = byId(r, id); expect(t.shape).toEqual(dims); expect(t.axes).toEqual(axes); expect(t.dtype).toBe(dtype); expect(t.precision).toBe(8);
    expect(Object.getPrototypeOf(t.values)).toBe(Array.prototype); expect(Object.keys(t.values)).toHaveLength(t.values.length);
  }
  function step(id: string, inputs: Record<string, number>, outputs: Record<string, number>) {
    const a = r.steps[ids.length]; ids.push(id); expect(a.id).toBe(id); expect(a).not.toHaveProperty('state');
    expect(Object.keys(a.inputs)).toEqual(Object.keys(inputs)); exact(Object.values(a.inputs), Object.values(inputs));
    expect(Object.keys(a.outputs)).toEqual(Object.keys(outputs)); exact(Object.values(a.outputs), Object.values(outputs));
  }
  const shape3 = [B, T, 2], axes3 = ['B', 'T', 'D'];
  const coords = (fn: (b: number, t: number, d: number, n: number) => void) => {
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) fn(b, t, d, (b*T+t)*2+d);
  };
  shape('X', shape3, axes3); const X: number[] = []; coords((b, t, d) => X.push(s[`x${b}${t}${d}`])); exact(values(r, 'X'), X);
  step('setup', s, block ? { B, T, D: 2, H, Dk, Dv, M: 3, mode: s.mode, n1epsilon: s.n1epsilon, n2epsilon: s.n2epsilon } : { B, T, D: 2, M: 3 });
  function norm(prefix: 'n1' | 'n2', input: string, id: 'N1' | 'N2') {
    for (const tail of ['Gamma', 'Beta']) shape(id+tail, [2], ['D']);
    exact(values(r, id+'Gamma'), [s[prefix+'gamma0'], s[prefix+'gamma1']]); exact(values(r, id+'Beta'), [s[prefix+'beta0'], s[prefix+'beta1']]);
    for (const tail of ['Mean', 'Variance', 'Denominator']) shape(id+tail, [B, T, 1], ['B', 'T', 'Statistic']);
    for (const tail of ['Centered', 'Normalized', '']) shape(id+tail, shape3, axes3);
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) {
      const n = b*T+t, x0 = values(r, input)[2*n], x1 = values(r, input)[2*n+1], epsilon = s[prefix+'epsilon'];
      const sum = x0+x1, mean = sum/2, centered0 = x0-mean, centered1 = x1-mean, square0 = centered0*centered0, square1 = centered1*centered1;
      const squareSum = square0+square1, variance = squareSum/2, variancePlusEpsilon = variance+epsilon, denominator = Math.sqrt(variancePlusEpsilon);
      step(`${prefix}_${b}_${t}_statistics`, { x0, x1, epsilon }, { sum, mean, centered0, centered1, square0, square1, squareSum, variance, variancePlusEpsilon, denominator });
      exact([values(r, id+'Mean')[n], values(r, id+'Variance')[n], values(r, id+'Denominator')[n]], [mean, variance, denominator]);
      exact(values(r, id+'Centered').slice(2*n, 2*n+2), [centered0, centered1]);
      for (let d = 0; d < 2; d++) {
        const source = d === 0 ? centered0 : centered1, gamma = s[prefix+'gamma'+d], beta = s[prefix+'beta'+d], normalized = source/denominator, scaled = gamma*normalized, value = scaled+beta;
        step(`${prefix}_${b}_${t}_feature_${d}`, { d, source, denominator, gamma, beta }, { normalized, scaled, value });
        exact([values(r, id+'Normalized')[2*n+d], values(r, id)[2*n+d]], [normalized, value]); aliases[`${prefix}${b}${t}${d}`] = value;
      }
    }
  }
  function residual(prefix: 'r1' | 'r2', left: string, right: string, id: string) {
    shape(id, shape3, axes3);
    coords((b, t, d, n) => {
      const skip = values(r, left)[n], branch = values(r, right)[n], value = skip+branch;
      step(`${prefix}_${b}_${t}_${d}`, { b, t, d, skip, branch }, { value }); exact([values(r, id)[n]], [value]);
      if (prefix === 'r1') aliases[`r1${b}${t}${d}`] = value;
    });
  }
  if (block) {
    norm('n1', 'X', 'N1'); exact(values(r, 'AttnX'), values(r, 'N1'));
    const childInput = Object.fromEntries(Object.keys(s).slice(0, 54).map(k => [k, s[k]]));
    coords((b, t, d, n) => { childInput[`x${b}${t}${d}`] = values(r, 'N1')[n]; });
    const childSteps = r.steps.filter(x => x.id.startsWith('attn_')).map(x => ({ ...x, id: x.id.slice(5) }));
    expect(childSteps.some(x => x.id === 'setup')).toBe(false);
    const childAliases = Object.fromEntries(Object.entries(r.outputs).filter(([key]) => /^attn_(q|k|v|raw|score|p|oh|c|y)\d/.test(key)).map(([k, v]) => [k.slice(5), v]));
    const setup = { id: 'setup', label: 'Child setup restored for contract inspection', equation: 'D=2', explanation: 'The block owns its full setup.', inputs: childInput, outputs: { B, T, D: 2, H, Dk, Dv } };
    const childOutputs: Record<string, number> = { B, T, H, Dk, Dv, ...childAliases };
    for (const st of [setup, ...childSteps]) for (const [k, v] of Object.entries(st.outputs)) childOutputs[`${st.id}_${k}`] = v;
    const child: Result = { status: 'defined', outputs: childOutputs, steps: [setup, ...childSteps], tensors: r.tensors.filter(t => t.id.startsWith('Attn')).map(t => ({ ...t, id: t.id.slice(4) })) };
    // Reuse the existing exact scalar/schema checker, never production head math.
    headContract(child, childInput, 29);
    for (const st of childSteps) {
      const actual = r.steps[ids.length]; expect(actual.id).toBe(`attn_${st.id}`); expect(actual.label.startsWith('Attention: ')).toBe(true); ids.push(actual.id);
    }
    for (const [k, v] of Object.entries(childAliases)) aliases[`attn_${k}`] = v;
    residual('r1', 'X', 'AttnY', 'R1'); norm('n2', 'R1', 'N2');
  }
  const input = values(r, block ? 'N2' : 'X');
  shape('W1', [2, 3], ['D', 'HiddenFeature']); shape('b1', [3], ['HiddenFeature']); shape('W2', [3, 2], ['HiddenFeature', 'D']); shape('b2', [2], ['D']);
  for (const id of ['Z', 'Hidden']) shape(id, [B, T, 3], ['B', 'T', 'HiddenFeature']); shape('F', shape3, axes3);
  exact(values(r, 'W1'), [s.f100,s.f101,s.f102,s.f110,s.f111,s.f112]); exact(values(r, 'b1'), [s.fb10,s.fb11,s.fb12]);
  exact(values(r, 'W2'), [s.f200,s.f201,s.f210,s.f211,s.f220,s.f221]); exact(values(r, 'b2'), [s.fb20,s.fb21]);
  const ff: Record<string, number> = {};
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let m = 0; m < 3; m++) {
    const x0 = input[(b*T+t)*2], x1 = input[(b*T+t)*2+1], w0 = s[`f10${m}`], w1 = s[`f11${m}`], bias = s[`fb1${m}`];
    const product0 = x0*w0, product1 = x1*w1, sum = product0+product1, preactivation = sum+bias;
    step(`ffn_hidden_${b}_${t}_${m}`, { b, t, m, x0, x1, w0, w1, bias }, { product0, product1, sum, preactivation });
    exact([values(r, 'Z')[(b*T+t)*3+m]], [preactivation]); ff[`pre${b}${t}${m}`] = preactivation;
  }
  for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let m = 0; m < 3; m++) {
    const preactivation = values(r, 'Z')[(b*T+t)*3+m], activation = Math.max(0, preactivation);
    step(`ffn_relu_${b}_${t}_${m}`, { b, t, m, preactivation }, { activation }); exact([values(r, 'Hidden')[(b*T+t)*3+m]], [activation]); ff[`h${b}${t}${m}`] = activation;
  }
  coords((b, t, d, n) => {
    const h0 = values(r, 'Hidden')[(b*T+t)*3], h1 = values(r, 'Hidden')[(b*T+t)*3+1], h2 = values(r, 'Hidden')[(b*T+t)*3+2];
    const w0 = s[`f20${d}`], w1 = s[`f21${d}`], w2 = s[`f22${d}`], bias = s[`fb2${d}`];
    const product0 = h0*w0, running0 = 0+product0, product1 = h1*w1, running1 = running0+product1, product2 = h2*w2, running2 = running1+product2, sum = running2, value = sum+bias;
    step(`ffn_output_${b}_${t}_${d}`, { b, t, d, h0, w0, h1, w1, h2, w2, bias }, { product0, product1, product2, running0, running1, running2, sum, value });
    exact([values(r, 'F')[n]], [value]); ff[`f${b}${t}${d}`] = value;
  });
  const output: Record<string, number> = {};
  if (block) {
    residual('r2', 'R1', 'F', 'Y'); coords((b,t,d,n) => { output[`y${b}${t}${d}`] = values(r,'Y')[n]; }); Object.assign(output, { B,T,H,Dk,Dv,M:3 }, aliases);
    for (const [k,v] of Object.entries(ff)) output[`ff_${k}`] = v;
  } else {
    for (const [k,v] of Object.entries(ff)) if (k.startsWith('f')) output[k] = v;
    Object.assign(output, { B,T,M:3 }); for (const [k,v] of Object.entries(ff)) if (!k.startsWith('f')) output[k] = v;
  }
  expect(r.steps.map(s => s.id)).toEqual(ids);
  for (const st of r.steps) for (const [k,v] of Object.entries(st.outputs)) output[`${st.id}_${k}`] = v;
  expect(Object.keys(r.outputs)).toEqual(Object.keys(output)); exact(Object.values(r.outputs), Object.values(output));
}
