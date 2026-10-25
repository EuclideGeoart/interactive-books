// SOURCE ONLY — every import, capture, AST/profile probe, subprocess and assertion UNRUN.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';

type Packet = { state: any; record: any };
const canonical = resolve(ROOT, 'code/python/p15/iv64.py');
const authority = resolve(ROOT, 'oracle/p15/iv64_exact.py');
const selectors: Record<string, string[]> = {
  DEFAULT_IV64: ['helper'], systemsState: ['helper', 'value'],
  evaluateSystems: ['helper', 'value', 'prefix'], systemsTrace: ['helper', 'calls'], createToyWork: ['helper', 'rows'],
};
function selected(state: any): string | undefined {
  const name = state?.helper;
  if (state && !Array.isArray(state) && typeof name === 'string' && Object.hasOwn(selectors, name)
    && Object.keys(state).length === selectors[name].length && selectors[name].every(key => Object.hasOwn(state, key))) return name;
}
async function admitWire(wire: string): Promise<Packet> {
  // The complete original Python spelling is verified BEFORE Node parses any numeric word.
  const run = await launch(['-B', authority, '--verify', '-'], wire);
  expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0); expect(run.stderr).toBe('');
  const report = JSON.parse(run.stdout), packet = JSON.parse(wire) as Packet;
  const helper = selected(packet.state);
  const expected = helper ? packet.record.error
    ? { status: 'verified-expected-helper-fault', chapter: 'IV-64', scope: 'complete-captured-helper-fault', code: packet.record.error.code }
    : { status: 'verified-helper', chapter: 'IV-64', scope: 'complete-ordered-public-helper', helper }
    : packet.record.status === 'unavailable'
      ? { status: 'verified-expected-fault', chapter: 'IV-64', scope: 'complete-unavailable-record', code: packet.record.code }
      : { status: 'verified', chapter: 'IV-64', scope: 'complete-ordered-public-record', frames: packet.record.steps.length,
        tensors: packet.record.tensors.length, outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length };
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
  return packet;
}
async function reject(packet: Packet): Promise<void> {
  const run = await launch(['-B', authority, '--verify', '-'], transport(packet));
  expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(1); expect(run.stderr).toBe('');
  const report = JSON.parse(run.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-64');
  expect(typeof report.code).toBe('string'); expect(report.code).not.toBe('BINDING_PENDING');
  expect(typeof report.reason).toBe('string');
}
const boot = String.raw`
import importlib.util,io,json,struct,sys
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p15/iv64.py'
executed=[];import_calls=[]
def audit(event,args):
    if event=='exec' and Path(args[0].co_filename).is_absolute():
        path=Path(args[0].co_filename).resolve()
        if path.is_relative_to(root):executed.append(path)
def importing(frame,event,arg):
    if event=='call' and Path(frame.f_code.co_filename).is_absolute() and Path(frame.f_code.co_filename).resolve().is_relative_to(root):
        import_calls.append((frame.f_code,frame.f_globals))
sys.addaudithook(audit);sys.setprofile(importing)
try:
    spec=importlib.util.spec_from_file_location('_iv64_h_canonical',cp)
    c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
finally:sys.setprofile(None)
r=c._reference;s=r._support
# These harness primitives deliberately remain active when probing production under -O.
def require(condition,message='Deferred H assertion failed.'):
    if not condition:raise AssertionError(message)
def word(value):return struct.pack('>d',value)
def same_error(marker,action):
    try:action()
    except BaseException as caught:require(caught is marker,'Exception identity changed.')
    else:raise AssertionError('Exception swallowed.')
def invoke(args,payload=''):
    from contextlib import redirect_stdout,redirect_stderr
    from unittest.mock import patch
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'argv',[str(cp)]+args),patch.object(sys,'stdin',io.StringIO(payload)),redirect_stdout(out),redirect_stderr(err):
        status=c.run()
    return status,out.getvalue(),err.getvalue()
`;
const capture = boot + String.raw`
raw=dict(c.DEFAULT_IV64)
upper=dict(B=4,L=4,T=16,D=8,M=16,Hq=4,Hkv=4,F=32,V=32,weightBits=32,kvBits=32)
packets=[]
def save(state,record):packets.append(json.dumps(dict(state=state,record=record),allow_nan=False))
def helper(state):
    name=state['helper'];trace=c.systems_trace() if name in ('evaluateSystems','systemsTrace') else None
    try:
        if name=='DEFAULT_IV64':record=c.DEFAULT_IV64
        elif name=='systemsState':record=c.systems_state(state['value'])
        elif name=='evaluateSystems':
            result=c.evaluate_systems(state['value'],trace,state['prefix'])
            record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
        elif name=='createToyWork':
            inspection=c.toy_inspection(state['rows'])
            record=dict(rows=inspection['rows'],checksum=inspection['checksum'],inspection=inspection)
        else:
            for call in state['calls']:
                trace.add(*(call[key] for key in ('id','label','equation','explanation','inputs','outputs')))
            record=dict(outputs=trace.outputs,steps=trace.steps)
    except c.NumericalFault as error:
        # Classification precedes every fault projection; foreign/subtype/code identities escape.
        if type(error) is not c.NumericalFault or type(error.code) is not str or error.code not in c._KNOWN_CODES or type(error.reason) is not str:raise
        record=dict(error=dict(code=error.code,reason=error.reason))
        if trace is not None:record['trace']=dict(outputs=trace.outputs,steps=trace.steps)
    save(state,record)
for state in (raw,dict(raw,D=-0.0),upper,dict(raw,B=2),dict(raw,Hkv=2),dict(raw,weightBits=8,kvBits=8),dict(raw,D=3),
              {},None,[],dict(raw,B=True),dict(raw,M=5),dict(raw,Hkv=3),dict(raw,M=6,Hq=3,Hkv=2),
              dict(raw,helper='DEFAULT_IV64'),dict(helper='DEFAULT_IV64',extra=0),dict(helper='evaluateSystems',value=raw)):
    save(state,c.derive_iv64(state))
helper(dict(helper='DEFAULT_IV64'))
for state in (raw,dict(raw,D=-0.0),{},dict(raw,B=0,kvBits=True)):
    helper(dict(helper='systemsState',value=state))
for state,prefix in ((raw,'H'),(dict(raw,D=-0.0),'Zero'),(upper,'Upper'),(raw,'!'),({},'!')):
    helper(dict(helper='evaluateSystems',value=state,prefix=prefix))
for rows in (1,3,2,True):helper(dict(helper='createToyWork',rows=rows))
def call(identifier,inputs=None,outputs=None):
    return dict(id=identifier,label='Actual saved capture',equation='y=x',explanation='Copy supplied words.',
                inputs={} if inputs is None else inputs,outputs={} if outputs is None else outputs)
for calls in ([],[call('IntegerWord',dict(x=0),dict(y=1))],
    [call('Large',dict(x=10**300,edge=sys.float_info.max,odd=2**53+1,spelling=1000000000000000128,z=-0.0),dict(y=-(10**300)))],
    [call('Order',dict([('z',-0.0),('10',10),('2',2),('01',1),('0',0),('4294967294',4),('4294967295',5),('__proto__',-0.0)]))],
    [call('_',{},dict(proto__=-0.0)),call('a',{},dict(b_c=1)),call('a_b',{},dict(c=2))],
    [call('same'),call('same',dict(x=True))],[call('')],[call('ok'),call('bad',dict(x=True))],
    [call('f'+str(i)) for i in range(513)],
    [call('f'+str(i)) for i in range(512)]+[call('overflow',{},dict(x=False))]):
    helper(dict(helper='systemsTrace',calls=calls))
print(json.dumps(packets))
`;
let saved: { wires: string[]; packets: Packet[] } | undefined;
async function admittedCaptures() {
  if (saved) return saved;
  const wires = JSON.parse(await python(['-B', '-c', capture, ROOT])) as string[];
  const packets: Packet[] = []; // ALL whole baselines FIRST; no TS numerical gold.
  for (const wire of wires) packets.push(await admitWire(wire));
  saved = { wires, packets }; return saved;
}
function cells(record: any, id: string): number[] {
  const tensor = record.tensors.find((t: any) => t.id === id);
  expect(tensor, id).toBeDefined(); return tensor.values;
}
function words(actual: number[], expected: number[]): void {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((value, i) => expect(Object.is(value, expected[i]), `WORD ${i}`).toBe(true));
}
async function mutate(packet: Packet, change: (record: any) => void, accepted = false): Promise<void> {
  await admitWire(transport(packet)); // Original whole record admitted again BEFORE clone/callback.
  const candidate = clone(packet); change(candidate.record);
  if (accepted) await admitWire(transport(candidate)); else await reject(candidate);
}

it('admits complete canonical default/D0/upper roots, helper4/full trace, inspection15 and faults FIRST — SOURCE ONLY, UNRUN', async () => {
  const { packets } = await admittedCaptures();
  for (const { state, record } of packets) {
    if (record.status === 'defined') {
      expect([record.steps.length, record.tensors.length, Object.keys(record.outputs).length, Object.keys(record.texts).length])
        .toEqual([68 + state.Hq + state.T + 3 * state.D, state.D > 0 ? 33 : 32, 274 + state.Hq + 2 * state.T + 38 * state.D, 29]);
      expect(record.tensors.reduce((n: number, t: any) => n + t.values.length, 0)).toBe(353 + state.Hq + 3 * state.T + 34 * state.D);
      expect(Object.keys(record.outputs).slice(31)).toEqual(record.steps.flatMap((f: any) => Object.keys(f.outputs).map(key => f.id + '_' + key)));
      for (const frame of record.steps) for (const [key, value] of Object.entries(frame.outputs))
        expect(Object.is(record.outputs[frame.id + '_' + key], value)).toBe(true);
      expect(record.texts.timingStatus).toBe('NOT_MEASURED'); expect(Object.hasOwn(record, 'natives')).toBe(false);
      if (state.D === 0) {
        expect(record.tensors.some((t: any) => t.id === 'systems_AppendRows')).toBe(false);
        expect(record.outputs.appendMAC).toBe(0); expect(record.outputs.finalCacheBytes).toBe(record.outputs.prefillCacheBytes);
        expect(record.texts.cacheStages).toEqual(['growth', 'prefill']); expect(record.texts.appendAbsence).toContain('D=0:');
      }
    }
    if (state?.helper === 'evaluateSystems' && record.result) {
      expect(Object.keys(record)).toEqual(['result', 'trace']); expect(Object.keys(record.result)).toEqual(['state', 'summary', 'tensors', 'texts']);
      expect(record.trace.steps).toHaveLength(67 + state.value.Hq + state.value.T + 3 * state.value.D);
      expect(Object.keys(record.trace.outputs)).toHaveLength(212 + state.value.Hq + 2 * state.value.T + 38 * state.value.D);
      expect(record.trace.steps.at(-1).id).toBe(`${state.prefix}_toy3_complete`);
    }
    if (state?.helper === 'createToyWork' && record.inspection) {
      const p = record.inspection;
      expect(Object.keys(p)).toEqual(['algorithm', 'rows', 'X', 'W1', 'W2', 'affine1', 'hiddenLinear', 'hidden', 'affine2', 'Y', 'checksumFolds', 'checksum', 'productsPerRow', 'additionsPerRow', 'reluPerRow']);
      words(p.Y, [1, 2, 0, 3, 2, 4].slice(0, 2 * state.rows));
      expect([p.affine1.length, p.affine2.length, p.checksumFolds.length]).toEqual([20 * state.rows, 20 * state.rows, 6 * state.rows]);
      expect(Object.is(p.affine2[7], -0)).toBe(true);
    }
  }
  const baseline = packets.find(p => p.record.status === 'defined')!.record;
  expect([baseline.outputs.parameters, baseline.outputs.weightBytes, baseline.outputs.prefillCacheBytes, baseline.outputs.finalCacheBytes,
    baseline.outputs.prefillMAC, baseline.outputs.appendMAC, baseline.outputs.totalMAC]).toEqual([256, 512, 48, 80, 912, 656, 1568]);
  words(cells(baseline, 'systems_toy3_Y'), [1, 2, 0, 3, 2, 4]);
  const order = packets.find(p => p.state?.calls?.[0]?.id === 'Order')!.record;
  expect(Object.keys(order.steps[0].inputs)).toEqual(['0', '2', '10', '4294967294', 'z', '01', '4294967295', '__proto__']);
  const collision = packets.find(p => p.state?.calls?.[0]?.id === '_')!.record;
  expect(Object.hasOwn(collision.outputs, '__proto__')).toBe(false); expect(collision.outputs.a_b_c).toBe(2);
  const cap = packets.filter(p => p.state?.calls?.length > 512);
  expect(cap.map(p => [p.record.error.code, p.record.trace.steps.length])).toEqual([['UNSUPPORTED_SIZE', 512], ['NONFINITE', 512]]);
}, 600_000);

it('rejects altered metadata/copies/large WORDs and WORD signs after admission, with VALUE zero admitted separately — SOURCE ONLY, UNRUN', async () => {
  const { packets } = await admittedCaptures();
  const root = packets.find(p => p.record.status === 'defined')!;
  for (const change of [
    (r: any) => { r.outputs.totalMAC += 1; }, (r: any) => { r.steps[0].outputs.d += 1; },
    (r: any) => { r.steps[0].label += ' altered'; }, (r: any) => { r.tensors[0].provenance += ' altered'; },
    (r: any) => { r.tensors[0].values[0] += 1; }, (r: any) => { r.tensors[0].axes[0] = 'Wrong'; },
    (r: any) => { delete r.texts.rolePolicy; }, (r: any) => { r.steps.pop(); },
    (r: any) => { r.outputs.systems_toy1_a2_0_0_1_product = 0; },
    (r: any) => { cells(r, 'systems_toy3_Affine1')[32] = 0; },
  ]) await mutate(root, change);
  const helper = packets.find(p => p.state?.helper === 'evaluateSystems' && p.record.result)!;
  await mutate(helper, r => { delete r.trace; }); await mutate(helper, r => { r.trace.steps.pop(); });
  await mutate(helper, r => { r.result.summary.oneRowChecksum = 4; });
  const work = packets.find(p => p.state?.helper === 'createToyWork' && p.state.rows === 3)!;
  for (const field of ['X', 'W1', 'W2', 'affine1', 'hiddenLinear', 'hidden', 'affine2', 'Y', 'checksumFolds'])
    await mutate(work, r => { const value = r.inspection[field][0]; r.inspection[field][0] = value === 0 ? 1 : -value; });
  await mutate(work, r => { delete r.inspection.reluPerRow; }); await mutate(work, r => { r.inspection.affine2[7] = 0; });
  await mutate(work, r => { r.checksum = 13; }); await mutate(work, r => { r.inspection.checksum = 13; });
  const large = packets.find(p => p.state?.calls?.[0]?.id === 'Large')!;
  await mutate(large, r => { const before = r.steps[0].inputs.x; r.steps[0].inputs.x = -before;
    expect(Number.isFinite(r.steps[0].inputs.x) && !Object.is(before, r.steps[0].inputs.x)).toBe(true); });
  await mutate(large, r => { r.steps[0].inputs.z = 0; });
  const integer = packets.find(p => p.state?.calls?.[0]?.id === 'IntegerWord')!;
  await mutate(integer, r => { r.steps[0].inputs.x = -0; }); // Integral-looking external trace operand is WORD.
  const zero = packets.find(p => p.state?.helper === 'systemsState' && p.state.value?.D === 0)!;
  await mutate(zero, r => { r.D = -0; }, true); // Raw D is VALUE.
  const fault = packets.find(p => p.state?.calls?.length > 512)!;
  await mutate(fault, r => { r.trace.steps.pop(); }); await mutate(fault, r => { r.error.reason += ' changed'; });
}, 600_000);

// ACTUAL FINAL B2 declarations, not the previous chapter's inventory. Pairs are required/max positional arities.
const inventory = String.raw`
import inspect,types
entry={'_load_reference':(0,0),'_integer':(1,1),'_real':(1,1),'_constant':(1,1),'_object':(1,1),
       'strict_json':(1,1),'_fault_record':(1,1),'derive_iv64':(1,1),'run':(0,0),
       'check_parser':(0,0),'check_faults':(0,0),'check_cli':(0,0),'check_loader':(0,0),
       'check_loader_staging':(0,0),'check_loader_rollback':(0,0),'source_self_check':(0,0),'check_root':(0,0)}
reference={'_module_identity':(2,2),'_load_support':(0,0),'systems_state':(1,1),
    '_product':(3,3),'_sum':(3,3),'_quotient':(4,4),'_cache':(5,5),'_scratch':(4,4),'_planner':(2,2),
    '_affine':(4,4),'_toy':(2,2),'_first':(2,2),'check_mechanism':(0,0),'check_guards':(0,0),
    'check_storage_and_public':(0,0),'source_self_check':(0,0),'_save_count':(4,4),'_cache_details':(2,2),
    '_scratch_details':(4,4),'_planner_details':(2,2),'_inspection':(1,1),'toy_inspection':(1,1),
    '_tensor':(6,6),'_count_binding':(3,3),'_preview_binding':(4,4),'evaluate_systems':(3,3),
    '_check_words':(2,2),'check_inspection':(0,0),'check_public':(0,0),'check_once_capture':(0,0),'check_trace':(0,0)}
checks_c=('check_parser','check_faults','check_cli','check_loader','check_loader_staging','check_loader_rollback','source_self_check','check_root')
checks_r=('check_mechanism','check_guards','check_storage_and_public','source_self_check','_check_words','check_inspection','check_public','check_once_capture','check_trace')
# Nested unbound positional arity, maximum None denotes *args. Class bodies are watched too.
nested_c={
 'check_parser':{'injected':(1,1)},'check_faults':{'foreign':(3,3)},
 'check_cli':{'producer':(1,1),'aggregate':(0,0),'foreign':(1,1)},
 'check_loader':{'foreign':(0,None)},
 'check_loader_staging':{'appearing_spec':(2,2),'appearing_create':(1,1)},
 'check_loader_rollback':{'FailingLoader.__init__':(2,2),'FailingLoader.create_module':(2,2),'FailingLoader.exec_module':(2,2),'failing_spec':(2,2)},
 'check_root':{'colliding_trace':(0,0)}}
nested_r={
 'check_storage_and_public':{'Stored.__init__':(3,3),'Stored.__getitem__':(2,2),'storage':(3,3),'Observer.add':(1,None),'failed_storage':(3,3)},
 'check_once_capture':{'forbidden':(0,None),'toy':(2,2),'first':(2,2),'Observer.add':(1,None),'FailingObserver.add':(1,None)},
 'check_trace':{'Items.items':(1,1),'BrokenItems.items':(1,1)}}
def code_family(code):
    pending=[code];family={}
    while pending:
        actual=pending.pop();family[actual]=actual
        pending.extend(child for child in actual.co_consts if type(child) is types.CodeType)
    return family
all_checks={};named_checks={}
for module,names,nested in ((c,checks_c,nested_c),(r,checks_r,nested_r)):
    source=compile(Path(module.__file__).read_bytes(),str(Path(module.__file__).resolve()),'exec',dont_inherit=True,optimize=sys.flags.optimize)
    declared={code.co_name:code for code in source.co_consts if type(code) is types.CodeType}
    for name in names:
        family=code_family(module.__dict__[name].__code__)
        compiled=code_family(declared[name])
        require(len(family)==len(compiled) and family==compiled,(name,'Actual compiled source family differs.'))
        wanted={name:(entry if module is c else reference)[name]}
        wanted.update({name+'.<locals>.'+key:arity for key,arity in nested.get(name,{}).items()})
        actual={code.co_qualname:code for code in family.values() if not code.co_name.startswith('<') and code.co_flags & inspect.CO_NEWLOCALS}
        expected={code.co_qualname for code in compiled.values() if not code.co_name.startswith('<') and code.co_flags & inspect.CO_NEWLOCALS}
        if __debug__:require(set(actual)==set(wanted),(name,set(actual),set(wanted)))
        else:require(name in expected and expected<=set(wanted),(name,expected,set(wanted)))
        require(set(actual)==expected,(name,set(actual),expected))
        for key,code in actual.items():
            low,high=wanted[key]
            require(code.co_argcount==low and code.co_kwonlyargcount==0,key)
            require(bool(code.co_flags & inspect.CO_VARARGS)==(high is None),key)
            require(not code.co_flags & (inspect.CO_VARKEYWORDS|inspect.CO_GENERATOR|inspect.CO_COROUTINE|inspect.CO_ASYNC_GENERATOR),key)
            require(Path(code.co_filename).resolve()==Path(module.__file__).resolve(),key)
            named_checks[code]=module.__dict__
        all_checks.update({code:module.__dict__ for code in family.values()})
# Watch every actual readonly support check family without calling any old task/check.
for name,function in vars(s).items():
    if type(function) is types.FunctionType and function.__module__==s.__name__ and (name.startswith('check_') or name.startswith('_check_') or name in ('self_check','source_self_check')):
        all_checks.update({code:s.__dict__ for code in code_family(function.__code__).values()})
`;
const productionProbe = boot + inventory + String.raw`
from unittest.mock import patch
paths={cp,root/'code/python/p15/systems_reference.py',root/'code/python/p15/decoder_reference.py'}
require(executed==[cp,root/'code/python/p15/systems_reference.py',root/'code/python/p15/decoder_reference.py'],executed)
require(not any(code in all_checks for code,namespace in import_calls),'Import called an actual check code.')
require(sys.modules['_book_iv64_systems'] is r and sys.modules['_book_iv64_generic59'] is s)
require({name for name in sys.modules if name.startswith('_book_iv64_')}=={'_book_iv64_systems','_book_iv64_generic59'})
for module,path in ((c,cp),(r,root/'code/python/p15/systems_reference.py'),(s,root/'code/python/p15/decoder_reference.py')):
    require(type(module) is types.ModuleType and Path(module.__file__).resolve()==path)
    require(Path(module.__spec__.origin).resolve()==path and sys.modules[module.__name__] is module)
for module in (r,s):
    certificate=module._IV64_CERTIFICATE
    require(type(certificate) is tuple and len(certificate)==6 and certificate[0] is module)
    require(certificate[1]==str(Path(module.__file__).resolve()) and certificate[5] is module.__spec__)
    for key,function,code in certificate[2]:
        owner,dot,member=key.partition('.');actual=module.__dict__[owner]
        if dot:actual=actual.__dict__[member]
        require(actual is function and function.__code__ is code and function.__globals__ is module.__dict__,key)
        require(function.__module__==module.__name__ and Path(code.co_filename).resolve()==Path(module.__file__).resolve(),key)
    for key,dependency in certificate[3]:require(key in sys.modules and sys.modules[key] is dependency,key)
    for key,dependency in certificate[4]:require(module.__dict__[key] is dependency,key)
require('_IV64_TRANSACTION' not in r.__dict__ and '_IV64_TRANSACTION' not in s.__dict__)
require({key for key,function,code in r._IV64_CERTIFICATE[2]}==set(reference)|{'_Capture.__init__','_Capture.add'})
generic_names={'_freeze','_prefix','_storage','decoder_trace','_numeric','_trace_entries','NumericalFault.__init__'}
for owner,names in (('_FrozenDict',('_readonly','__setitem__','__delitem__','clear','pop','popitem','setdefault','update','__ior__')),
                    ('_FrozenList',('_readonly','__setitem__','__delitem__','append','clear','extend','insert','pop','remove','reverse','sort','__iadd__','__imul__')),
                    ('_PublicTrace',('__init__','__setattr__','__delattr__','add'))):
    generic_names.update(owner+'.'+name for name in names)
require({key for key,function,code in s._IV64_CERTIFICATE[2]}==generic_names)
require(tuple(key for key,value in r._IV64_CERTIFICATE[3])==('_book_iv64_generic59',))
require(tuple(key for key,value in s._IV64_CERTIFICATE[3])==('numpy','math','re'))
require(tuple(key for key,value in r._IV64_CERTIFICATE[4])==('_support','NumericalFault','_freeze','systems_trace','DEFAULT_IV64','_Capture','_FIELDS','_BOUNDS','_COUNT_METADATA','_PARAMETER_NAMES','_TEXTS'))
require(tuple(key for key,value in s._IV64_CERTIFICATE[4])==('np','math','re','NumericalFault','_FrozenDict','_FrozenList','_PublicTrace'))
require(c._load_reference() is r and r._load_support() is s)
for name in ('DEFAULT_IV64','systems_state','systems_trace','evaluate_systems','toy_inspection','NumericalFault'):
    require(c.__dict__[name] is r.__dict__[name],name)
require(r._freeze is s._freeze and r.systems_trace is s.decoder_trace and r.NumericalFault is s.NumericalFault)
for module,table in ((c,entry),(r,reference)):
    own={name for name,function in vars(module).items() if type(function) is types.FunctionType and function.__module__==module.__name__}
    require(own==set(table),own)
    for name,(low,high) in table.items():
        function=module.__dict__[name];signature=inspect.signature(function)
        require(function.__globals__ is module.__dict__ and function.__qualname__==name,name)
        require(function.__code__.co_argcount==high and len(signature.parameters)==high,name)
        require(sum(p.default is inspect.Parameter.empty for p in signature.parameters.values())==low,name)
        require(not function.__code__.co_flags & (inspect.CO_VARARGS|inspect.CO_VARKEYWORDS),name)
for function,arity in ((r._Capture.__init__,1),(r._Capture.add,4),(s._freeze,1),(s._prefix,1),(s._storage,3),
    (s.decoder_trace,0),(s._numeric,2),(s._trace_entries,1),(s.NumericalFault.__init__,3),
    (s._PublicTrace.__init__,1),(s._PublicTrace.__setattr__,3),(s._PublicTrace.__delattr__,2),(s._PublicTrace.add,7)):
    module=r if function in (r._Capture.__init__,r._Capture.add) else s
    require(function.__globals__ is module.__dict__ and function.__code__.co_argcount==arity)
    require(Path(function.__code__.co_filename).resolve()==Path(module.__file__).resolve())
for cls,names in ((s._FrozenDict,('__setitem__','__delitem__','clear','pop','popitem','setdefault','update','__ior__')),
                  (s._FrozenList,('__setitem__','__delitem__','append','clear','extend','insert','pop','remove','reverse','sort','__iadd__','__imul__'))):
    require(cls._readonly.__globals__ is s.__dict__ and cls._readonly.__code__.co_argcount==1)
    require(cls._readonly.__code__.co_flags & inspect.CO_VARARGS and cls._readonly.__code__.co_flags & inspect.CO_VARKEYWORDS)
    for name in names:require(cls.__dict__[name] is cls._readonly,name)
allowed=set()
for module,table,checks in ((c,entry,checks_c),(r,reference,checks_r)):
    for name in table:
        if name not in checks:allowed.update(code_family(module.__dict__[name].__code__).values())
for function in (r._Capture.__init__,r._Capture.add,s._freeze,s._prefix,s._storage,s.decoder_trace,s._numeric,s._trace_entries,
    s._PublicTrace.__init__,s._PublicTrace.__setattr__,s._PublicTrace.__delattr__,s._PublicTrace.add,s.NumericalFault.__init__,s._FrozenDict._readonly,s._FrozenList._readonly):
    allowed.update(code_family(function.__code__).values())
seen=[];closure=set()
def watching(frame,event,arg):
    if event=='c_call':
        require(arg not in (s.math.exp,s.math.sqrt,s.math.log),'Elementary native called.')
        require(getattr(arg,'__module__',None)!='time','Clock/timer called.')
    if event=='call' and Path(frame.f_code.co_filename).is_absolute():
        path=Path(frame.f_code.co_filename).resolve()
        if path.is_relative_to(root):
            require(frame.f_code not in all_checks,'Ordinary path called actual check code.')
            require(frame.f_code in allowed,('Unexpected project code',frame.f_code.co_qualname))
            require(frame.f_globals is (c.__dict__ if path==cp else r.__dict__ if path==Path(r.__file__).resolve() else s.__dict__))
            seen.append(frame.f_code);closure.add(path)
raw=dict(c.DEFAULT_IV64)
sys.setprofile(watching)
try:
    c.derive_iv64(raw);c.derive_iv64({});c.derive_iv64(dict(raw,B=0,kvBits=True))
    c.systems_state(raw);c.toy_inspection(1);c.toy_inspection(3)
    c.evaluate_systems(raw,c.systems_trace(),'P')
    c.systems_trace().add('word','l','e','x',dict(z=-0.0),dict(large=10**300))
    for args,source in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw)),(['{}'],''),(['NaN'],'')):
        status,out,err=invoke(args,source);require(status==0 and not err and c.strict_json(out)['status'] in ('defined','unavailable'))
finally:sys.setprofile(None)
require(closure==paths,closure)
require(c.derive_iv64(raw)['outputs']['totalMAC']==1568 and c.derive_iv64(dict(raw,D=0))['outputs']['totalMAC']==912)
# Reconstruct the ACTUAL code objects, including closed-over nested hooks and variadic methods.
if not __debug__:
    def cell(value):return (lambda:value).__closure__[0]
    for code,namespace in named_checks.items():
        function=types.FunctionType(code,namespace,closure=tuple(cell(object()) for _ in code.co_freevars) if code.co_freevars else None)
        try:function(*([object()]*code.co_argcount))
        except RuntimeError as error:require('-O' in str(error) or 'optimized' in str(error),code.co_qualname)
        else:raise AssertionError('Actual explicit check/hook did not synchronously refuse -O: '+code.co_qualname)
print('three-real-files;two-owned-keys;production-active;zero-implicit-code;all-named-O-refusals')
`;

const astProbe = boot + inventory + String.raw`
if not __debug__:raise RuntimeError('Explicit H AST probe refuses -O.')
import ast

def declared(module,table):
    if not __debug__:raise RuntimeError('Explicit H declaration helper refuses -O.')
    tree=ast.parse(Path(module.__file__).read_text(encoding='utf-8'))
    nodes={node.name:node for node in tree.body if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef))}
    require(set(nodes)==set(table),(set(nodes),set(table)))
    for name,node in nodes.items():
        function=module.__dict__[name];code=function.__code__
        require(code.co_firstlineno==node.lineno and code.co_qualname==name,name)
        require((len(node.args.posonlyargs)+len(node.args.args)-len(node.args.defaults),len(node.args.posonlyargs)+len(node.args.args))==table[name],name)
    return tree,nodes
ct,cn=declared(c,entry);rt,rn=declared(r,reference)
require({node.name for node in ct.body if isinstance(node,ast.ClassDef)}=={'_JsonInputError'})
require({node.name for node in rt.body if isinstance(node,ast.ClassDef)}=={'_Capture'})
require(c._JsonInputError.__bases__==(ValueError,) and not any(type(v) is types.FunctionType for v in vars(c._JsonInputError).values()))
for tree,module in ((ct,c),(rt,r)):
    by_line={node.lineno:node for node in ast.walk(tree) if isinstance(node,ast.FunctionDef)}
    for code,namespace in named_checks.items():
        if namespace is not module.__dict__:continue
        node=by_line[code.co_firstlineno];body=node.body
        require(not node.args.defaults and not node.args.kwonlyargs and node.args.kwarg is None,code.co_qualname)
        if isinstance(body[0],ast.Expr) and isinstance(body[0].value,ast.Constant) and isinstance(body[0].value.value,str):body=body[1:]
        require(isinstance(body[0],ast.If) and ast.unparse(body[0].test)=='not __debug__',code.co_qualname)
        refusal=body[0].body[0]
        require(isinstance(refusal,ast.Raise) and isinstance(refusal.exc,ast.Call) and ast.unparse(refusal.exc.func)=='RuntimeError',code.co_qualname)
aggregates_c=['_reference.source_self_check','check_root','check_parser','check_faults','check_cli','check_loader','check_loader_staging','check_loader_rollback']
aggregates_r=['check_mechanism','check_guards','check_storage_and_public','check_inspection','check_public','check_once_capture','check_trace']
for node,wanted in ((cn['source_self_check'],aggregates_c),(rn['source_self_check'],aggregates_r)):
    calls=[ast.unparse(item.value.func) for item in node.body if isinstance(item,ast.Expr) and isinstance(item.value,ast.Call)]
    require(calls==wanted,calls)
terminals_c={
 'check_parser':{'strict_json','_JSON_ERROR','_JsonInputError','JsonSubtype','LocalSubtype'},
 'check_faults':{'derive_iv64','NumericalFault','FaultSubtype'},'check_cli':{'run'},
 'check_loader':{'_load_reference','original._load_support','loader'},
 'check_loader_staging':{'loader'},
 'check_loader_rollback':{'loader','_load_reference','cold._first','cold.systems_trace','cold.evaluate_systems','cold.toy_inspection'},
 'check_root':{'derive_iv64','_reference._check_words'}}
terminals_r={
 'check_mechanism':{'_first'},'check_guards':{'_first','systems_state','_Capture','_toy'},
 'check_storage_and_public':{'_first','evaluate_systems','systems_trace','Observer'},
 '_check_words':{'_check_words'},'check_inspection':{'toy_inspection','_check_words'},
 'check_public':{'systems_trace','evaluate_systems','toy_inspection','_check_words'},
 'check_once_capture':{'systems_trace','evaluate_systems','Observer','FailingObserver','existing.add'},
 'check_trace':{'systems_trace','trace.add','reuse.add','full.add','_check_words','Items','systems_trace().add','BrokenItems'}}
project_names=set(entry)|set(reference)|set(aggregates_c)|set(aggregates_r)
for wanted in list(terminals_c.values())+list(terminals_r.values()):project_names.update(wanted)
def direct(node):
    if not __debug__:raise RuntimeError('Explicit H direct-edge helper refuses -O.')
    pending=list(node.body);result=set()
    while pending:
        item=pending.pop()
        if isinstance(item,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)):continue
        if isinstance(item,ast.Call):
            name=ast.unparse(item.func)
            if name in project_names:result.add(name)
        pending.extend(ast.iter_child_nodes(item))
    return result
for nodes,table in ((cn,terminals_c),(rn,terminals_r)):
    for name,wanted in table.items():require(direct(nodes[name])==wanted,(name,direct(nodes[name]),wanted))
require(direct(cn['source_self_check'])==set(aggregates_c) and direct(rn['source_self_check'])==set(aggregates_r))
# Public serialization is copy-only for numeric evidence; shape/index/source-count arithmetic is allowed.
for name in ('_inspection','_preview_binding','_count_binding','evaluate_systems'):
    require(not direct(rn[name]) & {'_planner','_planner_details','_toy','_affine','_product','_sum','_quotient','toy_inspection'},name)
    for expression in ast.walk(rn[name]):
        if isinstance(expression,ast.BinOp):
            # These are actual string/shape/index expressions, never arithmetic on saved floats.
            require(not any(isinstance(child,(ast.Subscript,ast.Attribute)) for child in ast.walk(expression)),name)
            require({child.id for child in ast.walk(expression) if isinstance(child,ast.Name)} <= {'prefix','suffix','D','j','str','range','rows','r','c','k','offset','tag'},name)
for name in ('systems_state','_first','evaluate_systems','toy_inspection','derive_iv64','strict_json','run'):
    node=(cn if name in cn else rn)[name]
    require(not direct(node) & (set(checks_c)|set(checks_r)) or name=='run',name)
# run has exactly one explicit aggregate call, reachable only in its exact --self-check branch.
branch=next(item for item in cn['run'].body if isinstance(item,ast.If))
require(ast.unparse(branch.test)=="args == ['--self-check']")
require(direct(branch)=={'source_self_check'})
print('actual-final-declarations;nested-method-guards;ordered-aggregates;terminal-direct-edges;copy-only-projection')
`;

it('pins FINAL declaring files/code/globals/arities and ordered aggregate/terminal direct edges — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  expect(await python(['-B', '-c', astProbe, ROOT])).toContain('terminal-direct-edges');
}, 600_000);
it('preserves the actual three-file closure/two cache keys from hostile cwd with zero implicit checks in normal and -O production — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  const cwd = mkdtempSync(resolve(tmpdir(), 'iv64-h-hostile-'));
  try {
    for (const file of ['iv64.py', 'systems_reference.py', 'decoder_reference.py'])
      writeFileSync(resolve(cwd, file), "raise AssertionError('Hostile cwd project source must not load.')\n");
    for (const flags of [[], ['-O']])
      expect(await python(['-B', ...flags, '-c', productionProbe, ROOT], undefined, cwd)).toContain('all-named-O-refusals');
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}, 600_000);

