import { describe,expect,test } from 'vitest';
import f from '../../../fixtures/p01/iv03.json';
import { DEFAULT_IV03,deriveIV03 } from '../../../src/parts/p01/model/iv03';
import { byId,defined,rational,recordContract,rejected,rejectMalformedScalars } from './support';
describe('IV-03 independent exponential identities and saturation — unexecuted',()=>{
  test('default zero and tensor record',()=>{expect(DEFAULT_IV03).toEqual(f.defaultState);recordContract(defined(deriveIV03,DEFAULT_IV03));});
  test.each(f.cases)('$id',example=>{
    const r=defined(deriveIV03,{...f.defaultState,...example.patch});
    for(const [key,value] of Object.entries(example.expected)){
      if(typeof value!=='string')throw new Error('Fixture expectation must be a rational string.');
      expect(Math.abs(r.outputs[key]-rational(value))).toBeLessThanOrEqual(f.absoluteTolerance);
    }
    const t=byId(r,'activation_comparison');expect(t.shape).toEqual([3,2]);
    expect(t.values).toEqual([r.outputs.relu,r.outputs.reluSlope,r.outputs.sigmoid,r.outputs.sigmoidSlope,r.outputs.tanh,r.outputs.tanhSlope]);
  });
  test('kink is selected zero, not a claimed derivative',()=>{
    const r=defined(deriveIV03,{z:0});expect(r.outputs.reluSlope).toBe(0);
    expect(r.steps.find(s=>s.id==='relu')?.explanation).toMatch(/undefined.*zero/i);
  });
  test('finite tail numerical zeros are disclosed while negative sigmoid remains positive',()=>{
    const positive=defined(deriveIV03,{z:40}),negative=defined(deriveIV03,{z:-40});
    expect(positive.outputs.sigmoid).toBe(1);expect(positive.outputs.sigmoidSlope).toBe(0);
    expect(negative.outputs.sigmoid).toBeGreaterThan(0);expect(negative.outputs.sigmoid).toBeLessThan(1e-17);
    expect(negative.outputs.sigmoidSlope).toBeGreaterThan(0);
    for(const r of [positive,negative]) expect(r.steps.map(s=>s.explanation).join(' ')).toMatch(/floating.point|round|saturation/i);
  });
  test('bounds and malformed input are rejected',()=>{
    for(const patch of f.badPatches) rejected(deriveIV03,{...f.defaultState,...patch});rejectMalformedScalars(deriveIV03,f.defaultState);
  });
});
