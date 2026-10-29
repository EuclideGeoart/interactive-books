// SOURCE ONLY — every import, subprocess, profile, check and assertion is UNRUN.
import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { DEFAULT_IV57, deriveIV57 } from '../../../src/parts/p14/model/iv57';
import { actualIV57GradientPacket } from '../p14/iv57-gradient';
import { ROOT, defined, launch, python, pythonAsync } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';

const authorityPath = resolve(ROOT, 'oracle/p14/iv57_decimal.py');
const canonicalPath = resolve(ROOT, 'code/python/p14/iv57.py');
const ownChecks = [
  'check_source_identity', 'check_raw_guards', 'check_elementary_contract',
  'check_helper_guards', 'check_hand_cases', 'check_public_schema',
  'check_default_pair', 'check_cli_contract',
];
const expectedGraph = ['self_check', ownChecks[0], 'check_primitives', ...ownChecks.slice(1)];

// Profile the REAL D2 declarations. No canonical/producer/parser module enters this process.
const independentClosure = String.raw`
import ast,contextlib,importlib.util,inspect,io,json,runpy,sys,sysconfig
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();request=json.loads(sys.stdin.read())
cp=root/'oracle/p14/iv57_decimal.py';ap=cp.with_name('preference_authority.py')
gp=root/'oracle/p13/generalization_authority.py'
project_files=set();generic_codes={};seen_checks=[];main_modules=[];watched={};check_calls=[]
previous_modules=set(sys.modules)
def profile(frame,event,arg):
    if event!='call':return
    code=frame.f_code;filename=code.co_filename
    if not filename.startswith(str(root)+'/'):return
    path=Path(filename).resolve();project_files.add(path)
    if path==gp:
        generic_codes[id(code)]=code
    if path==cp:
        if code.co_name=='self_check' or code.co_name.startswith('check_') or code.co_name in (
            '_expect_fault','_word_step','_internal_reference_case','_fixture','_nodes',
            '_at','_replaced','_check_tree','_check_zero_words'):
            seen_checks.append(code)
        if code.co_name=='main':main_modules.append(frame.f_globals['__name__'])
    if id(code) in watched:check_calls.append(watched[id(code)])
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    module=importlib.util.module_from_spec(spec);sys.modules[name]=module
    spec.loader.exec_module(module);return module
def identity(module,path,name,parameters):
    function=getattr(module,name)
    assert inspect.isfunction(function)
    assert function.__module__==module.__name__ and function.__globals__ is vars(module)
    assert function.__name__==function.__qualname__==function.__code__.co_name==name
    assert Path(function.__code__.co_filename).resolve()==path
    assert tuple(inspect.signature(function).parameters)==parameters
    assert function.__code__.co_argcount==len(parameters)
    return function
def invoke(mode,payload,stdin=False):
    source=json.dumps(payload,allow_nan=False)
    old_stdin=sys.stdin;out,err=io.StringIO(),io.StringIO()
    try:
        sys.stdin=io.StringIO(source)
        with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):
            status=d.main([mode,'-' if stdin else source])
    finally:sys.stdin=old_stdin
    assert not err.getvalue()
    return status,json.loads(out.getvalue())
previous=sys.getprofile();sys.setprofile(profile)
try:
    d=load('oracle.p14.iv57_decimal',cp);a=d.authority;g=a._generic
    assert sys.modules['oracle.p14.iv57_decimal'] is d
    assert sys.modules['oracle.p14.preference_authority'] is a
    assert sys.modules['oracle.p13.generalization_authority'] is g
    for module,path,name in ((d,cp,'oracle.p14.iv57_decimal'),(a,ap,'oracle.p14.preference_authority'),
                             (g,gp,'oracle.p13.generalization_authority')):
        assert Path(module.__file__).resolve()==path and module.__spec__.name==name
    second=load('_iv57_i_second_cli',cp)
    assert second.authority is a and second.authority._generic is g
    # _pydecimal deliberately has cosmetic __name__='decimal'; bind actual origin.
    dec=a.dec
    assert dec is sys.modules['_pydecimal'] and dec.__spec__.name=='_pydecimal'
    assert Path(dec.__file__).resolve()==Path(sysconfig.get_path('stdlib')).resolve()/'_pydecimal.py'
    assert Path(dec.__spec__.origin).resolve()==Path(dec.__file__).resolve()
    for name in ('Fault','word','fraction','negative','primitive','rn','bit_exact','check_primitives'):
        node=getattr(a,name)
        assert node is getattr(g,name) and node.__module__==g.__name__
    cli_parameters={
        'main':('argv',),'self_check':(),'strict_json':('source',),
        'check_source_identity':(),'check_raw_guards':(),'check_elementary_contract':(),
        'check_helper_guards':(),'check_hand_cases':('fixture',),'check_public_schema':(),
        'check_default_pair':(),'check_cli_contract':(),
        'check_record_mutations':('state','record'),
        'check_v3_mutations':('state','record','packet'),
    }
    functions={name:identity(d,cp,name,parameters) for name,parameters in cli_parameters.items()}
    assert functions['main'].__defaults__==(None,)
    for name,parameters in (
        ('raw_state',('value',)),('operand',('value','field')),
        ('reference_interval',('kind','argument')),('isolate_reference',('lower','upper')),
        ('reference_word',('kind','argument')),
        ('admit_native',('record','expected_id','expected_kind','expected_argument')),
        ('replay',('state','elementary','native_ids')),
        ('prove_default_pair',('central','plus','minus','coordinate','h')),
        ('verify_record',('state','record')),('verify_gradient',('state','record','packet')),
        ('native_ids',('prefix',))):identity(a,ap,name,parameters)
    primitive_check=identity(g,gp,'check_primitives',())
    generic_functions=[identity(g,gp,name,parameters) for name,parameters in (
        ('require',('condition','reason','code')),('finite',('value','field')),
        ('binary64',('value','field')),('word',('value',)),('fraction',('value',)),
        ('power_two',('exponent',)),('nearest_even',('numerator','denominator')),
        ('rn',('value','negative_zero')),('negative',('value',)),
        ('primitive',('kind','left','right')),('bit_exact',('actual','expected','path')),
        ('check_primitives',()))]
    allowed_generic={id(function.__code__) for function in generic_functions}
    for name,parameters in (('Fault',('self','code','reason')),
                             ('SemanticFault',('self','code','field','stage'))):
        constructor=getattr(g,name).__init__
        assert constructor.__module__==g.__name__ and constructor.__globals__ is vars(g)
        assert Path(constructor.__code__.co_filename).resolve()==gp
        assert constructor.__qualname__==name+'.__init__'
        assert tuple(inspect.signature(constructor).parameters)==parameters
        allowed_generic.add(id(constructor.__code__))
    tree=ast.parse(cp.read_text());nodes={n.name:n for n in tree.body if isinstance(n,ast.FunctionDef)}
    expected=request['checks']
    assert [name for name in nodes if name.startswith('check_')]==expected+['check_record_mutations','check_v3_mutations']
    direct=[statement.value for statement in nodes['self_check'].body
            if isinstance(statement,ast.Expr) and isinstance(statement.value,ast.Call)]
    assert [ast.unparse(call.func) for call in direct]==[expected[0],'authority.check_primitives',*expected[1:]]
    assert [len(call.args) for call in direct]==[0,0,0,0,0,1,0,0,0]
    assert all(not call.keywords for call in direct)
    assert ast.unparse(direct[5].args[0])=='_fixture()'
    for name in ['self_check',*expected]:watched[id(functions[name].__code__)]=name
    watched[id(primitive_check.__code__)]='check_primitives'
    assert len(watched)==10
    # Import/module initialization and every ordinary query must call ZERO checks.
    assert not seen_checks
    assert id(primitive_check.__code__) not in generic_codes
    state,record=request['state'],request['record']
    for mode,payload,status,label in (
        ('--verify',dict(state=state,record=record),0,'verified'),
        ('--gradient',dict(state=state,record=record,packet=request['packet']),0,'verified-gradient'),
        ('--verify',dict(state={},record=dict(status='unavailable',code='INVALID_INPUT',
            reason='state must have exactly policyA, policyB, referenceA, referenceB, preferred, beta as own fields.')),0,'verified-expected-fault'),
        ('--verify',dict(state=state,record={}),1,'verification-failed')):
        for stdin in (False,True):
            actual_status,report=invoke(mode,payload,stdin)
            assert actual_status==status and report['status']==label
    assert not seen_checks and not check_calls
    # Real __main__ dispatch, with the same cached authority/generic objects.
    old_argv,old_stdin=sys.argv,sys.stdin;out,err=io.StringIO(),io.StringIO()
    try:
        sys.argv=[str(cp),'--verify','-'];sys.stdin=io.StringIO(json.dumps(dict(state=state,record=record)))
        with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):
            try:runpy.run_path(str(cp),run_name='__main__')
            except SystemExit as error:assert error.code==0
            else:raise AssertionError('Direct CLI failed to exit.')
    finally:sys.argv,sys.stdin=old_argv,old_stdin
    assert not err.getvalue() and json.loads(out.getvalue())['status']=='verified'
    assert main_modules==[d.__name__]*8+['__main__']
    assert sys.modules['oracle.p14.preference_authority'] is a and a._generic is g
    assert not seen_checks and not check_calls
    # No stubs: actual explicit dispatcher executes each original code object once.
    out=io.StringIO()
    with contextlib.redirect_stdout(out):assert d.main(['--self-check'])==0
    assert json.loads(out.getvalue())==dict(status='self-check-complete',chapter='IV-57',
        scope='independent-mechanisms-schema-and-transport; actual-mutation-hooks-separate')
    assert check_calls==['self_check',expected[0],'check_primitives',*expected[1:]]
    assert project_files=={cp,ap,gp}, sorted(str(path) for path in project_files)
    assert all(code_id in allowed_generic or code.co_name in ('<module>','Fault','SemanticFault','SignedGraph')
               for code_id,code in generic_codes.items()), 'A task54 function executed.'
    for path,allowed in ((cp,{'copy','contextlib','io','importlib','json','pathlib','struct','sys','unittest'}),
                         (ap,{'fractions','importlib','math','pathlib','sys','_pydecimal'}),
                         (gp,{'fractions','math','struct'})):
        for node in ast.walk(ast.parse(path.read_text())):
            if isinstance(node,ast.Import):assert all(item.name.split('.')[0] in allowed for item in node.names)
            elif isinstance(node,ast.ImportFrom):assert node.level==0 and node.module.split('.')[0] in allowed
    added=set(sys.modules)-previous_modules
    assert not any(name=='numpy' or name.startswith(('numpy.','code.python.','src.')) for name in added)
finally:sys.setprofile(previous)
print(json.dumps(dict(projectFiles=sorted(str(path.relative_to(root)) for path in project_files),graph=check_calls)))
`;

