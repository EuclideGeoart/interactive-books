// SOURCE ONLY — no authored import, model, pretraining or assertion has run.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV55,deriveIV55 } from '../../../src/parts/p14/model/iv55';
import type { TextState } from '../../../src/parts/p09/model/text';
import { defined,values } from '../p13/a_support';
const get=(patch:TextState={})=>defined(deriveIV55({...DEFAULT_IV55,...patch}));
const vector=(r:ReturnType<typeof get>,id:string)=>values(r,id).map(Number);
describe('IV55 real preparation, adaptation and memorization — SOURCE ONLY, UNRUN',()=>{
 it('matches the independent default pretraining and first fine-tuning hand anchors',()=>{
  const r=get();expect(Object.keys(r.outputs).slice(0,4)).toEqual(['fineTunedValidationLoss','freshValidationLoss','memorizerValidationLoss','trainableAdaptParameters']);
  expect(vector(r,'pre_stage_0_Weights')).toEqual([0,0,0,0]);expect(vector(r,'pre_stage_1_Weights')).toEqual([5/32,0,0,5/32]);expect(vector(r,'pre_stage_2_Weights')).toEqual([295/1024,0,0,295/1024]);
  expect(r.outputs.pretrainingTrainLoss).toBe(2657205/16777216);expect(r.outputs.pretrainingValidationLoss).toBe(2657205/33554432);
  expect(r.outputs.preparedInitialTrainLoss).toBe(3967925/16777216);expect(r.outputs.preparedInitialValidationLoss).toBe(3967925/33554432);expect(r.outputs.freshInitialTrainLoss).toBe(25/64);expect(r.outputs.freshInitialValidationLoss).toBe(25/128);
  expect(vector(r,'adapt_stage_1_Weights')).toEqual([13085/32768,5/64,-5/64,13085/32768]);expect(r.outputs.fineTunedTrainLoss).toBe(2892617325/17179869184);expect(r.outputs.fineTunedValidationLoss).toBe(2892617325/34359738368);
  expect(vector(r,'fresh_stage_1_Weights')).toEqual([5/32,5/64,-5/64,5/32]);expect(r.outputs.freshTrainLoss).toBe(18225/65536);expect(r.outputs.freshValidationLoss).toBe(18225/131072);expect(r.outputs.trainableAdaptParameters).toBe(4);
 });
 it('preserves all original prepared words while starting an otherwise identical adaptation task',()=>{
  for(const scope of [0,1]){const r=get({scope,preUpdates:3,updates:3}),prepared=vector(r,'pre_stage_3_Weights'),initial=vector(r,'adapt_InitialWeights');for(let k=0;k<4;k++)expect(Object.is(initial[k],prepared[k])).toBe(true);expect(vector(r,'fresh_InitialWeights')).toEqual([0,0,0,0]);expect(vector(r,'Data')).toHaveLength(56);}
 });
 it('has identical actual prepared and fresh trajectories when no pretraining occurred',()=>{
  for(const scope of [0,1])for(const eta of [0,-0,.1,.5,2]){const r=get({preUpdates:0,updates:3,scope,eta});expect((r.texts.cohortLabels as string[])[1]).toContain('no pretraining');
   for(let s=0;s<=3;s++)for(const suffix of ['Weights','Predictions','Means','MathematicalGradient','EffectiveGradient']){const a=vector(r,`adapt_stage_${s}_${suffix}`),b=vector(r,`fresh_stage_${s}_${suffix}`);expect(a).toHaveLength(b.length);for(let i=0;i<a.length;i++)expect(Object.is(a[i],b[i])).toBe(true);}
  }
 });
 it('evaluates three cohort endpoints with no extra optimizer when fine updates are zero',()=>{
  const r=get({updates:0,eta:2,scope:1});expect(r.outputs.optimizerBatches).toBe(2);expect(r.outputs.stageCount).toBe(5);expect(r.outputs.forwardSampleEvaluations).toBe(40);expect(r.outputs.finalDiagnosticBatches).toBe(3);expect(r.outputs.fineTunedValidationLoss).toBe(r.outputs.preparedInitialValidationLoss);
  expect(r.steps.filter(s=>s.id.startsWith('adapt_update_')||s.id.startsWith('fresh_update_'))).toHaveLength(0);for(const id of ['pre_stage_2_stats','adapt_stage_0_stats','fresh_stage_0_stats'])expect(r.steps.find(s=>s.id===id)!.outputs.hasNextUpdate).toBe(0);
 });
 it('retains all requested transitions at zero eta and distinguishes rows from coordinate products',()=>{
  for(const eta of [0,-0]){const r=get({preUpdates:3,updates:3,scope:1,eta});expect(Object.is(r.outputs.eta,eta)).toBe(true);expect(r.outputs.stageCount).toBe(12);expect(r.outputs.optimizerBatches).toBe(9);expect(r.outputs.forwardSampleEvaluations).toBe(96);expect(r.outputs.gradientBatches).toBe(12);expect(r.outputs.gradientContractions).toBe(48);expect(r.outputs.gradientRowContributions).toBe(48);expect(r.outputs.gradientProducts).toBe(192);expect(r.outputs.storedCoordinateUpdateRecords).toBe(36);expect(r.outputs.enabledCoordinateUpdates).toBe(24);
   for(let s=0;s<=3;s++){expect(vector(r,`adapt_stage_${s}_Weights`)).toEqual(vector(r,'pre_stage_3_Weights'));expect(vector(r,`fresh_stage_${s}_Weights`).every(x=>x===0)).toBe(true);}
  }
 });
 it('keeps the dictionary training fit distinct from its unchanged held-out fallback and true source indices',()=>{
  const r=get();expect(Object.is(r.outputs.memorizerTrainLoss,0)).toBe(true);expect(r.outputs.memorizerValidationLoss).toBe(3967925/33554432);expect(r.outputs.memorizerComparisons).toBe(32);expect(r.outputs.memorizerMatches).toBe(4);expect(r.outputs.memorizerMisses).toBe(4);expect(r.outputs.dictionaryExtraSlots).toBe(12);expect(r.outputs.memorizerForwardEvaluations).toBe(0);expect(r.outputs.memorizerGradientBatches).toBe(0);expect(r.outputs.memorizerOptimizerBatches).toBe(0);
  const dictionary=vector(r,'memorizer_Dictionary'),prepared=vector(r,'pre_stage_2_Predictions'),selected=vector(r,'memorizer_Predictions');
  for(let i=0;i<8;i++){const s=r.steps.find(s=>s.id===`memorizer_select_${i}`)!;expect(s.outputs.sourceKind).toBe(i<4?0:1);expect(s.outputs.sourceIndex0).toBe(i<4?3*i+1:2*i);expect(s.outputs.sourceIndex1).toBe(s.outputs.sourceIndex0+1);const source=i<4?dictionary:prepared;expect(Object.is(s.outputs.source0,source[s.outputs.sourceIndex0])).toBe(true);expect(Object.is(s.outputs.source1,source[s.outputs.sourceIndex1])).toBe(true);expect(selected.slice(2*i,2*i+2)).toEqual([s.outputs.source0,s.outputs.source1]);if(i>=4)expect(Object.keys(s.inputs)).not.toContain('matchedDictionary0');}
 });
 it('keeps old frozen cross weights while computing their nonzero mathematical derivatives',()=>{
  const r=get({scope:1});expect(r.outputs.trainableAdaptParameters).toBe(2);expect(vector(r,'adapt_stage_1_Weights')).toEqual([13085/32768,0,0,13085/32768]);expect(r.outputs.fineTunedTrainLoss).toBe(3279279725/17179869184);expect(r.outputs.fineTunedValidationLoss).toBe(3279279725/34359738368);expect(vector(r,'adapt_stage_0_MathematicalGradient')).toEqual([-3645/16384,-5/32,5/32,-3645/16384]);expect(vector(r,'adapt_stage_0_EffectiveGradient')).toEqual([-3645/16384,0,0,-3645/16384]);
 });
});

