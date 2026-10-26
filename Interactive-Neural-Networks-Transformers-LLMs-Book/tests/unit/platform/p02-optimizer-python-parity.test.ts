import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport,clone } from '../p13/float_support';
import { recordContract } from '../p01/support';
import { DEFAULT_IV11,deriveIV11 } from '../../../src/parts/p02/model/iv11';
import { DEFAULT_IV12,deriveIV12 } from '../../../src/parts/p02/model/iv12';
import { DEFAULT_IV13,deriveIV13 } from '../../../src/parts/p02/model/iv13';
import f11 from '../../../fixtures/p02/iv11.json';
import f12 from '../../../fixtures/p02/iv12.json';
import f13 from '../../../fixtures/p02/iv13.json';
import type { NumericalResult } from '../../../src/platform/numerics';

type Defined = Extract<NumericalResult,{status:'defined'}>;

function numericRecord(result:Extract<NumericalResult,{status:'defined'}>){
  return ({outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  });
}
// IV11 has identical decimal-parsed h and fixed-order arithmetic: compare exactly,
// including tiny-step status/residuals; an ill-conditioned diagnostic cannot use
// a generic output tolerance. IV12 and these momentum cases are small dyadics.
// Adam cases here have <=2 updates, beta in {0,1/2}, denominator >=1/8 and no
// near-zero cancellation: 64 eps abs/relative covers the short sqrt/divide path.
// Integer metadata/counters stay VALUE-exact; float zeros stay WORD-exact.
// Tiny Adam updates use the same 64eps budget relatively (fixture below).
function exactField(path:string,record?:Defined){
  if(/\.outputs\.(w|eta|method|beta|beta1|beta2|epsilon|steps|theta|y|mode|batchSize|order)$/.test(path))return true;
  const step=path.match(/\.steps\.(\d+)\.inputs\.(.+)$/);
  if(step&&(step[1]==='0'||/^(eta|beta|beta1|beta2|epsilon)$/.test(step[2])))return true;
  const t=path.match(/\.tensors\.(\d+)\.values\.(\d+)$/);
  return !!t&&!!record&&record.tensors[Number(t[1])].id==='path'&&Number(t[2])<3;
}
function compare(actual:any,expected:any,adam:boolean,path:string,record?:Defined){
  if(typeof expected==='number'){
    expect(typeof actual,path).toBe('number');expect(Number.isFinite(actual),path).toBe(true);
    if(/\.(method|steps|update|t|oldT|batchSize|order|mode|stepResolved|activationBoundary|comparisonValid|selected|selectedComparisonValid)$/.test(path)){expect(actual===expected,path).toBe(true);return;}
    if(exactField(path,record)){expect(Object.is(actual,expected),path).toBe(true);return;}
    if(!adam || expected===0 || Object.is(actual,expected) || Number.isInteger(expected)){expect(Object.is(actual,expected),path).toBe(true);return;}
    const scale=Math.max(Math.abs(actual),Math.abs(expected));
    if(scale<1e-12){expect(actual!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(64*Number.EPSILON*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(64*Number.EPSILON*Math.max(1,scale));
    return;
  }
  if(expected===null || typeof expected!=='object'){expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for(const key of Object.keys(expected))compare(actual[key],expected[key],adam,`${path}.${key}`,record);
}
const entries=[
  {id:'11',derive:deriveIV11,initial:DEFAULT_IV11,badPatches:f11.badPatches,cases:f11.cases},
  {id:'12',derive:deriveIV12,initial:DEFAULT_IV12,badPatches:f12.badPatches,cases:f12.cases},
  {id:'13',derive:deriveIV13,initial:DEFAULT_IV13,badPatches:f13.badPatches,cases:[...f13.cases,{id:'adam-second-irrational',patch:{method:1}}]},
];
describe('IV11–13 canonical NumPy/TS numeric records — execution deferred',()=>{
  for(const entry of entries)for(const example of entry.cases)it(`IV-${entry.id}: ${example.id}`,()=>{
    const state={...entry.initial,...example.patch} as Record<string,number>;
    const ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p02/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);
    expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    metadata(ts,python);
    compare(numericRecord(python),numericRecord(ts),entry.id==='13' && state.method===1,`IV-${entry.id}.${example.id}`,ts);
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
    if(Object.hasOwn(record.outputs,'finalW')){
      const path=record.tensors.find(t=>t.id==='path')!;
      const memory=record.tensors.find(t=>t.id==='optimizerMemory');
      for(let i=0;i<record.steps.length;i++){
        const row=record.steps[i].outputs,w=i===0?row.currentW:row.nextW,loss=i===0?row.fullLoss:row.fullLossAfter;
        expect(path.values[3*i]===i).toBe(true);
        expect(Object.is(path.values[3*i+1],w)).toBe(true);expect(Object.is(path.values[3*i+2],loss)).toBe(true);
        if(i>0)expect(Object.is(record.steps[i].inputs.currentW,path.values[3*(i-1)+1])).toBe(true);
        if(memory)for(const [j,key]of ['t','velocity','m','v'].entries())expect(Object.is(memory.values[4*i+j],row[key]),key).toBe(true);
      }
      expect(Object.is(record.outputs.finalW,path.values[path.values.length-2])).toBe(true);
      expect(Object.is(record.outputs.finalLoss,path.values[path.values.length-1])).toBe(true);
    }
    const saved=Object.assign({},...record.steps.map(s=>s.outputs)) as Record<string,number>;
    for(const [key,value]of Object.entries(saved))expect(Object.is(record.outputs[key],value),key).toBe(true);
  }
  expect(Object.keys(python.outputs)).toEqual(Object.keys(ts.outputs));
  expect(python.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]))
    .toEqual(ts.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]));
  expect(python.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]))
    .toEqual(ts.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]));
  expect(python.steps[0].label).toBe(ts.steps[0].label);
  // IV11 sweep labels format h differently; equations/provenance/explanations are descriptive.
  if(ts.steps[0].id!=='baseline'){
    expect(python.steps.map(s=>s.label)).toEqual(ts.steps.map(s=>s.label));
    if(Object.hasOwn(ts.steps[0].inputs,'method'))expect(python.steps.slice(1).map(s=>s.equation)).toEqual(ts.steps.slice(1).map(s=>s.equation));
  }
}

