// SOURCE ONLY — every import, process, AST/profile and assertion is UNRUN.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { transport, clone } from '../p13/float_support';
import { DEFAULT_IV60, deriveIV60 } from '../../../src/parts/p15/model/iv60';
import { evaluateVariant, variantState, variantTrace } from '../../../src/parts/p15/model/variants';
import { NumericalFault } from '../../../src/platform/numerics';

const entry = resolve(ROOT, 'oracle/p15/iv60_exact.py');
const helperFields:Record<string,string[]>={variantState:['helper','value'],DEFAULT_IV60:['helper'],evaluateVariant:['helper','value','prefix'],variantTrace:['helper','calls']};
type Packet = { state: any; record: any };
const patterns = [[0,0,0],[0,0,1],[0,1,0],[0,1,1],[1,0,0],[1,0,1],[1,1,0],[1,1,1]];
const saved: Packet[] = [];
// Capture each ACTUAL root exactly once; no reference-shaped baseline.
for (const mode of [0,1,2]) {
  for (const [key0,key1,key2] of patterns) {
    const state = { ...DEFAULT_IV60, mode, key0, key1, key2 };
    saved.push({ state, record: deriveIV60(state) });
  }
  for (const patch of [{q:0}, {k:0}, {v:0}, {q:-0,k:-0,v:-0},
    {query00:-0,query01:-0,memory10:0,memory11:-1}, {memory11:-1,key1:0},
    {query10:1}, {memory20:2}]) {
    const state = { ...DEFAULT_IV60, mode, ...patch };
    saved.push({ state, record: deriveIV60(state) });
  }
}
async function admit(packet: Packet) {
  const report = JSON.parse(await python([entry, '--verify', '-'], transport(packet)));
  const helper = packet.state?.helper;
  const expected = helper && ['variantState','DEFAULT_IV60','evaluateVariant','variantTrace'].includes(helper)
    && Object.keys(packet.state).length === helperFields[helper].length && Object.keys(packet.state).every(key=>helperFields[helper].includes(key))
    ? packet.record.error
      ? {status:'verified-expected-helper-fault',chapter:'IV-60',scope:'complete-captured-helper-fault',code:packet.record.error.code}
      : {status:'verified-helper',chapter:'IV-60',scope:'complete-ordered-public-helper',helper}
    : packet.record.status === 'unavailable'
      ? {status:'verified-expected-fault',chapter:'IV-60',scope:'complete-unavailable-record',code:packet.record.code}
      : {status:'verified',chapter:'IV-60',scope:'complete-ordered-public-record',frames:packet.record.steps.length,
          tensors:packet.record.tensors.length,outputs:Object.keys(packet.record.outputs).length,texts:Object.keys(packet.record.texts).length};
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
  return report;
}
it('admits every saved actual mode/padding/signed root before assertions — SOURCE ONLY', async () => {
  for (const packet of saved) await admit(packet);
  for (const {state,record} of saved) {
    if (record.status !== 'defined') continue;
    expect(record.tensors).toHaveLength(32); expect(Object.keys(record.texts)).toHaveLength(27);
    expect(record.tensors.find((t:any) => t.id === 'variant_Allowed').precision).toBe(0);
    expect(record.tensors.find((t:any) => t.id === 'variant_Output').shape[2]).toBe(state.mode === 0 ? 3 : 2);
  }
},15_000);

function captureHelper(state: any): Packet {
  const trace = variantTrace(); let record: any;
  try {
    if (state.helper === 'DEFAULT_IV60') record = DEFAULT_IV60;
    else if (state.helper === 'variantState') record = variantState(state.value);
    else if (state.helper === 'evaluateVariant') {
      const result = evaluateVariant(state.value, trace, state.prefix);
      record = {result,trace:{outputs:trace.outputs,steps:trace.steps}};
    } else {
      for (const c of state.calls) trace.add(c.id,c.label,c.equation,c.explanation,c.inputs,c.outputs);
      record = {outputs:trace.outputs,steps:trace.steps};
    }
  } catch (error) {
    if (!(error instanceof NumericalFault)) throw error;
    record = {error:{code:error.code,reason:error.message}};
    if (['evaluateVariant','variantTrace'].includes(state.helper)) record.trace = {outputs:trace.outputs,steps:trace.steps};
  }
  return {state,record};
}
const call = (id:string,inputs:any={x:-0,count:2},outputs:any={y:-0,count:2}) =>
  ({id,label:'Capture',equation:'y=x',explanation:'Copy actual operands.',inputs,outputs});
const helpers:Packet[] = [captureHelper({helper:'DEFAULT_IV60'})];
for (const value of [DEFAULT_IV60,{...DEFAULT_IV60,q:-0,query00:-0},{},{...DEFAULT_IV60,mode:1,key2:2},null])
  helpers.push(captureHelper({helper:'variantState',value}));
for (const packet of saved) helpers.push(captureHelper({helper:'evaluateVariant',value:packet.state,prefix:'Observed'}));
for (const value of [{...DEFAULT_IV60,mode:1,key0:0},{...DEFAULT_IV60,mode:7},{}])
  helpers.push(captureHelper({helper:'evaluateVariant',value,prefix:'1bad'}));
for (const calls of [[],[call('saved')],[call('same'),call('same')],[call('')],
  Array.from({length:513},(_,i)=>call('Cap'+i,{},{})),
  [call('Order',{'10':-0,'2':2,beta:1,'01':3,'0':4,'4294967294':5,'4294967295':6,'-0':7,'1e0':8},{tail:-0})],
  [call('__proto',{}, {'_':1})],
  [call('Large',{odd:9007199254740993,shortest:1000000000000000100,z:-0,max:Number.MAX_VALUE},{z:-0,n:1e300})]])
  helpers.push(captureHelper({helper:'variantTrace',calls}));
const rawExtra = {...DEFAULT_IV60,helper:'variantState'};
const ordinaryExtra:Packet = {state:rawExtra,record:deriveIV60(rawExtra)};

