import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport,clone } from '../p13/float_support';
import { contract as recordContract } from '../p04/support';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV19, deriveIV19 } from '../../../src/parts/p04/model/iv19';
import { DEFAULT_IV20, deriveIV20 } from '../../../src/parts/p04/model/iv20';
import { DEFAULT_IV21, deriveIV21 } from '../../../src/parts/p04/model/iv21';

import f19 from '../../../fixtures/p04/iv19.json';
import f20 from '../../../fixtures/p04/iv20.json';
import f21 from '../../../fixtures/p04/iv21.json';
type Defined = Extract<NumericalResult,{status:'defined'}>;
// Canonicalize only int32 VALUE zeros in this view; full roots and floats stay intact.
function numericRecord(r:Defined) {
  return ({outputs:r.outputs,
    steps:r.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:r.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.dtype==='int32'?t.values.map(v=>v===0?0:v):t.values,precision:t.precision})),
  });
}
// Linear dyadic contractions compare exactly. Tanh uses a fixed 256eps budget
// for these small <=16-step records only, before any execution. Metadata/zeros
// stay exact; tiny nonzero tails use relative-only error and cannot flush to0.
// This is language parity, separate from independent polynomial/Decimal truth.
function exactField(path:string,record?:Defined){
  if(/\.outputs\.(alpha|f)$/.test(path))return true;
  const step=path.match(/\.steps\.(\d+)\.(inputs|outputs)\./);
  if(step&&record){
    const id=record.steps[Number(step[1])].id;
    if(['sequence','initial_sequence','initial'].includes(id))return true;
  }
  const t=path.match(/\.tensors\.(\d+)\.values\.(\d+)$/);
  if(!t||!record)return false;
  const id=record.tensors[Number(t[1])].id;
  return /^(initial_|updated_)?(X|orderedValues|sourceValues)$/.test(id)||id==='parameters'
    ||['plainStates','gateStates'].includes(id)&&t[2]==='0';
}
function compare(actual:any, expected:any, exact:boolean, path:string,record?:Defined) {
  if (typeof expected === 'number') {
    expect(typeof actual,path).toBe('number'); expect(Number.isFinite(actual),path).toBe(true);
    if (/(?:\.|_)(T|activation|order|horizon|usedHorizon|cut|fullBPTT|t|sourceId|source[012])$/.test(path)) {expect(actual===expected,path).toBe(true);return;}
    if(exactField(path,record)){expect(Object.is(actual,expected),path).toBe(true);return;}
    if (exact || expected === 0 || Object.is(actual,expected) || path.includes('.shape.') || path.endsWith('.precision')) {expect(Object.is(actual,expected),path).toBe(true);return;}
    const scale = Math.max(Math.abs(actual),Math.abs(expected));
    if (scale < 1e-12) {expect(actual!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(256*Number.EPSILON*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(256*Number.EPSILON*Math.max(1,scale));
    return;
  }
  if (expected===null || typeof expected!=='object') {expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) compare(actual[key],expected[key],exact,`${path}.${key}`,record);
}
const entries = [
  {id:'19',initial:DEFAULT_IV19,derive:deriveIV19,badPatches:f19.badPatches,patches:[{},{order:2},{T:1},{T:2,order:5},{wh:0},{h0:0.5},{activation:1},{wx:-2,wh:2,b:2,h0:2,x0:4,x1:-4,x2:4}]},
  {id:'20',initial:DEFAULT_IV20,derive:deriveIV20,badPatches:f20.badPatches,patches:[{},{horizon:1},{horizon:2},{T:1,horizon:3},{eta:0},{activation:1},{activation:1,horizon:1},{order:5},{wx:0,wh:0}]},
  {id:'21',initial:DEFAULT_IV21,derive:deriveIV21,badPatches:f21.badPatches,patches:[{},{T:3},{f:0},{f:1},{alpha:2,T:16},{alpha:-0.5,f:0.25},{alpha:0},{alpha:-3,T:3},{activation:1},{activation:1,alpha:4,h0:10,T:2},{activation:1,alpha:4,h0:10,T:2,f:0}]},
];
describe('Part IV complete canonical Python/TS numeric records — execution deferred', () => {
  for (const entry of entries) for (const [index,patch] of entry.patches.entries()) it(`IV-${entry.id} case ${index}`, () => {
    const state = {...entry.initial,...patch} as Record<string,number>;
    const ts = entry.derive(state);
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',`code/python/p04/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
    const python = JSON.parse(run.stdout);
    expect(ts.status).toBe('defined'); expect(python.status).toBe('defined');
    if (ts.status !== 'defined') throw new Error(ts.reason);
    metadata(ts,python);
    compare(numericRecord(python),numericRecord(ts),state.activation===0,`IV-${entry.id}.${index}`,ts);
  });
});

// Public schemas/order are exact; descriptive copy differs only where noted below.
function metadata(ts:Defined,python:Defined){
  for(const record of [ts,python]){
    expect(record.status).toBe('defined');
    recordContract(record);
    expect(Array.isArray(record.steps)).toBe(true);expect(Array.isArray(record.tensors)).toBe(true);
    expect(record.outputs!==null&&typeof record.outputs==='object'&&!Array.isArray(record.outputs)).toBe(true);
    expect(Object.keys(record)).toEqual(['status','outputs','steps','tensors']);
    for(const step of record.steps){
      expect(Object.keys(step)).toEqual(['id','label','equation','explanation','inputs','outputs',...(Object.hasOwn(step,'state')?['state']:[])]);
      for(const fields of [step.inputs,step.outputs,...(Object.hasOwn(step,'state')?[step.state]:[])]){
        expect(fields!==null&&typeof fields==='object'&&!Array.isArray(fields)).toBe(true);
        expect(Object.values(fields!).every(v=>typeof v==='number'&&Number.isFinite(v))).toBe(true);
      }
      for(const text of [step.id,step.label,step.equation,step.explanation]){expect(typeof text).toBe('string');expect(text.trim().length).toBeGreaterThan(0);}
    }
    for(const t of record.tensors){
      expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);
      for(const items of [t.shape,t.axes,t.values])expect(Array.isArray(items)).toBe(true);
      expect(typeof t.id).toBe('string');expect(t.id.trim().length).toBeGreaterThan(0);
      expect(typeof t.provenance).toBe('string');expect(t.provenance.trim().length).toBeGreaterThan(0);
    }
    for(const step of record.steps)for(const [key,value]of Object.entries(step.outputs))
      expect(Object.is(record.outputs[`${step.id}_${key}`],value),`${step.id}_${key}`).toBe(true);
  }
  expect(Object.keys(python.outputs)).toEqual(Object.keys(ts.outputs));
  expect(python.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]))
    .toEqual(ts.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]));
  expect(python.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]))
    .toEqual(ts.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]));
  // Recurrent descriptions share the declared literals in both languages.
  expect(python.steps.map(s=>[s.label,s.equation,s.explanation])).toEqual(ts.steps.map(s=>[s.label,s.equation,s.explanation]));
  expect(python.tensors.map(t=>t.provenance)).toEqual(ts.tensors.map(t=>t.provenance));
  for(let i=0;i<ts.tensors.length;i++)if(ts.tensors[i].dtype==='int32')
    expect(python.tensors[i].values.every((v,j)=>v===ts.tensors[i].values[j])).toBe(true);
}

