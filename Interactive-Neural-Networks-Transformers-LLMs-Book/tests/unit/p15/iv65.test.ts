// Actual-source/manual worksheet SOURCE. All imports, arithmetic, calls and assertions UNRUN.
import { expect,it } from 'vitest';
import { DEFAULT_IV65,deriveIV65 } from '../../../src/parts/p15/model/iv65';
import { evaluateReliability,reliabilityTrace } from '../../../src/parts/p15/model/evaluation';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
function root(changes:Record<string,number>={}):DefinedTextResult {const r=deriveIV65({...DEFAULT_IV65,...changes});if(r.status!=='defined')throw Error(r.reason);return r;}
function values(r:DefinedTextResult,suffix:string):number[] {const t=r.tensors.find(t=>t.id===`reliability_${suffix}`);if(!t)throw Error(`Missing actual tensor ${suffix}`);return t.values as number[];}
it('matches the full SIX-item default worksheet, exact rounded calibration and complete source inventory — UNRUN',()=>{
 const r=root();
 for(const [key,value]of Object.entries({fullCount:6,fullCorrect:3,fullTP:2,fullFN:1,fullFP:2,fullTN:1,fullSSE:7/4,fullAccuracy:1/2,fullBrier:7/24,fullPrecision:1/2,fullRecall:2/3,fullAccuracyMin:2/5,fullAccuracyMax:3/5,fullBrierMin:19/80,fullBrierMax:27/80,fullAccuracyMinId:0,fullAccuracyMaxId:2,fullBrierMinId:2,fullBrierMaxId:0,fullMaxAbsoluteResidual:3/4,fullMaxAbsoluteBinGap:1/4,fullSquareUnderflowCount:0,fullContributionUnderflowCount:0,frames:137,tensorCount:46}))expect(r.outputs[key]).toBe(value);
 expect(r.outputs.cleanBrier).toBe(r.outputs.fullBrier);expect(r.outputs.fullCalibrationGap).toBe(6004799503160661/2**55);
 expect(values(r,'full_LooScores')).toEqual([27/16,2/5,27/80,27/16,2/5,27/80,19/16,3/5,19/80,19/16,3/5,19/80,3/2,2/5,3/10,3/2,3/5,3/10]);
 expect(r.steps).toHaveLength(137);expect(r.tensors).toHaveLength(46);expect(r.tensors.reduce((n,t)=>n+t.values.length,0)).toBe(283);
 expect(Object.keys(r.outputs)).toHaveLength(715);expect(Object.keys(r.texts)).toHaveLength(64);
 expect(Object.keys(r.outputs).slice(0,4)).toEqual(['fullAccuracy','fullBrier','cleanAccuracy','cleanBrier']);
 expect(r.texts.prompts).toEqual(['2+2','2+3','3+3','3+4','4+4','4+5']);expect(r.texts.candidates).toEqual(['4','6','7','7','8','10']);
});
it('keeps deliberate full-score inflation separate from the SAME clean cohort and fresh omission endpoints — UNRUN',()=>{
 const before=root({m:4}),r=root({m:4,blend:1});
 expect(r.outputs.fullAccuracy).toBe(5/6);expect(r.outputs.fullBrier).toBe(1/12);expect(r.outputs.fullCalibrationGap).toBe(0);
 expect(r.outputs.cleanAccuracy).toBe(1/2);expect(r.outputs.cleanBrier).toBe(1/4);expect(r.outputs.cleanBrier).toBe(before.outputs.cleanBrier);
 expect(values(r,'clean_MemberIds')).toEqual([4,5]);expect(values(r,'clean_LooScores')).toEqual([1/4,0,1/4,1/4,1,1/4]);expect(values(r,'clean_EndpointIds')).toEqual([4,5,4,4]);
 expect(r.steps).toHaveLength(93);expect(r.tensors).toHaveLength(45);expect(r.tensors.reduce((n,t)=>n+t.values.length,0)).toBe(261);expect(Object.keys(r.outputs)).toHaveLength(544);
 const selected=root({m:2});expect(selected.outputs.fullBrier).toBe(7/24);expect(selected.outputs.cleanAccuracy).toBe(1/4);expect(selected.outputs.cleanBrier).toBe(13/32);
});
it('omits singleton/empty clean metrics individually without fake scores or empty tensors — UNRUN',()=>{
 const one=root({m:5}),empty=root({m:6,blend:1});
 expect(one.outputs.cleanCount).toBe(1);expect(one.outputs.cleanPrecision).toBe(0);expect(Object.hasOwn(one.outputs,'cleanRecall')).toBe(false);expect(one.texts.cleanRecallAvailability).toContain('no actual positives');
 expect(one.outputs.cleanBrier).toBe(1/4);expect(one.outputs.cleanCalibrationGap).toBe(1/2);expect(one.tensors.some(t=>t.id==='reliability_clean_Endpoints')).toBe(false);
 expect([one.steps.length,one.tensors.length,one.tensors.reduce((n,t)=>n+t.values.length,0),Object.keys(one.outputs).length]).toEqual([86,39,242,490]);
 expect(empty.outputs.fullAccuracy).toBe(1);expect(empty.outputs.fullBrier).toBe(0);expect(empty.outputs.cleanCount).toBe(0);expect(empty.outputs.cleanSSE).toBe(0);
 for(const key of ['cleanAccuracy','cleanBrier','cleanPrecision','cleanRecall','cleanCalibrationGap','cleanMaxAbsoluteBinGap','cleanAccuracyMin','cleanBrierMax'])expect(Object.hasOwn(empty.outputs,key)).toBe(false);
 expect(empty.texts.cleanMemberIds).toEqual([]);expect(empty.texts.cleanLooAvailability).toContain('n=0');
 expect([empty.steps.length,empty.tensors.length,empty.tensors.reduce((n,t)=>n+t.values.length,0),Object.keys(empty.outputs).length]).toEqual([84,32,233,458]);
 for(const r of [one,empty])for(const t of r.tensors)expect(t.shape.every(n=>n>0)).toBe(true);
});
it('separates threshold decisions from Brier/calibration and coarse zero-gap from individual correctness — UNRUN',()=>{
 const ordinary=root(),high=root({tau:1}),low=root({tau:0});
 expect(high.outputs.fullAccuracy).toBe(1/2);expect(Object.hasOwn(high.outputs,'fullPrecision')).toBe(false);expect(high.outputs.fullRecall).toBe(0);expect(low.outputs.fullRecall).toBe(1);
 for(const r of [high,low]){expect(r.outputs.fullBrier).toBe(ordinary.outputs.fullBrier);expect(r.outputs.fullCalibrationGap).toBe(ordinary.outputs.fullCalibrationGap);}
 const half=root({p0:.5,p1:.5,p2:.5,p3:.5,p4:.5,p5:.5}),three=root({p0:.75,p1:.75,p2:.75,p3:.75,p4:.75,p5:.75});
 expect(half.outputs.fullAccuracy).toBe(1/2);expect(half.outputs.fullBrier).toBe(1/4);expect(half.outputs.fullCalibrationGap).toBe(0);expect(half.texts.fullBin0Availability).toContain('binN=0');
 expect(half.tensors.some(t=>t.id==='reliability_full_bin0_Metrics')).toBe(false);expect(three.outputs.fullAccuracy).toBe(1/2);expect(three.outputs.fullBrier).toBe(5/16);expect(three.outputs.fullCalibrationGap).toBe(1/4);
});
it('preserves raw/copy/exposed signed zeros and nonzero residual or gap with rounded-zero products — UNRUN',()=>{
 const copy=root({p1:-0}),positive=root({p1:-0,m:2,blend:0}),negative=root({p1:-0,m:2,blend:-0});
 for(const r of [copy,positive,negative])expect(Object.is(values(r,'Raw')[1],-0)).toBe(true);
 expect(Object.is(values(copy,'Rows')[9],-0)).toBe(true);expect(Object.is(values(positive,'Rows')[9],0)).toBe(true);expect(Object.is(values(negative,'Rows')[9],-0)).toBe(true);
 expect(Object.is(values(copy,'Rows')[11],-0)).toBe(true);expect(Object.is(values(copy,'Rows')[12],0)).toBe(true);
 const squared=root({p0:1,p1:Number.MIN_VALUE,p2:0,p3:1,p4:1,p5:0});expect(squared.outputs.fullBrier).toBe(0);expect(squared.outputs.fullMaxAbsoluteResidual).toBe(Number.MIN_VALUE);expect(squared.outputs.fullSquareUnderflowCount).toBe(1);
 const contribution=root({p0:1,p1:Number.MIN_VALUE,p2:.5,p3:1,p4:1,p5:.5});const bin=values(contribution,'full_bin0_Metrics');
 expect(bin[0]).toBe(Number.MIN_VALUE);expect(bin[3]).toBe(Number.MIN_VALUE);expect(bin[4]).toBe(1/6);expect(bin[5]).toBe(0);expect(contribution.outputs.fullContributionUnderflowCount).toBe(1);
});
it('retains complete helper capture and source caps while never recomputing omitted metric tensors — UNRUN',()=>{
 const tr=reliabilityTrace(),helper=evaluateReliability(DEFAULT_IV65,tr,'Review');expect(Object.keys(helper)).toEqual(['state','summary','tensors','texts']);expect(tr.steps).toHaveLength(135);
 expect(Object.isFrozen(helper)).toBe(true);expect(Object.isFrozen(helper.tensors[0].values)).toBe(true);
 for(const m of [0,1,2,3,4,5,6]){const r=root({m});expect(r.steps.length).toBeLessThanOrEqual(137);expect(r.tensors.length).toBeLessThanOrEqual(47);for(const t of r.tensors){expect(t.shape.length).toBeLessThanOrEqual(2);expect(t.shape.every(n=>n>0&&n<=10)).toBe(true);expect(t.values.length).toBeLessThanOrEqual(42);}}
});

it('fresh deletion folds retain tiny squares that a rounded-total subtraction destroys — UNRUN',()=>{
 for(const [p2,retainedSSE]of [[0,2**-54],[2**-27,2**-53]]) {
  const r=root({p0:0,p1:2**-27,p2,p3:1,p4:1,p5:0}),omission=values(r,'full_LooScores');
  expect(r.outputs.fullSSE).toBe(1);expect(omission[0]).toBe(retainedSSE);expect(omission[2]).toBe(retainedSSE/5);expect(omission[2]).toBeGreaterThan(0);
  expect(r.outputs.fullSSE-values(r,'Rows')[5]).toBe(0); // Deliberately WRONG shortcut, contrasted with the positive fresh result.
 }
});
