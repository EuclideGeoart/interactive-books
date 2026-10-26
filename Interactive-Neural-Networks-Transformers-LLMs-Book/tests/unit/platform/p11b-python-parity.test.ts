// SOURCE ONLY — all imports, subprocesses, profiles and assertions are UNRUN.
import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import fixture46 from '../../../fixtures/p11/iv46.json';
import fixture47 from '../../../fixtures/p11/iv47.json';
import { DEFAULT_IV46, deriveIV46 } from '../../../src/parts/p11/model/iv46';
import { DEFAULT_IV47, deriveIV47 } from '../../../src/parts/p11/model/iv47';
import { clone, defined, distributionCopies, exact, lastRowCopies, prefixCopies, ROOT, samplerCopies, structure, tsSchema, unavailable, values } from '../p11/b_support';
import { transport } from '../p13/float_support';
import { launchAsync as p13LaunchAsync } from '../p13/a_support';

// Keep the original cwd and output cap; let the worker service RPCs while Python runs.
async function launch(args:string[],input?:string,cwd=ROOT) {
  const run=await p13LaunchAsync(args,input,cwd,undefined,32*1024*1024);
  expect(run.stdinError).toBeUndefined();return run;
}
async function python(args:string[],input?:string,cwd=ROOT):Promise<string> {
  const run=await launch(args,input,cwd);expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);return run.stdout.trim();
}
async function canonical(chapter:46|47,state:unknown):Promise<any> {
  return JSON.parse(await python([resolve(ROOT,`code/python/p11/iv${chapter}.py`),'-'],transport(state)));
}
async function verify(chapter:46|47,state:unknown,record:any):Promise<any> {
  const run=await launch([resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`),'--verify','-'],transport({state,record}));
  expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);const report=JSON.parse(run.stdout);
  if(record.status==='unavailable')exact(report,{status:'verified-expected-fault',chapter:`IV-${chapter}`,code:record.code,scope:'complete-unavailable-record'});
  else {
    exact(Object.keys(report),['status','chapter','scope','modelCalls','rngDraws','stepCount','tensorCount','branchConditioning']);
    exact([report.status,report.chapter,report.scope,report.modelCalls,report.rngDraws,report.stepCount,report.tensorCount],['verified',`IV-${chapter}`,'complete-ordered-numeric-record',chapter===46?0:record.outputs.modelCalls,chapter===46?1:record.outputs.rngDrawCount,record.steps.length,record.tensors.length]);expect(typeof report.branchConditioning==='string'&&report.branchConditioning.length>0).toBe(true);
  }return report;
}
async function rejectWitness(chapter:46|47,state:unknown,record:any):Promise<void> {
  const run=await launch([resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`),'--verify','-'],transport({state,record}));
  expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);const report=JSON.parse(run.stdout);exact(Object.keys(report),['status','chapter','code','reason']);exact(report.status,'verification-failed');expect(report.code).not.toBe('RECORD_SCHEMA_PENDING');expect(report.reason.length).toBeGreaterThan(0);
}

