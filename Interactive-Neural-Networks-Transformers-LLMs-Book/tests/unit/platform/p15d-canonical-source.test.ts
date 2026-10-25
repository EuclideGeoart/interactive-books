// SOURCE ONLY — FluxGeo hold: all imports, subprocesses, checks and numerical work UNRUN.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { transport } from '../p13/float_support';

const canonical = resolve(ROOT, 'code/python/p15/iv62.py');
const authority = resolve(ROOT, 'oracle/p15/iv62_exact.py');
type Packet = { state: any; record: any };
const load = String.raw`
import importlib.util,io,json,struct,sys
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p15/iv62.py'
spec=importlib.util.spec_from_file_location('_iv62_h_canonical',cp)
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
    if not __debug__:raise RuntimeError('Explicit exception identity check refuses -O.')
    try:action()
    except BaseException as caught:
        if caught is not marker:raise AssertionError('Exception identity changed.') from caught
    else:raise AssertionError('Exception swallowed.')
def word(value):
    if not __debug__:raise RuntimeError('Explicit WORD check refuses -O.')
    return struct.pack('>d',value)
`;

async function admit(packet: Packet, optimized = false) {
  const report = JSON.parse(await python([...(optimized ? ['-O'] : []), authority, '--verify', '-'], transport(packet)));
  const selectors: Record<string, string[]> = { DEFAULT_IV62: ['helper'], moeState: ['helper', 'value'],
    evaluateMoe: ['helper', 'value', 'prefix'], moeTrace: ['helper', 'calls'] };
  const name = packet.state?.helper;
  const helper = typeof name === 'string' && Object.hasOwn(selectors, name)
    && Object.keys(packet.state).length === selectors[name].length
    && selectors[name].every(key => Object.hasOwn(packet.state, key)) ? name : undefined;
  const expected = helper
    ? packet.record.error
      ? { status: 'verified-expected-helper-fault', chapter: 'IV-62', scope: 'complete-captured-helper-fault', code: packet.record.error.code }
      : { status: 'verified-helper', chapter: 'IV-62', scope: 'complete-ordered-public-helper', helper }
    : packet.record.status === 'unavailable'
      ? { status: 'verified-expected-fault', chapter: 'IV-62', scope: 'complete-unavailable-record', code: packet.record.code }
      : { status: 'verified', chapter: 'IV-62', scope: 'complete-ordered-public-record', frames: packet.record.steps.length,
        tensors: packet.record.tensors.length, outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length };
  expect(Object.keys(report)).toEqual(Object.keys(expected));
  expect(report).toEqual(expected);
  return report;
}
async function reject(packet: Packet, optimized = false) {
  const result = await launch([...(optimized ? ['-O'] : []), authority, '--verify', '-'], transport(packet));
  expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-62');
  expect(typeof report.code).toBe('string'); expect(typeof report.reason).toBe('string');
}

