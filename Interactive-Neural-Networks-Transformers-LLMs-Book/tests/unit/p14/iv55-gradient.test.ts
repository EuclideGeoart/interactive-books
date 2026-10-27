// SOURCE ONLY — corrected PRIOR proof in A_FIRST_PREPARATION/p14a; every check UNRUN.
import { describe,expect,it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV55,deriveIV55 } from '../../../src/parts/p14/model/iv55';
import { actualIV55GradientPacket,IV55_H } from './iv55-gradient';
import { defined,pythonAsync,ROOT } from '../p13/a_support';
import { transport } from '../p13/float_support';
const authorityPath=resolve(ROOT,'oracle/p14/iv55_exact.py');
describe('IV55 prior exact scoped coordinate gradients — SOURCE ONLY, UNRUN',()=>{
 for(const preUpdates of [0,1,2,3])for(const scope of [0,1])it(`prepared ${preUpdates}/scope${scope}`,async()=>{
  const state={...DEFAULT_IV55,preUpdates,scope,updates:3,eta:.5},record=defined(deriveIV55(state));
  for(const cohort of [0,1,2])for(let stage=0;stage<=(cohort===0?preUpdates:1);stage++)for(const coordinate of (cohort===0||scope===0?[0,1,2,3]:[0,3])){
   const packet=actualIV55GradientPacket(record,cohort,stage,coordinate),old=packet.weights[coordinate],plus=packet.plus.weights[coordinate],minus=packet.minus.weights[coordinate];
   expect(plus!==old&&minus!==old).toBe(true);expect(plus-old).toBe(IV55_H);expect(old-minus).toBe(IV55_H);expect(plus-minus).toBe(2*IV55_H);
   const report=JSON.parse(await pythonAsync([authorityPath,'--gradient','-'],transport({state,record,packet})));expect(report.status).toBe('verified-gradient');
   expect(packet.central===packet.gradient).toBe(true); // Zero acceptance ONLY after the whole central + actual endpoint verdict.
  }
 },120_000);
});
