// SOURCE ONLY — proposed implementation regressions; all processes/assertions UNRUN.
import { expect, it } from 'vitest';
import { ROOT, launchAsync } from '../p13/a_support';

const setup = String.raw`
import builtins, gc, importlib.util, sys
from pathlib import Path
from types import CodeType, ModuleType
sys.dont_write_bytecode = True
root = Path(sys.argv[1]).resolve()
native = builtins.compile
def need(condition, message='IV66 compilation reuse regression'):
    if not condition:
        raise AssertionError(message)
def same(call, marker):
    try:
        call()
    except BaseException as error:
        need(error is marker, 'Actual failure must escape SAME.')
    else:
        raise AssertionError('Actual failure was swallowed.')
def load(name, relative):
    spec = importlib.util.spec_from_file_location(name, root / relative)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module
d = load('_iv66_reuse_entry', 'oracle/p15/iv66_exact.py')
a = d._a
path = Path(a.__file__).resolve()
source = path.read_bytes()
pinned = tuple((f, f.__code__) for f in (a._compare, a._support, a._identity, a._declarations))
need([x for x in a._declarations.__code__.co_consts if type(x) is type([].append)] == [native])
events, action, armed = [], None, False
def audit(event, arguments):
    if armed and event == 'compile':
        events.append(arguments[1])
        if action is not None:
            action(arguments)
sys.addaudithook(audit)
def compare(count=3):
    a._compare([0.0] * count, [0.0] * count, 'record')
`;

async function probe(body: string, optimized: boolean) {
  const result = await launchAsync(['-B', ...(optimized ? ['-O'] : []), '-c', setup + body, ROOT], undefined, ROOT, 600_000);
  expect(result.error).toBeUndefined();
  expect(result.signal).toBeNull();
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toBe('');
  expect(result.stdout).toBe('');
}