it('uses the actual zero-argument canonical entry and independently verifies its complete root FIRST — SOURCE ONLY, UNRUN', async () => {
  const actual = await launch(['-B', canonical]);
  expect(actual.error).toBeUndefined(); expect(actual.status, actual.stderr).toBe(0); expect(actual.stderr).toBe('');
  const packet = JSON.parse(await python(['-B', '-c', load + String.raw`
print(json.dumps(dict(state=c.DEFAULT_IV62,record=c._parse(sys.stdin.read())),allow_nan=False))
`, ROOT], actual.stdout));
  await admit(packet);
  expect(Object.keys(packet.record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
  expect(packet.record.outputs.expCalls).toBe(9);
  for (const args of [['--stdin'], ['--self-check', 'extra']]) {
    const misuse = await launch(['-B', canonical, ...args]);
    expect(misuse.error).toBeUndefined(); expect(misuse.status).toBe(2); expect(misuse.stdout).toBe('');
    expect(misuse.stderr).toBe('Usage: iv62.py [JSON | - | --self-check]\n');
  }
}, 600_000);

const capture = load + String.raw`
from unittest.mock import patch
raw=dict(c.DEFAULT_IV62);roots=[];helpers=[];observations=[];helperObservations=[]
def observed(action):
    if not __debug__:raise RuntimeError('Explicit capture hook refuses -O.')
    actual=r.math.exp;leaves=[]
    def exp(argument):
        if not __debug__:raise RuntimeError('Explicit native hook refuses -O.')
        output=actual(argument);leaves.append(dict(input=argument,output=output));return output
    try:
        with patch.object(r.math,'exp',exp):return action()
    finally:observations.append(leaves)
states=[dict(raw,topK=K,capacity=C,r2=g) for K in (1,2) for C in (0,1,2,3) for g in (1.0,-1.0)]
states += [raw,dict(raw,capacity=-0.0,x01=-0.0,r2=-0.0,e2=-0.0),
           dict(raw,e0=0.0,e1=-0.0,e2=0.0),dict(raw,r0=0.0,r1=0.0,r2=0.0,capacity=3),
           dict(raw,**{key:0.0 for key in tuple(raw)[2:8]}),
           dict(raw,topK=1,capacity=3,r0=0.0,r1=0.0,r2=0.0,b1=float.fromhex('0x0.0000000000001p-1022'),b2=-1.0)]
states += [{},None,[],dict(raw,topK=0),dict(raw,capacity=4),dict(raw,x20=3),dict(raw,e2=2),
           dict(raw,topK=True),dict(raw,capacity=0,e2='1'),dict(raw,helper='DEFAULT_IV62'),
           dict(helper='DEFAULT_IV62',extra=0),dict(helper='evaluateMoe',value=raw)]
for state in states:
    def produce_root():
        if not __debug__:raise RuntimeError('Explicit actual root capture refuses -O.')
        return c.derive_iv62(state)
    roots.append(dict(state=state,record=observed(produce_root)))
def helper(selector):
    if not __debug__:raise RuntimeError('Explicit helper capture refuses -O.')
    observation_start=len(observations)
    name=selector['helper'];trace=r.moe_trace() if name in ('evaluateMoe','moeTrace') else None
    try:
        if name=='DEFAULT_IV62':record=c.DEFAULT_IV62
        elif name=='moeState':record=r.moe_state(selector['value'])
        elif name=='evaluateMoe':
            def produce_helper():
                if not __debug__:raise RuntimeError('Explicit actual helper capture refuses -O.')
                return r.evaluate_moe(selector['value'],trace,selector['prefix'])
            result=observed(produce_helper)
            record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
        elif name=='moeTrace':
            for call in selector['calls']:
                trace.add(*(call[key] for key in ('id','label','equation','explanation','inputs','outputs')))
            record=dict(outputs=trace.outputs,steps=trace.steps)
        else:raise AssertionError('Unknown test selector.')
    except c.NumericalFault as fault:
        if type(fault) is not c.NumericalFault:raise
        record=dict(error=dict(code=fault.code,reason=fault.reason))
        if trace is not None:record['trace']=dict(outputs=trace.outputs,steps=trace.steps)
    helpers.append(dict(state=selector,record=record))
    helperObservations.append(observations[observation_start] if len(observations)>observation_start else [])
helper(dict(helper='DEFAULT_IV62'))
for state in (raw,dict(raw,capacity=-0.0,x01=-0.0),{},dict(raw,topK=True)):
    helper(dict(helper='moeState',value=state))
for state in states:helper(dict(helper='evaluateMoe',value=state,prefix='Captured'))
for value,prefix in ((raw,'bad-prefix'),({},'!'),(dict(raw,e2='bad'),'!')):
    helper(dict(helper='evaluateMoe',value=value,prefix=prefix))
def call(identifier,inputs=None,outputs=None):
    if not __debug__:raise RuntimeError('Explicit trace fixture refuses -O.')
    return dict(id=identifier,label='Capture',equation='y=x',explanation='Copy supplied operands.',
                inputs=dict(x=-0.0,count=2) if inputs is None else inputs,
                outputs=dict(y=-0.0,count=2) if outputs is None else outputs)
for calls in ([],[call('saved')],[call('IntegerWord',dict(x=0),dict(y=1))],[call('same'),call('same')],[call('')],
              [call('Cap'+str(i),{},{}) for i in range(513)],
              [call('first'),call('bad',dict(x=True),{})],
              [call('Order',dict([('beta',1),('10',-0.0),('2',2),('01',3),('0',4),
                  ('4294967294',5),('4294967295',6),('-0',7),('1e0',8),('__proto__',-0.0)]),{})],
              [call('_',{},dict(proto__=-0.0,keep=2)),call('a',{},dict(b_c=-0.0)),call('a_b',{},dict(c=1))],
              [call('Large',dict(x=10**300,edge=sys.float_info.max,odd=2**53+1,
                  spelling=1000000000000000100,z=-0.0),dict(y=-(10**300),z=-0.0))]):
    helper(dict(helper='moeTrace',calls=calls))
print(json.dumps(dict(roots=roots,helpers=helpers,observations=observations,helperObservations=helperObservations),allow_nan=False))
`;
type NativeRun = { input: number; output: number }[];
type Captures = { roots: Packet[]; helpers: Packet[]; observations: NativeRun[]; helperObservations: NativeRun[] };
let saved: Captures | undefined;
async function admittedCaptures() {
  if (saved) return saved;
  const captured = JSON.parse(await python(['-B', '-c', capture, ROOT])) as Captures;
  // Complete independent admission of EVERY actual envelope precedes copy/projection/numerical assertions.
  for (const packet of [...captured.roots, ...captured.helpers]) await admit(packet);
  saved = captured;
  return captured;
}
function words(actual: number[], expected: number[]) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((value, i) => expect(Object.is(value, expected[i]), `WORD ${i}`).toBe(true));
}
function cells(record: any, suffix: string, prefix = 'moe'): number[] {
  const tensor = record.tensors.find((item: any) => item.id === prefix + '_' + suffix);
  expect(tensor, suffix).toBeDefined(); return tensor.values;
}
it('admits complete actual canonical roots/helpers and all own nine-native captures before checking the M3 graph — SOURCE ONLY, UNRUN', async () => {
  const captures = await admittedCaptures();
  for (const { state, record } of captures.roots) {
    if (record.status !== 'defined') continue;
    const K = state.topK, A = record.outputs.acceptedAssignments;
    expect(record.steps).toHaveLength(16 + 15 * K + 11 * A);
    expect(record.tensors).toHaveLength(36 + 10 * A);
    expect(record.tensors.reduce((n: number, t: any) => n + t.values.length, 0)).toBe(247 + 21 * K + 36 * A);
    expect(Object.keys(record.outputs)).toHaveLength(117 + 33 * K + 35 * A);
    expect(Object.keys(record.texts)).toHaveLength(24);
    expect(record.outputs.expCalls).toBe(9); expect(record.outputs.sqrtCalls).toBe(0);
    expect(record.texts.nativeIds).toEqual(Array.from({ length: 9 }, (_, n) => `moe_exp_${Math.floor(n / 3)}_${n % 3}`));
    expect(record.steps.at(-1).id).toBe('finish');
    expect(Object.keys(record.outputs).slice(15)).toEqual(record.steps.flatMap((f: any) => Object.keys(f.outputs).map(key => f.id + '_' + key)));
    for (const frame of record.steps) for (const [key, value] of Object.entries(frame.outputs))
      expect(Object.is(record.outputs[frame.id + '_' + key], value)).toBe(true);
    words(cells(record, 'Raw').slice(2), Object.values(state).slice(2) as number[]);
    expect(record.texts.invocationPrefixes).toHaveLength(A);
    for (const prefix of record.texts.invocationPrefixes) {
      const context = cells(record, 'Context', prefix);
      const [t, rank, expert, slot, offset, b, localT] = context;
      expect(prefix).toBe(`moe_t${t}_r${rank}_e${expert}_s${slot}`);
      expect(offset).toBe(2 * t); expect([b, localT]).toEqual([0, 0]);
      words(cells(record, 'Input', prefix), cells(record, 'X').slice(offset, offset + 2));
      expect(cells(record, 'ffn_Hidden', prefix)).toHaveLength(3);
      for (let d = 0; d < 2; d++) {
        const affine = record.steps.find((f: any) => f.id === `${prefix}_ffn_output_0_0_${d}`);
        expect(Object.keys(affine.outputs)).toEqual(['product0', 'product1', 'product2', 'running0', 'running1', 'running2', 'sum', 'value']);
        words([affine.outputs.sum], [affine.outputs.running2]);
        words([affine.outputs.value], [cells(record, 'ffn_F', prefix)[d]]);
        const gain = record.steps.find((f: any) => f.id === `${prefix}_gain_${d}`);
        words([gain.inputs.value, gain.outputs.scaled], [affine.outputs.value, cells(record, 'PostGain', prefix)[d]]);
      }
    }
    for (let n = 0; n < 3 * K; n++) if (!cells(record, 'Admitted')[n]) {
      expect(cells(record, 'Slots')[n]).toBe(-1);
      expect(record.texts.invocationPrefixes.some((p: string) => p.startsWith(`moe_t${Math.floor(n / K)}_r${n % K}_`))).toBe(false);
      for (let d = 0; d < 2; d++) {
        const f = record.steps.find((f: any) => f.id === `moe_combine_${Math.floor(n / K)}_${d}_${n % K}`);
        expect(Object.keys(f.inputs)).toEqual(['t', 'rank', 'expert', 'd', 'admitted', 'previous']);
        words([f.outputs.contribution], [0]);
      }
    }
    if (state.capacity === 0) {
      expect(A).toBe(0); expect(cells(record, 'FullyLost')).toEqual([1, 1, 1]);
      words(cells(record, 'Y'), [0, 0, 0, 0, 0, 0]);
      expect(cells(record, 'ExpertW1')).toHaveLength(18); expect(cells(record, 'ExpertW2')).toHaveLength(18);
    }
  }
  captures.roots.forEach(({ record }, i) => {
    const leaves = captures.observations[i];
    if (record.status !== 'defined') { expect(leaves).toHaveLength(0); return; }
    expect(leaves).toHaveLength(9);
    words(cells(record, 'NativeArguments'), leaves.flatMap(n => [n.input, n.output]));
    words(cells(record, 'Shifted'), leaves.map(n => n.input));
    words(cells(record, 'Terms'), leaves.map(n => n.output));
  });
  captures.helpers.forEach((packet, index) => {
    const leaves = captures.helperObservations[index];
    if (packet.state.helper !== 'evaluateMoe' || packet.record.error) { expect(leaves).toHaveLength(0); return; }
    const { result, trace } = packet.record;
    expect(Object.keys(packet.record)).toEqual(['result', 'trace']);
    expect(Object.keys(result)).toEqual(['state', 'output', 'natives', 'tensors', 'texts']);
    expect(result.natives).toHaveLength(9);
    expect(leaves).toHaveLength(9);
    words(result.natives.flatMap((n: any) => [n.input, n.output]), leaves.flatMap(n => [n.input, n.output]));
    words(result.output.values, cells(result, 'Y', packet.state.prefix));
    expect(result.output).toEqual(result.tensors.at(-4)); // actual object identity is checked in Python below.
    expect(Object.keys(trace.outputs)).toEqual(trace.steps.flatMap((f: any) => Object.keys(f.outputs).map(key => f.id + '_' + key)));
  });
  const order = captures.helpers.find(p => p.state.calls?.[0]?.id === 'Order')!;
  expect(Object.keys(order.record.steps[0].inputs)).toEqual(['0', '2', '10', '4294967294', 'beta', '01', '4294967295', '-0', '1e0', '__proto__']);
  const collision = captures.helpers.find(p => p.state.calls?.[0]?.id === '_')!;
  expect(Object.hasOwn(collision.record.outputs, '__proto__')).toBe(false); expect(collision.record.outputs.a_b_c).toBe(1);
  const partial = captures.helpers.find(p => p.state.calls?.length === 513)!;
  expect(partial.record.error.code).toBe('UNSUPPORTED_SIZE'); expect(partial.record.trace.steps).toHaveLength(512);
  const actualDefault = captures.roots.find(p => p.state?.topK === 2 && p.state?.capacity === 2 && p.state?.r2 === 1)!;
  expect([actualDefault.record.steps.length, actualDefault.record.tensors.length,
    actualDefault.record.tensors.reduce((n: number, t: any) => n + t.values.length, 0),
    Object.keys(actualDefault.record.outputs).length, Object.keys(actualDefault.record.texts).length]).toEqual([90, 76, 433, 323, 24]);
  const partialRoute = captures.roots.find(p => p.state?.topK === 2 && p.state?.capacity === 2 && p.state?.r2 === -1)!;
  expect(cells(partialRoute.record, 'Loads')).toEqual([2, 1, 2]);
  expect(cells(partialRoute.record, 'FullyLost')).toEqual([0, 0, 0]);
  expect(cells(partialRoute.record, 'PartiallyDropped')).toEqual([0, 0, 1]);
  words(cells(partialRoute.record, 'Y').slice(4), [cells(partialRoute.record, 'Gates')[5], cells(partialRoute.record, 'Gates')[5]]);
}, 600_000);

it('rejects complete-capture mutations with contextual WORD/VALUE and full evaluator/partial-fault envelopes — SOURCE ONLY, UNRUN', async () => {
  const captures = await admittedCaptures();
  const baseline = captures.roots.find(p => p.record.status === 'defined' && p.state.capacity === 0 && p.state.topK === 2)!;
  for (const mutate of [
    (p: Packet) => { p.record.tensors.find((t: any) => t.id === 'moe_Y').values[0] = 1; },
    (p: Packet) => { p.record.tensors.find((t: any) => t.id === 'moe_Y').values[0] = -0; },
    (p: Packet) => { p.record.steps[0].inputs.w0 = 2; },
    (p: Packet) => { p.record.outputs.moe_softmax_0_term0 = 2; },
    (p: Packet) => { p.record.texts.nativeIds[0] = 'wrong'; },
    (p: Packet) => { p.record.tensors[0].provenance += ' altered'; },
  ]) { const packet = structuredClone(baseline); mutate(packet); await reject(packet); }
  const valueZero = structuredClone(baseline); valueZero.record.outputs.capacity = -0; await admit(valueZero);
  const helper = captures.helpers.find(p => p.state.helper === 'evaluateMoe' && !p.record.error)!;
  const bare = structuredClone(helper); bare.record = bare.record.result; await reject(bare);
  const missing = structuredClone(helper); delete missing.record.trace; await reject(missing);
  const native = structuredClone(helper); native.record.result.natives[0].input = -1; await reject(native);
  const trace = captures.helpers.find(p => p.state.calls?.[0]?.id === 'saved')!;
  const wordZero = structuredClone(trace); wordZero.record.steps[0].inputs.count = 3; await reject(wordZero);
  const changedSign = structuredClone(trace); changedSign.record.steps[0].inputs.x = 0; await reject(changedSign);
  const integerWord = structuredClone(captures.helpers.find(p => p.state.calls?.[0]?.id === 'IntegerWord')!);
  integerWord.record.steps[0].inputs.x = -0; await reject(integerWord);
  const partial = captures.helpers.find(p => p.state.calls?.length === 513)!;
  const incomplete = structuredClone(partial); incomplete.record.trace.steps.pop(); await reject(incomplete);
}, 600_000);

const cli = load + String.raw`
if not __debug__:raise RuntimeError('Explicit CLI probe refuses -O.')
from unittest.mock import patch
raw=dict(c.DEFAULT_IV62);packets=[]
replacement=dict(raw,topK=1,capacity=3,x01=-0.0,e2=-0.0)
for args,incoming,state in (([],'',raw),([json.dumps(replacement)],'',replacement),(['-'],json.dumps(replacement),replacement)):
    status,out,err=invoke(args,incoming)
    assert status==0 and not err
    packets.append(dict(state=state,record=c._parse(out)))
for text in ('{}','{"topK":1}','null','[]','true','0','-0','{','{} {}','[] trailing',
             '{"x00":1,"x00":2}','{"a":{"x":1,"x":2}}','NaN','Infinity','-Infinity',
             '1e309','9'*309,'1'+'0'*309):
    for args,incoming in (([text],''),(['-'],text)):
        status,out,err=invoke(args,incoming);record=c._parse(out)
        assert status==0 and not err and tuple(record)==('status','code','reason')
        assert record['status']=='unavailable' and record['code']=='INVALID_INPUT'
for args in (['--verify'],['--verify','{}'],['--stdin'],['--unknown'],['{}','{}'],['-','{}'],['--self-check','extra']):
    status,out,err=invoke(args)
    assert status==2 and not out and err=='Usage: iv62.py [JSON | - | --self-check]\n'
try:c.run([])
except TypeError:pass
else:raise AssertionError('run must remain zero-argument.')
assert word(c._parse('-0'))==word(-0.0)==word(c._parse('-0.0'))
assert c._parse('1'+'0'*308)==1e308
assert r.moe_state(dict(raw,capacity=c._parse('-0')))['capacity']==0
for K in (1,2):
    for bad in (float('nan'),float('inf'),-float('inf'),10**400,-10**400,True,'1',None):
        state=dict(raw,topK=K,capacity=0,e2=bad)
        fault=c.derive_iv62(state)
        assert fault==dict(status='unavailable',code='NONFINITE',reason='state.e2 must be an actual finite number.')
assert c.derive_iv62(dict(raw,topK=0,e2=10**400))['code']=='NONFINITE'
class Impostor(c.NumericalFault):pass
for marker in (RuntimeError('unknown parser'),MemoryError('parser resource'),Impostor('NONFINITE','subclass')):
    def failed_parse(*args,**kwargs):
        if not __debug__:raise RuntimeError('Explicit parser hook refuses -O.')
        raise marker
    def parse_query():
        if not __debug__:raise RuntimeError('Explicit parse failure query refuses -O.')
        return c._parse('{}')
    with patch.object(c.json,'loads',failed_parse):identity(marker,parse_query)
for marker in (RuntimeError('unknown native'),MemoryError('native resource'),AssertionError('native assertion'),Impostor('NONFINITE','subclass')):
    def failed_exp(argument):
        if not __debug__:raise RuntimeError('Explicit native fault hook refuses -O.')
        raise marker
    def native_query():
        if not __debug__:raise RuntimeError('Explicit native failure query refuses -O.')
        return c.derive_iv62(raw)
    with patch.object(r.math,'exp',failed_exp):identity(marker,native_query)
for marker in (RuntimeError('storage unknown'),MemoryError('storage resource')):
    def failed_storage(captured):
        if not __debug__:raise RuntimeError('Explicit storage fault hook refuses -O.')
        raise marker
    def storage_query():
        if not __debug__:raise RuntimeError('Explicit storage failure query refuses -O.')
        return c.derive_iv62(raw)
    with patch.object(r,'_private_storage',failed_storage):identity(marker,storage_query)
known=c.NumericalFault('NONFINITE','owned sentinel')
def known_exp(argument):
    if not __debug__:raise RuntimeError('Explicit known native hook refuses -O.')
    raise known
with patch.object(r.math,'exp',known_exp):
    assert c.derive_iv62(raw)==dict(status='unavailable',code='NONFINITE',reason='owned sentinel')
print(json.dumps(packets,allow_nan=False))
`;
it('pins actual noargs/default/full replacement/stdin/strict parser/known JSON0/misuse2 and exception identities — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  for (const packet of JSON.parse(await python(['-B', '-c', cli, ROOT]))) await admit(packet);
}, 600_000);

