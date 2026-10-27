// SOURCE ONLY — every import, native call, subprocess and assertion UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV57, deriveIV57 } from '../../../src/parts/p14/model/iv57';
import type { DefinedTextResult, TextResult, TextState } from '../../../src/parts/p09/model/text';
import { ROOT, defined, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
const canonicalPath = resolve(ROOT, 'code/python/p14/iv57.py'), authorityPath = resolve(ROOT, 'oracle/p14/iv57_decimal.py');
const defaults: TextState = { ...DEFAULT_IV57 };
async function verify(state: unknown, record: TextResult) {
  const report = JSON.parse(await python([authorityPath, '--verify', '-'], transport({ state, record })));
  expect(report.status).toBe(record.status === 'defined' ? 'verified' : 'verified-expected-fault');
  expect(report.scope).toBe(record.status === 'defined' ? 'complete-ordered-public-record' : 'complete-unavailable-record');
  if (record.status === 'defined') {
    expect(report.arithmetic).toBe('admitted-native-words-with-exact-RN-replay');
    expect(report.elementaryWordStepCap).toBe(4); expect(report.referenceDecimalPrecision).toBe(120);
  }
  return report;
}
async function reject(state: unknown, record: unknown) {
  const report = await launch([authorityPath, '--verify', '-'], transport({ state, record }));
  expect(report.error).toBeUndefined(); expect(report.status).toBe(1); expect(JSON.parse(report.stdout).status).toBe('verification-failed');
}
async function actuals(state: TextState): Promise<DefinedTextResult[]> {
  // COMPLETE TS and canonical records captured before either numeric authority verdict.
  const actual = [deriveIV57(state), JSON.parse(await python([canonicalPath, '-'], transport(state))) as TextResult];
  for (const record of actual) await verify(state, record);
  const [a, b] = actual.map(defined);
  // Native elementary functions may return different admissible words; compare exact metadata, not unconditional numerical equality.
  expect(Object.keys(a)).toEqual(Object.keys(b)); expect(Object.keys(a.outputs)).toEqual(Object.keys(b.outputs));
  expect(a.texts).toEqual(b.texts);
  expect(a.steps.map(s => [s.id, s.label, s.equation, s.explanation, Object.keys(s.inputs), Object.keys(s.outputs)])).toEqual(b.steps.map(s => [s.id, s.label, s.equation, s.explanation, Object.keys(s.inputs), Object.keys(s.outputs)]));
  expect(a.tensors.map(t => [t.id, t.shape, t.axes, t.dtype, t.precision, t.provenance])).toEqual(b.tensors.map(t => [t.id, t.shape, t.axes, t.dtype, t.precision, t.provenance]));
  return [a, b];
}
describe('IV57 separately admitted actual TS and Python records — SOURCE ONLY, UNRUN', () => {
  for (const patch of [{}, { preferred: 1 }, { preferred: -0, beta: -0 }, { beta: 0, policyA: -1 }, { beta: Number.MIN_VALUE },
    { policyA: -1, policyB: -8, referenceA: -8, referenceB: -1, beta: 2 },
    { policyA: -8, policyB: -1, referenceA: -1, referenceB: -8, beta: 2 },
    { policyA: -2.1, policyB: -3.7, referenceA: -4.2, referenceB: -1.5, beta: .3, preferred: 1 }] as TextState[]) it(`whole-record case ${JSON.stringify(patch)}`, async () => { await actuals({ ...defaults, ...patch }); });
  it('binds complete known faults from both producers, including beta-zero inactive values', async () => {
    for (const state of [null, [], {}, true, { ...defaults, extra: 0 }, { ...defaults, policyA: 0 }, { ...defaults, referenceB: -9 }, { ...defaults, preferred: .5 }, { ...defaults, beta: -1 }, { ...defaults, beta: 0, policyA: 'inactive is invalid' }]) {
      const a = deriveIV57(state), b = JSON.parse(await python([canonicalPath, '-'], transport(state)));
      expect(a.status).toBe('unavailable'); await verify(state, a); await verify(state, b); expect(a).toEqual(b);
    }
  });
  it('rejects isolated schema, ordered metadata, prose, aliases and actual numeric-copy corruption', async () => {
    for (const record of await actuals(defaults)) {
      const edits: Array<(r: DefinedTextResult) => void> = [
        r => { r.outputs.preferenceLoss += .01; }, r => { r.steps[0].label += ' changed'; }, r => { r.steps[0].equation += ' changed'; }, r => { r.steps[0].explanation += ' changed'; },
        r => { r.steps.pop(); }, r => { r.steps.reverse(); }, r => { r.tensors.pop(); }, r => { r.tensors.reverse(); }, r => { r.tensors[0].provenance += ' changed'; }, r => { r.tensors[0].precision++; },
        r => { r.outputs = Object.fromEntries(Object.entries(r.outputs).reverse()); }, r => { r.texts = Object.fromEntries(Object.entries(r.texts).reverse()); },
        r => { const s = r.steps[0], key = Object.keys(s.outputs)[0]; s.outputs[key] += .01; },
        r => { const s = r.steps[0], key = Object.keys(s.outputs)[0]; delete r.outputs[`${s.id}_${key}`]; },
      ];
      for (const edit of edits) { const bad = clone(record); expect(transport(bad)).toBe(transport(record)); edit(bad); expect(transport(bad)).not.toBe(transport(record)); await reject(defaults, bad); }
      await reject(defaults, { ...record, extra: 0 });
      await reject(defaults, { outputs: record.outputs, status: record.status, steps: record.steps, tensors: record.tensors, texts: record.texts });
    }
  });
});


const strictCLI = String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve()
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
c=load('_iv57_cli_c','code/python/p14/iv57.py');d=load('_iv57_cli_d','oracle/p14/iv57_decimal.py')
request=json.loads(sys.stdin.read());state,record=request['state'],request['record']
assert c.run.__code__.co_argcount==0
assert d.authority.verify_record(state,record)['status']=='verified'
def canonical(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*args];sys.stdin=io.StringIO(payload)
        out,err=io.StringIO(),io.StringIO()
        with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):status=c.run()
        return status,out.getvalue(),err.getvalue()
    finally:sys.argv,sys.stdin=argv,stdin
