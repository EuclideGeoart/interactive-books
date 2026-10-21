import { describe,expect,test } from 'vitest';
import f from '../../../fixtures/p01/iv04.json';
import { DEFAULT_IV04,deriveIV04 } from '../../../src/parts/p01/model/iv04';
import { byId,defined,exact,recordContract,rejected,rejectMalformedScalars } from './support';
describe('IV-04 independent two-sample affine/ReLU fixtures — unexecuted',()=>{
  test('defaults and complete logical tensor shapes',()=>{
    expect(DEFAULT_IV04).toEqual(f.defaultState);const r=defined(deriveIV04,DEFAULT_IV04);recordContract(r);
    for(const [semantic,shape] of Object.entries(f.shapes)) expect(byId(r,semantic==='hiddenZ'?'Z1':semantic==='hiddenA'?'A1':semantic).shape).toEqual(shape);
    expect(byId(r,'W1_row').values).toEqual([1,0.5,-1,1]);
    expect(byId(r,'hidden_bias_batch').values).toEqual([0,0.5,0,0.5]);
    expect(byId(r,'output_bias_batch').values).toEqual([0.25,0.25]);
  });
  test.each(f.cases)('$id',example=>{
    const state={...f.defaultState,...example.patch},before=JSON.stringify(state),r=defined(deriveIV04,state);
    for(const [key,id] of [['hiddenZ','Z1'],['hiddenA','A1'],['prediction','prediction']] as const){
      const t=byId(r,id),expected=example.expected[key];expect(t.values.length).toBe(expected.length);
      expected.forEach((value,i)=>exact(t.values[i],value));
    }
    expect(JSON.stringify(state)).toBe(before);expect(deriveIV04(state)).toEqual(r);
  });
  test('fixed scalar API rejects arrays/ragged replacements and nonfinite/huge inputs',()=>{
    for(const patch of f.badPatches) rejected(deriveIV04,{...f.defaultState,...patch});rejectMalformedScalars(deriveIV04,f.defaultState);
  });
});