const defaults={46:DEFAULT_IV46,47:DEFAULT_IV47};
async function actuals(chapter:46|47,state:any):Promise<any[]> {
  const ts=chapter===46?deriveIV46(state):deriveIV47(state),py=await canonical(chapter,state);
  // TS replay is intentionally local. NEVER replay forwardTiny on Python floats.
  if(ts.status==='defined')tsSchema(chapter,ts,state);
  for(const r of [ts,py]) {
    await verify(chapter,state,r); // FULL public six-field steps; never numeric projection.
    if(r.status==='unavailable'){unavailable(r);continue;}
    structure(r);
    if(chapter===46) {
      const raw=Array.from({length:5},(_,c)=>state[`z${c}`]);
      expect(values(r,'RawZ')).toEqual(raw);expect(Array.from({length:5},(_,c)=>r.steps[0].inputs[`z${c}`])).toEqual(raw);expect(values(r,'InputLogits')).toEqual(raw.slice(0,state.V));
      expect([r.outputs.max,r.outputs.sampledProbability,r.outputs.baseGreedyProbability]).toEqual([r.steps.find((s:any)=>s.id==='sample_base_max').outputs.max,values(r,'SampledProbability')[0],values(r,'BaseNextProbability')[0]]);
    } else {
      for(const key of Object.keys(state).filter(k=>/^[eub]\d+$/.test(k)))expect(Object.is(r.steps[0].inputs[key],state[key]),key).toBe(true);
      for(let j=0;j<r.outputs.modelCalls;j++)for(const [id,keys] of [['E',Array.from({length:5},(_,i)=>[0,1].map(d=>`e${i}${d}`)).flat()],['U',[0,1].flatMap(d=>Array.from({length:5},(_,i)=>`u${d}${i}`))],['Bias',Array.from({length:5},(_,i)=>`b${i}`)]] as const)expect(values(r,`Call${j}${id}`)).toEqual(keys.map(k=>state[k]));
      for(let j=0;j<r.outputs.modelCalls;j++)for(let t=0;t<values(r,`Call${j}InputRows`).length;t++){
        const row=values(r,`Call${j}InputRows`)[t],pair=values(r,`Call${j}X`).slice(2*t,2*t+2),input=r.steps.find((s:any)=>s.id===`call${j}_input_${t}`);
        expect(pair).toEqual(values(r,`Call${j}E`).slice(2*row,2*row+2));expect([input.outputs.x0,input.outputs.x1]).toEqual(pair);
      }
    }
    if(chapter===46)samplerCopies(r);
    else {prefixCopies(r);for(let j=0;j<r.outputs.modelCalls;j++){lastRowCopies(r,j);if(r.outputs.strategy===1)samplerCopies(r,`Call${j}Sample`,`call${j}_sample`,`Actual call${j} last-row sampling. `);}}
  }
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
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
checks=[]
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name=='source_self_check':
        checks.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sentinel=ModuleType('unrelated_component');sys.modules['component_reference']=sentinel
sys.setprofile(profile)
a=load('_p11b_iv46','code/python/p11/iv46.py');b=load('_p11b_iv47','code/python/p11/iv47.py')
s,g=a._helper,b._helper
assert sys.modules['component_reference'] is sentinel
assert g._tiny._ffn.NumericalFault is g._tiny._component.NumericalFault
assert g._tiny._ffn.tensor is g._tiny._component.tensor
assert g._tiny._ffn.finite is g._tiny._component.finite
closure=[(a,'p11/iv46.py'),(b,'p11/iv47.py'),(s,'p11/sampling_reference.py'),(s._choice,'p11/choice_reference.py'),(g,'p11/generation_reference.py'),(g._sampling,'p11/sampling_reference.py'),(g._sampling._choice,'p11/choice_reference.py'),(g._tiny,'p10/tiny_reference.py'),(g._iv39,'p09/iv39.py'),(g._bpe,'p09/bpe_reference.py'),(g._token,'p09/token_reference.py'),(g._tiny._bpe,'p09/bpe_reference.py'),(g._tiny._token,'p09/token_reference.py'),(g._tiny._head,'p06/head_reference.py'),(g._tiny._component,'p07/component_reference.py'),(g._tiny._ffn,'p07/ffn_reference.py')]
for module,path in closure: assert Path(module.__file__).resolve()==root/'code/python'/path
for module,base,derive,runner in [(a,dict(a.DEFAULT_IV46),a.derive_iv46,s._choice.run),(b,dict(b.DEFAULT_IV47),b.derive_iv47,g._tiny.run)]:
    assert derive(base)['status']=='defined'
    for args,payload in [([],''),([json.dumps(base)],''),(['-'],json.dumps(base))]:
        argv,stdin=sys.argv,sys.stdin
        try:
            sys.argv=[module.__file__,*args];sys.stdin=io.StringIO(payload)
            with contextlib.redirect_stdout(io.StringIO()) as out: runner(derive,base)
            assert json.loads(out.getvalue())['status']=='defined'
        finally: sys.argv,sys.stdin=argv,stdin
assert checks==[], 'No import/default/helper/JSON/stdin query may run checks.'
# Eight declaring files, seven explicit calls, ONLY IV39 -> BPE nested.
g._iv39.source_self_check();g._tiny.source_self_check();s._choice.source_self_check()
s.source_self_check();g.source_self_check();a.source_self_check();b.source_self_check()
sys.setprofile(None)
expected=['p09/iv39.py','p09/bpe_reference.py','p10/tiny_reference.py','p11/choice_reference.py','p11/sampling_reference.py','p11/generation_reference.py','p11/iv46.py','p11/iv47.py']
assert checks==[(str(root/'code/python'/p),'source_self_check') for p in expected],checks
class HostileDict(dict):
    def __getitem__(self,key): raise AssertionError('Custom mapping read')
class HostileList(list):
    def __getitem__(self,key): raise AssertionError('Custom indexing read')
class HostileTuple(tuple):
    def __getitem__(self,key): raise AssertionError('Custom tuple read')
class HostileArray(s.np.ndarray):
    def tolist(self): raise AssertionError('Custom ndarray conversion')
class Coercion:
    def __float__(self): raise AssertionError('Scalar coercion')
    def __str__(self): raise AssertionError('Prefix coercion')
opt=dict(temperature=1,topK=3,topP=1,seed=0)
def fault(call,code):
    try: call()
    except g._DEPENDENCY_FAULTS+(s.NumericalFault,) as error: assert error.code==code,(error.code,code)
    else: raise AssertionError('Invalid helper accepted')
for V,code in [(float('nan'),'NONFINITE'),(float('inf'),'NONFINITE'),(True,'NONFINITE'),(2,'INVALID_INPUT'),(3.5,'INVALID_INPUT')]:
    for options in [None,{},HostileDict(opt)]: fault(lambda:s.sampling_options(options,V),code)
for bad in [HostileList([1,0,0]),HostileTuple((1,0,0)),s.np.array([1,0,0]).view(HostileArray),s.np.array([1,0,0],dtype=object),s.np.array([True,False,False]),s.np.array([[1,0,0]]),None,{0:1,1:0,2:0}]:
    fault(lambda:s.sample_next(bad,opt,s._choice.ChoiceTrace()),'INVALID_INPUT')
for prefix in ['',None,True,0,Coercion()]:
    trace=s._choice.ChoiceTrace();fault(lambda:s.sample_next(None,None,trace,prefix),'INVALID_INPUT');assert trace.steps==[]
for dtype in [s.np.int32,s.np.int64,s.np.uint32,s.np.float32,s.np.float64]:
    assert s.sample_next(s.np.array([1,0,0],dtype=dtype),opt,s._choice.ChoiceTrace())['sampledID']==97
assert s.sample_next((1,0,0),opt,s._choice.ChoiceTrace())['sampledID']==97
fault(lambda:s.sample_next([float('nan'),0,0],dict(opt,temperature=0),s._choice.ChoiceTrace()),'INVALID_INPUT')
for module,base,derive in [(a,dict(a.DEFAULT_IV46),a.derive_iv46),(b,dict(b.DEFAULT_IV47),b.derive_iv47)]:
    assert derive(HostileDict(base))['code']=='INVALID_INPUT'
    for key in base:
        missing=dict(base);del missing[key];assert derive(missing)['code']=='INVALID_INPUT'
        for bad in [None,True,[],{},'1',float('nan'),float('inf'),10**1000,Coercion()]:
            r=derive(dict(base,**{key:bad}));code=('UNAVAILABLE' if bad=='1' else 'INVALID_INPUT') if key=='text' else 'NONFINITE'
            assert list(r)==['status','code','reason'] and r['code']==code,(key,r)
    for bad in [None,[],{},dict(base,extra=0)]: assert derive(bad)['code']=='INVALID_INPUT'
    assert derive(dict(reversed(list(base.items()))))==derive(base)
    before=json.dumps(base);r=derive(base);r['outputs'].clear();r['steps'][0]['inputs'].clear();r['tensors'][0]['values'].clear()
    assert derive(base)['outputs'] and json.dumps(base)==before
# Every actually loaded fault family, including both codec identities, crosses wrapper.
original=g.generation_record
try:
    for family in g._DEPENDENCY_FAULTS:
        def broken(state,family=family): raise family('INVALID_INPUT','fault-family sentinel')
        g.generation_record=broken
        assert b.derive_iv47(dict(b.DEFAULT_IV47))==dict(status='unavailable',code='INVALID_INPUT',reason='fault-family sentinel')
finally: g.generation_record=original
for text,merges,code in [(None,float('nan'),'INVALID_INPUT'),('\ud800',True,'NONFINITE'),('aaaaaa\ud800',0,'UNSUPPORTED_SIZE'),('\ud800',0,'INVALID_INPUT'),('éééé',0,'UNSUPPORTED_SIZE'),('ééé',0,'UNAVAILABLE'),('',0,'UNAVAILABLE'),('aaaa',0,'UNSUPPORTED_SIZE')]:
    fault(lambda:g.generation_prompt(text,merges),code)
# Capture real NumPy storage at serialization, then mutate arrays after return.
seen=[];original=s._choice._tensor
def capture(identifier,axis,array,provenance):
    assert type(array) is s.np.ndarray
    result=original(identifier,axis,array,provenance)
    assert array.dtype==s.np.dtype(result['dtype'])
    if identifier in ('RNGState','RNGArithmetic'): assert array.dtype==s.np.dtype(s.np.float64) and result['precision']==8
    seen.append(array);return result
s._choice._tensor=capture
try: r=a.derive_iv46(dict(a.DEFAULT_IV46,seed=2782269413,topK=1))
finally: s._choice._tensor=original
assert len(seen)==40 and next(t for t in r['tensors'] if t['id']=='RNGState')['values']==[2782269413,2147483648]
before=json.dumps(r)
for array in seen: array[:]=0
assert json.dumps(r)==before
prompt,ids=g.generation_prompt('ab',2)
assert ids.dtype==s.np.dtype(s.np.int32) and all(rule['bytes'].dtype==s.np.dtype(s.np.int32) for rule in g._tokenizer_rules(prompt))
for previous in ['absent',None,sentinel]:
    sys.modules.pop('component_reference',None)
    if previous!='absent': sys.modules['component_reference']=previous
    again=load('_p11b_binding','code/python/p11/iv47.py')
    assert ('component_reference' not in sys.modules) if previous=='absent' else sys.modules['component_reference'] is previous
    assert again._helper._tiny._ffn.NumericalFault is again._helper._tiny._component.NumericalFault
print('p11b canonical eight-file/seven-explicit loader/guard/storage source checks complete')
`;
const independentHarness=String.raw`
import contextlib, importlib.util, io, json, sys
from pathlib import Path
from types import ModuleType
assert __debug__, 'Use -E without -O.'
root=Path(sys.argv[1]).resolve()
def load(name,relative):
    spec=importlib.util.spec_from_file_location(name,root/relative)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
checks=[]
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name in ('source_self_check','self_check','boundary_self_check'):
        checks.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sys.setprofile(profile)
a=load('_p11b_oracle46','oracle/p11/iv46_decimal.py');b=load('_p11b_oracle47','oracle/p11/iv47_decimal.py');h=a._authority;old=h._old
for module,relative in [(h,'p11/sampling_authority.py'),(old,'p11/inference_authority.py'),(old._tiny,'p10/tiny_authority.py')]:
    assert Path(module.__file__).resolve()==root/'oracle'/relative
names=('utf8_authority','bpe_authority','_p11_independent_iv39');sentinel=ModuleType('unrelated_independent')
for previous in ['absent',None,sentinel]:
    for name in names:
        sys.modules.pop(name,None)
        if previous!='absent': sys.modules[name]=previous
    p09,prompt=old.tokenizer_record(h.defaults47())
    assert prompt['outputs']['tokenCount']==1
    for name in names: assert (name not in sys.modules) if previous=='absent' else sys.modules[name] is previous
assert Path(p09.__file__).resolve()==root/'oracle/p09/iv39_integer.py'
utf8=p09.digits.__globals__['self_check'];assert Path(utf8.__code__.co_filename).resolve()==root/'oracle/p09/utf8_authority.py'
for chapter,module,base in [(46,a,h.defaults46()),(47,b,h.defaults47())]:
    bad=dict(base,**({'topK':0} if chapter==46 else {'maxNew':0}))
    fault=dict(status='unavailable',code='INVALID_INPUT',reason='independently invalid raw state')
    for args,payload in [(['--math'],''),(['--math',json.dumps(base)],''),(['--math','-'],json.dumps(base)),(['--verify',json.dumps(dict(state=bad,record=fault))],''),(['--verify','-'],json.dumps(dict(state=bad,record=fault)))]:
        argv,stdin=sys.argv,sys.stdin
        try:
            sys.argv=[module.__file__,*args];sys.stdin=io.StringIO(payload)
            with contextlib.redirect_stdout(io.StringIO()) as out: status=module._authority.cli(chapter,module.source_self_check)
            assert status==0 and isinstance(json.loads(out.getvalue()),dict)
        finally: sys.argv,sys.stdin=argv,stdin
assert checks==[], 'Imports/math/verify/JSON/stdin queries must not invoke checks.'
# Eight FILES, nine declarations, seven explicit roots; only old IV39 nests two BPE checks.
a.source_self_check();b.source_self_check();h.source_self_check();old.source_self_check();old._tiny.self_check();p09.self_check();utf8()
sys.setprofile(None)
expected=[('p11/iv46_decimal.py','source_self_check'),('p11/iv47_decimal.py','source_self_check'),('p11/sampling_authority.py','source_self_check'),('p11/inference_authority.py','source_self_check'),('p10/tiny_authority.py','self_check'),('p09/iv39_integer.py','self_check'),('p09/bpe_authority.py','self_check'),('p09/bpe_authority.py','boundary_self_check'),('p09/utf8_authority.py','self_check')]
assert checks==[(str(root/'oracle'/path),name) for path,name in expected],checks
for chapter,module in [(46,a),(47,b)]:
    for args in [[],['--self-check']]:
        checks.clear();argv=sys.argv
        try:
            sys.argv=[module.__file__,*args];sys.setprofile(profile)
            with contextlib.redirect_stdout(io.StringIO()) as out: status=module._authority.cli(chapter,module.source_self_check)
        finally: sys.setprofile(None);sys.argv=argv
        assert status==0 and out.getvalue().strip()==f'IV{chapter} independent assertions complete'
        assert checks==[(str(root/f'oracle/p11/iv{chapter}_decimal.py'),'source_self_check')]
print('p11b independent eight-file/nine-function/seven-explicit source checks complete')
`;
const marginHarness=String.raw`
import importlib.util, json, sys
from decimal import Decimal as D, localcontext
from pathlib import Path
root=Path(sys.argv[1]);chapter=int(sys.argv[2])
spec=importlib.util.spec_from_file_location('_p11b_margin',root/'oracle/p11/sampling_authority.py')
h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
# Independent Decimal120/interval graph, 4-ulp ALL-library, nearest binary64,
# gradual underflow, separate products/additions/no FMA. These premises remain UNRUN.
with localcontext() as ctx:
    ctx.prec=120
    if chapter==46:
        state=h.defaults46();graphs=[h.distribution_graph([1,0,0])];uniforms=[D(1013904223)/D(h.M)];orders=[[0,1,2]]
    else:
        state=h.defaults47();parameters={k:state[k] for k in h.NUMERIC}
        models=[h._old.forward(parameters,prefix) for prefix in [[97],[97,97]]]
        graphs=[m['rows'][-1] for m in models];uniforms=[D(n)/D(h.M) for n in [1013904223,1196435762]];orders=[[0,2,1],[0,2,1]]
        for model in models:
            logits=model['logits'][-1]
            assert logits[0].interval.lo>logits[2].interval.hi and logits[2].interval.lo>logits[1].interval.hi
    margins=[]
    for graph,uniform,order in zip(graphs,uniforms,orders):
        p=graph['probabilities']
        assert all(x.interval.lo.is_finite() and x.interval.hi.is_finite() and x.interval.lo>0 for x in p)
        mass=h.Scalar(0)
        for c in order: mass=mass+p[c]
        kp=[x/mass for x in p];final_mass=h.Scalar(0)
        for c in order: final_mass=final_mass+kp[c]
        final=kp[0]/final_mass
        # Carry BOTH actual rank-order renormalizations; a string fixture label
        # or exact-real >1/3 alone is insufficient for a finite branch proof.
        assert final.interval.lo>uniform
        assert uniform<D(1)/D(3)
        margins.append(str(final.interval.lo-uniform))
print(json.dumps(dict(status='independent-finite-margin',chapter=chapter,margins=margins)))
`;
const mutationHarness=String.raw`
import importlib.util, json, sys
from pathlib import Path
root=Path(sys.argv[1]);chapter=int(sys.argv[2]);payload=json.load(sys.stdin)
spec=importlib.util.spec_from_file_location('_p11b_actual_mutations',root/'oracle/p11/sampling_authority.py')
h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
assert __debug__
from decimal import getcontext,ROUND_HALF_EVEN
getcontext().prec=120;getcontext().rounding=ROUND_HALF_EVEN
checks=[]
def profile(frame,event,arg):
    if event=="call" and frame.f_code.co_name in ("source_self_check","self_check","boundary_self_check"):
        checks.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sys.setprofile(profile)
assert h.verify_record(chapter,payload["state"],payload["record"])["status"]=="verified"
import contextlib,io
argv,stdin=sys.argv,sys.stdin
try:
    sys.argv=["independent","--verify","-"];sys.stdin=io.StringIO(json.dumps(payload))
    with contextlib.redirect_stdout(io.StringIO()) as out:
        status=h.cli(chapter,lambda: (_ for _ in ()).throw(AssertionError("query invoked a check")))
    assert status==0 and json.loads(out.getvalue())["status"]=="verified"
finally:
    sys.argv,sys.stdin=argv,stdin;sys.setprofile(None)
assert checks==[],"Complete actual-record verify query invoked a declared check"
h.check_record_mutations(chapter,payload['state'],payload['record'])
# Prove the LAST actual class-P mutation lies INSIDE its independent enclosure.
# Every other operand/alias is retained, and no old-prefix cell is changed.
import math
from decimal import Decimal as D
broken=json.loads(json.dumps(payload["record"]))
if chapter==46:
    raw=h.validate46(payload["state"]);V=raw["V"]
    graph=h.distribution_graph([h.div(raw[f"z{c}"],raw["temperature"]) for c in range(V)])
    target=h.tensor_values(broken,"BaseP")
else:
    raw,_=h.validate47(payload["state"])
    model=h._old.forward({k:raw[k] for k in h.NUMERIC},h.tensor_values(broken,"Call1InputIDs"))
    graph=model["rows"][-1];target=h.tensor_values(broken,"Call1P")
point=graph["probabilities"][-1];before=target[-1];replacement=None
for direction in (math.inf,-math.inf):
    adjacent=math.nextafter(before,direction)
    if math.isfinite(adjacent) and point.interval.lo<=D.from_float(adjacent)<=point.interval.hi:
        replacement=adjacent;break
assert replacement is not None and replacement!=before
h.enclose(replacement,point,"last actual class P, in-envelope control")
target[-1]=replacement
try: h.verify_record(chapter,payload["state"],broken)
except h.Fault as error: assert error.code=="INVALID_WITNESS"
else: raise AssertionError("In-envelope stale LAST class-P copy was accepted")
print('actual full-record independent mutation assertions complete')
`;
async function hostile(script:string,message:string):Promise<void> {
  const directory=mkdtempSync(resolve(tmpdir(),'p11b-deferred-'));
  try {
    for(const name of ['sampling_reference','generation_reference','choice_reference','tiny_reference','iv39','bpe_reference','token_reference','head_reference','component_reference','ffn_reference','sampling_authority','inference_authority','tiny_authority','utf8_authority','bpe_authority','iv39_integer'])writeFileSync(resolve(directory,name+'.py'),"raise AssertionError('hostile cwd/sys.path helper executed')\n");
    // -c places the hostile cwd in sys.path; file-relative loaders must win.
    expect(await python(['-c',script,ROOT],undefined,directory)).toBe(message);
  }finally{rmSync(directory,{recursive:true,force:true});}
}
describe('p11b complete conditional V5/CLI assurance — SOURCE ONLY, UNRUN',()=>{
  for(const [chapter,fixture] of [[46,fixture46],[47,fixture47]] as const){
    for(const sample of fixture.cases)it(`IV${chapter} BOTH actual full records ${sample.id}`,async ()=>await actuals(chapter,{...defaults[chapter],...sample.patch}));
    for(const sample of fixture.badPatches)it(`IV${chapter} BOTH complete faults ${sample.id}`,async ()=>{const records=await actuals(chapter,{...defaults[chapter],...sample.patch});for(const r of records)unavailable(r,sample.code);});
  }
  it('proves default finite branch margins independently before exact cross-language path assertions',async ()=>{
    for(const chapter of [46,47] as const){const report=JSON.parse(await python(['-c',marginHarness,ROOT,String(chapter)]));exact(report.status,'independent-finite-margin');expect(report.margins.length).toBe(chapter===46?1:2);for(const margin of report.margins)expect(Number(margin)).toBeGreaterThan(0);
      const [ts,py]=await actuals(chapter,defaults[chapter]);if(chapter===46)exact(ts.outputs.sampledID,py.outputs.sampledID);else for(const id of ['GeneratedIDs','ResultIDs','CallLengths'])exact(values(ts,id),values(py,id));
    }
  },120_000);
  it('uses exact cross-language IDs only for literal ranking/support and reachable boundary anchors',async ()=>{
    for(const id of ['one-candidate-still-draws','public-tie-differs-from-greedy45','exact-half-open-boundary','maximum-seed-uint32']){
      const sample=fixture46.cases.find(s=>s.id===id)!,state={...DEFAULT_IV46,...sample.patch},[ts,py]=await actuals(46,state);exact(ts.outputs.sampledID,py.outputs.sampledID);
      // Raw scores fix the rank; k1 leaves the exact positive maximum alone.
      // Boundary fixture uses equal stored x+x=2x and exact dyadic halves.
    }
    const sample=fixture47.cases.find(s=>s.id==='non-greedy-three-probabilities')!,state={...DEFAULT_IV47,...sample.patch};
    for(const r of await actuals(47,state)){exact(values(r,'Call0Logits'),[0,1,0]);exact(values(r,'Call0NextIDs'),[98]);exact(r.outputs.selectedID,97);expect(r.outputs.selectedModelProbability).toBeLessThan(r.outputs.selectedTemperatureBaseProbability);expect(r.outputs.selectedTemperatureBaseProbability).toBeLessThan(r.outputs.selectedSamplingProbability);}
    // Here u0, literal rank b,a and enclosed positive a support force the path;
    // no continuous floats from different languages are compared for equality.
  },120_000);
  it('validates every JSON raw field and missing/extra/full-replacement precedence',async ()=>{
    for(const chapter of [46,47] as const){const base=defaults[chapter];for(const key of Object.keys(base)){for(const bad of [null,true,'1',[],{}])await actuals(chapter,{...base,[key]:bad});const missing:any={...base};delete missing[key];await actuals(chapter,missing);}for(const bad of [{},null,[],{...base,extra:0}])await actuals(chapter,bad);}
    for(const state of [{...DEFAULT_IV46,V:2,z0:null},{...DEFAULT_IV46,z4:41,temperature:null}])await actuals(46,state);
    for(const patch of [{text:null,merges:null},{text:'\ud800',b4:null},{text:'',strategy:0,seed:null},{text:'aaaaaa\ud800',maxNew:0}])await actuals(47,{...DEFAULT_IV47,...patch});
  },120_000);
  it('profiles exact canonical and independent declaring-file/function graphs from hostile cwd/sys.path',async ()=>{
    await hostile(canonicalHarness,'p11b canonical eight-file/seven-explicit loader/guard/storage source checks complete');
    await hostile(independentHarness,'p11b independent eight-file/nine-function/seven-explicit source checks complete');
  },600_000);
  it('supports default/full JSON/stdin and explicit independent noargs/check/math forms',async ()=>{
    for(const chapter of [46,47] as const){const base=defaults[chapter],file=resolve(ROOT,`code/python/p11/iv${chapter}.py`),oracle=resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`);
      const r=JSON.parse(await python([file],undefined,tmpdir()));await verify(chapter,base,r);
      const argument=JSON.parse(await python([file,transport(base)],undefined,tmpdir()));exact(argument,await canonical(chapter,base));
      for(const text of ['{}','null','[]','{','{"seed":'])unavailable(JSON.parse(await python([file,'-'],text,tmpdir())),'INVALID_INPUT');
      for(const args of [[],['--self-check']])expect(await python([oracle,...args])).toBe(`IV${chapter} independent assertions complete`);
      exact(JSON.parse(await python([oracle,'--math',transport(base)])),JSON.parse(await python([oracle,'--math','-'],transport(base))));
      const invalid={...base,...(chapter===46?{topK:0}:{maxNew:0})},fault={status:'unavailable',code:'INVALID_INPUT',reason:'actual complete expected fault'};
      exact(JSON.parse(await python([oracle,'--verify',transport({state:invalid,record:fault})])),await verify(chapter,invalid,fault));
    }
  },600_000);
  it('rejects malformed/duplicate/envelope/wrong-branch inputs with nonzero structured verification-failed',async ()=>{
    for(const chapter of [46,47] as const){const file=resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`),base=defaults[chapter],r=await canonical(chapter,base),payload=transport({state:base,record:r});
      for(const text of ['{','{}','null','[]',payload.replace('"state":','"state":{},"state":'),transport({state:base,record:r,extra:0}),transport({record:r}),payload.replace('"status":"defined"','"status":"defined","status":"defined"'),'{"state":NaN,"record":null}']){
        const run=await launch([file,'--verify','-'],text);expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);exact(JSON.parse(run.stdout).status,'verification-failed');
      }
      await rejectWitness(chapter,base,{status:'unavailable',code:'UNAVAILABLE',reason:'valid state is not unavailable'});
      for(const broken of [{status:'unavailable',code:'NONFINITE',reason:'wrong code'},{status:'unavailable',code:'INVALID_INPUT',reason:''},{status:'unavailable',code:'INVALID_INPUT',reason:'partial',outputs:{}},{code:'INVALID_INPUT',status:'unavailable',reason:'reordered'}])await rejectWitness(chapter,{...base,...(chapter===46?{topK:0}:{maxNew:0})},broken);
    }
  },120_000);
  it('rejects all-projected/mixed/deleted/empty-prose records and exact branch/copy/order/provenance mutations',async ()=>{
    for(const chapter of [46,47] as const)for(const r of await actuals(chapter,defaults[chapter])){
      const changes:Array<(r:any)=>void>=[x=>{x.steps=x.steps.map(({id,inputs,outputs}:any)=>({id,inputs,outputs}));},x=>{const {id,inputs,outputs}=x.steps.at(-1);x.steps[x.steps.length-1]={id,inputs,outputs};},x=>{delete x.steps[0].label;},x=>{x.steps[0].equation=' ';},x=>{x.steps[0].explanation='';},x=>{x.steps[0].outputs[Object.keys(x.steps[0].outputs)[0]]=true;},x=>{x.tensors[0].provenance+=' stale';},x=>{x.tensors[0].precision=99;},x=>{[x.tensors[0],x.tensors[1]]=[x.tensors[1],x.tensors[0]];},x=>{const s=x.steps[0];x.steps[0]={id:s.id,equation:s.equation,label:s.label,explanation:s.explanation,inputs:s.inputs,outputs:s.outputs};},x=>{const keys=Object.keys(x.outputs);x.outputs=Object.fromEntries(keys.reverse().map(k=>[k,x.outputs[k]]));}];
      const prefix=chapter===46?'sample':'call1_sample';changes.push(x=>{x.steps.find((s:any)=>s.id===prefix+'_select').outputs.fallback=1;},x=>{x.steps.find((s:any)=>s.id===prefix+'_rng').outputs.drawCount=0;},x=>{x.steps.find((s:any)=>s.id===prefix+'_rank').outputs.compact0=2;});
      // LAST actual nonwinning P cell, not an old-prefix cell. An adjacent
      // in-envelope value still violates exact tensor/step/temperature1 copies.
      changes.push(x=>{const id=chapter===46?'BaseP':'Call1P',t=x.tensors.find((t:any)=>t.id===id),i=t.values.length-1;t.values[i]*=1+Number.EPSILON;});
      if(chapter===47)changes.push(x=>{x.tensors.find((t:any)=>t.id==='SelectedModelProbabilities').values[1]*=1+Number.EPSILON;},x=>{x.outputs.pendingPosition++;},x=>{x.texts.decoded+='b';});
      for(const change of changes){const bad=clone(r);change(bad);await rejectWitness(chapter,defaults[chapter],bad);}
      expect(await python(['-c',mutationHarness,ROOT,String(chapter)],transport({state:defaults[chapter],record:r}))).toBe('actual full-record independent mutation assertions complete');
    }
  },120_000);
  it('independently verifies different valid token paths without a universal cross-library path assertion',async ()=>{
    for(const seed of [0,634785765,2782269413,4294967295])await actuals(46,{...DEFAULT_IV46,z0:0,z1:0,z2:0,seed});
    const zero=Object.fromEntries(Array.from({length:5},(_,r)=>[0,1].map(d=>[`e${r}${d}`,0])).flat());
    for(const seed of [0,2782269413])await actuals(47,{...DEFAULT_IV47,...zero,seed,maxNew:1});
    const greedy={...DEFAULT_IV47,strategy:0};for(const r of await actuals(47,greedy)){const bad=clone(r);bad.tensors.push({id:'Call0SampleUniform',shape:[1],axes:['Draw'],dtype:'float64',values:[0],provenance:'phantom greedy draw',precision:8});await rejectWitness(47,greedy,bad);}
  },120_000);
  it('keeps explicit assertion failures outside the JSON fault catch',async ()=>{
    const script=String.raw`
import importlib.util, sys
from pathlib import Path
path=Path(sys.argv[1]);spec=importlib.util.spec_from_file_location('_p11b_failed_check',path)
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def broken():
    if kind=='Fault': raise m._authority.Fault('NONFINITE','assertion sentinel')
    if kind=='ValueError': raise ValueError('assertion sentinel')
    raise AssertionError('assertion sentinel')
kind,mode=sys.argv[2:];sys.argv=[str(path)]+(['--self-check'] if mode=='explicit' else [])
m._authority.cli(46 if 'iv46' in path.name else 47,broken)
`;
    // Keep the injected kind outside argv rewriting so both assertion modes
    // exercise the same failure boundary without a normal-query fallback.
    for(const chapter of [46,47])for(const kind of ['Fault','ValueError','AssertionError'])for(const mode of ['noargs','explicit']){const r=await launch(['-c',script,resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`),kind,mode]);expect(r.error).toBeUndefined();expect(typeof r.status).toBe('number');expect(r.status).not.toBe(0);expect(r.stdout.trim()).toBe('');expect(r.stderr).toContain('assertion sentinel');}
  },120_000);
});

