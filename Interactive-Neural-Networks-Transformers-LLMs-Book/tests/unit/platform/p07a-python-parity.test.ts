import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { transport } from '../p13/float_support';
import f30 from '../../../fixtures/p07/iv30.json';
import f31 from '../../../fixtures/p07/iv31.json';
import { DEFAULT_IV30, deriveIV30 } from '../../../src/parts/p07/model/iv30';
import { DEFAULT_IV31, deriveIV31 } from '../../../src/parts/p07/model/iv31';

// Integer choices/indices are VALUE; floating operands and exact copies are WORD.
function valueField(path: string) {
  return /^tensors\.\d+\.(shape\.\d+|precision)$/.test(path) || /^(outputs|steps\.\d+\.(inputs|outputs))\./.test(path)
    && /^(B|T|D|H|Dk|Dv|M|F|b|t|d|e|f|h|i|j|m|mode|residual|valid\d|allowed\d|features|elements|feature|concatFeature|sourceOffset|destinationOffset)$/.test(path.split('.').at(-1)!.replace(/^setup_/,''));
}
function fault(r: any, code: string) {
  expect(Object.keys(r)).toEqual(['status','code','reason']); expect(r.status).toBe('unavailable'); expect(r.code).toBe(code);
  expect(typeof r.reason).toBe('string'); expect(r.reason.trim().length).toBeGreaterThan(0);
}

function exactField(path: string, record: any) {
  if (/^outputs\.(B|T|epsilon|setup_.*|mu\d\d|var\d\d|ms\d\d)$/.test(path)) return true;
  const step = path.match(/^steps\.(\d+)\.(inputs|outputs)\.(.+)$/);
  if (step) {
    const id = record.steps[Number(step[1])].id, key = step[3];
    if (id === 'setup') return true;
    if (id.endsWith('_statistics')) return step[2] === 'inputs' || key !== 'denominator';
    if (step[2] === 'inputs') return key !== 'denominator';
  }
  const tensor = path.match(/^tensors\.(\d+)\.(.+)$/);
  return !!tensor && (tensor[2].startsWith('shape.') || tensor[2] === 'precision' || tensor[2].startsWith('values.') && ['X', 'gamma', 'beta', 'mean', 'variance', 'centered', 'meanSquare'].includes(record.tensors[Number(tensor[1])].id));
}
// Fixed conditioned cases: exact dyadic/algebraic records; 512eps for sqrt/division
// chains, with relative-only tiny nonzero comparisons. No tolerance fitting or run.
function compare(actual: any, expected: any, record: any, exact: boolean, path = '') {
  if (typeof expected === 'number') {
    expect(typeof actual, path).toBe('number'); expect(Number.isFinite(actual), path).toBe(true);
    if (valueField(path)) { expect(actual === expected, path).toBe(true); return; }
    if (exact || exactField(path, record) || expected === 0 || actual === expected) { expect(Object.is(actual, expected), path).toBe(true); return; }
    const scale = Math.max(Math.abs(actual), Math.abs(expected)), budget = 512 * Number.EPSILON;
    if (scale < 1e-12) { expect(actual !== 0, path).toBe(true); expect(Math.abs(actual - expected), path).toBeLessThanOrEqual(budget * scale); }
    else expect(Math.abs(actual - expected), path).toBeLessThanOrEqual(budget * Math.max(1, scale));
    return;
  }
  if (/^(steps\.\d+\.(label|equation|explanation)|tensors\.\d+\.provenance)$/.test(path)) {
    for (const text of [actual,expected]) { expect(typeof text,path).toBe('string'); expect(text.trim().length,path).toBeGreaterThan(0); }
    return; // Signed numeric contracts permit language-local narration/provenance.
  }
  if (expected === null || typeof expected !== 'object') { expect(actual, path).toBe(expected); return; }
  expect(Array.isArray(actual), path).toBe(Array.isArray(expected)); expect(Object.keys(actual), path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) compare(actual[key], expected[key], record, exact, path ? `${path}.${key}` : key);
}
const signedZeroPatches=[{T:1,x000:-0,x001:-0,x121:-0}];
const cases = [
  { id: '30', initial: DEFAULT_IV30, derive: deriveIV30, bad:f30.badPatches,patches: [{}, { residual: 0 }, { B: 2, T: 1 }, { B: 2, T: 2, w00: -.5, w01: 1.5, w10: .25, w11: -.75, b0: .5, b1: -.25, g000: -1, g111: .5 }, { w00: -1, w01: 0, w10: 0, w11: -1 }, { w00: 1, w01: 0, w10: 0, w11: 1 }] },
  { id: '31', initial: DEFAULT_IV31, derive: deriveIV31, bad:f31.badPatches,patches: [{}, { B: 2, T: 2 }, { T: 1, x000: 0, x001: 0 }, { T: 1, x000: 2, x001: 2, beta0: .5, beta1: -.5 }, { gamma0: -.5, gamma1: 2, beta0: .25, beta1: -.5, epsilon: 1e-8 }, { T: 1, gamma0: 1e-13, gamma1: 1e-13 }, { T: 1, x000: -3, x001: 1, epsilon: .25 }, { epsilon: 0 }] },
];
describe('Part VII A complete canonical Python/TS record parity — UNRUN', () => {
  for (const entry of cases) for (const [index, patch] of [...entry.patches,...entry.bad,...signedZeroPatches].entries()) it(`IV-${entry.id} case ${index}`, () => {
    const state = { ...entry.initial, ...patch } as Record<string, number>, ts = entry.derive(state);
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', `code/python/p07/iv${entry.id}.py`, transport(state)], { encoding: 'utf8' });
    expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0);
    const python=JSON.parse(run.stdout); expect(python.status).toBe(ts.status);
    if(entry.bad.some(bad=>bad===patch))expect(ts.status).toBe('unavailable');
    if(signedZeroPatches.some(signed=>signed===patch)){expect(ts.status).toBe('defined');expect(python.status).toBe('defined');}
    if(ts.status==='unavailable'){fault(ts,ts.code);fault(python,ts.code);expect(python.code).toBe(ts.code);expect(python.reason).toBeTruthy();if(ts.code==='FULLY_MASKED_ROW')expect(python.reason).toBe(ts.reason);return;}
    const expected = ts; compare(python, expected, expected, entry.id === '30');
    if(signedZeroPatches.some(signed=>signed===patch)){
      for(const r of [ts,python]){expect(Object.is(r.steps[0].inputs.x121,-0)).toBe(true);expect(Object.is(entry.id==='30'?r.outputs.branch_0_0_0_product0:r.outputs.rms_0_0_feature_0_value,-0)).toBe(true);}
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
    compare(python,ts,ts,entry.id==='30');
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

for(const entry of cases)for(const stdin of [false,true])it(`IV-${entry.id} raw integer-token negative zero, stdin=${stdin} — UNRUN`,()=>{
  const raw=transport(entry.initial).replace(/"x121":[^,}]+/,'"x121":-0'),state=JSON.parse(raw);
  expect(raw).toContain('"x121":-0');expect(Object.is(state.x121,-0)).toBe(true);
  const ts=entry.derive(state),run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E',`code/python/p07/iv${entry.id}.py`,stdin?'-':raw],{encoding:'utf8',...(stdin?{input:raw}:{})});
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  const python=JSON.parse(run.stdout);
  expect(ts.status).toBe('defined');expect(python.status).toBe('defined');
  if(ts.status!=='defined')throw new Error('Expected a complete defined record.');
  compare(python,ts,ts,entry.id==='30');
  for(const r of [ts,python])expect(Object.is(r.steps[0].inputs.x121,-0)).toBe(true);
});