it.each([false, true])("seals only a successful native bootstrap, preserves SAME foreign failures and disables Python-wrapper reuse (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
import _sre, marshal
compiled_module = native(source, str(path), 'exec', dont_inherit=True)
# Wrong genuine native targets must fail, with no result-only authentication.
for wrong in (_sre.compile, len, eval, marshal.loads):
    name = '_iv66_bad_bootstrap'
    module = ModuleType(name)
    module.__file__ = str(path)
    module.compile = wrong
    sys.modules[name] = module
    try:
        try:
            exec(compiled_module, vars(module))
        except TypeError:
            pass
        else:
            raise AssertionError('Wrong native bootstrap compiler certified.')
        need('IV66 native compile anchor' in module._declarations.__code__.co_consts)
    finally:
        del sys.modules[name]
# Independently reproduce ONLY the documented expected-code transformation.
expected = next(x for x in compiled_module.co_consts if type(x) is CodeType and x.co_name == '_declarations')
need(expected != a._declarations.__code__)
sealed = expected.replace(co_consts=tuple(native if type(x) is str and x == 'IV66 native compile anchor' else x for x in expected.co_consts))
need(sealed == a._declarations.__code__)
a._identity(d._AUTHORITY_CERT)
# Foreign bootstrap compilers are actually called with legacy arguments.
for marker in (MemoryError('bootstrap Python resource'), StopIteration('bootstrap Python stop')):
    name = '_iv66_foreign_bootstrap'
    module = ModuleType(name)
    module.__file__ = str(path)
    calls = []
    def failing(*args, **kwargs):
        calls.append((args, kwargs))
        raise marker
    module.compile = failing
    sys.modules[name] = module
    try:
        same(lambda: exec(compiled_module, vars(module)), marker)
        need(calls == [((source, str(path), 'exec'), {'dont_inherit': True})])
        need('IV66 native compile anchor' in module._declarations.__code__.co_consts)
    finally:
        del sys.modules[name]
# A valid Python wrapper is usable, but can NEVER authenticate reusable results.
name = '_iv66_wrapped_bootstrap'
spec = importlib.util.spec_from_file_location(name, path)
module = importlib.util.module_from_spec(spec)
calls = []
def wrapper(*args, **kwargs):
    calls.append((args, kwargs))
    return native(*args, **kwargs)
module.compile = wrapper
sys.modules[name] = module
try:
    exec(compiled_module, vars(module))
    need(len(calls) == 1 and calls[0] == ((source, str(path), 'exec'), {'dont_inherit': True}))
    constants = module._declarations.__code__.co_consts
    need('IV66 native compile anchor' not in constants and not any(type(x) is type([].append) for x in constants))
    disabled = expected.replace(co_consts=tuple(None if type(x) is str and x == 'IV66 native compile anchor' else x for x in expected.co_consts))
    need(module._declarations.__code__ == disabled)
    for _ in range(2):
        _, table = module._declarations(module, path, source, table=())
        need(table == ())
    need(len(calls) == 3)
    # Restoring a real compiler later cannot turn disabled initialization into a seal.
    module.compile = native
    _, table = module._declarations(module, path, source, table=())
    need(table == () and module._declarations.__code__ is not sealed and module._declarations.__code__ == disabled)
finally:
    del sys.modules[name]
# A native audit failure during the initial unmemorized certification is SAME.
name = '_iv66_bootstrap_audit'
module = ModuleType(name)
module.__file__ = str(path)
sys.modules[name] = module
marker = MemoryError('bootstrap native audit')
def fail(arguments):
    raise marker
action, armed = fail, True
try:
    same(lambda: exec(compiled_module, vars(module)), marker)
    need('IV66 native compile anchor' in module._declarations.__code__.co_consts)
finally:
    action, armed = None, False
    del sys.modules[name]
`, optimized);
}, 650_000);

it.each([false, true])("isolates roots/private returns, retains external freshness and omits hit audit replay (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
modules = a._support()
armed = True
compare(8)
need(len(events) == 5)
compare(8)
need(len(events) == 10, 'Every root must start empty.')
for call in (a._support, a._support, lambda: a._identity(a._CERTIFICATES[0]),
             lambda: a._declarations(*a._CERTIFICATES[0][:3])):
    before = len(events)
    result = call()
    need(len(events) - before == (5 if call is a._support else 1))
    if call is a._support:
        need(result is modules)
need(a._identity(a._CERTIFICATES[0]) is None)
need(type(a._declarations(*a._CERTIFICATES[0][:3])) is tuple)
before = len(events)
certificate = a._CERTIFICATES[0]
declared, table = a._declarations(*certificate[:3], table=())
need(len(events) == before + 1 and len(table) == 1)
need(table[0][0] is native and type(table[0][2]) is CodeType)
need(table[0][1] == (certificate[2], str(certificate[1]), 'exec', 0, True, -1))
need(a._declarations(*certificate[:3], table=table) == (declared, table))
need(len(events) == before + 1)
# A forged private result is not evidence: even an empty fake declaration set
# cannot enter the root's local table through a public/global/private seed.
fake = native('pass', str(certificate[1]), 'exec', dont_inherit=True)
forged = ((native, table[0][1], fake),)
need(a._declarations(*certificate[:3], table=forged)[0] == ())
a._AUTHORITY_CERT = forged
a._ENTRY_CERT = table
a._support(table=table)
before = len(events)
compare(8)
need(len(events) == before + 5, 'Private/global table data must never seed a root.')
# Successful misses above are the only events; hits must not replay a hook.
marker = MemoryError('next actual miss')
def fail(arguments):
    raise marker
action = fail
same(lambda: compare(1), marker)
armed = False
need(all(f.__code__ is code for f, code in pinned))

# Mutable kwdefault data must not turn an external call into a seeded worker.
for function, args in ((a._declarations, certificate[:3]), (a._identity, (certificate,)), (a._support, ())):
    previous = function.__kwdefaults__
    try:
        function.__kwdefaults__ = {**previous, 'table': forged}
        try:
            function(*args)
        except ImportError:
            pass
        else:
            raise AssertionError('Forged keyword default seeded a legacy call.')
    finally:
        function.__kwdefaults__ = previous
`, optimized);
}, 650_000);

