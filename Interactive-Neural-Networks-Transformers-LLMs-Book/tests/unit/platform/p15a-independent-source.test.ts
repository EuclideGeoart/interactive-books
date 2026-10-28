// SOURCE ONLY — every import, actual capture, subprocess, AST/profile and check is UNRUN.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { NumericalFault } from '../../../src/platform/numerics';
import { decoderBlock, decoderState, decoderTrace, evaluateDecoder } from '../../../src/parts/p15/model/decoder';
import { DEFAULT_IV59, deriveIV59 } from '../../../src/parts/p15/model/iv59';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';

const authorityPath = resolve(ROOT, 'oracle/p15/iv59_exact.py');
const canonicalPath = resolve(ROOT, 'code/python/p15/iv59.py');
type Call = { id: string; label: string; equation: string; explanation: string; inputs: Record<string, number>; outputs: Record<string, number> };
type Selector = { helper: 'DEFAULT_IV59' } | { helper: 'decoderState'; value: unknown }
  | { helper: 'decoderBlock'; features: unknown; gains: unknown; prefix: string }
  | { helper: 'evaluateDecoder'; value: unknown; prefix: string }
  | { helper: 'decoderTrace'; calls: Call[] };
type Capture = { state: unknown; record: any };
const gains = { q: 1, k: .5, v: 1, o: .25, f: .25 };
const call = (id: string, inputs: Record<string, number> = { x: -0 }, outputs: Record<string, number> = { y: -0 }): Call =>
  ({ id, label: 'Saved witness', equation: 'y=x', explanation: 'Copy the captured word.', inputs, outputs });
function actual(state: Selector): Capture {
  const trace = decoderTrace(), saved = () => ({ outputs: trace.outputs, steps: trace.steps });
  let record: unknown;
  try {
    switch (state.helper) {
      case 'DEFAULT_IV59': record = DEFAULT_IV59; break;
      case 'decoderState': record = decoderState(state.value); break;
      case 'decoderBlock': record = { result: decoderBlock(state.features, state.gains, trace, state.prefix), trace: saved() }; break;
      case 'evaluateDecoder': record = { result: evaluateDecoder(state.value, trace, state.prefix), trace: saved() }; break;
      case 'decoderTrace':
        for (const c of state.calls) trace.add(c.id, c.label, c.equation, c.explanation, c.inputs, c.outputs);
        record = saved(); break;
    }
  } catch (error) {
    if (!(error instanceof NumericalFault)) throw error;
    const fault = { error: { code: error.code, reason: error.message } };
    record = state.helper === 'decoderState' || state.helper === 'DEFAULT_IV59' ? fault : { ...fault, trace: saved() };
  }
  return { state, record };
}
const helperFields: Record<string, string[]> = { decoderState: ['helper', 'value'], DEFAULT_IV59: ['helper'],
  decoderBlock: ['helper', 'features', 'gains', 'prefix'], evaluateDecoder: ['helper', 'value', 'prefix'], decoderTrace: ['helper', 'calls'] };
async function admit(capture: Capture, registerCleanup?: Parameters<typeof python>[3]): Promise<void> {
  const report = JSON.parse(await python([authorityPath, '--verify', '-'], transport(capture), ROOT, registerCleanup));
  const helper = (capture.state as { helper?: string })?.helper;
  if (capture.record.error) {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-helper-fault', chapter: 'IV-59', scope: 'complete-captured-helper-fault', code: capture.record.error.code });
  } else if (helper && Object.hasOwn(helperFields, helper) && Object.keys(capture.state as object).length === helperFields[helper].length
    && helperFields[helper].every(key => Object.hasOwn(capture.state as object, key))) {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'helper']);
    expect(report).toEqual({ status: 'verified-helper', chapter: 'IV-59', scope: 'complete-ordered-public-helper', helper });
  } else if (capture.record.status === 'unavailable') {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-59', scope: 'complete-unavailable-record', code: capture.record.code });
  } else {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-59', scope: 'complete-ordered-public-record', frames: capture.record.steps.length,
      tensors: capture.record.tensors.length, outputs: Object.keys(capture.record.outputs).length, texts: Object.keys(capture.record.texts).length });
  }
}
let captured: Capture, canonical: Capture, helpers: Capture[], faults: Capture[];
const fixtureCleanups: (() => Promise<void>)[] = [];
let fixtureFinished = false;
const ownFixtureChild = (cleanup: () => Promise<void>): void => {
  if (fixtureFinished) throw new Error('IV59 fixture child owner has finished.');
  fixtureCleanups.push(cleanup);
};
// Register before setup so failed/timed-out beforeAll still has an owner.
afterAll(async () => {
  fixtureFinished = true;
  const results = await Promise.allSettled(fixtureCleanups.map(cleanup => cleanup()));
  for (const result of results) if (result.status === 'rejected') throw result.reason;
});
beforeAll(async () => {
  // ONE actual central TS derivation; full native evidence crosses Node -> oracle before hooks/views.
  captured = { state: DEFAULT_IV59, record: deriveIV59(DEFAULT_IV59) }; await admit(captured, ownFixtureChild);
  // Complete canonical root is captured in a SEPARATE process before the three-file harness starts.
  canonical = { state: DEFAULT_IV59, record: JSON.parse(await python([canonicalPath, '-'], transport(DEFAULT_IV59), ROOT, ownFixtureChild)) }; await admit(canonical, ownFixtureChild);
  helpers = [
    { helper: 'DEFAULT_IV59' }, { helper: 'decoderState', value: { ...DEFAULT_IV59, q1: -0, biasEOS: -0 } },
    { helper: 'decoderBlock', features: [1, -0], gains, prefix: 'One' },
    { helper: 'decoderBlock', features: [-16, 16, 0, -0], gains: { ...gains, o: -0 }, prefix: 'Two_2' },
    { helper: 'decoderBlock', features: [-16, 16, 0, 0, 16, -16], gains, prefix: 'Three' },
    { helper: 'evaluateDecoder', value: DEFAULT_IV59, prefix: 'Whole' },
    { helper: 'evaluateDecoder', value: { ...DEFAULT_IV59, token0: 512, token1: 512, positionScale: -0, o1: 0, f1: 0, o2: 0, f2: 0 }, prefix: 'Zero' },
    { helper: 'decoderTrace', calls: [call('keep'), call('next')] },
    { helper: 'decoderState', value: { ...DEFAULT_IV59, token0: 99, biasEOS: false } },
    { helper: 'decoderBlock', features: [17, false], gains: {}, prefix: '' },
    { helper: 'decoderBlock', features: [17, 0], gains: { q: false }, prefix: '' },
    { helper: 'decoderBlock', features: [1, 0], gains: { ...gains, q: 2, f: false }, prefix: '' },
    { helper: 'decoderBlock', features: [1, 0], gains, prefix: 'bad-prefix' },
    { helper: 'evaluateDecoder', value: {}, prefix: '' },
    { helper: 'decoderTrace', calls: [call('same'), call('same', { x: false as unknown as number })] },
    { helper: 'decoderTrace', calls: [...Array.from({ length: 512 }, (_, i) => call(`s${i}`)), call('full', { x: false as unknown as number })] },
    { helper: 'decoderTrace', calls: [...Array.from({ length: 512 }, (_, i) => call(`s${i}`)), call('full')] },
    { helper: 'decoderTrace', calls: [call('ordered', Object.fromEntries([['2', -0], ['1', 1], ['01', 2], ['4294967294', 3], ['4294967295', 4]]), { z: -0 })] },
    { helper: 'decoderTrace', calls: [call('__proto', {}, { _: 1 })] },
    { helper: 'decoderTrace', calls: [call('a', {}, { b_c: -0 }), call('a_b', {}, { c: 1 })] },
    { helper: 'decoderTrace', calls: [call('large', { x: 1e100 }, { y: 1e100 })] },
    { helper: 'decoderTrace', calls: [call('rounded', { x: 1000000000000000100 }, { y: 1000000000000000100 })] },
  ].map(s => actual(s as Selector));
  for (const capture of helpers) await admit(capture, ownFixtureChild);
  faults = [{}, { ...DEFAULT_IV59, helper: 'decoderState', value: {} }].map(state => ({ state, record: deriveIV59(state) }));
  for (const capture of faults) await admit(capture, ownFixtureChild);
}, 120_000);

