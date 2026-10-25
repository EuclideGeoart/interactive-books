// SOURCE ONLY — FluxGeo hold. EVERY import/capture/subprocess/AST/profile/check below UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { DEFAULT_IV64, deriveIV64 } from '../../../src/parts/p15/model/iv64';
import { evaluateSystems, systemsState, systemsTrace } from '../../../src/parts/p15/model/systems';
import { createToyWork } from '../../../src/parts/p15/model/timing-work';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { NumericalFault } from '../../../src/platform/numerics';

type Packet = { state: any; record: any };
const entry = resolve(ROOT, 'oracle/p15/iv64_exact.py');
const selectors: Record<string, string[]> = { DEFAULT_IV64: ['helper'], systemsState: ['helper', 'value'],
  evaluateSystems: ['helper', 'value', 'prefix'], systemsTrace: ['helper', 'calls'], createToyWork: ['helper', 'rows'] };
async function admitWire(wire: string, optimized = false) {
  const report = JSON.parse(await python(['-B', ...(optimized ? ['-O'] : []), entry, '--verify', '-'], wire));
  expect(report.chapter).toBe('IV-64');
  expect(['verified', 'verified-helper', 'verified-expected-fault', 'verified-expected-helper-fault']).toContain(report.status);
  const keys = report.status === 'verified' ? ['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']
    : ['status', 'chapter', 'scope', report.status === 'verified-helper' ? 'helper' : 'code'];
  expect(Object.keys(report)).toEqual(keys);
  expect(report.scope).toBe(({ verified: 'complete-ordered-public-record', 'verified-helper': 'complete-ordered-public-helper',
    'verified-expected-fault': 'complete-unavailable-record', 'verified-expected-helper-fault': 'complete-captured-helper-fault' } as Record<string, string>)[report.status]);
  const packet = JSON.parse(wire) as Packet; // Whole admission has already happened.
  if (report.status === 'verified') expect([report.frames, report.tensors, report.outputs, report.texts])
    .toEqual([packet.record.steps.length, packet.record.tensors.length, Object.keys(packet.record.outputs).length, Object.keys(packet.record.texts).length]);
  else if (report.status === 'verified-helper') expect(report.helper).toBe(packet.state.helper);
  else expect(report.code).toBe(packet.record.error?.code ?? packet.record.code);
  return report;
}
async function admit(packet: Packet, optimized = false) { return await admitWire(transport(packet), optimized); }
async function rejectWire(wire: string, code = 'INVALID_WITNESS', optimized = false) {
  const r = await launch(['-B', ...(optimized ? ['-O'] : []), entry, '--verify', '-'], wire);
  expect(r.error).toBeUndefined(); expect(r.status, r.stderr).toBe(1); expect(r.stderr).toBe('');
  const report = JSON.parse(r.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-64'); expect(report.code).toBe(code);
}
function capture(state: any): Packet {
  const trace = systemsTrace(); let record: any;
  const name = state?.helper;
  const helper = typeof name === 'string' && Object.hasOwn(selectors, name)
    && Object.keys(state).length === selectors[name].length && selectors[name].every(k => Object.hasOwn(state, k)) ? name : undefined;
  try {
    if (!helper) record = deriveIV64(state);
    else if (helper === 'DEFAULT_IV64') record = DEFAULT_IV64;
    else if (helper === 'systemsState') record = systemsState(state.value);
    else if (helper === 'evaluateSystems') {
      const result = evaluateSystems(state.value, trace, state.prefix);
      record = { result, trace: { outputs: trace.outputs, steps: trace.steps } };
    } else if (helper === 'createToyWork') {
      const work = createToyWork(state.rows), checksum = work.run(), inspection = work.inspect();
      record = { rows: work.rows, checksum, inspection };
    } else {
      for (const c of state.calls) trace.add(c.id, c.label, c.equation, c.explanation, c.inputs, c.outputs);
      record = { outputs: trace.outputs, steps: trace.steps };
    }
  } catch (error) {
    if (!(error instanceof NumericalFault)) throw error;
    record = { error: { code: error.code, reason: error.message } };
    if (helper === 'evaluateSystems' || helper === 'systemsTrace') record.trace = { outputs: trace.outputs, steps: trace.steps };
  }
  return { state, record };
}
const call = (id: string, inputs: any = {}, outputs: any = {}) => ({ id, label: 'Actual capture', equation: 'y=x', explanation: 'Saved actual collector.', inputs, outputs });
const traceCalls = () => [call('Large', { '10': 1000000000000000100, '2': -0, '01': -1e300, '4294967295': Number.MAX_VALUE }, { x: -0, big: 1e300 }),
  call('_', {}, { proto__: 1 }), call('a', {}, { b_c: 1 }), call('a_b', {}, { c: 2 })];
function nodePackets(): Record<string, Packet> {
  // Capture each actual producer ONCE; the same saved whole records feed admission AND real D hooks.
  const root = (changes: Record<string, number>) => capture({ ...DEFAULT_IV64, ...changes });
  return { 'root-default': root({}), 'root-D0': root({ D: -0 }),
    'root-upper': root({ B: 4, L: 4, T: 16, D: 8, M: 16, Hq: 4, Hkv: 4, F: 32, V: 32, weightBits: 32, kvBits: 32 }),
    'root-B2': root({ B: 2 }), 'root-MHA': root({ Hkv: 2 }), 'root-8bit': root({ weightBits: 8, kvBits: 8 }), 'root-D3': root({ D: 3 }),
    'helper-default': capture({ helper: 'DEFAULT_IV64' }), 'helper-state': capture({ helper: 'systemsState', value: { ...DEFAULT_IV64, D: -0 } }),
    'helper-evaluate': capture({ helper: 'evaluateSystems', value: { ...DEFAULT_IV64 }, prefix: 'p' }),
    'helper-trace': capture({ helper: 'systemsTrace', calls: traceCalls() }),
    'helper-toy1': capture({ helper: 'createToyWork', rows: 1 }), 'helper-toy3': capture({ helper: 'createToyWork', rows: 3 }) };
}

// All Python below is literal FUTURE TEST SOURCE. No interpreter/parser has evaluated it here.
const load = String.raw`
import ast, contextlib, importlib.util, io, json, sys, types
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve()
paths=(root/'oracle/p15/iv64_exact.py',root/'oracle/p15/systems_authority.py',root/'oracle/p15/decoder_authority.py',root/'oracle/p13/generalization_authority.py')
names=('book_iv_oracle_p13_generalization_authority','book_iv_oracle_p15_decoder_authority','book_iv_oracle_p15_systems_authority')
cachepaths=(paths[3],paths[2],paths[1])
def need(condition,message='Role I invariant'):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    if not condition:raise AssertionError(message)
def identity(marker,operation):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    try:operation()
    except BaseException as error:
        if error is not marker:raise AssertionError('original exception identity lost') from error
    else:raise AssertionError('expected original exception')
def family(code):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    result=[code]
    for child in code.co_consts:
        if type(child) is types.CodeType:result.extend(family(child))
    return result
# Record actual import code BEFORE knowing check names; later compare code objects, including classes/expressions.
imported=set();executed=set()
# Under -O a literal inline audit callback keeps this observation active without invoking a check helper.
sys.addaudithook(lambda event,args: executed.add(Path(args[0].co_filename).resolve()) if event=='exec' and Path(args[0].co_filename).is_absolute() and root in Path(args[0].co_filename).resolve().parents else None)
sys.setprofile(lambda frame,event,arg: imported.add(frame.f_code) if event=='call' else None)
try:
    spec=importlib.util.spec_from_file_location('_iv64_role_i_entry',paths[0])
    e=importlib.util.module_from_spec(spec);sys.modules[spec.name]=e;spec.loader.exec_module(e)
finally:sys.setprofile(None)
a=e.AUTHORITY;s=a._BASE;g=s._GENERIC
modules=(e,a,s,g)
explicit={'_expect_error','_expect_fault','_subset','_changed_word','_leaves','_at','_replace','self_check'}
check_codes=set()
for module in modules:
    for name,fn in vars(module).items():
        if type(fn) is types.FunctionType and fn.__module__==module.__name__ and (name.startswith('check_') or name in explicit):
            pending=[fn.__code__]
            while pending:
                code=pending.pop();check_codes.add(code)
                pending.extend(child for child in code.co_consts if type(child) is types.CodeType)
if __debug__:need(not check_codes.intersection(imported),'actual check/class/hook code on import')
def invoke(args,text=''):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'argv',[str(paths[0])]+args),patch.object(sys,'stdin',io.StringIO(text)),contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):
        status=e.run()
    return status,out.getvalue(),err.getvalue()
def refused(operation,kind=ImportError):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    try:operation()
    except BaseException as error:need(type(error) is kind,('wrong refusal',type(error)))
    else:raise AssertionError('missing refusal')
`;

const ordinary = String.raw`
# Production assertions use explicit raises here so the probe itself remains effective under -O.
seen=set()
sys.setprofile(lambda frame,event,arg:seen.add(frame.f_code) if event=='call' else None)
try:
    request=e.read_json(sys.stdin.read())
    report=e.verify_request(request)
    a.raw_state(dict(a.DEFAULT_STATE,D=-0.0));a.mechanisms(a.DEFAULT_STATE)
    a.expected_public({'helper':'createToyWork','rows':1},{})
    s.PublicTrace().snapshot();g.require(True,'active')
    for operation in (lambda:a._require(False,'active'),lambda:g.require(False,'active'),lambda:a.raw_state({}),lambda:a.verify(request['state'],{})):
        try:operation()
        except a.Fault:pass
        else:raise AssertionError('production guard disabled under optimization')
    out=io.StringIO()
    with contextlib.redirect_stdout(out):status=e.main(['--verify',json.dumps(request,allow_nan=False)])
    if status!=0:raise AssertionError('ordinary main admission failed')
finally:sys.setprofile(None)
if check_codes.intersection(imported|seen):raise AssertionError('actual check code on ordinary production path')
allowed=(set(paths))
project={Path(m.__file__).resolve() for m in list(sys.modules.values()) if m is not None and type(getattr(m,'__file__',None)) is str and root in Path(m.__file__).resolve().parents}
if project!=allowed:raise AssertionError(('strict project closure',project))
if set(executed)!=allowed:raise AssertionError(('strict executed-file closure',set(executed)))
if any(n=='numpy' or n.startswith('numpy.') for n in sys.modules):raise AssertionError('NumPy in independent process')
if e._authority_module() is not a or a._support_module() is not s or s._generic_module() is not g:raise AssertionError('warm dependency identity')
for name,module,path in zip(names,(g,s,a),cachepaths):
    if sys.modules[name] is not module or type(module) is not types.ModuleType or Path(module.__file__).resolve()!=path or Path(module.__spec__.origin).resolve()!=path:raise AssertionError('cache/module/path identity')
support_names=('_generic_module','scalar','fraction','negative','primitive','_frame','_trace_number','_trace_calls','_entries','_plain','_trace_exact')
generic_names=('require','finite','binary64','word','fraction','power_two','nearest_even','rn','negative','bit_exact')
reachable={getattr(s,name).__code__ for name in support_names}|{getattr(g,name).__code__ for name in generic_names}
reachable.update(getattr(s.Graph,name).__code__ for name in ('__init__','save','op','relu','finish'))
reachable.update(getattr(s.PublicTrace,name).__code__ for name in ('__init__','add','snapshot'))
reachable.update((g.Fault.__init__.__code__,g.SemanticFault.__init__.__code__))
pending=list(reachable)
while pending:
    code=pending.pop()
    for child in code.co_consts:
        if type(child) is types.CodeType and child not in reachable:reachable.add(child);pending.append(child)
if any(Path(code.co_filename).resolve() in (paths[2],paths[3]) and code not in reachable for code in seen):raise AssertionError('old decoder/native/generalization task reached')
print('ordinary')
`;

const packetsHook = String.raw`
if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
packets=e.read_json(sys.stdin.read())
labels=['root-default','root-D0','root-upper','root-B2','root-MHA','root-8bit','root-D3','helper-default','helper-state','helper-evaluate','helper-trace','helper-toy1','helper-toy3']
need(list(packets)==labels,'complete ordered actual packet campaign')
seen=set()
sys.setprofile(lambda frame,event,arg:seen.add(frame.f_code) if event=='call' else None)
try:
    # Independent CLI admission of EVERY original whole capture before hook/traverse/clone/callback.
    for packet in packets.values():
        wire=json.dumps(packet,allow_nan=False)
        status,out,err=invoke(['--verify',wire]);need(status==0 and err=='')
        need(e.read_json(out)['status'] in ('verified','verified-helper'))
    need(not check_codes.intersection(seen),'implicit check during verify')
    hook_codes={a.check_actual_packets.__code__,a.check_whole_binding.__code__,a.check_public_mutation.__code__}
    def observe_hooks(frame,event,arg):
        if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        if event=='call':
            seen.add(frame.f_code)
            if hook_codes.issubset(seen):sys.setprofile(None)
    sys.setprofile(observe_hooks)
    a.check_actual_packets(packets)
    for packet in packets.values():
        state,record=packet['state'],packet['record']
        # Whole hook is entered via REAL aggregate; mutation hook also receives the SAME original.
        a.check_public_mutation(state,record,lambda candidate:candidate.update(__role_i_extra=True))
finally:sys.setprofile(None)
for fn in (a.check_actual_packets,a.check_whole_binding,a.check_public_mutation):need(fn.__code__ in seen,'real D hook not reached')
# Negative aggregate inputs cannot masquerade as a complete positive campaign.
for bad in ({},dict(list(packets.items())[:-1]),dict(packets,unknown=packets['root-default'])):
    refused(lambda:a.check_actual_packets(bad),AssertionError)
from copy import deepcopy
bad=deepcopy(packets);bad['root-default']['record']={}
refused(lambda:a.check_actual_packets(bad),a.Fault)
bad=dict(packets);bad['root-default']=dict(state=[],record=dict(status='unavailable',code='INVALID_INPUT',reason='state must be a plain object.'))
need(a.verify(**bad['root-default'])['status']=='verified-expected-fault')
refused(lambda:a.check_actual_packets(bad),AssertionError)
# Positive root-label and helper/preset requirements are REAL, beyond field membership.
bad=dict(packets);bad['root-default']=packets['root-B2']
error=a._expect_error(a.Fault,lambda:a.check_actual_packets(bad))
need(error.code=='INVALID_WITNESS' and str(error)=='record.B: integer value differs.')
# Negative maps require the full label set, not outer order; check the substituted helper before repeating positive campaigns.
for left,right in (('helper-toy1','helper-toy3'),('helper-state','helper-default')):
    bad={left:packets[right],**{name:packet for name,packet in packets.items() if name!=left}}
    refused(lambda:a.check_actual_packets(bad),AssertionError)
print('complete-actual-packets')
`;

it('binds ALL thirteen once-captured actual Node packets through ordinary verify then actual aggregate/whole/mutation hooks — UNRUN', async () => {
  expect(systemsTrace).toBe(decoderTrace);
  const packets = nodePackets();
  for (const packet of Object.values(packets)) await admit(packet);
  for (const [name, packet] of Object.entries(packets)) if (name.startsWith('root-')) {
    const s = packet.state, r = packet.record;
    expect([r.steps.length, r.tensors.length, Object.keys(r.outputs).length, Object.keys(r.texts).length])
      .toEqual([68 + s.Hq + s.T + 3 * s.D, s.D > 0 ? 33 : 32, 274 + s.Hq + 2 * s.T + 38 * s.D, 29]);
    expect(r.tensors.reduce((n: number, t: any) => n + t.values.length, 0)).toBe(353 + s.Hq + 3 * s.T + 34 * s.D);
    expect(Object.keys(r.outputs).slice(31)).toEqual(r.steps.flatMap((f: any) => Object.keys(f.outputs).map(k => f.id + '_' + k)));
    expect(r.texts.timingStatus).toBe('NOT_MEASURED'); expect(Object.hasOwn(r, 'natives')).toBe(false);
    if (s.D === 0) {
      expect(r.tensors.some((t: any) => t.id.endsWith('_AppendRows'))).toBe(false);
      expect(r.outputs.finalCacheBytes).toBe(r.outputs.prefillCacheBytes); expect(r.outputs.appendMAC).toBe(0);
    }
  }
  expect(await python(['-B', '-c', load + packetsHook, ROOT], transport(packets))).toBe('complete-actual-packets');
}, 300_000);

// A separate future producer process imports ONLY canonical code; no authority/gold/expectation factory.
const canonicalCapture = String.raw`
import contextlib, importlib.util, io, json, sys
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();path=root/'code/python/p15/iv64.py'
spec=importlib.util.spec_from_file_location('_iv64_role_i_canonical',path)
c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
if any('/oracle/' in str(getattr(m,'__file__','')) for m in list(sys.modules.values()) if m is not None):raise AssertionError('oracle in canonical capture')
packets={}
for label,changes in (('root-default',{}),('root-D0',{'D':-0.0}),('root-upper',dict(B=4,L=4,T=16,D=8,M=16,Hq=4,Hkv=4,F=32,V=32,weightBits=32,kvBits=32)),('root-B2',{'B':2}),('root-MHA',{'Hkv':2}),('root-8bit',{'weightBits':8,'kvBits':8}),('root-D3',{'D':3})):
    state=dict(c.DEFAULT_IV64,**changes)
    out=io.StringIO()
    with patch.object(sys,'argv',[str(path),'-']),patch.object(sys,'stdin',io.StringIO(json.dumps(state,allow_nan=False))),contextlib.redirect_stdout(out):
        status=c.run()
    if status!=0:raise AssertionError('actual canonical run failed')
    packets[label]=dict(state=state,record=c.strict_json(out.getvalue()))
state=dict(c.DEFAULT_IV64,D=-0.0)
packets['helper-default']=dict(state=dict(helper='DEFAULT_IV64'),record=c.DEFAULT_IV64)
packets['helper-state']=dict(state=dict(helper='systemsState',value=state),record=c.systems_state(state))
trace=c.systems_trace();value=dict(c.DEFAULT_IV64);result=c.evaluate_systems(value,trace,'p')
packets['helper-evaluate']=dict(state=dict(helper='evaluateSystems',value=value,prefix='p'),record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps)))
calls=[dict(id='Large',label='Actual capture',equation='y=x',explanation='Saved actual collector.',inputs={'10':1000000000000000100,'2':-0.0,'01':-1e300,'4294967295':sys.float_info.max},outputs=dict(x=-0.0,big=1e300))]
for identifier,outputs in (('_',dict(proto__=1)),('a',dict(b_c=1)),('a_b',dict(c=2))):
    calls.append(dict(id=identifier,label='Actual capture',equation='y=x',explanation='Saved actual collector.',inputs={},outputs=outputs))
trace=c.systems_trace()
for call in calls:trace.add(*call.values())
packets['helper-trace']=dict(state=dict(helper='systemsTrace',calls=calls),record=dict(outputs=trace.outputs,steps=trace.steps))
for rows in (1,3):
    inspection=c.toy_inspection(rows)
    packets['helper-toy'+str(rows)]=dict(state=dict(helper='createToyWork',rows=rows),record=dict(rows=inspection['rows'],checksum=inspection['checksum'],inspection=inspection))
# Return ORIGINAL wires as strings; Node must not parse binary64 words before ordinary admission.
print(json.dumps({name:json.dumps(packet,allow_nan=False,separators=(',',':')) for name,packet in packets.items()}))
`;
it('closes H historical direct-hook pending with a separate COMPLETE canonical capture admitted before real D hooks — UNRUN', async () => {
  const wires: Record<string, string> = JSON.parse(await python(['-B', '-c', canonicalCapture, ROOT]));
  for (const wire of Object.values(wires)) await admitWire(wire);
  const whole = '{' + Object.entries(wires).map(([name, wire]) => JSON.stringify(name) + ':' + wire).join(',') + '}';
  expect(await python(['-B', '-c', load + packetsHook, ROOT], whole)).toBe('complete-actual-packets');
  for (const wire of [wires['root-default'], wires['helper-evaluate'], wires['helper-trace'], wires['helper-toy3']])
    for (const optimized of [false, true]) {
      await admitWire(wire, optimized);
      expect(await python(['-B', ...(optimized ? ['-O'] : []), '-c', load + ordinary, ROOT], wire)).toBe('ordinary');
    }
}, 300_000);

const baseline = String.raw`
if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
p=e.read_json(sys.stdin.read());state,record=p['state'],p['record']
need(e.verify_request(p)['status'] in ('verified','verified-helper'))
a.check_whole_binding(state,record)
a.check_public_mutation(state,record,lambda candidate:candidate.update(__extra=True))
# Profile the unchanged actual verify function; no wrapper changes the edge being asserted.
actual_verify=a.verify;events=[]
def observe(frame,event,arg):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    if event=='call' and frame.f_code is actual_verify.__code__:events.append('verify')
def mutate(candidate):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    events.append('callback');candidate['__extra']=True
sys.setprofile(observe)
try:a.check_public_mutation(state,record,mutate)
finally:sys.setprofile(None)
need(events[:3]==['verify','callback','verify'])
# A malformed baseline must fail BEFORE clone, roles, traversal, callback. Monitor hooks make the ordering falsifiable.
class Untouchable:
    def __deepcopy__(self,memo):
        if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        raise AssertionError('early clone')
bad={'invalid':Untouchable()};touched=[]
marker=a.Fault('INVALID_WITNESS','bad baseline')
for hook,args in ((a.check_whole_binding,(state,bad)),(a.check_public_mutation,(state,bad,lambda candidate:touched.append('callback')))):
    with patch.object(a,'verify',side_effect=marker),patch.object(a,'expected_public',side_effect=AssertionError('early roles')),patch.object(a,'_leaves',side_effect=AssertionError('early leaves')),patch.object(a,'_at',side_effect=AssertionError('early traversal')):
        identity(marker,lambda:hook(*args))
    refused(lambda:hook(*args),a.Fault)
need(touched==[])
from copy import deepcopy
if 'inspection' in record:
    wordpath=('inspection','X',1);valuepath=('inspection','rows')
else:
    container=record['result'] if 'result' in record else record
    tensors=container['tensors'];index=next(i for i,t in enumerate(tensors) if t['id'].endswith('_toy1_X'))
    prefix=('result',) if 'result' in record else ()
    wordpath=prefix+('tensors',index,'values',1)
    raw_index=next(i for i,t in enumerate(tensors) if t['id'].endswith('_RawState'))
    valuepath=prefix+('tensors',raw_index,'values',3)
need(a._at(record,wordpath)==0)
changed=deepcopy(record);a._replace(changed,wordpath,-0.0);refused(lambda:a.verify(state,changed),a.Fault)
if a._at(record,valuepath)==0:
    changed=deepcopy(record);a._replace(changed,valuepath,-0.0);a.verify(state,changed)
for value in (0.0,-0.0,1.0,-1.0,1e300,-1e300,sys.float_info.max,-sys.float_info.max):
    changed=a._changed_word(value)
    need(a.word(changed)!=a.word(value) and -sys.float_info.max<=changed<=sys.float_info.max)
for marker in (ValueError('callback'),json.JSONDecodeError('callback','x',0),MemoryError('callback'),KeyboardInterrupt('callback')):
    def fail(candidate):
        if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        raise marker
    identity(marker,lambda:a.check_public_mutation(state,record,fail))
print('baseline-first')
`;
it('uses real whole/mutation hooks with baseline-first monitors, finite distinct words and WORD-sign/VALUE-zero roles — UNRUN', async () => {
  for (const packet of [capture({ ...DEFAULT_IV64, D: -0 }), capture({ helper: 'evaluateSystems', value: { ...DEFAULT_IV64, D: -0 }, prefix: 'p' }), capture({ helper: 'createToyWork', rows: 3 })]) {
    await admit(packet);
    expect(await python(['-B', '-c', load + baseline, ROOT], transport(packet))).toBe('baseline-first');
  }
}, 300_000);

it('rejects forged malformed systemsTrace INVALID_REQUEST captures at D-PUBLIC-1 and admits genuine complete stopped collectors — UNRUN', async () => {
  for (const calls of [1, [{ label: '', id: 'bad', equation: '', explanation: '', inputs: {}, outputs: {} }]])
    for (const optimized of [false, true]) await rejectWire(transport({ state: { helper: 'systemsTrace', calls }, record: { error: { code: 'INVALID_REQUEST', reason: typeof calls === 'number' ? 'Trace calls must be a list.' : 'Each trace call requires ordered id,label,equation,explanation,inputs,outputs.' }, trace: { outputs: {}, steps: [] } } }), 'INVALID_REQUEST', optimized);
  const first = call('keep', {}, { x: -0 });
  const cap = Array.from({ length: 513 }, (_, i) => call('s' + i, {}, i === 0 ? { x: -0 } : {}));
  for (const [calls, frames] of [[ [first, call('keep')], 1 ], [ [first, call('bad', { x: 'invalid' })], 1 ], [cap, 512]] as const) {
    const packet = capture({ helper: 'systemsTrace', calls });
    await admit(packet); expect(packet.record.trace.steps).toHaveLength(frames);
    const changed = clone(packet); changed.record.trace.steps.pop(); await rejectWire(transport(changed));
    const noTrace = clone(packet); delete noTrace.record.trace; await rejectWire(transport(noTrace));
  }
  // JSON excludes infinity. Preserve the ACTUAL infinity-fault record; use its equally invalid finite-JSON scalar for CLI admission,
  // then restore infinity only in the in-process request to bind that SAME supplied actual stopped collector.
  const infinite = capture({ helper: 'systemsTrace', calls: [first, call('bad', { x: Infinity })] });
  const serial = { state: { helper: 'systemsTrace', calls: [first, call('bad', { x: 'invalid' })] }, record: infinite.record };
  await admit(serial);
  expect(await python(['-B', '-c', load + String.raw`
p=e.read_json(sys.stdin.read());e.verify_request(p)
p['state']['calls'][1]['inputs']['x']=float('inf')
report=a.verify(p['state'],p['record'])
need(report['status']=='verified-expected-helper-fault' and report['code']=='NONFINITE')
need(len(p['record']['trace']['steps'])==1 and a.word(p['record']['trace']['outputs']['keep_x'])=='8000000000000000')
print('actual-nonfinite-prefix')
`, ROOT], transport(serial))).toBe('actual-nonfinite-prefix');
  expect(await python(['-B', '-c', load + String.raw`
if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
class NoProjection(s.PublicTrace):
    def snapshot(self):
        if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        raise AssertionError('nonpublic fault projected')
def thrown(calls,trace):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    raise marker
state=dict(helper='systemsTrace',calls=[])
for code in ('INVALID_REQUEST','INVALID_WITNESS','ZERO_DIVISOR'):
    marker=a.Fault(code,'exact nonpublic marker')
    need(a.known_fault(marker))
    with patch.object(s,'PublicTrace',NoProjection),patch.object(s,'_trace_calls',thrown):
        identity(marker,lambda:a.expected_public(state,{}));identity(marker,lambda:a.verify(state,{}))
        identity(marker,lambda:a._public_fault(marker))
class Foreign(a.Fault):pass
class ForeignInput(a.InputFault):pass
for marker in (Foreign('NONFINITE','subtype'),ForeignInput('NONFINITE','B','finite-binary64-number'),a.InputFault('NONFINITE','state','plain-record'),a.InputFault('INVALID_INPUT','rows','integer-domain'),g.SemanticFault('NONFINITE','foreign','unmodeled'),MemoryError('resource')):
    identity(marker,lambda:a._public_fault(marker))
# Genuine NONFINITE cannot be represented by JSON state. Test actual trace call directly and its public analogue with a wrong scalar type.
trace=s.PublicTrace();trace.add('keep','','','',{},dict(x=-0.0))
try:trace.add('bad','','','',dict(x=float('inf')), {})
except a.Fault as error:need(type(error) is a.Fault and error.code=='NONFINITE')
else:raise AssertionError('actual nonfinite trace accepted')
need(len(trace.steps)==1 and a.word(trace.outputs['keep_x'])=='8000000000000000')
fixture=e.read_json((root/'fixtures/p15/iv64.json').read_text())
a.check_public_contracts(fixture)
print('producer-gate')
`, ROOT])).toBe('producer-gate');
}, 300_000);

it('binds external trace WORD numeric ordering/proto/collision/large spellings and all inspection15 copies — UNRUN', async () => {
  const trace = capture({ helper: 'systemsTrace', calls: traceCalls() }); await admit(trace);
  expect(Object.keys(trace.record.steps[0].inputs)).toEqual(['2', '10', '01', '4294967295']);
  expect(Object.hasOwn(trace.record.outputs, '__proto__')).toBe(false); expect(trace.record.outputs.a_b_c).toBe(2);
  for (const mutate of [(p: Packet) => { p.record.steps[0].inputs['2'] = 0; }, (p: Packet) => { p.record.steps[0].inputs['01'] = 1e300; },
    (p: Packet) => { p.record.steps[0].inputs['4294967295'] = -Number.MAX_VALUE; }]) {
    const changed = clone(trace); mutate(changed); await rejectWire(transport(changed));
  }
  for (const rows of [1, 3]) {
    const packet = capture({ helper: 'createToyWork', rows }); await admit(packet);
    expect(Object.keys(packet.record.inspection)).toEqual(['algorithm', 'rows', 'X', 'W1', 'W2', 'affine1', 'hiddenLinear', 'hidden', 'affine2', 'Y', 'checksumFolds', 'checksum', 'productsPerRow', 'additionsPerRow', 'reluPerRow']);
    for (const field of ['X', 'W1', 'W2', 'affine1', 'hiddenLinear', 'hidden', 'affine2', 'Y', 'checksumFolds']) {
      const changed = clone(packet); changed.record.inspection[field][0] += 0.5; await rejectWire(transport(changed));
    }
    const missing = clone(packet); delete missing.record.inspection; await rejectWire(transport(missing));
    const sign = clone(packet); expect(Object.is(sign.record.inspection.affine2[7], -0)).toBe(true);
    sign.record.inspection.affine2[7] = 0; await rejectWire(transport(sign));
  }
  expect(await python(['-B', '-c', load + String.raw`
p=e.read_json(sys.stdin.read());e.verify_request(p)
v=p['state']['calls'][0]['inputs']['10']
need(type(v) is int and v!=int(float(v)))
refused(lambda:a.bit_exact(v,float(v)),a.Fault)
print('trace-word')
`, ROOT], transport(trace))).toBe('trace-word');
}, 300_000);

const inventory = String.raw`
if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
# Exact declarations, including nested hooks/classes. Bound-method arities exclude self; None means *args.
entry_arities={
 '_module_file':(2,2),'_source_identity':(2,2),'_guard_modules':(2,2),'_authority_module':(0,0),
 'JSONFault.__init__':(1,1),'RequestFault.__init__':(1,1),'_pairs':(1,1),'_constant':(1,1),'_integer':(1,1),'_floating':(1,1),
 'read_json':(1,1),'read_json.wrapped':(1,1),'read_json.wrapped.invoke':(1,1),'failure':(1,1),'verify_request':(1,1),'main':(1,1),'run':(0,0),'_entry_identity':(0,0),
 'check_cli_contract':(0,0),'check_cli_contract.unknown':(1,1),'check_cli_contract.ForeignDecoder.__init__':(0,0),'check_cli_contract.ForeignDecoder.decode':(1,1),'check_cli_contract.forbidden':(0,None),
 'check_loader_identity':(0,0),'check_declaring_identity':(0,0),'check_optimized':(0,0)}
helper_arities={
 '_module_file':(2,2),'_source_identity':(2,2),'_guard_modules':(2,2),'_support_module':(0,0),
 'InputFault.__init__':(3,3),'known_fault':(1,1),'_require':(2,3),'_finite':(2,2),'raw_state':(1,1),'_prefix':(1,1),
 'IntegerGraph.__init__':(0,0),'IntegerGraph.save':(6,6),'IntegerGraph.product':(3,3),'IntegerGraph.total':(3,3),'IntegerGraph.quotient':(4,4),
 '_phase':(9,10),'_planner':(1,1),'_affine':(4,4),'toy_preview':(1,1),'mechanisms':(1,2),
 '_capture_counts':(1,1),'_capture_counts.multiply':(2,2),'_capture_counts.add':(2,2),'_capture_counts.divide':(2,2),'_capture_counts.capture':(4,4),'_capture_counts.cache':(2,2),'_capture_counts.scratch':(4,4),'_inspection':(1,1),
 '_expect_error':(2,3),'_expect_fault':(2,2),'_subset':(2,2),'_changed_word':(1,1),
 'check_primitives':(0,0),'check_primitives.unknown':(0,None),'check_raw_guards':(0,0),'check_hand_anchors':(1,1),
 'check_whole_binding':(2,2),'check_whole_binding.reverse_fields':(1,1),'check_public_mutation':(3,3),
 'check_baseline_first':(0,0),'check_baseline_first.Untouchable.__deepcopy__':(1,1),'check_baseline_first.callback':(1,1),
 'check_loader_contract':(2,2),'check_loader_contract.restore':(0,0),'check_loader_contract.clear':(0,0),'check_loader_contract.event':(2,2),'check_loader_contract.Loader.exec_module':(1,1),'check_loader_contract.specification':(2,2),'check_loader_contract.creation':(1,1),
 'check_loader_identity':(0,0),'self_check':(1,1),'_tensor':(6,6),'_texts':(2,2),'_toy_projection':(3,3),'_projection':(5,5),
 '_helper_selector':(1,1),'_public_fault':(1,1),'expected_public':(2,2),'verify':(2,2),'_leaves':(1,2),'_at':(2,2),'_replace':(3,3),
 'check_public_contracts':(1,1),'check_public_contracts.broken':(0,0),'check_public_contracts.NoProjection.snapshot':(0,0),'check_public_contracts.rejected_calls':(2,2),'check_actual_packets':(1,1),'check_declaring_identity':(0,0)}
def declarations(tree):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    result={};classes={}
    def visit(body,prefix='',method=False):
        if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        for node in body:
            if isinstance(node,(ast.FunctionDef,ast.AsyncFunctionDef)):
                args=node.args.posonlyargs+node.args.args;receiver=int(method and bool(args) and args[0].arg=='self')
                result[prefix+node.name]=(len(args)-len(node.args.defaults)-receiver,None if node.args.vararg else len(args)-receiver,node)
                visit(node.body,prefix+node.name+'.')
            elif isinstance(node,ast.ClassDef):
                classes[prefix+node.name]=node;visit(node.body,prefix+node.name+'.',True)
            else:
                for field,value in ast.iter_fields(node):
                    if isinstance(value,list) and value and all(isinstance(item,ast.stmt) for item in value):visit(value,prefix,method)
    visit(tree.body);return result,classes
entry_classes={'JSONFault','RequestFault','check_cli_contract.ForeignSyntax','check_cli_contract.ForeignJSONFault','check_cli_contract.ForeignInputFault','check_cli_contract.ForeignDecoder'}
helper_classes={'InputFault','IntegerGraph','check_primitives.Impostor','check_baseline_first.Untouchable','check_loader_contract.Loader','check_public_contracts.ForeignInput','check_public_contracts.NoProjection'}
all_declarations=[]
for module,path,wanted,wanted_classes in zip((e,a),paths[:2],(entry_arities,helper_arities),(entry_classes,helper_classes)):
    tree=ast.parse(path.read_text());declared,classes=declarations(tree)
    need(set(declared)==set(wanted),('actual declarations',set(declared)^set(wanted)))
    need(set(classes)==wanted_classes,('actual classes',set(classes)^wanted_classes))
    real_codes={}
    for value in vars(module).values():
        roots=[value.__code__] if type(value) is types.FunctionType and value.__module__==module.__name__ else [fn.__code__ for fn in vars(value).values() if type(fn) is types.FunctionType] if type(value) is type and value.__module__==module.__name__ else []
        for code in roots:
            for nested in family(code):
                if nested.co_flags&2 and not nested.co_name.startswith('<'):
                    real_codes[nested.co_qualname.replace('.<locals>.','.')]=nested
    need(set(real_codes)==set(wanted),('complete actual named code coverage',set(real_codes)^set(wanted)))
    for name,(minimum,maximum,node) in declared.items():
        need((minimum,maximum)==wanted[name],('arity',name,minimum,maximum))
        code=real_codes[name];args=node.args.posonlyargs+node.args.args
        receiver=int(bool(args) and args[0].arg=='self')
        need(type(code) is types.CodeType and code.co_argcount-receiver==len(args)-receiver and bool(code.co_flags&4)==bool(node.args.vararg),('actual code arity',name))
        top=name.split('.')[0];check=top.startswith('check_') or top in explicit
        if check:
            body=node.body
            if isinstance(body[0],ast.Expr) and isinstance(body[0].value,ast.Constant) and type(body[0].value.value) is str:body=body[1:]
            guard=body[0]
            need(isinstance(guard,ast.If) and ast.unparse(guard.test)=='not __debug__' and isinstance(guard.body[0],ast.Raise) and isinstance(guard.body[0].exc,ast.Call) and ast.unparse(guard.body[0].exc.func)=='RuntimeError',('immediate optimized refusal',name))
            need(not any(isinstance(n,(ast.Yield,ast.YieldFrom)) for n in ast.walk(node)),('deferred generator guard',name))
    all_declarations.append((tree,declared))
# Pin every real declaration/method/nested code object to actual source and globals, including compiler class/expression code.
held=[]
for module,path in zip(modules,paths):
    for name,obj in vars(module).items():
        candidates=((name,obj),) if type(obj) is types.FunctionType else tuple((name+'.'+key,fn) for key,fn in vars(obj).items() if type(fn) is types.FunctionType) if type(obj) is type and obj.__module__==module.__name__ else ()
        for label,fn in candidates:
            if fn.__module__!=module.__name__:continue
            need(fn.__globals__ is vars(module) and Path(fn.__code__.co_filename).resolve()==path,('declaring owner',label))
            nested=tuple(family(fn.__code__));need(all(Path(code.co_filename).resolve()==path for code in nested))
            held.append((module,obj,label,fn,fn.__code__,nested))
need(e.Fault is a.Fault is s.Fault is g.Fault)
need(a.word is s.word is g.word and a.rn is s.rn is g.rn and a.bit_exact is s.bit_exact is g.bit_exact)
need(s.require is g.require and a.InputFault.__bases__==(g.Fault,) and e.JSONFault.__bases__==(g.Fault,) and e.RequestFault.__bases__==(g.Fault,))
need(a.IntegerGraph.__bases__==(object,))
need(e._JSON_DECODER is json.JSONDecoder)
need(e._SYNTAX_CODES==(json.JSONDecoder.decode.__code__,json.JSONDecoder.raw_decode.__code__,json.decoder.JSONObject.__code__,json.decoder.JSONArray.__code__,json.decoder.py_scanstring.__code__))
for owner in (e,a):
    for module,path in zip(modules[1:],paths[1:]):
        owner._source_identity(module,path)
        source_bytes,certificate=owner._DECLARATIONS[module]
        need(source_bytes==path.read_bytes() and certificate)
        for row in certificate:
            if type(row[0]) is types.FunctionType:
                fn,code,defaults,kwdefaults,closure=row
                need(fn.__code__ is code and fn.__defaults__ is defaults and fn.__kwdefaults__ is kwdefaults and fn.__closure__ is closure)
            else:
                cls,bases,mro=row;need(type(cls) is type and cls.__bases__ is bases and cls.__mro__ is mro)
# Exact ordered aggregate edges; nested check bodies are not flattened into these edges.
def calls(node):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    result=[]
    class Visitor(ast.NodeVisitor):
        def visit_FunctionDef(self,node):
            if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        def visit_ClassDef(self,node):
            if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        def visit_Call(self,node):
            if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
            result.append(ast.unparse(node.func));self.generic_visit(node)
    visitor=Visitor()
    for statement in node.body:visitor.visit(statement)
    return result
entry_nodes=all_declarations[0][1];helper_nodes=all_declarations[1][1]
need([c for c in calls(helper_nodes['self_check'][2]) if c.startswith('check_')]==['check_primitives','check_raw_guards','check_hand_anchors','check_baseline_first','check_public_contracts','check_loader_identity','check_declaring_identity'])
need([c for c in calls(entry_nodes['main'][2]) if c=='AUTHORITY.self_check' or c.startswith('check_')]==['AUTHORITY.self_check','check_cli_contract','check_loader_identity','check_declaring_identity','check_optimized'])
# Complete terminal direct project edges (builtins/stdlib excluded); lambda bodies ARE real direct deferred edges.
project_names=set(helper_arities)|set(entry_arities)|{'word','rn','bit_exact','Fault','InputFault','Impostor','Untouchable','Loader','ForeignInput','NoProjection','ForeignSyntax','ForeignJSONFault','ForeignInputFault','ForeignDecoder'}
terminal={
 'check_primitives':{'bit_exact','_BASE.primitive','rn','_BASE.Q','word','_expect_fault','_changed_word','known_fault','Impostor','Fault','_expect_error','toy_preview'},
 'check_raw_guards':{'raw_state','mechanisms','_expect_fault','toy_preview'},
 'check_hand_anchors':{'mechanisms','_subset','bit_exact','toy_preview','_BASE.primitive'},
 'check_whole_binding':{'verify','expected_public','_leaves','_changed_word','check_public_mutation','_replace','word'},
 'check_public_mutation':{'verify','known_fault'},
 'check_baseline_first':{'Untouchable','_expect_fault','check_whole_binding','check_public_mutation'},
 'check_loader_identity':{'check_loader_contract'},
 'check_declaring_identity':{'_source_identity','_expect_error'},
 'check_actual_packets':{'check_whole_binding','bit_exact','raw_state','_helper_selector'},
 'check_public_contracts':{'verify','_expect_fault','_capture_counts','raw_state','bit_exact','_planner','_inspection','toy_preview','_BASE.PublicTrace','_BASE._trace_calls','Fault','InputFault','ForeignInput','_expect_error','_public_fault','expected_public','_BASE._GENERIC.SemanticFault','trace.add'},
 'check_loader_contract':{'_expect_error','restore','clear','load'},
}
# Local callback/trace operations are also pinned independently, rather than mislabeled as top-level declarations.
for name,wanted in terminal.items():
    actual=set(calls(helper_nodes[name][2]))
    relevant={c for c in actual if c in project_names or c.startswith('_BASE.') or c in ('restore','clear','load','trace.add')}
    need(relevant==wanted,('terminal direct graph',name,relevant^wanted))
entry_terminal={
 'check_loader_identity':{'AUTHORITY.check_loader_contract'},
 'check_declaring_identity':{'_entry_identity','AUTHORITY.check_declaring_identity','_source_identity','AUTHORITY._expect_error'},
 'check_cli_contract':{'AUTHORITY.word','read_json','AUTHORITY._expect_error','ForeignSyntax','ForeignJSONFault','ForeignInputFault','Fault','main','failure','verify_request'},
 'check_optimized':set()}
for name,wanted in entry_terminal.items():
    actual=set(calls(entry_nodes[name][2]));relevant={c for c in actual if c in project_names or c.startswith('AUTHORITY.')}
    need(relevant==wanted,('entry terminal graph',name,relevant^wanted))
# Saved-float projection cannot reach numerical kernels. Integer index/shape work remains expressly allowed.
def saved_only(node):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    name=node.name
    need(not set(calls(node)).intersection({'mechanisms','_planner','_capture_counts','toy_preview','_affine','_BASE.primitive','rn','sum','min','max','float','abs','pow'}),('projection recomputes',name))
    for n in ast.walk(node):
        if isinstance(n,ast.BinOp):
            need(not isinstance(n.left,(ast.Subscript,ast.Attribute)) and not isinstance(n.right,(ast.Subscript,ast.Attribute)),('arithmetic directly on saved floating evidence',name))
for name in ('_inspection','_toy_projection','_projection','_texts'):saved_only(helper_nodes[name][2])
# The same source monitor must fail meaningful arithmetic/kernel forgeries, not merely recognize source names.
for source in ("def _inspection(p):\n return p['Y'][0]*2", "def _projection(p):\n return toy_preview(1)"):
    refused(lambda:saved_only(ast.parse(source).body[0]),AssertionError)
for path,name in ((paths[0],'_authority_module'),(paths[1],'_support_module')):
    tree=ast.parse(path.read_text());node=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name==name)
    handlers=[n for n in ast.walk(node) if isinstance(n,ast.ExceptHandler) and ast.unparse(n.type)=='BaseException']
    need(len(handlers)==1 and isinstance(handlers[0].body[0],ast.For) and ast.unparse(handlers[0].body[0].iter)=='reversed(owned)')
    need(isinstance(handlers[0].body[0].body[0],ast.If) and ' is module' in ast.unparse(handlers[0].body[0].body[0].test))
print('declarations-graph')
`;
it('pins complete actual declarations/arities/classes/recursive code/certificates and ordered aggregate/terminal direct graph — UNRUN', async () => {
  expect(await python(['-B', '-c', load + inventory, ROOT])).toBe('declarations-graph');
});

const optimized = String.raw`
if __debug__:raise RuntimeError('expected actual optimized interpreter')
# Reconstruct EVERY real named new check, including nested class methods/hooks, without calling an outer factory.
for module in (e,a):
    stack=[fn.__code__ for name,fn in vars(module).items() if type(fn) is types.FunctionType and fn.__module__==module.__name__ and (name.startswith('check_') or name in explicit)]
    invoked=set()
    while stack:
        code=stack.pop();stack.extend(child for child in code.co_consts if type(child) is types.CodeType)
        if not code.co_flags&2 or code.co_name.startswith('<'):continue
        if code in invoked:continue
        invoked.add(code)
        cell=(lambda value:lambda:value)(None).__closure__[0]
        fn=types.FunctionType(code,vars(module),closure=tuple(cell for _ in code.co_freevars))
        args=[None]*code.co_argcount;kwargs={key:None for key in code.co_varnames[code.co_argcount:code.co_argcount+code.co_kwonlyargcount]}
        try:result=fn(*args,**kwargs)
        except RuntimeError as error:
            if str(error)!='IV64 explicit checks require assertions; remove -O.':raise
        else:raise AssertionError(('missing immediate eager refusal',code.co_qualname,type(result)))
# main self-check must refuse BEFORE fixture read or any actual checker is entered.
with patch.object(Path,'read_text',side_effect=AssertionError('fixture I/O before refusal')):
    try:e.main(['--self-check'])
    except RuntimeError as error:
        if str(error)!='IV64 explicit checks require assertions; remove -O.':raise
    else:raise AssertionError('optimized self-check admitted')
print('eager-optimized')
`;
it('requires immediate synchronous -O refusal for every new real checker/helper/hook/class method while ordinary grading stays active — UNRUN', async () => {
  expect(await python(['-B', '-O', '-c', load + optimized, ROOT])).toBe('eager-optimized');
  for (const packet of [capture({ ...DEFAULT_IV64 }), capture({ helper: 'evaluateSystems', value: { ...DEFAULT_IV64 }, prefix: 'p' }), capture({ helper: 'createToyWork', rows: 3 })]) {
    for (const opt of [false, true]) {
      await admit(packet, opt);
      expect(await python(['-B', ...(opt ? ['-O'] : []), '-c', load + ordinary, ROOT], transport(packet))).toBe('ordinary');
    }
  }
}, 300_000);

const loaders = String.raw`
if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
originals={name:sys.modules[name] for name in names}
certificates={module:dict(module._DECLARATIONS) for module in (e,a)}
def restore():
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    for name,module in originals.items():sys.modules[name]=module
    for owner,saved in certificates.items():owner._DECLARATIONS.clear();owner._DECLARATIONS.update(saved)
saved_spec=importlib.util.spec_from_file_location;saved_create=importlib.util.module_from_spec
replacement=types.ModuleType('foreign_replacement')
try:
    # Reuse both REAL complete loader contract suites, then independently extend their owned failure matrix.
    a.check_loader_contract(e._authority_module,tuple(zip(names,cachepaths)))
    a.check_loader_contract(a._support_module,tuple(zip(names[:2],cachepaths[:2])))
    for loader,owned in ((e._authority_module,names),(a._support_module,names[:2])):
        restore();events=[]
        with patch.object(importlib.util,'spec_from_file_location',side_effect=AssertionError('spec reached before membership gate')):
            for name in owned:
                for incumbent in (None,object(),types.ModuleType(name)):
                    restore();sys.modules[name]=incumbent;refused(loader)
                    need(name in sys.modules and sys.modules[name] is incumbent)
        for phase in ('spec','create','exec'):
            for index,loading in enumerate(owned):
                # Existing dependencies, current slot, and every future slot are independently disturbed.
                for target in owned:
                    for outcome in ('none','object','delete'):
                        if outcome=='delete' and target in owned[index:]:continue
                        restore()
                        for name in owned[index:]:sys.modules.pop(name,None)
                        events=[]
                        def event(stage,name):
                            if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
                            events.append((stage,name))
                            if (stage,name)!=(phase,loading):return
                            if outcome=='delete':sys.modules.pop(target,None)
                            else:sys.modules[target]=None if outcome=='none' else replacement
                        class Loader:
                            def __init__(self,actual):
                                if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
                                self.actual=actual
                            def create_module(self,spec):
                                if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
                                return self.actual.create_module(spec) if hasattr(self.actual,'create_module') else None
                            def exec_module(self,module):
                                if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
                                self.actual.exec_module(module);event('exec',module.__name__)
                        def specification(name,path):
                            if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
                            spec=saved_spec(name,path);spec.loader=Loader(spec.loader);event('spec',name);return spec
                        def creation(spec):
                            if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
                            module=saved_create(spec);event('create',spec.name);return module
                        with patch.object(importlib.util,'spec_from_file_location',specification),patch.object(importlib.util,'module_from_spec',creation):refused(loader)
                        if outcome=='delete':need(target not in sys.modules)
                        else:need(sys.modules[target] is (None if outcome=='none' else replacement))
                        for name in owned[index:]:
                            if name!=target:need(name not in sys.modules,('owned leak',phase,name))
                        for name in owned[:index]:
                            if name!=target:need(sys.modules[name] is originals[name])
                        if phase in ('spec','create'):need(('exec',loading) not in events,'executed after disturbed prestage')
        # Unknown failures at EACH real stage; replacement/deletion/preexisting state is preserved by reverse BaseException rollback.
        for marker in (ValueError('foreign'),json.JSONDecodeError('foreign','x',0),MemoryError('resource'),KeyboardInterrupt('interrupt'),SystemExit('exit')):
            for phase in ('spec','create','exec'):
                for preexisting in (0,1):
                    for outcome in ('keep','none','object','delete'):
                        restore()
                        for name in owned[preexisting:]:sys.modules.pop(name,None)
                        target=owned[-1];loading=owned[-1];events=[]
                        def event(stage,name):
                            if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
                            events.append((stage,name))
                            if (stage,name)!=(phase,loading):return
                            if outcome=='delete':sys.modules.pop(target,None)
                            elif outcome!='keep':sys.modules[target]=None if outcome=='none' else replacement
                            raise marker
                        # Loader/spec/create above resolve the current event closure without replacing production loader code.
                        with patch.object(importlib.util,'spec_from_file_location',specification),patch.object(importlib.util,'module_from_spec',creation):identity(marker,loader)
                        for name in owned[preexisting:]:
                            if name==target and outcome in ('none','object'):need(sys.modules[name] is (None if outcome=='none' else replacement))
                            else:need(name not in sys.modules,('failed owned cleanup',phase,name))
                        for name in owned[:preexisting]:need(sys.modules[name] is originals[name])
        restore();need(loader() is originals[owned[-1]])
finally:restore()
# Cached fake namespace/class/method/default/closure/code and dependency identities must fail before execution.
for owner in (e,a):
    for module,path in zip(modules[1:],paths[1:]):
        owner._source_identity(module,path)
        copied=types.ModuleType(module.__name__);copied.__dict__.update(vars(module))
        refused(lambda:owner._source_identity(copied,path))
        declared=[(module,name,fn) for name,fn in vars(module).items() if type(fn) is types.FunctionType and fn.__module__==module.__name__]
        declared += [(cls,name,fn) for cls in vars(module).values() if type(cls) is type and cls.__module__==module.__name__ for name,fn in vars(cls).items() if type(fn) is types.FunctionType]
        for holder,name,fn in declared:
            code,defaults,kwdefaults,closure=fn.__code__,fn.__defaults__,fn.__kwdefaults__,fn.__closure__
            fake=types.FunctionType(code,dict(vars(module)),fn.__name__,defaults,closure);fake.__module__=module.__name__
            with patch.object(holder,name,fake):refused(lambda:owner._source_identity(module,path))
            fake=types.FunctionType(code,vars(module),fn.__name__,defaults,closure);fake.__module__=module.__name__
            with patch.object(holder,name,fake):refused(lambda:owner._source_identity(module,path))
            try:
                fn.__code__=code.replace(co_name=code.co_name+'_foreign')
                refused(lambda:owner._source_identity(module,path))
            finally:fn.__code__=code
            try:
                fn.__defaults__=(object(),)
                refused(lambda:owner._source_identity(module,path))
            finally:fn.__defaults__=defaults
            try:
                fn.__kwdefaults__={'foreign':object()}
                refused(lambda:owner._source_identity(module,path))
            finally:fn.__kwdefaults__=kwdefaults
            owner._source_identity(module,path)
        for name,cls in list(vars(module).items()):
            if type(cls) is type and cls.__module__==module.__name__:
                fake=type(name,cls.__bases__,{'__module__':module.__name__})
                with patch.object(module,name,fake):refused(lambda:owner._source_identity(module,path))
for module,field in ((a,'_BASE'),(s,'_GENERIC')):
    with patch.object(module,field,object()):refused(e._authority_module)
for module,fields in ((a,('Fault','word','rn','bit_exact')),(s,('Fault','require','word','rn','bit_exact'))):
    for field in fields:
        with patch.object(module,field,object()):refused(e._authority_module)
for module in modules[1:]:
    with patch.object(module,'__file__','/foreign/wrong.py'):refused(e._authority_module)
    with patch.object(module,'__spec__',None):refused(e._authority_module)
    with patch.object(module,'__name__','foreign_name'):refused(e._authority_module)
# Entry module/globals/certificate are independently checked before ordinary verify_request.
e._entry_identity();original=e.verify_request
with patch.object(e,'verify_request',types.FunctionType(original.__code__,vars(e),original.__name__,original.__defaults__,original.__closure__)):
    refused(e._entry_identity)
e._entry_identity()
print('loaders-identity')
`;
it('exercises BOTH actual loaders with all-stage incumbent appearances/None/owned rollback and fake declarations under hostile cwd — UNRUN', async () => {
  const cwd = mkdtempSync(resolve(tmpdir(), 'iv64-independent-source-'));
  try {
    for (const name of ['iv64_exact.py', 'systems_authority.py', 'decoder_authority.py', 'generalization_authority.py'])
      writeFileSync(resolve(cwd, name), 'raise AssertionError("hostile cwd source must not load")\n');
    expect(await python(['-B', '-c', load + loaders, ROOT], undefined, cwd)).toBe('loaders-identity');
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}, 300_000);

const parserAndDispatch = String.raw`
if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
for text in ('-0','-0.0','-0e0'):need(a.word(e.read_json(text))=='8000000000000000')
need(e.read_json('1'+'0'*308)==10**308)
need(e.read_json(str(a.MAX_FINITE_INTEGER))==a.MAX_FINITE_INTEGER)
for text in ('9'*309,'1'+'0'*309,str(a.MAX_FINITE_INTEGER+1),'NaN','Infinity','-Infinity','1e9999','{"x":1,"x":2}','{"x":{"z":1,"z":2}}'):
    refused(lambda:e.read_json(text),e.JSONFault)
for text in ('','{','[1,]','{} {}','{"x":01}'):
    try:e.read_json(text)
    except e.JSONFault as error:
        need(type(error) is e.JSONFault and type(error.__cause__) is json.JSONDecodeError)
        tail=error.__cause__.__traceback__
        while tail.tb_next is not None:tail=tail.tb_next
        need(tail.tb_frame.f_code in e._SYNTAX_CODES and error.__cause__.doc is text)
    else:raise AssertionError('actual malformed syntax admitted')
class ForeignSyntax(json.JSONDecodeError):pass
class ForeignJSON(e.JSONFault):pass
class ForeignRequest(e.RequestFault):pass
class ForeignFault(a.Fault):pass
class ForeignInput(a.InputFault):pass
markers=(ValueError('foreign'),json.JSONDecodeError('foreign','{}',0),ForeignSyntax('subtype','{}',0),ForeignJSON('subtype'),ForeignRequest('subtype'),ForeignFault('INVALID_WITNESS','subtype'),ForeignInput('NONFINITE','B','finite-binary64-number'),a.Fault('UNKNOWN_CODE','unknown'),MemoryError('resource'),RecursionError('resource'),KeyboardInterrupt('interrupt'),AssertionError('programmer'))
def thrown(value):
    if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    raise marker
for hook,text in (('_pairs','{}'),('_constant','NaN'),('_integer','1'),('_floating','1.0')):
    for marker in markers:
        with patch.object(e,hook,thrown):
            identity(marker,lambda:e.read_json(text));identity(marker,lambda:invoke(['--verify',text]))
class ForeignDecoder:
    def __init__(self,**hooks):
        if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
    def decode(self,text):
        if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        raise marker
for marker in markers:
    with patch.object(json,'JSONDecoder',ForeignDecoder):identity(marker,lambda:e.read_json('{}'))
for marker in markers[3:]:identity(marker,lambda:e.failure(marker))
request='{"state":{"helper":"DEFAULT_IV64"},"record":{"B":1,"L":2,"T":3,"D":2,"M":4,"Hq":2,"Hkv":1,"F":8,"V":8,"weightBits":16,"kvBits":16}}'
for marker in (e.JSONFault('known'),e.RequestFault('known'),a.Fault('INVALID_WITNESS','known'),a.Fault('ZERO_DIVISOR','known'),a.InputFault('NONFINITE','B','finite-binary64-number'),g.SemanticFault('NONFINITE','scalar','finite')):
    with patch.object(a,'verify',side_effect=marker):
        status,out,err=invoke(['--verify',request]);report=e.read_json(out)
        need(status==1 and err=='' and list(report)==['status','chapter','code','reason'] and report['code']==marker.code)
for marker in markers:
    with patch.object(a,'verify',side_effect=marker):identity(marker,lambda:invoke(['--verify',request]))
# Critical: fault INSIDE unchanged REAL FIRST check, through actual primitive; no dummy check name or wrapper reroute.
fixture=e.read_json((root/'fixtures/p15/iv64.json').read_text())
first=a.check_primitives;first_code=first.__code__;original_primitive=s.primitive
for marker in (AssertionError('inside real first'),a.Fault('INVALID_WITNESS','inside real first'),ValueError('inside real first'),MemoryError('inside real first'),ForeignFault('INVALID_WITNESS','inside subtype')):
    seen=set()
    def inside(kind,left,right):
        if not __debug__:raise RuntimeError('Role I checks require assertions enabled.')
        raise marker
    for operation in (lambda:a.self_check(fixture),lambda:invoke(['--self-check'])):
        with patch.object(s,'primitive',inside):
            sys.setprofile(lambda frame,event,arg:seen.add(frame.f_code) if event=='call' else None)
            try:identity(marker,operation)
            finally:sys.setprofile(None)
        need(a.check_primitives is first and first.__code__ is first_code)
        need(a.self_check.__code__ in seen and first_code in seen and inside.__code__ in seen)
        need(a.check_raw_guards.__code__ not in seen and e.check_cli_contract.__code__ not in seen,'continued after real first failure')
need(s.primitive is original_primitive)
# Dispatch --self-check outside Fault catch is pinned as AST, not just inferred from a failure name.
tree=ast.parse(paths[0].read_text());main=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='main')
need(isinstance(main.body[0],ast.If) and ast.unparse(main.body[0].test)=="argv == ['--self-check']")
need(any(isinstance(n,ast.Call) and ast.unparse(n.func)=='AUTHORITY.self_check' for n in ast.walk(main.body[0])))
need(not any(isinstance(n,ast.Try) for n in ast.walk(main.body[0])))
print('parser-dispatch')
`;
it('pins actual-origin parser classification, exact known classes/codes and SAME faults thrown INSIDE unchanged first-check primitive — UNRUN', async () => {
  expect(await python(['-B', '-c', load + parserAndDispatch, ROOT])).toBe('parser-dispatch');
}, 300_000);

it('requires ONLY --verify JSON|- or explicit --self-check, misuse2 and exact ordered rejection/report envelopes — UNRUN', async () => {
  for (const args of [[], ['--verify'], ['--self-check', '{}'], ['--unknown', '{}'], ['{}'], ['--verify', '{}', 'extra']]) {
    const result = await launch(['-B', entry, ...args]); expect(result.status).toBe(2); expect(result.stdout).toBe('');
  }
  for (const source of ['', '{', '[1,]', '{} {}', '{"state":NaN,"record":null}', '{"state":Infinity,"record":null}', '{"state":-Infinity,"record":null}',
    '{"state":1e309,"record":null}', '{"state":' + '9'.repeat(309) + ',"record":null}', '{"state":' + '1'.repeat(310) + ',"record":null}',
    '{"state":{},"state":{},"record":{}}', '{"state":{},"record":{"x":0,"x":1}}']) await rejectWire(source, 'INVALID_JSON');
  for (const source of ['{}', '[]', '{"record":{},"state":{}}', '{"state":{},"record":{},"extra":0}']) await rejectWire(source, 'INVALID_REQUEST');
  const packet = capture({ helper: 'createToyWork', rows: 1 }); await admit(packet);
  expect(JSON.parse(await python(['-B', entry, '--verify', transport(packet)]))).toEqual(await admit(packet));
  for (const field of ['outputs', 'steps', 'tensors', 'texts']) {
    const root = capture({ ...DEFAULT_IV64 }); await admit(root);
    const missing = clone(root); delete missing.record[field]; await rejectWire(transport(missing));
    const empty = clone(root); empty.record[field] = ['outputs', 'texts'].includes(field) ? {} : []; await rejectWire(transport(empty));
  }
}, 300_000);

it('runs the ACTUAL final explicit aggregate only after actual whole admission and keeps optimized refusal separate — UNRUN', async () => {
  const packet = capture({ ...DEFAULT_IV64 }); await admit(packet);
  expect(await python(['-B', '-c', load + String.raw`
p=e.read_json(sys.stdin.read());e.verify_request(p)
fixture=e.read_json((root/'fixtures/p15/iv64.json').read_text())
a.self_check(fixture);e.check_cli_contract();e.check_loader_identity();e.check_declaring_identity()
# Explicit actual CLI aggregate includes its own real -O child source; this outer test remains entirely UNRUN.
status,out,err=invoke(['--self-check']);need(status==0 and err=='' and 'actual producer capture campaign remains separate' in out)
print('explicit-aggregate')
`, ROOT], transport(packet))).toBe('explicit-aggregate');
  const r = await launch(['-B', '-O', entry, '--self-check']); expect(r.status).not.toBe(0); expect(r.stdout).toBe('');
}, 300_000);
