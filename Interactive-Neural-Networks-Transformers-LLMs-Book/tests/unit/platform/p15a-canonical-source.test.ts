// SOURCE ONLY — all imports, processes, authority, AST/profile and checks remain UNRUN.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { transport } from '../p13/float_support';

const canonicalPath = resolve(ROOT, 'code/python/p15/iv59.py');
const authorityPath = resolve(ROOT, 'oracle/p15/iv59_exact.py');
const loadCanonical = String.raw`
import contextlib,importlib.util,io,json,struct,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
cp=Path(sys.argv[1]).resolve()/'code/python/p15/iv59.py'
spec=importlib.util.spec_from_file_location('_iv59_h_canonical',cp)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
r=c._reference

def invoke(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[str(cp),*args]
        sys.stdin=io.StringIO(payload) if isinstance(payload,str) else payload
        out,err=io.StringIO(),io.StringIO()
        with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):status=c.run()
        return status,out.getvalue(),err.getvalue()
    finally:sys.argv,sys.stdin=argv,stdin

def identity(marker,action):
    try:action()
    except BaseException as caught:assert caught is marker
    else:raise AssertionError('Exception identity was swallowed.')

def unavailable(response,code='INVALID_INPUT',reason=None):
    status,out,err=response
    assert status==0 and not err
    result=json.loads(out)
    assert tuple(result)==('status','code','reason')
    assert result['status']=='unavailable' and result['code']==code
    if reason is not None:assert result['reason']==reason
    return result

def word(value):return struct.pack('>d',value)
`;

const strictCli = loadCanonical + String.raw`
captured_queries=[]
raw=dict(c.DEFAULT_IV59)
replacement=dict(raw,token0=512,token1=98,positionScale=-0.0,q1=-0.0,biasEOS=-0.0)
for args,payload,expected in (([],'',raw),([json.dumps(replacement)],'',replacement),(['-'],json.dumps(replacement),replacement)):
    status,out,err=invoke(args,payload)
    assert status==0 and not err
    record=json.loads(out)
    assert tuple(record)==('status','outputs','steps','tensors','texts') and record['status']=='defined'
    captured_queries.append(dict(state=expected,record=record))
# Complete replacement, including scalar JSON, never a partial-default merge.
for payload in ('{}','{"token0":97}','null','[]','true','0'):
    unavailable(invoke([payload]));unavailable(invoke(['-'],payload))
for payload in ('{','{} trailing','{"x":0,"x":1}','{"nested":{"x":0,"x":1}}',
                'NaN','Infinity','-Infinity','1e9999','-1e9999'):
    unavailable(invoke([payload]));unavailable(invoke(['-'],payload))
for args in (['--bad'],['{}','{}'],['--self-check','{}'],['-','{}']):
    status,out,err=invoke(args)
    assert status==2 and out=='' and err=='Usage: iv59.py [JSON|-|--self-check]\n'
try:c.run([])
except TypeError:pass
else:raise AssertionError('run must take zero Python arguments.')
for literal in ('-0','-0.0'):
    assert word(c.strict_json(literal))==word(-0.0)
    payload='{'+','.join(json.dumps(k)+':'+(str(v) if k in ('token0','token1') else literal) for k,v in raw.items())+'}'
    parsed=c.strict_json(payload)
    for key in tuple(raw)[2:]:assert word(parsed[key])==word(-0.0)
    status,out,err=invoke(['-'],payload);assert status==0 and not err
    record=json.loads(out)
    captured_queries.append(dict(state=parsed,record=record))
# The parser's own 309-digit guard needs no process-global digit-limit mutation.
limit=sys.get_int_max_str_digits()
for digits in (310,5000):
    huge='9'*digits
    for payload in (huge,'-'+huge,'{"q1":'+huge+'}','{"q1":-'+huge+'}'):
        unavailable(invoke([payload]),reason='JSON integer exceeds the bounded numeric domain.')
        unavailable(invoke(['-'],payload),reason='JSON integer exceeds the bounded numeric domain.')
assert sys.get_int_max_str_digits()==limit
bounded='9'*309
assert type(c.strict_json(bounded)) is int
encoded='{'+','.join(json.dumps(k)+':'+(bounded if k=='q1' else json.dumps(v)) for k,v in raw.items())+'}'
unavailable(invoke([encoded]),reason='q1 must be between -1 and 1.')
original_parser=c.strict_json;original_scalar=r._evaluate_decoder_mechanics
try:
    known=c._ParseFault('known parser fault')
    def failed_parser(_source):raise known
    c.strict_json=failed_parser
    for args,payload in ((['{}'],''),(['-'],'{}')):unavailable(invoke(args,payload),reason=str(known))
    for marker in (c.NumericalFault('NONFINITE','parser numerical'),ValueError('parser value'),
                   json.JSONDecodeError('parser JSON','',0),TypeError('parser type'),
                   RuntimeError('parser runtime'),MemoryError('parser memory'),RecursionError('parser recursion')):
        def failed_parser(_source):raise marker
        c.strict_json=failed_parser
        for args,payload in ((['{}'],''),(['-'],'{}')):identity(marker,lambda:invoke(args,payload))
    c.strict_json=original_parser
    for marker in (c._ParseFault('stdin parser class'),OSError('stdin IO'),MemoryError('stdin resource')):
        class BrokenInput:
            def read(self):raise marker
        identity(marker,lambda:invoke(['-'],BrokenInput()))
    # Inject inside the real evaluation chain; derive and run remain unchanged.
    for marker in (ValueError('scalar value'),c._ParseFault('scalar parser class'),
                   json.JSONDecodeError('scalar JSON','',0),TypeError('scalar type'),MemoryError('scalar resource')):
        def failing_scalar(*_args):raise marker
        r._evaluate_decoder_mechanics=failing_scalar
        for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw))):
            identity(marker,lambda:invoke(args,payload))
    known=c.NumericalFault('NONFINITE','known scalar fault')
    def failing_scalar(*_args):raise known
    r._evaluate_decoder_mechanics=failing_scalar
    for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw))):
        unavailable(invoke(args,payload),known.code,known.reason)
finally:c.strict_json=original_parser;r._evaluate_decoder_mechanics=original_scalar
print(json.dumps(captured_queries,allow_nan=False))
`;
it('keeps zeroarg/default/replacement/stdin and narrow parser boundaries — SOURCE ONLY, UNRUN', async () => {
  const queries = JSON.parse(await python(['-c', strictCli, ROOT])) as SavedRoot[];
  for (const saved of queries) await admitRoot(saved);
  for (const { state, record } of queries) {
    expect(Object.keys(record.steps[0].inputs)).toEqual(Object.keys(state));
    Object.entries(state).forEach(([key, value], i) => {
      for (const actual of [record.steps[0].inputs[key], record.steps[0].outputs[key],
        record.outputs['setup_' + key], record.tensors[0].values[i]]) {
        expect(Object.is(actual, value), key).toBe(true);
      }
    });
  }
});