const prelude = String.raw`
import ast,contextlib,copy,importlib.util,io,json,struct,sys,types
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve()
cp=root/'oracle/p15/iv59_exact.py';ap=root/'oracle/p15/decoder_authority.py';gp=root/'oracle/p13/generalization_authority.py'
cn='book_iv_oracle_p15_iv59_exact';an='book_iv_oracle_p15_decoder_authority';gn='book_iv_oracle_p13_generalization_authority'
request=json.loads(sys.stdin.read())

def ensure(condition,reason):
    if not condition:raise AssertionError(reason)
def codes(code):
    result={code}
    for child in code.co_consts:
        if isinstance(child,types.CodeType):result.update(codes(child))
    return result
# Source-derived CODE objects cover real checks and all nested lambdas/comprehensions,
# including the import interval before function objects have been installed.
check_names={cp:{'check_cli_contract','check_loader_identity'},ap:{'self_check','check_primitives','check_native_references',
    'check_raw_guards','check_hand_anchors','check_maximum_contracts','check_loader_identity','check_whole_binding',
    'check_public_mutation','_expect_fault','_ReferenceGraph','_at','_replace'},gp:{'check_primitives'}}
compiled={p:compile(p.read_text(encoding='utf-8'),str(p),'exec') for p in (cp,ap,gp)}
check_codes=set()
for path,names in check_names.items():
    for code in compiled[path].co_consts:
        if isinstance(code,types.CodeType) and code.co_name in names:
            if code.co_name=='_ReferenceGraph':
                for method in code.co_consts:
                    if isinstance(method,types.CodeType):check_codes.update(codes(method))
            else:check_codes.update(codes(code))
project_files=set();check_events=[];generic_seen=set();executed_codes=set();phase='ordinary';dispatch=[];edges=[]
allowed_generic={'<module>','Fault','SemanticFault','SignedGraph','Fault.__init__','SemanticFault.__init__','require','finite','binary64','word','fraction',
                 'power_two','nearest_even','rn','negative','primitive','bit_exact','check_primitives'}
# shortcut: filename caching requires fixed cwd/resolver/path mappings in these closed windows; remove if writers are added.
# shortcut: code memo assumes immutable code and no external set writers; remove if those windows change.
observer_cwd=Path.cwd();resolved_filenames={};validated_codes={}
def profile(frame,event,arg):
    if event!='call':return
    code=frame.f_code
    raw_filename=code.co_filename
    if raw_filename not in resolved_filenames:
        path=Path(raw_filename)
        resolved_filenames[raw_filename]=path.resolve() if path.is_absolute() and path.is_relative_to(root) else None
    filename=resolved_filenames[raw_filename]
    if filename is not None and id(code) not in validated_codes:
        project_files.add(filename);executed_codes.add(code)
        ensure(filename in (cp,ap,gp),'Unexpected project closure: '+str(filename))
        if filename==gp:
            generic_seen.add(code.co_qualname)
            ensure(code.co_qualname in allowed_generic,'Legacy IV54 task code executed: '+code.co_qualname)
        validated_codes[id(code)]=code
    if phase=='ordinary' and code in check_codes:check_events.append(code)
    label=watched.get(id(code)) if 'watched' in globals() else None
    if phase=='explicit' and label is not None:
        dispatch.append(label);edges.append((label,frame.f_back.f_code))
def check_profile_paths():
    ensure(Path.cwd()==observer_cwd,'Observer cwd changed.')
    for raw_filename,expected in resolved_filenames.items():
        path=Path(raw_filename)
        actual=path.resolve() if path.is_absolute() and path.is_relative_to(root) else None
        ensure(actual==expected,'Observer filename mapping changed: '+raw_filename)
def load(name,path):
    if name in sys.modules:
        module=sys.modules[name]
        ensure(module is not None and Path(module.__file__).resolve()==path,'Harness entry cache collision')
        return module
    spec=importlib.util.spec_from_file_location(name,path);module=importlib.util.module_from_spec(spec)
    sys.modules[name]=module
    try:spec.loader.exec_module(module)
    except BaseException:
        if sys.modules.get(name) is module:del sys.modules[name]
        raise
    return module
previous_profile=sys.getprofile();sys.setprofile(profile)
d=load(cn,cp);a=d.AUTHORITY;g=a._GENERIC
ensure(d is load(cn,cp) and a is d._authority_module() and g is a._generic_module(),'Cached module identity differs')
ensure(sys.modules[cn] is d and sys.modules[an] is a and sys.modules[gn] is g,'Canonical module keys differ')
ensure(d.Fault is a.Fault is g.Fault,'Fault class identity differs')
for module,path,name in ((d,cp,cn),(a,ap,an),(g,gp,gn)):
    ensure(module.__name__==name and Path(module.__file__).resolve()==path and Path(module.__spec__.origin).resolve()==path,'Declaring module file/spec differs')
for name in ('require','rn','word','bit_exact'):ensure(getattr(a,name) is getattr(g,name),'Generic alias differs: '+name)
for cls in (a.Graph,a._ReferenceGraph,a.BoundGraph,a.PublicTrace):ensure(cls.__module__==an,'Wrong class module')
for name in ('save','op','relu','maximum','sum','finish'):ensure(getattr(a.BoundGraph,name) is getattr(a.Graph,name),'Lost inherited method identity')
ensure(a._ReferenceGraph.native is not a.Graph.native and a.BoundGraph.native is not a.Graph.native,'Native override missing')

def invoke(argv,source=''):
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'stdin',io.StringIO(source)),contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):status=d.main(argv)
    return status,out.getvalue(),err.getvalue()
def query(capture,stdin=False):
    source=json.dumps(capture,allow_nan=False)
    status,out,err=invoke(['--verify','-' if stdin else source],source)
    ensure(not err,'Unexpected query stderr: '+err)
    return status,json.loads(out)
def identity(marker,action):
    try:action()
    except BaseException as caught:ensure(caught is marker,'Exception identity changed')
    else:raise AssertionError('Exception was swallowed')
def failure(capture,code=None):
    status,report=query(capture)
    ensure(status==1 and list(report)==['status','chapter','code','reason'],'Malformed failure envelope')
    ensure(report['status']=='verification-failed' and report['chapter']=='IV-59','Malformed failure status')
    if code is not None:ensure(report['code']==code,'Wrong failure code: '+str(report))
    return report
`;

