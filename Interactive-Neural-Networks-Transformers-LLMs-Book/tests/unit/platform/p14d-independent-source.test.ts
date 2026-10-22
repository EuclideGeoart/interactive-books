// SOURCE ONLY — every import, subprocess, AST read, profile, check and assertion is UNRUN.
import { beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { DEFAULT_IV58, deriveIV58 } from '../../../src/parts/p14/model/iv58';
import { actualIV58GradientPacket } from '../p14/iv58-gradient';
import { ROOT, defined, launch, python } from '../p13/a_support';
import { transport } from '../p13/float_support';

const authorityPath = resolve(ROOT, 'oracle/p14/iv58_exact.py');
const canonicalPath = resolve(ROOT, 'code/python/p14/iv58.py');
const expectedGraph = [
  'check_first', 'check_primitives', 'check_raw_guards', 'check_hand_anchors',
  'check_rounded_cases', 'check_prior_default', 'check_fault_anchors',
  'check_cli', 'check_source_contract', 'check_cli_contract',
];
function actualTS() {
  const state = { ...DEFAULT_IV58 }, record = defined(deriveIV58(state));
  const packet = actualIV58GradientPacket(record);
  return { state, record, packet };
}
let captured: ReturnType<typeof actualTS>;
let canonicalRecord: unknown;
beforeAll(() => {
  // Capture the actual whole TS root AND actual complete TS endpoints ONCE before any authority import/verdict.
  captured = actualTS();
  // Canonical capture is a SEPARATE process; TS endpoints are never called canonical evidence.
  canonicalRecord = JSON.parse(python([canonicalPath, '-'], transport(captured.state)));
});

const prelude = String.raw`
import ast,contextlib,copy,importlib.util,inspect,io,json,runpy,sys,types
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();request=json.loads(sys.stdin.read())
cp=root/'oracle/p14/iv58_exact.py';ap=cp.with_name('rubric_authority.py')
gp=root/'oracle/p13/generalization_authority.py'
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    module=importlib.util.module_from_spec(spec);sys.modules[name]=module
    spec.loader.exec_module(module);return module
def codes(code):
    found={id(code)}
    for constant in code.co_consts:
        if isinstance(constant,types.CodeType):found.update(codes(constant))
    return found
def check_nodes(d):
    a=d.authority;g=a._generic
    nodes={name:getattr(a,name) for name in (
        'check_hand_anchors','check_rounded_cases','check_raw_guards','check_prior_default',
        'check_fault_anchors','check_first','check_record_mutations','check_v3_mutations')}
    nodes.update({name:getattr(d,name) for name in ('check_cli','check_source_contract','check_cli_contract')})
    nodes['check_primitives']=g.check_primitives
    assert len({id(fn.__code__) for fn in nodes.values()})==12
    assert {name for name,value in vars(a).items() if name.startswith('check_') and inspect.isfunction(value)}==set(nodes)-{
        'check_cli','check_source_contract','check_cli_contract','check_primitives'}
    assert {name for name,value in vars(d).items() if name.startswith('check_') and inspect.isfunction(value)}=={
        'check_cli','check_source_contract','check_cli_contract','check_record_mutations','check_v3_mutations'}
    only=set()
    for fn in [*nodes.values(),*(getattr(a,name) for name in ('_exact','_hand_state','_rejected','_edit_copy','_reject_edit'))]:
        only.update(codes(fn.__code__))
    assert id(a._prove_default_weight.__code__) not in only
    return nodes,only
def invoke(d,args,stdin=''):
    out,err=io.StringIO(),io.StringIO()
    with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err),patch.object(sys,'stdin',io.StringIO(stdin)):
        status=d.main(args)
    return status,out.getvalue(),err.getvalue()
def query(d,mode,payload,stdin=False):
    source=json.dumps(payload,allow_nan=False)
    status,out,err=invoke(d,[mode,'-' if stdin else source],source)
    assert not err
    return status,json.loads(out)
def identity(module,path,name,parameters,owner=None):
    function=getattr(owner if owner is not None else module,name)
    assert inspect.isfunction(function)
    assert function.__module__==module.__name__ and function.__globals__ is vars(module)
    qualified=name if owner is None else owner.__name__+'.'+name
    assert function.__name__==function.__code__.co_name==name and function.__qualname__==qualified
    assert Path(function.__code__.co_filename).resolve()==path
    assert tuple(inspect.signature(function).parameters)==parameters
    assert function.__code__.co_argcount==len(parameters)
    return function
`;

const independentClosure = prelude + String.raw`
assert __debug__, 'Harness requires assertions.'
project_files=set();generic_calls={};import_calls={};calls=[];edges=[];watched={};only=set();phase='import'
prior_modules=set(sys.modules)
def profile(frame,event,arg):
    if event!='call':return
    code=frame.f_code;code_id=id(code);filename=code.co_filename
    if filename.startswith(str(root)+'/'):
        project_files.add(Path(filename).resolve())
        if phase=='import':import_calls[code_id]=code
    if filename==str(gp):generic_calls[code_id]=code
    if phase=='ordinary':
        if filename==str(cp) and code.co_name=='main':
            # A direct run_path creates fresh CLI functions: bind their actual code objects too.
            for name,function in frame.f_globals.items():
                if name.startswith('check_') and inspect.isfunction(function):only.update(codes(function.__code__))
        assert code_id not in only, 'Ordinary operation entered explicit check code.'
    if code_id in watched:
        calls.append(watched[code_id]);edges.append((code,frame.f_back.f_code))
previous=sys.getprofile();sys.setprofile(profile)
try:
    d=load('_iv58_i_cli',cp);a=d.authority;g=a._generic
    for module,path,name in ((d,cp,'_iv58_i_cli'),(a,ap,'_book_iv_p14_rubric_authority'),
                             (g,gp,'_book_iv_p13_generalization_authority')):
        assert sys.modules[name] is module and module.__name__==module.__spec__.name==name
        assert Path(module.__file__).resolve()==Path(module.__spec__.origin).resolve()==path
    second=load('_iv58_i_second_cli',cp)
    assert second is not d and second.authority is a and second.authority._generic is g
    assert d.check_record_mutations is second.check_record_mutations is a.check_record_mutations
    assert d.check_v3_mutations is second.check_v3_mutations is a.check_v3_mutations
    for name in ('Fault','SemanticFault','require','binary64','word','fraction','rn','primitive','bit_exact'):
        assert getattr(a,name) is getattr(g,name)
    authority_parameters={
        'raw_state':('value',),'mechanisms':('value',),
        '_frame':('identifier','label','equation','explanation','inputs','outputs'),
        '_helper_binding':('evidence','prefix'),'_texts':('evidence',),'_root_binding':('evidence',),
        '_fault_record':('error',),'verify_record':('state','record'),'_ordered':('value','keys','path'),
        '_prove_default_weight':('center','plus','minus','differences','denominator','central'),
        'verify_gradient':('state','record','packet'),'_exact':('actual','expected'),
        '_hand_state':('replacement',),'check_hand_anchors':('fixture',),'check_rounded_cases':('fixture',),
        'check_raw_guards':(),'check_prior_default':('fixture',),'check_fault_anchors':('fixture',),
        'check_first':('fixture',),'_rejected':('call',),'_edit_copy':('baseline','path','value'),
        '_reject_edit':('query','baseline','path','value'),
        'check_record_mutations':('state','record'),'check_v3_mutations':('state','record','packet'),
    }
    for name,parameters in authority_parameters.items():identity(a,ap,name,parameters)
    assert a.Graph.__module__==a.__name__ and a.Graph.__qualname__=='Graph'
    for name,parameters in (
        ('__init__',('self',)),('save',('self','identifier','kind','inputs','output')),
        ('op',('self','identifier','kind','left','right')),('absolute',('self','identifier','value')),
        ('rank',('self','identifier','left','right')),('passes',('self','identifier','score','threshold')),
        ('category',('self','first','second'))):identity(a,ap,name,parameters,a.Graph)
    for name,parameters in (
        ('_pairs',('items',)),('_constant',('token',)),('_integer',('token',)),('load_json',('source',)),
        ('_payload',('value','keys')),('check_cli',()),('check_source_contract',()),('check_cli_contract',()),
        ('main',('argv',))):identity(d,cp,name,parameters)
    assert d.main.__defaults__==(None,)
    generic_parameters={
        'require':('condition','reason','code'),'finite':('value','field'),
        'binary64':('value','field'),'word':('value',),'fraction':('value',),
        'power_two':('exponent',),'nearest_even':('numerator','denominator'),
        'rn':('value','negative_zero'),'negative':('value',),
        'primitive':('kind','left','right'),'bit_exact':('actual','expected','path'),'check_primitives':(),
    }
    allowed_generic=set()
    for name,parameters in generic_parameters.items():
        allowed_generic.update(codes(identity(g,gp,name,parameters).__code__))
    for name,parameters in (('Fault',('self','code','reason')),('SemanticFault',('self','code','field','stage'))):
        cls=getattr(g,name)
        assert cls.__module__==g.__name__ and cls.__qualname__==name
        allowed_generic.update(codes(identity(g,gp,'__init__',parameters,cls).__code__))
    # Generic module/class bodies define the unused legacy class; no task method may execute.
    allowed_generic.update(code_id for code_id,code in import_calls.items() if code.co_filename==str(gp) and
        code.co_name in ('<module>','Fault','SemanticFault','SignedGraph') and code.co_argcount==0)
    nodes,only=check_nodes(d)
    _,second_only=check_nodes(second);only.update(second_only)
    assert not (set(import_calls) & only), 'Import invoked an actual check code object.'
    watched={id(fn.__code__):name for name,fn in nodes.items()}
    assert len(watched)==12
    phase='ordinary'
    state,record,packet=request['state'],request['record'],request['packet']
    evidence=a.mechanisms(a.raw_state(state));a._helper_binding(evidence,'ordinary')
    for mode,payload,label in (
        ('--verify',dict(state=state,record=record),'verified'),
        ('--gradient',dict(state=state,record=record,packet=packet),'verified-gradient')):
        for stdin in (False,True):
            status,report=query(d,mode,payload,stdin)
            assert status==0 and report['status']==label
    fixture=d.load_json((root/'fixtures/p14/iv58.json').read_text())
    for case in fixture['faultCases']:
        bad_state=case['state'] if 'state' in case else dict(state,**case['replace'])
        for stdin in (False,True):
            status,report=query(d,'--verify',dict(state=bad_state,record=case['record']),stdin)
            assert status==0 and report==dict(status='verified-expected-fault',chapter='IV-58',
                scope='complete-unavailable-record',code=case['record']['code'])
            status,report=query(d,'--gradient',dict(state=bad_state,record=case['record'],packet=None),stdin)
            assert status==1 and report['reason']=='A complete defined central record is required.'
    status,report=query(d,'--verify',dict(state=state,record={}))
    assert status==1 and report['reason']=='record: ordered fields differ.'
    assert not calls
    # Actual __main__ source dispatch reuses the same cached authority and generic modules.
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'argv',[str(cp),'--verify','-']),patch.object(sys,'stdin',io.StringIO(json.dumps(dict(state=state,record=record)))),contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):
        try:runpy.run_path(str(cp),run_name='__main__')
        except SystemExit as error:assert error.code==0
        else:raise AssertionError('Direct CLI failed to exit.')
    assert not err.getvalue() and json.loads(out.getvalue())['status']=='verified'
    assert sys.modules[a.__name__] is a and sys.modules[g.__name__] is g and not calls
    # Bind dispatch SOURCE and actual original-code caller edges; no patched checks on this success path.
    cli_tree=ast.parse(cp.read_text());main=next(n for n in cli_tree.body if isinstance(n,ast.FunctionDef) and n.name=='main')
    dispatch=next(n for n in main.body if isinstance(n,ast.If) and ast.unparse(n.test)=="args == ['--self-check']")
    direct=[n.value for n in dispatch.body if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call)]
    assert [ast.unparse(n.func) for n in direct]==['authority.check_first','check_cli','check_source_contract','check_cli_contract','print']
    first_tree=ast.parse(ap.read_text());first=next(n for n in first_tree.body if isinstance(n,ast.FunctionDef) and n.name=='check_first')
    direct=[n.value for n in first.body if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call)]
    assert [ast.unparse(n.func) for n in direct]==['_generic.check_primitives','check_raw_guards','check_hand_anchors','check_rounded_cases','check_prior_default','check_fault_anchors']
    assert [len(n.args) for n in direct]==[0,0,1,1,1,1] and all(not n.keywords for n in direct)
    originals={name:fn.__code__ for name,fn in nodes.items()}
    phase='explicit';status,out,err=invoke(d,['--self-check'])
    assert status==0 and not err and json.loads(out)==dict(status='checked-independent-mechanisms',chapter='IV-58')
    expected=request['graph']
    assert calls==expected and len(calls)==10
    for code,caller in edges:
        name=watched[id(code)]
        assert caller is (a.check_first.__code__ if name in expected[1:7] else d.main.__code__)
    assert all(fn.__code__ is originals[name] for name,fn in nodes.items())
    assert project_files=={cp,ap,gp}, sorted(map(str,project_files))
    assert set(generic_calls)<=allowed_generic, 'A legacy IV54 task adapter/check executed.'
    for module in list(sys.modules.values()):
        filename=getattr(module,'__file__',None)
        if filename and str(Path(filename).resolve()).startswith(str(root)+'/'):
            assert Path(filename).resolve() in project_files
    # Inspect imports as text/AST only when the deferred test runs; no TS parser dependency.
    for path,allowed in ((cp,{'importlib','json','pathlib','sys','contextlib','io','unittest'}),
                         (ap,{'fractions','copy','importlib','math','pathlib','sys'}),
                         (gp,{'fractions','math','struct'})):
        for node in ast.walk(ast.parse(path.read_text())):
            if isinstance(node,ast.Import):assert all(item.name.split('.')[0] in allowed for item in node.names)
            elif isinstance(node,ast.ImportFrom):assert node.level==0 and node.module.split('.')[0] in allowed
    added=set(sys.modules)-prior_modules
    assert not any(name=='numpy' or name.startswith(('numpy.','code.python.','src.')) for name in added)
finally:sys.setprofile(previous)
print(json.dumps(dict(projectFiles=sorted(str(path.relative_to(root)) for path in project_files),graph=calls,checkIdentities=len(nodes))))
`;

const suppliedHooks = prelude + String.raw`
assert __debug__, 'Harness requires assertions.'
# The supplied capture was completed in TS or a separate canonical process before this import.
d=load('_iv58_i_hooks',cp);a=d.authority
assert d.check_record_mutations is a.check_record_mutations and d.check_v3_mutations is a.check_v3_mutations
state,record=request['state'],request['record'];packet=request.get('packet')
watched={id(fn.__code__):name for name,fn in (
    ('record_hook',d.check_record_mutations),('v3_hook',d.check_v3_mutations),
    ('verify_record',a.verify_record),('verify_gradient',a.verify_gradient),
    ('attack',a._rejected),('attack',a._edit_copy),('attack',a._reject_edit))}
other_checks=set().union(*(codes(fn.__code__) for fn in (
    a.check_first,a.check_raw_guards,a.check_hand_anchors,a.check_rounded_cases,a.check_prior_default,
    a.check_fault_anchors,a._generic.check_primitives,d.check_cli,d.check_source_contract,d.check_cli_contract)))
events=[];first=None;supplied_record=record;supplied_packet=packet
before=json.dumps(request,allow_nan=False)
def profile(frame,event,arg):
    global first
    if event!='call':return
    assert id(frame.f_code) not in other_checks, 'Hook entered unrelated mechanism/parser self-check.'
    name=watched.get(id(frame.f_code))
    if name is None:return
    events.append(name)
    if first is None and name in ('verify_record','verify_gradient'):
        first=name
        assert frame.f_locals['state'] is state and frame.f_locals['record'] is supplied_record
        if name=='verify_gradient':assert frame.f_locals['packet'] is supplied_packet
previous=sys.getprofile();sys.setprofile(profile)
try:
    for kind in ('record','v3'):
        if kind=='v3' and packet is None:continue
        for candidate,reason in (
            ({},'record: ordered fields differ.'),
            (a._edit_copy(record,('steps',0,'label'),record['steps'][0]['label']+' changed'),
             'record.steps[0].label: literal differs.')):
            supplied_record=candidate;supplied_packet=None;events.clear();first=None
            try:
                if kind=='record':d.check_record_mutations(state,candidate)
                else:d.check_v3_mutations(state,candidate,None)
            except a.Fault as error:
                assert error.code=='INVALID_WITNESS' and str(error)==reason
            else:raise AssertionError('Incomplete/corrupt supplied baseline accepted.')
            assert events[:2]==(['record_hook','verify_record'] if kind=='record' else ['v3_hook','verify_gradient'])
            if kind=='v3':assert events[2]=='verify_record'
            assert 'attack' not in events, 'Mutation ran before supplied baseline passed.'
    supplied_record=record;supplied_packet=packet;events.clear();first=None
    assert d.check_record_mutations(state,record) is None
    assert events[:2]==['record_hook','verify_record'] and 'attack' in events
    if packet is not None:
        # Valid central plus null packet has a distinct exact diagnostic, before mutation.
        supplied_packet=None;events.clear();first=None
        try:d.check_v3_mutations(state,record,None)
        except a.Fault as error:
            assert error.code=='INVALID_WITNESS' and str(error)=='packet: ordered fields differ.'
        else:raise AssertionError('Null packet accepted.')
        assert events[:3]==['v3_hook','verify_gradient','verify_record'] and 'attack' not in events
        supplied_packet=packet;events.clear();first=None
        assert d.check_v3_mutations(state,record,packet) is None
        assert events[:3]==['v3_hook','verify_gradient','verify_record']
        assert 'record_hook' in events and 'attack' in events
    # Isolated VALUE zero signs may pass; a raw-copy WORD zero sign must fail.
    value_copy=copy.deepcopy(record)
    assert value_copy['steps'][-1]['outputs']['modelRuns']==0
    value_copy['steps'][-1]['outputs']['modelRuns']=-0.0
    assert a.verify_record(state,value_copy)['status']=='verified'
    word_copy=copy.deepcopy(record)
    assert a.word(word_copy['steps'][0]['inputs']['scoreA01'])=='0000000000000000'
    word_copy['steps'][0]['inputs']['scoreA01']=-0.0
    try:a.verify_record(state,word_copy)
    except a.Fault as error:
        assert str(error)=='record.steps[0].inputs.scoreA01: binary64 word differs.'
    else:raise AssertionError('Raw score WORD sign mutation accepted.')
    assert json.dumps(request,allow_nan=False)==before, 'Hook mutated the supplied actual capture.'
finally:sys.setprofile(previous)
# These are harness observations; the hooks themselves return None, not acceptance reports.
print(json.dumps(dict(recordHook='completed',v3Hook='completed' if packet is not None else 'not-requested')))
`;

const cliBoundaries = prelude + String.raw`
assert __debug__, 'Harness requires assertions.'
d=load('_iv58_i_boundaries',cp);a=d.authority
nodes,only=check_nodes(d);seen=[]
def profile(frame,event,arg):
    if event=='call' and id(frame.f_code) in only:seen.append(frame.f_code)
previous=sys.getprofile();sys.setprofile(profile)
try:
    state,record,packet=request['state'],request['record'],request['packet']
    for argv in ([],['--verify'],['--gradient'],['--unknown','{}'],['{}'],['--self-check','{}'],['--verify','{}','extra']):
        status,out,err=invoke(d,argv)
        assert status==2 and not out and err.startswith('usage: iv58_exact.py ')
    with patch.object(sys,'argv',[str(cp)]):
        status,out,err=invoke(d,None)
        assert status==2 and not out and err
    with patch.object(sys,'argv',[str(cp),'--verify',json.dumps(dict(state=state,record=record))]):
        status,out,err=invoke(d,None)
        assert status==0 and not err and json.loads(out)['status']=='verified'
    for mode,keys in (('--verify',('state','record')),('--gradient',('state','record','packet'))):
        for source in ('{','{"x":0,"x":1}','{"x":NaN}','[Infinity]','-Infinity','9'*5000):
            for stdin in (False,True):
                status,out,err=invoke(d,[mode,'-' if stdin else source],source)
                failure=json.loads(out)
                assert status==1 and not err and list(failure)==['status','chapter','code','reason']
                assert failure['status']=='verification-failed' and failure['chapter']=='IV-58' and failure['code']=='INVALID_JSON'
        for payload in (None,[],{},dict(state=state,record=record,extra=0),
                        dict(state=state,record=record) if mode=='--gradient' else dict(state=state,record=record,packet=packet)):
            status,failure=query(d,mode,payload)
            assert status==1 and failure==dict(status='verification-failed',chapter='IV-58',
                code='INVALID_QUERY',reason='Query requires exactly '+', '.join(keys)+'.')
    parsed=d.load_json('{"scoreA00":-0,"w":-0.0,"tau":0}')
    assert a.word(parsed['scoreA00'])==a.word(parsed['w'])=='8000000000000000'
    assert a.word(parsed['tau'])=='0000000000000000'
    large=d.load_json('9'*1000)
    assert type(large) is int
    try:a.raw_state(dict(state,scoreA00=large))
    except a.SemanticFault as error:assert (error.code,error.field,error.stage)==('INVALID_INPUT','scoreA00','integer-domain')
    else:raise AssertionError('Huge integer converted before domain rejection.')
    # Integer-token ValueError is narrowly known; all other parser/programmer errors preserve identity.
    try:d._integer('9'*5000)
    except a.Fault as error:
        assert error.code=='INVALID_JSON' and str(error)=='JSON integer token exceeds the parser limit.'
    else:raise AssertionError('Local integer parser limit not enforced.')
    for sentinel in (ValueError('foreign parser'),MemoryError('parser resource'),RuntimeError('parser identity')):
        with patch.object(d.json,'loads',side_effect=sentinel):
            try:d.main(['--verify','{}'])
            except BaseException as error:assert error is sentinel
            else:raise AssertionError('Unknown parser failure swallowed.')
    for mode,payload in (('--verify',dict(state=state,record=record)),
                         ('--gradient',dict(state=state,record=record,packet=packet))):
        for sentinel in (ValueError('foreign semantic'),OSError('resource'),MemoryError('allocation'),RuntimeError('identity')):
            # Preserve the real main -> verifier -> mechanisms graph; fail at raw admission.
            with patch.object(a,'raw_state',side_effect=sentinel):
                try:d.main([mode,json.dumps(payload)])
                except BaseException as error:assert error is sentinel
                else:raise AssertionError('Unknown semantic failure swallowed.')
        known=a.Fault('EXPLICIT_KNOWN','known admission failure')
        with patch.object(a,'raw_state',side_effect=known):
            status,failure=query(d,mode,payload)
            assert status==1 and failure==dict(status='verification-failed',chapter='IV-58',code='EXPLICIT_KNOWN',reason=str(known))
    # Exponent overflow remains a semantic finite-number fault, distinct from non-JSON constants.
    source=json.dumps(dict(state=dict(state,tau=0),record=dict(status='unavailable',code='NONFINITE',reason='tau must be an actual finite number.')))
    source=source.replace('"tau": 0','"tau": 1e999')
    status,out,err=invoke(d,['--verify',source])
    assert status==0 and not err and json.loads(out)['status']=='verified-expected-fault'
    # Real file-relative loaders reject foreign cache identities without removing the incumbent.
    for victim,path,source,reason in (
        (a.__name__,ap,cp,'IV58 authority module identity collision.'),
        (a._generic.__name__,gp,ap,'Generic authority module identity collision.')):
        foreign=types.SimpleNamespace(__file__=str(path.with_name('foreign.py')))
        with patch.dict(sys.modules,{victim:foreign}):
            try:load('_iv58_i_collision',source)
            except RuntimeError as error:assert str(error)==reason
            else:raise AssertionError('Foreign cached identity admitted.')
            assert sys.modules[victim] is foreign
    # New-load failure removes only that loader's new registry entry and preserves exception identity.
    loader_type=type(d.__spec__.loader);original_exec=loader_type.exec_module
    for victim,source in ((a.__name__,cp),(a._generic.__name__,ap)):
        sentinel=OSError('new module load resource failure');marker=object()
        def failing(loader,module):
            if module.__name__==victim:raise sentinel
            return original_exec(loader,module)
        with patch.dict(sys.modules):
            del sys.modules[victim];sys.modules['_iv58_i_rollback_marker']=marker
            with patch.object(loader_type,'exec_module',new=failing):
                try:load('_iv58_i_failed_load',source)
                except OSError as error:assert error is sentinel
                else:raise AssertionError('New loader error swallowed.')
            assert victim not in sys.modules and sys.modules['_iv58_i_rollback_marker'] is marker
    assert not seen, 'Ordinary CLI/parser/fault paths invoked actual explicit check code.'
finally:sys.setprofile(previous)
# Raise INSIDE the first REAL check: main/check_first retain their original code, no dispatcher stub.
main_code,first_code=d.main.__code__,a.check_first.__code__
sentinel=a.Fault('EXPLICIT_REAL_CHECK','first real check failure must escape')
entered=[]
def trace(frame,event,arg):
    if event=='call' and (frame.f_code is main_code or frame.f_code is first_code):entered.append(frame.f_code)
    if event=='line' and frame.f_code is first_code:raise sentinel
    return trace
previous_trace=sys.gettrace();sys.settrace(trace)
try:
    try:invoke(d,['--self-check'])
    except a.Fault as error:assert error is sentinel
    else:raise AssertionError('Explicit real check failure converted into query JSON.')
finally:sys.settrace(previous_trace)
assert len(entered)==2 and entered[0] is main_code and entered[1] is first_code
assert d.main.__code__ is main_code and a.check_first.__code__ is first_code
print(json.dumps(dict(normalCheckCalls=0,realFirstFailureEscaped=True)))
`;

const optimizedBoundaries = prelude + String.raw`
def ensure(condition,reason):
    if not condition:raise AssertionError(reason)
ensure(not __debug__,'This harness must run with -O.')
d=load('_iv58_i_optimized',cp);a=d.authority
state,record,packet=request['state'],request['record'],request['packet']
checks=[a.check_first,a.check_hand_anchors,a.check_rounded_cases,a.check_raw_guards,a.check_prior_default,
        a.check_fault_anchors,a.check_record_mutations,a.check_v3_mutations,a._generic.check_primitives,
        d.check_cli,d.check_source_contract,d.check_cli_contract]
only=set().union(*(codes(fn.__code__) for fn in [*checks,a._exact,a._hand_state,a._rejected,a._edit_copy,a._reject_edit]))
ordinary_checks=[];proof_calls=[];events=[];phase='ordinary'
watched={id(a.verify_record.__code__):'verify_record',id(a.verify_gradient.__code__):'verify_gradient',
         id(a.check_record_mutations.__code__):'record_hook',id(a.check_v3_mutations.__code__):'v3_hook'}
attack={id(a._rejected.__code__),id(a._edit_copy.__code__),id(a._reject_edit.__code__)}
def profile(frame,event,arg):
    if event!='call':return
    code=frame.f_code
    if phase=='ordinary' and id(code) in only:ordinary_checks.append(code)
    if code is a._prove_default_weight.__code__:proof_calls.append(code)
    if id(code) in watched:events.append(watched[id(code)])
    if phase=='refusal':ensure(id(code) not in attack,'Optimized hook ran mutation code instead of refusing.')
previous=sys.getprofile();sys.setprofile(profile)
try:
    for mode,payload,label in (
        ('--verify',dict(state=state,record=record),'verified'),
        ('--gradient',dict(state=state,record=record,packet=packet),'verified-gradient')):
        status,report=query(d,mode,payload,True)
        ensure(status==0 and report['status']==label,'Normal grading failed under -O.')
    ensure(bool(proof_calls),'Optimized ordinary gradient skipped required mathematical proof.')
    broken=copy.deepcopy(record);broken['steps'][0]['label']+=' changed'
    for mode,payload,reason in (
        ('--verify',dict(state=state,record=broken),'record.steps[0].label: literal differs.'),
        ('--gradient',dict(state=state,record=broken,packet=None),'record.steps[0].label: literal differs.'),
        ('--gradient',dict(state=state,record=record,packet=None),'packet: ordered fields differ.')):
        status,failure=query(d,mode,payload)
        ensure(status==1 and failure['code']=='INVALID_WITNESS' and failure['reason']==reason,
               'Require-based rejection was disabled by -O.')
    try:a.require(False,'optimized require remains active')
    except a.Fault as error:ensure(str(error)=='optimized require remains active','Wrong require fault.')
    else:raise AssertionError('require silently accepted false under -O.')
    ensure(not ordinary_checks,'Optimized normal query entered explicit check code.')
    status,out,err=invoke(d,[])
    ensure(status==2 and not out and bool(err),'Optimized no-argument call must remain misuse2.')
    fixture=d.load_json((root/'fixtures/p14/iv58.json').read_text())
    phase='refusal'
    # Six guarded entry points plus the real explicit CLI path; internal terminals have no blanket claim.
    for name,call in (
        ('main',lambda:invoke(d,['--self-check'])),
        ('check_first',lambda:a.check_first(fixture)),
        ('check_cli',d.check_cli),('check_source_contract',d.check_source_contract),
        ('check_cli_contract',d.check_cli_contract),
        ('record_hook',lambda:d.check_record_mutations(state,record)),
        ('v3_hook',lambda:d.check_v3_mutations(state,record,packet))):
        events.clear()
        try:call()
        except AssertionError as error:ensure(str(error)=='Assertions must be enabled.','Wrong optimized refusal at '+name)
        else:raise AssertionError('Explicit entry did not refuse disabled assertions: '+name)
        if name=='record_hook':ensure(events[:2]==['record_hook','verify_record'],'Optimized record hook lost baseline FIRST.')
        if name=='v3_hook':ensure(events[:3]==['v3_hook','verify_gradient','verify_record'],'Optimized V3 hook lost baseline FIRST.')
finally:sys.setprofile(previous)
print(json.dumps(dict(normalCheckCalls=len(ordinary_checks),guardedEntries=6,cliSelfCheckRefused=True,gradingActive=True)))
`;

describe('IV58 independent closure/check graph — SOURCE ONLY, UNRUN', () => {
  it('binds the exact three files, cached declaring identities, zero ordinary checks and real ten-call dispatch', () => {
    const folder = mkdtempSync(resolve(tmpdir(), 'book-iv58-independent-'));
    try {
      for (const name of ['iv58_exact.py', 'rubric_authority.py', 'generalization_authority.py',
        '_book_iv_p14_rubric_authority.py', '_book_iv_p13_generalization_authority.py']) {
        writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd module imported")\n');
      }
      mkdirSync(resolve(folder, 'oracle/p14'), { recursive: true });
      mkdirSync(resolve(folder, 'oracle/p13'), { recursive: true });
      for (const name of ['oracle/__init__.py', 'oracle/p14/__init__.py', 'oracle/p13/__init__.py',
        'oracle/p14/iv58_exact.py', 'oracle/p14/rubric_authority.py', 'oracle/p13/generalization_authority.py']) {
        writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd package imported")\n');
      }
      const report = JSON.parse(python(['-c', independentClosure, ROOT], transport({ ...captured, graph: expectedGraph }), folder));
      expect(report).toEqual({
        projectFiles: ['oracle/p13/generalization_authority.py', 'oracle/p14/iv58_exact.py', 'oracle/p14/rubric_authority.py'],
        graph: expectedGraph, checkIdentities: 12,
      });
      const direct = launch([authorityPath, '--verify', '-'], transport({ state: captured.state, record: captured.record }), folder);
      expect(direct.error).toBeUndefined(); expect(direct.status, direct.stderr).toBe(0); expect(direct.stderr).toBe('');
      expect(JSON.parse(direct.stdout).status).toBe('verified');
    } finally { rmSync(folder, { recursive: true, force: true }); }
  }, 120_000);

  it('uses actual strict main/parser paths and lets a failure inside the real first check escape', () => {
    const report = JSON.parse(python(['-c', cliBoundaries, ROOT], transport(captured)));
    expect(report).toEqual({ normalCheckCalls: 0, realFirstFailureEscaped: true });
    const misuse = launch([authorityPath]);
    expect(misuse.error).toBeUndefined(); expect(misuse.status).toBe(2);
    expect(misuse.stdout).toBe(''); expect(misuse.stderr).toContain('usage: iv58_exact.py ');
  });

  it('refuses only the six explicit guarded entries under -O while require-based grading stays active', () => {
    const report = JSON.parse(python(['-O', '-c', optimizedBoundaries, ROOT], transport(captured)));
    expect(report).toEqual({ normalCheckCalls: 0, guardedEntries: 6, cliSelfCheckRefused: true, gradingActive: true });
  });
});

describe('IV58 supplied actual mutation hooks — SOURCE ONLY, UNRUN', () => {
  it('supplies the once-captured complete TS central and TS V3 packet, baseline FIRST', () => {
    const before = transport(captured);
    const report = JSON.parse(python(['-c', suppliedHooks, ROOT], before));
    expect(report).toEqual({ recordHook: 'completed', v3Hook: 'completed' });
    expect(transport(captured)).toBe(before);
  }, 120_000);

  it('supplies the separately captured actual canonical whole root to its record hook', () => {
    expect(canonicalRecord).toMatchObject({ status: 'defined' });
    const report = JSON.parse(python(['-c', suppliedHooks, ROOT], transport({ state: captured.state, record: canonicalRecord })));
    expect(report).toEqual({ recordHook: 'completed', v3Hook: 'not-requested' });
  }, 120_000);
});
