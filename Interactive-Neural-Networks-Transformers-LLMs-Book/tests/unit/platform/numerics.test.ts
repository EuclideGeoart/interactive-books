import { describe,it,expect } from 'vitest';
import { tensor,stableSoftmax,logsumexp,sigmoid } from '../../../src/platform/numerics';
import { snapshot,traceFrom,cursorAt } from '../../../src/platform/trace';
describe('foundation contracts — authored, unexecuted',()=>{
  it('rejects shape mismatches, unsupported bounds and nonfinite tensors',()=>{
    expect(()=>tensor('X',[2,2],['B','D'],[1,2,3],'authored')).toThrow();
    expect(()=>tensor('X',[65],['D'],Array(65).fill(0),'authored')).toThrow();
    expect(()=>tensor('X',[1],['D'],[Infinity],'authored')).toThrow();
    expect(()=>tensor('X',[1,1],['D','D'],[0],'authored')).toThrow();
  });
  it('uses allowed keys only, exact zeros, and rejects an empty support',()=>{
    const row=stableSoftmax([1000,1000,999],[true,false,true]);
    expect(row.probabilities[1]).toBe(0);expect(row.probabilities[0]).toBeCloseTo(1/(1+Math.exp(-1)),14);
    expect(()=>stableSoftmax([0,1],[false,false])).toThrow(/no allowed/);
    expect(stableSoftmax([0,1]).probabilities).toEqual(stableSoftmax([1000,1001]).probabilities);
    expect(sigmoid(-1000)).toBe(0);expect(logsumexp([1000,1000])).toBeCloseTo(1000+Math.log(2),12);
  });
  it('detaches nested snapshots and rejects nonserializable history',()=>{
    const input={values:[1,2]};const saved=snapshot(input);input.values[0]=9;
    expect(saved.values[0]).toBe(1);expect(Object.isFrozen(saved.values)).toBe(true);
    expect(()=>snapshot(new Float64Array([1]))).toThrow();expect(()=>snapshot({bad:NaN})).toThrow();
    const cycle:any={};cycle.self=cycle;expect(()=>snapshot(cycle)).toThrow();
    expect(cursorAt(3,100)).toBe(2);expect(()=>cursorAt(0,0)).toThrow();
    expect(traceFrom({status:'unavailable',code:'FULLY_MASKED_ROW',reason:'No keys'}).status).toBe('unavailable');
  });
});

describe('dense-data boundary regressions from independent review',()=>{
  it('rejects holes in tensor dimensions, axes and numerical storage',()=>{
    expect(()=>tensor('X',new Array(1),['D'],[1],'authored')).toThrow();
    expect(()=>tensor('X',[1],new Array(1),[1],'authored')).toThrow();
    expect(()=>tensor('X',[1],['D'],new Array(1),'authored')).toThrow();
  });
  it('rejects holes instead of manufacturing mask probabilities or trace values',()=>{
    const mask=new Array<boolean>(2);mask[0]=true;
    expect(()=>stableSoftmax([0,0],mask)).toThrow();
    const logits=new Array<number>(2);logits[0]=0;
    expect(()=>stableSoftmax(logits,[true,true])).toThrow();
    expect(()=>logsumexp(logits)).toThrow();
    expect(()=>snapshot(new Array(1))).toThrow();
  });
});

it('rejects overflow in a shifted logit while allowing finite underflow to zero',()=>{
  expect(()=>stableSoftmax([Number.MAX_VALUE,-Number.MAX_VALUE])).toThrow(/shifted logit/);
  expect(()=>logsumexp([Number.MAX_VALUE,-Number.MAX_VALUE])).toThrow(/shifted logit/);
  expect(stableSoftmax([0,-1000]).probabilities).toEqual([1,0]);
});
