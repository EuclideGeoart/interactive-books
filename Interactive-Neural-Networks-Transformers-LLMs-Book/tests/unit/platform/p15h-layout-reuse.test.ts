// SOURCE ONLY — independent candidate; all processes/assertions UNRUN.
import { expect, it } from 'vitest';
import { ROOT, launchAsync } from '../p13/a_support';

const setup = String.raw`
import importlib.util, sys
from pathlib import Path
sys.dont_write_bytecode = True
root = Path(sys.argv[1]).resolve()
def need(value, message='IV66 layout reuse regression'):
    if not value: raise AssertionError(message)
def load(name, relative):
    spec = importlib.util.spec_from_file_location(name, root / relative)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module
d = load('_iv66_layout_entry', 'oracle/p15/iv66_exact.py')
a = d._a
a._support()
def compare(count):
    a._compare([0.0] * count, [0.0] * count, 'record')
def measure(count):
    calls = []
    def profile(frame, event, arg):
        if event == 'call' and frame.f_code is a._call_sites.__code__:
            parent = frame.f_back
            while parent is not None and parent.f_code is not a._observed_declarations.__code__:
                parent = parent.f_back
            if parent is not None: calls.append(frame.f_locals['code'])
    sys.setprofile(profile)
    try: compare(count)
    finally: sys.setprofile(None)
    return calls
`;
async function probe(body: string, optimized: boolean) {
  const result = await launchAsync(['-B', ...(optimized ? ['-O'] : []), '-c', setup + body, ROOT], undefined, ROOT, 600_000);
  expect(result.error).toBeUndefined();
  expect(result.signal).toBeNull();
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toBe('');
  expect(result.stdout).toBe('');
}

it.each([false, true])('builds readonly layouts on misses, reuses them within a root, and starts fresh roots (optimized=%s) — UNRUN', async optimized => {
  await probe(String.raw`
first = measure(1)
warm = measure(3)
second = measure(1)
need(first, 'A genuine miss must build readonly call sites.')
need(len(warm) == len(first), 'Later WORD guards must reuse the first guard layouts.')
need(len(second) == len(first), 'A new root must rebuild its layouts.')
`, optimized);
}, 650_000);

it.each([false, true])('propagates an unknown layout-construction failure as the identical object (optimized=%s) — UNRUN', async optimized => {
  await probe(String.raw`
marker = MemoryError('actual layout construction')
seen = []
def fail(frame, event, arg):
    if event == 'call' and frame.f_code is a._call_sites.__code__:
        parent = frame.f_back
        while parent is not None and parent.f_code is not a._observed_declarations.__code__:
            parent = parent.f_back
        if parent is not None:
            seen.append(True)
            raise marker
sys.setprofile(fail)
try:
    try: compare(1)
    except BaseException as error: need(error is marker, 'Layout failure must escape SAME.')
    else: raise AssertionError('Layout failure was swallowed.')
finally: sys.setprofile(None)
need(seen, 'The actual layout builder must be reached.')
`, optimized);
}, 650_000);

