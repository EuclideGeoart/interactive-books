import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport } from '../p13/float_support';
import f27 from '../../../fixtures/p06/iv27.json';
import f28 from '../../../fixtures/p06/iv28.json';
import f29 from '../../../fixtures/p06/iv29.json';
import { DEFAULT_IV27, deriveIV27 } from '../../../src/parts/p06/model/iv27';
import { DEFAULT_IV28, deriveIV28 } from '../../../src/parts/p06/model/iv28';
import { DEFAULT_IV29, deriveIV29 } from '../../../src/parts/p06/model/iv29';


// Integer choices/indices are VALUE; floating operands and exact copies are WORD.
function valueField(path: string) {
  return /^tensors\.\d+\.(shape\.\d+|precision)$/.test(path) || /^(outputs|steps\.\d+\.(inputs|outputs))\./.test(path)
    && /^(B|T|D|H|Dk|Dv|M|F|b|t|d|e|f|h|i|j|m|mode|residual|valid\d|allowed\d|features|elements|feature|concatFeature|sourceOffset|destinationOffset)$/.test(path.split('.').at(-1)!.replace(/^setup_/,''));
}
function fault(r: any, code: string) {
  expect(Object.keys(r)).toEqual(['status','code','reason']); expect(r.status).toBe('unavailable'); expect(r.code).toBe(code);
  expect(typeof r.reason).toBe('string'); expect(r.reason.trim().length).toBeGreaterThan(0);
}

