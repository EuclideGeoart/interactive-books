import { describe, expect, it, vi } from 'vitest';
import { stableSoftmax, NumericalFault } from '../../../src/platform/numerics';
import { spawnSync } from 'node:child_process';
import iv25Fixture from '../../../fixtures/p05/iv25.json';
import { transport } from '../p13/float_support';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';
import { DEFAULT_IV26, deriveIV26 } from '../../../src/parts/p05/model/iv26';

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
    if(exact||exactField(path,record)||expected===0||Object.is(actual,expected)){expect(Object.is(actual,expected),path).toBe(true);return;}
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
// Probe float slots only: Python canonicalizes integer choices with int().
const signedZeroPatches=[
 {T:1,Dk:1,Dv:1,x000:-0,wq10:-0,wk10:-0,wv10:-0},
 {T:1,Dk:1,Dv:1,x120:-0,wq01:-0,wk01:-0,wv01:-0,shift:-0},
 {T:2,mode:0,shift:-0,wq00:-0,wq01:-0,wq10:-0,wq11:-0,wk00:1,wk01:1,wk10:-1,wk11:-1},
];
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
 {id:'25',initial:DEFAULT_IV25,derive:deriveIV25,patches:[{},{...nonsymmetric},{B:2},{T:1,Dk:1,Dv:1},{B:2,T:2,Dk:1,Dv:2},{B:2,T:1,Dk:2,Dv:1},{mode:0},{mode:2,valid2:0},{mode:3,valid1:0},{shift:10000},{shift:-10000},{...nonsymmetric,shift:10000},{mode:2,valid0:0,valid1:0,valid2:0},{mode:3,valid0:0},...iv25TailPatches,...signedZeroPatches]},
 {id:'26',initial:DEFAULT_IV26,derive:deriveIV26,patches:[{},{mode:1},{mode:2,valid2:0},{mode:3,valid2:0},{...nonsymmetric},{B:2,T:2,Dk:1,Dv:1},{T:1,Dv:1},{wv00:-1,wv10:1},{mode:0,valid0:0,valid1:0,valid2:0},{shift:10000},{shift:-10000},{mode:2,valid0:0,valid1:0,valid2:0},{mode:3,valid0:0},...signedZeroPatches]},
];
describe('Part V protected full-attention Python/TS records — execution deferred',()=>{
 for(const entry of entries)for(const [index,patch]of entry.patches.entries())it(`IV-${entry.id} case ${index}`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p05/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);expect(python.status).toBe(ts.status);
  if(entry.id==='25'&&iv25TailPatches.some(required=>required===patch)){expect(ts.status).toBe('defined');expect(python.status).toBe('defined');}
  if(signedZeroPatches.some(required=>required===patch)){expect(ts.status).toBe('defined');expect(python.status).toBe('defined');}
  if(ts.status==='unavailable'){for(const record of [ts,python]){expect(Object.keys(record)).toEqual(['status','code','reason']);expect(typeof record.reason).toBe('string');expect(record.reason.length).toBeGreaterThan(0);}expect(python.code).toBe(ts.code);expect(python.reason).toBe(ts.reason);return;}
  for(const record of [ts,python]){
   if(patch===signedZeroPatches[0])expect(Object.is(record.outputs.mix_0_0_0_product0,-0),'active weighted product must retain -0').toBe(true);
   if(patch===signedZeroPatches[1])expect(Object.is(record.steps[0].inputs.x120,-0),'inactive setup slot must retain -0').toBe(true);
   if(patch===signedZeroPatches[2]){
    expect(Object.is(record.steps[0].inputs.shift,-0),'mixed-zero query must retain its shift').toBe(true);
    const raw=record.tensors.find((t:any)=>t.id==='raw').values;
    expect(Object.is(raw[0],-0)).toBe(true);expect(Object.is(raw[1],0)).toBe(true);
   }
  }
  compare(python,ts,ts,false,state.shift||0,shiftedMagnitude(ts));
 });
});