describe('IV57 independent three-module closure — SOURCE ONLY, UNRUN', () => {
  it('binds hostile-cwd module/spec/code/arity identities, ordinary isolation and the actual ten calls', async () => {
    const state = { ...DEFAULT_IV57 }, record = defined(deriveIV57(state));
    const packet = actualIV57GradientPacket(record);
    const folder = mkdtempSync(resolve(tmpdir(), 'book-iv57-independent-'));
    try {
      for (const name of ['iv57_decimal.py', 'preference_authority.py', 'generalization_authority.py']) {
        writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd shadow imported")\n');
      }
      mkdirSync(resolve(folder, 'oracle/p14'), { recursive: true });
      mkdirSync(resolve(folder, 'oracle/p13'), { recursive: true });
      for (const name of ['oracle/__init__.py', 'oracle/p14/__init__.py', 'oracle/p13/__init__.py',
        'oracle/p14/preference_authority.py', 'oracle/p13/generalization_authority.py']) {
        writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd package imported")\n');
      }
      const manifest = JSON.parse(await pythonAsync(['-c', independentClosure, ROOT], transport({ checks: ownChecks, state, record, packet }), folder));
      expect(manifest.projectFiles).toEqual(['oracle/p13/generalization_authority.py', 'oracle/p14/iv57_decimal.py', 'oracle/p14/preference_authority.py']);
      expect(manifest.graph).toEqual(expectedGraph);
      const direct = JSON.parse(await pythonAsync([authorityPath, '--verify', '-'], transport({ state, record }), folder));
      expect(direct.status).toBe('verified');
    } finally { rmSync(folder, { recursive: true, force: true }); }
  },60_000);
});

