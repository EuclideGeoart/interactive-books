// SOURCE ONLY — imports, profiles, checks, Python/NumPy and oracle calls are ALL UNRUN.
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import type { PreferenceEvaluation, PreferenceState } from '../../../src/parts/p14/model/preference';
import type { StepRecord } from '../../../src/platform/numerics';
import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launch, python, pythonAsync } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';

const canonicalPath = resolve(ROOT, 'code/python/p14/iv57.py');
const authorityPath = resolve(ROOT, 'oracle/p14/iv57_decimal.py');

// These are the actual B2 declarations, in source_self_check's direct-call order.
const checks = [
  'check_raw_guards', 'check_trace_guards', 'check_hand_cases_and_signed_zero',
  'check_native_schedule_and_trace', 'check_public_helper_and_serialization',
  'check_public_root_and_native_schedule', 'check_public_faults_and_unknown_errors',
  'check_cli_boundary_and_check_isolation',
];

const closureAndChecks = String.raw`
import ast,contextlib,importlib.util,inspect,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve()
cp=root/'code/python/p14/iv57.py';rp=cp.with_name('preference_reference.py')
expected=json.loads(sys.stdin.read());project_files=set();calls=[]
def profile(frame,event,arg):
    if event!='call':return
    path=Path(frame.f_code.co_filename)
    if not path.is_absolute():return
    path=path.resolve()
    if root in path.parents:
        project_files.add(path);calls.append(frame.f_code)
def load():
    spec=importlib.util.spec_from_file_location('_iv57_h_canonical',cp)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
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
    c=load();r=c._reference
    assert Path(c.__file__).resolve()==cp and Path(r.__file__).resolve()==rp
    functions=[getattr(c,name) for name in expected]
    dispatcher=c.source_self_check
    for function,name in zip(functions,expected):
        assert function.__name__==name and function.__qualname__==name
        assert function.__code__.co_name==name
        assert function.__module__==c.__name__ and function.__globals__ is vars(c)
        assert Path(function.__code__.co_filename).resolve()==cp
        assert tuple(inspect.signature(function).parameters)==()
    assert len({id(f.__code__) for f in functions})==len(expected)
    assert dispatcher.__module__==c.__name__ and dispatcher.__globals__ is vars(c)
    assert dispatcher.__code__.co_name=='source_self_check'
    assert Path(dispatcher.__code__.co_filename).resolve()==cp
    assert tuple(inspect.signature(dispatcher).parameters)==()
    for name,arity in (('run',0),('derive_iv57',1),('strict_json',1)):
        function=getattr(c,name)
        assert function.__module__==c.__name__ and function.__globals__ is vars(c)
        assert Path(function.__code__.co_filename).resolve()==cp
        assert len(inspect.signature(function).parameters)==arity
    for name,parameters in (('preference_state',('value',)),('preference_trace',()),
                            ('evaluate_preference',('value','trace','prefix'))):
        function=getattr(c,name)
        assert function is getattr(r,name) and function.__globals__ is vars(r)
        assert function.__module__==r.__name__ and function.__name__==name
        assert Path(function.__code__.co_filename).resolve()==rp
        assert tuple(inspect.signature(function).parameters)==parameters
    assert c.NumericalFault is r.NumericalFault
    tree=ast.parse(cp.read_text());helper_tree=ast.parse(rp.read_text())
    declarations=[node.name for node in tree.body if isinstance(node,ast.FunctionDef) and node.name.startswith('check_')]
    assert declarations==expected
    assert not [node for node in helper_tree.body if isinstance(node,ast.FunctionDef) and (node.name.startswith('check_') or node.name=='source_self_check')]
    node=next(node for node in tree.body if isinstance(node,ast.FunctionDef) and node.name=='source_self_check')
    direct=[statement.value.func.id for statement in node.body
            if isinstance(statement,ast.Expr) and isinstance(statement.value,ast.Call)
            and isinstance(statement.value.func,ast.Name)]
    assert direct==expected
    assert all(not statement.value.args and not statement.value.keywords for statement in node.body
               if isinstance(statement,ast.Expr) and isinstance(statement.value,ast.Call))
    run_node=next(node for node in tree.body if isinstance(node,ast.FunctionDef) and node.name=='run')
    dispatch=[call for call in ast.walk(run_node) if isinstance(call,ast.Call)
              and isinstance(call.func,ast.Name) and call.func.id=='source_self_check']
    assert len(dispatch)==1 and not dispatch[0].args and not dispatch[0].keywords
    method=r.PreferenceTrace.add
    assert method.__module__==r.__name__ and method.__globals__ is vars(r)
    assert method.__qualname__=='PreferenceTrace.add' and Path(method.__code__.co_filename).resolve()==rp
    assert tuple(inspect.signature(method).parameters)==('self','identifier','label','equation','explanation','inputs','outputs')
    assert len(inspect.signature(c.preference_trace().add).parameters)==6
    watched={id(function.__code__):name for function,name in zip(functions,expected)}
    watched[id(dispatcher.__code__)]='source_self_check'
    check_codes=set(watched)
    for name in ('_same_words','_same_numeric_map','_expect_fault','_evaluate'):
        function=getattr(c,name)
        assert function.__module__==c.__name__ and function.__globals__ is vars(c)
        assert Path(function.__code__.co_filename).resolve()==cp
        check_codes.add(id(function.__code__))
    # Import and ordinary default/JSON/stdin/helper/fault queries execute ZERO real checks.
    assert not [code for code in calls if id(code) in check_codes]
    default=dict(c.DEFAULT_IV57)
    replacement=dict(default,policyA=-1.0,preferred=1,beta=-0.0)
    for args,payload,raw in (([],'',default),([json.dumps(replacement)],'',replacement),(['-'],json.dumps(replacement),replacement)):
        status,out,err=invoke(args,payload)
        assert status==0 and not err
        actual=json.loads(out)
        assert actual['status']=='defined' and len(actual['steps'])==18 and len(actual['tensors'])==11
        saved=actual['steps'][0]['inputs']
        for key in r.RAW_KEYS:
            if key=='preferred':assert saved[key]==raw[key]
            else:assert r._word(saved[key])==r._word(raw[key])
    trace=c.preference_trace();helper=c.evaluate_preference(dict(c.DEFAULT_IV57),trace,'ordinary')
    assert len(trace.steps)==16 and len(helper['elementary'])==6
    status,out,err=invoke(['{}'])
    assert status==0 and not err
    assert json.loads(out)==dict(status='unavailable',code='INVALID_INPUT',reason='state must have exactly policyA, policyB, referenceA, referenceB, preferred, beta as own fields.')
    assert not [code for code in calls if id(code) in check_codes]
    calls.clear()
    # Execute the REAL dispatcher, not eight stubs or a guessed function-name count.
    status,out,err=invoke(['--self-check'])
    assert status==0 and not err and out=='IV57 explicit source self-checks completed.\n'
    assert [watched[id(code)] for code in calls if id(code) in watched]==['source_self_check',*expected]
    assert project_files=={cp,rp}, sorted(str(path) for path in project_files)
finally:sys.setprofile(previous)
print(json.dumps(dict(projectFiles=sorted(str(path.relative_to(root)) for path in project_files),checks=expected)))
`;

