// SOURCE ONLY. Every import/capture/process/profile/assertion is UNRUN under the FluxGeo hold.
import {expect,it} from 'vitest';
import {resolve} from 'node:path';
import {ROOT,launchAsync} from '../p13/a_support';
import {clone,transport} from '../p13/float_support';
import {DEFAULT_IV66,deriveIV66} from '../../../src/parts/p15/model/iv66';
import {capstoneTrace,evaluateCapstone} from '../../../src/parts/p15/model/capstone';
import {evaluateIV39} from '../../../src/parts/p09/model/iv39';
const oracle=resolve(ROOT,'oracle/p15/iv66_exact.py');
const rootPolicy=process.env.IV66_DEFAULT_ROOT_POLICY??'bounded';
if(rootPolicy!=='bounded'&&rootPolicy!=='exhaustive')throw new Error('IV66_DEFAULT_ROOT_POLICY must be bounded or exhaustive');
async function future(args:string[],input?:string,timeout=600_000){
 const result=await launchAsync(['-B',...args],input,ROOT,timeout);
 expect(result.error).toBeUndefined();expect(result.signal).toBeNull();expect(result.status,result.stderr).toBe(0);expect(result.stderr).toBe('');return result.stdout.trim();
}
const loader=String.raw`
import importlib.util,json,sys,os,tempfile
from pathlib import Path
from types import CodeType,FunctionType,ModuleType
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve()
os.chdir(tempfile.gettempdir())
def need(condition,message='H acceptance assertion'):
 if not condition:raise AssertionError(message)
def load(name,relative):
 path=root/relative
 spec=importlib.util.spec_from_file_location(name,path)
 module=importlib.util.module_from_spec(spec)
 sys.modules[name]=module
 spec.loader.exec_module(module)
 return module
def children(code):
 yield code
 for child in code.co_consts:
  if type(child) is CodeType:yield from children(child)
def check_codes(module):
 result=set()
 for name,function in vars(module).items():
  if (name.startswith('check_') or name.endswith('_self_check') or name=='self_check') and type(function) is FunctionType:
   result.update(children(function.__code__))
 return result
`;
const canonical=String.raw`
c=load('_iv66_h_canonical','code/python/p15/iv66.py')
r=c._reference
s=r._support
`;
const independent=String.raw`
d=load('_iv66_h_independent','oracle/p15/iv66_exact.py')
a=d._a
`;
const boundedRoot=String.raw`
from copy import deepcopy
def bounded_root(state,record):
 if not __debug__:raise RuntimeError('IV66 explicit checks require assertions; remove -O.')
 report=d.verify_record(state,record)
 need(state==a.DEFAULT_STATE and (report['frames'],report['tensors'],report['outputs'],report['texts'])==(317,257,1309,80))
 need(sum(len(tensor['values']) for tensor in record['tensors'])==1157 and len(record['texts']['nativeIds'])==36)
 expected,helper,fault=a._public_expected(state,record)
 need(helper is None and fault is None)
 keys=list(expected)
 probes,value_zero,word_zero,public_paths=[((),expected)],None,None,[]
 while probes:
  path,value=probes.pop()
  if type(value) is dict:
   probes.extend((path+(key,),child) for key,child in value.items())
   continue
  if type(value) is list:
   probes.extend((path+(index,),child) for index,child in enumerate(value))
   continue
  if type(value) is float:
   replacement=0.0 if value!=0 else 1.0
   if value==0 and word_zero is None:word_zero=path
  elif type(value) is int:
   replacement=0 if value!=0 else 1
   if value==0 and value_zero is None:value_zero=path
  elif type(value) is bool:replacement=not value
  elif type(value) is str:replacement=value+' changed'
  else:continue
  surface=tuple(key for key in path if type(key) is str)
  if len(public_paths)<32 and not any(previous[0]==surface for previous in public_paths):
   public_paths.append((surface,path,replacement))
 need(value_zero is not None and word_zero is not None)
 decoder=a._support()['book_iv_oracle_p15_decoder_authority']
 flipped=0.0 if decoder.negative(a._at(expected,word_zero)) else -0.0
 paths=[('outputs','lastLogit'),('outputs','lastProbability'),('texts','nativeIds',0),('steps',0,'label')]
 for index,tensor in enumerate(expected['tensors']):
  if tensor['id'] in ('capstone_NativeArguments0','capstone_forward0_block1_NativeArguments','capstone_forward0_Logits','capstone_Raw'):
   paths.append(('tensors',index,'values',0))
 root_paths=[]
 for path in paths:
  value=a._at(expected,path)
  root_paths.append((path,value+' changed' if type(value) is str else 0.0 if value!=0 else 1.0))
 need(len(keys)==5 and len(public_paths)==32 and len(root_paths)==8)
 del expected,report,decoder
 count=0
 def check(mutate):
  nonlocal count
  d.verify_record(state,record)
  d.check_public_mutation(state,record,mutate)
  count+=1
 for key in keys:check(lambda clone:clone.pop(key))
 check(lambda clone:clone.update(__extra_field__=0))
 for _,path,replacement in public_paths:check(lambda clone:a._replace(clone,path,replacement))
 d.verify_record(state,record)
 clone=deepcopy(record);a._replace(clone,value_zero,-0.0)
 d.verify_record(state,clone)
 check(lambda clone:a._replace(clone,word_zero,flipped))
 for path,replacement in root_paths:check(lambda clone:a._replace(clone,path,replacement))
 need(count==47,'Expected 47 successful strict public mutation rejections.')
`;
async function probe(body:string,input?:string,optimized=false,timeout=600_000){return await future([...(optimized?['-O']:[]),'-c',loader+body,ROOT],input,timeout);}
type Packet={state:any;record:any};
function numerical(state:any,prefix?:string):Packet{
 if(prefix===undefined)return{state,record:deriveIV66(state)};
 const tr=capstoneTrace(),result=evaluateCapstone(state,tr,prefix);
 return{state:{helper:'evaluateCapstone',value:state,prefix},record:{result,trace:{outputs:tr.outputs,steps:tr.steps}}};
}
const forced={...DEFAULT_IV66,text:'aa',merges:2};
const call=(id:string,inputs:any={},outputs:any={})=>({id,label:'Actual H trace',equation:'copy actual values',explanation:'Retain original word and key order.',inputs,outputs});
function tracePacket():Packet{
 const calls=[call('Large',{'10':1000000000000000100,'2':-0,'01':-1e300,'4294967295':Number.MAX_VALUE},{x:-0,big:1e300}),call('_',{},JSON.parse('{"proto__":1}')),call('a_b',{}, {c:2}),call('a',{}, {b_c:3})];
 const tr=capstoneTrace();for(const f of calls)tr.add(f.id,f.label,f.equation,f.explanation,f.inputs,f.outputs);
 return{state:{helper:'capstoneTrace',calls},record:{outputs:tr.outputs,steps:tr.steps}};
}
async function ordinary(wire:string){const report=JSON.parse(await future([oracle,'--verify','-'],wire));expect(report.chapter).toBe('IV-66');expect(report.status).toMatch(/^verified(?:-helper)?$/);return report;}