// Each producer record is saved from its own native calls, with no oracle-generated baseline.
const captureActual = loadCanonical + String.raw`
raw=dict(c.DEFAULT_IV59)
roots=[]
for state in (raw,dict(raw,o1=0.0,f1=0.0,o2=0.0,f2=0.0),
              dict(raw,token0=512,token1=98,positionScale=-0.0,q1=-0.0,biasEOS=-0.0),
              dict(raw,token1=98)):
    roots.append(dict(state=state,record=c.derive_iv59(state)))
helpers=[]
def capture(selector):
    name=selector['helper']
    trace=None
    if name in ('decoderBlock','evaluateDecoder','decoderTrace'):trace=c.decoder_trace()
    try:
        if name=='DEFAULT_IV59':record=c.DEFAULT_IV59
        elif name=='decoderState':record=c.decoder_state(selector['value'])
        elif name=='decoderBlock':
            result=c.decoder_block(selector['features'],selector['gains'],trace,selector['prefix'])
            record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
        elif name=='evaluateDecoder':
            result=c.evaluate_decoder(selector['value'],trace,selector['prefix'])
            record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))
        elif name=='decoderTrace':
            for call in selector['calls']:
                trace.add(*(call[key] for key in ('id','label','equation','explanation','inputs','outputs')))
            record=dict(outputs=trace.outputs,steps=trace.steps)
        else:raise AssertionError('Unrecognized harness selector.')
    except c.NumericalFault as fault:
        record=dict(error=dict(code=fault.code,reason=fault.reason))
        if trace is not None:record['trace']=dict(outputs=trace.outputs,steps=trace.steps)
    helpers.append(dict(state=selector,record=record))
capture(dict(helper='DEFAULT_IV59'))
capture(dict(helper='decoderState',value=raw))
capture(dict(helper='decoderState',value=dict(raw,q1=-0.0,biasA=-0.0)))
capture(dict(helper='decoderState',value=dict(raw,token0=True)))
capture(dict(helper='decoderState',value={}))
gains=dict(q=-0.0,k=0.5,v=-1.0,o=0.0,f=0.0)
for T in (1,2,3):
    capture(dict(helper='decoderBlock',features=[16.0,-16.0]*T,gains=gains,prefix='bounded'+str(T)))
for selector in (dict(helper='decoderBlock',features=[-0.0,0.0],gains=gains,prefix='Signed'),
                 dict(helper='decoderBlock',features=[17.0,0.0],gains={},prefix='bad-prefix'),
                 dict(helper='decoderBlock',features=[1.0,0.0],gains=dict(gains,q=2,f=True),prefix='bad-prefix'),
                 dict(helper='decoderBlock',features=[1.0,0.0],gains=gains,prefix='bad-prefix'),
                 dict(helper='evaluateDecoder',value=raw,prefix='observed'),
                 dict(helper='evaluateDecoder',value=dict(raw,token0=512,token1=512,positionScale=-0.0),prefix='EOS'),
                 dict(helper='evaluateDecoder',value={},prefix='bad-prefix')):capture(selector)
def call(identifier):
    return dict(id=identifier,label='Capture',equation='y=x',explanation='Copy the actual operand.',
                inputs=dict(x=-0.0,count=2),outputs=dict(y=-0.0,count=2))
capture(dict(helper='decoderTrace',calls=[]))
capture(dict(helper='decoderTrace',calls=[call('first'),call('second')]))
capture(dict(helper='decoderTrace',calls=[call('same'),call('same')]))
capture(dict(helper='decoderTrace',calls=[call('')]))
capture(dict(helper='decoderTrace',calls=[call('frame'+str(i)) for i in range(513)]))
# F1/F2/F3: actual public captures, with no implementation repair in this worker.
ordered=dict(id='entryOrder',label='Ordering',equation='copy',explanation='Canonical numeric keys first.',
             inputs=dict([('beta',1.0),('10',-0.0),('2',2.0),('01',3.0),('0',4.0),
                          ('4294967294',5.0),('4294967295',6.0),('-0',7.0),('1e0',8.0),('__proto__',-0.0)]),
             outputs=dict([('tail',-0.0),('10',10.0),('2',2.0),('01',1.0),('0',0.0)]))
capture(dict(helper='decoderTrace',calls=[ordered]))
proto=dict(id='_',label='Prototype alias',equation='copy',explanation='Skip only the exact legacy alias.',
           inputs=dict(__proto__=-0.0),outputs=dict(proto__=-0.0,keep=2.0,proto___=3.0))
normal_proto=dict(id='__proto__',label='Ordinary alias',equation='copy',explanation='A longer alias is ordinary.',
                  inputs={},outputs=dict(x=-0.0))
capture(dict(helper='decoderTrace',calls=[proto,normal_proto]))
large=dict(id='large',label='Finite operands',equation='copy',explanation='Trace operands are finite numbers, not bounded model gains.',
           inputs=dict(x=10**300,z=-0.0,edge=1.7976931348623157e308,odd=2**53+1,spelling=1000000000000000100),
           outputs=dict(y=-(10**300),z=-0.0,count=2,edge=-1.7976931348623157e308))
capture(dict(helper='decoderTrace',calls=[large]))
print(json.dumps(dict(roots=roots,helpers=helpers),allow_nan=False))
`;