// Each future closure process starts after actual captures; it never imports producers.
const load = String.raw`
import importlib.util,io,json,sys,struct,types
from pathlib import Path
from contextlib import redirect_stdout,redirect_stderr
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();ep=root/'oracle/p15/iv60_exact.py'
import_calls=[]
def importing(frame,event,arg):
    if event=='call':import_calls.append(frame.f_code)
previous=sys.getprofile();sys.setprofile(importing)
try:
    spec=importlib.util.spec_from_file_location('_iv60_i_entry',ep)
    e=importlib.util.module_from_spec(spec);sys.modules[spec.name]=e;spec.loader.exec_module(e)
    a=e._authority();d=a._GENERIC;g=d._GENERIC
finally:sys.setprofile(previous)

def need(condition,message='Harness invariant failed.'):
    if not condition:raise AssertionError(message)
def identity(marker,action):
    try:action()
    except BaseException as caught:need(caught is marker,'Exception identity changed.')
    else:raise AssertionError('Exception swallowed.')
def fault(action,code=None):
    try:action()
    except a.Fault as caught:
        if code is not None:need(caught.code==code,(caught.code,code))
        return caught
    raise AssertionError('Expected a known authority fault.')
def codes(code):
    result={code}
    for child in code.co_consts:
        if isinstance(child,types.CodeType):result.update(codes(child))
    return result
checks_a=['check_primitives','check_guards','check_native_admission','check_graph','check_direct_graph',
 'check_loader_identity','check_hand_anchors','check_public_protocol','check_mixed_zero',
 'check_binding_call_graph','check_whole_binding','check_public_mutation','check_padding_bindings','self_check']
checks_e=['check_cli','check_loader_identity','check_cli_protocol','check_cli_binding']
check_codes=set().union(*(codes(getattr(m,n).__code__) for m,names in ((a,checks_a),(e,checks_e)) for n in names))
for module in (d,g):
    for name,function in vars(module).items():
        if isinstance(function,types.FunctionType) and (name.startswith('check_') or name=='self_check'):check_codes.update(codes(function.__code__))
need(not check_codes.intersection(import_calls),'Implicit import check.')
packets=json.loads(sys.stdin.read())
# All supplied ACTUAL records are whole-admitted before any hooks or mutations.
reports=[a.verify(p['state'],p['record']) for p in packets]
`;
async function independent(source:string,packets:Packet[],optimized=false) {
  const cwd=mkdtempSync(resolve(tmpdir(),'iv60-independent-'));
  try {
    for (const file of ['iv60_exact.py','variants_authority.py','decoder_authority.py','generalization_authority.py','numpy.py'])
      writeFileSync(resolve(cwd,file), "raise RuntimeError('hostile cwd import')\n");
    return await python([...(optimized?['-O']:[]),'-c',load+source,ROOT],transport(packets),cwd);
  } finally {rmSync(cwd,{recursive:true,force:true});}
}
async function reject(packet:Packet) {
  const result=await launch([entry,'--verify','-'],transport(packet));
  expect(result.error).toBeUndefined(); expect(result.status,result.stderr).toBe(1); expect(result.stderr).toBe('');
  const report=JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);
  expect(report.status).toBe('verification-failed');expect(report.chapter).toBe('IV-60');
  expect(typeof report.code).toBe('string');expect(typeof report.reason).toBe('string');
}
it('admits actual full helpers and known-fault partial collectors; raw17+helper stays root',async()=>{
  for(const packet of [...helpers,ordinaryExtra]) await admit(packet);
  for(const packet of helpers) {
    if(packet.state.helper==='evaluateVariant'&&!packet.record.error){
      expect(Object.keys(packet.record)).toEqual(['result','trace']);
      expect(Object.keys(packet.record.result)).toEqual(['state','output','natives','tensors','texts']);
      expect(packet.record.result.output).toBe(packet.record.result.tensors[29]);
    }
    for(const f of packet.record.trace?.steps??packet.record.steps??[])
      expect(Object.keys(f)).toEqual(['id','label','equation','explanation','inputs','outputs']);
  }
  const tracePacket=helpers.find(p=>p.state.helper==='variantTrace'&&p.state.calls[0]?.id==='Large')!;
  // This spelling rounds to the same actual JS operand, while strict RN comparison remains unchanged.
  const oddSpelling=transport(tracePacket).replaceAll('9007199254740992','9007199254740993');
  expect(JSON.parse(await python([entry,'--verify','-'],oddSpelling)).status).toBe('verified-helper');
},15_000);

it('binds every actual metadata/copy/scalar role and native counter mutation after whole baseline',async()=>{
  for(const packet of [...saved,...helpers,ordinaryExtra]) await admit(packet);
  const whole = saved.filter(p=>p.record.status==='defined'&&p.state.key0===1&&p.state.key1===1&&p.state.key2===1);
  const body=String.raw`
for p,report in zip(packets,reports):
    need(a.check_whole_binding(p['state'],p['record'])==report)
    need(a.check_binding_call_graph(p['state'],p['record'])==report)
    need(e.check_cli_binding(p['state'],p['record'])==report)
`;
  await independent(body,[...whole,...helpers,ordinaryExtra]);
  // Whole hooks recursively probe every field using the supplied actual baseline.
  // Target extra whole-verifier mutations across all native/metadata/copy families.
  const base=whole[0];
  for (const family of ['outputs','steps','tensors','texts']) {
    const next=clone(base);delete next.record[family];await reject(next);
  }
},600_000);

