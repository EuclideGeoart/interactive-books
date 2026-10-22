// SOURCE ONLY — all authored imports, calculations and assertions remain UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV54,deriveIV54 } from '../../../src/parts/p13/model/iv54';
import type { TextState } from '../../../src/parts/p09/model/text';
import { defined,tensor,values } from './a_support';
const get=(patch:TextState={})=>defined(deriveIV54({...DEFAULT_IV54,...patch}));
const vector=(r:ReturnType<typeof get>,id:string)=>values(r,id).map(Number);
describe('IV54 complete actual experiment — SOURCE ONLY, UNRUN',()=>{
  for(const capacity of [0,1])for(const updates of [0,1,2,3])for(const corrupt of [0,1])it(`complete capacity${capacity}/updates${updates}/corrupt${corrupt}`,()=>{
    const r=get({capacity,updates,corrupt}),S=updates+1;
    expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);expect(r.steps).toHaveLength(42+35*updates);expect(r.tensors).toHaveLength(18+14*updates);expect(Object.keys(r.texts)).toHaveLength(26);
    expect(Object.keys(r.outputs).slice(0,4)).toEqual(['observedTrainHalfMSE','cleanTrainHalfMSE','validationHalfMSE','enabledParameters']);expect(Object.keys(r.outputs)).toHaveLength(251+159*updates);
    const aliases:string[]=[];for(const s of r.steps){expect(Object.keys(s)).toEqual(['id','label','equation','explanation','inputs','outputs']);for(const [key,value] of Object.entries(s.outputs)){const alias=`${s.id}_${key}`;aliases.push(alias);expect(Object.is(r.outputs[alias],value)).toBe(true);}}
    expect(Object.keys(r.outputs).slice(32)).toEqual(aliases);expect(new Set(aliases).size).toBe(aliases.length);expect(new Set(r.steps.map(s=>s.id)).size).toBe(r.steps.length);expect(new Set(r.tensors.map(t=>t.id)).size).toBe(r.tensors.length);
    for(const t of r.tensors){expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);expect(t.axes).toHaveLength(t.shape.length);expect(t.values).toHaveLength(t.shape.reduce((a,b)=>a*b,1));expect(t.shape.every(n=>Number.isInteger(n)&&n>0&&n<=64)).toBe(true);expect(t.values.length).toBeLessThanOrEqual(4096);expect(t.values.every(v=>Number.isFinite(Number(v)))).toBe(true);expect(t.provenance.length).toBeGreaterThan(0);}
    expect(tensor(r,'EnabledMask').dtype).toBe('int32');expect(tensor(r,'EnabledMask').precision).toBe(0);expect(vector(r,'EnabledMask')).toEqual([1,capacity,1]);
    for(const [key,value] of Object.entries({frames:42+35*updates,tensorCount:18+14*updates,featureMaps:8,stageCount:S,forwardSampleEvaluations:8*S,gradientBatches:S,gradientRowContributions:4*S,gradientContractions:3*S,optimizerBatches:updates,usedForUpdateRows:4*updates,storedCoordinateUpdateRecords:3*updates,enabledCoordinateUpdates:(capacity===1?3:2)*updates,omissionMeans:4*S,rangeComparisons:6*S,finalStage:updates}))expect(r.outputs[key],key).toBe(value);
    expect(tensor(r,'StageMetrics').shape).toEqual([S,3]);expect(tensor(r,'StageTheta').shape).toEqual([S,3]);expect(r.steps.filter(s=>s.id.endsWith('_commit'))).toHaveLength(updates);
    for(let stage=0;stage<S;stage++){
      const prefix=`stage_${stage}`,theta=vector(r,`${prefix}_Theta`),means=vector(r,`${prefix}_Means`),stats=vector(r,`${prefix}_Stats`),gradient=vector(r,`${prefix}_MathematicalGradient`),effective=vector(r,`${prefix}_EffectiveGradient`);
      expect(vector(r,'StageTheta').slice(3*stage,3*stage+3)).toEqual(theta);expect(vector(r,'StageMetrics').slice(3*stage,3*stage+3)).toEqual(means);expect(stats.slice(0,3)).toEqual(means);expect(stats.slice(5)).toEqual([Number(stage===updates),Number(stage<updates)]);expect(gradient).toHaveLength(3);
      for(let c=0;c<3;c++)expect(Object.is(effective[c],capacity===0&&c===1?0:gradient[c])).toBe(true);
      if(capacity===0)expect(Object.is(theta[1],0)).toBe(true);
      if(stage<updates){const next=vector(r,`stage_${stage+1}_Theta`),update=vector(r,`update_${stage+1}_Update`);for(let c=0;c<3;c++){const row=update.slice(c*7,c*7+7),enabled=c!==1||capacity===1;expect(row.slice(0,4)).toEqual([theta[c],gradient[c],effective[c],Number(enabled)]);expect(Object.is(row[4],.25*effective[c])).toBe(true);expect(Object.is(row[5],theta[c]-row[4])).toBe(true);expect(Object.is(next[c],enabled?row[5]:0)).toBe(true);}}
    }
    const final=vector(r,`stage_${updates}_Means`);expect([r.outputs.observedTrainHalfMSE,r.outputs.cleanTrainHalfMSE,r.outputs.validationHalfMSE]).toEqual(final);
    expect(Object.isFrozen(r)).toBe(true);expect(Object.isFrozen(r.steps)).toBe(true);expect(Object.isFrozen(r.steps[0].inputs)).toBe(true);expect(Object.isFrozen(r.tensors[0].values)).toBe(true);
  });
  it('matches independently hand-derived initial, first-step and default two-step fractions',()=>{
    const initial=get({updates:0});expect(vector(initial,'stage_0_Means')).toEqual([5/16,5/16,5/32]);expect(vector(initial,'stage_0_MathematicalGradient')).toEqual([-5/16,-5/16,-3/4]);
    const full=get({updates:1});expect(vector(full,'stage_1_Theta')).toEqual([5/64,5/64,3/16]);expect(vector(full,'stage_1_Means')).toEqual([10061/65536,10061/65536,8381/131072]);
    const restricted=get({capacity:0,updates:1});expect(vector(restricted,'stage_1_Theta')).toEqual([5/64,0,3/16]);expect(vector(restricted,'stage_1_Means')).toEqual([22477/131072,22477/131072,18877/262144]);
    const noisy=get({corrupt:1,updates:1});expect(vector(noisy,'stage_1_Theta')).toEqual([5/64,7/64,7/32]);expect(vector(noisy,'stage_1_Means')).toEqual([16201/65536,8649/65536,6969/131072]);expect(noisy.outputs.validationHalfMSE).toBeLessThan(full.outputs.validationHalfMSE);
    const actual=get();expect(vector(actual,'stage_2_Theta')).toEqual([543/4096,543/4096,321/1024]);expect(vector(actual,'stage_2_Means')).toEqual([21563669/268435456,21563669/268435456,16504709/536870912]);expect(vector(actual,'stage_2_ValidationLoss').filter((_,i)=>i%4===1)).toEqual([-5523/16384,1583/16384,1583/16384,-5523/16384]);
  });
  it('counts real zero-rate transitions and retains valid overshoot, without universal improvement claims',()=>{
    for(const eta of [0,-0]){const r=get({eta,updates:3,corrupt:1});expect(Object.is(r.outputs.eta,eta)).toBe(true);expect(r.outputs.optimizerBatches).toBe(3);expect(r.outputs.forwardSampleEvaluations).toBe(32);for(let s=0;s<=3;s++){expect(vector(r,`stage_${s}_Means`)).toEqual([15/32,5/16,5/32]);expect(vector(r,`stage_${s}_Theta`).every(x=>x===0)).toBe(true);}}
    const overshoot=get({eta:2,updates:1});expect(vector(overshoot,'stage_1_Theta')).toEqual([5/8,5/8,3/2]);expect(overshoot.outputs.observedTrainHalfMSE).toBe(765/1024);expect(overshoot.outputs.observedTrainHalfMSE).toBeGreaterThan(5/16);
  });
});
