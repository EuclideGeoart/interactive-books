// SOURCE ONLY — no import/discovery/subprocess/assertion has run under the hold.
import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import fixture from '../../../fixtures/p12/iv50.json';
import { DEFAULT_IV50, deriveIV50 } from '../../../src/parts/p12/model/iv50';
import type { DefinedTextResult, TextResult } from '../../../src/parts/p09/model/text';
import { appendCopies, clone, exact, fullCopies, ROOT, values } from '../p12/a_support';
import { transport } from '../p13/float_support';
import { launchAsync as p13LaunchAsync } from '../p13/a_support';

// Keep the original cwd and output cap; let the worker service RPCs while Python runs.
async function launch(args:string[],input?:string,cwd=ROOT) {
  const run=await p13LaunchAsync(args,input,cwd,undefined,64*1024*1024);
  expect(run.stdinError).toBeUndefined();return run;
}
async function python(args:string[],input?:string,cwd=ROOT):Promise<string> {
  const run=await launch(args,input,cwd);expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);return run.stdout.trim();
}

const defaults:Record<string,number>={...DEFAULT_IV50};
const canonicalPath=resolve(ROOT,'code/python/p12/iv50.py'),authorityPath=resolve(ROOT,'oracle/p12/iv50_exact.py');
async function canonical(state:unknown):Promise<TextResult>{return JSON.parse(await python([canonicalPath,'-'],transport(state)));}
async function verify(state:unknown,record:unknown):Promise<void>{
  const report=JSON.parse(await python([authorityPath,'--verify','-'],transport({state,record})));
  const unavailable=(record as TextResult).status==='unavailable';
  expect(report.status).toBe(unavailable?'verified-expected-fault':'verified');
  expect(report.scope).toBe(unavailable?'complete-unavailable-record':'complete-ordered-numeric-record');
}
async function reject(state:unknown,record:unknown):Promise<void>{
  const run=await launch([authorityPath,'--verify','-'],transport({state,record}));expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);expect(JSON.parse(run.stdout).status).toBe('verification-failed');
}
async function actuals(state:Record<string,number>):Promise<DefinedTextResult[]>{
  const records=[deriveIV50(state),await canonical(state)];
  for(const record of records)await verify(state,record); // COMPLETE independent witness FIRST for EACH implementation.
  return records.map(record=>{
    expect(record.status).toBe('defined');if(record.status!=='defined')throw Error(record.reason);
    fullCopies(record,'prefill',2,3);
    expect(Object.is(record.steps[0].inputs.delta,state.delta)).toBe(true);expect(Object.is(record.outputs.delta,state.delta)).toBe(true);
    expect(Object.is(record.steps.find(s=>s.id==='probe_edit')!.inputs.delta,state.delta)).toBe(true);
    // Full independent verification above keeps ALL wrapper steps; this local
    // same-implementation copy view excludes only the two non-neural wrappers.
    if(record.outputs.reuseAccepted){appendCopies({...record,steps:record.steps.filter(s=>s.id!=='probe_edit'&&s.id!=='probe_outcome')},2,3,'probe');exact(values(record,'prefill_CacheKeys'),values(record,'probe_BeforeKeys'));exact(values(record,'prefill_CacheValues'),values(record,'probe_BeforeValues'));expect(values(record,'prefill_CacheKeys')).toEqual(values(record,'probe_BeforeKeys'));expect(values(record,'prefill_CacheValues')).toEqual(values(record,'probe_BeforeValues'));}
    return record;
  });
}
describe('IV50 independent complete actual records and transport — SOURCE ONLY, UNRUN',()=>{
  for(const sample of fixture.plannerCases)it(`complete TS/Python planner ${sample.id}`,async ()=>{
    const state={...defaults,...sample.patch} as Record<string,number>;for(const record of await actuals(state))expect(fixture.plannerOrder.map(key=>record.outputs[key])).toEqual(sample.counts);
  });
  for(const sample of fixture.editCases)it(`complete actual prefill and guarded edit ${sample.id}`,async ()=>{
    const state={...defaults,editKind:sample.editKind};for(const record of await actuals(state)){
      expect(record.outputs).toMatchObject({reuseAccepted:sample.reuseAccepted,modelChanged:sample.modelChanged});expect(record.texts.failureCode).toBe(sample.code);expect(record.texts.failureReason).toBe(sample.reason);
    }
  });
  for(const editKind of fixture.roundedEditKinds)for(const sample of fixture.roundedEditCases)it(`actual RN identity kind${editKind} ${sample.id}`,async ()=>{
    const state={...defaults,editKind,delta:sample.delta};for(const record of await actuals(state))expect(record.outputs).toMatchObject({targetValue:sample.target,reuseAccepted:sample.reuseAccepted});
  });
  for(const sample of fixture.badPatches)it(`exact independently bound unavailable ${sample.id}`,async ()=>{
    const state:unknown={...defaults,...sample.patch};for(const record of [deriveIV50(state as Record<string,number>),await canonical(state)]){
      expect(record.status).toBe('unavailable');if(record.status==='unavailable')expect(record.code).toBe(sample.code);await verify(state,record);
    }
  });
  it('rejects changed logical counts, full evidence, metadata, raw aliases and attempted cache identity',async ()=>{
    for(const state of [defaults,{...defaults,editKind:3}])for(const record of await actuals(state)){
      const edits:Array<(r:DefinedTextResult)=>void>=[
        r=>{r.outputs.payloadBytes++;},r=>{r.outputs.nextPayloadBits++;},r=>{r.outputs.fullScoreCells++;},r=>{r.outputs.actualHarnessRows++;},
        r=>{r.tensors.find(t=>t.id==='PlannerPayload')!.values[7]=(r.tensors.find(t=>t.id==='PlannerPayload')!.values[7] as number)+1;},
        r=>{r.tensors.find(t=>t.id==='PlannerPayload')!.dtype='int32';},r=>{r.tensors.find(t=>t.id==='PlannerToken')!.precision=8;},
        r=>{r.tensors.find(t=>t.id==='attempt_Positions')!.values=[9,9];},r=>{r.tensors.find(t=>t.id==='ProbeExpectedIDs')!.values=[98,97];},
        r=>{r.tensors.find(t=>t.id==='prefill_CacheKeys')!.values[0]=.125;},
        r=>{r.tensors=r.tensors.filter(t=>t.id!=='prefill_ProjectionKHeads');},
        r=>{r.steps=r.steps.filter(s=>s.id!=='prefill_heads_score_0_0_0_1');},
        r=>{r.steps[1].outputs.factor++;r.outputs.planner_payload_factor++;},
        r=>{r.steps[0].label+=' stale';},r=>{r.steps[0].equation+=' stale';},r=>{r.steps[0].explanation+=' stale';},
        r=>{r.texts.storagePolicy='Actual neural values are quantized';},r=>{r.texts.failureReason='invented failure';},
        r=>{[r.tensors[0],r.tensors[1]]=[r.tensors[1],r.tensors[0]];},r=>{[r.steps[1],r.steps[2]]=[r.steps[2],r.steps[1]];},
      ];
      for(const edit of edits){const bad=clone(record);edit(bad);expect(transport(bad)).not.toBe(transport(record));await reject(state,bad);}
      await reject(state,{...record,extra:0});await reject(state,{outputs:record.outputs,status:record.status,steps:record.steps,tensors:record.tensors,texts:record.texts});
      if(!record.outputs.reuseAccepted){
        for(const key of ['retainedExact','appendNextProbability']){const bad=clone(record);bad.outputs[key]=0;await reject(state,bad);}
        const bad=clone(record);bad.tensors.push({...clone(record.tensors[0]),id:'probe_RotatedQHeads'});await reject(state,bad);
      }
    }
  },120_000);
  it('runs the exact file-relative complete-state CLI and rejects malformed JSON and witness packets',async ()=>{
    const folder=mkdtempSync(resolve(tmpdir(),'book-iv50-cli-'));
    try{
      writeFileSync(resolve(folder,'cache_reference.py'),'raise AssertionError("cwd shadow imported")\n');
      const a=JSON.parse(await python([canonicalPath],undefined,folder)),b=JSON.parse(await python([canonicalPath,transport(defaults)],undefined,folder)),c=await canonical(defaults);exact(a,b);exact(b,c);await verify(defaults,a);
      for(const raw of ['{}','{"B":1,"B":2}','NaN','Infinity','-Infinity']){
        const record=JSON.parse(await python([canonicalPath,'-'],raw,folder));expect(record.status).toBe('unavailable');expect(record.code).toBe('INVALID_INPUT');
      }
      for(const request of ['{}','true',transport({state:defaults,record:a,extra:0}),'{"state":{},"state":{},"record":{}}']){
        const run=await launch([authorityPath,'--verify','-'],request,folder);expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);expect(JSON.parse(run.stdout).status).toBe('verification-failed');
      }
      const state={...defaults,B:0},record=deriveIV50(state),report=JSON.parse(await python([authorityPath,'--verify',transport({state,record})],undefined,folder));expect(report.status).toBe('verified-expected-fault');
    }finally{rmSync(folder,{recursive:true,force:true});}
  },120_000);
});

