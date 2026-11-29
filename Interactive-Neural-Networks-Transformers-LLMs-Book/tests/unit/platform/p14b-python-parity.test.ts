// SOURCE ONLY — every import, producer, Python/oracle program and assertion UNRUN.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { DEFAULT_IV56, deriveIV56 } from '../../../src/parts/p14/model/iv56';
import type { DefinedTextResult, TextResult, TextState } from '../../../src/parts/p09/model/text';
import { ROOT, defined, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { actualIV56GradientPacket } from '../p14/iv56-gradient';
const defaults: TextState = { ...DEFAULT_IV56 };
const canonicalPath = resolve(ROOT, 'code/python/p14/iv56.py'), authorityPath = resolve(ROOT, 'oracle/p14/iv56_exact.py');
async function verify(state: unknown, record: TextResult) {
  const report = JSON.parse(await python([authorityPath, '--verify', '-'], transport({ state, record })));
  expect(report.status).toBe(record.status === 'defined' ? 'verified' : 'verified-expected-fault');
  expect(report.scope).toBe(record.status === 'defined' ? 'complete-ordered-public-record' : 'complete-unavailable-record'); return report;
}
async function reject(state: unknown, record: unknown) {
  const report = await launch([authorityPath, '--verify', '-'], transport({ state, record }));
  expect(report.error).toBeUndefined(); expect(report.status).not.toBe(0); expect(JSON.parse(report.stdout).status).toBe('verification-failed');
}
async function actuals(state: TextState): Promise<DefinedTextResult[]> {
  const records = [deriveIV56(state), JSON.parse(await python([canonicalPath, '-'], transport(state))) as TextResult];
  for (const record of records) await verify(state, record); // EACH supplied complete producer binds independently BEFORE parity.
  const [a, b] = records.map(defined);
  expect(Object.keys(a)).toEqual(Object.keys(b)); expect(Object.keys(a.outputs)).toEqual(Object.keys(b.outputs)); expect(Object.keys(a.texts)).toEqual(Object.keys(b.texts));
  expect(a.steps.map(s => [s.id, s.label, s.equation, s.explanation, Object.keys(s.inputs), Object.keys(s.outputs)])).toEqual(b.steps.map(s => [s.id, s.label, s.equation, s.explanation, Object.keys(s.inputs), Object.keys(s.outputs)]));
  expect(a.tensors.map(t => [t.id, t.shape, t.axes, t.dtype, t.precision, t.provenance])).toEqual(b.tensors.map(t => [t.id, t.shape, t.axes, t.dtype, t.precision, t.provenance]));
  return [a, b];
}
describe('IV56 complete actual producers against independent RN authority — SOURCE ONLY, UNRUN', () => {
  for (const rank of [1, 2]) for (const alpha of [1, 2]) for (const initialization of [0, 1]) for (const updates of [0, 1, 2, 3]) it(`r${rank}/alpha${alpha}/init${initialization}/U${updates}`, async () => { await actuals({ ...defaults, rank, alpha, initialization, updates }); });
  for (const rank of [1, 2]) for (const alpha of [1, 2]) for (const eta of [0, -0, Number.MIN_VALUE, .1, 2]) it(`later real factors r${rank}/alpha${alpha}/eta${Object.is(eta, -0) ? '-0' : eta}`, async () => { await actuals({ ...defaults, rank, alpha, updates: 3, eta }); });
  it('binds complete exact unavailable roots from both implementations', async () => {
    for (const state of [null, [], {}, true, { ...defaults, extra: 0 }, { ...defaults, rank: 3 }, { ...defaults, alpha: 0 }, { ...defaults, initialization: 2 }, { ...defaults, updates: .5 }, { ...defaults, eta: 2.1 }, { ...defaults, initialization: 1, updates: 0, eta: 'invalid even when inactive' }]) {
      const a = deriveIV56(state), b = JSON.parse(await python([canonicalPath, '-'], transport(state))); expect(a.status).toBe('unavailable'); await verify(state, a); await verify(state, b); expect(a).toEqual(b);
    }
  });
  it('rejects changed complete schema, metadata, prose, values, aliases and true floating zero signs', async () => {
    for (const record of await actuals(defaults)) {
      const edits: Array<(r: DefinedTextResult) => void> = [
        r => { r.outputs.adaptValidationLoss += .01; }, r => { r.steps[0].label += ' changed'; }, r => { r.steps[0].equation += ' changed'; }, r => { r.steps[0].explanation += ' changed'; },
        r => { r.steps.pop(); }, r => { r.steps.reverse(); }, r => { r.tensors.pop(); }, r => { r.tensors.reverse(); }, r => { r.tensors[0].provenance += ' changed'; }, r => { r.tensors[0].precision++; },
        r => { r.outputs = Object.fromEntries(Object.entries(r.outputs).reverse()); }, r => { r.texts = Object.fromEntries(Object.entries(r.texts).reverse()); },
        r => { delete r.outputs.adapt_stage_0_materialize_0_scale; }, r => { r.texts.rankCounterexample = 'r certifies the exact rank of rounded entries'; },
      ];
      for (const edit of edits) { const bad = clone(record); expect(transport(bad)).toBe(transport(record)); edit(bad); expect(transport(bad)).not.toBe(transport(record)); await reject(defaults, bad); }
      const accumulator = clone(record), gradient = accumulator.steps.find(s => s.id === 'adapt_stage_0_gradientA_0')!;
      expect(Object.is(gradient.inputs.initialSum, 0)).toBe(true); gradient.inputs.initialSum = -0; await reject(defaults, accumulator);
      const product = clone(record), material = product.steps.find(s => s.id === 'adapt_stage_1_materialize_3')!;
      expect(Object.is(material.outputs.product0, -0)).toBe(true); material.outputs.product0 = 0; product.outputs[`${material.id}_product0`] = 0;
      await reject(defaults, product); // Coordinated false product+alias still fails independent WORD evidence.
      await reject(defaults, { ...record, extra: 0 }); await reject(defaults, { outputs: record.outputs, status: record.status, steps: record.steps, tensors: record.tensors, texts: record.texts });
    }
  });
});
it('IV56 supplied full central and complete factor endpoints before scoped zero — SOURCE ONLY, UNRUN', async () => {
  for (const record of await actuals(defaults)) for (const factor of [0, 1]) {
    const packet = actualIV56GradientPacket(record, 0, factor, 0), request = { state: defaults, record, packet };
    expect(JSON.parse(await python([authorityPath, '--gradient', '-'], transport(request))).status).toBe('verified-gradient');
    const edits: Array<(p: typeof packet) => void> = [
      p => { p.factor = 9; }, p => { p.coordinate = 9; }, p => { p.h *= 2; }, p => { p.base[0] += .01; }, p => { p.A[0] += .01; }, p => { p.B[0] += .01; },
      p => { p.data[0][5] += .01; }, p => { p.dataSteps.pop(); }, p => { p.dataSteps[0].label += ' changed'; }, p => { p.gradient += .01; }, p => { p.central += .01; },
      p => { p.plus.evaluation.scale += .1; }, p => { p.plus.evaluation.weights[0] += .01; }, p => { p.plus.evaluation.product[0] += .01; }, p => { p.plus.evaluation.gradientA[0] += .01; },
      p => { p.plus.evaluation.readout.trainHalfMSE += .01; }, p => { p.plus.evaluation.readout.mask[0] = 0; }, p => { p.plus.evaluation.readout.tensors[0].provenance += ' changed'; },
      p => { p.plus.evaluation.tensors.pop(); }, p => { p.plus.steps[0].equation += ' changed'; }, p => { p.minus.steps.reverse(); },
      p => { const mean = p.plus.steps.find(s => s.id === 'v3Plus_readout_mean_0')!; expect(Object.is(mean.inputs.initialSum, 0)).toBe(true); mean.inputs.initialSum = -0; },
      p => { p.A[1] = -0; }, // A[1] is a true floating WORD role, not an integer selector.
    ];
    for (const edit of edits) {
      const bad = clone(packet); expect(transport(bad)).toBe(transport(packet)); edit(bad); expect(transport(bad)).not.toBe(transport(packet));
      const report = await launch([authorityPath, '--gradient', '-'], transport({ ...request, packet: bad })); expect(report.error).toBeUndefined(); expect(report.status).not.toBe(0); expect(JSON.parse(report.stdout).status).toBe('verification-failed');
    }
    const badRecord = clone(record); badRecord.steps[0].label += ' changed';
    for (const [central, reason] of [[badRecord, 'record.steps[0].label: literal differs.'], [record, 'V3 ordered packet fields differ.']] as const) {
      const report = await launch([authorityPath, '--gradient', '-'], transport({ ...request, record: central, packet: null }));
      expect(report.error).toBeUndefined(); expect(report.status).not.toBe(0); expect(JSON.parse(report.stdout).reason).toBe(reason);
    }
  }
  for (const [patch, stage] of [[{ rank: 1, alpha: 2 }, 0], [{ initialization: 1 }, 0], [{ eta: .1 }, 0], [{ updates: 3 }, 1]] as const) {
    const state = { ...DEFAULT_IV56, ...patch }, record = defined(deriveIV56(state)), packet = actualIV56GradientPacket(record, stage, 0, 0);
    const report = await launch([authorityPath, '--gradient', '-'], transport({ state, record, packet })); expect(report.error).toBeUndefined(); expect(report.status).not.toBe(0); expect(JSON.parse(report.stdout).status).toBe('verification-failed');
  }
}, 30_000);

// Final CLI/closure/check bindings follow completed B2/D2 declarations, not FIRST inventories.
const strictCLI = String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve()
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
c=load('_iv56_cli_c','code/python/p14/iv56.py');d=load('_iv56_cli_d','oracle/p14/iv56_exact.py')
request=d.strict_json(sys.stdin.read());state,record,packet=(request[key] for key in ('state','record','packet'))
assert d.verify_record(state,record)['status']=='verified'
assert d.verify_gradient(state,record,packet)['status']=='verified-gradient'
def canonical(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*args];sys.stdin=io.StringIO(payload)
        out,err=io.StringIO(),io.StringIO()
        with contextlib.redirect_stdout(out),contextlib.redirect_stderr(err):status=c.run()
        return status,out.getvalue(),err.getvalue()
    finally:sys.argv,sys.stdin=argv,stdin
def independent(args,payload=''):
    out=io.StringIO()
    with contextlib.redirect_stdout(out):status=d.cli(args,stdin=lambda:payload)
    return status,json.loads(out.getvalue())
def known(raw,code,reason=None):
    status,out,err=canonical(['-'],raw);fault=json.loads(out)
    assert status==0 and not err and list(fault)==['status','code','reason']
    assert fault['status']=='unavailable' and fault['code']==code
    if reason is not None:assert fault['reason']==reason
s=dict(c.DEFAULT_IV56)
for args,source in (([],''),([json.dumps(s)],''),(['-'],json.dumps(s))):
    status,out,err=canonical(args,source)
    assert status==0 and not err
    actual=json.loads(out)
    assert d.verify_record(s,actual)['status']=='verified'
    assert actual['outputs']['frames']==163 and len(actual['outputs'])==1147
# Full replacement is never merged with defaults, including inactive branches.
known('{}','INVALID_INPUT','state must have exactly rank, alpha, initialization, updates, eta as own fields.')
for raw in ('null','[]','true'):
    known(raw,'INVALID_INPUT','state must be a plain object.')
for raw in ('{','{} {}','NaN','Infinity','-Infinity','{"rank":1,"rank":2}',
            '{"extra":{"x":0,"x":1}}','9'*5000):known(raw,'INVALID_INPUT')
for key,reason in (('rank','rank must be an integer 1 or 2.'),('alpha','alpha must be an integer 1 or 2.'),
                   ('initialization','initialization must be numeric 0 or 1.'),('updates','updates must be an integer from 0 to 3.'),
                   ('eta','eta must be between 0 and 2.')):
    huge=json.dumps(s).replace('"'+key+'": '+str(s[key]),'"'+key+'": '+'9'*400)
    assert huge!=json.dumps(s)
    known(huge,'INVALID_INPUT',reason)
for patch,code,reason in ((dict(rank=3),'INVALID_INPUT','rank must be an integer 1 or 2.'),
                          (dict(alpha=0),'INVALID_INPUT','alpha must be an integer 1 or 2.'),
                          (dict(initialization=2),'INVALID_INPUT','initialization must be numeric 0 or 1.'),
                          (dict(updates=0.5),'INVALID_INPUT','updates must be an integer from 0 to 3.'),
                          (dict(eta=2.1),'INVALID_INPUT','eta must be between 0 and 2.'),
                          (dict(rank=3,initialization=1,updates=0,eta=True),'NONFINITE','eta must be an actual finite number.')):
    raw=dict(s,**patch);known(json.dumps(raw),code,reason)
    actual=json.loads(canonical([json.dumps(raw)])[1])
    assert d.verify_record(raw,actual)['status']=='verified-expected-fault'
known('{"rank":3,"alpha":1,"initialization":1,"updates":0,"eta":1e999}',
      'NONFINITE','eta must be an actual finite number.')
negative='{"rank":2,"alpha":1,"initialization":1,"updates":0,"eta":-0}'
actual=json.loads(canonical(['-'],negative)[1])
assert d._a.word(actual['outputs']['eta'])=='8000000000000000'
assert d.verify_record(d.strict_json(negative),actual)['status']=='verified'
for args in (['{}','{}'],['--unknown'],['--self-check','{}']):
    status,out,err=canonical(args)
    assert status==2 and not out and 'Usage:' in err
# Real default verifier wrappers must accept SUPPLIED actual producer evidence.
for mode,fields in (('--verify',dict(state=state,record=record)),('--gradient',request)):
    source=json.dumps(fields)
    for argument in (source,'-'):
        status,report=independent([mode,argument],source)
        assert status==0 and report['status']==('verified' if mode=='--verify' else 'verified-gradient')
    for raw in ('{}','true','{','{"state":{},"state":{},"record":{}}',
                '{"state":NaN,"record":{}}','{"state":Infinity,"record":{}}',
                '{"state":-Infinity,"record":{}}','{"state":1e999,"record":{}}','9'*5000,
                json.dumps(dict(fields,extra=0))):
        status,report=independent([mode,'-'],raw)
        assert status==1 and report['status']=='verification-failed'
bad_record=dict(record);bad_record['status']='invented'
status,report=independent(['--verify','-'],json.dumps(dict(state=state,record=bad_record)))
assert status==1 and report['status']=='verification-failed'
status,report=independent(['--gradient','-'],json.dumps(dict(state=state,record=record,packet=None)))
assert status==1 and report['reason']=='V3 ordered packet fields differ.'
for args in (['--verify'],['--gradient'],['--unknown','{}'],['--verify','{}','{}']):
    status,report=independent(args)
    assert status==2 and report['status']=='verification-failed'
print('IV56 real default/JSON/stdin/replacement/fault/strict-parser/usage contracts complete')
`;
it('IV56 actual strict CLI against hostile cwd module shadows — SOURCE ONLY, UNRUN', async () => {
  const { mkdtempSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const folder = mkdtempSync(resolve(tmpdir(), 'book-iv56-cli-'));
  try {
    // Four module roles in each closure; shared names also shadow old55 entry points.
    for (const name of ['iv56.py', 'lora_reference.py', 'iv55.py', 'transfer_reference.py', 'iv56_exact.py', 'lora_authority.py', 'transfer_authority.py', 'generalization_authority.py']) writeFileSync(resolve(folder, name), 'raise AssertionError("cwd shadow imported")\n');
    const record = defined(deriveIV56(defaults));
    await python(['-c', strictCLI, ROOT], transport({ state: defaults, record, packet: actualIV56GradientPacket(record, 0, 0, 0) }), folder);
    // Also exercise the actual script __main__ entry points from the hostile cwd.
    const canonical = JSON.parse(await python([canonicalPath, '-'], transport(defaults), folder)); await verify(defaults, canonical);
    const report = JSON.parse(await python([authorityPath, '--verify', '-'], transport({ state: defaults, record: canonical }), folder)); expect(report.status).toBe('verified');
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

const closureAndChecks = String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve();project_files=set();calls=[]
cp=root/'code/python/p14/iv56.py';lp=cp.with_name('lora_reference.py');old=cp.with_name('iv55.py');tp=cp.with_name('transfer_reference.py')
dp=root/'oracle/p14/iv56_exact.py';ap=dp.with_name('lora_authority.py');transfer=dp.with_name('transfer_authority.py');generic=root/'oracle/p13/generalization_authority.py'
canonical_files={cp,lp,old,tp};independent_files={dp,ap,transfer,generic}
# shortcut: cache only stable executed-file/resolver mappings; reclassify each event if relevant mappings can change.
observer_cwd=Path.cwd();resolved_filenames={}
def profile(frame,event,arg):
    if event!='call':return
    raw_filename=frame.f_code.co_filename
    if raw_filename not in resolved_filenames:
        path=Path(raw_filename)
        if path.is_absolute():
            path=path.resolve()
            resolved_filenames[raw_filename]=path if root in path.parents else None
        else:resolved_filenames[raw_filename]=None
    path=resolved_filenames[raw_filename]
    if path is None:return
    project_files.add(path)
    name=frame.f_code.co_name
    if name.startswith('check_') or name=='source_self_check':
        declared=frame.f_globals.get(name)
        # Excludes nested stubs and distinguishes same-named declarations in old55.
        if getattr(declared,'__code__',None) is frame.f_code:
            calls.append((str(path),name,frame.f_code.co_argcount))
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def declaration(module,path,name,arity):
    function=getattr(module,name)
    assert function.__globals__ is vars(module) and function.__code__.co_name==name
    assert Path(function.__code__.co_filename).resolve()==path
    assert function.__code__.co_argcount==arity and function.__defaults__ is None
    return (str(path),name,arity)
def canonical(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[str(cp),*args];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()) as output:assert c.run()==0
        return output.getvalue()
    finally:sys.argv,sys.stdin=argv,stdin
sys.setprofile(profile)
try:
    d=load('_iv56_profile_d',dp)
    assert project_files==independent_files,project_files
    assert not any(name=='numpy' or name.startswith('numpy.') for name in sys.modules)
    assert [Path(m.__file__).resolve() for m in (d,d._a,d._a._t,d._a._g)]==[dp,ap,transfer,generic]
    assert d._a._t._GENERIC is d._a._g
    assert d.Fault is d._a.Fault is d._a._t.Fault is d._a._g.Fault
    assert d._a.SignedGraph is d._a._t.SignedGraph is d._a._g.SignedGraph
    assert d._a.check_primitives is d._a._t.check_primitives is d._a._g.check_primitives
    assert d._a.check_raw_guards is not d._a._t.check_raw_guards and d._a.check_raw_guards is not d._a._g.check_raw_guards
    assert calls==[],calls
    # New phase proves the canonical closure independently, without set-union masking.
    project_files.clear();c=load('_iv56_profile_c',cp);s=dict(c.DEFAULT_IV56)
    assert project_files==canonical_files,project_files
    assert [Path(m.__file__).resolve() for m in (c,c._reference,c._legacy,c._reference._transfer)]==[cp,lp,old,tp]
    assert c._legacy is c._reference._iv55 and c._legacy._reference is c._reference._transfer
    assert c.NumericalFault is c._legacy.NumericalFault is c._reference._transfer.NumericalFault
    assert c.strict_json is c._legacy.strict_json
    for name in ('fixed_data','evaluate_transfer','transfer_sgd'):
        assert getattr(c._legacy,name) is getattr(c._reference._transfer,name)
        assert Path(getattr(c._legacy,name).__code__.co_filename).resolve()==tp
    for name in ('lora_state','evaluate_lora','lora_sgd','transfer_trace','mechanics_experiment'):
        assert getattr(c,name) is getattr(c._reference,name)
        assert Path(getattr(c,name).__code__.co_filename).resolve()==lp
    assert calls==[],calls
    request=d.strict_json(sys.stdin.read());state,record,packet=(request[key] for key in ('state','record','packet'))
    assert d.verify_record(state,record)['status']=='verified'
    assert d.verify_gradient(state,record,packet)['status']=='verified-gradient'
    for args,payload in (([],''),([json.dumps(s)],''),(['-'],json.dumps(s))):
        actual=json.loads(canonical(args,payload))
        assert d.verify_record(s,actual)['status']=='verified'
    fault=json.loads(canonical(['{}']))
    assert d.verify_record({},fault)['status']=='verified-expected-fault'
    assert json.loads(canonical(['{']))['code']=='INVALID_INPUT'
    for mode,fields in (('--verify',dict(state=state,record=record)),('--gradient',request)):
        source=json.dumps(fields)
        for argument in (source,'-'):
            with contextlib.redirect_stdout(io.StringIO()) as output:assert d.cli([mode,argument],stdin=lambda:source)==0
            assert json.loads(output.getvalue())['status']==('verified' if mode=='--verify' else 'verified-gradient')
    for mode,source in (('--verify','{'),('--verify',json.dumps(dict(state=state,record={}))),('--gradient',json.dumps(dict(state=state,record=record,packet=None)))):
        with contextlib.redirect_stdout(io.StringIO()) as output:assert d.cli([mode,'-'],stdin=lambda:source)==1
        assert json.loads(output.getvalue())['status']=='verification-failed'
    assert calls==[], 'Imports/default/JSON/stdin/fault/verify/gradient must call ZERO checks.'
    assert project_files==canonical_files|independent_files and len(project_files)==8,project_files
    terminals=['check_raw_guards','check_hand_anchors','check_helper_guards_and_words','check_same_old_factor_graph','check_controls_and_closure','check_cli_and_query_isolation','check_public_helpers','check_public_record','check_public_cli']
    assert tuple(c.FIRST_CHECK_DECLARATIONS)==tuple(terminals)
    assert {name for name in vars(c) if name.startswith('check_')}==set(terminals)
    canonical_graph=[declaration(c,cp,name,0) for name in ['source_self_check',*terminals]]
    # Old55 declarations keep their own module/code identities and stay out of this graph.
    for name in ('source_self_check','check_raw_guards','check_hand_anchors','check_helper_guards_and_words','check_memorizer','check_controls_and_structure','check_public_record','check_query_check_isolation','check_cli_boundary'):
        declaration(c._legacy,old,name,0)
    assert '9 terminal checks' in canonical(['--self-check'])
    assert calls==canonical_graph,calls
    own_checks=[('check_raw_guards',0),('check_helper_guards',0),('check_hand_anchors',1),('check_stall_and_words',0),('check_rank_counterexample',1),('check_prior_mechanisms',1),('check_exact_operations',1),('check_public_schema',1)]
    assert {name for name in vars(d._a) if name.startswith('check_')}=={'check_primitives',*[name for name,_arity in own_checks]}
    for name,arity in own_checks:declaration(d._a,ap,name,arity)
    independent_graph=[declaration(d,dp,'source_self_check',0),declaration(d,dp,'check_source_identity',0),declaration(d._a._g,generic,'check_primitives',0)]
    independent_graph.extend(declaration(d._a,ap,name,arity) for name,arity in own_checks[:6])
    # Three exact-operation calls per witness: central, plus, minus. The signed
    # fixture has r/a (1,1),(2,1),(2,2); U=0,3; both factors; every coordinate.
    for rank in (1,2,2):
        for _updates in (0,3):
            for _factor in (0,1):
                for _coordinate in range(2*rank):
                    independent_graph.extend([declaration(d._a,ap,'check_exact_operations',1)]*3)
    independent_graph.extend([declaration(d._a,ap,'check_public_schema',1),declaration(d,dp,'check_cli_contract',0)])
    for args in ([],['--self-check']):
        calls.clear()
        with contextlib.redirect_stdout(io.StringIO()):assert d.cli(args)==0
        assert calls==independent_graph,calls
    for name,arity in (('check_record_mutations',2),('check_v3_mutations',3)):
        identity=declaration(d,dp,name,arity)
        assert identity not in calls
    assert project_files==canonical_files|independent_files,project_files
finally:sys.setprofile(None)
assert Path.cwd()==observer_cwd,'Observer cwd was not restored.'
for raw_filename,expected in resolved_filenames.items():
    path=Path(raw_filename)
    if path.is_absolute():
        path=path.resolve()
        actual=path if root in path.parents else None
    else:actual=None
    assert actual==expected,('Observer filename mapping changed.',raw_filename)
print('IV56 exact canonical4/independent4/combined8 paths, ZERO implicit checks, canonical9 terminals and full independent declaring-function graph complete; supplied-input hooks separate')
`;
it('IV56 exact final closures and declaring-function call graphs — SOURCE ONLY, UNRUN', async () => {
  const record = defined(deriveIV56(defaults));
  await python(['-c', closureAndChecks, ROOT], transport({ state: defaults, record, packet: actualIV56GradientPacket(record, 0, 1, 0) }));
}, 600_000);

const unknownBoundaries = String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve()
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
c=load('_iv56_unknown_c','code/python/p14/iv56.py');d=load('_iv56_unknown_d','oracle/p14/iv56_exact.py');s=dict(c.DEFAULT_IV56)
def canonical(args,payload=''):
    argv,stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*args];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()):return c.run()
    finally:sys.argv,sys.stdin=argv,stdin
