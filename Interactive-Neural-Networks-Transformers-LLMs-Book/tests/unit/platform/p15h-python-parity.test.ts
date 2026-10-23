// Signed-contract FIRST parity SOURCE. Every model import/process/capture/check UNRUN.
import {expect,it} from 'vitest';
import {resolve} from 'node:path';
import {ROOT,launch,python} from '../p13/a_support';
import {clone,transport} from '../p13/float_support';
import {DEFAULT_IV66,deriveIV66} from '../../../src/parts/p15/model/iv66';
const canonical=resolve(ROOT,'code/python/p15/iv66.py'),oracle=resolve(ROOT,'oracle/p15/iv66_exact.py');
function admit(state:unknown,record:any){const report=JSON.parse(python(['-B',oracle,'--verify','-'],transport({state,record})));const expected=record.status==='defined'?{status:'verified',chapter:'IV-66',scope:'complete-ordered-public-record',frames:record.steps.length,tensors:record.tensors.length,outputs:Object.keys(record.outputs).length,texts:Object.keys(record.texts).length}:{status:'verified-expected-fault',chapter:'IV-66',scope:'complete-unavailable-record',code:record.code};expect(Object.keys(report)).toEqual(Object.keys(expected));expect(report).toEqual(expected);}
const zero={o1:0,f1:0,o2:0,f2:0};
const cases:unknown[]=[DEFAULT_IV66,{...DEFAULT_IV66,...zero},{...DEFAULT_IV66,outputs:1,...zero,biasAB:-2,biasEOS:2},{...DEFAULT_IV66,outputs:1,...zero,biasAB:-2,biasABAB:2},{...DEFAULT_IV66,outputs:1,...zero,merges:2,biasAB:-2,biasABAB:2},{...DEFAULT_IV66,text:'aa',merges:0},{...DEFAULT_IV66,text:'ba',merges:2},{...DEFAULT_IV66,text:'b',merges:0},{...DEFAULT_IV66,positionScale:-0,q1:-0,v2:-0,biasABAB:-0},null,{},[],{...DEFAULT_IV66,text:''},{...DEFAULT_IV66,text:'é'},{...DEFAULT_IV66,text:'€'},{...DEFAULT_IV66,text:'🦊'},{...DEFAULT_IV66,text:'\ud800'},{...DEFAULT_IV66,text:'aaa'},{...DEFAULT_IV66,outputs:0},{...DEFAULT_IV66,merges:.5},{...DEFAULT_IV66,biasABAB:3},{...DEFAULT_IV66,extra:0}];
it('admits actual TypeScript and separate canonical WHOLE records with their OWN native words before parity — UNRUN',()=>{
 for(const state of cases){const actual=deriveIV66(state);const wire=python(['-B',canonical,'-'],transport(state));
 // Admit the original canonical wire before a Node parse can respell its finite words.
 const report=JSON.parse(python(['-B',oracle,'--verify','-'],`{"state":${transport(state)},"record":${wire.trim()}}`));expect(report.status).toMatch(/^verified(?:-expected-fault)?$/);
 const reference=JSON.parse(wire);admit(state,actual);admit(state,reference);expect(reference.status).toBe(actual.status);expect(Object.keys(reference)).toEqual(Object.keys(actual));
 // Separate native admission permits backend leaf differences; no blanket full-word TS/Python equality.
 if(actual.status!=='defined')continue;
 const changed=clone(actual);changed.steps[0].label+=' altered';const rejected=launch(['-B',oracle,'--verify','-'],transport({state,record:changed}));expect(rejected.status).toBe(1);expect(JSON.parse(rejected.stdout).status).toBe('verification-failed');
 }
},600_000);
