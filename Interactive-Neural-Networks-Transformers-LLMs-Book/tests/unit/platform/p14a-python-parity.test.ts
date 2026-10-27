// SOURCE ONLY — no authored import, producer, Python, oracle or assertion has run.
import { describe,expect,it } from 'vitest';
import { resolve } from 'node:path';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DEFAULT_IV55,deriveIV55 } from '../../../src/parts/p14/model/iv55';
import type { DefinedTextResult,TextResult,TextState } from '../../../src/parts/p09/model/text';
import { ROOT,defined,launchAsync as launch,pythonAsync as python } from '../p13/a_support';
import { clone,transport } from '../p13/float_support';
import { actualIV55GradientPacket } from '../p14/iv55-gradient';
const defaults:TextState={...DEFAULT_IV55},canonicalPath=resolve(ROOT,'code/python/p14/iv55.py'),authorityPath=resolve(ROOT,'oracle/p14/iv55_exact.py');
async function verify(state:unknown,record:TextResult){const report=JSON.parse(await python([authorityPath,'--verify','-'],transport({state,record})));expect(report.status).toBe(record.status==='defined'?'verified':'verified-expected-fault');expect(report.scope).toBe(record.status==='defined'?'complete-ordered-public-record':'complete-unavailable-record');return report;}
async function reject(state:unknown,record:unknown){const r=await launch([authorityPath,'--verify','-'],transport({state,record}));expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
async function actuals(state:TextState):Promise<DefinedTextResult[]>{
 const records=[deriveIV55(state),JSON.parse(await python([canonicalPath,'-'],transport(state))) as TextResult];for(const r of records)await verify(state,r);const [a,b]=records.map(defined);
 expect(Object.keys(a)).toEqual(Object.keys(b));expect(Object.keys(a.outputs)).toEqual(Object.keys(b.outputs));expect(Object.keys(a.texts)).toEqual(Object.keys(b.texts));
 expect(a.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)])).toEqual(b.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)]));
 expect(a.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision,t.provenance])).toEqual(b.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision,t.provenance]));
 return [a,b]; // EACH complete actual record is independently word-bound before cross-language metadata comparison.
}
describe('IV55 full actual producer records — SOURCE ONLY, UNRUN',()=>{
 for(const preUpdates of [0,1,2,3])for(const updates of [0,1,2,3])for(const scope of [0,1])it(`PRE${preUpdates}/ADAPT${updates}/scope${scope}`,async ()=>{await actuals({...defaults,preUpdates,updates,scope});});
 for(const eta of [0,-0,Number.MIN_VALUE,.1,.5,1,2])it(`whole actual eta ${Object.is(eta,-0)?'-0':eta}`,async ()=>{await actuals({...defaults,eta,preUpdates:3,updates:3,scope:1});});
 it('independently binds full-scope non-dyadic later ADAPT arithmetic outside V3',async ()=>{await actuals({...defaults,preUpdates:3,updates:3,scope:0,eta:.1});});
 // Owner observed 4827ms; allow 10s headroom for this full unavailable batch.
 it('independently binds complete exact unavailable records in both implementations',async ()=>{
  for(const state of [null,[],{},true,{...defaults,extra:0},{...defaults,preUpdates:4},{...defaults,updates:.5},{...defaults,scope:2},{...defaults,eta:2.1},{...defaults,updates:0,eta:'bad'}]){const a=deriveIV55(state),b=JSON.parse(await python([canonicalPath,'-'],transport(state)));expect(a.status).toBe('unavailable');await verify(state,a);await verify(state,b);expect(a).toEqual(b);}
 },10_000);
 // Owner observed 5716ms against the 5000ms default; allow 12s for this full batch.
 it('rejects missing/order/prose/alias/tensor/text evidence and both zero-sign mutations',async ()=>{
  for(const record of await actuals(defaults)){
   const edits:Array<(r:DefinedTextResult)=>void>=[r=>{r.outputs.fineTunedValidationLoss+=.01;},r=>{r.steps[0].label+=' changed';},r=>{r.steps[0].equation+=' changed';},r=>{r.steps[0].explanation+=' changed';},r=>{r.steps.pop();},r=>{r.tensors.pop();},r=>{r.tensors[0].provenance+=' changed';},r=>{r.tensors[0].precision++;},r=>{r.outputs=Object.fromEntries(Object.entries(r.outputs).reverse());},r=>{r.texts=Object.fromEntries(Object.entries(r.texts).reverse());},r=>{r.steps.reverse();},r=>{r.tensors.reverse();},r=>{delete r.outputs.data_0_scaledPlus;}];
   for(const edit of edits){const bad=clone(record);expect(transport(bad)).toBe(transport(record));edit(bad);expect(transport(bad)).not.toBe(transport(record));await reject(defaults,bad);}
   const initializer=clone(record),mean=initializer.steps.find(s=>s.id==='pre_stage_0_mean_0')!;expect(Object.is(mean.inputs.initialSum,0)).toBe(true);mean.inputs.initialSum=-0;await reject(defaults,initializer);
   const negativeProduct=clone(record),gradient=negativeProduct.steps.find(s=>s.id==='adapt_stage_0_gradient_0')!;expect(Object.is(gradient.outputs.contribution0,-0)).toBe(true);gradient.outputs.contribution0=0;await reject(defaults,negativeProduct);
   await reject(defaults,{...record,extra:0});await reject(defaults,{outputs:record.outputs,status:record.status,steps:record.steps,tensors:record.tensors,texts:record.texts});
  }
 },12_000);
});