const cliProbe = boot + String.raw`
if not __debug__:raise RuntimeError('Explicit H CLI/parser/fault probe refuses -O.')
from unittest.mock import patch
raw=dict(c.DEFAULT_IV64);replacement=dict(raw,B=2,D=-0.0);packets=[]
for args,source,state in (([],'',raw),([json.dumps(replacement)],'',replacement),(['-'],json.dumps(replacement),replacement)):
    status,out,err=invoke(args,source);require(status==0 and not err)
    packets.append(json.dumps(dict(state=state,record=c.strict_json(out)),allow_nan=False))
for source in ('{}','{"D":0}','null','[]','true','0','-0','{','{} {}','[] trailing',
    '{"B":1,"B":2}','{"a":{"x":1,"x":2}}','NaN','Infinity','-Infinity','1e309','9'*309,'1'+'0'*309):
    for args,incoming in (([source],''),(['-'],source)):
        status,out,err=invoke(args,incoming);record=c.strict_json(out)
        require(status==0 and not err and tuple(record)==('status','code','reason'))
        require(record['status']=='unavailable' and record['code']=='INVALID_INPUT')
for args in (['--verify'],['--verify','{}'],['--stdin'],['--unknown'],['{}','{}'],['-','{}'],['--self-check','extra']):
    status,out,err=invoke(args);require(status==2 and not out and err=='Usage: iv64.py [JSON|-|--self-check]\n')
try:c.run([])
except TypeError:pass
else:raise AssertionError('run must require exactly zero arguments.')
require(c.strict_json('1'+'0'*308)==1e308)
for source in ('-0','-0.0','-0e0'):require(word(c.strict_json(source))==word(-0.0))
require(c.systems_state(dict(raw,D=c.strict_json('-0')))['D']==0)
for source in ('1'+'0'*309,'9'*309,'1e309','NaN','{"x":1,"x":2}','{"a":{"x":1,"x":2}}'):
    try:c.strict_json(source)
    except c.NumericalFault as error:
        require(type(error) is c.NumericalFault and error.code=='INVALID_INPUT')
        cause=error.__cause__;tail=cause.__traceback__
        while tail.tb_next is not None:tail=tail.tb_next
        require(type(cause) is c._JsonInputError and tail.tb_frame.f_code in c._JSON_LOCAL_CODES)
    else:raise AssertionError('Missing locally originated parser fault.')
for source in ('{','{} {}','{"B":01}'):
    try:c.strict_json(source)
    except c.NumericalFault as error:
        cause=error.__cause__;tail=cause.__traceback__
        while tail.tb_next is not None:tail=tail.tb_next
        require(type(cause) is c._JSON_ERROR and tail.tb_frame.f_code in c._JSON_PARSE_CODES)
    else:raise AssertionError('Missing actual decoder-origin syntax fault.')
class JsonSubtype(c._JSON_ERROR):pass
class LocalSubtype(c._JsonInputError):pass
class FaultSubtype(c.NumericalFault):pass
class ForeignFault(Exception):
    code='INVALID_INPUT';reason='foreign matching attributes'
class ForeignTrap(Exception):
    @property
    def code(self):
        if not __debug__:raise RuntimeError('Explicit H foreign-code trap refuses -O.')
        raise AssertionError('Foreign class was inspected before exact class admission.')
    @property
    def reason(self):
        if not __debug__:raise RuntimeError('Explicit H foreign-reason trap refuses -O.')
        raise AssertionError('Foreign reason was inspected before exact class admission.')
class CodeSubtype(str):pass
class ReasonSubtype(str):pass
markers=(ValueError('foreign value'),c._JSON_ERROR('foreign exact syntax','',0),c._JsonInputError('foreign local-shaped'),
    JsonSubtype('foreign syntax subtype','',0),LocalSubtype('foreign local subtype'),FaultSubtype('NONFINITE','foreign owned subtype'),
    ForeignFault(),ForeignTrap(),c.NumericalFault('FOREIGN','unknown code'),c.NumericalFault(None,'nonstr code'),c.NumericalFault(CodeSubtype('INVALID_INPUT'),'code subtype'),
    c.NumericalFault('INVALID_INPUT',ReasonSubtype('reason subtype')),MemoryError('resource'),KeyboardInterrupt('interrupt'),AssertionError('programmer'))
for marker in markers:
    def parse(text):
        if not __debug__:raise RuntimeError('Explicit H parser injection refuses -O.')
        raise marker
    def evaluate(value,trace,prefix):
        if not __debug__:raise RuntimeError('Explicit H producer injection refuses -O.')
        raise marker
    def storage(values,rows,cols):
        if not __debug__:raise RuntimeError('Explicit H storage injection refuses -O.')
        raise marker
    with patch.object(c,'_JSON_DECODE',parse):
        same_error(marker,lambda:c.strict_json('{}'))
        same_error(marker,lambda:invoke(['{}']))
    with patch.object(c,'evaluate_systems',evaluate):
        same_error(marker,lambda:c.derive_iv64(raw))
    with patch.object(s,'_storage',storage):
        same_error(marker,lambda:c.derive_iv64(raw))
        same_error(marker,lambda:c.evaluate_systems(raw,c.systems_trace(),'P'))
        same_error(marker,lambda:c.toy_inspection(3))
    same_error(marker,lambda:c._fault_record(marker))
# Every genuinely owned code converts only after exact class/code/reason admission.
for code in c._KNOWN_CODES:
    marker=c.NumericalFault(code,'owned exact reason')
    def known(value,trace,prefix):
        if not __debug__:raise RuntimeError('Explicit H owned-fault injection refuses -O.')
        raise marker
    with patch.object(c,'evaluate_systems',known):
        record=c.derive_iv64(raw);require(tuple(record)==('status','code','reason'))
        require(record==dict(status='unavailable',code=code,reason='owned exact reason'))
print(json.dumps(packets))
`;
it('enforces strict noarg/default/replacement/stdin CLI, local309/parser origins, exact class/code and foreign/subtype identity — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  const wires = JSON.parse(await python(['-B', '-c', cliProbe, ROOT])) as string[];
  for (const wire of wires) {
    const { state, record } = await admitWire(wire);
    expect(record.outputs.totalMAC).toBe(state.D === 0 ? 1824 : 1568);
  }
  for (const args of [[], ['--unknown'], ['--self-check', '{}']]) {
    const result = await launch(['-B', canonical, ...args]);
    expect(result.error).toBeUndefined(); expect(result.status).toBe(args.length ? 2 : 0);
    if (!args.length) await admitWire(`{"state":${transport((await admittedCaptures()).packets[0].state)},"record":${result.stdout.trim()}}`);
  }
}, 600_000);

