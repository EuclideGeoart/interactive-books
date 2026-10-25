// SOURCE ONLY — imports, subprocesses, AST/profile, numerical work and every check UNRUN.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { transport } from '../p13/float_support';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';

const canonical = resolve(ROOT, 'code/python/p15/iv60.py');
const authority = resolve(ROOT, 'oracle/p15/iv60_exact.py');
type Packet = { state: unknown; record: any };
const load = String.raw`
import importlib.util,io,json,struct,sys
from pathlib import Path
if not __debug__:raise RuntimeError('Harness assertions require ordinary Python.')
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p15/iv60.py'
spec=importlib.util.spec_from_file_location('_iv60_h_canonical',cp)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
r=c._reference;s=r._support

def invoke(args,payload=''):
    out,err=io.StringIO(),io.StringIO()
    incoming=io.StringIO(payload) if isinstance(payload,str) else payload
    status=c._cli(args,incoming,out,err)
    return status,out.getvalue(),err.getvalue()

def identity(marker,action):
    try:action()
    except BaseException as caught:assert caught is marker
    else:raise AssertionError('Exception identity swallowed.')

def word(value):return struct.pack('>d',value)
def unavailable(response,code='INVALID_INPUT',reason=None):
    status,out,err=response
    assert status==0 and not err
    record=c._parse(out)
    assert tuple(record)==('status','code','reason') and record['status']=='unavailable'
    assert record['code']==code
    if reason is not None:assert record['reason']==reason
    return record
`;

async function admit(saved: Packet) {
  const report = JSON.parse(await python([authority, '--verify', '-'], transport(saved)));
  const selector = saved.state as { helper?: string } | null;
  if (selector?.helper) {
    const error = saved.record.error;
    expect(Object.keys(report)).toEqual(error ? ['status', 'chapter', 'scope', 'code'] : ['status', 'chapter', 'scope', 'helper']);
    expect(report).toEqual(error
      ? { status: 'verified-expected-helper-fault', chapter: 'IV-60', scope: 'complete-captured-helper-fault', code: error.code }
      : { status: 'verified-helper', chapter: 'IV-60', scope: 'complete-ordered-public-helper', helper: selector.helper });
  } else if (saved.record.status === 'unavailable') {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-fault', chapter: 'IV-60', scope: 'complete-unavailable-record', code: saved.record.code });
  } else {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-60', scope: 'complete-ordered-public-record',
      frames: saved.record.steps.length, tensors: saved.record.tensors.length,
      outputs: Object.keys(saved.record.outputs).length, texts: Object.keys(saved.record.texts).length });
  }
  return report;
}
function words(actual: unknown[], expected: unknown[]) {
  expect(actual.length).toBe(expected.length);
  actual.forEach((value, i) => expect(Object.is(value, expected[i]), `WORD ${i}`).toBe(true));
}
async function reject(saved: Packet) {
  const result = await launch([authority, '--verify', '-'], transport(saved));
  expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-60');
  expect(typeof report.code).toBe('string'); expect(typeof report.reason).toBe('string');
}
const capture = load + String.raw`
raw=dict(c.DEFAULT_IV60);roots=[];helpers=[]
# ONE actual root per state. No regenerated root replaces its saved whole baseline.
for mode in (0,1,2):
    for bits in ((0,0,0),(0,0,1),(0,1,0),(0,1,1),(1,0,0),(1,0,1),(1,1,0),(1,1,1)):
        state=dict(raw,mode=mode,key0=bits[0],key1=bits[1],key2=bits[2])
        roots.append(dict(state=state,record=c.derive_iv60(state)))
    for patch in (dict(q=0.0),dict(k=0.0),dict(v=0.0),dict(q=-0.0,k=-0.0,v=-0.0),
                  dict(query00=-0.0,query01=-0.0,memory10=0,memory11=-1),
                  dict(memory11=-1,key1=0),dict(query10=1),dict(memory20=2)):
        state=dict(raw,mode=mode,**patch)
        roots.append(dict(state=state,record=c.derive_iv60(state)))

def helper(selector):
    name=selector['helper'];trace=c.variant_trace() if name in ('evaluateVariant','variantTrace') else None
    try:
        if name=='DEFAULT_IV60':record=c.DEFAULT_IV60
        elif name=='variantState':record=c.variant_state(selector['value'])
        elif name=='evaluateVariant':
            result=c.evaluate_variant(selector['value'],trace,selector['prefix'])
            record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
        elif name=='variantTrace':
            for call in selector['calls']:
                trace.add(*(call[key] for key in ('id','label','equation','explanation','inputs','outputs')))
            record=dict(outputs=trace.outputs,steps=trace.steps)
        else:raise AssertionError('Unknown harness selector')
    except c.NumericalFault as fault:
        record=dict(error=dict(code=fault.code,reason=fault.reason))
        if trace is not None:record['trace']=dict(outputs=trace.outputs,steps=trace.steps)
    helpers.append(dict(state=selector,record=record))
helper(dict(helper='DEFAULT_IV60'))
for value in (raw,dict(raw,q=-0.0,query00=-0.0),{},dict(raw,mode=1,key2=2),dict(raw,query00=True)):
    helper(dict(helper='variantState',value=value))
for mode in (0,1,2):
    for bits in ((0,0,0),(0,0,1),(0,1,0),(0,1,1),(1,0,0),(1,0,1),(1,1,0),(1,1,1)):
        helper(dict(helper='evaluateVariant',value=dict(raw,mode=mode,key0=bits[0],key1=bits[1],key2=bits[2]),prefix='Observed'))
helper(dict(helper='evaluateVariant',value=dict(raw,q=-0.0,query00=-0.0),prefix='Signed'))
helper(dict(helper='evaluateVariant',value=raw,prefix='1bad'))
helper(dict(helper='evaluateVariant',value={},prefix='1bad'))
def call(identifier,inputs=None,outputs=None):
    return dict(id=identifier,label='Capture',equation='y=x',explanation='Copy actual operands.',
                inputs=dict(x=-0.0,count=2) if inputs is None else inputs,
                outputs=dict(y=-0.0,count=2) if outputs is None else outputs)
for calls in ([],[call('saved')],[call('same'),call('same')],[call('')],
              [call('Cap'+str(i),{},{}) for i in range(513)]):
    helper(dict(helper='variantTrace',calls=calls))
helper(dict(helper='variantTrace',calls=[call('Order',dict([('beta',1),('10',-0.0),('2',2),('01',3),('0',4),
    ('4294967294',5),('4294967295',6),('-0',7),('1e0',8),('__proto__',-0.0)]),dict(tail=-0.0))]))
helper(dict(helper='variantTrace',calls=[call('_',{},dict(proto__=-0.0,keep=2,proto___=3)),
    call('__proto__',{},dict(x=-0.0))]))
helper(dict(helper='variantTrace',calls=[call('Large',dict(x=10**300,edge=sys.float_info.max,
    odd=2**53+1,spelling=1000000000000000100,z=-0.0),dict(y=-(10**300),count=2,z=-0.0))]))
print(json.dumps(dict(roots=roots,helpers=helpers),allow_nan=False))
`;

