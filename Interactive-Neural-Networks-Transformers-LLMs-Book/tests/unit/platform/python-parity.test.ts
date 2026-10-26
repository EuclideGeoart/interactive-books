import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { DEFAULT_IV08, deriveIV08 } from '../../../src/parts/p02/model/iv08';
import fixture from '../../../fixtures/p02/iv08.json';
import { clone, transport } from '../p13/float_support';

type Result = ReturnType<typeof deriveIV08>;
const canonicalPath='code/python/p02/iv08.py';
const literal='{"x":2,"y":1,"w1":1,"b1":0,"w2":-0.5,"b2":0.25,"eta":0.125}';
// Whole actual records supersede all three original numerical projections.
function compare(actual:unknown,expected:unknown,path='record'):void {
  expect(typeof actual,path).toBe(typeof expected);
  if(typeof expected==='number') {
    expect(Number.isFinite(actual),path).toBe(true);
    // Shape dimensions/display precision are integer VALUE metadata; floats are WORDs.
    expect(/\.(shape\.\d+|precision)$/.test(path) ? actual===expected : Object.is(actual,expected),path).toBe(true); return;
  }
  if(expected===null || typeof expected!=='object') { expect(actual,path).toBe(expected); return; }
  expect(actual,path).not.toBeNull(); expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  if(Array.isArray(expected)) expect((actual as unknown[]).length,path).toBe(expected.length);
  expect(Object.keys(actual as object),path).toEqual(Object.keys(expected));
  for(const key of Object.keys(expected)) compare((actual as Record<string,unknown>)[key],(expected as Record<string,unknown>)[key],`${path}.${key}`);
}
function nonempty(value:unknown):void { expect(typeof value).toBe('string'); expect((value as string).trim().length).toBeGreaterThan(0); }
function launch(args:string[],input?:string) { return spawnSync(process.env.BOOK_PYTHON || 'python3',[canonicalPath,...args],{encoding:'utf8',input}); }
function processOK(run:ReturnType<typeof launch>):void { expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); }
function capture(state:Record<string,number>) {
  const before=clone(state), run=launch([transport(state)]);
  processOK(run);
  const ts=deriveIV08(state), python=JSON.parse(run.stdout) as Result;
  return {before,run,ts,python};
}
function pair(actual:ReturnType<typeof capture>,state:Record<string,number>) {
  const {ts,python}=actual;
  processOK(actual.run); compare(state,actual.before,'input');
  expect(ts.status).toBe('defined'); expect(python.status).toBe('defined');
  if(ts.status!=='defined' || python.status!=='defined') throw new Error('Expected complete defined records.');
  // Both sources declare the same narration/provenance, including conditional diagnostics.
  compare(python,ts);
  for(const record of [ts,python]) {
    expect(Object.keys(record)).toEqual(['status','tensors','steps','outputs']);
    const updated={...state,...Object.fromEntries(Object.entries({w1:'nextW1',b1:'nextB1',w2:'nextW2',b2:'nextB2'}).map(([key,next])=>[key,record.outputs[next]]))};
    let saved=state;
    for(const step of record.steps) {
      expect(Object.keys(step)).toEqual(['id','label','equation','explanation','inputs','outputs','state']);
      for(const text of [step.id,step.label,step.equation,step.explanation]) nonempty(text);
      if(step.id==='sgd-simultaneous') saved=updated;
      compare(step.state,step.id.startsWith('diagnostic-') ? state : saved,`${step.id}.state`);
    }
    for(const tensor of record.tensors) {
      expect(Object.keys(tensor)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);
      nonempty(tensor.id); nonempty(tensor.provenance);
    }
  }
  return [ts,python];
}
function unavailable(record:Result,code:string,reason?:string):void {
  expect(Object.keys(record)).toEqual(['status','code','reason']); expect(record.status).toBe('unavailable');
  if(record.status!=='unavailable') throw new Error('Invalid query produced defined numbers.');
  expect(record.code).toBe(code); nonempty(record.reason);
  if(reason!==undefined) expect(record.reason).toBe(reason);
}
const candidateReasons:Record<string,string>={
  'negative-eta':'eta must be between 0 and 2.', 'forward-overflow-or-bound':'x must be between -100 and 100.',
  'loss-overflow-or-bound':'w2 must be between -100 and 100.', 'huge-eta-or-bound':'eta must be between 0 and 2.',
};
describe('V5 canonical NumPy / TS parity — execution deferred',()=>{
  it.each(fixture.cases)('$id compares outputs and actual operation operands',example=>{
    const actual=capture(example.state); pair(actual,example.state);
  });
  it.each([
    {id:'active negative-zero input and gradient',state:{...DEFAULT_IV08,x:-0,b1:1}},
    {id:'negative-zero learning rate and deltas',state:{...DEFAULT_IV08,eta:-0}},
  ])('$id retains floating WORD evidence',example=>{
    const state=clone(example.state), actual=capture(state), records=pair(actual,state);
    for(const record of records) {
      if(Object.is(state.x,-0)) {
        expect(record.outputs.z1).toBe(1); expect(record.outputs.dZ1).toBe(5/8);
        expect(Object.is(record.tensors[0].values[0],-0)).toBe(true);
        expect(Object.is(record.steps[0].inputs.x,-0)).toBe(true);
        expect(Object.is(record.steps[0].outputs.firstProduct,-0)).toBe(true);
        expect(Object.is(record.outputs.dW1,-0)).toBe(true);
      } else {
        expect(Object.is(record.tensors[6].values[0],-0)).toBe(true);
        expect(Object.is(record.steps[12].inputs.eta,-0)).toBe(true);
        expect(Object.is(record.steps[12].outputs.deltaW1,-0)).toBe(true);
        expect(Object.is(record.steps[12].outputs.deltaW2,0)).toBe(true);
      }
    }
  });
  it('preserves literal integer-token -0 through argv and stdin',()=>{
    const raw='{"x":-0,"y":1,"w1":1,"b1":1,"w2":-0.5,"b2":0.25,"eta":0.125}';
    const state=JSON.parse(raw) as Record<string,number>;
    expect(Object.is(state.x,-0)).toBe(true);
    const ts=deriveIV08(state);
    const actuals=[false,true].map(stdin=>{
      const run=launch([stdin ? '-' : raw],stdin ? raw : undefined);
      processOK(run); return {run,python:JSON.parse(run.stdout) as Result,ts,before:clone(state)};
    });
    for(const actual of actuals) for(const record of pair(actual,state)) {
      expect(Object.is(record.tensors[0].values[0],-0)).toBe(true);
      expect(Object.is(record.steps[0].inputs.x,-0)).toBe(true);
      expect(record.outputs.dZ1).toBe(5/8); expect(Object.is(record.outputs.dW1,-0)).toBe(true);
    }
  });
  it.each(fixture.unavailableCandidates)('$id compares the complete finite unavailable root',example=>{
    const state={...DEFAULT_IV08,...example.patch}, actual=capture(state);
    processOK(actual.run); compare(state,actual.before,'input'); nonempty(candidateReasons[example.id]);
    for(const record of [actual.ts,actual.python]) unavailable(record,'INVALID_INPUT',candidateReasons[example.id]);
    compare(actual.python,actual.ts);
  });
  it('compares default, literal full replacement and stdin complete records',()=>{
    const ts=deriveIV08(DEFAULT_IV08), actuals=[[],[literal],['-']].map(args=>{
      const run=launch(args,args[0]==='-' ? literal : undefined); processOK(run); return {run,python:JSON.parse(run.stdout) as Result};
    });
    for(const actual of actuals) pair({...actual,ts,before:clone(DEFAULT_IV08)},DEFAULT_IV08);
  });
  // Literal bytes bypass transport; strict rejections may expose existing CLI bugs.
  it.each([
    {id:'missing fields',raw:'{}',code:'NONFINITE',reason:'x must be finite.'},
    {id:'extra field',raw:literal.slice(0,-1)+',"extra":0}',code:'INVALID_INPUT'},
    {id:'duplicate field',raw:literal.replace('"x":2','"x":2,"x":2'),code:'INVALID_INPUT'},
    {id:'nested numeric duplicate',raw:literal.replace('"x":2','"x":{"k":0,"k":0}'),code:'INVALID_INPUT'},
    {id:'decoded nested duplicate',raw:literal.replace('"x":2','"x":{"k":0,"\\u006b":0}'),code:'INVALID_INPUT'},
    {id:'nested numeric control',raw:literal.replace('"x":2','"x":{"k":0}'),code:'NONFINITE',reason:'x must be finite.'},
    {id:'empty raw argument',raw:'',code:'INVALID_INPUT'},
    {id:'malformed',raw:'{',code:'INVALID_INPUT'},
    {id:'trailing data',raw:literal+' true',code:'INVALID_INPUT'},
    ...['NaN','Infinity','-Infinity'].map(token=>({id:token,raw:literal.replace('"x":2',`"x":${token}`),code:'INVALID_INPUT'})),
    ...['1e999','-1e999'].map(token=>({id:token,raw:literal.replace('"x":2',`"x":${token}`),code:'NONFINITE',reason:'x must be finite.'})),
  ] as Array<{id:string;raw:string;code:string;reason?:string}>)('$id: canonical CLI rejects literal input',example=>{
    const actuals=[false,true].map(stdin=>{
      const run=launch([stdin ? '-' : example.raw],stdin ? example.raw : undefined); processOK(run); return {run,record:JSON.parse(run.stdout) as Result};
    });
    for(const {run,record} of actuals) { processOK(run); unavailable(record,example.code,example.reason); }
  });
});
