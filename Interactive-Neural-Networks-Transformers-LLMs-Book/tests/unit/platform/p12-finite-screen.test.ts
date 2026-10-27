// SOURCE ONLY, UNRUN. Intended tracked path: tests/unit/platform/p12-finite-screen.test.ts.
import { expect, it } from 'vitest';
import { ROOT, launchAsync } from '../p13/a_support';
const source = String.raw`
import importlib.util, math, sys
from fractions import Fraction
from pathlib import Path

def check(condition, reason):
    if not condition:
        raise AssertionError(reason)

mode = sys.argv[2]
check(__debug__ == (mode == 'normal'), 'Wrong Python optimization mode')
spec = importlib.util.spec_from_file_location('_p12_finite_regression', Path(sys.argv[1]) / 'oracle/p12/cache_authority.py')
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
reference = h._rn.fraction  # Actual unchanged OLD authority, never an inline faster gold.
check(h.fraction is reference, 'Unexpected Fraction alias before regression')

def outcome(call):
    try:
        call()
    except Exception as error:
        return (type(error), getattr(error, 'code', None), str(error))
    return None

def step(value, side):
    saved = dict(id='s', label='label', equation='equation', explanation='explanation', inputs={}, outputs={})
    saved[side]['v'] = value
    result = h.public_steps([saved])
    check(len(result) == 1 and list(result[0]) == ['id', 'inputs', 'outputs'], 'Step projection/order changed')
    check(all(result[0][key] is saved[key] for key in ('id', 'inputs', 'outputs')), 'Step projection copied/coerced operands')
    check(result[0][side]['v'] is value, 'Step value identity changed')

def record(value, location, dtype='float64'):
    tensor = dict(id='t', shape=[1], axes=['Entry'], dtype=dtype, values=[value], provenance='control', precision=0)
    return dict(status='defined', outputs={'v': value} if location == 'root' else {}, steps=[],
                tensors=[tensor] if location == 'tensor' else [], texts={})

def shape(value, location, dtype='float64'):
    saved = record(value, location, dtype)
    check(h.public_record_shape(saved) is None, 'Shape return changed')
    retained = saved['outputs']['v'] if location == 'root' else saved['tensors'][0]['values'][0]
    check(retained is value, 'Shape validation coerced/canonicalized a value, including signed zero')

guards = (lambda v: step(v, 'inputs'), lambda v: step(v, 'outputs'),
          lambda v: shape(v, 'root'), lambda v: shape(v, 'tensor'))

class IntSubclass(int):
    def __float__(self):
        raise AssertionError('Int subclass was coerced')
class FloatSubclass(float):
    def __float__(self):
        raise AssertionError('Float subclass was coerced')
class Coercion:
    def __float__(self):
        raise AssertionError('Object was coerced')

tiny = float.fromhex('0x0.0000000000001p-1022')
max_subnormal = float.fromhex('0x0.fffffffffffffp-1022')
min_normal = float.fromhex('0x1p-1022')
maximum = float.fromhex('0x1.fffffffffffffp+1023')
cases = [-(2**31)-1, -(2**31), -1, 0, 1, 2**31-1, 2**31,
         -(2**53+1), 2**53-1, 2**53, 2**53+1, 2**53+3,
         -(2**1023), 2**1023, (2**53-1)*2**971, -(10**1000), 10**1000,
         -0.0, 0.0, -tiny, tiny, -max_subnormal, max_subnormal, -min_normal, min_normal,
         -maximum, maximum, -8.25, 4.25, -0.5, 0.5,
         float(-(2**31)), float(2**31-1), float(2**31),
         math.nextafter(float(2**31), -math.inf), math.nextafter(float(-(2**31)), -math.inf),
         math.nextafter(float(-(2**31)), math.inf), math.nextafter(1.0, math.inf),
         True, False, IntSubclass(1), FloatSubclass(1), Coercion(),
         None, '1', [], {}, Fraction(1), math.nan, math.inf, -math.inf]

def reference_int32(value):
    point = reference(value)
    h._rn.require(point.denominator == 1 and -(2**31) <= point < 2**31, 'Invalid int32 tensor entry.')

for index, value in enumerate(cases):
    expected = outcome(lambda: reference(value))
    for guard in guards:
        check(outcome(lambda: guard(value)) == expected, f'Finite predicate mismatch at case {index}')
    check(outcome(lambda: shape(value, 'tensor', 'int32')) == outcome(lambda: reference_int32(value)),
          f'int32 denominator/bounds/error mismatch at case {index}')
    expected_bool = None if type(value) is bool else (h.Fault, 'INVALID_WITNESS', 'Boolean tensor must contain actual booleans.')
    check(outcome(lambda: shape(value, 'tensor', 'bool')) == expected_bool, f'Boolean tensor mismatch at case {index}')

# Existing structural checks must still win before a later invalid numeric leaf.
bad = record(math.nan, 'root'); bad['texts'] = []
check(outcome(lambda: h.public_record_shape(bad)) == (h.Fault, 'INVALID_WITNESS', 'Root output/text records are required.'), 'Root check order changed')
bad = record(math.nan, 'tensor'); bad['tensors'][0]['precision'] = 13
check(outcome(lambda: h.public_record_shape(bad)) == (h.Fault, 'INVALID_WITNESS', 'Invalid tensor display precision.'), 'Tensor check order changed')

# Callbacks reached by the retained predicate propagate the SAME exception.
sentinel = RuntimeError('retained predicate callback')
def raises(*args):
    raise sentinel
def same_error(call):
    try:
        call()
    except Exception as error:
        check(error is sentinel, 'Predicate callback exception identity changed')
    else:
        raise AssertionError('Predicate callback exception was swallowed')
isfinite = math.isfinite
try:
    math.isfinite = raises
    same_error(lambda: reference(1.0))
    for guard in guards:
        same_error(lambda: guard(1.0))
finally:
    math.isfinite = isfinite
class Meta(type):
    def __eq__(cls, other):
        raise sentinel
class Hostile(metaclass=Meta):
    pass
value = Hostile()
same_error(lambda: reference(value))
for guard in guards:
    same_error(lambda: guard(value))

# Only discarded conversions disappear. The int32 arm still calls Fraction once.
def forbidden(value):
    raise AssertionError('Discarded Fraction conversion remains')
h.fraction = forbidden
try:
    for guard in guards:
        guard(-tiny)
finally:
    h.fraction = reference
points = []
def tracked(value):
    point = reference(value)
    points.append(point)
    return point
h.fraction = tracked
try:
    for value in [-(2**31), 2**31-1, 2**31, 2**53+1, 0.5, tiny, -0.0]:
        points.clear()
        check(outcome(lambda: shape(value, 'tensor', 'int32')) == outcome(lambda: reference_int32(value)), 'int32 control changed')
        check(len(points) == 1 and type(points[0]) is Fraction and points[0] == reference(value), 'int32 Fraction path changed')
finally:
    h.fraction = reference
check(reference(2**53+1) == Fraction(2**53), 'Old int-to-binary64 rounding control changed')
check(h._rn.fraction is reference, 'Old independent reference was replaced')
print('p12 finite controls complete: ' + mode)
`;

it.each([false, true])('P12 finite screen retains the old predicate (optimized=%s)', async (optimized) => {
  const mode = optimized ? 'optimized' : 'normal';
  const run = await launchAsync(['-B', '-E', ...(optimized ? ['-O'] : []), '-c', source, ROOT, mode]);
  expect(run.error).toBeUndefined();
  expect(run.stdinError).toBeUndefined();
  expect(run.status, run.stderr).toBe(0);
  expect(run.stderr).toBe('');
  expect(run.stdout).toBe(`p12 finite controls complete: ${mode}\n`);
}, 30_000);
