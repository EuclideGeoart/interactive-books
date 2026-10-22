"""IV48 independent public witness CLI; SOURCE ONLY, all checks UNRUN."""
from decimal import Decimal as D
from fractions import Fraction as Q
from pathlib import Path
import importlib.util
import json
import sys

_spec = importlib.util.spec_from_file_location('_iv48_cache_authority', Path(__file__).resolve().with_name('cache_authority.py'))
_a = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_a)


@_a.precision
def source_self_check():
    """Deferred assert leaf; never invokes any other declared self-check."""
    assert __debug__, 'Deferred assertion checks require no -O.'
    base = _a.defaults(48)
    m = _a.mathematics(48, base)
    assert m['tokenization']['ids'] == [97, 98, 97]
    assert [row['result']['position'] for row in m['appends']] == [0, 1, 2]
    final = m['appends'][-1]['result']
    assert final['cache']['ids'] == [97, 98, 97] and final['cache']['positions'] == [0, 1, 2]
    assert len(final['cache']['keys']) == len(final['cache']['values']) == 6
    truth = m['closedForm']
    a, g = 1/D(5).sqrt(), D(2).sqrt()/5
    cos1, cos2 = [_a._tiny.trigonometry(t)['cos'].value for t in (1, 2)]
    expected_scores = [g*cos2, -g*cos1, g]
    for actual, expected in zip(truth['scores'], expected_scores):
        assert abs(actual-expected) < D('1e-110')
    e0, e1 = (g*(cos2-1)).exp(), (-g*(1+cos1)).exp()
    h = (1+e0-e1)/(1+e0+e1)
    r = (D('.5')+a*h)/(1+(D('.5')+a*h)**2).sqrt()
    expected_y = [1+a*h+r, -a*h]
    for actual, expected in zip(truth['Y'], expected_y):
        assert abs(actual-expected) < D('1e-110')
    assert len(truth['logits']) == 3 and truth['logits'][0] > truth['logits'][2] > truth['logits'][1]
    for actual, expected in zip(final['Y'], truth['Y']):
        assert abs(actual.value-expected) < D('1e-110')
    all_a = _a.mathematics(48, base | dict(text='aaa'))
    assert all(abs(row['result']['mixed'][0].value-a) < D('1e-110') for row in all_a['appends'])
    fixture = _a._rn.strict_json((Path(__file__).resolve().parents[2] / 'fixtures/p12/iv48.json').read_text())
    for case in fixture['cases']:
        result = _a.mathematics(48, base | case['patch'])
        assert result['tokenization']['ids'] == case['ids'], case['id']
        last = result['appends'][-1]['result']
        assert last['cache']['positions'] == case['positions']
        assert len(last['logits']) == case['V']
        for key, field in [('lastY', 'Y'), ('lastLogits', 'logits')]:
            if key in case:
                assert [value.value for value in last[field]] == [D(str(value)) for value in case[key]], case['id']
    for case in fixture['badPatches']:
        try:
            _a.mathematics(48, base | case['patch'])
        except _a.Fault as error:
            assert error.code == case['code'], case['id']
            if 'reason' in case:
                assert str(error) == case['reason'], case['id']
            fault = dict(status='unavailable',code=error.code,reason=str(error))
            assert _a.verify_record(48,base | case['patch'],fault)['status'] == 'verified-expected-fault'
        else:
            raise AssertionError(case['id'])
    # Independent RN anchors include a tie and gradual underflow, not host math.
    assert _a._rn.rn(Q(1)+Q(1, 2**53)) == 1.0
    assert _a._rn.rn(Q(1, 2**1075)) == 0.0
    assert _a._rn.rn(Q(3, 2**1075)) == float.fromhex('0x0.0000000000002p-1022')
    parameters = {key: base[key] for key in _a.NUMERIC}
    zero = parameters | dict(e00=0, e01=0)
    leaves = {'ln1.denominator': 1, 'rope.Q.cos': 1, 'rope.Q.sin': 0,
              'rope.K.cos': 1, 'rope.K.sin': 0, 'score.divisor': 1.4142135623730951,
              'attention.term0': 1, 'ln2.denominator': 1,
              'class.term0': 1, 'class.term1': 1, 'class.term2': 1, 'class.logS': 1.0986122886681098}
    graph = _a.Graph(leaves)
    actual = _a.new_row_graph(zero, _a.empty_cache(zero), 97, graph)
    assert actual['cache']['keys'] == actual['cache']['values'] == [0, 0]
    assert actual['Y'] == [0, 0] and actual['logits'] == [0, 0, 0]
    assert actual['distribution']['nextID'] == 97
    assert actual['distribution']['probabilities'] == [_a._rn.rn(Q(1, 3))]*3
    saved = dict(leaves=leaves, nodes=graph.nodes, result=actual)
    assert _a._verify_append(zero, [], _a.empty_cache(zero), 97, saved, {})['position'] == 0
    mutated = json.loads(json.dumps(saved))
    mutated['result']['cache']['keys'][0] = 0.25
    try:
        _a._verify_append(zero, [], _a.empty_cache(zero), 97, mutated, {})
    except _a.Fault as error:
        assert error.code == 'INVALID_WITNESS'
    else:
        raise AssertionError('Every produced K/V coordinate must be witnessed.')
    # A finite external forgery passes only structural preconditions, not proof.
    forged = dict(revision=_a.REVISION, parameters=parameters, ids=[97], positions=[0], keys=[0.25, 0], values=[0, 0])
    assert _a.append_guard(parameters, [97], forged, 98)[1]['keys'] == [0.25, 0]
    for invalid in [10**1000, True, float('nan'), '97']:
        try:
            _a.active_ids([invalid], parameters, 'ids')
        except _a.Fault as error:
            assert error.code == 'INVALID_INPUT'
        else:
            raise AssertionError('Invalid/huge IDs require signed INVALID_INPUT.')
        try:
            _a.cache_input(forged | dict(positions=[invalid]))
        except _a.Fault as error:
            assert error.code == 'INVALID_INPUT' and 'CACHE_POSITION_MISMATCH' in str(error)
        else:
            raise AssertionError('Invalid/huge positions require CACHE_POSITION_MISMATCH.')
    # A nonzero actual comparison must never be replaced by ideal equality.
    comparison = dict(cached=[1.0], full=[1.0000000000000002], delta=[-2**-52],
                      absolute=[2**-52], runningMax=[2**-52], maximum=2**-52)
    assert _a._comparison(comparison['cached'], comparison['full'], comparison) == 2**-52
    for source in ['{"state":{},"state":{}}', '{"x":NaN}']:
        try:
            _a._rn.strict_json(source)
        except _a.Fault as error:
            assert error.code == 'INVALID_INPUT'
        else:
            raise AssertionError('Duplicate keys/non-JSON numeric constants must reject.')
    # Public fault binding includes its literal reason and all ordered fields.
    invalid = base | dict(text='')
    fault = dict(status='unavailable',code='UNAVAILABLE',reason='An empty prompt has no observed first token.')
    assert _a.check_record_mutations(48,invalid,fault)['mutations'] > 0
    counts = fixture['counts']
    assert counts['wholeWrapper'] == 'complete-ordered-numeric-record; authored UNRUN'
    assert counts['oldFullDefaultFramesByT'] == [t*t+43*t+9*t+4 for t in (1,2,3)]
    # D3 supplies real independently derived records to this same public helper;
    # no local reference/fixture producer is smuggled into the assertion leaf.
    assert fixture['cases'][0]['adoptedFrameCount'] == 23+(55+56+57)+169+11
    assert fixture['cases'][0]['adoptedTensorCount'] == 18+(63+67+67)+57+30+4


if __name__ == '__main__':
    sys.exit(_a.cli(48, source_self_check))