const specs=[{value:{...DEFAULT_IV66}},{value:forced},{value:{...DEFAULT_IV66},prefix:'Actual'},{value:forced,prefix:'Actual'}];
for(const backend of ['Node','canonical']){
 it.each(specs)('admits actual '+backend+' default/67-leaf root/helper [packet %#] FIRST, then hooks the SAME supplied record — UNRUN',async(spec)=>{
  const wire=backend==='Node'?transport(numerical(spec.value,spec.prefix)):await probe(canonical+String.raw`
request=c.strict_json(sys.stdin.read())
value=request['value']
if 'prefix' in request:
 tr=c.capstone_trace();result=c.evaluate_capstone(value,tr,request['prefix'])
 state=dict(helper='evaluateCapstone',value=value,prefix=request['prefix'])
 record=dict(result=result,trace=dict(outputs=tr.outputs,steps=tr.steps))
else:
 state=value;record=c.derive_iv66(value)
need(not any('/oracle/' in str(getattr(m,'__file__','')) for m in tuple(sys.modules.values()) if m is not None),'Canonical capture must own its leaves.')
print(json.dumps(dict(state=state,record=record),allow_nan=False))
`,transport(spec));
  const report=await ordinary(wire); // Original canonical wire is admitted BEFORE Node can respell it.
  const full=spec.value.text==='ab'&&spec.prefix===undefined;
  if(full)console.info(`IV66 ${backend} default-root policy: ${rootPolicy}; ${rootPolicy==='bounded'?'dense direct comparisons deferred (11,908 previously enumerated per producer; not run)':'original exhaustive hook requested; completion not yet established'}`);
  await probe(independent+String.raw`
p=d.strict_json(sys.stdin.read());state,record=p['state'],p['record']
before=json.dumps(p,allow_nan=False)
need(d.check_whole_binding.__code__.co_argcount==2 and d.check_public_mutation.__code__.co_argcount==3)
d.verify_record(state,record)
`+(full?(rootPolicy==='exhaustive'?'d.check_whole_binding(state,record)\n':boundedRoot+'bounded_root(state,record)\n'):'')+String.raw`
touched=[]
def mutate(copy):
 if not __debug__:raise RuntimeError('H explicit mutation refuses -O.')
 need(copy is not record)
 touched.append(True)
 if 'result' in copy:copy['result']['texts']['nativePolicy']+=' H mutation'
 else:copy['steps'][0]['label']+=' H mutation'
d.check_public_mutation(state,record,mutate)
need(touched==[True] and json.dumps(p,allow_nan=False)==before,'Actual baseline must remain unchanged.')
print('same supplied record')
`,wire,false,full&&rootPolicy==='bounded'?5_400_000:undefined);
  expect(report.scope).toBe(spec.prefix?'complete-ordered-public-helper':'complete-ordered-public-record');
 },6_000_000);
}
for(const backend of ['Node','canonical']){
 it('admits actual '+backend+' trace FIRST, then hooks the SAME supplied record — UNRUN',async()=>{
  const p=tracePacket();
  const wire=backend==='Node'?transport(p):await probe(canonical+String.raw`
state=c.strict_json(sys.stdin.read())
need(list(state)==['helper','calls'] and state['helper']=='capstoneTrace')
tr=c.capstone_trace()
for frame in state['calls']:
 need(list(frame)==['id','label','equation','explanation','inputs','outputs'])
 tr.add(frame['id'],frame['label'],frame['equation'],frame['explanation'],frame['inputs'],frame['outputs'])
need(not any('/oracle/' in str(getattr(m,'__file__','')) for m in tuple(sys.modules.values()) if m is not None),'Canonical trace capture must be separate from authority.')
print(json.dumps(dict(state=state,record=dict(outputs=tr.outputs,steps=tr.steps)),allow_nan=False))
`,transport(p.state));
  await ordinary(wire); // Admit the original PROCESS wire before any Node respelling or mutation.
  await probe(independent+String.raw`
import math
p=d.strict_json(sys.stdin.read());state,record=p['state'],p['record']
before=json.dumps(p,allow_nan=False)
d.verify_record(state,record);d.check_whole_binding(state,record)
need(list(record['steps'][0]['inputs'])==['2','10','01','4294967295'])
need(math.copysign(1,record['steps'][0]['inputs']['2'])==-1)
need('__proto__' not in record['outputs'] and record['outputs']['a_b_c']==3)
touched=[]
def mutate(copy):
 if not __debug__:raise RuntimeError('H explicit WORD-zero mutation refuses -O.')
 need(copy is not record)
 touched.append(True)
 copy['steps'][0]['inputs']['2']=0.0
d.check_public_mutation(state,record,mutate)
need(touched==[True] and json.dumps(p,allow_nan=False)==before,'WORD-zero mutation must leave the SAME supplied baseline intact.')
`,wire);
 },6_000_000);
}