it('captures and admits each full root/helper/collector with its own leaves FIRST — SOURCE ONLY, UNRUN', async () => {
  const saved = JSON.parse(await python(['-c', capture, ROOT])) as { roots: Packet[]; helpers: Packet[] };
  for (const packet of [...saved.roots, ...saved.helpers]) await admit(packet);
  // Every numerical/projection/copy assertion below follows whole-record independent admission.
  for (const packet of saved.roots) {
    const record = packet.record as DefinedTextResult;
    if (record.status !== 'defined') continue;
    const state = packet.state as Record<string, number>;
    const tq = state.mode === 0 ? 3 : 2, tk = state.mode === 1 ? 2 : 3;
    const a = state.mode === 1 ? 2 + state.key1 : tq * (state.key0 + state.key1 + state.key2);
    expect(record.steps).toHaveLength(3 + 3 * tq + 4 * tk + 3 * tq * tk);
    expect(record.tensors).toHaveLength(32); expect(Object.keys(record.texts)).toHaveLength(27);
    expect(Object.keys(record.outputs)).toHaveLength(28 + 8 * tq + 12 * tk + 10 * tq * tk + a + 2 * (13 + 2 * tq));
    expect(record.tensors.reduce((n, t) => n + t.values.length, 0)).toBe(45 + 14 * tq + 16 * tk + 11 * tq * tk + 3 * (1 + a));
    const tensor = (name: string) => record.tensors.find(t => t.id === 'variant_' + name)!;
    const aliases = record.steps.flatMap(f => Object.keys(f.outputs).map(k => f.id + '_' + k));
    expect(Object.keys(record.outputs).slice(13 + 2 * tq)).toEqual(aliases);
    for (const frame of record.steps) for (const [key, value] of Object.entries(frame.outputs)) {
      expect(Object.is(record.outputs[frame.id + '_' + key], value)).toBe(true);
    }
    words(tensor('Raw').values.slice(1, 14), Object.values(state).slice(1, 14));
    for (let i = 0; i < tq; i++) for (let d = 0; d < 2; d++) {
      const value = tensor('Output').values[2 * i + d];
      words([record.outputs[`output${i}${d}`], record.outputs[`finish_output${i}${d}`]], [value, value]);
    }
    expect(tensor('Allowed').dtype).toBe('bool'); expect(tensor('Allowed').precision).toBe(0);
    expect(tensor('Scores').values).toHaveLength(tq * tk);
    expect(tensor('WeightedProducts').values).toHaveLength(2 * tq * tk);
    const ids = record.texts.nativeIds as string[], kinds = record.texts.nativeKinds as string[];
    const native = tensor('NativeArguments').values;
    expect(ids).toHaveLength(1 + a); expect(new Set(ids).size).toBe(1 + a);
    expect(kinds).toEqual(['sqrt', ...Array(a).fill('exp')]);
    ids.forEach((id, index) => {
      if (index === 0) {
        words(native.slice(0, 2), [2, record.steps.find(f => f.id === 'variant_scale')!.outputs.divisor]);
      } else {
        const [i, j] = id.slice('variant_exp_'.length).split('_');
        const row = record.steps.find(f => f.id === 'variant_row_' + i)!;
        words(native.slice(2 * index, 2 * index + 2), [row.outputs['shifted' + j], row.outputs['term' + j]]);
      }
    });
    if (state.mode === 2 && Object.is(state.query00, -0) && state.q === 1) {
      words(tensor('Q').values.slice(0, 2), [-0, -0]);
      words(tensor('Scores').values.slice(0, 3), [-0, 0, -0]);
      words(tensor('Maxima').values.slice(0, 1), [0]);
      words(native.slice(2, 8), [-0, 1, 0, 1, -0, 1]);
    }
    if (state.mode === 1 && state.query00 === 1 && state.query01 === 0 && state.query10 === 0
      && state.query11 === 1 && state.q === 1 && state.k === 1 && state.v === 1 && state.key1 === 1) {
      words(tensor('Output').values, [1, 1, .5, 1]);
    }
    for (const [name, gain, copies, zeros] of [
      ['WQ', state.q, [0, 2, 3], [1]], ['WK', state.k, [0, 3], [1, 2]], ['WV', state.v, [0, 1, 3], [2]],
    ] as const) {
      words(copies.map(i => tensor(name).values[i]), copies.map(() => gain));
      words(zeros.map(i => tensor(name).values[i]), zeros.map(() => 0));
    }
    for (const mutate of [
      (p: Packet) => { p.record.tensors[30].values[1] = 0; },
      (p: Packet) => { p.record.texts.nativeIds.pop(); },
      (p: Packet) => { const v = p.record.steps[1].outputs.value; p.record.steps[1].outputs.value = v !== 0 ? 0 : 1; },
    ]) { const changed = structuredClone(packet); mutate(changed); await reject(changed); }
  }
  const traces = saved.helpers.filter(p => (p.state as { helper: string }).helper === 'variantTrace' && !p.record.error);
  const trace = (id: string) => traces.find(p => (p.state as { calls: Array<{ id: string }> }).calls[0]?.id === id)!.record;
  expect(Object.keys(trace('Order').steps[0].inputs)).toEqual(['0', '2', '10', '4294967294', 'beta', '01', '4294967295', '-0', '1e0', '__proto__']);
  expect(Object.keys(trace('_').outputs)).toEqual(['__keep', '__proto___', '__proto___x']);
  words([trace('_').steps[0].outputs.proto__, trace('_').outputs.__proto___x], [-0, -0]);
  words([trace('Large').steps[0].inputs.odd, trace('Large').steps[0].inputs.spelling], [9007199254740992, 1000000000000000100]);
},180_000);