type SavedRoot = {
  state: Record<string, number>;
  record: {
    status: string;
    outputs: Record<string, number>;
    steps: Array<{ id: string; inputs: Record<string, number>; outputs: Record<string, number> }>;
    tensors: Array<{ id: string; values: Array<number | boolean>; dtype: string; precision: number }>;
    texts: Record<string, string | string[]>;
  };
};
type SavedHelper = { state: Record<string, unknown>; record: Record<string, unknown> };
async function admitRoot(saved: SavedRoot) {
  const report = JSON.parse(await python([authorityPath, '--verify', '-'], transport(saved)));
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'frames', 'tensors', 'outputs', 'texts']);
  expect(report).toEqual({ status: 'verified', chapter: 'IV-59', scope: 'complete-ordered-public-record', frames: 198, tensors: 115, outputs: 642, texts: 25 });
}
async function admitHelper(saved: SavedHelper) {
  const report = JSON.parse(await python([authorityPath, '--verify', '-'], transport(saved)));
  if ('error' in saved.record) {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'code']);
    expect(report).toEqual({ status: 'verified-expected-helper-fault', chapter: 'IV-59', scope: 'complete-captured-helper-fault', code: (saved.record.error as { code: string }).code });
  } else {
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'scope', 'helper']);
    expect(report).toEqual({ status: 'verified-helper', chapter: 'IV-59', scope: 'complete-ordered-public-helper', helper: saved.state.helper });
  }
}
const suppliedTraceWholeBinding = String.raw`
import importlib.util,inspect,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
sys.dont_write_bytecode=True
path=Path(sys.argv[1]).resolve()/'oracle/p15/iv59_exact.py'
spec=importlib.util.spec_from_file_location('_iv59_h_supplied_trace',path)
entry=importlib.util.module_from_spec(spec);spec.loader.exec_module(entry)
a=entry.AUTHORITY;ap=path.with_name('decoder_authority.py')
for name,parameters,defaults in (('_trace_number',('value','path'),None),
                                ('_trace_calls',('calls','trace'),None),
                                ('_trace_exact',('actual','expected','path'),('record',)),
                                ('check_whole_binding',('state','record'),None)):
    function=getattr(a,name)
    assert function.__module__==a.__name__ and function.__globals__ is vars(a)
    assert Path(function.__code__.co_filename).resolve()==ap
    assert tuple(inspect.signature(function).parameters)==parameters
    assert function.__code__.co_argcount==len(parameters) and function.__defaults__==defaults
packet=entry.read_json(sys.stdin.read())
# The same supplied ACTUAL canonical capture was independently admitted before this hook.
a.check_whole_binding(packet['state'],packet['record'])
print('supplied actual large trace whole-binding hook completed')
`;
it('admits each actual whole root and full helper collector with its OWN native leaves before claims — SOURCE ONLY, UNRUN', async () => {
  const saved = JSON.parse(await python(['-c', captureActual, ROOT])) as { roots: SavedRoot[]; helpers: SavedHelper[] };
  for (const root of saved.roots) await admitRoot(root);
  for (const helper of saved.helpers) await admitHelper(helper);
  type TraceProjection = { outputs: Record<string, number>; steps: Array<{ inputs: Record<string, number>; outputs: Record<string, number> }> };
  const tracePacket = (id: string) => saved.helpers.find(h => h.state.helper === 'decoderTrace'
    && (h.state.calls as Array<{ id: string }>)[0]?.id === id)!;
  const projected = (id: string) => tracePacket(id).record as TraceProjection;
  expect(await python(['-c', suppliedTraceWholeBinding, ROOT], transport(tracePacket('large'))))
    .toBe('supplied actual large trace whole-binding hook completed');
  const ordered = projected('entryOrder');
  expect(Object.keys(ordered.steps[0].inputs)).toEqual(['0', '2', '10', '4294967294', 'beta', '01', '4294967295', '-0', '1e0', '__proto__']);
  expect(Object.keys(ordered.steps[0].outputs)).toEqual(['0', '2', '10', 'tail', '01']);
  expect(Object.keys(ordered.outputs)).toEqual(['entryOrder_0', 'entryOrder_2', 'entryOrder_10', 'entryOrder_tail', 'entryOrder_01']);
  expect(Object.is(ordered.steps[0].inputs['10'], -0)).toBe(true);
  const proto = projected('_');
  expect(Object.keys(proto.steps[0].inputs)).toEqual(['__proto__']);
  expect(Object.keys(proto.steps[0].outputs)).toEqual(['proto__', 'keep', 'proto___']);
  expect(Object.hasOwn(proto.outputs, '__proto__')).toBe(false);
  expect(Object.keys(proto.outputs)).toEqual(['__keep', '__proto___', '__proto___x']);
  expect(Object.is(proto.steps[0].outputs.proto__, -0)).toBe(true);
  expect(Object.is(proto.outputs.__proto___x, -0)).toBe(true);
  const large = projected('large');
  expect(large.steps[0].inputs.x).toBe(1e300); expect(large.steps[0].outputs.y).toBe(-1e300);
  expect(large.steps[0].inputs.edge).toBe(Number.MAX_VALUE); expect(large.steps[0].outputs.edge).toBe(-Number.MAX_VALUE);
  expect(large.steps[0].inputs.odd).toBe(9007199254740992);
  expect(large.steps[0].inputs.spelling).toBe(1000000000000000100);
  expect(Object.is(large.outputs.large_z, -0)).toBe(true); expect(large.outputs.large_count).toBe(2);
  const [central, zero, signed, future] = saved.roots;
  const table = (root: SavedRoot, id: string) => root.record.tensors.find(t => t.id === id)!;
  const sameWords = (a: Array<number | boolean>, b: Array<number | boolean>) => {
    expect(a.length).toBe(b.length);
    a.forEach((value, i) => expect(Object.is(value, b[i]), `cell ${i}`).toBe(true));
  };
  for (const root of saved.roots) {
    const { record } = root;
    expect(Object.keys(record)).toEqual(['status', 'outputs', 'steps', 'tensors', 'texts']);
    expect(record.tensors.reduce((count, tensor) => count + tensor.values.length, 0)).toBe(640);
    expect(Object.keys(record.outputs).slice(0, 12)).toEqual(['nextTokenId', 'nextTokenProbability', 'blockCount', 'observedPositions', 'featureWidth', 'hiddenWidth', 'vocabularySize', 'sqrtCalls', 'expCalls', 'nativeElementaryCalls', 'frames', 'tensorCount']);
    const aliases = record.steps.flatMap(frame => Object.keys(frame.outputs).map(key => frame.id + '_' + key));
    expect(Object.keys(record.outputs).slice(12)).toEqual(aliases);
    for (const frame of record.steps) for (const [key, value] of Object.entries(frame.outputs)) {
      expect(Object.is(record.outputs[frame.id + '_' + key], value)).toBe(true);
    }
    const raw = table(root, 'decoder_Raw').values;
    // Integer token roles use VALUE; the remaining fourteen raw cells use WORD.
    expect(raw.slice(0, 2)).toEqual([root.state.token0, root.state.token1]);
    sameWords(raw.slice(2), Object.values(root.state).slice(2));
    sameWords(table(root, 'decoder_block2_Features').values, table(root, 'decoder_block1_Output').values);
    for (const layer of [1, 2]) {
      const mask = table(root, `decoder_block${layer}_attn_allowed`);
      expect(mask.dtype).toBe('bool'); expect(mask.precision).toBe(8);
      expect(mask.values).toEqual([true, false, true, true]);
      expect(Object.is(table(root, `decoder_block${layer}_attn_probabilities`).values[1], 0)).toBe(true);
    }
    expect(record.outputs.nextTokenId).toBe(table(root, 'decoder_ArgmaxIds').values[1]);
    expect(Object.is(record.outputs.nextTokenProbability, table(root, 'decoder_SelectedProbabilities').values[1])).toBe(true);
    const ids = record.texts.nativeIds as string[];
    const kinds = record.texts.nativeKinds as string[];
    const native = table(root, 'decoder_NativeArguments').values;
    expect(ids).toHaveLength(22); expect(new Set(ids).size).toBe(22);
    expect(kinds.filter(kind => kind === 'sqrt')).toHaveLength(10);
    expect(kinds.filter(kind => kind === 'exp')).toHaveLength(12);
    for (const [layer, start] of [[1, 0], [2, 8]]) {
      expect(record.texts[`block${layer}NativeIds`]).toEqual(ids.slice(start, start + 8));
      sameWords(table(root, `decoder_block${layer}_NativeArguments`).values, native.slice(2 * start, 2 * (start + 8)));
    }
    ids.forEach((id, i) => {
      let frame, argument, output;
      if (id.includes('_readout_exp_')) {
        frame = record.steps.find(f => f.id === id.replace('_readout_exp_', '_classExp_'))!;
        argument = frame.outputs.shifted; output = frame.outputs.term;
      } else if (id.endsWith('_attn_sqrt')) {
        frame = record.steps.find(f => f.id === id.replace('_sqrt', '_score_0_0_0_0'))!;
        argument = frame.inputs.Dk; output = frame.inputs.divisor;
      } else if (kinds[i] === 'sqrt') {
        frame = record.steps.find(f => f.id === id.replace(/_sqrt$/, '_statistics'))!;
        argument = frame.outputs.variancePlusEpsilon; output = frame.outputs.denominator;
      } else {
        const [prefix, coordinate] = id.split('_exp_0_0_');
        const [query, key] = coordinate.split('_');
        frame = record.steps.find(f => f.id === `${prefix}_row_0_0_${query}`)!;
        argument = frame.outputs['shifted' + key]; output = frame.outputs['term' + key];
      }
      expect(Object.is(argument, native[2 * i])).toBe(true);
      expect(Object.is(output, native[2 * i + 1])).toBe(true);
    });
  }
  sameWords(table(zero, 'decoder_block1_Output').values, [1, 0, 1, .5]);
  sameWords(table(zero, 'decoder_block2_Output').values, [1, 0, 1, .5]);
  sameWords(table(zero, 'decoder_Logits').values, [1, 0, 0, 1, .5, 0]);
  sameWords(table(central, 'decoder_Logits').values.slice(0, 3), table(future, 'decoder_Logits').values.slice(0, 3));
  expect(Object.is(table(signed, 'decoder_Raw').values[3], -0)).toBe(true);
  // Mutations start only AFTER every supplied actual baseline has been independently admitted.
  for (const mutate of [
    (root: SavedRoot) => { table(root, 'decoder_NativeArguments').values[1] = 0; },
    (root: SavedRoot) => { (root.record.texts.nativeIds as string[]).pop(); },
    (root: SavedRoot) => { table(root, 'decoder_Raw').values[3] = 0; },
  ]) {
    const changed = structuredClone(signed); mutate(changed);
    const result = await launch([authorityPath, '--verify', '-'], transport(changed));
    expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
    const report = JSON.parse(result.stdout);
    expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
    expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-59');
  }
},30_000);