const checkGraphSource=String.raw`
import contextlib, importlib.util, io, json, sys
from pathlib import Path
assert __debug__, 'Use Python -E without -O.'
root=Path(sys.argv[1]).resolve();checks=[]
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name in ('source_self_check','self_check','boundary_self_check'):
        checks.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sys.setprofile(profile)
c=load('_canonical_iv50','code/python/p12/iv50.py');d=load('_independent_iv50','oracle/p12/iv50_exact.py')
s=dict(c.DEFAULT_IV50);record=c.derive_iv50(s)
assert d.verify_record(s,record)['scope']=='complete-ordered-numeric-record'
for argv,payload in [([],''),([json.dumps(s)],''),(['-'],json.dumps(s))]:
    old_argv,old_stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*argv];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()) as out:c.run()
        assert json.loads(out.getvalue())['status']=='defined'
    finally:sys.argv,sys.stdin=old_argv,old_stdin
assert checks==[], 'Imports/default/full JSON/stdin/verify queries must invoke zero declared leaves.'
h=c._helper
closure=[(c,'p12/iv50.py'),(h,'p12/cache_reference.py'),(h._inference,'p11/inference_reference.py'),(h._choice,'p11/choice_reference.py'),(h._tiny,'p10/tiny_reference.py'),(h._iv39,'p09/iv39.py'),(h._bpe,'p09/bpe_reference.py'),(h._token,'p09/token_reference.py'),(h._component,'p07/component_reference.py'),(h._ffn,'p07/ffn_reference.py'),(h._head,'p06/head_reference.py')]
assert len({str(m.__file__) for m,p in closure})==11
for m,p in closure:assert Path(m.__file__).resolve()==root/'code/python'/p
c.source_self_check();h.source_self_check();h._inference.source_self_check();h._choice.source_self_check();h._tiny.source_self_check();h._iv39.source_self_check()
expected=[('p12/iv50.py','source_self_check'),('p12/cache_reference.py','source_self_check'),('p11/inference_reference.py','source_self_check'),('p11/choice_reference.py','source_self_check'),('p10/tiny_reference.py','source_self_check'),('p09/iv39.py','source_self_check'),('p09/bpe_reference.py','source_self_check')]
assert checks==[(str(root/'code/python'/p),f) for p,f in expected],checks
checks.clear();a=d._a
# Seven independent declaring files/eight functions: six explicit, two nested.
p09,_=a._old.tokenizer_record(a.defaults(49));utf8=p09.digits.__globals__['self_check']
assert checks==[]
d.source_self_check();a._rn.source_self_check();a._old.source_self_check();a._tiny.self_check();p09.self_check();utf8()
expected=[('p12/iv50_exact.py','source_self_check'),('p11/sampling_authority.py','source_self_check'),('p11/inference_authority.py','source_self_check'),('p10/tiny_authority.py','self_check'),('p09/iv39_integer.py','self_check'),('p09/bpe_authority.py','self_check'),('p09/bpe_authority.py','boundary_self_check'),('p09/utf8_authority.py','self_check')]
assert checks==[(str(root/'oracle'/p),f) for p,f in expected],checks
sys.setprofile(None)
# The explicit assertion leaf is outside ordinary JSON fault catches.
def broken():raise AssertionError('iv50 explicit leaf sentinel')
for module in (c,d):
    old=module.source_self_check;old_argv=sys.argv
    try:
        module.source_self_check=broken;sys.argv=[module.__file__,'--self-check']
        try:module.run() if module is c else module.cli()
        except AssertionError as error:assert str(error)=='iv50 explicit leaf sentinel'
        else:raise AssertionError('Explicit assertion was swallowed')
    finally:module.source_self_check=old;sys.argv=old_argv
print('IV50 complete closure and declaring-function source checks complete')
`;
it('IV50 exact check graph and closed queries — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',checkGraphSource,ROOT]);},600_000);

