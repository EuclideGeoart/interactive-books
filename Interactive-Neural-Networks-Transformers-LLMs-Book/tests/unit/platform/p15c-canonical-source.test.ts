// SOURCE ONLY — all imports, subprocesses, AST/profile, numerical work and checks UNRUN.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { transport } from '../p13/float_support';
import { DEFAULT_IV61, deriveIV61 } from '../../../src/parts/p15/model/iv61';
import { evaluateGrouped, groupState, groupTrace } from '../../../src/parts/p15/model/grouped';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { NumericalFault } from '../../../src/platform/numerics';

const canonical = resolve(ROOT, 'code/python/p15/iv61.py');
const authority = resolve(ROOT, 'oracle/p15/iv61_exact.py');
type Packet = { state: any; record: any };
const load = String.raw`
import importlib.util,io,json,struct,sys
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p15/iv61.py'
spec=importlib.util.spec_from_file_location('_iv61_h_canonical',cp)
c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
r=c._reference;s=r._support

def invoke(args,payload=''):
    from contextlib import redirect_stdout,redirect_stderr
    from unittest.mock import patch
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'argv',[str(cp)]+args),patch.object(sys,'stdin',io.StringIO(payload)),redirect_stdout(out),redirect_stderr(err):
        status=c.run()
    return status,out.getvalue(),err.getvalue()
def identity(marker,action):
    try:action()
    except BaseException as caught:
        if caught is not marker:raise AssertionError('Exception identity changed.') from caught
    else:raise AssertionError('Exception swallowed.')
def word(value):return struct.pack('>d',value)
`;

