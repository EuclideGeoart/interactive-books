// SOURCE ONLY, UNRUN. Intended path: tests/unit/platform/p12-decimal-grid.test.ts.
import { expect, it } from 'vitest';
import { ROOT, launchAsync } from '../p13/a_support';
const source = String.raw`
import importlib.util, math, sys
from decimal import Decimal as D, localcontext
from fractions import Fraction as Q
from pathlib import Path

def check(ok, message):
    if not ok: raise AssertionError(message)
spec = importlib.util.spec_from_file_location('_p12_grid_regression', Path(sys.argv[1]) / 'oracle/p12/cache_authority.py')
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
check(__debug__ == (sys.argv[2] == 'normal'), 'wrong optimization mode')
tiny = float.fromhex('0x0.0000000000001p-1022')
minimum = float.fromhex('0x1p-1022')
points = [-math.nextafter(minimum, math.inf), -minimum, -math.nextafter(minimum, 0),
          *[k*tiny for k in range(-5, 6)], -0.0, 0.0,
          math.nextafter(minimum, 0), minimum, math.nextafter(minimum, math.inf)]
original = h.elementary_bounds

def outcome(point, operand, name, memo=None):
    try:
        result = h.library(point, operand, name, {} if memo is None else memo, 'grid')
        return ('accept', math.copysign(1, result))
    except h.Fault as error:
        return ('fault', error.code, str(error))

def old(point, lo, hi):
    lo, hi = Q(lo), Q(hi)
    allowance = 4*max(h.ulp(h._rn.rn(lo)), h.ulp(h._rn.rn(hi)))
    return lo-allowance <= h.fraction(point) <= hi+allowance

# Synthetic finite endpoints cover eligibility edges and fallback without
# changing the public elementary_bounds implementation.
cases = [(D('-1e-1076'), D('1e-1076')), (D('-0'), D('0')),
         (D('-1e-1075'), D('0')), (D('-1e-1076'), D('1e-1075')),
         (D('1e-1076'), D('2e-1076')), (D('-2e-1076'), D('-1e-1076')),
         (D('-1e-323'), D('1e-323'))]
for lo, hi in cases:
    h.elementary_bounds = lambda operand, name, lo=lo, hi=hi: (lo, hi)
    for point in points:
        check((outcome(point, 0.0, 'sin')[0] == 'accept') == old(point, lo, hi),
              'admission differs from exact old interval')
h.elementary_bounds = original

# Actual enclosures, inherited Emin and zero signs; exp includes underflow.
for emin in (-999999, -1200, -999):
    with localcontext() as ctx:
        ctx.Emin = emin
        for operand, name in [(0.0, 'sqrt'), (-0.0, 'sqrt'), (1.0, 'ln'),
                              (0.0, 'sin'), (-0.0, 'sin'), (-10000.0, 'exp')]:
            lo, hi = original(operand, name)
            eligible = lo <= 0 <= hi and all(x.is_zero() or x.adjusted() < -1075 for x in (lo, hi))
            for point in points:
                check((outcome(point, operand, name)[0] == 'accept') == (abs(point) <= 4*tiny if eligible else old(point, lo, hi)),
                      'actual enclosure decision differs')

# Profile the actual Decimal C method, not a proxy, on eligible endpoints.
# The giant exponent exposes an unwanted conversion while remaining bounded
# because the new path must never call as_integer_ratio on either endpoint.
lo, hi = D('-1e-999999'), D('1e-999999')
h.elementary_bounds = lambda operand, name: (lo, hi)
seen = []
probe = D('1e-10')
probe_seen = []
def observe(frame, event, arg):
    if event == 'c_call' and getattr(arg, '__name__', None) == 'as_integer_ratio':
        owner = getattr(arg, '__self__', None)
        if owner is lo or owner is hi: seen.append(owner)
        if owner is probe: probe_seen.append(owner)
try:
    sys.setprofile(observe)
    Q(probe)
    check(outcome(0.0, 0.0, 'sin')[0] == 'accept', 'zero rejected')
finally:
    sys.setprofile(None)
    h.elementary_bounds = original
check(not seen, 'eligible giant Decimal was converted')
check(bool(probe_seen), 'Decimal conversion profile control was not observed')

# Memo must still reject unequal repeated leaves and retain its original value.
memo = {}
check(outcome(0.0, 0.0, 'sin', memo)[0] == 'accept', 'initial memo rejected')
check(outcome(tiny, 0.0, 'sin', memo) == ('fault', 'INVALID_WITNESS',
      'grid: deterministic elementary copy: exact numeric operand/copy/predicate differs.'), 'memo mismatch fault changed')
check(memo[('sin', Q(0))] == 0.0, 'memo mutated after mismatch')
check(outcome(-0.0, -0.0, 'sin', memo) == ('accept', -1.0), 'numeric zero memo copy changed')
check(math.copysign(1, memo[('sin', Q(0))]) == -1.0, 'memo lost saved negative zero')

# Real validation and native/domain failures must precede the admission decision.
check(outcome(float('nan'), -1.0, 'sqrt')[0:2] == ('fault', 'INVALID_WITNESS'), 'actual validation lost precedence')
check(outcome(0.0, -1.0, 'sqrt')[0:2] == ('fault', 'INVALID_WITNESS'), 'sqrt domain failure disappeared')
check(outcome(0.0, 0.0, 'ln')[0:2] == ('fault', 'INVALID_WITNESS'), 'log domain failure disappeared')
check(outcome(-0.0, -0.0, 'sqrt') == ('accept', -1.0), 'returned zero sign changed')

# Observe fresh validation and domain order without replacing the actual checks.
calls = []
original_fraction = h.fraction
def traced_fraction(value):
    calls.append(('fraction', value))
    return original_fraction(value)
def traced_bounds(operand, name):
    calls.append(('bounds', operand, name))
    return original(operand, name)
try:
    h.fraction, h.elementary_bounds = traced_fraction, traced_bounds
    check(outcome(float('nan'), -1.0, 'sqrt')[0] == 'fault', 'invalid actual accepted')
    check(len(calls) == 1 and calls[0][0] == 'fraction', 'actual failure order changed')
    calls.clear()
    check(outcome(0.0, float('nan'), 'sqrt')[0] == 'fault', 'invalid operand accepted')
    check(len(calls) == 2 and all(call[0] == 'fraction' for call in calls), 'operand failure order changed')
    calls.clear()
    check(outcome(0.0, -1.0, 'sqrt')[0] == 'fault', 'sqrt domain accepted')
    check([call[0] for call in calls] == ['fraction', 'fraction', 'bounds'], 'domain failure order changed')
finally:
    h.fraction, h.elementary_bounds = original_fraction, original

# Compare the native Decimal failure itself, including its exception arguments.
def failure(call):
    try:
        call()
    except Exception as error:
        return type(error), error.args
    raise AssertionError('expected native elementary failure')
native_failure = failure(lambda: original(1e308, 'exp'))
check(native_failure == failure(lambda: h.library(0.0, 1e308, 'exp', {}, 'grid')),
      'native elementary failure changed')
sentinel = RuntimeError('elementary sentinel')
def failing_bounds(operand, name):
    raise sentinel
try:
    h.elementary_bounds = failing_bounds
    try:
        h.library(0.0, 0.0, 'sqrt', {}, 'grid')
    except RuntimeError as error:
        check(error is sentinel, 'elementary exception identity changed')
    else:
        raise AssertionError('elementary exception was swallowed')
finally:
    h.elementary_bounds = original

# The inherited graph has separate word-level signed-zero checks, including -O.
spec = importlib.util.spec_from_file_location('_p13_grid_checkpoint', Path(sys.argv[1]) / 'oracle/p13/checkpoint_authority.py')
c = importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)
graph = c.SignedGraph({'good': -0.0})
check(c.word(graph.lib('good', 'sqrt', -0.0)) == c.word(-0.0), 'sqrt negative zero lost')
graph.finish()
for name, operand, value in [('sqrt', -0.0, 0.0), ('exp', -1000.0, -0.0), ('ln', 1.0, -0.0)]:
    graph = c.SignedGraph({'bad': value})
    try:
        graph.lib('bad', name, operand)
    except c.Fault:
        pass
    else:
        raise AssertionError('signed zero guard accepted ' + name)
print('p12 decimal grid controls: ' + sys.argv[2])
`;

it.each([false, true])('P12 exact decimal grid admission (optimized=%s)', async (optimized) => {
  const mode = optimized ? 'optimized' : 'normal';
  const run = await launchAsync(['-B', '-E', ...(optimized ? ['-O'] : []), '-c', source, ROOT, mode], undefined, ROOT, 25_000);
  expect(run.error).toBeUndefined();
  expect(run.stdinError).toBeUndefined();
  expect(run.status, run.stderr).toBe(0);
  expect(run.stderr).toBe('');
  expect(run.stdout).toBe(`p12 decimal grid controls: ${mode}\n`);
}, 30_000);
