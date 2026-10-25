// SOURCE ONLY — FluxGeo hold. Imports/captures/subprocesses/AST/profile/checks ALL UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { DEFAULT_IV63, deriveIV63 } from '../../../src/parts/p15/model/iv63';
import { evaluateQuantization, quantizationState, quantizationTrace, roundTiesToEven } from '../../../src/parts/p15/model/quantization';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { NumericalFault } from '../../../src/platform/numerics';

type Packet = { state: any; record: any };
const entry = resolve(ROOT, 'oracle/p15/iv63_exact.py');
async function admit(packet: Packet, optimized = false) {
  const report = JSON.parse(await python(['-B', ...(optimized ? ['-O'] : []), entry, '--verify', '-'], transport(packet)));
  const name = packet.state?.helper;
  const keys: Record<string, string[]> = { DEFAULT_IV63: ['helper'], quantizationState: ['helper', 'value'],
    roundTiesToEven: ['helper', 'value'], evaluateQuantization: ['helper', 'value', 'prefix'], quantizationTrace: ['helper', 'calls'] };
  const helper = typeof name === 'string' && Object.hasOwn(keys, name)
    && Object.keys(packet.state).length === keys[name].length && keys[name].every(k => Object.hasOwn(packet.state, k)) ? name : undefined;
  const expected = helper ? packet.record?.error
    ? { status: 'verified-expected-helper-fault', chapter: 'IV-63', scope: 'complete-captured-helper-fault', code: packet.record.error.code }
    : { status: 'verified-helper', chapter: 'IV-63', scope: 'complete-ordered-public-helper', helper }
    : packet.record.status === 'unavailable'
      ? { status: 'verified-expected-fault', chapter: 'IV-63', scope: 'complete-unavailable-record', code: packet.record.code }
      : { status: 'verified', chapter: 'IV-63', scope: 'complete-ordered-public-record', frames: packet.record.steps.length,
        tensors: packet.record.tensors.length, outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length };
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected); return report;
}
async function reject(packet: Packet, optimized = false) {
  const result = await launch(['-B', ...(optimized ? ['-O'] : []), entry, '--verify', '-'], transport(packet));
  expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-63'); return report;
}
function capture(state: any): Packet {
  const trace = quantizationTrace(); let record: any;
  try {
    if (state.helper === 'DEFAULT_IV63') record = DEFAULT_IV63;
    else if (state.helper === 'quantizationState') record = quantizationState(state.value);
    else if (state.helper === 'roundTiesToEven') record = roundTiesToEven(state.value);
    else if (state.helper === 'evaluateQuantization') {
      const result = evaluateQuantization(state.value, trace, state.prefix);
      record = { result, trace: { outputs: trace.outputs, steps: trace.steps } };
    } else {
      for (const c of state.calls) trace.add(c.id, c.label, c.equation, c.explanation, c.inputs, c.outputs);
      record = { outputs: trace.outputs, steps: trace.steps };
    }
  } catch (error) {
    if (!(error instanceof NumericalFault)) throw error;
    record = { error: { code: error.code, reason: error.message } };
    if (state.helper === 'evaluateQuantization' || state.helper === 'quantizationTrace') record.trace = { outputs: trace.outputs, steps: trace.steps };
  }
  return { state, record };
}
const call = (id: string, inputs: any = {}, outputs: any = {}) => ({ id, label: 'Capture', equation: 'y=x', explanation: 'Actual collector capture.', inputs, outputs });

// Future Python only: this literal is never evaluated while authoring under the hold.
const load = String.raw`
import ast, contextlib, importlib.util, io, json, sys, types
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve()
paths=(root/'oracle/p15/iv63_exact.py',root/'oracle/p15/quantization_authority.py',
       root/'oracle/p15/decoder_authority.py',root/'oracle/p13/generalization_authority.py')
names=('book_iv_oracle_p13_generalization_authority','book_iv_oracle_p15_decoder_authority','book_iv_oracle_p15_quantization_authority')
cachepaths=(paths[3],paths[2],paths[1])
def need(condition,message='independent harness invariant'):
    if not condition:raise AssertionError(message)
def identity(marker,operation):
    try:operation()
    except BaseException as error:need(error is marker,('exception identity',type(error),str(error)))
    else:raise AssertionError('expected original exception')
imported=[]
def observe_import(frame,event,arg):
    if event=='call':imported.append(frame.f_code)
sys.setprofile(observe_import)
try:
    spec=importlib.util.spec_from_file_location('_iv63_role_i_entry',paths[0])
    e=importlib.util.module_from_spec(spec);sys.modules[spec.name]=e;spec.loader.exec_module(e)
    a=e._authority();s=a._SUPPORT;g=s._GENERIC
finally:sys.setprofile(None)
modules=(e,a,s,g)
need(all(Path(m.__file__).resolve()==p and Path(m.__spec__.origin).resolve()==p for m,p in zip(modules,paths)))
need(e._authority() is a and a._support_module() is s and s._generic_module() is g)
need(all(sys.modules[n] is m for n,m in zip(names,(g,s,a))))
project={Path(m.__file__).resolve() for m in sys.modules.values() if m is not None
         and isinstance(getattr(m,'__file__',None),str) and root in Path(m.__file__).resolve().parents}
need(project==set(paths),('project closure',project))
need(not any(n=='numpy' or n.startswith('numpy.') for n in sys.modules),'NumPy in independent closure')
def codes(code):
    result=[code]
    for child in code.co_consts:
        if isinstance(child,types.CodeType):result.extend(codes(child))
    return result
check_names={
 '_at','_replace','_number_cells','different_finite_word','_assert_rejected','_nodes',
 '_expect_fault','_expect_numeric','self_check','check_whole_binding','check_public_mutation'}
check_codes=set()
for m in modules:
    for name,function in vars(m).items():
        if isinstance(function,types.FunctionType) and function.__module__==m.__name__:
            if name.startswith('check_') or name in check_names:check_codes.update(codes(function.__code__))
need(not check_codes.intersection(imported),'actual check code called on import')
held=[]
for m,p in zip(modules,paths):
    for name,value in vars(m).items():
        if isinstance(value,types.FunctionType) and value.__module__==m.__name__:
            need(value.__globals__ is vars(m));need(Path(value.__code__.co_filename).resolve()==p)
            held.append((m,name,value,value.__code__,tuple(codes(value.__code__))))
        elif isinstance(value,type) and value.__module__==m.__name__:
            for method,fn in vars(value).items():
                if isinstance(fn,types.FunctionType):
                    need(fn.__globals__ is vars(m));need(Path(fn.__code__.co_filename).resolve()==p)
                    held.append((value,method,fn,fn.__code__,tuple(codes(fn.__code__))))
def unchanged():
    for owner,name,function,code,nested in held:
        need(getattr(owner,name) is function and function.__code__ is code,'declared function/code replacement')
        need(all(current is saved for current,saved in zip(codes(code),nested)) and len(codes(code))==len(nested),'nested code identity changed')
def decode(text):return e.strict_json(text)
def invoke(arguments,text=''):
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'argv',[str(paths[0])]+arguments),patch.object(sys,'stdin',io.StringIO(text)),contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):
        status=e.run()
    return status,out.getvalue(),err.getvalue()
def query(packet):
    need(list(packet)==['state','record']);return a.verify(packet['state'],packet['record'])
`;