it.each([false, true])('keeps distinct equal actual and expected nested code identities in observations (optimized=%s) — UNRUN', async optimized => {
  await probe(String.raw`
from types import CodeType
def outer(value):
    return (lambda: value)()
original = outer.__code__
children = tuple(item.replace() if type(item) is CodeType else item for item in original.co_consts)
other = original.replace(co_consts=children)
need(other == original and other is not original)
actual_child = next(x for x in original.co_consts if type(x) is CodeType)
expected_child = next(x for x in other.co_consts if type(x) is CodeType)
need(actual_child == expected_child and actual_child is not expected_child)
checked = (('outer', original, other, globals()),)
# The private result is structural information only, never an issued observation.
observed = a._observed_declarations((), checked)
definitions, classes, dispatch, bindings = observed
need(definitions[0][1][0] is original and definitions[0][1][1] is actual_child)
need(dispatch[0][0] is original and dispatch[1][0] is actual_child)
need(all(code is not expected_child for _, codes, _ in definitions for code in codes))
need(any(child is expected_child for _, _, _, nested in dispatch[0][2] for child in nested),
     'Call-site metadata must retain the expected child.')
need(all(child is not actual_child for _, _, _, nested in dispatch[0][2] for child in nested))
from types import SimpleNamespace
parent = SimpleNamespace(f_code=original, f_globals=globals())
actual_frame = SimpleNamespace(f_code=actual_child, f_globals=globals())
expected_frame = SimpleNamespace(f_code=expected_child, f_globals=globals())
offset = next(offset for offset, _, head, nested in dispatch[0][2]
              if not head and any(child is expected_child for child in nested))
owned = ((), (), (), (globals(), ()))
cached, layouts = a._observed_declarations((), checked, layouts=())
hit, _ = a._observed_declarations((), checked, layouts=layouts)
for observation in (observed, cached, hit):
    source = (None, None, None, observation)
    need(a._dispatch_edge(parent, offset, actual_frame, (source,), owned) is False,
         'Expected-child metadata must not admit the distinct actual child.')
    need(a._dispatch_edge(parent, offset, expected_frame, (source,), owned) is True,
         'The original expected-child edge must still be admitted.')
need(a._issued_observation(observed) is False)
# Binding snapshots are fresh even when code layouts can be reused.
def first(): pass
def second(): pass
namespace = {'target': first}
checked = (('outer', original, other, namespace),)
before = a._observed_declarations((), checked)
namespace['target'] = second
after = a._observed_declarations((), checked)
first_pairs = next(pairs for name, _, pairs in before[3][1] if name == 'target')
second_pairs = next(pairs for name, _, pairs in after[3][1] if name == 'target')
need(first_pairs[0][0] is first.__code__ and second_pairs[0][0] is second.__code__)
# Equal but nonidentical expected codes must occupy separate table entries.
checked = (('first', original, original, namespace), ('second', other, other, namespace))
built = []
def profile(frame, event, arg):
    if event == 'call' and frame.f_code is a._call_sites.__code__:
        built.append(frame.f_locals['code'])
sys.setprofile(profile)
try:
    result, layouts = a._observed_declarations((), checked, layouts=())
    first_builds = tuple(built)
    again, reused = a._observed_declarations((), checked, layouts=layouts)
finally: sys.setprofile(None)
need(any(code is original for code in first_builds) and any(code is other for code in first_builds),
     'Equal distinct code identities must each miss.')
need(len(built) == len(first_builds), 'Both exact identities must hit on the next use.')
need(any(code is original for code, _ in layouts) and any(code is other for code, _ in layouts))
need(reused is layouts and again[0][0][1][0] is original and again[0][1][1][0] is other)
namespace['target'] = first
warm_before, layouts = a._observed_declarations((), checked, layouts=layouts)
namespace['target'] = second
warm_after, layouts = a._observed_declarations((), checked, layouts=layouts)
for observed, function in ((warm_before, first), (warm_after, second)):
    pairs = next(pairs for name, _, pairs in observed[3][1] if name == 'target')
    need(pairs[0][0] is function.__code__, 'A hit must capture the current binding.')
`, optimized);
}, 650_000);

it.each([false, true])('keeps callback reentry in an independent root (optimized=%s) — UNRUN', async optimized => {
  await probe(String.raw`
modules = a._support()
g = modules['book_iv_oracle_p13_generalization_authority']
pack = g.struct.pack
entered, calls = [], []
def profile(frame, event, arg):
    if event == 'call' and frame.f_code is a._call_sites.__code__:
        current = frame.f_back
        while current is not None and current.f_code is not a._compare.__code__:
            current = current.f_back
        if current is not None: calls.append(current)
def reenter(*args, **kwargs):
    if not entered:
        entered.append(True)
        compare(1)
    return pack(*args, **kwargs)
try:
    g.struct.pack = reenter
    sys.setprofile(profile)
    compare(2)
finally:
    sys.setprofile(None)
    g.struct.pack = pack
roots = []
for frame in calls:
    if not any(frame is previous for previous in roots): roots.append(frame)
need(entered == [True] and len(roots) == 2, 'Reentry must construct layouts in both actual roots.')
need(all(any(frame is root_frame for frame in calls) for root_frame in roots))
`, optimized);
}, 650_000);

it.each([false, true])('rejects GC-visible and copied private layouts as root or observation authority (optimized=%s) — UNRUN', async optimized => {
  await probe(String.raw`
import gc
from types import CodeType
modules = a._support()
g = modules['book_iv_oracle_p13_generalization_authority']
pack = g.struct.pack
captured, words = [], 0
def inspect(*args, **kwargs):
    global words
    words += 1
    if words == 2:
        frame = sys._getframe().f_back
        while frame is not None and frame.f_code is not a._compare.__code__: frame = frame.f_back
        need(frame is not None and 'layouts' in frame.f_locals, 'Capture a genuine live root layout.')
        layout = frame.f_locals['layouts']
        need(type(layout) is tuple and layout, 'Actual root table must be populated before WORD.')
        need(any(item is layout for item in gc.get_objects()), 'Actual live table must be GC-visible.')
        def immutable(value):
            return type(value) in (CodeType, int, bool, str, type(None)) or (
                type(value) is tuple and all(immutable(item) for item in value))
        need(immutable(layout), 'Root layout must contain only immutable structural evidence.')
        try: layout[0] = None
        except TypeError: pass
        else: raise AssertionError('Root layout is writable.')
        captured.append(layout)
        # A data callback can invoke private workers but cannot seed its caller.
        fake = tuple(reversed(layout))
        try: a._support(layouts=fake, observe=True)
        except (ImportError, TypeError, ValueError): pass
    return pack(*args, **kwargs)
try:
    g.struct.pack = inspect
    compare(2)
finally: g.struct.pack = pack
need(len(captured) == 1)
layout = captured[0]
copied = tuple(list(layout))
need(copied == layout and copied is not layout)
# Private values have no issued observation: only an authentic issuer frame qualifies.
for fake in (layout, copied, tuple(reversed(layout)), (object(),)):
    need(a._issued_observation(fake) is False)
    try: a._support(layouts=fake, observe=True)
    except (ImportError, TypeError, ValueError): pass
    need(measure(1), 'A foreign private call must not seed the next root.')
`, optimized);
}, 650_000);