describe('IV57 actual canonical closure and checks — SOURCE ONLY, UNRUN', () => {
  it('loads exactly two file-relative project modules and profiles the real declaring code', async () => {
    const folder = mkdtempSync(resolve(tmpdir(), 'book-iv57-canonical-'));
    try {
      for (const name of ['iv57.py', 'preference_reference.py']) {
        writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd shadow imported")\n');
      }
      const manifest = JSON.parse(await pythonAsync(['-c', closureAndChecks, ROOT], transport(checks), folder));
      expect(manifest.projectFiles).toEqual(['code/python/p14/iv57.py', 'code/python/p14/preference_reference.py']);
      expect(manifest.checks).toEqual(checks);
      const root = JSON.parse(await pythonAsync([canonicalPath], undefined, folder));
      expect(root.status).toBe('defined');
      expect(root.steps).toHaveLength(18);
      expect(root.tensors).toHaveLength(11);
    } finally { rmSync(folder, { recursive: true, force: true }); }
  },90_000);
});

// Only canonical modules are loaded here. No TS evaluator or authority import supplies endpoints.
const actualCanonicalCapture = String.raw`
import importlib.util,json,struct,sys
from copy import deepcopy
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p14/iv57.py'
spec=importlib.util.spec_from_file_location('_iv57_h_capture',cp)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
r=c._reference;observed=[];stage='central'
original_exp,original_log1p=r.math.exp,r.math.log1p
def exp(argument):
    result=original_exp(argument);observed.append((stage,'exp',argument,result));return result
def log1p(argument):
    result=original_log1p(argument);observed.append((stage,'log1p',argument,result));return result
def tensor(record,identifier):
    return next(t for t in record['tensors'] if t['id']==identifier)['values']
packets=[]
try:
    r.math.exp,r.math.log1p=exp,log1p
    record=c.derive_iv57(dict(c.DEFAULT_IV57))
    # Actual central copies: the public Raw/Elementary tensors and declared texts.
    state=dict(zip(record['texts']['rawFields'],tensor(record,'pair_Raw')))
    native=tensor(record,'pair_Elementary')
    elementary=[dict(id=identifier,kind=kind,input=native[2*i],output=native[2*i+1])
                for i,(identifier,kind) in enumerate(zip(record['texts']['elementaryIds'],record['texts']['elementaryKinds']))]
    for coordinate in (0,1):
        h=2.0**-10;key=record['texts']['rawFields'][coordinate]
        plus_state=deepcopy(state);minus_state=deepcopy(state)
        plus_state[key]=state[key]+h;minus_state[key]=state[key]-h
        plus_trace=c.preference_trace();minus_trace=c.preference_trace()
        stage=f'plus{coordinate}'
        plus=c.evaluate_preference(plus_state,plus_trace,'v3Plus')
        stage=f'minus{coordinate}'
        minus=c.evaluate_preference(minus_state,minus_trace,'v3Minus')
        difference=plus['loss']-minus['loss'];denominator=2.0*h
        packets.append(dict(coordinate=coordinate,h=h,state=deepcopy(state),elementary=deepcopy(elementary),
                            plus=dict(state=deepcopy(plus_state),evaluation=deepcopy(plus),steps=deepcopy(plus_trace.steps)),
                            minus=dict(state=deepcopy(minus_state),evaluation=deepcopy(minus),steps=deepcopy(minus_trace.steps)),
                            difference=difference,denominator=denominator,central=difference/denominator,
                            gradient=tensor(record,'pair_FormalGradient')[coordinate]))
finally:r.math.exp,r.math.log1p=original_exp,original_log1p
# ALL complete actual central/endpoints for BOTH coordinates now exist. No authority verdict yet.
def word(value):return struct.pack('>d',value)
def bind_native(leaves,steps,table,stage):
    calls=[call for call in observed if call[0]==stage]
    assert len(leaves)==len(calls)==6
    assert [call[1] for call in calls]==['exp']*5+['log1p']
    by_id={step['id']:step for step in steps}
    for i,(leaf,(_,kind,argument,result)) in enumerate(zip(leaves,calls)):
        assert tuple(leaf)==('id','kind','input','output') and leaf['kind']==kind
        frame=by_id[leaf['id']]
        assert tuple(frame['inputs'])==('argument',) and tuple(frame['outputs'])==('value',)
        assert word(leaf['input'])==word(argument)==word(frame['inputs']['argument'])==word(table[2*i])
        assert word(leaf['output'])==word(result)==word(frame['outputs']['value'])==word(table[2*i+1])
assert record['status']=='defined' and len(record['steps'])==18 and len(record['tensors'])==11
bind_native(elementary,record['steps'],native,'central')
for packet in packets:
    assert tuple(packet)==('coordinate','h','state','elementary','plus','minus','difference','denominator','central','gradient')
    assert packet['state'] is not state and packet['elementary'] is not elementary
    for side,prefix in (('plus','v3Plus'),('minus','v3Minus')):
        endpoint=packet[side];evaluation=endpoint['evaluation'];steps=endpoint['steps']
        assert tuple(endpoint)==('state','evaluation','steps')
        assert tuple(evaluation)==('state','loss','margin','probability','complement','formalGradient','effectiveGradient','mask','elementary','tensors')
        assert len(steps)==16 and len(evaluation['tensors'])==11
        assert sum(len(t['values']) for t in evaluation['tensors'])==64
        assert steps[0]['id']==prefix+'_policyA_exp' and steps[-1]['id']==prefix+'_mask'
        assert endpoint['state'] is not evaluation['state']
        for key in state:
            if key=='preferred':assert endpoint['state'][key]==evaluation['state'][key]
            else:assert word(endpoint['state'][key])==word(evaluation['state'][key])
        bind_native(evaluation['elementary'],steps,tensor(evaluation,prefix+'_Elementary'),side+str(packet['coordinate']))
    assert packet['plus']['steps'] is not packet['minus']['steps']
    assert packet['plus']['evaluation']['tensors'] is not packet['minus']['evaluation']['tensors']
assert len(observed)==30  # One central root plus four complete actual endpoint calls, six each.
print(json.dumps(dict(state=deepcopy(state),record=record,packets=packets),allow_nan=False))
`;

