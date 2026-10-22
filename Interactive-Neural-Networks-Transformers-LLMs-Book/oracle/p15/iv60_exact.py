"""Strict IV60 independent authority entry. SOURCE ONLY; ALL checks UNRUN.

--verify JSON|- accepts exactly {state,record}. --self-check is explicit only.
Complete adopted root/helper bindings; known query failures exit 1.
"""
from pathlib import Path
from types import ModuleType
import importlib.util
import json
import sys


def _authority():
    path = Path(__file__).resolve().with_name('variants_authority.py')
    name = 'book_iv_oracle_p15_variants_authority'
    if name in sys.modules:
        module = sys.modules[name]
        if not isinstance(module, ModuleType) or not isinstance(getattr(module, '__file__', None), (str, Path)) or Path(module.__file__).resolve() != path:
            raise ImportError('IV60 authority module identity collision.')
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


def _decode(source, authority):
    def integer(token):
        digits = token[1:] if token.startswith('-') else token
        authority.require(len(digits) <= 309, 'JSON integer exceeds the local digit budget.', 'INVALID_JSON')
        return -0.0 if token == '-0' else int(token)
    def real(token):
        value = float(token)
        authority.require(-sys.float_info.max <= value <= sys.float_info.max,
                          'JSON numbers must be finite.', 'INVALID_JSON')
        return value
    def constant(token):
        raise authority.Fault('INVALID_JSON', 'Nonfinite JSON constant '+token+' is forbidden.')
    def pairs(entries):
        result = {}
        for key, value in entries:
            authority.require(key not in result, 'Duplicate JSON key '+key+'.', 'INVALID_JSON')
            result[key] = value
        return result
    try:
        value = json.loads(source, parse_int=integer, parse_float=real,
                           parse_constant=constant, object_pairs_hook=pairs)
    except json.JSONDecodeError as error:
        raise authority.Fault('INVALID_JSON', str(error)) from error
    authority.require(type(value) is dict and set(value) == {'state', 'record'},
                      'Verification requires exactly {state,record}.', 'INVALID_REQUEST')
    return value


def main(argv=None):
    args = list(sys.argv[1:] if argv is None else argv)
    if args == ['--self-check']:
        # Deliberately OUTSIDE the known-query-fault catch.
        if not __debug__:
            raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
        authority = _authority()
        report = authority.self_check()
        check_cli()
        check_cli_protocol()
        check_loader_identity()
        print(json.dumps(report, allow_nan=False, separators=(',', ':')))
        return 0
    if len(args) != 2 or args[0] != '--verify':
        print('usage: iv60_exact.py --verify JSON|- | --self-check', file=sys.stderr)
        return 2
    authority = _authority()
    try:
        source = sys.stdin.read() if args[1] == '-' else args[1]
        packet = _decode(source, authority)
        report = authority.verify(packet['state'], packet['record'])
    except authority.Fault as error:
        report = dict(status='verification-failed', chapter='IV-60', code=error.code, reason=str(error))
        code = 1
    else:
        code = 0
    print(json.dumps(report, allow_nan=False, separators=(',', ':')))
    return code


