"""IV61 strict source-only authority entry. All execution/checks UNRUN.

CLI --verify JSON|- (or stdin with --verify alone), explicit --self-check.
No canonical/producer import, generated numerical public baseline or hidden check.
"""
from pathlib import Path
import importlib.util
import json
import sys


def _authority():
    base = Path(__file__).resolve().parents[1]
    paths = {
        'book_iv_oracle_p15_grouped_authority': base / 'p15' / 'grouped_authority.py',
        'book_iv_oracle_p15_decoder_authority': base / 'p15' / 'decoder_authority.py',
        'book_iv_oracle_p13_generalization_authority': base / 'p13' / 'generalization_authority.py',
    }
    before = {name: sys.modules[name] for name in paths if name in sys.modules}
    for name, path in paths.items():
        if name in before:
            module = before[name]
            if module is None or not isinstance(getattr(module, '__file__', None), (str, Path)) or Path(module.__file__).resolve() != path:
                raise ImportError('IV61 authority module identity collision: '+name)
    name = 'book_iv_oracle_p15_grouped_authority'
    if name in before:
        if any(key not in before for key in paths):
            raise ImportError('IV61 authority cache closure is incomplete.')
        return before[name]
    staged = {}
    try:
        for key in reversed(paths):
            if key in before:
                continue
            spec = importlib.util.spec_from_file_location(key, paths[key])
            module = importlib.util.module_from_spec(spec)
            staged[key] = module
            sys.modules[key] = module
            spec.loader.exec_module(module)
        for key, path in paths.items():
            loaded = sys.modules.get(key)
            if loaded is not (before[key] if key in before else staged[key]) or loaded is None or not isinstance(getattr(loaded, '__file__', None), (str, Path)) or Path(loaded.__file__).resolve() != path:
                raise ImportError('IV61 authority module identity collision: '+key)
    except BaseException:
        for key, owned in staged.items():
            if sys.modules.get(key) is owned:
                sys.modules.pop(key, None)
        raise
    return sys.modules[name]


_AUTHORITY = _authority()
Fault, require = _AUTHORITY.Fault, _AUTHORITY.require


def verify(state, record):
    """Ordinary require-based grading stays active under optimized Python."""
    return _AUTHORITY.verify(state, record)


def check_whole_binding(state, record):
    """Explicit supplied-baseline hook, no generated numerical public baseline."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    return _AUTHORITY.check_whole_binding(state, record)


def check_public_mutation(state, record, mutate):
    """Explicit baseline-FIRST hook with caller-owned mutation callback."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    return _AUTHORITY.check_public_mutation(state, record, mutate)


def _integer(token):
    # Bound locally before int(); never alter the process-global digit limit.
    require(len(token.lstrip('-')) <= 309, 'JSON integer exceeds 309 decimal digits.', 'INVALID_INPUT')
    value = int(token)
    require(-sys.float_info.max <= value <= sys.float_info.max, 'JSON number must be finite.', 'NONFINITE')
    return -0.0 if token == '-0' else value


def _number(token):
    value = float(token)
    require(-sys.float_info.max <= value <= sys.float_info.max, 'JSON number must be finite.', 'NONFINITE')
    return value


def _constant(token):
    raise Fault('NONFINITE', 'Nonfinite JSON constant '+token+' is forbidden.')


def _object(items):
    result = {}
    for key, value in items:
        require(key not in result, 'Duplicate JSON key '+key, 'INVALID_INPUT')
        result[key] = value
    return result


def _request(payload):
    value = json.loads(payload, parse_int=_integer, parse_float=_number,
                       parse_constant=_constant, object_pairs_hook=_object)
    require(type(value) is dict and list(value) == ['state', 'record'],
            'Verification requires exactly ordered state and record.', 'INVALID_INPUT')
    return value


def _failure(code, reason):
    return dict(status='verification-failed', chapter='IV-61', code=code, reason=reason)


