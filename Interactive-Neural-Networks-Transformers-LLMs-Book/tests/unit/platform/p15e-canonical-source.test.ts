// SOURCE ONLY — FluxGeo hold: ALL imports, processes, AST/profile probes and checks UNRUN.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { transport } from '../p13/float_support';

const canonical = resolve(ROOT, 'code/python/p15/iv63.py');
const authority = resolve(ROOT, 'oracle/p15/iv63_exact.py');
type Packet = { state: any; record: any };
const load = String.raw`
import importlib.util,io,json,struct,sys
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p15/iv63.py'
spec=importlib.util.spec_from_file_location('_iv63_h_canonical',cp)
c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
r=c._reference;s=r._support

def require(condition,message='Deferred H assertion failed.'):
    if not condition:raise AssertionError(message)
def invoke(args,payload=''):
    from contextlib import redirect_stdout,redirect_stderr
    from unittest.mock import patch
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'argv',[str(cp)]+args),patch.object(sys,'stdin',io.StringIO(payload)),redirect_stdout(out),redirect_stderr(err):
        status=c.run()
    return status,out.getvalue(),err.getvalue()
def same_error(marker,action):
    try:action()
    except BaseException as caught:require(caught is marker,'Exception identity changed.')
    else:raise AssertionError('Exception swallowed.')
def word(value):return struct.pack('>d',value)
`;

// Admit the original Python wire BEFORE JSON.parse can round a large integer spelling.
async function admitWire(wire: string, optimized = false): Promise<Packet> {
  const report = JSON.parse(await python(['-B', ...(optimized ? ['-O'] : []), authority, '--verify', '-'], wire));
  const packet = JSON.parse(wire) as Packet;
  const selectors: Record<string, string[]> = { DEFAULT_IV63: ['helper'], quantizationState: ['helper', 'value'],
    roundTiesToEven: ['helper', 'value'], evaluateQuantization: ['helper', 'value', 'prefix'], quantizationTrace: ['helper', 'calls'] };
  const name = packet.state?.helper;
  const helper = typeof name === 'string' && Object.hasOwn(selectors, name)
    && Object.keys(packet.state).length === selectors[name].length
    && selectors[name].every(key => Object.hasOwn(packet.state, key)) ? name : undefined;
  const expected = helper
    ? packet.record?.error
      ? { status: 'verified-expected-helper-fault', chapter: 'IV-63', scope: 'complete-captured-helper-fault', code: packet.record.error.code }
      : { status: 'verified-helper', chapter: 'IV-63', scope: 'complete-ordered-public-helper', helper }
    : packet.record.status === 'unavailable'
      ? { status: 'verified-expected-fault', chapter: 'IV-63', scope: 'complete-unavailable-record', code: packet.record.code }
      : { status: 'verified', chapter: 'IV-63', scope: 'complete-ordered-public-record', frames: packet.record.steps.length,
        tensors: packet.record.tensors.length, outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length };
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
  return packet;
}
async function reject(packet: Packet, optimized = false) {
  const result = await launch(['-B', ...(optimized ? ['-O'] : []), authority, '--verify', '-'], transport(packet));
  expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-63');
  expect(typeof report.code).toBe('string'); expect(typeof report.reason).toBe('string');
}
const capture = load + String.raw`
raw=dict(c.DEFAULT_IV63);zero=dict(raw,**{key:0.0 for key in r._FIELDS[3:9]})
tiny=float.fromhex('0x0.0000000000001p-1022');packets=[]
def save(state,record):packets.append(json.dumps(dict(state=state,record=record),allow_nan=False))
def helper(selector):
    name=selector['helper'];trace=r.quantization_trace() if name in ('evaluateQuantization','quantizationTrace') else None
    try:
        if name=='DEFAULT_IV63':record=c.DEFAULT_IV63
        elif name=='quantizationState':record=r.quantization_state(selector['value'])
        elif name=='roundTiesToEven':record=r.round_ties_to_even(selector['value'])
        elif name=='evaluateQuantization':
            result=r.evaluate_quantization(selector['value'],trace,selector['prefix'])
            record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
        else:
            for call in selector['calls']:
                trace.add(*(call[key] for key in ('id','label','equation','explanation','inputs','outputs')))
            record=dict(outputs=trace.outputs,steps=trace.steps)
    except c.NumericalFault as error:
        if type(error) is not c.NumericalFault:raise
        record=dict(error=dict(code=error.code,reason=error.reason))
        if trace is not None:record['trace']=dict(outputs=trace.outputs,steps=trace.steps)
    save(selector,record)
states=[raw,zero,dict(raw,mode=1),dict(raw,mode=1,w01=0.0,w11=0.0,w21=0.0),dict(zero,mode=1),
        dict(raw,mode=-0.0,w10=-0.0,x0=-0.0),
        dict(zero,w10=0.9999999999999999,w20=2.0,x0=0.0,x1=1.0,x2=0.0),
        dict(zero,w10=tiny,w20=6*tiny,x0=0.0,x1=1.0,x2=0.0),
        dict(zero,w20=tiny),dict(zero,mode=1,w20=tiny),
        dict(zero,mode=1,w00=-1.0,w20=2.0,w21=tiny),dict(zero,mode=1,w21=tiny),
        {},None,dict(raw,bits=0,x2=True),dict(raw,helper='DEFAULT_IV63'),
        dict(helper='DEFAULT_IV63',extra=0),dict(helper='evaluateQuantization',value=raw)]
for state in states:
    save(state,c.derive_iv63(state))
    helper(dict(helper='evaluateQuantization',value=state,prefix='p'))
helper(dict(helper='DEFAULT_IV63'))
for state in (raw,dict(raw,mode=-0.0,w10=-0.0),{}):helper(dict(helper='quantizationState',value=state))
for value in (-2.5,-1.5,-0.5,-0.0,0.5,1.5,2.5,513,True,'1'):
    helper(dict(helper='roundTiesToEven',value=value))
for state,prefix in ((raw,'bad-prefix'),({},'!'),(dict(raw,x2=True),'!')):
    helper(dict(helper='evaluateQuantization',value=state,prefix=prefix))
def call(identifier,inputs=None,outputs=None):
    return dict(id=identifier,label='Capture',equation='y=x',explanation='Copy supplied operands.',
                inputs=dict(x=-0.0,count=2) if inputs is None else inputs,
                outputs=dict(y=-0.0,count=2) if outputs is None else outputs)
for calls in ([],[call('saved')],[call('IntegerWord',dict(x=0),dict(y=1))],
              [call('same'),call('same')],[call('')],
              [call('Cap'+str(i),{},{}) for i in range(513)],
              [call('ok'),call('bad',dict(x=True),{})],
              [call('Order',dict([('beta',1),('10',-0.0),('2',2),('01',3),('0',4),
                  ('4294967294',5),('4294967295',6),('-0',7),('1e0',8),('__proto__',-0.0)]),{})],
              [call('_',{},dict(proto__=-0.0,keep=2)),call('a',{},dict(b_c=-0.0)),call('a_b',{},dict(c=1))],
              [call('Large',dict(x=10**300,edge=sys.float_info.max,odd=2**53+1,
                  spelling=1000000000000000100,z=-0.0),dict(y=-(10**300),z=-0.0))]):
    helper(dict(helper='quantizationTrace',calls=calls))
print(json.dumps(packets))
`;
let captured: { wires: string[]; packets: Packet[] } | undefined;
async function admittedCaptures() {
  if (captured) return captured;
  const wires = JSON.parse(await python(['-B', '-c', capture, ROOT])) as string[];
  // Every COMPLETE original envelope is independently admitted before any claim below.
  const packets: Packet[] = [];
  for (const wire of wires) packets.push(await admitWire(wire));
  captured = { wires, packets }; return captured;
}
function cells(record: any, suffix: string, prefix = 'quantization'): number[] {
  const tensor = record.tensors.find((item: any) => item.id === `${prefix}_${suffix}`);
  expect(tensor, suffix).toBeDefined(); return tensor.values;
}
function words(actual: number[], expected: number[]) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((value, i) => expect(Object.is(value, expected[i]), `WORD ${i}`).toBe(true));
}