it.each([false, true])("keeps native miss/audit reentry independent and all actual failures SAME (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
a._support()
entered = []
busy = False
def reenter(arguments):
    global busy
    if not busy and not entered:
        entered.append(True)
        busy = True
        try:
            compare(2)
        finally:
            busy = False
action, armed = reenter, True
compare(4)
need(entered == [True] and len(events) == 10, 'No in-flight or cross-root evidence.')
action = None
try:
    a.require(False, 'saved witness')
except a.Fault as error:
    prior = error
for marker in (prior, a.Fault('INVALID_WITNESS', 'fresh foreign'), MemoryError('compile resource'),
               RuntimeError('audit'), StopIteration('dependency stop')):
    def fail(arguments):
        raise marker
    action = fail
    before = len(events)
    same(lambda: compare(2), marker)
    need(len(events) == before + 1)
action, armed = None, False
# Dependency failures happen outside the table and retain the same object too.
g = a._MODULES['book_iv_oracle_p13_generalization_authority']
pack = g.struct.pack
try:
    for marker in (prior, MemoryError('WORD resource'), StopIteration('WORD stop')):
        def failing_pack(*args, **kwargs):
            raise marker
        g.struct.pack = failing_pack
        same(lambda: compare(2), marker)
finally:
    g.struct.pack = pack
`, optimized);
}, 650_000);

it.each([false, true])("resolves actual globals/builtins before filename and falls back with unchanged kwargs (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
a._support()
calls = []
def replacement(*args, **kwargs):
    calls.append((args, kwargs))
    need(len(args) == 3 and args[2] == 'exec' and kwargs == {'dont_inherit': True})
    return native(*args, **kwargs)
actual_builtins = a._declarations.__builtins__
need(type(actual_builtins) is dict)
previous_namespace = a.__builtins__
try:
    # Rebinding the module's __builtins__ does not change this function's actual
    # builtins; LOAD_GLOBAL must still find the original native target.
    a.__builtins__ = {**actual_builtins, 'compile': replacement}
    armed = True
    compare()
    need(len(events) == 5 and calls == [])
finally:
    a.__builtins__ = previous_namespace
for location in (vars(a), actual_builtins):
    present, previous = 'compile' in location, location.get('compile')
    try:
        location['compile'] = replacement
        calls.clear()
        compare()
        need(len(calls) == 15, 'Changed compiler must run for every declaration check.')
        marker = MemoryError('fallback native audit')
        def fail(arguments):
            raise marker
        action = fail
        before, before_calls = len(events), len(calls)
        try:
            same(lambda: compare(2), marker)
            need(len(events) == before + 1 and len(calls) == before_calls + 1,
                 'Changed Python compiler must reach the actual native compile audit.')
        finally:
            action = None
        for marker in (MemoryError('fallback'), StopIteration('fallback stop')):
            def failing(*args, **kwargs):
                raise marker
            location['compile'] = failing
            same(lambda: compare(2), marker)
    finally:
        if present:
            location['compile'] = previous
        else:
            del location['compile']
certificate = a._CERTIFICATES[0]
marker = MemoryError('changed by filename')
def after(*args, **kwargs):
    raise marker
class Filename:
    name = certificate[1].name
    def __str__(self):
        a.compile = after
        return str(certificate[1])
a.compile = replacement
calls.clear()
try:
    a._declarations(certificate[0], Filename(), certificate[2], table=())
    need(len(calls) == 1, 'Resolve the compiler before evaluating str(path).')
    same(lambda: a._declarations(*certificate[:3], table=()), marker)
finally:
    del a.compile
# Missing LOAD_GLOBAL fails before filename evaluation as in the legacy call.
seen = []
class UnreachedFilename:
    def __str__(self):
        seen.append(True)
        raise AssertionError('Filename evaluated before missing compiler.')
saved = actual_builtins.pop('compile')
try:
    try:
        a._declarations(certificate[0], UnreachedFilename(), certificate[2], table=())
    except NameError:
        need(seen == [])
    else:
        raise AssertionError('Missing compiler was bypassed.')
finally:
    actual_builtins['compile'] = saved
armed = False
`, optimized);
}, 650_000);