const strictCli = load + String.raw`
raw=dict(c.DEFAULT_IV60);saved=[]
replacement=dict(raw,mode=1,query00=-0.0,q=-0.0,memory21=-4)
for args,incoming,state in (([], '',raw),([json.dumps(replacement)],'',replacement),
                             (['-'],json.dumps(replacement),replacement)):
    status,out,err=invoke(args,incoming)
    assert status==0 and not err
    saved.append(dict(state=state,record=c._parse(out)))
# Incomplete input is complete replacement, never a merge into the defaults.
for text in ('{}','{"q":1}','null','[]','true','0','-0'):
    for args,incoming in (([text],''),(['-'],text)):unavailable(invoke(args,incoming))
for text,code in (('{','INVALID_INPUT'),('{} {}','INVALID_INPUT'),('[] trailing','INVALID_INPUT'),
                  ('{"q":1,"q":2}','INVALID_INPUT'),('{"x":{"a":0,"a":1}}','INVALID_INPUT'),
                  ('NaN','NONFINITE'),('Infinity','NONFINITE'),('-Infinity','NONFINITE'),
                  ('1e309','NONFINITE'),('-1e309','NONFINITE')):
    for args,incoming in (([text],''),(['-'],text)):unavailable(invoke(args,incoming),code)
for args in (['--bad'],['-x'],['{}','{}'],['--self-check','{}'],['-','{}']):
    status,out,err=invoke(args)
    assert status==2 and not out and err=='usage: iv60.py [COMPLETE_JSON_STATE | - | --self-check]\n'
try:c.run(raw)
except TypeError:pass
else:raise AssertionError('run accepted a Python argument.')
limit=sys.get_int_max_str_digits() if hasattr(sys,'get_int_max_str_digits') else None
for digits in (310,5000):
    for sign in ('','-'):
        token=sign+'9'*digits
        for text in (token,'{"q":'+token+'}'):
            unavailable(invoke([text]),reason='JSON integers are limited locally to 309 digits.')
            unavailable(invoke(['-'],text),reason='JSON integers are limited locally to 309 digits.')
assert type(c._parse('9'*309)) is int
bounded='{'+','.join(json.dumps(k)+':'+('9'*309 if k=='q' else json.dumps(v)) for k,v in raw.items())+'}'
unavailable(invoke([bounded]),reason='q must be between -1 and 1.')
assert (sys.get_int_max_str_digits() if hasattr(sys,'get_int_max_str_digits') else None)==limit
# Parser WORD assertions concern transport, not a substitute numerical baseline.
for token in ('-0','-0.0','-0e0'):
    assert word(c._parse(token))==word(-0.0)
    text='{'+','.join(json.dumps(k)+':'+(token if k in tuple(raw)[1:14] else json.dumps(v)) for k,v in raw.items())+'}'
    parsed=c._parse(text)
    status,out,err=invoke(['-'],text)
    assert status==0 and not err
    saved.append(dict(state=parsed,record=c._parse(out)))
original_parse,original_first=c._parse,r._scalar_first
try:
    known=c.NumericalFault('NONFINITE','known parser identity')
    def failing_parse(_text):raise known
    c._parse=failing_parse
    # Inspect fault JSON with stdlib: the parser being injected is intentionally unavailable.
    for args,payload in ((['{}'],''),(['-'],'{}')):
        status,out,err=invoke(args,payload)
        assert status==0 and not err and json.loads(out)==dict(status='unavailable',code=known.code,reason=known.reason)
    for marker in (ValueError('parser'),json.JSONDecodeError('parser JSON','',0),TypeError('parser'),
                   RuntimeError('parser'),MemoryError('parser'),RecursionError('parser'),AssertionError('parser')):
        def failing_parse(_text):raise marker
        c._parse=failing_parse
        identity(marker,lambda:invoke(['{}']));identity(marker,lambda:invoke(['-'],'{}'))
    c._parse=original_parse
    for marker in (OSError('reader'),MemoryError('reader'),RuntimeError('reader')):
        class BrokenInput:
            def read(self):raise marker
        identity(marker,lambda:invoke(['-'],BrokenInput()))
    # Enter unchanged derive/run/router, inject ONLY its private numerical dependency.
    for marker in (ValueError('scalar'),json.JSONDecodeError('scalar JSON','',0),TypeError('scalar'),
                   MemoryError('scalar'),RecursionError('scalar'),AssertionError('scalar')):
        def failing_first(*args):raise marker
        r._scalar_first=failing_first
        for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw))):
            identity(marker,lambda:invoke(args,payload))
    known=c.NumericalFault('NONFINITE','known semantic fault')
    def failing_first(*args):raise known
    r._scalar_first=failing_first
    for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw))):
        unavailable(invoke(args,payload),known.code,known.reason)
finally:c._parse=original_parse;r._scalar_first=original_first
# The standard parser translates its own JSONDecodeError, not arbitrary parser exceptions.
original_loads=json.loads
try:
    marker=MemoryError('json.loads identity')
    def broken_loads(*args,**kwargs):raise marker
    json.loads=broken_loads
    identity(marker,lambda:c._parse('{}'))
finally:json.loads=original_loads
print(json.dumps(saved,allow_nan=False))
`;
it('keeps strict zeroarg/default/replacement/stdin/parser/error boundaries — SOURCE ONLY, UNRUN', async () => {
  const saved = JSON.parse(await python(['-c', strictCli, ROOT])) as Packet[];
  for (const packet of saved) await admit(packet);
  for (const packet of saved) {
    const state = packet.state as Record<string, number>, record = packet.record as DefinedTextResult;
    const keys = Object.keys(state);
    expect(Object.keys(record.steps[0].inputs)).toEqual(keys);
    keys.slice(1, 14).forEach((key, index) => {
      words([record.steps[0].inputs[key], record.steps[0].outputs[key], record.outputs['variant_setup_' + key],
        record.tensors[0].values[index + 1]], Array(4).fill(state[key]));
    });
  }
});

const checkNames = ['check_mechanism', 'check_boundaries', 'check_closure', 'check_public_binding',
  'check_copies', 'check_capture_callbacks', 'check_cli'];
