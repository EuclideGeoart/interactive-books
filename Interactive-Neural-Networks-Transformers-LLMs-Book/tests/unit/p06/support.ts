import { expect } from 'vitest';
import type { NumericalResult } from '../../../src/platform/numerics';
import { byId, defined, recordContract, rejected, type Derive } from '../p01/support';
import { fields } from '../p03/support';
export { byId, defined, rejected };
export { detachedTrace } from '../p02/vector-test-support';
export type Result = Extract<NumericalResult, { status: 'defined' }>;
export const values = (r: Result, id: string) => byId(r, id).values as number[];
export const exact = (a: readonly unknown[], e: readonly unknown[]) => {
  expect(a).toHaveLength(e.length); e.forEach((v, i) => expect(a[i] === v).toBe(true));
};
// Fixed before execution: conditioned short chains, relative-only tiny positives.
export const EPS = 512 * Number.EPSILON;
export function close(a: number, e: number, scale = Math.abs(e), tiny = false) {
  expect(Number.isFinite(a)).toBe(true);
  if (tiny && e !== 0 && Math.abs(e) < 1e-12) {
    expect(a !== 0).toBe(true); expect(Math.abs(a - e)).toBeLessThanOrEqual(EPS * Math.abs(e));
  } else expect(Math.abs(a - e)).toBeLessThanOrEqual(EPS * Math.max(1, scale));
}
export function ratio(powers: readonly (number | null)[], dk: number) {
  return powers.map(p => p === null ? 0 : 1 / powers.reduce<number>((sum, q) => sum + (q === null ? 0 : Math.exp((q - p) / Math.sqrt(dk))), 0));
}
export function polynomial(terms: Record<string, number>, dk: number) {
  return Object.entries(terms).reduce((sum, [power, coefficient]) => sum + coefficient * Math.exp(Number(power) / Math.sqrt(dk)), 0);
}
export function boundaries(derive: Derive, defaults: Record<string, number>) {
  const integers = ['B', 'T', 'H', 'Dk', 'Dv', 'mode', 'valid0', 'valid1', 'valid2'];
  const bounds = Object.fromEntries(Object.keys(defaults).map(key => [key, key === 'T' ? [1, 3]
    : ['B', 'H', 'Dk', 'Dv'].includes(key) ? [1, 2] : key === 'mode' ? [0, 3]
    : key.startsWith('valid') ? [0, 1] : key === 'shift' ? [-10000, 10000] : [-4, 4]])) as Record<string, [number, number]>;
  fields(derive, defaults, bounds, integers); expect(Object.isFrozen(defaults)).toBe(true);
  const hidden = { ...defaults }; Object.defineProperty(hidden, 'extra', { value: 0 }); rejected(derive, hidden);
  expect(derive(Object.assign(Object.create(null), defaults))).toEqual(derive(defaults));
}