def check_cli():
    """Strict ordered argv/stdin protocol, reports, local309digits and identity."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    import io
    for argv in ([], ['--unknown'], ['--verify', '{}', '{}'], ['--self-check', '{}']):
        require(main(argv, io.StringIO(''), io.StringIO(), io.StringIO()) == 2, 'CLI misuse must exit 2.')
    _AUTHORITY.bit_exact(_request('{"state":{},"record":{"zero":-0}}')['record']['zero'], -0.0)
    long_value = '1'+'0'*308
    require(_request('{"state":{},"record":'+long_value+'}')['record'] == int(long_value), 'Finite309-digit integer must survive parsing.')
    _AUTHORITY._expect_fault('INVALID_INPUT', lambda: _request('{"state":{},"record":'+'9'*310+'}'))
    _AUTHORITY._expect_fault('INVALID_INPUT', lambda: _request('{"state":{},"state":{},"record":{}}'))
    _AUTHORITY._expect_fault('INVALID_INPUT', lambda: _request('{"record":{},"state":{}}'))
    for token in ('NaN', 'Infinity', '-Infinity', '1e999', '9'*309):
        _AUTHORITY._expect_fault('NONFINITE', lambda token=token: _request('{"state":{},"record":'+token+'}'))
    payload = json.dumps(dict(state=dict(helper='DEFAULT_IV61'), record=dict(_AUTHORITY.DEFAULT_STATE)))
    for argv, stdin in ((['--verify', payload], ''), (['--verify'], payload), (['--verify', '-'], payload)):
        output, errors = io.StringIO(), io.StringIO()
        require(main(argv, io.StringIO(stdin), output, errors) == 0, 'Complete literal helper must verify.')
        _AUTHORITY.bit_exact(json.loads(output.getvalue()), dict(status='verified-helper', chapter='IV-61', scope='complete-ordered-public-helper', helper='DEFAULT_IV61'))
        require(errors.getvalue() == '', 'Successful query must not emit stderr.')
    for broken in ('{}', '{', '{"state":{},"record":{}}'):
        output = io.StringIO()
        require(main(['--verify', broken], io.StringIO(''), output, io.StringIO()) == 1, 'Known query failures must exit1.')
        result = json.loads(output.getvalue())
        require(list(result) == ['status','chapter','code','reason'] and result['status'] == 'verification-failed' and result['chapter'] == 'IV-61', 'Exact failure4 envelope required.')
    calls = []
    _AUTHORITY._expect_fault('INVALID_WITNESS', lambda: check_public_mutation(dict(_AUTHORITY.DEFAULT_STATE), {}, lambda value: calls.append(value)))
    require(calls == [], 'Invalid baseline must refuse BEFORE callback.')
    _AUTHORITY._expect_fault('INVALID_WITNESS', lambda: check_whole_binding(dict(_AUTHORITY.DEFAULT_STATE), {}))
    original = _AUTHORITY.verify
    for sentinel in (RuntimeError('unknown verification failure'), MemoryError('resource verification failure')):
        def unknown(state, record):
            """Explicit unknown-error injection; direct optimized entry refuses."""
            if not __debug__:
                raise RuntimeError('IV61 explicit checks require non-optimized mode.')
            raise sentinel
        _AUTHORITY.verify = unknown
        try:
            try:
                main(['--verify', payload], io.StringIO(''), io.StringIO(), io.StringIO())
            except (RuntimeError, MemoryError) as error:
                require(error is sentinel, 'Unknown/resource failure must preserve identity.')
            else:
                raise AssertionError('Unknown failure was swallowed.')
        finally:
            _AUTHORITY.verify = original


def check_loader_identity():
    """Known file cache, collision, owned rollback and unowned identity source."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    from types import SimpleNamespace
    names = ('book_iv_oracle_p15_grouped_authority', 'book_iv_oracle_p15_decoder_authority',
             'book_iv_oracle_p13_generalization_authority')
    saved = {key: sys.modules[key] for key in names}
    require(_authority() is _AUTHORITY, 'Same-file cache must preserve module identity.')
    for name in names:
        for invalid in (None, SimpleNamespace(__file__='/iv61/wrong-file.py')):
            sys.modules[name] = invalid
            try:
                try:
                    _authority()
                except ImportError:
                    pass
                else:
                    raise AssertionError('Cache collision accepted.')
                require(sys.modules[name] is invalid, 'Preexisting collision must remain unchanged.')
            finally:
                sys.modules[name] = saved[name]
    del sys.modules[names[1]]
    try:
        try:
            _authority()
        except ImportError:
            pass
        else:
            raise AssertionError('Incomplete cached closure accepted.')
    finally:
        sys.modules[names[1]] = saved[names[1]]
    spec_original = importlib.util.spec_from_file_location
    sentinel = RuntimeError('unknown loader failure')
    replacement = SimpleNamespace(__file__='/iv61/unowned-incumbent.py')
    class BrokenLoader:
        def create_module(self, spec):
            """Explicit loader injection."""
            if not __debug__:
                raise RuntimeError('IV61 explicit checks require non-optimized mode.')
            return None
        def exec_module(self, module):
            """Preserve an unexpected object at this transaction's own key."""
            if not __debug__:
                raise RuntimeError('IV61 explicit checks require non-optimized mode.')
            sys.modules[names[0]] = replacement
            raise sentinel
    def broken_spec(name, path):
        """Explicit loader injection."""
        if not __debug__:
            raise RuntimeError('IV61 explicit checks require non-optimized mode.')
        return importlib.util.spec_from_loader(name, BrokenLoader(), origin=str(path))
    del sys.modules[names[0]]
    importlib.util.spec_from_file_location = broken_spec
    try:
        try:
            _authority()
        except RuntimeError as error:
            require(error is sentinel, 'Loader must preserve unknown error identity.')
        else:
            raise AssertionError('Broken loader unexpectedly succeeded.')
        require(sys.modules[names[0]] is replacement, 'Rollback must preserve unexpected incumbent.')
        require(all(sys.modules[key] is saved[key] for key in names[1:]), 'Existing dependencies must retain identity.')
    finally:
        importlib.util.spec_from_file_location = spec_original
        sys.modules.update(saved)
    _AUTHORITY._check_loader_transactions(_authority, {key: Path(saved[key].__file__).resolve() for key in names})