// Complete endpoint/corruption batch measured 5.490s.
it('IV55 complete actual endpoints and isolated copy/word/schema mutations — SOURCE ONLY, UNRUN',async ()=>{
 for(const record of await actuals(defaults)){
  const packet=actualIV55GradientPacket(record,1,1,0),request={state:defaults,record,packet};expect(JSON.parse(await python([authorityPath,'--gradient','-'],transport(request))).status).toBe('verified-gradient');
  const edits:Array<(p:typeof packet)=>void>=[p=>{p.cohort=9;},p=>{p.gradient+=.01;},p=>{p.central+=.01;},p=>{p.h*=2;},p=>{p.weights[0]+=.01;},p=>{p.data[0][5]+=.01;},p=>{p.dataSteps.pop();},p=>{p.dataSteps[0].label+=' changed';},p=>{p.plus.weights[0]+=.01;},p=>{p.plus.evaluation.trainHalfMSE+=.01;},p=>{p.plus.evaluation.predictions[0]+=.01;},p=>{p.plus.evaluation.mask[0]=0;},p=>{p.plus.evaluation.tensors[0].provenance+=' changed';},p=>{p.plus.evaluation.tensors.pop();},p=>{p.plus.steps[0].equation+=' changed';},p=>{p.plus.steps.pop();},p=>{p.minus.steps.reverse();},p=>{const mean=p.plus.steps.find(s=>s.id==='v3Plus_mean_0')!;expect(Object.is(mean.inputs.initialSum,0)).toBe(true);mean.inputs.initialSum=-0;}];
  for(const edit of edits){const bad=clone(packet);expect(transport(bad)).toBe(transport(packet));edit(bad);expect(transport(bad)).not.toBe(transport(packet));const r=await launch([authorityPath,'--gradient','-'],transport({...request,packet:bad}));expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
  const badRecord=clone(record);badRecord.steps[0].label+=' changed';const first=await launch([authorityPath,'--gradient','-'],transport({...request,record:badRecord,packet:null}));expect(first.error).toBeUndefined();expect(first.status).not.toBe(0);expect(JSON.parse(first.stdout).status).toBe('verification-failed');expect(JSON.parse(first.stdout).reason).toBe('record.steps[0].label: literal differs.');
  const validRootNullPacket=await launch([authorityPath,'--gradient','-'],transport({...request,packet:null}));expect(validRootNullPacket.error).toBeUndefined();expect(validRootNullPacket.status).not.toBe(0);expect(JSON.parse(validRootNullPacket.stdout).reason).toBe('V3 ordered packet fields differ.'); // Paired diagnostics distinguish full central binding from packet-schema failure.
 }
 for(const [state,cohort,stage,coordinate] of [[{...DEFAULT_IV55,eta:.1},1,0,0],[{...DEFAULT_IV55,scope:1},1,0,1],[{...DEFAULT_IV55,updates:3},1,2,0]] as const){const record=defined(deriveIV55(state)),packet=actualIV55GradientPacket(record,cohort,stage,coordinate),r=await launch([authorityPath,'--gradient','-'],transport({state,record,packet}));expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
},15_000);
const actualMutationHooks=String.raw`
import importlib.util,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve();spec=importlib.util.spec_from_file_location('_iv55_actual_mutations',root/'oracle/p14/iv55_exact.py');d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
request=d.strict_json(sys.stdin.read());assert d.verify_record(request['state'],request['record'])['scope']=='complete-ordered-public-record'
d.check_record_mutations(request['state'],request['record']);d.check_v3_mutations(request['state'],request['record'],request['packet'])
print('IV55 supplied actual producer and endpoint evidence exercised explicit parameterized mutation hooks')
`;
// First real producer completed in about 16 minutes; retain both exhaustive producer passes.
it('IV55 explicit mutation hooks receive both actual producers and actual TS endpoints — SOURCE ONLY, UNRUN',async ()=>{
 for(const record of await actuals(defaults)){const began=Date.now();await python(['-c',actualMutationHooks,ROOT],transport({state:defaults,record,packet:actualIV55GradientPacket(record,1,1,0)}));console.info('IV55 exhaustive actual-producer hook complete in '+(Date.now()-began)+'ms');}
},3_600_000);

it('IV55 strict replacement/default/stdin CLI ignores hostile cwd helper shadows — SOURCE ONLY, UNRUN',async ()=>{
 const folder=mkdtempSync(resolve(tmpdir(),'book-iv55-cli-'));
 try{
  for(const name of ['transfer_reference.py','transfer_authority.py','generalization_authority.py'])writeFileSync(resolve(folder,name),'raise AssertionError("cwd shadow imported")\n');
  const a=JSON.parse(await python([canonicalPath],undefined,folder)),b=JSON.parse(await python([canonicalPath,transport(defaults)],undefined,folder)),c=JSON.parse(await python([canonicalPath,'-'],transport(defaults),folder));expect(transport(a)).toBe(transport(b));expect(transport(b)).toBe(transport(c));await verify(defaults,a);
  expect(JSON.parse(await python([canonicalPath,'{}'],undefined,folder)).code).toBe('INVALID_INPUT');
  for(const raw of ['NaN','Infinity','-Infinity','{','{"preUpdates":0,"preUpdates":2}','{"extra":{"x":0,"x":1}}','9'.repeat(5000)]){const r=JSON.parse(await python([canonicalPath,'-'],raw,folder));expect(r.status).toBe('unavailable');expect(r.code).toBe('INVALID_INPUT');}
  const huge=transport(defaults).replace('"preUpdates":2','"preUpdates":'+'9'.repeat(400));expect(JSON.parse(await python([canonicalPath,'-'],huge,folder)).code).toBe('INVALID_INPUT');
  for(const raw of ['{}','true','{"state":{},"state":{},"record":{}}','{"state":NaN,"record":{}}','{"state":1e999,"record":{}}','9'.repeat(5000),transport({state:defaults,record:a,extra:0})]){const r=await launch([authorityPath,'--verify','-'],raw,folder);expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
 }finally{rmSync(folder,{recursive:true,force:true});}
});

const closureAndChecks=String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve();calls=[];project_files=set()
canonical_path=root/'code/python/p14/iv55.py';reference_path=root/'code/python/p14/transfer_reference.py'
authority_path=root/'oracle/p14/iv55_exact.py';mechanism_path=root/'oracle/p14/transfer_authority.py';generic_path=root/'oracle/p13/generalization_authority.py'
closure={canonical_path,reference_path,authority_path,mechanism_path,generic_path}
filename_facts={} # Frozen filesystem/symlinks and unpatched pathlib for this child.
def profile(frame,event,arg):
    if event!='call':return
    raw=frame.f_code.co_filename
    if raw not in filename_facts:
        filename=Path(raw)
        if filename.is_absolute():
            filename=filename.resolve()
            belongs=root in filename.parents
        else:filename,belongs=None,False
        filename_facts[raw]=(filename,belongs)
    filename,belongs=filename_facts[raw]
    if not belongs:return
    project_files.add(filename)
    name=frame.f_code.co_name
    if name.startswith('check_') or name=='source_self_check':
        declared=frame.f_globals.get(name)
        if getattr(declared,'__code__',None) is frame.f_code:
            calls.append((str(filename),name))
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def canonical_run(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[str(canonical_path),*args];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()) as output:assert c.run()==0
        return output.getvalue()
    finally:sys.argv,sys.stdin=argv,stdin
sys.setprofile(profile)
try:
    d=load('_iv55_authority_closed',authority_path)
    assert project_files=={authority_path,mechanism_path,generic_path},project_files
    assert not any(name=='numpy' or name.startswith('numpy.') for name in sys.modules), 'Independent closure must remain stdlib-only.'
    c=load('_iv55_canonical_closed',canonical_path);s=dict(c.DEFAULT_IV55);record=c.derive_iv55(s)
    assert project_files==closure,project_files
    assert calls==[], 'Imports and direct ordinary derivation must call ZERO checks.'
    assert Path(c.__file__).resolve()==canonical_path and Path(c._reference.__file__).resolve()==reference_path
    assert Path(d.__file__).resolve()==authority_path and Path(d._a.__file__).resolve()==mechanism_path
    g=d._a._GENERIC;assert Path(g.__file__).resolve()==generic_path
    assert d._a.check_primitives is g.check_primitives
    assert d._a.check_raw_guards is not g.check_raw_guards
    for name in ('raw_state','fixed_data','evaluate_transfer','transfer_sgd','memorize_transfer','mechanics_experiment'):
        assert getattr(c,name) is getattr(c._reference,name)
        assert Path(getattr(c,name).__code__.co_filename).resolve()==reference_path
    for args,payload in (([],''),([json.dumps(s)],''),(['-'],json.dumps(s))):
        actual=json.loads(canonical_run(args,payload))
        assert list(actual)==['status','outputs','steps','tensors','texts']
        assert d.verify_record(s,actual)['scope']=='complete-ordered-public-record'
    for argument in (json.dumps(dict(state=s,record=record)),'-'):
        with contextlib.redirect_stdout(io.StringIO()) as output:
            assert d.cli(['--verify',argument],stdin=lambda:json.dumps(dict(state=s,record=record)))==0
        assert json.loads(output.getvalue())['status']=='verified'
    unavailable=json.loads(canonical_run(['{}']))
    assert d.verify_record({},unavailable)['scope']=='complete-unavailable-record'
    assert json.loads(canonical_run(['{']))['code']=='INVALID_INPUT'
    assert calls==[], 'Ordinary default/JSON/stdin/known faults/verification must call ZERO checks.'
    terminals=['check_raw_guards','check_hand_anchors','check_helper_guards_and_words','check_memorizer','check_controls_and_structure','check_public_record','check_query_check_isolation','check_cli_boundary']
    assert {name for name in vars(c) if name.startswith('check_')}==set(terminals)
    for name in ['source_self_check',*terminals]:
        function=getattr(c,name)
        assert function.__globals__ is vars(c) and function.__code__.co_name==name
        assert Path(function.__code__.co_filename).resolve()==canonical_path
    # Profile actual declarations: nested sentinel helpers are not terminal checks.
    assert '8 terminal checks' in canonical_run(['--self-check'])
    assert calls==[(str(canonical_path),name) for name in ['source_self_check',*terminals]],calls
    calls.clear()
    with contextlib.redirect_stdout(io.StringIO()):assert d.cli(['--self-check'])==0
    independent=[(authority_path,'source_self_check'),(generic_path,'check_primitives'),(mechanism_path,'check_raw_guards'),(mechanism_path,'check_mechanisms'),(mechanism_path,'check_lookup_sources'),(mechanism_path,'check_prior_scope'),(mechanism_path,'check_public_schema'),(authority_path,'check_cli_contract')]
    assert calls==[(str(path),name) for path,name in independent],calls
    # Parameterized hooks stay separate; existing actual-producer tests invoke them.
    for name,arity in (('check_record_mutations',2),('check_v3_mutations',3)):
        function=getattr(d,name)
        assert function.__globals__ is vars(d) and function.__code__.co_name==name
        assert Path(function.__code__.co_filename).resolve()==authority_path
        assert function.__code__.co_argcount==arity and function.__defaults__ is None
        assert all(called!=name for _,called in calls)
    assert project_files==closure,project_files
finally:sys.setprofile(None)
print('IV55 actual 2/3-file closures, zero implicit checks, exact canonical 8-terminal and independent 8-declaration graphs; actual-producer hooks separate')
`;
it('IV55 final exact source closures and declaring-function check graphs — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',closureAndChecks,ROOT]);},120_000);

const unknownBoundaries=String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve()
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
c=load('_iv55_unknown_c','code/python/p14/iv55.py');d=load('_iv55_unknown_d','oracle/p14/iv55_exact.py');s=dict(c.DEFAULT_IV55)
def canonical_run(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*args];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()):return c.run()
    finally:sys.argv,sys.stdin=argv,stdin
def escapes(operation,error):
    try:operation()
    except type(error) as found:assert found is error
    else:raise AssertionError('Unknown semantic or explicit-check failure was swallowed')
errors=(RuntimeError('unknown semantics'),ValueError('unknown semantics'),json.JSONDecodeError('semantic JSON sentinel','',0),TypeError('unknown programming error'),AssertionError('unknown assertion'))
previous=c.mechanics_experiment
try:
    for error in errors:
        def failed(value):raise error
        c.mechanics_experiment=failed
        for operation in (lambda:c.derive_iv55(s),lambda:canonical_run([]),lambda:canonical_run([json.dumps(s)]),lambda:canonical_run(['-'],json.dumps(s))):escapes(operation,error)
finally:c.mechanics_experiment=previous
previous=c.source_self_check
try:
    for error in (AssertionError('explicit check assertion'),c.NumericalFault('INVALID_INPUT','explicit known numerical check fault')):
        def failed_check():raise error
        c.source_self_check=failed_check
        escapes(lambda:canonical_run(['--self-check']),error)
finally:c.source_self_check=previous
# Exercise actual default verifier wrappers, not merely injected successful stubs.
for name,mode,fields in (('verify_public_record','--verify',dict(state=s,record={})),('verify_gradient_packet','--gradient',dict(state=s,record={},packet=None))):
    previous=getattr(d._a,name);source=json.dumps(fields)
    try:
        for error in errors:
            def failed(*unused):raise error
            setattr(d._a,name,failed)
            for argument in (source,'-'):
                escapes(lambda:d.cli([mode,argument],stdin=lambda:source),error)
    finally:setattr(d._a,name,previous)
for error in (AssertionError('explicit independent check assertion'),d.Fault('CHECK_SENTINEL','explicit independent known fault')):
    def failed_check():raise error
    for args in ([],['--self-check']):escapes(lambda:d.cli(args,check=failed_check),error)
print('IV55 unknown semantic errors and explicit-check failures preserve exception identity outside query catches')
`;
it('IV55 final unknown semantic and explicit-check error boundaries — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',unknownBoundaries,ROOT]);});