const hooks = String.raw`
if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
p=decode(sys.stdin.read());query(p)
state,record=p['state'],p['record']
a.check_whole_binding(state,record)
def mutate(changed):
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    target=changed['trace']['steps'] if 'trace' in changed else changed['steps']
    target[0]['label']+=' altered'
a.check_public_mutation(state,record,mutate)
# Instrument the SAME verify object edge; no hook implementation or baseline factory is replaced.
actual_verify=a.verify;events=[]
def verify_first(state,record):
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    events.append('verify');return actual_verify(state,record)
def changed_once(changed):
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    events.append('callback');mutate(changed)
with patch.object(a,'verify',verify_first):a.check_public_mutation(state,record,changed_once)
need(events[0]=='verify' and events[1]=='callback')
# Failed admission must precede import/copy/traversal/expected-role access and callback.
marker=a.Fault('INVALID_WITNESS','failed supplied baseline');touched=[]
class NoClone:
    def __deepcopy__(self,memo):
        if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
        touched.append('clone');raise AssertionError('early clone')
bad={'invalid':NoClone()}
for hook,args in ((a.check_whole_binding,(state,bad)),(a.check_public_mutation,(state,bad,lambda changed:touched.append('callback')))):
    with patch.object(a,'verify',side_effect=marker),patch.object(a,'_number_cells',side_effect=AssertionError('early traversal')),patch.object(a,'_nodes',side_effect=AssertionError('early nodes')),patch.object(a,'_expected_public',side_effect=AssertionError('early roles')):
        identity(marker,lambda:hook(*args))
need(touched==[])
# Also exercise a real invalid baseline without replacing verify.
for hook,args in ((a.check_whole_binding,(state,bad)),(a.check_public_mutation,(state,bad,lambda changed:touched.append('callback')))):
    try:hook(*args)
    except a.Fault:pass
    else:raise AssertionError('invalid supplied baseline admitted')
need(touched==[])
# Explicit expected-schema role probes; no role is inferred from supplied numeric type.
from copy import deepcopy
valuepath=('result','state','mode') if 'result' in record else ('outputs','mode')
wordpath=('result','tensors',0,'values',5) if 'result' in record else ('tensors',0,'values',5)
need(a._at(record,valuepath)==0 and a._at(record,wordpath)==0)
c=deepcopy(record);a._replace(c,valuepath,-0.0);a.verify(state,c)
c=deepcopy(record);a._replace(c,wordpath,-0.0)
try:a.verify(state,c)
except a.Fault:pass
else:raise AssertionError('WORD zero sign relaxed')
for value in (0.0,-0.0,1.0,-1.0,1e300,-1e300,sys.float_info.max):
    changed=a.different_finite_word(value)
    need(a.word(changed)!=a.word(value) and changed!=value)
for marker in (ValueError('callback'),json.JSONDecodeError('callback','x',0),MemoryError('resource'),KeyboardInterrupt('interrupt')):
    def fail(changed):
        if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
        raise marker
    identity(marker,lambda:a.check_public_mutation(state,record,fail))
unchanged();print('bound')
`;

it('admits one actual TS root and mandatory full helper envelopes before supplied-baseline hooks — UNRUN', async () => {
  // This whole root is captured ONCE; admission and both actual hooks receive that saved packet.
  const rootPacket: Packet = { state: { ...DEFAULT_IV63 }, record: deriveIV63(DEFAULT_IV63) };
  const helperPacket = capture({ helper: 'evaluateQuantization', value: rootPacket.state, prefix: 'p' });
  expect(quantizationTrace).toBe(decoderTrace);
  for (const packet of [rootPacket, helperPacket]) {
    await admit(packet);
    if (packet === helperPacket) expect(packet.record.result.output).toBe(packet.record.result.tensors[packet.record.result.tensors.length - 37]);
    expect(await python(['-B', '-c', load + hooks, ROOT], transport(packet))).toBe('bound');
    for (const optimized of [false, true]) {
      await admit(packet, optimized);
      expect(await python(['-B', ...(optimized ? ['-O'] : []), '-c', load + ordinary, ROOT], transport(packet))).toBe('ordinary');
    }
    const missing = clone(packet); delete missing.record.texts;
    if (packet === helperPacket) delete missing.record.trace;
    await reject(missing);
  }
  expect(Object.keys(helperPacket.record)).toEqual(['result', 'trace']);
  expect(Object.keys(helperPacket.record.result)).toEqual(['state', 'output', 'tensors', 'texts']);
  expect(rootPacket.record.outputs.nativeElementaryCalls).toBe(0);
  for (const key of ['steps', 'tensors']) { const bad = clone(rootPacket); bad.record[key] = []; await reject(bad); }
  for (const key of ['outputs', 'texts']) { const bad = clone(rootPacket); bad.record[key] = {}; await reject(bad); }
}, 300_000);

