// Deferred IV42 V0/V1/V4 source; no execution under the human hold.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p10/iv42.json';
import { DEFAULT_IV42, deriveIV42 } from '../../../src/parts/p10/model/iv42';
import { boundaries, defined, exact, K, near, unavailable, values, type State } from './a_support';

describe('IV42 stable factored NLL and valid-count mean — UNRUN', () => {
  it('uses exact signed defaults and rejects every malformed raw field', () => { exact(DEFAULT_IV42,fixture.defaultState); boundaries(DEFAULT_IV42,deriveIV42); });
  for (const example of fixture.cases) it(`literal ${example.id}`, () => {
    const r = defined(deriveIV42,{...DEFAULT_IV42,...example.patch} as State);
    expect(r.outputs.validCount).toBe(example.validCount);
    if ("perplexity" in example) near(r.outputs.perplexity,example.perplexity as number);
    for (const tensor of r.tensors) expect(tensor.values.every(v => typeof v === 'number' && Number.isFinite(v))).toBe(true);
  });
  for (const bad of fixture.badPatches) it(`rejects ${JSON.stringify(bad.patch)}`, () => unavailable(deriveIV42({...DEFAULT_IV42,...bad.patch} as State),bad.code));
  it('matches hand default probabilities, NLL, PPL and gradient', () => {
    const r = defined(deriveIV42,DEFAULT_IV42), e = Math.exp(1), Z = e+2, S = 1+2/e;
    near(r.outputs.lossSum,3*Math.log(S)); near(r.outputs.meanNLL,Math.log(S)); near(r.outputs.perplexity,S);
    const g = values(r,'dLogits');
    for (let t=0;t<3;t++) for (let c=0;c<3;c++) near(g[3*t+c],(c === t ? e/Z-1 : 1/Z)/3);
    for (let t=0;t<3;t++) near(g.slice(3*t,3*t+3).reduce((a,b)=>a+b,0),0);
  });
  it('all masks use the actual positive count and structural gradient zeros', () => {
    for (const m0 of [0,1]) for (const m1 of [0,1]) for (const m2 of [0,1]) {
      const state = {...DEFAULT_IV42,m0,m1,m2}, count = m0+m1+m2;
      if (!count) { unavailable(deriveIV42(state),'UNAVAILABLE'); continue; }
      const r = defined(deriveIV42,state), g = values(r,'dLogits'), p = values(r,'P');
      expect(r.outputs.validCount).toBe(count);
      for (let t=0;t<3;t++) for (let c=0;c<3;c++) {
        if (!state[`m${t}` as keyof typeof state]) expect(g[3*t+c] === 0).toBe(true);
        else near(g[3*t+c],(p[3*t+c]-Number(t===c))/count);
      }
    }
  });
  it('zero logits are uniform for all target classes; each row shift preserves the objective', () => {
    const zero = {...DEFAULT_IV42,z00:0,z11:0,z22:0};
    for (const y0 of [97,98,512]) for (const y1 of [97,98,512]) for (const y2 of [97,98,512]) {
      const r = defined(deriveIV42,{...zero,y0,y1,y2});
      near(r.outputs.meanNLL,Math.log(3)); near(r.outputs.perplexity,3); values(r,'P').forEach(p => near(p,1/3));
    }
    const base = defined(deriveIV42,DEFAULT_IV42);
    const shifted = defined(deriveIV42,{...DEFAULT_IV42,...fixture.cases.find(c => c.id === 'common-shift')!.patch} as State);
    for (const id of ['P','NLL','dLogits']) values(base,id).forEach((x,i) => near(values(shifted,id)[i],x));
  });
  it('extreme low-target probabilities remain strictly positive with no unit absolute tolerance', () => {
    const r = defined(deriveIV42,{...DEFAULT_IV42,...fixture.cases.find(c => c.id === 'extreme-low-target')!.patch} as State);
    const p = values(r,'P'), tiny = Math.exp(-80)/(2+Math.exp(-80));
    for (let t=0;t<3;t++) { expect(p[3*t+t]).toBeGreaterThan(0); expect(Math.abs((p[3*t+t]-tiny)/tiny)).toBeLessThanOrEqual(K*81); }
    near(r.outputs.meanNLL,80+Math.log(2));
  });
  it('selects actual logit maximum even when rounded probabilities tie', () => {
    const r = defined(deriveIV42,{...DEFAULT_IV42,z00:0,z01:Number.MIN_VALUE,z02:0});
    expect(values(r,'NextRows')[0]).toBe(1); expect(values(r,'NextIDs')[0]).toBe(98);
  });
});

it('five actual exercises bind the actual gradient0_0 and its mask branch — UNRUN', async () => {
  const { exercisesIV42 } = await import('../../../src/parts/p10/IV42Lab');
  for (const m0 of [0,1]) {
    const result = defined(deriveIV42,{...DEFAULT_IV42,m0}), questions = exercisesIV42(result);
    exact(questions.map(q=>[q.id,q.answer]),[['nll-and-perplexity-units',1],['default-factored-loss',0],['live-logit-gradient',1],['common-shift-transfer',2],['one-active-target-counterexample',1]]);
    questions.forEach(q=>{ expect(q.options).toHaveLength(3); expect(q.explanation.length).toBeGreaterThan(80); });
    const gradient = result.steps.find(s=>s.id==='gradient_0_0')!;
    expect(questions[2].prompt).toContain(`probability=${gradient.inputs.probability}`);
    expect(questions[2].prompt).toContain(`weight=${m0}`);
    expect(questions[2].options[1]).toContain(String(gradient.outputs.gradient));
  }
  expect(exercisesIV42({status:'unavailable',code:'UNAVAILABLE',reason:'No targets'})).toEqual([]);
});
