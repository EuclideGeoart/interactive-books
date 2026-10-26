import { describe,it,expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport,clone } from '../p13/float_support';
import { recordContract } from '../p01/support';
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

type Defined = Extract<NumericalResult,{status:'defined'}>;

// V5 supports the independent V1/V2 authority; it does not replace it.
// Dyadic affine fixtures compare floating WORDs, including the sign of zero.
// Nonlinear fixture paths have at most a few dozen well-conditioned scalar ops:
// 64 binary64 epsilons is a conservative abs/relative envelope here. Tiny nonzero
// exponential/BCE tails instead require relative agreement, so zeroing is caught.
function exactField(path:string,record?:Defined){
  const t=path.match(/\.tensors\.(\d+)\.values\.(\d+)$/);
  if(t&&record&&['scores','targets'].includes(record.tensors[Number(t[1])].id))return true;
  const step=path.match(/\.steps\.(\d+)\.(inputs|outputs|state)\.(.+)$/);
  if(!step)return false;
  if(step[2]==='state')return true;
  return step[2]==='inputs'?/^(z|target|prediction|logit|max|targetLogit|reduction)$/.test(step[3])
    :/^(positive|targetProduct|linear|negativeMagnitude|shifted|relu|reluSlope)$/.test(step[3]);
}
function compare(actual:any,expected:any,nonlinear:boolean,path:string,record?:Defined){
  if(typeof expected==='number'){
    expect(typeof actual,path).toBe('number');expect(Number.isFinite(actual),path).toBe(true);
    if(/\.(mode|reduction|class[01]|reluSlope|outputRows|outputColumns|featureCount)$/.test(path)){expect(actual===expected,path).toBe(true);return;}
    const target=path.match(/\.tensors\.(\d+)\.values\./);
    if(record&&record.outputs.mode!==0&&(target&&record.tensors[Number(target[1])].id==='targets'||/\.inputs\.target$/.test(path))){expect(actual===expected,path).toBe(true);return;}
    if(exactField(path,record)){expect(Object.is(actual,expected),path).toBe(true);return;}
    if(!nonlinear || expected===0 || /\.(shape|axes)\.|\.precision$/.test(path) || /\.(relu|z)$/.test(path) || Object.is(actual,expected)){expect(Object.is(actual,expected),path).toBe(true);return;}
    const scale=Math.max(Math.abs(actual),Math.abs(expected));
    if(scale<1e-12){expect(actual!==0 && expected!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(64*Number.EPSILON*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(64*Number.EPSILON*Math.max(1,scale));
    return;
  }
  if(expected===null || typeof expected!=='object'){expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for(const key of Object.keys(expected))compare(actual[key],expected[key],nonlinear,`${path}.${key}`,record);
}
function numbers(result:Extract<NumericalResult,{status:'defined'}>){
  return {
    outputs:result.outputs,
    steps:result.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:result.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  };
}
const entries=[
  {id:'01',derive:deriveIV01,initial:DEFAULT_IV01,badPatches:f01.badPatches,cases:f01.cases},
  {id:'02',derive:deriveIV02,initial:DEFAULT_IV02,badPatches:f02.badPatches,cases:f02.cases},
  {id:'03',derive:deriveIV03,initial:DEFAULT_IV03,badPatches:f03.badPatches,cases:f03.cases},
  {id:'04',derive:deriveIV04,initial:DEFAULT_IV04,badPatches:f04.badPatches,cases:f04.cases},
  {id:'05',derive:deriveIV05,initial:DEFAULT_IV05,badPatches:f05.badPatches,cases:f05.cases},
];
describe('Part I canonical NumPy / TS numeric-record parity — not executed',()=>{
  for(const entry of entries)for(const example of entry.cases){
    it(`IV-${entry.id} ${example.id}`,()=>{
      const state={...entry.initial,...example.patch} as Record<string,number>;
      const ts=entry.derive(state);
      const run=spawnSync(process.env.BOOK_PYTHON || 'python3',[`code/python/p01/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
      expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
      const python=JSON.parse(run.stdout);
      expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
      if(ts.status!=='defined')throw new Error(ts.reason);
      metadata(ts,python);
      compare(numbers(python),numbers(ts),entry.id==='03'||entry.id==='05',`IV-${entry.id}.${example.id}`,ts);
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
    expect(Object.keys(record)).toEqual(['status','tensors','steps','outputs']);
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
  }
  expect(Object.keys(python.outputs)).toEqual(Object.keys(ts.outputs));
  expect(python.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]))
    .toEqual(ts.steps.map(s=>[s.id,Object.keys(s),Object.keys(s.inputs),Object.keys(s.outputs),s.state===undefined?null:Object.keys(s.state)]));
  expect(python.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]))
    .toEqual(ts.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision]));
  // Labels/equations share literals; explanations and authored base provenance differ.
  expect(python.steps.map(s=>[s.label,s.equation])).toEqual(ts.steps.map(s=>[s.label,s.equation]));
  expect(python.tensors.filter(t=>t.id.includes('.')).map(t=>t.provenance)).toEqual(ts.tensors.filter(t=>t.id.includes('.')).map(t=>t.provenance));
}

function fault(record:any,code:string){
  expect(Object.keys(record)).toEqual(['status','code','reason']);
  expect(record.status).toBe('unavailable');expect(record.code).toBe(code);
  expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
}

const zeroKeys:Record<string,string>={ '01':'x','02':'x00','03':'z','04':'x00','05':'p0' };
for(const entry of entries)for(const zero of [0,-0])it(`IV-${entry.id} floating zero ${Object.is(zero,-0)?'-':'+'} — source only`,()=>{
  const state={...entry.initial,[zeroKeys[entry.id]]:zero} as Record<string,number>;
  const key=zeroKeys[entry.id], integerZero=transport(state).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`);
  for(const raw of Object.is(zero,-0) ? [transport(state),integerZero] : [transport(state)]) for(const stdin of [false,true]) {
    expect(Object.is(JSON.parse(raw)[key],zero),'JS raw zero before transport').toBe(true);
    const ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p01/iv${entry.id}.py`,stdin ? '-' : raw],{input:stdin ? raw : undefined,encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);
    expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error(ts.reason);
    metadata(ts,python);
    for(const record of [ts,python] as Defined[]){
        const step=record.steps.find(s=>s.id===({'01':'forward','02':'dot-0-0-0','03':'tanh','04':'hidden-dot-0-0-0','05':'squared-0'} as Record<string,string>)[entry.id])!;
        const field=({'01':'product','02':'product','03':'tanh','04':'product','05':'error'} as Record<string,string>)[entry.id];
        expect(Object.is(step.outputs[field],zero),`IV-${entry.id} arithmetic zero`).toBe(true);
    }
    compare(numbers(python),numbers(ts),entry.id==='03'||entry.id==='05',`IV-${entry.id}.zero`,ts);
  }
});

for(const entry of entries)for(const [index,patch]of entry.badPatches.entries())it(`IV-${entry.id} finite bad fixture ${index} — source only`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p01/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('unavailable');
  if(ts.status!=='unavailable')throw new Error('Bad fixture produced a defined root.');
  const code=entry.id==='02'&&index<2?'SHAPE_MISMATCH':'INVALID_INPUT';
  fault(ts,code);fault(python,code);
  // Choice/shape narration differs between languages; require a declared nonempty reason.
});

// Literal parser assertions deliberately expose permissive early CLI decoders.
for(const entry of entries)it(`IV-${entry.id} canonical CLI boundaries — source only`,()=>{
  const wire=transport(entry.initial),key=Object.keys(entry.initial)[0];
  const initial=entry.initial as Record<string,number>;
  const missing=clone(initial);delete missing[key];
  const field=new RegExp(`"${key}":[^,}]+`);
  const launch=(args:string[],input?:string)=>{
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p01/iv${entry.id}.py`,...args],{input,encoding:'utf8'});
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

it('local comparison guards reject lost WORD signs and discrete drift — source only',()=>{
  expect(()=>compare(-0,0,true,'probe.outputs.float')).toThrow();
  expect(()=>compare(1-Number.EPSILON,1,true,'probe.outputs.mode')).toThrow();
});
