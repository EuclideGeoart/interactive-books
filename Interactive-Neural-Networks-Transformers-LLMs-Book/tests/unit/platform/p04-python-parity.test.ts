import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV19, deriveIV19 } from '../../../src/parts/p04/model/iv19';
import { DEFAULT_IV20, deriveIV20 } from '../../../src/parts/p04/model/iv20';
import { DEFAULT_IV21, deriveIV21 } from '../../../src/parts/p04/model/iv21';

type Defined = Extract<NumericalResult,{status:'defined'}>;
function numericRecord(r:Defined) {
  return JSON.parse(JSON.stringify({outputs:r.outputs,
    steps:r.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:r.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  }));
}
// Linear dyadic contractions compare exactly. Tanh uses a fixed 256eps budget
// for these small <=16-step records only, before any execution. Metadata/zeros
// stay exact; tiny nonzero tails use relative-only error and cannot flush to0.
// This is language parity, separate from independent polynomial/Decimal truth.
function compare(actual:any, expected:any, exact:boolean, path:string) {
  if (typeof expected === 'number') {
    expect(typeof actual,path).toBe('number'); expect(Number.isFinite(actual),path).toBe(true);
    if (exact || expected === 0 || actual === expected || path.includes('.shape.') || path.endsWith('.precision')) {expect(actual===expected,path).toBe(true);return;}
    const scale = Math.max(Math.abs(actual),Math.abs(expected));
    if (scale < 1e-12) {expect(actual!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(256*Number.EPSILON*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(256*Number.EPSILON*Math.max(1,scale));
    return;
  }
  if (expected===null || typeof expected!=='object') {expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual).sort(),path).toEqual(Object.keys(expected).sort());
  for (const key of Object.keys(expected)) compare(actual[key],expected[key],exact,`${path}.${key}`);
}
const entries = [
  {id:'19',initial:DEFAULT_IV19,derive:deriveIV19,patches:[{},{order:2},{T:1},{T:2,order:5},{wh:0},{h0:0.5},{activation:1},{wx:-2,wh:2,b:2,h0:2,x0:4,x1:-4,x2:4}]},
  {id:'20',initial:DEFAULT_IV20,derive:deriveIV20,patches:[{},{horizon:1},{horizon:2},{T:1,horizon:3},{eta:0},{activation:1},{activation:1,horizon:1},{order:5},{wx:0,wh:0}]},
  {id:'21',initial:DEFAULT_IV21,derive:deriveIV21,patches:[{},{T:3},{f:0},{f:1},{alpha:2,T:16},{alpha:-0.5,f:0.25},{alpha:0},{alpha:-3,T:3},{activation:1},{activation:1,alpha:4,h0:10,T:2},{activation:1,alpha:4,h0:10,T:2,f:0}]},
];
describe('Part IV complete canonical Python/TS numeric records — execution deferred', () => {
  for (const entry of entries) for (const [index,patch] of entry.patches.entries()) it(`IV-${entry.id} case ${index}`, () => {
    const state = {...entry.initial,...patch} as Record<string,number>;
    const ts = entry.derive(state); expect(ts.status).toBe('defined');
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',`code/python/p04/iv${entry.id}.py`,JSON.stringify(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
    const python = JSON.parse(run.stdout); expect(python.status).toBe('defined');
    if (ts.status !== 'defined') throw new Error(ts.reason);
    compare(numericRecord(python),numericRecord(ts),state.activation===0,`IV-${entry.id}.${index}`);
  });
});