it('admits complete actual canonical root/helper/fault/trace wires before inspecting saved copies — SOURCE ONLY, UNRUN', async () => {
  const { packets } = await admittedCaptures();
  for (const { state, record } of packets) {
    if (record.status === 'defined') {
      const G = state.mode === 0 ? 1 : 2;
      const H = record.tensors.filter((t: any) => /_ZeroGroup$/.test(t.id) && t.values[0] === 0).length;
      const M = state.mode === 0 ? 6 * H : 3 * H;
      expect([record.steps.length, record.tensors.length,
        record.tensors.reduce((n: number, t: any) => n + t.values.length, 0), Object.keys(record.outputs).length,
        Object.keys(record.texts).length]).toEqual([63 + 3 * G + H, 55 + 7 * G + 4 * H,
        302 + 12 * G + 3 * H + 5 * M, 279 + 9 * G + 3 * H + 4 * M, 23]);
      expect(record.outputs.expCalls).toBe(0); expect(record.outputs.sqrtCalls).toBe(0);
      expect(record.outputs.nativeElementaryCalls).toBe(0); expect(Object.hasOwn(record, 'natives')).toBe(false);
      expect(Object.keys(record.outputs).slice(16)).toEqual(record.steps.flatMap((f: any) => Object.keys(f.outputs).map(key => f.id + '_' + key)));
      for (const frame of record.steps) for (const [key, value] of Object.entries(frame.outputs))
        expect(Object.is(record.outputs[frame.id + '_' + key], value)).toBe(true);
      words(cells(record, 'Raw').slice(2), Object.values(state).slice(2) as number[]);
    }
    if (state?.helper === 'evaluateQuantization' && record.result) {
      expect(Object.keys(record)).toEqual(['result', 'trace']);
      expect(Object.keys(record.result)).toEqual(['state', 'output', 'tensors', 'texts']);
      expect(record.result.output).toEqual(record.result.tensors.at(-37));
      words(record.result.output.values, cells(record.result, 'reconstructed_Y', 'p'));
    }
  }
  const order = packets.find(p => p.state?.calls?.[0]?.id === 'Order')!;
  expect(Object.keys(order.record.steps[0].inputs)).toEqual(['0', '2', '10', '4294967294', 'beta', '01', '4294967295', '-0', '1e0', '__proto__']);
  const collision = packets.find(p => p.state?.calls?.[0]?.id === '_')!;
  expect(Object.hasOwn(collision.record.outputs, '__proto__')).toBe(false); expect(collision.record.outputs.a_b_c).toBe(1);
  const cap = packets.find(p => p.state?.calls?.length === 513)!;
  expect(cap.record.error.code).toBe('UNSUPPORTED_SIZE'); expect(cap.record.trace.steps).toHaveLength(512);
  const faults = packets.filter(p => p.state?.helper === 'evaluateQuantization' && p.record.error?.code === 'UNAVAILABLE');
  expect(faults.map(p => [p.record.trace.steps.length, Object.keys(p.record.trace.outputs).length])).toEqual([[15, 29], [12, 23], [22, 71], [21, 56]]);
  for (const { record } of faults) {
    expect(Object.keys(record)).toEqual(['error', 'trace']);
    expect(Object.keys(record.trace)).toEqual(['outputs', 'steps']);
    const last = record.trace.steps.at(-1);
    expect(Object.keys(last.inputs)).toEqual(['group', 'span', 'Q']); expect(Object.keys(last.outputs)).toEqual(['scale']);
    expect(Object.is(last.outputs.scale, 0)).toBe(true);
  }
}, 600_000);

it('rejects whole-envelope/copy/sign mutations after actual admission, with VALUE zero separate — SOURCE ONLY, UNRUN', async () => {
  const { packets } = await admittedCaptures();
  const baseline = packets.find(p => p.record.status === 'defined')!;
  for (const mutate of [
    (p: Packet) => { p.record.tensors[0].values[2] = 3; },
    (p: Packet) => { p.record.tensors[0].provenance += ' altered'; },
    (p: Packet) => { p.record.steps[0].inputs.w10 = -0; },
    (p: Packet) => { p.record.outputs.quantization_original_0_0_product = 0; },
    (p: Packet) => { delete p.record.texts.rawPolicy; },
  ]) { const packet = structuredClone(baseline); mutate(packet); await reject(packet); }
  const choice = structuredClone(baseline); choice.record.outputs.mode = -0; await admitWire(transport(choice));
  const helper = packets.find(p => p.state?.helper === 'evaluateQuantization' && p.record.result)!;
  const bare = structuredClone(helper); bare.record = bare.record.result; await reject(bare);
  const missing = structuredClone(helper); delete missing.record.trace; await reject(missing);
  const outputCopy = structuredClone(helper); outputCopy.record.result.output.values[0] = 0; await reject(outputCopy);
  for (const p of packets.filter(p => p.state?.helper === 'evaluateQuantization' && p.record.error?.code === 'UNAVAILABLE')) {
    const incomplete = structuredClone(p); incomplete.record.trace.steps.pop(); await reject(incomplete);
    const changed = structuredClone(p); changed.record.trace.steps.at(-1).outputs.scale = -0; await reject(changed);
  }
  for (const id of ['saved', 'IntegerWord', 'Large']) {
    const trace = structuredClone(packets.find(p => p.state?.calls?.[0]?.id === id)!);
    const key = id === 'Large' ? 'z' : 'x';
    trace.record.steps[0].inputs[key] = Object.is(trace.record.steps[0].inputs[key], -0) ? 0 : -0;
    await reject(trace);
  }
}, 600_000);

