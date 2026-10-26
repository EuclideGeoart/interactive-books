"""Independent stdlib96-digit centers and predeclared binary64 forward bounds.
SOURCE ONLY — UNRUN. No production/NumPy imports, output files or fitted budgets.
See D_MATH_REVIEW.md for the rational pi/Taylor proof and libm portability premise.
"""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
from functools import lru_cache
import json
import math

PRECISION = 96
U = D.from_float(2.0 ** -53)
ETA = D.from_float(2.0 ** -1074)
HIGH = D('1e-88')


def decimal(q):
    return D(q.numerator) / D(q.denominator)


def representable(q):
    if not q:
        return True
    n, d = abs(q.numerator), q.denominator
    if d & (d-1):
        return False
    zeros = (n & -n).bit_length()-1
    bits = (n >> zeros).bit_length()
    exponent = zeros-(d.bit_length()-1)
    return bits <= 53 and exponent >= -1074 and exponent+bits-1 <= 1023


class Ball:
    """Real center plus an absolute binary64 path enclosure; never observed error."""
    def __init__(self, value=0, error=0, rational=None):
        if isinstance(value, Ball):
            self.v, self.e, self.q = value.v, value.e, value.q
            return
        if rational is None and type(value) in (int, float, F):
            rational = F(value)
        self.q = rational
        self.v = decimal(rational) if rational is not None else D(value)
        self.e = D(error)

    @classmethod
    def operation(cls, value, propagated, rational=None, lib=False):
        if not lib and propagated == 0 and rational is not None and representable(rational):
            return cls(value, 0, rational)
        # The2u enclosure also covers one rounded local result with uncertain operands.
        local = (8 if lib else 2)*U*(abs(value)+propagated)
        authority = HIGH*abs(value)
        return cls(value, propagated+local+authority+(ETA if value or propagated else 0), rational)

    def __add__(self, other):
        b = Ball(other)
        q = self.q+b.q if self.q is not None and b.q is not None else None
        return Ball.operation(self.v+b.v, self.e+b.e, q)

    __radd__ = __add__

    def __neg__(self):
        return Ball(-self.v, self.e, -self.q if self.q is not None else None)

    def __sub__(self, other):
        return self+-Ball(other)

    def __rsub__(self, other):
        return Ball(other)+-self

    def __mul__(self, other):
        b = Ball(other)
        if (self.v == 0 and self.e == 0) or (b.v == 0 and b.e == 0):
            return Ball(0)
        q = self.q*b.q if self.q is not None and b.q is not None else None
        propagated = abs(self.v)*b.e+abs(b.v)*self.e+self.e*b.e
        return Ball.operation(self.v*b.v, propagated, q)

    __rmul__ = __mul__

    def __truediv__(self, other):
        b = Ball(other)
        assert abs(b.v) > b.e, 'Denominator interval must exclude zero'
        value = self.v/b.v
        q = self.q/b.q if self.q is not None and b.q is not None else None
        propagated = (self.e+abs(value)*b.e)/(abs(b.v)-b.e)
        return Ball.operation(value, propagated, q)

    def __rtruediv__(self, other):
        return Ball(other)/self

    def sqrt(self):
        assert self.v-self.e > 0
        root = self.v.sqrt()
        q = None
        if self.q is not None:
            a, b = math.isqrt(self.q.numerator), math.isqrt(self.q.denominator)
            if a*a == self.q.numerator and b*b == self.q.denominator:
                q = F(a, b)
        propagated = self.e/(root+(self.v-self.e).sqrt())
        return Ball.operation(root, propagated, q, lib=True)

    def exp(self):
        if self.v == 0 and self.e == 0:
            return Ball(1)
        value = self.v.exp()
        return Ball.operation(value, value*(self.e.exp()-1), lib=True)

    def centered(self, value):
        """Use an independently established identity with the original DAG radius."""
        v = value.v if isinstance(value, Ball) else D(value)
        return Ball(v, self.e+abs(self.v-v)+HIGH*abs(v))

    def packed(self):
        return {'value': str(self.v), 'error': str(self.e)}


def alternating_atan(q, count):
    s = sum(((-1)**j*q**(2*j+1)/F(2*j+1) for j in range(count)), F(0))
    following = (-1)**count*q**(2*count+1)/F(2*count+1)
    return min(s, s+following), max(s, s+following)


@lru_cache(maxsize=1)
def pi_interval():
    a, b = alternating_atan(F(1, 5), 100), alternating_atan(F(1, 239), 32)
    lo, hi = 16*a[0]-4*b[1], 16*a[1]-4*b[0]
    assert hi-lo < F(1, 10**138)
    return lo, hi


def trig(angle):
    a = Ball(angle)
    assert abs(a.v) <= 8, 'Signed raw/relative angle bound'
    if a.v == 0 and a.e == 0:
        return Ball(0), Ball(1)
    lo, hi = pi_interval()
    half_pi = decimal((lo+hi)/4)
    quadrant = int((a.v/half_pi).to_integral_value())
    z = a.v-D(quadrant)*half_pi
    assert abs(z) < 1
    sine, cosine, st, ct = z, D(1), z, D(1)
    for j in range(1, 80):
        st = -st*z*z/D((2*j)*(2*j+1))
        ct = -ct*z*z/D((2*j-1)*(2*j))
        sine += st
        cosine += ct
    s, c = [(sine, cosine), (cosine, -sine), (-sine, -cosine), (-cosine, sine)][quadrant % 4]
    # Taylor/range-reduction enclosure is absolute; libm budget is local relative.
    def enclose(value):
        return Ball(value, a.e+HIGH+8*U*abs(value)+ETA)
    return enclose(s), enclose(c)


