// SOURCE ONLY — every import, old/new forward, assertion and update is UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV52,deriveIV52 } from '../../../src/parts/p13/model/iv52';
import { TRAINABLE_KEYS,finiteReadout } from '../../../src/parts/p13/model/training';
import { TINY_NUMERIC_DEFAULTS,forwardTiny,tinyTrace } from '../../../src/parts/p10/model/tiny';
import { tokenizePackingDocument } from '../../../src/parts/p13/model/packing';
import type { TextState,DefinedTextResult } from '../../../src/parts/p09/model/text';
import { defined } from './a_support';
const defaults:TextState={...DEFAULT_IV52};
const get=(patch:TextState={})=>defined(deriveIV52({...defaults,...patch}));
const same=(a:unknown,b:unknown)=>expect(JSON.stringify(a)).toBe(JSON.stringify(b));
function tensor(r:DefinedTextResult,id:string){const t=r.tensors.find(t=>t.id===id);expect(t,id).toBeDefined();return t!;}
const values=(r:DefinedTextResult,id:string)=>tensor(r,id).values as number[];
function copies(r:DefinedTextResult,s:TextState):void{
  const params={...TINY_NUMERIC_DEFAULTS,merges:s.merges as number,...Object.fromEntries(TRAINABLE_KEYS.map(k=>[k,s[k] as number]))};
  for(const [d,key] of ['docA','docB'].entries()){
    const doc=tokenizePackingDocument(s[key] as string,s.merges as number,key as 'docA'|'docB');
    same(r.steps.filter(t=>t.id.startsWith(key+'_')&&t.id!==key+'_append_eos'),doc.result.steps.map(t=>({...t,id:key+'_'+t.id})));
    same(r.tensors.filter(t=>doc.result.tensors.some(old=>t.id===key+'_'+old.id)),doc.result.tensors.map(t=>({...t,id:key+'_'+t.id,provenance:`Actual ${key} IV39 call; fixed corpus abab, EOS off. ${t.provenance}`})));
    same(values(r,key+'_ContentIDs'),doc.contentIDs);same(values(r,key+'_SequenceIDs'),doc.sequenceIDs);
    if(d>=Number(s.batchSize)){expect(r.steps.some(t=>t.id.startsWith('forwardB_')||t.id.startsWith('postB_'))).toBe(false);expect(r.tensors.some(t=>t.id.startsWith('forwardB_')||t.id.startsWith('postB_'))).toBe(false);continue;}
    const prefix=d?'forwardB':'forwardA',tr=tinyTrace(),f=forwardTiny(params,doc.contentIDs,tr);
    same(r.steps.filter(t=>t.id.startsWith(prefix+'_')&&!t.id.startsWith(prefix+'_loss_')),tr.steps.map(t=>({...t,id:prefix+'_'+t.id})));
    same(r.tensors.filter(t=>t.id.startsWith(prefix+'_')),f.tensors.map(t=>({...t,id:prefix+'_'+t.id,provenance:`Actual isolated ${prefix} at initial weights; positions restart at zero. ${t.provenance}`})));
    for(let t=0;t<f.T;t++){
      const p=`post${d?'B':'A'}_${t}`,trace=tinyTrace(),after=finiteReadout((f.tensors.find(t=>t.id==='Y')!.values as number[]).slice(2*t,2*t+2),values(r,'ThetaAfter'),doc.activeIDs,trace,p);
      // Exclude only this wrapper's loss from the same-implementation direct-distribution copy view.
      same(r.steps.filter(t=>t.id.startsWith(p+'_')&&t.id!==p+'_loss'),trace.steps);
      same(r.tensors.filter(t=>t.id.startsWith(p+'_')),after.tensors.map(t=>({...t,id:p+'_'+t.id,provenance:`Actual ${p} updated readout on saved initial Y, not another encoder forward. ${t.provenance}`})));
    }
  }
}
function arithmetic(r:DefinedTextResult):void{
  const N=r.outputs.validTargets,R=r.outputs.predictionRows,V=r.outputs.classCount,ids=values(r,'ActiveIDs');
  const docIDs=values(r,'RowDocIDs'),positions=values(r,'RowPositions'),targets=values(r,'TargetIDs'),masks=values(r,'RequestedMask'),targetRows=values(r,'TargetRows'),dLogits=values(r,'dLogits');
  expect(masks.reduce((a,b)=>a+b,0)).toBe(N);
  let before=0,after=0;
  for(let row=0;row<R;row++){
    const d=docIDs[row]?'B':'A',t=positions[row],p=values(r,'forward'+d+'_P'),logits=values(r,'forward'+d+'_Logits'),max=values(r,'forward'+d+'_Max')[t],logS=values(r,'forward'+d+'_LogS')[t],c=ids.indexOf(targets[row]);
    expect(targetRows[row]).toBe(c);const nll=(max-logits[t*V+c])+logS;
    expect(values(r,'BeforeNLL')[row]===nll).toBe(true);expect(values(r,'BeforeTargetProbability')[row]===p[t*V+c]).toBe(true);
    before=before+masks[row]*nll;expect(values(r,'BeforeLossRunning')[row]===before).toBe(true);
    for(let c=0;c<5;c++){const expected=c<V?(masks[row]*(p[t*V+c]-Number(c===targetRows[row])))/N:0;expect(dLogits[row*5+c]===expected).toBe(true);}
    const post=`post${d}_${t}`,postLogits=values(r,post+'_Z'),postMax=r.steps.find(s=>s.id===post+'_class_max')!.outputs.max;
    const postNLL=(postMax-postLogits[c])+values(r,post+'_LogS')[0];expect(values(r,'AfterNLL')[row]===postNLL).toBe(true);after=after+masks[row]*postNLL;expect(values(r,'AfterLossRunning')[row]===after).toBe(true);
  }
  expect(r.outputs.lossSumBefore===before).toBe(true);expect(r.outputs.lossSumAfter===after).toBe(true);expect(r.outputs.meanNLLBefore===before/N).toBe(true);expect(r.outputs.meanNLLAfter===after/N).toBe(true);
  for(let k=0;k<15;k++){
    const c=k%5,d=k<10?Math.floor(k/5):-1;let g=0;
    for(let row=0;row<R;row++){const rowG=dLogits[row*5+c],y=values(r,docIDs[row]?'forwardB_Y':'forwardA_Y');g=g+(d<0?rowG:y[2*positions[row]+d]*rowG);}
    expect(values(r,'Gradient')[k]===g).toBe(true);
    const update=r.steps.find(s=>s.id==='optimizer_parameter_'+k)!;expect(update.inputs.theta===values(r,'ThetaBefore')[k]).toBe(true);expect(update.inputs.gradient===g).toBe(true);expect(update.outputs.thetaNew===values(r,'ThetaAfter')[k]).toBe(true);
    expect(update.outputs.thetaNew===update.inputs.theta-update.outputs.delta).toBe(true);
  }
  same(values(r,'dU'),values(r,'Gradient').slice(0,10));same(values(r,'db'),values(r,'Gradient').slice(10));same(values(r,'UAfter'),values(r,'ThetaAfter').slice(0,10));same(values(r,'BiasAfter'),values(r,'ThetaAfter').slice(10));
}
describe('IV52 complete actual batch/update records — SOURCE ONLY, UNRUN',()=>{
  it('binds default/max/batch-one counts, full metadata, single aliases and every actual old/new copy',()=>{
    for(const [patch,frames,count] of [[{},217,211],[{batchSize:1},145,143],[{docA:'aa',docB:'bb',merges:2},441,271]] as Array<[TextState,number,number]>){
      const s={...defaults,...patch},r=get(patch);expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);expect(Object.keys(r.outputs).slice(0,4)).toEqual(['meanNLLBefore','meanNLLAfter','validTargets','completedUpdates']);
      expect(r.steps).toHaveLength(frames);expect(r.tensors).toHaveLength(count);expect(r.outputs.frames).toBe(frames);expect(r.outputs.tensorCount).toBe(count);expect(Object.keys(r.texts)).toHaveLength(35);
      expect(Object.keys(r.outputs)).toEqual([...Object.keys(r.outputs).slice(0,45),...r.steps.flatMap(s=>Object.keys(s.outputs).map(k=>s.id+'_'+k))]);
      expect(new Set(r.steps.map(s=>s.id)).size).toBe(frames);expect(new Set(r.tensors.map(t=>t.id)).size).toBe(count);
      for(const step of r.steps){expect(Object.keys(step)).toEqual(['id','label','equation','explanation','inputs','outputs']);for(const [key,value] of Object.entries(step.outputs))expect(r.outputs[step.id+'_'+key]===value).toBe(true);}
      for(const t of r.tensors){expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);expect(t.axes).toHaveLength(t.shape.length);expect(t.shape.reduce((a,b)=>a*b,1)).toBe(t.values.length);expect(t.values.length).toBeLessThanOrEqual(20);expect(Math.max(...t.shape)).toBeLessThanOrEqual(15);expect(t.precision).toBe(t.dtype==='int32'?0:8);for(let i=0;i<t.values.length;i++){expect(Object.hasOwn(t.values,i)).toBe(true);expect(typeof t.values[i]).toBe(t.dtype==='bool'?'boolean':'number');}}
      copies(r,s);arithmetic(r);
    }
  });
  it('weights unequal document lengths by included tokens and retains selected mask-zero rows',()=>{
    const cases:TextState[]=[{docA:'a',docB:'aa'},{docA:'ab',docB:'ba',mA0:0,mA1:0},{docA:'ab',docB:'ab',merges:1},{batchSize:1,docB:'bb',mB0:0,mB1:0}];
    for(const patch of cases){
      const r=get(patch);arithmetic(r);expect(r.outputs.fullForwardCalls).toBe(patch.batchSize??2);expect(r.outputs.postReadoutRows).toBe(r.outputs.predictionRows);
      if(patch.mA0===0){expect(r.tensors.some(t=>t.id==='forwardA_Y')).toBe(true);expect(values(r,'BeforeNLL')[0]).toBeGreaterThan(0);expect(values(r,'BeforeWeightedNLL')[0]).toBe(0);}
    }
  });
  it('keeps SGD unused moments zero and Adam moment/counter arithmetic real at eta0',()=>{
    for(const optimizer of [0,1]){
      const r=get({optimizer,eta:0});same(values(r,'ThetaAfter'),values(r,'ThetaBefore'));expect(r.outputs.meanNLLAfter===r.outputs.meanNLLBefore).toBe(true);same(values(r,'CountersAfter'),[optimizer,1]);
      if(optimizer===0){expect(values(r,'MAfter').every(x=>x===0)).toBe(true);expect(values(r,'VAfter').every(x=>x===0)).toBe(true);}
      else {expect(values(r,'MAfter').some(x=>x!==0)).toBe(true);expect(values(r,'VAfter').some(x=>x>0)).toBe(true);for(const s of r.steps.filter(s=>/^optimizer_parameter_/.test(s.id)))expect(s.outputs.denominator===s.outputs.root+1e-8).toBe(true);}
      arithmetic(r);
    }
  });
  it('preserves inactive raw columns without making inactive probabilities or gradients',()=>{
    const a=get(),b=get({u04:2,u13:-2,b4:4});expect(b.outputs.meanNLLBefore===a.outputs.meanNLLBefore).toBe(true);expect(b.outputs.meanNLLAfter===a.outputs.meanNLLAfter).toBe(true);
    for(const k of [3,4,8,9,13,14]){expect(values(b,'Gradient')[k]===0).toBe(true);expect(values(b,'ThetaAfter')[k]===values(b,'ThetaBefore')[k]).toBe(true);}
    expect(tensor(b,'forwardA_P').shape).toEqual([1,3]);expect(tensor(b,'postA_0_P').shape).toEqual([3]);
  });
  it('detaches and freezes the complete record and permits a later independent edit',()=>{
    const raw={...defaults},r=defined(deriveIV52(raw)),saved=JSON.stringify(r);raw.docA='aa';deriveIV52(raw);expect(JSON.stringify(r)).toBe(saved);
    function visit(v:unknown):void{if(v&&typeof v==='object'){expect(Object.isFrozen(v)).toBe(true);Object.values(v).forEach(visit);}}visit(r);expect(()=>{r.tensors[0].values[0]=-999;}).toThrow(TypeError);
  });
});
