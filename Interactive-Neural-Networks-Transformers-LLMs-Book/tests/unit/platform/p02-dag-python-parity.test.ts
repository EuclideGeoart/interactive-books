import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport,clone } from '../p13/float_support';
import { recordContract } from '../p01/support';
import { DEFAULT_IV06,deriveIV06 } from '../../../src/parts/p02/model/iv06';
import { DEFAULT_IV07,deriveIV07 } from '../../../src/parts/p02/model/iv07';
import f06 from '../../../fixtures/p02/iv06.json';
import f07 from '../../../fixtures/p02/iv07.json';
import type { NumericalResult } from '../../../src/platform/numerics';

type Defined = Extract<NumericalResult,{status:'defined'}>;

// Every fixture here is dyadic and uses the declared scalar operation order.
// Exact numeric parity supports the separate expanded-polynomial Fraction oracle.
// Keep actual float words; absent step state remains absent in the public root.
function numericRecord(result:Extract<NumericalResult,{status:'defined'}>){
  return ({
    outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  });
}
const entries=[
  {id:'06',derive:deriveIV06,initial:DEFAULT_IV06,badPatches:f06.badPatches,cases:f06.cases},
  {id:'07',derive:deriveIV07,initial:DEFAULT_IV07,badPatches:f07.badPatches,cases:f07.cases},
];
describe('IV-06–IV-07 canonical NumPy/TS numeric-record parity — execution deferred',()=>{
  for(const entry of entries)for(const example of entry.cases){
    it(`IV-${entry.id}: ${example.id}`,()=>{
      const state={...entry.initial,...example.patch};
      const ts=entry.derive(state);
      const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p02/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
      expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
      const python=JSON.parse(run.stdout);
      expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
      if(ts.status!=='defined')throw new Error(ts.reason);
      metadata(ts,python);
      expect(numericRecord(python)).toEqual(numericRecord(ts));
    });
  }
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
    for(const step of record.steps)for(const [key,value]of Object.entries(step.outputs)){
      const t=record.tensors.find(t=>t.id===`${step.id}.${key}`)!;
      expect(t).toBeDefined();expect(Object.is(t.values[0],value),t.id).toBe(true);
    }
    for(const [key,value]of Object.entries(record.outputs))expect(Object.is(record.tensors.find(t=>t.id===key)!.values[0],value),key).toBe(true);
  }
  expect(Object.keys(python.outputs)).toEqual(Object.keys(ts.outputs));
  expect(python.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]))
    .toEqual(ts.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]));
  expect(python.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]))
    .toEqual(ts.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]));
  expect(python.steps.map(s=>[s.label,s.equation,s.explanation])).toEqual(ts.steps.map(s=>[s.label,s.equation,s.explanation]));
  expect(python.tensors.map(t=>t.provenance)).toEqual(ts.tensors.map(t=>t.provenance));
}

function fault(record:any,code:string){
  expect(Object.keys(record)).toEqual(['status','code','reason']);
  expect(record.status).toBe('unavailable');expect(record.code).toBe(code);
  expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
}

const zeroKeys:Record<string,string>={ '06':'x','07':'x' };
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
        expect(Object.is(record.outputs.q,zero),'shared product q').toBe(true);
    }
    expect(numericRecord(python)).toEqual(numericRecord(ts));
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
  expect(python.reason).toBe(ts.reason);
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

it('DAG direct API keeps ignored-extra compatibility — source only',()=>{
  for(const entry of entries) {
    const ordinary=entry.derive(entry.initial);
    const extras=entry.derive({...entry.initial,update:1,eta:NaN,unused:Infinity});
    expect(ordinary.status).toBe('defined'); expect(extras).toEqual(ordinary);
  }
});