it('retains IV50 floating delta and actual neural WORD copies without reclassifying planner counts — SOURCE ONLY, UNRUN',async ()=>{
  for(const editKind of [0,1,2,3,4,5])for(const record of await actuals({...defaults,editKind,delta:-0})){
    expect(Object.is(record.steps[0].inputs.delta,-0)).toBe(true);expect(Object.is(record.outputs.delta,-0)).toBe(true);
    expect(Object.is(record.steps.find(s=>s.id==='probe_edit')!.inputs.delta,-0)).toBe(true);expect(transport(clone(record))).toBe(transport(record));
    const bad=clone(record);const row=values(record,'prefill_InputRows')[0];
    expect(Object.is(values(record,'prefill_X')[1],0)).toBe(true);expect(Object.is(values(record,'prefill_E')[2*row+1],0)).toBe(true);
    bad.tensors.find(t=>t.id==='prefill_X')!.values[1]=-0;expect(transport(bad)).not.toBe(transport(record));expect(()=>fullCopies(bad,'prefill',2,3)).toThrow();
    const read=record.steps.find(s=>s.id==='prefill_readout_0_0')!;expect(Object.is(read.outputs.product1,-0)).toBe(true);
    const alias=clone(record);alias.outputs.prefill_readout_0_0_product1=0;expect(transport(alias)).not.toBe(transport(record));expect(()=>fullCopies(alias,'prefill',2,3)).toThrow();
  }
  for(const delta of [NaN,Infinity,-Infinity])expect(deriveIV50({...defaults,delta})).toEqual({status:'unavailable',code:'NONFINITE',reason:'delta must be finite.'});
},120_000);

