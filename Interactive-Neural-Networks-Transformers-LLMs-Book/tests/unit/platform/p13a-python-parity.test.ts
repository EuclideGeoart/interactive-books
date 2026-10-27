// SOURCE ONLY — no model, subprocess, numerical check or fixture generation has run.
import { describe,expect,it } from 'vitest';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import fixture from '../../../fixtures/p13/iv51.json';
import { DEFAULT_IV51,deriveIV51 } from '../../../src/parts/p13/model/iv51';
import type { DefinedTextResult,TextResult,TextState } from '../../../src/parts/p09/model/text';
import { ROOT,clone,defined,exact,launchAsync as launch,pythonAsync as python } from '../p13/a_support';
const defaults:TextState={...DEFAULT_IV51},canonicalPath=resolve(ROOT,'code/python/p13/iv51.py'),authorityPath=resolve(ROOT,'oracle/p13/iv51_exact.py');
const canonical=async (state:unknown):Promise<TextResult>=>JSON.parse(await python([canonicalPath,'-'],JSON.stringify(state)));
async function verify(state:unknown,record:TextResult):Promise<void>{
  const report=JSON.parse(await python([authorityPath,'--verify','-'],JSON.stringify({state,record})));
  expect(report.status).toBe(record.status==='defined'?'verified':'verified-expected-fault');
  expect(report.scope).toBe(record.status==='defined'?'complete-ordered-public-record':'complete-unavailable-record');
}
async function reject(state:unknown,record:unknown):Promise<void>{
  const r=await launch([authorityPath,'--verify','-'],JSON.stringify({state,record}));expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');
}
async function actuals(state:TextState):Promise<DefinedTextResult[]>{
  const records=[deriveIV51(state),await canonical(state)];for(const record of records)await verify(state,record); // Complete independent public witness for EACH producer first.
  exact(records[0],records[1]);return records.map(defined); // All arithmetic here is integer/bool; exact cross-language equality is appropriate.
}
describe('IV51 independent full records and strict transport — SOURCE ONLY, UNRUN',()=>{
  for(const sample of fixture.packingCases)it(`handwritten independent packing fixture ${sample.id}`,async ()=>{
    const state={...defaults,...sample.patch} as TextState;
    for(const record of await actuals(state)){
      const v=(id:string)=>record.tensors.find(t=>t.id===id)!.values;
      const projection:Record<string,unknown>={slotIDs:v('SlotIDs'),docIDs:v('SlotDocIDs'),docPositions:v('SlotDocPositions'),positionIDs:v('SlotPositionIDs'),targetRows:v('TargetRows'),effective:v('EffectiveMask').map(Number),allowedCells:record.outputs.allowedCells,validTargets:record.outputs.validTargets};
      for(const [key,value] of Object.entries(sample.expect))exact(projection[key],value);
    }
  });
  for(const [index,sample] of fixture.publicFaults.entries())it(`handwritten exact public fault ${index}`,async ()=>{
    const state:unknown={...defaults,...sample.patch},expected={status:'unavailable',code:sample.code,reason:sample.reason};
    for(const record of [deriveIV51(state as TextState),await canonical(state)]){await verify(state,record);exact(record,expected);}
  });
  for(const merges of [0,1,2])for(const blockSize of [3,6])for(const isolate of [0,1])it(`complete ab/ba, merges${merges}, block${blockSize}, isolation${isolate}`,async ()=>{await actuals({...defaults,merges,blockSize,isolate});});
  for(const [docA,docB] of [['a','b'],['aa','bb'],['ba','ab'],['b','a']])for(const isolate of [0,1])it(`complete documents ${docA}/${docB}, isolation${isolate}`,async ()=>{
    for(const blockSize of [3,6])await actuals({...defaults,docA,docB,merges:2,blockSize,isolate});
  });
  // Owner observed 14554ms for all 32 masks (96 child queries); allow 60s for this batch.
  it('binds every requested bit and the defined all-zero packing record',async ()=>{
    for(let bits=0;bits<32;bits++)await actuals({...defaults,merges:1,blockSize:3,...Object.fromEntries(Array.from({length:5},(_,i)=>['m'+i,(bits>>i)&1]))});
  },60_000);
  // Full batch measured 10.832s; retain all 99 child queries.
  it('binds complete expected faults, field precedence and surrogate/byte distinctions',async ()=>{
    const states:unknown[]=[null,[],{},true,{...defaults,extra:0},{...defaults,docA:1},{...defaults,docB:1,merges:'x'},{...defaults,docA:'\ud800',m4:'x'},
      ...['aaa','\ud800aa','\ud800','a\udc00','é\ud800','😀','€','é',' A',''].flatMap(text=>[{...defaults,docA:text},{...defaults,docB:text}]),
      {...defaults,docA:'',docB:'aaa'},{...defaults,merges:.5},{...defaults,blockSize:4},{...defaults,isolate:2},{...defaults,m4:2}];
    for(const state of states){const a=deriveIV51(state as TextState),b=await canonical(state);expect(a.status).toBe('unavailable');await verify(state,a);await verify(state,b);exact(a,b);}
  },30_000);
  // Full mutation batch measured 17.726s; retain all 133 child queries.
  it('rejects changed integers, gate types, excluded operands, public order, metadata and teaching prose',async ()=>{
    for(const state of [defaults,{...defaults,docA:'a',docB:'b',merges:2,blockSize:3}])for(const record of await actuals(state)){
      const edits:Array<(r:DefinedTextResult)=>void>=[
        r=>{r.outputs.allowedCells++;},r=>{r.outputs.validTargets++;},r=>{r.outputs.neuralCalls=1;},r=>{r.outputs.docA_setup_corpusUnits++;},
        r=>{r.steps.find(s=>s.id==='allowed_0')!.inputs.key0ID++;},r=>{r.steps.find(s=>s.id==='allowed_0')!.outputs.key0Allowed=0;},
        r=>{r.steps.find(s=>s.id==='alignment_2')!.inputs.targetID++;},r=>{r.steps.find(s=>s.id==='alignment_2')!.outputs.targetRow++;},
        r=>{r.tensors.find(t=>t.id==='Allowed')!.values[0]=false;},r=>{r.tensors.find(t=>t.id==='Allowed')!.values[0]=1;},
        r=>{r.tensors.find(t=>t.id==='SlotDocIDs')!.values[0]=1;},r=>{r.tensors.find(t=>t.id==='TargetRows')!.values[4]=0;},
        r=>{r.tensors.find(t=>t.id==='docA_SequenceIDs')!.values[0]=98;},r=>{r.tensors.find(t=>t.id==='RequestedMask')!.dtype='bool';},
        r=>{r.tensors.find(t=>t.id==='Allowed')!.precision=8;},r=>{r.tensors.find(t=>t.id==='Allowed')!.axes=['Chunk','Key','Query'];},
        r=>{r.tensors.find(t=>t.id==='Allowed')!.shape=[r.outputs.chunks,r.outputs.blockSize*r.outputs.blockSize];},
        r=>{r.tensors[0].provenance+=' stale';},r=>{r.steps[0].label+=' stale';},r=>{r.steps[0].equation+=' stale';},r=>{r.steps[0].explanation+=' stale';},
        r=>{r.texts.paddingPolicy='PAD is a scored class';},r=>{r.texts.docA_decoded='ba';},
        r=>{r.steps=r.steps.filter(s=>s.id!=='docB_roundtrip');},r=>{r.tensors=r.tensors.filter(t=>t.id!=='docB_CorpusDecodedBytes');},
        r=>{[r.steps[1],r.steps[2]]=[r.steps[2],r.steps[1]];},r=>{[r.tensors[0],r.tensors[1]]=[r.tensors[1],r.tensors[0]];},
        r=>{const s=r.steps[0];s.inputs=Object.fromEntries(Object.entries(s.inputs).reverse());},
        r=>{r.outputs=Object.fromEntries(Object.entries(r.outputs).reverse());},
      ];
      for(const edit of edits){const bad=clone(record);edit(bad);expect(JSON.stringify(bad)).not.toBe(JSON.stringify(record));await reject(state,bad);}
      await reject(state,{...record,extra:0});await reject(state,{outputs:record.outputs,status:record.status,steps:record.steps,tensors:record.tensors,texts:record.texts});
    }
    const badState={...defaults,docA:''},fault=deriveIV51(badState);await verify(badState,fault);if(fault.status==='unavailable'){await reject(badState,{...fault,reason:fault.reason+' stale'});await reject(badState,{...fault,code:'INVALID_INPUT'});}
  },60_000);
  it('loads the actual relative closure from another cwd and keeps strict replacement JSON',async ()=>{
    const folder=mkdtempSync(resolve(tmpdir(),'book-iv51-cli-'));
    try{
      for(const name of ['packing_reference.py','iv39.py','bpe_reference.py','token_reference.py'])writeFileSync(resolve(folder,name),'raise AssertionError("cwd shadow imported")\n');
      const a=JSON.parse(await python([canonicalPath],undefined,folder)),b=JSON.parse(await python([canonicalPath,JSON.stringify(defaults)],undefined,folder)),c=JSON.parse(await python([canonicalPath,'-'],JSON.stringify(defaults),folder));exact(a,b);exact(b,c);await verify(defaults,a);
      for(const raw of ['{}','true','{"docA":"a","docA":"b"}','NaN','Infinity','-Infinity']){const r=JSON.parse(await python([canonicalPath,'-'],raw,folder));expect(r.status).toBe('unavailable');expect(r.code).toBe('INVALID_INPUT');}
      // Exact Python integer domain checks precede conversion, including a JSON integer far beyond binary64.
      const huge=JSON.stringify(defaults).replace('"merges":0','"merges":'+'9'.repeat(400));const r=JSON.parse(await python([canonicalPath,'-'],huge,folder));expect(r).toEqual({status:'unavailable',code:'INVALID_INPUT',reason:'merges must be an integer from 0 to 2.'});
      for(const raw of ['{}','true','{"state":{},"state":{},"record":{}}',JSON.stringify({state:defaults,record:a,extra:0})]){const failed=await launch([authorityPath,'--verify','-'],raw,folder);expect(failed.status).not.toBe(0);expect(JSON.parse(failed.stdout).status).toBe('verification-failed');}
      const report=JSON.parse(await python([authorityPath,'--verify',JSON.stringify({state:defaults,record:a})],undefined,folder));expect(report.status).toBe('verified');
    }finally{rmSync(folder,{recursive:true,force:true});}
  });
});