const suppliedHooks = String.raw`
import importlib.util,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();request=json.loads(sys.stdin.read())
path=root/'oracle/p14/iv57_decimal.py'
spec=importlib.util.spec_from_file_location('oracle.p14.iv57_decimal',path)
d=importlib.util.module_from_spec(spec);sys.modules[spec.name]=d;spec.loader.exec_module(d)
a=d.authority
state,record=request['state'],request['record'];packets=request['packets']
watched={id(function.__code__):name for name,function in (
    ('record_hook',d.check_record_mutations),('v3_hook',d.check_v3_mutations),
    ('verify_record',a.verify_record),('verify_gradient',a.verify_gradient),
    ('replay',a.replay),('projection',a._root_projection),('attacks',d._check_tree))}
events=[];first_verify=None
supplied_record=record;supplied_packet=None
def profile(frame,event,arg):
    global first_verify
    if event!='call':return
    assert frame.f_code is not d._internal_reference_case.__code__, 'Generated baseline entered actual hook.'
    name=watched.get(id(frame.f_code))
    if name is None:return
    events.append(name)
    if first_verify is None and name in ('verify_record','verify_gradient'):
        first_verify=name
        assert frame.f_locals['state'] is state
        assert frame.f_locals['record'] is supplied_record
        if name=='verify_gradient':assert frame.f_locals['packet'] is supplied_packet
previous=sys.getprofile();sys.setprofile(profile)
try:
    # Invalid supplied baselines must fail BEFORE any replay/projection/attack.
    for hook in ('record','v3'):
        supplied_record={};supplied_packet=packets[0] if packets else None
        events.clear();first_verify=None
        try:
            if hook=='record':d.check_record_mutations(state,supplied_record)
            else:d.check_v3_mutations(state,supplied_record,supplied_packet)
        except a.Fault as error:
            assert error.code=='INVALID_WITNESS' and str(error)=='record: ordered fields differ.'
        else:raise AssertionError('Invalid supplied baseline accepted.')
        assert events==(['record_hook','verify_record'] if hook=='record' else ['v3_hook','verify_gradient'])
    supplied_record=record;before=json.dumps(request,allow_nan=False)
    events.clear();first_verify=None
    record_report=d.check_record_mutations(state,record)
    assert events[:2]==['record_hook','verify_record'] and 'attacks' in events
    assert record_report==dict(status='record-mutations-checked',chapter='IV-57',scope='supplied-actual-record',
        isolatedFailures='rejected',coherentAdmittedAlternative='verified',universalMutationKill=False)
    reports=[]
    for packet in packets:
        supplied_packet=packet;events.clear();first_verify=None
        report=d.check_v3_mutations(state,record,packet)
        assert events[:2]==['v3_hook','verify_gradient']
        assert 'record_hook' in events and 'attacks' in events
        assert report==dict(status='v3-mutations-checked',chapter='IV-57',
            scope='supplied-actual-packet; complete-central-and-endpoint-records',
            centralPrecedence='exact-distinct-diagnostics',unpairedAdmittedAlternative='rejected')
        reports.append(report)
    assert json.dumps(request,allow_nan=False)==before, 'Hook mutated supplied actual capture.'
finally:sys.setprofile(previous)
print(json.dumps(dict(record=record_report,v3=reports)))
`;

