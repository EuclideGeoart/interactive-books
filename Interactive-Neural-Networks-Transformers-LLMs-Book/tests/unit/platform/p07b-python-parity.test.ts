import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { clone, transport } from '../p13/float_support';
import f32 from '../../../fixtures/p07/iv32.json';
import f33 from '../../../fixtures/p07/iv33.json';
import { values } from '../p07/b_support';
import type { NumericalResult } from '../../../src/platform/numerics';
import { DEFAULT_IV32, deriveIV32 } from '../../../src/parts/p07/model/iv32';
import { DEFAULT_IV33, deriveIV33 } from '../../../src/parts/p07/model/iv33';
type Defined = Extract<NumericalResult, { status: 'defined' }>;

// Integer choices/indices are VALUE; floating operands and exact copies are WORD.
function valueField(path: string) {
  return /^tensors\.\d+\.(shape\.\d+|precision)$/.test(path) || /^(outputs|steps\.\d+\.(inputs|outputs))\./.test(path)
    && /^(B|T|D|H|Dk|Dv|M|F|b|t|d|e|f|h|i|j|m|mode|residual|valid\d|allowed\d|features|elements|feature|concatFeature|sourceOffset|destinationOffset)$/.test(path.split('.').at(-1)!.replace(/^setup_/,''));
}
function fault(r: any, code: string) {
  expect(Object.keys(r)).toEqual(['status','code','reason']); expect(r.status).toBe('unavailable'); expect(r.code).toBe(code);
  expect(typeof r.reason).toBe('string'); expect(r.reason.trim().length).toBeGreaterThan(0);
}

