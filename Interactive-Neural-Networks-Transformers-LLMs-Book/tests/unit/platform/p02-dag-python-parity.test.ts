import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { DEFAULT_IV06,deriveIV06 } from '../../../src/parts/p02/model/iv06';
import { DEFAULT_IV07,deriveIV07 } from '../../../src/parts/p02/model/iv07';
import f06 from '../../../fixtures/p02/iv06.json';
import f07 from '../../../fixtures/p02/iv07.json';
import type { NumericalResult } from '../../../src/platform/numerics';

// Every fixture here is dyadic and uses the declared scalar operation order.
// Exact numeric parity supports the separate expanded-polynomial Fraction oracle.
// JSON canonicalization treats signed zero as zero and omits absent step state.
function numericRecord(result:Extract<NumericalResult,{status:'defined'}>){
  return JSON.parse(JSON.stringify({
    outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  }));
}
const entries=[
  {id:'06',derive:deriveIV06,initial:DEFAULT_IV06,cases:f06.cases},
  {id:'07',derive:deriveIV07,initial:DEFAULT_IV07,cases:f07.cases},
];
describe('IV-06–IV-07 canonical NumPy/TS numeric-record parity — execution deferred',()=>{
  for(const entry of entries)for(const example of entry.cases){
    it(`IV-${entry.id}: ${example.id}`,()=>{
      const state={...entry.initial,...example.patch};
      const ts=entry.derive(state);expect(ts.status).toBe('defined');
      const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p02/iv${entry.id}.py`,JSON.stringify(state)],{encoding:'utf8'});
      expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
      const python=JSON.parse(run.stdout);expect(python.status).toBe('defined');
      if(ts.status!=='defined')throw new Error(ts.reason);
      expect(numericRecord(python)).toEqual(numericRecord(ts));
    });
  }
});
