// SOURCE ONLY — imports, captures, AST/profile/checks and subprocesses are ALL UNRUN.
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import type { RubricEvaluation, RubricState } from '../../../src/parts/p14/model/rubric';
import type { StepRecord } from '../../../src/platform/numerics';
import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launch, python, pythonAsync } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';

const canonicalPath = resolve(ROOT, 'code/python/p14/iv58.py');
const authorityPath = resolve(ROOT, 'oracle/p14/iv58_exact.py');

// No TS evaluator or authority import supplies any central/endpoint values.
const actualCanonicalCapture = String.raw`
import importlib.util,json,sys
from copy import deepcopy
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
cp=Path(sys.argv[1]).resolve()/'code/python/p14/iv58.py'
spec=importlib.util.spec_from_file_location('_iv58_h_capture',cp)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
def tensor(record,identifier):
    return next(t for t in record['tensors'] if t['id']==identifier)['values']
record=c.derive_iv58(dict(c.DEFAULT_IV58))
state=dict(zip(record['texts']['rawFields'],tensor(record,'rubric_Raw')))
h=2.0**-10
plus_state=deepcopy(state);minus_state=deepcopy(state)
plus_state['w']=state['w']+h;minus_state['w']=state['w']-h
plus_trace=c.rubric_trace();minus_trace=c.rubric_trace()
plus=c.evaluate_rubric(plus_state,plus_trace,'v3Plus')
minus=c.evaluate_rubric(minus_state,minus_trace,'v3Minus')
# Save both full public endpoints BEFORE forming differences or seeking any verdict.
plus_saved=dict(state=deepcopy(plus_state),evaluation=deepcopy(plus),steps=deepcopy(plus_trace.steps))
minus_saved=dict(state=deepcopy(minus_state),evaluation=deepcopy(minus),steps=deepcopy(minus_trace.steps))
plus_targets=plus_saved['evaluation']['scores']+plus_saved['evaluation']['means']
minus_targets=minus_saved['evaluation']['scores']+minus_saved['evaluation']['means']
difference=[a-b for a,b in zip(plus_targets,minus_targets)]
denominator=2.0*h
packet=dict(h=h,state=deepcopy(state),plus=plus_saved,minus=minus_saved,
            difference=difference,denominator=denominator,
            central=[value/denominator for value in difference],
            gradient=deepcopy(tensor(record,'rubric_WeightGradient')))
print(json.dumps(dict(state=deepcopy(state),record=record,packet=packet),allow_nan=False))
`;

type Endpoint = { state: RubricState; evaluation: RubricEvaluation; steps: StepRecord[] };
type Packet = {
  h: number; state: RubricState; plus: Endpoint; minus: Endpoint;
  difference: number[]; denominator: number; central: number[]; gradient: number[];
};
type Capture = { state: RubricState; record: DefinedTextResult; packet: Packet };
function captureCanonical(): Capture {
  return JSON.parse(python(['-c', actualCanonicalCapture, ROOT]));
}
function verify(captured: Capture) {
  return JSON.parse(python([authorityPath, '--verify', '-'], transport({ state: captured.state, record: captured.record })));
}
function gradient(captured: Capture) {
  return JSON.parse(python([authorityPath, '--gradient', '-'], transport(captured)));
}
function verified(captured: Capture) {
  const report = verify(captured);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-58', scope: 'complete-ordered-public-record', frames: 35, tensors: 13, outputs: 99, texts: 36 });
  const sensitivity = gradient(captured);
  expect(Object.keys(sensitivity)).toEqual(['status', 'chapter', 'scope', 'parameter', 'targets', 'truncation', 'rounding', 'residual']);
  expect(sensitivity).toEqual({ status: 'verified-gradient', chapter: 'IV-58', scope: 'complete-central-and-endpoint-records', parameter: 'w', targets: 6, truncation: 0, rounding: 0, residual: 0 });
}
function rejected(captured: Capture, packet: unknown, record = captured.record) {
  const result = launch([authorityPath, '--gradient', '-'], transport({ state: captured.state, record, packet }));
  expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-58');
  expect(typeof report.code).toBe('string'); expect(typeof report.reason).toBe('string');
  return report;
}

