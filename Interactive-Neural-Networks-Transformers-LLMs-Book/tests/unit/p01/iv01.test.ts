import { describe,expect,test } from 'vitest';
import f from '../../../fixtures/p01/iv01.json';
import { DEFAULT_IV01,deriveIV01 } from '../../../src/parts/p01/model/iv01';
import { byId,defined,exact,recordContract,rejected,rejectMalformedScalars } from './support';
describe('IV-01 independent polynomial fixtures — authored, unexecuted',()=>{
  test('default keys and record contract',()=>{expect(DEFAULT_IV01).toEqual(f.defaultState);recordContract(defined(deriveIV01,DEFAULT_IV01));});
  test.each(f.cases)('$id',example=>{
    const state={...f.defaultState,...example.patch}, result=defined(deriveIV01,state), o=result.outputs, e=example.expected;
    for(const key of ['prediction','loss','dW','dB','proposedW','proposedB'] as const) exact(o[key],e[key]);
    exact(o.nextPrediction,e.shownPrediction);exact(o.nextLoss,e.shownLoss);
    expect(byId(result,'parametersBefore').shape).toEqual([2,1]);
    expect(byId(result,'parametersBefore').values).toEqual([state.w,state.b]);
    const gradients=byId(result,'gradients').values;exact(gradients[0],e.dW);exact(gradients[1],e.dB);
    const proposed=byId(result,'parametersProposed').values;
    exact(proposed[0],e.proposedW);exact(proposed[1],e.proposedB);
    expect(byId(result,'parametersAfter').values).toEqual(state.update===1?proposed:[state.w,state.b]);
    expect(result.steps.find(s=>s.id==='apply')?.state).toEqual({...state,w:o.nextW,b:o.nextB});
  });
  test('target editing is not training; derivation has no repeated update side effects',()=>{
    const state={...DEFAULT_IV01};const before=JSON.stringify(state);
    expect(defined(deriveIV01,state).outputs.prediction).toBe(defined(deriveIV01,{...state,y:1}).outputs.prediction);
    const one={...state,update:1};expect(deriveIV01(one)).toEqual(deriveIV01(one));expect(JSON.stringify(state)).toBe(before);
  });
  test('rejects bad choices, rate, bounds and all malformed scalar fields',()=>{
    for(const patch of f.badPatches) rejected(deriveIV01,{...f.defaultState,...patch});
    rejectMalformedScalars(deriveIV01,f.defaultState);
  });
});