def check_cli():
    """Deferred in-process strict parser/CLI checks; no public baseline generated."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    from contextlib import redirect_stdout, redirect_stderr
    from io import StringIO
    from unittest.mock import patch
    authority = _authority()
    for source, expected in (
        ('{"state":{},"record":{},"extra":0}', 'INVALID_REQUEST'),
        ('{"state":{},"state":{},"record":{}}', 'INVALID_JSON'),
        ('{"state":{"nested":NaN},"record":{}}', 'INVALID_JSON'),
        ('{"state":{},"record":{"x":1e999}}', 'INVALID_JSON'),
        ('{"state":', 'INVALID_JSON'),
        ('{"state":'+('1'*310)+',"record":{}}', 'INVALID_JSON')):
        try:
            _decode(source, authority)
        except authority.Fault as error:
            authority.require(error.code == expected, 'Strict JSON failure code differs.')
        else:
            raise AssertionError('Invalid query JSON accepted.')
    packet = _decode('{"state":{"x":-0,"y":-0.0},"record":{}}', authority)
    authority.require(authority.word(packet['state']['x']) == '8000000000000000' and
                      authority.word(packet['state']['y']) == '8000000000000000', 'JSON erased negative zero.')
    for args in ([], ['--verify'], ['--self-check', 'extra'], ['--unknown'], ['--verify', '{}', 'extra']):
        with redirect_stderr(StringIO()), redirect_stdout(StringIO()):
            authority.require(main(args) == 2, 'CLI misuse must exit 2.')
    with redirect_stdout(StringIO()) as output:
        authority.require(main(['--verify', '{"state":{},"record":{}}']) == 1, 'Mismatched complete query must exit 1.')
    report = json.loads(output.getvalue())
    authority.require(list(report) == ['status', 'chapter', 'code', 'reason'] and
                      report['status'] == 'verification-failed' and report['chapter'] == 'IV-60' and
                      report['code'] == 'INVALID_WITNESS', 'Known query failure must have exactly four fields.')
    sentinel = RuntimeError('unknown query identity')
    with patch.object(authority, 'verify', side_effect=sentinel):
        try:
            main(['--verify', '{"state":{},"record":{}}'])
        except RuntimeError as error:
            authority.require(error is sentinel, 'Unknown query error identity changed.')
        else:
            raise AssertionError('Unknown query error swallowed.')
    resource = MemoryError('resource identity')
    with patch.object(authority, 'verify', side_effect=resource):
        try:
            main(['--verify', '{"state":{},"record":{}}'])
        except MemoryError as error:
            authority.require(error is resource, 'Resource error identity changed.')
        else:
            raise AssertionError('Resource error swallowed.')
    # Ordinary queries invoke neither CLI nor authority explicit checks.
    with patch.object(authority, 'self_check', side_effect=AssertionError('hidden self-check')):
        with redirect_stdout(StringIO()):
            authority.require(main(['--verify', '{"state":{},"record":{}}']) == 1, 'Ordinary query changed.')
    # Explicit check faults are not turned into query JSON verdicts.
    failure = authority.Fault('CHECK_FAILURE', 'explicit check failure')
    with patch.object(authority, 'self_check', side_effect=failure):
        try:
            main(['--self-check'])
        except authority.Fault as error:
            authority.require(error is failure, 'Explicit check error identity changed.')
        else:
            raise AssertionError('Explicit check failure caught as query fault.')


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    from importlib.machinery import ModuleSpec
    from unittest.mock import patch
    authority = _authority()
    name = 'book_iv_oracle_p15_variants_authority'
    authority.require(_authority() is authority, 'IV60 authority identity is not cached.')
    base = Path(__file__).resolve().parent
    actual = (Path(__file__).resolve(), Path(authority.__file__).resolve(),
              Path(authority._GENERIC.__file__).resolve(), Path(authority._GENERIC._GENERIC.__file__).resolve())
    expected = (base/'iv60_exact.py', base/'variants_authority.py', base/'decoder_authority.py',
                base.parent/'p13'/'generalization_authority.py')
    authority.require(actual == expected and len(set(actual)) == 4, 'IV60 project closure identities differ.')
    # Fresh import delta measures project files; it does not execute any task.
    with patch.dict(sys.modules):
        for cached in (name, 'book_iv_oracle_p15_decoder_authority', 'book_iv_oracle_p13_generalization_authority'):
            del sys.modules[cached]
        before = set(sys.modules)
        fresh = _authority()
        project_files = {Path(__file__).resolve()}
        for imported in set(sys.modules)-before:
            module = sys.modules[imported]
            filename = getattr(module, '__file__', None)
            if isinstance(filename, (str, Path)):
                path = Path(filename).resolve()
                if path.is_relative_to(base.parent.parent):
                    project_files.add(path)
            authority.require(imported != 'numpy' and not imported.startswith('numpy.'), 'NumPy entered oracle closure.')
        authority.require(project_files == set(expected), 'Fresh oracle import has an unexpected project closure.')
        authority.require(fresh is not authority, 'Fresh loader check did not reload the authority.')
    for collision in (None, ModuleType('wrong')):
        with patch.dict(sys.modules, {name: collision}):
            try:
                _authority()
            except ImportError:
                pass
            else:
                raise AssertionError('Cached authority collision accepted.')
    sentinel = RuntimeError('unknown authority load identity')
    class BrokenLoader:
        def create_module(self, spec):
            return None

        def exec_module(self, module):
            raise sentinel
    with patch.dict(sys.modules):
        del sys.modules[name]
        spec = ModuleSpec(name, BrokenLoader(), origin=str(base/'variants_authority.py'))
        with patch.object(importlib.util, 'spec_from_file_location', return_value=spec):
            try:
                _authority()
            except RuntimeError as error:
                authority.require(error is sentinel, 'Unknown authority load identity changed.')
            else:
                raise AssertionError('Unknown authority load failure swallowed.')
        authority.require(name not in sys.modules, 'Failed authority cache entry was not rolled back.')


def check_cli_protocol():
    """Literal fault/trace protocol and parser identities; explicit source only."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    from contextlib import redirect_stdout
    from io import StringIO
    from unittest.mock import patch
    authority = _authority()
    query = {'state': None, 'record': {'status': 'unavailable', 'code': 'INVALID_INPUT', 'reason': 'state must be a plain object.'}}
    with redirect_stdout(StringIO()) as output:
        authority.require(main(['--verify', json.dumps(query)]) == 0, 'Complete known fault must verify.')
    authority.bit_exact(json.loads(output.getvalue()), dict(status='verified-expected-fault', chapter='IV-60', scope='complete-unavailable-record', code='INVALID_INPUT'))
    query = {'state': {'helper': 'variantTrace', 'calls': []}, 'record': {'outputs': {}, 'steps': []}}
    with patch.object(sys, 'stdin', StringIO(json.dumps(query))), redirect_stdout(StringIO()) as output:
        authority.require(main(['--verify', '-']) == 0, 'Strict stdin helper query failed.')
    authority.bit_exact(json.loads(output.getvalue()), dict(status='verified-helper', chapter='IV-60', scope='complete-ordered-public-helper', helper='variantTrace'))
    query = {'state': {'helper': 'variantState', 'value': None}, 'record': {'error': {'code': 'INVALID_INPUT', 'reason': 'state must be a plain object.'}}}
    with redirect_stdout(StringIO()) as output:
        authority.require(main(['--verify', json.dumps(query)]) == 0, 'Captured helper fault must verify.')
    authority.bit_exact(json.loads(output.getvalue()), dict(status='verified-expected-helper-fault', chapter='IV-60', scope='complete-captured-helper-fault', code='INVALID_INPUT'))
    packet = _decode('{"state":{"n":'+('1'*309)+'},"record":{}}', authority)
    authority.require(type(packet['state']['n']) is int, '309-digit integer was prematurely converted.')
    # Parser programmer/resource errors are not mislabeled INVALID_JSON.
    for marker in (RuntimeError('parser identity'), MemoryError('parser resource identity')):
        with patch.object(json, 'loads', side_effect=marker):
            try:
                main(['--verify', '{}'])
            except (RuntimeError, MemoryError) as caught:
                authority.require(caught is marker, 'Parser unknown/resource identity changed.')
            else:
                raise AssertionError('Parser unknown/resource failure was swallowed.')


def check_cli_binding(state, record):
    """Supplied complete actual baseline FIRST; exercise both transport forms."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    authority = _authority()
    expected = authority.check_whole_binding(state, record)
    from contextlib import redirect_stdout
    from io import StringIO
    from unittest.mock import patch
    source = json.dumps(dict(state=state, record=record), allow_nan=False)
    with redirect_stdout(StringIO()) as output:
        authority.require(main(['--verify', source]) == 0, 'Complete actual argv packet did not verify.')
    authority.bit_exact(json.loads(output.getvalue()), expected)
    with patch.object(sys, 'stdin', StringIO(source)), redirect_stdout(StringIO()) as output:
        authority.require(main(['--verify', '-']) == 0, 'Complete actual stdin packet did not verify.')
    authority.bit_exact(json.loads(output.getvalue()), expected)
    return expected


if __name__ == '__main__':
    raise SystemExit(main())
