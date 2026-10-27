// SOURCE ONLY — imports, subprocesses, profiles, assertions and checks are UNRUN.
import { beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import fixture48 from '../../../fixtures/p12/iv48.json';
import fixture49 from '../../../fixtures/p12/iv49.json';
import { DEFAULT_IV48, deriveIV48 } from '../../../src/parts/p12/model/iv48';
import { DEFAULT_IV49, deriveIV49 } from '../../../src/parts/p12/model/iv49';
import { canonical, clone, copies, defined, exact, families, python, rejectWitness, ROOT, tsFull, unavailable, values, verify, type Defined } from '../p12/a_support';
import { transport } from '../p13/float_support';
import { launchAsync } from '../p13/a_support';
async function rejectActualAsync(chapter:48|49,state:unknown,record:unknown):Promise<void> {
  const run=await launchAsync([resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`),'--verify','-'],transport({state,record}),ROOT,undefined,64*1024*1024);
  expect(run.error).toBeUndefined();expect(run.stdinError).toBeUndefined();expect(typeof run.status).toBe('number');
  expect(run.status).not.toBe(0);expect(JSON.parse(run.stdout).status).toBe('verification-failed');
}
async function pythonAsync(args:string[],input?:string,cwd=ROOT):Promise<string> {
  const run=await launchAsync(args,input,cwd,undefined,64*1024*1024);
  expect(run.error).toBeUndefined();expect(run.stdinError).toBeUndefined();expect(run.status,run.stderr).toBe(0);
  return run.stdout.trim();
}
async function verifyAsync(chapter:48|49,state:unknown,record:Parameters<typeof verify>[2]):Promise<void> {
  const report=JSON.parse(await pythonAsync([resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`),'--verify','-'],transport({state,record})));
  expect(report.status).toBe(record.status==='defined'?'verified':'verified-expected-fault');
  expect(report.scope).toBe(record.status==='defined'?'complete-ordered-numeric-record':'complete-unavailable-record');
}
const defaults={48:DEFAULT_IV48,49:DEFAULT_IV49};
const derive={48:deriveIV48,49:deriveIV49};
function actuals(chapter:48|49,state:any):Defined[] {
  const ts=defined(derive[chapter](state)),py=defined(canonical(chapter,state));
  // BOTH COMPLETE actual public records must be independently witnessed FIRST.
  // Never project away labels/texts/metadata, replay TS floats on Python data,
  // or replace the authority's conditional four-ulp/zero/subnormal premises.
  verify(chapter,state,ts);verify(chapter,state,py);
  for(const r of [ts,py]){
    copies(chapter,r);
    for(const key of Object.keys(state).filter(k=>/^[eub]\d+$/.test(k)))expect(Object.is(r.steps[0].inputs[key],state[key]),key).toBe(true);
    for(const t of r.tensors){
      const keys=t.id.endsWith('_E')?Array.from({length:5},(_,i)=>[0,1].map(d=>`e${i}${d}`)).flat():t.id.endsWith('_U')?[0,1].flatMap(d=>Array.from({length:5},(_,i)=>`u${d}${i}`)):t.id.endsWith('_Bias')?Array.from({length:5},(_,i)=>`b${i}`):null;
      if(keys)expect(t.values).toEqual(keys.map(k=>state[k]));
    }
  }
  if(chapter===48)tsFull(ts,state,values(ts,'ObservedIDs'),'reference');
  else {tsFull(ts,state,values(ts,'PromptIDs'),'prefill');if(!ts.outputs.stoppedEOS)tsFull(ts,state,values(ts,'ResultIDs'),'uncached');}
  return [ts,py];
}
const canonicalHarness=String.raw`
import contextlib, importlib.util, io, json, sys
from pathlib import Path
from types import ModuleType
assert __debug__, 'Use -E without -O.'
root=Path(sys.argv[1]).resolve()
def load(name,relative):
    spec=importlib.util.spec_from_file_location(name,root/relative)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
checks=[]
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name=='source_self_check':
        checks.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sentinel=ModuleType('unrelated_component');sys.modules['component_reference']=sentinel
sys.setprofile(profile)
a=load('_p12_iv48','code/python/p12/iv48.py');b=load('_p12_iv49','code/python/p12/iv49.py');h=a._helper
assert sys.modules['component_reference'] is sentinel
assert h._tiny._ffn.NumericalFault is h._tiny._component.NumericalFault
assert h._tiny._ffn.finite is h._tiny._component.finite
closure=[(a,'p12/iv48.py'),(b,'p12/iv49.py'),(h,'p12/cache_reference.py'),(h._inference,'p11/inference_reference.py'),(h._choice,'p11/choice_reference.py'),(h._tiny,'p10/tiny_reference.py'),(h._iv39,'p09/iv39.py'),(h._bpe,'p09/bpe_reference.py'),(h._token,'p09/token_reference.py'),(h._component,'p07/component_reference.py'),(h._ffn,'p07/ffn_reference.py'),(h._head,'p06/head_reference.py')]
assert len({path for _,path in closure})==12
for m,path in closure: assert Path(m.__file__).resolve()==root/'code/python'/path
for m in (a,b):
    helper=m._helper
    per_chapter={Path(module.__file__).resolve() for module in (m,helper,helper._inference,helper._choice,helper._tiny,helper._iv39,helper._bpe,helper._token,helper._component,helper._ffn,helper._head)}
    assert len(per_chapter)==11
    base=dict(m.DEFAULT_IV48 if m is a else m.DEFAULT_IV49);derive=m.derive_iv48 if m is a else m.derive_iv49
    assert derive(base)['status']=='defined'
    for args,payload in [([],''),([json.dumps(base)],''),(['-'],json.dumps(base))]:
        argv,stdin=sys.argv,sys.stdin
        try:
            sys.argv=[m.__file__,*args];sys.stdin=io.StringIO(payload)
            with contextlib.redirect_stdout(io.StringIO()) as out: helper.run(derive,base,m.source_self_check)
            assert json.loads(out.getvalue())['status']=='defined'
        finally: sys.argv,sys.stdin=argv,stdin
assert checks==[], 'Imports/default/full JSON/stdin/helper queries must run no checks.'
# EIGHT declaring files, SEVEN explicit calls; only IV39 nests BPE.
h._iv39.source_self_check();h._tiny.source_self_check();h._inference.source_self_check();h._choice.source_self_check()
h.source_self_check();a.source_self_check();b.source_self_check()
sys.setprofile(None)
expected=['p09/iv39.py','p09/bpe_reference.py','p10/tiny_reference.py','p11/inference_reference.py','p11/choice_reference.py','p12/cache_reference.py','p12/iv48.py','p12/iv49.py']
assert checks==[(str(root/'code/python'/p),'source_self_check') for p in expected],checks
class HostileDict(dict):
    def __getitem__(self,key): raise AssertionError('Custom mapping read')
    def __iter__(self): raise AssertionError('Custom mapping iteration')
class HostileList(list):
    def __getitem__(self,key): raise AssertionError('Custom indexing read')
    def __iter__(self): raise AssertionError('Custom list iteration')
class HostileTuple(tuple):
    def __getitem__(self,key): raise AssertionError('Custom tuple read')
class Coercion:
    def __float__(self): raise AssertionError('Scalar coercion')
    def __str__(self): raise AssertionError('String coercion')
def fault(call,code,reason=''):
    try: call()
    except h._DEPENDENCY_FAULTS as error: assert error.code==code and reason in str(error),(error.code,str(error),code,reason)
    else: raise AssertionError('Invalid helper accepted')
p=dict(h.NUMERIC_DEFAULTS);cache=h.prefill_cache(p,[97,98],h._tiny.tiny_trace())['cache']
def reject(target,expected,old,new,code,reason='',prefix='cache'):
    tr=h._tiny.tiny_trace();fault(lambda:h.append_cached(target,expected,old,new,tr,prefix),code,reason);assert tr.steps==[]
for prefix in ['',None,True,0,Coercion()]: reject(None,None,None,None,'INVALID_INPUT','prefix',prefix)
for field in ('ids','positions','keys','values'):
    for bad in [HostileList([97]),HostileTuple((97,)),h.np.array([97]),{0:97},None]: reject(p,[97,98],dict(cache,**{field:bad}),97,'INVALID_INPUT')
    reject(p,[97,98],dict(cache,**{field:[0]*7}),97,'UNSUPPORTED_SIZE')
for bad in [HostileDict(cache),None,[],dict(cache,extra=0)]: reject(p,[97,98],bad,97,'INVALID_INPUT')
for bad in [True,'97',None,float('nan'),float('inf'),10**1000,Coercion()]:
    reject(p,[97,98],dict(cache,ids=[bad,98]),97,'INVALID_INPUT')
    reject(p,[97,98],dict(cache,positions=[bad,1]),97,'INVALID_INPUT','CACHE_POSITION_MISMATCH')
    reject(p,[97,98],cache,bad,'NONFINITE')
for bad in [HostileList([97,98]),HostileTuple((97,98)),h.np.array([97,98])]: reject(p,bad,cache,97,'INVALID_INPUT')
reject(p,[97,98],dict(cache,ids=[10**1000,98],keys=[]),97,'SHAPE_MISMATCH')
reject(p,[97,98],dict(cache,ids=[10**1000,98],values=HostileList([0]*4)),97,'INVALID_INPUT')
reject(dict(p,u00=.5),[98,97],dict(cache,positions=[1,2]),97,'INVALID_INPUT','CACHE_POSITION_MISMATCH')
reject(dict(p,u00=.5),[98,97],cache,97,'UNAVAILABLE','CACHE_MODEL_MISMATCH')
reject(p,[98,97],cache,97,'UNAVAILABLE','CACHE_PREFIX_MISMATCH')
reject(dict(p,u00=.5),[256],cache,97,'INVALID_INPUT')
for key in p:
    target=dict(p,**{key:1 if key=='merges' else p[key]+.25})
    reject(target,[97,98],cache,97,'UNAVAILABLE','CACHE_MODEL_MISMATCH')
assert h.append_cached(dict(p,b0=-0.),[97,98],cache,97,h._tiny.tiny_trace())['cache']['ids']==[97,98,97]
full=h.prefill_cache(p,[97,98,97],h._tiny.tiny_trace())['cache']
reject(p,[97,98,97],full,97,'UNSUPPORTED_SIZE')
reject(dict(p,u00=.5),[98,97,97],full,97,'UNAVAILABLE','CACHE_MODEL_MISMATCH')
reject(p,[98,97,97],full,97,'UNAVAILABLE','CACHE_PREFIX_MISMATCH')
fault(lambda:h.prefill_cache(p,[],h._tiny.tiny_trace()),'UNAVAILABLE')
for m in (a,b):
    base=dict(m.DEFAULT_IV48 if m is a else m.DEFAULT_IV49);derive=m.derive_iv48 if m is a else m.derive_iv49
    assert derive(HostileDict(base))['code']=='INVALID_INPUT'
    for key in base:
        missing=dict(base);del missing[key];assert derive(missing)['code']=='INVALID_INPUT'
        for bad in [None,True,[],{},'1',float('nan'),float('inf'),10**1000,Coercion()]:
            result=derive(dict(base,**{key:bad}));code=('UNAVAILABLE' if bad=='1' else 'INVALID_INPUT') if key=='text' else 'NONFINITE'
            assert list(result)==['status','code','reason'] and result['code']==code,(key,result)
    assert derive(dict(reversed(list(base.items()))))==derive(base)
    before=json.dumps(base);saved=derive(base);saved['outputs'].clear();saved['steps'][0]['inputs'].clear();saved['tensors'][0]['values'].clear()
    assert derive(base)['outputs'] and json.dumps(base)==before
# Capture the ACTUAL float64 ndarray storage before public serialization.
seen=[];original=h._tiny._float_tensor
def capture(identifier,shape,axes,array,provenance):
    assert type(array) is h.np.ndarray and array.dtype==h.np.dtype(h.np.float64)
    assert array.shape==tuple(shape);seen.append(array);return original(identifier,shape,axes,array,provenance)
h._tiny._float_tensor=capture
try: saved=a.derive_iv48(dict(a.DEFAULT_IV48))
finally: h._tiny._float_tensor=original
assert seen and saved['status']=='defined';before=json.dumps(saved)
for array in seen: array[:]=0
assert json.dumps(saved)==before
for previous in ['absent',None,sentinel]:
    sys.modules.pop('component_reference',None)
    if previous!='absent':sys.modules['component_reference']=previous
    again=load('_p12_rebinding','code/python/p12/iv49.py')
    assert ('component_reference' not in sys.modules) if previous=='absent' else sys.modules['component_reference'] is previous
    assert again._helper._ffn.NumericalFault is again._helper._component.NumericalFault
# A broken explicit check must escape, never become an unavailable JSON result.
def broken(): raise AssertionError('leaf sentinel')
argv=sys.argv
try:
    sys.argv=[a.__file__,'--self-check']
    try: h.run(a.derive_iv48,dict(a.DEFAULT_IV48),broken)
    except AssertionError as error: assert str(error)=='leaf sentinel'
    else: raise AssertionError('Canonical check swallowed assertion')
finally:sys.argv=argv
print('p12 canonical 12-file closure/eight-check/seven-explicit guards and storage source checks complete')
`;