const faultChain = boot + inventory + String.raw`
if not __debug__:raise RuntimeError('Explicit H unchanged-first-check fault probe refuses -O.')
from unittest.mock import patch
class FaultSubtype(c.NumericalFault):pass
original_run=c.run;entry_aggregate=c.source_self_check;reference_aggregate=r.source_self_check;first_check=r.check_mechanism
saved_first=r._first;saved_planner=r._planner
watched={function.__code__:function.__globals__ for function in (original_run,entry_aggregate,reference_aggregate,first_check,saved_first)}
for marker in (ValueError('foreign first-check value'),MemoryError('first-check resource'),KeyboardInterrupt('first-check interrupt'),
               c.NumericalFault('UNKNOWN','foreign code in real check'),FaultSubtype('INVALID_INPUT','foreign subtype in real check'),
               c.NumericalFault('INVALID_INPUT','owned exception inside real check')):
    seen=[]
    def fail(state,capture):
        if not __debug__:raise RuntimeError('Explicit H underlying-planner injection refuses -O.')
        raise marker
    def profile(frame,event,arg):
        if event=='call' and frame.f_code in watched:
            require(frame.f_globals is watched[frame.f_code]);seen.append(frame.f_code)
    with patch.object(r,'_planner',fail):
        sys.setprofile(profile)
        try:same_error(marker,lambda:invoke(['--self-check']))
        finally:sys.setprofile(None)
    require(seen==[function.__code__ for function in (original_run,entry_aggregate,reference_aggregate,first_check,saved_first)],seen)
    require(c.run is original_run and c.source_self_check is entry_aggregate and r.source_self_check is reference_aggregate and r.check_mechanism is first_check)
    require(r._first is saved_first and r._planner is saved_planner)
    traceback=[];tail=marker.__traceback__
    while tail is not None:
        if tail.tb_frame.f_code in watched:traceback.append(tail.tb_frame.f_code)
        tail=tail.tb_next
    require(traceback==seen,'Exception must originate INSIDE the unchanged real first check chain.')
print('run0;entry-aggregate0;reference-aggregate0;unchanged-check-mechanism0;real-first2;foreign-identity')
`;
it('raises INSIDE the unchanged real first check while retaining actual run/aggregate/check code and exception identity — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures(); expect(await python(['-B', '-c', faultChain, ROOT])).toContain('unchanged-check-mechanism0');
}, 600_000);