describe('IV58 actual canonical central and own public endpoints — SOURCE ONLY, UNRUN', () => {
  it('verifies the complete saved records before asserting the six score identities', () => {
    const captured = captureCanonical();
    verified(captured);
    const { packet, record } = captured;
    expect(Object.keys(packet)).toEqual(['h', 'state', 'plus', 'minus', 'difference', 'denominator', 'central', 'gradient']);
    expect(packet.central).toEqual([2, -1, -2, 1, .5, -.5]);
    expect(packet.central.every((value, i) => Object.is(value, packet.gradient[i]))).toBe(true);
    for (const [side, prefix] of [['plus', 'v3Plus'], ['minus', 'v3Minus']] as const) {
      const endpoint = packet[side];
      expect(Object.keys(endpoint)).toEqual(['state', 'evaluation', 'steps']);
      expect(Object.keys(endpoint.evaluation)).toEqual(['state', 'complement', 'products', 'scores', 'means', 'criterionMeans', 'ranks', 'passes', 'criterionDifference', 'criterionDisagreement', 'aggregateDifference', 'aggregateDisagreement', 'weightGradient', 'tensors']);
      expect(endpoint.steps).toHaveLength(33); expect(endpoint.evaluation.tensors).toHaveLength(13);
      expect(endpoint.steps[0].id).toBe(prefix + '_complement');
      expect(endpoint.steps.at(-1)?.id).toBe(prefix + '_weightGradient_meanB');
      for (const key of Object.keys(captured.state) as Array<keyof RubricState>) {
        expect(Object.is(endpoint.state[key], endpoint.evaluation.state[key])).toBe(true);
        if (key !== 'w') expect(Object.is(endpoint.state[key], captured.state[key])).toBe(true);
      }
    }
    expect(packet.plus.evaluation.passes[1]).toBe(0);
    expect(packet.minus.evaluation.passes[1]).toBe(1);
    expect(record.outputs.rubric_pass_A1_pass).toBe(1);
    expect(record.outputs.finish_nativeElementaryCalls).toBe(0);
  });
  it('rejects missing canonical evidence and validates central before a missing packet', () => {
    const captured = captureCanonical();
    verified(captured);
    for (const edit of [
      (p: Packet) => { p.plus.evaluation.tensors.pop(); },
      (p: Packet) => { p.minus.steps.pop(); },
      (p: Packet) => { p.plus.state.tau += p.h; },
      (p: Packet) => { p.plus.evaluation.passes[1] = 1; },
    ]) {
      const bad = clone(captured.packet); edit(bad);
      expect(transport(bad)).not.toBe(transport(captured.packet)); rejected(captured, bad);
    }
    const badRecord = clone(captured.record); badRecord.steps[0].label += ' changed';
    const withPacket = rejected(captured, captured.packet, badRecord);
    expect(rejected(captured, null, badRecord)).toEqual(withPacket);
    expect(withPacket.reason).toBe('record.steps[0].label: literal differs.');
    expect(rejected(captured, null).reason).toBe('packet: ordered fields differ.');
  });
});

// B2 FINAL declaring nodes and exact real dispatch are bound below.

