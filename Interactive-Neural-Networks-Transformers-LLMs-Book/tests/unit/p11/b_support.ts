// SOURCE ONLY — every authored import, assertion and subprocess remains UNRUN.
import { expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import type { StepRecord, TensorRecord } from '../../../src/platform/numerics';
import { forwardTiny, tinyTrace, TINY_NUMERIC_DEFAULTS } from '../../../src/parts/p10/model/tiny';
import { generationPrompt } from '../../../src/parts/p11/model/generation';
import { exact, defined, values, step, unavailable, boundaries, immutable, decimalZero, enclose, ROOT, type Defined } from './a_support';
export { exact, defined, values, step, unavailable, boundaries, immutable, decimalZero, enclose, ROOT };
export type { Defined };
export { clone } from '../p13/float_support';
import { transport } from '../p13/float_support';
// Only floating operands/copies use WORD equality; IDs/counts keep exact VALUE checks.
const word = (actual:number|number[],expected:number|number[]):void => { expect(transport(actual)).toBe(transport(expected)); };
export const IDS = [97,98,512,256,257];
type Evidence = Pick<Defined,'steps'|'tensors'>;
const val = (r:Evidence,id:string):number[] => {
  const item=r.tensors.find(t=>t.id===id); expect(item,id).toBeDefined(); return item!.values as number[];
};
const op = (r:Evidence,id:string):StepRecord => {
  const item=r.steps.find(t=>t.id===id); expect(item,id).toBeDefined(); return item!;
};
export function fault(call:()=>unknown,code:string,reason?:string):void {
  try { call(); throw new Error('Invalid helper accepted'); }
  catch(error) { expect(error).toHaveProperty('code',code); if(reason) expect(String(error)).toContain(reason); }
}
export function samplerStepIDs(V:number,p='sample'):string[] {
  return ['scale','base_max',...Array.from({length:V},(_,c)=>`base_exp_${c}`),'base_normalize',...Array.from({length:V},(_,c)=>`base_probability_${c}`),'base_argmax','rank','topk_mass','topk_normalize','nucleus','final_mass','final_normalize','cdf','rng','select'].map(id=>`${p}_${id}`);
}
export const samplerIDs = ['InputLogits','ScaledLogits','BaseClassIDs','BaseZ','BaseShifted','BaseTerms','BaseDenominator','BaseLogS','BaseLSE','BaseP','BaseNextRow','BaseNextID','BaseNextProbability','RankCompact','RankIDs','TopKMask','TopKRunning','TopKMass','TopKP','NucleusCompact','NucleusIDs','NucleusBefore','NucleusRunning','NucleusCrossed','NucleusContinue','FinalMask','FinalRunning','FinalMass','FinalP','CDFCompact','CDFIDs','CDFBefore','CDFRunning','RNGState','RNGArithmetic','Uniform','SampledRow','SampledID','SampledProbability'];
const axes = ['Class','Class','Class','Class','Class','Class','Scalar','Scalar','Scalar','Class','Decision','Decision','Decision','Rank','Rank','Class','TopKRank','Scalar','Class','NucleusRank','NucleusRank','NucleusRank','NucleusRank','NucleusRank','NucleusRank','Class','NucleusRank','Scalar','Class','CDFEntry','CDFEntry','CDFEntry','CDFEntry','StateEndpoint','IntegerOperand','Draw','Decision','Decision','Decision'];
const integers = new Set(['BaseClassIDs','BaseNextRow','BaseNextID','RankCompact','RankIDs','TopKMask','NucleusCompact','NucleusIDs','NucleusCrossed','NucleusContinue','FinalMask','CDFCompact','CDFIDs','SampledRow','SampledID']);
// These are declared metadata literals, not computed oracle values.
const provenance = [
  'Validated actual sampler logits; derived logits are not clipped.',
  'Actual InputLogits/temperature in compact order.',
  ...['Active compact prefix [97,98,512,256,257]; public IDs are labels, not offsets.','Actual finite computed input logits; no derived-input clipping.','Z minus the saved active maximum.','Actual exp(Shifted), before normalization.','Actual left-to-right sum of active shifted terms.','Natural logarithm of Denominator.','Saved max+LogS in binary64.','Terms/Denominator for active classes only, without clipping or padding.','Lowest compact index among highest computed logits.','Public class ID gathered at NextRow.','Stored P gathered at the computed-logit winner.'].map(s=>'Full scaled-logit base distribution; its Next metadata is greedy, not sampled. '+s),
  'Descending computed ScaledLogits; exact ties ascend public ID.','Public IDs gathered at RankCompact.','Complete active compact mask; first topK ranks are1.','Actual baseP rank-order running sums from zero.','Last actual TopKRunning value, required positive.','Kept BaseP/TopKMass; removed compact classes exact0.','Actual visited top-k rank prefix, including first crossing; topP1 visits all.','Public IDs at actual visited nucleus ranks.','Actual cumulative operand before each visited TopKP addition.','Actual cumulative TopKP in visited rank order.','Exact saved cumulative>=topP predicate for each visit.','Actual next-visit decision, including topP===1 special policy.','Complete active compact mask of actually visited nucleus entries.','Second actual kept TopKP mass accumulation in rank order, from zero.','Last actual FinalRunning value, required positive.','Actual kept TopKP/FinalMass; all removed entries exact0.','Retained compact indices sorted separately by ascending public ID.','Ascending public IDs, including retained zero-probability entries.','Actual final-P cumulative operand before each public-order addition.','Actual public-order cumulative sum; last entry is not forced to1.','Initial and next unsigned uint32 states stored exactly in float64, without int32 conversion.','Actual signed imul low32 product, increment and exact integer-valued sum in float64.','Exact dyadic nextSeed/2^32, in [0,1); exactly one draw.','Compact class selected from the actual final CDF and draw.','Public ID at SampledRow; distinct from BaseNextID greedy metadata.','Stored FinalP gathered at SampledRow, never the base greedy probability.',
];
export function structure(r:Defined):void {
  expect(new Set(r.steps.map(s=>s.id)).size).toBe(r.steps.length);
  expect(new Set(r.tensors.map(t=>t.id)).size).toBe(r.tensors.length);
  for(const s of r.steps) {
    exact(Object.keys(s),['id','label','equation','explanation','inputs','outputs']);
    for(const text of [s.id,s.label,s.equation,s.explanation]) expect(typeof text==='string'&&text.trim().length>0).toBe(true);
    for(const n of [...Object.values(s.inputs),...Object.values(s.outputs)]) expect(typeof n==='number'&&Number.isFinite(n)).toBe(true);
    for(const [key,n] of Object.entries(s.outputs)) exact(r.outputs[`${s.id}_${key}`],n);
    if(!s.id.startsWith('tokenizer_'))for(const [key,n] of Object.entries(s.outputs))
      if(/^(?:x[01]|product\d+|logit|shifted|term\d*|probability|nextProbability|sampledProbability|selected(?:Model|TemperatureBase|Sampling)Probability|running\d+|denominator|logS|lse|max|scaled\d+|score\d+|topKP\d+|finalP\d+|uniform|mass)$/.test(key))word(r.outputs[`${s.id}_${key}`],n);
  }
  for(const t of r.tensors) {
    exact(Object.keys(t),['id','shape','axes','dtype','values','provenance','precision']);
    expect(t.shape.every(d=>Number.isInteger(d)&&d>0)).toBe(true); expect(t.axes.length).toBe(t.shape.length);
    expect(new Set(t.axes).size).toBe(t.axes.length); expect(t.values.length).toBe(t.shape.reduce((a,b)=>a*b,1));
    expect(typeof t.provenance==='string'&&t.provenance.trim().length>0).toBe(true);
    const rng=/^(?:Call\d+Sample)?RNG(State|Arithmetic)$/.test(t.id);
    expect(t.precision).toBe(t.dtype==='int32'||rng ? 0 : 8);
    expect(['float64','int32','bool']).toContain(t.dtype);
    for(let i=0;i<t.values.length;i++) {
      expect(Object.hasOwn(t.values,i)).toBe(true); const n=t.values[i];
      if(t.dtype==='bool') expect(typeof n).toBe('boolean');
      else { expect(typeof n==='number'&&Number.isFinite(n)).toBe(true); if(t.dtype==='int32') expect(Number.isInteger(n)&&(n as number)>=-2147483648&&(n as number)<=2147483647).toBe(true); }
    }
    if(rng) { expect(t.dtype).toBe('float64'); expect(t.values.every(n=>typeof n==='number'&&Number.isInteger(n))).toBe(true); }
  }
}
// Floating copies additionally retain WORD signs; discrete evidence stays VALUE.
// No library function is reevaluated and no envelope can excuse a stale copy.
export function distributionCopies(r:Evidence,stem:string,prefix:string,T=1,direct=true):void {
  const get=(id:string)=>val(r,stem+id), ids=get('ClassIDs'), V=ids.length, z=get(direct?'Z':'Logits'), p=get('P');
  exact(ids,IDS.slice(0,V));
  for(let t=0;t<T;t++) {
    const pfx=direct?prefix:`${prefix}_class_${t}`, row=z.slice(t*V,(t+1)*V), maximum=op(r,pfx+'_max');
    let winner=0; for(let c=1;c<V;c++) if(row[c]>row[winner]) winner=c;
    exact(maximum.inputs,Object.fromEntries(row.map((n,c)=>[`z${c}`,n]))); exact(maximum.outputs,{max:row[winner]});
    const savedMax=maximum.outputs.max;word(Object.values(maximum.inputs),row);
    const norm=op(r,pfx+'_normalize'), terms=get('Terms').slice(t*V,(t+1)*V), den=get('Denominator')[t], log=get('LogS')[t], lse=get('LSE')[t];
    exact(norm.inputs,{...Object.fromEntries(terms.map((n,c)=>[`term${c}`,n])),max:row[winner]});
    const running:Record<string,number>={}; let sum=0; for(let c=0;c<V;c++) {sum+=terms[c];running[`running${c}`]=sum;}
    exact(norm.outputs,{...running,denominator:den,logS:log,lse}); exact(sum,den); exact(lse,row[winner]+log);
    word(Object.values(norm.inputs),[...terms,savedMax]);word(Object.values(norm.outputs),[...Object.values(running),den,log,lse]);word(sum,den);word(lse,savedMax+log);
    if(!direct) exact(get('Max')[t],row[winner]);
    if(!direct)word(get('Max')[t],savedMax);
    for(let c=0;c<V;c++) {
      const x=op(r,`${pfx}_exp_${c}`), q=op(r,`${pfx}_probability_${c}`), shifted=get('Shifted')[t*V+c];
      exact(x.inputs,{...(direct?{}:{t}),c,logit:row[c],max:row[winner]}); exact(x.outputs,{shifted,term:terms[c]}); exact(shifted,row[c]-row[winner]);
      exact(q.inputs,{...(direct?{}:{t}),c,term:terms[c],denominator:den}); exact(q.outputs,{probability:p[t*V+c]}); exact(p[t*V+c],terms[c]/den);
      word([x.inputs.logit,x.inputs.max,x.outputs.shifted,x.outputs.term],[row[c],savedMax,shifted,terms[c]]);word(shifted,row[c]-savedMax);
      word([q.inputs.term,q.inputs.denominator,q.outputs.probability],[terms[c],den,p[t*V+c]]);word(p[t*V+c],terms[c]/den);
      if(!direct) {
        const read=op(r,`${prefix}_readout_${t}_${c}`), y=get('Y'), u=get('U');
        exact(read.inputs,{t,c,y0:y[2*t],u0:u[c],y1:y[2*t+1],u1:u[5+c],bias:get('Bias')[c]}); exact(read.outputs.logit,row[c]);
        word([read.inputs.y0,read.inputs.u0,read.inputs.y1,read.inputs.u1,read.inputs.bias,read.outputs.logit],[y[2*t],u[c],y[2*t+1],u[5+c],get('Bias')[c],row[c]]);
      }
    }
    const chosen={nextRow:winner,nextID:ids[winner],nextProbability:p[t*V+winner]};
    exact(op(r,pfx+'_argmax').inputs,maximum.inputs); exact(op(r,pfx+'_argmax').outputs,chosen);
    exact([get(direct?'NextRow':'NextRows')[t],get(direct?'NextID':'NextIDs')[t],get('NextProbability')[t]],Object.values(chosen));
    word(Object.values(op(r,pfx+'_argmax').inputs),row);word(op(r,pfx+'_argmax').outputs.nextProbability,p[t*V+winner]);word(get('NextProbability')[t],p[t*V+winner]);
  }
}
export function samplerCopies(r:Evidence,stem='',prefix='sample',provenancePrefix=''):void {
  const get=(id:string)=>val(r,stem+id), s=(suffix:string)=>op(r,prefix+'_'+suffix), V=get('InputLogits').length;
  const own=r.tensors.filter(t=>samplerIDs.some(id=>t.id===stem+id));
  exact(own.map(t=>t.id),samplerIDs.map(id=>stem+id));
  own.forEach((t,i)=>{
    exact(t.axes,[axes[i]]); exact(t.shape,[t.values.length]); exact(t.dtype,integers.has(samplerIDs[i])?'int32':'float64');
    exact(t.provenance,provenancePrefix+provenance[i]); exact(t.precision,integers.has(samplerIDs[i])||['RNGState','RNGArithmetic'].includes(samplerIDs[i])?0:8);
  });
  exact(r.steps.filter(t=>t.id.startsWith(prefix+'_')).map(t=>t.id),samplerStepIDs(V,prefix));
  const z=get('InputLogits'), scaled=get('ScaledLogits'), base=get('BaseP'), rank=get('RankCompact'), ids=IDS.slice(0,V), scale=s('scale');
  exact(scale.inputs,{temperature:scale.inputs.temperature,...Object.fromEntries(z.map((n,c)=>[`logit${c}`,n]))});
  exact(scale.outputs,Object.fromEntries(scaled.map((n,c)=>[`scaled${c}`,n]))); exact(scaled,z.map(n=>n/scale.inputs.temperature)); exact(get('BaseZ'),scaled);
  word(z.map((_,c)=>scale.inputs[`logit${c}`]),z);word(Object.values(scale.outputs),scaled);word(scaled,z.map(n=>n/scale.inputs.temperature));word(get('BaseZ'),scaled);
  distributionCopies(r,stem+'Base',prefix+'_base');
  exact(rank,Array.from({length:V},(_,i)=>i).sort((a,b)=>scaled[a]>scaled[b]?-1:scaled[a]<scaled[b]?1:ids[a]-ids[b])); exact(get('RankIDs'),rank.map(c=>ids[c]));
  const ri:Record<string,number>={},ro:Record<string,number>={};
  for(let c=0;c<V;c++) {ri[`scaled${c}`]=scaled[c];ri[`publicID${c}`]=ids[c];}
  rank.forEach((c,i)=>Object.assign(ro,{[`compact${i}`]:c,[`publicID${i}`]:ids[c],[`score${i}`]:scaled[c]})); exact(s('rank').inputs,ri);exact(s('rank').outputs,ro);
  word(scaled.map((_,c)=>s('rank').inputs[`scaled${c}`]),scaled);word(rank.map((_,i)=>s('rank').outputs[`score${i}`]),rank.map(c=>scaled[c]));
  const k=s('topk_mass').inputs.topK, km=Array(V).fill(0), kr:number[]=[],ki:Record<string,number>={topK:k},ko:Record<string,number>={}; let mass=0;
  rank.forEach((c,i)=>{
    km[c]=i<k?1:0; Object.assign(ki,{[`compact${i}`]:c,[`publicID${i}`]:ids[c],[`baseP${i}`]:base[c]});ko[`keep${i}`]=km[c];
    if(km[c]) {ki[`before${i}`]=mass;mass+=base[c];kr.push(mass);ko[`running${i}`]=mass;}
  }); ko.mass=mass;exact(s('topk_mass').inputs,ki);exact(s('topk_mass').outputs,ko);expect(mass).toBeGreaterThan(0);
  exact(get('TopKMask'),km);exact(get('TopKRunning'),kr);exact(get('TopKMass'),[mass]);
  word(get('TopKRunning'),kr);word(get('TopKMass'),[mass]);
  word(rank.map((_,i)=>s('topk_mass').inputs[`baseP${i}`]),rank.map(c=>base[c]));
  word(rank.slice(0,k).map((_,i)=>s('topk_mass').inputs[`before${i}`]),[0,...kr.slice(0,-1)]);word(rank.slice(0,k).map((_,i)=>s('topk_mass').outputs[`running${i}`]),kr);word(s('topk_mass').outputs.mass,mass);
  const kp=base.map((n,c)=>km[c]?n/mass:0),kni:Record<string,number>={mass};
  base.forEach((n,c)=>Object.assign(kni,{[`baseP${c}`]:n,[`keep${c}`]:km[c]}));exact(s('topk_normalize').inputs,kni);exact(s('topk_normalize').outputs,Object.fromEntries(kp.map((n,c)=>[`topKP${c}`,n])));exact(get('TopKP'),kp);
  word([s('topk_normalize').inputs.mass,...base.map((_,c)=>s('topk_normalize').inputs[`baseP${c}`])],[mass,...base]);word(Object.values(s('topk_normalize').outputs),kp);word(get('TopKP'),kp);
  const topP=s('nucleus').inputs.topP,ni:Record<string,number>={topP,topK:k},no:Record<string,number>={},nc:number[]=[],nb:number[]=[],nr:number[]=[],cross:number[]=[],cont:number[]=[],fm=Array(V).fill(0);let cumulative=0;
  for(let i=0;i<k;i++) {
    const c=rank[i],before=cumulative;cumulative+=kp[c];const crossed=cumulative>=topP?1:0,again=i+1<k&&(topP===1||!crossed)?1:0;
    nc.push(c);nb.push(before);nr.push(cumulative);cross.push(crossed);cont.push(again);fm[c]=1;
    Object.assign(ni,{[`compact${i}`]:c,[`publicID${i}`]:ids[c],[`topKP${i}`]:kp[c],[`before${i}`]:before});Object.assign(no,{[`running${i}`]:cumulative,[`keep${i}`]:1,[`crossed${i}`]:crossed,[`continue${i}`]:again});if(!again)break;
  } no.candidateCount=nc.length;exact(s('nucleus').inputs,ni);exact(s('nucleus').outputs,no);
  for(const [id,a] of [['NucleusCompact',nc],['NucleusIDs',nc.map(c=>ids[c])],['NucleusBefore',nb],['NucleusRunning',nr],['NucleusCrossed',cross],['NucleusContinue',cont],['FinalMask',fm]] as const)exact(get(id),a);
  word(get('NucleusBefore'),nb);word(get('NucleusRunning'),nr);word(nc.map((_,i)=>s('nucleus').inputs[`topKP${i}`]),nc.map(c=>kp[c]));word(nc.map((_,i)=>s('nucleus').inputs[`before${i}`]),nb);word(nc.map((_,i)=>s('nucleus').outputs[`running${i}`]),nr);
  let finalMass=0;const fr:number[]=[],fi:Record<string,number>={},fo:Record<string,number>={};nc.forEach((c,i)=>{Object.assign(fi,{[`compact${i}`]:c,[`topKP${i}`]:kp[c],[`before${i}`]:finalMass});finalMass+=kp[c];fr.push(finalMass);fo[`running${i}`]=finalMass;});fo.mass=finalMass;
  expect(finalMass).toBeGreaterThan(0);exact(s('final_mass').inputs,fi);exact(s('final_mass').outputs,fo);exact(get('FinalMass'),[finalMass]);exact(get('FinalRunning'),fr);
  word(get('FinalMass'),[finalMass]);word(get('FinalRunning'),fr);word(nc.map((_,i)=>s('final_mass').inputs[`topKP${i}`]),nc.map(c=>kp[c]));word(nc.map((_,i)=>s('final_mass').inputs[`before${i}`]),[0,...fr.slice(0,-1)]);word(Object.values(s('final_mass').outputs),[...fr,finalMass]);
  const fp=kp.map((n,c)=>fm[c]?n/finalMass:0),fni:Record<string,number>={mass:finalMass};kp.forEach((n,c)=>Object.assign(fni,{[`topKP${c}`]:n,[`keep${c}`]:fm[c]}));exact(s('final_normalize').inputs,fni);exact(s('final_normalize').outputs,Object.fromEntries(fp.map((n,c)=>[`finalP${c}`,n])));exact(get('FinalP'),fp);
  word([s('final_normalize').inputs.mass,...kp.map((_,c)=>s('final_normalize').inputs[`topKP${c}`])],[finalMass,...kp]);word(Object.values(s('final_normalize').outputs),fp);word(get('FinalP'),fp);
  const cc=[...nc].sort((a,b)=>ids[a]-ids[b]),cb:number[]=[],cr:number[]=[],ci:Record<string,number>={},co:Record<string,number>={};let total=0,positiveCount=0,lastPositive=-1;
  cc.forEach((c,i)=>{cb.push(total);Object.assign(ci,{[`compact${i}`]:c,[`publicID${i}`]:ids[c],[`probability${i}`]:fp[c],[`before${i}`]:total});total+=fp[c];cr.push(total);co[`running${i}`]=total;co[`positive${i}`]=fp[c]>0?1:0;if(fp[c]>0){positiveCount++;lastPositive=i;}});Object.assign(co,{positiveCount,lastPositive});
  exact(s('cdf').inputs,ci);exact(s('cdf').outputs,co);exact(get('CDFCompact'),cc);exact(get('CDFIDs'),cc.map(c=>ids[c]));exact(get('CDFBefore'),cb);exact(get('CDFRunning'),cr);expect(positiveCount).toBeGreaterThan(0);
  word(get('CDFBefore'),cb);word(get('CDFRunning'),cr);word(cc.map((_,i)=>s('cdf').inputs[`probability${i}`]),cc.map(c=>fp[c]));word(cc.map((_,i)=>s('cdf').inputs[`before${i}`]),cb);word(cc.map((_,i)=>s('cdf').outputs[`running${i}`]),cr);
  const rng=s('rng'),seed=rng.inputs.seed,full=(1664525n*BigInt(seed))%4294967296n,signed=Number(full>=2147483648n?full-4294967296n:full),sum=signed+1013904223,next=Number((BigInt(sum)+4294967296n)%4294967296n),u=next/4294967296;
  exact(rng.inputs,{seed,multiplier:1664525,increment:1013904223,modulus:4294967296});exact(rng.outputs,{signedProduct:signed,sum,nextSeed:next,uniform:u,drawCount:1});exact(get('RNGState'),[seed,next]);exact(get('RNGArithmetic'),[signed,1013904223,sum]);exact(get('Uniform'),[u]);
  let selected=-1;const si:Record<string,number>={uniform:u},so:Record<string,number>={};cc.forEach((c,i)=>{const positive=fp[c]>0?1:0,below=u<cr[i]?1:0,take=selected<0&&positive&&below?1:0;Object.assign(si,{[`compact${i}`]:c,[`probability${i}`]:fp[c],[`cumulative${i}`]:cr[i]});Object.assign(so,{[`positive${i}`]:positive,[`below${i}`]:below,[`take${i}`]:take});if(take)selected=i;});const fallback=selected<0?1:0;if(fallback)selected=lastPositive;
  Object.assign(so,{fallback,selectedCDFIndex:selected,sampledRow:cc[selected],sampledID:ids[cc[selected]],sampledProbability:fp[cc[selected]],candidateCount:nc.length});exact(s('select').inputs,si);exact(s('select').outputs,so);
  exact(get('SampledRow'),[cc[selected]]);exact(get('SampledID'),[ids[cc[selected]]]);exact(get('SampledProbability'),[fp[cc[selected]]]);
  word(get('Uniform'),[u]);word(rng.outputs.uniform,u);word(s('select').inputs.uniform,u);word(cc.map((_,i)=>s('select').inputs[`probability${i}`]),cc.map(c=>fp[c]));word(cc.map((_,i)=>s('select').inputs[`cumulative${i}`]),cr);word(s('select').outputs.sampledProbability,fp[cc[selected]]);word(get('SampledProbability'),[fp[cc[selected]]]);
}
const summary46=['sampledID','sampledProbability','candidateCount','nextSeed','classCount','sampledRow','selectedCDFIndex','positiveCount','fallback','drawCount','initialSeed','uniform','temperature','topK','topP','baseGreedyRow','baseGreedyID','baseGreedyProbability','max','denominator','logS','logsumexp','topKMass','finalMass','cdfTotal','rawLogitCount'];
const summary47=['generatedTokens','modelCalls','workTokens','finalSeed','promptTokens','newTokensConsumed','generatedCount','logicalResultTokenCount','cacheUsed','cacheEntries','stoppedEOS','stopCode','stoppedContext','stoppedBudget','currentObservedLength','rngDrawCount','scoreCells','pendingTail','pendingID','pendingPosition','selectedID','selectedModelProbability'];
const tail47=['classCount','actualMerges','strategy','temperature','topK','topP','initialSeed','maxNew','B','D','H','Dk','Dv','hiddenWidth','byteBound','contextLimit','resultByteCount'];
const tokenizerSummary=['corpusBytes','byteCount','actualMerges','tokenCount','requestedMerges','corpusTokens','eos','byteBound','vocabularyItems','corpusEqual','equal'];
// TS-only local replay. Canonical records use structure/copy checks plus --verify.
export function tsSchema(chapter:46|47,r:Defined,state:any):void {
  exact(Object.keys(r),chapter===46?['status','outputs','steps','tensors']:['status','outputs','steps','tensors','texts']);structure(r);
  const o=r.outputs,summary=chapter===46?[...summary46]:[...summary47,...(o.strategy===1?['selectedTemperatureBaseProbability','selectedSamplingProbability']:[]),...tail47];
  if(chapter===47) {
    for(let j=0;j<o.modelCalls;j++)summary.push(...['WorkTokens','ScoreCells','LastRow','OutputPosition','SelectedRow','SelectedID','SelectedModelProbability','SeedBefore','SeedAfter','StopCode',...(o.strategy===1?['SelectedSamplingProbability','SelectedTemperatureBaseProbability','Uniform','CandidateCount','Fallback']:[])].map(key=>`call${j}${key}`));summary.push(...tokenizerSummary.map(key=>'tokenizer_'+key));
  }
  exact(Object.keys(o),[...summary,...r.steps.flatMap(s=>Object.keys(s.outputs).map(k=>s.id+'_'+k))]);
  if(chapter===46) {
    exact(r.steps.map(s=>s.id),['setup',...samplerStepIDs(o.classCount),'finish']);exact(r.tensors.map(t=>t.id),['RawZ',...samplerIDs]);
    exact(step(r,'setup').inputs,state);exact(step(r,'setup').outputs,{classCount:state.V,rawLogitCount:5});exact(values(r,'RawZ'),Array.from({length:5},(_,c)=>state[`z${c}`]));exact(values(r,'InputLogits'),values(r,'RawZ').slice(0,state.V));samplerCopies(r);
    const select=step(r,'sample_select').outputs,rng=step(r,'sample_rng');for(const key of ['sampledID','sampledProbability','candidateCount','sampledRow','selectedCDFIndex','fallback'])exact(o[key],select[key]);
    exact([o.nextSeed,o.initialSeed,o.uniform,o.drawCount],[rng.outputs.nextSeed,rng.inputs.seed,rng.outputs.uniform,1]);exact([o.temperature,o.topK,o.topP],[state.temperature,state.topK,state.topP]);
    exact([o.baseGreedyRow,o.baseGreedyID,o.baseGreedyProbability],['BaseNextRow','BaseNextID','BaseNextProbability'].map(id=>values(r,id)[0]));exact([o.max,o.denominator,o.logS,o.logsumexp,o.topKMass,o.finalMass,o.cdfTotal,o.positiveCount,o.rawLogitCount],[step(r,'sample_base_max').outputs.max,...['BaseDenominator','BaseLogS','BaseLSE','TopKMass','FinalMass'].map(id=>values(r,id)[0]),values(r,'CDFRunning').at(-1),step(r,'sample_cdf').outputs.positiveCount,5]);
    exact(step(r,'finish').inputs,{sampledRow:o.sampledRow,selectedCDFIndex:o.selectedCDFIndex});exact(step(r,'finish').outputs,{sampledID:o.sampledID,sampledProbability:o.sampledProbability,candidateCount:o.candidateCount,nextSeed:o.nextSeed});expect(r.steps.length).toBe(2*state.V+15);expect(r.tensors.length).toBe(40);
  } else tsGenerationCopies(r,state);
}
export function prefixCopies(r:Defined):void {
  if(r.outputs.modelCalls<2)return;
  const N=values(r,'Call0InputIDs').length,V=r.outputs.classCount;
  exact(values(r,'Call1InputIDs').slice(0,N),values(r,'Call0InputIDs'));
  for(const [id,width] of [['Y',2],['Logits',V],['P',V]] as const) {exact(values(r,'Call1'+id).slice(0,N*width),values(r,'Call0'+id));word(values(r,'Call1'+id).slice(0,N*width),values(r,'Call0'+id));}
}
export function lastRowCopies(r:Defined,j:number):void {
  const o=r.outputs,stem=`Call${j}`,prefix=`call${j}`,T=values(r,stem+'InputIDs').length,V=o.classCount,row=values(r,'SelectedRows')[j],p=values(r,stem+'P').slice((T-1)*V,T*V),z=values(r,stem+'Logits').slice((T-1)*V,T*V),d=step(r,prefix+'_decision');
  exact(d.outputs.selectedModelProbability,p[row]);exact(values(r,'SelectedModelProbabilities')[j],p[row]);exact(o[prefix+'SelectedModelProbability'],p[row]);
  word([d.outputs.selectedModelProbability,values(r,'SelectedModelProbabilities')[j],o[prefix+'SelectedModelProbability']],[p[row],p[row],p[row]]);
  if(j===o.modelCalls-1)exact(o.selectedModelProbability,p[row]);
  if(j===o.modelCalls-1)word(o.selectedModelProbability,p[row]);
  if(o.strategy===1) {
    exact(values(r,stem+'SampleInputLogits'),z);
    word(values(r,stem+'SampleInputLogits'),z);
    if(o.temperature===1)exact(values(r,stem+'SampleBaseP'),p);
    if(o.temperature===1)word(values(r,stem+'SampleBaseP'),p);
    const base=values(r,stem+'SampleBaseP')[row],final=values(r,stem+'SampleFinalP')[row];
    exact(d.outputs.selectedTemperatureBaseProbability,base);exact(d.outputs.selectedSamplingProbability,final);
    exact(values(r,'SelectedTemperatureBaseProbabilities')[j],base);exact(values(r,'SelectedSamplingProbabilities')[j],final);
    exact(o[prefix+'SelectedTemperatureBaseProbability'],base);exact(o[prefix+'SelectedSamplingProbability'],final);
    word([d.outputs.selectedTemperatureBaseProbability,d.outputs.selectedSamplingProbability,values(r,'SelectedTemperatureBaseProbabilities')[j],values(r,'SelectedSamplingProbabilities')[j],o[prefix+'SelectedTemperatureBaseProbability'],o[prefix+'SelectedSamplingProbability']],[base,final,base,final,base,final]);
    if(j===o.modelCalls-1){exact(o.selectedTemperatureBaseProbability,base);exact(o.selectedSamplingProbability,final);}
    if(j===o.modelCalls-1)word([o.selectedTemperatureBaseProbability,o.selectedSamplingProbability],[base,final]);
  }
}
// TS-only full57 retention/purity check; never a canonical numerical oracle.
export function tsGenerationCopies(r:Defined,state:any):void {
  const o=r.outputs,sampling=o.strategy===1,prompt=generationPrompt(state.text,state.merges),numeric=Object.fromEntries(Object.keys(TINY_NUMERIC_DEFAULTS).map(k=>[k,state[k]]));
  const expectedTensors:TensorRecord[]=prompt.result.tensors.map(t=>({...t,id:'Tokenizer'+t.id,provenance:'Prompt BPE with EOS off, once. '+t.provenance}));
  exact(r.tensors.slice(0,expectedTensors.length),expectedTensors);
  const expectedSteps=['setup',...prompt.result.steps.map(s=>'tokenizer_'+s.id)],logical=[...prompt.ids],generated:number[]=[],lengths:number[]=[],rows:number[]=[],selectedRows:number[]=[],positions:number[]=[],work:number[]=[],scores:number[]=[];let seed=state.seed,stopping=0;
  exact(step(r,'setup').inputs,{...numeric,strategy:state.strategy,temperature:state.temperature,topK:state.topK,topP:state.topP,seed:state.seed,maxNew:state.maxNew});
  for(const s of prompt.result.steps){exact(step(r,'tokenizer_'+s.id),{...s,id:'tokenizer_'+s.id});}for(const k of tokenizerSummary)exact(o['tokenizer_'+k],prompt.result.outputs[k]);
  for(let j=0;j<o.modelCalls;j++) {
    const stem=`Call${j}`,prefix=`call${j}`,ids=values(r,stem+'InputIDs'),saved=tinyTrace(),forward=forwardTiny(numeric,ids,saved),T=ids.length,last=T-1;
    exact(ids,logical);expect(ids.includes(512)).toBe(false);expect(T<=3).toBe(true);expect(forward.tensors.length).toBe(57);expect(saved.steps.length).toBe(T*T+43*T+3*T*o.classCount+4);
    const actual=r.tensors.filter(t=>t.id.startsWith(stem)&&!t.id.startsWith(stem+'Sample'));const expected=forward.tensors.map(t=>({...t,id:stem+t.id,provenance:`Actual call${j} ${j===0?'prefill':'uncached full-prefix decode'}, absolute positions 0..${T-1}. ${t.provenance}`}));exact(actual,expected);expectedTensors.push(...actual);
    for(const s of saved.steps) {expectedSteps.push(prefix+'_'+s.id);exact(step(r,prefix+'_'+s.id),{...s,id:prefix+'_'+s.id,label:`${j===0?'Prefill':'Uncached decode'}: ${s.label}`,explanation:`Actual call${j}, absolute positions 0..${T-1}, no K/V reuse. Kernel explanation: ${s.explanation}`});}
    distributionCopies(r,stem,prefix,T,false);
    let selected=values(r,stem+'NextRows')[last],id=IDS[selected],seedAfter=seed;
    if(sampling){samplerCopies(r,stem+'Sample',prefix+'_sample',`Actual call${j} last-row sampling. `);expectedSteps.push(...samplerStepIDs(o.classCount,prefix+'_sample'));const tensors=r.tensors.filter(t=>t.id.startsWith(stem+'Sample'));expect(tensors.length).toBe(39);expectedTensors.push(...tensors);selected=values(r,stem+'SampleSampledRow')[0];id=IDS[selected];seedAfter=values(r,stem+'SampleRNGState')[1];}
    const probability=values(r,stem+'P')[last*o.classCount+selected],decision=step(r,prefix+'_decision');
    exact(decision.inputs,{callIndex:j,observedLength:T,lastRow:last,outputPosition:logical.length,strategy:state.strategy,seedBefore:seed});
    exact(decision.outputs,{selectedRow:selected,selectedID:id,selectedModelProbability:probability,...(sampling?{selectedTemperatureBaseProbability:values(r,stem+'SampleBaseP')[selected],selectedSamplingProbability:values(r,stem+'SampleFinalP')[selected]}:{}),seedAfter,rngDrawCount:sampling?j+1:0,cacheUsed:0,cacheEntries:0});
    const position=logical.length;logical.push(id);generated.push(id);const eos=id===512?1:0,budget=generated.length>=state.maxNew?1:0,context=logical.length>3?1:0;stopping=eos?1:budget?2:context?3:0;
    exact(step(r,prefix+'_append').inputs,{selectedID:id,EOS:512,outputPosition:position,maxNew:state.maxNew,contextLimit:3});exact(step(r,prefix+'_append').outputs,{generatedTokens:generated.length,logicalResultTokenCount:logical.length,stoppedEOS:eos,budgetReached:budget,contextExceeded:context,stopCode:stopping,continueLoop:stopping===0?1:0});
    expectedSteps.push(prefix+'_decision',prefix+'_append');lengths.push(T);rows.push(last);selectedRows.push(selected);positions.push(position);work.push((work.at(-1)||0)+T);scores.push((scores.at(-1)||0)+T*T);
    for(const [key,n] of Object.entries({WorkTokens:T,ScoreCells:T*T,LastRow:last,OutputPosition:position,SelectedRow:selected,SelectedID:id,SelectedModelProbability:probability,SeedBefore:seed,SeedAfter:seedAfter,StopCode:stopping}))exact(o[prefix+key],n);
    if(sampling)for(const [key,n] of Object.entries({Uniform:step(r,prefix+'_sample_rng').outputs.uniform,CandidateCount:step(r,prefix+'_sample_select').outputs.candidateCount,Fallback:step(r,prefix+'_sample_select').outputs.fallback}))exact(o[prefix+key],n);
    seed=seedAfter;lastRowCopies(r,j);expect(stopping===0).toBe(j<o.modelCalls-1);
  }
  prefixCopies(r);
  const outer=['PromptIDs','GeneratedIDs','ResultIDs','ConsumedGenerated','ObservedIDs','CallLengths','CallLastRows','OutputPositions','SelectedRows','SelectedModelProbabilities',...(sampling?['SelectedTemperatureBaseProbabilities','SelectedSamplingProbabilities']:[]),'WorkRunning','ScoreRunning','PendingID','PendingPosition','ResultBytes'];
  exact(r.tensors.map(t=>t.id),[...expectedTensors.map(t=>t.id),...outer]);
  exact(values(r,'PromptIDs'),prompt.ids);exact(values(r,'GeneratedIDs'),generated);exact(values(r,'ResultIDs'),logical);exact(values(r,'ObservedIDs'),logical.slice(0,-1));exact(values(r,'ConsumedGenerated'),generated.map((_,i)=>i<generated.length-1?1:0));exact(values(r,'CallLengths'),lengths);exact(values(r,'CallLastRows'),rows);exact(values(r,'SelectedRows'),selectedRows);exact(values(r,'OutputPositions'),positions);exact(values(r,'WorkRunning'),work);exact(values(r,'ScoreRunning'),scores);exact(values(r,'PendingID'),[logical.at(-1)]);exact(values(r,'PendingPosition'),[logical.length-1]);
  const reverse=r.steps.filter(s=>s.id.startsWith('result_'));expect(reverse.length).toBeGreaterThan(0);expectedSteps.push(...reverse.map(s=>s.id),'finish');exact(r.steps.map(s=>s.id),expectedSteps);
  const texts=(r as Defined&{texts:Record<string,string|string[]>}).texts;exact(Object.keys(texts),['input','decoded','strategy','stopReason','stopPolicy','pendingPolicy','cachePolicy','platformPolicy','modelVocabulary',...Object.keys(prompt.result.texts).map(k=>'tokenizer_'+k)]);for(const [k,v] of Object.entries(prompt.result.texts))exact(texts['tokenizer_'+k],v);
  exact(texts.input,state.text);exact(texts.stopReason,stopping===1?'EOS':stopping===2?'TOKEN_BUDGET':'CONTEXT_LIMIT');exact(values(r,'ResultBytes'),[...(texts.decoded as string)].map(c=>c.charCodeAt(0)));
  exact([o.generatedTokens,o.generatedCount,o.modelCalls,o.logicalResultTokenCount,o.promptTokens,o.newTokensConsumed,o.workTokens,o.scoreCells,o.finalSeed,o.rngDrawCount,o.stopCode,o.stoppedEOS,o.stoppedBudget,o.stoppedContext,o.currentObservedLength,o.pendingTail,o.pendingID,o.pendingPosition,o.selectedID,o.resultByteCount],[generated.length,generated.length,generated.length,logical.length,prompt.ids.length,generated.length-1,work.at(-1),scores.at(-1),seed,sampling?generated.length:0,stopping,stopping===1?1:0,stopping===2?1:0,stopping===3?1:0,logical.length-1,1,logical.at(-1),logical.length-1,logical.at(-1),values(r,'ResultBytes').length]);
  exact([o.cacheUsed,o.cacheEntries,o.B,o.D,o.H,o.Dk,o.Dv,o.hiddenWidth,o.byteBound,o.contextLimit],[0,0,1,2,1,2,2,3,6,3]);
  exact(step(r,'finish').outputs,{generatedTokens:generated.length,modelCalls:generated.length,workTokens:o.workTokens,finalSeed:seed,newTokensConsumed:generated.length-1,rngDrawCount:o.rngDrawCount,logicalResultTokenCount:logical.length,stopCode:stopping,resultByteCount:o.resultByteCount});
  if(!sampling){expect(r.tensors.some(t=>/Sample|SelectedTemperature/.test(t.id))).toBe(false);expect(r.steps.some(s=>s.id.includes('_sample_'))).toBe(false);expect(Object.keys(o).some(k=>/SamplingProbability|TemperatureBaseProbability|CandidateCount|Uniform|Fallback/.test(k))).toBe(false);}
  expect(r.steps.length).toBeLessThanOrEqual(436);
}
export function launch(args:string[],input?:string,cwd=ROOT) {
  return spawnSync(process.env.BOOK_PYTHON||'python3',['-E',...args],{cwd,input,encoding:'utf8',maxBuffer:32*1024*1024});
}
export function python(args:string[],input?:string,cwd=ROOT):string {
  const run=launch(args,input,cwd);expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);return run.stdout.trim();
}
export function canonical(chapter:46|47,state:unknown):any {
  return JSON.parse(python([resolve(ROOT,`code/python/p11/iv${chapter}.py`),'-'],transport(state)));
}
// Public verification always receives the COMPLETE actual record via stdin;
// full IV47 records can exceed an OS single-argument limit.
export function verify(chapter:46|47,state:unknown,record:any):any {
  const run=launch([resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`),'--verify','-'],transport({state,record}));
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);const report=JSON.parse(run.stdout);
  if(record.status==='unavailable')exact(report,{status:'verified-expected-fault',chapter:`IV-${chapter}`,code:record.code,scope:'complete-unavailable-record'});
  else {
    exact(Object.keys(report),['status','chapter','scope','modelCalls','rngDraws','stepCount','tensorCount','branchConditioning']);
    exact([report.status,report.chapter,report.scope,report.modelCalls,report.rngDraws,report.stepCount,report.tensorCount],['verified',`IV-${chapter}`,'complete-ordered-numeric-record',chapter===46?0:record.outputs.modelCalls,chapter===46?1:record.outputs.rngDrawCount,record.steps.length,record.tensors.length]);expect(typeof report.branchConditioning==='string'&&report.branchConditioning.length>0).toBe(true);
  }return report;
}
export function rejectWitness(chapter:46|47,state:unknown,record:any):void {
  const run=launch([resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`),'--verify','-'],transport({state,record}));
  expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);const report=JSON.parse(run.stdout);exact(Object.keys(report),['status','chapter','code','reason']);exact(report.status,'verification-failed');expect(report.code).not.toBe('RECORD_SCHEMA_PENDING');expect(report.reason.length).toBeGreaterThan(0);
}
// tsSchema/tsGenerationCopies replay the local TS kernel and are TS-only.
// Canonical consumers use structure, prefixCopies, lastRowCopies, samplerCopies
// and full independent --verify; none of those reevaluates TS library functions.
