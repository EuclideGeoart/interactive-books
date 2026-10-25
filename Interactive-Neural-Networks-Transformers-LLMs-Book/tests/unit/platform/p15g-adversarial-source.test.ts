// SOURCE ONLY — every import, capture, process, profile and assertion below is UNRUN.
import {expect,it} from 'vitest';
import {resolve} from 'node:path';
import {ROOT,launchAsync} from '../p13/a_support';
import {transport} from '../p13/float_support';
import {DEFAULT_IV65,deriveIV65} from '../../../src/parts/p15/model/iv65';
import {reliabilityState,reliabilityTrace,evaluateReliability} from '../../../src/parts/p15/model/evaluation';

const oracle=resolve(ROOT,'oracle/p15/iv65_exact.py');
async function future(args:string[],input?:string,timeout=120_000) {
 const result=await launchAsync(['-B',...args],input,ROOT,timeout,32*1024*1024);
 expect(result.error).toBeUndefined();expect(result.signal).toBeNull();
 expect(result.status,result.stderr).toBe(0);expect(result.stderr).toBe('');
 return result.stdout.trim();
}
const loader=String.raw`
import importlib.util,json,sys
from pathlib import Path
from types import FunctionType,CodeType
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve()
def load(name,relative):
 path=root/relative
 spec=importlib.util.spec_from_file_location(name,path)
 module=importlib.util.module_from_spec(spec)
 sys.modules[name]=module
 spec.loader.exec_module(module)
 return module
`;
const canonical=loader+String.raw`
c=load('_iv65_h_canonical','code/python/p15/iv65.py')
r=c._reference
s=r._support
`;
const independent=String.raw`
d=load('_iv65_h_independent','oracle/p15/iv65_exact.py')
a=d._a
`;
async function probe(body:string,optimized=false,input?:string,timeout=120_000) {
 return await future([...(optimized?['-O']:[]),'-c',canonical+body,ROOT],input,timeout);
}
const reportKeys=['status','chapter','scope','frames','tensors','outputs','texts'];

// PROVISIONAL owner measurement ceilings: 3h child/3h5m test; review after both full completions.
for(const producer of ['TS','Python']) {
it(`admits actual ${producer} DEFAULT independently before whole-binding2 and mutation3 — UNRUN`,async()=>{
 let wire:string;
 if(producer==='TS') {
  const state={...DEFAULT_IV65},record=deriveIV65(state);
  wire=transport({state,record});
 } else {
  // The separate producer process has no independent-authority import or numerical gold.
  wire=await probe(String.raw`
state=dict(c.DEFAULT_IV65)
record=c.derive_iv65(state)
if any('/oracle/' in str(getattr(m,'__file__','')) for m in tuple(sys.modules.values()) if m is not None):
 raise AssertionError('Independent code entered the canonical capture.')
print(json.dumps(dict(state=state,record=record),allow_nan=False))
`);
 }
  const ordinary=JSON.parse(await future([oracle,'--verify','-'],wire));
  expect(Object.keys(ordinary)).toEqual(reportKeys);
  expect(ordinary.status).toBe('verified');expect(ordinary.chapter).toBe('IV-65');
  expect(ordinary.scope).toBe('complete-ordered-public-record');
  // shortcut: exhaustive leaf mutations are limited to these two ordinary roots; extend only for a new public protocol.
  const checked=await probe(independent+String.raw`
packet=d.strict_json(sys.stdin.read())
state,record=packet['state'],packet['record']
assert d.check_whole_binding.__code__.co_argcount == 2
assert d.check_public_mutation.__code__.co_argcount == 3
before=json.dumps(packet,allow_nan=False)
report=d.check_whole_binding(state,record)
calls=[]
def mutate(clone):
 if not __debug__:raise RuntimeError('Explicit H mutation refuses -O.')
 assert clone is not record and clone['steps'] is not record['steps']
 calls.append(True)
 clone['steps'][0]['label']+=' altered by H'
assert mutate.__code__.co_argcount == 1
d.check_public_mutation(state,record,mutate)
assert calls == [True] and json.dumps(packet,allow_nan=False) == before
print(json.dumps(report,allow_nan=False))
`,false,wire,10_800_000);
  expect(JSON.parse(checked)).toEqual(ordinary);
},11_100_000);
}