// Actual FINAL B2 declarations; pairs are required/max positional arities.
const inventory = String.raw`
import types,inspect
entry={
'_load_reference':(0,0),'_integer':(1,1),'_real':(1,1),'_constant':(1,1),'_object':(1,1),
'strict_json':(1,1),'_fault_record':(1,1),'derive_iv63':(1,1),'run':(0,0),
'check_parser':(0,0),'check_cli':(0,0),'check_loader':(0,0),'check_loader_support':(0,0),
'check_root':(0,0),'source_self_check':(0,0)}
helper={
'_module_identity':(2,2),'_load_support':(0,0),'_finite':(2,2),'quantization_state':(1,1),
'_round_details':(1,1),'round_ties_to_even':(1,1),'_minimum':(2,2),'_maximum':(2,2),
'_affine':(4,4),'_error_family':(4,4),'_capture_quantization':(2,3),'evaluate_quantization':(3,3),
'_project_frames':(2,2),'_flush':(2,2),'_tensor':(5,6),'_project_success':(2,2),
'check_mechanism':(0,0),'check_guards':(0,0),'check_public':(0,0),'check_trace':(0,0),
'check_capture_storage_callbacks':(0,0),'check_fault_prefixes':(0,0)}
checks_c=('check_parser','check_cli','check_loader','check_loader_support','check_root','source_self_check')
checks_r=('check_mechanism','check_guards','check_public','check_trace','check_capture_storage_callbacks','check_fault_prefixes')
nested_c={
'check_parser':{'injected':1},'check_cli':{'producer':1,'foreign':1},
'check_loader':{'appearing_spec':2,'appearing_module':1,'FailingLoader.create_module':2,'FailingLoader.exec_module':2,'failing_spec':2},
'check_loader_support':{'foreign_method':4,'appearing_spec':2,'appearing_module':1}}
nested_r={
'check_trace':{'UnknownItems.items':1},
'check_capture_storage_callbacks':{'storage':3,'errors':4,'project':2,'Observer.add':7,'FailingObserver.add':7},
'check_fault_prefixes':{'capture':3,'no_storage':3,'FailingObserver.add':7}}
def code_family(code):
    pending=[code];result={}
    while pending:
        item=pending.pop();result[item.co_qualname]=item
        pending.extend(child for child in item.co_consts if type(child) is types.CodeType)
    return result
def check_family(module,names,nested):
    found={};named={}
    source=compile(Path(module.__file__).read_bytes(),str(Path(module.__file__).resolve()),'exec',dont_inherit=True,optimize=sys.flags.optimize)
    declared={code.co_name:code for code in source.co_consts if type(code) is types.CodeType}
    for name in names:
        family=code_family(module.__dict__[name].__code__)
        wanted={name:0}
        wanted.update({name+'.<locals>.'+suffix:arity for suffix,arity in nested.get(name,{}).items()})
        actual={key:code for key,code in family.items() if not code.co_name.startswith('<') and code.co_flags & inspect.CO_NEWLOCALS}
        compiled=code_family(declared[name])
        expected={key:code for key,code in compiled.items() if not code.co_name.startswith('<') and code.co_flags & inspect.CO_NEWLOCALS}
        if __debug__:require(set(expected)==set(wanted),(name,set(expected),set(wanted)))
        else:require(name in expected and set(expected)<=set(wanted),(name,set(expected),set(wanted)))
        require(set(actual)==set(expected),(name,set(actual),set(expected)))
        for key,code in actual.items():
            require(code==expected[key],(key,'actual compiled source code differs'))
            require(code.co_argcount==wanted[key] and code.co_kwonlyargcount==0,(key,code.co_argcount))
            require(not code.co_flags & (inspect.CO_VARARGS|inspect.CO_VARKEYWORDS|inspect.CO_GENERATOR|inspect.CO_COROUTINE|inspect.CO_ASYNC_GENERATOR),key)
            require(Path(code.co_filename).resolve()==Path(module.__file__).resolve(),key)
            named[code]=module.__dict__
        # Include class bodies and compiler expression codes in the no-implicit-check watch.
        found.update({code:module.__dict__ for code in family.values()})
    return found,named
all_c,named_c=check_family(c,checks_c,nested_c);all_r,named_r=check_family(r,checks_r,nested_r)
support_checks={}
for name in ("check_mechanism","_check_native_copies","check_public"):
    support_checks.update({code:s.__dict__ for code in code_family(s.__dict__[name].__code__).values()})
all_checks={**all_c,**all_r,**support_checks};named_checks={**named_c,**named_r}
`;
const boot = String.raw`
import importlib.util,sys,io,json,struct
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p15/iv63.py'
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
    spec=importlib.util.spec_from_file_location('_iv63_h_canonical',cp)
    c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
finally:sys.setprofile(None)
r=c._reference;s=r._support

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
const productionProbe = boot + inventory + String.raw`
from unittest.mock import patch
require(executed==[cp,root/'code/python/p15/quantization_reference.py',root/'code/python/p15/decoder_reference.py'],executed)
require(not any(code in all_checks for code,namespace in import_calls),'Import executed an actual check code.')
require(sys.modules['_book_iv63_quantization'] is r and sys.modules['_book_iv63_generic59'] is s)
for module,filename in ((c,'iv63.py'),(r,'quantization_reference.py'),(s,'decoder_reference.py')):
    require(type(module) is types.ModuleType)
    path=(root/'code/python/p15'/filename).resolve()
    require(Path(module.__file__).resolve()==path and Path(module.__spec__.origin).resolve()==path)
for module in (r,s):
    certificate=module._IV63_CERTIFICATE
    require(type(certificate) is tuple and len(certificate)==6 and certificate[0] is module)
    require(certificate[1]==str(Path(module.__file__).resolve()) and certificate[5] is module.__spec__)
    for key,function,code in certificate[2]:
        owner,dot,member=key.partition('.');actual=module.__dict__[owner]
        if dot:actual=actual.__dict__[member]
        require(actual is function and function.__code__ is code and function.__globals__ is module.__dict__,key)
        require(Path(code.co_filename).resolve()==Path(module.__file__).resolve(),key)
    for key,dependency in certificate[3]:require(key in sys.modules and sys.modules[key] is dependency,key)
    for key,dependency in certificate[4]:require(module.__dict__[key] is dependency,key)
require('_IV63_TRANSACTION' not in r.__dict__)
require(c._load_reference() is r and r._load_support() is s)
for key in ('DEFAULT_IV63','quantization_state','quantization_trace','round_ties_to_even','evaluate_quantization','NumericalFault'):
    require(c.__dict__[key] is r.__dict__[key],key)
require(r.quantization_trace is s.decoder_trace and r._freeze is s._freeze)
require(r.quantization_trace.__globals__ is s.__dict__ and r.NumericalFault is s.NumericalFault)
for function,arity in ((s._freeze,1),(s._prefix,1),(s._storage,3),(s.decoder_trace,0),(s._numeric,2),(s._trace_entries,1),
                       (s.NumericalFault.__init__,3),(s._PublicTrace.__init__,1),(s._PublicTrace.__setattr__,3),
                       (s._PublicTrace.__delattr__,2),(s._PublicTrace.add,7)):
    require(function.__globals__ is s.__dict__ and function.__code__.co_argcount==arity)
    require(Path(function.__code__.co_filename).resolve()==Path(s.__file__).resolve())
    signature=inspect.signature(function)
    require(len(signature.parameters)==arity and all(p.default is inspect.Parameter.empty for p in signature.parameters.values()))
for function in (s._FrozenDict._readonly,s._FrozenList._readonly):
    require(function.__globals__ is s.__dict__ and function.__code__.co_argcount==1)
    require(function.__code__.co_flags & inspect.CO_VARARGS and function.__code__.co_flags & inspect.CO_VARKEYWORDS)
trace=r.quantization_trace();require(type(trace) is s._PublicTrace and type(trace).add.__globals__ is s.__dict__)
allowed=set()
for module,table,checks in ((c,entry,checks_c),(r,helper,checks_r)):
    for name in table:
        if name not in checks:allowed.update(code_family(module.__dict__[name].__code__).values())
for function in (r._Capture.__init__,r._Capture.add,s._freeze,s._prefix,s._storage,s.decoder_trace,
                 s._numeric,s._trace_entries,s._PublicTrace.__init__,s._PublicTrace.add,
                 s._PublicTrace.__setattr__,s._PublicTrace.__delattr__,s.NumericalFault.__init__,
                 s._FrozenDict._readonly,s._FrozenList._readonly):
    allowed.update(code_family(function.__code__).values())
seen=[];closure=set()
def watching(frame,event,arg):
    if event=='call' and Path(frame.f_code.co_filename).is_absolute():
        path=Path(frame.f_code.co_filename).resolve()
        if path.is_relative_to(root):
            require(frame.f_code not in all_checks,'Ordinary query executed an actual check code.')
            require(frame.f_code in allowed,('Unadmitted project code',frame.f_code.co_qualname))
            require(frame.f_globals is (c.__dict__ if path==cp else r.__dict__ if path==Path(r.__file__).resolve() else s.__dict__))
            seen.append(frame.f_code);closure.add(path)
raw=dict(c.DEFAULT_IV63);zero=dict(raw,**{key:0.0 for key in r._FIELDS[3:9]})
def unknown_parse(text):raise marker
def unknown_scalar(value,label):raise marker
class UnknownObserver:
    def add(self,identifier,label,equation,explanation,inputs,outputs):raise marker
class UnknownItems:
    def items(self):raise marker