const checkOrder = ['check_mechanism', 'check_public', 'check_root', 'check_boundaries', 'check_cli'];
// The profile starts BEFORE module loading, so import-time checks cannot hide.
const profilePrelude = String.raw`
import sys
from pathlib import Path
root=Path(sys.argv[1]).resolve()
project_files=set();calls=[];edges=[];capture_codes=None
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
        project_files.add(path)
        if capture_codes is None or id(frame.f_code) in capture_codes:
            calls.append(frame.f_code)
            edges.append((frame.f_back.f_code if frame.f_back else None,frame.f_code))
previous=sys.getprofile();before_path=list(sys.path)
sys.setprofile(profile)
`;
const closureAndGraph = profilePrelude + loadCanonical + String.raw`
import ast,inspect
from types import CodeType
rp=cp.with_name('decoder_reference.py')
expected=json.loads(sys.stdin.read())
try:
    assert Path(c.__file__).resolve()==cp and Path(r.__file__).resolve()==rp
    assert r.__name__=='_p15_iv59_decoder_reference'
    assert c._spec.name==r.__name__ and Path(c._spec.origin).resolve()==rp
    assert sys.modules.get(r.__name__) is not r and sys.path==before_path
    def declared(function,module,path,name,parameters):
        assert inspect.isfunction(function)
        assert function.__module__==module.__name__ and function.__globals__ is vars(module)
        assert function.__name__==name and function.__code__.co_name==name
        assert Path(function.__code__.co_filename).resolve()==path
        assert tuple(inspect.signature(function).parameters)==parameters
        assert function.__code__.co_argcount==len(parameters) and function.__code__.co_kwonlyargcount==0
        assert function.__defaults__ is None and function.__kwdefaults__ is None
        assert not function.__code__.co_flags & (inspect.CO_VARARGS|inspect.CO_VARKEYWORDS)
    for name,parameters in (('run',()),('derive_iv59',('value',)),('strict_json',('source',))):
        declared(getattr(c,name),c,cp,name,parameters)
    for name,parameters in (('decoder_state',('value',)),('decoder_trace',()),
                            ('decoder_block',('features','gains','trace','prefix')),
                            ('evaluate_decoder',('value','trace','prefix'))):
        assert getattr(c,name) is getattr(r,name)
        declared(getattr(c,name),r,rp,name,parameters)
    assert c.DEFAULT_IV59 is r.DEFAULT_IV59 and c.NumericalFault is r.NumericalFault
    declared(r.NumericalFault.__init__,r,rp,'__init__',('self','code','reason'))
    declared(r._PublicTrace.add,r,rp,'add',('self','identifier','label','equation','explanation','inputs','outputs'))
    declared(r._trace_entries,r,rp,'_trace_entries',('value',))
    assert r._PublicTrace.add.__qualname__=='_PublicTrace.add'
    observer=c.decoder_trace()
    assert type(observer) is r._PublicTrace and observer.add.__func__ is r._PublicTrace.add
    assert tuple(inspect.signature(observer.add).parameters)==('identifier','label','equation','explanation','inputs','outputs')
    assert type(c.DEFAULT_IV59) is r._FrozenDict
    assert r._FrozenDict.__module__==r.__name__ and r._FrozenList.__module__==r.__name__
    for name in ('__setitem__','__delitem__','clear','pop','popitem','setdefault','update','__ior__'):
        assert getattr(r._FrozenDict,name) is r._FrozenDict._readonly
    for name in ('__setitem__','__delitem__','append','clear','extend','insert','pop','remove','reverse','sort','__iadd__','__imul__'):
        assert getattr(r._FrozenList,name) is r._FrozenList._readonly
    # Independent direct R load has its own class/function identities and the same file.
    direct_spec=importlib.util.spec_from_file_location('_iv59_h_direct',rp)
    direct=importlib.util.module_from_spec(direct_spec);direct_spec.loader.exec_module(direct)
    assert direct.NumericalFault is not r.NumericalFault
    assert direct.decoder_block is not r.decoder_block
    declared(direct.decoder_block,direct,rp,'decoder_block',('features','gains','trace','prefix'))
    direct_state=direct.decoder_state(dict(direct.DEFAULT_IV59))
    assert type(direct_state) is direct._FrozenDict
    aggregate=c.source_self_check
    checks=[r.check_mechanism,r.check_public,c.check_root,c.check_boundaries,c.check_cli]
    assert [function.__name__ for function in checks]==expected
    functions=[aggregate,*checks]
    for function in functions:
        module=r if function in checks[:2] else c
        declared(function,module,rp if module is r else cp,function.__name__,())
    native=r._check_native_copies
    declared(native,r,rp,'_check_native_copies',('natives','tensors','texts','frames','prefix'))
    check_codes=set()
    def collect(code):
        check_codes.add(id(code))
        for constant in code.co_consts:
            if isinstance(constant,CodeType):collect(constant)
    for function in [*functions,native,direct.check_mechanism,direct.check_public,direct._check_native_copies]:collect(function.__code__)
    assert len(check_codes)>len(functions)+4  # Includes nested functions/classes/comprehensions.
    capture_codes=check_codes
    assert not check_codes.intersection(id(code) for code in calls), 'Import or declaration ran actual check code.'
    # Ordinary routes use actual checks unchanged, including the parameterized helper.
    raw=dict(c.DEFAULT_IV59);gains=dict(q=1,k=1,v=1,o=0,f=0)
    c.decoder_state(raw)
    for T in (1,2,3):c.decoder_block([1.0,0.0]*T,gains,c.decoder_trace(),'ordinary'+str(T))
    c.evaluate_decoder(raw,c.decoder_trace(),'ordinary')
    direct.decoder_block([1.0,0.0],gains,direct.decoder_trace(),'direct')
    c.derive_iv59(raw);c.derive_iv59({});c.strict_json('{"q1":-0}')
    for args,payload in (([],''),([json.dumps(raw)],''),(['-'],json.dumps(raw)),
                         (['{}'],''),(['{'],''),(['-'],'{'),(['NaN'],''),(['1e9999'],''),
                         (['{"x":1,"x":2}'],''),(['--bad'],'')):
        invoke(args,payload)
    assert not check_codes.intersection(id(code) for code in calls), 'Ordinary route reached actual check code.'
    # Static assertions are future source only: bind real declarations/direct edges.
    trees={c:ast.parse(cp.read_text()),r:ast.parse(rp.read_text())}
    nodes={module:{node.name:node for node in tree.body if isinstance(node,ast.FunctionDef)} for module,tree in trees.items()}
    assert [name for name in nodes[r] if name.startswith('check_')]==expected[:2]
    assert [name for name in nodes[c] if name.startswith('check_')]==['check_boundaries','check_cli','check_root']
    def target(call):
        f=call.func
        if isinstance(f,ast.Name):return f.id
        if isinstance(f,ast.Attribute) and isinstance(f.value,ast.Name) and f.value.id=='_reference':return f.attr
        return None
    trace_class=next(node for node in trees[r].body if isinstance(node,ast.ClassDef) and node.name=='_PublicTrace')
    trace_add=next(node for node in trace_class.body if isinstance(node,ast.FunctionDef) and node.name=='add')
    entry_calls=[node for node in ast.walk(trace_add) if isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id=='_trace_entries']
    assert len(entry_calls)==2 and all(len(call.args)==1 and not call.keywords for call in entry_calls)
    dispatch=nodes[c]['source_self_check']
    direct_calls=[s.value for s in dispatch.body if isinstance(s,ast.Expr) and isinstance(s.value,ast.Call)]
    assert [target(call) for call in direct_calls]==expected
    assert all(not call.args and not call.keywords for call in direct_calls)
    static_edges=[]
    for module in (c,r):
        for name,node in nodes[module].items():
            for call in ast.walk(node):
                if isinstance(call,ast.Call) and target(call) in ('source_self_check',*expected,'_check_native_copies'):
                    static_edges.append((name,target(call)))
    assert sorted(static_edges)==sorted([('run','source_self_check'),
        *[('source_self_check',name) for name in expected],
        ('check_public','_check_native_copies'),('check_public','_check_native_copies'),('check_root','_check_native_copies')])
    branch=next(node for node in nodes[c]['run'].body if isinstance(node,ast.If))
    assert isinstance(branch.test,ast.Compare) and isinstance(branch.test.left,ast.Name) and branch.test.left.id=='args'
    assert len(branch.test.ops)==1 and isinstance(branch.test.ops[0],ast.Eq)
    assert ast.literal_eval(branch.test.comparators[0])==['--self-check']
    assert target(branch.body[0].value)=='source_self_check'
    for module,name in [(c,'source_self_check'),*[(r,name) for name in expected[:2]],
                        *[(c,name) for name in expected[2:]],(r,'_check_native_copies')]:
        body=nodes[module][name].body
        guard=body[1] if isinstance(body[0],ast.Expr) and isinstance(body[0].value,ast.Constant) and isinstance(body[0].value.value,str) else body[0]
        assert isinstance(guard,ast.If) and isinstance(guard.test,ast.UnaryOp) and isinstance(guard.test.op,ast.Not)
        assert isinstance(guard.test.operand,ast.Name) and guard.test.operand.id=='__debug__'
        refusal=guard.body[0]
        assert isinstance(refusal,ast.Raise) and isinstance(refusal.exc,ast.Call) and refusal.exc.func.id=='RuntimeError'
    # Execute the real run/aggregate/terminal checks only in this FUTURE test body.
    watched={id(function.__code__):function.__name__ for function in [*functions,native]}
    calls.clear();edges.clear()
    status,out,err=invoke(['--self-check'])
    assert status==0 and err=='' and out=='IV59 canonical explicit self-checks completed; independent owner admission is separate.\n'
    watched_calls=[watched[id(code)] for code in calls if id(code) in watched]
    assert [name for name in watched_calls if name!='_check_native_copies']==['source_self_check',*expected]
    copy_edges=[parent for parent,child in edges if child is native.__code__]
    assert len(copy_edges)==7
    assert all(parent is r.check_public.__code__ for parent in copy_edges[:4])
    assert all(parent is c.check_root.__code__ for parent in copy_edges[4:])
    terminal_ids={id(function.__code__) for function in functions}
    terminal_edges=[(parent,child) for parent,child in edges if id(child) in terminal_ids]
    assert len(terminal_edges)==6
    assert terminal_edges[0][0] is c.run.__code__ and terminal_edges[0][1] is aggregate.__code__
    assert all(parent is aggregate.__code__ and child is function.__code__ for (parent,child),function in zip(terminal_edges[1:],checks))
    assert c.source_self_check is aggregate
    assert checks==[r.check_mechanism,r.check_public,c.check_root,c.check_boundaries,c.check_cli]
    assert native is r._check_native_copies
    assert project_files=={cp,rp},sorted(str(path) for path in project_files)
    metadata=[dict(name=f.__name__,module=f.__module__,file=str(Path(f.__code__.co_filename).relative_to(root)),arity=f.__code__.co_argcount)
              for f in [*functions,native]]
finally:sys.setprofile(previous)
assert Path.cwd()==observer_cwd,'Canonical observer cwd changed.'
for filename,resolved_path in resolved_filenames.items():
    path=Path(filename)
    assert (path.resolve() if path.is_absolute() else None)==resolved_path,('Canonical observer filename changed.',filename)
print(json.dumps(dict(projectFiles=sorted(str(path.relative_to(root)) for path in project_files),
                     checks=expected,watchedCalls=watched_calls,metadata=metadata)))
`;
it('binds two-file hostile-cwd closure, declaring identities and real ordered check code — SOURCE ONLY, UNRUN', async () => {
  const folder = mkdtempSync(resolve(tmpdir(), 'book-iv59-canonical-'));
  try {
    for (const name of ['iv59.py', 'decoder_reference.py', 'decoder_authority.py', 'iv59_exact.py']) {
      writeFileSync(resolve(folder, name), 'raise AssertionError("hostile cwd shadow imported")\n');
    }
    const report = JSON.parse(await python(['-c', closureAndGraph, ROOT], transport(checkOrder), folder));
    expect(report.projectFiles).toEqual(['code/python/p15/decoder_reference.py', 'code/python/p15/iv59.py']);
    expect(report.checks).toEqual(checkOrder);
    expect(report.watchedCalls).toEqual(['source_self_check', 'check_mechanism', 'check_public',
      ...Array(4).fill('_check_native_copies'), 'check_root', ...Array(3).fill('_check_native_copies'),
      'check_boundaries', 'check_cli']);
    expect(report.metadata).toEqual(['source_self_check', ...checkOrder, '_check_native_copies'].map(name => {
      const helper = ['check_mechanism', 'check_public', '_check_native_copies'].includes(name);
      return { name, module: helper ? '_p15_iv59_decoder_reference' : '_iv59_h_canonical',
        file: `code/python/p15/${helper ? 'decoder_reference' : 'iv59'}.py`, arity: name === '_check_native_copies' ? 5 : 0 };
    }));
    const root = JSON.parse(await python([canonicalPath], undefined, folder));
    await admitRoot({ state: root.steps[0].inputs, record: root });
  } finally { rmSync(folder, { recursive: true, force: true }); }
},30_000);