const closure = String.raw`
expected={ep,root/'oracle/p15/variants_authority.py',root/'oracle/p15/decoder_authority.py',root/'oracle/p13/generalization_authority.py'}
actual=set()
for module in tuple(sys.modules.values()):
    filename=getattr(module,'__file__',None)
    if isinstance(filename,(str,Path)):
        p=Path(filename).resolve()
        if p.is_relative_to(root):actual.add(p)
need(actual==expected,('resolved project closure',actual))
need(not any(n=='numpy' or n.startswith('numpy.') for n in sys.modules),'NumPy in independent closure.')
for name,module,path in (
 ('book_iv_oracle_p15_variants_authority',a,root/'oracle/p15/variants_authority.py'),
 ('book_iv_oracle_p15_decoder_authority',d,root/'oracle/p15/decoder_authority.py'),
 ('book_iv_oracle_p13_generalization_authority',g,root/'oracle/p13/generalization_authority.py')):
    need(sys.modules[name] is module and Path(module.__file__).resolve()==path)
need(e._authority() is a and a._generic_module() is d and d._generic_module() is g)
need(a.Fault is d.Fault is g.Fault and a.require is d.require is g.require)
need(a.word is d.word is g.word and a.bit_exact is d.bit_exact is g.bit_exact)
need(a.primitive is d.primitive and a.Graph is d.Graph and a.PublicTrace is d.PublicTrace)
need(d.rn is g.rn and d.rn.__globals__ is vars(g))
need(a.verify.__code__ is not d.verify.__code__ and a._evaluate.__code__ is not d._evaluate.__code__)
need(d.decimal is sys.modules['_pydecimal'] and d.decimal.__spec__.name=='_pydecimal'
     and Path(d.decimal.__file__).name=='_pydecimal.py' and d.isqrt is __import__('math').isqrt,
     'Pure-Python Decimal/integer-isqrt identity differs.')
# Complete FINAL manual declaration inventory; no old59 task/check is invoked.
arity_a={'_generic_module':0,'raw_state':1,'prefix_value':1,'preflight':2,'_project':4,'_softmax':4,
 '_evaluate':3,'mechanisms':3,'_keys':3,'_helper_selector':1,'_native_bindings':2,'_bound_evidence':3,
 '_root_natives':2,'_tensor':6,'_texts':2,'_projection':3,'_root_projection':2,'_captured':2,
 '_expected_public':2,'verify':2,'check_public_mutation':3,'_rejects':1,'check_whole_binding':2,
 '_expect_fault':2,'_reference_evidence':2,'check_primitives':0,'check_guards':0,'check_native_admission':0,
 'check_graph':0,'check_direct_graph':0,'check_loader_identity':0,'check_hand_anchors':1,
 'check_public_protocol':0,'check_mixed_zero':0,'check_binding_call_graph':2,'self_check':0,'check_padding_bindings':0}
arity_e={'_authority':0,'_decode':2,'main':1,'check_cli':0,'check_loader_identity':0,'check_cli_protocol':0,'check_cli_binding':2}
for module,inventory in ((a,arity_a),(e,arity_e)):
    declared={n:f for n,f in vars(module).items() if isinstance(f,types.FunctionType) and f.__module__==module.__name__}
    need(set(declared)==set(inventory),('complete declarations',set(declared)^set(inventory)))
    for name,count in inventory.items():
        f=getattr(module,name)
        need(f.__code__.co_argcount==count and f.__globals__ is vars(module))
        need(Path(f.__code__.co_filename).resolve()==Path(module.__file__).resolve())
        need(f.__code__.co_name==name and f.__module__==module.__name__)
need(a.mechanisms.__defaults__==('variant',) and a._tensor.__defaults__==('float64',))
need(a._reference_evidence.__defaults__==('variant',) and e.main.__defaults__==(None,))
for cls,counts in ((a._BoundGraph,{'__init__':3,'native':4}),(a._ReferenceGraph,{'__init__':1,'native':4})):
    need(cls.__module__==a.__name__ and cls.__bases__==(a.Graph,))
    for name,count in counts.items():
        f=getattr(cls,name);need(f.__code__.co_argcount==count and f.__globals__ is vars(a))
        need(Path(f.__code__.co_filename).resolve()==Path(a.__file__).resolve())
for cls,counts,module in ((a.Graph,{'__init__':2,'save':5,'op':5,'maximum':4,'sum':3,'native':4,'finish':1},d),
 (a.PublicTrace,{'__init__':1,'add':7,'snapshot':1},d),
 (a.Fault,{'__init__':3},g),(g.SemanticFault,{'__init__':4},g)):
    need(cls.__module__==module.__name__)
    for name,count in counts.items():
        f=getattr(cls,name);need(f.__code__.co_argcount==count and f.__globals__ is vars(module))
for f,count,defaults in ((a.require,3,1),(a.bit_exact,3,1),(a.word,1,0),(a.primitive,3,0)):
    need(f.__code__.co_argcount==count and len(f.__defaults__ or ())==defaults)
# Code identities, including ALL nested local check code, rather than a name allowlist.
provider=(d.scalar,d.fraction,d.negative,d.primitive,d.admit_native,d._isolate,d.sqrt_reference,d.exp_reference,
 d._frame,d._trace_number,d._entries,d._plain,d._trace_calls,d._trace_exact)
methods=(a.Graph.__init__,a.Graph.save,a.Graph.op,a.Graph.maximum,a.Graph.sum,a.Graph.finish,
 a.PublicTrace.__init__,a.PublicTrace.add,a.PublicTrace.snapshot)
generic=(g.require,g.finite,g.binary64,g.word,g.bit_exact,g.rn,g.power_two,g.nearest_even,g.Fault.__init__,g.SemanticFault.__init__)
permitted=frozenset().union(*(codes(f.__code__) for f in provider+methods+generic))
reference_codes=frozenset(codes(a._reference_evidence.__code__) | codes(a._ReferenceGraph.native.__code__))
provider_paths={Path(d.__file__).resolve(),Path(g.__file__).resolve()}
profile_cwd=Path.cwd()
# shortcut: frozen cwd/filesystem in this profile window, resolve per call if mapping writers are added.
provider_filenames={}
seen=set()
def observe(frame,event,arg):
    if event=='c_call':need(arg not in (__import__('math').sqrt,__import__('math').exp),'Native math entered independent authority.')
    if event=='call':
        code=frame.f_code
        filename=code.co_filename
        if filename not in provider_filenames:
            provider_filenames[filename]=Path(filename).resolve() in provider_paths
        if provider_filenames[filename]:need(code in permitted,('old task code',code.co_qualname))
        need(code not in check_codes,'Implicit explicit/nested check on ordinary path.')
        need(code not in reference_codes,'Check-only reference graph entered ordinary verification.')
        seen.add(code)
sys.setprofile(observe)
try:
    for p in packets:
        a.verify(p['state'],p['record'])
        # Exercise real helper and both valid and expected-fault query paths.
        with redirect_stdout(io.StringIO()):need(e.main(['--verify',json.dumps(p,allow_nan=False)])==0)
    a.raw_state(dict(a.DEFAULT_STATE));a.preflight(dict(a.DEFAULT_STATE),'Scoped')
finally:sys.setprofile(previous)
need(Path.cwd()==profile_cwd,'Observer cwd changed during verification.')
for filename,is_provider in provider_filenames.items():
    need((Path(filename).resolve() in provider_paths)==is_provider,('Observer provider classification changed.',filename))
need(a.verify.__code__ in seen and a._evaluate.__code__ in seen and a._BoundGraph.native.__code__ in seen)
need(d.admit_native.__code__ in seen and g.rn.__code__ in seen and d.sqrt_reference.__code__ in seen and d.exp_reference.__code__ in seen)
need(not check_codes.intersection(seen))
# Loading registers before exec; failed loaders remove only THEIR inserted object.
from importlib.machinery import ModuleSpec
for owner,loader,name,target in ((e,e._authority,'book_iv_oracle_p15_variants_authority',Path(a.__file__).resolve()),
 (a,a._generic_module,'book_iv_oracle_p15_decoder_authority',Path(d.__file__).resolve()),
 (d,d._generic_module,'book_iv_oracle_p13_generalization_authority',Path(g.__file__).resolve())):
    for incumbent in (None,types.ModuleType('wrong'),types.SimpleNamespace(__file__=str(target))):
        if owner is d and isinstance(incumbent,types.SimpleNamespace):continue
        with patch.dict(sys.modules,{name:incumbent}):
            try:loader()
            except ImportError:need(sys.modules[name] is incumbent)
            else:raise AssertionError('Cache collision accepted.')
    marker=RuntimeError('loader identity');replacement=types.ModuleType('replacement')
    for replace in (False,True):
        class Broken:
            def create_module(self,spec):return None
            def exec_module(self,module):
                need(sys.modules[name] is module,'Not registered before exec.')
                if replace:sys.modules[name]=replacement
                raise marker
        with patch.dict(sys.modules):
            del sys.modules[name]
            candidate=ModuleSpec(name,Broken(),origin=str(target))
            with patch.object(importlib.util,'spec_from_file_location',return_value=candidate):identity(marker,loader)
            need(sys.modules.get(name) is replacement if replace else name not in sys.modules,'Rollback erased an incumbent.')
print('four-file/code/generic-only closure source checks complete')
`;
it('uses exact four resolved project files, cached declaring-code identities and only permitted generic calls',async()=>{
  for(const packet of [...saved,...helpers]) await admit(packet);
  await independent(closure,[...saved,...helpers,ordinaryExtra]);
},120_000);

it('captures canonical roots ONCE in a separate producer process before independent admission/closure',async()=>{
  const source=String.raw`
import importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
p=Path(sys.argv[1]).resolve()/'code/python/p15/iv60.py'
spec=importlib.util.spec_from_file_location('_iv60_i_canonical_capture',p)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
states=json.loads(sys.stdin.read())
print(json.dumps([dict(state=s,record=c.derive_iv60(s)) for s in states],allow_nan=False))
`;
  const actual=JSON.parse(await python(['-c',source,ROOT],transport(saved.map(p=>p.state)))) as Packet[];
  for(const packet of actual) await admit(packet);
  await independent(closure+String.raw`
for p,report in zip(packets,reports):
    need(a.check_whole_binding(p['state'],p['record'])==report)
print('canonical own leaves independently admitted')
`,actual);
},30_000);