type Endpoint = { state: PreferenceState; evaluation: PreferenceEvaluation; steps: StepRecord[] };
type Packet = {
  coordinate: number; h: number; state: PreferenceState; elementary: PreferenceEvaluation['elementary'];
  plus: Endpoint; minus: Endpoint; difference: number; denominator: number; central: number; gradient: number;
};
type Capture = { state: PreferenceState; record: DefinedTextResult; packets: Packet[] };

function captureCanonical(): Capture {
  return JSON.parse(python(['-c', actualCanonicalCapture, ROOT]));
}
function gradientReport(captured: Capture, packet: Packet) {
  return JSON.parse(python([authorityPath, '--gradient', '-'], transport({ state: captured.state, record: captured.record, packet })));
}
function rejectedGradient(captured: Capture, packet: unknown, record = captured.record) {
  const query = launch([authorityPath, '--gradient', '-'], transport({ state: captured.state, record, packet }));
  expect(query.error).toBeUndefined(); expect(query.status, query.stderr).toBe(1); expect(query.stderr).toBe('');
  const report = JSON.parse(query.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-57');
  expect(typeof report.code).toBe('string'); expect(typeof report.reason).toBe('string');
  return report;
}

describe('IV57 actual canonical central and public endpoint gap — SOURCE ONLY, UNRUN', () => {
  it('submits each complete canonical policy-coordinate capture before conditional zero', () => {
    const captured = captureCanonical();
    expect(captured.packets.map(p => p.coordinate)).toEqual([0, 1]);
    for (const packet of captured.packets) {
      // Closed D2's published stable CLI only; no independent module import/closure binding.
      const report = gradientReport(captured, packet);
      expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'coordinate', 'truncation', 'rounding', 'residual', 'arithmetic', 'elementaryWordStepCap', 'referenceDecimalPrecision']);
      expect(report).toEqual({
        status: 'verified-gradient', chapter: 'IV-57', scope: 'complete-central-and-endpoint-records',
        coordinate: packet.coordinate, truncation: 0, rounding: 0, residual: 0,
        arithmetic: 'admitted-native-words-with-exact-RN-replay', elementaryWordStepCap: 4, referenceDecimalPrecision: 120,
      });
      // These conclusions follow the full independent verdict, never replace native admission.
      for (const i of [4, 5]) for (const key of ['input', 'output'] as const) {
        expect(Object.is(packet.plus.evaluation.elementary[i][key], packet.minus.evaluation.elementary[i][key])).toBe(true);
      }
      expect(packet.central).toBe(packet.coordinate === 0 ? -.5 : .5);
      expect(Object.is(packet.central, packet.gradient)).toBe(true);
    }
  });
  it('fails closed on omitted canonical endpoint evidence, false copies and central-first precedence', () => {
    const captured = captureCanonical(), packet = captured.packets[0];
    expect(gradientReport(captured, packet).status).toBe('verified-gradient');
    const edits: Array<(p: Packet) => void> = [
      p => { p.plus.evaluation.tensors.pop(); },
      p => { p.minus.steps.pop(); },
      p => { p.plus.evaluation.elementary[4].input = 0; },
      p => { p.plus.evaluation.effectiveGradient[2] = -0; },
      p => { p.minus.state.referenceB -= p.h; },
    ];
    for (const edit of edits) {
      const bad = clone(packet); expect(transport(bad)).toBe(transport(packet)); edit(bad);
      expect(transport(bad)).not.toBe(transport(packet)); rejectedGradient(captured, bad);
    }
    const badRecord = clone(captured.record); badRecord.steps[0].label += ' changed';
    // The SAME central defect must win even when the endpoint packet is missing.
    const withPacket = rejectedGradient(captured, packet, badRecord);
    const withoutPacket = rejectedGradient(captured, null, badRecord);
    expect(withoutPacket).toEqual(withPacket);
    expect(withPacket.reason).toBe('record.steps[0].label: literal differs.');
    expect(rejectedGradient(captured, null).reason).toBe('V3 ordered packet fields differ.');
  });
});