const realCheckFailures = loadCanonical + String.raw`
run,aggregate,first=c.run,c.source_self_check,r.check_mechanism
scalar=r._evaluate_decoder_mechanics
try:
    for marker in (c.NumericalFault('NONFINITE','explicit numerical'),c.NumericalFault('OTHER','explicit other numerical'),
                   c._ParseFault('explicit parser class'),ValueError('explicit value'),
                   json.JSONDecodeError('explicit JSON','',0),TypeError('explicit programmer'),
                   MemoryError('explicit memory'),RecursionError('explicit recursion'),
                   OSError('explicit IO'),AssertionError('explicit assertion')):
        reached=[]
        def failing_scalar(*args):
            frame=sys._getframe(1)
            assert frame.f_code is first.__code__
            assert frame.f_back.f_code is aggregate.__code__ and frame.f_back.f_back.f_code is run.__code__
            reached.append('inside real check_mechanism')
            raise marker
        r._evaluate_decoder_mechanics=failing_scalar
        identity(marker,lambda:invoke(['--self-check']))
        assert reached==['inside real check_mechanism']
        assert c.run is run and c.source_self_check is aggregate and r.check_mechanism is first
    # Also cause a REAL assertion in the unchanged first check, then track that exact exception object.
    observed=[]
    def corrupt_scalar(*args):
        result=scalar(*args)
        result['features'][0]=2.0
        return result
    def trace_exception(frame,event,arg):
        if event=='exception' and frame.f_code is first.__code__ and isinstance(arg[1],AssertionError):observed.append(arg[1])
        return trace_exception
    r._evaluate_decoder_mechanics=corrupt_scalar
    old_trace=sys.gettrace()
    try:
        sys.settrace(trace_exception)
        try:invoke(['--self-check'])
        except AssertionError as caught:
            assert len(observed)==1 and caught is observed[0]
        else:raise AssertionError('Real mechanism assertion did not escape.')
    finally:sys.settrace(old_trace)
    assert c.run is run and c.source_self_check is aggregate and r.check_mechanism is first
finally:r._evaluate_decoder_mechanics=scalar
print('real first-check failures escape identity')
`;
it('preserves real run/aggregate/check_mechanism while failures escape from INSIDE it — SOURCE ONLY, UNRUN', async () => {
  expect(await python(['-c', realCheckFailures, ROOT])).toBe('real first-check failures escape identity');
});

