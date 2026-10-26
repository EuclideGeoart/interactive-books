import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport } from '../p13/float_support';
import f22 from '../../../fixtures/p05/iv22.json';
import f24 from '../../../fixtures/p05/iv24.json';
import { DEFAULT_IV22, deriveIV22 } from '../../../src/parts/p05/model/iv22';
import { DEFAULT_IV23, deriveIV23 } from '../../../src/parts/p05/model/iv23';
import { DEFAULT_IV24, deriveIV24 } from '../../../src/parts/p05/model/iv24';


// Integer choices/indices are VALUE; floating operands and exact copies are WORD.
function valueField(path: string) {
  return /^tensors\.\d+\.(shape\.\d+|precision)$/.test(path) || /^(outputs|steps\.\d+\.(inputs|outputs))\./.test(path)
    && /^(B|T|D|H|Dk|Dv|M|F|b|t|d|e|f|h|i|j|m|mode|residual|valid\d|allowed\d|features|elements|feature|concatFeature|sourceOffset|destinationOffset)$/.test(path.split('.').at(-1)!.replace(/^setup_/,''));
}
function fault(r: any, code: string) {
  expect(Object.keys(r)).toEqual(['status','code','reason']); expect(r.status).toBe('unavailable'); expect(r.code).toBe(code);
  expect(typeof r.reason).toBe('string'); expect(r.reason.trim().length).toBeGreaterThan(0);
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
    if(valueField(path)){expect(actual===expected,path).toBe(true);return;}
    if(exact||exactField(path,record)||expected===0||actual===expected){expect(Object.is(actual,expected),path).toBe(true);return;}
    const scale=Math.max(Math.abs(actual),Math.abs(expected));
    const shifted=shift!==0&&shiftedField(path,record);
    const budget=128*Number.EPSILON+(shifted?8*Number.EPSILON*(1+magnitude):0);
    if(scale<1e-12){expect(actual!==0,path).toBe(true);expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(budget*scale);}
    else expect(Math.abs(actual-expected),path).toBeLessThanOrEqual(shifted?budget:budget*Math.max(1,scale));
    return;
  }
  if (/^(steps\.\d+\.(label|equation|explanation)|tensors\.\d+\.provenance)$/.test(path)) {
    for (const text of [actual,expected]) { expect(typeof text,path).toBe('string'); expect(text.trim().length,path).toBeGreaterThan(0); }
    expect(actual,path).toBe(expected); return;
  }
  if(expected===null||typeof expected!=='object'){expect(actual,path).toBe(expected);return;}
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for(const key of Object.keys(expected))compare(actual[key],expected[key],record,exact,shift,magnitude,path?`${path}.${key}`:key);
}
const nonsymmetric={wq00:1,wq01:2,wq10:0,wq11:1,wk00:0,wk01:1,wk10:1,wk11:0,wv00:1,wv01:-1,wv10:2,wv11:0};
const signedZeroPatches=[{T:1,x000:-0,x001:-0,x121:-0}];
const entries=[
 {id:'22',initial:DEFAULT_IV22,derive:deriveIV22,bad:f22.badPatches,patches:[{},{...nonsymmetric},{B:2},{T:1,Dk:1,Dv:1},{B:2,T:2,Dk:1,Dv:2},{x000:-0.5,wq00:0.25}]},
 {id:'23',initial:DEFAULT_IV23,derive:deriveIV23,bad:f22.badPatches,patches:[{},{...nonsymmetric},{B:2},{Dk:1,Dv:2},{B:2,T:1,Dk:2,Dv:1},{x000:0,x001:0}]},
 {id:'24',initial:DEFAULT_IV24,derive:deriveIV24,bad:[...f22.badPatches,...f24.badPatches,...f24.fullyMasked],patches:[{},{...nonsymmetric},{B:2},{mode:0},{mode:2,valid2:0},{mode:3,valid1:0},{T:1,Dk:1,Dv:1},{shift:10000},{shift:-10000},{mode:2,valid0:0,valid1:0,valid2:0},{mode:3,valid0:0}]},
];
describe('Part V packet A full Python/TS records — execution deferred',()=>{
 for(const entry of entries)for(const [index,patch]of [...entry.patches,...entry.bad,...signedZeroPatches].entries())it(`IV-${entry.id} case ${index}`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>;
  if(signedZeroPatches.some(signed=>signed===patch)&&'mode' in state)state.mode=-0;
  const ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p05/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(python.status).toBe(ts.status);
  if(entry.bad.some(bad=>bad===patch))expect(ts.status).toBe('unavailable');
  if(signedZeroPatches.some(signed=>signed===patch)){expect(ts.status).toBe('defined');expect(python.status).toBe('defined');}
  if(ts.status==='unavailable'){fault(ts,ts.code);fault(python,ts.code);expect(python.code).toBe(ts.code);expect(python.reason).toBeTruthy();if(ts.code==='FULLY_MASKED_ROW')expect(python.reason).toBe(ts.reason);return;}
  const expected=ts;
  compare(python,expected,expected,entry.id==='22'||state.Dk===1&&entry.id==='23',state.shift||0,shiftedMagnitude(expected));
  if(signedZeroPatches.some(signed=>signed===patch)){
    for(const r of [ts,python]){expect(Object.is(r.steps[0].inputs.x121,-0)).toBe(true);expect(Object.is(r.outputs.project_Q_0_0_0_product0,-0)).toBe(true);}
  }

 });
});