function fault(record:any,code:string){
  expect(Object.keys(record)).toEqual(['status','code','reason']);
  expect(record.status).toBe('unavailable');expect(record.code).toBe(code);
  expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
}

const zeroKeys:Record<string,string>={ '19':'x0','20':'x0','21':'h0' };
for(const entry of entries)for(const zero of [0,-0])it(`IV-${entry.id} floating zero ${Object.is(zero,-0)?'-':'+'} — source only`,()=>{
  const state={...entry.initial,[zeroKeys[entry.id]]:zero} as Record<string,number>;
  const key=zeroKeys[entry.id], integerZero=transport(state).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`);
  for(const raw of Object.is(zero,-0) ? [transport(state),integerZero] : [transport(state)]) for(const stdin of [false,true]) {
    expect(Object.is(JSON.parse(raw)[key],zero),'JS raw zero before transport').toBe(true);
    const ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p04/iv${entry.id}.py`,stdin ? '-' : raw],{input:stdin ? raw : undefined,encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);
    expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    metadata(ts,python);
    for(const record of [ts,python] as Defined[]){
        const step=record.steps.find(s=>s.id===(entry.id==='19'?'forward_1':entry.id==='20'?'initial_forward_1':'plain_1'))!;
        expect(Object.is(step.outputs[entry.id==='21'?'product':'inputProduct'],zero),'first recurrent product').toBe(true);
    }
    compare(numericRecord(python),numericRecord(ts),state.activation===0,`IV-${entry.id}.zero`,ts);
  }
});