describe('Part XII V5 complete actual records and adversaries — SOURCE ONLY, UNRUN',()=>{
  for(const chapter of [48,49] as const){
    const fixture=chapter===48?fixture48:fixture49;
    for(const sample of fixture.cases)it(`IV${chapter} both complete actual records ${sample.id}`,()=>{actuals(chapter,{...defaults[chapter],...sample.patch});});
    for(const sample of fixture.badPatches)it(`IV${chapter} independently witnessed expected fault ${sample.id}`,()=>{
      const state={...defaults[chapter],...sample.patch} as any;
      for(const r of [derive[chapter](state),canonical(chapter,state)]){unavailable(r,sample.code);verify(chapter,state,r);}
    });
    it(`IV${chapter} rejects produced-record mutations in all six comparison families`,async()=>{
      const state=defaults[chapter];
      for(const r of actuals(chapter,state))for(const family of families){
        for(const suffix of ['Cached','Full','Delta','Abs','RunningMax']){const bad=clone(r);bad.tensors.find(t=>t.id===`Compare${family}${suffix}`)!.values[0]=.125;await rejectActualAsync(chapter,state,bad);}
        for(const key of ['cached0','full0','delta0','absolute0','runningMax0','maximum']){
          const bad=clone(r),s=bad.steps.find(s=>s.id==='compare_'+family)!,side=key==='cached0'||key==='full0'?'inputs':'outputs';s[side][key]=.125;
          if(side==='outputs')bad.outputs[s.id+'_'+key]=.125;await rejectActualAsync(chapter,state,bad);
        }
        const bad=clone(r);bad.outputs[family+'MaxError']=.125;await rejectActualAsync(chapter,state,bad);
      }
    },120_000);
    it(`IV${chapter} rejects complete metadata/text/order/alias/missing-full-evidence mutants`,async()=>{
      const state=defaults[chapter];
      for(const r of actuals(chapter,state)){
        const mutations:Array<(r:Defined)=>void>=[
          r=>{r.steps[0].label+=' stale';},r=>{r.steps[0].equation+=' stale';},r=>{r.steps[0].explanation+=' stale';},
          r=>{r.steps[0].inputs.extra=1;},r=>{r.steps[0].outputs.extra=1;r.outputs[r.steps[0].id+'_extra']=1;},
          r=>{(r.steps[0].inputs as any).merges=true;},
          r=>{r.steps[0]={...r.steps[0],inputs:Object.fromEntries(Object.entries(r.steps[0].inputs).reverse())};},
          r=>{delete (r.steps[0] as any).explanation;},r=>{[r.steps[0],r.steps[1]]=[r.steps[1],r.steps[0]];},
          r=>{r.tensors[0].axes[0]='WrongAxis';},r=>{r.tensors[0].shape[0]++;},r=>{r.tensors[0].dtype='float64';},r=>{r.tensors[0].precision=8;},
          r=>{r.tensors[0].provenance+=' stale';},r=>{[r.tensors[0],r.tensors[1]]=[r.tensors[1],r.tensors[0]];},
          r=>{r.texts.cacheTrust='Frozen finite payloads are certified coherent';},r=>{r.texts.decoded='stale';},
          r=>{r.texts.tokenizer_ruleExpansions=['stale'];},r=>{r.outputs.extra=0;},r=>{delete r.outputs.setup_utf16Units;},
          r=>{r.tensors=r.tensors.filter(t=>t.id!==(chapter===48?'reference':'uncached')+'_ProjectionKHeads');},
          r=>{r.steps=r.steps.filter(s=>s.id!==(chapter===48?'reference':'uncached')+'_heads_score_0_0_0_2');},
        ];
        for(const mutation of mutations){const bad=clone(r);mutation(bad);expect(transport(bad)).not.toBe(transport(r));await rejectActualAsync(chapter,state,bad);}
        for(const bad of [{...r,extra:0},{outputs:r.outputs,status:r.status,steps:r.steps,tensors:r.tensors,texts:r.texts}])await rejectActualAsync(chapter,state,bad);
      }
    },120_000);
    it(`IV${chapter} rejects produced wrong K/V, local positions, rotation/mask and all-a camouflage`,async()=>{
      for(const patch of [{},{text:chapter===48?'aaa':'aa'}]){
        const state={...defaults[chapter],...patch};
        for(const r of actuals(chapter,state)){
          const p=chapter===48?'growth2':'cached';
          for(const id of ['BeforeKeys','AfterKeys','BeforeValues','AfterValues','RotatedQHeads','NewRotatedKHeads']){const bad=clone(r);bad.tensors.find(t=>t.id===p+'_'+id)!.values[0]=.125;await rejectActualAsync(chapter,state,bad);}
          for(const [target,source] of [['AfterKeys','AfterValues'],['AfterValues','AfterKeys'],['NewRotatedKHeads','ProjectionKHeads'],['RotatedQHeads','ProjectionQHeads']]){const bad=clone(r);bad.tensors.find(t=>t.id===p+'_'+target)!.values=[...values(r,p+'_'+source)];await rejectActualAsync(chapter,state,bad);}
          const mask=clone(r);mask.tensors.find(t=>t.id===p+'_Attentionallowed')!.values=[true,false,false];await rejectActualAsync(chapter,state,mask);
          for(const id of ['BeforePositions','AbsoluteQueryPosition','RoPEAngles']){const bad=clone(r);bad.tensors.find(t=>t.id===p+'_'+id)!.values[0]=9;await rejectActualAsync(chapter,state,bad);}
          const double=clone(r),k=double.tensors.find(t=>t.id===p+'_AfterKeys')!,c=Math.cos(1),s=Math.sin(1),x=k.values[2] as number,y=k.values[3] as number;k.values[2]=x*c-y*s;k.values[3]=x*s+y*c;await rejectActualAsync(chapter,state,double);
          const oldQ=clone(r);oldQ.steps.splice(1,0,{...clone(oldQ.steps.find(s=>s.id===p+'_input_0')!),id:p+'_input_1'});await rejectActualAsync(chapter,state,oldQ);
        }
      }
    },120_000);
    it(`IV${chapter} supports file-relative default/full JSON/stdin and rejects partial/duplicate input`,async()=>{
      const path=resolve(ROOT,`code/python/p12/iv${chapter}.py`),state=defaults[chapter],folder=mkdtempSync(resolve(tmpdir(),'p12-cli-'));
      try {
        writeFileSync(resolve(folder,'cache_reference.py'),'raise AssertionError("cwd shadow imported")\n');
        const a=JSON.parse(await pythonAsync([path],undefined,folder)),b=JSON.parse(await pythonAsync([path,transport(state)],undefined,folder)),c=JSON.parse(await pythonAsync([path,'-'],transport(state)));exact(a,b);exact(a,c);await verifyAsync(chapter,state,a);
        const partial=JSON.parse(await pythonAsync([path,'{}'],undefined,folder));unavailable(partial,'INVALID_INPUT');
        const duplicate=JSON.parse(await pythonAsync([path,'{"text":"a","text":"b"}'],undefined,folder));unavailable(duplicate,'INVALID_INPUT');
        for(const raw of ["NaN","Infinity","-Infinity"]){const bad=JSON.parse(await pythonAsync([path,"-"],raw,folder));unavailable(bad,"INVALID_INPUT");}
        for(const payload of ['{}',transport({state,record:a,extra:0}),'true','{"state":{},"state":{},"record":{}}']){const run=await launchAsync([resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`),'--verify','-'],payload,folder,undefined,64*1024*1024);expect(run.error).toBeUndefined();expect(run.stdinError).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);expect(JSON.parse(run.stdout).status).toBe('verification-failed');}
        const invalidState={...state,text:""},faultRecord=derive[chapter](invalidState);
        const checked=JSON.parse(await pythonAsync([resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`),"--verify",transport({state:invalidState,record:faultRecord})],undefined,folder));expect(checked.status).toBe("verified-expected-fault");
      }finally{rmSync(folder,{recursive:true,force:true});}
    },60_000);
  }
  it('canonical actual module closure, declared check graph, hostile Python containers/huge integers/storage',async()=>{
    const folder=mkdtempSync(resolve(tmpdir(),'p12-canonical-'));
    try{await pythonAsync(['-c',canonicalHarness,ROOT],undefined,folder);}finally{rmSync(folder,{recursive:true,force:true});}
  },600_000);
  it('EOS has no phantom cached/full prediction, copy, comparison, tensor or neural work',()=>{
    const state={...DEFAULT_IV49,nextID:512};
    for(const r of actuals(49,state)){
      for(const extra of ['cachedNextID','retainedExact','YMaxError']){const bad=clone(r);bad.outputs[extra]=0;rejectWitness(49,state,bad);}
      const bad=clone(r);bad.outputs.actualHarnessRows++;rejectWitness(49,state,bad);
      const tensor=clone(r);tensor.tensors.push({...clone(r.tensors[0]),id:'cached_AbsoluteQueryPosition',shape:[1],axes:['Query'],dtype:'int32',values:[2],precision:0});rejectWitness(49,state,tensor);
      const ids=clone(r);ids.tensors.find(t=>t.id==='ResultIDs')!.values.pop();rejectWitness(49,state,ids);
    }
  });
  it('independently witnesses exact zeros, gradual subnormals and a compact-vs-public-ID tie',()=>{
    for(const patch of [{text:'a',e00:0,e01:0},{text:'a',e00:Number.MIN_VALUE,e01:0},{text:'a',b0:Number.MIN_VALUE},{merges:2,u00:0,u11:0,b0:-1,b1:-1,b2:1,b3:1,b4:-1}])actuals(49,{...DEFAULT_IV49,...patch});
  });
});