const closureAndDispatch = prelude + String.raw`
assert __debug__, 'Harness requires assertions.'
# Complete final D2 declaring inventory. Ranges count defaults; methods omit self.
a_arities={
'_generic_module':(0,0),'scalar':(1,2),'fraction':(1,1),'negative':(1,1),'primitive':(3,3),'_isolate':(3,3),
'sqrt_reference':(1,1),'exp_reference':(1,1),'admit_native':(4,4),'Graph.__init__':(1,1),'Graph.save':(4,4),
'Graph.op':(4,4),'Graph.relu':(2,2),'Graph.sum':(2,2),'Graph.maximum':(3,3),'Graph.native':(3,3),'Graph.finish':(0,0),
'_finite_raw':(2,2),'_fields':(3,3),'raw_state':(1,1),'_prefix':(1,1),'block_arguments':(3,3),'layer_norm':(3,3),
'project':(4,4),'softmax':(4,5),'attention':(6,6),'feed_forward':(4,4),'block':(4,4),'block_mechanisms':(4,4),
'readout':(4,4),'_evaluate':(2,2),'mechanisms':(2,2),'verify':(2,2),'check_primitives':(0,0),
'check_native_references':(0,0),'check_raw_guards':(0,0),'_expect_fault':(2,2),'_ReferenceGraph.__init__':(0,0),
'_ReferenceGraph.native':(3,3),'check_hand_anchors':(1,1),'self_check':(1,1),'check_public_mutation':(3,3),
'_frame':(6,6),'_trace_number':(2,2),'_trace_exact':(2,3),'PublicTrace.__init__':(0,0),'PublicTrace.snapshot':(0,0),'PublicTrace.add':(6,6),
'_tensor':(5,6),'_native_names':(2,2),'_native_tensors':(2,2),'_native_texts':(1,1),'_attention_state':(1,1),
'_block_texts':(1,1),'_evaluation_texts':(1,1),'BoundGraph.__init__':(2,2),'BoundGraph.native':(3,3),
'_norm_projection':(3,3),'_attention_projection':(3,3),'_residual_projection':(6,6),'_ffn_projection':(4,4),
'_block_projection':(4,4),'_evaluation_projection':(3,3),'_setup':(2,2),'_root_projection':(2,2),
'_keys':(3,3),'_root_natives':(2,2),'_evaluation_bindings':(1,1),'_helper_selector':(1,1),
'_captured':(2,2),'_trace_calls':(2,2),'_helper_expected':(3,3),'_expected_public':(2,2),
'check_maximum_contracts':(0,0),'check_loader_identity':(0,0),'_at':(2,2),'_replace':(3,3),
'check_whole_binding':(2,2),'_entries':(1,1),'_plain':(1,2)}
d_arities={name:(1,1) for name in ('_pairs','_constant','_integer','_floating','read_json','failure','verify_request','main')}
d_arities.update({name:(0,0) for name in ('_authority_module','check_cli_contract','check_loader_identity')})
for module,path,table in ((a,ap,a_arities),(d,cp,d_arities)):
    for name,(required,total) in table.items():
        fn=module
        for part in name.split('.'):fn=getattr(fn,part)
        code=fn.__code__;n=code.co_argcount-int('.' in name)
        assert fn.__module__==module.__name__ and fn.__qualname__==name
        assert fn.__globals__ is module.__dict__
        assert Path(code.co_filename).resolve()==path
        assert (n-len(fn.__defaults__ or ()),n)==(required,total),(name,n)
        assert not code.co_flags & (4|8),name
# Generic aliases retain their declaring file/module/code, including Fault's constructor.
for fn in (g.Fault.__init__,g.SemanticFault.__init__,g.require,g.rn,g.word,g.bit_exact):
    assert fn.__module__==gn and Path(fn.__code__.co_filename).resolve()==gp
assert a.scalar is not g.binary64 and a.primitive is not g.primitive and a.check_primitives is not g.check_primitives
nodes={'a.self_check':a.self_check,'a.check_primitives':a.check_primitives,'g.check_primitives':g.check_primitives,
       'a.check_native_references':a.check_native_references,'a.check_raw_guards':a.check_raw_guards,
       'a.check_hand_anchors':a.check_hand_anchors,'a.check_public_mutation':a.check_public_mutation,
       'a.check_maximum_contracts':a.check_maximum_contracts,'a.check_loader_identity':a.check_loader_identity,
       'd.check_cli_contract':d.check_cli_contract,'d.check_loader_identity':d.check_loader_identity}
watched={id(fn.__code__):name for name,fn in nodes.items()}
for fn in (*nodes.values(),a.check_whole_binding,a._expect_fault,a._at,a._replace,a._ReferenceGraph.__init__,a._ReferenceGraph.native):
    check_codes.update(codes(fn.__code__))
# The trace-only comparator must never replace root/block/evaluation/scalar binding.
route=[]
def route_profile(frame,event,arg):
    profile(frame,event,arg)
    if event=='call' and frame.f_code is a._trace_exact.__code__:route.append(frame.f_code)
sys.setprofile(route_profile)
# Imports, repeated loaders, actual roots, ALL full helpers and known-fault queries: ZERO real/nested checks.
for capture in [request['central'],request['canonical'],*request['helpers'],*request['faults']]:
    for stdin in (False,True):
        route.clear();status,report=query(capture,stdin)
        assert status==0 and report['chapter']=='IV-59'
        assert bool(route)==(capture['state'].get('helper')=='decoderTrace')
assert not check_events
# Future AST pins actual direct dispatch expressions and required argument counts.
trees={path:ast.parse(path.read_text(encoding='utf-8')) for path in (cp,ap,gp)}
def function(path,name):return next(n for n in trees[path].body if isinstance(n,ast.FunctionDef) and n.name==name)
def direct(body):return [n.value for n in body if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call)]
main=function(cp,'main')
branch=next(n for n in main.body if isinstance(n,ast.If) and ast.unparse(n.test)=="argv == ['--self-check']")
assert [ast.unparse(n.func) for n in direct(branch.body)]==['AUTHORITY.self_check','check_cli_contract','check_loader_identity','print']
assert [len(n.args) for n in direct(branch.body)[:3]]==[1,0,0]
assert main.body.index(branch)<next(i for i,n in enumerate(main.body) if isinstance(n,ast.Try))
checks=direct(function(ap,'self_check').body)
assert [ast.unparse(n.func) for n in checks]==['check_primitives','check_native_references','check_raw_guards','check_hand_anchors','check_maximum_contracts','check_loader_identity']
assert [len(n.args) for n in checks]==[0,0,0,1,0,0] and all(not n.keywords for n in checks)
for path,name,expected in ((ap,'check_public_mutation','verify'),(ap,'check_whole_binding','verify')):
    body=function(path,name).body
    callnode=direct(body)[0]
    assert ast.unparse(callnode.func)==expected and [ast.unparse(x) for x in callnode.args]==['state','record']
    assert body.index(next(n for n in body if isinstance(n,ast.ImportFrom) and n.module=='copy'))>body.index(next(n for n in body if isinstance(n,ast.Expr) and n.value is callnode))
# AST cannot execute a check; profile the original real dispatch and its direct callers too.
originals={name:fn.__code__ for name,fn in nodes.items()}
mutation_callers=[code for code in codes(a.check_hand_anchors.__code__) if code.co_name=='<lambda>' and 'check_public_mutation' in code.co_names]
assert len(mutation_callers)==1
phase='explicit'
status,out,err=invoke(['--self-check'])
assert status==0 and not err and out=='IV59 explicit independent reference, guard, CLI and binding-source checks complete; supplied actual records require separate owner checks.\n'
expected=['a.self_check','a.check_primitives','g.check_primitives','a.check_native_references','a.check_raw_guards',
          'a.check_hand_anchors','a.check_public_mutation','a.check_maximum_contracts','a.check_loader_identity',
          'd.check_cli_contract','d.check_loader_identity']
assert dispatch==expected,dispatch
for name,caller in edges:
    parent_code=(a.check_primitives.__code__ if name=='g.check_primitives' else mutation_callers[0] if name=='a.check_public_mutation'
                 else d.main.__code__ if name in ('a.self_check','d.check_cli_contract','d.check_loader_identity') else a.self_check.__code__)
    assert caller is parent_code,name
assert all(fn.__code__ is originals[name] for name,fn in nodes.items())
# Both local check loaders' actual nested classes and CLI unknown callback were visited by original CODE identity.
local_codes={c for fn in (a.check_loader_identity,d.check_loader_identity,d.check_cli_contract) for c in codes(fn.__code__)
             if '<locals>' in c.co_qualname}
assert local_codes and all(Path(c.co_filename).resolve() in (cp,ap) for c in local_codes)
for qualifier,path in (('check_loader_identity.<locals>.FailingLoader',ap),('check_loader_identity.<locals>.FailingLoader.create_module',ap),
                       ('check_loader_identity.<locals>.FailingLoader.exec_module',ap),('check_loader_identity.<locals>.FailingLoader',cp),
                       ('check_loader_identity.<locals>.FailingLoader.create_module',cp),('check_loader_identity.<locals>.FailingLoader.exec_module',cp),
                       ('check_cli_contract.<locals>.unknown',cp)):
    matches=[code for code in local_codes if code.co_qualname==qualifier and Path(code.co_filename).resolve()==path]
    assert len(matches)==1 and matches[0] in executed_codes,(qualifier,path)
assert project_files=={cp,ap,gp}
for module in tuple(sys.modules.values()):
    filename=getattr(module,'__file__',None)
    if isinstance(filename,(str,Path)) and Path(filename).resolve().is_relative_to(root):assert Path(filename).resolve() in project_files
assert not any(name=='numpy' or name.startswith(('numpy.','code.python.','src.')) for name in sys.modules)
sys.setprofile(previous_profile)
check_profile_paths()
print(json.dumps(dict(projectFiles=sorted(str(p.relative_to(root)) for p in project_files),dispatch=dispatch,ordinaryChecks=0)))
`;

