// SOURCE ONLY — every import, model, Python, oracle and assertion remains UNRUN.
import { describe,expect,it } from 'vitest';
import { resolve } from 'node:path';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { actualIV54GradientPacket } from '../p13/iv54-gradient';
import { DEFAULT_IV54,deriveIV54 } from '../../../src/parts/p13/model/iv54';
import type { DefinedTextResult,TextResult,TextState } from '../../../src/parts/p09/model/text';
import { ROOT,defined,launchAsync as launch,pythonAsync as python } from '../p13/a_support';
import { clone,transport } from '../p13/float_support';
const defaults:TextState={...DEFAULT_IV54},canonicalPath=resolve(ROOT,'code/python/p13/iv54.py'),authorityPath=resolve(ROOT,'oracle/p13/iv54_exact.py');
async function verify(state:unknown,record:TextResult){const report=JSON.parse(await python([authorityPath,'--verify','-'],transport({state,record})));expect(report.status).toBe(record.status==='defined'?'verified':'verified-expected-fault');expect(report.scope).toBe(record.status==='defined'?'complete-ordered-public-record':'complete-unavailable-record');return report;}
async function reject(state:unknown,record:unknown){const r=await launch([authorityPath,'--verify','-'],transport({state,record}));expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
async function actuals(state:TextState):Promise<DefinedTextResult[]>{
  const records=[deriveIV54(state),JSON.parse(await python([canonicalPath,'-'],transport(state))) as TextResult];for(const r of records)await verify(state,r);const [a,b]=records.map(defined);
  expect(Object.keys(a)).toEqual(Object.keys(b));expect(Object.keys(a.outputs)).toEqual(Object.keys(b.outputs));expect(Object.keys(a.texts)).toEqual(Object.keys(b.texts));
  expect(a.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)])).toEqual(b.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)]));
  expect(a.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision,t.provenance])).toEqual(b.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision,t.provenance]));
  return [a,b]; // EACH actual whole record has its independent primitive-RN witness first.
}
describe('IV54 complete actual producers — SOURCE ONLY, UNRUN',()=>{
  for(const capacity of [0,1])for(const updates of [0,1,2,3])for(const corrupt of [0,1])it(`whole capacity${capacity}/updates${updates}/corrupt${corrupt}`,async ()=>{await actuals({...defaults,capacity,updates,corrupt});});
  for(const eta of [0,-0,Number.MIN_VALUE,.1,.25,.5,1,2])it(`whole actual eta ${Object.is(eta,-0)?'-0':eta}`,async ()=>{await actuals({...defaults,eta,corrupt:1});});
  it('binds complete exact unavailable records and raw-field precedence',async ()=>{
    for(const state of [null,[],{},true,{...defaults,extra:0},{...defaults,capacity:2},{...defaults,updates:.5},{...defaults,corrupt:2},{...defaults,eta:2.1},{...defaults,updates:0,eta:'bad'}]){const a=deriveIV54(state),b=JSON.parse(await python([canonicalPath,'-'],transport(state)));expect(a.status).toBe('unavailable');await verify(state,a);await verify(state,b);expect(a).toEqual(b);}
  });
  it('rejects single intended mutations without erasing floating-zero evidence',async ()=>{
    for(const record of await actuals(defaults)){
      const edits:Array<(r:DefinedTextResult)=>void>=[r=>{r.outputs.observedTrainHalfMSE+=.01;},r=>{r.steps[0].label+=' changed';},r=>{r.steps[0].equation+=' changed';},r=>{r.steps[0].explanation+=' changed';},r=>{r.steps.pop();},r=>{r.tensors.pop();},r=>{r.tensors[0].provenance+=' changed';},r=>{r.tensors[0].precision++;},r=>{r.outputs=Object.fromEntries(Object.entries(r.outputs).reverse());},r=>{r.texts=Object.fromEntries(Object.entries(r.texts).reverse());},r=>{r.steps.reverse();},r=>{r.tensors.reverse();}];
      for(const edit of edits){const bad=clone(record);expect(transport(bad)).toBe(transport(record));edit(bad);expect(transport(bad)).not.toBe(transport(record));await reject(defaults,bad);}await reject(defaults,{...record,extra:0});
    }
  });
});