// Actual independent graph: cache_authority declares NO check; wrappers expose _a.
// D4 reconciled the complete final D2 source and its distinct (file,function) graph.
const independentPrelude=String.raw`
import contextlib, copy, importlib.util, io, json, math, sys
from fractions import Fraction as Q
from pathlib import Path
from types import ModuleType
assert __debug__, 'Use -E without -O.'
root=Path(sys.argv[1]).resolve();items=json.load(sys.stdin);checks=[]
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name in ('source_self_check','self_check','boundary_self_check'):
        checks.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
monitoring=getattr(sys,'monitoring',None);monitor_id=None
if monitoring is not None:
    for candidate_id in (3,4,5,2,1,0):
        try:monitoring.use_tool_id(candidate_id,'p12a-check-observer')
        except ValueError:continue
        monitor_id=candidate_id;break
def monitor_start(code,offset):
    if code.co_name not in ('source_self_check','self_check','boundary_self_check'):
        return monitoring.DISABLE
    checks.append((str(Path(code.co_filename).resolve()),code.co_name))
def monitor_throw(code,offset,error):
    # PY_THROW is not locally disableable, even for an uninteresting name.
    if code.co_name in ('source_self_check','self_check','boundary_self_check'):
        monitor_start(code,offset)
if monitor_id is not None:
    monitor_events=monitoring.events.PY_START|monitoring.events.PY_RESUME|monitoring.events.PY_THROW
    monitoring.register_callback(monitor_id,monitoring.events.PY_START,monitor_start)
    monitoring.register_callback(monitor_id,monitoring.events.PY_RESUME,monitor_start)
    monitoring.register_callback(monitor_id,monitoring.events.PY_THROW,monitor_throw)
def observe(active):
    if monitor_id is None:sys.setprofile(profile if active else None)
    else:monitoring.set_events(monitor_id,monitor_events if active else 0)
observe(True)
a=load('_p12_authority48','oracle/p12/iv48_decimal.py');b=load('_p12_authority49','oracle/p12/iv49_decimal.py');h=a._a
assert not hasattr(h,'source_self_check')
for module,path in [(h,'p12/cache_authority.py'),(h._rn,'p11/sampling_authority.py'),(h._old,'p11/inference_authority.py'),(h._tiny,'p10/tiny_authority.py')]:
    assert Path(module.__file__).resolve()==root/'oracle'/path
sentinel=ModuleType('unrelated_independent');names=('utf8_authority','bpe_authority','_p11_independent_iv39')
for previous in ['absent',None,sentinel]:
    for name in names:
        sys.modules.pop(name,None)
        if previous!='absent':sys.modules[name]=previous
    p09,prompt=h._old.tokenizer_record(h.defaults(49))
    for name in names:assert (name not in sys.modules) if previous=='absent' else sys.modules[name] is previous
assert Path(p09.__file__).resolve()==root/'oracle/p09/iv39_integer.py'
utf8=p09.digits.__globals__['self_check'];assert Path(utf8.__code__.co_filename).resolve()==root/'oracle/p09/utf8_authority.py'
`;
const independentHarness=independentPrelude+String.raw`
assert len(items)==1
for item in items:
    chapter,state,record=item['chapter'],item['state'],item['record']
    assert h.verify_record(chapter,state,record)['scope']=='complete-ordered-numeric-record'
    # Positive complete-record control: a permitted alternative log leaf must
    # remain admissible when EVERY corresponding copy and RN addition agrees.
    positive=copy.deepcopy(record);logs={}
    def tensor_values(saved,identifier):
        return next(t['values'] for t in saved['tensors'] if t['id']==identifier)
    def aliases(saved,step):
        for key,value in step['outputs'].items():saved['outputs'][step['id']+'_'+key]=value
    for step in positive['steps']:
        if '_class_' not in step['id'] or not step['id'].endswith('_normalize'):continue
        x,y=step['inputs'],step['outputs'];key=Q(y['denominator'])
        if key not in logs:
            lo,hi=h.elementary_bounds(y['denominator'],'ln');nearest=h._rn.rn((Q(lo)+Q(hi))/2)
            logs[key]=math.nextafter(y['logS'],-math.inf if nearest<y['logS'] else math.inf)
        changed=logs[key];assert changed!=y['logS']
        h.library(changed,y['denominator'],'ln',{},step['id'])
        y['logS'],y['lse']=changed,h.add(x['max'],changed);aliases(positive,step)
        prefix,tail=step['id'].split('_class_',1)
        direct=tail=='normalize';row=0 if direct else int(tail.split('_')[0])
        for suffix,key in [('LogS','logS'),('LSE','lse')]:
            tensor_values(positive,prefix+('_Choice' if direct else '_')+suffix)[row]=y[key]
    assert logs and positive!=record
    assert h.verify_record(chapter,state,positive)['scope']=='complete-ordered-numeric-record'
    # Negative controls deliberately stay inside the independent continuous P
    # enclosure. Even coherent aliases/comparisons cannot replace exact RN P.
    prefixes=['reference'] if chapter==48 else ['prefill']+([] if record['outputs']['stoppedEOS'] else ['uncached'])
    parameters={key:state[key] for key in h.NUMERIC}
    for prefix in prefixes:
        bad=copy.deepcopy(record);ids=tensor_values(bad,prefix+'_InputIDs');T=len(ids);V=3+int(state['merges']);c=V-1
        assert tensor_values(bad,prefix+'_NextRows')[-1]!=c
        p=tensor_values(bad,prefix+'_P');index=(T-1)*V+c;changed=math.nextafter(p[index],math.inf)
        truth=h._old.forward(parameters,ids)['rows'][-1]['probabilities'][c]
        h._rn.enclose(changed,truth,prefix+': in-envelope last-class P control')
        assert changed!=p[index];p[index]=changed
        probability=next(s for s in bad['steps'] if s['id']==f'{prefix}_class_{T-1}_probability_{c}')
        probability['outputs']['probability']=changed;aliases(bad,probability)
        if prefix!='prefill':
            full=tensor_values(bad,'ComparePFull');full[index if chapter==48 else c]=changed
            cached=tensor_values(bad,'ComparePCached');comparison=next(s for s in bad['steps'] if s['id']=='compare_P');maximum=0.
            for i,(left,right) in enumerate(zip(cached,full)):
                delta=h.sub(left,right);error=abs(delta);maximum=max(maximum,error)
                comparison['inputs']['full'+str(i)]=right
                for suffix,key,value in [('Delta','delta',delta),('Abs','absolute',error),('RunningMax','runningMax',maximum)]:
                    tensor_values(bad,'CompareP'+suffix)[i]=value;comparison['outputs'][key+str(i)]=value
            comparison['outputs']['maximum']=maximum;aliases(bad,comparison);bad['outputs']['PMaxError']=maximum
            if chapter==48:
                finish=next(s for s in bad['steps'] if s['id']=='finish');finish['outputs']['PMaxError']=maximum;aliases(bad,finish)
        try:h.verify_record(chapter,state,bad)
        except h.Fault:pass
        else:raise AssertionError('In-envelope P forgery with coherent copies was accepted: '+prefix)
    # D2 publishes this ordinary function: exhaustive recursive public leaves,
    # key order, removals and extras; original verification is a precondition.
    mutations=h.check_record_mutations(chapter,state,record)
    assert mutations["status"]=="mutation-checks-complete" and mutations["mutations"]>0
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=['authority','--verify','-'];sys.stdin=io.StringIO(json.dumps(dict(state=state,record=record)))
        with contextlib.redirect_stdout(io.StringIO()) as out: status=h.cli(chapter,a.source_self_check if chapter==48 else b.source_self_check)
        assert status==0 and json.loads(out.getvalue())['scope']=='complete-ordered-numeric-record'
    finally:sys.argv,sys.stdin=argv,stdin
assert checks==[], 'No import/full verify/mutation query may invoke assertion leaves.'
observe(False)
print('p12 independent complete recursive packet mutation checks complete')
`;
const independentGraphHarness=independentPrelude+String.raw`
assert items==[]
for m,chapter in [(a,48),(b,49)]:
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[m.__file__,'--math','-'];sys.stdin=io.StringIO(json.dumps(h.defaults(chapter)))
        with contextlib.redirect_stdout(io.StringIO()) as out:status=m._a.cli(chapter,m.source_self_check)
        assert status==0 and json.loads(out.getvalue())['scope']=='manuscript-math-only'
    finally:sys.argv,sys.stdin=argv,stdin
assert checks==[], 'No import/math/full verify/mutation query may invoke assertion leaves.'
# EIGHT declaring FILES, NINE FUNCTIONS, SEVEN explicit calls; IV39 nests TWO.
a.source_self_check();b.source_self_check();h._rn.source_self_check();h._old.source_self_check();h._tiny.self_check();p09.self_check();utf8()
observe(False)
expected=[('p12/iv48_decimal.py','source_self_check'),('p12/iv49_decimal.py','source_self_check'),('p11/sampling_authority.py','source_self_check'),('p11/inference_authority.py','source_self_check'),('p10/tiny_authority.py','self_check'),('p09/iv39_integer.py','self_check'),('p09/bpe_authority.py','self_check'),('p09/bpe_authority.py','boundary_self_check'),('p09/utf8_authority.py','self_check')]
assert checks==[(str(root/'oracle'/p),name) for p,name in expected],checks
# Exact RN-even anchors and CONDITIONAL elementary four-ulp limits are distinct.
assert h._rn.rn(Q(1)+Q(1,2**53))==1.0
assert h._rn.rn(Q(1,2**1075))==0.0
assert h._rn.rn(Q(3,2**1075))==float.fromhex('0x0.0000000000002p-1022')
assert h.library(float.fromhex('0x0.0000000000004p-1022'),0,'sin',{},'conditional4ulp')==float.fromhex('0x0.0000000000004p-1022')
try:h.library(float.fromhex('0x0.0000000000005p-1022'),0,'sin',{},'beyond4ulp')
except h.Fault:pass
else:raise AssertionError('Library radius widened beyond four ulps at zero')
p={key:h.defaults(49)[key] for key in h.NUMERIC};cache=dict(revision=h.REVISION,parameters=p,ids=[97,98],positions=[0,1],keys=[0]*4,values=[0]*4)
for bad in [10**1000,True,float('nan'),'97']:
    for old,code,reason in [(dict(cache,ids=[bad,98]),'INVALID_INPUT',''),(dict(cache,positions=[bad,1]),'INVALID_INPUT','CACHE_POSITION_MISMATCH')]:
        try:h.append_guard(p,[97,98],old,97)
        except h.Fault as error:assert error.code==code and reason in str(error)
        else:raise AssertionError('Invalid huge/bool ID or position accepted')
for m,chapter in [(a,48),(b,49)]:
    for args in [[],['--self-check']]:
        checks.clear();argv=sys.argv
        try:
            sys.argv=[m.__file__,*args];observe(True)
            with contextlib.redirect_stdout(io.StringIO()) as out:status=m._a.cli(chapter,m.source_self_check)
        finally:observe(False);sys.argv=argv
        assert status==0 and out.getvalue().startswith(f'IV{chapter} independent')
        assert checks==[(str(root/f'oracle/p12/iv{chapter}_decimal.py'),'source_self_check')]
def broken():raise AssertionError('independent leaf sentinel')
argv=sys.argv
try:
    sys.argv=['authority','--self-check']
    try:h.cli(48,broken)
    except AssertionError as error:assert str(error)=='independent leaf sentinel'
    else:raise AssertionError('Independent check swallowed assertion')
finally:sys.argv=argv
print('p12 independent actual graph and strict numeric premises source checks complete')
`;
describe('independent recursive complete-record mutations — SOURCE ONLY, UNRUN',()=>{
  const items:Array<{chapter:48|49;state:unknown;record:Defined}>=[];
  beforeAll(()=>{
    for(const chapter of [48,49] as const){const state=defaults[chapter];for(const record of actuals(chapter,state))items.push({chapter,state,record});}
    const state={...DEFAULT_IV49,nextID:512};for(const record of actuals(49,state))items.push({chapter:49,state,record});
    expect(items).toHaveLength(6);
  },600_000);
  // Each authored hook stays whole; prepare and admit the six actual records once.
  for(const [index,name] of ['IV48 TypeScript','IV48 canonical Python','IV49 TypeScript','IV49 canonical Python','IV49 EOS TypeScript','IV49 EOS canonical Python'].entries()){
    it(name,async()=>{
      await pythonAsync(['-c',independentHarness,ROOT],transport([items[index]]));
    },1_200_000); // Complete IV48 packet measured648s; retain the entire hook with bounded headroom.
  }
});
it('independent actual function graph — SOURCE ONLY, UNRUN',async()=>{
  await pythonAsync(['-c',independentGraphHarness,ROOT],transport([]));
},600_000);

