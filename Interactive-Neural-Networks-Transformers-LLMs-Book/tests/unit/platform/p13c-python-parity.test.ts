// SOURCE ONLY — all imports, subprocesses, witnesses and assertions remain UNRUN.
import { describe,expect,it } from 'vitest';
import { resolve } from 'node:path';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DEFAULT_IV53,deriveIV53 } from '../../../src/parts/p13/model/iv53';
import type { DefinedTextResult,TextResult,TextState } from '../../../src/parts/p09/model/text';
import { ROOT,defined,launchAsync as launch,pythonAsync as python } from '../p13/a_support';
import { clone,transport } from '../p13/float_support';
const defaults:TextState={...DEFAULT_IV53},canonicalPath=resolve(ROOT,'code/python/p13/iv53.py'),authorityPath=resolve(ROOT,'oracle/p13/iv53_exact.py');

async function verify(state:unknown,record:TextResult){
  const report=JSON.parse(await python([authorityPath,'--verify','-'],transport({state,record})));
  expect(report.status).toBe(record.status==='defined'?'verified':'verified-expected-fault');
  expect(report.scope).toBe(record.status==='defined'?'complete-ordered-public-record':'complete-unavailable-record');
  return report;
}
async function reject(state:unknown,record:unknown){
  const result=await launch([authorityPath,'--verify','-'],transport({state,record}));expect(result.error).toBeUndefined();expect(result.status).not.toBe(0);expect(JSON.parse(result.stdout).status).toBe('verification-failed');
}
async function actuals(state:TextState):Promise<DefinedTextResult[]>{
  const records=[deriveIV53(state),JSON.parse(await python([canonicalPath,'-'],transport(state))) as TextResult];
  for(const record of records)await verify(state,record);
  const [a,b]=records.map(defined);
  expect(Object.keys(a)).toEqual(Object.keys(b));expect(Object.keys(a.outputs)).toEqual(Object.keys(b.outputs));expect(Object.keys(a.texts)).toEqual(Object.keys(b.texts));
  expect(a.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)])).toEqual(b.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)]));
  expect(a.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision,t.provenance])).toEqual(b.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.precision,t.provenance]));
  // Float bit halves and checkpoint text are floating evidence too. Their exact
  // same-producer copies are independently bound; libm parity is not assumed.
  return [a,b];
}
describe('IV53 actual complete producers and independent witnesses — SOURCE ONLY, UNRUN',()=>{
  it('preserves signed-zero witness transport without losing integer-value semantics',()=>{
    const raw=transport({float:[0,-0,1],text:'a\\b',flag:true,absent:null});
    expect(raw).toContain('-0.0');const decoded=JSON.parse(raw);expect(Object.is(decoded.float[1],-0)).toBe(true);expect(Object.is(decoded.float[0],0)).toBe(true);expect(decoded.text).toBe('a\\b');
    expect(transport(clone([0,-0]))).toBe('[0,-0.0]');
    expect(()=>transport(NaN)).toThrow(TypeError);expect(()=>transport(undefined)).toThrow(TypeError);
  });
  // Owner observed 28743ms for seed0/split1/mode0; identical 1 canonical + 2 verify fanout gets 120s.
  for(const seed of [0,3,2147483648,4294967295])for(const split of [1,2])for(const mode of [0,1,2,3])it(`whole state seed${seed}/split${split}/mode${mode}`,async ()=>{await actuals({...defaults,seed,split,mode});},120_000);
  // Owner observed 28743ms for seed0/split1/mode0; identical 1 canonical + 2 verify fanout gets 120s.
  for(const patch of ([{eta:0},{eta:-0},{eta:1},{optimizer:0},{optimizer:0,eta:0,mode:1},{optimizer:0,mode:3,split:2}] as TextState[]))it(`whole optimizer/config case ${transport(patch)}`,async ()=>{await actuals({...defaults,...patch});},120_000);
  it('binds exact complete faults and raw field precedence in both producers',async ()=>{
    for(const state of [null,[],{},true,{...defaults,extra:0},{...defaults,seed:-1},{...defaults,seed:4294967296},{...defaults,split:3},{...defaults,mode:4},{...defaults,eta:2},{...defaults,optimizer:'Adam'}]){
      const a=deriveIV53(state as TextState),b=JSON.parse(await python([canonicalPath,'-'],transport(state)));
      expect(a.status).toBe('unavailable');await verify(state,a);await verify(state,b);expect(a).toEqual(b);
    }
  });
  it('rejects changed summaries, old and new metadata, missing evidence and public order',async ()=>{
    for(const record of await actuals(defaults)){
      const edits:Array<(r:DefinedTextResult)=>void>=[
        r=>{const k=Object.keys(r.outputs)[0];r.outputs[k]+=1;},r=>{r.steps[0].label+=' changed';},r=>{r.steps[0].equation+=' changed';},r=>{r.steps[0].explanation+=' changed';},
        r=>{const s=r.steps.find(s=>s.id.startsWith('forwardA_'))!;s.explanation+=' changed';},
        r=>{r.tensors[0].provenance+=' changed';},r=>{r.tensors[0].precision+=1;},r=>{r.tensors[0].values[0]=Number(r.tensors[0].values[0])+1;},
        r=>{r.steps.pop();},r=>{r.tensors.pop();},r=>{r.steps.reverse();},r=>{r.tensors.reverse();},
        r=>{r.outputs=Object.fromEntries(Object.entries(r.outputs).reverse());},r=>{r.texts=Object.fromEntries(Object.entries(r.texts).reverse());},
      ];
      for(const edit of edits){const bad=clone(record);expect(transport(bad)).toBe(transport(record));edit(bad);expect(transport(bad)).not.toBe(transport(record));await reject(defaults,bad);}
      const negativeInitializer=clone(record),initializer=negativeInitializer.steps.find(s=>s.id.endsWith('_loss'))!;
      expect(Object.is(initializer.inputs.previousSum,0)).toBe(true);initializer.inputs.previousSum=-0;
      expect(transport(negativeInitializer)).not.toBe(transport(record));await reject(defaults,negativeInitializer);
      await reject(defaults,{...record,extra:0});await reject(defaults,{outputs:record.outputs,status:record.status,steps:record.steps,tensors:record.tensors,texts:record.texts});
    }
  },900_000);
});