const profilePrelude = String.raw`
import sys
from pathlib import Path
root=Path(sys.argv[1]).resolve();project_files=set();calls=[];edges=[]
# shortcut: frozen filename mappings only, restore per-call resolution if resolver/symlink writers enter this window.
observer_cwd=Path.cwd();resolved_filenames={}
def profile(frame,event,arg):
    if event!='call':return
    filename=frame.f_code.co_filename
    if filename not in resolved_filenames:
        path=Path(filename)
        resolved_filenames[filename]=path.resolve() if path.is_absolute() else None
    path=resolved_filenames[filename]
    if path is not None and root in path.parents:
        project_files.add(path);calls.append(frame.f_code)
        edges.append((frame.f_back.f_code if frame.f_back else None,frame.f_code))
previous=sys.getprofile();before_path=list(sys.path);sys.setprofile(profile)
`;
const closure = profilePrelude + load + String.raw`
import ast,inspect
from types import CodeType
rp=cp.with_name('variants_reference.py');sp=cp.with_name('decoder_reference.py')
expected=json.loads(sys.stdin.read())
try:
    assert sys.path==before_path
    assert {Path(module.__file__).resolve() for module in (c,r,s)}=={cp,rp,sp}
    assert r.__name__=='_book_iv_p15_variants_reference' and s.__name__=='_book_iv_p15_decoder_reference'
    assert sys.modules[r.__name__] is r and sys.modules[s.__name__] is s
    assert c._load_reference() is r and r._load_support() is s
    assert c.DEFAULT_IV60 is r.DEFAULT_IV60 and c.NumericalFault is r.NumericalFault is s.NumericalFault
    assert r._freeze is s._freeze and r._capture_record is s._capture_record and r._prefix is s._prefix
    assert c.variant_trace is r.variant_trace is s.decoder_trace
    for name in ('variant_state','variant_trace','evaluate_variant','derive_iv60'):
        assert getattr(c,name) is getattr(r,name) and getattr(c,name).__code__ is getattr(r,name).__code__
    observer=c.variant_trace()
    assert type(observer) is s._PublicTrace and observer.add.__func__ is s._PublicTrace.add
    assert s.NumericalFault.__module__==s.__name__ and s._PublicTrace.__module__==s.__name__
    assert type(c.DEFAULT_IV60) is s._FrozenDict
    for name in ('__setitem__','__delitem__','clear','pop','popitem','setdefault','update','__ior__'):
        assert getattr(s._FrozenDict,name) is s._FrozenDict._readonly
    for name in ('__setitem__','__delitem__','append','clear','extend','insert','pop','remove','reverse','sort','__iadd__','__imul__'):
        assert getattr(s._FrozenList,name) is s._FrozenList._readonly
    def declared(function,module,path,arity):
        assert inspect.isfunction(function) and function.__module__==module.__name__
        assert function.__globals__ is vars(module) and Path(function.__code__.co_filename).resolve()==path
        assert function.__code__.co_argcount==arity and function.__code__.co_kwonlyargcount==0
    entry_arities=dict(_load_reference=0,run=0,_pairs=1,_integer=1,_float=1,_constant=1,_parse=1,
                      _fault_record=1,_dispatch_cli=2,_cli=4,check_cli=0,check_self=0)
    helper_arities=dict(_load_support=0,variant_state=1,_preflight=2,_finite=2,_max_word=2,_scalar_first=2,
                       evaluate_variant=3,_tensor=6,_bind_variant=3,derive_iv60=1,_fault_record=1,_require=2,
                       _explicit_checks_only=0,_expect_fault=3,_word=1,_same=2,
                       check_mechanism=0,check_boundaries=0,check_closure=0,check_public_binding=0,
                       check_copies=0,check_capture_callbacks=0)
    for module,path,arities in ((c,cp,entry_arities),(r,rp,helper_arities)):
        for name,arity in arities.items():declared(getattr(module,name),module,path,arity)
    for function,arity in ((r._ScalarGraph.__init__,1),(r._ScalarGraph.binary,5),(r._ScalarGraph.native,4)):
        declared(function,r,rp,arity)
    for function,arity in ((s.NumericalFault.__init__,3),(s._freeze,1),(s._capture_record,3),(s._prefix,1),
                           (s._numeric,2),(s._trace_entries,1),(s._storage,3),(s.decoder_trace,0),
                           (s._PublicTrace.__init__,1),(s._PublicTrace.__setattr__,3),
                           (s._PublicTrace.__delattr__,2),(s._PublicTrace.add,7)):
        declared(function,s,sp,arity)
    assert tuple(inspect.signature(c.run).parameters)==() and c.run.__defaults__ is None
    assert r._tensor.__defaults__==('float64',) and r._expect_fault.__defaults__==(None,)
    aggregate=c.check_self
    checks=[r.check_mechanism,r.check_boundaries,r.check_closure,r.check_public_binding,
            r.check_copies,r.check_capture_callbacks,c.check_cli]
    assert [f.__name__ for f in checks]==expected
    parameters=[r._scalar_first,r._bind_variant,r._same,r._expect_fault,r._word]
    def codes(code):
        result={code}
        for value in code.co_consts:
            if isinstance(value,CodeType):result.update(codes(value))
        return result
    # Actual nested code objects, including class bodies, lambdas and comprehensions.
    check_codes=set().union(*(codes(f.__code__) for f in [aggregate,*checks,r._explicit_checks_only,
                                                        r._same,r._require,r._expect_fault,r._word]))
    nested={code.co_qualname:code for code in check_codes}
    for name,arity in {
        'check_boundaries.<locals>.Hostile.__getitem__':2,
        'check_boundaries.<locals>.fail_native':4,
        'check_capture_callbacks.<locals>.capture':2,
        'check_capture_callbacks.<locals>.native':4,
        'check_capture_callbacks.<locals>.forbidden':0,
        'check_capture_callbacks.<locals>.Observer.__init__':1,
        'check_capture_callbacks.<locals>.Observer.add':7,
        'check_capture_callbacks.<locals>.FailingObserver.add':7,
        'check_capture_callbacks.<locals>.saved_root':2,
        'check_capture_callbacks.<locals>.Items.__init__':1,
        'check_capture_callbacks.<locals>.Items.items':1,
        'check_capture_callbacks.<locals>.ThrowingItems.items':1,
        'check_capture_callbacks.<locals>.fail_public_native':4,
        'check_cli.<locals>.hidden_check':0,'check_cli.<locals>.fail':1}.items():
        assert nested[name].co_argcount==arity
        assert Path(nested[name].co_filename).resolve()==(cp if name.startswith('check_cli.') else rp)
    assert any(code.co_name=='<lambda>' for code in check_codes)
    assert any('Observer' in code.co_qualname for code in check_codes)
    check_ids={id(code) for code in check_codes}
    assert not check_ids.intersection(id(code) for code in calls),'Import ran explicit check code.'
    ordinary_start=len(calls)
    raw=dict(c.DEFAULT_IV60)
    c.variant_state(raw);c.variant_state(c.DEFAULT_IV60)
    collector=c.variant_trace();c.evaluate_variant(raw,collector,'Ordinary')
    c.derive_iv60(raw);c.derive_iv60({});c.run();c._parse('{"q":-0}')
    for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw)),(['{}'],''),
                         (['{'],''),(['-'],'{'),(['NaN'],''),(['-Infinity'],''),(['--bad'],'')):
        invoke(args,payload)
    assert not check_ids.intersection(id(code) for code in calls),'Ordinary query ran actual check code.'
    allowed_support=set().union(*(codes(f.__code__) for f in (s._freeze,s._capture_record,s._prefix,s._storage,
        s.decoder_trace,s._PublicTrace.__init__,s._PublicTrace.add,s._trace_entries,s._numeric,
        s.NumericalFault.__init__)))
    actual_support={code for code in calls[ordinary_start:] if resolved_filenames[code.co_filename]==sp}
    assert actual_support and actual_support<=allowed_support,'Old59 task/block/attention/head/check execution.'
    trees={c:ast.parse(cp.read_text()),r:ast.parse(rp.read_text()),s:ast.parse(sp.read_text())}
    assert not any(isinstance(n,ast.Attribute) and isinstance(n.value,ast.Name) and n.value.id=='sys'
        and n.attr in ('path','set_int_max_str_digits') for module in (c,r) for n in ast.walk(trees[module]))
    nodes={module:{node.name:node for node in tree.body if isinstance(node,ast.FunctionDef)} for module,tree in trees.items()}
    def target(call):
        f=call.func
        if isinstance(f,ast.Name):return f.id
        if isinstance(f,ast.Attribute) and isinstance(f.value,ast.Name) and f.value.id=='_reference':return f.attr
        return None
    assert [name for name in nodes[r] if name.startswith('check_')]==expected[:-1]
    assert [name for name in nodes[c] if name.startswith('check_')]==['check_cli','check_self']
    direct=[statement.value for statement in nodes[c]['check_self'].body
            if isinstance(statement,ast.Expr) and isinstance(statement.value,ast.Call)]
    assert [target(call) for call in direct]==['_explicit_checks_only',*expected]
    assert all(not call.args and not call.keywords for call in direct)
    static_edges=[]
    for module in (c,r):
        for name,node in nodes[module].items():
            for call in ast.walk(node):
                if isinstance(call,ast.Call) and target(call) in ('check_self',*expected):
                    static_edges.append((name,target(call)))
    assert sorted(static_edges)==sorted([('_dispatch_cli','check_self'),*[('check_self',name) for name in expected]])
    # The real dispatcher selects explicit checks BEFORE entering its known-fault try.
    dispatch=nodes[c]['_dispatch_cli'];check_branch=next(n for n in dispatch.body if isinstance(n,ast.If)
        and any(isinstance(call,ast.Call) and target(call)=='check_self' for call in ast.walk(n)))
    assert dispatch.body.index(check_branch)<next(i for i,n in enumerate(dispatch.body) if isinstance(n,ast.Try))
    assert isinstance(check_branch.test,ast.Compare) and ast.literal_eval(check_branch.test.comparators[0])==['--self-check']
    for module,name in [(c,'check_self'),(c,'check_cli'),*[(r,name) for name in expected[:-1]]]:
        node=nodes[module][name];first=node.body[0]
        assert isinstance(first,ast.Expr) and target(first.value)=='_explicit_checks_only'
    guard=nodes[r]['_explicit_checks_only'].body[0]
    assert isinstance(guard,ast.If) and isinstance(guard.test,ast.UnaryOp) and isinstance(guard.test.op,ast.Not)
    assert isinstance(guard.test.operand,ast.Name) and guard.test.operand.id=='__debug__'
    assert isinstance(guard.body[0],ast.Raise) and isinstance(guard.body[0].exc,ast.Call)
    assert guard.body[0].exc.func.id=='RuntimeError'
    assert not any(isinstance(n,ast.Assert) for module in (c,r) for n in ast.walk(trees[module]))
    # Shared collector's TWO real once-items call sites and six-field frame constructor.
    cls=next(n for n in trees[s].body if isinstance(n,ast.ClassDef) and n.name=='_PublicTrace')
    add=next(n for n in cls.body if isinstance(n,ast.FunctionDef) and n.name=='add')
    entry_calls=[n for n in ast.walk(add) if isinstance(n,ast.Call) and target(n)=='_trace_entries']
    assert len(entry_calls)==2 and all(len(n.args)==1 and not n.keywords for n in entry_calls)
    # Parameterized copy/native coverage is FINAL actual code, not an old59 helper count.
    for name,required in {'check_mechanism':{'_scalar_first','_word','_max_word'},
                          'check_copies':{'_scalar_first','_bind_variant','evaluate_variant','_same'},
                          'check_capture_callbacks':{'evaluate_variant','_bind_variant','derive_iv60','_same'},
                          'check_public_binding':{'derive_iv60','evaluate_variant','_same','_expect_fault'},
                          'check_boundaries':{'variant_state','_scalar_first','evaluate_variant','_expect_fault'}}.items():
        seen={target(n) for n in ast.walk(nodes[r][name]) if isinstance(n,ast.Call)}
        assert required<=seen,(name,required-seen)
    calls.clear();edges.clear()
    status,out,err=invoke(['--self-check'])
    assert status==0 and not err and json.loads(out)=='Explicit IV60 checks completed.'
    terminals=[aggregate,*checks];terminal_ids={id(f.__code__) for f in terminals}
    terminal_edges=[(parent,child) for parent,child in edges if id(child) in terminal_ids]
    expected_edges=[(c._dispatch_cli.__code__,aggregate.__code__),*[(aggregate.__code__,f.__code__) for f in checks]]
    assert len(terminal_edges)==len(expected_edges)
    assert all(parent is ep and child is ec for (parent,child),(ep,ec) in zip(terminal_edges,expected_edges))
    assert [code.co_name for code in calls if id(code) in terminal_ids]==['check_self',*expected]
    guards=[parent for parent,child in edges if child is r._explicit_checks_only.__code__]
    assert len(guards)==len(terminals) and all(parent is f.__code__ for parent,f in zip(guards,terminals))
    for function in parameters:
        parents=[parent for parent,child in edges if child is function.__code__]
        assert parents,(function.__name__,'actual parameterized helper never reached')
    # Native-copy checker is check_copies itself; it reaches the original graph/binder/comparer.
    for parent,child in ((r.check_copies,r._scalar_first),(r.check_copies,r._bind_variant),
                         (r.check_copies,r._same),(r.check_capture_callbacks,r._bind_variant)):
        assert any(p is parent.__code__ and q is child.__code__ for p,q in edges)
    permitted_checks=allowed_support|set().union(*(codes(f.__code__) for f in (
        s._FrozenDict._readonly,s._FrozenList._readonly,s._PublicTrace.__setattr__,s._PublicTrace.__delattr__)))
    permitted_ids={id(code) for code in permitted_checks}
    assert all(id(code) in permitted_ids for code in calls if resolved_filenames[code.co_filename]==sp), 'Old59 task used as new check proof.'
    assert c.check_self is aggregate and checks==[r.check_mechanism,r.check_boundaries,r.check_closure,
        r.check_public_binding,r.check_copies,r.check_capture_callbacks,c.check_cli]
    assert project_files=={cp,rp,sp},sorted(str(p) for p in project_files)
    metadata=[dict(name=f.__name__,module=f.__module__,file=str(Path(f.__code__.co_filename).relative_to(root)),
                   arity=f.__code__.co_argcount) for f in terminals]
finally:sys.setprofile(previous)
assert Path.cwd()==observer_cwd,'Canonical observer cwd changed.'
for filename,resolved_path in resolved_filenames.items():
    path=Path(filename)
    assert (path.resolve() if path.is_absolute() else None)==resolved_path,('Canonical observer filename changed.',filename)
print(json.dumps(dict(projectFiles=sorted(str(p.relative_to(root)) for p in project_files),
                     checks=expected,metadata=metadata)))
`;
it('binds exact closure3, cached declaring identities and FINAL real AST/code/profile graph — SOURCE ONLY, UNRUN', async () => {
  const folder = mkdtempSync(resolve(tmpdir(), 'book-iv60-canonical-'));
  try {
    for (const name of ['iv60.py', 'variants_reference.py', 'decoder_reference.py', 'iv59.py', 'variants_authority.py']) {
      writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd imported")\n');
    }
    const report = JSON.parse(await python(['-c', closure, ROOT], transport(checkNames), folder));
    expect(report.projectFiles).toEqual(['code/python/p15/decoder_reference.py', 'code/python/p15/iv60.py', 'code/python/p15/variants_reference.py']);
    expect(report.checks).toEqual(checkNames);
    expect(report.metadata).toEqual(['check_self', ...checkNames].map(name => ({ name,
      module: ['check_self', 'check_cli'].includes(name) ? '_iv60_h_canonical' : '_book_iv_p15_variants_reference',
      file: `code/python/p15/${['check_self', 'check_cli'].includes(name) ? 'iv60' : 'variants_reference'}.py`, arity: 0 })));
    const record = JSON.parse(await python([canonical], undefined, folder));
    await admit({ state: record.steps[0].inputs, record });
  } finally { rmSync(folder, { recursive: true, force: true }); }
},60_000);