const strictBoundaries = prelude + String.raw`
assert __debug__, 'Harness requires assertions.'
central=request['central'];state,record=central['state'],central['record']
for argv in ([],['--verify'],['--unknown','{}'],['{}'],['--self-check','{}'],['--verify','{}','extra']):
    status,out,err=invoke(argv)
    assert status==2 and not out and err=='Usage: iv59_exact.py --verify JSON|- | --self-check\n'
for source in ('{','{} trailing','{"a":1,"a":2}','{"n":{"a":1,"a":2}}','NaN','Infinity','-Infinity','1e9999','-1e9999','9'*310,'9'*5000):
    for stdin in (False,True):
        status,out,err=invoke(['--verify','-' if stdin else source],source)
        report=json.loads(out)
        assert status==1 and not err and list(report)==['status','chapter','code','reason']
        assert report['status']=='verification-failed' and report['chapter']=='IV-59' and report['code']=='INVALID_JSON'
for envelope in (None,[],{},dict(state=state),dict(record=record),dict(central,extra=0)):
    report=failure(envelope,'INVALID_REQUEST');assert report['reason']=='Provide exactly {state,record}.'
limit=sys.get_int_max_str_digits()
assert type(d.read_json('1')) is int and type(d.read_json('9'*308)) is int
assert sys.get_int_max_str_digits()==limit
for token in ('-0','-0.0'):assert a.word(d.read_json(token))=='8000000000000000'
assert a.word(d.read_json('0'))=='0000000000000000'
for source in ('9'*309,'9'*310,'9'*5000):
    try:d.read_json(source)
    except a.Fault as error:assert error.code=='INVALID_JSON'
    else:raise AssertionError('Local finite integer cap was omitted')
assert sys.get_int_max_str_digits()==limit
# Exact selector sets, no mode/key aliases: malformed helpers use ordinary raw-root guards.
for capture in request['faults']:
    status,report=query(capture);assert status==0 and report['status']=='verified-expected-fault'
for capture in request['helpers']:
    if (capture['state']['helper'] in ('decoderBlock','evaluateDecoder') and 'result' in capture['record']):
        for incomplete in (capture['record']['result'],{'result':capture['record']['result']},dict(capture['record'],extra=0)):
            failure(dict(state=capture['state'],record=incomplete),'INVALID_WITNESS')
# Own ACTUAL large trace captures precede direct Part15-local guard probes.
for capture in request['helpers'][-5:]:a.verify(capture['state'],capture['record'])
assert a._trace_number(2**53+1,'direct')==9007199254740992.0
assert a._trace_number(10**300,'direct')==1e300
a._trace_exact(1000000000000000100,float(1000000000000000100))
for huge in (10**400,-(10**400)):
    for side in ('inputs','outputs'):
        collector=a.PublicTrace();collector.add('keep','','','',dict(x=-0.0),dict(y=-0.0))
        try:collector.add('bad','','','',dict(x=huge) if side=='inputs' else {},dict(x=huge) if side=='outputs' else {})
        except a.Fault as error:assert error.code=='NONFINITE' and str(error)=='bad.'+side+'.x must be an actual finite number.'
        else:raise AssertionError('Huge trace integer bypassed finite-before-conversion')
        assert len(collector.steps)==1 and a.word(collector.steps[0]['inputs']['x'])=='8000000000000000'
for invalid in (True,float('inf'),float('nan'),10**400):
    try:a._trace_exact(invalid,1.0)
    except a.Fault as error:assert error.code=='INVALID_WITNESS'
    else:raise AssertionError('Trace WORD comparator admitted bool/nonfinite')
try:a.scalar(2**53+1)
except a.Fault as error:assert error.code=='INVALID_WITNESS'
else:raise AssertionError('Trace repair weakened the ordinary exact scalar guard')
# Trace invocation schema is query misuse, never a captured public NumericalFault.
for calls in ({},[{}],[dict(label='',id='x',equation='',explanation='',inputs={},outputs={})]):
    failure(dict(state=dict(helper='decoderTrace',calls=calls),record={}),'INVALID_REQUEST')
# Known query fault serialization, versus unknown parser/stdin/semantic identities.
markers=(ValueError('foreign value'),json.JSONDecodeError('foreign JSON','',0),MemoryError('allocation'),
         OSError('resource'),RecursionError('depth'),AssertionError('programmer'),RuntimeError('unknown'))
for marker in markers:
    with patch.object(d,'read_json',side_effect=marker):identity(marker,lambda:invoke(['--verify','{}']))
    with patch.object(a,'_expected_public',side_effect=marker):identity(marker,lambda:invoke(['--verify',json.dumps(central)]))
    class BrokenInput:
        def read(self):raise marker
    with patch.object(sys,'stdin',BrokenInput()):identity(marker,lambda:d.main(['--verify','-']))
# The real read_json owns JSON syntax errors; arbitrary json.loads ValueError remains unknown.
for marker in (ValueError('loads value'),MemoryError('loads resource'),RuntimeError('loads bug')):
    with patch.object(d.json,'loads',side_effect=marker):identity(marker,lambda:d.read_json('{}'))
known=a.Fault('EXPLICIT_KNOWN','known verification fault')
with patch.object(a,'_expected_public',side_effect=known):
    report=failure(central,'EXPLICIT_KNOWN');assert report['reason']==str(known)
assert not check_events
# Raise INSIDE UNCHANGED REAL first check: no aggregate/main/check stub can hide a catch.
main_code,aggregate_code,first_code=d.main.__code__,a.self_check.__code__,a.check_primitives.__code__
phase='injected'
for marker in (a.Fault('REAL_FIRST','known class in explicit check'),*markers):
    entered=[]
    def trace(frame,event,arg):
        if event=='call' and frame.f_code in (main_code,aggregate_code,first_code):entered.append(frame.f_code)
        if event=='line' and frame.f_code is first_code:raise marker
        return trace
    previous_trace=sys.gettrace();sys.settrace(trace)
    try:identity(marker,lambda:invoke(['--self-check']))
    finally:sys.settrace(previous_trace)
    assert len(entered)==3 and all(x is y for x,y in zip(entered,(main_code,aggregate_code,first_code)))
assert d.main.__code__ is main_code and a.self_check.__code__ is aggregate_code and a.check_primitives.__code__ is first_code
sys.setprofile(previous_profile)
check_profile_paths()
print('strict CLI and unchanged real-first exception identities preserved')
`;