function conditioning(r: any, state: Record<string, number>) {
  const tensor = (id: string) => r.tensors.find((t: any) => t.id === id);
  const magnitude = (id: string) => Math.max(0, ...tensor(id).values.map((v: number) => Math.abs(v)));
  function columnGain(id: string) {
    const t = tensor(id), [rows, columns] = t.shape;
    return Math.max(...Array.from({ length: columns }, (_, c) => Array.from({ length: rows }, (_, row) => Math.abs(t.values[row * columns + c])).reduce((a, b) => a + b, 0)));
  }
  const n1 = Math.max(Math.abs(state.n1gamma0), Math.abs(state.n1gamma1)) / Math.sqrt(state.n1epsilon);
  const n2 = Math.max(Math.abs(state.n2gamma0), Math.abs(state.n2gamma1)) / Math.sqrt(state.n2epsilon);
  const score = Math.sqrt(state.Dk) * (columnGain('AttnWQ') * magnitude('AttnKHeads') + columnGain('AttnWK') * magnitude('AttnQHeads'));
  const attention = columnGain('AttnWO') * (columnGain('AttnWV') + .5 * state.T * magnitude('AttnVHeads') * score);
  const ffn = columnGain('W1') * columnGain('W2');
  // LN infinity gain <= max|gamma|/sqrt(epsilon); softmax row gain <=1/2;
  // ReLU is 1-Lipschitz. Extra ones retain local arithmetic/identity paths.
  const chain = (1 + n1) * (1 + attention) * (1 + n2) * (1 + ffn);
  const allowed = tensor('Attnallowed');
  const logits = tensor('Attnlogits');
  const translated = Math.max(0, ...logits.values.filter((_: number, i: number) => allowed.values[i]).map((v: number) => Math.abs(v)));
  const V = tensor('AttnVHeads'), WO = tensor('AttnWO'), [B, H, T, F] = V.shape;
  let headL1 = 0, outputL1 = 0;
  for (let b = 0; b < B; b++) {
    for (let h = 0; h < H; h++) for (let f = 0; f < F; f++) {
      let sum = 0; for (let j = 0; j < T; j++) sum += Math.abs(V.values[((b * H + h) * T + j) * F + f]);
      headL1 = Math.max(headL1, sum);
    }
    for (let d = 0; d < 2; d++) {
      let sum = 0;
      for (let h = 0; h < H; h++) for (let f = 0; f < F; f++) for (let j = 0; j < T; j++)
        sum += Math.abs(V.values[((b * H + h) * T + j) * F + f]) * Math.abs(WO.values[(h * F + f) * 2 + d]);
      outputL1 = Math.max(outputL1, sum);
    }
  }
  // Absolute deltaP uses UNWEIGHTED key-value/WO L1 sums. The actual second
  // norm's centered values bound its saved square/statistic sensitivities too.
  const n2Envelope = (1 + 8 * magnitude('N2Centered')) * (1 + 1 / Math.sqrt(state.n2epsilon))
    * (1 + Math.max(Math.abs(state.n2gamma0), Math.abs(state.n2gamma1)));
  const shiftGain = Math.max(1, T * T, headL1, outputL1) * (1 + n2Envelope)
    * (1 + columnGain('W1')) * (1 + columnGain('W2'));
  return { chain: Math.max(1, chain), translated, shiftGain };
}
function exactField(path: string, r: any) {
  if (/^outputs\.(B|T|H|Dk|Dv|M|setup_.*)$/.test(path)) return true;
  const step = path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
  if (step) {
    const id = r.steps[Number(step[1])].id, key = step[3];
    if (id === 'setup') return true;
    if (step[2] === 'inputs' && /^(b|t|d|m|h|i|j|Dk|F|H|T|B|features|elements|feature|concatFeature|sourceOffset|destinationOffset|mode|shift|epsilon|gamma|beta|bias|w\d|allowed\d)$/.test(key)) return true;
    if (/^n1_/.test(id) && id.endsWith('_statistics')) return step[2] === 'inputs' || key !== 'denominator';
  }
  const t = path.match(/^tensors\.(\d+)\.(.+)$/);
  return !!t && (t[2].startsWith('shape.') || t[2] === 'precision' || t[2].startsWith('values.') && ['X', 'N1Gamma', 'N1Beta', 'N2Gamma', 'N2Beta', 'AttnWQ', 'AttnWK', 'AttnWV', 'AttnWO', 'W1', 'b1', 'W2', 'b2'].includes(r.tensors[Number(t[1])].id));
}
function affectedStep(id: string) { return /^(attn_(row_|head_mix_|concat_|output_)|r1_|n2_|ffn_|r2_)/.test(id); }
function shifted(path: string, r: any) {
  if (/^outputs\.(y\d|r1\d|n2\d|ff_|attn_(p\d|oh\d|c\d|y\d))/.test(path)) return true;
  const step = path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
  if (step) return affectedStep(r.steps[Number(step[1])].id);
  if (path.startsWith('outputs.')) return r.steps.some((s: any) => affectedStep(s.id) && path.startsWith(`outputs.${s.id}_`));
  const t = path.match(/^tensors\.(\d+)\.values\./);
  return !!t && ['Attnlogits', 'Attnprobabilities', 'AttnOHeads', 'AttnC', 'AttnY', 'R1', 'N2Mean', 'N2Variance', 'N2Denominator', 'N2Centered', 'N2Normalized', 'N2', 'Z', 'Hidden', 'F', 'Y'].includes(r.tensors[Number(t[1])].id);
}
function probability(path: string, r: any) {
  if (/^outputs\.attn_p\d/.test(path) || /^outputs\.attn_row_\d_\d_\d_p\d$/.test(path)) return true;
  const step = path.match(/^steps\.(\d+)\.(inputs|outputs)\.p\d$/);
  if (step) { const id = r.steps[Number(step[1])].id; return step[2] === 'outputs' ? id.startsWith('attn_row_') : id.startsWith('attn_head_mix_'); }
  const tensor = path.match(/^tensors\.(\d+)\.values\./);
  return !!tensor && r.tensors[Number(tensor[1])].id === 'Attnprobabilities';
}
// Predeclared conditioned full-chain budget, reviewed with actual matrix/norm gains.
// This is engineering acceptance source, not a universal directed-rounding proof.
function compare(a: any, e: any, r: any, exact: boolean, shift: number, c: { chain: number; translated: number; shiftGain: number }, path = '') {
  if (typeof e === 'number') {
    expect(typeof a, path).toBe('number'); expect(Number.isFinite(a), path).toBe(true);
    if (valueField(path)) { expect(a === e, path).toBe(true); return; }
    if (exact || exactField(path, r)) { expect(Object.is(a,e), path).toBe(true); return; }
    // Native cancellation keeps its original budget; exact copies/zeros are checked within each backend.
    if (a === e) { expect(a === e, path).toBe(true); return; }
    const isP = probability(path, r);
    if (isP && e === 0) { expect(a === 0, path).toBe(true); return; }
    const base = 8192 * Number.EPSILON, translated = shift !== 0 && shifted(path, r);
    const extra = translated ? 128 * Number.EPSILON + 8 * Number.EPSILON * (1 + c.translated) : 0;
    const budget = base * c.chain + extra * (isP ? 1 : c.shiftGain), scale = Math.max(Math.abs(a), Math.abs(e));
    if (isP && e !== 0 && Math.abs(e) < 1e-12) { expect(a !== 0, path).toBe(true); expect(Math.abs(a - e), path).toBeLessThanOrEqual(budget * Math.abs(e)); }
    else expect(Math.abs(a - e), path).toBeLessThanOrEqual(budget * Math.max(1, scale));
    return;
  }
  if (/^(steps\.\d+\.(label|equation|explanation)|tensors\.\d+\.provenance)$/.test(path)) {
    for (const text of [a,e]) { expect(typeof text,path).toBe('string'); expect(text.trim().length,path).toBeGreaterThan(0); }
    return; // Signed numeric contracts permit language-local narration/provenance.
  }
  if (e === null || typeof e !== 'object') { expect(a, path).toBe(e); return; }
  expect(Array.isArray(a), path).toBe(Array.isArray(e)); expect(Object.keys(a), path).toEqual(Object.keys(e));
  for (const key of Object.keys(e)) compare(a[key], e[key], r, exact, shift, c, path ? `${path}.${key}` : key);
}