it('keeps actual raw/gather/cache/comparison WORD evidence for both producers — SOURCE ONLY, UNRUN',()=>{
  for(const chapter of [48,49] as const){
    const state={...defaults[chapter],text:'aa',e00:-0,e01:1,u04:-0,b4:-0,...(chapter===49?{nextID:97}:{})};
    for(const r of actuals(chapter,state)){
      const p=chapter===48?'growth0':'prefill';
      expect(Object.is(values(r,p+'_E')[0],-0)).toBe(true);expect(Object.is(values(r,p+'_X')[0],-0)).toBe(true);
      expect(transport(clone(r))).toBe(transport(r));
      const bad=clone(r);bad.tensors.find(t=>t.id===p+'_X')!.values[0]=0;
      expect(transport(bad)).not.toBe(transport(r));expect(()=>copies(chapter,bad)).toThrow();
      const comparison=clone(r),zero=values(r,'CompareKAbs').findIndex(n=>Object.is(n,0));expect(zero).toBeGreaterThanOrEqual(0);
      comparison.tensors.find(t=>t.id==='CompareKAbs')!.values[zero]=-0;expect(()=>copies(chapter,comparison)).toThrow();
    }
  }
  for(const bad of [NaN,Infinity,-Infinity])for(const chapter of [48,49] as const)unavailable(derive[chapter]({...defaults[chapter],e40:bad}),'NONFINITE');
},300_000);

