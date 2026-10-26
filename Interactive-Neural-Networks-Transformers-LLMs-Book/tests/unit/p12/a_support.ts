// SOURCE ONLY — all imports, assertions and subprocesses remain UNRUN.
import { expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StepRecord, TensorRecord } from '../../../src/platform/numerics';
import type { TextResult, DefinedTextResult } from '../../../src/parts/p09/model/text';
import { forwardTiny, tinyTrace, TINY_NUMERIC_DEFAULTS } from '../../../src/parts/p10/model/tiny';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export { clone } from '../p13/float_support';
import { transport } from '../p13/float_support';
// Only floating operands/copies use WORD equality; IDs/counts keep exact VALUE checks.
const word = (actual:number|number[],expected:number|number[]):void => { expect(transport(actual)).toBe(transport(expected)); };
export type Evidence = {steps:StepRecord[]; tensors:TensorRecord[]};
export type Defined = DefinedTextResult;
export const IDS = [97,98,512,256,257];
export const F = (T:number,V:number):number => T*T+43*T+3*T*V+4;
export const G = (Tk:number,V:number):number => Tk+3*V+45;
export const families = ['K','V','Attention','Y','Logits','P'] as const;
export function exact(actual:any,expected:any):void {
  if(typeof expected==='number') { expect(actual===expected).toBe(true);return; }
  if(!expected||typeof expected!=='object') { expect(actual).toBe(expected);return; }
  expect(actual!==null&&typeof actual==='object').toBe(true);
  expect(Array.isArray(actual)).toBe(Array.isArray(expected));
  expect(Object.keys(actual)).toEqual(Object.keys(expected));
  for(const key of Object.keys(expected)) exact(actual[key],expected[key]);
}
export function defined(result:TextResult):Defined {
  if(result.status!=='defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
export function unavailable(result:TextResult,code?:string):void {
  expect(result.status).toBe('unavailable');
  if(result.status!=='unavailable') throw new Error('Invalid input exposed numeric outputs');
  exact(Object.keys(result),['status','code','reason']);
  if(code) expect(result.code).toBe(code);
  expect(result.reason.trim().length).toBeGreaterThan(0);
}
export function fault(call:()=>unknown,code:string,reason=''):void {
  try { call();throw new Error('Invalid helper accepted'); }
  catch(error) { expect(error).toHaveProperty('code',code);expect(String(error)).toContain(reason); }
}
export function tensor(r:Pick<Evidence,'tensors'>,id:string):TensorRecord {
  const item=r.tensors.find(t=>t.id===id);expect(item,id).toBeDefined();return item!;
}
export const values = (r:Pick<Evidence,'tensors'>,id:string):number[] => tensor(r,id).values as number[];
export function step(r:Pick<Evidence,'steps'>,id:string):StepRecord {
  const item=r.steps.find(s=>s.id===id);expect(item,id).toBeDefined();return item!;
}
function wordAliases(r:Defined,prefix:string):void {
  for(const s of r.steps)if(s.id.startsWith(prefix)){
    if(!s.id.startsWith('tokenizer_'))for(const [key,n] of Object.entries(s.outputs))
      if(/^(?:x[01]|product\d+|logit|shifted|term\d*|probability|nextProbability|sampledProbability|selected(?:Model|TemperatureBase|Sampling)Probability|running\d+|denominator|logS|lse|max|scaled\d+|score\d+|topKP\d+|finalP\d+|uniform|mass|delta\d+|absolute\d+|runningMax\d+|maximum)$/.test(key))word(r.outputs[`${s.id}_${key}`],n);
  }
}
export function structure(r:Defined):void {
  wordAliases(r,'');
  exact(Object.keys(r),['status','outputs','steps','tensors','texts']);
  expect(new Set(r.steps.map(s=>s.id)).size).toBe(r.steps.length);
  expect(new Set(r.tensors.map(t=>t.id)).size).toBe(r.tensors.length);
  for(const s of r.steps) {
    exact(Object.keys(s),['id','label','equation','explanation','inputs','outputs']);
    for(const text of [s.id,s.label,s.equation,s.explanation]) expect(typeof text==='string'&&text.trim().length>0).toBe(true);
    for(const n of [...Object.values(s.inputs),...Object.values(s.outputs)]) expect(typeof n==='number'&&Number.isFinite(n)).toBe(true);
    for(const [key,n] of Object.entries(s.outputs)) exact(r.outputs[`${s.id}_${key}`],n);
  }
  for(const t of r.tensors) {
    exact(Object.keys(t),['id','shape','axes','dtype','values','provenance','precision']);
    expect(t.shape.length).toBeGreaterThan(0);expect(t.axes.length).toBe(t.shape.length);
    expect(new Set(t.axes).size).toBe(t.axes.length);
    expect(t.shape.every(d=>Number.isInteger(d)&&d>0&&d<=64)).toBe(true);
    expect(t.values.length).toBe(t.shape.reduce((a,b)=>a*b,1));expect(t.values.length).toBeLessThanOrEqual(4096);
    expect(['float64','int32','bool']).toContain(t.dtype);expect(t.precision).toBe(t.dtype==='int32'?0:8);
    expect(typeof t.provenance==='string'&&t.provenance.trim().length>0).toBe(true);
    for(let i=0;i<t.values.length;i++) {
      expect(Object.hasOwn(t.values,i)).toBe(true);const n=t.values[i];
      if(t.dtype==='bool') expect(typeof n).toBe('boolean');
      else { expect(typeof n==='number'&&Number.isFinite(n)).toBe(true);if(t.dtype==='int32')expect(Number.isInteger(n)&&(n as number)>=-2147483648&&(n as number)<=2147483647).toBe(true); }
    }
  }
  for(const text of Object.values(r.texts)) expect(typeof text==='string'||Array.isArray(text)&&text.every(s=>typeof s==='string')).toBe(true);
}
const tokenizerSummary=['corpusBytes','byteCount','actualMerges','tokenCount','requestedMerges','corpusTokens','eos','byteBound','vocabularyItems','corpusEqual','equal'].map(k=>'tokenizer_'+k);
const tokenizerTexts=['corpus','input','corpusDecoded','decoded','corpusLabels','corpusExpansions','targetLabels','targetExpansions','ruleLabels','ruleExpansions','trainingStop'].map(k=>'tokenizer_'+k);
const summary48=['observedTokens','cacheEntries','cachedQueryRows','YMaxError','cachedScoreCells','referenceQueryRows','referenceScoreCells','actualHarnessRows','retainedExact','KMaxError','VMaxError','AttentionMaxError','LogitsMaxError','PMaxError','classCount','actualMerges','B','D','H','Dk','Dv','hiddenWidth','byteBound','lastNextRow','lastNextID','lastNextProbability'];
const summary49=['promptTokens','cacheEntries','cachedNewQueryRows','comparisonAvailable','stoppedEOS','decodeExecuted','nextID','logicalResultTokens','absoluteAppendPosition','prefillQueryRows','fullNewQueryRows','actualHarnessRows','coldCachedRows','coldFullRows','prefillScoreCells','cachedScoreCells','fullScoreCells','actualHarnessScoreCells','classCount','actualMerges','B','D','H','Dk','Dv','hiddenWidth','byteBound','prefillNextRow','prefillNextID','prefillNextProbability'];
export function schema(chapter:48|49,r:Defined):void {
  structure(r);const eos=chapter===49&&r.outputs.stoppedEOS===1;
  const summary=chapter===48?summary48:[...summary49,...(eos?[]:['cachedNextRow','cachedNextID','cachedNextProbability','fullNextRow','fullNextID','fullNextProbability','predictionsEqual','retainedExact',...families.map(k=>k+'MaxError')]),'resultByteCount'];
  exact(Object.keys(r.outputs),[...summary,...tokenizerSummary,...r.steps.flatMap(s=>Object.keys(s.outputs).map(k=>s.id+'_'+k))]);
  exact(Object.keys(r.texts),[...(chapter===48?['input','decoded','cacheRevision','cacheTrust','modelIdentityPolicy','positionPolicy','modelVocabulary']:['input','decoded','nextIDSource','stopPolicy','cacheRevision','cacheTrust','modelIdentityPolicy','comparisonPolicy','modelVocabulary']),...tokenizerTexts]);
  expect(r.texts.cacheRevision).toBe('tiny-kv-v1');expect(r.texts.cacheTrust).toContain('do not certify');
  expect(r.steps.length).toBeLessThanOrEqual(chapter===48?439:453);expect(r.tensors.length).toBeLessThanOrEqual(chapter===48?325:255);
}
export function appendStepIDs(N:number,V:number,p:string):string[] {
  const ids=['input_0','ln1_0_statistics','ln1_0_feature_0','ln1_0_feature_1','heads_setup'];
  for(const q of ['Q','K','V'])for(let d=0;d<2;d++)ids.push(`heads_project_${q}_0_0_0_${d}`);
  for(const q of ['Q','K','V'])ids.push(`heads_reshape_${q}`,`heads_permute_${q}_0_0_0_0`,`heads_permute_${q}_0_0_0_1`);
  ids.push('rope_Q_0','rope_K_0','append',...Array.from({length:N+1},(_,j)=>`score_${j}`),'row','mix_0','mix_1','concat','output_0','output_1','residual1','ln2_0_statistics','ln2_0_feature_0','ln2_0_feature_1');
  for(const kind of ['hidden','relu'])for(let m=0;m<3;m++)ids.push(`ffn_${kind}_0_0_${m}`);
  ids.push('ffn_output_0_0_0','ffn_output_0_0_1','residual2',...Array.from({length:V},(_,c)=>`readout_${c}`),'class_max',...Array.from({length:V},(_,c)=>`class_exp_${c}`),'class_normalize',...Array.from({length:V},(_,c)=>`class_probability_${c}`),'class_argmax');
  return ids.map(id=>p+'_'+id);
}
export const fullTensorIDs=['AllClassIDs','ClassIDs','E','U','Bias','InputIDs','InputRows','X','LN1','ProjectionX','ProjectionWQ','ProjectionWK','ProjectionWV','ProjectionQConcat','ProjectionKConcat','ProjectionVConcat','ProjectionQSplit','ProjectionQHeads','ProjectionKSplit','ProjectionKHeads','ProjectionVSplit','ProjectionVHeads','RotatedQHeads','RotatedKHeads','RoPEAngles','RoPECos','RoPESin','Attentionraw','Attentionscores','Attentionallowed','Attentionlogits','Attentionprobabilities','AttentionOHeads','AttentionC','AttentionWO','AttentionOutput','R1','LN2','W1','b1','Z','Hidden','W2','b2','F','Y','Logits','Max','Shifted','Terms','Denominator','LogS','LSE','P','NextRows','NextIDs','NextProbability'];
export function appendTensorIDs(N:number,p:string):string[] {
  return [...fullTensorIDs.slice(0,7),'AbsoluteQueryPosition',...(N?['BeforeIDs','BeforePositions','BeforeKeys','BeforeValues']:[]),...fullTensorIDs.slice(7,22),'RotatedQHeads','NewRotatedKHeads','RoPEAngles','RoPECos','RoPESin','AfterIDs','AfterPositions','AfterKeys','AfterValues',...fullTensorIDs.slice(27,47),...['ClassIDs','Z','Shifted','Terms','Denominator','LogS','LSE','P','NextRow','NextID','NextProbability'].map(id=>'Choice'+id)].map(id=>p+'_'+id);
}
// Local deterministic TS replay only. Never use this on canonical Python values.
export function tsFull(r:Defined,state:Record<string,string|number>,ids:number[],p:string):void {
  const numeric=Object.fromEntries(Object.keys(TINY_NUMERIC_DEFAULTS).map(k=>[k,state[k]])) as Record<string,number>;
  const tr=tinyTrace(),full=forwardTiny(numeric,ids,tr),context=`Actual full-prefix call ${p}, absolute positions 0..${ids.length-1}.`;
  exact(r.steps.filter(s=>s.id.startsWith(p+'_')&&s.id!==p+'_capture'),tr.steps.map(s=>({...s,id:p+'_'+s.id,label:p+': '+s.label,explanation:context+' '+s.explanation})));
  exact(r.tensors.filter(t=>fullTensorIDs.some(id=>t.id===p+'_'+id)),full.tensors.map(t=>({...t,id:p+'_'+t.id,provenance:context+' '+t.provenance})));
}
export function fullCopies(r:Defined,p:string,T:number,V:number):void {
  wordAliases(r,p+'_');
  exact(r.tensors.filter(t=>fullTensorIDs.some(id=>t.id===p+'_'+id)).map(t=>t.id),fullTensorIDs.map(id=>p+'_'+id));
  expect(r.steps.filter(s=>s.id.startsWith(p+'_')&&s.id!==p+'_capture').length).toBe(F(T,V));
  const get=(id:string)=>values(r,p+'_'+id);exact(get('RoPEAngles'),Array.from({length:T},(_,t)=>t));
  for(const id of ['ProjectionX','ProjectionQConcat','ProjectionKConcat','ProjectionVConcat','ProjectionQSplit','ProjectionQHeads','ProjectionKSplit','ProjectionKHeads','ProjectionVSplit','ProjectionVHeads'])exact(get(id),get('LN1'));
  for(const id of ['ProjectionX','ProjectionQConcat','ProjectionKConcat','ProjectionVConcat','ProjectionQSplit','ProjectionQHeads','ProjectionKSplit','ProjectionKHeads','ProjectionVSplit','ProjectionVHeads'])word(get(id),get('LN1'));
  for(let t=0;t<T;t++)for(let j=0;j<T;j++) {
    exact(get('Attentionallowed')[t*T+j],j<=t);
    if(j>t) {exact(get('Attentionprobabilities')[t*T+j],0);exact(step(r,`${p}_heads_row_0_0_${t}`).outputs[`term${j}`],0);}
    if(j>t) {word(get('Attentionprobabilities')[t*T+j],0);word(step(r,`${p}_heads_row_0_0_${t}`).outputs[`term${j}`],0);}
  }
  distributionCopies(r,p+'_',p,T,false);
  for(let t=0;t<T;t++) {const row=get('InputRows')[t],s=step(r,`${p}_input_${t}`);word(get('X').slice(2*t,2*t+2),get('E').slice(2*row,2*row+2));word([s.outputs.x0,s.outputs.x1],get('X').slice(2*t,2*t+2));}
}
// Exact arithmetic here is only on actual validated saved operands in ONE implementation.
export function distributionCopies(r:Defined,stem:string,p:string,T=1,direct=true):void {
  const get=(id:string)=>values(r,stem+id),ids=get('ClassIDs'),V=ids.length,z=get(direct?'Z':'Logits'),prob=get('P');exact(ids,IDS.slice(0,V));
  for(let t=0;t<T;t++) {
    const prefix=direct?p:`${p}_class_${t}`,row=z.slice(t*V,(t+1)*V);let winner=0;
    for(let c=1;c<V;c++)if(row[c]>row[winner])winner=c;
    exact(step(r,prefix+'_max').inputs,Object.fromEntries(row.map((n,c)=>['z'+c,n])));exact(step(r,prefix+'_max').outputs,{max:row[winner]});
    const savedMax=step(r,prefix+'_max').outputs.max;word(Object.values(step(r,prefix+'_max').inputs),row);
    if(!direct)word(get('Max')[t],savedMax);
    const terms=get('Terms').slice(t*V,(t+1)*V),den=get('Denominator')[t],logS=get('LogS')[t],lse=get('LSE')[t];let sum=0;const running:Record<string,number>={};
    for(let c=0;c<V;c++){
      sum+=terms[c];running['running'+c]=sum;const shifted=row[c]-row[winner],position=direct?{}:{t};
      exact(get('Shifted')[t*V+c],shifted);exact(prob[t*V+c],terms[c]/den);
      exact(step(r,prefix+'_exp_'+c).inputs,{...position,c,logit:row[c],max:row[winner]});
      exact(step(r,prefix+'_exp_'+c).outputs,{shifted,term:terms[c]});
      exact(step(r,prefix+'_probability_'+c).inputs,{...position,c,term:terms[c],denominator:den});
      exact(step(r,prefix+'_probability_'+c).outputs,{probability:prob[t*V+c]});
      const exp=step(r,prefix+'_exp_'+c),q=step(r,prefix+'_probability_'+c);
      word([exp.inputs.logit,exp.inputs.max,exp.outputs.shifted,exp.outputs.term],[row[c],savedMax,row[c]-savedMax,terms[c]]);word(get('Shifted')[t*V+c],row[c]-savedMax);word(prob[t*V+c],terms[c]/den);
      word([q.inputs.term,q.inputs.denominator,q.outputs.probability],[terms[c],den,prob[t*V+c]]);
      if(!direct) {const read=step(r,`${p}_readout_${t}_${c}`);word([read.inputs.y0,read.inputs.u0,read.inputs.y1,read.inputs.u1,read.inputs.bias,read.outputs.logit],[get('Y')[2*t],get('U')[c],get('Y')[2*t+1],get('U')[5+c],get('Bias')[c],row[c]]);}
    }
    exact(step(r,prefix+'_normalize').outputs,{...running,denominator:den,logS,lse});exact(sum,den);exact(lse,row[winner]+logS);
    word(Object.values(step(r,prefix+'_normalize').inputs),[...terms,savedMax]);word(Object.values(step(r,prefix+'_normalize').outputs),[...Object.values(running),den,logS,lse]);word(sum,den);word(lse,savedMax+logS);
    const selection={nextRow:winner,nextID:ids[winner],nextProbability:prob[t*V+winner]};exact(step(r,prefix+'_argmax').outputs,selection);
    exact([get(direct?'NextRow':'NextRows')[t],get(direct?'NextID':'NextIDs')[t],get('NextProbability')[t]],Object.values(selection));
    word(Object.values(step(r,prefix+'_argmax').inputs),row);word(step(r,prefix+'_argmax').outputs.nextProbability,prob[t*V+winner]);word(get('NextProbability')[t],prob[t*V+winner]);
  }
}
export function appendCopies(r:Defined,N:number,V:number,p:string):void {
  wordAliases(r,p+'_');
  exact(r.steps.filter(s=>s.id.startsWith(p+'_')).map(s=>s.id),appendStepIDs(N,V,p));
  exact(r.tensors.filter(t=>t.id.startsWith(p+'_')).map(t=>t.id),appendTensorIDs(N,p));
  expect(appendStepIDs(N,V,p).length).toBe(G(N+1,V));expect(appendTensorIDs(N,p).length).toBe(N?67:63);
  const get=(id:string)=>values(r,p+'_'+id),append=step(r,p+'_append');
  exact(get('AbsoluteQueryPosition'),[N]);exact(get('AfterPositions'),Array.from({length:N+1},(_,j)=>j));
  exact(get('AfterIDs').slice(-1),get('InputIDs'));exact(get('AfterKeys').slice(-2),get('NewRotatedKHeads'));exact(get('AfterValues').slice(-2),get('ProjectionVHeads'));
  word(get('AfterKeys').slice(-2),get('NewRotatedKHeads'));word(get('AfterValues').slice(-2),get('ProjectionVHeads'));
  word(get('X'),get('E').slice(2*get('InputRows')[0],2*get('InputRows')[0]+2));word([step(r,p+'_input_0').outputs.x0,step(r,p+'_input_0').outputs.x1],get('X'));
  for(const [family,id] of [['ID','IDs'],['Position','Positions'],['K','Keys'],['V','Values']]) {
    const before=N?get('Before'+id):[],after=get('After'+id);exact(after.slice(0,before.length),before);
    before.forEach((n,i)=>{exact(append.inputs[`before${family}${i}`],n);exact(append.outputs[`retained${family}${i}`],1);});
    after.forEach((n,i)=>exact(append.outputs[`after${family}${i}`],n));
    if(family==='K'||family==='V') {word(after.slice(0,before.length),before);word(before.map((_,i)=>append.inputs[`before${family}${i}`]),before);word(after.map((_,i)=>append.outputs[`after${family}${i}`]),after);}
  }
  exact(append.outputs.retainedExact,1);exact(get('Attentionallowed'),Array(N+1).fill(true));
  for(const id of ['RotatedQHeads','NewRotatedKHeads']) {expect(tensor(r,p+'_'+id).shape).toEqual([1,1,1,2]);}
  exact(tensor(r,p+'_RotatedQHeads').axes,['B','H','Query','Dk']);exact(tensor(r,p+'_Attentionallowed').axes,['B','H','Query','Key']);
  exact(tensor(r,p+'_Attentionallowed').shape,[1,1,1,N+1]);exact(tensor(r,p+'_AfterKeys').shape,[1,1,N+1,2]);
  exact(get('RoPEAngles'),[N]);
  for(const q of ['Q','K']) {const s=step(r,`${p}_rope_${q}_0`);exact(s.inputs.position,N);exact([s.outputs.rotated0,s.outputs.rotated1],get(q==='Q'?'RotatedQHeads':'NewRotatedKHeads'));}
  for(const q of ['Q','K']) {const s=step(r,`${p}_rope_${q}_0`);word([s.inputs.x0,s.inputs.x1],get('Projection'+q+'Heads'));word([s.outputs.rotated0,s.outputs.rotated1],get(q==='Q'?'RotatedQHeads':'NewRotatedKHeads'));}
  for(let j=0;j<=N;j++) {const s=step(r,`${p}_score_${j}`);exact([s.inputs.q0,s.inputs.q1],get('RotatedQHeads'));exact([s.inputs.k0,s.inputs.k1],get('AfterKeys').slice(2*j,2*j+2));exact(s.outputs.raw,s.outputs.product0+s.outputs.product1);exact(s.outputs.score,get('Attentionscores')[j]);}
  for(let j=0;j<=N;j++) {const s=step(r,`${p}_score_${j}`);word([s.inputs.q0,s.inputs.q1],get('RotatedQHeads'));word([s.inputs.k0,s.inputs.k1],get('AfterKeys').slice(2*j,2*j+2));word(s.outputs.raw,s.outputs.product0+s.outputs.product1);word(s.outputs.score,get('Attentionscores')[j]);}
  const row=step(r,p+'_row');let den=0;
  for(let j=0;j<=N;j++){exact(row.inputs['allowed'+j],1);exact(row.inputs['keyPosition'+j],j);den+=row.outputs['term'+j];exact(row.outputs['running'+j],den);exact(row.outputs['p'+j],get('Attentionprobabilities')[j]);}
  exact(row.outputs.denominator,den);
  exact(get('Logits'),get('ChoiceZ'));distributionCopies(r,p+'_Choice',p+'_class');
  word(row.outputs.denominator,den);word(get('Logits'),get('ChoiceZ'));
  for(let j=0;j<=N;j++)word(row.outputs['p'+j],get('Attentionprobabilities')[j]);
  for(let c=0;c<V;c++) {const s=step(r,`${p}_readout_${c}`);word([s.inputs.y0,s.inputs.u0,s.inputs.y1,s.inputs.u1,s.inputs.bias,s.outputs.logit],[get('Y')[0],get('U')[c],get('Y')[1],get('U')[5+c],get('Bias')[c],get('Logits')[c]]);}
  for(const t of r.tensors.filter(t=>t.id.startsWith(p+'_')))expect(t.provenance.startsWith(`Actual cached append ${p}: local row0 is absolute ${N}; no old query/K/V recomputation. `)).toBe(true);
}
export function comparisons(r:Defined):void {
  for(const name of families) {
    const get=(suffix:string)=>values(r,'Compare'+name+suffix),a=get('Cached'),b=get('Full'),inputs:Record<string,number>={count:a.length,initialMaximum:0},outputs:Record<string,number>={};
    const delta:number[]=[],abs:number[]=[],running:number[]=[];let maximum=0;
    for(let i=0;i<a.length;i++){inputs['cached'+i]=a[i];inputs['full'+i]=b[i];const d=a[i]-b[i],e=Math.abs(d);maximum=Math.max(maximum,e);delta.push(d);abs.push(e);running.push(maximum);outputs['delta'+i]=d;outputs['absolute'+i]=e;outputs['runningMax'+i]=maximum;}
    outputs.maximum=maximum;exact(step(r,'compare_'+name).inputs,inputs);exact(step(r,'compare_'+name).outputs,outputs);
    exact(get('Delta'),delta);exact(get('Abs'),abs);exact(get('RunningMax'),running);exact(r.outputs[name+'MaxError'],maximum);
    const s=step(r,'compare_'+name);word(s.inputs.initialMaximum,0);word(a.map((_,i)=>s.inputs['cached'+i]),a);word(b.map((_,i)=>s.inputs['full'+i]),b);word(Object.values(s.outputs),Object.values(outputs));word(get('Delta'),delta);word(get('Abs'),abs);word(get('RunningMax'),running);word(r.outputs[name+'MaxError'],maximum);
    exact(r.tensors.filter(t=>t.id.startsWith('Compare'+name)).map(t=>t.id),['Cached','Full','Delta','Abs','RunningMax'].map(s=>'Compare'+name+s));
  }
}
export function copies(chapter:48|49,r:Defined):void {
  schema(chapter,r);const o=r.outputs,V=o.classCount,N=chapter===48?o.observedTokens:o.promptTokens;
  if(chapter===48) {
    fullCopies(r,'reference',N,V);for(let t=0;t<N;t++)appendCopies(r,t,V,'growth'+t);
    exact(values(r,'ObservedIDs'),values(r,'reference_InputIDs'));exact(values(r,'GrowthKeyCounts'),Array.from({length:N},(_,t)=>t+1));exact(values(r,'GrowthQueryRows'),Array(N).fill(1));exact(o.actualHarnessRows,2*N);
    for(const name of families) {const id={K:'RotatedKHeads',V:'ProjectionVHeads',Attention:'AttentionOHeads',Y:'Y',Logits:'Logits',P:'P'}[name]!;exact(values(r,'Compare'+name+'Full'),values(r,'reference_'+id));}
    for(const name of ['K','V'])exact(values(r,'Compare'+name+'Cached'),values(r,`growth${N-1}_After${name==='K'?'Keys':'Values'}`));
    for(const [name,id] of [['Attention','AttentionOHeads'],['Y','Y'],['Logits','Logits'],['P','ChoiceP']])exact(values(r,'Compare'+name+'Cached'),Array.from({length:N},(_,t)=>values(r,`growth${t}_${id}`)).flat());
  } else {
    fullCopies(r,'prefill',N,V);exact(values(r,'prefill_CacheKeys'),values(r,'prefill_RotatedKHeads'));exact(values(r,'prefill_CacheValues'),values(r,'prefill_ProjectionVHeads'));
    word(values(r,'prefill_CacheKeys'),values(r,'prefill_RotatedKHeads'));word(values(r,'prefill_CacheValues'),values(r,'prefill_ProjectionVHeads'));
    exact(values(r,'PromptIDs'),values(r,'prefill_InputIDs'));exact(values(r,'ResultIDs'),[...values(r,'PromptIDs'),o.nextID]);
    expect(step(r,'finish').label).toBe('Count actual harness work and distinguish overlapping cold logical paths');
    if(o.stoppedEOS) {
      exact([o.actualHarnessRows,o.cacheEntries,o.cachedNewQueryRows,o.fullNewQueryRows,o.cachedScoreCells,o.fullScoreCells],[N,N,0,0,0,0]);
      expect(r.steps.some(s=>/^(cached_|uncached_|compare_|prediction_comparison$)/.test(s.id))).toBe(false);expect(r.tensors.some(t=>/^(cached_|uncached_|Compare)/.test(t.id))).toBe(false);
      for(const k of ['cachedNextRow','cachedNextID','cachedNextProbability','fullNextRow','fullNextID','fullNextProbability','predictionsEqual','retainedExact',...families.map(n=>n+'MaxError')])expect(Object.hasOwn(o,k)).toBe(false);
      exact(step(r,'result_strip_eos').outputs,{stripped:1});return;
    }
    appendCopies(r,N,V,'cached');fullCopies(r,'uncached',N+1,V);exact(values(r,'cached_BeforeKeys'),values(r,'prefill_CacheKeys'));exact(values(r,'cached_BeforeValues'),values(r,'prefill_CacheValues'));
    exact([o.actualHarnessRows,o.coldCachedRows,o.coldFullRows,o.cachedNewQueryRows,o.fullNewQueryRows,o.cachedScoreCells,o.fullScoreCells],[2*N+2,N+1,2*N+1,1,N+1,N+1,(N+1)**2]);
    for(const [name,cached,full,width] of [['K','AfterKeys','RotatedKHeads',0],['V','AfterValues','ProjectionVHeads',0],['Attention','AttentionOHeads','AttentionOHeads',2],['Y','Y','Y',2],['Logits','ChoiceZ','Logits',V],['P','ChoiceP','P',V]] as const) {
      exact(values(r,'Compare'+name+'Cached'),values(r,'cached_'+cached));exact(values(r,'Compare'+name+'Full'),values(r,'uncached_'+full).slice(N*width));
    }
    exact(o.predictionsEqual,o.cachedNextID===o.fullNextID?1:0);
  }
  comparisons(r);
  if(chapter===48) {
    for(const name of families) {const id={K:'RotatedKHeads',V:'ProjectionVHeads',Attention:'AttentionOHeads',Y:'Y',Logits:'Logits',P:'P'}[name]!;word(values(r,'Compare'+name+'Full'),values(r,'reference_'+id));}
    for(const name of ['K','V'])word(values(r,'Compare'+name+'Cached'),values(r,`growth${N-1}_After${name==='K'?'Keys':'Values'}`));
    for(const [name,id] of [['Attention','AttentionOHeads'],['Y','Y'],['Logits','Logits'],['P','ChoiceP']])word(values(r,'Compare'+name+'Cached'),Array.from({length:N},(_,t)=>values(r,`growth${t}_${id}`)).flat());
    for(let t=1;t<N;t++)for(const id of ['Keys','Values'])word(values(r,`growth${t}_Before${id}`),values(r,`growth${t-1}_After${id}`));
  } else {
    for(const [a,b] of [['cached_BeforeKeys','prefill_CacheKeys'],['cached_BeforeValues','prefill_CacheValues']])word(values(r,a),values(r,b));
    for(const [name,cached,full,width] of [['K','AfterKeys','RotatedKHeads',0],['V','AfterValues','ProjectionVHeads',0],['Attention','AttentionOHeads','AttentionOHeads',2],['Y','Y','Y',2],['Logits','ChoiceZ','Logits',V],['P','ChoiceP','P',V]] as const) {word(values(r,'Compare'+name+'Cached'),values(r,'cached_'+cached));word(values(r,'Compare'+name+'Full'),values(r,'uncached_'+full).slice(N*width));}
  }
}
export function boundaries(defaults:any,derive:(s:any)=>TextResult):void {
  for(const key of Object.keys(defaults)) {
    const absent={...defaults};delete absent[key];unavailable(derive(absent),'INVALID_INPUT');
    for(const bad of [null,undefined,NaN,Infinity,-Infinity,true,{},[],'1'])unavailable(derive({...defaults,[key]:bad}),key==='text'?(bad==='1'?'UNAVAILABLE':'INVALID_INPUT'):'NONFINITE');
    let reads=0;const accessor={...defaults};Object.defineProperty(accessor,key,{enumerable:true,get(){reads++;throw Error('Getter called');}});unavailable(derive(accessor),'INVALID_INPUT');expect(reads).toBe(0);
  }
  for(const bad of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}])unavailable(derive(bad),'INVALID_INPUT');
  exact(derive(Object.assign(Object.create(null),defaults)),derive(defaults));exact(derive(Object.fromEntries(Object.entries(defaults).reverse())),derive(defaults));
}
export function immutable(defaults:any,derive:(s:any)=>TextResult):void {
  const input={...defaults},r=defined(derive(input)),saved=transport(r);input.text='b';derive(input);expect(transport(r)).toBe(saved);
  const arrays=r.tensors.flatMap(t=>[t.shape,t.axes,t.values]);expect(new Set(arrays).size).toBe(arrays.length);
  function visit(v:any):void{if(v&&typeof v==='object'){expect(Object.isFrozen(v)).toBe(true);Object.values(v).forEach(visit);}}visit(r);
  expect(()=>{r.tensors[0].values[0]=-999;}).toThrow(TypeError);expect(defined(derive(defaults)).tensors[0].values).not.toBe(r.tensors[0].values);
}
export function launch(args:string[],input?:string,cwd=ROOT) {
  return spawnSync(process.env.BOOK_PYTHON||'python3',['-E',...args],{cwd,input,encoding:'utf8',maxBuffer:64*1024*1024});
}
export function python(args:string[],input?:string,cwd=ROOT):string {
  const run=launch(args,input,cwd);expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);return run.stdout.trim();
}
export function canonical(chapter:48|49,state:unknown):TextResult {
  return JSON.parse(python([resolve(ROOT,`code/python/p12/iv${chapter}.py`),'-'],transport(state)));
}
export function verify(chapter:48|49,state:unknown,record:TextResult):any {
  const report=JSON.parse(python([resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`),'--verify','-'],transport({state,record})));
  expect(report.status).toBe(record.status==='defined'?'verified':'verified-expected-fault');
  expect(report.scope).toBe(record.status==='defined'?'complete-ordered-numeric-record':'complete-unavailable-record');return report;
}
export function rejectWitness(chapter:48|49,state:unknown,record:unknown):void {
  const run=launch([resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`),'--verify','-'],transport({state,record}));expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);expect(JSON.parse(run.stdout).status).toBe('verification-failed');
}