function copyWords(r: Defined) {
  const word=(a:unknown,e:unknown,id:string)=>expect(Object.is(a,e),id).toBe(true),T=r.outputs.T,block=r.tensors.some(t=>t.id==='N2');
  for(const s of r.steps){
    for(const [key,value] of Object.entries(s.outputs))if(!valueField(`outputs.${s.id}_${key}`))word(r.outputs[`${s.id}_${key}`],value,`${s.id} flattened ${key}`);
    if('sourceValue' in s.inputs)word(s.outputs.value,s.inputs.sourceValue,`${s.id} unchanged permutation/concat copy`);
    const a=s.inputs,o=s.outputs;
    if(s.id.startsWith('ffn_hidden_'))word(values(r,'Z')[(a.b*T+a.t)*3+a.m],o.preactivation,`${s.id} Z copy`);
    if(s.id.startsWith('ffn_relu_')){
      word(a.preactivation,values(r,'Z')[(a.b*T+a.t)*3+a.m],`${s.id} saved input`);
      if(a.preactivation<=0)word(o.activation,0,`${s.id} literal ReLU zero`);
      word(values(r,'Hidden')[(a.b*T+a.t)*3+a.m],o.activation,`${s.id} Hidden copy`);
    }
    if(s.id.startsWith('ffn_output_')){
      word(o.sum,o.running2,`${s.id} saved sum`);word(values(r,'F')[(a.b*T+a.t)*2+a.d],o.value,`${s.id} F copy`);
      for(let m=0;m<3;m++)word(a[`h${m}`],values(r,'Hidden')[(a.b*T+a.t)*3+m],`${s.id} hidden input copy`);
    }
    if(s.id.startsWith('attn_row_'))for(let j=0;j<T;j++)if(!a[`allowed${j}`]){word(o[`term${j}`],0,`${s.id} forbidden term`);word(o[`p${j}`],0,`${s.id} forbidden probability`);}
  }
  for(const [id,prefix] of [['Z',block?'ff_pre':'pre'],['Hidden',block?'ff_h':'h'],['F',block?'ff_f':'f'],...(block?[['N1','n1'],['R1','r1'],['N2','n2'],['Y','y']]:[])]){
    const width=id==='Z'||id==='Hidden'?3:2;
    values(r,id).forEach((value,n)=>word(r.outputs[`${prefix}${Math.floor(n/(T*width))}${Math.floor(n/width)%T}${n%width}`],value,`${id} alias ${n}`));
  }
}