const frozenCaptureAndGuards = loadCanonical + String.raw`
def fault(code,action):
    try:action()
    except c.NumericalFault as caught:assert caught.code==code
    else:raise AssertionError('Expected NumericalFault '+code)
def readonly(action):
    try:action()
    except TypeError:pass
    else:raise AssertionError('Saved data must reject ordinary mutation.')
raw=dict(c.DEFAULT_IV59);state=c.decoder_state(raw)
readonly(lambda:state.update(q1=0.0))
raw['q1']=0.0;assert state['q1']==1.0
assert c.decoder_state(state)==state
frozen_operands=r._freeze(dict(x=-0.0))
frozen_trace=c.decoder_trace();frozen_trace.add('frozen','l','e','x',frozen_operands,frozen_operands)
assert word(frozen_trace.steps[0]['inputs']['x'])==word(-0.0)
trace=c.decoder_trace()
class Observed:
    def __init__(self,value):self.value=value;self.reads=0
    def items(self):self.reads+=1;return [('x',self.value)]
before,after=Observed(-0.0),Observed(2)
trace.add('saved','label','equation','explanation',before,after)
assert before.reads==after.reads==1
before.value=7;after.value=8
assert word(trace.steps[0]['inputs']['x'])==word(-0.0) and trace.steps[0]['outputs']['x']==2
assert type(trace.steps) is list and type(trace.outputs) is dict
assert type(trace.steps[0]) is r._FrozenDict and type(trace.steps[0]['inputs']) is r._FrozenDict
readonly(lambda:setattr(trace,'steps',[]));readonly(lambda:delattr(trace,'outputs'))
readonly(lambda:trace.steps[0]['inputs'].update(x=0.0))
# Collector storage stays mutable; saved frames do not.
trace.outputs['external']=3;trace.steps.append(trace.steps[0]);trace.steps.pop()
assert trace.outputs.pop('external')==3
marker=MemoryError('trusted observer')
class Throwing:
    def items(self):raise marker
fault('INVALID_INPUT',lambda:trace.add('saved','l','e','x',Throwing(),{}))
identity(marker,lambda:trace.add('fresh','l','e','x',Throwing(),{}))
for n in range(511):trace.add('frame'+str(n),'l','e','x',{},dict(y=1.0))
assert len(trace.steps)==512
for value in (10**400,-(10**400),True,float('nan'),float('inf')):
    fresh=c.decoder_trace()
    fault('NONFINITE',lambda:fresh.add('input','l','e','x',dict(x=value),{}))
    fault('NONFINITE',lambda:fresh.add('output','l','e','x',{},dict(x=value)))
    fault('NONFINITE',lambda:trace.add('full','l','e','x',dict(x=value),{}))
identity(marker,lambda:trace.add('full','l','e','x',Throwing(),{}))
fault('UNSUPPORTED_SIZE',lambda:trace.add('full','l','e','x',{},{}))
fresh=c.decoder_trace();fresh.add('finite','l','e','x',dict(x=10**300,z=-0.0),dict(y=-(10**300),count=2))
assert type(fresh.steps[0]['inputs']['x']) is float and type(fresh.steps[0]['outputs']['y']) is float
assert type(fresh.steps[0]['outputs']['count']) is int and word(fresh.steps[0]['inputs']['z'])==word(-0.0)
# Inspect in-memory order too: JavaScript JSON parsing would otherwise canonicalize numeric keys.
ordered=c.decoder_trace()
ordered.add('entryOrder','l','e','x',
            dict([('beta',1),('10',-0.0),('2',2),('01',3),('0',4),('4294967294',5),('4294967295',6),('-0',7),('1e0',8)]),
            dict([('tail',-0.0),('10',10),('2',2),('01',1),('0',0)]))
assert tuple(ordered.steps[0]['inputs'])==('0','2','10','4294967294','beta','01','4294967295','-0','1e0')
assert tuple(ordered.steps[0]['outputs'])==('0','2','10','tail','01')
assert tuple(ordered.outputs)==('entryOrder_0','entryOrder_2','entryOrder_10','entryOrder_tail','entryOrder_01')
proto=c.decoder_trace();proto.add('_','l','e','x',dict(__proto__=-0.0),dict(proto__=-0.0,keep=2,proto___=3))
assert tuple(proto.steps[0]['inputs'])==('__proto__',)
assert tuple(proto.steps[0]['outputs'])==('proto__','keep','proto___')
assert tuple(proto.outputs)==('__keep','__proto___') and '__proto__' not in proto.outputs
# Raw numerical categories precede every domain, including huge-int conversion.
fault('NONFINITE',lambda:c.decoder_state(dict(c.DEFAULT_IV59,token0=0,biasEOS=True)))
fault('INVALID_INPUT',lambda:c.decoder_state(dict(c.DEFAULT_IV59,q1=10**400)))
class Record(dict):
    def __getitem__(self,key):raise marker
class Features(list):
    def __iter__(self):raise marker
fault('INVALID_INPUT',lambda:c.decoder_state(Record(c.DEFAULT_IV59)))
fault('INVALID_INPUT',lambda:c.decoder_block(Features([1,0]),{},c.decoder_trace(),'bad-prefix'))
fault('NONFINITE',lambda:c.decoder_block([17,False],{},c.decoder_trace(),'bad-prefix'))
fault('INVALID_INPUT',lambda:c.decoder_block([17,0],{},c.decoder_trace(),'bad-prefix'))
fault('NONFINITE',lambda:c.decoder_block([1,0],dict(q=2,k=1,v=1,o=1,f=True),c.decoder_trace(),'bad-prefix'))
# Observe real native execution, without replacing any scalar mechanism or serializer.
original_sqrt,original_exp=r.math.sqrt,r.math.exp
try:
    for kind in ('block','evaluation','throwing'):
        events=[];callback_counts=[]
        def sqrt(argument):
            output=original_sqrt(argument);events.append(('sqrt',argument,output));return output
        def exp(argument):
            output=original_exp(argument);events.append(('exp',argument,output));return output
        r.math.sqrt,r.math.exp=sqrt,exp
        collector=c.decoder_trace()
        class Observer:
            def add(self,*args):
                callback_counts.append(len(events))
                if kind=='throwing':raise marker
                collector.add(*args)
        gains=dict(q=-0.0,k=0.5,v=-1.0,o=0.0,f=0.0)
        if kind=='block':
            features=[16.0,-16.0]*3
            result=c.decoder_block(features,gains,Observer(),'captured')
            features[0]=0.0;gains['q']=1.0
            assert result['features'][0]==16.0 and word(result['gains']['q'])==word(-0.0)
            expected=13
        elif kind=='evaluation':
            result=c.evaluate_decoder(c.DEFAULT_IV59,Observer(),'captured')
            expected=22
        else:
            identity(marker,lambda:c.evaluate_decoder(c.DEFAULT_IV59,Observer(),'captured'))
            assert len(events)==22 and callback_counts==[22]
            continue
        # Every public callback is AFTER the complete independent scalar/native graph.
        assert len(events)==expected and callback_counts and set(callback_counts)=={expected}
        assert [(leaf['kind'],word(leaf['input']),word(leaf['output'])) for leaf in result['natives']]==[(k,word(a),word(o)) for k,a,o in events]
        encoded=json.dumps(result,allow_nan=False)
        assert len(events)==expected and isinstance(json.loads(encoded),dict)
        def walk(value):
            if isinstance(value,dict):
                assert type(value) is r._FrozenDict
                readonly(lambda:value.update(extra=0))
                for child in value.values():walk(child)
            elif isinstance(value,list):
                assert type(value) is r._FrozenList
                readonly(lambda:value.append(0))
                for child in value:walk(child)
            else:assert value is None or type(value) in (str,bool,int,float)
        walk(result)
finally:r.math.sqrt,r.math.exp=original_sqrt,original_exp
# Project a complete saved scalar block with native functions disabled.
gains=dict(q=1,k=1,v=1,o=0,f=0);features=[1.0,0.0,1.0,0.5]
captured=r._MechanismTrace();mechanism=r._decoder_block_mechanics(features,gains,captured,'projection')
def forbidden(_argument):raise AssertionError('Projection re-entered a native leaf.')
try:
    r.math.sqrt=r.math.exp=forbidden
    result=r._bind_block(features,gains,mechanism,captured,c.decoder_trace(),'projection')
    json.dumps(result,allow_nan=False)
finally:r.math.sqrt,r.math.exp=original_sqrt,original_exp
print('frozen captures guards and native timing preserved')
`;
it('uses JSON-compatible detached frozen records, guarded integers and post-scalar callbacks — SOURCE ONLY, UNRUN', async () => {
  expect(await python(['-c', frozenCaptureAndGuards, ROOT])).toBe('frozen captures guards and native timing preserved');
});

