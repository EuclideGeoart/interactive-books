"""IV46 independent conditional-witness CLI. SOURCE ONLY — all checks UNRUN.

The adopted full-record adapter independently encloses saved library operands,
then binds every ordered field/copy and exact filtering/RNG predicate.
"""
from pathlib import Path
import importlib.util
import json
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv46_independent_sampling', Path(__file__).resolve().with_name('sampling_authority.py'))
_authority = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_authority)


def source_self_check():
    """Deferred leaf declaration; no other declared self-check is called."""
    assert __debug__, 'Run deferred checks without -O.'
    fixture = json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p11/iv46.json').read_text())
    base = fixture['defaultState']
    assert list(base) == list(_authority.FIELDS46)
    assert _authority.validate46(base) == _authority.defaults46()
    for anchor in fixture['rngAnchors']:
        actual = _authority.rng(anchor['seed'])
        for key in ('signedLowProduct','sum','nextSeed'):
            if key in anchor:
                assert actual[key] == anchor[key]
        assert _authority.fraction(actual['uniform']) == _authority.Q(anchor['uniformNumerator'], anchor['uniformDenominator'])
    for case in fixture['badPatches']:
        report = _authority.verify_record(46, base | case['patch'],
                    dict(status='unavailable', code=case['code'], reason='Independently invalid handmade input.'))
        assert report['status'] == 'verified-expected-fault' and report['code'] == case['code']
    # A broken fault witness never becomes a successful unavailable result.
    for broken in [dict(status='unavailable',code='NONFINITE',reason='wrong code'),
                   dict(status='unavailable',code='INVALID_INPUT',reason=''),
                   dict(code='INVALID_INPUT',status='unavailable',reason='reordered'),
                   dict(status='unavailable',code='INVALID_INPUT',reason='partial',outputs={})]:
        try:
            _authority.verify_record(46, base | dict(topK=0), broken)
        except _authority.Fault as error:
            assert error.code == 'INVALID_WITNESS'
        else:
            raise AssertionError('Broken unavailable witness was accepted.')
    # An actual valid state cannot be excused by an unavailable or partial record.
    for broken in [dict(status='unavailable',code='UNAVAILABLE',reason='invented failure'),
                   dict(status='defined',outputs={},steps=[],tensors=[]),
                   dict(status='defined',outputs={},steps=[dict(id='setup',inputs={},outputs={})],tensors=[])]:
        try:
            _authority.verify_record(46,base,broken)
        except _authority.Fault as error:
            assert error.code=='INVALID_WITNESS'
        else:
            raise AssertionError('Incomplete valid-state witness was accepted.')


if __name__ == '__main__':
    sys.exit(_authority.cli(46, source_self_check))