it('pins real declaring objects and hostile-cwd cold/warm closures with zero implicit check CODE calls — UNRUN',async()=>{
 await future(['-c',loader+String.raw`
import os,tempfile
os.chdir(tempfile.gettempdir())
assert Path.cwd()!=root
events={}
def observe(frame,event,arg):
 if not __debug__:raise RuntimeError('Explicit H observer refuses -O.')
 if event=='call':events[id(frame.f_code)]=frame.f_code
sys.setprofile(observe)
try:
 c=load('_iv65_h_canonical','code/python/p15/iv65.py')
 r=c._reference
 s=r._support
 # A second actual entry import must legitimately reuse the canonical helper/support.
 second=load('_iv65_h_second','code/python/p15/iv65.py')
 rn=load('book_iv_oracle_p13_generalization_authority','oracle/p13/generalization_authority.py')
 tr=load('book_iv_oracle_p15_decoder_authority','oracle/p15/decoder_authority.py')
 readonly=[(m,tuple(vars(m).items())) for m in (rn,tr)]
 d=load('_iv65_h_independent','oracle/p15/iv65_exact.py')
 a=d._a
 assert second._reference is r and second._reference._support is s
 assert c._load_reference() is r and r._load_support() is s
 assert d._load_authority() is a and a._support() is tr and tr._GENERIC is rn
 for module,namespace in readonly:
  assert tuple(vars(module)) == tuple(k for k,v in namespace)
  assert all(vars(module)[k] is v for k,v in namespace)
 for module,relative in ((c,'code/python/p15/iv65.py'),(r,'code/python/p15/evaluation_reference.py'),
                         (s,'code/python/p15/decoder_reference.py'),(d,'oracle/p15/iv65_exact.py'),
                         (a,'oracle/p15/evaluation_authority.py'),(rn,'oracle/p13/generalization_authority.py'),
                         (tr,'oracle/p15/decoder_authority.py')):
  assert Path(module.__file__).resolve()==root/relative
  for function in vars(module).values():
   if type(function) is FunctionType and function.__module__==module.__name__:
    assert function.__globals__ is vars(module)
    assert Path(function.__code__.co_filename).resolve()==root/relative
 assert c.reliability_state is r.reliability_state
 assert c.reliability_trace is r.reliability_trace is s.decoder_trace
 assert c.NumericalFault is r.NumericalFault is s.NumericalFault
 assert d.Fault is a.Fault is rn.Fault
 assert a.InputFault.__bases__ == a.ModeledInputFault.__bases__ == (rn.Fault,)
 assert d.RequestFault.__bases__ == (rn.Fault,)
 for function,arity in ((c.run,0),(r._first,2),(r._project,3),(r.evaluate_reliability,3),
                        (d.verify_record,2),(d.check_whole_binding,2),(d.check_public_mutation,3),
                        (a.verify,2),(a._project,4)):
  assert function.__code__.co_argcount==arity
 assert r._tensor.__defaults__==('float64',) and a._project.__defaults__==(False,)
 captured=c.derive_iv65(dict(c.DEFAULT_IV65))
 assert captured['status']=='defined'
 assert d.verify_record(dict(c.DEFAULT_IV65),json.loads(json.dumps(captured)))['status']=='verified'
 fault=c.derive_iv65({})
 assert d.verify_record({},dict(fault))['status']=='verified-expected-fault'
 try:d.verify_record(dict(c.DEFAULT_IV65),{})
 except d.Fault as error:assert type(error) is d.Fault and error.code=='INVALID_WITNESS'
 else:raise AssertionError('The ordinary grader must remain active.')
finally:sys.setprofile(None)
# Compare actual code identities, including nested check hooks, never substituted counters.
checks=[]
for module in (c,second,r,s,d,a,rn,tr):
 for name,function in vars(module).items():
  if type(function) is FunctionType and (name.startswith('check_') or name.startswith('_check_') or name=='source_self_check'):
   pending=[function.__code__]
   while pending:
    code=pending.pop();checks.append(code)
    pending.extend(child for child in code.co_consts if type(child) is CodeType)
assert not any(actual is code for actual in events.values() for code in checks)
project={Path(m.__file__).resolve() for m in tuple(sys.modules.values()) if m is not None
         and isinstance(getattr(m,'__file__',None),str) and Path(m.__file__).resolve().is_relative_to(root)
         and Path(m.__file__).suffix=='.py'}
assert project=={root/p for p in ('code/python/p15/iv65.py','code/python/p15/evaluation_reference.py',
 'code/python/p15/decoder_reference.py','oracle/p15/iv65_exact.py','oracle/p15/evaluation_authority.py',
 'oracle/p13/generalization_authority.py','oracle/p15/decoder_authority.py')}
`,ROOT]);
},150_000);