// These checks deliberately use explicit raises: Python -O removes ordinary assert statements.
const optimizedGuards = String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
cp=Path(sys.argv[1]).resolve()/'code/python/p15/iv59.py'
spec=importlib.util.spec_from_file_location('_iv59_h_optimized',cp)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c);r=c._reference
if __debug__:raise RuntimeError('Harness requires optimized Python.')
guards=[(c.source_self_check,(), 'Explicit IV59 self-check refuses optimized Python (-O).'),
        (r.check_mechanism,(), 'Explicit mechanism self-check refuses optimized Python (-O).'),
        (r.check_public,(), 'Explicit public-helper self-check refuses optimized Python (-O).'),
        (c.check_root,(), 'Explicit root self-check refuses optimized Python (-O).'),
        (c.check_boundaries,(), 'Explicit boundary self-check refuses optimized Python (-O).'),
        (c.check_cli,(), 'Explicit CLI self-check refuses optimized Python (-O).'),
        (r._check_native_copies,([],[],{},{},'guard'), 'Explicit native-copy self-check refuses optimized Python (-O).')]
for function,args,message in guards:
    try:function(*args)
    except RuntimeError as caught:
        if str(caught)!=message:raise RuntimeError('Wrong optimized refusal.')
    else:raise RuntimeError('Explicit check failed to refuse -O.')