const checkGraphSource=String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Use Python -E without -O.'
root=Path(sys.argv[1]).resolve();calls=[]
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name in ('source_self_check','self_check','boundary_self_check'):
        calls.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sys.setprofile(profile)
c=load('_canonical_iv51','code/python/p13/iv51.py');d=load('_independent_iv51','oracle/p13/iv51_exact.py')
s=dict(c.DEFAULT_IV51);record=c.derive_iv51(s)
assert d.verify_record(s,record)['scope']=='complete-ordered-public-record'
for argv,payload in [([],''),([json.dumps(s)],''),(['-'],json.dumps(s))]:
    old_argv,old_stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*argv];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()) as out:c._packing.run(c.derive_iv51,c.DEFAULT_IV51,c.source_self_check)
        assert json.loads(out.getvalue())['status']=='defined'
    finally:sys.argv,sys.stdin=old_argv,old_stdin
assert calls==[], 'Imports/default/JSON/stdin/verify queries must call zero declared leaves.'
h=c._packing
closure=[(c,'p13/iv51.py'),(h,'p13/packing_reference.py'),(h._iv39,'p09/iv39.py'),(h._iv39._bpe,'p09/bpe_reference.py'),(h._token,'p09/token_reference.py')]
assert len({str(m.__file__) for m,p in closure})==5
for m,p in closure:assert Path(m.__file__).resolve()==root/'code/python'/p
c.source_self_check();h.source_self_check();h._iv39.source_self_check()
expected=[('p13/iv51.py','source_self_check'),('p13/packing_reference.py','source_self_check'),('p09/iv39.py','source_self_check'),('p09/bpe_reference.py','source_self_check')]
assert calls==[(str(root/'code/python'/p),f) for p,f in expected],calls
calls.clear();p=d._p;a=p._a;rn=a._rn;old=rn._old;tiny=old._tiny
# The old file-relative loader restores its temporary bare module registrations.
sentinel_names=('utf8_authority','bpe_authority','_p11_independent_iv39');sentinels={name:object() for name in sentinel_names}
missing=object();before={name:sys.modules.get(name,missing) for name in sentinel_names}
try:
    sys.modules.update(sentinels);p09,_=old.tokenizer_record(dict(text='ab',merges=0))
    for name in sentinel_names:assert sys.modules[name] is sentinels[name]