for(const chapter of [50] as const)it(`IV${chapter} empty/decoded duplicate numeric CLI boundaries — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults,key='delta',file=canonicalPath,oracle=authorityPath;
  const wire=transport(base),field=new RegExp(`"${key}":[^,}]+`),escaped=`\\u${key.charCodeAt(0).toString(16).padStart(4,'0')}${key.slice(1)}`;
  const raws=['',wire.slice(0,-1)+`,"${escaped}":0}`,wire.replace(field,`"${key}":{"${key}":0,"${escaped}":1}`)];
  for(const raw of raws)for(const stdin of [false,true]){
    const record=JSON.parse(await python([file,stdin?'-':raw],stdin?raw:undefined));
    expect(Object.keys(record)).toEqual(['status','code','reason']);expect(record.status).toBe('unavailable');expect(record.code).toBe('INVALID_INPUT');expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
    const payload=raw===''?'':`{"state":${raw},"record":{}}`,run=await launch([oracle,'--verify',stdin?'-':payload],stdin?payload:undefined);
    expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);
    const report=JSON.parse(run.stdout);
    expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);expect(report.status).toBe('verification-failed');expect(report.chapter).toBe(`IV-${chapter}`);expect(report.code).toBe('INVALID_INPUT');expect(typeof report.reason).toBe('string');expect(report.reason.trim().length).toBeGreaterThan(0);
  }
},120_000);

for(const chapter of [50] as const)it(`IV${chapter} raw integer-token -0 canonical WORDs — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults,key='delta',file=canonicalPath,oracle=authorityPath;
  const raw=transport(base).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`),state=JSON.parse(raw);
  expect(Object.is(state[key],-0)).toBe(true);
  const ts=deriveIV50(state);
  for(const stdin of [false,true]){
    const py=JSON.parse(await python([file,stdin?'-':raw],stdin?raw:undefined));
    for(const record of [ts,py]){
      await verify(state,record);
      expect(record.status).toBe('defined');if(record.status!=='defined')throw new Error('Expected a complete actual record.');

      expect(Object.is(record.steps[0].inputs[key],-0),key).toBe(true);
    }
  }
},120_000);

for(const chapter of [50] as const)it(`IV${chapter} actual independent pre-conversion raw -0 capture — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults,key='delta',file=canonicalPath,oracle=authorityPath;
  const raw=transport(base).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`),state=JSON.parse(raw);
  expect(Object.is(state[key],-0)).toBe(true);
  const capture=String.raw`
import math, runpy, sys
from pathlib import Path
path, key, *args = sys.argv[1:]
seen = []
def capture(frame, event, arg):
    if event == "call" and frame.f_code.co_name == "raw_state" and Path(frame.f_code.co_filename).resolve() == Path(path).with_name("iv50_exact.py").resolve():
        value = frame.f_locals["state"][key]
        assert type(value) is float and math.copysign(1.0, value) < 0, "raw -0 lost before independent expectation"
        seen.append(True)
sys.argv = [path, *args]
sys.setprofile(capture)
try:
    runpy.run_path(path, run_name="__main__")
except SystemExit as exit:
    if exit.code not in (None, 0):
        raise
finally:
    sys.setprofile(None)
assert seen, "actual query expectation was not captured"
`;
  const record=deriveIV50(state);await verify(state,record);
  const payload=`{"state":${raw},"record":${transport(record)}}`;
  // Complete records exceed Linux's per-argument limit; keep the real query on stdin.
  const report=JSON.parse(await python(['-c',capture,oracle,key,'--verify','-'],payload));
  expect(report.status).toBe('verified');expect(report.scope).toBe('complete-ordered-numeric-record');
},5_000);
