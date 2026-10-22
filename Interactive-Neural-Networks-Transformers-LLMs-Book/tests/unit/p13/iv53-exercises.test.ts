// SOURCE ONLY — every import/model/quiz assertion remains UNRUN.
import { describe,expect,it } from 'vitest';
import { exercisesIV53,iv53Controls } from '../../../src/parts/p13/IV53Lab';
import { DEFAULT_IV53,deriveIV53 } from '../../../src/parts/p13/model/iv53';
import type { TextState } from '../../../src/parts/p09/model/text';
import { defined,values } from './a_support';
const ids=['iv53-continuation-state','iv53-word-inventory','iv53-current-prefix-cursor','iv53-current-comparison','iv53-fixed-rng-transfer'];
const get=(patch:TextState={})=>defined(deriveIV53({...DEFAULT_IV53,...patch}));
describe('IV53 actual five graded cases and raw controls — SOURCE ONLY, UNRUN',()=>{
  it('publishes exactly the five raw controls in adopted order and domains',()=>{
    expect(iv53Controls.map(c=>c.key)).toEqual(Object.keys(DEFAULT_IV53));expect(iv53Controls).toHaveLength(5);
    const seed=iv53Controls[0];expect([seed.min,seed.max,seed.step]).toEqual([0,4294967295,1]);
    expect(iv53Controls[1].choices!.map(c=>c.value)).toEqual([1,2]);expect(iv53Controls[2].choices!.map(c=>c.value)).toEqual([0,1,2,3]);expect(iv53Controls[4].choices!.map(c=>c.value)).toEqual([0,1]);
    expect([iv53Controls[3].min,iv53Controls[3].max]).toEqual([0,1]);
  });
  for(const optimizer of [0,1])for(const split of [1,2])for(const mode of [0,1,2,3])it(`five distinct corrective cases optimizer${optimizer}/split${split}/mode${mode}`,()=>{
    const r=get({optimizer,split,mode}),q=exercisesIV53(r);expect(q.map(x=>x.id)).toEqual(ids);expect(q.map(x=>x.answer)).toEqual([2,1,1,0,2]);
    for(const x of q){expect(x.options).toHaveLength(3);expect(new Set(x.options).size).toBe(3);expect(x.prompt.length).toBeGreaterThan(20);expect(x.explanation.length).toBeGreaterThan(80);}
    expect(q[1].options[1]).toContain('49 words and 98 halves');expect(r.outputs.totalWords).toBe(49);expect(values(r,'CheckpointBits')).toHaveLength(98);
    const order=values(r,'Prefix_Order').map(Number),position=values(r,'Prefix_Position').map(Number),pending=order[position[0]];
    expect(q[2].prompt).toContain(`Prefix order=[${order.join(',')}], cursor=${position[0]}, epoch=${position[1]}, split=${split}`);expect(q[2].options[1]).toContain(`Document ${pending===0?'A':'B'} (ID ${pending})`);
    expect(q[3].prompt).toContain(`roundtripEqual=${r.outputs.roundtripEqual}, thetaEqual=${r.outputs.thetaEqual}, stateEqual=${r.outputs.stateEqual}, trajectoryEqual=${r.outputs.trajectoryEqual}`);
    expect(q[3].explanation).toContain(optimizer===0?'SGD already has zero m/v':'Adam retains m/v and tAdam');expect(q[3].explanation).toContain(split===2?'saved cursor is already 0':'saved cursor is 1');
    for(const i of [0,1,4])expect(q[i]).toEqual(exercisesIV53(get())[i]); // These three explicitly fixed/conceptual cases do not follow inspector state.
  });
  it('keeps zero-rate memory feedback and the fixed RNG transfer honest',()=>{
    const r=get({eta:0,mode:1}),q=exercisesIV53(r);expect(q[3].explanation).toContain('η=0 preserves weights while data/counters still advance');expect(q[3].explanation).toContain('Adam still computes its moments');
    expect(q[4].prompt).toContain('split=1, mode=2, η=0.1, Adam');expect(q[4].options[2]).toContain('Seed 0 can retain A,B,A');expect(q[4].explanation).toContain('normal A,B,B becomes A,B,A');
    const a=get({mode:2}),b=get({seed:3,mode:2});expect(a.outputs.thetaEqual).toBe(1);expect(a.outputs.rngEqual).toBe(0);expect(values(b,'TrajectorySampleLossEqual')[4]).toBe(0);
  });
});
