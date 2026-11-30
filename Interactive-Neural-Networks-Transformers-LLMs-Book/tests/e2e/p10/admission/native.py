"""Admit native exp/log leaves against an independently rounded reference."""

import decimal
import math
import struct
MASK = (1 << 64) - 1
SIGN = 1 << 63

class Rejected(ValueError):
    pass

def bits(x):
    return struct.unpack('>Q', struct.pack('>d', x))[0]

def rank(x):
    # Numeric predecessors/successors share one position for the two zero words.
    if type(x) is not float or not math.isfinite(x):
        raise Rejected('finite binary64 required')
    b = bits(x)
    return ~b & MASK if b & SIGN else (b | SIGN) - 1

def compare(ref, actual):
    if abs(rank(ref) - rank(actual)) > 4:
        raise Rejected('outside four representable steps')

def reference(kind, x, precisions=(120, 240, 480, 960, 1920)):
    if kind not in ('exp', 'log'):
        raise Rejected('invalid function')
    if kind == 'log' and x == 1.0:
        return 0.0
    if kind == 'exp' and x == 0.0:
        return 1.0
    # Adjacent Decimal values enclose the correctly rounded Decimal result.
    # Accept the binary64 reference only when both endpoints round identically.
    for precision in precisions:
        try:
            with decimal.localcontext(decimal.Context(prec=precision, rounding=decimal.ROUND_HALF_EVEN, Emin=-999999, Emax=999999, traps=[decimal.InvalidOperation, decimal.DivisionByZero, decimal.Overflow], flags=[])) as ctx:
                dx = decimal.Decimal.from_float(x)
                real = dx.exp() if kind == 'exp' else dx.ln()
                lo = real.next_minus()
                hi = real.next_plus()
                a = float(lo)
                b = float(hi)
                if math.isfinite(a) and math.isfinite(b) and (bits(a) == bits(b)):
                    return a
        except (decimal.DecimalException, OverflowError, ValueError) as e:
            raise Rejected('Decimal enclosure failure') from e
    raise Rejected('could not resolve reference rounding')

def check(chapter, site, x, y):
    if type(chapter) is not int or chapter not in (40, 41, 42) or type(x) is not float or (not math.isfinite(x)):
        raise Rejected('invalid chapter/operand')
    if site == 'shifted-exp':
        kind = 'exp'
        lower = -80 if chapter == 42 else -24
        if not lower <= x <= 0:
            raise Rejected('shifted exp outside domain')
    elif site == 'normalization-log':
        kind = 'log'
        if not 1 <= x < 4:
            raise Rejected('log outside domain')
    elif site == 'perplexity-exp':
        kind = 'exp'
        if chapter == 40 or not 0 <= x <= (25.5 if chapter == 41 else 81.5):
            raise Rejected('perplexity exp outside domain')
    else:
        raise Rejected('unknown call site')
    if type(y) is not float or not math.isfinite(y):
        raise Rejected('finite result required')
    if kind == 'exp' and y <= 0:
        raise Rejected('exp must be positive')
    if kind == 'log' and x > 1 and (y <= 0):
        raise Rejected('log must be positive')
    if kind == 'exp' and x == 0 and (y != 1):
        raise Rejected('exp zero identity')
    if kind == 'log' and x == 1 and (bits(y) != bits(0.0)):
        raise Rejected('log one identity')
    ref = reference(kind, x)
    compare(ref, y)
    return ref