it('pins hostile-cwd cold/warm SIX/SEVEN-file identities, declaring globals/classes and the genuine39 wrapper exception — UNRUN',async()=>{
 await probe(canonical+independent+String.raw`
second=load('_iv66_h_second','code/python/p15/iv66.py')
need(second._reference is r and c._load_reference() is r)
need(d._load_authority() is a and a._support() is a._support())
canonical_files=[(c,'code/python/p15/iv66.py'),(r,'code/python/p15/capstone_reference.py'),(s,'code/python/p15/decoder_reference.py'),(r._codec,'code/python/p09/iv39.py'),(r._bpe,'code/python/p09/bpe_reference.py'),(r._token,'code/python/p09/token_reference.py')]
need(len(canonical_files)==6)
for module,relative in canonical_files:
 need(Path(module.__file__).resolve()==root/relative)
 for name,function in vars(module).items():
  if type(function) is FunctionType and function.__module__==module.__name__:
   actual=function.__wrapped__ if module is r._codec and name=='derive_iv39' else function
   need(actual.__globals__ is vars(module) and Path(actual.__code__.co_filename).resolve()==root/relative)
wrapped=r._codec.derive_iv39
need(wrapped.__globals__ is vars(r._token) and wrapped.__closure__[0].cell_contents is wrapped.__wrapped__)
need(Path(wrapped.__code__.co_filename).resolve()==root/'code/python/p09/token_reference.py')
need(c.capstone_trace is r.capstone_trace is s.decoder_trace and c.CapstoneFault is r.CapstoneFault)
need(r.CapstoneFault.__bases__==(s.NumericalFault,) and c._JsonInputError.__bases__==(ValueError,))
for name,module in zip(c._CACHE_NAMES,(r,s,r._codec)):need(sys.modules[name] is module)
for child in (r._bpe,r._token):
 name=child.__name__;present,old=name in sys.modules,sys.modules.get(name)
 try:
  sys.modules[name]=None;r._dependencies_identity()
 finally:
  if present:sys.modules[name]=old
  else:sys.modules.pop(name,None)
items=d.source_inventory();need(len(items)==7 and len({item['path'] for item in items})==7)
for item in items:
 module=item['module'];need(sys.modules[item['slot']] is module and Path(module.__file__).resolve()==Path(item['path']))
 for function in vars(module).values():
  if type(function) is FunctionType and function.__module__==module.__name__:need(function.__globals__ is vars(module))
modules=a._support();need(modules['utf8_authority'].Fault is not modules['book_iv_oracle_p13_generalization_authority'].Fault)
need(a.Fault is not modules['utf8_authority'].Fault and d.RequestFault.__bases__==(a.Fault,))
for f,n in ((c.run,0),(r._first,2),(r._project,3),(r.evaluate_capstone,3),(d.verify_record,2),(d.check_whole_binding,2),(d.check_public_mutation,3),(a.verify,2),(a.check_whole_binding,2),(a.check_public_mutation,3)):
 need(f.__code__.co_argcount==n)
need(d.cli.__code__.co_argcount==1 and d.cli.__code__.co_kwonlyargcount==1)
readonly=[(module,tuple(vars(module).items())) for module in (s,r._codec,r._bpe,r._token,*modules.values())]
r._dependencies_identity();a._support()
for module,namespace in readonly:
 need(tuple(vars(module))==tuple(k for k,v in namespace) and all(vars(module)[k] is v for k,v in namespace),'Readonly source may not be stamped.')
`);
});

