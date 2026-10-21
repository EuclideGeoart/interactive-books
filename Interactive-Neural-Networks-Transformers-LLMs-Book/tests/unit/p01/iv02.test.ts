import { describe,expect,test } from 'vitest';
import f from '../../../fixtures/p01/iv02.json';
import { DEFAULT_IV02,deriveIV02 } from '../../../src/parts/p01/model/iv02';
import { byId,defined,exact,recordContract,rejected,rejectMalformedScalars } from './support';
const ids={X:'X',W_col:'W_col',W_row:'W_row',bias:'b',broadcast:'bias_batch',Z:'Z'} as const;
describe('IV-02 independent rational orientation/shape fixtures — unexecuted',()=>{
  test('normative defaults and record metadata',()=>{expect(DEFAULT_IV02).toEqual(f.defaultState);recordContract(defined(deriveIV02,DEFAULT_IV02));});
  test.each(f.cases)('$id',example=>{
    const result=defined(deriveIV02,{...f.defaultState,...example.patch});
    for(const name of Object.keys(ids) as (keyof typeof ids)[]){
      const actual=byId(result,ids[name]), expected=example.expected[name];
      expect(actual.shape).toEqual(expected.shape);expect(actual.values.length).toBe(expected.values.length);
      expected.values.forEach((value,i)=>exact(actual.values[i],value));
    }
    expect(result.steps.some(s=>s.id==='transpose')).toBe(true);expect(result.steps.some(s=>s.id==='broadcast')).toBe(true);
  });
  test('actual trace contributions expose the negative weight and bias order',()=>{
    const r=defined(deriveIV02,DEFAULT_IV02);
    expect(r.steps.find(s=>s.id==='dot-0-0-1')?.inputs).toEqual({input:2,weight:-1,priorSum:1});
    expect(r.steps.find(s=>s.id==='dot-0-0-1')?.outputs).toEqual({product:-2,sum:-1});
    expect(r.steps.find(s=>s.id==='bias-0-0')?.outputs.value).toBe(-0.5);
  });
  test('illegal inner/bias dimensions and noninteger dimension fields stay unavailable',()=>{
    for(const patch of f.badPatches) rejected(deriveIV02,{...f.defaultState,...patch});
    for(const key of ['B','D','H','Win','biasRows']) rejected(deriveIV02,{...f.defaultState,[key]:1.5});
    rejectMalformedScalars(deriveIV02,f.defaultState);
  });
});
