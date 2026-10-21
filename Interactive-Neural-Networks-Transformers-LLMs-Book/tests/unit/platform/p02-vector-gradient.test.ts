import { describe,it,expect } from 'vitest';
import fixture from '../../../fixtures/p02/iv09.json';
import { deriveIV09 } from '../../../src/parts/p02/model/iv09';
import { defined } from '../p01/support';

// For one varied input/parameter and a fixed ReLU region, prediction is affine
// and half-square loss is quadratic. Central differences are exact here for
// these small dyadic fixtures/h; assert the branch condition before comparing.
// This does not grant a derivative at a kink or a budget for arbitrary inputs.
const gradientKeys:Record<string,string>={x0:'dX0',x1:'dX1',w00:'dW00',w01:'dW01',w10:'dW10',w11:'dW11',b0:'dB0',b1:'dB1',v0:'dV0',v1:'dV1',c:'dC'};
describe('V3 two-neuron gradients in fixed smooth regions — execution deferred',()=>{
  for(const example of fixture.cases.filter(c=>c.id!=='kink-second'))it(example.id,()=>{
    const state:Record<string,number>={...fixture.defaultState,...example.patch};
    const analytic=defined(deriveIV09,state).outputs;
    const h=2**-8;
    for(const key of Object.keys(state)){
      const minus=defined(deriveIV09,{...state,[key]:state[key]-h}).outputs;
      const plus=defined(deriveIV09,{...state,[key]:state[key]+h}).outputs;
      for(const z of ['z0','z1']){
        expect(analytic[z]!==0 && minus[z]!==0 && plus[z]!==0,`${key}: excludes kink`).toBe(true);
        expect((minus[z]>0)===(analytic[z]>0) && (plus[z]>0)===(analytic[z]>0),`${key}: same region`).toBe(true);
      }
      const central=(plus.loss-minus.loss)/(2*h);
      const gradient=key==='y'?-analytic.error:analytic[gradientKeys[key]];
      expect(central===gradient,`${key}: independently evaluated quadratic difference`).toBe(true);
    }
  });
});

import batchFixture from '../../../fixtures/p02/iv10.json';
import { deriveIV10 } from '../../../src/parts/p02/model/iv10';

describe('V3 affine batch gradients and independent demonstration seeds — unexecuted',()=>{
  for(const example of batchFixture.cases)it(example.id,()=>{
    const state:Record<string,number>={...batchFixture.defaultState,...example.patch};
    const analytic=defined(deriveIV10,state).outputs;
    const h=2**-8;
    for(const key of Object.keys(state).filter(key=>key!=='reduction')){
      const minus=defined(deriveIV10,{...state,[key]:state[key]-h}).outputs.loss;
      const plus=defined(deriveIV10,{...state,[key]:state[key]+h}).outputs.loss;
      let gradient=0;
      if(key.startsWith('x'))gradient=analytic[`dX${key.slice(1)}`];
      else if(key.startsWith('w'))gradient=analytic[`dW${key.slice(1)}`];
      else if(key.startsWith('b'))gradient=analytic[`dB${key.slice(1)}`];
      else if(key.startsWith('y'))gradient=-analytic.reductionFactor*analytic[`e${key.slice(1)}`];
      // g/v demonstrate general VJP/JVP; neither belongs to the loss objective.
      expect((plus-minus)/(2*h)===gradient,`${key}: sample factor appears exactly once`).toBe(true);
    }
  });
});
