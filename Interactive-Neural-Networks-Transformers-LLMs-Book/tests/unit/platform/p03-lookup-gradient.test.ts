import { describe, expect, it } from 'vitest';
import { DEFAULT_IV18, deriveIV18 } from '../../../src/parts/p03/model/iv18';

function calculation(state:Record<string,number>) {
  const result = deriveIV18(state);
  if (result.status !== 'defined') throw new Error(result.reason);
  return result;
}
const parameters = ['e00','e01','e10','e11','e20','e21','u0','u1','b'];
const gradientKey = (key:string) => key === 'b' ? 'dB' : key.startsWith('e') ? `dE${key.slice(1)}` : `dU${key.slice(1)}`;
// Every starting logit is affine in a varied scalar parameter with slope a_t.
// Logistic third derivative=p(1-p)(1-2p), absolute value<=1/4, hence central
// truncation is bounded by h² mean(|a_t|³)/24. Fixed 128eps*8/h covers short
// conditioned binary64 loss evaluations: an engineering allowance, not a libm
// error proof. No ID derivative or kink. Never adjust budgets after outcomes.
function slope(state:Record<string,number>, key:string, t:number) {
  if (key === 'b') return 1;
  const id = state[`i${t}`];
  if (key.startsWith('u')) return state[`e${id}${key.slice(1)}`];
  return Number(key[1]) === id ? state[`u${key[2]}`] : 0;
}
const patches:Record<string,number>[] = [
  {},
  {T:2,i0:2,i1:2,y0:1,y1:0},
  {T:1,i0:1,y0:1,u0:0.75,u1:-0.5,b:0.25,e10:1.25,e11:-0.5},
  {u0:0.5,u1:-0.75,b:0.25,e20:-0.5,e21:1.25,i0:0,i1:2,i2:0},
];
describe('V3 sparse lookup plus classifier at the starting snapshot — execution deferred', () => {
  for (const [index,patch] of patches.entries()) it(`all nine parameter partials: case ${index}`, () => {
    const state:Record<string,number> = {...DEFAULT_IV18,...patch,eta:0,steps:1};
    const outputs = calculation(state).outputs;
    for (const key of parameters) for (const h of [2**-7,2**-10,2**-13]) {
      const plus = calculation({...state,[key]:state[key]+h}).outputs.initialLoss;
      const minus = calculation({...state,[key]:state[key]-h}).outputs.initialLoss;
      const central = (plus-minus)/(2*h);
      const cubeMean = Array.from({length:state.T},(_,t)=>Math.abs(slope(state,key,t))**3).reduce((a,b)=>a+b,0)/state.T;
      const budget = h*h*cubeMean/24 + 128*Number.EPSILON*8/h;
      expect(Math.abs(central-outputs[gradientKey(key)]),`${key}, h=${h}`).toBeLessThanOrEqual(budget);
    }
  });
  it('does not numerically perturb integer token IDs or divide repeated-row sums', () => {
    const state = {...DEFAULT_IV18,eta:0,steps:1};
    const result = calculation(state), o = result.outputs;
    // Row2 occurs twice; both delta=-1/6 contributions reach this ONE row.
    expect(o.dE20).toBe(-1/3); expect(o.dE00).toBe(1/6);
    expect(o.dE10 === 0 && o.dE11 === 0).toBe(true);
    expect(result.tensors.find(t=>t.id==='finalE')!.values).toEqual(result.tensors.find(t=>t.id==='initialE')!.values);
    expect(deriveIV18({...state,i0:1.5}).status).toBe('unavailable');
  });
});
