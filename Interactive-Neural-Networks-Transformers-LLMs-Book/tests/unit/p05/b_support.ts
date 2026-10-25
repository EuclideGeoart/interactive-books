import { expect } from 'vitest';
import type { DEFAULT_IV25 } from '../../../src/parts/p05/model/iv25';
import { recordContract } from '../p01/support';
import { byId, contract, exactValues, ratio, rounded, values, type Result } from './support';

export type Polynomial = Partial<Record<string, number | string>>;
export type WeightedCase = { id: string; patch: Partial<Record<keyof typeof DEFAULT_IV25, number>>; raw: number[]; V: number[];
  rows: { powers: (number | null)[]; denominator: Polynomial; numerators: Polynomial[] }[];
  underflow?: boolean; binaryP?: number[]; binaryO?: number[] };

const coefficient = (value: string | number) => {
  const [n, d = '1'] = String(value).split('/'); return Number(n) / Number(d);
};
function polynomial(terms: Polynomial, width: number, anchor: number) {
  return Object.entries(terms).reduce((sum, [power, value]) => sum + coefficient(value!) * Math.exp((Number(power) - anchor) / Math.sqrt(width)), 0);
}
export function literalOutput(row: WeightedCase['rows'][number], width: number) {
  const anchor = Math.max(...Object.keys(row.denominator).map(Number));
  const denominator = polynomial(row.denominator, width, anchor);
  return row.numerators.map(numerator => polynomial(numerator, width, anchor) / denominator);
}

export function fullContract(r: Result, s: Record<string, number>) {
  // Reuse the independently authored packet A assertions without editing their support.
  const prior = { ...r, tensors: r.tensors.filter(t => t.id !== 'O'), steps: r.steps.filter(step => !step.id.startsWith('mix_')),
    outputs: Object.fromEntries(Object.entries(r.outputs).filter(([key]) => !/^o\d+$/.test(key) && !key.startsWith('mix_'))) };
  contract(prior, s, 24);
  recordContract({ ...r, tensors: r.tensors.filter(t => t.dtype === 'float64') });
  expect(r.tensors.map(t => t.id)).toEqual([...prior.tensors.map(t => t.id), 'O']);
  const output = byId(r, 'O');
  expect(output.shape).toEqual([s.B, s.T, s.Dv]); expect(output.axes).toEqual(['B', 'Query', 'Dv']);
  expect(output.dtype).toBe('float64'); expect(output.precision).toBe(8);
  const p = values(r, 'probabilities'), V = values(r, 'V'), O = values(r, 'O');
  const aliases = Object.fromEntries(Object.entries(prior.outputs).filter(([key]) => !prior.steps.some(step => key.startsWith(`${step.id}_`))));
  const expected: Record<string, number> = { ...aliases }, ids = prior.steps.map(step => step.id);
  for (let b = 0; b < s.B; b++) for (let i = 0; i < s.T; i++) {
    const start = (b * s.T + i) * s.T, row = r.steps.find(step => step.id === `row_${b}_${i}`)!;
    const allowed = (byId(r, 'allowed').values as boolean[]).slice(start, start + s.T);
    const scores = values(r, 'scores').slice(start, start + s.T), logits = values(r, 'logits').slice(start, start + s.T);
    const inputs: Record<string, number> = { b, i, mode: s.mode, shift: s.shift };
    scores.forEach((score, j) => { inputs[`score${j}`] = score; });
    allowed.forEach((permit, j) => {
      inputs[`allowed${j}`] = Number(permit);
      expect(permit).toBe((![1, 3].includes(s.mode) || j <= i) && (![2, 3].includes(s.mode) || s[`valid${j}`] === 1));
    });
    expect(Object.keys(row.inputs)).toEqual(Object.keys(inputs)); expect(row.inputs).toEqual(inputs);
    const maximum = Math.max(...logits.filter((_, j) => allowed[j]));
    const shifted: Record<string, number> = {}, terms: Record<string, number> = {}, ps: Record<string, number> = {};
    let denominator = 0;
    for (let j = 0; j < s.T; j++) {
      expect(scores[j] === values(r, 'raw')[start + j] / Math.sqrt(s.Dk)).toBe(true);
      expect(logits[j] === scores[j] + s.shift).toBe(true);
      if (allowed[j]) shifted[`shifted${j}`] = logits[j] - maximum;
      terms[`term${j}`] = allowed[j] ? Math.exp(logits[j] - maximum) : 0;
      denominator += terms[`term${j}`];
    }
    for (let j = 0; j < s.T; j++) ps[`p${j}`] = terms[`term${j}`] / denominator;
    const rowOutputs = { max: maximum, denominator, ...shifted, ...terms, ...ps };
    expect(Object.keys(row.outputs)).toEqual(Object.keys(rowOutputs)); expect(row.outputs).toEqual(rowOutputs);
    expect(denominator).toBeGreaterThanOrEqual(1); expect(denominator).toBeLessThanOrEqual(allowed.filter(Boolean).length);
    rounded(p.slice(start, start + s.T).reduce((sum, value) => sum + value, 0), 1);
    for (let j = 0; j < s.T; j++) {
      expect(p[start + j] === ps[`p${j}`]).toBe(true);
      expect(p[start + j]).toBeGreaterThanOrEqual(0); expect(p[start + j]).toBeLessThanOrEqual(1);
      if (!allowed[j]) expect(p[start + j] === 0).toBe(true);
    }
    for (let f = 0; f < s.Dv; f++) {
      const id = `mix_${b}_${i}_${f}`; ids.push(id);
      const step = r.steps.find(step => step.id === id)!;
      const operands: Record<string, number> = { b, i, f }, products: Record<string, number> = {}, running: Record<string, number> = {};
      let value = 0;
      for (let j = 0; j < s.T; j++) {
        const probability = p[start + j], v = V[(b * s.T + j) * s.Dv + f];
        operands[`p${j}`] = probability; operands[`v${j}`] = v;
        products[`product${j}`] = probability * v; value += products[`product${j}`]; running[`running${j}`] = value;
      }
      expect(Object.keys(step.inputs)).toEqual(Object.keys(operands)); expect(step.inputs).toEqual(operands);
      expect(Object.keys(step.outputs)).toEqual([...Object.keys(products), ...Object.keys(running), 'value']);
      for (const [key, number] of Object.entries({ ...products, ...running, value })) expect(step.outputs[key] === number).toBe(true);
      expect(O[(b * s.T + i) * s.Dv + f] === value).toBe(true); expected[`o${b}${i}${f}`] = value;
    }
  }
  expect(r.steps.map(step => step.id)).toEqual(ids);
  for (const step of r.steps) {
    expect(step).not.toHaveProperty('state');
    for (const [key, value] of Object.entries(step.outputs)) expected[`${step.id}_${key}`] = value;
  }
  expect(Object.keys(r.outputs)).toEqual(Object.keys(expected));
  for (const [key, value] of Object.entries(expected)) expect(r.outputs[key] === value).toBe(true);
}