it.each([false, true])('retains live defaults before a later WORD mismatch after warm layout hits (optimized=%s) — UNRUN', async optimized => {
  await probe(String.raw`
modules = a._support()
g = modules['book_iv_oracle_p13_generalization_authority']
pack, defaults, certificates = g.struct.pack, g.rn.__defaults__, a._CERTIFICATES[:]
words, changed = 0, []
def mutate(*args, **kwargs):
    global words
    result = pack(*args, **kwargs)
    words += 1
    if words == 4:
        g.rn.__defaults__ = (0,)
        for index, certificate in enumerate(a._CERTIFICATES):
            if certificate[0] is g:
                entries = tuple(entry[:3] + ((0,),) + entry[4:] if entry[0] == 'rn' else entry
                                for entry in certificate[3])
                a._CERTIFICATES[index] = certificate[:3] + (entries,) + certificate[4:]
        changed.append(True)
    return result
try:
    g.struct.pack = mutate
    try: a._compare([0.0, 0.0, 0.0], [0.0, 0.0, 1.0], 'record')
    except ImportError as error:
        need(str(error) == 'IV66 function/code/defaults/globals differ: rn' and changed == [True] and words == 4,
             'The live typed default guard must precede the third WORD mismatch.')
    else: raise AssertionError('Warm layout skipped a live default guard.')
finally:
    g.struct.pack, g.rn.__defaults__ = pack, defaults
    a._CERTIFICATES[:] = certificates
`, optimized);
}, 650_000);

it.each([false, true])('does not use a data callback private result as root authority and preserves its unknown failure (optimized=%s) — UNRUN', async optimized => {
  await probe(String.raw`
g = a._support()['book_iv_oracle_p13_generalization_authority']
pack = g.struct.pack
marker = RuntimeError('foreign callback failure')
count, returns, snapshots = 0, [], []
def callback(*args, **kwargs):
    global count
    count += 1
    frame = sys._getframe().f_back
    while frame is not None and frame.f_code is not a._compare.__code__: frame = frame.f_back
    need(frame is not None)
    if count in (2, 4, 6):
        layout, observations = frame.f_locals['layouts'], frame.f_locals['_origins']
        need(layout and observations and all(a._issued_observation(item) for item in observations))
        need(all(a._observation_path(item, frame, None) for item in observations))
        snapshots.append((layout, observations))
    if count == 2:
        layout, observations = snapshots[-1]
        copied = tuple(list(layout))
        need(copied is not layout and copied == layout)
        forged = ((a._compare.__code__, ()),) + copied
        fake_observation = tuple(list(observations[0]))
        need(fake_observation is not observations[0] and not a._issued_observation(fake_observation))
        returns.append(a._support(layouts=forged, observe=True))
        returns.append(a._identity(a._CERTIFICATES[0], layouts=copied, observe=True))
        returns.append(a._observed_declarations((), (('callback', callback.__code__, callback.__code__, globals()),), layouts=forged))
        need(frame.f_locals['layouts'] is layout and frame.f_locals['_origins'] is observations,
             'Private returns must not replace the ongoing root state.')
    if count == 6:
        need(all(layout is snapshots[0][0] for layout, _ in snapshots), 'Warm hits retain genuine root table.')
        need(all(observations is not snapshots[0][1] for _, observations in snapshots[1:]),
             'Each guard issues fresh observations.')
        need(all(later[0][0] is not earlier[0][0] for (_, earlier), (_, later) in zip(snapshots, snapshots[1:])),
             'Each guard has a fresh issuer.')
        foreign = returns[0][0][1]
        need(all(all(item is not foreign_item for foreign_item in foreign)
                 for _, observations in snapshots for item in observations))
        raise marker
    return pack(*args, **kwargs)
try:
    g.struct.pack = callback
    try: compare(3)
    except BaseException as error:
        need(error is marker and a._invocation_rejection(error) is False,
             'A private callback return cannot convert a foreign failure into rejection authority.')
    else: raise AssertionError('Foreign callback failure was swallowed.')
finally: g.struct.pack = pack
need(len(returns) == 3 and len(snapshots) == 3)
need(measure(1), 'A callback return must not seed a subsequent root.')
`, optimized);
}, 650_000);