it('profiles actual code identities: ordinary import/state/helper/root/fault/CLI call zero checks; REAL aggregates traverse the declared graph — UNRUN',async()=>{
 await probe(String.raw`
events=set()
def profile(frame,event,arg):
 if not __debug__:raise RuntimeError('H explicit profile refuses -O.')
 if event=='call':events.add(frame.f_code)
sys.setprofile(profile)
try:
`+canonical.split('\n').filter(Boolean).map(l=>' '+l).join('\n')+'\n'+independent.split('\n').filter(Boolean).map(l=>' '+l).join('\n')+String.raw`
 from contextlib import redirect_stdout
 from io import StringIO
 state=dict(c.DEFAULT_IV66);c.capstone_state(state)
 c.evaluate_capstone(state,c.capstone_trace(),'ordinary')
 record=c.derive_iv66(state);d.verify_record(state,json.loads(json.dumps(record)))
 d.verify_record({},dict(c.derive_iv66({})))
 sys.argv=['iv66.py','{}']
 with redirect_stdout(StringIO()):need(c.run()==0)
 with redirect_stdout(StringIO()):need(d.cli(['--verify','{"state":{},"record":{}}'])==1)
finally:sys.setprofile(None)
all_modules=(c,r,d,a,*a._support().values())
forbidden=set().union(*(check_codes(m) for m in all_modules))
need(not any(code in forbidden for code in events),'Ordinary paths called explicit check code.')
entry_order=['check_parser','check_faults_and_binding','check_ordinary_paths','check_cli','check_loader_identity','check_loader_staging','check_loader_rollback']
helper_order=['check_hand_anchors','check_guards_and_codec','check_storage_and_capture','check_public_binding','check_projection_capture','check_source_identity','check_loader_preflight','check_once_capture']
first_order=['check_raw_guards','check_integer_anchors','check_hand_anchors','check_native_contract','check_adopted_codec','check_public_contract','check_factory_boundaries','check_invocation_provenance','check_fault_identity']
pinned=[(f,f.__code__) for m in (c,r,d,a) for f in vars(m).values() if type(f) is FunctionType and f.__module__==m.__name__]
edges=[
 (c.source_self_check.__code__,len(entry_order)+1,False,[]),
 (r.source_self_check.__code__,len(helper_order),False,[]),
 (d.source_self_check.__code__,2,False,[]),
 (d.check_first_sources.__code__,len(first_order)+4,True,[]),
]
def profile_edges(frame,event,arg):
 if not __debug__:raise RuntimeError('H explicit profile refuses -O.')
 if event!='call':return
 parent=None if frame.f_back is None else frame.f_back.f_code
 for owner,limit,checks_only,observed in edges:
  # One overflow edge preserves failure without retaining an unbounded call history.
  if parent is owner and (not checks_only or frame.f_code in forbidden) and len(observed)<=limit:
   observed.append(frame.f_code)
sys.setprofile(profile_edges)
try:c.source_self_check();d.source_self_check()
finally:sys.setprofile(None)
need(edges[0][3]==[r.source_self_check.__code__]+[getattr(c,n).__code__ for n in entry_order])
need(edges[1][3]==[getattr(r,n).__code__ for n in helper_order])
need(edges[2][3]==[d.check_first_sources.__code__,d.check_source_identity.__code__])
actual=edges[3][3]
need(actual==[getattr(a,n).__code__ for n in first_order]+[d.check_json_contract.__code__,d.check_json_replays.__code__,d.check_cli_contract.__code__,d.check_cache_contract.__code__])
need(all(f.__code__ is code for f,code in pinned),'Real aggregates/checks must not be replaced by stubs.')
`);
},1_500_000);