const inventory = String.raw`
if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
def declarations(tree):
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    result={}
    def visit(body,prefix='',check=False):
        if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
        for node in body:
            if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef)):
                name=prefix+node.name;args=node.args.posonlyargs+node.args.args
                receiver=int(bool(args) and args[0].arg=='self')
                result[name]=(len(args)-len(node.args.defaults)-receiver,len(args)-receiver,node)
                visit(node.body,name+'.',check or node.name.startswith('check_'))
            elif isinstance(node,ast.ClassDef):visit(node.body,prefix+node.name+'.',check)
            else:
                # Named hooks may occur inside loops/try blocks; preserve their lexical scope.
                for field,value in ast.iter_fields(node):
                    if isinstance(value,list) and value and all(isinstance(v,ast.stmt) for v in value):visit(value,prefix,check)
    visit(tree.body);return result
entry_arities={
 'JSONFault.__init__':(1,1),'_identity':(2,2),'_authority':(0,0),'_pairs':(1,1),'_integer':(1,1),
 '_floating':(1,1),'_constant':(1,1),'strict_json':(1,1),'run':(0,0),
 'check_json_boundary':(0,0),'check_json_boundary.injected':(1,1),'check_loader_identity':(0,0),
 'check_loader_identity.forbidden_stage':(2,2),'check_loader_identity.probe_spec':(2,2),
 'check_loader_identity.ProbeLoader.create_module':(1,1),'check_loader_identity.ProbeLoader.exec_module':(1,1),
 'check_optimized_production':(0,0)}
helper_arities={
 '_identity':(2,2),'_support_module':(0,0),'finite_number':(2,2),'scalar':(1,2),'fraction':(1,1),
 'raw_state':(1,1),'round_ties_to_even':(1,1),'QuantizationGraph.__init__':(0,0),
 'QuantizationGraph.minimum':(3,3),'QuantizationGraph.negate':(2,2),'QuantizationGraph.absolute':(2,2),
 'QuantizationGraph.integer_round':(2,2),'affine':(4,4),'error_family':(4,4),'StoppedQuantization.__init__':(1,1),
 'mechanisms':(1,1),'verify':(2,2),'_at':(2,2),'_replace':(3,3),'_number_cells':(1,2),
 'different_finite_word':(1,1),'_assert_rejected':(2,2),'check_public_mutation':(3,3),'check_whole_binding':(2,2),
 '_expect_fault':(2,3),'_expect_numeric':(3,3),'check_hand_anchors':(1,1),'check_hand_anchors.invoke_case':(0,0),
 'check_rounding':(1,1),'check_rounding.invoke_rounding':(0,0),'check_stored_scale_boundary':(0,0),
 'check_zero_and_roles':(0,0),'check_raw_guards':(0,0),'check_raw_guards.finite_before_domain':(0,0),
 'check_raw_guards.bad_shape':(0,0),'check_loader_identity':(0,0),'check_loader_identity.forbidden_stage':(2,2),
 'check_loader_identity.ProbeLoader.create_module':(1,1),'check_loader_identity.ProbeLoader.exec_module':(1,1),
 'check_loader_identity.probe_spec':(2,2),'self_check':(1,1),'_decisions':(2,2),'_counts':(2,2),'_texts':(2,2),
 '_projection':(3,3),'_root_projection':(2,2),'_evaluate':(3,3),'_expected_public':(1,1),'_nodes':(1,2),
 'check_protocol':(0,0),'check_protocol.foreign':(1,1),'check_complete_prefixes':(1,1),
 'check_projection_inventory':(1,1),'check_collector_identity':(1,1),'check_collector_identity.Collector.add':(6,6),
 'check_cache_stages':(3,3),'check_cache_stages.disturb':(0,0),'check_cache_stages.probe_spec':(2,2),
 'check_cache_stages.ProbeLoader.create_module':(1,1),'check_cache_stages.ProbeLoader.exec_module':(1,1)}
trees=[ast.parse(p.read_text()) for p in paths[:2]]
for tree,wanted in zip(trees,(entry_arities,helper_arities)):
    actual=declarations(tree)
    need(set(actual)==set(wanted),('declarations',set(actual)^set(wanted)))
    for name,(minimum,maximum,node) in actual.items():
        need((minimum,maximum)==wanted[name],('arity',name,minimum,maximum))
        is_check=name.split('.')[0].startswith('check_') or name.split('.')[0] in check_names
        if is_check:
            body=node.body[1:] if isinstance(node.body[0],ast.Expr) and isinstance(node.body[0].value,ast.Constant) and isinstance(node.body[0].value.value,str) else node.body
            guard=body[0]
            need(isinstance(guard,ast.If) and isinstance(guard.test,ast.UnaryOp) and isinstance(guard.test.op,ast.Not)
                 and isinstance(guard.test.operand,ast.Name) and guard.test.operand.id=='__debug__',('immediate guard',name))
            need(isinstance(guard.body[0],ast.Raise) and isinstance(guard.body[0].exc,ast.Call)
                 and guard.body[0].exc.func.id=='RuntimeError',name)
# Function objects, globals, code, immutable nested constants, classes and aliases retain exact owners.
for module,p,wanted in zip((e,a),paths[:2],(entry_arities,helper_arities)):
    for name,(minimum,maximum) in wanted.items():
        if name.startswith('check_') and '.' in name:continue
        owner=module
        for field in name.split('.'):owner=getattr(owner,field)
        need(owner.__module__==module.__name__ and owner.__globals__ is vars(module))
        need(owner.__code__.co_argcount-int(name.endswith('.__init__') or name.startswith('QuantizationGraph.'))==maximum,name)
        need(Path(owner.__code__.co_filename).resolve()==p)
        need(len(owner.__defaults__ or ())==maximum-minimum)
need(a.Fault is s.Fault is g.Fault and a.require is s.require is g.require)
need(a.rn is s.rn is g.rn and a.word is s.word is g.word and a.bit_exact is s.bit_exact is g.bit_exact)
need(a._tensor is s._tensor and a.QuantizationGraph.__bases__==(s.Graph,))
need(a.StoppedQuantization.__bases__==(g.Fault,) and e.JSONFault.__bases__==(ValueError,))
need(e._JSON_DECODE.__func__ is json.JSONDecoder.decode)
need(e._JSON_PARSE_CODES==(json.JSONDecoder.decode.__code__,json.JSONDecoder.raw_decode.__code__))
need(e._JSON_DECODE.__self__.parse_int is e._integer and e._JSON_DECODE.__self__.parse_float is e._floating)
need(e._JSON_DECODE.__self__.object_pairs_hook is e._pairs and e._JSON_DECODE.__self__.parse_constant is e._constant)
# Direct check edges only: nested hook bodies are NOT flattened into an aggregate's edges.
def direct_calls(function):
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    calls=[]
    class Visitor(ast.NodeVisitor):
        def visit_FunctionDef(self,node):
            if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
        def visit_ClassDef(self,node):
            if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
        def visit_Call(self,node):
            if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
            if isinstance(node.func,ast.Name):calls.append(node.func.id)
            elif isinstance(node.func,ast.Attribute):calls.append(node.func.attr)
            self.generic_visit(node)
    visitor=Visitor()
    for statement in function.body:visitor.visit(statement)
    return calls
def own_node(tree,name):
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    return next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name==name)
entry_edges=['check_json_boundary','check_loader_identity','check_cache_stages','check_optimized_production','self_check']
helper_edges=['check_hand_anchors','check_rounding','check_stored_scale_boundary','check_zero_and_roles','check_raw_guards',
 'check_protocol','check_complete_prefixes','check_projection_inventory','check_collector_identity','check_loader_identity','check_cache_stages']
for tree,name,wanted in ((trees[0],'run',entry_edges),(trees[1],'self_check',helper_edges)):
    need([n for n in direct_calls(own_node(tree,name)) if n.startswith('check_') or n=='self_check']==wanted,('direct check edges',name))
for name in ('check_whole_binding','check_public_mutation'):
    body=own_node(trees[1],name).body
    need(isinstance(body[0],ast.If) and isinstance(body[1],ast.Expr) and isinstance(body[1].value,ast.Call)
         and isinstance(body[1].value.func,ast.Name) and body[1].value.func.id=='verify',('baseline first',name))
# No check-only generator may defer its -O refusal.
for module in (e,a):
    for name,function in vars(module).items():
        if isinstance(function,types.FunctionType) and function.__code__ in check_codes:
            need(not function.__code__.co_flags & (0x20|0x80|0x200),('deferred check',name))
unchanged();print('inventory')
`;
it('pins four actual files, declaring functions/classes/globals/required-max arities/nested code and direct ordered checks — UNRUN', async () => {
  expect(await python(['-B', '-c', load + inventory, ROOT])).toBe('inventory');
});