for(const entry of entries){
  const program=`code/python/p05/iv${entry.id}.py`,wire=transport(entry.initial);
  for(const mode of ['argv','stdin','default'])it(`IV-${entry.id} complete ${mode} CLI record — UNRUN`,()=>{
    const state={...entry.initial,...(mode==='default'?{}:{T:1})} as Record<string,number>,ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',program,...(mode==='default'?[]:[mode==='stdin'?'-':transport(state)])],{encoding:'utf8',...(mode==='stdin'?{input:transport(state)}:{})});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
    compare(python,ts,ts,entry.id==='22'||state.Dk===1&&entry.id==='23',state.shift||0,shiftedMagnitude(ts));
  });
  const literals=[
    ...['','{}',wire.slice(0,-1)+',"extra":0}',wire.slice(0,-1)+',"B":1}','{',wire+' trailing',
      wire.slice(0,-1)+String.raw`,"\u0078\u0031\u0032\u0031":0}`,
      wire.replace(/"x121":[^,}]+/,String.raw`"x121":{"x121":0,"\u0078\u0031\u0032\u0031":1}`)].map(raw=>({raw,code:'INVALID_INPUT'})),
    // Overflow has finite JSON syntax and reaches the finite-value guard; constants are invalid JSON tokens.
    ...['NaN','Infinity','-Infinity','1e999'].map(token=>({raw:wire.replace(/"x121":[^,}]+/,`"x121":${token}`),code:token==='1e999'?'NONFINITE':'INVALID_INPUT'}))];
  for(const [index,{raw,code}] of literals.entries())for(const stdin of [false,true])it(`IV-${entry.id} strict literal ${index}, stdin=${stdin} — UNRUN`,()=>{
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',program,stdin?'-':raw],{encoding:'utf8',...(stdin?{input:raw}:{})});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);fault(python,code);
    if(code==='NONFINITE')expect(python.reason).toBe('x121 must be finite.');
  });
}

for(const entry of entries.filter(e=>e.id==='24'))it(`IV-${entry.id} mixed signed-zero maximum tie — UNRUN`,()=>{
  const state={...entry.initial,T:2,Dk:1,mode:0,shift:-0,x000:-0,x001:-0,x010:1,x011:2,wq00:1,wq10:1,wk00:1,wk10:-1} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p05/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
  compare(python,ts,ts,false,state.shift||0,shiftedMagnitude(ts));
  // Attention maximum is +0 if any allowed zero is +0; all-negative zeros retain -0.
  for(const r of [ts,python]){
    const logits=r.tensors.find((t:any)=>t.id==='logits')!.values,row=r.steps.find((step:any)=>step.id==='row_0_0')!;
    expect(Object.is(logits[0],-0)).toBe(true);expect(Object.is(logits[1],0)).toBe(true);
    for(const [key,word] of [['max',0],['shifted0',-0],['shifted1',0]] as const){
      expect(Object.is(row.outputs[key],word),key).toBe(true);expect(Object.is(r.outputs[`row_0_0_${key}`],word),key).toBe(true);
    }
  }
});

for(const entry of entries)for(const stdin of [false,true])it(`IV-${entry.id} raw integer-token negative zero, stdin=${stdin} — UNRUN`,()=>{
  const raw=transport(entry.initial).replace(/"x121":[^,}]+/,'"x121":-0'),state=JSON.parse(raw);
  expect(raw).toContain('"x121":-0');expect(Object.is(state.x121,-0)).toBe(true);
  const ts=entry.derive(state),run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p05/iv${entry.id}.py`,stdin?'-':raw],{encoding:'utf8',...(stdin?{input:raw}:{})});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
  compare(python,ts,ts,entry.id==='22'||state.Dk===1&&entry.id==='23',state.shift||0,shiftedMagnitude(ts));
  for(const r of [ts,python])expect(Object.is(r.steps[0].inputs.x121,-0)).toBe(true);
});
