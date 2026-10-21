import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV22, deriveIV22 } from '../../../src/parts/p05/model/iv22';
import { DEFAULT_IV23, deriveIV23 } from '../../../src/parts/p05/model/iv23';
import { DEFAULT_IV24, deriveIV24 } from '../../../src/parts/p05/model/iv24';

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
  }
  const t=path.match(/^tensors\.(\d+)\.(.+)$/);
  return !!t&&(t[2].startsWith('shape.')||t[2]==='precision'||t[2].startsWith('values.')&&['X','WQ','WK','WV','Q','K','V','raw'].includes(record.tensors[Number(t[1])].id));
}
function shiftedField(path:string,record:any):boolean {
  if(/^outputs\.(p\d{3}|row_\d_\d_.*)$/.test(path))return true;
  const step=path.match(/^steps\.(\d+)\.outputs\./);
  if(step&&record.steps[Number(step[1])].id.startsWith('row_'))return true;
  const t=path.match(/^tensors\.(\d+)\.values\./);
  return !!t&&['logits','probabilities'].includes(record.tensors[Number(t[1])].id);
}
function shiftedMagnitude(record:any):number {
  const logits=record.tensors.find((t:any)=>t.id==='logits'),mask=record.tensors.find((t:any)=>t.id==='allowed');
  return logits?Math.max(...logits.values.filter((_:number,i:number)=>mask.values[i]).map((v:number)=>Math.abs(v))):0;
}
function compare(actual:any,expected:any,record:any,exact:boolean,shift:number,magnitude:number,path='') {
  if(typeof expected==='number') {
    expect(typeof actual,path).toBe('number');expect(Number.isFinite(actual),path).toBe(true);
    if(exact||exactField(path,record)||expected===0||actual===expected){expect(actual===expected,path).toBe(true);return;}
    const scale=Math.max(Math.abs(actual),Math.abs(expected));
    const shifted=shift!==0&&shiftedField(path,record);
    const budget=128*Number.EPSILON+(shifted?8*Number.EPSILON*(1+magnitude):0);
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
const entries=[
 {id:'22',initial:DEFAULT_IV22,derive:deriveIV22,patches:[{},{...nonsymmetric},{B:2},{T:1,Dk:1,Dv:1},{B:2,T:2,Dk:1,Dv:2},{x000:-0.5,wq00:0.25}]},
 {id:'23',initial:DEFAULT_IV23,derive:deriveIV23,patches:[{},{...nonsymmetric},{B:2},{Dk:1,Dv:2},{B:2,T:1,Dk:2,Dv:1},{x000:0,x001:0}]},
 {id:'24',initial:DEFAULT_IV24,derive:deriveIV24,patches:[{},{...nonsymmetric},{B:2},{mode:0},{mode:2,valid2:0},{mode:3,valid1:0},{T:1,Dk:1,Dv:1},{shift:10000},{shift:-10000},{mode:2,valid0:0,valid1:0,valid2:0},{mode:3,valid0:0}]},
];
describe('Part V packet A full Python/TS records — execution deferred',()=>{
 for(const entry of entries)for(const [index,patch]of entry.patches.entries())it(`IV-${entry.id} case ${index}`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p05/iv${entry.id}.py`,JSON.stringify(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);expect(python.status).toBe(ts.status);
  if(ts.status==='unavailable'){expect(python.code).toBe(ts.code);expect(python.reason).toBeTruthy();return;}
  const expected=numericRecord(ts);
  compare(numericRecord(python),expected,expected,entry.id==='22'||state.Dk===1&&entry.id==='23',state.shift||0,shiftedMagnitude(expected));
 });
});
