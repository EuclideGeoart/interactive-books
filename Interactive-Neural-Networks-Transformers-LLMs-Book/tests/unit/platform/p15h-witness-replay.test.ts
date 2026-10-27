// Unknown exceptions must escape; a prior witness origin cannot authorize a later invocation.
import { expect, it } from 'vitest';
import { ROOT, launchAsync } from '../p13/a_support';

// Deliberately small actual canonical helper packet; full H suites own full records.
const replay = String.raw`
import importlib.util, json, sys
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
sys.dont_write_bytecode = True
root = Path(sys.argv[1]).resolve()
def need(condition, message):
    if not condition:
        raise AssertionError(message)
def load(name, relative):
    spec = importlib.util.spec_from_file_location(name, root / relative)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module
c = load('_iv66_reuse_canonical', 'code/python/p15/iv66.py')
d = load('_iv66_reuse_independent', 'oracle/p15/iv66_exact.py')
a = d._a
request = dict(state=dict(helper='DEFAULT_IV66'), record=dict(c.DEFAULT_IV66))
wire = json.dumps(request, allow_nan=False)
need(d.verify_record(request['state'], request['record'])['status'] == 'verified-helper',
     'Admit the actual canonical helper before installing the fault hook.')
marker = None
try:
    a.require(False, 'prior')
except a.Fault as error:
    marker = error
need(type(marker) is a.Fault and marker.code == 'INVALID_WITNESS', 'Capture a genuine prior Fault.')
need(a.witness_rejection(marker), 'The saved object must have the genuine original require origin.')
armed = False
counts = [0, 0]
def audit(event, arguments):
    if not armed or event != 'compile':
        return
    frame = sys._getframe()
    while frame is not None and frame.f_code is not d.verify_record.__code__:
        frame = frame.f_back
    if frame is None:
        counts[0] += 1
        return
    counts[1] += 1
    raise marker
sys.addaudithook(audit)
output = StringIO()
armed = True
try:
    with redirect_stdout(output):
        d.cli(['--verify', wire])
except BaseException as error:
    need(error is marker, 'An actual compiler/audit failure must escape the CLI as the SAME object.')
else:
    raise AssertionError('CLI swallowed a replay during phase=verify instead of raising the SAME Fault.')
finally:
    armed = False
need(counts[0] > 0, 'Exercise the first entry guard outside the CLI catch without injecting there.')
need(counts[1] == 1, 'Inject on the actual fresh compile beneath verify_record, inside the CLI catch.')
need(output.getvalue() == '', 'An unknown invocation must not publish a rejection or success report.')
`;

it.each([false, true])('escapes a SAME audit-replayed old Fault from actual CLI phase=verify (optimized=%s) — UNRUN', async optimized => {
  const result = await launchAsync(['-B', ...(optimized ? ['-O'] : []), '-c', replay, ROOT], undefined, ROOT, 600_000);
  expect(result.error).toBeUndefined();
  expect(result.signal).toBeNull();
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toBe('');
  expect(result.stdout).toBe('');
}, 650_000);

// Unknown exception attribute hooks must never replace the original failure.
const hostileExceptionAccess = String.raw`
import importlib.util, sys
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
sys.dont_write_bytecode = True
root = Path(sys.argv[1]).resolve()
def need(condition, message):
    if not condition:
        raise AssertionError(message)
def load(name, relative):
    spec = importlib.util.spec_from_file_location(name, root / relative)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module
c = load('_iv66_hostile_canonical', 'code/python/p15/iv66.py')
d = load('_iv66_hostile_independent', 'oracle/p15/iv66_exact.py')
a = d._a
state, record = dict(helper='DEFAULT_IV66'), dict(c.DEFAULT_IV66)
need(d.verify_record(state, record)['status'] == 'verified-helper', 'Admit the actual canonical baseline first.')
generic = a._support()['book_iv_oracle_p13_generalization_authority']
saved_pack = generic.struct.pack
secondary = RuntimeError('secondary attribute trap')
accesses = []
class Unknown(Exception):
    def __getattribute__(self, name):
        if name in ('__traceback__', 'code'):
            accesses.append(name)
            raise secondary
        return BaseException.__getattribute__(self, name)
    def __str__(self):
        accesses.append('str')
        raise secondary
class FaultSubtype(a.Fault):
    __getattribute__ = Unknown.__getattribute__
    __str__ = Unknown.__str__
class ResourceSubtype(MemoryError):
    __getattribute__ = Unknown.__getattribute__
    __str__ = Unknown.__str__
for marker in (Unknown('unknown'), FaultSubtype('INVALID_WITNESS', 'subtype'), ResourceSubtype('resource')):
    touched, entered = [], []
    output = StringIO()
    def fail_pack(*args, **kwargs):
        generic.struct.pack = saved_pack
        entered.append(True)
        raise marker
    def mutate(changed):
        touched.append(True)
        generic.struct.pack = fail_pack
    try:
        with redirect_stdout(output):
            a.check_public_mutation(state, record, mutate)
    except BaseException as error:
        if __debug__:
            need(error is marker, 'The actual mutation-hook verification must escape the SAME original, never the secondary trap.')
            need(touched == [True] and entered == [True], 'Inject only after the hook has admitted its actual baseline.')
        else:
            need(type(error) is RuntimeError and str(error) == 'IV66 explicit checks require assertions; remove -O.',
                 'The actual explicit mutation hook must eagerly refuse -O.')
            need(touched == [] and entered == [], 'Optimized refusal precedes baseline work and callbacks.')
    else:
        raise AssertionError('The mutation hook swallowed an unknown failure.')
    finally:
        generic.struct.pack = saved_pack
    if not __debug__:
        generic.struct.pack = fail_pack
        try:
            with redirect_stdout(output):
                d.verify_record(state, record)
        except BaseException as error:
            need(error is marker, 'Ordinary optimized verification must retain the SAME original.')
            need(a._invocation_rejection(error) is False, 'Optimized classification must reject without foreign attribute access.')
        else:
            raise AssertionError('Ordinary optimized verification swallowed an unknown failure.')
        finally:
            generic.struct.pack = saved_pack
        need(entered == [True], 'Exercise the real optimized WORD dependency despite explicit hook refusal.')
    need(accesses == [], 'Unknown/subtype/resource traceback, code and formatting hooks must remain untouched.')
    need(output.getvalue() == '', 'No unknown failure may publish a report.')
`;

it.each([false, true])('keeps SAME unknown/subtype/resource exceptions with hostile attribute access (optimized=%s) — UNRUN', async optimized => {
  const result = await launchAsync(['-B', ...(optimized ? ['-O'] : []), '-c', hostileExceptionAccess, ROOT], undefined, ROOT, 600_000);
  expect(result.error).toBeUndefined();
  expect(result.signal).toBeNull();
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toBe('');
  expect(result.stdout).toBe('');
}, 650_000);