const realFailures = load + String.raw`
run,cli,dispatch,aggregate,first=c.run,c._cli,c._dispatch_cli,c.check_self,r.check_mechanism
scalar=r._scalar_first
try:
    for marker in (c.NumericalFault('NONFINITE','explicit known numerical'),
                   c.NumericalFault('INVALID_INPUT','explicit known semantic'),
                   json.JSONDecodeError('explicit parser','',0),ValueError('explicit value'),
                   TypeError('explicit programmer'),RuntimeError('explicit unknown'),MemoryError('explicit resource'),
                   RecursionError('explicit recursion'),OSError('explicit IO'),AssertionError('explicit assertion')):
        reached=[]
        def failing_first(*args):
            frame=sys._getframe(1)
            assert frame.f_code is first.__code__ and frame.f_back.f_code is aggregate.__code__
            assert frame.f_back.f_back.f_code is dispatch.__code__
            assert frame.f_back.f_back.f_back.f_code is cli.__code__
            reached.append('inside unchanged real first check')
            raise marker
        r._scalar_first=failing_first
        identity(marker,lambda:invoke(['--self-check']))
        assert reached==['inside unchanged real first check']
        assert (c.run,c._cli,c._dispatch_cli,c.check_self,r.check_mechanism)==(run,cli,dispatch,aggregate,first)
    # Trigger an actual explicit _require branch INSIDE the real first check.
    observed=[]
    def corrupted_first(*args):
        m,stored=scalar(*args)
        return dict(m,tq=99),stored
    def observe_exception(frame,event,arg):
        if event=='exception' and frame.f_code is first.__code__ and isinstance(arg[1],AssertionError):
            observed.append(arg[1])
        return observe_exception
    r._scalar_first=corrupted_first
    previous=sys.gettrace()
    try:
        sys.settrace(observe_exception)
        try:invoke(['--self-check'])
        except AssertionError as caught:assert len(observed)==1 and caught is observed[0]
        else:raise AssertionError('Real first-check assertion did not escape.')
    finally:sys.settrace(previous)
    assert (c.run,c._cli,c._dispatch_cli,c.check_self,r.check_mechanism)==(run,cli,dispatch,aggregate,first)
finally:r._scalar_first=scalar
print('unchanged CLI/run/aggregate/first-check exception identities preserved')
`;
it('injects known/parser/programmer/resource/assertion failures INSIDE the unchanged real first check — SOURCE ONLY, UNRUN', async () => {
  expect(await python(['-c', realFailures, ROOT])).toBe('unchanged CLI/run/aggregate/first-check exception identities preserved');
});