const canonicalCliBoundaries = String.raw`
import contextlib,importlib.util,inspect,io,json,struct,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
cp=Path(sys.argv[1]).resolve()/'code/python/p14/iv58.py'
spec=importlib.util.spec_from_file_location('_iv58_h_cli',cp)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
r=c._reference
assert tuple(inspect.signature(c.run).parameters)==()
def invoke(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[str(cp),*args];sys.stdin=payload if hasattr(payload,'read') else io.StringIO(payload)
        out,err=io.StringIO(),io.StringIO()
        with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):status=c.run()
        return status,out.getvalue(),err.getvalue()
    finally:sys.argv,sys.stdin=argv,stdin
def identity(sentinel,action):
    try:action()
    except BaseException as caught:assert caught is sentinel
    else:raise AssertionError('Exception identity was swallowed.')
def unavailable(status,out,err,code,reason=None):
    assert status==0 and not err
    result=json.loads(out)
    assert tuple(result)==('status','code','reason')
    assert result['status']=='unavailable' and result['code']==code
    if reason is not None:assert result['reason']==reason
    return result
def word(value):return struct.pack('>d',value)
raw=dict(c.DEFAULT_IV58);replacement=dict(raw,w=0.25,scoreA01=-0.0,tau=-0.0)
for args,payload,expected in (([],'',raw),([json.dumps(replacement)],'',replacement),(['-'],json.dumps(replacement),replacement)):
    status,out,err=invoke(args,payload)
    assert status==0 and not err
    result=json.loads(out)
    assert tuple(result)==('status','outputs','steps','tensors','texts') and result['status']=='defined'
    assert len(result['steps'])==35 and len(result['tensors'])==13 and len(result['outputs'])==99 and len(result['texts'])==36
    for i,key in enumerate(r.RAW_KEYS):
        assert word(result['steps'][0]['inputs'][key])==word(expected[key])
        assert word(result['tensors'][0]['values'][i])==word(expected[key])
# JSON is a full replacement: neither a partial object nor a scalar receives defaults.
for payload in ('{}','{"w":0.25}','null','[]','true','0'):
    unavailable(*invoke([payload]),'INVALID_INPUT')
for payload in ('{','{} trailing','{"x":0,"x":1}','{"nested":{"x":0,"x":1}}',
                'NaN','Infinity','-Infinity','1e9999','-1e9999'):
    unavailable(*invoke([payload]),'INVALID_INPUT')
    unavailable(*invoke(['-'],payload),'INVALID_INPUT')
for args in (['--bad'],['{}','{}'],['--self-check','{}'],['-','{}']):
    status,out,err=invoke(args)
    assert status==2 and out=='' and err=='Usage: iv58.py [JSON|-|--self-check]\n'
try:c.run([])
except TypeError:pass
else:raise AssertionError('run must accept zero arguments only.')
# Literal integer -0 and decimal -0.0 must survive the local parser and all raw copies.
negative='{'+','.join(json.dumps(key)+':-0' for key in r.RAW_KEYS)+'}'
for payload in (negative,negative.replace(':-0',':-0.0')):
    parsed=c.strict_json(payload)
    assert all(word(value)==word(-0.0) for value in parsed.values())
    status,out,err=invoke(['-'],payload);assert status==0 and not err
    result=json.loads(out);assert result['status']=='defined'
    for i,key in enumerate(r.RAW_KEYS):
        for value in (result['steps'][0]['inputs'][key],result['steps'][0]['outputs'][key],
                      result['outputs']['setup_'+key],result['tensors'][0]['values'][i]):
            assert word(value)==word(-0.0)
# Configure and restore a LOCAL parser digit limit; no dependence on the host default.
old_limit=sys.get_int_max_str_digits()
try:
    sys.set_int_max_str_digits(640)
    huge='9'*700
    for payload in (huge,'{"scoreA00":'+huge+'}'):
        unavailable(*invoke([payload]),'INVALID_INPUT','JSON integer exceeds the supported parser size.')
    domain='9'*500
    encoded=json.dumps(raw).replace('"scoreA00": 2.0','"scoreA00": '+domain)
    assert domain in encoded
    unavailable(*invoke([encoded]),'INVALID_INPUT','scoreA00 must be an integer between 0 and 2.')
finally:sys.set_int_max_str_digits(old_limit)
original_parser=c.strict_json;original_mechanics=r._evaluate_rubric_mechanics
try:
    known=c.ParseFault('known parse fault')
    def failed(_source):raise known
    c.strict_json=failed
    for args,payload in ((['{}'],''),(['-'],'{}')):
        unavailable(*invoke(args,payload),'INVALID_INPUT',str(known))
    # ParseFault is the declared catch. Other ValueError/JSON errors are programmer errors here.
    for sentinel in (ValueError('parser value'),json.JSONDecodeError('parser JSON','',0),
                     TypeError('parser type'),RuntimeError('parser runtime'),MemoryError('parser resource'),RecursionError('parser recursion')):
        def failed(_source):raise sentinel
        c.strict_json=failed
        for args,payload in ((['{}'],''),(['-'],'{}')):
            identity(sentinel,lambda:invoke(args,payload))
    c.strict_json=original_parser
    for sentinel in (c.ParseFault('stdin parse class'),ValueError('stdin value'),OSError('stdin IO'),MemoryError('stdin resource')):
        class BrokenInput:
            def read(self):raise sentinel
        identity(sentinel,lambda:invoke(['-'],BrokenInput()))
    # Real derive/evaluate/CLI remain intact; inject at their actual scalar mechanism boundary.
    for sentinel in (ValueError('semantic value'),c.ParseFault('semantic parse class'),
                     c.NumericalFault('OTHER','unknown semantic'),TypeError('semantic type'),MemoryError('semantic resource')):
        def failed(*_args):raise sentinel
        r._evaluate_rubric_mechanics=failed
        for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw))):
            identity(sentinel,lambda:invoke(args,payload))
    known=c.NumericalFault('NONFINITE','known semantic fault')
    def failed(*_args):raise known
    r._evaluate_rubric_mechanics=failed
    for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw))):
        unavailable(*invoke(args,payload),known.code,str(known))
finally:
    c.strict_json=original_parser;r._evaluate_rubric_mechanics=original_mechanics
print('canonical CLI parser and semantic exception identities preserved')
`;
it('keeps strict zeroarg/default/replacement/stdin/parser/semantic boundaries — SOURCE ONLY, UNRUN', () => {
  expect(python(['-c', canonicalCliBoundaries, ROOT])).toBe('canonical CLI parser and semantic exception identities preserved');
});

