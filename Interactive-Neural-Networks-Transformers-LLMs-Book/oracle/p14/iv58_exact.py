"""Strict IV58 independent CLI; SOURCE ONLY, checks UNRUN.

--self-check is explicit and outside the query Fault catch. No generated baseline.
"""
import importlib.util
import json
from pathlib import Path
import sys

_AUTHORITY_PATH = Path(__file__).resolve().with_name('rubric_authority.py')
_AUTHORITY_NAME = '_book_iv_p14_rubric_authority'
if _AUTHORITY_NAME in sys.modules:
    authority = sys.modules[_AUTHORITY_NAME]
    if Path(authority.__file__).resolve() != _AUTHORITY_PATH:
        raise RuntimeError('IV58 authority module identity collision.')
else:
    _spec = importlib.util.spec_from_file_location(_AUTHORITY_NAME, _AUTHORITY_PATH)
    authority = importlib.util.module_from_spec(_spec)
    sys.modules[_AUTHORITY_NAME] = authority
    try:
        _spec.loader.exec_module(authority)
    except BaseException:
        del sys.modules[_AUTHORITY_NAME]
        raise

check_record_mutations = authority.check_record_mutations
check_v3_mutations = authority.check_v3_mutations


def _pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            raise authority.Fault('INVALID_JSON', 'Duplicate JSON object key: '+key)
        result[key] = value
    return result


def _constant(token):
    raise authority.Fault('INVALID_JSON', 'Non-JSON numeric constant: '+token)


def _integer(token):
    # Python's default JSON integer parser erases the WORD of literal -0.
    try:
        return -0.0 if token == '-0' else int(token)
    except ValueError as error:
        raise authority.Fault('INVALID_JSON', 'JSON integer token exceeds the parser limit.') from error


def load_json(source):
    try:
        return json.loads(source, object_pairs_hook=_pairs, parse_constant=_constant, parse_int=_integer)
    except json.JSONDecodeError as error:
        raise authority.Fault('INVALID_JSON', 'Malformed JSON.') from error


def _payload(value, keys):
    authority.require(type(value) is dict and set(value) == set(keys),
                      'Query requires exactly '+', '.join(keys)+'.', 'INVALID_QUERY')
    return value


def check_cli():
    """Explicit parser checks only, separate from actual-record mutation hooks."""
    if not __debug__:
        raise AssertionError('Assertions must be enabled.')
    parsed = load_json('{"scoreA00":-0,"w":-0.0,"tau":0}')
    assert authority.word(parsed['scoreA00']) == '8000000000000000'
    assert authority.word(parsed['w']) == '8000000000000000'
    assert authority.word(parsed['tau']) == '0000000000000000'
    assert type(load_json('10000000000000000000000000000000000000000')) is int
    for source in ('{', '{"x":0,"x":1}', '{"x":NaN}', '[Infinity]', '-Infinity', '9'*5000):
        try:
            load_json(source)
        except authority.Fault as error:
            assert error.code == 'INVALID_JSON'
        else:
            raise AssertionError('Invalid JSON admitted.')
    keys = ('state', 'record')
    assert _payload(dict(state={}, record=None), keys) == dict(state={}, record=None)
    for value in (None, [], {}, dict(state={}, record=None, extra=0)):
        try:
            _payload(value, keys)
        except authority.Fault as error:
            assert error.code == 'INVALID_QUERY'
        else:
            raise AssertionError('Invalid query shape admitted.')