it('observes the real final dispatch and injects inside unchanged first-check frames — UNRUN',async()=>{
 await probe(independent+String.raw`
from contextlib import redirect_stderr,redirect_stdout
from io import StringIO
parents=(c.source_self_check,r.source_self_check,d.source_self_check,d.check_public_contracts)
checkcodes=[f.__code__ for m in (c,r,d,a) for name,f in vars(m).items()
            if type(f) is FunctionType and (name.startswith('check_') or name.startswith('_check_') or name=='source_self_check')]
edges=[]
def observe(frame,event,arg):
 if not __debug__:raise RuntimeError('Explicit H dispatch observer refuses -O.')
 if event=='call' and frame.f_back is not None:
  for parent in parents:
   if frame.f_back.f_code is parent.__code__:edges.append((parent,frame.f_code))
sys.setprofile(observe)
try:
 with redirect_stderr(StringIO()),redirect_stdout(StringIO()):
  c.source_self_check();d.source_self_check()
finally:sys.setprofile(None)
for parent,children in (
 (c.source_self_check,(r.source_self_check,c.check_parser,c.check_faults,c.check_public_root,c.check_once_capture,c.check_cli,c.check_loader,c.check_loader_staging,c.check_loader_rollback)),
 (r.source_self_check,(r.check_mechanism,r.check_guards_and_words,r.check_storage_and_capture,r.check_public,r.check_trace)),
 (d.source_self_check,(a.check_primitives,a.check_raw_guards,a.check_hand_anchors,d.check_json_contract,d.check_parser_identity,d.check_declaring_identity,d.check_cli_contract,d.check_cache_contract,d.check_public_contracts))):
 actual=[code for caller,code in edges if caller is parent and any(code is actual for actual in checkcodes)]
 assert len(actual)==len(children) and all(code is f.__code__ for code,f in zip(actual,children))
assert sum(caller is d.check_public_contracts and code is a.check_public_guards.__code__ for caller,code in edges)==1
class CanonicalSubtype(c.NumericalFault):pass
class IndependentSubtype(a.InputFault):pass
for aggregate,first,chain,markers in (
 (c.source_self_check,r.check_mechanism,(r.source_self_check,c.source_self_check),
  (c.NumericalFault('INVALID_INPUT','known'),c.NumericalFault('UNKNOWN','unknown'),CanonicalSubtype('INVALID_INPUT','subtype'),MemoryError('resource'),KeyboardInterrupt('interrupt'))),
 (d.source_self_check,a.check_primitives,(d.source_self_check,),
  (a.InputFault('NONFINITE','p0','finite-number'),a.Fault('INVALID_WITNESS','oracle'),IndependentSubtype('NONFINITE','p0','finite-number'),MemoryError('resource'),KeyboardInterrupt('interrupt')))):
 saved=first.__code__
 for marker in markers:
  entered=[]
  def inject(frame,event,arg):
   if not __debug__:raise RuntimeError('Explicit H first-check injection refuses -O.')
   if event=='call' and frame.f_code is saved:
    entered.append(frame.f_code)
    caller=frame.f_back
    for expected in chain:
     assert caller.f_code is expected.__code__;caller=caller.f_back
    raise marker
  sys.setprofile(inject)
  try:
   aggregate()
  except BaseException as error:
   assert error is marker and entered==[saved]
   trace=error.__traceback__;frames=[]
   while trace is not None:frames.append(trace.tb_frame.f_code);trace=trace.tb_next
   assert any(code is saved for code in frames)
  else:raise AssertionError('A real first-check failure was swallowed.')
  finally:sys.setprofile(None)
  assert first.__code__ is saved
`);
},150_000);

