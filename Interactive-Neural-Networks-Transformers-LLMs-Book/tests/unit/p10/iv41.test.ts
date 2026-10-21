// Deferred IV41 V0/V1/V4 source; no execution under the human hold.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p10/iv41.json';
import { DEFAULT_IV41, deriveIV41 } from '../../../src/parts/p10/model/iv41';
import { boundaries, defined, exact, near, unavailable, values, type State } from './a_support';

describe('IV41 true teacher forcing and shifted physical masks — UNRUN', () => {
  it('has exact signed defaults and raw-state validation', () => { exact(DEFAULT_IV41,fixture.defaultState); boundaries(DEFAULT_IV41,deriveIV41); });
  for (const example of fixture.cases) it(`literal ${example.id}`, () => {
    const r = defined(deriveIV41,{...DEFAULT_IV41,...example.patch} as State);
    expect(r.outputs.validCount).toBe(example.validCount); exact(values(r,'Logits'),example.logits);
    exact(values(r,"ComputedPositions"),example.positions); exact(values(r,"EffectiveMask"),example.effectiveMask);
  });
  for (const bad of fixture.badPatches) it(`rejects ${JSON.stringify(bad.patch)}`, () => unavailable(deriveIV41({...DEFAULT_IV41,...bad.patch} as State),bad.code));
  it('uses observed b after a even though row0 argmax is a', () => {
    const r = defined(deriveIV41,DEFAULT_IV41), Z = Math.exp(1)+2;
    exact(values(r,'NextIDs'),[97,98]); exact(values(r,'Logits'),[1,0,0,0,1,0]);
    near(r.outputs.lossSum,2*Math.log(Z)); near(r.outputs.meanNLL,Math.log(Z)); near(r.outputs.perplexity,Z);
    expect(values(r,'NLL')).toHaveLength(2); expect(values(r,'P')).toHaveLength(6);
    expect(r.steps.some(s => s.id === 'row_2_input')).toBe(false);
  });
  it('keeps computed manually masked rows, but omits every PAD probability/loss', () => {
    const base = defined(deriveIV41,DEFAULT_IV41), masked = defined(deriveIV41,{...DEFAULT_IV41,m0:0});
    exact(values(base,'Logits'),values(masked,'Logits')); exact(values(base,'NLL'),values(masked,'NLL'));
    exact(values(masked,'Weights'),[0,1]); exact(values(masked,'Contributions').slice(0,1),[0]);
    expect(masked.outputs.validCount).toBe(1); near(masked.outputs.meanNLL,Math.log(Math.exp(1)+2));
  });
  it('enumerates all requested masks on PAD-tailed and full-content sequences', () => {
    for (const slots of [{},{s2:97,s3:98}]) for (const m0 of [0,1]) for (const m1 of [0,1]) for (const m2 of [0,1]) {
      const state = {...DEFAULT_IV41,...slots,m0,m1,m2};
      const count = m0+m1+('s3' in slots ? m2 : 0), result = deriveIV41(state);
      if (!count) unavailable(result,'UNAVAILABLE');
      else {
        const r = defined(deriveIV41,state); expect(r.outputs.validCount).toBe(count);
        expect(values(r,'NLL')).toHaveLength('s3' in slots ? 3 : 2);
        const weights = values(r,'Weights'), nll = values(r,'NLL');
        near(r.outputs.meanNLL,nll.reduce((sum,x,i)=>sum+weights[i]*x,0)/count);
      }
    }
  });
  it('a future target edit leaves earlier distributions fixed', () => {
    const base = defined(deriveIV41,DEFAULT_IV41), edit = defined(deriveIV41,{...DEFAULT_IV41,s2:98});
    exact(values(base,'Logits'),values(edit,'Logits')); exact(values(base,'P'),values(edit,'P'));
    expect(values(base,'NLL')[1]).not.toBe(values(edit,'NLL')[1]);
  });
});

it('five actual exercises include the real masked/unmasked row0 branch — UNRUN', async () => {
  const { exercisesIV41 } = await import('../../../src/parts/p10/IV41Lab');
  for (const m0 of [0,1]) {
    const result = defined(deriveIV41,{...DEFAULT_IV41,m0}), questions = exercisesIV41(result);
    exact(questions.map(q=>[q.id,q.answer]),[['teacher-input-not-argmax',1],['shifted-default-rows',2],['live-manual-mask',1],['storage-topology-error',2],['all-ignored-counterexample',0]]);
    questions.forEach(q=>{ expect(q.options).toHaveLength(3); expect(q.explanation.length).toBeGreaterThan(80); });
    const row = result.steps.find(s=>s.id==='row_0_target')!;
    expect(questions[2].prompt).toContain(`weight=${m0}`); expect(questions[2].prompt).toContain(`NLL=${row.outputs.nll}`);
  }
  expect(exercisesIV41({status:'unavailable',code:'UNAVAILABLE',reason:'No targets'})).toEqual([]);
});
