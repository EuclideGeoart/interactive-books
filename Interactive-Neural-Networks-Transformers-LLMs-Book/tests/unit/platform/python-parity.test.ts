import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { deriveIV08 } from '../../../src/parts/p02/model/iv08';
import fixture from '../../../fixtures/p02/iv08.json';
describe('V5 canonical NumPy / TS parity — execution deferred',()=>{
  it.each(fixture.cases)('$id compares outputs and actual operation operands',example=>{
    const run=spawnSync(process.env.BOOK_PYTHON || 'python3',['code/python/p02/iv08.py',JSON.stringify(example.state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);const ts=deriveIV08(example.state);
    expect(python.status).toBe('defined');expect(ts.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    expect(python.outputs).toEqual(ts.outputs);
    expect(python.steps.map((s:any)=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state}))).toEqual(ts.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})));
    expect(python.tensors.map((t:any)=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values}))).toEqual(ts.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values})));
  });
});