const loaderBoundaries = prelude + String.raw`
assert __debug__, 'Harness requires assertions.'
for name,path,module,loader in ((an,ap,a,d._authority_module),(gn,gp,g,a._generic_module)):
    for foreign in (None,types.SimpleNamespace(),types.SimpleNamespace(__file__=str(path.with_name('foreign.py'))),types.SimpleNamespace(__file__=7)):
        with patch.dict(sys.modules,{name:foreign}):
            try:loader()
            except ImportError as error:
                assert str(error)==('IV59 authority module identity collision.' if name==an else 'IV59 generic module identity collision.')
            else:raise AssertionError('Foreign cache identity admitted')
            assert sys.modules[name] is foreign
    assert loader() is module
    # Actual source loader rollback: absent key removed, incumbent replacement retained, arbitrary error identity preserved.
    loader_type=type(module.__loader__);original_exec=loader_type.exec_module
    for replace in (False,True):
        for marker in (MemoryError('loader resource'),RuntimeError('loader programmer'),a.Fault('LOADER','known-class loader error')):
            replacement=object()
            def fail(loader_object,loaded):
                if loaded.__name__==name:
                    assert sys.modules[name] is loaded,'Module must register BEFORE execution'
                    if replace:sys.modules[name]=replacement
                    raise marker
                return original_exec(loader_object,loaded)
            with patch.dict(sys.modules):
                del sys.modules[name]
                with patch.object(loader_type,'exec_module',new=fail):identity(marker,loader)
                assert (sys.modules.get(name) is replacement) if replace else (name not in sys.modules)
    assert loader() is module
assert d._authority_module() is a and a._generic_module() is g and d.Fault is a.Fault is g.Fault
assert not check_events
sys.setprofile(previous_profile)
check_profile_paths()
print('exact loader cache identities, rollback and incumbent replacement preserved')
`;

const suppliedHooks = prelude + String.raw`
assert __debug__, 'Harness requires assertions.'
state,record=request['state'],request['record']
# Admission here is a real whole query, BEFORE either explicit hook or scalar/metadata assertions.
report=a.verify(state,record)
assert report['status'] in ('verified','verified-helper','verified-expected-helper-fault')
before=json.dumps(record,allow_nan=False)
phase='supplied';events=[];supplied=record;callback_calls=[]
verify_code=a.verify.__code__;whole_code=a.check_whole_binding.__code__;mutation_code=a.check_public_mutation.__code__
clone_code=copy.deepcopy.__code__
def hook_profile(frame,event,arg):
    profile(frame,event,arg)
    if event!='call':return
    code=frame.f_code
    if code is whole_code:events.append('whole')
    elif code is mutation_code:events.append('mutation')
    elif code is verify_code:
        if events in (['whole'],['mutation']):
            assert frame.f_locals['state'] is state and frame.f_locals['record'] is supplied
        events.append('verify')
    elif code is clone_code:events.append('clone')
sys.setprofile(hook_profile)
for bad in ({},dict(record,__extra_field__=0)):
    supplied=bad
    for hook,args,label in ((a.check_whole_binding,(state,bad),'whole'),
                            (a.check_public_mutation,(state,bad,lambda changed:callback_calls.append(changed)),'mutation')):
        events.clear()
        try:hook(*args)
        except a.Fault:pass
        else:raise AssertionError('Invalid supplied actual baseline admitted')
        assert events[:2]==[label,'verify'] and 'clone' not in events and callback_calls==[]
supplied=record;events.clear()
a.check_whole_binding(state,record)
assert events[:2]==['whole','verify'] and 'clone' in events
assert json.dumps(record,allow_nan=False)==before
# Callback sees a detached full clone; no callback is allowed before complete actual admission.
def mutate(changed):
    callback_calls.append(changed)
    assert events[0:2]==['mutation','verify'] and 'clone' in events
    assert changed is not record and json.dumps(changed,allow_nan=False)==before
    changed.pop(next(iter(changed)))
events.clear();code=a.check_public_mutation(state,record,mutate)
assert type(code) is str and len(callback_calls)==1 and events[:2]==['mutation','verify']
assert json.dumps(record,allow_nan=False)==before
# Clone and callback exceptions are OUTSIDE the expected post-mutation Fault catch.
for marker in (a.Fault('CALLBACK','known class outside query'),ValueError('callback value'),MemoryError('callback resource'),AssertionError('callback assertion')):
    def explode(_changed):raise marker
    identity(marker,lambda:a.check_public_mutation(state,record,explode))
    with patch.object(copy,'deepcopy',side_effect=marker):identity(marker,lambda:a.check_public_mutation(state,record,mutate))
try:a.check_public_mutation(state,record,lambda changed:None)
except AssertionError as error:assert str(error)=='Supplied public record mutation was not rejected.'
else:raise AssertionError('No-op mutation falsely reported rejected')
assert json.dumps(record,allow_nan=False)==before
sys.setprofile(previous_profile)
check_profile_paths()
print('supplied actual whole and mutation hooks completed baseline FIRST')
`;

