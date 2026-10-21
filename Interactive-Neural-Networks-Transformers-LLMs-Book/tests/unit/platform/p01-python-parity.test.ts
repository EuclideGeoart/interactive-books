import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { deriveIV01,DEFAULT_IV01 } from '../../../src/parts/p01/model/iv01';
import { deriveIV02,DEFAULT_IV02 } from '../../../src/parts/p01/model/iv02';
import { deriveIV03,DEFAULT_IV03 } from '../../../src/parts/p01/model/iv03';
import { deriveIV04,DEFAULT_IV04 } from '../../../src/parts/p01/model/iv04';
import { deriveIV05,DEFAULT_IV05 } from '../../../src/parts/p01/model/iv05';
import f01 from '../../../fixtures/p01/iv01.json';
import f02 from '../../../fixtures/p01/iv02.json';
import f03 from '../../../fixtures/p01/iv03.json';
import f04 from '../../../fixtures/p01/iv04.json';
import f05 from '../../../fixtures/p01/iv05.json';
import type { NumericalResult } from '../../../src/platform/numerics';

// V5 supports the independent V1/V2 authority; it does not replace it.
// Dyadic affine fixtures use numeric equality (signed zero is mathematically zero).
// Nonlinear fixture paths have at most a few dozen well-conditioned scalar ops:
// 64 binary64 epsilons is a conservative abs/relative envelope here. Tiny nonzero
// exponential/BCE tails instead require relative agreement, so zeroing is caught.
function compare(actual:any,expected:any,nonlinear:boolean,path:string){
  if(typeof expected==='number'){
    expect(typeof actual,path).toBe('number');expect(Number.isFinite(actual),path).toBe(true);
    if(!nonlinear || actual===expected){expect(actual===expected,path).toBe(true);return;}
    const scale=Math.max(Math.abs(actual),Math.abs(expected));
    if(scale<1e-12){expect(actual!==0 && expected!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(64*Number.EPSILON*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(64*Number.EPSILON*Math.max(1,scale));
    return;
  }
  if(expected===null || typeof expected!=='object'){expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual).sort(),path).toEqual(Object.keys(expected).sort());
  for(const key of Object.keys(expected))compare(actual[key],expected[key],nonlinear,`${path}.${key}`);
}
function numbers(result:Extract<NumericalResult,{status:'defined'}>){
  return {
    outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  };
}
const entries=[
  {id:'01',derive:deriveIV01,initial:DEFAULT_IV01,cases:f01.cases},
  {id:'02',derive:deriveIV02,initial:DEFAULT_IV02,cases:f02.cases},
  {id:'03',derive:deriveIV03,initial:DEFAULT_IV03,cases:f03.cases},
  {id:'04',derive:deriveIV04,initial:DEFAULT_IV04,cases:f04.cases},
  {id:'05',derive:deriveIV05,initial:DEFAULT_IV05,cases:f05.cases},
];
describe('Part I canonical NumPy / TS numeric-record parity — not executed',()=>{
  for(const entry of entries)for(const example of entry.cases){
    it(`IV-${entry.id} ${example.id}`,()=>{
      const state={...entry.initial,...example.patch} as Record<string,number>;
      const ts=entry.derive(state);expect(ts.status).toBe('defined');
      const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p01/iv${entry.id}.py`,JSON.stringify(state)],{encoding:'utf8'});
      expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
      const python=JSON.parse(run.stdout);expect(python.status).toBe('defined');
      if(ts.status!=='defined')throw new Error(ts.reason);
      compare(numbers(python),numbers(ts),entry.id==='03'||entry.id==='05',`IV-${entry.id}.${example.id}`);
    });
  }
});