// Exact B2 FINAL order in D_PYTHON_NOTES, confirmed against both actual Python sources.
const canonicalChecks = [
  'check_raw_guards', 'check_observer_guards_and_identity', 'check_hand_cases_and_storage',
  'check_rounding_counterexamples_and_score_sensitivity', 'check_cli_boundary_and_check_isolation',
  'check_public_binding', 'check_public_observer_and_once_capture', 'check_public_endpoints',
  'check_query_isolation_and_parser_identity',
];
const canonicalClosure = String.raw`
import ast,contextlib,importlib.util,inspect,io,json,sys
from types import CodeType
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p14/iv58.py';rp=cp.with_name('rubric_reference.py')
expected=json.loads(sys.stdin.read());project_files=set();calls=[];edges=[];metadata=[]
def profile(frame,event,arg):
    if event!='call':return
    path=Path(frame.f_code.co_filename)
    if not path.is_absolute():return
    path=path.resolve()
    if root in path.parents:
        project_files.add(path);calls.append(frame.f_code)
        edges.append((frame.f_back.f_code if frame.f_back else None,frame.f_code))
def invoke(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[str(cp),*args];sys.stdin=io.StringIO(payload)
        out,err=io.StringIO(),io.StringIO()
        with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):status=c.run()
        return status,out.getvalue(),err.getvalue()
    finally:sys.argv,sys.stdin=argv,stdin
previous=sys.getprofile();sys.setprofile(profile)
try:
    spec=importlib.util.spec_from_file_location('_iv58_h_closure',cp)
    c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
    r=c._reference
    assert Path(c.__file__).resolve()==cp and Path(r.__file__).resolve()==rp
    assert r.__name__=='iv58_rubric_reference'
    assert c._SPEC.name==r.__name__ and c._HELPER_PATH==rp
    def declared(function,module,path,name,parameters):
        assert inspect.isfunction(function)
        assert function.__module__==module.__name__ and function.__globals__ is vars(module)
        assert function.__name__==name and function.__code__.co_name==name
        assert Path(function.__code__.co_filename).resolve()==path
        assert tuple(inspect.signature(function).parameters)==parameters
        assert function.__code__.co_argcount==len(parameters) and function.__code__.co_kwonlyargcount==0
    for name,parameters in (('run',()),('derive_iv58',('value',)),('strict_json',('source',))):
        declared(getattr(c,name),c,cp,name,parameters)
    for name,parameters in (('rubric_state',('value',)),('rubric_trace',()),('evaluate_rubric',('value','trace','prefix'))):
        function=getattr(c,name)
        assert function is getattr(r,name)
        declared(function,r,rp,name,parameters)
    assert c.NumericalFault is r.NumericalFault and c.NumericalFault.__module__==r.__name__
    assert c.NumericalFault.__init__.__globals__ is vars(r)
    assert Path(c.NumericalFault.__init__.__code__.co_filename).resolve()==rp
    method=r._RubricTrace.add
    declared(method,r,rp,'add',('self','identifier','label','equation','explanation','inputs','outputs'))
    assert method.__qualname__=='_RubricTrace.add' and len(inspect.signature(c.rubric_trace().add).parameters)==6
    names=['source_self_check',*expected]
    functions=[getattr(c,name) for name in names]
    for name,function in zip(names,functions):
        declared(function,c,cp,name,())
        assert function.__qualname__==name and function.__defaults__ is None and function.__kwdefaults__ is None
        assert not function.__code__.co_flags & (inspect.CO_VARARGS|inspect.CO_VARKEYWORDS)
        metadata.append(dict(name=name,module=function.__module__,file=str(Path(function.__code__.co_filename).resolve().relative_to(root)),
                             codeName=function.__code__.co_name,arity=function.__code__.co_argcount))
    watched={id(function.__code__):name for name,function in zip(names,functions)}
    assert len(watched)==10
    check_codes=set(watched)
    for name,parameters in (('_evaluate',('value','prefix','trace')),('_same_words',('actual','expected'))):
        function=getattr(c,name);declared(function,c,cp,name,parameters)
        check_codes.add(id(function.__code__))
    fault_helper=c._expect_fault
    assert fault_helper.__module__==c.__name__ and fault_helper.__globals__ is vars(c)
    assert Path(fault_helper.__code__.co_filename).resolve()==cp and fault_helper.__code__.co_argcount==2
    assert tuple(inspect.signature(fault_helper).parameters)==('code','operation','args')
    assert fault_helper.__code__.co_flags & inspect.CO_VARARGS
    check_codes.add(id(fault_helper.__code__))
    def collect_check_code(code):
        check_codes.add(id(code))
        for constant in code.co_consts:
            if isinstance(constant,CodeType):collect_check_code(constant)
    for function in [*functions,c._evaluate,c._same_words,fault_helper]:collect_check_code(function.__code__)
    # Future AST reads bind declarations and direct zeroarg edges; no AST was run while authoring.
    tree=ast.parse(cp.read_text());helper_tree=ast.parse(rp.read_text())
    nodes={node.name:node for node in tree.body if isinstance(node,ast.FunctionDef)}
    assert [node.name for node in tree.body if isinstance(node,ast.FunctionDef) and node.name.startswith('check_')]==expected
    assert sum(isinstance(node,ast.FunctionDef) and node.name=='source_self_check' for node in tree.body)==1
    assert not [node for node in ast.walk(helper_tree) if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef))
                and (node.name.startswith('check_') or node.name=='source_self_check')]
    dispatch=nodes['source_self_check']
    direct=[statement.value for statement in dispatch.body if isinstance(statement,ast.Expr) and isinstance(statement.value,ast.Call)]
    assert [call.func.id for call in direct if isinstance(call.func,ast.Name)]==expected and len(direct)==9
    assert all(not call.args and not call.keywords for call in direct)
    static_edges=[]
    for name,node in nodes.items():
        for call in ast.walk(node):
            if isinstance(call,ast.Call) and isinstance(call.func,ast.Name) and call.func.id in names:
                assert not call.args and not call.keywords
                static_edges.append((name,call.func.id))
    expected_edges=[('run','source_self_check'),*[('source_self_check',name) for name in expected]]
    assert static_edges==expected_edges
    branch=next(node for node in nodes['run'].body if isinstance(node,ast.If))
    assert isinstance(branch.test,ast.Compare) and isinstance(branch.test.left,ast.Name) and branch.test.left.id=='args'
    assert len(branch.test.ops)==1 and isinstance(branch.test.ops[0],ast.Eq)
    assert ast.literal_eval(branch.test.comparators[0])==['--self-check']
    assert isinstance(branch.body[0],ast.Expr) and branch.body[0].value.func.id=='source_self_check'
    assert any(isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id=='run'
               for node in ast.walk(tree.body[-1]))
    # Import plus ordinary public helpers/default/JSON/stdin/fault/usage queries reach ZERO actual check code.
    assert not [code for code in calls if id(code) in check_codes]
    raw=dict(c.DEFAULT_IV58);replacement=dict(raw,w=0.25,scoreA01=-0.0,tau=-0.0)
    assert c.rubric_state(raw)==raw
    trace=c.rubric_trace();helper=c.evaluate_rubric(raw,trace,'ordinary')
    assert len(helper)==14 and len(trace.steps)==33
    assert c.derive_iv58(raw)['status']=='defined' and c.derive_iv58({})['status']=='unavailable'
    assert c.strict_json('{"w":-0}')['w']==0
    for args,payload,status in (([],'','defined'),([json.dumps(replacement)],'','defined'),
                                (['-'],json.dumps(replacement),'defined'),(['{}'],'','unavailable'),
                                (['{'],'','unavailable'),(['-'],'{','unavailable'),(['NaN'],'','unavailable'),
                                (['1e9999'],'','unavailable'),(['{"w":0,"w":1}'],'','unavailable')):
        result,out,err=invoke(args,payload)
        assert result==0 and not err and json.loads(out)['status']==status
    result,out,err=invoke(['--bad'])
    assert result==2 and out=='' and err=='Usage: iv58.py [JSON|-|--self-check]\n'
    assert not [code for code in calls if id(code) in check_codes]
    # Success uses unchanged real run/aggregate/nine checks, never substitute success functions.
    calls.clear();edges.clear()
    result,out,err=invoke(['--self-check'])
    assert result==0 and err=='' and out=='IV58 explicit checks completed.\n'
    watched_calls=[watched[id(code)] for code in calls if id(code) in watched]
    assert watched_calls==names and len(watched_calls)==10
    actual_edges=[(parent,child) for parent,child in edges if id(child) in watched]
    assert len(actual_edges)==10
    assert actual_edges[0][0] is c.run.__code__ and actual_edges[0][1] is c.source_self_check.__code__
    for (parent,child),function in zip(actual_edges[1:],functions[1:]):
        assert parent is c.source_self_check.__code__ and child is function.__code__
    assert all(getattr(c,name) is function for name,function in zip(names,functions))
    assert project_files=={cp,rp}, sorted(str(path) for path in project_files)
finally:sys.setprofile(previous)
print(json.dumps(dict(projectFiles=sorted(str(path.relative_to(root)) for path in project_files),
                     checks=expected,metadata=metadata,directEdges=static_edges,watchedCalls=watched_calls)))
`;
it('binds final declarations, direct edges and ten real calls from a hostile cwd — SOURCE ONLY, UNRUN', async () => {
  const folder = mkdtempSync(resolve(tmpdir(), 'book-iv58-canonical-'));
  try {
    for (const name of ['iv58.py', 'rubric_reference.py']) {
      writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd shadow imported")\n');
    }
    const manifest = JSON.parse(await pythonAsync(['-c', canonicalClosure, ROOT], transport(canonicalChecks), folder));
    expect(manifest.projectFiles).toEqual(['code/python/p14/iv58.py', 'code/python/p14/rubric_reference.py']);
    expect(manifest.checks).toEqual(canonicalChecks);
    expect(manifest.watchedCalls).toEqual(['source_self_check', ...canonicalChecks]);
    expect(manifest.directEdges).toEqual([
      ['run', 'source_self_check'], ...canonicalChecks.map(name => ['source_self_check', name]),
    ]);
    expect(manifest.metadata).toEqual(['source_self_check', ...canonicalChecks].map(name => ({
      name, module: '_iv58_h_closure', file: 'code/python/p14/iv58.py', codeName: name, arity: 0,
    })));
    const result = JSON.parse(await pythonAsync([canonicalPath], undefined, folder));
    expect(result.status).toBe('defined'); expect(result.steps).toHaveLength(35); expect(result.tensors).toHaveLength(13);
  } finally { rmSync(folder, { recursive: true, force: true }); }
},90_000);