export function fixtureValues(r: Result, s: Record<string, number>, example: WeightedCase) {
  fullContract(r, s); exactValues(values(r, 'raw'), example.raw); exactValues(values(r, 'V'), example.V);
  expect(byId(r, 'allowed').values).toEqual(example.rows.flatMap(row => row.powers.map(power => power !== null)));
  const p = values(r, 'probabilities'), O = values(r, 'O');
  expect(example.rows).toHaveLength(s.B * s.T);
  for (const [rowIndex, row] of example.rows.entries()) {
    expect(row.powers).toHaveLength(s.T); expect(row.numerators).toHaveLength(s.Dv);
    const expectedP = example.underflow ? example.binaryP!.slice(rowIndex * s.T, (rowIndex + 1) * s.T) : ratio(row.powers, s.Dk);
    expectedP.forEach((value, j) => rounded(p[rowIndex * s.T + j], value));
    const expectedO = example.underflow ? example.binaryO!.slice(rowIndex * s.Dv, (rowIndex + 1) * s.Dv) : literalOutput(row, s.Dk);
    expectedO.forEach((value, f) => rounded(O[rowIndex * s.Dv + f], value));
    for (let f = 0; f < s.Dv; f++) {
      const b = Math.floor(rowIndex / s.T), permitted = row.powers.flatMap((power, j) => power === null ? [] : [example.V[(b * s.T + j) * s.Dv + f]]);
      const value = O[rowIndex * s.Dv + f], budget = 128 * Number.EPSILON * Math.max(1, ...permitted.map(Math.abs));
      expect(value).toBeGreaterThanOrEqual(Math.min(...permitted) - budget); expect(value).toBeLessThanOrEqual(Math.max(...permitted) + budget);
    }
  }
  if (example.id.includes('tiny representable probability')) {
    for (const at of [1, 2]) { expect(p[at]).toBeGreaterThan(0); expect(p[at]).toBeLessThan(1e-12); }
  }
  if (example.id === 'tiny representable weighted output') { expect(O[0]).toBeGreaterThan(0); expect(O[0]).toBeLessThan(1e-12); }
  if (example.underflow) {
    expect(byId(r, 'allowed').values.every(Boolean)).toBe(true);
    exactValues(p, example.binaryP!); exactValues(O, example.binaryO!);
  }
}