it('refuses explicit checks eagerly under -O while ordinary verification still grades — UNRUN',async()=>{
 const packet=transport({state:{...DEFAULT_IV65},record:deriveIV65(DEFAULT_IV65)});
 await probe(independent+String.raw`
packet=d.strict_json(sys.stdin.read())
if d.verify_record(packet['state'],packet['record'])['status']!='verified':raise AssertionError('Optimized verifier inactive.')
packet['record']['steps'][0]['label']+=' altered'
try:d.verify_record(packet['state'],packet['record'])
except d.Fault as error:
 if type(error) is not d.Fault or error.code!='INVALID_WITNESS':raise
else:raise AssertionError('Optimized grader accepted altered metadata.')
if c.derive_iv65({})['status']!='unavailable':raise AssertionError('Optimized canonical guard inactive.')
functions=[]
for module in (c,r,d,a):
 for name,function in vars(module).items():
  if type(function) is FunctionType and function.__module__==module.__name__ and (name.startswith('check_') or name.startswith('_check_') or name=='source_self_check'):
   functions.append(function)
for function in functions:
 try:function(*([None]*function.__code__.co_argcount))
 except RuntimeError as error:
  if '-O' not in str(error) and 'optimized' not in str(error):raise
  tail=error.__traceback__
  while tail.tb_next is not None:tail=tail.tb_next
  if tail.tb_frame.f_code is not function.__code__:raise AssertionError('Refusal reached downstream work.')
 else:raise AssertionError('Explicit check did not refuse optimized Python.')
`,true,packet);
},150_000);

it('retains strict CLI/parser origins including G-JSON-1 real stdlib replay identity — UNRUN',async()=>{
 await probe(independent+String.raw`
from contextlib import redirect_stderr,redirect_stdout
from io import StringIO
# Reuse the actual guarded finite parser and CLI cases; no second synthetic CLI framework.
with redirect_stderr(StringIO()),redirect_stdout(StringIO()):
 c.check_parser();c.check_cli()
 d.check_json_contract();d.check_parser_identity();d.check_cli_contract()
original=c._JSON_DECODE
replays=[]
for text in ('{','NaN'):
 try:original(text)
 except BaseException as error:replays.append(error)
 else:raise AssertionError('A real stdlib/local parser failure was required.')
assert type(replays[0]) is c._JSON_ERROR and type(replays[1]) is c._JsonInputError
for marker in replays:
 def replay(text):
  if not __debug__:raise RuntimeError('Explicit H parser replay refuses -O.')
  raise marker
 try:
  c._JSON_DECODE=replay
  try:c.strict_json('{}')
  except BaseException as error:assert error is marker
  else:raise AssertionError('A replayed old origin was normalized as this invocation.')
 finally:c._JSON_DECODE=original
assert c._JSON_DECODE is c._JSON_DECODE_ORIGINAL
`);
},150_000);

it('uses actual loaders for owned rollback and preserves replacements, deletion, None and readonly incumbents — UNRUN',async()=>{
 await probe(independent+String.raw`
c.check_loader();c.check_loader_staging();c.check_loader_rollback()
d.check_declaring_identity();d.check_cache_contract()
names=('book_iv_oracle_p15_iv65_evaluation_authority','book_iv_oracle_p13_generalization_authority','book_iv_oracle_p15_decoder_authority')
originals={name:sys.modules[name] for name in names}
certificate=d._AUTHORITY_CERT
for preexisting in (False,True):
 for target in names:
  for mutation in ('keep','replace','none','delete'):
   replacement,marker=object(),MemoryError('H owned rollback')
   for name in names:sys.modules.pop(name,None)
   if preexisting:
    for name in names[1:]:sys.modules[name]=originals[name]
   incumbent_namespaces=[(sys.modules[name],tuple(vars(sys.modules[name]).items())) for name in names[1:] if name in sys.modules]
   d._AUTHORITY_CERT=None
   entered=[]
   def inject(frame,event,arg):
    if not __debug__:raise RuntimeError('Explicit H rollback injection refuses -O.')
    if event=='return' and frame.f_globals.get('__name__')==a.__name__:
     actual=frame.f_globals.get('_load_support')
     if type(actual) is FunctionType and frame.f_code is actual.__code__:
      entered.append(frame.f_code)
      if mutation=='replace':sys.modules[target]=replacement
      elif mutation=='none':sys.modules[target]=None
      elif mutation=='delete':sys.modules.pop(target,None)
      raise marker
   sys.setprofile(inject)
   try:
    d._load_authority()
   except BaseException as error:assert error is marker and len(entered)==1
   else:raise AssertionError('The real support completion did not reach the injection.')
   finally:sys.setprofile(None)
   for name in names:
    if name==target and mutation in ('replace','none'):
     assert name in sys.modules and sys.modules[name] is (replacement if mutation=='replace' else None)
    elif preexisting and name in names[1:] and not (name==target and mutation=='delete'):
     assert sys.modules[name] is originals[name]
    else:assert name not in sys.modules
   for module,namespace in incumbent_namespaces:
    assert tuple(vars(module))==tuple(k for k,v in namespace)
    assert all(vars(module)[k] is v for k,v in namespace)
   for name in names:sys.modules[name]=originals[name]
   d._AUTHORITY_CERT=certificate
assert d._load_authority() is a
`);
},150_000);

