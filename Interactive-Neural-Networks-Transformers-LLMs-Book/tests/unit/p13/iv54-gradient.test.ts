// SOURCE ONLY — prior proof in D_FIRST_PREPARATION.md/p13d.md; no authored code executed.
import { describe,expect,it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV54,deriveIV54 } from '../../../src/parts/p13/model/iv54';
import { actualIV54GradientPacket,IV54_H } from './iv54-gradient';
import { defined,ROOT,python } from './a_support';
import { transport } from './float_support';
const authorityPath=resolve(ROOT,'oracle/p13/iv54_exact.py');
describe('IV54 prior exact quadratic V3 scope — SOURCE ONLY, UNRUN',()=>{
  for(const eta of [.25,2])for(const capacity of [0,1])for(const corrupt of [0,1])it(`eta${eta}/capacity${capacity}/corrupt${corrupt}`,()=>{
    const state={...DEFAULT_IV54,eta,capacity,corrupt,updates:3},record=defined(deriveIV54(state));
    for(let stage=0;stage<=3;stage++)for(const coordinate of (capacity===0?[0,2]:[0,1,2])){
      const packet=actualIV54GradientPacket(record,stage,coordinate),old=packet.theta[coordinate],plus=packet.plus.theta[coordinate],minus=packet.minus.theta[coordinate];
      expect(plus!==old&&minus!==old).toBe(true);expect(plus-old).toBe(IV54_H);expect(old-minus).toBe(IV54_H);expect(plus-minus).toBe(2*IV54_H);
      // Zero numerical residual has a PRIOR bit-count proof only for this scope.
      // This verdict first binds the whole central public root and full actual endpoints.
      const report=JSON.parse(python([authorityPath,'--gradient','-'],transport({state,record,packet})));expect(report.status).toBe('verified-gradient');
      expect(packet.central===packet.gradient).toBe(true); // Accept zero only after whole central + endpoint binding.
    }
  });
});
