import { describe, expect, it } from 'vitest';
import { DEFAULT_IV20, deriveIV20 } from '../../../src/parts/p04/model/iv20';
import { DEFAULT_IV21, deriveIV21 } from '../../../src/parts/p04/model/iv21';

function result(state:Record<string,number>) {
  const r = deriveIV20(state);
  if (r.status !== 'defined') throw new Error(r.reason);
  return r;
}
const gradients:Record<string,string> = {wx:'dWx',wh:'dWh',b:'dB',h0:'dH0',x0:'dX0',x1:'dX1',x2:'dX2',v:'dV',c:'dC'};
// Independently expanded canonical L(wh)=(wh^4+4wh^3-2wh^2-12wh+9)/8.
// Its exact central difference is dWh+3h²/4 at wh=1/2. Every other single
// continuous input has quadratic loss, so its central difference is exact.
// Small dyadic states/h keep these particular contractions within 53 bits.
// This source assertion is not a measured V3 pass or a rule for tanh/truncation.
describe('V3 full canonical recurrent derivatives — execution deferred', () => {
  for (const h of [2**-8,2**-10]) it(`exact dyadic default probes h=${h}`, () => {
    const state = {...DEFAULT_IV20,eta:0,horizon:3,T:3,activation:0,order:0} as Record<string,number>;
    const o = result(state).outputs;
    for (const key of [...Object.keys(gradients),'y']) {
      const plus = result({...state,[key]:state[key]+h}).outputs.initialLoss;
      const minus = result({...state,[key]:state[key]-h}).outputs.initialLoss;
      const derivative = key === 'y' ? -o.error : o[gradients[key]];
      const correction = key === 'wh' ? 3*h*h/4 : 0;
      expect((plus-minus)/(2*h) === derivative+correction,`${key}: exact polynomial correction`).toBe(true);
    }
  });
  it('truncated partials hold a saved boundary fixed rather than claim the original full derivative', () => {
    const base = {...DEFAULT_IV20,eta:0,T:3,activation:0,order:0};
    const full = result({...base,horizon:3}).outputs, short = result({...base,horizon:1}).outputs;
    expect(short.initialLoss).toBe(full.initialLoss);
    expect(full.dWx).toBe(-7/32); expect(short.dWx).toBe(7/8);
    expect(short.dWh).toBe(-35/32); expect(short.dB).toBe(-7/8);
    expect(short.boundaryAdjoint).toBe(-7/16);
    expect(short.dH0 === 0 && short.dX0 === 0 && short.dX1 === 0).toBe(true);
    expect(short.dX2).toBe(-7/16);
    // No full-forward finite-difference equality is asserted for the surrogate.
  });
});

function dependency(state:Record<string,number>) {
  const r = deriveIV21(state);
  if (r.status !== 'defined') throw new Error(r.reason);
  return r.outputs;
}
describe('V3 actual initial-state sensitivities in both dependency branches — deferred', () => {
  for (const T of [3,8]) it(`linear closed paths at T=${T}`, () => {
    const h = 2**-8, state = {...DEFAULT_IV21,T,activation:0};
    const o = dependency(state), plus = dependency({...state,h0:state.h0+h}), minus = dependency({...state,h0:state.h0-h});
    expect((plus.finalPlain-minus.finalPlain)/(2*h)).toBe(o.sensitivityPlain);
    expect((plus.finalGate-minus.finalGate)/(2*h)).toBe(o.sensitivityGate);
  });
  for (const T of [1,2,3]) it(`smooth tanh state sensitivity at T=${T}`, () => {
    const h = 2**-10, state = {...DEFAULT_IV21,T,activation:1};
    const o = dependency(state), plus = dependency({...state,h0:state.h0+h}), minus = dependency({...state,h0:state.h0-h});
    // At alpha=.5 and f=.75, each branch map has |g1|<=1, |g2|<=.5,
    // |g3|<=.25. Chain-rule composition through <=3 steps bounds |F3|<=3,
    // hence central truncation<=h²/2. Add fixed binary64 roundoff allowance.
    const budget = h*h/2 + 256*Number.EPSILON/h;
    expect(Math.abs((plus.finalPlain-minus.finalPlain)/(2*h)-o.sensitivityPlain)).toBeLessThanOrEqual(budget);
    expect(Math.abs((plus.finalGate-minus.finalGate)/(2*h)-o.sensitivityGate)).toBeLessThanOrEqual(budget);
  });
});
