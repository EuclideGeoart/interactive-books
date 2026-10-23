// Actual UI/model SOURCE; all imports, quiz calls and assertions UNRUN.
import {expect,it} from 'vitest';
import {DEFAULT_IV65,deriveIV65} from '../../../src/parts/p15/model/iv65';
import {iv65Controls,exercisesIV65} from '../../../src/parts/p15/IV65Lab';
function quiz(changes:Record<string,number>={}) {const r=deriveIV65({...DEFAULT_IV65,...changes});if(r.status!=='defined')throw Error(r.reason);return{record:r,questions:exercisesIV65(r)};}
it('binds exactly five corrective concepts to the actual nine inputs and hand worksheets — UNRUN',()=>{
 const{questions:q}=quiz();expect(q.map(x=>x.id)).toEqual(['iv65-forecast-vocabulary','iv65-default-brier-arithmetic','iv65-cutoff-versus-probability','iv65-current-whole-clean','iv65-calibration-deletion-limits']);expect(q.map(x=>x.answer)).toEqual([1,2,0,2,1]);
 expect(iv65Controls.map(c=>c.key)).toEqual(Object.keys(DEFAULT_IV65));expect(iv65Controls[7].step).toBe(1);expect(iv65Controls.filter((_,i)=>i!==7).every(c=>c.step===undefined)).toBe(true);
 expect(q[1].options[2]).toContain('7/24');expect(q[2].options[0]).toContain('precision unavailable');expect(q[4].explanation).toContain('not confidence/credible intervals');
 for(const x of q)expect(new Set(x.options).size).toBe(3);
});
it('uses the current whole clean evidence rather than fixed contamination gold or cursor partials — UNRUN',()=>{
 for(const[changes,answer]of [[{m:6,blend:1},0],[{m:5},1],[{m:5,tau:1},1],[{m:4,blend:1},2],[{m:2},2],[{m:0,p1:-0},2]] as const){const{record:r,questions:q}=quiz(changes);expect(q[3].answer).toBe(answer);expect(q[3].prompt).toContain(`cleanCount=${r.outputs.cleanCount}`);expect(q[3].prompt).toContain(`cleanSSE=${r.outputs.cleanSSE}`);expect(q[3].prompt).toContain(r.texts.cleanLooAvailability as string);expect(q[3].explanation).toContain('whole saved root');expect(q.filter((_,i)=>i!==3).map(x=>x.answer)).toEqual([1,2,0,1]);}
 const singleton=quiz({m:5,tau:1});expect(Object.hasOwn(singleton.record.outputs,'cleanPrecision')).toBe(false);expect(singleton.questions[3].prompt).toContain(singleton.record.texts.cleanPrecisionAvailability as string);
});
