// DEFERRED V3 SOURCE. Smooth logits/affine coordinates only; fixed IDs/masks.
import { describe, expect, it } from 'vitest';
import { PARAMETER_DEFAULTS } from '../../../src/parts/p10/model/language';
import { DEFAULT_IV40, deriveIV40 } from '../../../src/parts/p10/model/iv40';
import { DEFAULT_IV41, deriveIV41 } from '../../../src/parts/p10/model/iv41';
import { DEFAULT_IV42, deriveIV42 } from '../../../src/parts/p10/model/iv42';
import { defined, K, query, U, values, type State } from '../p10/a_support';
import type { NumericalResult } from '../../../src/platform/numerics';

function central(derive:(s:State)=>NumericalResult, state:State, key:string, output:string, h:number) {
  const plus = defined(derive,{...state,[key]:state[key]+h}).outputs[output];
  const minus = defined(derive,{...state,[key]:state[key]-h}).outputs[output];
  return (plus-minus)/(2*h);
}
function evaluationBudget(maxLogit:number, multiplicity=1) {
  return K*(1+2*maxLogit+Math.log(3))*multiplicity;
}
function differenceBudget(h:number, truncation:number, maxLogit:number, analytic:number, multiplicity=1) {
  // Each evaluation error <=B; centered quotient error <=B/h.
  return truncation+evaluationBudget(maxLogit,multiplicity)/h+64*U*(1+Math.abs(analytic))/h;
}
function oracleNumbers(record:any, id:string): number[] {
  return record.tensors.find((t:any) => t.id === id).values.map((v:any) => typeof v === 'number' ? v : Number(v.value));
}

describe('p10a V3 independent gradient and central remainders — UNRUN', () => {
  const smoothLogits: State[] = [
    {...DEFAULT_IV42}, {...DEFAULT_IV42,m0:0,m2:0},
    {...DEFAULT_IV42,z00:0.25,z01:-0.5,z02:0.75,z10:-1.25,z11:0.5,z12:1.75,z20:0.125,z21:-0.75,z22:0.5,y0:512,y1:97,y2:98,m1:0},
  ];
  for (const [index,state] of smoothLogits.entries()) it(`smooth logits ${index}`, () => {
    const h = 2**-12, reference = query(42,state), gradient = oracleNumbers(reference,'dLogits');
    const result = defined(deriveIV42,state), productionGradient = values(result,'dLogits');
    const maxZ = Math.max(...Object.keys(state).filter(k => k[0] === 'z').map(k => Math.abs(state[k])));
    for (let t=0;t<3;t++) for (let c=0;c<3;c++) {
      const analytic = gradient[3*t+c], derivative = central(deriveIV42,state,`z${t}${c}`,'meanNLL',h);
      const budget = differenceBudget(h,h*h/24,maxZ,analytic);
      expect(Number.isFinite(budget)).toBe(true);
      expect(Math.abs(derivative-analytic)).toBeLessThanOrEqual(budget);
      expect(Math.abs(productionGradient[3*t+c]-analytic)).toBeLessThanOrEqual(K*(1+maxZ));
      if (state[`m${t}`] === 0) { expect(productionGradient[3*t+c] === 0).toBe(true); expect(derivative === 0).toBe(true); }
    }
  });

  const affineStates: State[] = [
    {...PARAMETER_DEFAULTS,e00:0.5,e01:-0.25,e10:-0.75,e11:0.5,u00:0.25,u01:-0.5,u02:0.75,u10:-0.25,u11:0.5,u12:1,b0:0.125,b1:-0.25,b2:0.5},
    {...PARAMETER_DEFAULTS},
  ];
  for (const chapter of [40,41]) for (const [index,parameters] of affineStates.entries()) it(`affine chain IV${chapter} case${index}`, () => {
    const derive = chapter === 40 ? deriveIV40 : deriveIV41;
    const state: State = {...(chapter === 40 ? DEFAULT_IV40 : DEFAULT_IV41),...parameters};
    const reference = query(chapter,state), p = oracleNumbers(reference,'P');
    const physical = [0,1];
    const validCount = chapter === 40 ? 1 : state.m0+state.m1;
    const gradient: State = Object.fromEntries(Object.keys(PARAMETER_DEFAULTS).map(k=>[k,0]));
    // Independent Jacobian contraction; no call to production gradient/helper.
    for (const t of physical) {
      const input = state[`${chapter === 40 ? 'x' : 's'}${t}`], r = input === 97 ? 0 : 1;
      const target = state[`${chapter === 40 ? 'x' : 's'}${t+1}`], targetRow = [97,98,512].indexOf(target);
      const weight = chapter === 40 ? 1 : state[`m${t}`]/validCount;
      for (let c=0;c<3;c++) {
        const g = weight*(p[3*t+c]-Number(c === targetRow));
        gradient[`b${c}`] += g;
        for (let k=0;k<2;k++) {
          gradient[`u${k}${c}`] += g*state[`e${r}${k}`];
          gradient[`e${r}${k}`] += g*state[`u${k}${c}`];
        }
      }
    }
    const h = 2**-13, multiplicity = chapter === 40 ? 2 : 1;
    for (const key of Object.keys(PARAMETER_DEFAULTS)) {
      const A = key[0] === 'b' ? 1 : 2;
      const truncation = (4/3)*A**3*h*h*multiplicity;
      const value = central(derive,state,key,chapter === 40 ? 'conditionalNLL' : 'meanNLL',h);
      const budget = differenceBudget(h,truncation,12,gradient[key],multiplicity);
      expect(Math.abs(value-gradient[key]),key).toBeLessThanOrEqual(budget);
    }
  });

  it('one target/masked affine chain has zero partial for an unused E row', () => {
    const state = {...DEFAULT_IV41,m1:0}, h = 2**-13;
    for (const key of ['e10','e11']) expect(central(deriveIV41,state,key,'meanNLL',h) === 0).toBe(true);
  });
});