it.each([false, true])('retains compared code and genuine fresh issuers at the original boundary after a layout hit (optimized=%s) — UNRUN', async optimized => {
  await probe(String.raw`
import builtins
from types import CodeType
g = a._support()['book_iv_oracle_p13_generalization_authority']
c = load('_iv66_layout_audit_canonical', 'code/python/p15/iv66.py')
state, record = dict(helper='DEFAULT_IV66'), dict(c.DEFAULT_IV66)
need(d.verify_record(state, record)['status'] == 'verified-helper')
target, pack = g.require, g.struct.pack
genuine, certificates = target.__code__, a._CERTIFICATES[:]
source = Path(g.__file__).read_bytes()
altered = source.replace(b'if not condition:', b"if not condition or reason == 'layout audit donor':", 1)
need(altered != source)
donor_module = builtins.compile(altered, g.__file__, 'exec', dont_inherit=True)
donor = next(code for code in donor_module.co_consts if type(code) is CodeType and code.co_name == 'require')
comparison_line = next(index for index, line in enumerate(Path(a.__file__).read_text().splitlines(), 1)
                       if 'function.__globals__ is not vars(module)' in line and 'expected' in line)
marker = RuntimeError('warm audited callback')
armed, count = False, 0
compared, reread, observations, initial, roots, tables = [], [], [], [], [], []
def audit(event, args):
    if not armed or event != 'object.__getattr__' or args[0] is not target or args[1] != '__code__': return
    frame = sys._getframe().f_back
    if frame.f_code is a._declarations.__code__ and frame.f_lineno == comparison_line:
        target.__code__ = genuine
        compared.append(True)
    else:
        target.__code__ = donor
        if frame.f_code is a._declarations.__code__: reread.append(True)
sys.addaudithook(audit)
def trace(frame, event, arg):
    if (event == 'return' and frame.f_code is a._identity.__code__
            and frame.f_locals.get('module') is g and frame.f_locals.get('observe') is True
            and frame.f_locals.get('layouts') is not None):
        (legacy, layout) = arg
        observation = legacy[1]
        owner = frame.f_back
        while owner is not None and owner.f_code is not a._compare.__code__: owner = owner.f_back
        need(owner is not None and a._issued_observation(observation))
        need(a._observation_path(observation, owner, None), 'Observation must lead to original compare owner.')
        if not armed:
            initial.append(observation)
            return trace
        definitions, _, dispatch, _ = observation[3]
        admitted = [codes[0] for identifier, codes, _ in definitions if identifier == 'require']
        dispatched = [code for code, _, _ in dispatch if code is genuine or code is donor]
        need(admitted == [genuine] and dispatched and all(code is genuine for code in dispatched),
             'Both definition and dispatch must retain the actual compared code.')
        observations.append(observation); roots.append(owner); tables.append(layout)
    return trace
def callback(*args, **kwargs):
    global count, armed
    count += 1
    if count == 2:
        root_frame = sys._getframe().f_back
        while root_frame is not None and root_frame.f_code is not a._compare.__code__: root_frame = root_frame.f_back
        need(root_frame is not None and root_frame.f_locals['layouts'], 'Populate the actual root layout before mutation.')
        tables.append(root_frame.f_locals['layouts']); roots.append(root_frame)
        for index, certificate in enumerate(a._CERTIFICATES):
            if certificate[0] is g:
                declarations = tuple(item[:2] + (donor,) + item[3:] if item[0] == 'require' else item
                                     for item in certificate[3])
                a._CERTIFICATES[index] = certificate[:3] + (declarations,) + certificate[4:]
        armed = True
    if count == 4:
        raise marker
    return pack(*args, **kwargs)
try:
    g.struct.pack = callback
    sys.settrace(trace)
    try: compare(3)
    except BaseException as error:
        need(error is marker and a._invocation_rejection(error) is False, 'Foreign callback failure must escape SAME.')
    else: raise AssertionError('Audited callback failure was swallowed.')
    need(compared and reread and initial and observations and len(tables) >= 2)
    need(all(frame is roots[0] for frame in roots), 'All observations must use the original root boundary.')
    need(all(layout is tables[0] for layout in tables), 'The audited guard must hit the populated table.')
    need(len({id(observation[0]) for observation in observations}) == len(observations), 'Each observation needs a fresh issuer.')
    need(observations[0][0] is not initial[0][0], 'Warm guard must issue a new observation frame.')
finally:
    armed = False
    sys.settrace(None)
    g.struct.pack = pack
    target.__code__ = genuine
    a._CERTIFICATES[:] = certificates
compare(1)
need(d.verify_record(state, record)['status'] == 'verified-helper', 'Restore the actual canonical producer baseline.')
`, optimized);
}, 650_000);