// This script intentionally has no assert statements: its guards must survive -O.
const optimized = load.slice(0, load.indexOf('\ndef invoke('))
  .replace("if not __debug__:raise RuntimeError('Harness assertions require ordinary Python.')", '') + String.raw`
if __debug__:raise RuntimeError('This case requires -O.')
def invoke(args):
    out,err=io.StringIO(),io.StringIO()
    return c._cli(args,io.StringIO(),out,err),out.getvalue(),err.getvalue()
def require(condition,reason):
    if not condition:raise AssertionError(reason)
def fails(kind,action):
    try:action()
    except kind:return
    raise AssertionError('Required optimized refusal/grade was removed.')
scalar=r._scalar_first
visits=[]
def forbidden(*args):
    visits.append('numerical graph reached before explicit refusal')
    raise AssertionError('Explicit optimized guard came too late.')
r._scalar_first=forbidden
try:
    for action in (r._explicit_checks_only,c.check_self,c.check_cli,r.check_mechanism,r.check_boundaries,
                   r.check_closure,r.check_public_binding,r.check_copies,r.check_capture_callbacks,
                   lambda:invoke(['--self-check'])):
        try:action()
        except RuntimeError as caught:require(str(caught)=='Explicit IV60 checks refuse Python -O.','Refusal reason changed.')
        else:raise AssertionError('Optimized explicit check did not refuse.')
    require(not visits,'Explicit guard failed to precede graph work.')
finally:r._scalar_first=scalar
fails(AssertionError,lambda:r._require(False,'real grade'))
fails(AssertionError,lambda:r._same(0.0,-0.0))
require(c.derive_iv60({})['status']=='unavailable','Optimized raw grading disappeared.')
saved=[]
for mode in (0,1,2):
    state=dict(c.DEFAULT_IV60,mode=mode,query00=-0.0,q=-0.0)
    saved.append(dict(state=state,record=c.derive_iv60(state)))
print(json.dumps(saved,allow_nan=False))
`;
it('refuses ALL explicit canonical checks under -O while ordinary grading and whole admission stay active — SOURCE ONLY, UNRUN', async () => {
  const saved = JSON.parse(await python(['-O', '-c', optimized, ROOT])) as Packet[];
  for (const packet of saved) await admit(packet);
  for (const packet of saved) {
    const report = JSON.parse(await python(['-O', authority, '--verify', '-'], transport(packet)));
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
    expect(report).toEqual({ status: 'verified', chapter: 'IV-60', scope: 'complete-ordered-public-record',
      frames: packet.record.steps.length, tensors: packet.record.tensors.length,
      outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length });
    const changed = structuredClone(packet);
    changed.record.tensors[30].values[1] = 0;
    const refused = await launch(['-O', authority, '--verify', '-'], transport(changed));
    expect(refused.error).toBeUndefined(); expect(refused.status, refused.stderr).toBe(1); expect(refused.stderr).toBe('');
    const failure = JSON.parse(refused.stdout);
    expect(Object.keys(failure)).toEqual(['status', 'chapter', 'code', 'reason']);
    expect(failure.status).toBe('verification-failed'); expect(failure.chapter).toBe('IV-60');
  }
});

