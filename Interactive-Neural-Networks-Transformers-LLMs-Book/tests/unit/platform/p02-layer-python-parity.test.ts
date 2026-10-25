import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { DEFAULT_IV09,deriveIV09 } from '../../../src/parts/p02/model/iv09';
import { DEFAULT_IV10,deriveIV10 } from '../../../src/parts/p02/model/iv10';
import f09 from '../../../fixtures/p02/iv09.json';
import f10 from '../../../fixtures/p02/iv10.json';
import type { NumericalResult } from '../../../src/platform/numerics';

// Fixed-order scalar contractions of these small dyadic fixtures compare exactly.
// Numeric parity supports the separate expanded-polynomial Fraction authorities.
// Normalize signed zero and absent state; prose is independently source-reviewed.
function numericRecord(result:Extract<NumericalResult,{status:'defined'}>){
  return JSON.parse(JSON.stringify({outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  }));
}
const entries: { id: string; derive: (state: Record<string, number>) => NumericalResult;
  initial: Record<string, number>; cases: { id: string; patch: Partial<Record<string, number>> }[] }[] = [
  {id:'09',derive:deriveIV09,initial:DEFAULT_IV09,cases:f09.cases},
  {id:'10',derive:deriveIV10,initial:DEFAULT_IV10,cases:f10.cases},
];
describe('IV-09–IV-10 canonical NumPy/TS numeric-record parity — execution deferred',()=>{
  for(const entry of entries)for(const example of entry.cases)it(`IV-${entry.id}: ${example.id}`,()=>{
    const state={...entry.initial,...(example.patch as Record<string,number>)};
    const ts=entry.derive(state);expect(ts.status).toBe('defined');
    const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p02/iv${entry.id}.py`,JSON.stringify(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    expect(numericRecord(python)).toEqual(numericRecord(ts));
  });
});