const nativeBoundaries = prelude + String.raw`
assert __debug__, 'Harness requires assertions.'
state,record=request['state'],request['record']
a.verify(state,record) # Own complete actual native/scalar/copy baseline FIRST.
leaves=a._root_natives(record,'decoder')
reference_codes={a.sqrt_reference.__code__,a.exp_reference.__code__};references=[]
def native_profile(frame,event,arg):
    profile(frame,event,arg)
    if event=='call' and frame.f_code in reference_codes:references.append(frame.f_code)
sys.setprofile(native_profile)
for kind in ('sqrt','exp'):
    leaf=next(x for x in leaves if x['kind']==kind)
    references.clear();a.admit_native(leaf,leaf['id'],kind,leaf['input'])
    assert references==[a.sqrt_reference.__code__ if kind=='sqrt' else a.exp_reference.__code__]
    for changes,code in ((dict(id='wrong',output=0),'NATIVE_BINDING'),(dict(kind='wrong',output=0),'NATIVE_BINDING'),
                         (dict(input=leaf['input']+1,output=0),'INVALID_WITNESS'),(dict(output=0),'NATIVE_OUTPUT'),
                         (dict(output=False),'NONFINITE'),(dict(output=float('inf')),'NONFINITE')):
        references.clear()
        try:a.admit_native(dict(leaf,**changes),leaf['id'],kind,leaf['input'])
        except a.Fault as error:assert error.code==code
        else:raise AssertionError('Native guard failed')
        assert not references,'Identity/argument/finite/positive guard must precede reference'
    bounds=(a.sqrt_reference if kind=='sqrt' else a.exp_reference)(leaf['input'])
    bits=int(a.word(bounds['reference']),16)
    for distance,accepted in ((4,True),(5,False)):
        changed=dict(leaf,output=struct.unpack('>d',(bits+distance).to_bytes(8,'big'))[0])
        # exp(0) has its stricter exact +1 branch, independently of the four-step budget.
        accepted=accepted and not (kind=='exp' and leaf['input']==0)
        try:a.admit_native(changed,leaf['id'],kind,leaf['input'])
        except a.Fault as error:assert not accepted and error.code=='NATIVE_OUTPUT'
        else:assert accepted
# Actual whole-record mutations cover ledger kind/id/argument/output AND a separate copied denominator.
for path,replacement in ((('texts','nativeIds',0),'wrong'),(('texts','nativeKinds',0),'exp'),
                         (('tensors',113,'values',0),-1), (('tensors',113,'values',1),0),
                         (('steps',5,'outputs','denominator'),0)):
    changed=copy.deepcopy(record);parent=changed
    for key in path[:-1]:parent=parent[key]
    parent[path[-1]]=replacement
    failure(dict(state=state,record=changed))
assert not check_events
sys.setprofile(previous_profile)
check_profile_paths()
print('actual native identity, argument, output, reference branches and copies remain bound')
`;

const optimizedBoundaries = prelude + String.raw`
ensure(not __debug__,'Harness must run under -O')
reached=set()
def optimized_profile(frame,event,arg):
    profile(frame,event,arg)
    if event=='call':reached.add(frame.f_code)
sys.setprofile(optimized_profile)
central=request['central'];state,record=central['state'],central['record']
for capture in [central,request['canonical'],*request['helpers'],*request['faults']]:
    status,report=query(capture,True)
    ensure(status==0 and report['chapter']=='IV-59','Whole grading disabled under -O')
for fn in (a.verify,a.admit_native,a.sqrt_reference,a.exp_reference,a.primitive,g.rn,g.bit_exact,a.require,a._trace_number,a._trace_exact):
    ensure(fn.__code__ in reached,'Optimized query skipped required native/RN/binding code: '+fn.__name__)
bad=copy.deepcopy(record);bad['steps'][0]['label']+=' changed';failure(dict(state=state,record=bad),'INVALID_WITNESS')
bad=copy.deepcopy(record);bad['tensors'][113]['values'][1]=0;failure(dict(state=state,record=bad),'NATIVE_OUTPUT')
identity_marker=a.Fault('OPTIMIZED','require remains active')
try:a.require(False,str(identity_marker),identity_marker.code)
except a.Fault as error:ensure(error.code==identity_marker.code and str(error)==str(identity_marker),'Wrong require rejection')
else:raise AssertionError('require disappeared under -O')
ensure(not check_events,'Optimized ordinary query entered real/nested checks')
status,out,err=invoke([]);ensure(status==2 and not out and bool(err),'Optimized noargs must remain misuse2')
# The inherited generic check has an assert-only guard; only ACTUAL new nonremovable guards are claimed.
phase='refusal';entries=[('main',lambda:invoke(['--self-check'])),('self_check',lambda:a.self_check({})),
 ('check_primitives',a.check_primitives),('check_native_references',a.check_native_references),
 ('check_raw_guards',a.check_raw_guards),('check_hand_anchors',lambda:a.check_hand_anchors({})),
 ('check_maximum_contracts',a.check_maximum_contracts),('authority.check_loader_identity',a.check_loader_identity),
 ('check_whole_binding',lambda:a.check_whole_binding(state,record)),
 ('check_public_mutation',lambda:a.check_public_mutation(state,record,lambda changed:None)),
 ('_expect_fault',lambda:a._expect_fault('x',lambda:None)),
 ('check_cli_contract',d.check_cli_contract),('cli.check_loader_identity',d.check_loader_identity)]
for name,action in entries:
    reached.clear()
    try:action()
    except RuntimeError as error:ensure(str(error)=='IV59 self-checks require assertions; remove -O.','Wrong refusal: '+name)
    else:raise AssertionError('Missing nonremovable refusal: '+name)
    ensure(a.verify.__code__ not in reached and copy.deepcopy.__code__ not in reached,'Optimized check performed admission/clone before refusal')
sys.setprofile(previous_profile)
check_profile_paths()
print(json.dumps(dict(ordinaryChecks=0,guards=[name for name,_ in entries],gradingActive=True)))
`;

