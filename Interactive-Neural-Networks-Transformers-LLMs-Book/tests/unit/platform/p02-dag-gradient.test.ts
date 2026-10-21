import { describe,it,expect } from 'vitest';
import fixture from '../../../fixtures/p02/iv07.json';
import { deriveIV06 } from '../../../src/parts/p02/model/iv06';
import { deriveIV07 } from '../../../src/parts/p02/model/iv07';
import { defined } from '../p01/support';

// Independent quartic identity: central D_h L - L' = h² L'''/6.
// These small dyadic fixtures and h=2^-8 keep each loss evaluation exact in
// binary64; no transcendental library, tolerance or kink exclusion is needed.
// General arbitrary inputs require the residual budgets taught in IV-11.
describe('V3 shared-DAG central differences with exact truncation term — unexecuted',()=>{
  for(const example of fixture.cases)it(example.id,()=>{
    const state:Record<string,number>={...fixture.defaultState,...example.patch};
    const analytic=defined(deriveIV07,state).outputs;
    const h=2**-8;
    const q=state.w*state.x;
    const truncation:Record<string,number>={
      x:h*h*state.w**3*(2*q+1),
      w:h*h*state.x**3*(2*q+1),
      b:0,y:0,
    };
    for(const [key,gradient] of [['x','adjX'],['w','adjW'],['b','adjB'],['y','adjY']]){
      const minus=defined(deriveIV06,{...state,[key]:state[key]-h}).outputs.loss;
      const plus=defined(deriveIV06,{...state,[key]:state[key]+h}).outputs.loss;
      const central=(plus-minus)/(2*h);
      expect(central-analytic[gradient]===truncation[key],`${key}: exact polynomial truncation`).toBe(true);
    }
  });
});