it('enforces strict CLI/negative-zero/digit bounds and SAME genuine prior parser faults through foreign factory/decode/hooks/stdin — UNRUN',async()=>{
 await probe(canonical+independent+String.raw`
import math
from contextlib import redirect_stdout,redirect_stderr
from io import StringIO
limit=sys.get_int_max_str_digits()
for module in (c,d):
 for text in ('-0','-0.0','-0e0'):need(math.copysign(1,module.strict_json(text))==-1)
 for text in ('NaN','Infinity','-Infinity','1e309','9'*310,'{"x":0,"x":1}','{"x":{"m":0,"m":1}}','{"p0":0,"p\\u0030":1}','{} {}','[1,]'):
  try:module.strict_json(text)
  except BaseException as error:need(type(error) is (c.CapstoneFault if module is c else d.RequestFault))
  else:raise AssertionError('Strict JSON admitted invalid transport.')
need(sys.get_int_max_str_digits()==limit)
source='{'  # SAME source object is reused for both the original syntax failure and all replay paths.
try:json.JSONDecoder().decode(source)
except json.JSONDecodeError as error:syntax=error
try:d.verify_record({'helper':'DEFAULT_IV66'}, {})
except a.Fault as error:prior_witness=error
else:raise AssertionError('Capture a real earlier helper witness fault.')
readonly=a._support()['book_iv_oracle_p15_decoder_authority']
try:readonly.admit_native(dict(id='old',kind='exp',input=0.0,output=2.0),'old','exp',0.0)
except readonly.Fault as error:prior_native=error
else:raise AssertionError('Capture a real earlier native witness fault.')
for module in (c,d):
 try:module.strict_json('NaN')
 except BaseException as error:local=error
 try:(module._constant('NaN'))
 except BaseException as error:hook=error
 original_factory=json.JSONDecoder
 for marker in (syntax,local,hook,prior_witness,prior_native,ValueError('unknown parser'),MemoryError('resource'),AssertionError('harness')):
  for mode in ('factory','decode','integer','floating','pairs','constant'):
   def fail(*args,**kwargs):
    if not __debug__:raise RuntimeError('H explicit replay refuses -O.')
    raise marker
   def factory(**options):
    if not __debug__:raise RuntimeError('H explicit foreign factory refuses -O.')
    if mode=='factory':raise marker
    if mode=='decode':
     decoder=original_factory(**options);decoder.decode=fail;return decoder
    key={'integer':'parse_int','floating':'parse_float','pairs':'object_pairs_hook','constant':'parse_constant'}[mode]
    options[key]=fail
    return original_factory(**options)
   text=source if mode in ('factory','decode') else {'integer':'1','floating':'1.0','pairs':'{}','constant':'NaN'}[mode]
   try:
    json.JSONDecoder=factory
    try:module.strict_json(text)
    except BaseException as error:need(error is marker,'Replayed parser objects must escape SAME.')
    else:raise AssertionError('Foreign parser replay normalized.')
    # Exercise the SAME foreign phase through the actual ordinary CLI too.
    output=StringIO()
    try:
     with redirect_stdout(output):
      if module is c:
       previous=sys.argv
       try:sys.argv=['iv66.py',text];module.run()
       finally:sys.argv=previous
      else:module.cli(['--verify',text])
    except BaseException as error:need(error is marker and output.getvalue()=='')
    else:raise AssertionError('Normal CLI query swallowed an unknown parser/resource object.')
   finally:json.JSONDecoder=original_factory
 # Foreign stdin is a different phase, including a saved genuine modeled fault.
 old_argv,old_stdin=sys.argv,sys.stdin
 class Reader:
  def read(self):
   if not __debug__:raise RuntimeError('H explicit reader refuses -O.')
   raise local
 output=StringIO()
 try:
  with redirect_stdout(output):
   if module is c:
    sys.argv,sys.stdin=['iv66.py','-'],Reader();module.run()
   else:module.cli(['--verify','-'],stdin=Reader().read)
 except BaseException as error:need(error is local and output.getvalue()=='','Foreign reader must escape before parsing/reporting.')
 else:raise AssertionError('Foreign reader was caught as a new local transport fault.')
 finally:sys.argv,sys.stdin=old_argv,old_stdin
# Real CLI leaves remain active, with complete replacement and stdin.
for args,text,code in ((['{}'],'','INVALID_INPUT'),(['-'],'{}','INVALID_INPUT'),(['NaN'],'','INVALID_INPUT')):
 old_argv,old_stdin=sys.argv,sys.stdin
 try:
  sys.argv,sys.stdin=['iv66.py']+args,StringIO(text);output=StringIO()
  with redirect_stdout(output):need(c.run()==0)
  need(json.loads(output.getvalue())['code']==code)
 finally:sys.argv,sys.stdin=old_argv,old_stdin
for args in ([],['--verify'],['--self-check','{}']):
 with redirect_stderr(StringIO()):need(d.cli(args)==2)
for args,reader in ((['--verify','{"state":{},"record":{}}'],None),(['--verify','-'],lambda:'{"state":{},"record":{}}')):
 output=StringIO()
 with redirect_stdout(output):need(d.cli(args,stdin=reader)==1)
 need(list(json.loads(output.getvalue()))==['status','chapter','code','reason'])
`);
},30_000);

