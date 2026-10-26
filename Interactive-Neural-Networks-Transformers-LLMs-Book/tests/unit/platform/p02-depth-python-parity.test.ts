import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport,clone } from '../p13/float_support';
import { recordContract } from '../p01/support';
import { DEFAULT_IV14,deriveIV14 } from '../../../src/parts/p02/model/iv14';
import { DEFAULT_IV15,deriveIV15 } from '../../../src/parts/p02/model/iv15';
import f09 from '../../../fixtures/p02/iv09.json';
import f15 from '../../../fixtures/p02/iv15.json';
import type { NumericalResult } from '../../../src/platform/numerics';

type Defined = Extract<NumericalResult,{status:'defined'}>;

function numericRecord(result:Extract<NumericalResult,{status:'defined'}>){
  return ({outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  });
}
// IV14 reuses the exact dyadic IV09 operation order. IV15's short <=8-layer
// fixtures add sqrt/tanh: a fixed 128-epsilon envelope supports these conditioned
// cases only. Zeros, shape/precision metadata and tiny nonzero tails stay strict;
// no tolerance may turn the minimum positive binary64 gradient into zero.
function exactField(path:string,record?:Defined){
  if(/\.outputs\.(x|y|depth|alpha|probeIndex|probeDelta|activation|lambda|eta|epsilon)$/.test(path))return true;
  const step=path.match(/\.steps\.(\d+)\.(inputs|outputs)\./);
  if(step&&record&&record.steps[Number(step[1])].id==='initialize')return true;
  const t=path.match(/\.tensors\.(\d+)\.values\./);
  return !!t&&!!record&&record.tensors[Number(t[1])].id==='weights';
}
function compare(actual:any,expected:any,approx:boolean,path:string,record?:Defined){
  if(typeof expected==='number'){
    expect(typeof actual,path).toBe('number');expect(Number.isFinite(actual),path).toBe(true);
    if(/\.(depth|probeIndex|activation)$/.test(path)){expect(actual===expected,path).toBe(true);return;}
    if(exactField(path,record)){expect(Object.is(actual,expected),path).toBe(true);return;}
    if(!approx || Object.is(actual,expected) || expected===0 || path.includes('.shape.') || path.endsWith('.precision')){expect(Object.is(actual,expected),path).toBe(true);return;}
    const scale=Math.max(Math.abs(actual),Math.abs(expected));
    if(scale<1e-12){expect(actual!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(128*Number.EPSILON*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(128*Number.EPSILON*Math.max(1,scale));
    return;
  }
  if(expected===null || typeof expected!=='object'){expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for(const key of Object.keys(expected))compare(actual[key],expected[key],approx,`${path}.${key}`,record);
}
const entries=[
  {id:'14',derive:deriveIV14,initial:DEFAULT_IV14,badPatches:f09.badPatches,cases:f09.cases},
  {id:'15',derive:deriveIV15,initial:DEFAULT_IV15,badPatches:f15.badPatches,cases:[...f15.cases,...f15.nonlinearCases,
    {id:'minimum-positive-gradient',patch:{depth:1,alpha:0,x:Number.MIN_VALUE,y:-1,lambda:0,eta:1,epsilon:1e-8}},
  ]},
];
describe('IV14–15 canonical NumPy/TS numeric records — execution deferred',()=>{
  for(const entry of entries)for(const example of entry.cases)it(`IV-${entry.id}: ${example.id}`,()=>{
    const state={...entry.initial,...example.patch} as Record<string,number>;
    const ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p02/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);
    expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    metadata(ts,python);
    compare(numericRecord(python),numericRecord(ts),entry.id==='15',`IV-${entry.id}.${example.id}`,ts);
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
  if(!Object.hasOwn(ts.outputs,'depth'))expect(python.tensors.map(t=>t.provenance)).toEqual(ts.tensors.map(t=>t.provenance));
  // IV14/15 LayerTrace narration is language-specific; compare shared equation literals.
  expect(python.steps.filter(s=>!Object.hasOwn(ts.outputs,'depth')||!s.id.includes('forward_')&&!s.id.startsWith('penalty_update_')).map(s=>s.equation))
    .toEqual(ts.steps.filter(s=>!Object.hasOwn(ts.outputs,'depth')||!s.id.includes('forward_')&&!s.id.startsWith('penalty_update_')).map(s=>s.equation));
}

function fault(record:any,code:string){
  expect(Object.keys(record)).toEqual(['status','code','reason']);
  expect(record.status).toBe('unavailable');expect(record.code).toBe(code);
  expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
}

const zeroKeys:Record<string,string>={ '14':'x0','15':'x' };
for(const entry of entries)for(const zero of [0,-0])it(`IV-${entry.id} floating zero ${Object.is(zero,-0)?'-':'+'} — source only`,()=>{
  const state={...entry.initial,[zeroKeys[entry.id]]:zero} as Record<string,number>;
  const key=zeroKeys[entry.id], integerZero=transport(state).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`);
  for(const raw of Object.is(zero,-0) ? [transport(state),integerZero] : [transport(state)]) for(const stdin of [false,true]) {
    expect(Object.is(JSON.parse(raw)[key],zero),'JS raw zero before transport').toBe(true);
    const ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p02/iv${entry.id}.py`,stdin ? '-' : raw],{input:stdin ? raw : undefined,encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);
    expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    metadata(ts,python);
    for(const record of [ts,python] as Defined[]){
        expect(Object.is(entry.id==='14'?record.outputs.z0Product0:record.outputs.z0,zero),'first forward product').toBe(true);
    }
    compare(numericRecord(python),numericRecord(ts),entry.id==='15',`IV-${entry.id}.zero`,ts);
  }
});

for(const entry of entries)for(const [index,patch]of entry.badPatches.entries())it(`IV-${entry.id} finite bad fixture ${index} — source only`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p02/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('unavailable');
  if(ts.status!=='unavailable')throw new Error('Bad fixture produced a defined root.');
  fault(ts,'INVALID_INPUT');fault(python,'INVALID_INPUT');
  // Bound formatting and diagnostic narration can differ between languages.
});

// Literal parser assertions deliberately expose permissive early CLI decoders.
for(const entry of entries)it(`IV-${entry.id} canonical CLI boundaries — source only`,()=>{
  const wire=transport(entry.initial),key=Object.keys(entry.initial)[0];
  const initial=entry.initial as Record<string,number>;
  const missing=clone(initial);delete missing[key];
  const field=new RegExp(`"${key}":[^,}]+`);
  const launch=(args:string[],input?:string)=>{
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p02/iv${entry.id}.py`,...args],{input,encoding:'utf8'});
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
    {raw:transport(missing),code:'NONFINITE',reason:undefined},
    {raw:transport({...initial,extra:0}),code:'SHAPE_MISMATCH',reason:undefined},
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
  expect(()=>compare(-0,0,true,'probe.outputs.float')).toThrow();
  expect(()=>compare(1-Number.EPSILON,1,true,'probe.outputs.depth')).toThrow();
});