sys.setprofile(watching)
try:
    require(c.derive_iv63(raw)['status']=='defined')
    require(c.derive_iv63({})['status']=='unavailable')
    require(c.derive_iv63(dict(raw,bits=0,x2=True))['code']=='NONFINITE')
    require(c.derive_iv63(dict(zero,w20=float.fromhex('0x0.0000000000001p-1022')))['code']=='UNAVAILABLE')
    require(r.quantization_state(raw)==c.DEFAULT_IV63 and r.round_ties_to_even(-1.5)==-2)
    require(r.round_ties_to_even(-0.5)==0)
    result=r.evaluate_quantization(raw,r.quantization_trace(),'p');require(result['output'] is result['tensors'][-37])
    for value in ({},dict(raw,bits=0,x2=True)):
        try:r.evaluate_quantization(value,r.quantization_trace(),'p')
        except c.NumericalFault as error:require(type(error) is c.NumericalFault)
        else:raise AssertionError('Missing known helper fault.')
    for args,incoming in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw)),(['{}'],''),(['NaN'],'')):
        status,out,err=invoke(args,incoming);require(status==0 and not err and c.strict_json(out)['status'] in ('defined','unavailable'))
    for marker in (ValueError('foreign'),json.JSONDecodeError('foreign JSON','',0),MemoryError('resource'),KeyboardInterrupt('interrupt'),AssertionError('programmer')):
        with patch.object(c,'_JSON_DECODE',unknown_parse):same_error(marker,lambda:c.strict_json('{}'))
        with patch.object(r,'_finite',unknown_scalar):
            same_error(marker,lambda:c.derive_iv63(raw))
            same_error(marker,lambda:r.evaluate_quantization(raw,r.quantization_trace(),'p'))
        same_error(marker,lambda:r.evaluate_quantization(raw,UnknownObserver(),'p'))
        same_error(marker,lambda:r.quantization_trace().add('x','','','',UnknownItems(),{}))
finally:sys.setprofile(None)
require(closure=={cp,Path(r.__file__).resolve(),Path(s.__file__).resolve()},closure)
require(all(code not in all_checks for code in seen))
if not __debug__:
    def cell(value):return (lambda:value).__closure__[0]
    for code,namespace in named_checks.items():
        function=types.FunctionType(code,namespace,closure=tuple(cell(object()) for _ in code.co_freevars) if code.co_freevars else None)
        try:function(*([object()]*code.co_argcount))
        except RuntimeError as error:require('optimized' in str(error) or '-O' in str(error),code.co_qualname)
        else:raise AssertionError('Explicit check did not synchronously refuse -O: '+code.co_qualname)
print('actual-three-file-closure; zero-implicit-check-code; production-active; explicit-O-refusal')
`;

const astProbe = load + inventory + String.raw`
if not __debug__:raise RuntimeError('Explicit H declaration/AST check refuses -O.')
import ast

def declared(module,table):
    if not __debug__:raise RuntimeError('Explicit H declaration check refuses -O.')
    tree=ast.parse(Path(module.__file__).read_text(encoding='utf-8'))
    nodes={node.name:node for node in tree.body if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef))}
    require(set(nodes)==set(table),(set(nodes),set(table)))
    own={name for name,value in vars(module).items() if type(value) is types.FunctionType and value.__module__==module.__name__}
    require(own==set(table),own)
    for name,(low,high) in table.items():
        function=module.__dict__[name];code=function.__code__;signature=inspect.signature(function)
        require(type(function) is types.FunctionType and function.__globals__ is module.__dict__,name)
        require(function.__qualname__==name and function.__module__==module.__name__,name)
        require(Path(code.co_filename).resolve()==Path(module.__file__).resolve() and code.co_firstlineno==nodes[name].lineno,name)
        require(len(signature.parameters)==high and sum(p.default is inspect.Parameter.empty for p in signature.parameters.values())==low,name)
    return tree,nodes
ct,cn=declared(c,entry);rt,rn=declared(r,helper)
require({node.name for node in ct.body if isinstance(node,ast.ClassDef)}=={'_JsonInputError'})
require({node.name for node in rt.body if isinstance(node,ast.ClassDef)}=={'_Capture'})
require(c._JsonInputError.__bases__==(ValueError,) and not any(type(v) is types.FunctionType for v in vars(c._JsonInputError).values()))
for name,arity in (('__init__',1),('add',4)):
    f=r._Capture.__dict__[name];require(f.__globals__ is r.__dict__ and f.__code__.co_argcount==arity)
    require(Path(f.__code__.co_filename).resolve()==Path(r.__file__).resolve())
for tree,module in ((ct,c),(rt,r)):
    by_line={node.lineno:node for node in ast.walk(tree) if isinstance(node,ast.FunctionDef)}
    for code,namespace in named_checks.items():
        if namespace is not module.__dict__:continue
        body=by_line[code.co_firstlineno].body
        node=by_line[code.co_firstlineno]
        maximum=len(node.args.posonlyargs)+len(node.args.args);minimum=maximum-len(node.args.defaults)
        expected_minimum=2 if code.co_qualname=="check_fault_prefixes.<locals>.capture" else code.co_argcount
        require((minimum,maximum)==(expected_minimum,code.co_argcount),code.co_qualname)
        if isinstance(body[0],ast.Expr) and isinstance(body[0].value,ast.Constant) and isinstance(body[0].value.value,str):body=body[1:]
        require(isinstance(body[0],ast.If) and ast.unparse(body[0].test)=='not __debug__',code.co_qualname)
        refusal=body[0].body[0]
        require(isinstance(refusal,ast.Raise) and isinstance(refusal.exc,ast.Call) and ast.unparse(refusal.exc.func)=='RuntimeError',code.co_qualname)
# Exact ordered aggregate calls, then each terminal's actual direct project edges.
aggregate=['_reference.check_mechanism','_reference.check_guards','_reference.check_public','_reference.check_trace',
           '_reference.check_capture_storage_callbacks','_reference.check_fault_prefixes','check_root','check_parser',
           'check_cli','check_loader','check_loader_support']
edges=[ast.unparse(node.value.func) for node in cn['source_self_check'].body if isinstance(node,ast.Expr) and isinstance(node.value,ast.Call)]
require(edges==aggregate,edges)
terminals={
'check_mechanism':{'round_ties_to_even','_capture_quantization','_Capture','_error_family'},
'check_guards':{'round_ties_to_even','quantization_state','_capture_quantization','evaluate_quantization'},
'check_public':{'quantization_trace','evaluate_quantization'},
'check_trace':{'quantization_trace','trace.add','proto.add','quantization_trace().add'},
'check_capture_storage_callbacks':{'quantization_trace','evaluate_quantization'},
'check_fault_prefixes':{'quantization_trace','evaluate_quantization'},
'check_root':{'derive_iv63'},'check_parser':{'strict_json'},'check_cli':{'run','derive_iv63'},
'check_loader':{'_load_reference'},
'check_loader_support':{'_load_reference','original._load_support','cold.evaluate_quantization','cold.quantization_trace'}}
project_names=set(entry)|set(helper)|{'quantization_trace','_Capture','trace.add','proto.add','quantization_trace().add',
'original._load_support','cold.evaluate_quantization','cold.quantization_trace'}|set(aggregate)
def direct(node):
    if not __debug__:raise RuntimeError('Explicit H edge traversal refuses -O.')
    pending=list(node.body);result=set()
    while pending:
        item=pending.pop()
        if isinstance(item,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)):continue
        if isinstance(item,ast.Call):
            name=ast.unparse(item.func)
            if name in project_names:result.add(name)
        pending.extend(ast.iter_child_nodes(item))
    return result
