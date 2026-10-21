import { describe, expect, it } from 'vitest';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';
import type { NumericalResult } from '../../../src/platform/numerics';

type Defined=Extract<NumericalResult,{status:'defined'}>;
function defined(state:Record<string,number>):Defined {
 const result=deriveIV25(state);expect(result.status).toBe('defined');
 if(result.status!=='defined')throw new Error(result.reason);return result;
}
// A linear value-path diagnostic, separate from independent ratio truth. With
// X,Q,K and mask fixed, dO[b,i,f]/dWV[d,g] = delta(f,g)*sum_j P[b,i,j]X[b,j,d].
// Central differences have ZERO real truncation error here. A fixed 256eps/h
// engineering allowance covers short, bounded binary64 products/sums; no
// saturation or underflow is silently excused. This test has NOT executed.
describe('IV-25 full-chain value sensitivities — execution deferred',()=>{
 for(const dimensions of [{B:1,T:3,Dk:2,Dv:2},{B:2,T:2,Dk:1,Dv:2},{B:2,T:1,Dk:2,Dv:1}])
 for(const h of [2**-8,2**-10])it(`value projections ${JSON.stringify(dimensions)} h=${h}`,()=>{
  const state={...DEFAULT_IV25,...dimensions},base=defined(state);
  const P=base.tensors.find(t=>t.id==='probabilities')!.values as number[];
  const X=base.tensors.find(t=>t.id==='X')!.values as number[];
  const {B,T,Dv}=state;
  for(let d=0;d<2;d++)for(let g=0;g<2;g++){
   const key=`wv${d}${g}`,old=(state as Record<string,number>)[key];
   const plus=defined({...state,[key]:old+h}),minus=defined({...state,[key]:old-h});
   expect(plus.tensors.find(t=>t.id==='probabilities')!.values).toEqual(P);
   expect(minus.tensors.find(t=>t.id==='probabilities')!.values).toEqual(P);
   const a=plus.tensors.find(t=>t.id==='O')!.values as number[],b=minus.tensors.find(t=>t.id==='O')!.values as number[];
   for(let batch=0;batch<B;batch++)for(let i=0;i<T;i++)for(let f=0;f<Dv;f++){
    let expected=0;
    if(f===g)for(let j=0;j<T;j++)expected+=P[(batch*T+i)*T+j]*X[(batch*T+j)*2+d];
    const index=(batch*T+i)*Dv+f,actual=(a[index]-b[index])/(2*h);
    if(f!==g)expect(actual===0).toBe(true);
    else expect(Math.abs(actual-expected)).toBeLessThanOrEqual(256*Number.EPSILON/h);
   }
  }
 });
 it('future token changes cannot alter earlier causal output with earlier inputs and weights fixed',()=>{
  const before=defined({...DEFAULT_IV25}),after=defined({...DEFAULT_IV25,x020:-4,x021:3});
  const values=(r:Defined)=>r.tensors.find(t=>t.id==='O')!.values;
  expect(values(after).slice(0,4)).toEqual(values(before).slice(0,4));
 });
});