it('injects INSIDE unchanged real FIRST checks and rejects ALL explicit nested codes eagerly under -O while ordinary guards remain active — UNRUN',async()=>{
 await probe(canonical+independent+String.raw`
from contextlib import redirect_stdout
from io import StringIO
class Subtype(c.CapstoneFault):pass
class AuthoritySubtype(a.Fault):pass
syntax_source='{'
try:json.JSONDecoder().decode(syntax_source)
except json.JSONDecodeError as error:syntax=error
markers=[c.CapstoneFault('UNAVAILABLE','known local'),Subtype('UNAVAILABLE','subtype'),a.Fault('INVALID_WITNESS','known witness'),AuthoritySubtype('INVALID_WITNESS','subtype'),ValueError('unknown'),syntax,MemoryError('resource'),AssertionError('harness')]
for owner in ('canonical','authority'):
 aggregate=c.source_self_check if owner=='canonical' else d.source_self_check
 first=r.check_hand_anchors if owner=='canonical' else a.check_raw_guards
 pinned=(c.run,c.source_self_check,r.source_self_check,r.check_hand_anchors,d.cli,d.source_self_check,d.check_first_sources,a.check_raw_guards)
 codes=tuple(f.__code__ for f in pinned)
 target=r._codec.derive_iv39 if owner=='canonical' else a
 key='__wrapped__' if owner=='canonical' else '_number'
 original=getattr(target,key)
 for marker in markers:
  entered=[]
  def fail(*args,**kwargs):
   if not __debug__:raise RuntimeError('H explicit FIRST failure refuses -O.')
   raise marker
  def inject(frame,event,arg):
   if not __debug__:raise RuntimeError('H explicit FIRST injection refuses -O.')
   if event=='call' and frame.f_code is first.__code__:
    entered.append(True);setattr(target,key,fail)
  old_argv=sys.argv
  try:
   sys.setprofile(inject)
   with redirect_stdout(StringIO()):
    if owner=='canonical':sys.argv=['iv66.py','--self-check'];c.run()
    else:d.cli(['--self-check'])
  except BaseException as error:need(error is marker and entered==[True],'Real FIRST failure must retain SAME object.')
  else:raise AssertionError('Explicit FIRST failure was converted into a report.')
  finally:sys.setprofile(None);setattr(target,key,original);sys.argv=old_argv
  need(tuple(f.__code__ for f in pinned)==codes)
`);
 await probe(canonical+independent+String.raw`
from types import FunctionType
need(not __debug__)
def cell(value):
 return (lambda:value).__closure__[0]
for module in (c,r,d,a):
 for code in check_codes(module):
  if code.co_name.startswith('<') or not code.co_flags & 2:continue
  # Materialize real nested hook code, including H-IO-1 Reader.read, with inert captures.
  closure=tuple(cell(object()) for name in code.co_freevars) or None
  function=FunctionType(code,vars(module),code.co_name,None,closure)
  kwargs={name:object() for name in code.co_varnames[code.co_argcount:code.co_argcount+code.co_kwonlyargcount]}
  try:function(*([object()]*code.co_argcount),**kwargs)
  except RuntimeError:pass
  else:raise AssertionError('Explicit code did not refuse synchronously: '+code.co_qualname)
events=set()
sys.setprofile(lambda frame,event,arg:events.add(frame.f_code) if event=='call' else None)
try:
 need(c.derive_iv66({})['status']=='unavailable')
 need(c.derive_iv66(c.DEFAULT_IV66)['status']=='defined')
 need(c.evaluate_capstone(c.DEFAULT_IV66,c.capstone_trace(),'optimized')['summary']['nativeElementaryCalls']==36)
 need(d.verify_record({},dict(c.derive_iv66({})))['status']=='verified-expected-fault')
finally:sys.setprofile(None)
forbidden=set().union(*(check_codes(m) for m in (c,r,d,a,*a._support().values())))
need(not any(code in forbidden for code in events),'Optimized ordinary paths called explicit check code.')
modules=a._support();decoder=modules['book_iv_oracle_p15_decoder_authority']
need(decoder.word(decoder.primitive('+',-0.0,-0.0))=='8000000000000000')
try:decoder.admit_native(dict(id='n',kind='exp',input=-0.0,output=1.1),'n','exp',-0.0)
except decoder.Fault:pass
else:raise AssertionError('Native guard disappeared under -O.')
try:c.capstone_state(dict(c.DEFAULT_IV66,q1=True))
except c.CapstoneFault:pass
else:raise AssertionError('Raw guard disappeared under -O.')
`,undefined,true);
},1_500_000);