it.each([false, true])("keys exact immutable arguments, misses each changed field and bypasses nonexact sources (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
a._support()
certificate = a._CERTIFICATES[0]
armed = True
declared, table = a._declarations(*certificate[:3], table=())
target, key, result = table[0]
for index, value in enumerate((key[0] + b'\n', key[1] + '.other', 'eval', 1, False, 0)):
    changed = key[:index] + (value,) + key[index+1:]
    before = len(events)
    a._declarations(*certificate[:3], table=((target, changed, result),))
    need(len(events) == before + 1, 'Every argument/default participates in the key.')
# Exercise real source-kind/content and filename changes, not just forged labels.
class Filename:
    name = certificate[1].name
    def __str__(self):
        return str(certificate[1]) + '.other'
for filename, text in ((certificate[1], certificate[2] + b'\n'),
                       (certificate[1], certificate[2].decode('utf-8')),
                       (Filename(), certificate[2])):
    before = len(events)
    _, changed = a._declarations(certificate[0], filename, text, table=table)
    need(len(events) == before + 1 and len(changed) == 2)
class Bytes(bytes):
    def __eq__(self, other):
        raise AssertionError('Nonexact source key was compared.')
class Text(str):
    def __eq__(self, other):
        raise AssertionError('Nonexact source key was compared.')
for text in (Bytes(certificate[2]), Text(certificate[2].decode('utf-8'))):
    before = len(events)
    for _ in range(2):
        _, unchanged = a._declarations(certificate[0], certificate[1], text, table=table)
        need(unchanged is table)
    need(len(events) == before + 2)
armed = False
`, optimized);
}, 650_000);

it.each([false, true])("preserves lazy child iteration, actual getitem/path order and narrow StopIteration handling (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
modules = a._support()
g = modules['book_iv_oracle_p13_generalization_authority']
pack = g.struct.pack
for object_fields in (False, True):
    actual, expected = ({'first': 0.0}, {'first': 0.0}) if object_fields else ([0.0], [0.0])
    touched = []
    def append(*args, **kwargs):
        if not touched:
            touched.append(True)
            if object_fields:
                actual['later'], expected['later'] = 0.0, 1.0
            else:
                actual.append(0.0)
                expected.append(1.0)
        return pack(*args, **kwargs)
    try:
        g.struct.pack = append
        try:
            a._compare(actual, expected, 'record')
        except RuntimeError as error:
            need(object_fields and 'dictionary changed size' in str(error))
        except a.Fault as error:
            need(not object_fields and str(error) == 'record[1]: binary64 WORD differs.')
        else:
            raise AssertionError('Live children were snapshotted eagerly.')
    finally:
        g.struct.pack = pack
marker = StopIteration('actual getitem')
seen, enabled = [], False
class Key(str):
    def __hash__(self):
        if enabled:
            seen.append('getitem')
            if enabled is True:
                raise marker
        return str.__hash__(self)
key = Key('field')
actual, expected = {key: 0}, {key: 0}
enabled = True
same(lambda: a._compare(actual, expected, 'record'), marker)
need(seen == ['getitem'])
enabled = 'trace'
class Location(str):
    def __add__(self, suffix):
        if suffix == '.':
            seen.append('path')
            raise marker
        return str.__add__(self, suffix)
seen.clear()
same(lambda: a._compare(actual, expected, Location('record')), marker)
need(seen == ['getitem', 'path'])
`, optimized);
}, 650_000);