const suppliedHooks = String.raw`
import importlib.util,inspect,json,sys
from pathlib import Path
if not __debug__:raise RuntimeError('Supplied-baseline probes require ordinary Python.')
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();path=root/'oracle/p15/iv60_exact.py'
spec=importlib.util.spec_from_file_location('_iv60_h_supplied',path)
entry=importlib.util.module_from_spec(spec);spec.loader.exec_module(entry)
a=entry._authority();packet=entry._decode(sys.stdin.read(),a)
for name,arity,parameters in (('check_whole_binding',2,('state','record')),
                              ('check_public_mutation',3,('state','record','mutate'))):
    function=getattr(a,name)
    assert function.__module__==a.__name__ and function.__globals__ is vars(a)
    assert Path(function.__code__.co_filename).resolve()==path.with_name('variants_authority.py')
    assert function.__code__.co_argcount==arity and tuple(inspect.signature(function).parameters)==parameters
    assert function.__defaults__ is None
# These SAME supplied actual baselines were already independently admitted by --verify.
report=a.check_whole_binding(packet['state'],packet['record'])
callback=[]
def mutate(record):
    callback.append(True)
    if 'status' in record and record['status']=='defined':
        value=record['tensors'][30]['values'][1];record['tensors'][30]['values'][1]=0 if value!=0 else 1
    elif 'result' in record:
        value=record['result']['natives'][0]['output'];record['result']['natives'][0]['output']=0 if value!=0 else 1
    else:record['__extra__']=0
original=json.dumps(packet,allow_nan=False)
a.check_public_mutation(packet['state'],packet['record'],mutate)
assert callback==[True] and json.dumps(packet,allow_nan=False)==original
# An INVALID supplied whole baseline must fail before deepcopy or callback.
from copy import deepcopy
bad=deepcopy(packet['record']);bad['__extra__']=0
import copy
original_copy=copy.deepcopy
marker=AssertionError('deepcopy ran before rejecting invalid supplied actual baseline')
def forbidden_copy(*args,**kwargs):raise marker
def forbidden_callback(*args):raise AssertionError('callback ran before baseline admission')
copy.deepcopy=forbidden_copy
try:
    for action in (lambda:a.check_whole_binding(packet['state'],bad),
                   lambda:a.check_public_mutation(packet['state'],bad,forbidden_callback)):
        try:action()
        except a.Fault:pass
        else:raise AssertionError('Invalid supplied baseline accepted.')
finally:copy.deepcopy=original_copy
print(json.dumps(report,allow_nan=False))
`;
it('uses supplied-complete-baseline-FIRST hooks before clone/callback, with no generated substitute — SOURCE ONLY, UNRUN', async () => {
  const saved = JSON.parse(await python(['-c', capture, ROOT])) as { roots: Packet[]; helpers: Packet[] };
  const selected = [saved.roots.find(p => p.record.status === 'defined')!,
    ...['DEFAULT_IV60', 'variantState', 'evaluateVariant', 'variantTrace'].map(helper => saved.helpers.find(p => {
      const state = p.state as { helper: string; calls?: Array<{ id: string }> };
      return state.helper === helper && !p.record.error && (helper !== 'variantTrace' || state.calls?.[0]?.id === 'Large');
    })!), saved.helpers.find(p => p.record.error && 'trace' in p.record)!];
  const reports = [];
  for (const packet of selected) reports.push(await admit(packet));
  for (const [index, packet] of selected.entries()) {
    const actual = JSON.parse(await python(['-c', suppliedHooks, ROOT], transport(packet)));
    const expected = reports[index];
    expect(actual).toEqual(expected); expect(Object.keys(actual)).toEqual(Object.keys(expected));
  }
});