const signedZeroPatches=[{T:1,x000:1,x001:1,x121:-0,f100:-0,f110:-0,fb10:-0}];
const cases = [
  { id: '32', initial: DEFAULT_IV32, derive: deriveIV32, bad:f32.badPatches,patches: [{}, { B: 2, T: 1 }, { B: 2, T: 2, f100: -.5, f112: 1.5, f201: .25, fb10: -.25, fb21: .5 }, { T: 1, x000: 0, x001: 0 }, { T: 1, x000: -2, x001: 3 }] },
  { id: '33', initial: DEFAULT_IV33, derive: deriveIV33, bad:[...f33.badPatches,...f33.fullyMaskedPatches],patches: [{}, { B: 2, T: 1 }, { H: 1, Dk: 2, Dv: 2 }, { B: 2, T: 2, Dk: 2, Dv: 2, n1gamma0: .5, n1beta1: .25, n2gamma1: -.5, wq001: .5, wk110: -.5, f201: .5 }, { mode: 0 }, { mode: 2, valid2: 0 }, { mode: 3, valid1: 0 }, { shift: 10000 }, { shift: -10000 }, { mode: 3, valid0: 0 }, { n1epsilon: 0 }] },
];
describe('Part VII B complete canonical Python/TS numeric records — UNRUN', () => {
  for (const entry of cases) for (const [index, patch] of [...entry.patches,...entry.bad,...signedZeroPatches].entries()) it(`IV-${entry.id} case ${index}`, () => {
    const state = { ...entry.initial, ...patch } as Record<string, number>;
    if(signedZeroPatches.some(signed=>signed===patch)&&'mode' in state)state.mode=-0;
    const ts=entry.derive(state);
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', `code/python/p07/iv${entry.id}.py`, transport(state)], { encoding: 'utf8' });
    expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);
    expect(python.status).toBe(ts.status);
    if(entry.bad.some(bad=>bad===patch))expect(ts.status).toBe('unavailable');
    if(signedZeroPatches.some(signed=>signed===patch)){expect(ts.status).toBe('defined');expect(python.status).toBe('defined');}
    if(ts.status==='unavailable'){fault(ts,ts.code);fault(python,ts.code);expect(python.code).toBe(ts.code);expect(python.reason).toBeTruthy();if(ts.code==='FULLY_MASKED_ROW')expect(python.reason).toBe(ts.reason);return;}
    const expected = ts, exact = entry.id === '32';
    compare(python, expected, expected, exact, state.shift || 0, exact ? { chain: 1, translated: 0, shiftGain: 1 } : conditioning(expected, state));
    for(const r of [ts,python])copyWords(r);
    if(signedZeroPatches.some(signed=>signed===patch)){
      for(const r of [ts,python]){expect(Object.is(r.steps[0].inputs.x121,-0)).toBe(true);expect(Object.is(r.outputs.ffn_hidden_0_0_0_product0,-0)).toBe(true);}
    }
  });
});