def independent(args,payload=''):
    stdin=sys.stdin
    try:
        sys.stdin=io.StringIO(payload);out,err=io.StringIO(),io.StringIO()
        with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):status=d.main(args)
        return status,out.getvalue(),err.getvalue()
    finally:sys.stdin=stdin
saved_c,saved_d=c.source_self_check,d.self_check
checks=[]
def forbidden():raise AssertionError('Ordinary query executed a check.')
try:
    c.source_self_check=d.self_check=forbidden
    for args,payload in (([],''),([json.dumps(dict(c.DEFAULT_IV57))],''),(['-'],json.dumps(dict(c.DEFAULT_IV57)))):
        status,out,err=canonical(args,payload)
        assert status==0 and not err
        actual=json.loads(out)
        assert d.authority.verify_record(dict(c.DEFAULT_IV57),actual)['status']=='verified'
        assert len(actual['steps'])==18 and len(actual['tensors'])==11 and len(actual['outputs'])==87
    for raw in ('null','[]','true','{}','{','{} {}','NaN','Infinity','-Infinity',
                '{"beta":0,"beta":1}','9'*5000):
        for args,payload in (([raw],''),(['-'],raw)):
            status,out,err=canonical(args,payload)
            assert status==0 and not err
            fault=json.loads(out);assert list(fault)==['status','code','reason'] and fault['status']=='unavailable'
    invalid=dict(c.DEFAULT_IV57);invalid['beta']='invalid';raw=json.dumps(invalid)
    status,out,err=canonical(['-'],raw);assert status==0 and not err and json.loads(out)['code']=='NONFINITE'
    for args in (['--unknown'],['--self-check','{}'],['{}','{}']):
        status,out,err=canonical(args);assert status==2 and not out and 'Usage:' in err
    for raw in (json.dumps(request),):
        for argument,payload in ((raw,''),('-',raw)):
            status,out,err=independent(['--verify',argument],payload)
            assert status==0 and not err and json.loads(out)['status']=='verified'
    for raw in ('{','[]','{"state":{},"state":{},"record":{}}','{"state":NaN,"record":{}}',
                '{"state":1e999,"record":{}}','{"state":{},"record":{},"extra":0}'):
        status,out,err=independent(['--verify','-'],raw)
        assert status==1 and not err and json.loads(out)['status']=='verification-failed'
    for args in (['--verify'],['--unknown','{}'],['--gradient','{}','{}']):
        assert independent(args)[0]==2
    # Parser and semantic boundaries are different even for a shared exception class.
    old_derive=c.derive_iv57;old_verify=d.authority.verify_record
    try:
        for sentinel in (ValueError('semantic sentinel'),json.JSONDecodeError('semantic JSON class','',0),MemoryError('resource sentinel')):
            def broken(*unused):raise sentinel
            c.derive_iv57=broken;d.authority.verify_record=broken
            for action in (lambda:canonical([]),lambda:canonical([json.dumps(dict(c.DEFAULT_IV57))]),
                           lambda:canonical(['-'],json.dumps(dict(c.DEFAULT_IV57))),
                           lambda:independent(['--verify','-'],json.dumps(request))):
                try:action()
                except type(sentinel) as error:assert error is sentinel
                else:raise AssertionError('Unknown semantic exception was swallowed.')
    finally:c.derive_iv57=old_derive;d.authority.verify_record=old_verify
    c.source_self_check=lambda:checks.append('canonical')
    d.self_check=lambda:checks.append('independent')
    assert canonical(['--self-check'])[0]==0
    assert independent(['--self-check'])[0]==0
    assert independent([])[0]==0
    assert checks==['canonical','independent','independent']
    for sentinel in (d.authority.Fault('CHECK_SENTINEL','known check fault'),AssertionError('check assertion')):
        def failed():raise sentinel
        c.source_self_check=d.self_check=failed
        for action in (lambda:canonical(['--self-check']),lambda:independent(['--self-check']),lambda:independent([])):
            try:action()
            except type(sentinel) as error:assert error is sentinel
            else:raise AssertionError('Explicit check failure was swallowed.')
finally:c.source_self_check=saved_c;d.self_check=saved_d
`;
it('IV57 real CLI queries, strict transport, explicit checks and unknown exception identity — SOURCE ONLY, UNRUN', async () => {
  const record = defined(deriveIV57(defaults));
  await python(['-c', strictCLI, ROOT], transport({ state: defaults, record }));
});