it('admits controlled CAP4 boundary actual canonical captures and rejects CAP5 plus a perturbed exp(0) — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  const captures = JSON.parse(await python(['-B', '-c', load + String.raw`
if not __debug__:raise RuntimeError('Explicit CAP probe refuses -O.')
from unittest.mock import patch
raw=dict(c.DEFAULT_IV62,topK=1,capacity=3,r0=0.0,r1=0.0,r2=0.0,b0=0.0,b1=float.fromhex('0x0.0000000000001p-1022'),b2=0.0)
packets=[]
for units,perturb_zero in ((2,False),(4,False),(5,False),(0,True)):
    def synthetic(argument):
        if not __debug__:raise RuntimeError('Explicit synthetic native refuses -O.')
        if argument==0.0:return 1.0+2.0**-52 if perturb_zero else 1.0
        return 1.0+units*2.0**-52
    with patch.object(r.math,'exp',synthetic):
        trace=r.moe_trace();helper=r.evaluate_moe(raw,trace,'Boundary')
        packets.append(dict(state=dict(helper='evaluateMoe',value=raw,prefix='Boundary'),
                            record=dict(result=helper,trace=dict(outputs=trace.outputs,steps=trace.steps))))
print(json.dumps(packets,allow_nan=False))
`, ROOT])) as Packet[];
  for (const packet of captures.slice(0, 2)) await admit(packet);
  for (const packet of captures.slice(2)) await reject(packet);
  for (const packet of captures.slice(0, 2)) {
    const result = packet.record.result;
    expect(cells(result, 'Denominators', 'Boundary').every(n => n > 3 && n < 4)).toBe(true);
    expect(cells(result, 'SelectedExperts', 'Boundary')).toEqual([1, 1, 1]);
    expect(cells(result, 'Probabilities', 'Boundary')[0]).toBeGreaterThan(cells(result, 'Probabilities', 'Boundary')[1]);
  }
}, 600_000);

// The lexical inventory is pinned to FINAL B2, including nested NEW check code.
const inventory = String.raw`
import ast,inspect,types,collections
entry={
'_load_reference':(0,0),'_integer':(1,1),'_real':(1,1),'_constant':(1,1),'_object':(1,1),'_parse':(1,1),
'derive_iv62':(1,1),'_fault_record':(1,1),'run':(0,0),'check_parser':(0,0),'self_check':(0,0),
'check_root':(0,0),'_check_cli_case':(1,2),'check_cli':(0,0),'check_loaders':(0,0)}
helper={
'_load_owned':(2,2),'_finite':(2,2),'moe_state':(1,1),'_expert':(5,5),'_capture_moe':(1,3),
'_private_storage':(1,1),'_tensor':(5,6),'_project_moe':(2,2),'evaluate_moe':(3,3),
'_check_copies':(2,2),'_expect_fault':(2,3),'check_private':(0,0),'_check_public_copies':(4,4),
'check_public':(0,0),'check_trace':(0,0),'check_storage':(0,0)}
checks_c=('check_parser','self_check','check_root','_check_cli_case','check_cli','check_loaders')
checks_r=('_check_copies','_expect_fault','check_private','_check_public_copies','check_public','check_trace','check_storage')
nested_c={
'check_root':('word','fail'),
'check_cli':('fail','failed_parse'),
'check_loaders':('restore','expect_unknown','intercepted_factory','intercepted_factory.<locals>.Loader.create_module',
    'intercepted_factory.<locals>.Loader.exec_module','load_support','failed_path')}
nested_r={
'_check_copies':('word',),
'check_private':('word','Accessor.__getitem__','no_native','observe','failed_observer'),
'_check_public_copies':('word','words','cells'),
'check_public':('Observer.add','disabled','CapturedObserver.add','fail_native'),
'check_trace':('Once.items','Unreadable.items','Fails.items'),
'check_storage':('word','storage_spy','StoredObserver.add')}
def codes(code):
    if not __debug__:raise RuntimeError('Explicit code traversal refuses -O.')
    yield_code=[code];result={}
    while yield_code:
        item=yield_code.pop();result[item.co_qualname]=item
        yield_code.extend(v for v in item.co_consts if type(v) is types.CodeType)
    return result

def declared(module,table):
    if not __debug__:raise RuntimeError('Explicit declaration probe refuses -O.')
    tree=ast.parse(Path(module.__file__).read_text())
    names={node.name for node in tree.body if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef))}
    assert names==set(table)
    for name,(low,high) in table.items():
        function=module.__dict__[name];code=function.__code__
        assert type(function) is types.FunctionType and function.__globals__ is module.__dict__
        assert function.__module__==module.__name__ and function.__qualname__==name
        assert Path(code.co_filename).resolve()==Path(module.__file__).resolve()
        signature=inspect.signature(function)
        assert len(signature.parameters)==high
        assert sum(p.default is inspect.Parameter.empty for p in signature.parameters.values())==low
        node=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name==name)
        assert code.co_firstlineno==node.lineno
    return tree