// Supplement the parent strict-CLI matrix with parser/native/real-dispatch identity boundaries.
const errorBoundaries = String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
cp=Path(sys.argv[1]).resolve()/'code/python/p14/iv57.py'
spec=importlib.util.spec_from_file_location('_iv57_h_boundaries',cp)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
r=c._reference
original_parser,original_derive,original_check=c.strict_json,c.derive_iv57,c.check_raw_guards
original_exp=r.math.exp
raw=json.dumps(dict(c.DEFAULT_IV57))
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
    except BaseException as error:assert error is sentinel
    else:raise AssertionError('Unknown error identity was swallowed.')
def forbidden(*_args):raise AssertionError('Wrong error boundary reached.')
try:
    c.derive_iv57=forbidden
    # ONLY parser ValueError becomes INVALID_INPUT, including its JSON subclass.
    for sentinel in (ValueError('known parser failure'),json.JSONDecodeError('known JSON failure','',0)):
        def failed(_source):raise sentinel
        c.strict_json=failed
        for args,payload in (([raw],''),(['-'],raw)):
            status,out,err=invoke(args,payload)
            assert status==0 and not err
            result=json.loads(out)
            assert tuple(result)==('status','code','reason')
            assert result==dict(status='unavailable',code='INVALID_INPUT',reason=str(sentinel))
    for sentinel in (TypeError('parser programmer'),RuntimeError('parser bug'),MemoryError('parser resource'),RecursionError('parser depth')):
        def failed(_source):raise sentinel
        c.strict_json=failed
        for args,payload in (([raw],''),(['-'],raw)):
            identity(sentinel,lambda:invoke(args,payload))
    c.strict_json=original_parser
    # stdin I/O sits outside even the narrow parser ValueError catch.
    for sentinel in (ValueError('stdin failure'),OSError('stdin I/O'),MemoryError('stdin resource')):
        class BrokenInput:
            def read(self):raise sentinel
        identity(sentinel,lambda:invoke(['-'],BrokenInput()))
    c.derive_iv57=original_derive
    # Reach the REAL numerical module through the real root/CLI catch boundary.
    for sentinel in (ValueError('native semantic'),json.JSONDecodeError('native JSON class','',0),
                     TypeError('native programmer'),MemoryError('native resource')):
        def failed(_argument):raise sentinel
        r.math.exp=failed
        for args,payload in (([],''),([raw],''),(['-'],raw)):
            identity(sentinel,lambda:invoke(args,payload))
    known=c.NumericalFault('NONFINITE','injected known native fault')
    def known_native(_argument):raise known
    r.math.exp=known_native
    status,out,err=invoke([])
    assert status==0 and not err and json.loads(out)==dict(status='unavailable',code=known.code,reason=str(known))
    r.math.exp=original_exp
    # Inject inside the FIRST real check; keep source_self_check and run intact.
    # Even a known semantic/ValueError fault must escape explicit-check dispatch.
    c.strict_json=c.derive_iv57=forbidden
    for sentinel in (c.NumericalFault('NONFINITE','explicit known fault'),ValueError('explicit value error'),
                     AssertionError('explicit assertion'),TypeError('explicit programmer'),MemoryError('explicit resource')):
        reached=[]
        def failed():reached.append('check_raw_guards');raise sentinel
        c.check_raw_guards=failed
        identity(sentinel,lambda:invoke(['--self-check']))
        assert reached==['check_raw_guards']
finally:
    c.strict_json,c.derive_iv57,c.check_raw_guards=original_parser,original_derive,original_check
    r.math.exp=original_exp
print('canonical parser/native/explicit-check exception identities preserved')
`;
it('keeps unknown parser/native/resource errors and real explicit-check failures outside runtime catches — SOURCE ONLY, UNRUN', () => {
  expect(python(['-c', errorBoundaries, ROOT])).toBe('canonical parser/native/explicit-check exception identities preserved');
});
