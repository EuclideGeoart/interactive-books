"""Strict independent IV62 entry. SOURCE ONLY; every check UNRUN.

Usage: --verify '{"state":...,"record":...}' (or --verify -), --self-check.
No args/misuse exit 2. Complete adopted reports; known verification failure JSON1.
"""
from pathlib import Path
import importlib.util
import json
import sys


def _authority_module():
    """Exact four-project-file closure, with identity-scoped staged rollback."""
    root = Path(__file__).resolve().parents[1]
    sources = (
        ('book_iv_oracle_p13_generalization_authority', root / 'p13' / 'generalization_authority.py'),
        ('book_iv_oracle_p15_decoder_authority', root / 'p15' / 'decoder_authority.py'),
        ('book_iv_oracle_p15_moe_authority', root / 'p15' / 'moe_authority.py'),
    )
    created = []
    try:
        modules = []
        for name, path in sources:
            if name in sys.modules:
                module = sys.modules[name]
                location = getattr(module, '__file__', None)
                if not isinstance(location, (str, Path)) or Path(location).resolve() != path:
                    raise ImportError('IV62 entry identity collision: '+name)
            else:
                spec = importlib.util.spec_from_file_location(name, path)
                if spec is None or spec.loader is None:
                    raise ImportError('IV62 entry loader unavailable: '+name)
                module = importlib.util.module_from_spec(spec)
                if name in sys.modules:
                    raise ImportError('IV62 entry identity appeared before staging: '+name)
                sys.modules[name] = module
                created.append((name, module))
                spec.loader.exec_module(module)
                if sys.modules.get(name) is not module:
                    raise ImportError('IV62 entry identity replaced: '+name)
            modules.append(module)
        if modules[1]._GENERIC is not modules[0] or modules[2]._SUPPORT is not modules[1]:
            raise ImportError('IV62 entry dependency identity differs.')
        return modules[2]
    except BaseException:
        for name, module in reversed(created):
            if sys.modules.get(name) is module:
                del sys.modules[name]
        raise


_AUTHORITY = _authority_module()


class CliUsage(ValueError):
    """Strict CLI syntax/data fault; unrelated exceptions retain identity."""


def _number(token):
    result = float(token)
    if not -sys.float_info.max <= result <= sys.float_info.max:
        raise CliUsage('JSON numbers must be finite binary64, including integer spellings.')
    return result


def _integer(token):
    """Local integer-spelling bound before conversion; no global int setting."""
    digits = token[1:] if token[:1] in ('-', '+') else token
    if len(digits) > 309:
        raise CliUsage('JSON integer spellings may contain at most 309 digits.')
    return _number(token)


def _pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            raise CliUsage('Duplicate JSON key: '+key)
        result[key] = value
    return result


def _constant(token):
    raise CliUsage('Nonstandard JSON numeric constant: '+token)


def _request(source):
    try:
        value = json.loads(source, object_pairs_hook=_pairs, parse_float=_number,
                           parse_int=_integer, parse_constant=_constant)
    except json.JSONDecodeError as error:
        raise CliUsage('A single strict JSON request is required.') from error
    if type(value) is not dict or set(value) != {'state', 'record'}:
        raise CliUsage('--verify requires exactly state and record.')
    return value


def _query(request):
    return _AUTHORITY.verify(request['state'], request['record'])


def run():
    args = sys.argv[1:]
    if args == ['--self-check']:
        self_check()
        print('IV62 explicit self-check completed.', file=sys.stderr)
        return 0
    if len(args) != 2 or args[0] != '--verify':
        print('Usage: iv62_exact.py --verify JSON|- | --self-check', file=sys.stderr)
        return 2
    try:
        source = sys.stdin.read() if args[1] == '-' else args[1]
        request = _request(source)
    except CliUsage as error:
        print(str(error), file=sys.stderr)
        return 2
    try:
        report = _query(request)
    except _AUTHORITY.Fault as error:
        report = dict(status='verification-failed', chapter='IV-62', code=error.code, reason=str(error))
        print(json.dumps(report, allow_nan=False, separators=(',', ':')))
        return 1
    print(json.dumps(report, allow_nan=False, separators=(',', ':')))
    return 0


def _expect_usage(source):
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    try:
        _request(source)
    except CliUsage:
        return
    raise AssertionError('Invalid CLI request admitted.')