const hooks = String.raw`
import copy
original=copy.deepcopy
for p,report in zip(packets,reports):
    state,record=p['state'],p['record']
    events=[];verify=a.verify
    def observed(s,r):
        events.append('verify');return verify(s,r)
    def cloning(r):
        need(events and events[0]=='verify');events.append('clone');return original(r)
    def mutation(r):events.append('callback');r['__different__']=1
    with patch.object(a,'verify',side_effect=observed),patch.object(copy,'deepcopy',side_effect=cloning):
        a.check_public_mutation(state,record,mutation)
    need(events[:3]==['verify','clone','callback'])
    events=[]
    with patch.object(a,'verify',side_effect=observed),patch.object(copy,'deepcopy',side_effect=cloning):
        need(a.check_whole_binding(state,record)==report)
    need(events[0]=='verify')
    bad=original(record);bad['__different__']=1
    for hook in (lambda:a.check_whole_binding(state,bad),lambda:a.check_public_mutation(state,bad,mutation)):
        events=[]
        with patch.object(copy,'deepcopy',side_effect=AssertionError('clone before baseline')):fault(hook)
        need('callback' not in events)
    for marker in (RuntimeError('clone programmer'),MemoryError('clone resource')):
        for hook in (lambda:a.check_whole_binding(state,record),lambda:a.check_public_mutation(state,record,mutation)):
            with patch.object(copy,'deepcopy',side_effect=marker):identity(marker,hook)
    for marker in (RuntimeError('callback programmer'),MemoryError('callback resource')):
        def raising(r):raise marker
        identity(marker,lambda:a.check_public_mutation(state,record,raising))
    try:a.check_public_mutation(state,record,lambda r:None)
    except AssertionError:pass
    else:raise AssertionError('No-op callback falsely claimed rejection.')
print('whole baseline FIRST and callback/clone identities checked')
`;
it('requires whole actual baselines before clone/callback and never counts no-op mutation as rejection',async()=>{
  const packets=[saved[7],...helpers.filter(p=>['DEFAULT_IV60','variantTrace'].includes(p.state.helper))];
  for(const packet of packets) await admit(packet);
  await independent(guardSource+hooks,packets);
});

const nativeAndRoles = String.raw`
import copy
p=packets[0];state,record=p['state'],p['record']
# This ACTUAL complete evaluation carries its OWN actual leaves.
leaves=record['result']['natives'];leaf=leaves[0]
need(tuple(leaf)==('id','kind','input','output'))
reference=d.sqrt_reference(leaf['input'])['reference']
def shifted(value,distance):
    return struct.unpack('>d',(int(a.word(value),16)+distance).to_bytes(8,'big'))[0]
for distance in (-4,4):d.admit_native(dict(leaf,output=shifted(reference,distance)),leaf['id'],'sqrt',leaf['input'])
for distance in (-5,5):fault(lambda:d.admit_native(dict(leaf,output=shifted(reference,distance)),leaf['id'],'sqrt',leaf['input']),'NATIVE_OUTPUT')
for key,replacement,code in (('id','other','NATIVE_BINDING'),('kind','exp','NATIVE_BINDING'),('input',1.0,'INVALID_WITNESS')):
    malformed=dict(leaf,**{key:replacement},output=float('nan'))
    with patch.object(d,'sqrt_reference',side_effect=AssertionError('Budget preceded identity/kind/argument')):
        fault(lambda:d.admit_native(malformed,leaf['id'],'sqrt',leaf['input']),code)
for marker in (RuntimeError('reference unknown'),MemoryError('reference resources'),a.Fault('INCONCLUSIVE_REFERENCE','no isolation')):
    with patch.object(d,'sqrt_reference',side_effect=marker):identity(marker,lambda:a.verify(state,record))
for zero in (-0.0,0.0):
    exp=next(x for x in leaves if x['kind']=='exp' and x['input']==0)
    actual=dict(exp,input=zero)
    d.admit_native(actual,exp['id'],'exp',zero)
    fault(lambda:d.admit_native(dict(actual,output=shifted(1.0,1)),exp['id'],'exp',zero),'NATIVE_OUTPUT')
    fault(lambda:d.admit_native(actual,exp['id'],'exp',0.0 if a.word(zero)==a.word(-0.0) else -0.0),'INVALID_WITNESS')
# Admission <=CAP4 alone does not excuse stale RN/copy results.
changed=copy.deepcopy(record)
changed['result']['natives'][0]['output']=shifted(leaf['output'],1)
fault(lambda:a.verify(state,changed))
for key in ('id','kind','input','output'):
    changed=copy.deepcopy(record);x=changed['result']['natives'][0]
    x[key]=('wrong' if isinstance(x[key],str) else 0.0 if x[key]!=0 else 1.0)
    fault(lambda:a.verify(state,changed))
for field in ('sqrtCalls','expCalls','nativeElementaryCalls','frames','tensorCount','allowedPairs'):
    root_packet=packets[1];changed=copy.deepcopy(root_packet['record']);changed['outputs'][field]+=1
    fault(lambda:a.verify(root_packet['state'],changed))
# WORD signs and VALUE zeros remain distinct roles in an ACTUAL whole record.
root_packet=packets[2];s,r=root_packet['state'],root_packet['record']
raw=next(t for t in r['tensors'] if t['id']=='variant_Raw')
for index in (1,2,11,12,13):
    if raw['values'][index]!=0:continue
    changed=copy.deepcopy(r);t=next(t for t in changed['tensors'] if t['id']=='variant_Raw')
    t['values'][index]=0.0 if a.word(raw['values'][index])==a.word(-0.0) else -0.0
    fault(lambda:a.verify(s,changed))
for index in (0,14,15,16):
    if raw['values'][index]!=0:continue
    changed=copy.deepcopy(r);t=next(t for t in changed['tensors'] if t['id']=='variant_Raw');t['values'][index]=-0.0
    need(a.verify(s,changed)['status']=='verified')
# No silent reference fallback when native output is missing/extra/reordered.
for transform in (lambda xs:xs[:-1],lambda xs:xs+xs[:1],lambda xs:list(reversed(xs))):
    changed=copy.deepcopy(record);changed['result']['natives']=transform(changed['result']['natives'])
    fault(lambda:a.verify(state,changed))
print('native identity/CAP4/RN/copies and WORD/VALUE roles checked')
`;
it('admits own actual leaves before CAP4 and requires exact RN/all copies afterward',async()=>{
  const helper=helpers.find(p=>p.state.helper==='evaluateVariant'&&!p.record.error)!;
  const valueZero=saved.find(p=>p.state.mode===0&&Object.is(p.state.q,-0))!;
  const packets=[helper,saved[7],valueZero];
  for(const packet of packets) await admit(packet);
  await independent(nativeAndRoles,packets);
});