finally:
    for name in sentinel_names:
        if before[name] is missing:sys.modules.pop(name,None)
        else:sys.modules[name]=before[name]
bpe=p09.math_self_check.__globals__;utf8=p09.digits.__globals__
assert calls==[]
independent_paths=[d.__file__,p.__file__,a.__file__,rn.__file__,old.__file__,tiny.__file__,p09.__file__,bpe['__file__'],utf8['__file__']]
expected_paths=['p13/iv51_exact.py','p13/packing_authority.py','p12/cache_authority.py','p11/sampling_authority.py','p11/inference_authority.py','p10/tiny_authority.py','p09/iv39_integer.py','p09/bpe_authority.py','p09/utf8_authority.py']
assert [Path(path).resolve() for path in independent_paths]==[root/'oracle'/path for path in expected_paths]
assert len(set(independent_paths))==9
# Six explicit leaves reach nine functions in eight declaring files; three are nested.
d.source_self_check();rn.source_self_check();old.source_self_check();tiny.self_check();p09.self_check();utf8['self_check']()
expected=[('p13/iv51_exact.py','source_self_check'),('p13/packing_authority.py','source_self_check'),('p11/sampling_authority.py','source_self_check'),('p11/inference_authority.py','source_self_check'),('p10/tiny_authority.py','self_check'),('p09/iv39_integer.py','self_check'),('p09/bpe_authority.py','self_check'),('p09/bpe_authority.py','boundary_self_check'),('p09/utf8_authority.py','self_check')]
assert calls==[(str(root/'oracle'/p),f) for p,f in expected],calls
sys.setprofile(None)
# A failing explicit check must not become an unavailable query or a success report.
def broken():raise AssertionError('iv51 explicit leaf sentinel')
for module in (c,d):
    previous=module.source_self_check;old_argv=sys.argv
    try:
        module.source_self_check=broken;sys.argv=[module.__file__,'--self-check']
        try:
            if module is c:c._packing.run(c.derive_iv51,c.DEFAULT_IV51,c.source_self_check)
            else:d.cli()
        except AssertionError as error:assert str(error)=='iv51 explicit leaf sentinel'
        else:raise AssertionError('Explicit assertion was swallowed')
    finally:module.source_self_check=previous;sys.argv=old_argv
print('IV51 closed query and exact declaring-function checks complete')
`;
it('IV51 actual closures and declared check graph — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',checkGraphSource,ROOT]);});