it('rejects selected ModelP/BaseP/FinalP conflation in BOTH actual non-greedy records — SOURCE ONLY',async ()=>{
  const sample=fixture47.cases.find(s=>s.id==='non-greedy-three-probabilities')!,state={...DEFAULT_IV47,...sample.patch};
  for(const r of await actuals(47,state))for(const change of [
    (x:any)=>{x.outputs.selectedModelProbability=values(r,'Call0NextProbability')[0];},
    (x:any)=>{x.outputs.selectedTemperatureBaseProbability=r.outputs.selectedModelProbability;},
    (x:any)=>{x.outputs.selectedSamplingProbability=r.outputs.selectedTemperatureBaseProbability;},
    (x:any)=>{x.outputs.call0SelectedModelProbability=r.outputs.selectedSamplingProbability;},
  ]){const bad=clone(r);change(bad);await rejectWitness(47,state,bad);}
},120_000);

it('retains actual sampler/generation negative-zero WORD copies — SOURCE ONLY, UNRUN',async ()=>{
  const state={...DEFAULT_IV46,z0:-0,z1:-1,z2:-2,z4:-0,topK:1};
  for(const r of await actuals(46,state)){
    for(const id of ['RawZ','InputLogits','ScaledLogits','BaseZ'])expect(Object.is(values(r,id)[0],-0),id).toBe(true);
    expect(Object.is(values(r,'RawZ')[4],-0)).toBe(true);expect(Object.is(r.outputs.max,-0)).toBe(true);
    expect(transport(clone(r))).toBe(transport(r));
    const bad=clone(r);bad.tensors.find((t:any)=>t.id==='ScaledLogits').values[0]=0;
    expect(transport(bad)).not.toBe(transport(r));expect(()=>samplerCopies(bad)).toThrow();
    const removed=clone(r);removed.tensors.find((t:any)=>t.id==='FinalP').values[1]=-0;expect(()=>samplerCopies(removed)).toThrow();
  }
  for(const strategy of [0,1])for(const r of await actuals(47,{...DEFAULT_IV47,e00:-0,e01:1,u04:-0,b0:-0,b4:-0,strategy,maxNew:1})){
    expect(Object.is(values(r,'Call0E')[0],-0)).toBe(true);expect(Object.is(values(r,'Call0X')[0],-0)).toBe(true);
    expect(Object.is(values(r,'Call0U')[4],-0)).toBe(true);expect(Object.is(values(r,'Call0Bias')[4],-0)).toBe(true);
    expect(transport(clone(r))).toBe(transport(r));
    const bad=clone(r);expect(Object.is(bad.steps.find((s:any)=>s.id==='call0_readout_0_0').inputs.bias,-0)).toBe(true);bad.steps.find((s:any)=>s.id==='call0_readout_0_0').inputs.bias=0;
    expect(transport(bad)).not.toBe(transport(r));expect(()=>distributionCopies(bad,'Call0','call0',1,false)).toThrow();
  }
},120_000);
it('pins complete P11b faults only for shared published reason literals — SOURCE ONLY, UNRUN',async ()=>{
  for(const [patch,reason] of [[{text:null},'text must be an actual string, without coercion.'],[{maxNew:1.5},'maxNew must be an integer from 1 to 2.'],[{merges:0.5},'merges must be an integer from 0 to 2.']] as const)
    for(const r of await actuals(47,{...DEFAULT_IV47,...patch}))exact(r,{status:'unavailable',code:'INVALID_INPUT',reason});
  // Nonfinite direct API inputs stay outside the finite JSON transport.
  for(const bad of [NaN,Infinity,-Infinity]){unavailable(deriveIV46({...DEFAULT_IV46,z4:bad}),'NONFINITE');unavailable(deriveIV47({...DEFAULT_IV47,seed:bad}),'NONFINITE');}
},5_000);