async function admit(packet: Packet, optimized = false) {
  const report = JSON.parse(await python([...(optimized ? ['-O'] : []), authority, '--verify', '-'], transport(packet)));
  const helperKeys: Record<string, string[]> = { DEFAULT_IV61: ['helper'], groupState: ['helper', 'value'],
    evaluateGrouped: ['helper', 'value', 'prefix'], groupTrace: ['helper', 'calls'] };
  const candidate = packet.state?.helper;
  const helper = typeof candidate === 'string' && Object.hasOwn(helperKeys, candidate)
    && Object.keys(packet.state).length === helperKeys[candidate].length
    && helperKeys[candidate].every(key => Object.hasOwn(packet.state, key)) ? candidate : undefined;
  const expected = helper && ['DEFAULT_IV61', 'groupState', 'evaluateGrouped', 'groupTrace'].includes(helper)
    ? packet.record.error
      ? { status: 'verified-expected-helper-fault', chapter: 'IV-61', scope: 'complete-captured-helper-fault', code: packet.record.error.code }
      : { status: 'verified-helper', chapter: 'IV-61', scope: 'complete-ordered-public-helper', helper }
    : packet.record.status === 'unavailable'
      ? { status: 'verified-expected-fault', chapter: 'IV-61', scope: 'complete-unavailable-record', code: packet.record.code }
      : { status: 'verified', chapter: 'IV-61', scope: 'complete-ordered-public-record', frames: packet.record.steps.length,
        tensors: packet.record.tensors.length, outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length };
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
  return report;
}
async function reject(packet: Packet, optimized = false) {
  const result = await launch([...(optimized ? ['-O'] : []), authority, '--verify', '-'], transport(packet));
  expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-61');
  expect(typeof report.code).toBe('string'); expect(typeof report.reason).toBe('string');
}
const capture = load + String.raw`
raw=dict(c.DEFAULT_IV61);roots=[];helpers=[]
for H,K in ((1,1),(2,1),(2,2),(3,1),(3,3),(4,1),(4,2),(4,4)):
    for key1 in (0,1):
        for width in (2,4,8):
            state=dict(raw,Hq=H,Hkv=K,key1=key1,elementBytes=width)
            roots.append(dict(state=state,record=c.derive_iv61(state)))
for patch in (dict(q0=-0.0,q2=-0.0),dict(q0=0.0),dict(k0=0.0),dict(v0=0.0),
              {key:0.0 for key in tuple(raw)[3:15]},
              dict(Hq=1,Hkv=1,q3=-0.0,k3=-0.0,v3=-0.0),dict(q1=-1,k1=-1,v1=-1),
              dict(Hq=3,Hkv=2),dict(key0=0),dict(key0=-0.0),dict(Hq=1,Hkv=1,q3=2)):
    state=dict(raw,**patch);roots.append(dict(state=state,record=c.derive_iv61(state)))
roots.append(dict(state={},record=c.derive_iv61({})))
for state in (dict(raw,helper='DEFAULT_IV61'),dict(helper='DEFAULT_IV61',extra=0)):
    roots.append(dict(state=state,record=c.derive_iv61(state)))
def helper(selector):
    name=selector['helper'];trace=c.group_trace() if name in ('evaluateGrouped','groupTrace') else None
    try:
        if name=='DEFAULT_IV61':record=c.DEFAULT_IV61
        elif name=='groupState':record=c.group_state(selector['value'])
        elif name=='evaluateGrouped':
            result=c.evaluate_grouped(selector['value'],trace,selector['prefix'])
            record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
        elif name=='groupTrace':
            for call in selector['calls']:
                trace.add(*(call[key] for key in ('id','label','equation','explanation','inputs','outputs')))
            record=dict(outputs=trace.outputs,steps=trace.steps)
        else:raise AssertionError('Unknown harness selector.')
    except c.NumericalFault as fault:
        if not c._known(fault):raise
        record=dict(error=dict(code=fault.code,reason=fault.reason))
        if trace is not None:record['trace']=dict(outputs=trace.outputs,steps=trace.steps)
    helpers.append(dict(state=selector,record=record))
helper(dict(helper='DEFAULT_IV61'))
for value in (raw,dict(raw,q0=-0.0,q3=-0.0),dict(raw,key0=-0.0),{},dict(raw,Hq=1,Hkv=1,v3=2),dict(raw,q0=True)):
    helper(dict(helper='groupState',value=value))
for packet in roots:
    helper(dict(helper='evaluateGrouped',value=packet['state'],prefix='Observed'))
for value,prefix in ((raw,'1bad'),(dict(raw,key0=0),'!'),({},'!')):
    helper(dict(helper='evaluateGrouped',value=value,prefix=prefix))
def call(identifier,inputs=None,outputs=None):
    return dict(id=identifier,label='Capture',equation='y=x',explanation='Copy supplied operands.',
                inputs=dict(x=-0.0,count=2) if inputs is None else inputs,
                outputs=dict(y=-0.0,count=2) if outputs is None else outputs)
for calls in ([],[call('saved')],[call('same'),call('same')],[call('')],
              [call('Cap'+str(i),{},{}) for i in range(513)],
              [call('bad',dict(x=True),{})],
              [call('Order',dict([('beta',1),('10',-0.0),('2',2),('01',3),('0',4),
                  ('4294967294',5),('4294967295',6),('-0',7),('1e0',8),('__proto__',-0.0)]),{})],
              [call('_',{},dict(proto__=-0.0,keep=2)),call('a',{},dict(b_c=-0.0)),call('a_b',{},dict(c=1))],
              [call('Large',dict(x=10**300,edge=sys.float_info.max,odd=2**53+1,
                  spelling=1000000000000000100,z=-0.0),dict(y=-(10**300),z=-0.0))]):
    helper(dict(helper='groupTrace',calls=calls))
print(json.dumps(dict(roots=roots,helpers=helpers),allow_nan=False))
`;
function tsHelper(selector: any): Packet {
  const { helper, value, prefix, calls } = selector;
  const trace = helper === 'evaluateGrouped' || helper === 'groupTrace' ? groupTrace() : undefined;
  let record: any;
  try {
    if (helper === 'DEFAULT_IV61') record = DEFAULT_IV61;
    else if (helper === 'groupState') record = groupState(value);
    else if (helper === 'evaluateGrouped') record = { result: evaluateGrouped(value, trace!, prefix), trace: { outputs: trace!.outputs, steps: trace!.steps } };
    else if (helper === 'groupTrace') {
      for (const call of calls) trace!.add(call.id, call.label, call.equation, call.explanation, call.inputs, call.outputs);
      record = { outputs: trace!.outputs, steps: trace!.steps };
    } else throw new Error('Unknown harness selector.');
  } catch (fault) {
    if (!(fault instanceof NumericalFault)) throw fault;
    record = { error: { code: fault.code, reason: fault.message }, ...(trace ? { trace: { outputs: trace.outputs, steps: trace.steps } } : {}) };
  }
  return { state: selector, record };
}
let saved: { canonical: { roots: Packet[]; helpers: Packet[] }; ts: { roots: Packet[]; helpers: Packet[] } } | undefined;
async function admittedCaptures() {
  if (saved) return saved;
  const captured = JSON.parse(await python(['-B', '-c', capture, ROOT])) as { roots: Packet[]; helpers: Packet[] };
  const ts = { roots: captured.roots.map(({ state }) => ({ state, record: deriveIV61(state) })),
    helpers: captured.helpers.map(({ state }) => tsHelper(state)) };
  // Keep BOTH actual producers, each with its own native leaves. No backend word-parity assertion.
  for (const packet of [...captured.roots, ...captured.helpers, ...ts.roots, ...ts.helpers]) await admit(packet);
  saved = { canonical: captured, ts };
  return saved;
}
function words(actual: number[], expected: number[]) {
  expect(actual.length).toBe(expected.length);
  actual.forEach((value, i) => expect(Object.is(value, expected[i]), `WORD ${i}`).toBe(true));
}
it('captures actual roots ONCE and independently admits full canonical/TS/helper/collector records FIRST — SOURCE ONLY, UNRUN', async () => {
  const captures = await admittedCaptures();
  for (const producer of [captures.canonical, captures.ts]) for (const packet of producer.roots) {
    const { state, record } = packet;
    if (record.status !== 'defined') continue;
    const H = state.Hq, K = state.Hkv, a = H * (2 + state.key1);
    expect(record.steps).toHaveLength(23 * H + 8 * K + 3);
    expect(record.tensors).toHaveLength(28); expect(Object.keys(record.texts)).toHaveLength(20);
    expect(Object.keys(record.outputs)).toHaveLength(35 + (67 + state.key1) * H + 32 * K);
    expect(record.tensors.reduce((n: number, t: any) => n + t.values.length, 0)).toBe(78 + 77 * H + 40 * K + 7 * a);
    const t = (suffix: string) => record.tensors.find((item: any) => item.id === 'grouped_' + suffix);
    expect(t('KCache').shape).toEqual([1, K, 2, 2]); expect(t('VCache').values).toHaveLength(4 * K);
    expect(t('Joined').shape).toEqual([1, 2, 2 * H]);
    expect(record.outputs.logicalBytes).toBe(8 * K * state.elementBytes);
    words(t('Raw').values.slice(3, 15), Object.values(state).slice(3, 15) as number[]);
    expect(Object.keys(record.outputs).slice(14)).toEqual(record.steps.flatMap((frame: any) => Object.keys(frame.outputs).map(key => frame.id + '_' + key)));
    for (const frame of record.steps) for (const [key, value] of Object.entries(frame.outputs))
      expect(Object.is(record.outputs[frame.id + '_' + key], value)).toBe(true);
    for (let h = 0; h < H; h++) for (let i = 0; i < 2; i++) for (let d = 0; d < 2; d++)
      words([t('Joined').values[(i * H + h) * 2 + d]], [t('HeadOutputs').values[(h * 2 + i) * 2 + d]]);
    expect(t('Allowed').dtype).toBe('int32'); expect(t('Allowed').precision).toBe(0);
    for (let n = 0; n < t('Allowed').values.length; n++) if (!t('Allowed').values[n]) {
      words([t('Terms').values[n], t('Probabilities').values[n]], [0, 0]);
      const h = Math.floor(n / 4), i = Math.floor(n / 2) % 2, j = n % 2;
      expect(record.texts.nativeIds).not.toContain(`grouped_exp_${h}_${i}_${j}`);
      expect(record.steps.find((f: any) => f.id === `grouped_row_${h}_${i}`).outputs).not.toHaveProperty('shifted' + j);
    }
    expect(record.texts.nativeIds).toHaveLength(1 + a);
    if (Object.is(state.q0, -0) && state.k0 === 1) words(t('Q').values.slice(0, 4), [-0, -0, -0, -0]);
  }
  for (const producer of [captures.canonical, captures.ts]) {
    const helper = producer.helpers.find(p => p.state.helper === 'evaluateGrouped' && !p.record.error)!;
    expect(helper.record.result.output).toEqual(helper.record.result.tensors[24]);
    const order = producer.helpers.find(p => p.state.calls?.[0]?.id === 'Order')!;
    expect(Object.keys(order.record.steps[0].inputs)).toEqual(['0', '2', '10', '4294967294', 'beta', '01', '4294967295', '-0', '1e0', '__proto__']);
    const collision = producer.helpers.find(p => p.state.calls?.[0]?.id === '_')!;
    expect(Object.hasOwn(collision.record.outputs, '__proto__')).toBe(false);
    expect(collision.record.outputs.a_b_c).toBe(1);
  }
  expect(groupTrace).toBe(decoderTrace);
}, 600_000);