export function fullContract(r: Result, s: Record<string, number>, stage: 27 | 28 | 29) {
  recordContract({ ...r, tensors: r.tensors.filter(t => t.dtype === 'float64') });
  const { B, T, H, Dk, Dv } = s, aliases: Record<string, number> = {}, ids: string[] = [];
  const shape = (id: string, dims: number[], axes: string[]) => {
    const t = byId(r, id); expect(t.shape).toEqual(dims); expect(t.axes).toEqual(axes);
    expect(t.precision).toBe(8); expect(t.dtype).toBe(id === 'allowed' ? 'bool' : 'float64');
    expect(Object.getPrototypeOf(t.values)).toBe(Array.prototype);
    expect(Object.keys(t.values)).toHaveLength(t.values.length); expect(t.provenance.trim()).not.toBe('');
  };
  function step(id: string, inputs: Record<string, number>, outputs: Record<string, number>) {
    ids.push(id); const actual = r.steps.find(x => x.id === id)!; expect(actual).toBeDefined();
    expect(actual).not.toHaveProperty('state');
    expect(Object.keys(actual.inputs)).toEqual(Object.keys(inputs)); expect(Object.keys(actual.outputs)).toEqual(Object.keys(outputs));
    for (const [k, v] of Object.entries(inputs)) expect(actual.inputs[k] === v, `${id} input ${k}`).toBe(true);
    for (const [k, v] of Object.entries(outputs)) expect(actual.outputs[k] === v, `${id} output ${k}`).toBe(true);
  }
  shape('X', [B, T, 2], ['B', 'T', 'D']);
  exact(values(r, 'X'), Array.from({ length: B * T * 2 }, (_, n) => s[`x${Math.floor(n / (2*T))}${Math.floor(n/2)%T}${n%2}`]));
  step('setup', s, { B, T, D: 2, H, Dk, Dv });
  for (const role of ['Q', 'K', 'V']) {
    const F = role === 'V' ? Dv : Dk, feature = role === 'Q' ? 'QueryFeature' : role === 'K' ? 'KeyFeature' : 'ValueFeature';
    shape(`W${role}`, [2, H * F], ['D', feature]); shape(`${role}Concat`, [B, T, H * F], ['B', 'T', feature]);
    for (let d = 0; d < 2; d++) for (let h = 0; h < H; h++) for (let f = 0; f < F; f++)
      expect(values(r, `W${role}`)[d*H*F+h*F+f] === s[`w${role.toLowerCase()}${d}${h}${f}`]).toBe(true);
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let h = 0; h < H; h++) for (let f = 0; f < F; f++) {
      const x0 = s[`x${b}${t}0`], x1 = s[`x${b}${t}1`], w0 = s[`w${role.toLowerCase()}0${h}${f}`], w1 = s[`w${role.toLowerCase()}1${h}${f}`];
      const product0 = x0*w0, product1 = x1*w1, value = product0+product1;
      step(`project_${role}_${b}_${t}_${h}_${f}`, { b, t, h, f, x0, x1, w0, w1 }, { product0, product1, value });
      expect(values(r, `${role}Concat`)[(b*T+t)*H*F+h*F+f] === value).toBe(true);
    }
  }
  for (const role of ['Q', 'K', 'V']) {
    const F = role === 'V' ? Dv : Dk, axis = role === 'V' ? 'Dv' : 'Dk';
    shape(`${role}Split`, [B, T, H, F], ['B', 'T', 'H', axis]); shape(`${role}Heads`, [B, H, T, F], ['B', 'H', 'T', axis]);
    exact(values(r, `${role}Split`), values(r, `${role}Concat`));
    step(`reshape_${role}`, { B, T, H, F, features: H*F, elements: B*T*H*F }, { elements: B*T*H*F });
    for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let t = 0; t < T; t++) for (let f = 0; f < F; f++) {
      const feature = h*F+f, sourceOffset = (b*T+t)*H*F+feature, destinationOffset = ((b*H+h)*T+t)*F+f;
      const sourceValue = values(r, `${role}Concat`)[sourceOffset];
      expect(values(r, `${role}Heads`)[destinationOffset] === sourceValue).toBe(true);
      step(`permute_${role}_${b}_${h}_${t}_${f}`, { b, h, t, f, feature, sourceOffset, destinationOffset, sourceValue }, { value: sourceValue });
      aliases[`${role.toLowerCase()}${b}${h}${t}${f}`] = sourceValue;
    }
  }
  if (stage >= 28) {
    for (const id of ['raw', 'scores', 'allowed', 'logits', 'probabilities']) shape(id, [B, H, T, T], ['B', 'H', 'Query', 'Key']);
    shape('OHeads', [B, H, T, Dv], ['B', 'H', 'Query', 'Dv']);
    for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) {
      const q0 = values(r, 'QHeads')[((b*H+h)*T+i)*Dk], k0 = values(r, 'KHeads')[((b*H+h)*T+j)*Dk];
      const divisor = Math.sqrt(Dk), inputs: Record<string, number> = { b, h, i, j, Dk, divisor, q0, k0 };
      const products: Record<string, number> = { product0: q0*k0 }; let raw = products.product0;
      if (Dk === 2) {
        inputs.q1 = values(r, 'QHeads')[((b*H+h)*T+i)*Dk+1]; inputs.k1 = values(r, 'KHeads')[((b*H+h)*T+j)*Dk+1];
        products.product1 = inputs.q1*inputs.k1; raw += products.product1;
      }
      const score = raw/divisor, at = ((b*H+h)*T+i)*T+j;
      step(`score_${b}_${h}_${i}_${j}`, inputs, { ...products, raw, score });
      expect(values(r, 'raw')[at] === raw).toBe(true); expect(values(r, 'scores')[at] === score).toBe(true);
      aliases[`raw${b}${h}${i}${j}`] = raw; aliases[`score${b}${h}${i}${j}`] = score;
    }
    for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) {
      const start = ((b*H+h)*T+i)*T;
      const allowed = Array.from({ length: T }, (_, j) => (![1, 3].includes(s.mode) || j <= i) && (![2, 3].includes(s.mode) || s[`valid${j}`] === 1));
      const scores = values(r, 'scores').slice(start, start+T), logits = scores.map(x => x+s.shift);
      exact(byId(r, 'allowed').values.slice(start, start+T), allowed); exact(values(r, 'logits').slice(start, start+T), logits);
      const max = Math.max(...logits.filter((_, j) => allowed[j])), terms = logits.map((v, j) => allowed[j] ? Math.exp(v-max) : 0);
      const denominator = terms.reduce((a, b) => a+b, 0), inputs: Record<string, number> = { b, h, i, mode: s.mode, shift: s.shift };
      scores.forEach((v, j) => { inputs[`score${j}`] = v; }); allowed.forEach((v, j) => { inputs[`allowed${j}`] = Number(v); });
      const output: Record<string, number> = { max, denominator };
      allowed.forEach((v, j) => { if (v) output[`shifted${j}`] = logits[j]-max; });
      terms.forEach((v, j) => { output[`term${j}`] = v; });
      terms.forEach((v, j) => {
        const p = v/denominator; output[`p${j}`] = p; aliases[`p${b}${h}${i}${j}`] = p;
        expect(values(r, 'probabilities')[start+j] === p).toBe(true);
      });
      step(`row_${b}_${h}_${i}`, inputs, output);
    }
    for (let b = 0; b < B; b++) for (let h = 0; h < H; h++) for (let i = 0; i < T; i++) for (let f = 0; f < Dv; f++) {
      const inputs: Record<string, number> = { b, h, i, f }, products: Record<string, number> = {}, sums: Record<string, number> = {}; let value = 0;
      for (let j = 0; j < T; j++) {
        inputs[`p${j}`] = values(r, 'probabilities')[((b*H+h)*T+i)*T+j]; inputs[`v${j}`] = values(r, 'VHeads')[((b*H+h)*T+j)*Dv+f];
        products[`product${j}`] = inputs[`p${j}`]*inputs[`v${j}`]; value += products[`product${j}`]; sums[`running${j}`] = value;
      }
      step(`head_mix_${b}_${h}_${i}_${f}`, inputs, { ...products, ...sums, value });
      expect(values(r, 'OHeads')[((b*H+h)*T+i)*Dv+f] === value).toBe(true); aliases[`oh${b}${h}${i}${f}`] = value;
    }
  }
  if (stage === 29) {
    shape('C', [B, T, H*Dv], ['B', 'T', 'JoinedValue']); shape('WO', [H*Dv, 2], ['JoinedValue', 'D']); shape('Y', [B, T, 2], ['B', 'T', 'D']);
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let h = 0; h < H; h++) for (let f = 0; f < Dv; f++) {
      const concatFeature = h*Dv+f, sourceOffset = ((b*H+h)*T+t)*Dv+f, destinationOffset = (b*T+t)*H*Dv+concatFeature, sourceValue = values(r, 'OHeads')[sourceOffset];
      step(`concat_${b}_${t}_${h}_${f}`, { b, t, h, f, concatFeature, sourceOffset, destinationOffset, sourceValue }, { value: sourceValue });
      expect(values(r, 'C')[destinationOffset] === sourceValue).toBe(true); aliases[`c${b}${t}${concatFeature}`] = sourceValue;
    }
    for (let c = 0; c < H*Dv; c++) for (let d = 0; d < 2; d++) expect(values(r, 'WO')[2*c+d] === s[`wo${Math.floor(c/Dv)}${c%Dv}${d}`]).toBe(true);
    for (let b = 0; b < B; b++) for (let t = 0; t < T; t++) for (let d = 0; d < 2; d++) {
      const inputs: Record<string, number> = { b, t, d }, products: Record<string, number> = {}, sums: Record<string, number> = {}; let value = 0;
      for (let c = 0; c < H*Dv; c++) {
        inputs[`c${c}`] = values(r, 'C')[(b*T+t)*H*Dv+c]; inputs[`w${c}`] = values(r, 'WO')[2*c+d];
        products[`product${c}`] = inputs[`c${c}`]*inputs[`w${c}`]; value += products[`product${c}`]; sums[`running${c}`] = value;
      }
      step(`output_${b}_${t}_${d}`, inputs, { ...products, ...sums, value });
      expect(values(r, 'Y')[(b*T+t)*2+d] === value).toBe(true); aliases[`y${b}${t}${d}`] = value;
    }
  }
  expect(r.steps.map(x => x.id)).toEqual(ids);
  expect(r.tensors.map(x => x.id)).toEqual(['X', 'WQ', 'WK', 'WV', 'QConcat', 'KConcat', 'VConcat', 'QSplit', 'QHeads', 'KSplit', 'KHeads', 'VSplit', 'VHeads',
    ...(stage >= 28 ? ['raw', 'scores', 'allowed', 'logits', 'probabilities', 'OHeads'] : []), ...(stage === 29 ? ['C', 'WO', 'Y'] : [])]);
  const outputs = { B, T, H, Dk, Dv, ...aliases };
  for (const step of r.steps) for (const [key, value] of Object.entries(step.outputs)) (outputs as Record<string, number>)[`${step.id}_${key}`] = value;
  expect(Object.keys(r.outputs)).toEqual(Object.keys(outputs)); exact(Object.values(r.outputs), Object.values(outputs));
}