const cli = String.raw`
def invoke(args,payload=''):
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'stdin',io.StringIO(payload)),redirect_stdout(out),redirect_stderr(err):status=e.main(args)
    return status,out.getvalue(),err.getvalue()
for args in ([],['--verify'],['--self-check','x'],['--unknown'],['--verify','{}','x']):
    status,out,err=invoke(args);need(status==2 and not out and err.startswith('usage:'))
for text,code in (('{"state":{},"record":{},"extra":0}','INVALID_REQUEST'),
 ('{"state":{},"state":{},"record":{}}','INVALID_JSON'),
 ('{"state":{},"record":{"x":1,"x":2}}','INVALID_JSON'),
 ('{"state":{"x":NaN},"record":{}}','INVALID_JSON'),
 ('{"state":{"x":Infinity},"record":{}}','INVALID_JSON'),
 ('{"state":{"x":-Infinity},"record":{}}','INVALID_JSON'),
 ('{"state":{"x":1e309},"record":{}}','INVALID_JSON'),
 ('{"state":','INVALID_JSON'),('{} {}','INVALID_JSON'),
 ('{"state":'+('1'*310)+',"record":{}}','INVALID_JSON')):
    status,out,err=invoke(['--verify',text]);r=json.loads(out)
    need(status==1 and not err and tuple(r)==('status','chapter','code','reason'))
    need(r['status']=='verification-failed' and r['chapter']=='IV-60' and r['code']==code)
limit=sys.get_int_max_str_digits() if hasattr(sys,'get_int_max_str_digits') else None
with patch.object(sys,'set_int_max_str_digits',side_effect=AssertionError('global digit mutation')):
    need(type(e._decode('{"state":'+('1'*309)+',"record":{}}',a)['state']) is int)
    decoded=e._decode('{"state":{"x":-0,"y":-0.0,"z":-0e0},"record":{}}',a)
need(all(a.word(x)=='8000000000000000' for x in decoded['state'].values()))
need((sys.get_int_max_str_digits() if hasattr(sys,'get_int_max_str_digits') else None)==limit)
for p,expected in zip(packets,reports):
    source=json.dumps(p,allow_nan=False)
    for args,payload in ((['--verify',source],''),(['--verify','-'],source)):
        status,out,err=invoke(args,payload);need(status==0 and not err);a.bit_exact(json.loads(out),expected)
for marker in (RuntimeError('unknown query'),MemoryError('query resource'),AssertionError('query programmer')):
    with patch.object(a,'verify',side_effect=marker):identity(marker,lambda:invoke(['--verify','{"state":{},"record":{}}']))
for marker in (RuntimeError('parser unknown'),MemoryError('parser resource'),AssertionError('parser programmer')):
    with patch.object(json,'loads',side_effect=marker):identity(marker,lambda:invoke(['--verify','{}']))
marker=a.Fault('OWN_KNOWN','known query')
with patch.object(a,'verify',side_effect=marker):
    status,out,err=invoke(['--verify','{"state":{},"record":{}}']);r=json.loads(out)
    need(status==1 and not err and tuple(r)==('status','chapter','code','reason') and r['code']=='OWN_KNOWN' and r['reason']=='known query')
class BrokenInput:
    def read(self):raise resource
resource=MemoryError('stdin resource')
with patch.object(sys,'stdin',BrokenInput()):identity(resource,lambda:e.main(['--verify','-']))
# Injections enter the UNCHANGED REAL FIRST check via its primitive terminal.
original=(e.main,a.self_check,a.check_primitives)
for marker in (a.Fault('CHECK_FAILURE','known check'),a.Fault('INVALID_JSON','parser check'),
 json.JSONDecodeError('parser identity','x',0),RuntimeError('unknown check'),MemoryError('check resource'),AssertionError('check assertion')):
    visits=[]
    def first(frame,event,arg):
        if event=='call' and frame.f_code in {f.__code__ for f in original}:visits.append(frame.f_code)
    out=io.StringIO();err=io.StringIO();sys.setprofile(first)
    try:
        with patch.object(a,'primitive',side_effect=marker),redirect_stdout(out),redirect_stderr(err):
            identity(marker,lambda:e.main(['--self-check']))
    finally:sys.setprofile(previous)
    need((e.main,a.self_check,a.check_primitives)==original)
    need(visits[:3]==[f.__code__ for f in original] and not out.getvalue() and not err.getvalue())
print('strict CLI/parser/error/check-catch source checks complete')
`;
it('keeps strict CLI query faults distinct from errors inside unchanged real first explicit check',async()=>{
  const packets=[saved[7],...helpers.filter(p=>p.state.helper==='variantTrace'),ordinaryExtra];
  for(const packet of packets) await admit(packet);
  await independent(cli,packets);
});

const directGraph = String.raw`
import ast
# Direct AST edges from FINAL real source, never used to synthesize a baseline.
trees={m:ast.parse(Path(m.__file__).read_text(encoding='utf-8')) for m in (e,a,d,g)}
def node(module,name):return next(n for n in trees[module].body if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)) and n.name==name)
def call_name(call):
    f=call.func
    if isinstance(f,ast.Name):return f.id
    if isinstance(f,ast.Attribute):
        if isinstance(f.value,ast.Name):return f.value.id+'.'+f.attr
        return f.attr
    return None
def ordered_calls(n):
    found=[]
    def walk(x):
        if isinstance(x,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef,ast.Lambda)) and x is not n:return
        for child in ast.iter_child_nodes(x):walk(child)
        if isinstance(x,ast.Call):found.append(call_name(x))
    walk(n);return found
def check_edges(module,name):
    return [v for v in ordered_calls(node(module,name)) if v and (v.split('.')[-1].startswith('check_') or v.split('.')[-1]=='self_check')]
need(check_edges(e,'main')==['authority.self_check','check_cli','check_cli_protocol','check_loader_identity'])
need(check_edges(a,'self_check')==['check_primitives','check_guards','check_native_admission','check_graph','check_direct_graph',
 'check_loader_identity','check_hand_anchors','check_public_protocol','check_mixed_zero','check_padding_bindings','check_binding_call_graph'])
need(check_edges(a,'check_public_protocol')==['check_whole_binding','check_public_mutation'])
need('verify' in ordered_calls(node(a,'check_whole_binding')) and 'verify' in ordered_calls(node(a,'check_public_mutation')))
need(ordered_calls(node(a,'verify'))[:1]==['_expected_public'])
need(ordered_calls(node(a,'_bound_evidence'))==['_native_bindings','_BoundGraph','_evaluate','graph.finish'])
need('_GENERIC.check_primitives' not in ordered_calls(node(a,'check_primitives')))
sqrt_node=node(d,'sqrt_reference');exp_node=node(d,'exp_reference')
need('isqrt' in ordered_calls(sqrt_node) and '_isolate' in ordered_calls(sqrt_node))
need(any(isinstance(x,ast.BinOp) and isinstance(x.op,ast.LShift) and isinstance(x.left,ast.Constant) and x.left.value==1 and isinstance(x.right,ast.Constant) and x.right.value==256 for x in ast.walk(sqrt_node)))
need(any(isinstance(x,ast.keyword) and x.arg=='prec' and isinstance(x.value,ast.Constant) and x.value.value==120 for x in ast.walk(exp_node)))
need('context.exp' in ordered_calls(exp_node) and 'context.next_minus' in ordered_calls(exp_node) and 'context.next_plus' in ordered_calls(exp_node))
need(not {'math.sqrt','math.exp'}.intersection(ordered_calls(sqrt_node)+ordered_calls(exp_node)))
# All real explicit check/hook nested code identities, not guessed old59 counts.
real={getattr(m,n).__code__:m.__name__+'.'+n for m,names in ((a,checks_a),(e,checks_e)) for n in names}
observed=[]
def dispatch(frame,event,arg):
    if event=='call' and frame.f_code in real:observed.append(real[frame.f_code])
sys.setprofile(dispatch)
try:
    with redirect_stdout(io.StringIO()):need(e.main(['--self-check'])==0)
finally:sys.setprofile(previous)
expected=[a.__name__+'.'+n for n in ['self_check','check_primitives','check_guards','check_native_admission','check_graph',
 'check_direct_graph','check_loader_identity','check_hand_anchors','check_public_protocol','check_whole_binding',
 'check_public_mutation','check_public_mutation','check_mixed_zero','check_padding_bindings','check_binding_call_graph']]
expected += [e.__name__+'.'+n for n in ['check_cli','check_cli_protocol','check_loader_identity']]
need(observed==expected,('actual ordered dispatch',observed,expected))
# The self-check branch is outside every query Fault handler.
main=node(e,'main');first=next(n for n in main.body if isinstance(n,ast.If))
need(any(isinstance(n,ast.Call) and call_name(n)=='authority.self_check' for n in ast.walk(first)))
need(not any(isinstance(n,ast.Try) for n in ast.walk(first)))
print('actual direct AST/ordered real dispatch checked')
`;
it('pins actual FINAL direct AST edges and ordered explicit real-code dispatch, with no old59 count',async()=>{
  await independent(guardSource+directGraph,[saved[7]]);
},15_000);