def check_codes(module,top,nested):
    if not __debug__:raise RuntimeError('Explicit recursive check pin refuses -O.')
    result={}
    for name in top:
        family=codes(module.__dict__[name].__code__)
        expected={name}|{name+'.<locals>.'+suffix for suffix in nested.get(name,())}
        actual={key for key,value in family.items() if not value.co_name.startswith('<')}
        # Class body code is a container; all its actual method code is checked.
        actual={key for key in actual if not (family[key].co_flags & inspect.CO_NEWLOCALS)==0}
        assert actual==expected,(name,actual,expected)
        for key in expected:
            code=family[key]
            assert Path(code.co_filename).resolve()==Path(module.__file__).resolve()
            result[code]=module.__dict__
    return result
`;

const identityProbe = String.raw`
import importlib.util,sys
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();cp=root/'code/python/p15/iv62.py'
executed=[];import_calls=[]
def audit(event,args):
    if not __debug__:raise RuntimeError('Explicit source-closure audit refuses -O.')
    if event=='exec':
        filename=Path(args[0].co_filename).resolve()
        if filename.is_relative_to(root):executed.append(filename)
def import_watch(frame,event,arg):
    if not __debug__:raise RuntimeError('Explicit import observer refuses -O.')
    if event=='call' and Path(frame.f_code.co_filename).is_absolute() and Path(frame.f_code.co_filename).is_relative_to(root):
        import_calls.append((frame.f_code,frame.f_globals))