// Endpoint packets retain actual helper outputs and steps, rather than an
// authority-created endpoint being passed off as producer evidence.
it('IV54 whole central + actual endpoint proof and isolated mutations — SOURCE ONLY, UNRUN',async ()=>{
  for(const record of await actuals(defaults)){
    const packet=actualIV54GradientPacket(record,2,0),request={state:defaults,record,packet};
    const report=JSON.parse(await python([authorityPath,'--gradient','-'],transport(request)));expect(report.status).toBe('verified-gradient');
    const edits:Array<(p:typeof packet)=>void>=[
      p=>{p.gradient+=.01;},p=>{p.central+=.01;},p=>{p.h*=2;},p=>{p.theta[0]+=.01;},p=>{p.plus.theta[0]+=.01;},
      p=>{p.data[0][3]+=.01;},p=>{p.dataSteps.pop();},p=>{p.dataSteps[0].label+=' changed';},
      p=>{p.plus.evaluation.observedTrainHalfMSE+=.01;},p=>{p.plus.evaluation.predictions[0]+=.01;},
      p=>{p.plus.evaluation.tensors[0].provenance+=' changed';},p=>{p.plus.evaluation.tensors.pop();},
      p=>{p.plus.steps[0].equation+=' changed';},p=>{p.plus.steps.pop();},p=>{p.minus.steps.reverse();},
      p=>{const step=p.plus.steps.find(s=>s.id==='v3Plus_observed_mean')!;expect(Object.is(step.inputs.initialSum,0)).toBe(true);step.inputs.initialSum=-0;},
    ];
    for(const edit of edits){const bad=clone(packet);expect(transport(bad)).toBe(transport(packet));edit(bad);expect(transport(bad)).not.toBe(transport(packet));const r=await launch([authorityPath,'--gradient','-'],transport({...request,packet:bad}));expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
    const changed=clone(record);changed.steps[0].explanation+=' changed';const bad=await launch([authorityPath,'--gradient','-'],transport({...request,record:changed}));expect(bad.status).not.toBe(0);
  }
  for(const state of [{...defaults,eta:.1},{...defaults,capacity:0}] as TextState[]){
    const record=defined(deriveIV54(state)),packet=actualIV54GradientPacket(record,2,state.capacity===0?1:0);
    expect((await launch([authorityPath,'--gradient','-'],transport({state,record,packet}))).status).not.toBe(0);
  }
});
it('IV54 strict CLI replacement, hostile cwd and exact two-file source closures — SOURCE ONLY, UNRUN',async ()=>{
  const folder=mkdtempSync(resolve(tmpdir(),'book-iv54-cli-'));
  try{
    for(const name of ['generalization_reference.py','generalization_authority.py'])writeFileSync(resolve(folder,name),'raise AssertionError("cwd shadow imported")\n');
    const a=JSON.parse(await python([canonicalPath],undefined,folder)),b=JSON.parse(await python([canonicalPath,transport(defaults)],undefined,folder)),c=JSON.parse(await python([canonicalPath,'-'],transport(defaults),folder));expect(transport(a)).toBe(transport(b));expect(transport(b)).toBe(transport(c));await verify(defaults,a);
    expect(JSON.parse(await python([canonicalPath,'{}'],undefined,folder)).code).toBe('INVALID_INPUT');
    for(const raw of ['NaN','Infinity','-Infinity','{','{"capacity":0,"capacity":1}','{"extra":{"x":0,"x":1}}','9'.repeat(5000)]){const r=JSON.parse(await python([canonicalPath,'-'],raw,folder));expect(r.status).toBe('unavailable');expect(r.code).toBe('INVALID_INPUT');}
    const huge=transport(defaults).replace('"capacity":1','"capacity":'+'9'.repeat(400));expect(JSON.parse(await python([canonicalPath,'-'],huge,folder)).code).toBe('INVALID_INPUT');
    for(const raw of ['{}','true','{"state":{},"state":{},"record":{}}','{"state":NaN,"record":{}}','{"state":1e999,"record":{}}','9'.repeat(5000),transport({state:defaults,record:a,extra:0})]){const r=await launch([authorityPath,'--verify','-'],raw,folder);expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
  }finally{rmSync(folder,{recursive:true,force:true});}
});

const closureAndChecks=String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve();calls=[]
def profile(frame,event,arg):
    if event=='call' and (frame.f_code.co_name.startswith('check_') or frame.f_code.co_name=='source_self_check'):
        filename=Path(frame.f_code.co_filename).resolve()
        declared=frame.f_globals.get(frame.f_code.co_name)
        if getattr(declared,'__code__',None) is frame.f_code and filename in (root/'code/python/p13/iv54.py',root/'code/python/p13/generalization_reference.py',root/'oracle/p13/iv54_exact.py',root/'oracle/p13/generalization_authority.py'):
            calls.append((str(filename),frame.f_code.co_name))
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
sys.setprofile(profile)
c=load('_iv54_canonical_closed','code/python/p13/iv54.py');d=load('_iv54_authority_closed','oracle/p13/iv54_exact.py');s=dict(c.DEFAULT_IV54);record=c.derive_iv54(s)
assert calls==[], 'Imports/public query must call zero checks.'
for args,payload in (([],''),([json.dumps(s)],''),(['-'],json.dumps(s))):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*args];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()) as out:assert c.run()==0
        assert list(json.loads(out.getvalue()))==['status','outputs','steps','tensors','texts']
    finally:sys.argv,sys.stdin=argv,stdin
