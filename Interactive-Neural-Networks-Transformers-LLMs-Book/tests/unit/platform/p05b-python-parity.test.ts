import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import iv25Fixture from '../../../fixtures/p05/iv25.json';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';
import { DEFAULT_IV26, deriveIV26 } from '../../../src/parts/p05/model/iv26';

type Defined = Extract<NumericalResult,{status:'defined'}>;
function numericRecord(r:Defined) {
  return JSON.parse(JSON.stringify({outputs:r.outputs,
    steps:r.steps.map(s=>({id:s.id,inputs:s.inputs,outputs:s.outputs,state:s.state})),
    tensors:r.tensors.map(t=>({id:t.id,shape:t.shape,axes:t.axes,dtype:t.dtype,values:t.values,precision:t.precision})),
  }));
}
// Fixed before execution: exact discrete/projection/raw records; 128eps for
// conditioned transcendental records. Only normalization affected by a common
// shift receives its actual allowed-logit conditioning; keys/order stay exact.
function exactField(path:string,record:any):boolean {
  if(/^outputs\.(B|T|Dk|Dv|setup_.*|[qkv]\d{3}|project_.*|raw\d{3}|score_\d_\d_\d_(product[01]|raw))$/.test(path))return true;
  const step=path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
  if(step){
    const id=record.steps[Number(step[1])].id,field=step[3];
    if(id==='setup'||id.startsWith('project_'))return true;
    if(id.startsWith('score_'))return step[2]==='inputs'?field!=='divisor':field!=='score';
    if(id.startsWith('row_')&&step[2]==='inputs')return !field.startsWith('score');
    if(id.startsWith('mix_')&&step[2]==='inputs')return /^(b|i|f|v\d)$/.test(field);
  }
  const t=path.match(/^tensors\.(\d+)\.(.+)$/);
  return !!t&&(t[2].startsWith('shape.')||t[2]==='precision'||t[2].startsWith('values.')&&['X','WQ','WK','WV','Q','K','V','raw'].includes(record.tensors[Number(t[1])].id));
}
function shiftedField(path:string,record:any):boolean {
  if(/^outputs\.([po]\d{3}|row_\d_\d_.*|mix_\d_\d_\d_.*)$/.test(path))return true;
  const step=path.match(/^steps\.(\d+)\.outputs\./);
  if(step&&/^(row_|mix_)/.test(record.steps[Number(step[1])].id))return true;
  const input=path.match(/^steps\.(\d+)\.inputs\.p\d$/);
  if(input&&record.steps[Number(input[1])].id.startsWith('mix_'))return true;
  const t=path.match(/^tensors\.(\d+)\.values\./);
  return !!t&&['logits','probabilities','O'].includes(record.tensors[Number(t[1])].id);
}
function shiftedMagnitude(record:any):number {
  const logits=record.tensors.find((t:any)=>t.id==='logits'),mask=record.tensors.find((t:any)=>t.id==='allowed');
  return logits?Math.max(...logits.values.filter((_:number,i:number)=>mask.values[i]).map((v:number)=>Math.abs(v))):0;
}
function weightedField(path:string,record:any):boolean {
 if(/^outputs\.(o\d{3}|mix_\d_\d_\d_.*)$/.test(path))return true;
 const step=path.match(/^steps\.(\d+)\.outputs\./);
 if(step&&record.steps[Number(step[1])].id.startsWith('mix_'))return true;
 const t=path.match(/^tensors\.(\d+)\.values\./);
 return !!t&&record.tensors[Number(t[1])].id==='O';
}
// Triangle inequality: |sum_j delta(p_j)*V_j| <= max_j|delta(p_j)|*sum_j|V_j|.
// The maximum active coordinate L1 factor conditions only shifted value records.
function valueFactor(record:any):number {
 const V=record.tensors.find((t:any)=>t.id==='V'),[B,T,Dv]=V.shape;
 let maximum=1;
 for(let b=0;b<B;b++)for(let f=0;f<Dv;f++){
  let sum=0;for(let j=0;j<T;j++)sum+=Math.abs(V.values[(b*T+j)*Dv+f]);
  maximum=Math.max(maximum,sum);
 }
 return maximum;
}
function compare(actual:any,expected:any,record:any,exact:boolean,shift:number,magnitude:number,path='') {
  if(typeof expected==='number') {
    expect(typeof actual,path).toBe('number');expect(Number.isFinite(actual),path).toBe(true);
    if(exact||exactField(path,record)||expected===0||actual===expected){expect(actual===expected,path).toBe(true);return;}
    const scale=Math.max(Math.abs(actual),Math.abs(expected));
    const shifted=shift!==0&&shiftedField(path,record);
    const budget=(128*Number.EPSILON+(shifted?8*Number.EPSILON*(1+magnitude):0))*(shifted&&weightedField(path,record)?valueFactor(record):1);
    if(scale<1e-12){expect(actual!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(budget*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(shifted?budget:budget*Math.max(1,scale));
    return;
  }
  if(expected===null||typeof expected!=='object'){expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for(const key of Object.keys(expected))compare(actual[key],expected[key],record,exact,shift,magnitude,path?`${path}.${key}`:key);
}
const nonsymmetric={wq00:1,wq01:2,wq10:0,wq11:1,wk00:0,wk01:1,wk10:1,wk11:0,wv00:1,wv01:-1,wv10:2,wv11:0};
const iv25TailPatches=[
 'tiny representable probability tails',
 'tiny representable weighted output',
 'allowed underflow is separate from forbidden zero',
].map(id=>{
 const example=iv25Fixture.cases.find(example=>example.id===id);
 if(!example)throw new Error(`Missing IV-25 parity fixture: ${id}`);
 return example.patch;
});
const entries=[
 {id:'25',initial:DEFAULT_IV25,derive:deriveIV25,patches:[{},{...nonsymmetric},{B:2},{T:1,Dk:1,Dv:1},{B:2,T:2,Dk:1,Dv:2},{B:2,T:1,Dk:2,Dv:1},{mode:0},{mode:2,valid2:0},{mode:3,valid1:0},{shift:10000},{shift:-10000},{...nonsymmetric,shift:10000},{mode:2,valid0:0,valid1:0,valid2:0},{mode:3,valid0:0},...iv25TailPatches]},
 {id:'26',initial:DEFAULT_IV26,derive:deriveIV26,patches:[{},{mode:1},{mode:2,valid2:0},{mode:3,valid2:0},{...nonsymmetric},{B:2,T:2,Dk:1,Dv:1},{T:1,Dv:1},{wv00:-1,wv10:1},{mode:0,valid0:0,valid1:0,valid2:0},{shift:10000},{shift:-10000},{mode:2,valid0:0,valid1:0,valid2:0},{mode:3,valid0:0}]},
];
describe('Part V protected full-attention Python/TS records — execution deferred',()=>{
 for(const entry of entries)for(const [index,patch]of entry.patches.entries())it(`IV-${entry.id} case ${index}`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p05/iv${entry.id}.py`,JSON.stringify(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);expect(python.status).toBe(ts.status);
  if(entry.id==='25'&&iv25TailPatches.some(required=>required===patch)){expect(ts.status).toBe('defined');expect(python.status).toBe('defined');}
  if(ts.status==='unavailable'){expect(python.code).toBe(ts.code);expect(python.reason).toBeTruthy();return;}
  const expected=numericRecord(ts);
  compare(numericRecord(python),expected,expected,false,state.shift||0,shiftedMagnitude(expected));
 });
});
