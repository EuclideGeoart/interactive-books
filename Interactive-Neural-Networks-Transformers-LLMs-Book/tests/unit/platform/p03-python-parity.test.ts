import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport,clone } from '../p13/float_support';
import { contract as recordContract } from '../p03/support';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV16, deriveIV16 } from '../../../src/parts/p03/model/iv16';
import { DEFAULT_IV17, deriveIV17 } from '../../../src/parts/p03/model/iv17';
import { DEFAULT_IV18, deriveIV18 } from '../../../src/parts/p03/model/iv18';

import f16 from '../../../fixtures/p03/iv16.json';
import f17 from '../../../fixtures/p03/iv17.json';
import f18 from '../../../fixtures/p03/iv18.json';
type Defined = Extract<NumericalResult, {status:'defined'}>;
// Canonicalize only int32 VALUE zeros in this view; full roots and floats stay intact.
function numericRecord(result: Defined) {
  return ({ outputs: result.outputs,
    steps: result.steps.map(s => ({id:s.id, inputs:s.inputs, outputs:s.outputs, state:s.state})),
    tensors: result.tensors.map(t => ({id:t.id, shape:t.shape, axes:t.axes, dtype:t.dtype, values:t.dtype==='int32'?t.values.map(v=>v===0?0:v):t.values, precision:t.precision})),
  });
}
// Predetermined budget for short <=3-step conditioned binary64 examples only.
// Gather/integers/shapes/zeros are exact; nonzero tiny values use relative error.
// Parity supports, and cannot replace, independent mathematical authorities.
function exactField(path:string,record?:Defined){
  if(/\.outputs\.(a0|a1|b0|b1|product0|product1|dot|difference0|difference1)$/.test(path))return true;
  const step=path.match(/\.steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
  if(step&&record){
    const id=record.steps[Number(step[1])].id;
    if(id==='coordinates'||id==='dot'||id==='distance'&&step[2]==='inputs'||/^initial_position_/.test(id)&&step[2]==='inputs')return true;
    if(id==='distance'&&step[2]==='outputs'&&step[3]!=='distance')return true;
  }
  const t=path.match(/\.tensors\.(\d+)\.values\.(\d+)$/);
  if(!t||!record)return false;
  const id=record.tensors[Number(t[1])].id,index=Number(t[2]);
  return ['A','B','E','initialE','initialU','targets','initial_X'].includes(id)
    ||id==='EHistory'&&index<6||id==='UHistory'&&index<2||id==='bHistory'&&index===0;
}
function compare(actual:any, expected:any, exact:boolean, path:string,record?:Defined) {
  if (typeof expected === 'number') {
    expect(typeof actual,path).toBe('number'); expect(Number.isFinite(actual),path).toBe(true);
    if (/\.(B|T|D|lookupCount|steps|updatedRows|t|ID|row|feature|cosineAvailable|y)$/.test(path)) {expect(actual===expected,path).toBe(true);return;}
    const target=path.match(/\.tensors\.(\d+)\.values\./);
    if(target&&record&&record.tensors[Number(target[1])].id==='targets'){expect(actual===expected,path).toBe(true);return;}
    if(exactField(path,record)){expect(Object.is(actual,expected),path).toBe(true);return;}
    if (exact || expected === 0 || Object.is(actual,expected) || path.includes('.shape.') || path.endsWith('.precision')) {
      expect(Object.is(actual,expected),path).toBe(true); return;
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
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) compare(actual[key],expected[key],exact,`${path}.${key}`,record);
}
const entries = [
  {id:'16', initial:DEFAULT_IV16, derive:deriveIV16,badPatches:f16.badPatches, exact:true, patches:[
    {}, {i00:-0}, {B:2}, {T:1}, {B:2,T:2}, {i00:2,i01:2,i02:2,i10:2,i11:2,i12:2}, {e20:-2,e21:0.5},
  ]},
  {id:'17', initial:DEFAULT_IV17, derive:deriveIV17,badPatches:f17.badPatches, exact:false, patches:[
    {}, {a0:0,a1:0}, {b0:0,b1:0}, {a0:1,a1:0,b0:-1,b1:0},
    {a0:0,a1:1,b0:1,b1:0}, {b0:2,b1:2}, {a0:-0.5,a1:0.25,b0:0.75,b1:-1},
    {a0:1e-160,a1:0,b0:1e-160,b1:0}, {a0:Number.MIN_VALUE,a1:0,b0:Number.MIN_VALUE,b1:0},
    {a0:Number.MIN_VALUE,a1:Number.MIN_VALUE,b0:Number.MIN_VALUE,b1:Number.MIN_VALUE},
  ]},
  {id:'18', initial:DEFAULT_IV18, derive:deriveIV18,badPatches:f18.badPatches, exact:false, patches:[
    {}, {i0:-0,y0:-0}, {steps:3}, {eta:0,steps:3}, {T:2,i0:2,i1:2,y0:1,y1:0},
    {i0:2,i1:2,i2:2,y0:1,y1:1,y2:1}, {u0:0,u1:0,b:0},
    {e20:4,e21:4,u0:4,u1:4,b:4,y0:0,y2:0,eta:0},
    {e20:-4,e21:-4,u0:4,u1:4,b:-4,y0:1,y2:1,eta:0},
  ]},
];
describe('Part III complete Python/TS numerical records — execution deferred', () => {
  for (const entry of entries) for (const [index,patch] of entry.patches.entries()) it(`IV-${entry.id} case ${index}`, () => {
    const state = {...entry.initial,...patch} as Record<string,number>;
    const ts = entry.derive(state);
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E',`code/python/p03/iv${entry.id}.py`,transport(state)], {encoding:'utf8'});
    expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
    const python = JSON.parse(run.stdout);
    expect(ts.status).toBe('defined'); expect(python.status).toBe('defined');
    if (ts.status !== 'defined') throw new Error(ts.reason);
    metadata(ts,python);
    compare(numericRecord(python),numericRecord(ts),entry.exact,`IV-${entry.id}.${index}`,ts);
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
    const saved=Object.assign({},...record.steps.map(s=>s.outputs)) as Record<string,number>;
    for(const [key,value]of Object.entries(saved))expect(Object.is(record.outputs[key],value),key).toBe(true);
  }
  expect(Object.keys(python.outputs)).toEqual(Object.keys(ts.outputs));
  expect(python.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]))
    .toEqual(ts.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]));
  expect(python.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]))
    .toEqual(ts.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]));
  // Explanation/base provenance differ; IV17 norms/zero-cosine equations use shorter Python copy.
  expect(python.steps.map(s=>s.label)).toEqual(ts.steps.map(s=>s.label));
  expect(python.steps.filter(s=>s.id!=='norms'&&(s.id!=='cosine'||s.outputs.cosineAvailable!==0)).map(s=>s.equation))
    .toEqual(ts.steps.filter(s=>s.id!=='norms'&&(s.id!=='cosine'||s.outputs.cosineAvailable!==0)).map(s=>s.equation));
  const sharedProvenance=/^(initialE|finalE|finalU|EHistory|UHistory|bHistory|(?:initial|step\d+)_(X|logits|probabilities)|step\d+_(dE|dZ))$/;
  expect(python.tensors.filter(t=>sharedProvenance.test(t.id)).map(t=>t.provenance))
    .toEqual(ts.tensors.filter(t=>sharedProvenance.test(t.id)).map(t=>t.provenance));
  for(let i=0;i<ts.tensors.length;i++)if(ts.tensors[i].dtype==='int32')
    expect(python.tensors[i].values.every((v,j)=>v===ts.tensors[i].values[j])).toBe(true);
}