def check_strict_cli():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    for source in ('', '{}', '[]', '{"state":{},"record":{},"extra":0}',
                   '{"state":{},"state":{},"record":{}}',
                   '{"state":{"x":0,"x":1},"record":{}}',
                   '{"state":{},"record":NaN}', '{"state":{},"record":Infinity}',
                   '{"state":{},"record":-Infinity}', '{"state":{},"record":1e309}',
                   '{"state":{},"record":-1e309}',
                   '{"state":{},"record":'+('9'*309)+'}',
                   '{"state":{},"record":{}} {}'):
        _expect_usage(source)
    for spelling in ('-0', '-0.0', '-0e0'):
        request = _request('{"state":{},"record":'+spelling+'}')
        assert _AUTHORITY.word(request['record']) == '8000000000000000'
    import contextlib
    import io
    saved_args, saved_stdin = sys.argv, sys.stdin
    try:
        for args in ([], ['--verify'], ['--unknown'], ['--self-check', 'extra'],
                     ['--verify', '{}'], ['--verify', '{}', 'extra']):
            sys.argv = ['iv62_exact.py']+args
            with contextlib.redirect_stderr(io.StringIO()):
                assert run() == 2
        sys.argv = ['iv62_exact.py', '--verify', '-']
        sys.stdin = io.StringIO('{"state":{},"record":{}}')
        stdout, stderr = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            assert run() == 1
        report = json.loads(stdout.getvalue())
        assert list(report) == ['status', 'chapter', 'code', 'reason']
        assert report['status'] == 'verification-failed' and report['chapter'] == 'IV-62'
        assert stderr.getvalue() == ''
        sys.stdin = io.StringIO('{"state":{},"record":{"status":"unavailable","code":"INVALID_INPUT","reason":"state must have exactly topK, capacity, x00, x01, x10, x11, x20, x21, r0, r1, r2, b0, b1, b2, e0, e1, e2 as own fields."}}')
        stdout = io.StringIO()
        with contextlib.redirect_stdout(stdout):
            assert run() == 0
        report = json.loads(stdout.getvalue())
        assert list(report) == ['status', 'chapter', 'scope', 'code']
        assert report['status'] == 'verified-expected-fault' and report['code'] == 'INVALID_INPUT'
    finally:
        sys.argv, sys.stdin = saved_args, saved_stdin


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    names = ('book_iv_oracle_p13_generalization_authority',
             'book_iv_oracle_p15_decoder_authority', 'book_iv_oracle_p15_moe_authority')
    missing = object()
    originals = {name: sys.modules.get(name, missing) for name in names}
    saved_spec = importlib.util.spec_from_file_location
    marker = RuntimeError('IV62 entry loader marker')
    replacement, mode = object(), 'rollback'
    class Loader:
        def __init__(self, name):
            if not __debug__:
                raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
            self.name = name
        def create_module(self, spec):
            if not __debug__:
                raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
            if mode == 'prestage' and self.name == target and phase.startswith('create'):
                sys.modules[self.name] = incumbent
                if phase == 'create-raise':
                    raise marker
            return None
        def exec_module(self, module):
            if not __debug__:
                raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
            if self.name == names[1]:
                module._GENERIC = sys.modules[names[0]]
            if self.name == names[2]:
                if mode == 'replacement':
                    sys.modules[self.name] = replacement
                raise marker
    def staged_spec(name, path):
        if not __debug__:
            raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
        spec = saved_spec(name, path)
        spec.loader = Loader(name)
        if mode == 'prestage' and name == target and phase.startswith('spec'):
            sys.modules[name] = incumbent
            if phase == 'spec-raise':
                raise marker
        return spec
    try:
        sys.modules[names[0]] = None
        try:
            _authority_module()
        except ImportError:
            pass
        else:
            raise AssertionError('Unknown cached identity admitted.')
        assert sys.modules[names[0]] is None
        importlib.util.spec_from_file_location = staged_spec
        for mode in ('rollback', 'replacement', 'reused'):
            for name in names:
                sys.modules.pop(name, None)
            if mode == 'reused':
                sys.modules[names[0]] = _AUTHORITY._SUPPORT._GENERIC
                sys.modules[names[1]] = _AUTHORITY._SUPPORT
            try:
                _authority_module()
            except RuntimeError as error:
                assert error is marker
            else:
                raise AssertionError('Unknown loader exception swallowed.')
            for name in names[:2]:
                if mode == 'reused':
                    assert sys.modules[name] is originals[name]
                else:
                    assert name not in sys.modules
            if mode == 'replacement':
                assert sys.modules[names[2]] is replacement
            else:
                assert names[2] not in sys.modules
        mode = 'prestage'
        for target in names:
            for incumbent in (None, replacement):
                for phase in ('spec', 'create', 'spec-raise', 'create-raise'):
                    for name in names:
                        sys.modules.pop(name, None)
                    try:
                        _authority_module()
                    except ImportError as error:
                        assert not phase.endswith('-raise')
                        assert 'appeared before staging' in str(error)
                    except RuntimeError as error:
                        assert phase.endswith('-raise') and error is marker
                    else:
                        raise AssertionError('Prestage incumbent overwritten.')
                    assert target in sys.modules and sys.modules[target] is incumbent
                    assert all(name == target or name not in sys.modules for name in names)
    finally:
        importlib.util.spec_from_file_location = saved_spec
        for name, module in originals.items():
            if module is missing:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = module


def check_integer_guard():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    saved_number = globals()['_number']
    touched = []
    marker = RuntimeError('IV62 integer conversion marker')
    def unexpected_conversion(token):
        if not __debug__:
            raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
        touched.append(token)
        raise marker
    try:
        globals()['_number'] = unexpected_conversion
        for token in ('1'+'0'*309, '-1'+'0'*309):
            try:
                _integer(token)
            except CliUsage:
                pass
            else:
                raise AssertionError('Overlong integer spelling admitted.')
        assert touched == []
    finally:
        globals()['_number'] = saved_number
    assert _integer('1'+'0'*308) == 1e308
    assert _AUTHORITY.word(_integer('-0')) == '8000000000000000'


def check_query_identity():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    saved_verify, saved_args = _AUTHORITY.verify, sys.argv
    marker = RuntimeError('IV62 unknown query marker')
    def unknown(state, record):
        if not __debug__:
            raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
        raise marker
    try:
        _AUTHORITY.verify = unknown
        try:
            _query(dict(state={}, record={}))
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError('Unknown query exception swallowed.')
        sys.argv = ['iv62_exact.py', '--verify', '{"state":{},"record":{}}']
        try:
            run()
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError('Unknown CLI exception swallowed.')
    finally:
        _AUTHORITY.verify, sys.argv = saved_verify, saved_args


def self_check():
    if not __debug__:
        raise RuntimeError('IV62 explicit checks require assertions; remove -O.')
    check_integer_guard()
    check_strict_cli()
    check_loader_identity()
    check_query_identity()
    _AUTHORITY.self_check()


if __name__ == '__main__':
    raise SystemExit(run())
