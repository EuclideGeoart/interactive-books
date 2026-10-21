import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { DEFAULT_IV14,deriveIV14 } from '../../../src/parts/p02/model/iv14';
import { DEFAULT_IV15,deriveIV15 } from '../../../src/parts/p02/model/iv15';
import f09 from '../../../fixtures/p02/iv09.json';
import f15 from '../../../fixtures/p02/iv15.json';
import type { NumericalResult } from '../../../src/platform/numerics';

function numericRecord(result:Extract<NumericalResult,{status:'defined'}>){
  return JSON.parse(JSON.stringify({outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  }));
}
// IV14 reuses the exact dyadic IV09 operation order. IV15's short <=8-layer
// fixtures add sqrt/tanh: a fixed 128-epsilon envelope supports these conditioned
// cases only. Zeros, shape/precision metadata and tiny nonzero tails stay strict;
// no tolerance may turn the minimum positive binary64 gradient into zero.
function compare(actual:any,expected:any,approx:boolean,path:string){
  if(typeof expected==='number'){
    expect(typeof actual,path).toBe('number');expect(Number.isFinite(actual),path).toBe(true);
    if(!approx || actual===expected || expected===0 || path.includes('.shape.') || path.endsWith('.precision')){expect(actual===expected,path).toBe(true);return;}
    const scale=Math.max(Math.abs(actual),Math.abs(expected));
    if(scale<1e-12){expect(actual!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(128*Number.EPSILON*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(128*Number.EPSILON*Math.max(1,scale));
    return;
  }
  if(expected===null || typeof expected!=='object'){expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual).sort(),path).toEqual(Object.keys(expected).sort());
  for(const key of Object.keys(expected))compare(actual[key],expected[key],approx,`${path}.${key}`);
}
const entries=[
  {id:'14',derive:deriveIV14,initial:DEFAULT_IV14,cases:f09.cases},
  {id:'15',derive:deriveIV15,initial:DEFAULT_IV15,cases:[...f15.cases,...f15.nonlinearCases,
    {id:'minimum-positive-gradient',patch:{depth:1,alpha:0,x:Number.MIN_VALUE,y:-1,lambda:0,eta:1,epsilon:1e-8}},
  ]},
];
describe('IV14–15 canonical NumPy/TS numeric records — execution deferred',()=>{
  for(const entry of entries)for(const example of entry.cases)it(`IV-${entry.id}: ${example.id}`,()=>{
    const state={...entry.initial,...example.patch} as Record<string,number>;
    const ts=entry.derive(state);expect(ts.status).toBe('defined');
    const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p02/iv${entry.id}.py`,JSON.stringify(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    compare(numericRecord(python),numericRecord(ts),entry.id==='15',`IV-${entry.id}.${example.id}`);
  });
});
