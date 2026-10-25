// Signed-contract FIRST parity SOURCE. Every model import/process/capture/check UNRUN.
import {expect,it} from 'vitest';
import {resolve} from 'node:path';
import {ROOT,launchAsync,pythonAsync} from '../p13/a_support';
import {clone,transport} from '../p13/float_support';
import {DEFAULT_IV66,deriveIV66} from '../../../src/parts/p15/model/iv66';
const canonical=resolve(ROOT,'code/python/p15/iv66.py'),oracle=resolve(ROOT,'oracle/p15/iv66_exact.py');
async function admit(state:unknown,record:any){const report=JSON.parse(await pythonAsync(['-B',oracle,'--verify','-'],transport({state,record})));const expected=record.status==='defined'?{status:'verified',chapter:'IV-66',scope:'complete-ordered-public-record',frames:record.steps.length,tensors:record.tensors.length,outputs:Object.keys(record.outputs).length,texts:Object.keys(record.texts).length}:{status:'verified-expected-fault',chapter:'IV-66',scope:'complete-unavailable-record',code:record.code};expect(Object.keys(report)).toEqual(Object.keys(expected));expect(report).toEqual(expected);}
const zero={o1:0,f1:0,o2:0,f2:0};
const cases:unknown[]=[DEFAULT_IV66,{...DEFAULT_IV66,...zero},{...DEFAULT_IV66,outputs:1,...zero,biasAB:-2,biasEOS:2},{...DEFAULT_IV66,outputs:1,...zero,biasAB:-2,biasABAB:2},{...DEFAULT_IV66,outputs:1,...zero,merges:2,biasAB:-2,biasABAB:2},{...DEFAULT_IV66,text:'aa',merges:0},{...DEFAULT_IV66,text:'ba',merges:2},{...DEFAULT_IV66,text:'b',merges:0},{...DEFAULT_IV66,positionScale:-0,q1:-0,v2:-0,biasABAB:-0},null,{},[],{...DEFAULT_IV66,text:''},{...DEFAULT_IV66,text:'é'},{...DEFAULT_IV66,text:'€'},{...DEFAULT_IV66,text:'🦊'},{...DEFAULT_IV66,text:'\ud800'},{...DEFAULT_IV66,text:'aaa'},{...DEFAULT_IV66,outputs:0},{...DEFAULT_IV66,merges:.5},{...DEFAULT_IV66,biasABAB:3},{...DEFAULT_IV66,extra:0}];
it.each(cases.map(state=>({state})))('admits actual TypeScript and separate canonical WHOLE records with their OWN native words before parity [vector %#] — UNRUN',async({state})=>{
 const actual=deriveIV66(state);const wire=await pythonAsync(['-B',canonical,'-'],transport(state));
 // Admit the original canonical wire before a Node parse can respell its finite words.
 const report=JSON.parse(await pythonAsync(['-B',oracle,'--verify','-'],`{"state":${transport(state)},"record":${wire.trim()}}`));expect(report.status).toMatch(/^verified(?:-expected-fault)?$/);
 const reference=JSON.parse(wire);await admit(state,actual);await admit(state,reference);expect(reference.status).toBe(actual.status);expect(Object.keys(reference)).toEqual(Object.keys(actual));
 // Separate native admission permits backend leaf differences; no blanket full-word TS/Python equality.
 if(actual.status!=='defined')return;
 const changed=clone(actual);changed.steps[0].label+=' altered';const rejected=await launchAsync(['-B',oracle,'--verify','-'],transport({state,record:changed}));expect(rejected.status).toBe(1);expect(JSON.parse(rejected.stdout).status).toBe('verification-failed');
},600_000);

it('admits direct Python UTF-16 pairs as the same scalar while retaining lone-surrogate faults',async()=>{
 const wire=await pythonAsync(['-B','-c',String.raw`
import importlib.util,json,sys
from pathlib import Path
root=Path(sys.argv[1]).resolve()
def load(name,path):
 spec=importlib.util.spec_from_file_location(name,root/path)
 module=importlib.util.module_from_spec(spec);sys.modules[name]=module;spec.loader.exec_module(module);return module
c=load('_iv66_direct_unicode','code/python/p15/iv66.py')
d=load('_iv66_direct_unicode_authority','oracle/p15/iv66_exact.py')
results=[]
for text in ('\U0001f98a','\ud83e\udd8a','\ud83e','\udd8a'):
 state=dict(c.DEFAULT_IV66,text=text)
 assert c.capstone_state(state)['text']==text
 record=c.derive_iv66(state);d.verify_record(state,json.loads(json.dumps(record,allow_nan=False)))
 tr=c.capstone_trace()
 try:c.evaluate_capstone(state,tr,'Actual')
 except c.CapstoneFault as error:captured=dict(error=dict(code=error.code,reason=str(error)),trace=dict(outputs=tr.outputs,steps=tr.steps))
 else:raise AssertionError('Expected unavailable Unicode prompt.')
 d.verify_record(dict(helper='evaluateCapstone',value=state,prefix='Actual'),json.loads(json.dumps(captured,allow_nan=False)))
 assert not tr.steps and not tr.outputs
 results.append(record)
print(json.dumps(results,allow_nan=False))
`,ROOT]);
 const records=JSON.parse(wire);expect(records).toEqual(['🦊','\ud83e\udd8a','\ud83e','\udd8a'].map(text=>deriveIV66({...DEFAULT_IV66,text})));
 expect(records[0]).toEqual(records[1]);expect(records.map((r:any)=>r.code)).toEqual(['UNSUPPORTED_SIZE','UNSUPPORTED_SIZE','INVALID_INPUT','INVALID_INPUT']);
});