def frequency(base, pair, width):
    assert width in (2, 4) and 0 <= pair < width//2
    if pair == 0 or Ball(base).v == 1:
        return Ball(1)
    root = Ball(base).sqrt()
    value = 1/root
    # Production pow has its own <=4ulp premise, even if sqrt(base) is exact.
    return Ball(value.v, value.e+8*U*abs(value.v)+HIGH*abs(value.v), value.q)


def bmap(mapping):
    return {k: Ball(v) for k, v in mapping.items()}


def tensor(id, shape, axes, values, dtype='float64'):
    return {'id': id, 'shape': shape, 'axes': axes, 'dtype': dtype, 'values': list(values), 'precision': 8}


def step(id, inputs, outputs):
    return {'id': id, 'inputs': bmap(inputs), 'outputs': bmap(outputs)}


def flatten(steps):
    return {f'{st["id"]}_{key}': value for st in steps for key, value in st['outputs'].items()}


def validate(state, defaults, bounds, integer):
    if type(state) is not dict or set(state) != set(defaults):
        raise ValueError('INVALID_INPUT: exact own scalar state fields required')
    output = {}
    for key in defaults:
        value = state[key]
        try:
            finite = type(value) in (int, float) and math.isfinite(value)
        except OverflowError:
            finite = False
        if not finite:
            raise ValueError(f'NONFINITE: {key} must be an actual finite number')
        lo, hi = bounds(key)
        if not lo <= value <= hi or key in integer and int(value) != value:
            raise ValueError(f'INVALID_INPUT: {key} bounds/integer')
        output[key] = Ball(value)
    return output


def encode(value):
    if isinstance(value, Ball):
        return value.packed()
    raise TypeError(type(value).__name__)


_JSON_INT = int  # Bind the trusted built-in, not a caller-supplied converter.


def emit(expectation, state):
    with localcontext() as ctx:
        ctx.prec = PRECISION
        try:
            result = expectation(state)
        except ValueError as error:
            code, _, reason = str(error).partition(':')
            result = {'status': 'unavailable', 'code': code, 'reason': reason.strip()}
        print(json.dumps(result, default=encode, allow_nan=False))


def query(expectation, raw):
    class ParseFault(ValueError):
        """Only faults owned by the local JSON hooks."""


    def _integer(token):
        if token == '-0':
            return -0.0
        try:
            return _JSON_INT(token)
        except ValueError as error:
            if type(error) is not ValueError:
                raise
            raise ParseFault("JSON integer exceeds the interpreter's conversion capacity.") from error


    def _constant(token):
        raise ParseFault(f'Nonstandard JSON constant: {token}.')


    def _pairs(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ParseFault(f'Duplicate JSON object key: {key!r}.')
            result[key] = value
        return result

    try:
        state = json.loads(raw, parse_int=_integer, parse_constant=_constant, object_pairs_hook=_pairs)
    except (json.JSONDecodeError, ParseFault) as error:
        result = dict(status='unavailable', code='INVALID_INPUT', reason=str(error))
    else:
        return emit(expectation, state)
    print(json.dumps(result, allow_nan=False))


def precision_self_check():
    lo, hi = pi_interval()
    assert F(3141592653589793, 10**15) < lo < hi < F(3141592653589794, 10**15)
    assert hi-lo < F(1, 10**138)
    assert F(1, math.factorial(160)) < F(1, 10**284)
    assert trig(Ball(0))[0].v == 0 and trig(Ball(0))[1].v == 1
    assert frequency(Ball(10000), 1, 4).v == D(1)/100
    assert frequency(Ball(1), 1, 4).v == 1
    for angle in (1, 2, 8):
        s, c = trig(Ball(angle))
        sn, cn = trig(Ball(-angle))
        assert abs(s.v+sn.v) <= HIGH and abs(c.v-cn.v) <= HIGH
        assert abs(s.v*s.v+c.v*c.v-1) < D('1e-86')
        assert abs(s.v) <= 1 and abs(c.v) <= 1
    # Direct Taylor at1 independently checks range-reduction quadrant mapping.
    direct_s = sum((D((-1)**j)/D(math.factorial(2*j+1)) for j in range(80)), D(0))
    direct_c = sum((D((-1)**j)/D(math.factorial(2*j)) for j in range(80)), D(0))
    sine, cosine = trig(Ball(1))
    assert abs(sine.v-direct_s) < HIGH and abs(cosine.v-direct_c) < HIGH
    assert representable(F(1, 2**40)) and not representable(F(1, 3))
    # Exact arithmetic may have zero radius; a library call keeps its stated allowance.
    assert (Ball(2)+Ball(2)).e == 0
    assert Ball(4).sqrt().v == 2 and Ball(4).sqrt().e > 0
    assert F(U) == F(1, 2**53) and F(ETA) == F(1, 2**1074)
    try:
        validate({"x": 10**10000}, {"x": 0}, lambda key: (-4, 4), set())
    except ValueError as error:
        assert str(error).startswith("NONFINITE:")
    else:
        raise AssertionError("Huge integer finite boundary was accepted")


def checked(check, chapter):
    with localcontext() as ctx:
        ctx.prec = PRECISION
        precision_self_check()
        check()
    print(f'IV{chapter} independent source self-check completed under explicit owner clearance.')
