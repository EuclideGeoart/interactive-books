"""Check an IV40–42 record against exact replay and independent numerical truth."""

import decimal
import importlib.util
import math
import re
from pathlib import Path
from fractions import Fraction
ROOT = Path.cwd()

def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod
links = load('wordlinks', Path(__file__).with_name('links.py'))
authority = load('p10authority', ROOT / 'oracle/p10/language_authority.py')
native = load('nativeleaf', Path(__file__).with_name('native.py'))

class Rejected(ValueError):
    pass

def normalized(r):
    return {'status': r['status'], 'outputs': r['outputs'], 'steps': [{'id': s['id'], 'inputs': s['inputs'], 'outputs': s['outputs']} for s in r['steps']], 'tensors': r['tensors']}

def equal(a, b, path=''):
    if type(a) is bool or type(b) is bool:
        if type(a) != type(b) or a != b:
            raise Rejected(path + ' boolean')
    elif type(a) in (int, float) and type(b) in (int, float):
        structural = re.search('(?:/|_)(?:precision|transitionCount|contextLength|receptiveField|physicalSlots|physicalRows|classCount|rowCount|t|c|k|inputID|publicID|targetID|targetRow|inputRow|receptiveStart|receptiveEnd|nextRow|nextID|isPadding|computed|indicator|validCount)$', path)
        if not math.isfinite(a) or not math.isfinite(b) or a != b or (structural and links.w.word(a) != links.w.word(b)):
            raise Rejected(path + f' {a!r}!={b!r}')
    elif type(a) is dict and type(b) is dict:
        if list(a) != list(b):
            raise Rejected(path + ' keys')
        for k in b:
            equal(a[k], b[k], path + '/' + k)
    elif type(a) is list and type(b) is list:
        if len(a) != len(b):
            raise Rejected(path + ' length')
        for i, (x, y) in enumerate(zip(a, b)):
            equal(x, y, path + '/' + str(i))
    elif type(a) != type(b) or a != b:
        raise Rejected(path + f' {a!r}!={b!r}')

def bound(a, b, path=''):
    if type(b) is dict and list(b) == ['value', 'error']:
        if type(a) not in (int, float) or not math.isfinite(a):
            raise Rejected(path + ' nonfinite')
        center = decimal.Decimal(str(b['value']))
        radius = decimal.Decimal(str(b['error']))
        got = Fraction.from_float(float(a))
        if not center.is_finite() or not radius.is_finite() or radius < 0:
            raise Rejected(path + ' invalid envelope')
        if radius == 0:
            if float(a) != float(center) or (re.search('(?:/|_)product[01]$', path) and links.w.word(a) != links.w.word(float(center))):
                raise Rejected(path + ' exact')
            return
        # Compare the serialized Decimal envelope and binary64 word exactly.
        center_q = Fraction(center)
        radius_q = Fraction(radius)
        if center_q and 4 * radius_q < abs(center_q) and (got == 0 or (got > 0) != (center_q > 0)):
            raise Rejected(path + ' positive')
        if abs(got - center_q) > radius_q:
            raise Rejected(path + ' independent bound')
    elif type(b) is dict:
        if type(a) is not dict or list(a) != list(b):
            raise Rejected(path + ' keys')
        for k in b:
            bound(a[k], b[k], path + '/' + k)
    elif type(b) is list:
        if type(a) is not list or len(a) != len(b):
            raise Rejected(path + ' array')
        for i, (x, y) in enumerate(zip(a, b)):
            bound(x, y, path + '/' + str(i))
    else:
        equal(a, b, path)

def admit(chapter, state, actual):
    if chapter not in (40, 41, 42):
        raise Rejected('chapter')
    tensors = {t['id']: t for t in actual['tensors']}
    for name in ('Terms', 'P', 'TargetProbability'):
        if name in tensors:
            for value in tensors[name]['values']:
                if not isinstance(value, (int, float)) or isinstance(value, bool) or (not math.isfinite(value)) or (value <= 0):
                    raise Rejected(name + ' must stay positive')
    if chapter == 40:
        for name in ('nextProbability', 'likelihood'):
            if not actual['outputs'][name] > 0:
                raise Rejected(name + ' must stay positive')
    elif not actual['outputs']['perplexity'] > 0:
        raise Rejected('perplexity must stay positive')
    seq = []
    for s in actual['steps']:
        if re.fullmatch('row_\\d+_exp_\\d+', s['id']):
            seq.append(('shifted-exp', s['outputs']['shifted'], s['outputs']['term']))
        elif re.fullmatch('row_\\d+_normalize', s['id']):
            seq.append(('normalization-log', s['outputs']['denominator'], s['outputs']['logS']))
        elif s['id'] == 'reduction':
            seq.append(('perplexity-exp', s['outputs']['meanNLL'], s['outputs']['perplexity']))
    for site, x, y in seq:
        try:
            native.check(chapter, site, float(x), float(y))
        except (ValueError, decimal.DecimalException) as e:
            raise Rejected('native leaf: ' + str(e)) from e
    links.run(actual, state)
    # Replay ordinary operations with this runtime's separately admitted leaves.
    canonical = load('p10canon' + str(chapter), ROOT / f'code/python/p10/iv{chapter}.py')
    calls = []

    def take(kind, x):
        i = len(calls)
        if i >= len(seq):
            raise Rejected('extra native call')
        k, arg, y = seq[i]
        expected_kind = 'log' if k == 'normalization-log' else 'exp'
        if kind != expected_kind or float(x) != float(arg):
            raise Rejected('native operand/order')
        calls.append(k)
        return y

    class Proxy:

        def __getattr__(self, k):
            return getattr(math, k)

        def exp(self, x):
            return take('exp', x)

        def log(self, x):
            return take('log', x)
    old = canonical._helper.math
    canonical._helper.math = Proxy()
    try:
        expected = getattr(canonical, f'derive_iv{chapter}')(state)
    finally:
        canonical._helper.math = old
    if len(calls) != len(seq):
        raise Rejected('unused native leaf')
    equal(actual, expected, 'canonical complete')
    with decimal.localcontext(decimal.Context(prec=200, rounding=decimal.ROUND_HALF_EVEN, Emin=-999999, Emax=999999, traps=[decimal.InvalidOperation, decimal.DivisionByZero, decimal.Overflow], flags=[])) as ctx:
        truth = authority.expectation(chapter, state)
        # The real-relative product envelope is invalid at binary64 underflow.
        # Replace it with the stronger independent exact-rounded product word.
        for step in truth['steps']:
            match = re.fullmatch('row_(\\d+)_affine_(\\d+)', step['id'])
            if not match:
                continue
            t, c = map(int, match.groups())
            public = state[('x' if chapter == 40 else 's') + str(t)]
            row = (97, 98).index(public)
            for k in (0, 1):
                name = 'product' + str(k)
                exact = authority.binary_product(state[f'e{row}{k}'], state[f'u{k}{c}'])
                term = authority.real(exact, 0, exact=True)
                step['outputs'][name] = term
                truth['outputs'][step['id'] + '_' + name] = term
        bound(normalized(actual), normalized(truth), 'independent authority')
    return len(seq)
