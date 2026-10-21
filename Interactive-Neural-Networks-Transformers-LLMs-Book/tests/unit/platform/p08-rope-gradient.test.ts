// Real coordinate central truncation is ZERO at fixed integer positions; UNRUN.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p08/iv36.json';
import { DEFAULT_IV36, deriveIV36 } from '../../../src/parts/p08/model/iv36';
import { authority, defined, radius, type Defined, type State } from '../p08/support';

function evaluationBudget(r: Defined): number {
  const pairs = r.outputs.D/2;
  let productL1 = 0, rotationEnvelope = 0;
  for (let pair=0;pair<pairs;pair++) {
    const dot = r.steps.find(s => s.id === `dot_${pair}`)!;
    productL1 += Math.abs(dot.outputs.product0)+Math.abs(dot.outputs.product1);
    const absoluteProducts = (route: string) => {
      const st = r.steps.find(s => s.id === `${route}_rotate_${pair}`)!;
      return [0,1,2,3].reduce((sum,i) => sum+Math.abs(st.outputs[`product${i}`]),0);
    };
    rotationEnvelope += absoluteProducts('q')*absoluteProducts('k');
  }
  // <=2 pairs, four multiplies/two adds per rotation, two dot products/pair,
  // fixed bounded angles and <=4ulp elementary-function premise. This factor
  // is predeclared, with no max(1,scale) and no fitted observed-error term.
  return 8192*Number.EPSILON*(productL1+rotationEnvelope)/Math.sqrt(r.outputs.D);
}
function central(state: State, key: string, h: number) {
  const plus = defined(deriveIV36,{...state,[key]:state[key]+h}), minus = defined(deriveIV36,{...state,[key]:state[key]-h});
  const a = plus.outputs.score, b = minus.outputs.score, value = (a-b)/(2*h);
  const budget = (evaluationBudget(plus)+evaluationBudget(minus)+8*Number.EPSILON*(Math.abs(a)+Math.abs(b)))/(2*h)+8*Number.EPSILON*Math.abs(value);
  return {value,budget};
}

describe('Part VIII V3 manually derived coordinate partials, fixed integer positions — UNRUN', () => {
  for (const h of [2**-8,2**-12,2**-16]) it(`literal zero-angle D4 hand partials h=${h}`, () => {
    // Extra target-runtime acceptance property; the general4ulp premise alone does not imply this.
    expect(Math.sqrt(4) === 2).toBe(true);
    const state = {...DEFAULT_IV36,...fixture.manualV3.patch}; expect(defined(deriveIV36,state).outputs.score).toBe(fixture.manualV3.score);
    expect(fixture.manualV3.realCentralTruncation).toBe(0); expect(fixture.manualV3.positionsFixed).toBe(true);
    for (const [prefix,partials] of [['q',fixture.manualV3.qPartials],['k',fixture.manualV3.kPartials]] as const) for (let d=0;d<4;d++) {
      const probe = central(state,`${prefix}${d}`,h);
      // Exact dyadic coordinates, h, identity rotations and score divisor2.
      expect(probe.value === partials[d]).toBe(true);
      expect(Math.abs(probe.value-partials[d])).toBeLessThanOrEqual(probe.budget);
    }
  });
  const patches = [{},{D:2},{m:7,n:2},{base:1,q0:1,q1:2,q2:-1,q3:-2,k0:3,k1:-1,k2:3,k3:-1},
    {q0:2**-40,q1:-(2**-40),q2:0,q3:2**-40,k0:2**-40,k1:0,k2:0,k3:2**-40}];
  for (const [index,patch] of patches.entries()) for (const h of [2**-8,2**-12,2**-16]) it(`independent relative-bilinear partials case${index} h=${h}`, () => {
    const state = {...DEFAULT_IV36,...patch}, expected = authority(36,state);
    expect(state.D === 2 || state.D === 4).toBe(true); expect(Number.isInteger(state.m) && Number.isInteger(state.n)).toBe(true);
    expect(expected.analysis.realCentralTruncation).toBe(0);
    for (const prefix of ['q','k']) for (let d=0;d<state.D;d++) {
      const partial = expected.analysis[`${prefix}Partials`][d], truth = Number(partial.value), probe = central(state,`${prefix}${d}`,h);
      const budget = probe.budget+radius(partial);
      expect(Number.isFinite(budget)).toBe(true);
      expect(Math.abs(probe.value-truth)).toBeLessThanOrEqual(budget);
      // Tiny nonzero derivatives remain nonzero, including the2^-40 fixture.
      if (truth !== 0 && budget < Math.abs(truth)/4) expect(Math.sign(probe.value)).toBe(Math.sign(truth));
    }
  });
});
