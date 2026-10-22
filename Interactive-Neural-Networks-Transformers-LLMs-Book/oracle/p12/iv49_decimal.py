"""IV49 independent public witness CLI; SOURCE ONLY, all checks UNRUN."""
from pathlib import Path
import importlib.util
import sys

_spec = importlib.util.spec_from_file_location('_iv49_cache_authority', Path(__file__).resolve().with_name('cache_authority.py'))
_a = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_a)


@_a.precision
def source_self_check():
    """Deferred assert leaf; no canonical imports or nested self-check calls."""
    assert __debug__, 'Deferred assertion checks require no -O.'
    base = _a.defaults(49)
    m = _a.mathematics(49, base)
    assert m['tokenization']['ids'] == [97, 98] and m['resultIDs'] == [97, 98, 97]
    assert m['decoded'] == 'aba' and m['append']['result']['position'] == 2
    assert m['cacheBefore']['ids'] == [97, 98] and m['cacheBefore']['positions'] == [0, 1]
    assert m['harnessRows'] == 6 and m['cachedNewRows'] == 1 and m['fullAppendRows'] == 3
    eos = _a.mathematics(49, base | dict(nextID=512))
    assert eos['resultIDs'] == [97, 98, 512] and eos['decoded'] == 'ab'
    assert eos['append'] is None and eos['full'] is None and eos['harnessRows'] == 2
    assert eos['cachedNewRows'] == eos['fullAppendRows'] == eos['cachedScoreCells'] == eos['fullAppendScoreCells'] == 0
    assert eos['cacheBefore']['ids'] == [97, 98]
    fixture = _a._rn.strict_json((Path(__file__).resolve().parents[2] / 'fixtures/p12/iv49.json').read_text())
    for case in fixture['cases']:
        result = _a.mathematics(49, base | case['patch'])
        assert result['tokenization']['ids'] == case['promptIDs'], case['id']
        assert result['resultIDs'] == case['resultIDs'] and result['decoded'] == case['decoded'], case['id']
        assert result['stoppedEOS'] == case['stoppedEOS']
        assert 3+int(result['rawState']['merges']) == case['V']
        count = len(case['promptIDs']) if case['stoppedEOS'] else len(case['resultIDs'])
        work = [result[key] for key in fixture['workOrder'][:-1]]+[count]
        assert work == case['work'], case['id']
        if case['stoppedEOS']:
            assert result['append'] is None and result['full'] is None
        if 'retokenizedIDs' in case:
            retokenized = _a._tiny.tokenize(list(result['decoded'].encode('utf-8')), int(result['rawState']['merges']))['ids'][:-1]
            assert retokenized == case['retokenizedIDs'] and retokenized != result['resultIDs']
    for case in fixture['badPatches']:
        state = base | case['patch']
        try:
            _a.validate(49, state)
        except _a.Fault as error:
            assert error.code == case['code'], case['id']
            if 'reason' in case:
                assert str(error) == case['reason'], case['id']
            report = _a.verify_record(49, state, dict(status='unavailable', code=error.code, reason=str(error)))
            assert report['status'] == 'verified-expected-fault'
        else:
            raise AssertionError(case['id'])
    p = {key: base[key] for key in _a.NUMERIC}
    cache = dict(revision=_a.REVISION, parameters=p, ids=[97, 98], positions=[0, 1], keys=[0]*4, values=[0]*4)
    collisions = [
        (p | dict(u00=0.5), [98, 97], cache | dict(positions=[1, 2]), 97, 'INVALID_INPUT', 'CACHE_POSITION_MISMATCH'),
        (p | dict(u00=0.5), [98, 97], cache, 97, 'UNAVAILABLE', 'CACHE_MODEL_MISMATCH'),
        (p, [98, 97], cache, 97, 'UNAVAILABLE', 'CACHE_PREFIX_MISMATCH'),
        (p | dict(e40=0.5), [97, 98], cache, 97, 'UNAVAILABLE', 'CACHE_MODEL_MISMATCH'),
        (p | dict(u00=0.5), [97, 98], cache, True, 'NONFINITE', ''),
        (p | dict(u00=0.5), [256], cache, 97, 'INVALID_INPUT', ''),
        (p, [97, 98], cache, 10**1000, 'NONFINITE', ''),
        (p, [97, 98], cache | dict(values=[], ids=[10**1000, 98]), 97, 'SHAPE_MISMATCH', ''),
        (p | dict(u00=0.5), [97, 98], cache | dict(ids=[10**1000, 98]), 97, 'INVALID_INPUT', '')
    ]
    for target, requested, payload, token, code, reason in collisions:
        try:
            _a.append_guard(target, requested, payload, token)
        except _a.Fault as error:
            assert error.code == code and reason in str(error)
        else:
            raise AssertionError((code, reason))
    signed_zero = p | dict(b0=-0.0)
    assert _a.append_guard(signed_zero, [97, 98], cache, 97)[2] == 97
    # Capacity is checked after model/prefix identity, with no neural work.
    full_cache = dict(cache, ids=[97, 98, 97], positions=[0, 1, 2], keys=[0]*6, values=[0]*6)
    for target, requested, code in [(p, [97, 98, 97], 'UNSUPPORTED_SIZE'),
                                     (p | dict(u00=0.5), [98, 97, 97], 'UNAVAILABLE')]:
        try:
            _a.append_guard(target, requested, full_cache, 97)
        except _a.Fault as error:
            assert error.code == code
        else:
            raise AssertionError(code)
    invalid = base | dict(text='',nextID=256)
    fault = dict(status='unavailable',code='INVALID_INPUT',reason='nextID must be an active public ID: a97, b98, EOS512, ab256 with merges>=1, or abab257 with merges=2.')
    assert _a.check_record_mutations(49,invalid,fault)['mutations'] > 0
    assert fixture['finalBinding'] == 'complete-ordered-numeric-record; authored UNRUN'
    assert fixture['cases'][0]['adoptedFrameCount'] == 20+112+1+57+169+10+6
    assert fixture['cases'][0]['adoptedTensorCount'] == 18+61+67+57+30+3
    assert fixture['cases'][1]['adoptedFrameCount'] == 20+112+4+5
    assert fixture['cases'][1]['adoptedTensorCount'] == 18+61+3


if __name__ == '__main__':
    sys.exit(_a.cli(49, source_self_check))