for(const chapter of [46,47] as const)it(`IV${chapter} empty/decoded duplicate numeric CLI boundaries — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults[chapter],key=chapter===46?'z0':'e00',file=resolve(ROOT,`code/python/p11/iv${chapter}.py`),oracle=resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`);
  const wire=transport(base),field=new RegExp(`"${key}":[^,}]+`),escaped=`\\u${key.charCodeAt(0).toString(16).padStart(4,'0')}${key.slice(1)}`;
  const raws=['',wire.slice(0,-1)+`,"${escaped}":0}`,wire.replace(field,`"${key}":{"${key}":0,"${escaped}":1}`)];
  for(const raw of raws)for(const stdin of [false,true]){
    const record=JSON.parse(await python([file,stdin?'-':raw],stdin?raw:undefined));
    expect(Object.keys(record)).toEqual(['status','code','reason']);expect(record.status).toBe('unavailable');expect(record.code).toBe('INVALID_INPUT');expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
    const payload=raw,run=await launch([oracle,'--math',stdin?'-':payload],stdin?payload:undefined);
    expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);
    const report=JSON.parse(run.stdout);
    expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);expect(report.status).toBe('verification-failed');expect(report.chapter).toBe(`IV-${chapter}`);expect(report.code).toBe('INVALID_INPUT');expect(typeof report.reason).toBe('string');expect(report.reason.trim().length).toBeGreaterThan(0);
  }
},120_000);

