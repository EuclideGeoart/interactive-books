"""IV45 independent ordered-record / --math CLI; SOURCE ONLY — all UNRUN.

Numeric serialization binds the owner-adopted A core inventory.
"""
from decimal import Decimal as D
from fractions import Fraction
from pathlib import Path
import importlib.util
import json
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv45_independent_inference', Path(__file__).resolve().with_name('inference_authority.py'))
_authority = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_authority)


@_authority.precision
def source_self_check():
    """DEFERRED. Leaf declaration: no other declared self-check is called."""
    assert __debug__, 'Run deferred checks with -E and without -O.'
    base = _authority.defaults45()
    m = _authority.mathematics45(base)
    partition = D(1).exp()+2
    probabilities = m['distribution']['probabilities']
    for actual, expected in zip(probabilities, [D(1).exp()/partition, 1/partition, 1/partition]):
        assert abs(actual.value-expected) < D('1e-110')
    assert m['nextRow'] == 0 and m['nextID'] == 97
    assert abs(m['distribution']['lse'].value-partition.ln()) < D('1e-110')
    for V in (3, 4, 5):
        uniform = _authority.mathematics45(base | dict(V=V, z0=0))
        assert uniform['nextID'] == 97
        assert all(abs(p.value-1/D(V)) < D('1e-110') for p in uniform['distribution']['probabilities'])
        tied = _authority.mathematics45(base | dict(V=5, z0=0, z2=1, z3=1))
        assert tied['nextRow'] == 2 and tied['nextID'] == 512
    tiny = float.fromhex('0x0.0000000000001p-1022')
    assert Fraction.from_float(tiny) == Fraction(1, 2**1074)
    subnormal = _authority.mathematics45(base | dict(z0=0, z1=tiny))
    assert subnormal['nextRow'] == 1 and subnormal['nextID'] == 98
    # A 120-digit direct center can coincide here; it never chooses the winner.
    extreme = _authority.mathematics45(base | dict(z0=-40, z1=40, z2=-40))
    assert extreme['nextID'] == 98
    assert extreme['distribution']['probabilities'][0].interval.lo > 0
    # Smooth Jacobian is row i / differentiated column j; no argmax derivative.
    for i, row in enumerate(m['jacobian']):
        for j, derivative in enumerate(row):
            expected = probabilities[i].value*(int(i == j)-probabilities[j].value)
            assert abs(derivative.value-expected) < D('1e-110')
    for patch, code in [
        (dict(V=True), 'NONFINITE'), (dict(V=None), 'NONFINITE'),
        (dict(V=2), 'INVALID_INPUT'), (dict(V=3.5), 'INVALID_INPUT'),
        (dict(z4=None), 'NONFINITE'), (dict(z4=41), 'INVALID_INPUT'),
        (dict(V=2, z0=None), 'INVALID_INPUT'),
        (dict(z0=None, z4=41), 'NONFINITE'),
        (dict(z0=41, z1=None), 'INVALID_INPUT'),
    ]:
        try:
            _authority.mathematics45(base | patch)
        except _authority.Fault as error:
            assert error.code == code, (patch, error.code, code)
        else:
            raise AssertionError((patch, code))


    fixture = json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p11/iv45.json').read_text())
    for case in fixture['cases']:
        record = _authority.expectation45(base | case['patch'])
        assert list(record) == ['status', 'outputs', 'steps', 'tensors']
        assert record['outputs']['nextID'] == case['nextID']
        assert record['outputs']['nextRow'] == case['nextRow']
        assert record['outputs']['classCount'] == case['V']
        assert len(record['steps']) == 2*case['V']+5 and len(record['tensors']) == 12
    for case in fixture['badPatches']:
        try:
            _authority.expectation45(base | case['patch'])
        except _authority.Fault as error:
            assert error.code == case['code'], case['id']
        else:
            raise AssertionError(case['id'])


_JSON_INT = int  # Bind the trusted built-in, not a caller-supplied converter.


def main():
    args = sys.argv[1:]
    # Assertion mode stays outside JSON fault handling for the no-argument runner.
    if not args or args == ['--self-check']:
        source_self_check()
        print('IV45 independent assertions complete')
        return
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
        math_only = args[:1] == ['--math']
        if math_only:
            args = args[1:]
        if len(args) > 1:
            raise _authority.Fault('INVALID_INPUT', 'Use one complete JSON state or - for stdin; optional --math.')
        if not args:
            state = _authority.defaults45()
            result = _authority.encode(_authority.mathematics45(state)) if math_only else _authority.expectation45(state)
        else:
            raw = sys.stdin.read() if args[0] == '-' else args[0]
            try:
                state = json.loads(raw, parse_int=_integer, parse_constant=_constant, object_pairs_hook=_pairs)
            except (json.JSONDecodeError, ParseFault) as error:
                result = dict(status='unavailable', code='INVALID_INPUT', reason=str(error))
            else:
                result = _authority.encode(_authority.mathematics45(state)) if math_only else _authority.expectation45(state)
    except _authority.Fault as error:
        result = dict(status='unavailable', code=error.code, reason=str(error))
    print(json.dumps(result, allow_nan=False, ensure_ascii=True, separators=(',', ':')))


if __name__ == '__main__':
    main()