const strictCli = load + String.raw`
if not __debug__:raise RuntimeError('This assertion probe requires ordinary Python.')
from unittest.mock import patch
raw=dict(c.DEFAULT_IV61);packets=[]
replacement=dict(raw,Hq=3,Hkv=1,q0=-0.0,q3=-0.0,key1=0,elementBytes=8)
for args,incoming,state in (([],'',raw),([json.dumps(replacement)],'',replacement),(['-'],json.dumps(replacement),replacement)):
    status,out,err=invoke(args,incoming)
    assert status==0 and not err
    packets.append(dict(state=state,record=c.strict_json(out)))
def unavailable(text):
    for args,incoming in (([text],''),(['-'],text)):
        status,out,err=invoke(args,incoming);record=c.strict_json(out)
        assert status==0 and not err and tuple(record)==('status','code','reason')
        assert record['status']=='unavailable' and record['code']=='INVALID_INPUT'
        packets.append(dict(state={} if text=='{}' else None,record=record)) if text=='{}' else None
for text in ('{}','{"q0":1}','null','[]','true','0','-0','{','{} {}','[] trailing',
             '{"q0":1,"q0":2}','{"a":{"x":1,"x":2}}','NaN','Infinity','-Infinity','1e999'):
    unavailable(text)
for args in (['--verify'],['--verify','{}'],['--unknown'],['{}','{}'],['--self-check','{}'],['-','{}']):
    status,out,err=invoke(args)
    assert status==2 and not out and err=='Usage: iv61.py [JSON|-|--self-check]\n'
try:c.run([])
except TypeError:pass
else:raise AssertionError('run accepted a Python argument.')
limit=sys.get_int_max_str_digits() if hasattr(sys,'get_int_max_str_digits') else None
for length in (310,5000):
    for sign in ('','-'):
        for text in (sign+'1'*length,'{"q0":'+sign+'1'*length+'}'):
            unavailable(text)
            try:c.strict_json(text)
            except c._ParseFault as fault:assert str(fault)=='JSON integer exceeds the bounded numeric domain.'
            else:raise AssertionError('Local309 guard missing.')
assert len(str(c.strict_json('1'*309)))==309
assert (sys.get_int_max_str_digits() if hasattr(sys,'get_int_max_str_digits') else None)==limit
for token in ('-0','-0.0','-0e0'):
    assert word(c.strict_json(token))==word(-0.0)
    text='{'+','.join(json.dumps(k)+':'+(token if k in tuple(raw)[3:15] else json.dumps(v)) for k,v in raw.items())+'}'
    value=c.strict_json(text);status,out,err=invoke([text])
    assert status==0 and not err
    packets.append(dict(state=value,record=c.strict_json(out)))
# Exact parser class is normalized only at its real parse boundary; unrelated errors escape.
class ParseSubclass(c._ParseFault):pass
class NumericalSubclass(c.NumericalFault):pass
for marker in (ValueError('value'),json.JSONDecodeError('decode','',0),ParseSubclass('subclass'),
               MemoryError('resource'),AssertionError('assertion'),RuntimeError('unknown')):
    with patch.object(c,'strict_json',side_effect=marker):identity(marker,lambda:invoke(['{}']))
for marker in (c.NumericalFault('UNKNOWN','code'),NumericalSubclass('INVALID_INPUT','class'),MemoryError('resource')):
    with patch.object(r,'_capture_state',side_effect=marker):identity(marker,lambda:invoke([]))
with patch.object(c,'strict_json',side_effect=c._ParseFault('known parse')):
    status,out,err=invoke(['{}']);assert status==0 and not err
    assert json.loads(out)==dict(status='unavailable',code='INVALID_INPUT',reason='known parse')
# Ordinary structural/finite/domain/known-fault guards, including inactive fields and old collector.
for value,code in ((dict(raw,Hq=0,v3=float('nan')),'NONFINITE'),(dict(raw,Hq=1,Hkv=1,k3=2),'INVALID_INPUT'),
                   (dict(raw,v3=10**5000),'NONFINITE'),(dict(raw,key0=True),'NONFINITE')):
    assert c.derive_iv61(value)['code']==code
print(json.dumps(packets,allow_nan=False))
`;
it('binds zero-argument default/replacement/stdin CLI, local309 parser and unknown identities — SOURCE ONLY, UNRUN', async () => {
  const packets = JSON.parse(await python(['-B', '-c', strictCli, ROOT])) as Packet[];
  for (const packet of packets) await admit(packet);
  // D's noargs semantics intentionally differ from canonical noargs.
  const noargs = await launch(['-B', authority]);
  expect(noargs.error).toBeUndefined(); expect(noargs.status).toBe(2); expect(noargs.stdout).toBe('');
  expect(noargs.stderr).toBe('Usage: iv61_exact.py --verify [JSON|-] | --self-check\n');
}, 600_000);