it('rejects None/foreign/missing/default/alias/source/prestage poisoning and reverses only OWNED BaseException entries — UNRUN',async()=>{
 await probe(canonical+independent+String.raw`
# Existing REAL leaves cover all fixed canonical slots, missing/foreign declarations,
# frozen aliases, stage membership and reverse keep/replace/None/delete rollback.
c.check_loader_identity();r.check_source_identity();r.check_loader_preflight();c.check_loader_staging();c.check_loader_rollback()
original_spec,original_create=importlib.util.spec_from_file_location,importlib.util.module_from_spec
certificate=c._REFERENCE_CERTIFICATE;incumbents={name:sys.modules[name] for name in c._CACHE_NAMES}
# Cold SOURCE declaration, method, frozen-alias, pointer and external-origin faults
# must reject before ANY parent spec/create, with all other incumbents preserved.
namespace=tuple(vars(s).items())
for owner,key,value,missing in ((s,'NumericalFault',None,True),(s._MechanismTrace,'add',object(),False),(s._FrozenDict,'__setitem__',None,True),(s,'__file__','/foreign/decoder_reference.py',False),(s,'np',object(),False),(r._token,'np',object(),False)):
 original=getattr(owner,key);staged=[]
 token_namespace=tuple(vars(r._token).items())
 def no_stage(*args,**kwargs):
  if not __debug__:raise RuntimeError('H explicit cold-origin tripwire refuses -O.')
  staged.append(True);raise AssertionError('Bad SOURCE/alias incumbent reached a spec.')
 try:
  if missing:delattr(owner,key)
  else:setattr(owner,key,value)
  sys.modules.pop(c._CACHE_NAMES[0]);c._REFERENCE_CERTIFICATE=None
  importlib.util.spec_from_file_location=importlib.util.module_from_spec=no_stage
  try:c._load_reference()
  except ImportError:need(staged==[])
  else:raise AssertionError('Cold invalid SOURCE/alias incumbent admitted.')
  need(all(sys.modules[name] is incumbent for name,incumbent in incumbents.items() if name!=c._CACHE_NAMES[0]))
 finally:
  setattr(owner,key,original)
  vars(s).clear();vars(s).update(namespace)
  vars(r._token).clear();vars(r._token).update(token_namespace)
  importlib.util.spec_from_file_location,importlib.util.module_from_spec=original_spec,original_create
  sys.modules.update(incumbents);c._REFERENCE_CERTIFICATE=certificate
for function,attribute,replacement in ((s._two_products,'__defaults__',(None,1)),(s._softmax,'__defaults__',(False,)),(s._two_products,'__kwdefaults__',{'foreign':True})):
 original=getattr(function,attribute);staged=[]
 def tripwire(*args,**kwargs):
  if not __debug__:raise RuntimeError('H explicit prestage tripwire refuses -O.')
  staged.append(True);raise AssertionError('Cold bad defaults reached new specification creation.')
 try:
  setattr(function,attribute,replacement);sys.modules.pop(c._CACHE_NAMES[0]);c._REFERENCE_CERTIFICATE=None
  importlib.util.spec_from_file_location=importlib.util.module_from_spec=tripwire
  try:c._load_reference()
  except ImportError:need(staged==[] and sys.modules[c._CACHE_NAMES[1]] is s)
  else:raise AssertionError('Cold incumbent defaults/kwdefaults were certified.')
 finally:
  setattr(function,attribute,original);importlib.util.spec_from_file_location,importlib.util.module_from_spec=original_spec,original_create
  sys.modules.update(incumbents);c._REFERENCE_CERTIFICATE=certificate
# Authority readonly incumbents are valid before/after loading; None is occupied.
d.check_cache_contract();d.check_source_identity()
modules=a._support();snapshot=tuple((m,tuple(vars(m).items())) for m in modules.values())
original_modules,certificates=a._MODULES,list(a._CERTIFICATES)
try:
 for name,relative in a.SUPPORT_SPECS:
  old=sys.modules[name]
  try:
   a._MODULES=None;a._CERTIFICATES.clear();sys.modules[name]=None
   try:a._support()
   except ImportError:need(name in sys.modules and sys.modules[name] is None)
   else:raise AssertionError('Independent None incumbent admitted.')
  finally:sys.modules[name]=old
finally:a._MODULES=original_modules;a._CERTIFICATES[:]=certificates
# Fail after an ACTUAL support execution; preserve a legitimate incumbent and a foreign replacement.
import builtins
original_exec=builtins.exec;marker=MemoryError('H owned support execution');replacement=object()
first_name=a.SUPPORT_SPECS[0][0];target=a.SUPPORT_SPECS[-1][0]
try:
 a._MODULES=None;a._CERTIFICATES.clear()
 for name,_ in a.SUPPORT_SPECS[1:]:sys.modules.pop(name,None)
 def failing_exec(code,namespace,*args,**kwargs):
  if not __debug__:raise RuntimeError('H explicit rollback injection refuses -O.')
  original_exec(code,namespace,*args,**kwargs)
  if namespace.get('__name__')==target:sys.modules[target]=replacement;raise marker
 builtins.exec=failing_exec
 try:a._support()
 except BaseException as error:need(error is marker)
 else:raise AssertionError('Owned execution failure was swallowed.')
 need(sys.modules[first_name] is modules[first_name] and sys.modules[target] is replacement)
 need(all(name in (first_name,target) or name not in sys.modules for name,_ in a.SUPPORT_SPECS))
finally:
 builtins.exec=original_exec;sys.modules.update(modules);a._MODULES=original_modules;a._CERTIFICATES[:]=certificates
for module,namespace in snapshot:
 need(tuple(vars(module))==tuple(k for k,v in namespace) and all(vars(module)[k] is v for k,v in namespace))
`);
},1_500_000);

