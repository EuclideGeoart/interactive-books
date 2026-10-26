// SOURCE ONLY — every Python launch, import, assertion and parity check is UNRUN.
import { describe, expect, it } from 'vitest';
import { clone, transport } from '../p13/float_support';
import { launchAsync as p13LaunchAsync } from '../p13/a_support';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import fixture44 from '../../../fixtures/p11/iv44.json';
import fixture45 from '../../../fixtures/p11/iv45.json';
import { DEFAULT_IV44, deriveIV44 } from '../../../src/parts/p11/model/iv44';
import { DEFAULT_IV45, deriveIV45 } from '../../../src/parts/p11/model/iv45';
import { compare, defined, exact, numeric, ROOT, schema, unavailable, values, type State } from '../p11/a_support';

async function python(args:string[],input?:string,cwd=ROOT):Promise<string> {
  const run=await p13LaunchAsync(args,input,cwd,undefined,16*1024*1024);
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); expect(run.stdinError).toBeUndefined();
  return run.stdout.trim();
}
async function query(chapter:44|45,state:unknown,independent=true,mathOnly=false):Promise<any> {
  const path=independent ? `oracle/p11/iv${chapter}_decimal.py` : `code/python/p11/iv${chapter}.py`;
  return JSON.parse(await python([resolve(ROOT,path),...(mathOnly ? ['--math'] : []),'-'],transport(state)));
}
const defaults={44:DEFAULT_IV44,45:DEFAULT_IV45};
async function parity(chapter:44|45,state:any,sample?:any):Promise<void> {
  const ts=chapter===44 ? deriveIV44(state) : deriveIV45(state), canonical=await query(chapter,state,false), independent=await query(chapter,state);
  if (independent.status==='unavailable') { for (const result of [ts,canonical,independent]) unavailable(result,independent.code); return; }
  for (const result of [ts,canonical]) { schema(chapter,defined(result)); compare(numeric(result),independent); if (sample) literalCopies(chapter,result,sample); }
}
const canonicalHarness=String.raw`
import contextlib
import importlib.util
import io
import json
import sys
from pathlib import Path
from types import ModuleType
assert __debug__, 'Use -E without -O.'
root=Path(sys.argv[1]).resolve()
def load(name,relative):
    spec=importlib.util.spec_from_file_location(name,root/relative)
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
checks=[]
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name=='source_self_check':
        checks.append(str(Path(frame.f_code.co_filename).resolve()))
sentinel=ModuleType('unrelated_component')
sys.modules['component_reference']=sentinel
sys.setprofile(profile)
a=load('_p11_v5_iv44','code/python/p11/iv44.py')
b=load('_p11_v5_iv45','code/python/p11/iv45.py')
h,c=a._helper,b._helper
assert sys.modules['component_reference'] is sentinel
assert h._tiny._ffn.NumericalFault is h._tiny._component.NumericalFault
assert h._tiny._ffn.tensor is h._tiny._component.tensor
assert h._tiny._ffn.finite is h._tiny._component.finite
for module,relative in [(h,'p11/inference_reference.py'),(c,'p11/choice_reference.py'),(h._tiny,'p10/tiny_reference.py'),(h._iv39,'p09/iv39.py'),(h._bpe,'p09/bpe_reference.py'),(h._token,'p09/token_reference.py'),(h._tiny._component,'p07/component_reference.py'),(h._tiny._ffn,'p07/ffn_reference.py'),(h._tiny._head,'p06/head_reference.py')]:
    assert Path(module.__file__).resolve()==root/'code/python'/relative
base44,base45=dict(a.DEFAULT_IV44),dict(b.DEFAULT_IV45)
for module,base,helper in [(a,base44,h),(b,base45,c)]:
    derive=module.derive_iv44 if module is a else module.derive_iv45
    assert derive(base)['status']=='defined'
    # Exercise all actual normal CLI forms with profiling active, including defaults.
    for args,payload in [([],None),([json.dumps(base)],None),(['-'],json.dumps(base))]:
        previous_argv,previous_stdin=sys.argv,sys.stdin
        try:
            sys.argv=[module.__file__,*args]
            sys.stdin=io.StringIO(payload or '')
            with contextlib.redirect_stdout(io.StringIO()) as out:
                helper.run(derive,module.DEFAULT_IV44 if module is a else module.DEFAULT_IV45)
            assert json.loads(out.getvalue())['status']=='defined'
        finally:
            sys.argv,sys.stdin=previous_argv,previous_stdin
h.prompt_bpe('ab',0)
c.direct_distribution([1,0,0],[97,98,512],c.ChoiceTrace())
assert checks==[], 'Import and normal queries must not run a declared self-check.'
# Seven FILE checks: six explicit roots and only the existing IV39 -> BPE edge.
h._iv39.source_self_check()
h._tiny.source_self_check()
h.source_self_check()
a.source_self_check()
c.source_self_check()
b.source_self_check()
sys.setprofile(None)
assert checks==[str(root/'code/python'/p) for p in ['p09/iv39.py','p09/bpe_reference.py','p10/tiny_reference.py','p11/inference_reference.py','p11/iv44.py','p11/choice_reference.py','p11/iv45.py']],checks

def fault(call,code):
    try:
        call()
    except h._DEPENDENCY_FAULTS+(c.NumericalFault,) as error:
        assert error.code==code,(error.code,code)
    else:
        raise AssertionError('Invalid helper accepted')
class HostileDict(dict):
    def __getitem__(self,key): raise AssertionError('Custom state indexing ran')
class HostileList(list):
    def __getitem__(self,key): raise AssertionError('Custom array indexing ran')
class HostileTuple(tuple):
    def __getitem__(self,key): raise AssertionError('Custom tuple indexing ran')
class HostileArray(c.np.ndarray):
    def tolist(self): raise AssertionError('Custom ndarray conversion ran')
class Coercion:
    def __float__(self): raise AssertionError('Scalar coerced')
    def __str__(self): raise AssertionError('Prefix coerced')
for module,base in [(a,base44),(b,base45)]:
    derive=module.derive_iv44 if module is a else module.derive_iv45
    assert derive(HostileDict(base))['code']=='INVALID_INPUT'
    for key in base:
        missing=dict(base); del missing[key]
        assert derive(missing)['code']=='INVALID_INPUT'
        for bad in [None,True,'1',[],{},10**1000,float('nan'),float('inf'),-float('inf'),Coercion()]:
            result=derive({**base,key:bad})
            code=('UNAVAILABLE' if bad=='1' else 'INVALID_INPUT') if key=='text' else 'NONFINITE'
            assert list(result)==['status','code','reason'] and result['code']==code,(key,code,result)
    for bad in [{**base,'extra':0},{**base,1:0},[],None]:
        assert derive(bad)['code']=='INVALID_INPUT'
    assert derive(dict(reversed(list(base.items()))))==derive(base)
# Direct prompt precedence, including values JSON cannot represent.
for text,merges,code in [('ab',3,'INVALID_INPUT'),('ab',4,'INVALID_INPUT'),('ab',True,'NONFINITE'),('\ud800',float('nan'),'NONFINITE'),('a'*7,float('nan'),'NONFINITE'),(None,float('nan'),'INVALID_INPUT'),('aaaaaa\ud800',0,'UNSUPPORTED_SIZE'),('\ud800',0,'INVALID_INPUT'),('🦊🦊',0,'UNSUPPORTED_SIZE'),('ééé',0,'UNAVAILABLE'),('',0,'UNAVAILABLE'),('aba',0,'UNSUPPORTED_SIZE')]:
    fault(lambda:h.prompt_bpe(text,merges),code)
# Both independently loaded codec fault identities must cross the public wrapper.
original=h.prefill_and_decode
try:
    for family in (h._bpe.NumericalFault,h._tiny._bpe.NumericalFault):
        def broken(state,family=family): raise family('INVALID_INPUT','injected codec fault')
        h.prefill_and_decode=broken
        assert a.derive_iv44(base44)==dict(status='unavailable',code='INVALID_INPUT',reason='injected codec fault')
finally:
    h.prefill_and_decode=original
np=c.np
for dtype in (np.int32,np.int64,np.uint32,np.float32,np.float64):
    row=c.direct_distribution(np.array([1,0,0],dtype=dtype),np.array([97,98,512],dtype=dtype),c.ChoiceTrace())
    assert row['logits']==[1,0,0] and row['nextID']==97
assert c.direct_distribution((1,0,0),(97,98,512),c.ChoiceTrace())['nextID']==97
for bad in [HostileList([1,0,0]),HostileTuple((1,0,0)),np.array([1,0,0]).view(HostileArray),np.array([1,0,0],dtype=object),np.array([True,False,False]),np.array([[1,0,0]]),np.array([[1],[0,0]],dtype=object),None,{0:1,1:0,2:0}]:
    fault(lambda:c.direct_distribution(bad,[97,98,512],c.ChoiceTrace()),'INVALID_INPUT')
    fault(lambda:c.direct_distribution([1,0,0],bad,c.ChoiceTrace()),'INVALID_INPUT')
fault(lambda:c.direct_distribution([float('nan'),0,0],HostileList([97,98,512]),c.ChoiceTrace()),'INVALID_INPUT')
for prefix in ('',None,True,0,Coercion()):
    trace=c.ChoiceTrace()
    fault(lambda:c.direct_distribution(HostileList(),None,trace,prefix),'INVALID_INPUT')
    assert trace.steps==[]
for z,ids,code in [([1,0],[97,98],'UNSUPPORTED_SIZE'),([1,0,0],[97,98,512,256],'SHAPE_MISMATCH'),([1,0,0],[99,float('nan'),512],'NONFINITE'),([1,True,0],[97,98,512],'NONFINITE'),([1e308,-1e308,0],[97,98,512],'NONFINITE')]:
    fault(lambda:c.direct_distribution(z,ids,c.ChoiceTrace()),code)
assert c.direct_distribution([101,100,100],[97,98,512],c.ChoiceTrace(),'scaled')['nextID']==97
assert c.direct_distribution([0,-1000,-1000],[97,98,512],c.ChoiceTrace())['probabilities']==[1,0,0]
# Observe actual NumPy storage at serialization boundaries, then test detachment.
seen=[]
original_tensor=c._tensor
def capture(identifier,axis,array,provenance):
    assert type(array) is np.ndarray
    assert array.dtype==np.dtype(np.int32 if identifier in ('ClassIDs','NextRow','NextID') else np.float64)
    seen.append(array)
    return original_tensor(identifier,axis,array,provenance)
c._tensor=capture
try:
    result=b.derive_iv45(base45)
finally:
    c._tensor=original_tensor
assert len(seen)==12
snapshot=json.dumps(result)
for array in seen: array[:]=0
assert json.dumps(result)==snapshot
prompt,ids=h.prompt_bpe('ab',2)
assert type(ids) is np.ndarray and ids.dtype==np.dtype(np.int32)
assert all(rule['bytes'].dtype==np.dtype(np.int32) for rule in h._tokenizer_rules(prompt))
seen=[]
original_float=h._tiny._float_tensor
original_integer=h._token.tensor
def capture_float(identifier,shape,axes,array,provenance):
    assert type(array) is np.ndarray and array.dtype==np.dtype(np.float64)
    seen.append(array)
    return original_float(identifier,shape,axes,array,provenance)
def capture_integer(identifier,axis,array,provenance):
    assert type(array) is np.ndarray and array.dtype==np.dtype(np.int32)
    seen.append(array)
    return original_integer(identifier,axis,array,provenance)
h._tiny._float_tensor=capture_float
h._token.tensor=capture_integer
try:
    result=a.derive_iv44(base44)
finally:
    h._tiny._float_tensor=original_float
    h._token.tensor=original_integer
assert result['status']=='defined' and seen
snapshot=json.dumps(result)
for array in seen: array[:]=0
assert json.dumps(result)==snapshot
for module,base in [(a,base44),(b,base45)]:
    derive=module.derive_iv44 if module is a else module.derive_iv45
    result=derive(base)
    result['outputs'].clear(); result['steps'][0]['inputs'].clear(); result['tensors'][0]['values'].clear()
    if module is a: result['texts']['modelVocabulary'].clear()
    fresh=derive(base)
    assert fresh['outputs'] and fresh['steps'][0]['inputs'] and fresh['tensors'][0]['values']
    assert base==dict(module.DEFAULT_IV44 if module is a else module.DEFAULT_IV45)
# Restore absent, None and unrelated component bindings across separate real loads.
for previous in ('absent',None,sentinel):
    sys.modules.pop('component_reference',None)
    if previous!='absent': sys.modules['component_reference']=previous
    again=load('_p11_binding_check','code/python/p11/iv44.py')
    assert ('component_reference' not in sys.modules) if previous=='absent' else (sys.modules['component_reference'] is previous)
    assert again._helper._tiny._ffn.NumericalFault is again._helper._tiny._component.NumericalFault
print('p11 canonical loader/guards/storage/seven-file declarations complete')
`;
const independentHarness=String.raw`
import contextlib
import importlib.util
import io
import json
import sys
from pathlib import Path
from types import ModuleType
assert __debug__, 'Use -E without -O.'
root=Path(sys.argv[1]).resolve()
def load(name,relative):
    spec=importlib.util.spec_from_file_location(name,root/relative)
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
checks=[]
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name in ('source_self_check','self_check','boundary_self_check'):
        checks.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sys.setprofile(profile)
a=load('_p11_iv44_oracle','oracle/p11/iv44_decimal.py')
b=load('_p11_iv45_oracle','oracle/p11/iv45_decimal.py')
h=a._authority
for module,base in [(a,h.defaults44()),(b,h.defaults45())]:
    for args,payload in [(['--math'],None),([json.dumps(base)],None),(['-'],json.dumps(base)),(['--math',json.dumps(base)],None),(['--math','-'],json.dumps(base))]:
        previous_argv,previous_stdin=sys.argv,sys.stdin
        try:
            sys.argv=[module.__file__,*args]; sys.stdin=io.StringIO(payload or '')
            with contextlib.redirect_stdout(io.StringIO()) as out: module.main()
            assert isinstance(json.loads(out.getvalue()),dict)
        finally: sys.argv,sys.stdin=previous_argv,previous_stdin
names=('utf8_authority','bpe_authority','_p11_independent_iv39')
sentinel=ModuleType('unrelated_independent_binding')
for previous in ('absent',None,sentinel):
    for name in names:
        sys.modules.pop(name,None)
        if previous!='absent': sys.modules[name]=previous
    p09,record=h.tokenizer_record(h.defaults44())
    assert record['outputs']['tokenCount']==2
    for name in names:
        assert (name not in sys.modules) if previous=='absent' else (sys.modules[name] is previous)
assert checks==[], 'Import/full/math/stdin/helper queries must not invoke checks.'
# Six explicit roots, two existing BPE declarations reached only through IV39.
a.source_self_check()
b.source_self_check()
h.source_self_check()
h.precision(h._tiny.self_check)()
p09.self_check()
utf8_check=p09.digits.__globals__['self_check']
assert Path(utf8_check.__code__.co_filename).resolve()==root/'oracle/p09/utf8_authority.py'
utf8_check()
sys.setprofile(None)
expected=[('p11/iv44_decimal.py','source_self_check'),('p11/iv45_decimal.py','source_self_check'),('p11/inference_authority.py','source_self_check'),('p10/tiny_authority.py','self_check'),('p09/iv39_integer.py','self_check'),('p09/bpe_authority.py','self_check'),('p09/bpe_authority.py','boundary_self_check'),('p09/utf8_authority.py','self_check')]
assert checks==[(str(root/'oracle'/path),name) for path,name in expected],checks
# Actual no-arg/explicit assertion modes call only their own declared leaf once.
for module,filename in [(a,'iv44_decimal.py'),(b,'iv45_decimal.py')]:
    for args in ([],['--self-check']):
        checks.clear(); sys.argv=[module.__file__,*args]
        sys.setprofile(profile)
        try:
            with contextlib.redirect_stdout(io.StringIO()) as out: module.main()
        finally: sys.setprofile(None)
        assert checks==[(str(root/'oracle/p11'/filename),'source_self_check')],checks
        assert out.getvalue().strip()==('IV44' if module is a else 'IV45')+' independent assertions complete'
print('p11 independent eight-function declarations and assertion modes complete')
`;
async function hostileCwd(script:string,expected:string):Promise<void> {
  const directory=mkdtempSync(resolve(tmpdir(),'p11-deferred-source-'));
  try {
    for (const name of ['inference_reference','choice_reference','tiny_reference','component_reference','ffn_reference','head_reference','bpe_reference','token_reference','inference_authority','tiny_authority','utf8_authority','bpe_authority','iv39_integer']) writeFileSync(resolve(directory,name+'.py'),"raise AssertionError('cwd helper executed')\n");
    expect(await python(['-c',script,ROOT],undefined,directory)).toBe(expected);
  } finally { rmSync(directory,{recursive:true,force:true}); }
}
describe('p11a V5 whole ordered TS/canonical/independent evidence — SOURCE ONLY, UNRUN',()=>{
  for (const sample of fixture44.cases) it(`IV44 ordered record ${sample.id}`,async()=>await parity(44,{...DEFAULT_IV44,...sample.patch},sample));
  for (const sample of fixture45.cases) it(`IV45 ordered record ${sample.id}`,async()=>await parity(45,{...DEFAULT_IV45,...sample.patch},sample));
  for (const sample of fixture44.badPatches) it(`IV44 whole fault ${sample.id}`,async()=>await parity(44,{...DEFAULT_IV44,...sample.patch},sample));
  for (const sample of fixture45.badPatches) it(`IV45 whole fault ${sample.id}`,async()=>await parity(45,{...DEFAULT_IV45,...sample.patch},sample));
  it('compares all raw fields, missing/extra keys and ordered mixed faults across JSON boundaries',async()=>{
    for (const chapter of [44,45] as const) {
      const base=defaults[chapter];
      for (const key of Object.keys(base)) {
        for (const value of [null,true,'1',[],{}]) await parity(chapter,{...base,[key]:value});
        const missing:any={...base}; delete missing[key]; await parity(chapter,missing);
      }
      await parity(chapter,{...base,extra:0}); await parity(chapter,{}); await parity(chapter,null); await parity(chapter,[]);
    }
    for (const patch of [{text:null,merges:null},{text:'\ud800',b4:null,nextID:512},{text:'',e00:3,nextID:null},{text:'aaaaaa\ud800',nextID:null}]) await parity(44,{...DEFAULT_IV44,...patch});
    for (const patch of [{V:2,z0:null},{z0:null,z4:41},{z0:41,z1:null}]) await parity(45,{...DEFAULT_IV45,...patch});
  },120_000);
  it('profiles canonical seven-FILE/six-explicit graph and hostile guards, actual dtypes and detachment',async()=>await hostileCwd(canonicalHarness,'p11 canonical loader/guards/storage/seven-file declarations complete'),600_000);
  it('profiles independent seven-FILE/eight-function/six-explicit graph, binding restoration and query isolation',async()=>await hostileCwd(independentHarness,'p11 independent eight-function declarations and assertion modes complete'),600_000);
  it('covers default, full replacement, stdin, math, malformed CLI and no-argument independent assertions',async()=>{
    for (const chapter of [44,45] as const) {
      const base=defaults[chapter], canonical=resolve(ROOT,`code/python/p11/iv${chapter}.py`), oracle=resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`);
      expect(await python([oracle])).toBe(`IV${chapter} independent assertions complete`);
      expect(await python([oracle,'--self-check'])).toBe(`IV${chapter} independent assertions complete`);
      const defaultRecord=JSON.parse(await python([canonical],undefined,tmpdir())); schema(chapter,defined(defaultRecord)); compare(numeric(defaultRecord),await query(chapter,base));
      const state=chapter===44 ? {...DEFAULT_IV44,merges:2,nextID:256} : {...DEFAULT_IV45,V:5,z0:0,z2:1,z3:1};
      for (const file of [canonical,oracle]) {
        const argument=JSON.parse(await python([file,transport(state)],undefined,tmpdir())), stdin=JSON.parse(await python([file,'-'],transport(state),tmpdir()));
        exact(argument,stdin);
        for (const text of ['{}','{"text":"ab"}','null','[]','{','{"z0":']) unavailable(JSON.parse(await python([file,'-'],text,tmpdir())),'INVALID_INPUT');
      }
      exact(JSON.parse(await python([oracle,'--math',transport(state)])),JSON.parse(await python([oracle,'--math','-'],transport(state))));
    }
  });
  it('cannot convert assertion-mode Fault/ValueError/AssertionError into exit-zero JSON',async()=>{
    const script=String.raw`
import importlib.util
import sys
from pathlib import Path
path=Path(sys.argv[1])
spec=importlib.util.spec_from_file_location('_p11_assertion_fault',path)
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
kind=sys.argv[2]
def broken():
    if kind=='Fault': raise m._authority.Fault('NONFINITE','assertion-mode sentinel')
    if kind=='ValueError': raise ValueError('assertion-mode sentinel')
    raise AssertionError('assertion-mode sentinel')
m.source_self_check=broken
sys.argv=[str(path)]+(['--self-check'] if sys.argv[3]=='explicit' else [])
m.main()
`;
    for (const chapter of [44,45]) for (const kind of ['Fault','ValueError','AssertionError']) for (const mode of ['noargs','explicit']) {
      const run=await p13LaunchAsync(['-c',script,resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`),kind,mode],undefined,ROOT,undefined,1024*1024);
      expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status).not.toBe(0); expect(run.stdout.trim()).toBe(''); expect(run.stderr).toContain('assertion-mode sentinel');
    }
  });
  it('keeps conditional neural witnesses on their actual phase, including exact finite subnormal winners',async()=>{
    const sample=fixture44.cases.find(item=>item.id==='subnormal-bias-computed-winner')!, state={...DEFAULT_IV44,...sample.patch};
    for (const result of [defined(deriveIV44(state)),defined(await query(44,state,false))]) {
      schema(44,result); compare(numeric(result),await query(44,state));
      for (const phase of ['Prefill','Decode']) { expect(values(result,phase+'NextIDs').every(id=>id===98)).toBe(true); expect(values(result,phase+'Logits')[1]).toBe(Number.MIN_VALUE); }
    }
  });
});