it.each([false, true])("keeps GC-exposed tables immutable and fresh defaults/source guards ahead of a later WORD mismatch (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
modules = a._support()
g = modules['book_iv_oracle_p13_generalization_authority']
pack, defaults, certificates = g.struct.pack, g.rn.__defaults__, a._CERTIFICATES[:]
seen, packs = [], 0
def mutate(*args, **kwargs):
    global packs
    packs += 1
    if packs == 2:
        # At the first WORD, the root table contains all five successful compiles.
        tables = [x for x in gc.get_objects() if type(x) is tuple and len(x) == 5
                  and all(type(e) is tuple and len(e) == 3 and e[0] is native
                          and type(e[1]) is tuple and type(e[2]) is CodeType for e in x)]
        need(tables, 'Observe actual GC-exposed evidence, not a manufactured cache.')
        table = tables[0]
        try:
            table[0][2] = native('pass', '<forgery>', 'exec')
        except TypeError:
            pass
        else:
            raise AssertionError('Writable compilation evidence.')
        try:
            a._declarations.__code__.co_consts[0] = None
        except TypeError:
            pass
        else:
            raise AssertionError('Writable owned-code compiler seal.')
        seen.append(table)
        g.rn.__defaults__ = (0,)  # Equal to False by value, different source type.
        for index, certificate in enumerate(a._CERTIFICATES):
            if certificate[0] is g:
                entries = tuple(e[:3] + ((0,),) + e[4:] if e[0] == 'rn' else e for e in certificate[3])
                a._CERTIFICATES[index] = certificate[:3] + (entries,) + certificate[4:]
    return pack(*args, **kwargs)
try:
    g.struct.pack = mutate
    try:
        a._compare([0.0, 0.0], [0.0, 1.0], 'record')
    except ImportError as error:
        need(str(error) == 'IV66 function/code/defaults/globals differ: rn' and len(seen) == 1)
    else:
        raise AssertionError('Forged certificate or delayed validation hid live RN mutation.')
finally:
    g.struct.pack, g.rn.__defaults__ = pack, defaults
    a._CERTIFICATES[:] = certificates
# No source-read cache: fail the second WORD's first read before its mismatch.
read_bytes = Path.read_bytes
reads = []
marker = MemoryError('live source read')
def read(self):
    if self in {c[1] for c in certificates}:
        reads.append(self)
        if len(reads) == 6:
            raise marker
    return read_bytes(self)
try:
    Path.read_bytes = read
    same(lambda: a._compare([0.0, 0.0], [0.0, 1.0], 'record'), marker)
    need(len(reads) == 6)
finally:
    Path.read_bytes = read_bytes
# The finite guard still precedes the support checkpoint.
armed = True
before = len(events)
try:
    a._compare(float('inf'), 0.0, 'record')
except a.Fault as error:
    need(str(error) == 'record: finite WORD required.' and len(events) == before)
else:
    raise AssertionError('Finite guard was omitted.')
armed = False
`, optimized);
}, 650_000);

it.each([false, true])("checks warm source/origin/code/kwdefaults before a later WORD mismatch (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
modules = a._support()
g = modules['book_iv_oracle_p13_generalization_authority']
certificate = next(c for c in a._CERTIFICATES if c[0] is g)
pack, read_bytes = g.struct.pack, Path.read_bytes
function = g.public_tensor
origin, code, keywords = g.__spec__.origin, function.__code__, function.__kwdefaults__
need(code != g.binary64.__code__)
need(keywords == {'integer': False} and type(keywords['integer']) is bool)
for change in ('origin', 'source', 'code', 'kwdefaults'):
    events.clear()
    packs, mutations, reads = 0, [], []
    def read(self):
        observed = read_bytes(self)
        if self == certificate[1]:
            reads.append(self)
            return observed + b'\n'
        return observed
    def mutate(*args, **kwargs):
        global packs
        result = pack(*args, **kwargs)
        packs += 1
        if packs == 2:
            # Both encodings of the first WORD exist; only this root issued T.
            need(events == [str(c[1]) for c in a._CERTIFICATES] and len(events) == 5,
                 'Populate the genuine root table before changing a dependency.')
            mutations.append(change)
            if change == 'origin':
                g.__spec__.origin = origin + '.changed'
            elif change == 'source':
                Path.read_bytes = read
            elif change == 'code':
                function.__code__ = g.binary64.__code__
            else:
                function.__kwdefaults__ = {'integer': True}
        return result
    armed = True
    try:
        g.struct.pack = mutate
        try:
            a._compare([0.0, 0.0], [0.0, 1.0], 'record')
        except ImportError as error:
            expected = ('IV66 module/cache/spec/file/source identity changed.'
                        if change in ('origin', 'source') else
                        'IV66 function/code/defaults/globals differ: public_tensor')
            need(str(error) == expected and mutations == [change] and packs == 2,
                 'The original live guard must win before the later WORD mismatch.')
            need(len(events) == 5, 'Warm validation must use the already populated T.')
            need(reads == ([certificate[1]] if change == 'source' else []))
        else:
            raise AssertionError('Warm dependency mutation escaped its original guard.')
    finally:
        armed = False
        g.struct.pack, Path.read_bytes = pack, read_bytes
        g.__spec__.origin, function.__code__, function.__kwdefaults__ = origin, code, keywords
`, optimized);
}, 650_000);