function actualTS() {
  const state = { ...DEFAULT_IV57 }, record = defined(deriveIV57(state));
  // Finish BOTH complete actual endpoint packets BEFORE any authority call.
  const packets = [0, 1].map(coordinate => actualIV57GradientPacket(record, coordinate));
  return { state, record, packets };
}
const recordHookReport = {
  status: 'record-mutations-checked', chapter: 'IV-57', scope: 'supplied-actual-record',
  isolatedFailures: 'rejected', coherentAdmittedAlternative: 'verified', universalMutationKill: false,
};
const v3HookReport = {
  status: 'v3-mutations-checked', chapter: 'IV-57', scope: 'supplied-actual-packet; complete-central-and-endpoint-records',
  centralPrecedence: 'exact-distinct-diagnostics', unpairedAdmittedAlternative: 'rejected',
};

describe('IV57 supplied actual mutation hooks — SOURCE ONLY, UNRUN', () => {
  it('passes the actual TS whole root and BOTH actual TS policy packets to D2 hooks, baseline FIRST', async () => {
    const captured = actualTS();
    const reports = JSON.parse(await pythonAsync(['-c', suppliedHooks, ROOT], transport(captured)));
    expect(Object.keys(reports)).toEqual(['record', 'v3']);
    expect(Object.keys(reports.record)).toEqual(Object.keys(recordHookReport));
    expect(reports.record).toEqual(recordHookReport);
    expect(reports.v3).toHaveLength(2);
    for (const report of reports.v3) {
      expect(Object.keys(report)).toEqual(Object.keys(v3HookReport));
      expect(report).toEqual(v3HookReport);
    }
  },120_000);
  it('separately supplies an actual canonical whole record from CLI stdin to the full-record hook', async () => {
    const state = { ...DEFAULT_IV57 };
    // Actual published stdin token is '-', not a nonexistent --stdin flag.
    const record = JSON.parse(await pythonAsync([canonicalPath, '-'], transport(state)));
    expect(record.status).toBe('defined');
    const reports = JSON.parse(await pythonAsync(['-c', suppliedHooks, ROOT], transport({ state, record, packets: [] })));
    expect(Object.keys(reports)).toEqual(['record', 'v3']);
    expect(Object.keys(reports.record)).toEqual(Object.keys(recordHookReport));
    expect(reports).toEqual({ record: recordHookReport, v3: [] });
  },30_000);
  it('binds both TS coordinate reports, strict scope and exact bad-central/null diagnostics', () => {
    const captured = actualTS();
    for (const packet of captured.packets) {
      const payload = { state: captured.state, record: captured.record, packet };
      const report = JSON.parse(python([authorityPath, '--gradient', '-'], transport(payload)));
      const expected = {
        status: 'verified-gradient', chapter: 'IV-57', scope: 'complete-central-and-endpoint-records',
        coordinate: packet.coordinate, truncation: 0, rounding: 0, residual: 0,
        arithmetic: 'admitted-native-words-with-exact-RN-replay', elementaryWordStepCap: 4, referenceDecimalPrecision: 120,
      };
      expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
      function rejected(candidate: unknown, record = captured.record) {
        const result = launch([authorityPath, '--gradient', '-'], transport({ state: captured.state, record, packet: candidate }));
        expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
        const failure = JSON.parse(result.stdout);
        expect(Object.keys(failure)).toEqual(['status', 'chapter', 'code', 'reason']);
        expect(failure.status).toBe('verification-failed'); expect(failure.chapter).toBe('IV-57');
        expect(failure.code).toBe('INVALID_WITNESS');
        return failure;
      }
      for (const [edit, reason] of [
        [(p: typeof packet) => { p.coordinate = 2; }, 'Only policy coordinate0/1 is in V3 scope.'],
        [(p: typeof packet) => { p.h *= 2; }, 'V3 h: binary64 word differs.'],
        [(p: typeof packet) => { p.state.beta = -0; }, 'packet.state.beta: binary64 word differs.'],
      ] as const) {
        const bad = clone(packet); edit(bad);
        expect(transport(bad)).not.toBe(transport(packet));
        expect(rejected(bad).reason).toBe(reason);
      }
      const broken = clone(captured.record); broken.steps[0].label += ' changed';
      const withPacket = rejected(packet, broken), withNull = rejected(null, broken);
      expect(withNull).toEqual(withPacket);
      expect(withNull.reason).toBe('record.steps[0].label: literal differs.');
      expect(rejected(null).reason).toBe('V3 ordered packet fields differ.');
    }
  });
});