const observer = load + String.raw`
if not __debug__:raise RuntimeError('This assertion probe requires ordinary Python.')
from unittest.mock import patch
raw=dict(c.DEFAULT_IV61,q0=-0.0,q2=-0.0)
original=r._scalar_graph;events=[];graphs=[];packets=[]
def graph(value,prefix):
    events.append('start');result=original(value,prefix);graphs.append(result)
    events.append('complete');return result
class Observer:
    def __init__(self):self.trace=c.group_trace()
    def add(self,identifier,label,equation,explanation,inputs,outputs):
        assert events[-1]=='complete' and len(graphs)==1
        captured=graphs[0]
        assert tuple(captured)==('evidence','storage')
        assert captured['evidence']['natives']
        assert tuple(captured['storage'])==('Q','K','V','output','joined')
        assert all(not array.flags.writeable for array in captured['storage'].values())
        self.trace.add(identifier,label,equation,explanation,inputs,outputs)
        inputs.clear();outputs.clear()
observed=Observer()
with patch.object(r,'_scalar_graph',side_effect=graph):result=c.evaluate_grouped(raw,observed,'After')
packets.append(dict(state=dict(helper='evaluateGrouped',value=raw,prefix='After'),
                    record=dict(result=result,trace=dict(outputs=observed.trace.outputs,steps=observed.trace.steps))))
# Admit this SAME full actual helper through D BEFORE any arithmetic/copy assertions.
dpath=root/'oracle/p15/iv61_exact.py';dspec=importlib.util.spec_from_file_location('_iv61_h_observer_admission',dpath)
d=importlib.util.module_from_spec(dspec);sys.modules[dspec.name]=d;dspec.loader.exec_module(d)
def independent(packet):
    output,errors=io.StringIO(),io.StringIO()
    status=d.main(['--verify','-'],io.StringIO(json.dumps(packet,allow_nan=False)),output,errors)
    assert status==0 and not errors.getvalue(),(status,output.getvalue(),errors.getvalue())
    report=json.loads(output.getvalue())
    assert tuple(report)==('status','chapter','scope','helper')
    assert report==dict(status='verified-helper',chapter='IV-61',scope='complete-ordered-public-helper',helper=packet['state']['helper'])
independent(packets[-1])
assert len(graphs[0]['evidence']['natives'])==13
for key,array in graphs[0]['storage'].items():
    assert not array.flags.writeable
    assert [word(x) for x in array.flat]==[word(x) for x in graphs[0]['evidence'][key]]
assert result['output'] is result['tensors'][24]
assert result['state'] is not raw and result['state']['q0']==raw['q0']
for mutate in (lambda:result['state'].__setitem__('q0',1),lambda:result['output']['values'].__setitem__(0,1),
               lambda:observed.trace.steps[0]['outputs'].__setitem__('group',9)):
    try:mutate()
    except TypeError:pass
    else:raise AssertionError('Captured public record mutable.')
# The private replay copies saved dictionaries AFTER completion; no scalar/native recomputation.
snap=json.dumps(graphs[0]['evidence'],allow_nan=False);notified=[]
def notify(identifier,inputs,outputs):
    assert events==['start','complete'];notified.append(identifier);inputs.clear();outputs.clear()
with patch.object(r.math,'sqrt',side_effect=AssertionError('late sqrt')),patch.object(r.math,'exp',side_effect=AssertionError('late exp')):
    r._notify(graphs[0],notify)
assert snap==json.dumps(graphs[0]['evidence'],allow_nan=False)
assert notified==[f['id'] for f in graphs[0]['evidence']['captures']]
marker=MemoryError('observer identity')
def fail(*args):raise marker
identity(marker,lambda:r._notify(graphs[0],fail))
class Failing:
    def add(self,*args):raise marker
identity(marker,lambda:c.evaluate_grouped(raw,Failing(),'Unknown'))
# Preflight precedes scalar/native/storage/callbacks; preserve the ACTUAL populated collector.
collector=c.group_trace();collector.add('prior','Prior','x=x','Saved.',dict(x=-0.0),dict(x=-0.0))
before=json.dumps(c._trace_view(collector),allow_nan=False)
for value,prefix,code in ((dict(raw,Hq=3,Hkv=2,key0=0),'!','INVALID_INPUT'),
                         (dict(raw,key0=0),'!','INVALID_INPUT'),(dict(raw,key0=0),'Mask','FULLY_MASKED_ROW')):
    with patch.object(r,'_project',side_effect=AssertionError('projection before preflight')), \
         patch.object(r._Capture,'leaf',side_effect=AssertionError('native before preflight')), \
         patch.object(r,'_store_heads',side_effect=AssertionError('storage before preflight')):
        try:c.evaluate_grouped(value,collector,prefix)
        except c.NumericalFault as fault:assert fault.code==code
        else:raise AssertionError('Preflight accepted invalid state.')
    assert json.dumps(c._trace_view(collector),allow_nan=False)==before
# Trusted items once, then frozen snapshot reuse, including large finite/shortest integer WORDs.
class Items:
    def __init__(self):self.calls=0
    def items(self):
        self.calls+=1
        return [('2',2),('0',-0.0),('x',10**300),('odd',2**53+1),('short',1000000000000000100)]
items=Items();collector=c.group_trace();collector.add('Trusted','Trusted','x=x','Saved.',items,{})
assert items.calls==1
frozen=collector.steps[0]['inputs'];collector.add('Reuse','Reuse','x=x','Frozen reuse.',frozen,{})
trusted_packet=dict(state=dict(helper='groupTrace',calls=[dict(frame) for frame in collector.steps]),
                    record=dict(outputs=collector.outputs,steps=collector.steps))
independent(trusted_packet);packets.append(trusted_packet)
assert items.calls==1 and [word(x) for x in frozen.values()]==[word(x) for x in collector.steps[1]['inputs'].values()]
marker=ValueError('items identity')
class Throwing:
    def items(self):raise marker
identity(marker,lambda:collector.add('Throw','Throw','x=x','Unknown.',Throwing(),{}))
print(json.dumps(packets,allow_nan=False))
`;
it('retains real frozen helper aliases and callback timing after all scalar/native/read-only storage work — SOURCE ONLY, UNRUN', async () => {
  const packets = JSON.parse(await python(['-B', '-c', observer, ROOT])) as Packet[];
  for (const packet of packets) await admit(packet);
  const all = await admittedCaptures();
  const actual = all.ts.helpers.find(p => p.state.helper === 'evaluateGrouped' && !p.record.error)!.record.result;
  expect(actual.output).toBe(actual.tensors[24]); expect(Object.isFrozen(actual.output.values)).toBe(true);
}, 600_000);

// These are the final source declarations, not historical FIRST/B2 verifier names.
const inventory = {
  entry: { _trusted: 2, _load_reference: 0, _known: 1, _finish: 2, derive_iv61: 1, _pairs: 1, _constant: 1,
    _integer: 1, _number: 1, strict_json: 1, _trace_view: 1, check_boundaries: 0, check_loading: 0,
    check_unknown: 0, check_root: 0, source_self_check: 0, run: 0, check_cli: 0, check_trace_protocol: 0, check_probes: 0 },
  helper: { _load_support: 0, _capture_state: 1, _project: 5, _store_heads: 2, _scalar_graph: 2, _notify: 2,
    group_state: 1, evaluate_grouped: 3, check_mechanism: 0, check_public: 0, check_captures: 0,
    _tensor: 6, _serialize: 3, _check_public_binding: 0, _word: 1, _check_copies: 3 },
  nestedEntry: { 'check_loading.<locals>.LoadHook.__init__': 4, 'check_loading.<locals>.LoadHook.create_module': 2,
    'check_loading.<locals>.LoadHook.exec_module': 2, 'check_root.<locals>.capture': 1,
    'check_trace_protocol.<locals>.Items.__init__': 1, 'check_trace_protocol.<locals>.Items.items': 1 },
  nestedHelper: { '_Capture.__init__': 1, '_Capture.add': 4, '_Capture.leaf': 4,
    'check_mechanism.<locals>.words': 1, 'check_captures.<locals>.observe': 3, 'check_captures.<locals>.fail': 3,
    '_check_public_binding.<locals>.Observer.add': 7 },
};
const checkNames = ['check_mechanism', 'check_captures', 'check_public', 'check_boundaries', 'check_loading',
  'check_unknown', 'check_root', 'check_cli', 'check_trace_protocol', 'check_probes'];