const loaderProbe = boot + String.raw`
if not __debug__:raise RuntimeError('Explicit H loader adversary probe refuses -O.')
from unittest.mock import patch
from types import FunctionType,ModuleType
# Reuse the FINAL real staging/rollback checks; no copied loader implementation or invented hook API.
c.check_loader();c.check_loader_staging();c.check_loader_rollback()
require(c._load_reference() is r and r._load_support() is s)
for module,loader in ((r,c._load_reference),(s,r._load_support)):
    certificate=module._IV64_CERTIFICATE
    for field in ('__file__','__spec__'):
        with patch.object(module,field,str(root/'wrong.py') if field=='__file__' else None):
            try:loader()
            except ImportError:pass
            else:raise AssertionError('Actual resolved source/spec identity must be required.')
    path=Path(module.__file__).resolve()
    with patch.object(module,'__file__',str(path.parent/'..'/path.parent.name/path.name)):
        require(loader() is module,'Equivalent RESOLVED paths must stay accepted.')
    for key,function,code in certificate[2]:
        owner,dot,member=key.partition('.');container=module.__dict__[owner] if dot else module
        attribute=member if dot else owner
        replacement=FunctionType(code,function.__globals__,name=function.__name__,argdefs=function.__defaults__,closure=function.__closure__)
        with patch.object(container,attribute,replacement):
            try:loader()
            except ImportError:pass
            else:raise AssertionError('Same code in a different function must fail identity: '+key)
    for key,owned in certificate[4]:
        with patch.object(module,key,object()):
            try:loader()
            except ImportError:pass
            else:raise AssertionError('Every captured alias is identity-bound: '+key)
    for key,dependency in certificate[3]:
        for incoming in (None,ModuleType(key),object()):
            with patch.dict(sys.modules,{key:incoming}):
                try:loader()
                except ImportError:require(sys.modules[key] is incoming)
                else:raise AssertionError('Every actual dependency incumbent is checked: '+key)
        with patch.dict(sys.modules):
            del sys.modules[key]
            try:loader()
            except ImportError:require(key not in sys.modules)
            else:raise AssertionError('Deleted warm dependency cannot be silently repaired: '+key)
for name,loader in (('_book_iv64_systems',c._load_reference),('_book_iv64_generic59',r._load_support)):
    for phase in ('spec','create'):
        marker=KeyboardInterrupt('unknown '+phase+' identity')
        def failed(*args):
            if not __debug__:raise RuntimeError('Explicit H prestage injection refuses -O.')
            raise marker
        with patch.dict(sys.modules):
            sys.modules.pop(name,None)
            hook='spec_from_file_location' if phase=='spec' else 'module_from_spec'
            with patch.object(importlib.util,hook,failed):same_error(marker,loader)
            require(name not in sys.modules,'Failure before staging must not create an owned cache.')
    with patch.dict(sys.modules):
        sys.modules.pop(name,None)
        for missing in (None,importlib.util.spec_from_loader(name,loader=None)):
            with patch.object(importlib.util,'spec_from_file_location',return_value=missing):
                try:loader()
                except ImportError:require(name not in sys.modules)
                else:raise AssertionError('Missing specification/loader must fail before staging.')
require(c._load_reference() is r and r._load_support() is s)
print('all-incumbents;every-function-code-and-alias;resolved-path;dependency-none-delete;prestage;owned-reverse-BaseException-rollback')
`;
it('rejects poisoned warm identities, preserves prestage incumbents and owned-only reverse rollback under BaseException — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures(); expect(await python(['-B', '-c', loaderProbe, ROOT])).toContain('owned-reverse-BaseException-rollback');
}, 600_000);

const fullChecks = boot + String.raw`
if not __debug__:raise RuntimeError('Explicit H canonical-check driver refuses -O.')
# The actual aggregate reaches every actual terminal, including storage, once-capture, inspection and trace checks.
c.source_self_check()
require(c._load_reference() is r and r._load_support() is s)
print('actual-complete-canonical-explicit-aggregate-only')
`;
it('authors execution of the actual FINAL full aggregate after independent whole admission, including saved-only/NumPy/frozen/collector checks — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures(); expect(await python(['-B', '-c', fullChecks, ROOT])).toContain('actual-complete-canonical-explicit-aggregate-only');
  const result = await launch(['-B', '-O', canonical, '--self-check']);
  expect(result.error).toBeUndefined(); expect(result.status).not.toBe(0);
  expect(result.stdout).toBe(''); expect(result.stderr).toContain('entry aggregate refuses optimized Python (-O)');
}, 600_000);