it('consumes six ordinary indexed reads before downstream/callbacks and preserves raw precedence — UNRUN',async()=>{
 await probe(String.raw`
r.check_guards_and_words();r.check_storage_and_capture();c.check_once_capture()
original=s._storage
reads=[]
class Indexed:
 def __init__(self,array):
  if not __debug__:raise RuntimeError('Explicit H indexed wrapper refuses -O.')
  self.array=array
 def __getitem__(self,index):
  if not __debug__:raise RuntimeError('Explicit H indexed read refuses -O.')
  word=self.array[index]
  reads.append(index)
  return word
def storage(values,rows,cols):
 if not __debug__:raise RuntimeError('Explicit H ordinary storage hook refuses -O.')
 actual=original(values,rows,cols)
 assert type(actual) is s.np.ndarray and actual.shape==(1,6,1)
 return Indexed(actual)
expected=[(0,i,0) for i in range(6)]
collector=c.reliability_trace()
value=dict(c.DEFAULT_IV65)
class Observer:
 def add(self,identifier,label,equation,explanation,inputs,outputs):
  if not __debug__:raise RuntimeError('Explicit H callback refuses -O.')
  assert reads==expected
  value['p0']=0.0
  collector.add(identifier,label,equation,explanation,inputs,outputs)
def downstream(frame,event,arg):
 if not __debug__:raise RuntimeError('Explicit H downstream observer refuses -O.')
 if event=='call' and any(frame.f_code is f.__code__ for f in (r._finite,r._fold,r._bins,r._leave_one_out)):
  assert reads==expected
try:
 s._storage=storage;sys.setprofile(downstream)
 result=r.evaluate_reliability(value,Observer(),'actual')
finally:
 sys.setprofile(None);s._storage=original
assert reads==expected and result['state']['p0']==.75 and value['p0']==0.0
assert type(result['state']) is s._FrozenDict
assert r.reliability_state(result['state'])==result['state']
assert collector.steps[0]['id']=='actual_raw'
for bad,field,code in ((dict(c.DEFAULT_IV65,p0=2,blend=float('inf')),'blend','NONFINITE'),
                       (dict(c.DEFAULT_IV65,p0=2,p5=1<<2048),'p5','NONFINITE'),
                       (dict(c.DEFAULT_IV65,p0=(1<<53)+1),'p0','INVALID_INPUT')):
 try:r._first(bad,'!')
 except c.NumericalFault as error:assert type(error) is c.NumericalFault and error.code==code and field in error.reason
 else:raise AssertionError('All raw finite guards must precede domain/prefix.')
`);
 const descriptors:string[]=[],value={...DEFAULT_IV65,p0:NaN};
 Object.defineProperty(value,'blend',{get(){throw Error('getter must not execute');},enumerable:true});
 const observed=new Proxy(value,{getOwnPropertyDescriptor(target,key){descriptors.push(String(key));return Reflect.getOwnPropertyDescriptor(target,key);}});
 expect(()=>reliabilityState(observed)).toThrow('state.blend must be an own data field, not an accessor.');
 expect(descriptors).toEqual(Object.keys(DEFAULT_IV65));
 const trace=reliabilityTrace();
 expect(()=>evaluateReliability({...DEFAULT_IV65,p0:2,blend:Infinity},trace,'!')).toThrow('state.blend must be an actual finite number.');
 expect(trace.steps).toEqual([]);expect(trace.outputs).toEqual({});
 const marker=new RangeError('trusted callback identity');
 const observer={...reliabilityTrace(),add(){throw marker;}};
 try {evaluateReliability(DEFAULT_IV65,observer,'actual');throw Error('Expected callback failure.');}
 catch(error){expect(error).toBe(marker);}
},150_000);
