// SOURCE ONLY — no lesson, model or assertion has been executed.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV54,deriveIV54 } from '../../../src/parts/p13/model/iv54';
import { exercisesIV54,iv54Controls } from '../../../src/parts/p13/IV54Lab';
import { defined } from './a_support';
const ids=['iv54-capacity-meaning','iv54-fixed-initial-half-mse','iv54-fixed-frozen-update','iv54-current-root-interpretation','iv54-fixed-counterexamples-transfer'];
describe('IV54 five corrective questions — SOURCE ONLY, UNRUN',()=>{
  for(const capacity of [0,1])for(const updates of [0,1,2,3])for(const corrupt of [0,1])for(const eta of [0,-0,.25,2])it(`case ${capacity}/${updates}/${corrupt}/${Object.is(eta,-0)?'-0':eta}`,()=>{
    const r=defined(deriveIV54({...DEFAULT_IV54,capacity,updates,corrupt,eta})),q=exercisesIV54(r);expect(q).toHaveLength(5);expect(q.map(x=>x.id)).toEqual(ids);expect(q.map(x=>x.answer)).toEqual([1,2,0,1,2]);
    for(const item of q){expect(item.options).toHaveLength(3);expect(new Set(item.options).size).toBe(3);expect(item.explanation.length).toBeGreaterThan(100);expect(item.prompt.length).toBeGreaterThan(40);expect(item.options[item.answer].length).toBeGreaterThan(20);}
    expect(q[0].options[q[0].answer]).toContain('two enabled coordinates and three stored');expect(q[1].options[q[1].answer]).toContain('5/16 and [4,3]');expect(q[2].options[q[2].answer]).toContain('[5/64,0,3/16]');
    expect(q[3].prompt).toContain(`capacity=${capacity}, updates=${updates}, corrupt=${corrupt}`);expect(q[3].options[1]).toContain(`${updates+1} evaluated stages`);expect(q[3].options[1]).toContain(`${updates} optimizer batches`);expect(q[3].options[1]).toContain(`${8*(updates+1)} actual sample forwards`);
    if(updates===0)expect(q[3].explanation).toContain('no optimizer transition');else if(eta===0)expect(q[3].explanation).toContain('parameters do not move');
    expect(q[4].explanation).toContain('445/1024');expect(q[4].explanation).toContain('6969<8381');expect(q[4].explanation).toContain('not a confidence interval');
  });
  it('uses four actual numeric raw controls with correct domains and no extra experiment knobs',()=>{
    expect(iv54Controls.map(c=>c.key)).toEqual(['capacity','updates','corrupt','eta']);expect(iv54Controls.map(c=>[c.min,c.max])).toEqual([[0,1],[0,3],[0,1],[0,2]]);expect(iv54Controls[1].choices!.map(c=>c.value)).toEqual([0,1,2,3]);expect(iv54Controls[3].choices).toBeUndefined();
  });
});
