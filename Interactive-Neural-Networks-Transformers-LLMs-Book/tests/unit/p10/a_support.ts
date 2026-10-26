// SOURCE ONLY — UNRUN. No child process/import evaluation during authoring.
import { expect } from 'vitest';
import { transport } from '../p13/float_support';
import { spawnSync } from 'node:child_process';
import type { NumericalResult } from '../../../src/platform/numerics';
import { snapshot, traceFrom } from '../../../src/platform/trace';
import f40 from '../../../fixtures/p10/iv40.json';
import f41 from '../../../fixtures/p10/iv41.json';
import f42 from '../../../fixtures/p10/iv42.json';
import { DEFAULT_IV40, deriveIV40 } from '../../../src/parts/p10/model/iv40';
import { DEFAULT_IV41, deriveIV41 } from '../../../src/parts/p10/model/iv41';
import { DEFAULT_IV42, deriveIV42 } from '../../../src/parts/p10/model/iv42';

export type State = Record<string, number>;
export type Defined = Extract<NumericalResult, {status:'defined'}>;
export const entries = [
  {chapter:40, defaults:DEFAULT_IV40, derive:deriveIV40, fixture:f40},
  {chapter:41, defaults:DEFAULT_IV41, derive:deriveIV41, fixture:f41},
  {chapter:42, defaults:DEFAULT_IV42, derive:deriveIV42, fixture:f42},
];
export const U = 2**-53;
export const K = 4096*U; // Predeclared in D_MATH_REVIEW.md, never fitted to a run.
export function defined(derive: (s:State) => NumericalResult, state:State): Defined {
  const result = derive(state); expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
export function values(result:Defined, id:string): number[] {
  const record = result.tensors.find(t => t.id === id); expect(record,id).toBeDefined();
  return record!.values as number[];
}
export function unavailable(result:NumericalResult, code?:string): void {
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw new Error('Invalid state exposed partial numeric output');
  expect(Object.keys(result)).toEqual(['status','code','reason']);
  expect(typeof result.code).toBe('string');
  if (code) expect(result.code).toBe(code);
  expect(typeof result.reason).toBe('string'); expect(result.reason.length).toBeGreaterThan(0);
}
export function exact(actual:unknown, expected:unknown): void {
  if (typeof expected === 'number') { expect(actual === expected).toBe(true); return; } // arithmetic === includes signed zero.
  if (!expected || typeof expected !== 'object') { expect(actual).toBe(expected); return; }
  expect(actual !== null && typeof actual === 'object').toBe(true);
  expect(Array.isArray(actual)).toBe(Array.isArray(expected));
  expect(Object.keys(actual as object)).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) exact((actual as any)[key],(expected as any)[key]);
}
export function near(actual:number, expected:number, scale=1+Math.abs(expected)): void {
  expect(Number.isFinite(actual) && Number.isFinite(expected)).toBe(true);
  expect(Math.abs(actual-expected)).toBeLessThanOrEqual(K*scale);
}
export function query(chapter:number, state:State, independent=true): any {
  const path = independent ? `oracle/p10/iv${chapter}_decimal.py` : `code/python/p10/iv${chapter}.py`;
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',path,transport(state)],{encoding:'utf8',maxBuffer:8*1024*1024});
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  return JSON.parse(run.stdout);
}
export function numeric(result:any) {
  return {status:result.status,outputs:result.outputs,
    steps:result.steps.map((s:any) => ({id:s.id,inputs:s.inputs,outputs:s.outputs})),
    tensors:result.tensors}; // FULL tensor metadata including provenance and precision.
}
export function compare(actual:any, expected:any, path=''): void {
  if (expected && typeof expected === 'object' && Object.keys(expected).join(',') === 'value,error') {
    const center = Number(expected.value), radius = Number(expected.error)+2*U*Math.abs(center);
    expect(typeof actual,path).toBe('number'); expect(Number.isFinite(actual),path).toBe(true);
    expect(Number.isFinite(center) && Number.isFinite(radius) && radius >= 0,path).toBe(true);
    if (radius === 0) { expect(actual === center,path).toBe(true); return; }
    // A relative radius has no unit floor; tiny nonzero probabilities cannot vanish.
    if (center !== 0 && radius < Math.abs(center)/4) {
      expect(actual !== 0 && Math.sign(actual) === Math.sign(center),path).toBe(true);
      expect(Math.abs((actual-center)/center),path).toBeLessThanOrEqual(radius/Math.abs(center));
    } else expect(Math.abs(actual-center),path).toBeLessThanOrEqual(radius);
    return;
  }
  if (!expected || typeof expected !== 'object') { exact(actual,expected); return; }
  expect(actual !== null && typeof actual === 'object',path).toBe(true);
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) compare(actual[key],expected[key],path ? `${path}.${key}` : key);
}
export function boundaries(defaults:State, derive:(s:State)=>NumericalResult): void {
  for (const key of Object.keys(defaults)) {
    for (const bad of [NaN,Infinity,-Infinity,true,'1',null,undefined]) unavailable(derive({...defaults,[key]:bad} as State),'NONFINITE');
    const missing = {...defaults}; delete missing[key]; unavailable(derive(missing),'INVALID_INPUT');
    const accessor = {...defaults}; let reads=0;
    Object.defineProperty(accessor,key,{enumerable:true,get(){ reads++; throw new Error('Getter must not execute'); }});
    unavailable(derive(accessor),'INVALID_INPUT'); expect(reads).toBe(0);
  }
  for (const invalid of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}])
    unavailable(derive(invalid as State),'INVALID_INPUT');
  exact(derive(Object.assign(Object.create(null),defaults)),derive(defaults));
  exact(derive(Object.fromEntries(Object.entries(defaults).reverse())),derive(defaults));
  const input = {...defaults}, first = defined(derive,input), saved = JSON.stringify(first);
  input[Object.keys(input).at(-1)!] = -1; derive(input); expect(JSON.stringify(first)).toBe(saved);
  const mixed = {...defaults,[Object.keys(defaults)[0]]:NaN}; let mixedReads=0;
  Object.defineProperty(mixed,Object.keys(defaults).at(-1)!,{enumerable:true,get(){ mixedReads++; throw new Error("No accessor read"); }});
  unavailable(derive(mixed),"INVALID_INPUT"); expect(mixedReads).toBe(0);
  const second = defined(derive,defaults);
  expect(first.tensors[0].values).not.toBe(second.tensors[0].values);
  const arrays = first.tensors.flatMap(t => [t.shape,t.axes,t.values]); expect(new Set(arrays).size).toBe(arrays.length);
  const detached = snapshot(first); expect(() => { detached.tensors[0].values[0] = -999; }).toThrow(TypeError); expect(JSON.stringify(first)).toBe(saved);
  const trace = traceFrom(first); const replay = JSON.stringify(trace); derive({...defaults}); expect(JSON.stringify(trace)).toBe(replay);
}