export interface AttentionCase {
  id: string; projectionCase?: number; patch: Record<string, number>; raw: number[]; VHeads: number[];
  rows: { powers: (number | null)[]; denominator: Record<string, number>; numerators: Record<string, number>[] }[];
  underflow?: boolean; binaryP?: number[]; binaryO?: number[];
}
export function attentionFixture(r: Result, s: Record<string, number>, example: AttentionCase) {
  exact(values(r, 'raw'), example.raw); exact(values(r, 'VHeads'), example.VHeads);
  expect(example.rows).toHaveLength(s.B*s.H*s.T);
  if (example.underflow) {
    exact(values(r, 'probabilities'), example.binaryP!); exact(values(r, 'OHeads'), example.binaryO!);
    expect(byId(r, 'allowed').values.every(Boolean)).toBe(true); return;
  }
  example.rows.forEach((row, n) => {
    const expected = ratio(row.powers, s.Dk), Z = polynomial(row.denominator, s.Dk);
    let anchor: number | undefined;
    const denominator: Record<string, number> = {}, numerators = Array.from({ length: s.Dv }, () => ({} as Record<string, number>));
    row.powers.forEach((power, j) => {
      const at = n*s.T+j;
      expect(byId(r, 'allowed').values[at]).toBe(power !== null);
      if (power === null) expect(values(r, 'probabilities')[at]).toBe(0);
      else {
        anchor ??= example.raw[at]-power; expect(example.raw[at]-power).toBe(anchor);
        denominator[power] = (denominator[power] || 0)+1;
        for (let f = 0; f < s.Dv; f++) {
          const b = Math.floor(n/(s.H*s.T)), h = Math.floor(n/s.T)%s.H;
          numerators[f][power] = (numerators[f][power] || 0)+example.VHeads[((b*s.H+h)*s.T+j)*s.Dv+f];
        }
        close(values(r, 'probabilities')[at], expected[j], expected[j], true);
      }
    });
    const canonical = (terms: Record<string, number>) => Object.fromEntries(Object.entries(terms).filter(([, value]) => value !== 0));
    expect(canonical(denominator)).toEqual(canonical(row.denominator));
    row.numerators.forEach((terms, f) => {
      expect(canonical(numerators[f])).toEqual(canonical(terms));
      const expected = polynomial(terms, s.Dk)/Z;
      const b = Math.floor(n/(s.H*s.T)), h = Math.floor(n/s.T)%s.H;
      const scale = row.powers.reduce<number>((sum, power, j) => sum + (power === null ? 0 : Math.abs(example.VHeads[((b*s.H+h)*s.T+j)*s.Dv+f])*Math.exp(power/Math.sqrt(s.Dk))/Z), 0);
      close(values(r, 'OHeads')[n*s.Dv+f], expected, scale, true);
    });
  });
}