def check_source_contract():
    """Explicit file-relative closure, declaring-module, code identity and arity checks."""
    if not __debug__:
        raise AssertionError('Assertions must be enabled.')
    assert sys.modules[_AUTHORITY_NAME] is authority
    assert sys.modules[authority._GENERIC_NAME] is authority._generic
    assert Path(authority.__file__).resolve() == _AUTHORITY_PATH
    generic_path = _AUTHORITY_PATH.parents[1] / 'p13' / 'generalization_authority.py'
    assert Path(authority._generic.__file__).resolve() == generic_path
    assert authority._GENERIC_PATH == generic_path
    assert check_record_mutations is authority.check_record_mutations
    assert check_v3_mutations is authority.check_v3_mutations
    for name in ('Fault', 'SemanticFault', 'require', 'binary64', 'word', 'fraction', 'rn', 'primitive', 'bit_exact'):
        assert getattr(authority, name) is getattr(authority._generic, name)
    for name, arity in (
        ('raw_state', 1), ('mechanisms', 1), ('_frame', 6), ('_helper_binding', 2), ('_texts', 1),
        ('_root_binding', 1), ('_fault_record', 1), ('verify_record', 2), ('_ordered', 3),
        ('_prove_default_weight', 6), ('verify_gradient', 3), ('_exact', 2), ('_hand_state', 1),
        ('check_hand_anchors', 1), ('check_rounded_cases', 1), ('check_raw_guards', 0),
        ('check_prior_default', 1), ('check_fault_anchors', 1), ('check_first', 1), ('_rejected', 1),
        ('_edit_copy', 3), ('_reject_edit', 4), ('check_record_mutations', 2), ('check_v3_mutations', 3)):
        function = getattr(authority, name)
        assert function.__module__ == _AUTHORITY_NAME and function.__globals__ is vars(authority)
        assert function.__code__.co_name == name and function.__code__.co_argcount == arity
        assert Path(function.__code__.co_filename).resolve() == _AUTHORITY_PATH
    for name, arity in (('__init__', 1), ('save', 5), ('op', 5), ('absolute', 3),
                        ('rank', 4), ('passes', 4), ('category', 3)):
        function = getattr(authority.Graph, name)
        assert function.__module__ == _AUTHORITY_NAME and function.__globals__ is vars(authority)
        assert function.__code__.co_name == name and function.__code__.co_argcount == arity
        assert Path(function.__code__.co_filename).resolve() == _AUTHORITY_PATH
    for name, arity in (('_pairs', 1), ('_constant', 1), ('_integer', 1), ('load_json', 1), ('_payload', 2),
                        ('check_cli', 0), ('check_source_contract', 0), ('check_cli_contract', 0), ('main', 1)):
        function = globals()[name]
        assert function.__module__ == __name__ and function.__globals__ is globals()
        assert function.__code__.co_name == name and function.__code__.co_argcount == arity
        assert Path(function.__code__.co_filename).resolve() == Path(__file__).resolve()
    for name, arity in (('require', 3), ('finite', 2), ('binary64', 2), ('word', 1), ('fraction', 1),
                        ('power_two', 1), ('nearest_even', 2), ('negative', 1), ('rn', 2),
                        ('primitive', 3), ('bit_exact', 3), ('check_primitives', 0)):
        function = getattr(authority._generic, name)
        assert function.__module__ == authority._GENERIC_NAME
        assert function.__globals__ is vars(authority._generic)
        assert function.__code__.co_name == name and function.__code__.co_argcount == arity
        assert Path(function.__code__.co_filename).resolve() == generic_path
    for name, arity in (('Fault', 3), ('SemanticFault', 4)):
        function = getattr(authority._generic, name).__init__
        assert function.__module__ == authority._GENERIC_NAME
        assert function.__globals__ is vars(authority._generic)
        assert function.__code__.co_name == '__init__' and function.__code__.co_argcount == arity
        assert Path(function.__code__.co_filename).resolve() == generic_path