export function schema(chapter:number, state:State, result:Defined): void {
  expect(Object.keys(result)).toEqual(['status','outputs','steps','tensors']);
  const first = chapter === 40 ? ['contextLength','nextID','nextProbability','conditionalNLL','likelihood','receptiveField'] : ['validCount','lossSum','meanNLL','perplexity'];
  expect(Object.keys(result.outputs)).toEqual([...first,...result.steps.flatMap(s=>Object.keys(s.outputs).map(k=>`${s.id}_${k}`))]);
  expect(Object.keys(result.steps[0].inputs)).toEqual(Object.keys(entries.find(e=>e.chapter===chapter)!.fixture.defaultState));
  exact(result.steps[0].inputs,state);
  const positions = chapter === 40 ? Array.from({length:state.T},(_,i)=>i) : chapter === 41 ? [0,1,2].filter(t=>state[`s${t+1}`]!==768) : [0,1,2];
  const ids = ['setup'];
  for (let t=0;t<(chapter===40 ? state.T : 3);t++) {
    if (positions.includes(t)) {
      if (chapter === 42) ids.push(`row_${t}_logits`);
      else ids.push(`row_${t}_input`,...Array.from({length:3},(_,c)=>`row_${t}_affine_${c}`));
      ids.push(`row_${t}_max`,...Array.from({length:3},(_,c)=>`row_${t}_exp_${c}`),`row_${t}_normalize`,...Array.from({length:3},(_,c)=>`row_${t}_probability_${c}`),`row_${t}_argmax`);
      if (chapter !== 40 || t < state.T-1) ids.push(`row_${t}_target`);
      if (chapter === 40 && t < state.T-1) ids.push(`transition_${t}`);
    }
    if (chapter === 41) ids.push(`row_${t}_alignment`);
  }
  if (chapter === 40) ids.push('conditional');
  else ids.push(...positions.map((_,k)=>`reduce_${k}`),'reduction');
  if (chapter === 42) for (let t=0;t<3;t++) for (let c=0;c<3;c++) ids.push(`gradient_${t}_${c}`);
  exact(result.steps.map(s=>s.id),ids);
  expect(result.steps.length).toBe(chapter===40 ? 15*state.T : chapter===41 ? 5+15*positions.length : 47);
  expect(result.tensors.length).toBe(chapter===40 ? state.T===1 ? 20 : 28 : chapter===41 ? 31 : 19);
  expect(new Set(result.tensors.map(t=>t.id)).size).toBe(result.tensors.length);
  for (const tensor of result.tensors) {
    expect(Object.keys(tensor)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);
    expect(tensor.axes.length).toBe(tensor.shape.length); expect(new Set(tensor.axes).size).toBe(tensor.axes.length);
    expect(tensor.shape.every(n=>Number.isInteger(n)&&n>0)).toBe(true);
    expect(tensor.values.length).toBe(tensor.shape.reduce((a,b)=>a*b,1));
    expect(typeof tensor.provenance).toBe('string'); expect(tensor.provenance.length).toBeGreaterThan(0);
    expect(tensor.precision).toBe(tensor.dtype === 'int32' ? 0 : 8);
    for (let i=0;i<tensor.values.length;i++) {
      expect(Object.hasOwn(tensor.values,i)).toBe(true); expect(Number.isFinite(tensor.values[i] as number)).toBe(true);
      if (tensor.dtype === 'int32') expect(Number.isInteger(tensor.values[i])).toBe(true);
    }
  }
  for (const step of result.steps) {
    expect(Object.keys(step)).toEqual(['id','label','equation','explanation','inputs','outputs']);
    for (const text of [step.label,step.equation,step.explanation]) { expect(typeof text).toBe('string'); expect(text.length).toBeGreaterThan(0); }
    for (const value of [...Object.values(step.inputs),...Object.values(step.outputs)]) expect(Number.isFinite(value)).toBe(true);
    for (const [key,value] of Object.entries(step.outputs)) expect(result.outputs[`${step.id}_${key}`] === value).toBe(true);
  }
  if (chapter !== 42) for (const [id,keys] of [
    ['E',['e00','e01','e10','e11']], ['U',['u00','u01','u02','u10','u11','u12']], ['Bias',['b0','b1','b2']],
  ] as [string,string[]][]) keys.forEach((key,i) => { expect(result.steps[0].inputs[key]).toBe(state[key]); expect(values(result,id)[i]).toBe(state[key]); });
  positions.forEach((t,row) => {
    const maximum=result.steps.find(s=>s.id===`row_${t}_max`)!;
    for (let c=0;c<3;c++) {
      const logit=values(result,'Logits')[3*row+c]; expect(maximum.inputs[`z${c}`]).toBe(logit);
      if (chapter===42) {
        const read=result.steps.find(s=>s.id===`row_${t}_logits`)!;
        expect(result.steps[0].inputs[`z${t}${c}`]).toBe(state[`z${t}${c}`]); expect(logit).toBe(state[`z${t}${c}`]); expect(read.inputs[`z${c}`]).toBe(logit); expect(read.outputs[`z${c}`]).toBe(logit);
      } else expect(result.steps.find(s=>s.id===`row_${t}_affine_${c}`)!.outputs.logit).toBe(logit);
    }
  });
  if (chapter === 41) {
    exact(values(result,'ComputedPositions'),positions);
    exact(values(result,'TargetRows'),[state.s1,state.s2,state.s3].map(id=>id===768 ? -1 : [97,98,512].indexOf(id)));
  }
}