const guardSource = String.raw`
import ast
refusal='IV60 explicit self-check requires non-optimized Python.'
for module,names in ((a,checks_a),(e,checks_e)):
    tree=ast.parse(Path(module.__file__).read_text(encoding='utf-8'))
    declared={n.name:n for n in tree.body if isinstance(n,ast.FunctionDef)}
    need({n for n in declared if n.startswith('check_') or n=='self_check'}==set(names),'Explicit guard set differs.')
    for name in names:
        n=declared[name];body=n.body
        if isinstance(body[0],ast.Expr) and isinstance(body[0].value,ast.Constant) and isinstance(body[0].value.value,str):body=body[1:]
        guard=body[0]
        need(isinstance(guard,ast.If) and isinstance(guard.test,ast.UnaryOp) and isinstance(guard.test.op,ast.Not)
            and isinstance(guard.test.operand,ast.Name) and guard.test.operand.id=='__debug__',name+': first executable statement must be the real guard.')
        need(not guard.orelse and len(guard.body)==1 and isinstance(guard.body[0],ast.Raise),name+': guard must raise directly.')
        error=guard.body[0].exc
        need(isinstance(error,ast.Call) and isinstance(error.func,ast.Name) and error.func.id=='RuntimeError'
            and len(error.args)==1 and isinstance(error.args[0],ast.Constant) and error.args[0].value==refusal
            and not error.keywords,name+': exact refusal differs.')
        f=getattr(module,name)
        need(f.__globals__ is vars(module) and Path(f.__code__.co_filename).resolve()==Path(module.__file__).resolve())
`;
const optimized = guardSource + String.raw`
need(not __debug__,'Expected -O.')
# Ordinary require grading, actual whole verification and both CLI transports stay active.
marker=fault(lambda:a.require(False,'active','ACTIVE'),'ACTIVE');need(str(marker)=='active')
for p,expected in zip(packets,reports):
    need(a.verify(p['state'],p['record'])==expected)
    bad=dict(p['record'],__different__=0);fault(lambda:a.verify(p['state'],bad))
    source=json.dumps(p,allow_nan=False)
    for args,payload in ((['--verify',source],''),(['--verify','-'],source)):
        out,err=io.StringIO(),io.StringIO()
        with patch.object(sys,'stdin',io.StringIO(payload)),redirect_stdout(out),redirect_stderr(err):status=e.main(args)
        need(status==0 and not err.getvalue());a.bit_exact(json.loads(out.getvalue()),expected)
    out=io.StringIO();err=io.StringIO()
    with redirect_stdout(out),redirect_stderr(err):status=e.main(['--verify',json.dumps(dict(state=p['state'],record=bad),allow_nan=False)])
    rejected=json.loads(out.getvalue())
    need(status==1 and not err.getvalue() and tuple(rejected)==('status','chapter','code','reason'))
    need(rejected['status']=='verification-failed' and rejected['chapter']=='IV-60')
try:e.main(['--self-check'])
except RuntimeError as error:need(type(error) is RuntimeError and str(error)==refusal)
else:raise AssertionError('main self-check ran under -O.')
import copy
called=[]
def mutation(record):called.append(record);raise AssertionError('Optimized callback ran.')
for module,names in ((a,checks_a),(e,checks_e)):
    for name in names:
        f=getattr(module,name)
        args=() if f.__code__.co_argcount==0 else (
            (packets[0]['state'],packets[0]['record'],mutation) if name=='check_public_mutation'
            else (packets[0]['state'],packets[0]['record']) if name in ('check_whole_binding','check_binding_call_graph','check_cli_binding')
            else ({},))
        # Refusal precedes baseline verification, cloning, callback and CLI authority loading.
        with (patch.object(a,'verify',side_effect=AssertionError('Optimized check entered verify')),
              patch.object(copy,'deepcopy',side_effect=AssertionError('Optimized check cloned')),
              patch.object(e,'_authority',side_effect=AssertionError('Optimized check loaded authority'))):
            try:f(*args)
            except RuntimeError as error:need(type(error) is RuntimeError and str(error)==refusal)
            else:raise AssertionError(name+' did not refuse -O.')
need(not called)
print('real explicit guards and optimized ordinary grading checked')
`;
it('requires REAL -O refusal on every actual explicit check/hook while whole verification remains active',async()=>{
  const packets=[saved[7],ordinaryExtra,...helpers.filter(p=>p.state.helper==='variantTrace')];
  for(const packet of packets) await admit(packet);
  await independent(optimized,packets,true);
});