sys.addaudithook(audit);sys.setprofile(import_watch)
try:
    spec=importlib.util.spec_from_file_location('_iv62_h_canonical',cp)
    c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
finally:sys.setprofile(None)
r=c._reference;s=r._support
` + inventory + String.raw`
if not __debug__:raise RuntimeError('Explicit real code probe refuses -O.')
ct,rt=declared(c,entry),declared(r,helper)
assert {n.name for n in ct.body if isinstance(n,ast.ClassDef)}=={'InputMisuse','_JsonInputError'}
assert {n.name for n in rt.body if isinstance(n,ast.ClassDef)}=={'_Capture'}
assert c.InputMisuse.__bases__==(ValueError,) and c._JsonInputError.__bases__==(ValueError,)
for cls in (c.InputMisuse,c._JsonInputError):
    assert cls.__module__==c.__name__ and not any(type(v) is types.FunctionType for v in vars(cls).values())
for name,arity in (('__init__',1),('add',4),('exp',3)):
    f=r._Capture.__dict__[name]
    assert f.__globals__ is r.__dict__ and f.__code__.co_argcount==arity
    assert Path(f.__code__.co_filename).resolve()==Path(r.__file__).resolve()
assert r._Capture.__module__==r.__name__ and r._Capture.__qualname__=='_Capture'
projection=codes(r._project_moe.__code__)
projection_codes={projection['_project_moe.<locals>.add'],projection['_project_moe.<locals>.tensor']}
assert projection['_project_moe.<locals>.add'].co_argcount==6
assert projection['_project_moe.<locals>.tensor'].co_argcount==6
assert tuple(executed)==(cp,root/'code/python/p15/moe_reference.py',root/'code/python/p15/decoder_reference.py')
assert sys.modules['_book_iv62_mechanism'] is r and sys.modules['_book_iv62_generic59'] is s
for m,p in ((r,root/'code/python/p15/moe_reference.py'),(s,root/'code/python/p15/decoder_reference.py')):
    assert type(m) is types.ModuleType and Path(m.__dict__['__file__']).resolve()==p
    assert m.__dict__['_IV62_OWNED_PATH']==str(p) and m.__dict__['_IV62_LOAD_COMPLETE'] is True
assert '_IV62_TRANSACTION' not in r.__dict__
assert c.DEFAULT_IV62 is r.DEFAULT_IV62 and c.NumericalFault is r.NumericalFault is s.NumericalFault
assert r.moe_trace is s.decoder_trace and r.moe_trace.__code__ is s.decoder_trace.__code__
assert r.moe_trace.__globals__ is s.__dict__ and r._freeze is s._freeze
assert r._freeze.__code__ is s._freeze.__code__ and s._freeze.__globals__ is s.__dict__
assert r.NumericalFault.__dict__['__init__'].__globals__ is s.__dict__
for name in ('_storage','_prefix','_numeric','_trace_entries'):
    f=s.__dict__[name];assert f.__globals__ is s.__dict__ and Path(f.__code__.co_filename).resolve()==Path(s.__file__).resolve()
