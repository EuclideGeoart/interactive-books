"""IV44 independent ordered-record and --math CLI; SOURCE ONLY — all UNRUN.

Final core serialization binds the owner-adopted A inventory. Human step prose
is reviewed separately; oracle steps contain id/inputs/outputs only.
"""
from decimal import Decimal as D
from pathlib import Path
import importlib.util
import json
import sys

_spec = importlib.util.spec_from_file_location(
    '_iv44_independent_inference', Path(__file__).resolve().with_name('inference_authority.py'))
_authority = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_authority)


@_authority.precision
def source_self_check():
    """DEFERRED. Leaf declaration: no nested declared self-check invocation."""
    assert __debug__, 'Run deferred checks with -E and without -O.'
    base = _authority.defaults44()
    m = _authority.mathematics44(base)
    assert m['promptIDs'] == [97, 98] and m['resultIDs'] == [97, 98, 97]
    assert m['promptPositions'] == [0, 1] and m['decodePositions'] == [0, 1, 2]
    assert [m[key] for key in ('promptTokens', 'newTokensConsumed', 'prefillWorkTokens', 'decodeWorkTokens')] == [2, 1, 2, 3]
    assert m['decoded'] == 'aba' and m['resultBytes'] == [97, 98, 97]
    assert m['cacheUsed'] == m['cacheEntries'] == 0
    assert m['prefill']['winners'][1]['winner']['separated'] == 1
    assert m['decode']['winners'][2]['winner']['separated'] == 0
    alpha = 1/D(5).sqrt()
    g = 2*alpha*alpha/D(2).sqrt()
    cos1 = _authority._tiny.trigonometry(1)['cos'].value
    cos2 = _authority._tiny.trigonometry(2)['cos'].value
    terms = [(g*(cos2-1)).exp(), (-g*(cos1+1)).exp(), D(1)]
    total = sum(terms, D(0))
    weights = [term/total for term in terms]
    for actual, expected in zip(m['decode']['attention'][2], weights):
        assert abs(actual.value-expected) < D('1e-110')
    a = alpha*(1-2*weights[1])
    delta = D('0.5')+a
    rho = delta/(1+delta*delta).sqrt()
    assert a > 0
    assert abs(m['decode']['Y'][2][0].value-(1+a+rho)) < D('1e-110')
    assert abs(m['decode']['Y'][2][1].value+a) < D('1e-110')
    # These are independent real centers; actual binary64 copies require the
    # separate exact per-implementation record checks in the later V5 stage.
    for operands in m['prefixOperands'].values():
        for pair in operands:
            assert pair['before'].value == pair['after'].value
    eos = _authority.mathematics44(base | dict(nextID=512))
    assert eos['resultIDs'] == [97, 98, 512] and eos['decoded'] == 'ab'
    assert eos['decode'] is None and eos['decodePositions'] == []
    assert eos['decodeWorkTokens'] == eos['newTokensConsumed'] == eos['decodeExecuted'] == 0
    assert eos['stoppedEOS'] == 1 and eos['prefixOperands'] == {}
    transfer = _authority.mathematics44(base | dict(merges=2, nextID=256))
    assert transfer['promptIDs'] == [256] and transfer['resultIDs'] == [256, 256]
    assert transfer['decoded'] == 'abab'
    retokenized = _authority._tiny.tokenize(list(b'abab'), 2)['ids'][:-1]
    assert retokenized == [257] and retokenized != transfer['resultIDs']
    assert [[value.value for value in row] for row in transfer['decode']['Y']] == [[D('.5'), D('.5')]]*2
    assert [[value.value for value in row] for row in transfer['decode']['logits']] == [[D('.5'), D('.5'), D(0), D(0), D(0)]]*2
    for text, merges, code in [('ab', 3, 'INVALID_INPUT'), ('ab', 4, 'INVALID_INPUT'),
                               ('\ud800', float('nan'), 'NONFINITE'),
                               ('a'*7, float('nan'), 'NONFINITE'),
                               (None, float('nan'), 'INVALID_INPUT')]:
        try:
            _authority.prompt_mathematics(text, merges)
        except _authority.Fault as error:
            assert error.code == code
        else:
            raise AssertionError((text, merges, code))
    for patch, code in [
        (dict(text=''), 'UNAVAILABLE'),
        (dict(text='aba'), 'UNSUPPORTED_SIZE'),
        (dict(text='ababab', merges=1), 'UNSUPPORTED_SIZE'),
        (dict(text='ababab', merges=2, nextID=257), None),
        (dict(text='\ud800'), 'INVALID_INPUT'),
        (dict(text='aaaaaa\ud800'), 'UNSUPPORTED_SIZE'),
        (dict(text='🦊🦊'), 'UNSUPPORTED_SIZE'),
        (dict(text='ééé'), 'UNAVAILABLE'),
        (dict(text='', b4=None, nextID=512), 'NONFINITE'),
        (dict(text='\ud800', nextID=True), 'NONFINITE'),
        (dict(text='', nextID=256), 'INVALID_INPUT'),
        (dict(text=None, merges=None), 'INVALID_INPUT'),
        (dict(e00=3, nextID=None), 'INVALID_INPUT'),
    ]:
        try:
            _authority.mathematics44(base | patch)
        except _authority.Fault as error:
            assert error.code == code, (patch, error.code, code)
        else:
            assert code is None, (patch, code)


    fixture = json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p11/iv44.json').read_text())
    for case in fixture['cases']:
        record = _authority.expectation44(base | case['patch'])
        assert list(record) == ['status', 'outputs', 'steps', 'tensors', 'texts']
        tensors = {item['id']: item['values'] for item in record['tensors']}
        assert tensors['PromptIDs'] == case['promptIDs'] and tensors['ResultIDs'] == case['resultIDs']
        assert record['texts']['decoded'] == case['decoded']
        assert record['outputs']['classCount'] == case['V']
        if 'stepCount' in case:
            assert len(record['steps']) == case['stepCount']
            assert len(record['tensors']) == case['tensorCount']
        if case['stoppedEOS']:
            assert not any(key.startswith('Decode') or key.startswith('Prefix') for key in tensors)
    for case in fixture['badPatches']:
        try:
            _authority.expectation44(base | case['patch'])
        except _authority.Fault as error:
            assert error.code == case['code'], case['id']
        else:
            raise AssertionError(case['id'])


_JSON_INT = int  # Bind the trusted built-in, not a caller-supplied converter.


def main():
    args = sys.argv[1:]
    # Keep assertion mode outside JSON fault handling: the owner runner supplies
    # no arguments, and an unexpected numerical fault must exit unsuccessfully.
    if not args or args == ['--self-check']:
        source_self_check()
        print('IV44 independent assertions complete')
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
            state = _authority.defaults44()
            result = _authority.encode(_authority.mathematics44(state)) if math_only else _authority.expectation44(state)
        else:
            raw = sys.stdin.read() if args[0] == '-' else args[0]
            try:
                state = json.loads(raw, parse_int=_integer, parse_constant=_constant, object_pairs_hook=_pairs)
            except (json.JSONDecodeError, ParseFault) as error:
                result = dict(status='unavailable', code='INVALID_INPUT', reason=str(error))
            else:
                result = _authority.encode(_authority.mathematics44(state)) if math_only else _authority.expectation44(state)
    except _authority.Fault as error:
        result = dict(status='unavailable', code=error.code, reason=str(error))
    print(json.dumps(result, allow_nan=False, ensure_ascii=True, separators=(',', ':')))


if __name__ == '__main__':
    main()