const ordinary = String.raw`
p=decode(sys.stdin.read());seen=[];called=[]
allowed59={'scalar','fraction','negative','primitive','_prefix','_captured','_trace_calls','_trace_exact','_entries','_trace_number','_frame','_plain','_tensor',
           '__init__','save','op','maximum','finish','add','snapshot'}
allowed54={'__init__','require','finite','binary64','word','rn','power_two','nearest_even','bit_exact'}
def observe(frame,event,arg):
    if event!='call':return
    code=frame.f_code
    if code in check_codes:seen.append(code)
    if Path(code.co_filename).resolve() in paths:called.append(code)
sys.setprofile(observe)
try:
    query(p)
    status,out,err=invoke(['--verify','-'],json.dumps(p,allow_nan=False));need(status==0 and err=='')
    need(a.raw_state(a.DEFAULT_STATE)['bits']==2 and a.round_ties_to_even(-1.5)==-2)
    graph=a.QuantizationGraph();need(graph.op('real','+',1.0,2.0)==3.0);graph.finish()
    evidence=a.mechanisms(a.DEFAULT_STATE);need(evidence['codes']==[0,1,1,1,3,2])
    need(g.rn(g.Q(1,2))==0.5)
    try:g.require(False,'active under optimization')
    except g.Fault as error:need(str(error)=='active under optimization')
    else:raise AssertionError('require disabled')
    # Known wrong record and raw input remain active; no check function is involved.
    try:a.verify({'helper':'roundTiesToEven','value':1.5},3)
    except a.Fault:pass
    else:raise AssertionError('ordinary verifier disabled')
    for field in a.FIELDS:
        raw=dict(a.DEFAULT_STATE,bits=5);raw[field]=10**400
        try:a.raw_state(raw)
        except a.Fault as error:need(error.code=='NONFINITE' and str(error)=='state.'+field+' must be finite.')
        else:raise AssertionError('huge integer reached conversion/domain')
    marker=ValueError('unknown ordinary verifier')
    with patch.object(a,'_expected_public',side_effect=marker):identity(marker,lambda:query(p))
finally:sys.setprofile(None)
need(not seen,('implicit checks',[c.co_name for c in seen]))
for code in called:
    file=Path(code.co_filename).resolve()
    if code.co_name.startswith('<'):continue
    if file==paths[2]:need(code.co_name in allowed59,('old59 task edge',code.co_name))
    if file==paths[3]:need(code.co_name in allowed54,('old54 task edge',code.co_name))
if not __debug__:
    for module in (e,a):
        for name,function in vars(module).items():
            if not isinstance(function,types.FunctionType) or function.__module__!=module.__name__ or function.__code__ not in check_codes:continue
            required=function.__code__.co_argcount-len(function.__defaults__ or ())
            try:function(*([None]*required))
            except RuntimeError as error:need(str(error)=='IV63 authority requires assertions enabled.',name)
            else:raise AssertionError('check did not immediately refuse -O: '+name)
    # Activate each actual named nested check code with EMPTY closure cells; guard must win.
    for module in (e,a):
        for name,outer in vars(module).items():
            if not isinstance(outer,types.FunctionType) or outer.__module__!=module.__name__ or outer.__code__ not in check_codes:continue
            for code in codes(outer.__code__)[1:]:
                if code.co_name.startswith('<') or not code.co_flags & 2:continue
                function=types.FunctionType(code,vars(module),closure=tuple(types.CellType() for field in code.co_freevars))
                try:function(*([None]*code.co_argcount))
                except RuntimeError as error:need(str(error)=='IV63 authority requires assertions enabled.',code.co_name)
                else:raise AssertionError('nested check guard deferred: '+code.co_name)
    with patch.object(e,'_authority',side_effect=AssertionError('loader before -O refusal')):
        try:invoke(['--self-check'])
        except RuntimeError as error:need(str(error)=='IV63 authority requires assertions enabled.')
        else:raise AssertionError('self-check admitted under -O')
unchanged();print('ordinary')
`;
it('keeps actual imports/raw/RNE/RN/Graph/root/helper/fault queries active with ZERO check code calls in normal and -O modes — UNRUN', async () => {
  const packets = [capture({ helper: 'evaluateQuantization', value: DEFAULT_IV63, prefix: 'q' }),
    capture({ helper: 'roundTiesToEven', value: -0.5 }),
    { state: null, record: deriveIV63(null) }, capture({ helper: 'quantizationState', value: null })];
  for (const optimized of [false, true]) for (const packet of packets) {
    await admit(packet, optimized);
    expect(await python(['-B', ...(optimized ? ['-O'] : []), '-c', load + ordinary, ROOT], transport(packet))).toBe('ordinary');
  }
}, 300_000);