it('keeps allowed maximum zero signs and actual exp operands in both attention helpers',()=>{
 const cases=[
  {id:'mixed',logits:[-0,0],allowed:[true,true],maximum:0,shifted:[-0,0]},
  {id:'reversed',logits:[0,-0],allowed:[true,true],maximum:0,shifted:[0,-0]},
  {id:'all negative',logits:[-0,-0],allowed:[true,true],maximum:-0,shifted:[0,0]},
  {id:'singleton negative',logits:[-0],allowed:[true],maximum:-0,shifted:[0]},
  {id:'negative zero and negative',logits:[-0,-1],allowed:[true,true],maximum:-0,shifted:[0,-1]},
  {id:'forbidden positive',logits:[-0,0],allowed:[true,false],maximum:-0,shifted:[0]},
  {id:'nonzero',logits:[-2,-1],allowed:[true,true],maximum:-1,shifted:[-1,0]},
  {id:'tiny nonzero',logits:[Number.MIN_VALUE,0],allowed:[true,true],maximum:Number.MIN_VALUE,shifted:[0,-Number.MIN_VALUE]},
  {id:'equal nonzero',logits:[1,1],allowed:[true,true],maximum:1,shifted:[0,0]},
 ];
 const errors=[
  {logits:[],allowed:[],code:'SHAPE_MISMATCH'},
  {logits:[-0,0],allowed:[false,false],code:'FULLY_MASKED_ROW'},
  {logits:[0],allowed:[1] as unknown as boolean[],code:'INVALID_INPUT'},
  {logits:[Infinity],allowed:[true],code:'NONFINITE'},
 ];
 const actual=cases.map(example=>{
  const exp=vi.spyOn(Math,'exp');
  try{const result=stableSoftmax(example.logits,example.allowed);return {maximum:result.max,calls:exp.mock.calls.map(call=>call[0]),terms:result.terms,denominator:result.denominator};}
  finally{exp.mockRestore();}
 });
 for(const example of errors){
  try{stableSoftmax(example.logits,example.allowed);throw new Error('Invalid support was accepted.');}
  catch(error){expect(error).toBeInstanceOf(NumericalFault);expect((error as NumericalFault).code).toBe(example.code);}
 }
 const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E','-B','-c',String.raw`
import importlib.util,json,sys
from pathlib import Path
root=Path(sys.argv[1]);cases=json.loads(sys.stdin.read());records=[]
for part,name in (('p05','attention_reference'),('p06','head_reference')):
 path=root/'code/python'/part/(name+'.py');spec=importlib.util.spec_from_file_location('_zero_'+part,path)
 module=importlib.util.module_from_spec(spec);sys.modules[spec.name]=module;spec.loader.exec_module(module)
 rows=[]
 for example in cases:
  calls=[];original=module.math.exp
  def exp(value):calls.append(value);return original(value)
  module.math.exp=exp
  try:result=module.stable_softmax(example['logits'],example['allowed'])
  finally:module.math.exp=original
  rows.append(dict(maximum=result['max'],calls=calls,terms=result['terms'],denominator=result['denominator']))
 errors=[]
 for logits,allowed in (([],[]),([-0.0,0.0],[False,False]),([0.0],[1]),([float('inf')],[True])):
  try:module.stable_softmax(logits,allowed)
  except module.NumericalFault as error:errors.append(error.code)
  else:raise AssertionError('Invalid support was accepted.')
 records.append(dict(part=part,rows=rows,errors=errors))
print(json.dumps(records,allow_nan=False))
`,process.cwd()],{encoding:'utf8',input:transport(cases)});
 expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
 const python=JSON.parse(run.stdout);
 expect(python.map((record:any)=>record.part)).toEqual(['p05','p06']);
 for(const record of python)expect(record.errors).toEqual(errors.map(example=>example.code));
 for(const rows of [actual,...python.map((record:any)=>record.rows)])for(const [index,row]of rows.entries()){
  const example=cases[index];expect(Object.is(row.maximum,example.maximum),example.id).toBe(true);
  expect(row.calls.length,example.id).toBe(example.shifted.length);
  row.calls.forEach((value:number,i:number)=>expect(Object.is(value,example.shifted[i]),example.id+' exp operand '+i).toBe(true));
  example.allowed.forEach((allowed,i)=>{if(!allowed)expect(Object.is(row.terms[i],0),example.id+' forbidden term').toBe(true);});
  if(example.logits.every(value=>value===0)){expect(row.denominator).toBe(example.shifted.length);example.allowed.forEach((allowed,i)=>expect(row.terms[i]).toBe(allowed?1:0));}
 }
});