for(const entry of entries)for(const [index,patch]of entry.badPatches.entries())it(`IV-${entry.id} finite bad fixture ${index} — source only`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p04/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('unavailable');
  if(ts.status!=='unavailable')throw new Error('Bad fixture produced a defined root.');
  fault(ts,'INVALID_INPUT');fault(python,'INVALID_INPUT');
  expect(python.reason).toBe(ts.reason);
});

// Literal parser assertions deliberately expose permissive early CLI decoders.
for(const entry of entries)it(`IV-${entry.id} canonical CLI boundaries — source only`,()=>{
  const wire=transport(entry.initial),key=Object.keys(entry.initial)[0];
  const initial=entry.initial as Record<string,number>;
  const missing=clone(initial);delete missing[key];
  const field=new RegExp(`"${key}":[^,}]+`);
  const launch=(args:string[],input?:string)=>{
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p04/iv${entry.id}.py`,...args],{input,encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    return {run,record:JSON.parse(run.stdout)};
  };
  const valid=[[],[wire],['-']].map(args=>launch(args,args[0]==='-'?wire:undefined));
  for(const {record}of valid)expect(record.status).toBe('defined');
  metadata(valid[0].record,valid[1].record);metadata(valid[1].record,valid[2].record);
  expect(transport(valid[0].record)).toBe(transport(valid[1].record));
  expect(transport(valid[1].record)).toBe(transport(valid[2].record));
  const literals=[
    'null','[]','true','', '{',wire+' trailing',`{${JSON.stringify(key)}:${transport(initial[key])},${wire.slice(1)}`,
    wire.replace(field,`"${key}":{"k":0,"k":0}`),
    wire.replace(field,`"${key}":{"k":0,"\\u006b":0}`),
    ...['NaN','Infinity','-Infinity'].map(token=>wire.replace(field,`"${key}":${token}`)),
  ];
  const invalid=[
    ...literals.map(raw=>({raw,code:'INVALID_INPUT',reason:undefined as string|undefined})),
    {raw:transport(missing),code:'INVALID_INPUT',reason:undefined},
    {raw:transport({...initial,extra:0}),code:'INVALID_INPUT',reason:undefined},
    // No duplicate: the numeric-field type guard must own this control fault.
    {raw:wire.replace(field,`"${key}":{"k":0}`),code:'NONFINITE',reason:`${key} must be finite.`},
    ...['1e999','-1e999'].map(token=>({raw:wire.replace(field,`"${key}":${token}`),code:'NONFINITE',reason:`${key} must be finite.`})),
  ];
  for(const stdin of [false,true]) {
    const actuals=invalid.map(example=>({...example,...launch([stdin ? '-' : example.raw],stdin ? example.raw : undefined)}));
    for(const {record,code,reason}of actuals) {
      fault(record,code); if(reason!==undefined)expect(record.reason).toBe(reason);
    }
  }
},60_000);

it('local comparison guards reject lost WORD signs and discrete drift — source only',()=>{
  expect(()=>compare(-0,0,false,'probe.outputs.float')).toThrow();
  expect(()=>compare(1-Number.EPSILON,1,false,'probe.outputs.fullBPTT')).toThrow();
});
