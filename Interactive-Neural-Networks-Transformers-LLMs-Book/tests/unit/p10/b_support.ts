// SOURCE ONLY — every import, child process and assertion remains UNRUN.
import { expect } from 'vitest';
import { transport } from '../p13/float_support';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import type { DefinedTextResult, TextResult, TextState } from '../../../src/parts/p09/model/text';

export type State = TextState;
export type Defined = DefinedTextResult;
export const U = 2**-53;
export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export function exact(actual: unknown, expected: unknown): void {
  if (typeof expected === 'number') { expect(actual === expected).toBe(true); return; }
  if (!expected || typeof expected !== 'object') { expect(actual).toBe(expected); return; }
  expect(actual !== null && typeof actual === 'object').toBe(true);
  expect(Array.isArray(actual)).toBe(Array.isArray(expected));
  expect(Object.keys(actual as object)).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) exact((actual as any)[key], (expected as any)[key]);
}
export function defined(derive: (state: State) => TextResult, state: State): Defined {
  const result = derive(state);
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
export function values(result: Defined, id: string): number[] {
  const tensor = result.tensors.find(t => t.id === id); expect(tensor, id).toBeDefined();
  return tensor!.values as number[];
}
export function unavailable(result: TextResult, code?: string): void {
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw new Error('Unavailable result exposed stale data.');
  exact(Object.keys(result), ['status','code','reason']);
  expect(typeof result.code).toBe('string');
  if (code) expect(result.code).toBe(code);
  expect(typeof result.reason).toBe('string'); expect(result.reason.length).toBeGreaterThan(0);
}
export function query(state: State, independent = true, mathOnly = false): any {
  const path = independent ? 'oracle/p10/iv43_decimal.py' : 'code/python/p10/iv43.py';
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', resolve(ROOT,path), ...(mathOnly ? ['--math'] : []), '-'],
    { cwd:ROOT, input: transport(state), encoding:'utf8', maxBuffer:16*1024*1024 });
  expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0);
  return JSON.parse(run.stdout);
}
export function numeric(result: any): any {
  return {status:result.status, outputs:result.outputs,
    steps:result.steps.map((s:any) => ({id:s.id, inputs:s.inputs, outputs:s.outputs})),
    tensors:result.tensors, texts:result.texts};
}
export function enclose(actual: number, expected: {value:string;error:string}, path = ''): void {
  const center = Number(expected.value), raw = Number(expected.error);
  expect(typeof actual, path).toBe('number'); expect(Number.isFinite(actual), path).toBe(true);
  // Recognize the Decimal spelling before conversion: positive radii can underflow.
  if (/^[+-]?0(?:\.0*)?(?:[eE][+-]?\d+)?$/.test(expected.error)) {
    expect(actual === center, `${path}: exact singleton`).toBe(true); return;
  }
  // Non-singleton conversion allowance; exact copies/zeros never reach this branch.
  const radius = raw*(1+2*U)+2*U*Math.abs(center)+Number.MIN_VALUE;
  expect(Number.isFinite(center) && Number.isFinite(radius) && raw >= 0, path).toBe(true);
  if (center !== 0 && radius < Math.abs(center)/4) {
    expect(actual !== 0 && Math.sign(actual) === Math.sign(center), path).toBe(true);
    expect(Math.abs((actual-center)/center), path).toBeLessThanOrEqual(radius/Math.abs(center));
  } else expect(Math.abs(actual-center), path).toBeLessThanOrEqual(radius);
}
export function compare(actual: any, expected: any, path = '', root: any = actual): void {
  if (expected && typeof expected === 'object' && Object.keys(expected).join(',') === 'winner') {
    const {position,kind,separated} = expected.winner;
    const get = (id:string) => root.tensors.find((t:any)=>t.id===id).values;
    const ids = get('ClassIDs'), logits = get('Logits').slice(position*ids.length,(position+1)*ids.length);
    let row = 0;
    for (let c=1;c<ids.length;c++) if (logits[c] > logits[row]) row = c;
    if (separated >= 0) expect(row, `${path}: separated real winner`).toBe(separated);
    expect(actual, path).toBe(kind==='row' ? row : kind==='id' ? ids[row] : get('P')[position*ids.length+row]);
    return;
  }
  if (expected && typeof expected === 'object' && Object.keys(expected).join(',') === 'value,error') {
    enclose(actual, expected, path); return;
  }
  if (!expected || typeof expected !== 'object') { exact(actual, expected); return; }
  expect(actual !== null && typeof actual === 'object', path).toBe(true);
  expect(Array.isArray(actual), path).toBe(Array.isArray(expected));
  expect(Object.keys(actual), path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) compare(actual[key], expected[key], path ? `${path}.${key}` : key, root);
}
export function computedWinners(result: Defined): void {
  const ids = values(result,'ClassIDs'), z = values(result,'Logits'), p = values(result,'P');
  const rows = values(result,'NextRows'), next = values(result,'NextIDs'), chosen = values(result,'NextProbability');
  for (let t=0;t<rows.length;t++) {
    const logits = z.slice(t*ids.length,(t+1)*ids.length);
    let winner = 0;
    for (let c=1;c<ids.length;c++) if (logits[c] > logits[winner]) winner = c;
    expect(rows[t]).toBe(winner); expect(next[t]).toBe(ids[winner]); expect(chosen[t]).toBe(p[t*ids.length+winner]);
    const step = result.steps.find(s=>s.id===`class_${t}_argmax`)!;
    exact(step.inputs,Object.fromEntries(logits.map((value,c)=>[`z${c}`,value])));
    exact(step.outputs,{nextRow:winner,nextID:ids[winner],nextProbability:p[t*ids.length+winner]});
    for (const [key,value] of Object.entries(step.outputs)) expect(result.outputs[`${step.id}_${key}`]).toBe(value);
  }
  const last = rows.length-1;
  exact([result.outputs.nextRow,result.outputs.nextID,result.outputs.nextProbability],[rows[last],next[last],chosen[last]]);
}
export function schema(result: Defined): void {
  exact(Object.keys(result), ['status','outputs','steps','tensors','texts']);
  exact(Object.keys(result.outputs).slice(0,4), ['validCount','lossSum','meanNLL','perplexity']);
  const summary = ['validCount','lossSum','meanNLL','perplexity','classCount','actualMerges','contextLength','B','D','H','Dk','Dv','hiddenWidth','byteBound','nextRow','nextID','nextProbability','tokenizer_corpusBytes','tokenizer_byteCount','tokenizer_actualMerges','tokenizer_tokenCount','tokenizer_requestedMerges','tokenizer_corpusTokens','tokenizer_eos','tokenizer_byteBound','tokenizer_vocabularyItems','tokenizer_corpusEqual','tokenizer_equal'];
  exact(Object.keys(result.outputs), [...summary,...result.steps.flatMap(s=>Object.keys(s.outputs).map(k=>`${s.id}_${k}`))]);
  const T = result.outputs.contextLength, V = result.outputs.classCount;
  const tokenizerCount = result.steps.filter(s=>s.id.startsWith('tokenizer_')).length;
  expect(result.steps.length).toBe(T*T+46*T+4*T*V+3*V+8+tokenizerCount);
  expect(result.tensors.length).toBe([85,96,104][result.outputs.actualMerges]);
  expect(result.steps.length).toBeLessThanOrEqual(287);
  expect(new Set(result.steps.map(s=>s.id)).size).toBe(result.steps.length);
  expect(new Set(result.tensors.map(t=>t.id)).size).toBe(result.tensors.length);
  for (const step of result.steps) {
    exact(Object.keys(step), ['id','label','equation','explanation','inputs','outputs']);
    for (const text of [step.label,step.equation,step.explanation]) { expect(typeof text).toBe('string'); expect(text.length).toBeGreaterThan(0); }
    for (const value of [...Object.values(step.inputs),...Object.values(step.outputs)]) expect(typeof value === 'number' && Number.isFinite(value)).toBe(true);
    for (const [key,value] of Object.entries(step.outputs)) expect(result.outputs[`${step.id}_${key}`]).toBe(value);
  }
  for (const tensor of result.tensors) {
    exact(Object.keys(tensor), ['id','shape','axes','dtype','values','provenance','precision']);
    expect(tensor.shape.length).toBe(tensor.axes.length);
    expect(new Set(tensor.axes).size).toBe(tensor.axes.length);
    expect(tensor.shape.every(d=>Number.isInteger(d)&&d>0)).toBe(true);
    expect(tensor.values.length).toBe(tensor.shape.reduce((a,b)=>a*b,1));
    expect(typeof tensor.provenance).toBe('string'); expect(tensor.provenance.length).toBeGreaterThan(0);
    expect(tensor.precision).toBe(tensor.dtype==='int32' ? 0 : 8);
    for (let i=0;i<tensor.values.length;i++) {
      expect(Object.hasOwn(tensor.values,i)).toBe(true);
      const value = tensor.values[i];
      if (tensor.dtype==='bool') expect(typeof value).toBe('boolean');
      else { expect(typeof value === 'number' && Number.isFinite(value)).toBe(true); if (tensor.dtype==='int32') expect(Number.isInteger(value)).toBe(true); }
    }
  }
  // These fixed identity stages are exact copies, independently of the envelope.
  for (const id of ['ProjectionX','ProjectionQConcat','ProjectionKConcat','ProjectionVConcat','ProjectionQSplit','ProjectionQHeads','ProjectionKSplit','ProjectionKHeads','ProjectionVSplit','ProjectionVHeads'])
    exact(values(result,id),values(result,'LN1'));
  for (const id of ['ProjectionWQ','ProjectionWK','ProjectionWV','AttentionWO']) exact(values(result,id),[1,0,0,1]);
  for (const id of ['AttentionC','AttentionOutput']) exact(values(result,id),values(result,'AttentionOHeads'));
  const n2=values(result,'LN2'), z=values(result,'Z'), hidden=values(result,'Hidden'), f=values(result,'F');
  for (let t=0;t<T;t++) {
    exact(z.slice(3*t,3*t+3),[n2[2*t],n2[2*t+1],0]);
    exact(hidden.slice(3*t,3*t+3),[Math.max(0,n2[2*t]),Math.max(0,n2[2*t+1]),0]);
    exact(f.slice(2*t,2*t+2),hidden.slice(3*t,3*t+2));
    for (const prefix of ['ln1','ln2']) for (let d=0;d<2;d++) {
      const output=result.steps.find(s=>s.id===`${prefix}_${t}_feature_${d}`)!.outputs;
      exact([output.scaled,output.value],[output.normalized,output.normalized]);
    }
  }
  const setup=result.steps.find(s=>s.id==='setup')!.inputs;
  for (const [id,keys] of [
    ['E',Array.from({length:10},(_,i)=>`e${Math.floor(i/2)}${i%2}`)],
    ['U',Array.from({length:10},(_,i)=>`u${Math.floor(i/5)}${i%5}`)], ['Bias',Array.from({length:5},(_,i)=>`b${i}`)],
  ] as [string,string[]][]) keys.forEach((key,i)=>expect(values(result,id)[i]).toBe(setup[key]));
  computedWinners(result);
}
export function boundaries(defaults: State, derive: (state:State)=>TextResult): void {
  for (const key of Object.keys(defaults)) {
    const code = key==='text' ? 'INVALID_INPUT' : 'NONFINITE';
    for (const bad of [NaN,Infinity,-Infinity,true,null,undefined,{},[]]) unavailable(derive({...defaults,[key]:bad} as State),code);
    if (key!=='text') unavailable(derive({...defaults,[key]:'1'}),'NONFINITE');
    const missing = {...defaults}; delete missing[key]; unavailable(derive(missing),'INVALID_INPUT');
    const accessor = {...defaults}; let reads = 0;
    Object.defineProperty(accessor,key,{enumerable:true,get(){reads++;throw new Error('Getter must not execute');}});
    unavailable(derive(accessor),'INVALID_INPUT'); expect(reads).toBe(0);
  }
  for (const bad of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}])
    unavailable(derive(bad as State),'INVALID_INPUT');
  exact(derive(Object.assign(Object.create(null),defaults)),derive(defaults));
  exact(derive(Object.fromEntries(Object.entries(defaults).reverse())),derive(defaults));
}
export function immutable(defaults: State, derive:(state:State)=>TextResult): void {
  const input = {...defaults}, first = defined(derive,input), saved = JSON.stringify(first);
  input.text = 'b'; derive(input); expect(JSON.stringify(first)).toBe(saved);
  const arrays = first.tensors.flatMap(t=>[t.shape,t.axes,t.values]);
  expect(new Set(arrays).size).toBe(arrays.length);
  const visit = (value:any): void => {
    if (value && typeof value==='object') { expect(Object.isFrozen(value)).toBe(true); Object.values(value).forEach(visit); }
  };
  visit(first);
  const second = defined(derive,defaults);
  expect(first.tensors[0].values).not.toBe(second.tensors[0].values);
  expect(()=>{ (first.tensors[0].values as number[])[0]=-999; }).toThrow(TypeError);
  expect(()=>{ first.texts.input='mutated'; }).toThrow(TypeError);
  expect(JSON.stringify(first)).toBe(saved);
}