function packet() { return { central: captured, canonical, helpers, faults }; }
async function hostile(action: (folder: string) => Promise<void>): Promise<void> {
  const folder = mkdtempSync(resolve(tmpdir(), 'book-iv59-independent-'));
  try {
    mkdirSync(resolve(folder, 'oracle/p15'), { recursive: true });
    mkdirSync(resolve(folder, 'oracle/p13'), { recursive: true });
    for (const name of ['iv59_exact.py', 'decoder_authority.py', 'generalization_authority.py',
      'book_iv_oracle_p15_decoder_authority.py', 'book_iv_oracle_p13_generalization_authority.py',
      'oracle/__init__.py', 'oracle/p15/__init__.py', 'oracle/p13/__init__.py',
      'oracle/p15/iv59_exact.py', 'oracle/p15/decoder_authority.py', 'oracle/p13/generalization_authority.py']) {
      writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd project module imported")\n');
    }
    await action(folder);
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

describe('IV59 independent actual-source harness — SOURCE ONLY, ALL UNRUN', () => {
  it('binds the three exact cached files, declaring arities, zero ordinary real/nested checks and final real dispatch', async () => {
    await hostile(async folder => {
      const report = JSON.parse(await python(['-c', closureAndDispatch, ROOT], transport(packet()), folder));
      expect(report).toEqual({ projectFiles: ['oracle/p13/generalization_authority.py', 'oracle/p15/decoder_authority.py', 'oracle/p15/iv59_exact.py'], ordinaryChecks: 0,
        dispatch: ['a.self_check', 'a.check_primitives', 'g.check_primitives', 'a.check_native_references', 'a.check_raw_guards', 'a.check_hand_anchors',
          'a.check_public_mutation', 'a.check_maximum_contracts', 'a.check_loader_identity', 'd.check_cli_contract', 'd.check_loader_identity'] });
      const direct = await launch([authorityPath, '--verify', '-'], transport(captured), folder);
      expect(direct.error).toBeUndefined(); expect(direct.status, direct.stderr).toBe(0);
      expect(JSON.parse(direct.stdout).status).toBe('verified');
    });
  }, 120_000);
  it('keeps strict CLI/envelope/JSON/local integer rules and unchanged real-first error escape', async () => {
    expect(await python(['-c', strictBoundaries, ROOT], transport(packet()))).toBe('strict CLI and unchanged real-first exception identities preserved');
    const misuse = await launch([authorityPath]);
    expect(misuse.error).toBeUndefined(); expect(misuse.status).toBe(2); expect(misuse.stdout).toBe('');
    expect(misuse.stderr).toBe('Usage: iv59_exact.py --verify JSON|- | --self-check\n');
  }, 120_000);
  it('preserves real loader collisions, exception identities and exact rollback ownership', async () => {
    await hostile(async folder => expect(await python(['-c', loaderBoundaries, ROOT], transport({}), folder))
      .toBe('exact loader cache identities, rollback and incumbent replacement preserved'));
  });
  it('keeps native/RN/whole grading active under -O and refuses each actual guarded check', async () => {
    const report = JSON.parse(await python(['-O', '-c', optimizedBoundaries, ROOT], transport(packet())));
    expect(report).toEqual({ ordinaryChecks: 0, gradingActive: true, guards: ['main', 'self_check', 'check_primitives', 'check_native_references',
      'check_raw_guards', 'check_hand_anchors', 'check_maximum_contracts', 'authority.check_loader_identity', 'check_whole_binding',
      'check_public_mutation', '_expect_fault', 'check_cli_contract', 'cli.check_loader_identity'] });
  }, 120_000);
  it('admits the actual native root before checking native guard precedence/reference branches/copy mutations', async () => {
    expect(await python(['-c', nativeBoundaries, ROOT], transport(captured)))
      .toBe('actual native identity, argument, output, reference branches and copies remain bound');
  }, 120_000);
  // Finite owner measurement after the combined producer body exceeded 120s.
  for (const producer of ['TS', 'Python']) it(`supplies ${producer} actual root to arity2/arity3 hooks baseline FIRST`, async () => {
    const capture = producer === 'TS' ? captured : canonical;
    const before = transport(capture);
    await hostile(async folder => expect(await python(['-c', suppliedHooks, ROOT], before, folder))
      .toBe('supplied actual whole and mutation hooks completed baseline FIRST'));
    expect(transport(capture)).toBe(before);
  }, 600_000);
  // Keep all thirteen selected packets; bound and measure each complete hook body separately.
  for (const index of [0, 1, 2, 3, 4, 5, 6, 7, 17, 18, 19, 20, 21]) it(`supplies actual helper ${index} to both explicit hooks`, async () => {
    const capture = helpers[index], before = transport(capture);
    expect(await python(['-c', suppliedHooks, ROOT], before)).toBe('supplied actual whole and mutation hooks completed baseline FIRST');
    expect(transport(capture)).toBe(before);
  }, 600_000);
});

function knownFault(action: () => unknown, code: string, reason: string): void {
  try { action(); throw new Error('Expected a NumericalFault.'); }
  catch (error) {
    expect(error).toBeInstanceOf(NumericalFault);
    expect((error as NumericalFault).code).toBe(code); expect((error as Error).message).toBe(reason);
  }
}
function sameError(action: () => unknown, marker: unknown): void {
  try { action(); throw new Error('Expected the supplied error identity.'); }
  catch (error) { expect(error).toBe(marker); }
}

describe('IV59 actual JS trust boundaries and saved witnesses — SOURCE ONLY, ALL UNRUN', () => {
  it('captures every raw descriptor before all finite checks, then domains, without invoking accessors', () => {
    const fields = Object.keys(DEFAULT_IV59), seen: string[] = [];
    const marker = new Error('property getter must not run');
    const raw = new Proxy({ ...DEFAULT_IV59, token0: 99, biasEOS: false }, {
      getOwnPropertyDescriptor(target, key) { seen.push(String(key)); return Reflect.getOwnPropertyDescriptor(target, key); },
      get() { throw marker; },
    });
    knownFault(() => decoderState(raw), 'NONFINITE', 'state.biasEOS must be an actual finite number.');
    expect(seen).toEqual(fields);
    let reads = 0;
    const accessor = { ...DEFAULT_IV59, biasEOS: false };
    Object.defineProperty(accessor, 'token0', { get() { reads++; return 97; } });
    knownFault(() => decoderState(accessor), 'INVALID_INPUT', 'state.token0 must be an own data field, not an accessor.');
    expect(reads).toBe(0);
    const reflective = new Proxy({}, { getPrototypeOf() { throw marker; } });
    sameError(() => deriveIV59(reflective), marker);
    const supplied = Object.assign(Object.create(null), DEFAULT_IV59, { q1: -0 });
    const value = decoderState(supplied); supplied.q1 = 1;
    expect(Object.getPrototypeOf(value)).toBeNull(); expect(Object.isFrozen(value)).toBe(true); expect(Object.is(value.q1, -0)).toBe(true);
  });
  it('finishes features, then gains, then ASCII prefix guards before any observer callback', () => {
    let gainReads = 0, observations = 0;
    const poisonedGains = new Proxy({}, { getPrototypeOf() { gainReads++; throw new Error('gain reflection reached'); } });
    const trace = decoderTrace(), observer = { ...trace, add() { observations++; } };
    knownFault(() => decoderBlock([17, 0], poisonedGains, observer, ''), 'INVALID_INPUT', 'features[0] must be between -16 and 16.');
    expect(gainReads).toBe(0);
    knownFault(() => decoderBlock([17, false], {}, observer, ''), 'NONFINITE', 'features[1] must be an actual finite number.');
    knownFault(() => decoderBlock([1, 0], { ...gains, q: 2, f: false }, observer, ''), 'NONFINITE', 'gains.f must be an actual finite number.');
    knownFault(() => decoderBlock([1, 0], { ...gains, q: 2 }, observer, ''), 'INVALID_INPUT', 'gains.q must be between -1 and 1.');
    for (const prefix of ['', '9bad', 'é', 'line\n', 'bad.dot', 'bad-hyphen']) {
      knownFault(() => decoderBlock([1, 0], gains, observer, prefix), 'INVALID_INPUT', 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
    }
    const accessor = [1, 0]; let reads = 0;
    Object.defineProperty(accessor, '1', { get() { reads++; return 0; } });
    knownFault(() => decoderBlock(accessor, gains, observer, 'Good'), 'INVALID_INPUT', 'features must contain only own data cells and length.');
    expect(reads).toBe(0);
    for (const features of [[1, ,], Object.assign([1, 0], { extra: 0 }), Object.assign([1, 0], { [Symbol('extra')]: 0 })]) {
      knownFault(() => decoderBlock(features, gains, observer, 'Good'), 'INVALID_INPUT', 'features must have every dense index and no extra own fields or symbols.');
    }
    expect(observations).toBe(0); expect(trace.steps).toEqual([]);
  });
  it('keeps complete actual captured features/gains after a trusted public callback mutates their caller', async () => {
    const features = [1, -0, 1, .5], suppliedGains = { ...gains, o: -0 };
    const selector: Selector = { helper: 'decoderBlock', features: clone(features), gains: clone(suppliedGains), prefix: 'Callback' };
    const trace = decoderTrace(); let calls = 0;
    const observer = { ...trace, add(...args: Parameters<typeof trace.add>) {
      if (calls++ === 0) { features[0] = -16; suppliedGains.q = -1; suppliedGains.o = 1; }
      trace.add(...args);
    } };
    const result = decoderBlock(features, suppliedGains, observer, selector.prefix);
    const capture = { state: selector, record: { result, trace: { outputs: trace.outputs, steps: trace.steps } } };
    await admit(capture); // Full actual callback witness/root binding precedes view assertions.
    expect(calls).toBe(82); expect(result.features).toEqual([1, -0, 1, .5]);
    expect(result.gains.q).toBe(1); expect(Object.is(result.gains.o, -0)).toBe(true);
    expect(Object.isFrozen(result)).toBe(true); expect(Object.isFrozen(result.features)).toBe(true);
    expect(Object.isFrozen(result.natives[0])).toBe(true); expect(Object.isFrozen(result.tensors[0].values)).toBe(true);
    expect(() => { result.features[0] = 7; }).toThrow(TypeError);
    const marker = new Error('trusted observer failure');
    sameError(() => decoderBlock([1, 0], gains, { ...decoderTrace(), add() { throw marker; } }, 'Observe'), marker);
  });
  it('captures each trace operand once, detaches saved words and preserves partial collectors through precedence faults', async () => {
    const trace = decoderTrace(); let inputReads = 0, outputReads = 0;
    const input = { get x() { inputReads++; return -0; } }, output = { get y() { outputReads++; return -0; } };
    trace.add('keep', 'Saved witness', 'y=x', 'Copy the captured word.', input, output);
    const state: Selector = { helper: 'decoderTrace', calls: [call('keep')] };
    await admit({ state, record: { outputs: trace.outputs, steps: trace.steps } });
    expect(inputReads).toBe(1); expect(outputReads).toBe(1); expect(Object.is(trace.steps[0].inputs.x, -0)).toBe(true);
    expect(Object.isFrozen(trace.steps[0])).toBe(true); expect(Object.isFrozen(trace.steps[0].outputs)).toBe(true);
    const marker = new Error('operand getter identity');
    const poisoned = { get x(): number { throw marker; } };
    knownFault(() => trace.add('keep', '', '', '', poisoned, {}), 'INVALID_INPUT', 'Trace IDs must be nonempty and unique.');
    sameError(() => trace.add('new', '', '', '', poisoned, {}), marker);
    expect(trace.steps).toHaveLength(1); expect(Object.keys(trace.outputs)).toEqual(['keep_y']);
    const full = decoderTrace();
    for (let i = 0; i < 512; i++) full.add(`s${i}`, '', '', '', {}, {});
    knownFault(() => full.add('s0', '', '', '', poisoned, {}), 'INVALID_INPUT', 'Trace IDs must be nonempty and unique.');
    knownFault(() => full.add('full', '', '', '', {}, { y: Infinity }), 'NONFINITE', 'full.outputs.y must be an actual finite number.');
    knownFault(() => full.add('full', '', '', '', {}, {}), 'UNSUPPORTED_SIZE', 'At most 512 operations are supported.');
    expect(full.steps).toHaveLength(512); expect(Object.keys(full.outputs)).toEqual([]);
    const mutable = { x: -0 }, saved = decoderTrace(); saved.add('copy', '', '', '', mutable, mutable); mutable.x = 1;
    expect(Object.is(saved.steps[0].inputs.x, -0)).toBe(true); expect(Object.is(saved.steps[0].outputs.x, -0)).toBe(true);
  });
  it('retains complete partial helper faults and exact helper selector key sets', async () => {
    expect(helpers[8].record.error).toEqual({ code: 'NONFINITE', reason: 'state.biasEOS must be an actual finite number.' });
    expect(helpers[9].record.error.reason).toBe('features[1] must be an actual finite number.');
    expect(helpers[10].record.error.reason).toBe('features[0] must be between -16 and 16.');
    expect(helpers[11].record.error.reason).toBe('gains.f must be an actual finite number.');
    expect(helpers[14].record.trace.steps).toHaveLength(1);
    expect(helpers[15].record.error.code).toBe('NONFINITE'); expect(helpers[15].record.trace.steps).toHaveLength(512);
    expect(helpers[16].record.error.code).toBe('UNSUPPORTED_SIZE'); expect(helpers[16].record.trace.steps).toHaveLength(512);
    const malformed = { helper: 'decoderState', value: DEFAULT_IV59, extra: 0 };
    const record = deriveIV59(malformed); await admit({ state: malformed, record });
    expect(record.status).toBe('unavailable');
    for (const capture of helpers.filter(c => c.record.error)) {
      const changed = clone(capture.record); changed.error.reason += ' changed';
      const query = await launch([authorityPath, '--verify', '-'], transport({ state: capture.state, record: changed }));
      expect(query.error).toBeUndefined(); expect(query.status).toBe(1); expect(JSON.parse(query.stdout).code).toBe('INVALID_WITNESS');
    }
  });
});

it('binds actual trace numeric index ordering, exact proto alias skip, collisions and finite large words — SOURCE ONLY, UNRUN', async () => {
  // beforeAll already supplied these COMPLETE actual TS captures to the independent verifier.
  expect(Object.keys(helpers[17].record.steps[0].inputs)).toEqual(['1', '2', '4294967294', '01', '4294967295']);
  expect(Object.is(helpers[17].record.steps[0].inputs['2'], -0)).toBe(true);
  expect(Object.keys(helpers[18].record.outputs)).toEqual([]);
  expect(helpers[18].record.steps[0].outputs._).toBe(1);
  expect(Object.keys(helpers[19].record.outputs)).toEqual(['a_b_c']); expect(helpers[19].record.outputs.a_b_c).toBe(1);
  expect(Object.is(helpers[19].record.steps[0].outputs.b_c, -0)).toBe(true);
  expect(helpers[20].record.outputs.large_y).toBe(1e100);
  expect(helpers[21].record.outputs.rounded_y).toBe(1000000000000000100);
  for (const capture of helpers.slice(17)) {
    const changed = clone(capture.record); changed.steps[0].label += ' changed';
    const query = await launch([authorityPath, '--verify', '-'], transport({ state: capture.state, record: changed }));
    expect(query.error).toBeUndefined(); expect(query.status).toBe(1); expect(JSON.parse(query.stdout).code).toBe('INVALID_WITNESS');
  }
});