const rollback = String.raw`
if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
missing=object();originals={n:sys.modules.get(n,missing) for n in names}
factory=importlib.util.spec_from_file_location
class Stop(BaseException):pass
def restore():
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    for n,module in originals.items():
        if module is missing:sys.modules.pop(n,None)
        else:sys.modules[n]=module
try:
    for loader,owned in ((e._authority,names),(a._support_module,names[:2])):
        for n in owned:
            for incumbent in (None,object(),types.ModuleType('wrong')):
                restore();sys.modules[n]=incumbent;staging=[]
                def forbidden(*args,**kwargs):
                    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
                    staging.append(args);raise AssertionError('preflight failed')
                with patch.object(importlib.util,'spec_from_file_location',forbidden):
                    try:loader()
                    except ImportError:pass
                    else:raise AssertionError('incumbent admitted')
                need(not staging and sys.modules[n] is incumbent)
        restore();need(loader() is (a if loader is e._authority else s))
        # Every target and every preexisting valid prefix; real preceding modules execute.
        for target in owned:
            index=owned.index(target)
            for preexisting in range(index+1):
                for phase in ('spec','create','exec'):
                    cases=('incumbent-none','incumbent-object','no-spec','no-loader') if phase=='spec' else ('incumbent-none','incumbent-object') if phase=='create' else ()
                    cases+=('raise-owned','raise-none','raise-object','raise-deleted')
                    for outcome in cases:
                        restore()
                        for n in owned[preexisting:]:sys.modules.pop(n,None)
                        executed=[];replacement=object();marker=Stop('original '+phase+' failure')
                        def disturb():
                            if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
                            if outcome.endswith('none'):sys.modules[target]=None
                            elif outcome.endswith('object'):sys.modules[target]=replacement
                            elif outcome.endswith('deleted'):sys.modules.pop(target,None)
                            if outcome.startswith('raise-'):raise marker
                        class Loader:
                            def __init__(self,n,delegate):
                                if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
                                self.n,self.delegate=n,delegate
                            def create_module(self,spec):
                                if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
                                if self.n==target and phase=='create':disturb()
                                return self.delegate.create_module(spec)
                            def exec_module(self,module):
                                if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
                                executed.append(self.n)
                                if self.n==target and phase=='exec':disturb()
                                self.delegate.exec_module(module)
                        def probe_spec(n,p,*args,**kwargs):
                            if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
                            spec=factory(n,p,*args,**kwargs)
                            if n in owned:
                                if n==target and phase=='spec':
                                    if outcome=='no-spec':return None
                                    if outcome=='no-loader':spec.loader=None;return spec
                                    disturb()
                                spec.loader=Loader(n,spec.loader)
                            return spec
                        with patch.object(importlib.util,'spec_from_file_location',probe_spec):
                            if outcome.startswith('raise-'):identity(marker,loader)
                            else:
                                try:loader()
                                except ImportError:pass
                                else:raise AssertionError('prestage interference admitted')
                        need(executed==list(owned[preexisting:index+(phase=='exec')]),('execution stages',phase,executed))
                        for n in names:
                            if n==target and outcome.endswith(('none','object')):
                                need(n in sys.modules and sys.modules[n] is (None if outcome.endswith('none') else replacement))
                            elif n in owned[preexisting:]:need(n not in sys.modules,('owned module leaked',n))
                            else:need(sys.modules[n] is originals[n],('preexisting changed',n))
        # Unknown exception identities at the actual factory/create/exec stage remain unchanged.
        for marker in (ValueError('foreign'),json.JSONDecodeError('foreign','x',0),MemoryError('resource'),KeyboardInterrupt('interrupt')):
            for phase in ('spec','create','exec'):
                restore()
                for n in owned:sys.modules.pop(n,None)
                target=owned[-1];outcome='raise-owned';executed=[]
                with patch.object(importlib.util,'spec_from_file_location',probe_spec):identity(marker,loader)
                need(all(n not in sys.modules for n in owned))
        restore()
        dependent,field=(a,'_SUPPORT') if loader is e._authority else (s,'_GENERIC')
        with patch.object(dependent,field,object()):
            try:loader()
            except ImportError:pass
            else:raise AssertionError('dependency alias collision admitted')
        for n in owned:
            for field in ('__file__','__spec__'):
                with patch.object(sys.modules[n],field,'wrong.py' if field=='__file__' else None):
                    try:loader()
                    except ImportError:pass
                    else:raise AssertionError('file/spec identity collision admitted')
        restore()
        for n in owned:sys.modules.pop(n,None)
        fresh=loader();need(Path(fresh.__file__).resolve()==cachepaths[names.index(owned[-1])])
        need(all(Path(sys.modules[n].__file__).resolve()==cachepaths[names.index(n)] for n in owned))
finally:restore()
# Reverse ownership-only cleanup is also pinned to actual loader source, not a surrogate transaction.
for path,name in ((paths[0],'_authority'),(paths[1],'_support_module')):
    tree=ast.parse(path.read_text());function=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name==name)
    handlers=[n for n in ast.walk(function) if isinstance(n,ast.ExceptHandler) and isinstance(n.type,ast.Name) and n.type.id=='BaseException']
    need(len(handlers)==1)
    cleanup=handlers[0].body[0]
    need(isinstance(cleanup,ast.For) and isinstance(cleanup.iter,ast.Call) and cleanup.iter.func.id=='reversed')
    need(isinstance(cleanup.body[0],ast.If) and any(isinstance(n,ast.Is) for n in ast.walk(cleanup.body[0].test)))
unchanged();print('rollback')
`;
it('uses both actual loaders under hostile cwd and preserves preexisting/incumbent/replacement/None/deleted identities at every stage — UNRUN', async () => {
  const cwd = mkdtempSync(resolve(tmpdir(), 'iv63-independent-'));
  try {
    for (const name of ['iv63_exact.py', 'quantization_authority.py', 'decoder_authority.py', 'generalization_authority.py'])
      writeFileSync(resolve(cwd, name), 'raise AssertionError("hostile cwd import")\n');
    expect(await python(['-B', '-c', load + rollback, ROOT], undefined, cwd)).toBe('rollback');
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}, 300_000);

const dispatch = String.raw`
if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
request='{"state":{"helper":"roundTiesToEven","value":1.5},"record":2}'
known=(e.JSONFault('owned JSON'),a.Fault('INVALID_WITNESS','owned witness'),g.SemanticFault('NONFINITE','state','finite-number'))
class ForeignFault(a.Fault):pass
class ForeignJSON(e.JSONFault):pass
markers=(ValueError('foreign value'),json.JSONDecodeError('foreign JSON','x',0),
 a.Fault('UNKNOWN_CODE','foreign code'),ForeignFault('INVALID_WITNESS','foreign class'),ForeignJSON('foreign JSON class'),
 MemoryError('resource'),RecursionError('resource'),KeyboardInterrupt('interrupt'),AssertionError('programmer'))
for marker in known:
    with patch.object(a,'verify',side_effect=marker):
        status,out,err=invoke(['--verify',request]);report=json.loads(out)
        need(status==1 and err=='' and list(report)==['status','chapter','code','reason'])
        need(report==dict(status='verification-failed',chapter='IV-63',code=marker.code,reason=str(marker)))
for marker in markers:
    with patch.object(a,'verify',side_effect=marker):identity(marker,lambda:invoke(['--verify',request]))
    with patch.object(e,'_JSON_DECODE',side_effect=marker):
        identity(marker,lambda:e.strict_json('{}'))
        identity(marker,lambda:invoke(['--verify',request]))
    with patch.object(e,'_authority',side_effect=marker):identity(marker,lambda:invoke(['--verify',request]))
# The actual internal expected-public catch must not classify foreign Fault subclasses.
class ForeignStopped(a.StoppedQuantization):pass
for foreign in (ForeignFault('NONFINITE','foreign internal'),ForeignStopped({})):
    for state in (dict(a.DEFAULT_STATE),dict(helper='evaluateQuantization',value=dict(a.DEFAULT_STATE),prefix='p')):
        with patch.object(a,'mechanisms',side_effect=foreign),patch.object(a,'_projection',side_effect=AssertionError('foreign stopped evidence projected')):
            identity(foreign,lambda:a.verify(state,{}))
for malformed in ('','{"x":}','[1,]','{} {}'):
    try:e.strict_json(malformed)
    except e.JSONFault as error:need(type(error) is e.JSONFault and error.code=='INVALID_JSON' and type(error.__cause__) is json.JSONDecodeError)
    else:raise AssertionError('real malformed syntax admitted')
# Unknown failures in a real unchanged FIRST check must cross actual check code and aggregate/run.
marker=AssertionError('INSIDE actual unchanged first check');seen=[];first=e.check_json_boundary;first_code=first.__code__
actual_decoder=e._JSON_DECODE
def inside_first(text):
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    if text=='-0':raise marker
    return actual_decoder(text)
def observe(frame,event,arg):
    if not __debug__:raise RuntimeError('ROLE I check source requires assertions enabled.')
    if event=='call':seen.append(frame.f_code)
with patch.object(e,'_JSON_DECODE',inside_first):
    sys.setprofile(observe)
    try:identity(marker,lambda:invoke(['--self-check']))
    finally:sys.setprofile(None)
need(first.__code__ is first_code and e.check_json_boundary is first)
need(e.run.__code__ in seen and first_code in seen,'unchanged first check not entered')
need(e.check_loader_identity.__code__ not in seen and a.self_check.__code__ not in seen,'continued after first check failure')
fixture=decode((root/'fixtures/p15/iv63.json').read_text());marker=AssertionError('INSIDE actual unchanged helper first check')
first=a.check_hand_anchors;first_code=first.__code__;seen=[]
with patch.object(a,'mechanisms',side_effect=marker):
    sys.setprofile(observe)
    try:identity(marker,lambda:a.self_check(fixture))
    finally:sys.setprofile(None)
need(first.__code__ is first_code and a.check_hand_anchors is first)
need(a.self_check.__code__ in seen and first_code in seen)
need(a.check_rounding.__code__ not in seen,'aggregate continued after first failure')
# Every explicit dispatch is outside query-fault catches, even for a known own fault.
for marker in known+markers:
    with patch.object(e,'_JSON_DECODE',side_effect=marker):identity(marker,e.check_json_boundary)
unchanged();print('dispatch')
`;
it('preserves actual-parser/known-Fault classification and real unchanged first-check AssertionError identity through run/aggregate — UNRUN', async () => {
  expect(await python(['-B', '-c', load + dispatch, ROOT])).toBe('dispatch');
});

const zeroWeights = { w00: 0, w01: 0, w10: 0, w11: 0, w20: 0, w21: 0 };
const scaleFaults = [
  { value: { ...DEFAULT_IV63, ...zeroWeights, w20: Number.MIN_VALUE }, frames: 15, aliases: 29, group: 0, prior: '' },
  { value: { ...DEFAULT_IV63, ...zeroWeights, mode: 1, w20: Number.MIN_VALUE }, frames: 12, aliases: 23, group: 0, prior: '' },
  { value: { ...DEFAULT_IV63, mode: 1, w01: 0, w11: 0, w21: Number.MIN_VALUE }, frames: 22, aliases: 71, group: 1, prior: 'nonzero' },
  { value: { ...DEFAULT_IV63, ...zeroWeights, bits: 8, mode: 1, w21: Number.MIN_VALUE }, frames: 21, aliases: 56, group: 1, prior: 'zero' },
];
it('requires all four actual complete stopped-scale prefixes and rejects empty/partial/sign-changed witnesses — UNRUN', async () => {
  for (const c of scaleFaults) {
    const packet = capture({ helper: 'evaluateQuantization', value: c.value, prefix: 'p' });
    const rootPacket = { state: c.value, record: deriveIV63(c.value) };
    await admit(packet); await admit(rootPacket); await admit(packet, true);
    expect(Object.keys(packet.record)).toEqual(['error', 'trace']);
    expect(Object.keys(packet.record.error)).toEqual(['code', 'reason']);
    expect(Object.keys(packet.record.trace)).toEqual(['outputs', 'steps']);
    const { steps, outputs } = packet.record.trace;
    expect(steps).toHaveLength(c.frames); expect(Object.keys(outputs)).toHaveLength(c.aliases);
    const ids = ['p_inputs', ...Array.from({ length: 6 }, (_, i) => 'p_clip_' + i)];
    for (let group = 0; group <= c.group; group++) {
      const members = c.value.mode === 0 ? [0, 1, 2, 3, 4, 5] : [group, group + 2, group + 4];
      const gp = 'p_g' + group;
      ids.push(...members.map(i => gp + '_fit_' + i), gp + '_span');
      if (group === c.group) ids.push(gp + '_scale');
      else if (c.prior === 'zero') ids.push(gp + '_zero_policy', ...members.map(i => gp + '_policy_' + i), gp + '_counts');
      else ids.push(gp + '_scale', gp + '_zero_point', ...members.map(i => gp + '_quantize_' + i), gp + '_counts');
    }
    expect(steps.map((f: any) => f.id)).toEqual(ids);
    expect(Object.keys(outputs)).toEqual(steps.flatMap((f: any) => Object.keys(f.outputs).map(k => f.id + '_' + k)));
    for (const f of steps) for (const [k, v] of Object.entries(f.outputs)) expect(Object.is(outputs[f.id + '_' + k], v)).toBe(true);
    const last = steps[steps.length - 1];
    expect(Object.keys(last)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
    expect(Object.keys(last.inputs)).toEqual(['group', 'span', 'Q']); expect(Object.keys(last.outputs)).toEqual(['scale']);
    expect(Object.is(last.outputs.scale, 0)).toBe(true); expect(last.inputs.span).toBeGreaterThan(0);
    for (const mutate of [
      (p: Packet) => { delete p.record.trace; },
      (p: Packet) => { p.record.trace.steps = []; },
      (p: Packet) => { p.record.trace.outputs = {}; },
      (p: Packet) => { p.record.trace.steps.pop(); },
      (p: Packet) => { p.record.trace.steps[p.record.trace.steps.length - 1].outputs.scale = -0; },
      (p: Packet) => { p.record.trace.steps[0].explanation += ' altered'; },
    ]) { const changed = clone(packet); mutate(changed); await reject(changed); }
  }
}, 300_000);

it('binds actual external trace large integer spellings/index ordering/proto/collision/-0 without relaxing root WORD guards — UNRUN', async () => {
  const packet = capture({ helper: 'quantizationTrace', calls: [
    call('Large', { '10': 1000000000000000100, '2': -0, '01': -1000000000000000100, '4294967295': 1e300 }, { x: -0 }),
    call('_', {}, { proto__: 1 }), call('a', {}, { b_c: 1 }), call('a_b', {}, { c: 2 }),
  ] });
  await admit(packet); await admit(packet, true);
  expect(Object.keys(packet.record.steps[0].inputs)).toEqual(['2', '10', '01', '4294967295']);
  expect(Object.is(packet.record.steps[0].inputs['2'], -0)).toBe(true);
  expect(Object.hasOwn(packet.record.outputs, '__proto__')).toBe(false);
  expect(packet.record.outputs.a_b_c).toBe(2);
  expect(await python(['-B', '-c', load + String.raw`
p=decode(sys.stdin.read());query(p)
need(type(p['state']['calls'][0]['inputs']['10']) is int)
need(p['state']['calls'][0]['inputs']['10']!=int(float(p['state']['calls'][0]['inputs']['10'])),'large spelling was exact')
# The same nonexact spelling is refused by ordinary WORD binding, which never uses trace normalization.
try:a.bit_exact(p['state']['calls'][0]['inputs']['10'],float(p['state']['calls'][0]['inputs']['10']))
except a.Fault:pass
else:raise AssertionError('root WORD guard weakened')
query(p);print('trace-only')
`, ROOT], transport(packet))).toBe('trace-only');
  const changed = clone(packet); changed.record.steps[0].inputs['2'] = 0; await reject(changed);
  const numeric = clone(packet); numeric.record.steps[0].inputs['4294967295'] = 1e300 * (1 + Number.EPSILON); await reject(numeric);
}, 300_000);

// Producer captures happen in a separate future process with NO oracle or expectation factory.
const canonicalCapture = String.raw`
import contextlib, importlib.util, io, json, sys
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();path=root/'code/python/p15/iv63.py'
spec=importlib.util.spec_from_file_location('_iv63_role_i_canonical',path)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c);r=c._reference
if any('/oracle/' in str(getattr(m,'__file__','')) for m in sys.modules.values() if m is not None):raise AssertionError('oracle in canonical capture')
packets=[]
# One separate full root and helper baseline, preserved for strict admission and both mutation hooks.
state=dict(c.DEFAULT_IV63)
with patch.object(sys,'argv',[str(path),'-']),patch.object(sys,'stdin',io.StringIO(json.dumps(state))):
    out=io.StringIO()
    with contextlib.redirect_stdout(out):status=c.run()
if status!=0:raise AssertionError('actual canonical run failed')
packets.append(dict(state=state,record=c.strict_json(out.getvalue())))
trace=c.quantization_trace();result=c.evaluate_quantization(state,trace,'p')
packets.append(dict(state=dict(helper='evaluateQuantization',value=state,prefix='p'),record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))))
zero=dict.fromkeys(('w00','w01','w10','w11','w20','w21'),0.0)
faults=(dict(state,**dict(zero,w20=5e-324)),dict(state,**dict(zero,mode=1,w20=5e-324)),
        dict(state,mode=1,w01=0.0,w11=0.0,w21=5e-324),dict(state,**dict(zero,bits=8,mode=1,w21=5e-324)))
for value in faults:
    trace=c.quantization_trace()
    try:
        result=c.evaluate_quantization(value,trace,'p')
        record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
    except c.NumericalFault as error:
        record=dict(error=dict(code=error.code,reason=str(error)),trace=dict(outputs=trace.outputs,steps=trace.steps))
    packets.append(dict(state=dict(helper='evaluateQuantization',value=value,prefix='p'),record=record))
print(json.dumps(packets,allow_nan=False,separators=(',',':')))
`;
it('feeds separate actual canonical run/full-helper/all-four-fault captures through strict admission before baseline hooks — UNRUN', async () => {
  const packets: Packet[] = JSON.parse(await python(['-B', '-c', canonicalCapture, ROOT]));
  for (const packet of packets) await admit(packet);
  expect(packets).toHaveLength(6);
  for (const packet of packets.slice(0, 2)) { expect(await python(['-B', '-c', load + hooks, ROOT], transport(packet))).toBe('bound');
    for (const optimized of [false, true]) {
      await admit(packet, optimized);
      expect(await python(['-B', ...(optimized ? ['-O'] : []), '-c', load + ordinary, ROOT], transport(packet))).toBe('ordinary');
    }
  }
  expect(packets.slice(2).map(p => p.record.trace.steps.length)).toEqual([15, 12, 22, 21]);
}, 300_000);

it('requires strict --verify JSON or stdin, exact reports, noargs2, local309, duplicate/nonfinite rejection and signed zero — UNRUN', async () => {
  for (const args of [[], ['--verify'], ['--unknown'], ['--self-check', 'extra'], ['--verify', '{}', 'extra'], ['{}']]) {
    const result = await launch(['-B', entry, ...args]); expect(result.status).toBe(2); expect(result.stdout).toBe('');
  }
  for (const text of ['', '{}', '[]', '{"record":2,"state":{}}', '{"state":{},"record":{},"extra":0}',
    '{"state":{},"state":{},"record":{}}', '{"state":{},"record":{"x":0,"x":1}}',
    '{"state":NaN,"record":null}', '{"state":Infinity,"record":null}', '{"state":-Infinity,"record":null}',
    '{"state":1e309,"record":null}', '{"state":' + '9'.repeat(309) + ',"record":null}',
    '{"state":' + '1'.repeat(310) + ',"record":null}', '{"state":0.' + '1'.repeat(310) + ',"record":null}', '{} {}']) {
    const result = await launch(['-B', entry, '--verify', '-'], text);
    expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
    const report = JSON.parse(result.stdout); expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
    expect(report.status).toBe('verification-failed'); expect(report.code).toBe('INVALID_JSON');
  }
  const packet = capture({ helper: 'roundTiesToEven', value: -0.5 });
  await admit(packet); const viaArg = JSON.parse(await python(['-B', entry, '--verify', transport(packet)])); expect(viaArg).toEqual(await admit(packet));
  expect(await python(['-B', '-c', load + String.raw`
for spelling in ('-0','-0.0','-0e0'):need(a.word(decode(spelling))=='8000000000000000')
need(e._integer('1'+'0'*308)==10**308)
for token in ('1'+'0'*309,'-'+'1'*310):
    try:e._integer(token)
    except e.JSONFault as error:need('309' in str(error))
    else:raise AssertionError('local integer309 guard absent')
for token in ('0.'+'1'*310,'1e'+'0'*310):
    try:e._floating(token)
    except e.JSONFault as error:need('309' in str(error))
    else:raise AssertionError('local floating309 guard absent')
for field in ('steps','tensors','outputs','texts'):
    try:a.verify(dict(a.DEFAULT_STATE),{})
    except a.Fault:pass
    else:raise AssertionError('native0 allowed empty whole witness')
print('strict')
`, ROOT])).toBe('strict');
}, 300_000);

it('pins the repaired exact parser/catch class and code boundaries as source — UNRUN', async () => {
  expect(await python(['-B', '-c', load + String.raw`
for path,function_name,classes,declared in (
 (paths[0],'run',('authority.Fault','authority._SUPPORT._GENERIC.SemanticFault'),
  ('INVALID_INPUT','NONFINITE','UNAVAILABLE','UNSUPPORTED_SIZE','INVALID_WITNESS')),
 (paths[1],'_expected_public',('Fault','_SUPPORT._GENERIC.SemanticFault','StoppedQuantization'),
  ('INVALID_INPUT','NONFINITE','UNAVAILABLE','UNSUPPORTED_SIZE'))):
    tree=ast.parse(path.read_text());function=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name==function_name)
    tuples=[n for n in ast.walk(function) if isinstance(n,ast.Tuple)]
    need(any(tuple(ast.unparse(item) for item in node.elts)==classes for node in tuples),('known classes',function_name))
    need(any(tuple(item.value if isinstance(item,ast.Constant) else None for item in node.elts)==declared for node in tuples),('known codes',function_name))
# A foreign stopped subtype is refused before reading/projecting its deliberately invalid evidence.
tree=ast.parse(paths[1].read_text());evaluate=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='_evaluate')
handlers=[n for n in ast.walk(evaluate) if isinstance(n,ast.ExceptHandler) and isinstance(n.type,ast.Name) and n.type.id=='StoppedQuantization']
need(len(handlers)==1 and isinstance(handlers[0].body[0],ast.If))
need(ast.unparse(handlers[0].body[0].test)=='type(error) is not StoppedQuantization')
need(isinstance(handlers[0].body[0].body[0],ast.Raise) and handlers[0].body[0].body[0].exc is None)
# The real strict parser converts exact actual-origin syntax only, with the original cause.
for text in ('{','[1,]'):
    try:e.strict_json(text)
    except e.JSONFault as error:
        cause=error.__cause__;need(type(cause) is json.JSONDecodeError)
        terminal=cause.__traceback__
        while terminal.tb_next is not None:terminal=terminal.tb_next
        need(terminal.tb_frame.f_code in e._JSON_PARSE_CODES)
    else:raise AssertionError('syntax admitted')
print('repair-boundaries')
`, ROOT])).toBe('repair-boundaries');
});
