import { describe,it,expect } from 'vitest';
import { DEFAULT_IV11,deriveIV11 } from '../../../src/parts/p02/model/iv11';
import { DEFAULT_IV12,deriveIV12 } from '../../../src/parts/p02/model/iv12';
import { DEFAULT_IV13,deriveIV13 } from '../../../src/parts/p02/model/iv13';
import { defined } from '../p01/support';

describe('selected/aggregate optimizer records — source regressions, unexecuted',()=>{
  it('selected epsilon status remains bound to its own row rather than the last sweep row',()=>{
    const result=defined(deriveIV11,DEFAULT_IV11);
    const rows=result.steps.filter(step=>step.id.startsWith('sweep_'));
    const selected=rows.find(step=>step.outputs.selected===1)!;
    expect(selected.outputs.h).toBe(1/8);
    expect(selected.outputs.comparisonValid).toBe(1);
    expect(rows[rows.length-1].outputs.stepResolved).toBe(0);
    expect(result.outputs.selectedComparisonValid).toBe(selected.outputs.comparisonValid);
    expect(result.outputs.selectedH).toBe(selected.outputs.h);
  });
  for(const [id,derive,state] of [
    ['IV-12',deriveIV12,DEFAULT_IV12],['IV-13',deriveIV13,DEFAULT_IV13],
  ] as const)it(`${id}: total loss change survives repeated per-update output names`,()=>{
    const result=defined(derive,state);
    const last=result.steps[result.steps.length-1];
    expect(result.outputs.totalLossChange).toBe(result.outputs.finalLoss-result.outputs.initialLoss);
    expect(last.outputs.lossChange).toBe(last.outputs.fullLossAfter-last.outputs.fullLossBefore);
    expect(result.outputs.totalLossChange).not.toBe(last.outputs.lossChange);
    expect(Object.keys(result.outputs).slice(0,4)).toEqual(['finalW','finalLoss','initialLoss','totalLossChange']);
  });
  it('each update exposes the old memory consumed by the recorded equation',()=>{
    for(const method of [0,1]){
      const result=defined(deriveIV13,{...DEFAULT_IV13,method});
      const updates=result.steps.filter(step=>step.id.startsWith('update_'));
      for(const [index,step] of updates.entries()){
        const previous=result.steps[index];
        for(const [input,output] of [['oldVelocity','velocity'],['oldM','m'],['oldV','v'],['oldT','t']]){
          expect(step.inputs[input]).toBe(previous.outputs[output]);
          expect(step.outputs[input]).toBe(step.inputs[input]);
        }
      }
    }
  });
});