with contextlib.redirect_stdout(io.StringIO()):assert d.cli(['--verify','-'],stdin=lambda:json.dumps(dict(state=s,record=record)))==0
assert calls==[], 'Default/JSON/stdin/independent verify must call zero checks.'
assert Path(c._reference.__file__).resolve()==root/'code/python/p13/generalization_reference.py'
assert Path(d._g.__file__).resolve()==root/'oracle/p13/generalization_authority.py'
assert Path(c.__file__).resolve()==root/'code/python/p13/iv54.py' and Path(d.__file__).resolve()==root/'oracle/p13/iv54_exact.py'
# Seven distinct declaring functions; self_check is an alias, not an eighth declaration.
c.source_self_check()
canonical=['source_self_check','check_hand_anchors','check_guards_and_cli','check_stage_and_work_invariants','check_public_record','check_query_check_isolation','check_cli_boundary']
assert calls==[(str(root/'code/python/p13/iv54.py'),name) for name in canonical],calls
calls.clear();d.source_self_check()
independent=[('p13/iv54_exact.py','source_self_check'),('p13/generalization_authority.py','check_primitives'),('p13/generalization_authority.py','check_raw_guards'),('p13/generalization_authority.py','check_hand_anchors'),('p13/iv54_exact.py','check_cli_contract')]
assert calls==[(str(root/'oracle'/path),name) for path,name in independent],calls
sys.setprofile(None)
print('IV54 actual2/2file closures, zero implicit checks, exact7/5 declaring-function call graphs complete; actual-record/packet hooks separate')
`;
it('IV54 exact source closures and check graph — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',closureAndChecks,ROOT]);});

const unknownBoundaries=String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve()
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
c=load('_iv54_unknown_c','code/python/p13/iv54.py');d=load('_iv54_unknown_d','oracle/p13/iv54_exact.py');s=dict(c.DEFAULT_IV54)
previous=c.mechanics_experiment
for error in (ValueError('unknown semantic sentinel'),json.JSONDecodeError('unknown semantic JSON sentinel','',0)):
    def failed(value):raise error
    try:
        c.mechanics_experiment=failed
        for run in (lambda:c.derive_iv54(s),lambda:c.main([])):
            try:run()
            except ValueError as found:assert found is error
            else:raise AssertionError('Unknown semantic error was swallowed')
    finally:c.mechanics_experiment=previous
for error in (AssertionError('explicit check assertion'),c.NumericalFault('INVALID_INPUT','explicit known numerical check fault')):
    def failed():raise error
    previous=c.source_self_check;argv=sys.argv
    try:
        c.source_self_check=failed;sys.argv=[c.__file__,'--self-check']
        try:c.run()
        except (AssertionError,c.NumericalFault) as found:assert found is error
        else:raise AssertionError('Explicit check failure became a query result')
    finally:c.source_self_check=previous;sys.argv=argv
sentinel=RuntimeError('unknown independent verify failure')
def failed_verify(state,record):raise sentinel
try:d.cli(['--verify','{"state":{},"record":{}}'],verify=failed_verify)
except RuntimeError as found:assert found is sentinel
else:raise AssertionError('Unknown independent failure became a query result')
print('IV54 unknown semantics and explicit checks preserve error boundaries')
`;
it('IV54 unknown failures escape expected query catches — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',unknownBoundaries,ROOT]);});

const actualMutationHooks=String.raw`
import importlib.util,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve();spec=importlib.util.spec_from_file_location('_iv54_actual_hooks',root/'oracle/p13/iv54_exact.py');d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
request=d.strict_json(sys.stdin.read());assert d.verify_record(request['state'],request['record'])['scope']=='complete-ordered-public-record'
d.check_record_mutations(request['state'],request['record']);d.check_v3_mutations(request['state'],request['record'],request['packet'])
print('IV54 supplied actual whole record and full actual endpoints exercised explicit mutation hooks')
`;
// Owner observed 6109ms for 3 baseline queries + 2 actual-producer hook children; allow 15s.
it('IV54 parameterized hooks use both actual producers, not authority-generated records — SOURCE ONLY, UNRUN',async ()=>{
 for(const record of await actuals(defaults))await python(['-c',actualMutationHooks,ROOT],transport({state:defaults,record,packet:actualIV54GradientPacket(record,2,0)}));
},15_000);