for(const entry of cases){
  const program=`code/python/p07/iv${entry.id}.py`,wire=transport(entry.initial);
  for(const mode of ['argv','stdin','default'])it(`IV-${entry.id} complete ${mode} CLI record — UNRUN`,()=>{
    const state={...entry.initial,...(mode==='default'?{}:{T:1})} as Record<string,number>,ts=entry.derive(state);
    const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',program,...(mode==='default'?[]:[mode==='stdin'?'-':transport(state)])],{encoding:'utf8',...(mode==='stdin'?{input:transport(state)}:{})});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
    if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
    compare(python,ts,ts,entry.id==='32',state.shift||0,entry.id==='32'?{chain:1,translated:0,shiftGain:1}:conditioning(ts,state));copyWords(ts);copyWords(python);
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

it('IV-33 beta-isolated non-probability tiny FFN value and copy/zero rejection — UNRUN',()=>{
  const tiny=1e-20,state={...DEFAULT_IV33,T:1,n2gamma0:0,n2gamma1:0,n2beta0:tiny,n2beta1:0,f200:1,f220:0},ts=deriveIV33(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E','code/python/p07/iv33.py',transport(state)],{encoding:'utf8'});
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
    const python=JSON.parse(run.stdout);expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
  compare(python,ts,ts,false,0,conditioning(ts,state));
  for(const r of [ts,python as Defined]){
    // gamma=0 isolates beta; both affine selections keep tiny exactly, with no native cancellation.
    expect(Object.is(values(r,'N2')[0],tiny)).toBe(true);expect(Object.is(values(r,'F')[0],tiny)).toBe(true);expect(Object.is(r.outputs.ff_f000,tiny)).toBe(true);copyWords(r);
    const erased=clone(r);erased.tensors.find(t=>t.id==='F')!.values[0]=0;expect(()=>copyWords(erased)).toThrow();
    const copy=clone(r),s=copy.steps.find(s=>s.id==='attn_concat_0_0_0_0')!;s.outputs.value+=1;copy.outputs[`${s.id}_value`]=s.outputs.value;expect(()=>copyWords(copy)).toThrow();
    const zero=clone(r),relu=zero.steps.find(s=>s.id==='ffn_relu_0_0_1')!;expect(Object.is(relu.outputs.activation,0)).toBe(true);relu.outputs.activation=-0;zero.outputs[`${relu.id}_activation`]=-0;expect(()=>copyWords(zero)).toThrow();
  }
});

for(const entry of cases)for(const stdin of [false,true])it(`IV-${entry.id} raw integer-token negative zero, stdin=${stdin} — UNRUN`,()=>{
  const raw=transport(entry.initial).replace(/"x121":[^,}]+/,'"x121":-0'),state=JSON.parse(raw);
  expect(raw).toContain('"x121":-0');expect(Object.is(state.x121,-0)).toBe(true);
  const ts=entry.derive(state),run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p07/iv${entry.id}.py`,stdin?'-':raw],{encoding:'utf8',...(stdin?{input:raw}:{})});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
  compare(python,ts,ts,entry.id==='32',state.shift||0,entry.id==='32'?{chain:1,translated:0,shiftGain:1}:conditioning(ts,state));
  for(const r of [ts,python])expect(Object.is(r.steps[0].inputs.x121,-0)).toBe(true);
});

for(const allNegative of [false,true])it(`IV-33 LN1/projection zero maximum and shifted WORD roles, allNegative=${allNegative} — UNRUN`,()=>{
  const state={...DEFAULT_IV33,B:1,T:2,H:1,Dk:1,Dv:1,mode:0,shift:-0,
    x000:3,x001:1,x010:1,x011:3,n1gamma0:1,n1gamma1:1,n1beta0:1,n1beta1:1,n1epsilon:3,
    wq000:-0,wq100:-0,wk000:1,wk100:allNegative?1:-1},ts=deriveIV33(state);
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E','code/python/p07/iv33.py',transport(state)],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
  compare(python,ts,ts,false,state.shift,conditioning(ts,state));
  for(const r of [ts,python as Defined]){
    copyWords(r);
    // Establish sign premises from actual LN records; no exact sqrt(4)/libm premise.
    const n1=values(r,'N1'),keys=values(r,'AttnKHeads');
    expect(n1).toHaveLength(4);for(const value of n1)expect(value).toBeGreaterThan(0);
    expect(values(r,'N1Denominator')).toHaveLength(2);
    for(const den of values(r,'N1Denominator')){expect(den).toBeGreaterThan(1);expect(den).toBeLessThan(3);}
    expect(n1[0]).toBeGreaterThan(n1[1]);expect(n1[2]).toBeLessThan(n1[3]);
    expect(keys).toHaveLength(2);expect(keys[0]).toBeGreaterThan(0);if(allNegative)expect(keys[1]).toBeGreaterThan(0);else expect(keys[1]).toBeLessThan(0);
    expect(values(r,'AttnX')).toEqual(n1);expect(values(r,'AttnQHeads')).toHaveLength(2);
    for(const q of values(r,'AttnQHeads'))expect(Object.is(q,-0)).toBe(true);
    for(let i=0;i<2;i++){
      const q=r.steps.find(s=>s.id===`attn_project_Q_0_${i}_0_0`)!;
      expect([q.inputs.x0,q.inputs.x1]).toEqual(n1.slice(2*i,2*i+2));
      for(const key of ['product0','product1','value'])expect(Object.is(q.outputs[key],-0),key).toBe(true);
      const k=r.steps.find(s=>s.id===`attn_project_K_0_${i}_0_0`)!;
      expect([k.inputs.x0,k.inputs.x1]).toEqual(n1.slice(2*i,2*i+2));expect(Object.is(k.outputs.value,keys[i])).toBe(true);
      for(const id of ['Attnraw','Attnscores','Attnlogits']){
        const words=values(r,id);expect(words).toHaveLength(4);
        expect(Object.is(words[2*i],-0),id).toBe(true);expect(Object.is(words[2*i+1],allNegative?-0:0),id).toBe(true);
      }
      const row=r.steps.find(s=>s.id===`attn_row_0_0_${i}`)!;
      expect([row.inputs.allowed0,row.inputs.allowed1]).toEqual([1,1]);expect(Object.is(row.inputs.shift,-0)).toBe(true);
      expect(Object.is(row.inputs.score0,-0)).toBe(true);expect(Object.is(row.inputs.score1,allNegative?-0:0)).toBe(true);
      // TS convention: allowed +0 wins a zero tie; an all-negative-zero maximum stays -0.
      for(const [key,word] of [['max',allNegative?-0:0],['shifted0',allNegative?0:-0],['shifted1',0]] as const){
        expect(Object.is(row.outputs[key],word),`${row.id}.${key}`).toBe(true);
        expect(Object.is(r.outputs[`${row.id}_${key}`],word),`${row.id} flattened ${key}`).toBe(true);
      }
    }
  }
});

it('IV-33 actual oracle expectation captures raw -0 before Decimal conversion — UNRUN',()=>{
  const raw=transport(DEFAULT_IV33).replace(/"x121":[^,}]+/,'"x121":-0'),decoded=JSON.parse(raw);
  expect(Object.is(decoded.x121,-0)).toBe(true);
  const capture=String.raw`
import math, runpy, sys
from pathlib import Path
path, raw = sys.argv[1:]
seen = []
def capture(frame, event, arg):
    if event == "call" and frame.f_code.co_name == "expectation" and Path(frame.f_code.co_filename).resolve() == Path(path).resolve():
        value = frame.f_locals["state"]["x121"]
        assert type(value) is float and math.copysign(1.0, value) < 0, "raw -0 lost before expectation"
        seen.append(True)
sys.argv = [path, raw]
sys.setprofile(capture)
try:
    runpy.run_path(path, run_name="__main__")
finally:
    sys.setprofile(None)
assert seen == [True], "actual query expectation was not captured exactly once"
`;
  const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E','-c',capture,'oracle/p07/iv33_decimal.py',raw],{encoding:'utf8'});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const expectation=JSON.parse(run.stdout);
  expect(expectation.Y).toHaveLength(DEFAULT_IV33.B*DEFAULT_IV33.T*2);
  expect(Object.keys(expectation)).toContain('N1Records');
});