raw=dict(c.DEFAULT_IV59)
record=c.derive_iv59(raw)
if record['status']!='defined':raise RuntimeError('Normal query disabled under -O.')
for invalid,code in ((dict(raw,token0=True),'NONFINITE'),(dict(raw,q1=10**400),'INVALID_INPUT')):
    result=c.derive_iv59(invalid)
    if result['status']!='unavailable' or result['code']!=code:raise RuntimeError('Raw grading disabled under -O.')
trace=c.decoder_trace()
try:trace.add('huge','l','e','x',dict(x=10**400),{})
except c.NumericalFault as caught:
    if caught.code!='NONFINITE':raise RuntimeError('Wrong optimized numeric guard.')
else:raise RuntimeError('Numeric trace grading disabled under -O.')
try:c.decoder_block([17,0],dict(q=1,k=1,v=1,o=0,f=0),c.decoder_trace(),'bounded')
except c.NumericalFault as caught:
    if caught.code!='INVALID_INPUT':raise RuntimeError('Wrong optimized feature guard.')
else:raise RuntimeError('Feature grading disabled under -O.')
for source in ('NaN','1e9999','{"x":1,"x":2}','9'*5000):
    try:c.strict_json(source)
    except c._ParseFault:pass
    else:raise RuntimeError('Parser grading disabled under -O.')
for args,payload,expected in (([],'','defined'),([json.dumps(raw)],'','defined'),(['-'],json.dumps(raw),'defined'),(['{}'],'','unavailable')):
    sys.argv=[str(cp),*args];sys.stdin=io.StringIO(payload)
    out,err=io.StringIO(),io.StringIO()
    with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):status=c.run()
    if status!=0 or err.getvalue() or json.loads(out.getvalue())['status']!=expected:raise RuntimeError('CLI query grading disabled under -O.')
print(json.dumps(dict(state=raw,record=record),allow_nan=False))
`;
it('refuses every actual explicit check under -O while normal grading stays active — SOURCE ONLY, UNRUN', async () => {
  const optimized = JSON.parse(await python(['-O', '-c', optimizedGuards, ROOT])) as SavedRoot;
  await admitRoot(optimized);
  const result = await launch(['-O', canonicalPath, '--self-check']);
  expect(result.error).toBeUndefined(); expect(result.status).toBe(1); expect(result.stdout).toBe('');
  expect(result.stderr).toContain('RuntimeError: Explicit IV59 self-check refuses optimized Python (-O).');
});
