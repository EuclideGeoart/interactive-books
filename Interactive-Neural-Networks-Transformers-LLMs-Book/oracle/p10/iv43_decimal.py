"""Independent IV43 CLI; SOURCE ONLY — every entry point remains UNRUN."""
from pathlib import Path
import importlib.util
import json
import sys

_spec = importlib.util.spec_from_file_location('_iv43_independent_tiny', Path(__file__).resolve().with_name('tiny_authority.py'))
_authority = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_authority)


def source_self_check():
    """Explicit owner invocation only; no import or normal-query self-check."""
    assert __debug__, 'Run deferred checks with -E and without -O.'
    _authority.self_check()
    fixture = json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p10/iv43.json').read_text())
    base = fixture['defaultState']
    for case in fixture['cases']:
        result = _authority.expectation(base | case['patch'])
        assert list(result) == ['status','outputs','steps','tensors','texts']
        assert result['outputs']['validCount'] == case['T']
        assert result['outputs']['classCount'] == case['V']
        if not case['patch']:
            assert len(result['steps']) == 159
    for case in fixture['badPatches']:
        try:
            _authority.expectation(base | case['patch'])
        except _authority.Fault as error:
            assert error.code == case['code'], case['id']
        else:
            raise AssertionError(case['id'])


_JSON_INT = int  # Bind the trusted built-in, not a caller-supplied converter.


def main():
    if len(sys.argv) == 1:
        source_self_check()
        print('IV43 independent authority assertions complete')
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
        args = sys.argv[1:]
        math_only = args[0] == '--math'
        if math_only:
            args = args[1:]
        if len(args) != 1:
            raise _authority.Fault('INVALID_INPUT', 'Use one complete JSON state or - for stdin; optional --math exposes independent internal values.')
        raw = sys.stdin.read() if args[0] == '-' else args[0]
        try:
            state = json.loads(raw, parse_int=_integer, parse_constant=_constant, object_pairs_hook=_pairs)
        except (json.JSONDecodeError, ParseFault) as error:
            result = dict(status='unavailable',code='INVALID_INPUT',reason=str(error))
        else:
            result = _authority.encode(_authority.mathematics(state)) if math_only else _authority.expectation(state)
    except _authority.Fault as error:
        result = dict(status='unavailable',code=error.code,reason=str(error))
    print(json.dumps(result,allow_nan=False,ensure_ascii=True,separators=(',',':')))


if __name__ == '__main__':
    main()
