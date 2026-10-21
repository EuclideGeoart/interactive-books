"""IV47 independent conditional-witness CLI. SOURCE ONLY — all checks UNRUN.

Current-prefix reconstruction precedes each emission. Full independent BPE and
57-tensor forward evidence bind the selected-class model/base/policy copies.
"""
from pathlib import Path
import importlib.util
import json
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv47_independent_sampling', Path(__file__).resolve().with_name('sampling_authority.py'))
_authority = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_authority)


def source_self_check():
    """Deferred leaf declaration; no other declared self-check is called."""
    assert __debug__, 'Run deferred checks without -O.'
    fixture = json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p11/iv47.json').read_text())
    base = fixture['defaultState']
    assert list(base) == list(_authority.FIELDS47)
    raw, tokens = _authority.validate47(base)
    assert tokens['ids'] == [97] and raw['maxNew'] == 2
    for case in fixture['cases']:
        raw, tokens = _authority.validate47(base | case['patch'])
        if 'promptIDs' in case:
            assert tokens['ids'] == case['promptIDs']
        if 'finalSeed' in case:
            seed = raw['seed']
            for _ in range(case['drawCount']):
                seed = _authority.rng(seed)['nextSeed']
            assert seed == case['finalSeed']
    for case in fixture['badPatches']:
        report = _authority.verify_record(47, base | case['patch'],
                    dict(status='unavailable', code=case['code'], reason='Independently invalid handmade input.'))
        assert report['status'] == 'verified-expected-fault' and report['code'] == case['code']
    for broken in [dict(status='unavailable',code='UNAVAILABLE',reason='wrong precedence'),
                   dict(status='unavailable',code='INVALID_INPUT',reason=True),
                   dict(status='unavailable',code='INVALID_INPUT',reason='partial',steps=[])]:
        try:
            _authority.verify_record(47, base | dict(maxNew=0), broken)
        except _authority.Fault as error:
            assert error.code == 'INVALID_WITNESS'
        else:
            raise AssertionError('Broken unavailable witness was accepted.')
    for broken in [dict(status='unavailable',code='UNAVAILABLE',reason='invented failure'),
                   dict(status='defined',outputs={},steps=[],tensors=[],texts={}),
                   dict(status='defined',outputs={},steps=[dict(id='setup',inputs={},outputs={})],tensors=[],texts={})]:
        try:
            _authority.verify_record(47,base,broken)
        except _authority.Fault as error:
            assert error.code=='INVALID_WITNESS'
        else:
            raise AssertionError('Incomplete valid-state witness was accepted.')


if __name__ == '__main__':
    sys.exit(_authority.cli(47, source_self_check))