def escapes(operation,error):
    try:operation()
    except type(error) as raised:assert raised is error
    else:raise AssertionError('Unknown semantic/explicit-check error was swallowed')
errors=(RuntimeError('semantic sentinel'),ValueError('semantic sentinel'),json.JSONDecodeError('semantic JSON sentinel','',0),TypeError('programming sentinel'),AssertionError('assertion sentinel'),MemoryError('resource sentinel'),OSError('resource sentinel'),RecursionError('semantic recursion sentinel'))
previous=c.mechanics_experiment
try:
    for error in errors:
        def failed(_value):raise error
        c.mechanics_experiment=failed
        for operation in (lambda:c.derive_iv56(s),lambda:canonical([]),lambda:canonical([json.dumps(s)]),lambda:canonical(['-'],json.dumps(s))):escapes(operation,error)
finally:c.mechanics_experiment=previous
previous=c.strict_json
try:
    for error in (OverflowError('parser resource sentinel'),RecursionError('parser resource sentinel'),MemoryError('parser resource sentinel')):
        def failed_parser(_source):raise error
        c.strict_json=failed_parser
        escapes(lambda:canonical(['{}']),error)
finally:c.strict_json=previous
previous=c.source_self_check
try:
    for error in (AssertionError('explicit canonical assertion'),c.NumericalFault('INVALID_INPUT','explicit canonical known fault')):
        def failed_check():raise error
        c.source_self_check=failed_check
        escapes(lambda:canonical(['--self-check']),error)
