import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { DEFAULT_IV11,deriveIV11 } from '../../../src/parts/p02/model/iv11';
import { DEFAULT_IV12,deriveIV12 } from '../../../src/parts/p02/model/iv12';
import { DEFAULT_IV13,deriveIV13 } from '../../../src/parts/p02/model/iv13';
import f11 from '../../../fixtures/p02/iv11.json';
import f12 from '../../../fixtures/p02/iv12.json';
import f13 from '../../../fixtures/p02/iv13.json';
import type { NumericalResult } from '../../../src/platform/numerics';

function numericRecord(result:Extract<NumericalResult,{status:'defined'}>){
  return JSON.parse(JSON.stringify({outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  }));
}
// IV11 has identical decimal-parsed h and fixed-order arithmetic: compare exactly,
// including tiny-step status/residuals; an ill-conditioned diagnostic cannot use
// a generic output tolerance. IV12 and these momentum cases are small dyadics.
// Adam cases here have <=2 updates, beta in {0,1/2}, denominator >=1/8 and no
// near-zero cancellation: 64 eps abs/relative covers the short sqrt/divide path.
// Integer metadata/counters and mathematical zeros still compare exactly.
function compare(actual:any,expected:any,adam:boolean,path:string){
  if(typeof expected==='number'){
    expect(typeof actual,path).toBe('number');expect(Number.isFinite(actual),path).toBe(true);
    if(!adam || actual===expected || Number.isInteger(expected)){expect(actual===expected,path).toBe(true);return;}
    expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(64*Number.EPSILON*Math.max(1,Math.abs(actual),Math.abs(expected)));return;
  }
  if(expected===null || typeof expected!=='object'){expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual).sort(),path).toEqual(Object.keys(expected).sort());
  for(const key of Object.keys(expected))compare(actual[key],expected[key],adam,`${path}.${key}`);
}
const entries=[
  {id:'11',derive:deriveIV11,initial:DEFAULT_IV11,cases:f11.cases},
  {id:'12',derive:deriveIV12,initial:DEFAULT_IV12,cases:f12.cases},
  {id:'13',derive:deriveIV13,initial:DEFAULT_IV13,cases:[...f13.cases,{id:'adam-second-irrational',patch:{method:1}}]},
];
describe('IV11–13 canonical NumPy/TS numeric records — execution deferred',()=>{
  for(const entry of entries)for(const example of entry.cases)it(`IV-${entry.id}: ${example.id}`,()=>{
    const state={...entry.initial,...example.patch} as Record<string,number>;
    const ts=entry.derive(state);expect(ts.status).toBe('defined');
    const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p02/iv${entry.id}.py`,JSON.stringify(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    compare(numericRecord(python),numericRecord(ts),entry.id==='13' && state.method===1,`IV-${entry.id}.${example.id}`);
  });
});