def self_check():
    """Explicit sources; full numerical mutation needs a supplied actual baseline."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    fixture_path = Path(__file__).resolve().parents[2] / 'fixtures' / 'p15' / 'iv61.json'
    fixture = json.loads(fixture_path.read_text(encoding='utf-8'))
    _AUTHORITY.self_check(fixture)
    check_cli()
    check_loader_identity()
    return 'IV61 explicit checks completed; numerical public baselines supplied separately.'


def main(argv=None, stdin=None, stdout=None, stderr=None):
    argv = sys.argv[1:] if argv is None else argv
    stdin = sys.stdin if stdin is None else stdin
    stdout = sys.stdout if stdout is None else stdout
    stderr = sys.stderr if stderr is None else stderr
    if argv == ['--self-check']:
        print(self_check(), file=stdout)
        return 0
    if not argv or argv[0] != '--verify' or len(argv) not in (1, 2):
        print('Usage: iv61_exact.py --verify [JSON|-] | --self-check', file=stderr)
        return 2
    payload = stdin.read() if len(argv) == 1 or argv[1] == '-' else argv[1]
    try:
        request = _request(payload)
        result = verify(request['state'], request['record'])
    except Fault as error:
        print(json.dumps(_failure(error.code, str(error)), allow_nan=False, ensure_ascii=False), file=stdout)
        return 1
    except json.JSONDecodeError as error:
        print(json.dumps(_failure('INVALID_INPUT', str(error)), allow_nan=False, ensure_ascii=False), file=stdout)
        return 1
    print(json.dumps(result, allow_nan=False, ensure_ascii=False), file=stdout)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
