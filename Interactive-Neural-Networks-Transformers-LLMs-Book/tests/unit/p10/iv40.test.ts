// Deferred IV40 V0/V1/V4 source; no execution under the human hold.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p10/iv40.json';
import { DEFAULT_IV40, deriveIV40 } from '../../../src/parts/p10/model/iv40';
import { boundaries, defined, exact, near, unavailable, values, type State } from './a_support';

describe('IV40 causal one-token conditional — UNRUN', () => {
  it('has exact signed defaults and validates every raw slot', () => {
    exact(DEFAULT_IV40,fixture.defaultState); boundaries(DEFAULT_IV40,deriveIV40);
    for (const key of Object.keys(DEFAULT_IV40).filter(k => /^[eu]/.test(k)))
      for (const bad of [-2.01,2.01]) unavailable(deriveIV40({...DEFAULT_IV40,T:1,[key]:bad}),'INVALID_INPUT');
    for (const key of ['b0','b1','b2']) for (const bad of [-4.01,4.01]) unavailable(deriveIV40({...DEFAULT_IV40,[key]:bad}),'INVALID_INPUT');
  });
  for (const example of fixture.cases) it(`handwritten ${example.id}`, () => {
    const r = defined(deriveIV40,{...DEFAULT_IV40,...example.patch} as State);
    const expected = example as typeof example & {likelihood?:number;conditionalNLL?:number};
    exact(values(r,'Logits'),expected.logits); expect(r.outputs.nextID).toBe(expected.nextID);
    if (expected.likelihood !== undefined) expect(r.outputs.likelihood === expected.likelihood).toBe(true);
    if (expected.conditionalNLL !== undefined) expect(r.outputs.conditionalNLL === expected.conditionalNLL).toBe(true);
  });
  for (const bad of fixture.badPatches) it(`rejects ${JSON.stringify(bad.patch)}`, () => unavailable(deriveIV40({...DEFAULT_IV40,...bad.patch} as State),bad.code));
  it('matches the independent symbolic default chain without inventing P(x0)', () => {
    const r = defined(deriveIV40,DEFAULT_IV40), Z = Math.exp(1)+2;
    near(r.outputs.likelihood,1/(Z*Z)); near(r.outputs.conditionalNLL,2*Math.log(Z));
    near(r.outputs.nextProbability,Math.exp(1)/Z);
    const one = defined(deriveIV40,{...DEFAULT_IV40,T:1});
    expect(one.outputs.likelihood).toBe(1); expect(one.outputs.conditionalNLL).toBe(0);
    expect(one.tensors.some(t => t.id === 'NLL')).toBe(false);
  });
  it('changing a future target cannot change earlier logits; older context is outside the final field', () => {
    const base = defined(deriveIV40,DEFAULT_IV40);
    const future = defined(deriveIV40,{...DEFAULT_IV40,x2:98});
    exact(values(base,'Logits').slice(0,6),values(future,'Logits').slice(0,6));
    const older = defined(deriveIV40,{...DEFAULT_IV40,x0:98});
    exact(values(base,'Logits').slice(6),values(older,'Logits').slice(6));
    expect(values(base,'NLL')[1]).not.toBe(values(future,'NLL')[1]);
    for (let t=0;t<3;t++) {
      const input = base.steps.find(s => s.id === `row_${t}_input`)!;
      expect(input.outputs.receptiveStart).toBe(t); expect(input.outputs.receptiveEnd).toBe(t);
    }
  });
  it('never allocates an EOS/PAD embedding row', () => {
    const r = defined(deriveIV40,DEFAULT_IV40);
    exact(values(r,'ClassIDs'),[97,98,512]); exact(values(r,'EmbeddingIDs'),[97,98]);
    exact(r.tensors.find(t => t.id === 'E')!.shape,[2,2]);
  });
});

it('five actual corrective exercises bind default and T1 live transition branches — UNRUN', async () => {
  const { exercisesIV40 } = await import('../../../src/parts/p10/IV40Lab');
  for (const T of [1,2,3]) {
    const result = defined(deriveIV40,{...DEFAULT_IV40,T});
    const questions = exercisesIV40(result);
    exact(questions.map(q=>[q.id,q.answer]),[['observed-current-token',1],['compact-class-shapes',2],['live-conditional-product',1],['future-target-edit',0],['one-token-counterexample',2]]);
    questions.forEach(q=>{ expect(q.options).toHaveLength(3); expect(q.explanation.length).toBeGreaterThan(80); });
    if (T===1) expect(questions[2].prompt).toContain('likelihood=1');
    else expect(questions[2].options[1]).toContain(`likelihood=${result.steps.find(s=>s.id==='transition_0')!.outputs.likelihood}`);
  }
  expect(exercisesIV40({status:'unavailable',code:'UNAVAILABLE',reason:'No result'})).toEqual([]);
});