const observerCapture = load + String.raw`
raw=dict(c.DEFAULT_IV60,query00=-0.0);before=dict(raw)
original_first,original_native=r._scalar_first,r._ScalarGraph.native
events=[];captures=[]
def first(value,prefix):
    events.append('capture:start')
    captured=original_first(value,prefix);captures.append(captured)
    events.append('capture:complete');return captured
def native(self,identifier,kind,argument):
    events.append('native:'+kind)
    return original_native(self,identifier,kind,argument)
class Observer:
    def __init__(self):self.trace=c.variant_trace()
    def add(self,*args):
        events.append('callback:'+args[0]);return self.trace.add(*args)
r._scalar_first=first;r._ScalarGraph.native=native
try:
    observer=Observer();result=c.evaluate_variant(raw,observer,'Timing')
finally:r._scalar_first=original_first;r._ScalarGraph.native=original_native
packet=dict(state=dict(helper='evaluateVariant',value=before,prefix='Timing'),
            record=dict(result=result,trace=dict(outputs=observer.trace.outputs,steps=observer.trace.steps)))
# Probe ordinary mutation refusal and source detachment AFTER saving the actual result.
raw['query00']=3;raw['q']=0
frozen=[]
for target,key,value in ((result,'output',None),(result['state'],'q',0),(result['output'],'precision',0),
                         (result['output']['values'],0,99),(observer.trace.steps[0]['inputs'],'query00',3)):
    try:target[key]=value
    except TypeError:frozen.append(True)
    else:frozen.append(False)
class Items:
    def __init__(self,value):self.value=value;self.visits=0
    def items(self):self.visits+=1;return [('2',self.value),('0',1.0),('named',2.0)]
inputs,outputs=Items(-0.0),Items(2.0)
collector=c.variant_trace();collector.add('Once','Capture','y=x','Capture each trusted items once.',inputs,outputs)
trace_selector=dict(helper='variantTrace',calls=[dict(id='Once',label='Capture',equation='y=x',
    explanation='Capture each trusted items once.',inputs=dict([('2',-0.0),('0',1.0),('named',2.0)]),
    outputs=dict([('2',2.0),('0',1.0),('named',2.0)]))])
trace_packet=dict(state=trace_selector,record=dict(outputs=collector.outputs,steps=collector.steps))
inputs.value=9;outputs.value=8
# Exact empty-row preflight preserves existing collector, including IDs, before native/trace work.
pre=r._freeze(dict(outputs=collector.outputs,steps=collector.steps,ids=sorted(collector._ids)))
marker=MemoryError('native must not run before mask preflight')
def forbidden(*args):raise marker
r._ScalarGraph.native=forbidden
try:
    try:c.evaluate_variant(dict(c.DEFAULT_IV60,mode=1,key0=0),collector,'Valid')
    except c.NumericalFault as error:preflight=dict(code=error.code,reason=error.reason)
    else:raise AssertionError('Empty row accepted.')
finally:r._ScalarGraph.native=original_native
post=r._freeze(dict(outputs=collector.outputs,steps=collector.steps,ids=sorted(collector._ids)))
print(json.dumps(dict(packet=packet,tracePacket=trace_packet,events=events,captureCount=len(captures),
    alias=result['output'] is result['tensors'][29],frozen=frozen,itemsVisits=[inputs.visits,outputs.visits],
    preflight=preflight,unchanged=pre==post),allow_nan=False))
`;
it('binds frozen detachment, trusted once-items and callbacks AFTER complete private capture — SOURCE ONLY, UNRUN', async () => {
  const saved = JSON.parse(await python(['-c', observerCapture, ROOT]));
  await admit(saved.packet); await admit(saved.tracePacket);
  expect(saved.captureCount).toBe(1); expect(saved.alias).toBe(true); expect(saved.frozen).toEqual(Array(5).fill(true));
  expect(saved.itemsVisits).toEqual([1, 1]);
  expect(saved.events.slice(0, 9)).toEqual(['capture:start', 'native:sqrt', ...Array(6).fill('native:exp'), 'capture:complete']);
  expect(saved.events.slice(9)).toEqual(saved.packet.record.trace.steps.map((f: { id: string }) => 'callback:' + f.id));
  words([saved.packet.record.result.state.query00, saved.packet.record.trace.steps[0].inputs.query00,
    saved.tracePacket.record.steps[0].inputs['2']], [-0, -0, -0]);
  expect(saved.preflight).toEqual({ code: 'FULLY_MASKED_ROW', reason: 'This query has no allowed keys; no probability distribution exists.' });
  expect(saved.unchanged).toBe(true);
});

const loaders = load + String.raw`
from importlib.machinery import ModuleSpec
from types import ModuleType
from unittest.mock import patch
for owner,loader,key,path in ((c,c._load_reference,'_book_iv_p15_variants_reference',cp.with_name('variants_reference.py')),
                              (r,r._load_support,'_book_iv_p15_decoder_reference',cp.with_name('decoder_reference.py'))):
    actual=loader();assert sys.modules[key] is actual
    collision=ModuleType('wrong_path');collision.__file__=str(cp)
    with patch.dict(sys.modules,{key:collision}):
        try:loader()
        except ImportError:pass
        else:raise AssertionError('Wrong cached filename accepted.')
    marker=MemoryError('loader failure identity')
    class BrokenLoader:
        def create_module(self,spec):return None
        def exec_module(self,module):raise marker
    with patch.dict(sys.modules):
        del sys.modules[key]
        broken=ModuleSpec(key,BrokenLoader(),origin=str(path))
        with patch.object(importlib.util,'spec_from_file_location',return_value=broken):
            identity(marker,loader)
        assert key not in sys.modules,'Failed cache was not rolled back.'
    assert loader() is actual and sys.modules[key] is actual
print('file-relative cached identity and failure rollback preserved')
`;
it('rejects cached path collisions and rolls back only its failed dependency identity — SOURCE ONLY, UNRUN', async () => {
  expect(await python(['-c', loaders, ROOT])).toBe('file-relative cached identity and failure rollback preserved');
});