for(const chapter of [48,49] as const)it(`IV${chapter} empty/decoded duplicate numeric CLI boundaries — SOURCE ONLY, UNRUN`,async()=>{
  const base=defaults[chapter],key='e00',file=resolve(ROOT,`code/python/p12/iv${chapter}.py`),oracle=resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`);
  const wire=transport(base),field=new RegExp(`"${key}":[^,}]+`),escaped=`\\u${key.charCodeAt(0).toString(16).padStart(4,'0')}${key.slice(1)}`;
  const raws=['',wire.slice(0,-1)+`,"${escaped}":0}`,wire.replace(field,`"${key}":{"${key}":0,"${escaped}":1}`)];
  for(const raw of raws)for(const stdin of [false,true]){
    const record=JSON.parse(await pythonAsync([file,stdin?'-':raw],stdin?raw:undefined));
    expect(Object.keys(record)).toEqual(['status','code','reason']);expect(record.status).toBe('unavailable');expect(record.code).toBe('INVALID_INPUT');expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
    const payload=raw,run=await launchAsync([oracle,'--math',stdin?'-':payload],stdin?payload:undefined,ROOT,undefined,64*1024*1024);
    expect(run.error).toBeUndefined();expect(run.stdinError).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);
    const report=JSON.parse(run.stdout);
    expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);expect(report.status).toBe('verification-failed');expect(report.chapter).toBe(`IV-${chapter}`);expect(report.code).toBe('INVALID_INPUT');expect(typeof report.reason).toBe('string');expect(report.reason.trim().length).toBeGreaterThan(0);
  }
},60_000);

for(const chapter of [48,49] as const)it(`IV${chapter} raw integer-token -0 canonical WORDs — SOURCE ONLY, UNRUN`,async()=>{
  const base=defaults[chapter],key='e00',file=resolve(ROOT,`code/python/p12/iv${chapter}.py`),oracle=resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`);
  const raw=transport(base).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`),state=JSON.parse(raw);
  expect(Object.is(state[key],-0)).toBe(true);
  const ts=derive[chapter](state);
  for(const stdin of [false,true]){
    const py=JSON.parse(await pythonAsync([file,stdin?'-':raw],stdin?raw:undefined));
    for(const record of [ts,py]){
      await verifyAsync(chapter,state,record);
      expect(record.status).toBe('defined');if(record.status!=='defined')throw new Error('Expected a complete actual record.');
      copies(chapter,record);
      expect(Object.is(record.steps[0].inputs[key],-0),key).toBe(true);
    }
  }
},60_000);

for(const chapter of [48,49] as const)it(`IV${chapter} actual independent pre-conversion raw -0 capture — SOURCE ONLY, UNRUN`,()=>{
  const base=defaults[chapter],key='e00',file=resolve(ROOT,`code/python/p12/iv${chapter}.py`),oracle=resolve(ROOT,`oracle/p12/iv${chapter}_decimal.py`);
  const raw=transport(base).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`),state=JSON.parse(raw);
  expect(Object.is(state[key],-0)).toBe(true);
  const capture=String.raw`
import math, runpy, sys
from pathlib import Path
path, key, *args = sys.argv[1:]
seen = []
def capture(frame, event, arg):
    if event == "call" and frame.f_code.co_name == "mathematics" and Path(frame.f_code.co_filename).resolve() == Path(path).with_name("cache_authority.py").resolve():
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
  const payload=raw;
  for(const stdin of [false,true]){
    const report=JSON.parse(python(['-c',capture,oracle,key,'--math',stdin?'-':payload],stdin?payload:undefined));
    expect(Object.keys(report)).toContain('rawState');
  }
},300_000);

it('rejects inconsistent aliases before math while coherent evidence retains full binding and SAME failures',async()=>{
  const items=[];
  for(const chapter of [48,49] as const)for(const record of actuals(chapter,defaults[chapter]))items.push({chapter,state:defaults[chapter],record});
  await pythonAsync(['-c',String.raw`