def check_cli_contract():
    """Explicit dispatch/exit/identity checks; query paths must call zero check nodes."""
    from contextlib import redirect_stdout, redirect_stderr
    from io import StringIO
    from unittest.mock import patch
    if not __debug__:
        raise AssertionError('Assertions must be enabled.')
    calls = []
    def verify(state, record):
        calls.append(('verify', state, record))
        return dict(status='contract-only')
    def gradient(state, record, packet):
        calls.append(('gradient', state, record, packet))
        return dict(status='contract-only')
    def forbidden(*args, **kwargs):
        raise AssertionError('Normal query invoked an explicit check.')
    with patch.object(authority, 'verify_record', verify), patch.object(authority, 'verify_gradient', gradient), \
         patch.object(authority, 'check_first', forbidden), patch.object(authority._generic, 'check_primitives', forbidden), \
         patch.dict(globals(), check_cli=forbidden, check_source_contract=forbidden, check_cli_contract=forbidden):
        for mode, source, kind in (
            ('--verify', '{"state":-0,"record":null}', 'verify'),
            ('--gradient', '{"state":-0,"record":null,"packet":null}', 'gradient')):
            for carrier in (source, '-'):
                output = StringIO()
                with redirect_stdout(output), patch.object(sys, 'stdin', StringIO(source)):
                    assert main([mode, carrier]) == 0
                assert json.loads(output.getvalue()) == dict(status='contract-only')
                assert calls[-1][0] == kind and authority.word(calls[-1][1]) == '8000000000000000'
        for args in ([], ['--verify'], ['--gradient'], ['--unknown', '{}'], ['{}'], ['--self-check', '{}']):
            with redirect_stderr(StringIO()):
                assert main(args) == 2
        for mode in ('--verify', '--gradient'):
            for source in ('{', '{"state":0,"state":1}', '{}', '9'*5000):
                output = StringIO()
                with redirect_stdout(output):
                    assert main([mode, source]) == 1
                failure = json.loads(output.getvalue())
                assert list(failure) == ['status', 'chapter', 'code', 'reason']
                assert failure['status'] == 'verification-failed' and failure['chapter'] == 'IV-58'
    for mode, node, source in (
        ('--verify', 'verify_record', '{"state":{},"record":null}'),
        ('--gradient', 'verify_gradient', '{"state":{},"record":null,"packet":null}')):
        known = authority.Fault('EXPLICIT_KNOWN', 'known semantic failure')
        output = StringIO()
        with patch.object(authority, node, side_effect=known), redirect_stdout(output):
            assert main([mode, source]) == 1
        assert json.loads(output.getvalue())['code'] == 'EXPLICIT_KNOWN'
        for sentinel in (ValueError('unknown semantic'), RuntimeError('unknown identity'), OSError('resource')):
            with patch.object(authority, node, side_effect=sentinel):
                try:
                    main([mode, source])
                except Exception as error:
                    assert error is sentinel
                else:
                    raise AssertionError('Unknown query error swallowed.')
    sentinel = ValueError('unknown parser failure outside _integer')
    with patch.object(json, 'loads', side_effect=sentinel):
        try:
            main(['--verify', '{}'])
        except ValueError as error:
            assert error is sentinel
        else:
            raise AssertionError('Broad parser ValueError catch.')
    sentinel = authority.Fault('SELF_CHECK_FAILURE', 'explicit check must escape')
    with patch.object(authority, 'check_first', side_effect=sentinel):
        try:
            main(['--self-check'])
        except authority.Fault as error:
            assert error is sentinel
        else:
            raise AssertionError('Self-check failure swallowed.')


def main(argv=None):
    args = sys.argv[1:] if argv is None else argv
    if args == ['--self-check']:
        # Deliberately outside the query catch; assertion/fixture/resource failures escape.
        fixture_path = Path(__file__).resolve().parents[2] / 'fixtures' / 'p14' / 'iv58.json'
        fixture = load_json(fixture_path.read_text(encoding='utf-8'))
        authority.check_first(fixture)
        check_cli()
        check_source_contract()
        check_cli_contract()
        print(json.dumps(dict(status='checked-independent-mechanisms', chapter='IV-58'), allow_nan=False))
        return 0
    if len(args) != 2 or args[0] not in ('--verify', '--gradient'):
        print('usage: iv58_exact.py --verify JSON|- | --gradient JSON|- | --self-check', file=sys.stderr)
        return 2
    try:
        source = sys.stdin.read() if args[1] == '-' else args[1]
        value = load_json(source)
        if args[0] == '--verify':
            payload = _payload(value, ('state', 'record'))
            result = authority.verify_record(payload['state'], payload['record'])
        else:
            payload = _payload(value, ('state', 'record', 'packet'))
            result = authority.verify_gradient(payload['state'], payload['record'], payload['packet'])
    except authority.Fault as error:
        print(json.dumps(dict(status='verification-failed', chapter='IV-58',
                              code=error.code, reason=str(error)), allow_nan=False))
        return 1
    print(json.dumps(result, allow_nan=False))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