for name,wanted in terminals.items():require(direct((cn if name in cn else rn)[name])==wanted,(name,direct((cn if name in cn else rn)[name]),wanted))
require(direct(cn['source_self_check'])==set(aggregate))
print('final-declarations; actual-nested-check-codes; immediate-guards; exact-aggregate-and-terminal-edges')
`;

it('pins actual declaring files/globals/arities/nested check code and exact explicit direct edges — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  expect(await python(['-B', '-c', astProbe, ROOT])).toContain('exact-aggregate-and-terminal-edges');
}, 600_000);

it('imports only the real three project files from hostile cwd and calls zero actual check codes in normal AND -O queries — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  const cwd = mkdtempSync(resolve(tmpdir(), 'iv63-h-hostile-'));
  try {
    for (const file of ['iv63.py', 'quantization_reference.py', 'decoder_reference.py'])
      writeFileSync(resolve(cwd, file), "raise AssertionError('Hostile cwd source must not load.')\n");
    for (const flags of [[], ['-O']])
      expect(await python(['-B', ...flags, '-c', productionProbe, ROOT], undefined, cwd)).toContain('zero-implicit-check-code');
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}, 600_000);

const cliProbe = load + String.raw`
if not __debug__:raise RuntimeError('Explicit H CLI check refuses -O.')
from unittest.mock import patch
raw=dict(c.DEFAULT_IV63);packets=[]
replacement=dict(raw,mode=1,w10=-0.0,x0=-0.0)
for args,incoming,state in (([],'',raw),([json.dumps(replacement)],'',replacement),(['-'],json.dumps(replacement),replacement)):
    status,out,err=invoke(args,incoming);require(status==0 and not err)
    packets.append(json.dumps(dict(state=state,record=c.strict_json(out)),allow_nan=False))
for text in ('{}','{"bits":2}','null','[]','true','0','-0','{','{} {}','[] trailing',
             '{"x0":1,"x0":2}','{"a":{"x":1,"x":2}}','NaN','Infinity','-Infinity',
             '1e309','9'*309,'1'+'0'*309):
    for args,incoming in (([text],''),(['-'],text)):
        status,out,err=invoke(args,incoming);record=c.strict_json(out)
        require(status==0 and not err and tuple(record)==('status','code','reason'))
        require(record['status']=='unavailable' and record['code']=='INVALID_INPUT')
for args in (['--verify'],['--verify','{}'],['--stdin'],['--unknown'],['{}','{}'],['-','{}'],['--self-check','extra']):
    status,out,err=invoke(args);require(status==2 and not out and err=='Usage: iv63.py [JSON|-|--self-check]\n')
try:c.run([])
except TypeError:pass
else:raise AssertionError('run must have zero arguments.')
require(c.strict_json('1'+'0'*308)==1e308)
for text in ('-0','-0.0','-0e0'):require(word(c.strict_json(text))==word(-0.0))
require(r.quantization_state(dict(raw,mode=c.strict_json('-0')))['mode']==0)
class Impostor(c.NumericalFault):pass
for marker in (ValueError('foreign parser'),json.JSONDecodeError('foreign JSON','',0),
               MemoryError('resource'),KeyboardInterrupt('interrupt'),AssertionError('programmer'),Impostor('NONFINITE','subclass')):
    def failed_parse(text):
        if not __debug__:raise RuntimeError('Explicit H parser hook refuses -O.')
        raise marker
    with patch.object(c,'_JSON_DECODE',failed_parse):
        same_error(marker,lambda:c.strict_json('{}'))
        same_error(marker,lambda:invoke(['{}']))
    def failed_scalar(value,label):
        if not __debug__:raise RuntimeError('Explicit H scalar hook refuses -O.')
        raise marker
    with patch.object(r,'_finite',failed_scalar):
        same_error(marker,lambda:c.derive_iv63(raw))
        same_error(marker,lambda:r.evaluate_quantization(raw,r.quantization_trace(),'p'))
        same_error(marker,lambda:invoke([]))
known=c.NumericalFault('NONFINITE','owned sentinel')
def known_scalar(value,label):
    if not __debug__:raise RuntimeError('Explicit H known scalar hook refuses -O.')
    raise known
with patch.object(r,'_finite',known_scalar):
    same_error(known,lambda:r.evaluate_quantization(raw,r.quantization_trace(),'p'))
    require(c.derive_iv63(raw)==dict(status='unavailable',code='NONFINITE',reason='owned sentinel'))
    status,out,err=invoke([]);require(status==0 and not err and c.strict_json(out)['reason']=='owned sentinel')
print(json.dumps(packets))
`;
it('pins run0/noargs/full replacement/stdin/local309/-0/known JSON0/misuse2 and escaping error identity — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  for (const wire of JSON.parse(await python(['-B', '-c', cliProbe, ROOT])) as string[]) await admitWire(wire);
  const result = await launch(['-B', canonical]);
  expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(0); expect(result.stderr).toBe('');
  const wire = await python(['-B', '-c', load + String.raw`
print(json.dumps(dict(state=c.DEFAULT_IV63,record=c.strict_json(sys.stdin.read())),allow_nan=False))
`, ROOT], result.stdout);
  await admitWire(wire);
}, 600_000);

// These observers record facts only. Independent admission precedes assertions on them.
const storageProbe = load + String.raw`
if not __debug__:raise RuntimeError('Explicit H storage/capture check refuses -O.')
from unittest.mock import patch
raw=dict(c.DEFAULT_IV63);trace=r.quantization_trace();events=[];reads=[];captured=[];projected=[];error_words=[]
storage=r._support._storage;capture_scalar=r._capture_quantization;error_family=r._error_family
project_frames=r._project_frames;project_success=r._project_success
class Indexed:
    def __init__(self,stored):
        if not __debug__:raise RuntimeError('Explicit H indexed observer refuses -O.')
        self.stored=stored
    def __getitem__(self,index):
        if not __debug__:raise RuntimeError('Explicit H indexed observer refuses -O.')
        value=self.stored[index];reads.append([list(index),word(float(value)).hex()]);return value
def observed_storage(values,rows,cols):
    if not __debug__:raise RuntimeError('Explicit H storage observer refuses -O.')
    stored=storage(values,rows,cols);events.append(['storage',rows,cols,isinstance(stored,s.np.ndarray),str(stored.dtype)])
    return Indexed(stored)
def observed_capture(value,prefix,private=None):
    if not __debug__:raise RuntimeError('Explicit H private observer refuses -O.')
    mechanism=capture_scalar(value,prefix,private);captured.append(mechanism);events.append('captured');return mechanism
def observed_errors(reference,measured,private,stage):
    if not __debug__:raise RuntimeError('Explicit H error observer refuses -O.')
    if stage in ('output_quantization','output_total'):error_words.append([word(value).hex() for value in measured])
    result=error_family(reference,measured,private,stage);events.append(stage);return result
def observed_frames(operations,prefix):
    if not __debug__:raise RuntimeError('Explicit H frame observer refuses -O.')
    saved=project_frames(operations,prefix);projected.append(saved);events.append('frames');return saved
def observed_success(mechanism,prefix):
    if not __debug__:raise RuntimeError('Explicit H projection observer refuses -O.')
    result=project_success(mechanism,prefix);events.append('projected');return result
class Observer:
    def add(self,identifier,label,equation,explanation,inputs,outputs):
        if not __debug__:raise RuntimeError('Explicit H callback observer refuses -O.')
        events.append('callback');raw['w00']=4.0;trace.add(identifier,label,equation,explanation,inputs,outputs)
with patch.object(s,'_storage',observed_storage),patch.object(r,'_capture_quantization',observed_capture),patch.object(r,'_error_family',observed_errors),patch.object(r,'_project_frames',observed_frames),patch.object(r,'_project_success',observed_success):
    result=r.evaluate_quantization(raw,Observer(),'p')
frozen=[]
for target,key,value in ((result['state'],'w00',4.0),(result['output']['values'],0,4.0),
                         (captured[0]['operations'],0,None),(projected[0][0]['inputs'],'bits',8)):
    try:target[key]=value
    except TypeError:frozen.append(True)
    else:frozen.append(False)
packet=dict(state=dict(helper='evaluateQuantization',value=dict(c.DEFAULT_IV63),prefix='p'),
            record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps)))
print(json.dumps(dict(wire=json.dumps(packet,allow_nan=False),events=events,reads=reads,errorWords=error_words,
    outputWords=[word(value).hex() for value in result['output']['values']],
    captureCount=len(captured),projectCount=len(projected),outputIdentity=result['output'] is result['tensors'][-37],
    originalDetached=result['state']['w00']==-1.0 and raw['w00']==4.0,frozen=frozen),allow_nan=False))
