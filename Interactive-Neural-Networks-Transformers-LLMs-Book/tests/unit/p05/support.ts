import { expect } from 'vitest';
import { byId, defined, recordContract, type Derive } from '../p01/support';
import { fields } from '../p03/support';
export { byId, defined, rejected } from '../p01/support';
export { detachedTrace } from '../p02/vector-test-support';
export type Result = ReturnType<typeof defined>;
export const values = (r: Result, id: string) => byId(r, id).values as number[];
export function exactValues(actual: readonly (number | boolean)[], expected: readonly number[]) {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((value, i) => expect(actual[i] === value).toBe(true));
}
// Fixed before execution; tiny nonzero representable tails have no absolute allowance.
export function rounded(actual: number, expected: number, factor = 128 * Number.EPSILON) {
  expect(Number.isFinite(actual)).toBe(true);
  if (expected === 0 || actual === expected) { expect(actual === expected).toBe(true); return; }
  const scale = Math.max(Math.abs(actual), Math.abs(expected));
  if (scale < 1e-12) expect(actual !== 0).toBe(true);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(factor * (scale < 1e-12 ? Math.abs(expected) : Math.max(1, scale)));
}
export function ratio(powers: readonly (number | null)[], width: number) {
  return powers.map(power => power === null ? 0 : 1 / powers.reduce<number>((sum, other) =>
    sum + (other === null ? 0 : Math.exp((other - power) / Math.sqrt(width))), 0));
}
export function shiftBudget(shift: number, logits: readonly number[], allowed: readonly boolean[]) {
  const magnitude = Math.max(...logits.filter((_, j) => allowed[j]).map(Math.abs));
  return 128 * Number.EPSILON + (shift === 0 ? 0 : 8 * Number.EPSILON * (1 + magnitude));
}
export function boundaries(derive: Derive, defaults: Record<string, number>) {
  const bounds: Record<string, [number, number]> = {};
  for (const key of Object.keys(defaults)) bounds[key] = key === 'T' ? [1, 3]
    : ['B', 'Dk', 'Dv'].includes(key) ? [1, 2] : key === 'mode' ? [0, 3]
    : key.startsWith('valid') ? [0, 1] : key === 'shift' ? [-10000, 10000] : [-4, 4];
  fields(derive, defaults, bounds, ['B', 'T', 'Dk', 'Dv', 'mode', 'valid0', 'valid1', 'valid2']);
  expect(Object.isFrozen(defaults)).toBe(true);
  const hidden = { ...defaults }; Object.defineProperty(hidden, 'extra', { value: 0 });
  expect(derive(hidden).status).toBe('unavailable');
  expect(derive(Object.assign(Object.create(null), defaults))).toEqual(derive(defaults));
}
export function contract(r: Result, s: Record<string, number>, stage: 22 | 23 | 24) {
  recordContract({ ...r, tensors: r.tensors.filter(t => t.dtype === 'float64') });
  expect(r.tensors.map(t => t.id)).toEqual(['X', 'WQ', 'WK', 'WV', 'Q', 'K', 'V', ...(stage >= 23 ? ['raw', 'scores'] : []), ...(stage === 24 ? ['allowed', 'logits', 'probabilities'] : [])]);
  const aliases: Record<string, number> = {}, stepIds = ['setup'];
  const shape = (id: string, dims: number[], axes: string[]) => {
    const t = byId(r, id); expect(t.shape).toEqual(dims); expect(t.axes).toEqual(axes);
    expect(t.precision).toBe(8); expect(t.dtype).toBe(id === 'allowed' ? 'bool' : 'float64');
  };
  shape('X', [s.B, s.T, 2], ['B', 'T', 'D']);
  exactValues(values(r, 'X'), Array.from({ length: s.B * s.T * 2 }, (_, offset) => {
    const d = offset % 2, t = Math.floor(offset / 2) % s.T, b = Math.floor(offset / (2 * s.T)); return s[`x${b}${t}${d}`];
  }));
  expect(r.steps[0].inputs).toEqual(s); expect(Object.keys(r.steps[0].inputs)).toEqual(Object.keys(s));
  expect(r.steps[0].outputs).toEqual({ B: s.B, T: s.T, D: 2, Dk: s.Dk, Dv: s.Dv });
  expect(Object.keys(r.steps[0].outputs)).toEqual(['B', 'T', 'D', 'Dk', 'Dv']);
  for (const name of ['Q', 'K', 'V']) {
    const width = name === 'V' ? s.Dv : s.Dk, axis = name === 'V' ? 'Dv' : 'Dk';
    shape(`W${name}`, [2, width], ['D', axis]); shape(name, [s.B, s.T, width], ['B', 'T', axis]);
    for (let d = 0; d < 2; d++) for (let f = 0; f < width; f++) expect(values(r, `W${name}`)[d * width + f] === s[`w${name.toLowerCase()}${d}${f}`]).toBe(true);
    for (let b = 0; b < s.B; b++) for (let t = 0; t < s.T; t++) for (let f = 0; f < width; f++) {
      const id = `project_${name}_${b}_${t}_${f}`; stepIds.push(id); const step = r.steps.find(step => step.id === id)!;
      const x0 = s[`x${b}${t}0`], x1 = s[`x${b}${t}1`], w0 = s[`w${name.toLowerCase()}0${f}`], w1 = s[`w${name.toLowerCase()}1${f}`];
      expect(Object.keys(step.inputs)).toEqual(['b', 't', 'f', 'x0', 'x1', 'w0', 'w1']); expect(step.inputs).toEqual({ b, t, f, x0, x1, w0, w1 });
      expect(Object.keys(step.outputs)).toEqual(['product0', 'product1', 'value']);
      expect(step.outputs).toEqual({ product0: x0 * w0, product1: x1 * w1, value: x0 * w0 + x1 * w1 });
      const value = values(r, name)[(b * s.T + t) * width + f]; expect(value === step.outputs.value).toBe(true); aliases[`${name.toLowerCase()}${b}${t}${f}`] = value;
    }
  }
  if (stage >= 23) {
    for (const name of ['raw', 'scores']) shape(name, [s.B, s.T, s.T], ['B', 'Query', 'Key']);
    for (let b = 0; b < s.B; b++) for (let i = 0; i < s.T; i++) for (let j = 0; j < s.T; j++) {
      const id = `score_${b}_${i}_${j}`; stepIds.push(id); const step = r.steps.find(step => step.id === id)!;
      const q0 = values(r, 'Q')[(b * s.T + i) * s.Dk], k0 = values(r, 'K')[(b * s.T + j) * s.Dk];
      expect(Object.keys(step.inputs)).toEqual(['b', 'i', 'j', 'Dk', 'divisor', 'q0', 'k0', ...(s.Dk === 2 ? ['q1', 'k1'] : [])]);
      for (const [key, value] of Object.entries({ b, i, j, Dk: s.Dk, q0, k0 })) expect(step.inputs[key] === value).toBe(true);
      rounded(step.inputs.divisor, Math.sqrt(s.Dk)); expect(step.outputs.product0 === q0 * k0).toBe(true);
      if (s.Dk === 2) {
        const q1 = values(r, 'Q')[(b * s.T + i) * s.Dk + 1], k1 = values(r, 'K')[(b * s.T + j) * s.Dk + 1];
        expect(step.inputs.q1).toBe(q1); expect(step.inputs.k1).toBe(k1); expect(step.outputs.product1 === q1 * k1).toBe(true);
      }
      expect(Object.keys(step.outputs)).toEqual(['product0', ...(s.Dk === 2 ? ['product1'] : []), 'raw', 'score']);
      const offset = (b * s.T + i) * s.T + j;
      expect(step.outputs.raw === step.outputs.product0 + (s.Dk === 2 ? step.outputs.product1 : 0)).toBe(true);
      expect(step.outputs.raw === values(r, 'raw')[offset]).toBe(true); expect(step.outputs.score === values(r, 'scores')[offset]).toBe(true);
      aliases[`raw${b}${i}${j}`] = step.outputs.raw; aliases[`score${b}${i}${j}`] = step.outputs.score;
    }
  }
  if (stage === 24) {
    for (const name of ['allowed', 'logits', 'probabilities']) shape(name, [s.B, s.T, s.T], ['B', 'Query', 'Key']);
    expect(byId(r, 'allowed').values.every(v => typeof v === 'boolean')).toBe(true); expect(byId(r, 'allowed').provenance.length).toBeGreaterThan(0);
    for (let b = 0; b < s.B; b++) for (let i = 0; i < s.T; i++) {
      stepIds.push(`row_${b}_${i}`);
      for (let j = 0; j < s.T; j++) aliases[`p${b}${i}${j}`] = values(r, 'probabilities')[(b * s.T + i) * s.T + j];
    }
  }
  expect(r.steps.map(step => step.id)).toEqual(stepIds);
  const output: Record<string, number> = { B: s.B, T: s.T, Dk: s.Dk, Dv: s.Dv, ...aliases };
  for (const step of r.steps) {
    expect(step).not.toHaveProperty('state');
    for (const [key, value] of Object.entries(step.outputs)) output[`${step.id}_${key}`] = value;
  }
  expect(Object.keys(r.outputs)).toEqual(Object.keys(output)); expect(r.outputs).toEqual(output);
}