it('IV53 actual relative closure and strict full-replacement CLI — SOURCE ONLY, UNRUN',async ()=>{
  const folder=mkdtempSync(resolve(tmpdir(),'book-iv53-cli-'));
  try{
    for(const name of ['checkpoint_reference.py','training_reference.py','packing_reference.py','tiny_reference.py','component_reference.py','ffn_reference.py','head_reference.py','choice_reference.py','iv39.py','bpe_reference.py','token_reference.py'])writeFileSync(resolve(folder,name),'raise AssertionError("cwd shadow imported")\n');
    const a=JSON.parse(await python([canonicalPath],undefined,folder)),b=JSON.parse(await python([canonicalPath,transport(defaults)],undefined,folder)),c=JSON.parse(await python([canonicalPath,'-'],transport(defaults),folder));
    expect(transport(a)).toBe(transport(b));expect(transport(b)).toBe(transport(c));await verify(defaults,a);
    const partial=JSON.parse(await python([canonicalPath,'{}'],undefined,folder));expect(partial.status).toBe('unavailable');expect(partial.code).toBe('INVALID_INPUT');
    for(const raw of ['NaN','Infinity','-Infinity','{','{"seed":0,"seed":3}','{"extra":{"a":1,"a":2}}','9'.repeat(5000)]){const r=JSON.parse(await python([canonicalPath,'-'],raw,folder));expect(r.status).toBe('unavailable');expect(r.code).toBe('INVALID_INPUT');}
    const huge=transport(defaults).replace('"seed":0','"seed":'+'9'.repeat(400));expect(JSON.parse(await python([canonicalPath,'-'],huge,folder))).toEqual({status:'unavailable',code:'INVALID_INPUT',reason:'seed must be a uint32 integer.'});
    for(const raw of ['{}','true','{"state":{},"state":{},"record":{}}','{"state":NaN,"record":{}}','{"state":1e999,"record":{}}','9'.repeat(5000),transport({state:defaults,record:a,extra:0})]){const r=await launch([authorityPath,'--verify','-'],raw,folder);expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
  }finally{rmSync(folder,{recursive:true,force:true});}
},180_000);

const failureBoundaries=String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve()
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
c=load('_canonical_iv53','code/python/p13/iv53.py');d=load('_independent_iv53','oracle/p13/iv53_exact.py')
s=dict(c.DEFAULT_IV53)
original=c._checkpoint._training._tiny.forward_tiny
def unexpected_forward(*args,**kwargs):raise ValueError('unknown IV53 semantic sentinel')
try:
    c._checkpoint._training._tiny.forward_tiny=unexpected_forward
    assert c.derive_iv53(dict(s,seed=-1))['code']=='INVALID_INPUT'
    try:c.derive_iv53(s)
    except ValueError as error:assert str(error)=='unknown IV53 semantic sentinel'
    else:raise AssertionError('Unknown forward failure became a query fault')
finally:c._checkpoint._training._tiny.forward_tiny=original
for module in (c,d):
    previous=module.source_self_check;argv=sys.argv
    def sentinel():raise AssertionError('IV53 explicit check sentinel')
    try:
        module.source_self_check=sentinel;sys.argv=[module.__file__,'--self-check']
        try:
            if module is c:c.run()
            else:d.cli()
        except AssertionError as error:assert str(error)=='IV53 explicit check sentinel'
        else:raise AssertionError('Explicit check failure was swallowed')
    finally:module.source_self_check=previous;sys.argv=argv
print('IV53 unknown semantic and explicit check failures escape expected-query catches')
`;
it('IV53 unknown failures and explicit assertion boundaries — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',failureBoundaries,ROOT]);});

const closuresAndChecks=String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Use Python -E without -O.'
root=Path(sys.argv[1]).resolve();calls=[]
checks={'source_self_check','self_check','boundary_self_check','check_analytic_anchors','check_cli_contract','check_record_mutations'}
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name in checks:
        calls.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sys.setprofile(profile)
c=load('_canonical_iv53','code/python/p13/iv53.py');d=load('_independent_iv53','oracle/p13/iv53_exact.py')
s=dict(c.DEFAULT_IV53);record=c.derive_iv53(s)
assert d.verify_record(s,record)['scope']=='complete-ordered-public-record'
for argv,payload in [([],''),([json.dumps(s)],''),(['-'],json.dumps(s))]:
    old_argv,old_stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*argv];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()) as out:c.run()
        assert json.loads(out.getvalue())['status']=='defined'
    finally:sys.argv,sys.stdin=old_argv,old_stdin
with contextlib.redirect_stdout(io.StringIO()):assert d.cli(['--verify',json.dumps(dict(state=s,record=record))])==0
assert calls==[], 'Imports/canonical default/JSON/stdin/authority verify must call zero declared checks.'
h=c._checkpoint;t=h._training;packing=t._packing;tiny=t._tiny
closure=[(c,'p13/iv53.py'),(h,'p13/checkpoint_reference.py'),(t,'p13/training_reference.py'),(packing,'p13/packing_reference.py'),(packing._iv39,'p09/iv39.py'),(packing._iv39._bpe,'p09/bpe_reference.py'),(packing._token,'p09/token_reference.py'),(tiny,'p10/tiny_reference.py'),(tiny._component,'p07/component_reference.py'),(tiny._ffn,'p07/ffn_reference.py'),(tiny._head,'p06/head_reference.py'),(t._choice,'p11/choice_reference.py')]
assert len({str(Path(m.__file__).resolve()) for m,p in closure})==12
for m,p in closure:assert Path(m.__file__).resolve()==root/'code/python'/p
# Seven explicit calls, plus the inherited iv39->bpe call: eight declarations.
c.source_self_check();h.source_self_check();t.source_self_check();packing.source_self_check();packing._iv39.source_self_check();tiny.source_self_check();t._choice.source_self_check()
expected=[('p13/iv53.py','source_self_check'),('p13/checkpoint_reference.py','source_self_check'),('p13/training_reference.py','source_self_check'),('p13/packing_reference.py','source_self_check'),('p09/iv39.py','source_self_check'),('p09/bpe_reference.py','source_self_check'),('p10/tiny_reference.py','source_self_check'),('p11/choice_reference.py','source_self_check')]
assert calls==[(str(root/'code/python'/p),f) for p,f in expected],calls
calls.clear();independent=d._c;p=independent._p;a=p._a;rn=a._rn;old=rn._old;tiny=old._tiny
names=('utf8_authority','bpe_authority','_p11_independent_iv39');sentinels={name:object() for name in names};missing=object();before={name:sys.modules.get(name,missing) for name in names}
try:
    sys.modules.update(sentinels);p09,_=old.tokenizer_record(dict(text='a',merges=0))
    for name in names:assert sys.modules[name] is sentinels[name]
finally:
    for name in names:
        if before[name] is missing:sys.modules.pop(name,None)
        else:sys.modules[name]=before[name]
bpe=p09.math_self_check.__globals__;utf8=p09.digits.__globals__
paths=[d.__file__,independent.__file__,p.__file__,a.__file__,rn.__file__,old.__file__,tiny.__file__,p09.__file__,bpe['__file__'],utf8['__file__']]
expected_paths=['p13/iv53_exact.py','p13/checkpoint_authority.py','p13/training_authority.py','p12/cache_authority.py','p11/sampling_authority.py','p11/inference_authority.py','p10/tiny_authority.py','p09/iv39_integer.py','p09/bpe_authority.py','p09/utf8_authority.py']
assert [Path(path).resolve() for path in paths]==[root/'oracle'/p for p in expected_paths]
assert len(set(paths))==10 and calls==[]
# Eight explicit calls plus four nested calls cover all twelve parameterless
# declarations; the three loaded record-mutation hooks are a separate category.
d.source_self_check();p.source_self_check();p.check_analytic_anchors();rn.source_self_check();old.source_self_check();tiny.self_check();p09.self_check();utf8['self_check']()
expected=[('p13/iv53_exact.py','source_self_check'),('p13/checkpoint_authority.py','source_self_check'),('p13/iv53_exact.py','check_cli_contract'),('p13/training_authority.py','source_self_check'),('p13/training_authority.py','check_analytic_anchors'),('p11/sampling_authority.py','source_self_check'),('p11/inference_authority.py','source_self_check'),('p10/tiny_authority.py','self_check'),('p09/iv39_integer.py','self_check'),('p09/bpe_authority.py','self_check'),('p09/bpe_authority.py','boundary_self_check'),('p09/utf8_authority.py','self_check')]
assert calls==[(str(root/'oracle'/p),f) for p,f in expected],calls
sys.setprofile(None)
print('IV53 actual12/10file closures, zero implicit checks and explicit declaring-function inventories complete')
`;
it('IV53 actual closures and declared-check graph — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',closuresAndChecks,ROOT]);},900_000);

const parameterizedMutations=String.raw`
import importlib.util,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve();spec=importlib.util.spec_from_file_location('_iv53_mutation_authority',root/'oracle/p13/iv53_exact.py')
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
request=d.strict_json(sys.stdin.read())
assert d.verify_record(request['state'],request['record'])['scope']=='complete-ordered-public-record'
d.check_record_mutations(request['state'],request['record'])
print('IV53 supplied actual full record and exhaustive source mutation hook complete')
`;
it('IV53 explicit full-record mutation hook for each actual producer — SOURCE ONLY, UNRUN',async ()=>{
  const actualsStarted=performance.now();
  const records=await actuals(defaults);
  console.info(`IV53 actuals completed in ${(performance.now()-actualsStarted)/1000}s`);
  let producer=0;
  for(const record of records){
    const hookStarted=performance.now();
    await python(['-c',parameterizedMutations,ROOT],transport({state:defaults,record}));
    console.info(`IV53 producer ${++producer} full mutation hook completed in ${(performance.now()-hookStarted)/1000}s`);
  }
},36_000_000);