describe('p11a exact stored-copy regressions — SOURCE ONLY, UNRUN',()=>{
  it('rejects an in-envelope nonwinning P tensor mutation in BOTH actual implementations',async()=>{
    for (const chapter of [44,45] as const) {
      const state=defaults[chapter], truth=await query(chapter,state);
      const ts=chapter===44 ? deriveIV44(DEFAULT_IV44) : deriveIV45(DEFAULT_IV45);
      for (const actual of [defined(ts),defined(await query(chapter,state,false))]) {
        const changed=clone(actual), id=chapter===44 ? 'DecodeP' : 'P';
        const record=changed.tensors.find(item=>item.id===id), index=chapter===44 ? changed.outputs.promptTokens*changed.outputs.classCount+1 : 1;
        if(!record)throw new Error(`Missing actual probability tensor ${id}.`);
        const before=record.values[index];
        if(typeof before!=='number')throw new Error('Expected an actual numerical probability word.');
        record.values[index]=before*(1+Number.EPSILON); expect(record.values[index]===before).toBe(false);
        // Continuous envelopes may permit a low-bit perturbation; saved copies may not.
        compare(numeric(changed),truth);
        expect(()=>schema(chapter,changed)).toThrow();
      }
    }
  });
});

function literalCopies(chapter:44|45,result:any,sample:any):void {
  if (chapter===44) {
    exact(values(result,'PromptIDs'),sample.promptIDs); exact(values(result,'ResultIDs'),sample.resultIDs);
    expect(result.texts.decoded).toBe(sample.decoded);
    if (sample.decodeY) exact(values(result,'DecodeY'),sample.decodeY);
    if (sample.decodeLogits) exact(values(result,'DecodeLogits'),sample.decodeLogits);
    if (sample.id==='all-zero-embeddings') for (const phase of ['Prefill','Decode']) {
      for (const id of ['X','LN1','R1','LN2','F','Y','Logits']) expect(values(result,phase+id).every(value=>value===0)).toBe(true);
      exact(values(result,phase+'P'),Array(values(result,phase+'P').length).fill(1/sample.V));
    }
  } else {
    exact([result.outputs.nextRow,result.outputs.nextID],[sample.nextRow,sample.nextID]);
    if (sample.id.startsWith('uniform-') || sample.id==='signed-zero-tie') exact(values(result,'P'),Array(sample.V).fill(1/sample.V));
    if (sample.id.includes('min-value')) exact(values(result,'P'),[1/3,1/3,1/3]);
    if (sample.id==='thin-positive-tail') for (const c of [0,2]) expect(values(result,'P')[c]).toBeGreaterThan(0);
  }
}