import copy,importlib.util,json,math,sys
from pathlib import Path
root=Path(sys.argv[1]);spec=importlib.util.spec_from_file_location('_p12_copy_prefilter',root/'oracle/p12/iv48_decimal.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);h=m._a
for item in json.load(sys.stdin):
    chapter,state,record=item['chapter'],item['state'],item['record']
    assert h.verify_record(chapter,state,record)['scope']=='complete-ordered-numeric-record'
    before=copy.deepcopy(record);name='bind_growth' if chapter==48 else 'bind_decode';original=getattr(h,name)
    marker=MemoryError('actual coherent packet reached full mathematical binding');calls=[]
    def reached(*args):calls.append(True);raise marker
    setattr(h,name,reached)
    try:
        step=record['steps'][0];field=next(iter(step['outputs']));alias=step['id']+'_'+field
        bad=copy.deepcopy(record);bad['outputs'][alias]=math.nextafter(float(bad['outputs'][alias]),math.inf)
        try:h.verify_record(chapter,state,bad)
        except h.Fault as error:assert error.code=='INVALID_WITNESS'
        else:raise AssertionError('Inconsistent alias was admitted.')
        assert calls==[]
        missing=copy.deepcopy(record);del missing['outputs'][alias]
        try:h.verify_record(chapter,state,missing)
        except h.Fault as error:assert error.code=='INVALID_WITNESS'
        else:raise AssertionError('Missing alias was admitted.')
        assert calls==[]
        coherent=copy.deepcopy(bad);coherent['steps'][0]['outputs'][field]=coherent['outputs'][alias]
        zeros=copy.deepcopy(record)
        for saved in zeros['steps']:
            for key,value in saved['outputs'].items():
                if value==0:zeros['outputs'][saved['id']+'_'+key]=-0.0
        collision=copy.deepcopy(record)
        collision['steps'][0]['id']='a_b';collision['steps'][0]['outputs']={'c':1}
        collision['steps'][1]['id']='a';collision['steps'][1]['outputs']={'b_c':2}
        collision['outputs']['a_b_c']=2
        for candidate in (record,coherent,zeros,collision):
            count=len(calls)
            try:h.verify_record(chapter,state,candidate)
            except BaseException as error:assert error is marker
            else:raise AssertionError('A necessary copy check replaced full mathematical binding.')
            assert len(calls)==count+1
        assert record==before
    finally:setattr(h,name,original)
print('actual baselines, necessary alias rejection, last-write collisions, zero roles and SAME math failures checked')
`,ROOT],transport(items));
},60_000);
