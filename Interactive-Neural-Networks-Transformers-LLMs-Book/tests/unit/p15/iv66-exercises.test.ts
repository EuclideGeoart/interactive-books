// Actual adopted UI and manual worksheet SOURCE; every import/call/assertion UNRUN.
import {expect,it} from 'vitest';
import {DEFAULT_IV66,deriveIV66} from '../../../src/parts/p15/model/iv66';
import {iv66Controls,exercisesIV66} from '../../../src/parts/p15/IV66Lab';
function quiz(patch:Record<string,string|number>={}){const record=deriveIV66({...DEFAULT_IV66,...patch});if(record.status!=='defined')throw Error(record.reason);return{record,questions:exercisesIV66(record)};}
const zero={o1:0,f1:0,o2:0,f2:0};
it('binds exactly five corrective concepts to actual raw19 controls and distinct token/row/activity facts — UNRUN',()=>{
 const{questions:q}=quiz(zero);expect(q.map(x=>x.id)).toEqual(['iv66-id-row','iv66-bpe','iv66-position','iv66-whole-stop','iv66-limits']);expect(q.map(x=>x.answer)).toEqual([0,0,0,2,0]);
 expect(iv66Controls.map(c=>c.key)).toEqual(Object.keys(DEFAULT_IV66).slice(1));expect(iv66Controls.slice(0,2).map(c=>c.step)).toEqual([1,1]);expect(iv66Controls.slice(2).every(c=>c.step===undefined)).toBe(true);
 expect(q[0].options[0]).toContain('Row 4');expect(q[1].options[0]).toContain('256=(97,98)');expect(q[2].options[0]).toContain('[1,3/2]');expect(q[4].explanation).toContain('Inactive 257');
 for(const x of q){expect(new Set(x.options).size).toBe(3);expect(x.explanation.length).toBeGreaterThan(100);}
});
it('grades the saved whole stop through all three branches and cites actual edited evidence independent of replay — UNRUN',()=>{
 for(const[patch,answer]of [[{...zero,outputs:1,biasAB:-2,biasEOS:2},0],[{...zero,outputs:2,biasAB:-2,biasEOS:2},0],[{...zero,outputs:1,biasAB:-2,biasABAB:2},1],[{...zero,outputs:1,merges:2,biasAB:-2,biasABAB:2},1],[{...zero,outputs:2,positionScale:-0},2]] as const){
  const{record:r,questions:q}=quiz(patch);expect(q[3].answer).toBe(answer);expect(q[3].prompt).toContain('Current WHOLE saved root');expect(q[3].prompt).toContain(`decisions=${r.outputs.decisions}`);expect(q[3].prompt).toContain(`eos=${r.outputs.eos}`);expect(q[3].prompt).toContain(`budgetReached=${r.outputs.budgetReached}`);expect(q[3].prompt).toContain(JSON.stringify(r.texts.decoded));expect(q[3].prompt).toContain('Raw19:');expect(q[3].explanation).toContain('whole current root');
  for(const field of r.texts.rawNumericFields as string[])expect(q[3].prompt).toContain(field+'=');expect(q.filter((_,i)=>i!==3).map(x=>x.answer)).toEqual([0,0,0,0]);
  const first=r.steps[0];expect(first.id).toBe('capstone_setup');expect(exercisesIV66(r)[3].answer).toBe(answer);
 }
});