`;
it('pins one frozen capture, actual indexed NumPy Y consumption and complete saved projection before callbacks — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  const facts = JSON.parse(await python(['-B', '-c', storageProbe, ROOT]));
  await admitWire(facts.wire);
  expect(facts.captureCount).toBe(1); expect(facts.projectCount).toBe(1);
  expect(facts.events.slice(0, 10)).toEqual([['storage', 1, 2, true, 'float64'], 'weight_clipping', 'weight_quantization',
    'weight_total', 'output_clipping', 'output_quantization', 'output_total', 'captured', 'frames', 'projected']);
  expect(facts.events.slice(10)).toEqual(Array(66).fill('callback'));
  expect(facts.reads.map((entry: any) => entry[0])).toEqual([[0, 0, 0], [0, 0, 1]]);
  expect(facts.reads.map((entry: any) => entry[1])).toEqual(facts.outputWords);
  expect(facts.errorWords).toEqual([facts.outputWords, facts.outputWords]);
  expect(facts.outputIdentity).toBe(true); expect(facts.originalDetached).toBe(true); expect(facts.frozen).toEqual([true, true, true, true]);
}, 600_000);

const realChecks = load + inventory + String.raw`
if not __debug__:raise RuntimeError('Explicit H real-check graph probe refuses -O.')
from unittest.mock import patch
originals={name:(getattr(c,name),getattr(c,name).__code__) for name in ('run','source_self_check')}
first,first_code=r.check_mechanism,r.check_mechanism.__code__
round_function,round_code=r.round_ties_to_even,r.round_ties_to_even.__code__
ordered=[r.check_mechanism,r.check_guards,r.check_public,r.check_trace,r.check_capture_storage_callbacks,r.check_fault_prefixes,
         c.check_root,c.check_parser,c.check_cli,c.check_loader,c.check_loader_support]
check_objects=[function.__code__ for function in ordered];aggregate_code=c.source_self_check.__code__

def intact():
    if not __debug__:raise RuntimeError('Explicit H code identity check refuses -O.')
    require(r.check_mechanism is first and first.__code__ is first_code)
    require(r.round_ties_to_even is round_function and round_function.__code__ is round_code)
    for name,(function,code) in originals.items():require(getattr(c,name) is function and function.__code__ is code,name)
    require([function.__code__ for function in ordered]==check_objects)
# The REAL first check calls round_ties_to_even -> _round_details in its first assertion.
for marker in (c.NumericalFault('NONFINITE','owned check sentinel'),ValueError('unknown check'),
               json.JSONDecodeError('unknown check JSON','',0),MemoryError('check resource'),
               KeyboardInterrupt('check interrupt'),AssertionError('injected programmer assertion')):
    visits=[]
    def scalar(value):
        if not __debug__:raise RuntimeError('Explicit H first-scalar hook refuses -O.')
        visits.append(('scalar',value));raise marker
    def watching(frame,event,arg):
        if not __debug__:raise RuntimeError('Explicit H check profile refuses -O.')
        if event=='call' and frame.f_code in check_objects:visits.append(('check',frame.f_code,frame.f_back.f_code))
    with patch.object(r,'_round_details',scalar):
        sys.setprofile(watching)
        try:same_error(marker,lambda:invoke(['--self-check']))
        finally:sys.setprofile(None)
    intact();require(visits==[('check',first_code,aggregate_code),('scalar',-2.5)],visits)
# Induce an ACTUAL assertion in unchanged check_mechanism, rather than raising a substitute assertion.
def wrong_round(value):
    if not __debug__:raise RuntimeError('Explicit H wrong-scalar hook refuses -O.')
    return dict(rounded=123)
with patch.object(r,'_round_details',wrong_round):
    try:invoke(['--self-check'])
    except AssertionError as error:
        terminal=error.__traceback__
        while terminal.tb_next is not None:terminal=terminal.tb_next
        require(terminal.tb_frame.f_code is first_code and Path(terminal.tb_frame.f_code.co_filename).resolve()==Path(r.__file__).resolve())
    else:raise AssertionError('The real first check assertion was bypassed.')
intact()
# Now retain every original function and execute the actual normal aggregate, including its real terminal checks.
visits=[]
def aggregate_watch(frame,event,arg):
    if not __debug__:raise RuntimeError('Explicit H aggregate profile refuses -O.')
    if event=='call' and frame.f_code in all_checks:require(frame.f_globals is all_checks[frame.f_code],frame.f_code.co_qualname)
    if event=='call' and frame.f_code in check_objects:visits.append((frame.f_code,frame.f_back.f_code))
sys.setprofile(aggregate_watch)
try:status,out,err=invoke(['--self-check'])
finally:sys.setprofile(None)
intact();require(status==0 and out=='IV63 explicit source checks completed.\n' and not err)
require(visits==[(code,aggregate_code) for code in check_objects],visits)
print('real-first-check; same-known-unknown-error; actual-assertion-origin; unchanged-real-aggregate')
`;
it('injects inside the unchanged REAL first check, pins exception/assertion identity and then its full normal aggregate — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  expect(await python(['-B', '-c', realChecks, ROOT])).toContain('unchanged-real-aggregate');
}, 600_000);

const faultProbe = load + String.raw`
if not __debug__:raise RuntimeError('Explicit H stopped-prefix probe refuses -O.')
from unittest.mock import patch
raw=dict(c.DEFAULT_IV63);zero=dict(raw,**{key:0.0 for key in r._FIELDS[3:9]});tiny=float.fromhex('0x0.0000000000001p-1022')
cases=[dict(zero,w20=tiny),dict(zero,mode=1,w20=tiny),
       dict(zero,mode=1,w00=-1.0,w20=2.0,w21=tiny),dict(zero,mode=1,w21=tiny)]
saved=r._capture_quantization;private_faults=[];storage_calls=[];packets=[];facts=[];unknowns=[]
def stopped(value,prefix,private=None):
    if not __debug__:raise RuntimeError('Explicit H stopped-capture hook refuses -O.')
    try:return saved(value,prefix,private)
    except c.NumericalFault as error:
        private_faults.append((error,private));raise
def no_storage(values,rows,cols):
    if not __debug__:raise RuntimeError('Explicit H stopped-storage hook refuses -O.')
    storage_calls.append(True);raise AssertionError('Stopped quantizer entered storage.')
class UnknownCollector(BaseException):pass
with patch.object(r,'_capture_quantization',stopped),patch.object(s,'_storage',no_storage):
    for state in cases:
        trace=r.quantization_trace();start=len(private_faults)
        try:r.evaluate_quantization(state,trace,'p')
        except c.NumericalFault as error:
            private=private_faults[-1][1]
            facts.append(dict(sameOwned=error is private.fault is private_faults[-1][0],captures=len(private_faults)-start,
                lastStage=private.operations[-1][0],noLaterWork=not any(stage.endswith('_affine') or stage.startswith(('weight_','output_')) for stage,before,after in private.operations)))
            record=dict(error=dict(code=error.code,reason=error.reason),trace=dict(outputs=trace.outputs,steps=trace.steps))
        else:raise AssertionError('Expected real scale-underflow fault.')
        packets.append(json.dumps(dict(state=dict(helper='evaluateQuantization',value=state,prefix='p'),record=record),allow_nan=False))
        for marker in (ValueError('collector'),json.JSONDecodeError('collector JSON','',0),MemoryError('collector resource'),KeyboardInterrupt('collector interrupt'),AssertionError('collector programmer'),UnknownCollector('collector base')):
            forwarded=[]
            class Observer:
                def add(self,identifier,label,equation,explanation,inputs,outputs):
                    if not __debug__:raise RuntimeError('Explicit H stopped callback refuses -O.')
                    forwarded.append(identifier)
                    if len(forwarded)==2:raise marker
            try:r.evaluate_quantization(state,Observer(),'p')
            except BaseException as error:unknowns.append(error is marker and forwarded==['p_inputs','p_clip_0'])
            else:unknowns.append(False)
