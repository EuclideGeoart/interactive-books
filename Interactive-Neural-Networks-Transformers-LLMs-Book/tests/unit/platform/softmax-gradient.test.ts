import { describe, expect, it } from 'vitest';
import { stableSoftmax } from '../../../src/platform/numerics';

// Manual third-partial bound <=1/4 gives central truncation <=h²/24.
// Fixed conditioned-point roundoff allowance128eps/h; no runs or fitted budget.
describe('allowed-key softmax V3 derivatives — execution deferred',()=>{
 const logits=[0,1,-1];
 for(const allowed of [[true,true,true],[true,true,false],[false,true,true],[true,false,false]])
 for(const h of [2**-8,2**-10,2**-12])it(`Jacobian ${allowed.join(',')} h=${h}`,()=>{
  const p=stableSoftmax(logits,allowed).probabilities;
  // Independent reciprocal-ratio identity, distinct from max-subtraction.
  const truth=logits.map((value,i)=>allowed[i]?1/logits.reduce((sum,other,j)=>sum+(allowed[j]?Math.exp(other-value):0),0):0);
  truth.forEach((value,i)=>expect(Math.abs(p[i]-value)).toBeLessThanOrEqual(128*Number.EPSILON));
  for(let j=0;j<logits.length;j++){
   const plus=logits.map((value,k)=>value+(k===j?h:0)),minus=logits.map((value,k)=>value-(k===j?h:0));
   const a=stableSoftmax(plus,allowed).probabilities,b=stableSoftmax(minus,allowed).probabilities;
   for(let i=0;i<logits.length;i++){
    const actual=(a[i]-b[i])/(2*h),expected=allowed[i]&&allowed[j]?truth[i]*((i===j?1:0)-truth[j]):0;
    if(!allowed[i]||!allowed[j]||allowed.filter(Boolean).length===1)expect(actual===0).toBe(true);
    else expect(Math.abs(actual-expected)).toBeLessThanOrEqual(h*h/24+128*Number.EPSILON/h);
   }
  }
 });
});