it('preserves actual raw17 descriptors, once capture, preflight, callbacks, freezing and native words',async()=>{
  for(const packet of [...saved,...helpers]) await admit(packet);
  const fields=Object.keys(DEFAULT_IV60),raw={...DEFAULT_IV60,q:-0};
  const descriptors:string[]=[],getter={count:0};
  const proxy=new Proxy(raw,{getOwnPropertyDescriptor(target,key){descriptors.push(String(key));return Reflect.getOwnPropertyDescriptor(target,key);}});
  const state=variantState(proxy);expect(descriptors).toEqual(fields);
  expect(Object.is(state.q,-0)).toBe(true);expect(Object.isFrozen(state)).toBe(true);
  expect(variantState(Object.assign(Object.create(null),DEFAULT_IV60))).toEqual(DEFAULT_IV60);
  expect(variantState(Object.freeze({...DEFAULT_IV60}))).toEqual(DEFAULT_IV60);
  raw.q=1;expect(Object.is(state.q,-0)).toBe(true);
  const accessor:any={...DEFAULT_IV60,mode:NaN};
  Object.defineProperty(accessor,'key2',{enumerable:true,get(){getter.count++;return 1;}});
  try{variantState(accessor);throw Error('Accessor accepted.');}catch(error){
    expect(error).toBeInstanceOf(NumericalFault);expect((error as Error).message).toBe('state.key2 must be an own data field, not an accessor.');
  }
  expect(getter.count).toBe(0);
  try{variantState({...DEFAULT_IV60,mode:7,memory21:NaN});throw Error('Nonfinite accepted.');}catch(error){
    expect(error).toBeInstanceOf(NumericalFault);expect((error as NumericalFault).code).toBe('NONFINITE');
  }
  for(const value of [Object.assign(Object.create({q:1}),DEFAULT_IV60),{...DEFAULT_IV60,[Symbol('extra')]:0},[],true])
    expect(()=>variantState(value)).toThrow(NumericalFault);
  const trace=variantTrace();trace.add('before','Saved','y=x','Existing collector',{x:-0},{y:-0});
  const before=clone({outputs:trace.outputs,steps:trace.steps});
  for(const [value,prefix,code] of [
    [{...DEFAULT_IV60,mode:1,key0:0},'valid','FULLY_MASKED_ROW'],
    [{...DEFAULT_IV60,mode:1,key0:0},'1bad','INVALID_INPUT'],
    [{...DEFAULT_IV60,mode:1,key0:0,key2:2},'1bad','INVALID_INPUT']
  ] as const){
    try{evaluateVariant(value,trace,prefix);throw Error('Preflight accepted.');}catch(error){
      expect(error).toBeInstanceOf(NumericalFault);expect((error as NumericalFault).code).toBe(code);
      if(code==='FULLY_MASKED_ROW')expect((error as Error).message).toBe('This query has no allowed keys; no probability distribution exists.');
    }
    expect(trace.outputs).toEqual(before.outputs);expect(trace.steps).toEqual(before.steps);
  }
  // JSON cannot carry descriptors or getters: these assertions use the real public APIs.
  let gets=0;const input:any={};Object.defineProperty(input,'x',{enumerable:true,get(){gets++;return -0;}});
  trace.add('once','L','E','X',input,{y:-0});expect(gets).toBe(1);
  expect(Object.isFrozen(trace)).toBe(true);expect(Object.isFrozen(trace.steps[1])).toBe(true);
  expect(Object.isFrozen(trace.steps[1].inputs)).toBe(true);expect(Object.is(trace.steps[1].inputs.x,-0)).toBe(true);
  const marker=new Error('observer identity');const observed={outputs:{},steps:[],add(){throw marker;}};
  try{evaluateVariant(DEFAULT_IV60,observed,'Observer');throw Error('Observer swallowed.');}catch(error){expect(error).toBe(marker);}
  const reflected=new Proxy({...DEFAULT_IV60},{ownKeys(){throw marker;}});
  try{deriveIV60(reflected);throw Error('Reflection swallowed.');}catch(error){expect(error).toBe(marker);}
  function frozen(value:any):void{
    if(value&&typeof value==='object'){expect(Object.isFrozen(value)).toBe(true);for(const child of Object.values(value))frozen(child);}
  }
  for(const packet of saved)frozen(packet.record);
  for(const packet of helpers)if(packet.state.helper==='evaluateVariant'&&!packet.record.error)frozen(packet.record.result);
  const signed=saved.find(p=>p.state.mode===2&&Object.is(p.state.query00,-0)&&p.state.memory11===-1&&p.state.key1===1)!;
  const tensor=(name:string)=>signed.record.tensors.find((t:any)=>t.id==='variant_'+name).values;
  const wordEqual=(actual:any[],expected:any[])=>{expect(actual.length).toBe(expected.length);actual.forEach((v,i)=>expect(Object.is(v,expected[i])).toBe(true));};
  wordEqual(tensor('Q').slice(0,2),[-0,-0]);wordEqual(tensor('Scores').slice(0,3),[-0,0,-0]);
  wordEqual(tensor('Maxima').slice(0,1),[0]);
  wordEqual(tensor('NativeArguments').slice(2,8),[-0,1,0,1,-0,1]);
  const negative=saved.find(p=>p.state.mode===2&&p.state.memory11===-1&&p.state.key1===0)!;
  expect(Object.is(negative.record.tensors.find((t:any)=>t.id==='variant_WeightedProducts').values[3],-0)).toBe(true);
},30_000);

it('preserves actual trace cap/ID/operand precedence, partials, index order and inherited proto alias omission',async()=>{
  for(const packet of helpers) await admit(packet);
  const capped=helpers.find(p=>p.state.helper==='variantTrace'&&p.state.calls.length===513)!;
  expect(capped.record.error.code).toBe('UNSUPPORTED_SIZE');expect(capped.record.trace.steps).toHaveLength(512);
  const proto=helpers.find(p=>p.state.helper==='variantTrace'&&p.state.calls[0]?.id==='__proto')!;
  expect(Object.keys(proto.record.outputs)).toEqual([]);expect(proto.record.steps).toHaveLength(1);
  const order=helpers.find(p=>p.state.helper==='variantTrace'&&p.state.calls[0]?.id==='Order')!;
  expect(Object.keys(order.record.steps[0].inputs)).toEqual(['0','2','10','4294967294','beta','01','4294967295','-0','1e0']);
  const trace=variantTrace();let reads=0;
  for(let i=0;i<512;i++)trace.add('c'+i,'','','',{},{});
  const inputs:any={};Object.defineProperty(inputs,'x',{enumerable:true,get(){reads++;return NaN;}});
  try{trace.add('c0','','','',inputs,{});throw Error('Duplicate accepted.');}catch(error){expect((error as Error).message).toBe('Trace IDs must be nonempty and unique.');}
  expect(reads).toBe(0);
  try{trace.add('c512','','','',inputs,{});throw Error('Nonfinite accepted.');}catch(error){expect((error as NumericalFault).code).toBe('NONFINITE');}
  expect(reads).toBe(1);expect(trace.steps).toHaveLength(512);
  try{trace.add('c512','','','',{},{});throw Error('Cap accepted.');}catch(error){expect((error as NumericalFault).code).toBe('UNSUPPORTED_SIZE');}
  expect(trace.steps).toHaveLength(512);expect(Object.keys(trace.outputs)).toHaveLength(0);
  // Exact six-field invocation schema is separate from producer's positional add API.
  const packet=helpers.find(p=>p.state.helper==='variantTrace'&&p.state.calls[0]?.id==='saved')!;
  const invalid=clone(packet);invalid.state.calls[0]=Object.fromEntries(Object.entries(invalid.state.calls[0]).reverse());
  await reject(invalid);
},15_000);