it.each([false, true])("checks new typed kwdefaults and worker provenance at genuine public entry (optimized=%s) — UNRUN", async optimized => {
  await probe(String.raw`
import json
c = load('_iv66_reuse_canonical', 'code/python/p15/iv66.py')
state = {'helper': 'DEFAULT_IV66'}
record = d.strict_json(json.dumps(dict(c.DEFAULT_IV66), allow_nan=False))
need(d.verify_record(state, record)['status'] == 'verified-helper')
for function in (a._declarations, a._identity, a._support):
    expected = {'table': None, 'observe': False}
    if function in (a._identity, a._support): expected['layouts'] = None
    need(function.__kwdefaults__ == expected)
    need(function.__code__.co_argcount == {'_declarations': 3, '_identity': 1, '_support': 0}[function.__name__])
    previous = function.__kwdefaults__
    try:
        function.__kwdefaults__ = {**previous, 'table': ()}
        try:
            d.verify_record(state, record)
        except ImportError as error:
            need(str(error).endswith(': ' + function.__name__))
        else:
            raise AssertionError('New private kwdefaults escaped the owned inventory.')
    finally:
        function.__kwdefaults__ = previous
# A foreign layout default must fail the same owned inventory check.
for function in (a._identity, a._support):
    previous = function.__kwdefaults__
    for bad in ((), False, 0):
        try:
            function.__kwdefaults__ = {**previous, 'layouts': bad}
            try:
                d.verify_record(state, record)
            except ImportError as error:
                need(str(error).endswith(': ' + function.__name__))
            else:
                raise AssertionError('Layout default escaped the owned inventory.')
        finally:
            function.__kwdefaults__ = previous
function = a._observed_declarations
need(function.__kwdefaults__ == {'layouts': None} and function.__code__.co_argcount == 2)
previous = function.__kwdefaults__
try:
    function.__kwdefaults__ = {'layouts': ()}
    try:
        d.verify_record(state, record)
    except ImportError as error:
        need(str(error).endswith(': _observed_declarations'))
    else:
        raise AssertionError('Layout helper default escaped the owned inventory.')
finally:
    function.__kwdefaults__ = previous
# The new observation default is a typed source binding on every private issuer.
for function in (a._declarations, a._identity, a._membership, a._support, d._load_authority, d._entry_identity):
    previous = function.__kwdefaults__
    need(previous['observe'] is False and type(previous['observe']) is bool)
    for bad in (True, 0, 1, (), None):
        try:
            function.__kwdefaults__ = {**previous, 'observe': bad}
            try:
                d.verify_record(state, record)
            except ImportError as error:
                need(str(error).endswith(': ' + function.__name__))
            else:
                raise AssertionError('Typed observation default escaped genuine public entry.')
        finally:
            function.__kwdefaults__ = previous
original = a._compare
def foreign(actual, expected, path):
    return None
try:
    a._compare = foreign
    try:
        d.verify_record(state, record)
    except ImportError:
        pass
    else:
        raise AssertionError('Entry accepted a foreign comparison worker.')
finally:
    a._compare = original
need(d.verify_record(state, record)['status'] == 'verified-helper')
need(all(f.__code__ is code for f, code in pinned))
`, optimized);
}, 650_000);