const profiled = String.raw`
import sys
from pathlib import Path
calls=[];edges=[];project_files=set();outer=[]
root=Path(sys.argv[1]).resolve()
def profile(frame,event,arg):
    if event!='call':return
    code=frame.f_code;path=Path(code.co_filename).resolve()
    if path.is_relative_to(root):project_files.add(path)
    calls.append(code);edges.append((frame.f_back.f_code if frame.f_back else None,code))
    if code.co_name=='source_self_check' and not outer:outer.append(frame)
    if outer and frame.f_back is outer[0]:outer.append(code)
previous=sys.getprofile();sys.setprofile(profile)
` + load + String.raw`
import ast,inspect
from types import CodeType,FunctionType
request=json.loads(sys.stdin.read());expected=request['checks'];inventory=request['inventory']
rp=cp.with_name('grouped_reference.py');sp=cp.with_name('decoder_reference.py')
def codes(code):
    result={code}
    for value in code.co_consts:
        if isinstance(value,CodeType):result.update(codes(value))
    return result
try:
    for module,key,path in ((c,'entry',cp),(r,'helper',rp)):
        actual={name:value for name,value in vars(module).items() if inspect.isfunction(value) and value.__module__==module.__name__}
        assert set(actual)==set(inventory[key]),(key,set(actual)^set(inventory[key]))
        for name,arity in inventory[key].items():
            f=actual[name]
            assert f.__code__.co_argcount==arity and f.__globals__ is vars(module)
            assert f.__code__.co_kwonlyargcount==0 and not (f.__code__.co_flags & 12)
            assert f.__module__==module.__name__ and Path(f.__code__.co_filename).resolve()==path
            assert f.__defaults__==('float64',) if name=='_tensor' else f.__defaults__ is None
        module_codes=set().union(*(codes(f.__code__) for f in actual.values()))
        if module is r:module_codes.update(set().union(*(codes(f.__code__) for f in (r._Capture.__init__,r._Capture.add,r._Capture.leaf))))
        nested={code.co_qualname:code for code in module_codes}
        for name,arity in inventory['nestedEntry' if module is c else 'nestedHelper'].items():
            assert nested[name].co_argcount==arity and Path(nested[name].co_filename).resolve()==path
    assert c.group_state is r.group_state and c.evaluate_grouped is r.evaluate_grouped
    assert c.DEFAULT_IV61 is r.DEFAULT_IV61
    assert c.group_trace is r.group_trace is s.decoder_trace
    assert c.NumericalFault is r.NumericalFault is s.NumericalFault
    assert c._ParseFault.__bases__==(ValueError,) and r._Capture.__module__==r.__name__
    assert sys.modules['_book_iv_p15_grouped_reference'] is r
    assert sys.modules['_book_iv_p15_grouped_decoder_support'] is s
    assert c._load_reference() is r and r._load_support() is s
    assert c.group_trace.__globals__ is vars(s) and c.group_trace.__code__.co_argcount==0
    assert Path(c.group_trace.__code__.co_filename).resolve()==sp
    terminals=[getattr(r if i<3 else c,name) for i,name in enumerate(expected)]
    guarded=[c.source_self_check,*terminals,r._check_public_binding,r._word,r._check_copies]
    check_codes=set().union(*(codes(f.__code__) for f in guarded))
    assert not check_codes.intersection(calls),'Import or cache query ran checks.'
    trees={module:ast.parse(path.read_text()) for module,path in ((c,cp),(r,rp),(s,sp))}
    top={module:{n.name:n for n in tree.body if isinstance(n,ast.FunctionDef)} for module,tree in trees.items()}
    def target(call):
        f=call.func
        if isinstance(f,ast.Name):return f.id
        if isinstance(f,ast.Attribute) and isinstance(f.value,ast.Name) and f.value.id=='_reference':return f.attr
        return None
    direct=[n.value for n in top[c]['source_self_check'].body if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call)]
    assert [target(n) for n in direct]==expected and all(not n.args and not n.keywords for n in direct)
    # Every real explicit function/hook starts with refusal after its preserved docstring.
    guarded_nodes=[]
    for module in (c,r):
        roots=[top[module][f.__name__] for f in guarded if f.__globals__ is vars(module)]
        for parent in roots:
            for node in ast.walk(parent):
                if not isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef)):continue
                guarded_nodes.append((module,node))
                body=node.body[1:] if isinstance(node.body[0],ast.Expr) and isinstance(node.body[0].value,ast.Constant) and isinstance(node.body[0].value.value,str) else node.body
                first=body[0]
                assert isinstance(first,ast.If) and isinstance(first.test,ast.UnaryOp) and isinstance(first.test.op,ast.Not)
                assert isinstance(first.test.operand,ast.Name) and first.test.operand.id=='__debug__'
                assert isinstance(first.body[0],ast.Raise) and first.body[0].exc.func.id=='RuntimeError'
    run=top[c]['run'];branch=run.body[2] if isinstance(run.body[0],ast.Expr) else run.body[1]
    assert isinstance(branch,ast.If) and ast.literal_eval(branch.test.comparators[0])==['--self-check']
    assert target(branch.body[0].value)=='source_self_check'
    assert isinstance(branch.body[1],ast.Return)
    assert not any(isinstance(n,ast.Try) for n in ast.walk(branch))
    for module in (c,r):
        assert not any(isinstance(n,ast.Attribute) and isinstance(n.value,ast.Name) and n.value.id=='sys'
                       and n.attr in ('path','set_int_max_str_digits') for n in ast.walk(trees[module]))
    # Bind the static direct graph to actual terminal calls; nested check_probes also has real edges.
    static=[]
    for module in (c,r):
        for name,node in top[module].items():
            for call in ast.walk(node):
                if isinstance(call,ast.Call) and target(call) in expected+['source_self_check','_check_public_binding']:
                    static.append((name,target(call)))
    assert static==[('source_self_check',name) for name in expected]+[('run','source_self_check'),('check_public','_check_public_binding')]
    before=len(calls)
    raw=dict(c.DEFAULT_IV61)
    c.group_state(raw);c.group_state(c.DEFAULT_IV61);c.evaluate_grouped(raw,c.group_trace(),'Ordinary')
    c.derive_iv61(raw);c.derive_iv61({});c.strict_json('{"x":-0}')
    for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw)),(['{}'],''),(['{'],''),(['NaN'],''),(['--verify'],'')):
        invoke(args,payload)
    assert not check_codes.intersection(calls),'Ordinary query ran real nested explicit checks.'
    generic=(s._freeze,s._finite,s._numeric,s._prefix,s._trace_entries,s._storage,s.decoder_trace,
             s._PublicTrace.__init__,s._PublicTrace.add,s._PublicTrace.__setattr__,s._PublicTrace.__delattr__,
             s._FrozenDict._readonly,s._FrozenList._readonly,s.NumericalFault.__init__)
    allowed=set().union(*(codes(f.__code__) for f in generic))
    ordinary={code for code in calls[before:] if Path(code.co_filename).resolve()==sp}
    assert ordinary and ordinary<=allowed,'Old59 task code ran in IV61 ordinary graph.'
    calls.clear();edges.clear();outer.clear()
    status,out,err=invoke(['--self-check'])
    sys.setprofile(previous)
    assert status==0 and not out and not err
    outer_codes=[code for code in outer[1:] if code in {f.__code__ for f in terminals}]
    assert outer_codes==[f.__code__ for f in terminals]
    assert all(any(parent is c.source_self_check.__code__ and child is f.__code__ for parent,child in edges) for f in terminals)
    for parent,child in ((r.check_public,r._check_public_binding),(r._check_public_binding,r._check_copies),
                         (r.check_captures,r._notify),(r.check_mechanism,r._scalar_graph)):
        assert any(p is parent.__code__ and q is child.__code__ for p,q in edges)
    assert {code for code in calls if Path(code.co_filename).resolve()==sp}<=allowed,'Old59 check/task used as IV61 proof.'
    assert project_files=={cp,rp,sp},project_files
    metadata=[dict(name=f.__name__,module=f.__module__,file=str(Path(f.__code__.co_filename).relative_to(root)),arity=f.__code__.co_argcount) for f in [c.source_self_check,*terminals]]
finally:sys.setprofile(previous)
print(json.dumps(dict(files=sorted(str(p.relative_to(root)) for p in project_files),checks=expected,metadata=metadata)))
`;
it('binds real declaration/arity/cache/closure3 and FINAL recursive AST/code/profile graph from hostile cwd — SOURCE ONLY, UNRUN', async () => {
  const folder = mkdtempSync(resolve(tmpdir(), 'book-iv61-canonical-'));
  try {
    for (const name of ['iv61.py', 'grouped_reference.py', 'decoder_reference.py', 'iv59.py', 'iv60.py', 'grouped_authority.py'])
      writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd imported")\n');
    const report = JSON.parse(await python(['-B', '-c', profiled, ROOT], transport({ checks: checkNames, inventory }), folder));
    expect(report.files).toEqual(['code/python/p15/decoder_reference.py', 'code/python/p15/grouped_reference.py', 'code/python/p15/iv61.py']);
    expect(report.checks).toEqual(checkNames);
    expect(report.metadata).toEqual(['source_self_check', ...checkNames].map(name => ({ name, arity: 0,
      module: checkNames.slice(0, 3).includes(name) ? '_book_iv_p15_grouped_reference' : '_iv61_h_canonical',
      file: `code/python/p15/${checkNames.slice(0, 3).includes(name) ? 'grouped_reference' : 'iv61'}.py` })));
    const record = JSON.parse(await python(['-B', canonical], undefined, folder));
    await admit({ state: DEFAULT_IV61, record });
  } finally { rmSync(folder, { recursive: true, force: true }); }
}, 600_000);

