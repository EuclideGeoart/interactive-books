// SOURCE ONLY — imports, assertions and subprocesses are all UNRUN under the hold.
import { expect } from 'vitest';
import { transport } from '../p13/float_support';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import type { NumericalResult, StepRecord, TensorRecord } from '../../../src/platform/numerics';
import type { TextResult, TextState } from '../../../src/parts/p09/model/text';

export type State = TextState;
export type Result = NumericalResult | TextResult;
export type Defined = Extract<Result, {status:'defined'}>;
export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export const U = 2**-53;
export type Envelope = {value:string; error:string};
export function exact(actual: any, expected: any): void {
  if (typeof expected === 'number') { expect(actual === expected).toBe(true); return; }
  if (!expected || typeof expected !== 'object') { expect(actual).toBe(expected); return; }
  expect(actual !== null && typeof actual === 'object').toBe(true);
  expect(Array.isArray(actual)).toBe(Array.isArray(expected));
  expect(Object.keys(actual)).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) exact(actual[key], expected[key]);
}
export function defined(result: Result): Defined {
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
export function values(result: Defined, id: string): number[] {
  const record = result.tensors.find(item => item.id === id);
  expect(record, id).toBeDefined();
  return record!.values as number[];
}
export function step(result: Defined, id: string): StepRecord {
  const record = result.steps.find(item => item.id === id);
  expect(record, id).toBeDefined(); return record!;
}
export function unavailable(result: Result, code?: string): void {
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw new Error('Unavailable input exposed a successful record.');
  exact(Object.keys(result), ['status','code','reason']);
  expect(typeof result.code).toBe('string');
  if (code) expect(result.code).toBe(code);
  expect(typeof result.reason).toBe('string'); expect(result.reason.trim().length).toBeGreaterThan(0);
}
export function python(args:string[], input?:string, cwd=ROOT): string {
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E',...args],
    {cwd,input,encoding:'utf8',maxBuffer:16*1024*1024});
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  return run.stdout.trim();
}
export function query(chapter:44|45, state:unknown, independent=true, mathOnly=false): any {
  const path = independent ? `oracle/p11/iv${chapter}_decimal.py` : `code/python/p11/iv${chapter}.py`;
  return JSON.parse(python([resolve(ROOT,path),...(mathOnly ? ['--math'] : []),'-'],transport(state)));
}
export function numeric(result:any):any {
  const record:any = {status:result.status,outputs:result.outputs,
    steps:result.steps.map((item:StepRecord)=>({id:item.id,inputs:item.inputs,outputs:item.outputs})),tensors:result.tensors};
  if (Object.hasOwn(result,'texts')) record.texts=result.texts;
  return record;
}
export const decimalZero = (value:string):boolean => /^[+-]?0(?:\.0*)?(?:[eE][+-]?\d+)?$/.test(value);
export function enclose(actual:number, expected:Envelope, path=''):void {
  expect(typeof actual,path).toBe('number'); expect(Number.isFinite(actual),path).toBe(true);
  const center=Number(expected.value);
  // Inspect Decimal spelling BEFORE conversion: a positive radius may underflow.
  if (decimalZero(expected.error)) { expect(actual===center,`${path}: exact singleton`).toBe(true); return; }
  const raw=Number(expected.error), radius=raw*(1+2*U)+2*U*Math.abs(center)+Number.MIN_VALUE;
  expect(Number.isFinite(center)&&Number.isFinite(radius)&&raw>=0,path).toBe(true);
  if (center!==0 && radius<Math.abs(center)/4) {
    expect(actual!==0 && Math.sign(actual)===Math.sign(center),path).toBe(true);
    expect(Math.abs((actual-center)/center),path).toBeLessThanOrEqual(radius/Math.abs(center));
  } else expect(Math.abs(actual-center),path).toBeLessThanOrEqual(radius);
}
export function compare(actual:any, expected:any, path='', root:any=actual):void {
  if (expected && typeof expected==='object' && Object.keys(expected).join(',')==='winner') {
    const {position,kind,separated,phase}=expected.winner;
    expect(['Prefill','Decode']).toContain(phase);
    const ids=values(root,phase+'ClassIDs'), z=values(root,phase+'Logits').slice(position*ids.length,(position+1)*ids.length);
    let row=0;
    for (let c=1;c<z.length;c++) if (z[c]>z[row]) row=c;
    if (separated>=0) expect(row,`${path}: interval-separated ideal winner`).toBe(separated);
    exact(actual,kind==='row' ? row : kind==='id' ? ids[row] : values(root,phase+'P')[position*ids.length+row]);
    return;
  }
  if (expected && typeof expected==='object' && Object.keys(expected).join(',')==='value,error') { enclose(actual,expected,path); return; }
  if (!expected || typeof expected!=='object') { exact(actual,expected); return; }
  expect(actual!==null && typeof actual==='object',path).toBe(true);
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Object.keys(actual),path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) compare(actual[key],expected[key],path ? `${path}.${key}` : key,root);
}
const summary44=['promptTokens','newTokensConsumed','prefillWorkTokens','decodeWorkTokens','nextID','logicalResultTokenCount','newPosition','decodeExecuted','stoppedEOS','cacheUsed','cacheEntries','prefillScoreCells','decodeScoreCells','classCount','actualMerges','B','D','H','Dk','Dv','hiddenWidth','byteBound','prefillNextRow','prefillNextID','prefillNextProbability'];
const tokenizerSummary=['corpusBytes','byteCount','actualMerges','tokenCount','requestedMerges','corpusTokens','eos','byteBound','vocabularyItems','corpusEqual','equal'];
export function schema(chapter:44|45, result:Defined):void {
  exact(Object.keys(result),chapter===44 ? ['status','outputs','steps','tensors','texts'] : ['status','outputs','steps','tensors']);
  const summary=chapter===44 ? [...summary44,...(result.outputs.stoppedEOS ? [] : ['decodeNextRow','decodeNextID','decodeNextProbability','prefixYMaxDiff','prefixLogitsMaxDiff','prefixPMaxDiff']),'resultByteCount',...tokenizerSummary.map(key=>'tokenizer_'+key)]
    : ['nextID','nextProbability','classCount','logsumexp','nextRow','max','denominator','logS','rawLogitCount'];
  exact(Object.keys(result.outputs),[...summary,...result.steps.flatMap(item=>Object.keys(item.outputs).map(key=>`${item.id}_${key}`))]);
  expect(new Set(result.steps.map(item=>item.id)).size).toBe(result.steps.length);
  expect(new Set(result.tensors.map(item=>item.id)).size).toBe(result.tensors.length);
  for (const item of result.steps) {
    exact(Object.keys(item),['id','label','equation','explanation','inputs','outputs']);
    for (const text of [item.label,item.equation,item.explanation]) expect(typeof text==='string' && text.trim().length>0).toBe(true);
    for (const value of [...Object.values(item.inputs),...Object.values(item.outputs)]) expect(typeof value==='number' && Number.isFinite(value)).toBe(true);
    for (const [key,value] of Object.entries(item.outputs)) exact(result.outputs[`${item.id}_${key}`],value);
  }
  for (const item of result.tensors) {
    exact(Object.keys(item),['id','shape','axes','dtype','values','provenance','precision']);
    expect(item.shape.length).toBe(item.axes.length); expect(new Set(item.axes).size).toBe(item.axes.length);
    expect(item.shape.every(d=>Number.isInteger(d)&&d>0)).toBe(true);
    expect(item.values.length).toBe(item.shape.reduce((a,b)=>a*b,1));
    expect(typeof item.provenance).toBe('string'); expect(item.provenance.trim().length).toBeGreaterThan(0);
    expect(['float64','int32','bool']).toContain(item.dtype); expect(item.precision).toBe(item.dtype==='int32' ? 0 : 8);
    for (let i=0;i<item.values.length;i++) {
      expect(Object.hasOwn(item.values,i)).toBe(true);
      const value=item.values[i];
      if (item.dtype==='bool') expect(typeof value).toBe('boolean');
      else { expect(typeof value==='number' && Number.isFinite(value)).toBe(true); if (item.dtype==='int32') expect(Number.isInteger(value)).toBe(true); }
    }
  }
  if (chapter===45) { distributionAliases(result); expect(result.steps.length).toBe(2*result.outputs.classCount+5); expect(result.tensors.length).toBe(12); return; }
  expect(result.steps.length).toBeLessThanOrEqual(390); expect(result.tensors.length).toBeLessThanOrEqual(165);
  for (const phase of result.outputs.stoppedEOS ? ['Prefill'] : ['Prefill','Decode']) { phaseCopies(result,phase); distributionAliases(result,phase); }
  prefixCopies(result);
}
export function phaseCopies(result:Defined,phase:string):void {
  const get=(id:string)=>values(result,phase+id), T=get('InputIDs').length, V=get('ClassIDs').length, prefix=phase.toLowerCase();
  const phaseTensors=result.tensors.filter(item=>item.id.startsWith(phase)&&item.id!==phase+'Positions');
  expect(phaseTensors.length).toBe(57);
  expect(result.steps.filter(item=>item.id.startsWith(prefix+'_')).length).toBe(T*T+43*T+3*T*V+4);
  exact(get('RoPEAngles'),Array.from({length:T},(_,t)=>t));
  for (const id of ['ProjectionX','ProjectionQConcat','ProjectionKConcat','ProjectionVConcat','ProjectionQSplit','ProjectionQHeads','ProjectionKSplit','ProjectionKHeads','ProjectionVSplit','ProjectionVHeads']) exact(get(id),get('LN1'));
  for (const id of ['ProjectionWQ','ProjectionWK','ProjectionWV','AttentionWO']) exact(get(id),[1,0,0,1]);
  for (const id of ['AttentionC','AttentionOutput']) exact(get(id),get('AttentionOHeads'));
  const n2=get('LN2'), z=get('Z'), hidden=get('Hidden'), f=get('F'), ids=get('ClassIDs'), logits=get('Logits'), p=get('P');
  for (let t=0;t<T;t++) {
    exact(z.slice(3*t,3*t+3),[n2[2*t],n2[2*t+1],0]);
    exact(hidden.slice(3*t,3*t+3),[Math.max(0,n2[2*t]),Math.max(0,n2[2*t+1]),0]);
    exact(f.slice(2*t,2*t+2),hidden.slice(3*t,3*t+2));
    for (const norm of ['ln1','ln2']) for (let d=0;d<2;d++) {
      const o=step(result,`${prefix}_${norm}_${t}_feature_${d}`).outputs;
      exact([o.scaled,o.value],[o.normalized,o.normalized]);
    }
    for (let j=0;j<T;j++) {
      exact(get('Attentionallowed')[t*T+j],j<=t);
      if (j>t) { exact(get('Attentionprobabilities')[t*T+j],0); exact(step(result,`${prefix}_heads_row_0_0_${t}`).outputs[`term${j}`],0); }
    }
    let row=0;
    for (let c=1;c<V;c++) if (logits[t*V+c]>logits[t*V+row]) row=c;
    const expected={nextRow:row,nextID:ids[row],nextProbability:p[t*V+row]}, argmax=step(result,`${prefix}_class_${t}_argmax`);
    exact(argmax.inputs,Object.fromEntries(logits.slice(t*V,(t+1)*V).map((value,c)=>[`z${c}`,value]))); exact(argmax.outputs,expected);
    exact([get('NextRows')[t],get('NextIDs')[t],get('NextProbability')[t]],Object.values(expected));
  }
  const last=T-1;
  exact([result.outputs[prefix+'NextRow'],result.outputs[prefix+'NextID'],result.outputs[prefix+'NextProbability']],[get('NextRows')[last],get('NextIDs')[last],get('NextProbability')[last]]);
}
export function prefixCopies(result:Defined):void {
  const o=result.outputs, N=o.promptTokens, V=o.classCount;
  if (o.stoppedEOS) {
    expect(result.tensors.some(item=>/^(Decode|Prefix)/.test(item.id))).toBe(false);
    expect(result.steps.some(item=>/^(decode_|compare_)/.test(item.id))).toBe(false);
    for (const key of ['decodeNextRow','decodeNextID','decodeNextProbability','prefixYMaxDiff','prefixLogitsMaxDiff','prefixPMaxDiff']) expect(Object.hasOwn(o,key)).toBe(false);
    return;
  }
  for (const [id,width] of [['Y',2],['Logits',V],['P',V]] as const) {
    const before=values(result,'Prefill'+id), after=values(result,'Decode'+id).slice(0,N*width), diffs:number[]=[];
    exact(after,before); exact(values(result,`Prefix${id}Before`),before); exact(values(result,`Prefix${id}After`),after);
    let maximum=0;
    for (let t=0;t<N;t++) {
      const record=step(result,`compare_${id}_${t}`), inputs:Record<string,number>={t}, outputs:Record<string,number>={};
      for (let c=0;c<width;c++) {
        const offset=t*width+c; inputs[`before${c}`]=before[offset]; inputs[`after${c}`]=after[offset];
        const difference=Math.abs(after[offset]-before[offset]); diffs.push(difference); maximum=Math.max(maximum,difference);
        outputs[`difference${c}`]=difference; outputs[`runningMax${c}`]=maximum;
      }
      outputs.maxDifference=maximum; exact(record.inputs,inputs); exact(record.outputs,outputs);
    }
    exact(values(result,`Prefix${id}AbsDiff`),diffs); exact(o[`prefix${id}MaxDiff`],maximum); exact(maximum,0);
  }
}
export function boundaries(defaults:any, derive:(state:any)=>Result):void {
  for (const key of Object.keys(defaults)) {
    for (const bad of [NaN,Infinity,-Infinity,true,null,undefined,{},[],'1']) unavailable(derive({...defaults,[key]:bad}),key==='text' ? (bad==='1' ? 'UNAVAILABLE' : 'INVALID_INPUT') : 'NONFINITE');
    const missing={...defaults}; delete missing[key]; unavailable(derive(missing),'INVALID_INPUT');
    let reads=0; const accessor={...defaults};
    Object.defineProperty(accessor,key,{enumerable:true,get(){reads++;throw new Error('Getter executed');}});
    unavailable(derive(accessor),'INVALID_INPUT'); expect(reads).toBe(0);
  }
  for (const bad of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}]) unavailable(derive(bad),'INVALID_INPUT');
  exact(derive(Object.assign(Object.create(null),defaults)),derive(defaults));
  exact(derive(Object.fromEntries(Object.entries(defaults).reverse())),derive(defaults));
}
export function immutable(defaults:any, derive:(state:any)=>Result):void {
  const input={...defaults}, first=defined(derive(input)), saved=JSON.stringify(first);
  input[Object.hasOwn(input,'text') ? 'text' : 'z0']=Object.hasOwn(input,'text') ? 'b' : 2;
  derive(input); expect(JSON.stringify(first)).toBe(saved);
  const arrays=first.tensors.flatMap((item:TensorRecord)=>[item.shape,item.axes,item.values]); expect(new Set(arrays).size).toBe(arrays.length);
  function visit(value:any):void { if(value && typeof value==='object') { expect(Object.isFrozen(value)).toBe(true); Object.values(value).forEach(visit); } }
  visit(first); const second=defined(derive(defaults)); expect(first.tensors[0].values).not.toBe(second.tensors[0].values);
  expect(()=>{first.tensors[0].values[0]=-999;}).toThrow(TypeError); expect(JSON.stringify(first)).toBe(saved);
}
// Saved floating copies are exact within one implementation, independently of
// any oracle envelope. No transcendental function is reevaluated here.
export function distributionAliases(result:Defined,phase=''):void {
  const direct=phase==='', get=(id:string)=>values(result,phase+id), ids=get('ClassIDs'), V=ids.length;
  const z=get(direct ? 'Z' : 'Logits'), p=get('P'), T=direct ? 1 : get('InputIDs').length;
  if (direct) {
    exact(z,values(result,'RawZ').slice(0,V));
    values(result,'RawZ').forEach((value,c)=>expect(value).toBe(step(result,'setup').inputs[`z${c}`]));
    z.forEach((value,c)=>expect(value).toBe(values(result,'RawZ')[c]));
  } else {
    const setup=step(result,'setup').inputs;
    for (const [id,keys] of [
      ['E',Array.from({length:10},(_,i)=>`e${Math.floor(i/2)}${i%2}`)],
      ['U',Array.from({length:10},(_,i)=>`u${Math.floor(i/5)}${i%5}`)], ['Bias',Array.from({length:5},(_,i)=>`b${i}`)],
    ] as [string,string[]][]) keys.forEach((key,i)=>expect(get(id)[i]).toBe(setup[key]));
  }
  for (let t=0;t<T;t++) {
    const prefix=direct ? 'choice' : `${phase.toLowerCase()}_class_${t}`, rowZ=z.slice(t*V,(t+1)*V);
    const maximum=direct ? result.outputs.max : get('Max')[t];
    const maxStep=step(result,prefix+'_max'); rowZ.forEach((value,c)=>expect(maxStep.inputs[`z${c}`]).toBe(value)); exact(maxStep.inputs,Object.fromEntries(rowZ.map((value,c)=>[`z${c}`,value]))); exact(maxStep.outputs,{max:maximum});
    if (!direct) for (let c=0;c<V;c++) {
      const readout=step(result,`${phase.toLowerCase()}_readout_${t}_${c}`), y=get('Y'), u=get('U');
      exact(readout.inputs,{t,c,y0:y[2*t],u0:u[c],y1:y[2*t+1],u1:u[5+c],bias:get('Bias')[c]});
      exact(readout.outputs.logit,z[t*V+c]); expect(readout.outputs.logit).toBe(z[t*V+c]);
    }
    const terms=get('Terms').slice(t*V,(t+1)*V), shifted=get('Shifted').slice(t*V,(t+1)*V);
    const normalize=step(result,prefix+'_normalize'), denominator=get('Denominator')[t], logS=get('LogS')[t], lse=get('LSE')[t];
    exact(normalize.inputs,{...Object.fromEntries(terms.map((term,c)=>[`term${c}`,term])),max:maximum});
    const running:Record<string,number>={}; let sum=0;
    for (let c=0;c<V;c++) { sum+=terms[c]; running[`running${c}`]=sum; }
    exact(normalize.outputs,{...running,denominator,logS,lse}); exact(sum,denominator); exact(lse,maximum+logS);
    for (let c=0;c<V;c++) {
      const exponent=step(result,`${prefix}_exp_${c}`), probability=step(result,`${prefix}_probability_${c}`);
      exact(exponent.inputs,direct ? {c,logit:rowZ[c],max:maximum} : {t,c,logit:rowZ[c],max:maximum});
      expect(exponent.inputs.logit).toBe(rowZ[c]); expect(exponent.inputs.max).toBe(maximum);
      expect(exponent.outputs.shifted).toBe(shifted[c]); expect(exponent.outputs.term).toBe(terms[c]);
      exact(exponent.outputs,{shifted:shifted[c],term:terms[c]}); exact(shifted[c],rowZ[c]-maximum);
      exact(probability.inputs,direct ? {c,term:terms[c],denominator} : {t,c,term:terms[c],denominator});
      exact(probability.outputs,{probability:p[t*V+c]}); exact(p[t*V+c],terms[c]/denominator);
    }
    let winner=0;
    for (let c=1;c<V;c++) if (rowZ[c]>rowZ[winner]) winner=c;
    const selected={nextRow:winner,nextID:ids[winner],nextProbability:p[t*V+winner]};
    exact(maximum,rowZ[winner]);
    const argmax=step(result,prefix+'_argmax'); exact(argmax.inputs,maxStep.inputs); exact(argmax.outputs,selected);
    if (direct) {
      exact([get('NextRow')[0],get('NextID')[0],get('NextProbability')[0]],Object.values(selected));
      exact([result.outputs.nextRow,result.outputs.nextID,result.outputs.nextProbability],Object.values(selected));
      exact([result.outputs.denominator,result.outputs.logS,result.outputs.logsumexp],[denominator,logS,lse]);
      exact(step(result,'finish').inputs,{nextRow:winner}); exact(step(result,'finish').outputs,{nextID:ids[winner],nextProbability:p[winner]});
    }
  }
}