it('checks whole actual field families in one process after all baselines are admitted',async()=>{
  const packets=[saved[7],saved[23],saved[39]];
  for(const packet of packets) await admit(packet);
  await independent(String.raw`
from copy import deepcopy
for p in packets:
    s,r=p['state'],p['record']
    for t_index,tensor in enumerate(r['tensors']):
        for field in ('id','shape','axes','dtype','provenance','precision'):
            changed=deepcopy(r);t=changed['tensors'][t_index]
            if field=='shape':t[field][0]+=1
            elif field=='axes':t[field][0]+='!'
            elif field=='precision':t[field]+=1
            else:t[field]+='!'
            fault(lambda:a.verify(s,changed))
        for i,value in enumerate(tensor['values']):
            changed=deepcopy(r)
            changed['tensors'][t_index]['values'][i]=(not value if type(value) is bool else 0.0 if value!=0 else 1.0)
            fault(lambda:a.verify(s,changed))
    for key,value in r['outputs'].items():
        changed=deepcopy(r);changed['outputs'][key]=0.0 if value!=0 else 1.0;fault(lambda:a.verify(s,changed))
    # Frame operands, labels, aliases, native metadata and omitted forbidden shifts.
    for i,frame in enumerate(r['steps']):
        for field in ('id','label','equation','explanation'):
            changed=deepcopy(r);changed['steps'][i][field]+='!';fault(lambda:a.verify(s,changed))
        for side in ('inputs','outputs'):
            for key,value in frame[side].items():
                changed=deepcopy(r);changed['steps'][i][side][key]=0.0 if value!=0 else 1.0;fault(lambda:a.verify(s,changed))
    for key,value in r['texts'].items():
        changed=deepcopy(r);changed['texts'][key]=value+'!' if type(value) is str else value+['!']
        fault(lambda:a.verify(s,changed))
print('actual whole field-family mutations checked')
`,packets);
},60_000);

it('checks adopted complete mode/padding cardinalities, copies and exact source-origin/storage traversal',async()=>{
  for(const packet of saved) await admit(packet);
  for(const {state,record} of saved){
    if(record.status!=='defined')continue;
    const tq=state.mode===0?3:2,tk=state.mode===1?2:3;
    const allowed=Array.from({length:tq},(_,i)=>Array.from({length:tk},(_,j)=>state['key'+j]===1&&(state.mode!==1||j<=i)));
    const count=allowed.flat().filter(Boolean).length;
    expect(record.steps.length).toBe(3+3*tq+4*tk+3*tq*tk);
    expect(record.tensors.reduce((n:number,t:any)=>n+t.values.length,0)).toBe(45+14*tq+16*tk+11*tq*tk+3*(1+count));
    expect(Object.keys(record.outputs).length).toBe(28+8*tq+12*tk+10*tq*tk+count+2*(13+2*tq));
    const tensor=(name:string)=>record.tensors.find((t:any)=>t.id==='variant_'+name);
    expect(tensor('Allowed').values).toEqual(allowed.flat());
    expect(tensor('Scores').shape).toEqual([1,1,tq,tk]);expect(tensor('Scores').axes).toEqual(['B','H','Tq','Tk']);
    expect(tensor('WeightedProducts').shape).toEqual([tq,tk,2]);
    expect(tensor('SourceOrigins').values).toEqual([state.mode===0?1:0,state.mode===1?0:1]);
    const ids=['variant_sqrt'];for(let i=0;i<tq;i++)for(let j=0;j<tk;j++)if(allowed[i][j])ids.push(`variant_exp_${i}_${j}`);
    expect(record.texts.nativeIds).toEqual(ids);expect(tensor('NativeArguments').shape).toEqual([1+count,2]);
    const frames=['variant_setup'];
    for(const name of ['Q','K','V'])for(let i=0;i<(name==='Q'?tq:tk);i++)for(let d=0;d<2;d++)frames.push(`variant_project_${name}_${i}_${d}`);
    frames.push('variant_scale');for(let i=0;i<tq;i++)for(let j=0;j<tk;j++)frames.push(`variant_score_${i}_${j}`);
    for(let i=0;i<tq;i++)frames.push(`variant_row_${i}`);
    for(let i=0;i<tq;i++)for(let j=0;j<tk;j++)for(let d=0;d<2;d++)frames.push(`variant_weighted_${i}_${j}_${d}`);
    frames.push('finish');expect(record.steps.map((f:any)=>f.id)).toEqual(frames);
    for(const f of record.steps)for(const [key,value] of Object.entries(f.outputs))expect(Object.is(record.outputs[f.id+'_'+key],value)).toBe(true);
    for(let i=0;i<tq;i++)for(let j=0;j<tk;j++){
      const row=record.steps.find((f:any)=>f.id===`variant_row_${i}`);
      expect(Object.hasOwn(row.outputs,'shifted'+j)).toBe(allowed[i][j]);
      if(!allowed[i][j]){
        expect(Object.is(tensor('Terms').values[i*tk+j],0)).toBe(true);
        expect(Object.is(tensor('Probabilities').values[i*tk+j],0)).toBe(true);
      }
      for(let d=0;d<2;d++){
        const frame=record.steps.find((f:any)=>f.id===`variant_weighted_${i}_${j}_${d}`),offset=(i*tk+j)*2+d;
        expect(frame.inputs.storageOffset).toBe(offset);expect(frame.inputs.outputOffset).toBe(2*i+d);
        expect(Object.is(frame.outputs.product,tensor('WeightedProducts').values[offset])).toBe(true);
        expect(Object.is(frame.outputs.sum,tensor('WeightedPartials').values[offset])).toBe(true);
      }
    }
    for(const [gain,suffix,slots] of [['q','WQ',[0,2,3]],['k','WK',[0,3]],['v','WV',[0,1,3]]] as const)
      tensor(suffix).values.forEach((v:number,i:number)=>expect(Object.is(v,(slots as readonly number[]).includes(i)?state[gain]:0)).toBe(true));
  }
},15_000);

it('performs complete raw/prefix/mask preflight before reading trace or calling any native; unknowns escape',async()=>{
  for(const packet of saved) await admit(packet);
  const sqrt=Math.sqrt,exp=Math.exp;let natives=0,accesses=0;
  const trace:any={get add(){accesses++;throw Error('premature trace access');}};
  Math.sqrt=(x:number)=>{natives++;return sqrt(x);};Math.exp=(x:number)=>{natives++;return exp(x);};
  try{
    for(const [value,prefix,code] of [
      [{...DEFAULT_IV60,mode:7,memory21:NaN},'1bad','NONFINITE'],
      [{...DEFAULT_IV60,mode:1,key0:0,key2:2},'1bad','INVALID_INPUT'],
      [{...DEFAULT_IV60,mode:1,key0:0},'1bad','INVALID_INPUT'],
      [{...DEFAULT_IV60,mode:1,key0:0},'Valid','FULLY_MASKED_ROW']
    ] as const){
      try{evaluateVariant(value,trace,prefix);throw Error('Preflight accepted.');}catch(error){
        expect(error).toBeInstanceOf(NumericalFault);expect((error as NumericalFault).code).toBe(code);
      }
      expect(natives).toBe(0);expect(accesses).toBe(0);
    }
    for(const marker of [new Error('native programmer'),new RangeError('native resources')]){
      Math.sqrt=()=>{throw marker;};
      try{deriveIV60(DEFAULT_IV60);throw Error('Native error swallowed.');}catch(error){expect(error).toBe(marker);}
    }
  }finally{Math.sqrt=sqrt;Math.exp=exp;}
},15_000);