for(const chapter of [46,47] as const)it(`IV${chapter} raw integer-token -0 canonical WORDs — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults[chapter],key=chapter===46?'z0':'e00',file=resolve(ROOT,`code/python/p11/iv${chapter}.py`),oracle=resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`);
  const raw=transport(base).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`),state=JSON.parse(raw);
  expect(Object.is(state[key],-0)).toBe(true);
  const ts=chapter===46?deriveIV46(state):deriveIV47(state);
  for(const stdin of [false,true]){
    const py=JSON.parse(await python([file,stdin?'-':raw],stdin?raw:undefined));
    for(const record of [ts,py]){
      await verify(chapter,state,record);
      expect(record.status).toBe('defined');if(record.status!=='defined')throw new Error('Expected a complete actual record.');
      structure(record);
      expect(Object.is(record.steps[0].inputs[key],-0),key).toBe(true);
    }
  }
},120_000);

for(const chapter of [46,47] as const)it(`IV${chapter} actual independent pre-conversion raw -0 capture — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults[chapter],key=chapter===46?'z0':'e00',file=resolve(ROOT,`code/python/p11/iv${chapter}.py`),oracle=resolve(ROOT,`oracle/p11/iv${chapter}_decimal.py`);
  const raw=transport(base).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`),state=JSON.parse(raw);
  expect(Object.is(state[key],-0)).toBe(true);
  const capture=String.raw`
import math, runpy, sys
from pathlib import Path
path, key, *args = sys.argv[1:]
seen = []
def capture(frame, event, arg):
    if event == "call" and frame.f_code.co_name == "mathematical_query" and Path(frame.f_code.co_filename).resolve() == Path(path).with_name("sampling_authority.py").resolve():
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
    const report=JSON.parse(await python(['-c',capture,oracle,key,'--math',stdin?'-':payload],stdin?payload:undefined));
    expect(Object.keys(report)).toContain('rawState');
  }
},5_000);