function fault(record:any,code:string){
  expect(Object.keys(record)).toEqual(['status','code','reason']);
  expect(record.status).toBe('unavailable');expect(record.code).toBe(code);
  expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
}

const zeroKeys:Record<string,string>={ '16':'e20','17':'a0','18':'e20' };
for(const entry of entries)for(const zero of [0,-0])it(`IV-${entry.id} floating zero ${Object.is(zero,-0)?'-':'+'} — source only`,()=>{
  const state={...entry.initial,...(entry.id==='17'?{a1:1,b0:1,b1:0}:{}),[zeroKeys[entry.id]]:zero} as Record<string,number>;
  const key=zeroKeys[entry.id], integerZero=transport(state).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`);
  for(const raw of Object.is(zero,-0) ? [transport(state),integerZero] : [transport(state)]) for(const stdin of [false,true]) {
    expect(Object.is(JSON.parse(raw)[key],zero),'JS raw zero before transport').toBe(true);
    const ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p03/iv${entry.id}.py`,stdin ? '-' : raw],{input:stdin ? raw : undefined,encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);
    expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    metadata(ts,python);
    for(const record of [ts,python] as Defined[]){
        if(entry.id==='17')expect(Object.is(record.outputs.product0,zero),'signed component product').toBe(true);
        else {
          expect(Object.is(record.tensors.find(t=>t.id===(entry.id==='16'?'E':'initialE'))!.values[4],zero),'embedding WORD').toBe(true);
          expect(Object.is(record.tensors.find(t=>t.id===(entry.id==='16'?'X':'initial_X'))!.values[0],zero),'gathered WORD').toBe(true);
        }
    }
    compare(numericRecord(python),numericRecord(ts),entry.exact,`IV-${entry.id}.zero`,ts);
  }
});

for(const entry of entries)for(const [index,patch]of entry.badPatches.entries())it(`IV-${entry.id} finite bad fixture ${index} — source only`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p03/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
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
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p03/iv${entry.id}.py`,...args],{input,encoding:'utf8'});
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
  expect(()=>compare(1-Number.EPSILON,1,false,'probe.outputs.T')).toThrow();
});