it('uses genuine indexed NumPy handoffs/snapshot-before-callback/no-arithmetic projection/CAP4/copy/fault-prefix/strict39 evidence — UNRUN',async()=>{
 await probe(canonical+independent+String.raw`
pinned=(r.check_storage_and_capture,r.check_projection_capture,r.check_once_capture)
codes=tuple(f.__code__ for f in pinned)
r.check_storage_and_capture();r.check_projection_capture();r.check_once_capture()
need(tuple(f.__code__ for f in pinned)==codes)
a.check_native_contract();a.check_factory_boundaries();a.check_fault_identity()
# Native admission source proves four-word allowance and exact exp-zero independently;
# production output evidence is never replaced with a generated positive root.
`);
 const record=deriveIV66({...DEFAULT_IV66});expect(record.status).toBe('defined');
 await ordinary(transport({state:{...DEFAULT_IV66},record}));
 if(record.status!=='defined')throw new Error('Expected actual root.');
 const tokenizer=evaluateIV39({corpus:'abab',text:'ab',merges:1,eos:0});
 expect(record.steps.filter(s=>s.id.startsWith('capstone_tokenizer_')&&s.id!=='capstone_tokenizer_outputs')).toEqual(tokenizer.steps.map(s=>({...s,id:'capstone_tokenizer_'+s.id})));
 expect(record.tensors.filter(t=>t.id.startsWith('capstone_tokenizer_'))).toEqual(tokenizer.tensors.map(t=>({...t,id:'capstone_tokenizer_'+t.id})));
 const copy=clone(record),marker=new RangeError('actual observer failure'),trace=capstoneTrace();let published=0;
 const observer={...trace,add(...args:Parameters<typeof trace.add>){if(published===3)throw marker;published++;trace.add(...args);}};
 try{evaluateCapstone(DEFAULT_IV66,observer,'Actual');throw new Error('Observer failure was swallowed.');}catch(error){expect(error).toBe(marker);}
 expect(trace.steps).toHaveLength(3);expect(record).toEqual(copy);
 const signed=transport(tracePacket());expect(signed).toContain('-0.0');expect(signed).toContain('1000000000000000100');
},1_500_000);
