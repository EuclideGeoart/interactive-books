import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV16, deriveIV16 } from '../../../src/parts/p03/model/iv16';
import { DEFAULT_IV17, deriveIV17 } from '../../../src/parts/p03/model/iv17';
import { DEFAULT_IV18, deriveIV18 } from '../../../src/parts/p03/model/iv18';

type Defined = Extract<NumericalResult, {status:'defined'}>;
function numericRecord(result: Defined) {
  return JSON.parse(JSON.stringify({ outputs: result.outputs,
    steps: result.steps.map(s => ({id:s.id, inputs:s.inputs, outputs:s.outputs, state:s.state})),
    tensors: result.tensors.map(t => ({id:t.id, shape:t.shape, axes:t.axes, dtype:t.dtype, values:t.values, precision:t.precision})),
  }));
}
// Predetermined budget for short <=3-step conditioned binary64 examples only.
// Gather/integers/shapes/zeros are exact; nonzero tiny values use relative error.
// Parity supports, and cannot replace, independent mathematical authorities.
function compare(actual:any, expected:any, exact:boolean, path:string) {
  if (typeof expected === 'number') {
    expect(typeof actual,path).toBe('number'); expect(Number.isFinite(actual),path).toBe(true);
    if (exact || expected === 0 || actual === expected || path.includes('.shape.') || path.endsWith('.precision')) {
      expect(actual === expected,path).toBe(true); return;
    }
    const scale = Math.max(Math.abs(actual),Math.abs(expected));
    if (scale < 1e-12) {
      expect(actual !== 0,path).toBe(true);
      expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(128*Number.EPSILON*scale);
    } else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(128*Number.EPSILON*Math.max(1,scale));
    return;
  }
  if (expected === null || typeof expected !== 'object') {expect(actual,path).toBe(expected); return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual).sort(),path).toEqual(Object.keys(expected).sort());
  for (const key of Object.keys(expected)) compare(actual[key],expected[key],exact,`${path}.${key}`);
}
const entries = [
  {id:'16', initial:DEFAULT_IV16, derive:deriveIV16, exact:true, patches:[
    {}, {B:2}, {T:1}, {B:2,T:2}, {i00:2,i01:2,i02:2,i10:2,i11:2,i12:2}, {e20:-2,e21:0.5},
  ]},
  {id:'17', initial:DEFAULT_IV17, derive:deriveIV17, exact:false, patches:[
    {}, {a0:0,a1:0}, {b0:0,b1:0}, {a0:1,a1:0,b0:-1,b1:0},
    {a0:0,a1:1,b0:1,b1:0}, {b0:2,b1:2}, {a0:-0.5,a1:0.25,b0:0.75,b1:-1},
    {a0:1e-160,a1:0,b0:1e-160,b1:0}, {a0:Number.MIN_VALUE,a1:0,b0:Number.MIN_VALUE,b1:0},
    {a0:Number.MIN_VALUE,a1:Number.MIN_VALUE,b0:Number.MIN_VALUE,b1:Number.MIN_VALUE},
  ]},
  {id:'18', initial:DEFAULT_IV18, derive:deriveIV18, exact:false, patches:[
    {}, {steps:3}, {eta:0,steps:3}, {T:2,i0:2,i1:2,y0:1,y1:0},
    {i0:2,i1:2,i2:2,y0:1,y1:1,y2:1}, {u0:0,u1:0,b:0},
    {e20:4,e21:4,u0:4,u1:4,b:4,y0:0,y2:0,eta:0},
    {e20:-4,e21:-4,u0:4,u1:4,b:-4,y0:1,y2:1,eta:0},
  ]},
];
describe('Part III complete Python/TS numerical records — execution deferred', () => {
  for (const entry of entries) for (const [index,patch] of entry.patches.entries()) it(`IV-${entry.id} case ${index}`, () => {
    const state = {...entry.initial,...patch} as Record<string,number>;
    const ts = entry.derive(state); expect(ts.status).toBe('defined');
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E',`code/python/p03/iv${entry.id}.py`,JSON.stringify(state)], {encoding:'utf8'});
    expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
    const python = JSON.parse(run.stdout); expect(python.status).toBe('defined');
    if (ts.status !== 'defined') throw new Error(ts.reason);
    compare(numericRecord(python),numericRecord(ts),entry.exact,`IV-${entry.id}.${index}`);
  });
});