print(json.dumps(dict(wires=packets,facts=facts,unknowns=unknowns,storageCalls=storage_calls)))
`;
it('admits ALL four complete stopped prefixes, preserving the same owned fault and unknown collector identities — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  const observed = JSON.parse(await python(['-B', '-c', faultProbe, ROOT]));
  const packets: Packet[] = [];
  for (const wire of observed.wires) packets.push(await admitWire(wire));
  const first = ['p_inputs', ...Array.from({ length: 6 }, (_, cell) => `p_clip_${cell}`)];
  const fit = (group: number, members: number[]) => [...members.map(cell => `p_g${group}_fit_${cell}`), `p_g${group}_span`];
  const failed1 = [...fit(1, [1, 3, 5]), 'p_g1_scale'];
  const expected = [
    [...first, ...fit(0, [0, 1, 2, 3, 4, 5]), 'p_g0_scale'],
    [...first, ...fit(0, [0, 2, 4]), 'p_g0_scale'],
    [...first, ...fit(0, [0, 2, 4]), 'p_g0_scale', 'p_g0_zero_point', 'p_g0_quantize_0', 'p_g0_quantize_2', 'p_g0_quantize_4', 'p_g0_counts', ...failed1],
    [...first, ...fit(0, [0, 2, 4]), 'p_g0_zero_policy', 'p_g0_policy_0', 'p_g0_policy_2', 'p_g0_policy_4', 'p_g0_counts', ...failed1],
  ];
  packets.forEach((packet: Packet, i: number) => {
    expect(packet.record.trace.steps.map((frame: any) => frame.id)).toEqual(expected[i]);
    expect(Object.keys(packet.record.trace.outputs)).toEqual(packet.record.trace.steps.flatMap((frame: any) => Object.keys(frame.outputs).map(key => frame.id + '_' + key)));
    expect(observed.facts[i]).toEqual({ sameOwned: true, captures: 1, lastStage: 'scale', noLaterWork: true });
  });
  expect(observed.storageCalls).toEqual([]); expect(observed.unknowns).toEqual(Array(24).fill(true));
}, 600_000);

const loaderProbe = load + String.raw`
if not __debug__:raise RuntimeError('Explicit H loader transaction probe refuses -O.')
import types
from unittest.mock import patch
names=('_book_iv63_quantization','_book_iv63_generic59');originals=(r,s)
paths=(root/'code/python/p15/quantization_reference.py',root/'code/python/p15/decoder_reference.py')
spec_factory=importlib.util.spec_from_file_location;module_factory=importlib.util.module_from_spec
class UnknownLoad(BaseException):pass

def restore():
    if not __debug__:raise RuntimeError('Explicit H loader restore refuses -O.')
    for key,module in zip(names,originals):sys.modules[key]=module

def refuses(action):
    if not __debug__:raise RuntimeError('Explicit H loader refusal check refuses -O.')
    try:action()
    except ImportError:pass
    else:raise AssertionError('Unknown or changed source identity was admitted.')

def forbidden_spec(name,path):
    if not __debug__:raise RuntimeError('Explicit H forbidden staging hook refuses -O.')
    raise AssertionError('An incumbent must be refused before staging.')
try:
    for key in names:
        for incumbent in (None,object(),types.ModuleType('foreign')):
            restore();sys.modules[key]=incumbent
            with patch.object(importlib.util,'spec_from_file_location',forbidden_spec):
                refuses(c._load_reference)
                if key==names[1]:refuses(r._load_support)
            require(key in sys.modules and sys.modules[key] is incumbent)
    # Cache races are checked at BOTH real stages for BOTH loaders, before insertion.
    for index,action in ((0,c._load_reference),(1,r._load_support)):
        key=names[index]
        for phase in ('spec','create'):
            for incumbent in (None,object()):
                restore();del sys.modules[key]
                def appearing_spec(name,path):
                    if not __debug__:raise RuntimeError('Explicit H spec race refuses -O.')
                    spec=spec_factory(name,path)
                    if name==key:sys.modules[key]=incumbent
                    return spec
                def appearing_create(spec):
                    if not __debug__:raise RuntimeError('Explicit H create race refuses -O.')
                    module=module_factory(spec)
                    if spec.name==key:sys.modules[key]=incumbent
                    return module
                with patch.object(importlib.util,'spec_from_file_location',appearing_spec if phase=='spec' else spec_factory),patch.object(importlib.util,'module_from_spec',appearing_create if phase=='create' else module_factory):
                    refuses(action)
                require(key in sys.modules and sys.modules[key] is incumbent)
        # Missing spec/loader and unknown spec/create errors never invent cache entries.
        for missing in ('spec','loader'):
            restore();del sys.modules[key]
            def absent_spec(name,path):
                if not __debug__:raise RuntimeError('Explicit H absent loader hook refuses -O.')
                spec=spec_factory(name,path)
                if name==key:
                    if missing=='spec':return None
                    spec.loader=None
                return spec
            with patch.object(importlib.util,'spec_from_file_location',absent_spec):refuses(action)
            require(key not in sys.modules)
        for phase in ('spec','create'):
            for marker in (ValueError('spec/create'),json.JSONDecodeError('spec/create JSON','',0),MemoryError('spec/create resource'),KeyboardInterrupt('spec/create interrupt'),UnknownLoad('spec/create base')):
                restore();del sys.modules[key]
                def failed_spec(name,path):
                    if not __debug__:raise RuntimeError('Explicit H spec failure hook refuses -O.')
                    if name==key:raise marker
                    return spec_factory(name,path)
                def failed_create(spec):
                    if not __debug__:raise RuntimeError('Explicit H creation failure hook refuses -O.')
                    if spec.name==key:raise marker
                    return module_factory(spec)
                with patch.object(importlib.util,'spec_from_file_location',failed_spec if phase=='spec' else spec_factory),patch.object(importlib.util,'module_from_spec',failed_create if phase=='create' else module_factory):same_error(marker,action)
                require(key not in sys.modules)
    # Execute the UNCHANGED real source loader, then fail inside that actual transaction.
    for failed_index in (0,1):
        for disposition in ('owned','none','replacement','deleted','preexisting-support'):
            if failed_index==1 and disposition=='preexisting-support':continue
            for marker in (ValueError('exec'),json.JSONDecodeError('exec JSON','',0),MemoryError('exec resource'),KeyboardInterrupt('exec interrupt'),UnknownLoad('exec base')):
                restore()
                for key in names:sys.modules.pop(key,None)
                if disposition=='preexisting-support':sys.modules[names[1]]=s
                replacement=object();staged=[]
                class Gate:
                    def __init__(self,actual,key):
                        if not __debug__:raise RuntimeError('Explicit H real-loader gate refuses -O.')
                        self.actual,self.key=actual,key
                    def create_module(self,spec):
                        if not __debug__:raise RuntimeError('Explicit H real creation gate refuses -O.')
                        return self.actual.create_module(spec)
                    def exec_module(self,module):
                        if not __debug__:raise RuntimeError('Explicit H real execution gate refuses -O.')
                        staged.append((self.key,module));self.actual.exec_module(module)
                        if self.key==names[failed_index]:
                            if disposition=='none':sys.modules[self.key]=None
                            elif disposition=='replacement':sys.modules[self.key]=replacement
                            elif disposition=='deleted':del sys.modules[self.key]
                            raise marker
                def intercepted(name,path):
                    if not __debug__:raise RuntimeError('Explicit H real-spec gate refuses -O.')
                    spec=spec_factory(name,path)
                    if name in names:spec.loader=Gate(spec.loader,name)
                    return spec
                with patch.object(importlib.util,'spec_from_file_location',intercepted):same_error(marker,c._load_reference)
                failed=names[failed_index]
                for key,module in staged:
                    require(Path(module.__file__).resolve()==paths[names.index(key)] and Path(module.__spec__.origin).resolve()==paths[names.index(key)])
                    if key==failed and disposition=='none':require(key in sys.modules and sys.modules[key] is None)
                    elif key==failed and disposition=='replacement':require(sys.modules[key] is replacement)
                    else:require(key not in sys.modules,(key,disposition))
                if disposition=='preexisting-support':require(sys.modules[names[1]] is s)
    restore()
    # Same-function/different-code, real file/spec and alias/dependency identities are certified.
    saved_function,saved_code=r._finite,r._finite.__code__
    def foreign_scalar(value,label):
        if not __debug__:raise RuntimeError('Explicit H foreign scalar refuses -O.')
        return value
    try:
        saved_function.__code__=foreign_scalar.__code__;refuses(c._load_reference)
    finally:saved_function.__code__=saved_code
    for module,attribute,value in ((r,'__file__',str(paths[1])),(s,'__file__',str(paths[0])),
                                    (r,'quantization_trace',object()),(r,'_support',object()),(s,'np',object())):
        with patch.object(module,attribute,value):refuses(c._load_reference)
    for module in (r,s):
        with patch.object(module.__spec__,'origin',str(cp)):refuses(c._load_reference)
    for key in names:sys.modules.pop(key,None)
    cold=c._load_reference()
    require(cold is sys.modules[names[0]] and cold is not r and cold._support is sys.modules[names[1]] and cold._support is not s)
    require(Path(cold.__file__).resolve()==paths[0] and Path(cold._support.__file__).resolve()==paths[1])
