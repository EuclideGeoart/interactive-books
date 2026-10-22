"""Strict IV59 oracle CLI; SOURCE ONLY, all execution UNRUN.

Queries never run self-checks. Complete adopted public records are admitted
with their own actual native leaves; no generated producer baseline is used.
"""
from pathlib import Path
import importlib.util
import json
import sys


def _authority_module():
    path = Path(__file__).resolve().with_name('decoder_authority.py')
    name = 'book_iv_oracle_p15_decoder_authority'
    if name in sys.modules:
        module = sys.modules[name]
        if module is None or not isinstance(getattr(module, '__file__', None), (str, Path)) or Path(module.__file__).resolve() != path:
            raise ImportError('IV59 authority module identity collision.')
        return module
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    try:
        spec.loader.exec_module(module)
    except BaseException:
        if sys.modules.get(name) is module:
            del sys.modules[name]
        raise
    return module


AUTHORITY = _authority_module()
Fault = AUTHORITY.Fault


def _pairs(items):
    result = {}
    for key, value in items:
        AUTHORITY.require(key not in result, 'Duplicate JSON object key '+key, 'INVALID_JSON')
        result[key] = value
    return result


def _constant(token):
    raise Fault('INVALID_JSON', 'Nonstandard JSON numeric token '+token)


def _integer(token):
    # Local lexical bound: never change the interpreter-wide integer digit limit.
    digits = token[1:] if token.startswith('-') else token
    AUTHORITY.require(len(digits) <= 309, 'JSON integer exceeds finite binary64 scope.', 'INVALID_JSON')
    if token == '-0':
        return -0.0
    value = int(token)
    AUTHORITY.require(abs(value) <= ((1 << 53)-1) << 971,
                      'JSON integer exceeds finite binary64 scope.', 'INVALID_JSON')
    return value


def _floating(token):
    value = float(token)
    AUTHORITY.require(-sys.float_info.max <= value <= sys.float_info.max,
                      'JSON number must be finite.', 'INVALID_JSON')
    return value


def read_json(source):
    # Resource and programmer failures are not query faults.
    try:
        return json.loads(source, object_pairs_hook=_pairs, parse_constant=_constant,
                          parse_int=_integer, parse_float=_floating)
    except json.JSONDecodeError as error:
        raise Fault('INVALID_JSON', str(error)) from error


def failure(error):
    return dict(status='verification-failed', chapter='IV-59', code=error.code, reason=str(error))


def verify_request(request):
    AUTHORITY.require(type(request) is dict and set(request) == {'state', 'record'},
                      'Provide exactly {state,record}.', 'INVALID_REQUEST')
    return AUTHORITY.verify(request['state'], request['record'])


def main(argv):
    if argv == ['--self-check']:
        # Deliberately OUTSIDE the known-query-fault catch, also under python -O.
        if not __debug__:
            raise RuntimeError('IV59 self-checks require assertions; remove -O.')
        fixture_path = Path(__file__).resolve().parents[2] / 'fixtures' / 'p15' / 'iv59.json'
        AUTHORITY.self_check(read_json(fixture_path.read_text(encoding='utf-8')))
        check_cli_contract()
        check_loader_identity()
        print('IV59 explicit independent reference, guard, CLI and binding-source checks complete; supplied actual records require separate owner checks.')
        return 0
    if len(argv) != 2 or argv[0] != '--verify':
        print('Usage: iv59_exact.py --verify JSON|- | --self-check', file=sys.stderr)
        return 2
    try:
        payload = sys.stdin.read() if argv[1] == '-' else argv[1]
        report = verify_request(read_json(payload))
    except Fault as error:
        print(json.dumps(failure(error), allow_nan=False))
        return 1
    print(json.dumps(report, allow_nan=False))
    return 0


def check_cli_contract():
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    import contextlib
    import io
    assert AUTHORITY.word(read_json('-0')) == '8000000000000000'
    assert AUTHORITY.word(read_json('-0.0')) == '8000000000000000'
    assert read_json('1') == 1
    for source in ('{"a":1,"a":2}', 'NaN', 'Infinity', '-Infinity', '1e9999', '9'*5000, '{'):
        try:
            read_json(source)
        except Fault as error:
            assert error.code == 'INVALID_JSON'
        else:
            raise AssertionError('Strict JSON parser admitted '+source[:30])
    with contextlib.redirect_stderr(io.StringIO()):
        assert main([]) == main(['--verify']) == main(['--unknown', '{}']) == 2
    for request in ({}, dict(state={}, record={}, extra=0), []):
        try:
            verify_request(request)
        except Fault as error:
            assert error.code == 'INVALID_REQUEST'
        else:
            raise AssertionError('Malformed request envelope was admitted.')
    marker = RuntimeError('IV59 CLI unknown identity marker')
    original_verify, original_check = AUTHORITY.verify, AUTHORITY.self_check
    def unknown(*args):
        raise marker
    try:
        AUTHORITY.verify = unknown
        try:
            main(['--verify', '{"state":{},"record":{}}'])
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError('Unknown query exception was swallowed.')
        AUTHORITY.self_check = unknown
        try:
            main(['--self-check'])
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError('Explicit self-check error entered the query catch.')
    finally:
        AUTHORITY.verify, AUTHORITY.self_check = original_verify, original_check
    expected = dict(status='unavailable', code='INVALID_INPUT', reason='state must have exactly '+', '.join(AUTHORITY.FIELDS)+' as own fields.')
    report = verify_request(dict(state={}, record=expected))
    assert list(report) == ['status', 'chapter', 'scope', 'code']
    assert report['status'] == 'verified-expected-fault'
    assert list(failure(Fault('SAMPLE', 'reason'))) == ['status', 'chapter', 'code', 'reason']
    # Ordinary valid/fault queries do not invoke any explicit check entry.
    AUTHORITY.self_check = unknown
    try:
        verify_request(dict(state={}, record=expected))
    finally:
        AUTHORITY.self_check = original_check


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    name = 'book_iv_oracle_p15_decoder_authority'
    original = sys.modules.get(name)
    saved_spec = importlib.util.spec_from_file_location
    marker = MemoryError('IV59 authority-loader identity marker')
    class FailingLoader:
        def create_module(self, spec):
            return None
        def exec_module(self, module):
            raise marker
    try:
        sys.modules[name] = None
        try:
            _authority_module()
        except ImportError:
            pass
        else:
            raise AssertionError('Cached authority collision was admitted.')
        sys.modules.pop(name, None)
        importlib.util.spec_from_file_location = lambda key, path: importlib.util.spec_from_loader(key, FailingLoader())
        try:
            _authority_module()
        except MemoryError as error:
            assert error is marker
        else:
            raise AssertionError('Unknown loader exception was swallowed.')
        assert name not in sys.modules
    finally:
        importlib.util.spec_from_file_location = saved_spec
        if original is None:
            sys.modules.pop(name, None)
        else:
            sys.modules[name] = original
    assert _authority_module() is AUTHORITY


if __name__ == '__main__':
    raise SystemExit(main(sys.argv[1:]))