it('binds real neural/raw-logit WORD copies without imposing WORD equality on token decisions — UNRUN',async()=>{
  for (const chapter of [44,45] as const) for (const zero of [0,-0]) {
    const state:any=chapter===44 ? {...DEFAULT_IV44,e00:zero} : {...DEFAULT_IV45,z0:zero}; await parity(chapter,state);
    const ts=chapter===44 ? deriveIV44(state) : deriveIV45(state);
    for (const actual of [defined(ts),defined(await query(chapter,state,false))]) {
      schema(chapter,actual);
      const id=chapter===44 ? 'PrefillE' : 'RawZ'; expect(values(actual,id)[0]).toBe(zero);
      const changed=clone(actual); expect(values(changed,id)[0]).toBe(zero);
      values(changed,id)[0]=Object.is(zero,-0) ? 0 : -0;
      expect(transport(changed)).not.toBe(transport(actual)); expect(()=>schema(chapter,changed)).toThrow();
    }
  }
});

it('declares literal strict CLI boundaries plus valid full replacement and stdin — UNRUN',async()=>{
  for (const entry of ([44,45] as const).map(chapter=>({chapter,defaults:defaults[chapter]}))) {
    const key=entry.chapter===44 ? 'b0' : 'z0', state:any={...entry.defaults,[key]:0.25}, wire=transport(state), field=new RegExp(`"${key}":[^,}]+`);
    const malformed=[
      '{}', '', wire.slice(0,-1)+',"extra":0}', wire.slice(0,-1)+`,"${key}":${transport(state[key])}}`,
      wire+' {}', '{',
      wire.replace(field,`"${key}":{"k":0,"k":0}`),
      wire.replace(field,`"${key}":{"k":0,"\\u006b":0}`),
      ...['NaN','Infinity','-Infinity'].map(token=>wire.replace(field,`"${key}":${token}`)),
    ];
    for (const path of [`code/python/p11/iv${entry.chapter}.py`, `oracle/p11/iv${entry.chapter}_decimal.py`]) {
      const independent=path.startsWith('oracle/'), modes=independent && entry.chapter<40 ? [false] : [false,true];
      const launch=async(raw:string,stdin:boolean)=>{
        const run=await p13LaunchAsync([path,stdin ? '-' : raw],stdin ? raw : undefined,process.cwd(),undefined,16*1024*1024);
        expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
        return JSON.parse(run.stdout);
      };
      const expectation=async(input:State)=>await query(entry.chapter,input);
      const verify=(actual:any,input:State,expected:any)=>{
        expect(actual.status).toBe('defined'); expect(expected.status).toBe('defined');
        if (independent) expect(actual).toEqual(expected);
        else { schema(entry.chapter,defined(actual)); compare(numeric(actual),expected); }
      };
      const expected=await expectation(state), replacement=await launch(wire,false);
      verify(replacement,state,expected);
      // P08/P09 independent wrappers retain their existing argv-only queries.
      if (modes.includes(true)) {
        const stdin=await launch(wire,true); verify(stdin,state,expected); expect(stdin).toEqual(replacement);
      }
      for (const fromStdin of modes) {
        for (const raw of malformed) unavailable(await launch(raw,fromStdin),'INVALID_INPUT');
        const control=await launch(wire.replace(field,`"${key}":{"k":0}`),fromStdin);
        unavailable(control,'NONFINITE'); expect(control.reason).toContain(key);
        // Both signs are valid JSON numbers; required-field finite guards own overflow.
        for (const token of ['1e999','-1e999']) {
          const raw=wire.replace(field,`"${key}":${token}`); expect(raw).not.toBe(wire);
          const fault=await launch(raw,fromStdin); unavailable(fault,'NONFINITE'); expect(fault.reason).toContain(key);
        }
      }
      const zeroKey=entry.chapter===44 ? 'e00' : 'z0', raw=wire.replace(new RegExp(`"${zeroKey}":[^,}]+`),`"${zeroKey}":-0`);
      const zeroState=JSON.parse(raw) as State; expect(Object.is(zeroState[zeroKey],-0)).toBe(true);
      const zeroExpected=await expectation(zeroState);
      // Observe the existing expectation's entry before Fraction/Decimal or integer conversion.
      // The real main, decoder hooks, precision decorators and expectation still run.
      const capture=String.raw`
import json, math, runpy, sys
from pathlib import Path
path=Path(sys.argv[1]).resolve()
key,chapter=sys.argv[2],int(sys.argv[3])
args=sys.argv[4:]
source=path if chapter<40 else path.with_name('language_authority.py' if chapter<43 else 'tiny_authority.py' if chapter==43 else 'inference_authority.py')
function='expectation' if chapter<44 else 'expectation'+str(chapter)
seen=[]
def observe(frame,event,arg):
    if event=='call' and frame.f_code.co_name==function and Path(frame.f_code.co_filename).resolve()==source:
        state=frame.f_locals['state']
        assert type(state[key]) is float and math.copysign(1.0,state[key])==-1.0
        seen.append(dict(state))
sys.path.insert(0,str(path.parent))
sys.argv=[str(path),*args]
sys.setprofile(observe)
try:
    runpy.run_path(str(path),run_name='__main__')
finally:
    sys.setprofile(None)
assert len(seen)==1, len(seen)
print(json.dumps(seen[0],allow_nan=False),file=sys.stderr)
`;
      for (const fromStdin of modes) {
        if (independent) {
          const run=await p13LaunchAsync(['-c',capture,path,zeroKey,String(entry.chapter),fromStdin ? '-' : raw],fromStdin ? raw : undefined,process.cwd(),undefined,16*1024*1024);
          expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
          const actual=JSON.parse(run.stdout), parsedState=JSON.parse(run.stderr);
          expect(parsedState).toEqual(zeroState); expect(Object.is(parsedState[zeroKey],-0)).toBe(true);
          verify(actual,zeroState,zeroExpected);
        } else {
          const actual=await launch(raw,fromStdin); verify(actual,zeroState,zeroExpected);
          expect(Object.is(actual.steps[0].inputs[zeroKey],-0)).toBe(true);
          const id=entry.chapter===44 ? 'PrefillE' : 'RawZ'; expect(Object.is(actual.tensors.find((t:any)=>t.id===id)!.values[0],-0)).toBe(true);
        }
      }
    }
  }
},120_000);
