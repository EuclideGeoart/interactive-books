import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p08/iv34.json';
import { DEFAULT_IV34, deriveIV34 } from '../../../src/parts/p08/model/iv34';
import { ATTENTION_DEFAULTS } from '../../../src/parts/p05/model/attention';
import { deriveIV25 } from '../../../src/parts/p05/model/iv25';
import { PERMUTATIONS } from '../../../src/parts/p08/model/positions';
import { boundaries, defined, equalNumbers, oracleContract, schema, unavailable, values } from './support';

describe('IV34 expanded independent bilinear/reciprocal authority — UNRUN', () => {
  it.each(fixture.cases)('$id complete ordered records and tensors', example => {
    const state = {...DEFAULT_IV34,...example.patch}, r = defined(deriveIV34,state); schema(34,state,r); oracleContract(34,state,r);
    for (const id of ['LeftO','RightO','LeftX','RightX'] as const) if (id in example) equalNumbers(values(r,id),(example as any)[id]);
    for (const id of ['Leftallowed','Rightallowed']) expect(values(r,id)).toEqual(Array(9).fill(true));
    for (const id of ['Leftprobabilities','Rightprobabilities']) expect(values(r,id).every(p => p>0)).toBe(true);
  });
  it('literal defaults and all20 own/inactive scalar boundaries', () => {
    expect(DEFAULT_IV34).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV34)).toHaveLength(20);
    boundaries(34,DEFAULT_IV34,deriveIV34); for (const patch of fixture.badPatches) unavailable(deriveIV34({...DEFAULT_IV34,...patch}),'INVALID_INPUT');
  });
  it('all six NEW-slot to OLD-row permutations in both signal modes', () => {
    expect(PERMUTATIONS).toEqual([[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]);
    for (let permutation=0;permutation<6;permutation++) for (const signal of [0,1]) {
      const state = {...DEFAULT_IV34,permutation,signal}, r = defined(deriveIV34,state); schema(34,state,r); oracleContract(34,state,r);
      expect(values(r,'Expected')).toEqual(PERMUTATIONS[permutation].flatMap(t => values(r,'LeftO').slice(2*t,2*t+2)));
      if (permutation === 0) expect(values(r,'Difference').every(x => x === 0)).toBe(true);
    }
    const r = defined(deriveIV34,{...DEFAULT_IV34,signal:1}); expect(r.outputs.difference01).toBeLessThan(0);
  });
  it('retains all37 protected child steps including33field setup and clones all metadata', () => {
    const state = {...DEFAULT_IV34,signal:1}, r = defined(deriveIV34,state);
    for (const [prefix,title] of [['left','Left'],['right','Right']]) {
      const childState = {...ATTENTION_DEFAULTS,B:1,T:3,Dk:2,Dv:2,mode:0,valid0:1,valid1:1,valid2:1,shift:0};
      const x = values(r,`${title}X`);
      for (let t=0;t<3;t++) for (let d=0;d<2;d++) (childState as any)[`x0${t}${d}`] = x[2*t+d];
      const child = defined(deriveIV25,childState); expect(child.steps).toHaveLength(37); expect(Object.keys(child.steps[0].inputs)).toHaveLength(33);
      const saved = r.steps.filter(s => s.id.startsWith(`${prefix}_`) && !s.id.startsWith(`${prefix}_input_`)); expect(saved).toHaveLength(37);
      child.steps.forEach((s,i) => expect(saved[i]).toEqual({...s,id:`${prefix}_${s.id}`,label:`${title}: ${s.label}`}));
      for (const t of child.tensors) { const clone = r.tensors.find(x => x.id === title+t.id)!; expect(clone).toEqual({...t,id:title+t.id}); expect(clone.values).not.toBe(t.values); }
    }
  });
});