finally:restore()
require(c._load_reference() is r and r._load_support() is s)
print('real-adjacent-source; both-cache-incumbents; spec-create-guards; real-exec-reverse-owned-rollback; same-error')
`;
it('preserves None/object/preexisting/spec/create/rollback identities for both canonical loaders from hostile cwd — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  const cwd = mkdtempSync(resolve(tmpdir(), 'iv63-h-loader-'));
  try {
    for (const file of ['iv63.py', 'quantization_reference.py', 'decoder_reference.py'])
      writeFileSync(resolve(cwd, file), "raise AssertionError('Hostile cwd file executed.')\n");
    expect(await python(['-B', '-c', loaderProbe, ROOT], undefined, cwd)).toContain('real-exec-reverse-owned-rollback');
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}, 600_000);

const authorityLoad = String.raw`
import importlib.util,json,sys,inspect
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();path=root/'oracle/p15/iv63_exact.py'
spec=importlib.util.spec_from_file_location('_iv63_h_authority',path)
e=importlib.util.module_from_spec(spec);sys.modules[spec.name]=e;spec.loader.exec_module(e)
a=e._authority()
def require(condition,message='Deferred H authority hook assertion failed.'):
    if not condition:raise AssertionError(message)
`;
const baselineProbe = authorityLoad + String.raw`
if not __debug__:raise RuntimeError('Explicit H supplied-baseline hook check refuses -O.')
from unittest.mock import patch
wires=json.loads(sys.stdin.read());packets=[e.strict_json(wire) for wire in wires]
# Admit ALL original supplied captures again before selecting/mutating/traversing any of them.
for packet in packets:a.verify(packet['state'],packet['record'])
for name,arity in (('check_whole_binding',2),('check_public_mutation',3)):
    function=getattr(a,name)
    require(function.__globals__ is a.__dict__ and function.__code__.co_argcount==arity and len(inspect.signature(function).parameters)==arity)
    require(Path(function.__code__.co_filename).resolve()==root/'oracle/p15/quantization_authority.py')
selected=[]
selected.append(next(packet for packet in packets if type(packet['state']) is dict and packet['record'].get('status')=='defined'))
selected += [packet for packet in packets if type(packet['state']) is dict and packet['state'].get('helper')=='evaluateQuantization' and packet['record'].get('error',{}).get('code')=='UNAVAILABLE']
selected += [packet for packet in packets if type(packet['state']) is dict and packet['state'].get('helper')=='quantizationTrace' and packet['state'].get('calls') and packet['state']['calls'][0]['id'] in ('Large','Order','_','saved','IntegerWord')]
selected += [packet for packet in packets if type(packet['state']) is dict and packet['state'].get('helper')=='roundTiesToEven' and packet['state'].get('value')==-0.5]
# Exhaustive hooks only consume ACTUAL supplied baselines. No authority-generated public success is admitted.
for packet in selected:a.check_whole_binding(packet['state'],packet['record'])
for packet in selected:
    if type(packet['record']) is not dict:continue
    calls=[]
    def mutate(record):
        if not __debug__:raise RuntimeError('Explicit H mutation callback refuses -O.')
        calls.append(True);record.pop(next(iter(record)))
    a.check_public_mutation(packet['state'],packet['record'],mutate);require(calls==[True])
    marker=ValueError('unknown mutation callback')
    def unknown_mutation(record):
        if not __debug__:raise RuntimeError('Explicit H unknown mutation refuses -O.')
        raise marker
    try:a.check_public_mutation(packet['state'],packet['record'],unknown_mutation)
    except ValueError as error:require(error is marker)
    else:raise AssertionError('Unknown mutation callback swallowed.')
# Invalid supplied baseline must fail BEFORE clone/traversal/callback, for BOTH hooks.
base=selected[0];events=[]
def forbidden(*args,**kwargs):
    if not __debug__:raise RuntimeError('Explicit H baseline-order hook refuses -O.')
    events.append(True);raise AssertionError('Invalid supplied baseline traversed/copied/mutated.')
for hook in (a.check_whole_binding,a.check_public_mutation):
    with patch('copy.deepcopy',forbidden),patch.object(a,'_number_cells',forbidden),patch.object(a,'_nodes',forbidden),patch.object(a,'_at',forbidden):
        try:hook(base['state'],{},*([forbidden] if hook is a.check_public_mutation else []))
        except a.Fault:pass
        else:raise AssertionError('Invalid baseline admitted.')
require(not events)
# Guarantee a genuinely different finite word/value; zero WORD sign is a separate mutation.
for value in (0.0,-0.0,1.0,-1.0,sys.float_info.max,-sys.float_info.max,float.fromhex('0x0.0000000000001p-1022')):
    changed=a.different_finite_word(value)
    require(a.word(changed)!=a.word(value) and changed!=value)
print('actual-supplied-baseline-FIRST; whole2-mutation3; distinct-finite-word; separate-WORD-and-VALUE-zero')
`;
it('runs whole2/mutation3 only on independently admitted actual supplied captures, including exact trace and all fault envelopes — SOURCE ONLY, UNRUN', async () => {
  const { wires } = await admittedCaptures();
  expect(await python(['-B', '-c', baselineProbe, ROOT], JSON.stringify(wires))).toContain('actual-supplied-baseline-FIRST');
}, 600_000);

it('keeps complete canonical envelopes independently verifiable under -O and rejects changed WORDs there — SOURCE ONLY, UNRUN', async () => {
  const { wires, packets } = await admittedCaptures();
  for (let i = 0; i < wires.length; i++) await admitWire(wires[i], true);
  const changed = structuredClone(packets.find(p => p.record.status === 'defined')!);
  changed.record.tensors[0].values[2] = 3; await reject(changed, true);
  const script = authorityLoad + String.raw`
require(not __debug__)
require(a.require is a._SUPPORT.require)
try:a.require(False,'ordinary require remains active')
except a.Fault:pass
else:raise AssertionError('Optimized ordinary require was erased.')
for name,args in (('check_whole_binding',(None,None)),('check_public_mutation',(None,None,None))):
    try:getattr(a,name)(*args)
    except RuntimeError:pass
    else:raise AssertionError('Explicit authority hook must refuse -O synchronously.')
print('optimized-production-require-active; supplied-baseline-hooks-refuse')
`;
  expect(await python(['-B', '-O', '-c', script, ROOT])).toContain('optimized-production-require-active');
}, 600_000);
