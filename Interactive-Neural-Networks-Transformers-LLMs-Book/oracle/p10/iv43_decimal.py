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


def main():
    if len(sys.argv) == 1:
        source_self_check()
        print('IV43 independent authority assertions complete')
        return
    try:
        args = sys.argv[1:]
        math_only = args[0] == '--math'
        if math_only:
            args = args[1:]
        if len(args) != 1:
            raise _authority.Fault('INVALID_INPUT', 'Use one complete JSON state or - for stdin; optional --math exposes independent internal values.')
        state = json.loads(sys.stdin.read() if args[0] == '-' else args[0])
        result = _authority.encode(_authority.mathematics(state)) if math_only else _authority.expectation(state)
    except _authority.Fault as error:
        result = dict(status='unavailable',code=error.code,reason=str(error))
    except (ValueError,TypeError,OverflowError) as error:
        result = dict(status='unavailable',code='INVALID_INPUT',reason=str(error))
    print(json.dumps(result,allow_nan=False,ensure_ascii=True,separators=(',',':')))


if __name__ == '__main__':
    main()