const loading = load + String.raw`
if not __debug__:raise RuntimeError('This assertion probe requires ordinary Python.')
from unittest.mock import patch
from types import ModuleType
names=('_book_iv_p15_grouped_reference','_book_iv_p15_grouped_decoder_support')
paths={names[0]:cp.with_name('grouped_reference.py'),names[1]:cp.with_name('decoder_reference.py')}
saved={name:sys.modules[name] for name in names};original_spec=importlib.util.spec_from_file_location
marker=OSError('actual-file loader failure');replacement=ModuleType('unowned replacement')
try:
    for target,loader in ((names[0],c._load_reference),(names[1],r._load_support)):
        for invalid in (None,replacement):
            sys.modules[target]=invalid
            try:loader()
            except ImportError:pass
            else:raise AssertionError('Cache incumbent accepted.')
            assert sys.modules[target] is invalid
            sys.modules[target]=saved[target]
        # A correct __file__ alone is insufficient: spec origin and ModuleType must agree.
        spoof=ModuleType('spoof');spoof.__file__=str(paths[target])
        spoof.__spec__=original_spec('spoof',paths[target].with_name('iv59.py'))
        sys.modules[target]=spoof
        try:loader()
        except ImportError:pass
        else:raise AssertionError('Wrong spec origin accepted.')
        assert sys.modules[target] is spoof
        sys.modules[target]=saved[target]
    for target,loader in ((names[0],c._load_reference),(names[1],r._load_support)):
        for replace_own in (False,True):
            for replace_dependency in (False,True):
                for old_support in ('absent','existing'):
                    sys.modules.pop(names[0],None);sys.modules.pop(names[1],None)
                    if target==names[0] and old_support=='existing':sys.modules[names[1]]=saved[names[1]]
                    registered=[];loaded=[]
                    class RealFileLoader:
                        def __init__(self,name,underlying):self.name,self.underlying=name,underlying
                        def create_module(self,spec):return self.underlying.create_module(spec)
                        def exec_module(self,module):
                            assert sys.modules[self.name] is module,'Module not registered before exec.'
                            assert Path(module.__file__).resolve()==paths[self.name]
                            registered.append(self.name)
                            self.underlying.exec_module(module)
                            loaded.append(module)
                            if self.name==target:
                                if replace_dependency and target==names[0]:sys.modules[names[1]]=replacement
                                if replace_own:sys.modules[target]=replacement
                                raise marker
                    def real_spec(name,path):
                        spec=original_spec(name,path)
                        if name in paths:spec.loader=RealFileLoader(name,spec.loader)
                        return spec
                    with patch.object(importlib.util,'spec_from_file_location',side_effect=real_spec):identity(marker,loader)
                    assert registered and registered[0]==target
                    assert (sys.modules.get(target) is replacement) if replace_own else target not in sys.modules
                    if target==names[0]:
                        if replace_dependency:assert sys.modules[names[1]] is replacement
                        elif old_support=='existing':assert sys.modules[names[1]] is saved[names[1]]
                        else:assert names[1] not in sys.modules
                    sys.modules.update(saved)
    # Successful reuse has the SAME real module/functions/classes/code/globals, not spoofed metadata.
    assert c._load_reference() is saved[names[0]] is r
    assert r._load_support() is saved[names[1]] is s
    assert r.group_state.__globals__ is vars(r) and r.group_trace.__globals__ is vars(s)
    assert c.NumericalFault is s.NumericalFault and c.NumericalFault.__module__==s.__name__
finally:
    for name in names:sys.modules.pop(name,None)
    sys.modules.update(saved)
print('actual-file register-before-exec, collision refusal, owned rollback and replacement preservation')
`;
it('loads actual adjacent files with transaction-owned rollback and incumbent preservation — SOURCE ONLY, UNRUN', async () => {
  expect(await python(['-B', '-c', loading, ROOT])).toBe('actual-file register-before-exec, collision refusal, owned rollback and replacement preservation');
}, 600_000);