trace=r.moe_trace();assert type(trace) is s._PublicTrace
assert type(trace).add.__globals__ is s.__dict__ and Path(type(trace).add.__code__.co_filename).resolve()==Path(s.__file__).resolve()
assert r._private_storage.__code__ is not s._storage.__code__
# Pin each direct aggregate edge, not a printed advertisement or replacement aggregate.
aggregate=next(n for n in ct.body if isinstance(n,ast.FunctionDef) and n.name=='self_check')
edges=[ast.unparse(n.value.func) for n in aggregate.body if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call)]
assert edges==['_reference.check_private','_reference.check_storage','_reference.check_public','_reference.check_trace',
               'check_parser','check_root','check_cli','check_loaders']
def direct_edges(node):
    if not __debug__:raise RuntimeError('Explicit direct edge probe refuses -O.')
    pending=list(node.body);result=set()
    while pending:
        item=pending.pop()
        if isinstance(item,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)):continue
        if isinstance(item,ast.Call):
            called=ast.unparse(item.func);tail=called.split('.')[-1]
            if tail.startswith(('check_','_check_')) or tail in ('self_check','_expect_fault'):result.add(called)
        pending.extend(ast.iter_child_nodes(item))
    return result
for tree,expected in ((ct,{
    'self_check':set(edges),'check_parser':set(),'check_root':set(),'check_cli':{'_check_cli_case'},
    'check_loaders':set(),'_check_cli_case':set()}),(rt,{
    '_check_copies':set(),'_expect_fault':set(),'check_private':{'_check_copies','_expect_fault'},
    '_check_public_copies':set(),'check_public':{'_check_public_copies'},'check_trace':set(),
    'check_storage':{'_check_public_copies'}})):
    for name,wanted in expected.items():
        node=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name==name)
        assert direct_edges(node)==wanted,(name,direct_edges(node),wanted)
all_checks={**check_codes(c,checks_c,nested_c),**check_codes(r,checks_r,nested_r)}
for tree,module in ((ct,c),(rt,r)):
    by_line={n.lineno:n for n in ast.walk(tree) if isinstance(n,ast.FunctionDef)}
    for code,namespace in all_checks.items():
        if namespace is not module.__dict__:continue
        node=by_line[code.co_firstlineno];body=node.body
        if isinstance(body[0],ast.Expr) and isinstance(body[0].value,ast.Constant) and isinstance(body[0].value.value,str):body=body[1:]
        assert isinstance(body[0],ast.If) and ast.unparse(body[0].test)=='not __debug__'
        refusal=body[0].body[0]
        assert isinstance(refusal,ast.Raise) and isinstance(refusal.exc,ast.Call) and ast.unparse(refusal.exc.func)=='RuntimeError'
        assert not (code.co_flags & (inspect.CO_GENERATOR|inspect.CO_COROUTINE|inspect.CO_ASYNC_GENERATOR))
# Pin nested code arities/varargs to the real recursive constants in the declaring functions.
for code in all_checks:
    q=code.co_qualname
    count=0 if q.endswith(('.restore','.load_support')) else 2 if q.endswith(('.create_module','.exec_module','.Accessor.__getitem__','.intercepted_factory')) else 1
    if q in checks_c:count=entry[q][1]
    elif q in checks_r:count=helper[q][1]
    elif q.endswith('.failed_parse'):count=0
    assert code.co_argcount==count,(q,code.co_argcount,count)
    variadic=q.endswith(('.failed_parse','.intercepted_factory','.Observer.add','.CapturedObserver.add','.StoredObserver.add'))
    assert bool(code.co_flags & inspect.CO_VARARGS)==variadic
    assert bool(code.co_flags & inspect.CO_VARKEYWORDS)==q.endswith(('.failed_parse','.intercepted_factory'))
assert not any(code in all_checks for code,namespace in import_calls)
seen=[];closure=set();support_seen=set();projection_seen=set()
generic_codes=[]
for function in (s._freeze,s._prefix,s.decoder_trace,s._storage,s._numeric,s._trace_entries,
                 s._PublicTrace.__init__,s._PublicTrace.add,s._PublicTrace.__setattr__,s._PublicTrace.__delattr__,
                 s._FrozenDict._readonly,s._FrozenList._readonly,s.NumericalFault.__init__):
    pending=[function.__code__]
    while pending:
        code=pending.pop();generic_codes.append(code)
        pending.extend(value for value in code.co_consts if type(value) is types.CodeType)
def watch(frame,event,arg):
    if not __debug__:raise RuntimeError('Explicit semantic call observer refuses -O.')
    if event=='call':
        path=Path(frame.f_code.co_filename)
        if path.is_absolute() and path.is_relative_to(root):closure.add(path.resolve())
        if frame.f_globals is s.__dict__:
            assert any(frame.f_code is code for code in generic_codes),('Unexpected old-task support code',frame.f_code.co_qualname)
            support_seen.add(frame.f_code)
        if frame.f_code in projection_codes:
            assert any(frame.f_code is code for code in projection_codes)
            assert frame.f_globals is r.__dict__;projection_seen.add(frame.f_code)
        if frame.f_code in all_checks:
            assert any(frame.f_code is code for code in all_checks)
            assert frame.f_globals is all_checks[frame.f_code];seen.append(frame.f_code)
    if event=='return' and frame.f_code is r._project_moe.__code__:
        for name in ('add','tensor'):
            function=frame.f_locals[name]
            assert function.__globals__ is r.__dict__ and any(function.__code__ is code for code in projection_codes)
        assert frame.f_locals['add'].__defaults__ is None
        assert frame.f_locals['tensor'].__defaults__==('float64',)
sys.setprofile(watch)
try:
    r.moe_state(c.DEFAULT_IV62);r.moe_trace()
    r.evaluate_moe(c.DEFAULT_IV62,r.moe_trace(),'Identity');c.derive_iv62(c.DEFAULT_IV62)
    c.derive_iv62({});c._parse('{}')
    assert c._load_reference() is r and r._load_owned('_book_iv62_generic59',Path(s.__file__)) is s
finally:sys.setprofile(None)
assert not seen
assert closure=={cp,Path(r.__file__).resolve(),Path(s.__file__).resolve()}
assert s._storage.__code__ in support_seen and s.decoder_trace.__code__ in support_seen
assert projection_seen==projection_codes
# Copy projection is actual local code; no floating conversion/native/sampling call hides inside it.
for function in (r._project_moe,c.derive_iv62):
    node=next(n for n in (rt if function is r._project_moe else ct).body if isinstance(n,ast.FunctionDef) and n.name==function.__name__)
    calls={ast.unparse(n.func) for n in ast.walk(node) if isinstance(n,ast.Call)}
    assert not calls.intersection({'float','math.exp','math.sqrt','_capture_moe','_private_storage'})