const projections=['X','WQ','WK','WV','QConcat','KConcat','VConcat','QSplit','QHeads','KSplit','KHeads','VSplit','VHeads','WO'];
function exactField(path:string,r:any){
 if(/^outputs\.(B|T|H|Dk|Dv|setup_.*|[qkv]\d{4}|project_.*|reshape_.*|permute_.*|raw\d{4}|score_\d_\d_\d_\d_(product[01]|raw))$/.test(path))return true;
 const step=path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
 if(step){const id=r.steps[Number(step[1])].id,key=step[3];
  if(id==='setup'||/^(project_|reshape_|permute_)/.test(id))return true;
  if(id.startsWith('score_'))return step[2]==='inputs'?key!=='divisor':key!=='score';
  if(id.startsWith('row_')&&step[2]==='inputs')return !key.startsWith('score');
  if(id.startsWith('head_mix_')&&step[2]==='inputs')return /^(b|h|i|f|v\d)$/.test(key);
  if(id.startsWith('concat_')&&step[2]==='inputs')return key!=='sourceValue';
  if(id.startsWith('output_')&&step[2]==='inputs')return /^(b|t|d|w\d)$/.test(key);
 }
 const t=path.match(/^tensors\.(\d+)\.(.+)$/);
 return !!t&&(t[2].startsWith('shape.')||t[2]==='precision'||t[2].startsWith('values.')&&projections.includes(r.tensors[Number(t[1])].id));
}
function kind(path:string,r:any):'ordinary'|'normal'|'head'|'output'{
 if(/^outputs\.(y\d{3}|output_)/.test(path))return 'output';
 if(/^outputs\.(oh\d{4}|c\d{3}|head_mix_|concat_)/.test(path))return 'head';
 if(/^outputs\.(p\d{4}|row_)/.test(path))return 'normal';
 const step=path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
 if(step){const id=r.steps[Number(step[1])].id,key=step[3];
  if(id.startsWith('output_'))return step[2]==='outputs'?'output':'head';
  if(id.startsWith('concat_'))return 'head';
  if(id.startsWith('head_mix_'))return step[2]==='outputs'?'head':key.startsWith('p')?'normal':'ordinary';
  if(id.startsWith('row_')&&step[2]==='outputs')return 'normal';
 }
 const t=path.match(/^tensors\.(\d+)\.values\./);
 if(t){const id=r.tensors[Number(t[1])].id;return id==='Y'?'output':['C','OHeads'].includes(id)?'head':['logits','probabilities'].includes(id)?'normal':'ordinary';}
 return 'ordinary';
}
function conditioning(r:any){
 const find=(id:string)=>r.tensors.find((t:any)=>t.id===id);
 const V=find('VHeads'),P=find('allowed'),logits=find('logits'),WO=find('WO');
 const [B,H,T,F]=V.shape;let head=1,output=1;
 for(let b=0;b<B;b++){
  for(let h=0;h<H;h++)for(let f=0;f<F;f++){
   let sum=0;for(let j=0;j<T;j++)sum+=Math.abs(V.values[((b*H+h)*T+j)*F+f]);head=Math.max(head,sum);
  }
  if(WO)for(let d=0;d<2;d++){
   let sum=0;for(let h=0;h<H;h++)for(let f=0;f<F;f++)for(let j=0;j<T;j++)sum+=Math.abs(V.values[((b*H+h)*T+j)*F+f])*Math.abs(WO.values[(h*F+f)*2+d]);
   output=Math.max(output,sum);
  }
 }
 const magnitude=logits?Math.max(...logits.values.filter((_:number,i:number)=>P.values[i]).map((v:number)=>Math.abs(v))):0;
 return {head,output,magnitude};
}
// Predeclared for these conditioned samples: <=2 heads,3 keys,4 output terms.
// Exact shape/order/projection/raw/discrete/zeros; 512eps for transcendental paths.
// Common-shift error propagates only through the actual V/WO absolute-sum gains.
// Tiny nonzero conditioned tails use relative-only bounds, never an absolute eraser.
function compare(a:any,e:any,r:any,exact:boolean,shift:number,c:ReturnType<typeof conditioning>,path=''){
 if(typeof e==='number'){
  expect(typeof a,path).toBe('number');expect(Number.isFinite(a),path).toBe(true);
  if(valueField(path)){expect(a===e,path).toBe(true);return;}
  if(exact||exactField(path,r)||e===0||a===e){expect(Object.is(a,e),path).toBe(true);return;}
  const k=kind(path,r),gain=k==='output'?c.output:k==='head'?c.head:1;
  const base=512*Number.EPSILON,translated=shift!==0&&k!=='ordinary';
  const delta=translated?128*Number.EPSILON+8*Number.EPSILON*(1+c.magnitude):base;
  const scale=Math.max(Math.abs(a),Math.abs(e));
  if(scale<1e-12){expect(a!==0,path).toBe(true);expect(Math.abs(a-e),path).toBeLessThanOrEqual(delta*scale);}
  else expect(Math.abs(a-e),path).toBeLessThanOrEqual(k==='head'||k==='output'?(translated?base+delta:base)*gain:translated?delta:base*Math.max(1,scale));
  return;
 }
  if (/^(steps\.\d+\.(label|equation|explanation)|tensors\.\d+\.provenance)$/.test(path)) {
    for (const text of [a,e]) { expect(typeof text,path).toBe('string'); expect(text.trim().length,path).toBeGreaterThan(0); }
    return; // Signed numeric contracts permit language-local narration/provenance.
  }
 if(e===null||typeof e!=='object'){expect(a,path).toBe(e);return;}
 expect(Array.isArray(a),path).toBe(Array.isArray(e));expect(Object.keys(a),path).toEqual(Object.keys(e));
 for(const key of Object.keys(e))compare(a[key],e[key],r,exact,shift,c,path?`${path}.${key}`:key);
}
const nonsymmetric={wq000:1,wq001:2,wq010:0.5,wq011:-1,wq100:-0.5,wq101:1,wq110:2,wq111:0.5,wk000:0,wk001:1,wk010:1,wk011:0,wk100:1,wk101:0,wk110:0,wk111:-1};
const signedZeroPatches=[{T:1,x000:-0,x001:-0,x121:-0}];
const cases=[
 {id:'27',initial:DEFAULT_IV27,derive:deriveIV27,bad:f27.badPatches,patches:[{},{B:2},{H:1,Dk:2,Dv:2},{B:2,T:1,H:1,Dk:1,Dv:2},{B:2,T:2,Dk:2,Dv:2},{...nonsymmetric,Dk:2,Dv:1}]},
 {id:'28',initial:DEFAULT_IV28,derive:deriveIV28,bad:[...f27.badPatches,...f28.badPatches,...f28.fullyMasked],patches:[{},{H:1,Dk:2,Dv:2},{B:2,T:2,Dk:2,Dv:1},{...nonsymmetric,Dk:2},{mode:0},{mode:2,valid2:0},{mode:3,valid1:0},{T:1},{shift:10000},{shift:-10000},{mode:3,valid0:0},{mode:2,valid0:0,valid1:0,valid2:0}]},
 {id:'29',initial:DEFAULT_IV29,derive:deriveIV29,bad:[...f27.badPatches,...f28.badPatches,...f29.badPatches,...f28.fullyMasked],patches:[{},{H:1,Dk:2,Dv:2},{H:2,Dk:2,Dv:2},{B:2,T:2,Dk:1,Dv:2},{B:2,T:1,H:1,Dv:1},{...nonsymmetric,Dk:2,wo101:1},{mode:0},{mode:2,valid2:0},{mode:3,valid1:0},{shift:10000},{shift:-10000},{mode:3,valid0:0}]},
];
describe('Part VI complete canonical Python/TS records — unexecuted',()=>{
 for(const entry of cases)for(const [index,patch]of [...entry.patches,...entry.bad,...signedZeroPatches].entries())it(`IV-${entry.id} case${index}`,()=>{
  const state={...entry.initial,...patch} as Record<string,number>;
  if(signedZeroPatches.some(signed=>signed===patch)&&'mode' in state)state.mode=-0;
  const ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p06/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(python.status).toBe(ts.status);
  if(entry.bad.some(bad=>bad===patch))expect(ts.status).toBe('unavailable');
  if(signedZeroPatches.some(signed=>signed===patch)){expect(ts.status).toBe('defined');expect(python.status).toBe('defined');}
  if(ts.status==='unavailable'){fault(ts,ts.code);fault(python,ts.code);expect(python.code).toBe(ts.code);expect(python.reason).toBeTruthy();if(ts.code==='FULLY_MASKED_ROW')expect(python.reason).toBe(ts.reason);return;}
  const expected=ts;compare(python,expected,expected,entry.id==='27',state.shift||0,conditioning(expected));
  if(signedZeroPatches.some(signed=>signed===patch)){
    for(const r of [ts,python]){expect(Object.is(r.steps[0].inputs.x121,-0)).toBe(true);expect(Object.is(r.outputs.project_Q_0_0_0_0_product0,-0)).toBe(true);}
  }

 });
});