function fault(record:any,code:string){
  expect(Object.keys(record)).toEqual(['status','code','reason']);
  expect(record.status).toBe('unavailable');expect(record.code).toBe(code);
  expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
}

const zeroKeys:Record<string,string>={ '11':'theta','12':'w','13':'w' };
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
        expect(Object.is(record.steps[0].inputs[entry.id==='11'?'theta':'w'],zero),'initial float operand').toBe(true);
        if(entry.id!=='12')expect(Object.is(record.steps[0].outputs[entry.id==='11'?'loss':'fullLoss'],0),'squared zero is positive').toBe(true);
    }
    compare(numericRecord(python),numericRecord(ts),entry.id==='13'&&state.method===1,`IV-${entry.id}.zero`,ts);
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
  // Python prints epsilon's lower bound as 1e-08; TS uses 1e-8.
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
  expect(()=>compare(1-Number.EPSILON,1,true,'probe.outputs.t')).toThrow();
});

it('one-step Adam tiny eta has a nonzero independently derived update — source only',()=>{
  // g=1, m=v=1/2, mHat=vHat=1, sqrt=1, denominator=9/8;
  // delta=RN(2^-60/(9/8))=RN(2^-57/9), far above subnormal underflow.
  const state={...DEFAULT_IV13,method:1,steps:1,eta:2**-60},ts=deriveIV13(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E','code/python/p02/iv13.py',transport(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error(ts.reason);
  metadata(ts,python);
  for(const record of [ts,python] as Defined[]){
    const update=record.steps[1].outputs;
    expect(update.denominator).toBe(9/8);
    expect(Object.is(update.delta,(2**-57)/9)).toBe(true);expect(update.delta).toBeGreaterThan(0);
    expect(Object.is(update.parameterChange,-update.delta)).toBe(true);
    expect(Object.is(update.nextW,1)).toBe(true);
  }
  compare(numericRecord(python),numericRecord(ts),true,'IV-13.tiny-eta',ts);
});