# Observe the unchanged real aggregate, terminals and local check utilities.
seen=[];sys.setprofile(watch)
try:report=c.self_check()
finally:sys.setprofile(None)
assert report==dict(status='checked',chapter='IV-62',scope='canonical-actual-producer')
counts=collections.Counter(code.co_qualname for code in seen)
for q in ('self_check','check_private','check_storage','check_public','check_trace','check_parser','check_root','check_cli','check_loaders'):
    assert counts[q]==1,(q,counts[q])
assert counts['_check_copies']==10 and counts['_expect_fault']==9
assert counts['_check_public_copies']==17 and counts['_check_cli_case']==14
for q,total in {
'check_private.<locals>.observe':100,'check_private.<locals>.failed_observer':1,
'check_public.<locals>.Observer.add':1,'check_public.<locals>.CapturedObserver.add':89,
'check_public.<locals>.fail_native':1,'check_trace.<locals>.Once.items':1,'check_trace.<locals>.Fails.items':1,
'check_storage.<locals>.storage_spy':2,'check_storage.<locals>.StoredObserver.add':90,
'check_root.<locals>.fail':1,'check_cli.<locals>.fail':1,'check_cli.<locals>.failed_parse':1}.items():
    assert counts[q]==total,(q,counts[q],total)
for q in ('check_private.<locals>.Accessor.__getitem__','check_private.<locals>.no_native',
          'check_public.<locals>.disabled','check_trace.<locals>.Unreadable.items'):assert counts[q]==0
ordered=[code.co_qualname for code in seen if code.co_name in ('check_private','check_storage','check_public','check_trace','check_parser','check_root','check_cli','check_loaders')]
assert ordered==['check_private','check_storage','check_public','check_trace','check_parser','check_root','check_cli','check_loaders']
# The real process-argv self-check path must call the same complete graph once.
import io,json
from contextlib import redirect_stdout,redirect_stderr
from unittest.mock import patch
seen=[];out,err=io.StringIO(),io.StringIO()
sys.setprofile(watch)
try:
    with patch.object(sys,'argv',[str(cp),'--self-check']),redirect_stdout(out),redirect_stderr(err):status=c.run()
finally:sys.setprofile(None)
assert status==0 and not err.getvalue() and c._parse(out.getvalue())==report
assert collections.Counter(code.co_qualname for code in seen)==counts
print('actual declaring identity, closure and real ordered aggregate observed')
`;
it('pins hostile-cwd three-file closure, declaring identities, direct AST edges and real FINAL B2 ordered check graph — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  const hostile = mkdtempSync(resolve(tmpdir(), 'iv62-canonical-hostile-'));
  try {
    for (const name of ['iv62.py', 'moe_reference.py', 'decoder_reference.py'])
      writeFileSync(resolve(hostile, name), 'raise AssertionError("Hostile cwd project module was imported.")\n');
    expect(await python(['-B', '-c', identityProbe, ROOT], undefined, hostile)).toBe('actual declaring identity, closure and real ordered aggregate observed');
  } finally { rmSync(hostile, { recursive: true, force: true }); }
}, 600_000);

const optimized = load + inventory + String.raw`
if __debug__:raise RuntimeError('This probe requires actual optimized Python.')
# Traverse real optimized lexical code constants at top level; never invoke a check to obtain a hook.
all_checks={}
for module,top,nested in ((c,checks_c,nested_c),(r,checks_r,nested_r)):
    source=compile(Path(module.__file__).read_bytes(),str(Path(module.__file__).resolve()),'exec',dont_inherit=True,optimize=sys.flags.optimize)
    declared={code.co_name:code for code in source.co_consts if type(code) is types.CodeType}
    for name in top:
        families=[]
        for root_code in (module.__dict__[name].__code__,declared[name]):
            pending=[root_code];family=set()
            while pending:
                code=pending.pop();family.add(code)
                pending.extend(v for v in code.co_consts if type(v) is types.CodeType)
            families.append(family)
        family,compiled=families
        if len(family)!=len(compiled) or family!=compiled:raise AssertionError((name,'Actual compiled source family differs.'))
        wanted={name}|{name+'.<locals>.'+suffix for suffix in nested.get(name,())}
        expected={code.co_qualname for code in compiled if not code.co_name.startswith('<') and code.co_flags & inspect.CO_NEWLOCALS}
        actual={code.co_qualname:code for code in family if not code.co_name.startswith('<') and code.co_flags & inspect.CO_NEWLOCALS}
        if name not in expected or not expected<=wanted:raise AssertionError((name,expected,wanted))
        if set(actual)!=expected:raise AssertionError((name,set(actual),expected))
        for q in expected:all_checks[actual[q]]=module.__dict__
poison=object();refused=[]
for code,namespace in all_checks.items():
    closure=tuple(types.CellType(poison) for _ in code.co_freevars) if code.co_freevars else None
    function=types.FunctionType(code,namespace,code.co_name,closure=closure)
    arguments=[poison]*code.co_argcount
    keywords={key:poison for key in code.co_varnames[code.co_argcount:code.co_argcount+code.co_kwonlyargcount]}
    try:function(*arguments,**keywords)
    except RuntimeError as error:
        if 'optimized Python (-O)' not in str(error):raise
        refused.append(code.co_qualname)
    else:raise AssertionError('Explicit entry executed under -O: '+code.co_qualname)
# Guards have not replaced the real check or production functions.
seen=[]
def watch(frame,event,arg):
    if event=='call' and frame.f_code in all_checks:seen.append(frame.f_code.co_qualname)
sys.setprofile(watch)
try:
    trace=r.moe_trace();result=r.evaluate_moe(c.DEFAULT_IV62,trace,'Optimized')
    root_record=c.derive_iv62(c.DEFAULT_IV62);fault=c.derive_iv62({})
    if result['output'] is not result['tensors'][-4]:raise AssertionError('Lost actual Y identity under -O.')
    if r.moe_state(dict(c.DEFAULT_IV62,capacity=-0.0))['capacity']!=0:raise AssertionError('VALUE choice failed under -O.')
    code,out,err=invoke([])
    if code!=0 or err:raise AssertionError('Ordinary CLI stopped grading under -O.')
    code,out,err=invoke(['{}'])
    if code!=0 or err or c._parse(out)['status']!='unavailable':raise AssertionError('Known faults stopped grading under -O.')
finally:sys.setprofile(None)
if seen:raise AssertionError(('Ordinary grading invoked check code under -O.',seen))
try:invoke(['--self-check'])
except RuntimeError as error:
    if 'optimized Python (-O)' not in str(error):raise
else:raise AssertionError('CLI explicit check lacked its own immediate -O refusal.')
print(json.dumps([
    dict(state=c.DEFAULT_IV62,record=root_record),dict(state={},record=fault),
    dict(state=dict(helper='evaluateMoe',value=c.DEFAULT_IV62,prefix='Optimized'),record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps)))],allow_nan=False))