// These exact inventories were adopted from the ACTUAL completed numerical FIRST,
// independently recounted from source; they are not executed measurements.
describe('IV55 ordered complete evidence and cohort accounting — SOURCE ONLY, UNRUN',()=>{
 for(const preUpdates of [0,1,2,3])for(const updates of [0,1,2,3])for(const scope of [0,1])it(`inventory ${preUpdates}/${updates}/${scope}`,()=>{
  const r=get({preUpdates,updates,scope}),K=preUpdates+2*updates,S=K+3;
  expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);expect(r.steps).toHaveLength(112+29*K);expect(r.tensors).toHaveLength(52+12*K);expect(Object.keys(r.outputs)).toHaveLength(904+174*K);expect(Object.keys(r.texts)).toHaveLength(35);
  expect(r.outputs.frames).toBe(r.steps.length);expect(r.outputs.tensorCount).toBe(r.tensors.length);expect(r.outputs.stageCount).toBe(S);expect(r.outputs.optimizerBatches).toBe(K);expect(r.outputs.gradientRowContributions).toBe(4*S);expect(r.outputs.gradientProducts).toBe(16*S);expect(r.outputs.enabledCoordinateUpdates).toBe(4*preUpdates+2*updates*(scope===0?4:2));
  const aliases:string[]=[];for(const step of r.steps){expect(Object.keys(step)).toEqual(['id','label','equation','explanation','inputs','outputs']);for(const [key,value] of Object.entries(step.outputs)){const alias=`${step.id}_${key}`;aliases.push(alias);expect(Object.is(r.outputs[alias],value)).toBe(true);}}
  expect(Object.keys(r.outputs).slice(76)).toEqual(aliases);expect(new Set(aliases).size).toBe(aliases.length);expect(new Set(r.steps.map(s=>s.id)).size).toBe(r.steps.length);expect(new Set(r.tensors.map(t=>t.id)).size).toBe(r.tensors.length);
  for(const t of r.tensors){expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);expect(t.axes).toHaveLength(t.shape.length);expect(t.values).toHaveLength(t.shape.reduce((a,b)=>a*b,1));expect(t.shape.every(n=>Number.isInteger(n)&&n>0&&n<=64)).toBe(true);expect(t.values.length).toBeLessThanOrEqual(4096);expect(t.values.every(v=>Number.isFinite(Number(v)))).toBe(true);const integer=t.id==='AdaptMask'||t.id.endsWith('_Mask')||t.id.endsWith('_Matches');expect(t.dtype).toBe(integer?'int32':'float64');expect(t.precision).toBe(integer?0:8);}
  for(const [key,limit] of [['pre',preUpdates],['adapt',updates],['fresh',updates]] as const){
   const stages=limit+1,metrics=vector(r,`${key}_StageMetrics`),weights=vector(r,`${key}_StageWeights`);expect(metrics).toHaveLength(stages*2);expect(weights).toHaveLength(stages*4);
   for(let s=0;s<stages;s++){const prefix=`${key}_stage_${s}`,old=vector(r,`${prefix}_Weights`),math=vector(r,`${prefix}_MathematicalGradient`),effective=vector(r,`${prefix}_EffectiveGradient`),mask=vector(r,`${prefix}_Mask`),stats=vector(r,`${prefix}_Stats`);expect(weights.slice(4*s,4*s+4)).toEqual(old);expect(metrics.slice(2*s,2*s+2)).toEqual(vector(r,`${prefix}_Means`));expect(stats.slice(2)).toEqual([Number(s===limit),Number(s<limit)]);for(let c=0;c<4;c++)expect(Object.is(effective[c],mask[c]===1?math[c]:0)).toBe(true);
    if(s<limit){const rows=vector(r,`${key}_update_${s+1}_Update`),next=vector(r,`${key}_stage_${s+1}_Weights`),eta=key==='pre'?r.outputs.preEta:r.outputs.eta;for(let c=0;c<4;c++){const row=rows.slice(7*c,7*c+7);for(const [actual,expected] of [[row[0],old[c]],[row[1],math[c]],[row[2],effective[c]],[row[3],mask[c]],[row[4],eta*effective[c]],[row[5],old[c]-row[4]],[row[6],mask[c]===1?row[5]:old[c]],[next[c],row[6]]])expect(Object.is(actual,expected)).toBe(true);}}
   }
  }
  expect(Object.isFrozen(r)).toBe(true);expect(Object.isFrozen(r.steps)).toBe(true);expect(Object.isFrozen(r.steps[0].inputs)).toBe(true);expect(Object.isFrozen(r.tensors[0].values)).toBe(true);
 });
});
