import { expect } from 'vitest';
import type { NumericalResult } from '../../../src/platform/numerics';
export type Derive = (state: Record<string, number>) => NumericalResult;
export const rational = (text: string) => {
  const [a,b='1'] = text.split('/');
  return Number(a)/Number(b);
};
export function defined(derive: Derive, state: Record<string, number>) {
  const result = derive(state);
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
export function byId(result: Extract<NumericalResult,{status:'defined'}>, id: string) {
  const record = result.tensors.find(t => t.id === id);
  if (!record) throw new Error(`Missing semantic tensor ${id}`);
  return record;
}
export function exact(actual: number | boolean | undefined, expected: string) {
  expect(actual === rational(expected), `${actual} must equal ${expected} (either floating zero sign allowed)`).toBe(true);
}
export function rejected(derive: Derive, state: unknown) {
  const result = derive(state as Record<string,number>);
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw new Error('Invalid input produced defined outputs.');
  expect(result.code.length).toBeGreaterThan(0);
  expect(result.reason.trim().length).toBeGreaterThan(0);
  expect(result).not.toHaveProperty('outputs');
}
export function rejectMalformedScalars(derive: Derive, state: Record<string,number>) {
  for (const key of Object.keys(state)) {
    for (const value of [NaN,Infinity,-Infinity,undefined,null,true,'1',[1],[[1]],{}]) rejected(derive,{...state,[key]:value});
    const missing = {...state}; delete missing[key]; rejected(derive,missing);
  }
  for (const value of [null,undefined,[]]) rejected(derive,value);
}
export function recordContract(result: Extract<NumericalResult,{status:'defined'}>) {
  expect(result.steps.length).toBeGreaterThan(0);
  expect(result.tensors.length).toBeGreaterThan(0);
  expect(result.steps.length).toBeLessThanOrEqual(512);
  expect(new Set(result.steps.map(s=>s.id)).size).toBe(result.steps.length);
  expect(new Set(result.tensors.map(t=>t.id)).size).toBe(result.tensors.length);
  expect(Object.values(result.outputs).every(Number.isFinite)).toBe(true);
  for (const t of result.tensors) {
    expect(t.dtype).toBe('float64');
    expect(t.shape.length).toBeGreaterThan(0);expect(t.shape.length).toBeLessThanOrEqual(4);
    expect(t.shape.reduce((a,b)=>a*b,1)).toBeLessThanOrEqual(4096);
    expect(Number.isInteger(t.precision) && t.precision>0).toBe(true);
    expect(t.axes.length).toBe(t.shape.length);
    expect(new Set(t.axes).size).toBe(t.axes.length);
    expect([...t.axes].every(v=>typeof v==='string' && v.length>0)).toBe(true);
    expect([...t.shape].every(v=>Number.isInteger(v) && v>0 && v<=64)).toBe(true);
    expect(t.values.length).toBe(t.shape.reduce((a,b)=>a*b,1));
    expect([...t.values].every(v=>typeof v==='number' && Number.isFinite(v))).toBe(true);
    expect(t.provenance.length).toBeGreaterThan(0);
  }
  for (const step of result.steps) {
    for (const text of [step.id,step.label,step.equation,step.explanation]) expect(text.trim().length).toBeGreaterThan(0);
    expect(Object.values(step.inputs).every(Number.isFinite)).toBe(true);
    expect(Object.values(step.outputs).every(Number.isFinite)).toBe(true);
  }
}