`;
it('calls every actual explicit and nested check code under -O, refusing immediately while ordinary grading stays active — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  for (const packet of JSON.parse(await python(['-B', '-O', '-c', optimized, ROOT]))) await admit(packet, true);
}, 600_000);

const injectedChecks = load + inventory + String.raw`
if not __debug__:raise RuntimeError('Explicit real-check fault probe refuses -O.')
from unittest.mock import patch
first=r.check_private;first_code=first.__code__;maths=r._Capture.exp;maths_code=maths.__code__
for route in ('aggregate','cli'):
    for marker in (c.NumericalFault('NONFINITE','owned check fault'),RuntimeError('unknown check fault'),
                   MemoryError('check resource'),AssertionError('real check assertion')):
        hits=[]
        def watch(frame,event,arg):
            if not __debug__:raise RuntimeError('Explicit first-check watch refuses -O.')
            if event=='call' and frame.f_code in (first_code,maths_code):
                if frame.f_globals is not r.__dict__:raise AssertionError('Declaring globals changed.')
                hits.append(frame.f_code)
        def fail_native(argument):
            if not __debug__:raise RuntimeError('Explicit inner maths fault hook refuses -O.')
            raise marker
        sys.setprofile(watch)
        try:
            with patch.object(r.math,'exp',fail_native):
                try:
                    if route=='aggregate':c.self_check()
                    else:invoke(['--self-check'])
                except BaseException as caught:
                    assert caught is marker
                else:raise AssertionError('Actual aggregate swallowed an inner failure.')
        finally:sys.setprofile(None)
        assert r.check_private is first and first.__code__ is first_code
        assert r._Capture.exp is maths and maths.__code__ is maths_code
        assert len(hits)==2 and hits[0] is first_code and hits[1] is maths_code
print('real first-check and inner maths identities retained for all failures')
`;
it('injects known/unknown/resource/assertion faults INSIDE unchanged real first-check maths and real CLI self-check — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  expect(await python(['-B', '-c', injectedChecks, ROOT])).toBe('real first-check and inner maths identities retained for all failures');
}, 600_000);

const loaderTransactions = load + String.raw`
if not __debug__:raise RuntimeError('Explicit loader transaction probe refuses -O.')
from types import ModuleType
from unittest.mock import patch
names=('_book_iv62_mechanism','_book_iv62_generic59');absent=object()
originals={name:sys.modules.get(name,absent) for name in names}
factory=importlib.util.spec_from_file_location;staged_objects={};ledger_seen=[]
marker=MemoryError('original dependent resource sentinel')
def restore():
    if not __debug__:raise RuntimeError('Explicit cache restoration refuses -O.')
    for name,value in originals.items():
        if value is absent:sys.modules.pop(name,None)
        else:sys.modules[name]=value

def intercepted(name,path,*args,**kwargs):
    if not __debug__:raise RuntimeError('Explicit real loader spec hook refuses -O.')
    spec=factory(name,path,*args,**kwargs);real=spec.loader
    class Loader:
        def create_module(self,module_spec):
            if not __debug__:raise RuntimeError('Explicit real module hook refuses -O.')
            return real.create_module(module_spec)
        def exec_module(self,staged):
            if not __debug__:raise RuntimeError('Explicit real dependent exec hook refuses -O.')
            staged_objects[name]=staged
            if name==names[0]:
                assert staged._IV62_TRANSACTION==[(name,staged)]
            elif name==names[1]:
                helper=sys.modules[names[0]];ledger=helper.__dict__['_IV62_TRANSACTION']
                assert ledger==[(names[0],staged_objects[names[0]]),(name,staged)]
                assert ledger[0][1] is helper and ledger[1][1] is staged
                ledger_seen.append(tuple(ledger))
            real.exec_module(staged)
            if name==fail_at:
                if replace_at is not None:
                    if replacement is absent:sys.modules.pop(replace_at,None)
                    else:sys.modules[replace_at]=replacement
                raise marker
    spec.loader=Loader();return spec
try:
    # A forged marker pair cannot substitute for the actual resolved source file.
    for name,path,load_owned in ((names[0],Path(r.__file__),c._load_reference),
                                (names[1],Path(s.__file__),None)):
        for incumbent in (None,ModuleType(name)):
            if incumbent is not None:
                incumbent.__dict__.update(_IV62_OWNED_PATH=str(path.resolve()),_IV62_LOAD_COMPLETE=True,__file__=str(path.with_name('other.py')))
            sys.modules[name]=incumbent
            try:
                if load_owned is None:r._load_owned(name,path)
                else:load_owned()
            except ImportError:assert name in sys.modules and sys.modules[name] is incumbent
            else:raise AssertionError('Unknown/wrong-file incumbent was adopted.')
            if name==names[1]:
                sys.modules.pop(names[0],None)
                try:c._load_reference()
                except ImportError:
                    assert names[0] not in sys.modules and sys.modules[name] is incumbent
                else:raise AssertionError('New helper adopted an unknown dependent incumbent.')
            restore()
    with patch.object(importlib.util,'spec_from_file_location',intercepted):
        # Preexisting exact support never belongs to the new helper's rollback ledger.
        fail_at=names[0];replace_at=None;replacement=absent
        sys.modules.pop(names[0],None)
        try:c._load_reference()
        except BaseException as caught:assert caught is marker
        else:raise AssertionError('Expected helper failure.')
        assert names[0] not in sys.modules and sys.modules[names[1]] is originals[names[1]]
        for fail_at in names:
            for replace_at in (None,*names):
                for replacement in (ModuleType('replacement'),None,absent):
                    for name in names:sys.modules.pop(name,None)
                    staged_objects.clear();ledger_seen.clear()
                    try:c._load_reference()
                    except BaseException as caught:assert caught is marker
                    else:raise AssertionError('Expected original dependent failure.')
                    assert len(ledger_seen)==1
                    for name in names:
                        if name==replace_at and replacement is not absent:
                            assert name in sys.modules and sys.modules[name] is replacement
                        else:assert name not in sys.modules
finally:restore()
assert c._reference is r and r._support is s
assert all(sys.modules[name] is value for name,value in originals.items() if value is not absent)
print('actual shared staged ledger, dependent rollback, replacements and incumbent identities retained')
`;
it('pins the real NEW shared staging ledger, resource-error rollback, None/deletion/replacements and preexisting identities — SOURCE ONLY, UNRUN', async () => {
  await admittedCaptures();
  expect(await python(['-B', '-c', loaderTransactions, ROOT])).toBe('actual shared staged ledger, dependent rollback, replacements and incumbent identities retained');
}, 600_000);