for(const entry of cases){
  const program=`code/python/p06/iv${entry.id}.py`,wire=transport(entry.initial);
  for(const mode of ['argv','stdin','default'])it(`IV-${entry.id} complete ${mode} CLI record — UNRUN`,()=>{
    const state={...entry.initial,...(mode==='default'?{}:{T:1})} as Record<string,number>,ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',program,...(mode==='default'?[]:[mode==='stdin'?'-':transport(state)])],{encoding:'utf8',...(mode==='stdin'?{input:transport(state)}:{})});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
    compare(python,ts,ts,entry.id==='27',state.shift||0,conditioning(ts));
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

for(const entry of cases.filter(e=>e.id!=='27'))it(`IV-${entry.id} mixed signed-zero maximum tie — UNRUN`,()=>{
  const state={...entry.initial,T:2,H:1,Dk:1,mode:0,shift:-0,x000:-0,x001:-0,x010:1,x011:2,wq000:1,wq100:1,wk000:1,wk100:-1} as Record<string,number>,ts=entry.derive(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p06/iv${entry.id}.py`,transport(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
  compare(python,ts,ts,false,state.shift||0,conditioning(ts));
  // Attention maximum is +0 if any allowed zero is +0; all-negative zeros retain -0.
  for(const r of [ts,python]){
    const logits=r.tensors.find((t:any)=>t.id==='logits')!.values,row=r.steps.find((step:any)=>step.id==='row_0_0_0')!;
    expect(Object.is(logits[0],-0)).toBe(true);expect(Object.is(logits[1],0)).toBe(true);
    for(const [key,word] of [['max',0],['shifted0',-0],['shifted1',0]] as const){
      expect(Object.is(row.outputs[key],word),key).toBe(true);expect(Object.is(r.outputs[`row_0_0_0_${key}`],word),key).toBe(true);
    }
  }
});

for(const entry of cases)for(const stdin of [false,true])it(`IV-${entry.id} raw integer-token negative zero, stdin=${stdin} — UNRUN`,()=>{
  const raw=transport(entry.initial).replace(/"x121":[^,}]+/,'"x121":-0'),state=JSON.parse(raw);
  expect(raw).toContain('"x121":-0');expect(Object.is(state.x121,-0)).toBe(true);
  const ts=entry.derive(state),run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p06/iv${entry.id}.py`,stdin?'-':raw],{encoding:'utf8',...(stdin?{input:raw}:{})});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
  compare(python,ts,ts,entry.id==='27',state.shift||0,conditioning(ts));
  for(const r of [ts,python])expect(Object.is(r.steps[0].inputs.x121,-0)).toBe(true);
});