const realFailures = load + String.raw`
if not __debug__:raise RuntimeError('This assertion probe requires ordinary Python.')
from unittest.mock import patch
run,aggregate,first=c.run,c.source_self_check,r.check_mechanism
original=r._scalar_graph;first_code=first.__code__
class UnknownNumerical(c.NumericalFault):pass
for marker in (c.NumericalFault('NONFINITE','known numerical'),c.NumericalFault('INVALID_INPUT','known semantic'),
               c.NumericalFault('UNKNOWN','unknown code'),UnknownNumerical('INVALID_INPUT','unknown class'),
               c._ParseFault('known parse'),json.JSONDecodeError('decode','',0),ValueError('value'),
               TypeError('programmer'),RuntimeError('unknown'),MemoryError('resource'),RecursionError('recursion'),
               OSError('io'),AssertionError('assertion')):
    seen=[]
    def inside(value,prefix):
        frame=sys._getframe(1)
        assert frame.f_code is first_code
        seen.append(frame.f_back.f_code)
        raise marker
    with patch.object(r,'_scalar_graph',new=inside):
        for entry in (first,aggregate):identity(marker,entry)
        identity(marker,lambda:invoke(['--self-check']))
    assert seen[1:]==[aggregate.__code__,aggregate.__code__]
    assert c.run is run and c.source_self_check is aggregate and r.check_mechanism is first
    assert r.check_mechanism.__code__ is first_code
# Cause a REAL assertion within the unchanged first check and preserve that exact object.
observed=[]
def corrupted(value,prefix):
    graph=original(value,prefix)
    return dict(graph,evidence=dict(graph['evidence'],groups=[99]))
def trace(frame,event,arg):
    if event=='exception' and frame.f_code is first_code and isinstance(arg[1],AssertionError):observed.append(arg[1])
    return trace
previous=sys.gettrace()
try:
    sys.settrace(trace)
    with patch.object(r,'_scalar_graph',new=corrupted):
        try:invoke(['--self-check'])
        except AssertionError as fault:assert observed==[fault] and observed[0] is fault
        else:raise AssertionError('Actual first-check assertion swallowed.')
finally:sys.settrace(previous)
assert (c.run,c.source_self_check,r.check_mechanism)==(run,aggregate,first)
print('unchanged real run/aggregate/first-check preserves known and unknown failure identities')
`;
it('injects INSIDE the unchanged actual first check; known/parser/resource/assertion failures escape explicit CLI — SOURCE ONLY, UNRUN', async () => {
  expect(await python(['-B', '-c', realFailures, ROOT])).toBe('unchanged real run/aggregate/first-check preserves known and unknown failure identities');
}, 600_000);

// No assert: every requirement in this deferred script must remain live under -O.
const optimized = load + String.raw`
from types import CodeType,FunctionType
if __debug__:raise RuntimeError('This probe requires -O.')
def require(condition,reason):
    if not condition:raise AssertionError(reason)
def codes(code):
    result={code}
    for child in code.co_consts:
        if isinstance(child,CodeType):result.update(codes(child))
    return result
functions=[c.source_self_check,r.check_mechanism,r.check_captures,r.check_public,c.check_boundaries,
           c.check_loading,c.check_unknown,c.check_root,c.check_cli,c.check_trace_protocol,c.check_probes,
           r._check_public_binding,r._word,r._check_copies]
expected={'check_mechanism.<locals>.words','check_captures.<locals>.observe','check_captures.<locals>.fail',
          '_check_public_binding.<locals>.Observer.add','check_loading.<locals>.LoadHook.__init__',
          'check_loading.<locals>.LoadHook.create_module','check_loading.<locals>.LoadHook.exec_module',
          'check_root.<locals>.capture','check_trace_protocol.<locals>.Items.__init__','check_trace_protocol.<locals>.Items.items'}
import inspect
declared={}
for module in (c,r):
    source=compile(Path(module.__file__).read_bytes(),str(Path(module.__file__).resolve()),'exec',dont_inherit=True,optimize=sys.flags.optimize)
    declared[module]={code.co_name:code for code in source.co_consts if isinstance(code,CodeType)}
found={};retained=set()
for f in functions:
    module=c if f.__globals__ is vars(c) else r
    require(f.__globals__ is vars(module),'Explicit check globals differ.')
    family=codes(f.__code__);compiled=codes(declared[module][f.__name__])
    require(len(family)==len(compiled) and family==compiled,(f.__qualname__,'Actual compiled source family differs.'))
    named={code.co_qualname for code in compiled if not code.co_name.startswith('<') and code.co_flags & inspect.CO_NEWLOCALS}
    require(f.__qualname__ in named and named<={f.__qualname__}|expected,(f.__qualname__,named))
    retained.update(named-{f.__qualname__})
    for code in family:
        if code.co_qualname in expected:found[code.co_qualname]=(code,f.__globals__)
require(set(found)==retained,'Final mode-exact nested explicit hook inventory drift.')
def cell(value):return (lambda:value).__closure__[0]
for code,scope in found.values():
    functions.append(FunctionType(code,scope,code.co_name,None,tuple(cell(None) for _ in code.co_freevars) if code.co_freevars else None))
for f in functions:
    try:f(*([None]*f.__code__.co_argcount))
    except RuntimeError as error:require('optimized' in str(error) or '-O' in str(error),'Wrong optimized refusal.')
    else:raise AssertionError('Explicit check/hook failed direct optimized refusal: '+f.__qualname__)
try:invoke(['--self-check'])
except RuntimeError:pass
else:raise AssertionError('Explicit optimized CLI accepted.')
# Ordinary raw/parser/collector/native guards use real branches, never optimized-away assertions.
require(c.derive_iv61({})['code']=='INVALID_INPUT','Raw validation disappeared.')
require(c.derive_iv61(dict(c.DEFAULT_IV61,key0=0))['code']=='FULLY_MASKED_ROW','Mask grading disappeared.')
for token in ('NaN','Infinity','1e999','1'*310,'{"a":{"x":1,"x":2}}'):
    try:c.strict_json(token)
    except c._ParseFault:pass
    else:raise AssertionError('Optimized strict parser accepted invalid input.')
try:r._numeric(10**5000,'operand')
except c.NumericalFault as error:require(error.code=='NONFINITE','Wrong huge-int guard.')
else:raise AssertionError('Huge int conversion guard disappeared.')
packets=[]
for H,K in ((1,1),(2,1),(2,2),(3,1),(3,3),(4,1),(4,2),(4,4)):
    state=dict(c.DEFAULT_IV61,Hq=H,Hkv=K,q0=-0.0,q3=-0.0)
    packets.append(dict(state=state,record=c.derive_iv61(state)))
status,out,err=invoke([]);require(status==0 and not err,'Default optimized CLI failed.')
packets.append(dict(state=dict(c.DEFAULT_IV61),record=c.strict_json(out)))
print(json.dumps(packets,allow_nan=False))
`;
it('refuses EVERY real explicit check/nested hook directly under -O while ordinary grading stays active — SOURCE ONLY, UNRUN', async () => {
  const packets = JSON.parse(await python(['-B', '-O', '-c', optimized, ROOT])) as Packet[];
  for (const packet of packets) {
    await admit(packet); await admit(packet, true);
    const changed = structuredClone(packet);
    const value = changed.record.tensors[26].values[1];
    changed.record.tensors[26].values[1] = value === 0 ? 1 : 0;
    await reject(changed, true);
  }
}, 600_000);