finally:c.source_self_check=previous
# Default CLI callbacks are the REAL verifier wrappers; inject failure below them.
for name,mode,fields in (('verify_public_record','--verify',dict(state=s,record={})),('verify_gradient_packet','--gradient',dict(state=s,record={},packet=None))):
    previous=getattr(d._a,name);source=json.dumps(fields)
    try:
        for error in errors:
            def failed(*unused):raise error
            setattr(d._a,name,failed)
            for argument in (source,'-'):escapes(lambda:d.cli([mode,argument],stdin=lambda:source),error)
    finally:setattr(d._a,name,previous)
for error in (AssertionError('explicit independent assertion'),d.Fault('CHECK_SENTINEL','explicit independent known fault')):
    def failed_check():raise error
    for args in ([],['--self-check']):escapes(lambda:d.cli(args,check=failed_check),error)
print('IV56 unknown actual semantic failures and explicit checks escape with original exception identity')
`;
it('IV56 final unknown-error boundaries preserve actual exception identity — SOURCE ONLY, UNRUN', async () => { await python(['-c', unknownBoundaries, ROOT]); });

const actualMutationHooks = String.raw`
import importlib.util,sys
from pathlib import Path
assert __debug__, 'Assertions must be enabled.'
root=Path(sys.argv[1]).resolve();spec=importlib.util.spec_from_file_location('_iv56_actual_mutations',root/'oracle/p14/iv56_exact.py');d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
request=d.strict_json(sys.stdin.read());state,record,packet=(request[key] for key in ('state','record','packet'))
assert d.verify_record(state,record)['scope']=='complete-ordered-public-record'
assert d.verify_gradient(state,record,packet)['scope']=='complete-central-and-endpoint-records'
# This actual hook already invokes check_record_mutations internally: no duplicate
# whole-record hook in this same test and no authority-produced baseline input.
report=d.check_v3_mutations(state,record,packet)
assert report['status']=='first-v3-mutations-rejected'
print('IV56 supplied actual root and complete TS endpoints exercised nested record+V3 mutation hooks')
`;
// Finite per-packet measurement after the combined four-packet body exceeded 120s.
for (const [producer, index] of [['TS', 0], ['Python', 1]] as const) for (const factor of [0, 1]) {
  it(`IV56 actual-input mutation hooks ${producer}, factor ${factor} — SOURCE ONLY, UNRUN`, async () => {
    const record = (await actuals(defaults))[index];
    await python(['-c', actualMutationHooks, ROOT], transport({ state: defaults, record, packet: actualIV56GradientPacket(record, 0, factor, 0) }));
  }, producer === 'Python' && factor === 1 ? 900_000 : 600_000);
}