const canonicalExplicitFailures = String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
cp=Path(sys.argv[1]).resolve()/'code/python/p14/iv58.py'
spec=importlib.util.spec_from_file_location('_iv58_h_explicit',cp)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
run,aggregate,first=c.run,c.source_self_check,c.check_raw_guards
original_state=c.rubric_state
try:
    for sentinel in (c.NumericalFault('NONFINITE','explicit known semantic'),
                     c.NumericalFault('OTHER','explicit unknown semantic'),c.ParseFault('explicit parser class'),
                     ValueError('explicit value'),json.JSONDecodeError('explicit JSON','',0),
                     TypeError('explicit programmer'),MemoryError('explicit memory'),
                     RecursionError('explicit recursion'),OSError('explicit IO'),AssertionError('explicit assertion')):
        reached=[]
        def failed(_value):
            frame=sys._getframe(1)
            assert frame.f_code is first.__code__ and frame.f_back.f_code is aggregate.__code__
            assert frame.f_back.f_back.f_code is run.__code__
            reached.append('inside check_raw_guards')
            raise sentinel
        # Inject into the first real check's first raw admission; all three dispatch functions stay real.
        c.rubric_state=failed
        argv=sys.argv
        try:
            sys.argv=[str(cp),'--self-check']
            out,err=io.StringIO(),io.StringIO()
            try:
                with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):c.run()
            except BaseException as caught:assert caught is sentinel
            else:raise AssertionError('Explicit check failure was swallowed.')
            assert reached==['inside check_raw_guards'] and out.getvalue()=='' and err.getvalue()==''
            assert c.run is run and c.source_self_check is aggregate and c.check_raw_guards is first
        finally:sys.argv=argv
finally:c.rubric_state=original_state
print('canonical real first-check exception identities preserved')
`;
it('lets failures inside the first real check escape unchanged — SOURCE ONLY, UNRUN', () => {
  expect(python(['-c', canonicalExplicitFailures, ROOT])).toBe('canonical real first-check exception identities preserved');
});
it('refuses explicit self-check with assertions disabled — SOURCE ONLY, UNRUN', () => {
  const result = launch(['-O', canonicalPath, '--self-check']);
  expect(result.error).toBeUndefined(); expect(result.status).toBe(1); expect(result.stdout).toBe('');
  expect(result.stderr).toContain('RuntimeError: Explicit source checks require assertions enabled.');
});
