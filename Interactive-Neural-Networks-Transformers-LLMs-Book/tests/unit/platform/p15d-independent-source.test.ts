// SOURCE ONLY — FluxGeo hold: every import, capture, subprocess, AST/profile probe and check UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { DEFAULT_IV62, deriveIV62 } from '../../../src/parts/p15/model/iv62';
import { evaluateMoe, moeState, moeTrace } from '../../../src/parts/p15/model/moe';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { NumericalFault } from '../../../src/platform/numerics';

type Packet = { state: any; record: any };
const entry = resolve(ROOT, 'oracle/p15/iv62_exact.py');
const selectors: Record<string, string[]> = { DEFAULT_IV62: ['helper'], moeState: ['helper', 'value'],
  evaluateMoe: ['helper', 'value', 'prefix'], moeTrace: ['helper', 'calls'] };
async function admit(packet: Packet, optimized = false) {
  const report = JSON.parse(await python([...(optimized ? ['-O'] : []), entry, '--verify', '-'], transport(packet)));
  const name = packet.state?.helper;
  const helper = typeof name === 'string' && Object.hasOwn(selectors, name)
    && Object.keys(packet.state).length === selectors[name].length
    && selectors[name].every(k => Object.hasOwn(packet.state, k)) ? name : undefined;
  const expected = helper ? packet.record.error
    ? { status: 'verified-expected-helper-fault', chapter: 'IV-62', scope: 'complete-captured-helper-fault', code: packet.record.error.code }
    : { status: 'verified-helper', chapter: 'IV-62', scope: 'complete-ordered-public-helper', helper }
    : packet.record.status === 'unavailable'
      ? { status: 'verified-expected-fault', chapter: 'IV-62', scope: 'complete-unavailable-record', code: packet.record.code }
      : { status: 'verified', chapter: 'IV-62', scope: 'complete-ordered-public-record', frames: packet.record.steps.length,
        tensors: packet.record.tensors.length, outputs: Object.keys(packet.record.outputs).length, texts: Object.keys(packet.record.texts).length };
  expect(Object.keys(report)).toEqual(Object.keys(expected)); expect(report).toEqual(expected);
  return report;
}
async function reject(packet: Packet, optimized = false) {
  const result = await launch([...(optimized ? ['-O'] : []), entry, '--verify', '-'], transport(packet));
  expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(1); expect(result.stderr).toBe('');
  const report = JSON.parse(result.stdout);
  expect(Object.keys(report)).toEqual(['status', 'chapter', 'code', 'reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-62');
  return report;
}
function helper(state: any): Packet {
  const trace = moeTrace(); let record: any;
  try {
    if (state.helper === 'DEFAULT_IV62') record = DEFAULT_IV62;
    else if (state.helper === 'moeState') record = moeState(state.value);
    else if (state.helper === 'evaluateMoe') {
      const result = evaluateMoe(state.value, trace, state.prefix);
      record = { result, trace: { outputs: trace.outputs, steps: trace.steps } };
    } else {
      for (const c of state.calls) trace.add(c.id, c.label, c.equation, c.explanation, c.inputs, c.outputs);
      record = { outputs: trace.outputs, steps: trace.steps };
    }
  } catch (error) {
    if (!(error instanceof NumericalFault)) throw error;
    record = { error: { code: error.code, reason: error.message } };
    if (state.helper === 'evaluateMoe' || state.helper === 'moeTrace') record.trace = { outputs: trace.outputs, steps: trace.steps };
  }
  return { state, record };
}
const call = (id: string, inputs: any = {}, outputs: any = {}) => ({ id, label: 'Capture', equation: 'y=x',
  explanation: 'Copy actual operands.', inputs, outputs });
// Each actual whole root is derived ONCE; no factory expected record supplies a baseline.
const roots: Packet[] = [];
const seen = new Set<string>();
function save(state: any) {
  const key = transport(state); if (seen.has(key)) return;
  seen.add(key); roots.push({ state, record: deriveIV62(state) });
}
for (const topK of [1, 2]) for (const capacity of [0, 1, 2, 3]) for (const r2 of [1, -1])
  save({ ...DEFAULT_IV62, topK, capacity, r2 });
save({ ...DEFAULT_IV62, x01: -0, r2: -0, e2: -0, capacity: -0 });
save({ ...DEFAULT_IV62, e0: 0, e1: -0, e2: 0 });
save({ ...DEFAULT_IV62, x00: 0, x01: 0, x10: 0, x11: 0, x20: 0, x21: 0 });
save({ ...DEFAULT_IV62, topK: 1, capacity: 3, r0: 0, r1: 0, r2: 0, b1: Number.MIN_VALUE, b2: -1 });
const helpers = [helper({ helper: 'DEFAULT_IV62' }), helper({ helper: 'moeState', value: DEFAULT_IV62 }),
  ...roots.map(p => helper({ helper: 'evaluateMoe', value: p.state, prefix: 'Observed_62' }))];
it('admits complete actual M3/raw17 roots and full helper collectors before later hooks — UNRUN', async () => {
  for (const p of [...roots, ...helpers]) await admit(p);
  expect(moeTrace).toBe(decoderTrace); expect(moeTrace.length).toBe(0);
  expect(moeState.length).toBe(1); expect(evaluateMoe.length).toBe(3); expect(deriveIV62.length).toBe(1);
  for (const p of roots) {
    expect(p.record.status).toBe('defined'); expect(p.record.outputs.expCalls).toBe(9);
    expect(p.record.outputs.sqrtCalls).toBe(0); expect(p.record.steps.at(-1).id).toBe('finish');
  }
}, 300_000);

const tracePackets = [[], [call('saved', { x: -0, n: 2 }, { y: -0, n: 2 })],
  [call('Order', { '10': -0, '2': 2, beta: 1, '01': 3, '0': 4, '4294967294': 5, '4294967295': 6, '-0': 7, '1e0': 8 })],
  [call('_', {}, { proto__: 1, z: -0 })], // Only the exact __proto__ alias is omitted.
  [call('a', {}, { b_c: 1 }), call('a_b', {}, { c: 2 })],
  [call('Large', { max: Number.MAX_VALUE, min: -Number.MAX_VALUE, a: 1e300, b: -1e300,
    c: 1e100, d: -1e100, shortest: 1000000000000000100, odd: 2 ** 53 + 1, z: -0 }, { n: -0 })],
  [call('same'), call('same', null)], [call('')],
  [call('first'), call('bad', { x: true })], Array.from({ length: 513 }, (_, i) => call('Cap' + i))]
  .map(calls => helper({ helper: 'moeTrace', calls }));
const invalid = [null, [], {}, { ...DEFAULT_IV62, topK: 0 }, { ...DEFAULT_IV62, capacity: 4 },
  { ...DEFAULT_IV62, e2: 2 }, { ...DEFAULT_IV62, topK: false }, { ...DEFAULT_IV62, topK: 0, e2: 'bad' }];
const faults = invalid.flatMap(value => [{ state: value, record: deriveIV62(value) },
  helper({ helper: 'moeState', value }), helper({ helper: 'evaluateMoe', value, prefix: 'bad-prefix' })]);
for (const prefix of ['', '1bad', 'a-b', 'é', 'A\n']) faults.push(helper({ helper: 'evaluateMoe', value: DEFAULT_IV62, prefix }));
for (const state of [{ helper: 'DEFAULT_IV62', extra: 0 }, { helper: 'moeState' },
  { helper: 'evaluateMoe', value: DEFAULT_IV62 }, { helper: 'moeTrace' },
  { helper: 'unknown', calls: [] }, { ...DEFAULT_IV62, helper: 'moeState' }])
  faults.push({ state, record: deriveIV62(state) });
function frozen(value: any): void {
  if (value && typeof value === 'object') { expect(Object.isFrozen(value)).toBe(true); Object.values(value).forEach(frozen); }
}
const tensor = (r: any, suffix: string, prefix = 'moe') => r.tensors.find((t: any) => t.id === prefix + '_' + suffix);
it('binds complete helper selectors, trace WORD operands and captured partial-fault grammar — UNRUN', async () => {
  for (const p of [...tracePackets, ...faults]) await admit(p);
  const bare = helpers.find(p => p.state.helper === 'evaluateMoe')!;
  await reject({ state: bare.state, record: bare.record.result });
  for (const p of helpers.filter(p => p.state.helper === 'evaluateMoe')) {
    const { result, trace } = p.record; frozen(result); trace.steps.forEach(frozen);
    expect(Object.keys(result)).toEqual(['state', 'output', 'natives', 'tensors', 'texts']);
    expect(result.output).toBe(result.tensors[32 + 10 * result.texts.invocationPrefixes.length]);
    expect(result.natives).toHaveLength(9);
    result.natives.forEach((n: any) => expect(Object.keys(n)).toEqual(['id', 'kind', 'input', 'output']));
  }
  for (const p of tracePackets.filter(p => p.record.error)) {
    expect(Object.keys(p.record)).toEqual(['error', 'trace']);
    expect(Object.keys(p.record.error)).toEqual(['code', 'reason']);
    const bad = clone(p); bad.record.trace.steps = []; if (p.record.trace.steps.length) await reject(bad);
  }
}, 300_000);
it('binds every branch inventory, native copy, local context, frame grammar and alias after admission — UNRUN', async () => {
  for (const p of roots) {
    await admit(p); const r = p.record, K = p.state.topK, A = r.outputs.acceptedAssignments;
    frozen(r); expect(r.steps).toHaveLength(16 + 15 * K + 11 * A); expect(r.tensors).toHaveLength(36 + 10 * A);
    expect(Object.keys(r.outputs)).toHaveLength(117 + 33 * K + 35 * A); expect(Object.keys(r.texts)).toHaveLength(24);
    expect(r.tensors.reduce((n: number, t: any) => n + t.values.length, 0)).toBe(247 + 21 * K + 36 * A);
    for (const t of r.tensors) {
      expect(Object.keys(t)).toEqual(['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision']);
      expect(t.values).toHaveLength(t.shape.reduce((a: number, b: number) => a * b, 1));
      expect(t.precision).toBe(t.dtype === 'int32' ? 0 : 8);
    }
    const args = tensor(r, 'NativeArguments').values, shifted = tensor(r, 'Shifted').values, terms = tensor(r, 'Terms').values;
    for (let i = 0; i < 9; i++) {
      expect(r.texts.nativeIds[i]).toBe(`moe_exp_${Math.floor(i / 3)}_${i % 3}`);
      expect(r.texts.nativeKinds[i]).toBe('exp'); expect(Object.is(args[2 * i], shifted[i])).toBe(true);
      expect(Object.is(args[2 * i + 1], terms[i])).toBe(true);
    }
    for (const f of r.steps) {
      expect(Object.keys(f)).toEqual(['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']);
      for (const [key, value] of Object.entries(f.outputs)) expect(Object.is(r.outputs[f.id + '_' + key], value)).toBe(true);
      if (f.id.includes('_combine_')) expect(Object.keys(f.inputs)).toEqual(f.inputs.admitted
        ? ['t', 'rank', 'expert', 'd', 'admitted', 'gate', 'expertOutput', 'previous']
        : ['t', 'rank', 'expert', 'd', 'admitted', 'previous']);
      if (f.id.includes('_ffn_')) { expect(f.inputs.b).toBe(0); expect(f.inputs.t).toBe(0); }
    }
    for (const c of r.texts.invocationPrefixes) {
      const context = r.steps.find((f: any) => f.id === c + '_context');
      expect(context.inputs.sourceOffset).toBe(2 * context.inputs.originalToken);
      expect(tensor(r, 'Context', c).values).toEqual([context.inputs.originalToken, context.inputs.rank, context.inputs.expert,
        context.inputs.slot, context.inputs.sourceOffset, 0, 0]);
    }
    const changed = clone(p); changed.record.texts.capacityPolicy += ' changed'; await reject(changed);
    const copy = clone(p); tensor(copy.record, 'X').values[0] = p.state.x00 === 0 ? 1 : 0; await reject(copy);
    const metadata = clone(p); metadata.record.tensors[0].axes[0] += 'changed'; await reject(metadata);
    const nativeCopy = clone(p); tensor(nativeCopy.record, 'Terms').values[0] = 2; await reject(nativeCopy);
  }
}, 300_000);

it('preflights ALL raw descriptors, ALL finite values, domains and prefix before trace/native work — UNRUN', () => {
  const fields = Object.keys(DEFAULT_IV62); let nativeCalls = 0; const exp = Math.exp;
  Math.exp = ((x: number) => { nativeCalls++; return exp(x); }) as typeof Math.exp;
  try {
    for (const field of fields) {
      let getters = 0, frames = 0;
      const raw: any = { ...DEFAULT_IV62, topK: NaN, capacity: 0 };
      Object.defineProperty(raw, field, { get() { getters++; throw Error('getter invoked'); }, enumerable: true });
      const trace: any = { add() { frames++; throw Error('early frame'); } };
      expect(() => evaluateMoe(raw, trace, '!')).toThrow(`state.${field} must be an own data field, not an accessor.`);
      expect(getters).toBe(0); expect(frames).toBe(0);
      for (const bad of [NaN, Infinity, -Infinity, true, '1', null, undefined]) {
        const value = { ...DEFAULT_IV62, topK: 0, capacity: 0, [field]: bad };
        expect(() => evaluateMoe(value, trace, '!')).toThrow(`state.${field} must be an actual finite number.`);
      }
    }
    const acquired: string[] = [];
    const raw = new Proxy({ ...DEFAULT_IV62, topK: NaN }, { getOwnPropertyDescriptor(target, key) {
      acquired.push(String(key)); return Reflect.getOwnPropertyDescriptor(target, key);
    } });
    expect(() => evaluateMoe(raw, {} as any, '!')).toThrow('state.topK must be an actual finite number.');
    expect(acquired).toEqual(fields); expect(nativeCalls).toBe(0);
    const marker = { unknown: 'reflection' };
    for (const trap of ['getPrototypeOf', 'ownKeys', 'getOwnPropertyDescriptor']) {
      const value = new Proxy({ ...DEFAULT_IV62 }, { [trap]() { throw marker; } });
      try { deriveIV62(value); throw Error('swallowed reflection'); } catch (error) { expect(error).toBe(marker); }
    }
    const data = Object.create(null);
    for (const k of fields) Object.defineProperty(data, k, { value: (DEFAULT_IV62 as any)[k], enumerable: false });
    expect(Object.keys(moeState(data))).toEqual(fields);
    for (const value of [Object.assign(Object.create({ inherited: 1 }), DEFAULT_IV62),
      { ...DEFAULT_IV62, [Symbol('extra')]: 1 }, Object.fromEntries(Object.entries(DEFAULT_IV62).slice(1))])
      expect(() => moeState(value)).toThrow(NumericalFault);
  } finally { Math.exp = exp; }
});
it('retains partial collectors and original unknown callback/native exception identities — UNRUN', () => {
  const trace = moeTrace(); const add = trace.add;
  const marker = { unknown: 'collector' }; let calls = 0;
  const observer = { ...trace, add(...args: Parameters<typeof add>) { if (++calls === 3) throw marker; add(...args); } };
  try { evaluateMoe(DEFAULT_IV62, observer, 'Partial'); throw Error('swallowed callback'); }
  catch (error) { expect(error).toBe(marker); }
  expect(trace.steps).toHaveLength(2);
  const exp = Math.exp; const native = new RangeError('original native');
  try {
    Math.exp = () => { throw native; };
    try { deriveIV62(DEFAULT_IV62); throw Error('swallowed native'); } catch (error) { expect(error).toBe(native); }
  } finally { Math.exp = exp; }
  const reused = trace.steps[0]; const fresh = moeTrace(); fresh.add(reused.id, reused.label, reused.equation, reused.explanation, reused.inputs, reused.outputs);
  expect(fresh.steps[0]).toEqual(reused); frozen(fresh.steps[0]);
});

// All Python below is deferred TEST SOURCE. No script in this file was launched during authoring.
const load = String.raw`
import importlib.util,sys,json,io,types,inspect,contextlib
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();path=root/'oracle/p15/iv62_exact.py'
import_calls=[]
def imported(frame,event,arg):
    if event=='call':import_calls.append(frame.f_code)
sys.setprofile(imported)
try:
    spec=importlib.util.spec_from_file_location('_iv62_i_entry',path)
    e=importlib.util.module_from_spec(spec);spec.loader.exec_module(e)
finally:sys.setprofile(None)
a=e._AUTHORITY;s=a._SUPPORT;g=s._GENERIC
names=('book_iv_oracle_p13_generalization_authority','book_iv_oracle_p15_decoder_authority','book_iv_oracle_p15_moe_authority')
paths=(root/'oracle/p13/generalization_authority.py',root/'oracle/p15/decoder_authority.py',root/'oracle/p15/moe_authority.py')
def need(condition,message='source contract differs'):
    if not condition:raise AssertionError(message)
def identity(marker,action):
    try:action()
    except BaseException as caught:need(caught is marker,'original exception identity changed')
    else:raise AssertionError('exception swallowed')
def invoke(args,payload=''):
    out,err=io.StringIO(),io.StringIO()
    with patch.object(sys,'argv',[str(path)]+args),patch.object(sys,'stdin',io.StringIO(payload)),contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):
        status=e.run()
    return status,out.getvalue(),err.getvalue()
def query(packet):return a.verify(packet['state'],packet['record'])
def decode(text):return e._request(text)
def codes(code):
    result={code}
    for child in code.co_consts:
        if isinstance(child,types.CodeType):result.update(codes(child))
    return result
entry_checks=('check_integer_guard','check_strict_cli','check_loader_identity','check_query_identity','self_check','_expect_usage')
authority_checks=('check_rounding','check_validation','check_finite_precedence','check_numeric_roles','check_experts','check_routing','check_native_admission','check_loader_identity','check_baseline_order','check_adopted_protocol','check_whole_binding','check_public_mutation','self_check','_at','_replace','_nodes','_different_number','_expect_fault','_mechanism')
check_codes=set()
for module,checks in ((e,entry_checks),(a,authority_checks)):
    for name in checks:check_codes.update(codes(getattr(module,name).__code__))
for name in ('__init__','native'):check_codes.update(codes(getattr(a._ReferenceGraph,name).__code__))
for module in (s,g):
    for name,value in vars(module).items():
        if callable(value) and hasattr(value,'__code__') and (name.startswith('check_') or name=='self_check'):
            check_codes.update(codes(value.__code__))
need(not check_codes.intersection(import_calls),'implicit import check')
`;
const api = String.raw`
# Exact declarations from FINAL D2; no IV61 count or task adapter supplies proof.
entry_api={'_authority_module':0,'_number':1,'_integer':1,'_pairs':1,'_constant':1,'_request':1,'_query':1,'run':0,
 '_expect_usage':1,'check_strict_cli':0,'check_loader_identity':0,'check_integer_guard':0,'check_query_identity':0,'self_check':0}
authority_api={'_load_support':0,'raw_state':1,'prefix_argument':1,'_router':3,'_gates':4,'_expert':7,'_evaluate':3,
 'independent_model':4,'_at':2,'_replace':3,'_nodes':2,'_different_number':1,'_mechanism':1,'check_public_mutation':3,
 'check_whole_binding':2,'_expect_fault':2,'check_rounding':0,'check_validation':0,'check_experts':0,'check_routing':0,
 'check_native_admission':0,'check_loader_identity':0,'check_baseline_order':0,'self_check':0,'check_finite_precedence':0,
 'check_numeric_roles':0,'_keys':3,'_selector':1,'_bindings':1,'_root_natives':2,'_helper_texts':3,'_invocation_projection':4,
 '_helper_projection':3,'_root_projection':2,'_captured':2,'_expected_public':2,'_bound_public':2,'verify':2,
 '_numeric_roles':2,'public_roles':2,'check_adopted_protocol':0}
for module,expected in ((e,entry_api),(a,authority_api)):
    actual={name:value.__code__.co_argcount for name,value in vars(module).items()
            if isinstance(value,types.FunctionType) and value.__module__==module.__name__}
    need(actual==expected,(actual,expected))
    for name,arity in expected.items():
        function=getattr(module,name)
        need(Path(function.__code__.co_filename).resolve()==Path(module.__file__).resolve(),name)
        need(not inspect.isgeneratorfunction(function) and not inspect.iscoroutinefunction(function),name)
need(a.Fault is s.Fault is g.Fault)
for name in ('require','word','rn','bit_exact'):need(getattr(a,name) is getattr(s,name) is getattr(g,name),name)
need(a.InputFault.__bases__==(a.Fault,));need(e.CliUsage.__bases__==(ValueError,))
need(a.MoeGraph.__bases__==(s.Graph,));need(a._ReferenceGraph.__bases__==(s.Graph,))
for cls,expected in ((a.InputFault,{'__init__':3}),(a.MoeGraph,{'__init__':2,'bind_arguments':1,'native':3}),
 (a._ReferenceGraph,{'__init__':0,'native':3})):
    for name,arity in expected.items():need(getattr(cls,name).__code__.co_argcount==arity+1)
for name,arity in {'__init__':1,'save':4,'op':4,'relu':2,'maximum':3,'sum':2,'finish':0}.items():
    need(getattr(a.MoeGraph,name) is getattr(s.Graph,name)) if name!='__init__' else None
    need(getattr(s.Graph,name).__code__.co_argcount==arity+1)
need(a.independent_model.__defaults__==('moe',));need(a._nodes.__defaults__==((),))
need(a._numeric_roles.__defaults__==((),));need(Path(s.exp_reference.__globals__['decimal'].__file__).name=='_pydecimal.py')
for name,p,actual in zip(names,paths,(g,s,a)):
    need(sys.modules[name] is actual and Path(actual.__file__).resolve()==p)
need(e._authority_module() is a and a._load_support() is s)
project={Path(c.co_filename).resolve() for c in import_calls if str(root) in c.co_filename}
need(project==set(paths+(path,)),project)
`;
it('declares the actual final four-file closure, three cached modules, classes, aliases and exact arities — UNRUN', async () => {
  const cwd = mkdtempSync(resolve(tmpdir(), 'iv62-i-hostile-'));
  try {
    writeFileSync(resolve(cwd, 'moe_authority.py'), "raise AssertionError('hostile cwd must not resolve')\n");
    writeFileSync(resolve(cwd, 'decoder_authority.py'), "raise AssertionError('hostile cwd must not resolve')\n");
    expect(await python(['-B', '-c', load + api + '\nprint("closure")', ROOT], undefined, cwd)).toBe('closure');
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});

const graph = String.raw`
import ast
entry_order=['check_integer_guard','check_strict_cli','check_loader_identity','check_query_identity','_AUTHORITY.self_check']
authority_order=['check_rounding','check_validation','check_finite_precedence','check_numeric_roles','check_experts','check_routing','check_native_admission','check_loader_identity','check_baseline_order','check_adopted_protocol']
def call_name(node):
    if isinstance(node,ast.Name):return node.id
    if isinstance(node,ast.Attribute):
        prefix=call_name(node.value)
        return prefix+'.'+node.attr if prefix else None
def direct_calls(function):
    class Calls(ast.NodeVisitor):
        def __init__(self):self.values=[]
        def visit_FunctionDef(self,node):pass
        def visit_ClassDef(self,node):pass
        def visit_Lambda(self,node):pass
        def visit_Call(self,node):
            self.values.append(call_name(node.func));self.generic_visit(node)
    visitor=Calls()
    for statement in function.body:visitor.visit(statement)
    return visitor.values
trees={module:ast.parse(Path(module.__file__).read_text()) for module in (e,a)}
for module,order in ((e,entry_order),(a,authority_order)):
    node=next(n for n in trees[module].body if isinstance(n,ast.FunctionDef) and n.name=='self_check')
    need([n for n in direct_calls(node) if n!='RuntimeError']==order,'ordered aggregate graph differs')
# Every named check-only helper, including nested loaders/mutators/provider methods, has a REAL first guard.
for module in (e,a):
    for node in ast.walk(trees[module]):
        if not isinstance(node,ast.FunctionDef):continue
        code=next((c for c in check_codes if Path(c.co_filename).resolve()==Path(module.__file__).resolve()
                   and c.co_name==node.name and c.co_firstlineno==node.lineno),None)
        if code is None:continue
        body=node.body[1:] if isinstance(node.body[0],ast.Expr) and isinstance(node.body[0].value,ast.Constant) and isinstance(node.body[0].value.value,str) else node.body
        first=body[0]
        need(isinstance(first,ast.If) and isinstance(first.test,ast.UnaryOp) and isinstance(first.test.op,ast.Not)
             and isinstance(first.test.operand,ast.Name) and first.test.operand.id=='__debug__'
             and isinstance(first.body[0],ast.Raise),node.name)
        need(not any(isinstance(child,(ast.Yield,ast.YieldFrom)) for child in ast.walk(node)),node.name)
# Selected direct subordinate edges taken from the saved FINAL source, not advertised names alone.
edges={e:{'check_integer_guard':['_integer'],'check_strict_cli':['_expect_usage','run'],
 'check_query_identity':['_query','run'],'check_loader_identity':['_authority_module'],
 '_authority_module':['importlib.util.spec_from_file_location','importlib.util.module_from_spec','spec.loader.exec_module'],
 '_expect_usage':['_request'],'_query':['_AUTHORITY.verify']},
 a:{'check_validation':['_expect_fault'],'check_finite_precedence':['_expect_fault','raw_state'],
 'check_numeric_roles':['_different_number','bit_exact','_expect_fault'],'check_experts':['_expert','_ReferenceGraph','bit_exact'],
 'check_routing':['_mechanism','bit_exact'],'check_native_admission':['_expect_fault','MoeGraph'],
 'check_loader_identity':['_load_support'],
 '_load_support':['importlib.util.spec_from_file_location','importlib.util.module_from_spec','spec.loader.exec_module'],
 'check_baseline_order':[],
 'check_adopted_protocol':['verify','public_roles','independent_model','_expect_fault'],
 'check_whole_binding':['verify','public_roles','_nodes','check_public_mutation','_different_number'],
 'check_public_mutation':['verify','deepcopy','mutate'],'_mechanism':['_evaluate','raw_state','_ReferenceGraph'],
 '_expect_fault':['operation']}}
for module,functions in edges.items():
    for name,required in functions.items():
        node=next(n for n in trees[module].body if isinstance(n,ast.FunctionDef) and n.name==name)
        actual=direct_calls(node)
        need(all(edge in actual for edge in required),(name,actual,required))
# F1 refuses a spec/create incumbent after creation and BEFORE assigning the cache key.
for module,name in ((e,'_authority_module'),(a,'_load_support')):
    function=next(n for n in trees[module].body if isinstance(n,ast.FunctionDef) and n.name==name)
    branch=next(n for n in ast.walk(function) if isinstance(n,ast.If) and ast.unparse(n.test)=='name in sys.modules')
    body=branch.orelse
    at=next(i for i,n in enumerate(body) if isinstance(n,ast.Assign) and isinstance(n.value,ast.Call)
            and call_name(n.value.func)=='importlib.util.module_from_spec')
    gate=body[at+1]
    need(isinstance(gate,ast.If) and ast.unparse(gate.test)=='name in sys.modules' and len(gate.body)==1
         and isinstance(gate.body[0],ast.Raise) and isinstance(gate.body[0].exc,ast.Call)
         and call_name(gate.body[0].exc.func)=='ImportError',name)
    need(ast.unparse(body[at+2])=='sys.modules[name] = module',name)
    check=next(n for n in trees[module].body if isinstance(n,ast.FunctionDef) and n.name=='check_loader_identity')
    need({n.name:len(n.args.posonlyargs)+len(n.args.args) for n in ast.walk(check)
          if isinstance(n,ast.FunctionDef) and n is not check}
         =={'__init__':2,'create_module':2,'exec_module':2,'staged_spec':2},'loader nested declarations changed')
# Runtime observes the unchanged aggregates and real first check. No check function is replaced.
seen=[]
def profile(frame,event,arg):
    if event=='call' and frame.f_code in check_codes:seen.append(frame.f_code)
sys.setprofile(profile)
try:e.self_check()
finally:sys.setprofile(None)
need(seen[0] is e.self_check.__code__ and seen[1] is e.check_integer_guard.__code__)
need([c for c in seen if c in {getattr(e,n).__code__ for n in entry_checks if n!='_expect_usage'}]
     ==[e.self_check.__code__,e.check_integer_guard.__code__,e.check_strict_cli.__code__,e.check_loader_identity.__code__,e.check_query_identity.__code__])
a_sequence=[a.self_check.__code__]+[getattr(a,n).__code__ for n in authority_order]
need([c for c in seen if c in set(a_sequence)]==a_sequence)
# Fail INSIDE the real first authority check's first primitive; both aggregates stay unchanged.
marker=AssertionError('inside unchanged first check');captured=[]
def failed_rn(*args,**kwargs):raise marker
def observe(frame,event,arg):
    if event=='call':captured.append(frame.f_code)
with patch.object(a,'rn',failed_rn):
    sys.setprofile(observe)
    try:identity(marker,e.self_check)
    finally:sys.setprofile(None)
need(e.self_check.__code__ in captured and a.self_check.__code__ in captured and a.check_rounding.__code__ in captured)
need(captured.index(a.self_check.__code__)<captured.index(a.check_rounding.__code__))
print('graph')
`;
it('authors exact real check graph, recursive code identities, future AST guards and inside-first-check injection — UNRUN', async () => {
  expect(await python(['-B', '-c', load + graph, ROOT])).toBe('graph');
}, 300_000);

const ordinary = String.raw`
packet=decode(sys.stdin.read());need(query(packet)['status']=='verified')
seen=[]
def observe(frame,event,arg):
    if event=='call' and frame.f_code in check_codes:seen.append(frame.f_code)
sys.setprofile(observe)
try:
    query(packet);a.public_roles(packet['state'],packet['record']);a.raw_state(packet['state']);a.prefix_argument('Observed')
    query(dict(state=dict(helper='DEFAULT_IV62'),record=dict(a.DEFAULT_STATE)))
    query(dict(state=dict(helper='moeState',value=a.DEFAULT_STATE),record=dict(a.DEFAULT_STATE)))
    query(dict(state=dict(helper='moeTrace',calls=[]),record=dict(outputs={},steps=[])))
    fault=dict(status='unavailable',code='INVALID_INPUT',reason='state must have exactly '+', '.join(a.FIELDS)+' as own fields.')
    query(dict(state={},record=fault));e._query(packet)
    need(invoke(['--verify','-'],json.dumps(packet))[0]==0)
finally:sys.setprofile(None)
need(not seen,'ordinary query invoked explicit check code')
# Active grading under -O: rejection must be raised by require, not an assertion.
try:a.require(False,'active require')
except a.Fault as error:need(str(error)=='active require')
else:raise AssertionError('require disabled')
try:a.verify(packet['state'],dict(packet['record'],extra=0))
except a.Fault:pass
else:raise AssertionError('ordinary verification disabled')
`;
const optimized = String.raw`
need(not __debug__)
def cell(value):return (lambda:value).__closure__[0]
# Direct invocation of EVERY real named nested check/helper code; guard must precede captured-cell access.
for code in check_codes:
    if Path(code.co_filename).resolve() not in (path,paths[2]) or code.co_name.startswith('<') or not code.co_flags & inspect.CO_NEWLOCALS:continue
    module=e if Path(code.co_filename).resolve()==path else a
    closure=tuple(cell(None) for name in code.co_freevars) or None
    function=types.FunctionType(code,vars(module),code.co_name,closure=closure)
    need(not inspect.isgeneratorfunction(function),code.co_qualname)
    try:function(*([None]*code.co_argcount))
    except RuntimeError as error:need('-O' in str(error),code.co_qualname)
    else:raise AssertionError('no immediate guard: '+code.co_qualname)
need(invoke(['--verify','-'],json.dumps(packet))[0]==0)
try:invoke(['--self-check'])
except RuntimeError as error:need('-O' in str(error))
else:raise AssertionError('optimized self-check admitted')
print('optimized')
`;
it('runs ZERO actual check codes on ordinary queries and refuses every named explicit entry immediately under -O — UNRUN', async () => {
  const packet = roots.find(p => p.state.topK === 2 && p.state.capacity === 2 && p.state.r2 === 1)!;
  expect(await python(['-B', '-c', load + ordinary + '\nprint("ordinary")', ROOT], transport(packet))).toBe('ordinary');
  expect(await python(['-B', '-O', '-c', load + ordinary + optimized, ROOT], transport(packet))).toBe('optimized');
  await admit(packet, true); const changed = clone(packet); changed.record.outputs.tokens = 4; await reject(changed, true);
}, 300_000);

const rollback = String.raw`
# Exercise BOTH actual loaders, not a separately implemented surrogate transaction.
missing=object();originals={n:sys.modules.get(n,missing) for n in names};factory=importlib.util.spec_from_file_location
class Stop(BaseException):pass
marker=Stop('original loader BaseException')
def restore():
    for n,m in originals.items():
        if m is missing:sys.modules.pop(n,None)
        else:sys.modules[n]=m
try:
    for loader,owned in ((e._authority_module,names),(a._load_support,names[:2])):
        for n in owned:
            for incumbent in (None,types.ModuleType('wrong')):
                restore();sys.modules[n]=incumbent
                if incumbent is not None:incumbent.__file__=str(root/'wrong.py')
                try:loader()
                except ImportError:pass
                else:raise AssertionError('cache collision admitted')
                need(sys.modules[n] is incumbent)
        restore();need(loader() is (a if loader is e._authority_module else s))
        # Alternate lexical filename resolves to the same exact source.
        for n in owned:sys.modules[n].__file__=str(Path(originals[n].__file__).parent/'..'/Path(originals[n].__file__).parent.name/Path(originals[n].__file__).name)
        need(loader() is (a if loader is e._authority_module else s))
        for n in owned:sys.modules[n].__file__=str(paths[names.index(n)])
        phase='exec'
        for preexisting in (0,len(owned)-1):
            for replacement in ('none','module','None','deleted'):
                restore()
                for n in owned[preexisting:]:sys.modules.pop(n,None)
                staged=[];replacement_object=types.ModuleType('replacement')
                target=owned[-1]
                class Loader:
                    def __init__(self,n,delegate):self.n,self.delegate=n,delegate
                    def create_module(self,spec):
                        if self.n==target and phase.startswith('create'):
                            sys.modules[self.n]=incumbent
                            if phase=='create-raise':raise marker
                        return self.delegate.create_module(spec)
                    def exec_module(self,module):
                        staged.append((self.n,module))
                        if self.n==target:
                            need(phase=='exec','prestage incumbent reached exec_module')
                            if replacement=='module':sys.modules[target]=replacement_object
                            elif replacement=='None':sys.modules[target]=None
                            elif replacement=='deleted':del sys.modules[target]
                            raise marker
                        self.delegate.exec_module(module)
                def staged_spec(n,p,*args,**kwargs):
                    spec=factory(n,p,*args,**kwargs)
                    if n in owned:
                        spec.loader=Loader(n,spec.loader)
                        if n==target and phase.startswith('spec'):
                            sys.modules[n]=incumbent
                            if phase=='spec-raise':raise marker
                    return spec
                with patch.object(importlib.util,'spec_from_file_location',staged_spec):identity(marker,loader)
                for n in owned[:preexisting]:need(sys.modules[n] is originals[n],'preexisting removed')
                for n in owned[preexisting:-1]:need(n not in sys.modules,'owned staging leaked')
                if replacement=='module':need(sys.modules[target] is replacement_object)
                elif replacement=='None':need(target in sys.modules and sys.modules[target] is None)
                else:need(target not in sys.modules)
        # Actual source loaders execute earlier stages; every valid preexisting prefix is retained.
        for target in owned:
            for incumbent in (None,object()):
                for phase in ('spec','create','spec-raise','create-raise'):
                    for preexisting in range(owned.index(target)+1):
                        restore()
                        for n in owned[preexisting:]:sys.modules.pop(n,None)
                        staged=[]
                        with patch.object(importlib.util,'spec_from_file_location',staged_spec):
                            if phase.endswith('-raise'):identity(marker,loader)
                            else:
                                try:loader()
                                except ImportError as error:need('appeared before staging' in str(error))
                                else:raise AssertionError('prestage incumbent overwritten')
                        need([n for n,module in staged]==list(owned[preexisting:owned.index(target)]),'prestage execution order')
                        need(target in sys.modules and sys.modules[target] is incumbent,'prestage incumbent lost')
                        for n in names:
                            if n==target:continue
                            if n in owned[preexisting:]:need(n not in sys.modules,'owned staging leaked')
                            else:need(sys.modules[n] is originals[n],'preexisting identity changed')
        restore()
        # Correct files with incoherent dependency aliases must fail closed and remain intact.
        dependency=s if loader is a._load_support else a
        field='_GENERIC' if dependency is s else '_SUPPORT'
        with patch.object(dependency,field,object()):
            try:loader()
            except ImportError:pass
            else:raise AssertionError('dependency alias collision admitted')
        need(all(sys.modules[n] is originals[n] for n in names))
finally:
    restore()
    for n,p in zip(names,paths):originals[n].__file__=str(p)
print('rollback')
`;
it('preserves prestage spec/create incumbents, exact preexisting/replacement/None/deleted identities and original BaseException — UNRUN', async () => {
  expect(await python(['-B', '-c', load + rollback, ROOT])).toBe('rollback');
});

const dispatch = String.raw`
# Only the authority's declared Fault class is query failure JSON; foreign code carriers escape.
class ForeignFault(ValueError):
    code='INVALID_WITNESS'
request='{"state":{},"record":{}}'
known=a.Fault('INVALID_WITNESS','owned fault')
with patch.object(e,'_query',side_effect=known):
    status,out,err=invoke(['--verify',request]);report=json.loads(out)
    need(status==1 and err=='' and list(report)==['status','chapter','code','reason'])
    need(report==dict(status='verification-failed',chapter='IV-62',code='INVALID_WITNESS',reason='owned fault'))
markers=(ForeignFault('foreign'),ValueError('unknown value'),json.JSONDecodeError('unknown parser','x',0),
         MemoryError('resource'),RecursionError('resource'),AssertionError('assertion'),KeyboardInterrupt('interrupt'))
for marker in markers:
    with patch.object(e,'_query',side_effect=marker):identity(marker,lambda:invoke(['--verify',request]))
    with patch.object(a,'verify',side_effect=marker):identity(marker,lambda:e._query(dict(state={},record={})))
    with patch.object(e,'_request',side_effect=marker):identity(marker,lambda:invoke(['--verify',request]))
# Self-check dispatch is OUTSIDE known-query-fault catches, including the owned Fault itself.
for marker in (known,)+markers:
    with patch.object(e,'self_check',side_effect=marker):identity(marker,lambda:invoke(['--self-check']))
# Actual unchanged first entry check delegates to its real _integer primitive before any assertion can mask failure.
marker=AssertionError('inside real entry first check');seen=[];integer=e._integer
with patch.object(e,'_integer',side_effect=marker):
    def observe(frame,event,arg):
        if event=='call':seen.append(frame.f_code)
    sys.setprofile(observe)
    try:identity(marker,e.self_check)
    finally:sys.setprofile(None)
need(seen[:2]==[identity.__code__,e.self_check.__code__])
need(e.check_integer_guard.__code__ in seen and e._integer is integer)
print('dispatch')
`;
it('keeps own known faults, foreign Fault carriers, parser/resource/assertion identity and explicit dispatch separate — UNRUN', async () => {
  expect(await python(['-B', '-c', load + dispatch, ROOT])).toBe('dispatch');
});

const hooks = String.raw`
packet=decode(sys.stdin.read())
# Mandatory full supplied actual admission is the FIRST operation for each hook.
query(packet)
state,record=packet['state'],packet['record']
a.check_whole_binding(state,record)
def mutation(changed):
    if 'steps' in changed:changed['steps'][0]['label']+=' changed'
    else:changed['trace']['steps'][0]['label']+=' changed'
a.check_public_mutation(state,record,mutation)
# Invalid baseline cannot be copied, traversed, or passed to a callback.
touched=[]
class NotCopied:
    def __deepcopy__(self,memo):touched.append('copy');raise AssertionError('copied invalid baseline')
bad=dict(invalid=NotCopied())
for operation in (lambda:a.check_whole_binding(state,bad),lambda:a.check_public_mutation(state,bad,lambda changed:touched.append('callback'))):
    try:operation()
    except a.Fault:pass
    else:raise AssertionError('invalid baseline admitted')
need(touched==[])
# Role zero tests use the actual bound schema, never supplied Python integer types.
roles=dict(a.public_roles(state,record))
need(set(roles.values())=={'WORD','VALUE'})
from copy import deepcopy
word_zero=next(p for p,role in roles.items() if role=='WORD' and a._at(record,p)==0)
value_zero=next(p for p,role in roles.items() if role=='VALUE' and a._at(record,p)==0)
changed=deepcopy(record);a._replace(changed,value_zero,-0.0);a.verify(state,changed)
changed=deepcopy(record);a._replace(changed,word_zero,0.0 if s.negative(a._at(record,word_zero)) else -0.0)
try:a.verify(state,changed)
except a.Fault:pass
else:raise AssertionError('WORD sign mutation admitted')
marker=MemoryError('unknown mutation callback')
def failed_callback(changed):raise marker
identity(marker,lambda:a.check_public_mutation(state,record,failed_callback))
print('bound')
`;
it('supplies complete actual TS root and helper captures FIRST to whole-binding2/public-mutation3 hooks — UNRUN; expensive exhaustive source', async () => {
  const root = roots.find(p => p.state.topK === 2 && p.state.capacity === 2 && p.state.r2 === 1)!;
  const captured = helpers.find(p => p.state.helper === 'evaluateMoe' && p.state.value === root.state)!;
  for (const packet of [root, captured]) {
    await admit(packet);
    expect(await python(['-B', '-c', load + hooks, ROOT], transport(packet))).toBe('bound');
  }
}, 300_000);

it('admits ACTUAL synthetic native leaves without imposing exp<=1, then binds every native identity/WORD input before output budgets — UNRUN', async () => {
  const state = { ...DEFAULT_IV62, topK: 1, capacity: 0, r0: 0, r1: 0, r2: 0, b1: Number.MIN_VALUE };
  const exp = Math.exp; let observed = 0; let record: any;
  try {
    Math.exp = (x: number) => { observed++; return x === 0 ? 1 : 1 + 2 ** -51; };
    record = deriveIV62(state);
  } finally { Math.exp = exp; }
  const packet = { state, record }; await admit(packet); expect(observed).toBe(9);
  expect(tensor(record, 'Denominators').values.every((n: number) => n > 3 && n < 4)).toBe(true);
  expect(tensor(record, 'SelectedExperts').values).toEqual([1, 1, 1]);
  expect(await python(['-B', '-c', load + String.raw`
p=decode(sys.stdin.read());query(p)
natives=a._root_natives(p['record'],'moe');bindings=a._bindings('moe')
from copy import deepcopy
for field,bad in (('id','wrong'),('kind','sqrt'),('input',1.0)):
    leaves=deepcopy(natives);leaves[0]['output']=float('nan');leaves[8][field]=bad
    try:a.independent_model(p['state'],leaves,bindings)
    except a.Fault as error:need(error.code==('INVALID_WITNESS' if field=='input' else 'NATIVE_BINDING'))
    else:raise AssertionError('budget evaluated before complete identity binding')
# CAP4 / RN120 and exp0 exact1 are exercised by the actual new check, never old59 task checks.
a.check_native_admission()
for leaf in natives:
    if leaf['input']==0:
        changed=deepcopy(natives);changed[natives.index(leaf)]['output']=float.fromhex('0x1.0000000000001p+0')
        try:a.independent_model(p['state'],changed,bindings)
        except a.Fault as error:need(error.code=='NATIVE_OUTPUT')
        else:raise AssertionError('exp0 non-one admitted')
print('native')
`, ROOT], transport(packet))).toBe('native');
});

// Canonical capture runs in its OWN future process, with no oracle or expected factory imported there.
const canonicalCapture = String.raw`
import importlib.util,sys,json,contextlib,io
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();path=root/'code/python/p15/iv62.py'
spec=importlib.util.spec_from_file_location('_iv62_i_actual_canonical',path)
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c);r=c._reference
if any('oracle/' in str(getattr(m,'__file__','')) for m in sys.modules.values() if m):raise AssertionError('oracle in producer capture')
packets=[];events=[];actual=r.math.exp

def exp(argument):
    output=actual(argument);events.append((argument,output));return output
states=[dict(c.DEFAULT_IV62),dict(c.DEFAULT_IV62,topK=1,capacity=1),dict(c.DEFAULT_IV62,capacity=0),
        dict(c.DEFAULT_IV62,capacity=3),dict(c.DEFAULT_IV62,r2=-1.0),dict(c.DEFAULT_IV62,x01=-0.0,e2=-0.0)]
for state in states:
    with patch.object(sys,'argv',[str(path),'-']),patch.object(sys,'stdin',io.StringIO(json.dumps(state))),patch.object(r.math,'exp',exp):
        out=io.StringIO()
        with contextlib.redirect_stdout(out):status=c.run()
    if status!=0:raise AssertionError('canonical entry failed')
    packets.append(dict(state=state,record=c._parse(out.getvalue())))
    trace=r.moe_trace();start=len(events)
    with patch.object(r.math,'exp',exp):result=r.evaluate_moe(state,trace,'Canonical')
    if len(events)-start!=9:raise AssertionError('not nine actual native calls')
    if result['output'] is not result['tensors'][-4]:raise AssertionError('Y identity differs')
    import struct
    for leaf,(argument,output) in zip(result['natives'],events[start:]):
        if struct.pack('>d',leaf['input'])!=struct.pack('>d',argument) or struct.pack('>d',leaf['output'])!=struct.pack('>d',output):
            raise AssertionError('actual native copy differs')
    packets.append(dict(state=dict(helper='evaluateMoe',value=state,prefix='Canonical'),
                        record=dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps))))
print(json.dumps(packets,allow_nan=False,separators=(',',':')))
`;
it('feeds SEPARATE actual canonical entry/full helper/native captures through the full authority before mutation hooks — UNRUN', async () => {
  const packets: Packet[] = JSON.parse(await python(['-B', '-c', canonicalCapture, ROOT]));
  for (const packet of packets) await admit(packet);
  // Exhaustive hooks on a real canonical whole root and helper; remaining branches already received full admission.
  for (const packet of packets.slice(0, 2))
    expect(await python(['-B', '-c', load + hooks, ROOT], transport(packet))).toBe('bound');
}, 300_000);

it('authors strict --verify/stdin/local309/-0/noargs2 and exact JSON report contracts — UNRUN', async () => {
  const invalid = ['', '{}', '[]', '{"state":{},"record":{},"extra":0}',
    '{"state":{},"state":{},"record":{}}', '{"state":{},"record":NaN}',
    '{"state":{},"record":Infinity}', '{"state":{},"record":-Infinity}',
    '{"state":{},"record":1e309}', '{"state":{},"record":-1e309}',
    '{"state":{},"record":' + '9'.repeat(309) + '}', '{"state":{},"record":' + '1'.repeat(310) + '}',
    '{"state":{},"record":-' + '1'.repeat(310) + '}', '{"state":{},"record":{}} {}'];
  for (const text of invalid) {
    const r = await launch([entry, '--verify', '-'], text);
    expect(r.status).toBe(2); expect(r.stdout).toBe(''); expect(r.stderr.length).toBeGreaterThan(0);
  }
  for (const args of [[], ['--verify'], ['--unknown'], ['--self-check', 'extra'], ['--verify', '{}', 'extra']]) {
    const r = await launch([entry, ...args]); expect(r.status).toBe(2); expect(r.stdout).toBe('');
  }
  for (const packet of [roots[0], helpers[0], faults[0], faults[1]]) {
    await admit(packet); const viaArg = JSON.parse(await python([entry, '--verify', transport(packet)]));
    expect(viaArg).toEqual(await admit(packet));
  }
  expect(await python(['-B', '-c', load + String.raw`
for spelling in ('-0','-0.0','-0e0'):
    need(a.word(e._request('{"state":{},"record":'+spelling+'}')['record'])=='8000000000000000')
seen=[]
def forbidden(token):seen.append(token);raise AssertionError('conversion before local309')
with patch.object(e,'_number',forbidden):
    for token in ('1'+'0'*309,'-1'+'0'*309):
        try:e._integer(token)
        except e.CliUsage:pass
        else:raise AssertionError('long token admitted')
need(not seen);need(e._integer('1'+'0'*308)==1e308)
print('strict')
`, ROOT])).toBe('strict');
});

it('observes zero recursive check codes for supplied actual helper/trace/fault queries and keeps huge-int finite precedence — UNRUN', async () => {
  const packets = [helpers.find(p => p.state.helper === 'evaluateMoe')!, ...tracePackets, ...faults];
  const script = load + String.raw`
p=decode(sys.stdin.read());seen=[]
def observe(frame,event,arg):
    if event=='call' and frame.f_code in check_codes:seen.append(frame.f_code)
sys.setprofile(observe)
try:query(p);a.public_roles(p['state'],p['record']);e._query(p)
finally:sys.setprofile(None)
need(not seen,'implicit helper/fault check')
for field in a.FIELDS:
    for huge in (10**400,-(10**400)):
        raw=dict(a.DEFAULT_STATE,topK=0,capacity=0);raw[field]=huge
        try:a.raw_state(raw)
        except a.InputFault as error:need(error.code=='NONFINITE' and error.field==field and error.stage=='finite-number')
        else:raise AssertionError('huge integer reached domain/conversion')
for huge in (10**400,-(10**400)):
    try:s._trace_number(huge,'huge')
    except a.Fault as error:need(error.code=='NONFINITE')
    else:raise AssertionError('trace huge integer reached conversion')
for name,arity in {'primitive':3,'scalar':2,'negative':1,'exp_reference':1,'admit_native':4,'_tensor':6,
 '_trace_calls':2,'_trace_exact':3,'_entries':1,'_plain':2,'_trace_number':2,'_frame':6}.items():
    function=getattr(s,name);need(function.__code__.co_argcount==arity)
    need(Path(function.__code__.co_filename).resolve()==paths[1])
print('no-checks')
`;
  for (const packet of packets) expect(await python(['-B', '-c', script, ROOT], transport(packet))).toBe('no-checks');
}, 300_000);
it('rejects every raw domain and prefix before native/collector use even at inactive C0 — UNRUN', () => {
  let touched = 0; const exp = Math.exp; const trace: any = { add() { touched++; } };
  Math.exp = () => { touched++; return 1; };
  try {
    for (const field of Object.keys(DEFAULT_IV62)) {
      const bound = field === 'topK' ? 2 : field === 'capacity' ? 3 : /^[xb]/.test(field) ? 2 : 1;
      for (const value of [bound + 1, field === 'topK' || field === 'capacity' ? -1 : -bound - 1])
        expect(() => evaluateMoe({ ...DEFAULT_IV62, capacity: 0, [field]: value }, trace, '!')).toThrow(NumericalFault);
    }
    for (const value of [1.5, -0]) expect(() => evaluateMoe({ ...DEFAULT_IV62, topK: value }, trace, '!')).toThrow('topK');
    expect(() => evaluateMoe({ ...DEFAULT_IV62, capacity: 0 }, trace, '!')).toThrow('prefix');
    expect(touched).toBe(0);
  } finally { Math.exp = exp; }
});
it('captures operands once, freezes detached frames, preserves exact alias omission/collision and error precedence — UNRUN', () => {
  const trace = moeTrace(); let reads = 0;
  const inputs = { get x() { reads++; return -0; } }, outputs = { get y() { reads++; return 2; } };
  trace.add('Once', 'label', 'equation', 'explanation', inputs, outputs);
  expect(reads).toBe(2); frozen(trace.steps[0]);
  expect(Object.is(trace.steps[0].inputs.x, -0)).toBe(true);
  const marker = new Error('unknown trace enumeration');
  const bad = new Proxy({}, { ownKeys() { throw marker; } });
  expect(() => trace.add('Once', '', '', '', bad, {})).toThrow('Trace IDs must be nonempty and unique.');
  try { trace.add('Unknown', '', '', '', bad, {}); throw Error('swallowed trace error'); }
  catch (error) { expect(error).toBe(marker); }
  const capped = moeTrace(); for (let i = 0; i < 512; i++) capped.add('C' + i, '', '', '', {}, {});
  expect(() => capped.add('last', '', '', '', { x: NaN }, {})).toThrow('last.inputs.x must be an actual finite number.');
  expect(() => capped.add('last', '', '', '', {}, {})).toThrow('At most 512 operations are supported.');
  expect(capped.steps).toHaveLength(512);
  const alias = moeTrace(); alias.add('_', '', '', '', {}, { proto__: 1, z: -0 });
  expect(Object.hasOwn(alias.outputs, '__proto__')).toBe(false); expect(Object.hasOwn(alias.steps[0].outputs, 'proto__')).toBe(true);
  alias.add('a', '', '', '', {}, { b_c: 1 }); alias.add('a_b', '', '', '', {}, { c: 2 });
  expect(alias.outputs.a_b_c).toBe(2);
});

it('authors direct AST edges inside check callbacks and proves binding hooks verify before copy/traversal — UNRUN', async () => {
  expect(await python(['-B', '-c', load + String.raw`
import ast
entry_tree=ast.parse(path.read_text());authority_tree=ast.parse(paths[2].read_text())
def node(tree,name):return next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name==name)
def called(tree):
    result=[]
    for n in ast.walk(tree):
        if isinstance(n,ast.Call):
            if isinstance(n.func,ast.Name):result.append(n.func.id)
            elif isinstance(n.func,ast.Attribute):result.append(n.func.attr)
    return result
for name,edges in {'_integer':['CliUsage','_number'],'_request':['loads'],'_query':['verify']}.items():
    need(all(edge in called(node(entry_tree,name)) for edge in edges),name)
for name,edges in {'check_baseline_order':['check_whole_binding','check_public_mutation'],
 'check_validation':['raw_state','prefix_argument'],'check_finite_precedence':['raw_state'],
 'check_native_admission':['native','admit_native'],'_evaluate':['_router','_gates','_expert','finish'],
 '_gates':['bind_arguments','native','maximum','op','sum'],'_router':['op'],'_expert':['op','relu'],
 '_expected_public':['raw_state','prefix_argument','MoeGraph','_evaluate','_helper_projection','_root_projection'],
 '_bound_public':['_expected_public','bit_exact'],'public_roles':['_bound_public','_numeric_roles']}.items():
    actual=called(node(authority_tree,name))
    # admit_native lives in the real MoeGraph.native declaration, not in the enclosing check's AST.
    if name=='check_native_admission':
        method=next(n for cls in authority_tree.body if isinstance(cls,ast.ClassDef) and cls.name=='MoeGraph'
                    for n in cls.body if isinstance(n,ast.FunctionDef) and n.name=='native')
        actual+=called(method)
    need(all(edge in actual for edge in edges),(name,actual))
for name in ('check_whole_binding','check_public_mutation'):
    function=node(authority_tree,name)
    body=function.body
    if isinstance(body[0],ast.Expr):body=body[1:]
    need(isinstance(body[0],ast.If))
    need(isinstance(body[1],ast.Expr) and isinstance(body[1].value,ast.Call)
         and isinstance(body[1].value.func,ast.Name) and body[1].value.func.id=='verify',name)
need(isinstance(a._nodes({'x':[1.0]}),list),'check traversal deferred')
print('direct-edges')
`, ROOT])).toBe('direct-edges');
});