const suppliedHooks = String.raw`
import importlib.util,io,json,sys
from pathlib import Path
from unittest.mock import patch
if not __debug__:raise RuntimeError('Supplied hooks require ordinary Python.')
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();path=root/'oracle/p15/iv61_exact.py'
spec=importlib.util.spec_from_file_location('_iv61_h_independent',path)
e=importlib.util.module_from_spec(spec);sys.modules[spec.name]=e;spec.loader.exec_module(e)
a=e._AUTHORITY;packet=e._request(sys.stdin.read())
# The same complete ACTUAL baseline is admitted by the REAL --verify CLI before hooks/cloning.
out,err=io.StringIO(),io.StringIO()
assert e.main(['--verify','-'],io.StringIO(json.dumps(packet,allow_nan=False)),out,err)==0 and not err.getvalue()
report=json.loads(out.getvalue())
for module,location in ((e,path),(a,path.with_name('grouped_authority.py'))):
    for name,arity in (('check_whole_binding',2),('check_public_mutation',3)):
        f=getattr(module,name)
        assert f.__globals__ is vars(module) and f.__module__==module.__name__
        assert f.__code__.co_argcount==arity and f.__defaults__ is None
        assert Path(f.__code__.co_filename).resolve()==location
before=json.dumps(packet,allow_nan=False);called=[]
def mutate(record):
    called.append(True)
    if record.get('status')=='defined':
        value=record['tensors'][26]['values'][1];record['tensors'][26]['values'][1]=0.0 if value!=0 else 1.0
    elif 'result' in record:
        value=record['result']['natives'][0]['output'];record['result']['natives'][0]['output']=0.0 if value!=0 else 1.0
    else:record['__extra__']=0
# No generated substitute, no canonical verifier/replay/native-budget API.
e.check_whole_binding(packet['state'],packet['record'])
e.check_public_mutation(packet['state'],packet['record'],mutate)
assert called==[True] and json.dumps(packet,allow_nan=False)==before
bad=dict(packet['record'],__extra__=0)
marker=AssertionError('deepcopy before invalid baseline rejection')
def forbidden_copy(*args,**kwargs):raise marker
def forbidden_callback(*args):raise AssertionError('callback before invalid baseline rejection')
import copy
with patch.object(copy,'deepcopy',new=forbidden_copy):
    for module in (e,a):
        for action in (lambda:module.check_whole_binding(packet['state'],bad),
                       lambda:module.check_public_mutation(packet['state'],bad,forbidden_callback)):
            try:action()
            except a.Fault:pass
            else:raise AssertionError('Invalid supplied whole baseline accepted.')
print(json.dumps(report,allow_nan=False))
`;
it('uses D whole-binding/mutation hooks only AFTER the same complete actual supplied baseline admitted — SOURCE ONLY, UNRUN', async () => {
  const all = await admittedCaptures();
  for (const producer of [all.canonical, all.ts]) {
    const selected = [producer.roots.find(p => p.record.status === 'defined' && p.state.Hq === 1)!,
      ...['DEFAULT_IV61', 'groupState', 'evaluateGrouped'].map(helper => producer.helpers.find(p => p.state.helper === helper && !p.record.error)!),
      producer.helpers.find(p => p.state.calls?.[0]?.id === 'Large')!,
      producer.helpers.find(p => p.record.error && p.record.trace)!];
    for (const packet of selected) {
      const expected = await admit(packet);
      const report = JSON.parse(await python(['-B', '-c', suppliedHooks, ROOT], transport(packet)));
      expect(report).toEqual(expected); expect(Object.keys(report)).toEqual(Object.keys(expected));
    }
    const signed = producer.roots.find(p => Object.is(p.state.q0, -0) && p.state.Hq === 4)!;
    const signMutation = structuredClone(signed); signMutation.record.tensors[0].values[3] = 0;
    await reject(signMutation);
    const padded = producer.roots.find(p => p.record.status === 'defined' && p.state.key1 === 0)!;
    const valueZero = structuredClone(padded); valueZero.record.tensors[0].values[16] = -0;
    await admit(valueZero);
    const trace = producer.helpers.find(p => p.state.calls?.[0]?.id === 'Large')!;
    const badWord = structuredClone(trace); badWord.record.steps[0].inputs.z = 0;
    await reject(badWord);
  }
}, 600_000);

it('keeps D strict request/helper-selector failure4 protocol separate from canonical CLI — SOURCE ONLY, UNRUN', async () => {
  for (const source of ['{}', '{', '{"record":{},"state":{}}', '{"state":{},"state":{},"record":{}}',
    '{"state":{"helper":"groupTrace","calls":[{"id":"missing-fields"}]},"record":{}}']) {
    const result = await launch(['-B', authority, '--verify', '-'], source);
    expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
    const report = JSON.parse(result.stdout);
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
    expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-61');
    expect(typeof report.reason).toBe('string');
    if (source.includes('missing-fields')) expect(report.code).toBe('INVALID_REQUEST');
  }
}, 600_000);
