"""IV56 independent public/V3 CLI/check source. ALL execution UNRUN.

Exactly four project files: this file, lora_authority.py, readonly
transfer_authority.py and readonly p13/generalization_authority.py. Queries
execute ZERO checks. Complete public/V3 binding uses independent factor evidence
and the adopted actual inventory. Explicit checks and supplied-input hooks are separate.
"""
from copy import deepcopy
from contextlib import redirect_stdout
from io import StringIO
import importlib.util
import json
import math
from pathlib import Path
import sys

_SPEC = importlib.util.spec_from_file_location(
    '_iv56_independent_lora', Path(__file__).resolve().with_name('lora_authority.py'))
_a = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_a)  # Definitions only; no query/check on import.
Fault = _a.Fault


def strict_json(source):
    def pairs(items):
        result = {}
        for key, value in items:
            _a.require(key not in result, 'Duplicate JSON key: '+key, 'INVALID_INPUT')
            result[key] = value
        return result
    def constant(value):
        raise Fault('INVALID_INPUT', 'Non-JSON constant: '+value)
    def finite_float(text):
        value = float(text)
        _a.require(math.isfinite(value), 'Nonfinite JSON number.', 'INVALID_INPUT')
        return value
    try:
        return json.loads(source, object_pairs_hook=pairs, parse_constant=constant,
                          parse_float=finite_float,
                          parse_int=lambda text: -0.0 if text == '-0' else int(text))
    except (json.JSONDecodeError, ValueError, RecursionError) as error:
        # Parser errors only; semantic calls never occur inside this boundary.
        if isinstance(error, Fault):
            raise
        raise Fault('INVALID_INPUT', 'Malformed JSON.') from error


def verify_record(state, record):
    return _a.verify_public_record(state, record)


def verify_gradient(state, record, packet):
    return _a.verify_gradient_packet(state, record, packet)


def source_self_check():
    """Explicit own56 checks only; supplied-input mutation hooks remain separate."""
    assert __debug__, 'Assertions must be enabled.'
    fixture_path = Path(__file__).resolve().parents[2] / 'fixtures' / 'p14' / 'iv56.json'
    fixture = strict_json(fixture_path.read_text(encoding='utf-8'))
    check_source_identity()
    _a.check_primitives()  # SAME readonly generic54 declaration; no task aggregator.
    _a.check_raw_guards()
    _a.check_helper_guards()
    _a.check_hand_anchors(fixture)
    _a.check_stall_and_words()
    _a.check_rank_counterexample(fixture)
    _a.check_prior_mechanisms(fixture)
    _a.check_public_schema(fixture)
    check_cli_contract()


def check_source_identity():
    """Identity declarations only; no module discovery or secondary loads."""
    assert __debug__, 'Assertions must be enabled.'
    assert _a._t._GENERIC is _a._g
    assert _a.SignedGraph is _a._t.SignedGraph is _a._g.SignedGraph
    assert Fault is _a.Fault is _a._t.Fault is _a._g.Fault
    assert _a.check_primitives is _a._t.check_primitives is _a._g.check_primitives
    assert _a.check_primitives.__module__ == _a._g.__name__
    assert _a.check_raw_guards.__module__ == _a.__name__
    assert _a.check_helper_guards.__module__ == _a.__name__
    assert _a.check_public_schema.__module__ == _a.__name__
    assert _a.expected_public.__module__ == _a.__name__
    assert _a.verify_public_record.__module__ == _a.__name__
    assert _a.verify_gradient_packet.__module__ == _a.__name__
    assert check_record_mutations.__module__ == __name__
    assert check_v3_mutations.__module__ == __name__
    assert _a.loraState is _a.lora_state
    assert _a.evaluateLora is _a.evaluate_lora
    assert _a.loraSGD is _a.lora_sgd


def emit(report):
    print(json.dumps(report, ensure_ascii=True, allow_nan=False, separators=(',', ':')))


def failed(error):
    return dict(status='verification-failed', chapter='IV-56', code=error.code, reason=str(error))


def cli(args=None, *, verify=verify_record, gradient=verify_gradient,
        check=source_self_check, stdin=None):
    args = sys.argv[1:] if args is None else args
    if not args or args == ['--self-check']:
        check()  # Explicit checks are OUTSIDE the query Fault catch.
        print('IV56 independent source checks complete')
        return 0
    if len(args) != 2 or args[0] not in ('--verify', '--gradient'):
        emit(failed(Fault('INVALID_INPUT', 'Use --verify JSON|- or --gradient JSON|- or --self-check.')))
        return 2
    try:
        source = (sys.stdin.read() if stdin is None else stdin()) if args[1] == '-' else args[1]
        request = strict_json(source)
        fields = {'state', 'record'} if args[0] == '--verify' else {'state', 'record', 'packet'}
        _a.require(type(request) is dict and set(request) == fields,
                   'Query requires exactly '+', '.join(sorted(fields))+'.', 'INVALID_INPUT')
        report = (verify(request['state'], request['record']) if args[0] == '--verify'
                  else gradient(request['state'], request['record'], request['packet']))
    except Fault as error:
        emit(failed(error))
        return 1
    emit(report)
    return 0


def rejection(query):
    try:
        query()
    except Fault as error:
        return error
    raise AssertionError('Intended mutation was accepted.')


def check_cli_contract():
    """Injected transport checks, not authority-generated producer baselines."""
    assert __debug__, 'Assertions must be enabled.'
    calls = []
    def no_checks():
        raise AssertionError('Query executed an implicit check.')
    def verify(state, record):
        calls.append(('verify', state, record))
        return dict(status='transport-sentinel')
    def gradient(state, record, packet):
        calls.append(('gradient', state, record, packet))
        return dict(status='transport-sentinel')
    for mode, source in (('--verify', '{"state":{"eta":-0.0},"record":{}}'),
                         ('--gradient', '{"state":{"eta":-0.0},"record":{},"packet":{}}')):
        for argument in (source, '-'):
            output = StringIO()
            with redirect_stdout(output):
                assert cli([mode, argument], verify=verify, gradient=gradient,
                           check=no_checks, stdin=lambda: source) == 0
            assert json.loads(output.getvalue())['status'] == 'transport-sentinel'
            _a.bit_exact(calls[-1][1]['eta'], -0.0)
    assert len(calls) == 4
    for source in ('{', '[]', '{"state":{},"state":{},"record":{}}',
                   '{"state":NaN,"record":{}}', '{"state":1e999,"record":{}}',
                   '{"state":{},"record":{},"extra":0}', '{"state":{}}'):
        with redirect_stdout(StringIO()):
            assert cli(['--verify', source], verify=verify, gradient=gradient, check=no_checks) == 1
    for source in ('{"state":{},"record":{}}', '{"state":{},"record":{},"packet":{},"extra":0}'):
        with redirect_stdout(StringIO()):
            assert cli(['--gradient', source], verify=verify, gradient=gradient, check=no_checks) == 1
    assert len(calls) == 4
    for args in (['--verify'], ['--gradient'], ['--unknown', '{}'], ['--verify', '{}', '{}']):
        with redirect_stdout(StringIO()):
            assert cli(args, verify=verify, gradient=gradient, check=no_checks) == 2
    _a.bit_exact(strict_json('-0'), -0.0)
    explicit = []
    for args in ([], ['--self-check']):
        with redirect_stdout(StringIO()):
            assert cli(args, check=lambda: explicit.append('check')) == 0
    assert explicit == ['check', 'check']
    for mode, source in (('--verify', '{"state":{},"record":{}}'),
                         ('--gradient', '{"state":{},"record":{},"packet":{}}')):
        def known(*unused):
            raise Fault('QUERY_SENTINEL', 'Known query failure')
        output = StringIO()
        with redirect_stdout(output):
            assert cli([mode, source], verify=known, gradient=known, check=no_checks) == 1
        assert json.loads(output.getvalue())['code'] == 'QUERY_SENTINEL'
        for error_type in (RuntimeError, ValueError, TypeError, AssertionError, MemoryError, OSError, RecursionError):
            def unknown(*unused):
                raise error_type('Unknown semantic failure')
            try:
                cli([mode, source], verify=unknown, gradient=unknown, check=no_checks)
            except error_type as error:
                assert str(error) == 'Unknown semantic failure'
            else:
                raise AssertionError('Unknown query error was swallowed.')
        output = StringIO()
        with redirect_stdout(output):
            # Invalid supplied state cannot masquerade as a successful record.
            assert cli([mode, source], check=no_checks) == 1
        assert json.loads(output.getvalue())['code'] == 'INVALID_WITNESS'
    def explicit_failure():
        raise Fault('CHECK_SENTINEL', 'Explicit check failure')
    for args in ([], ['--self-check']):
        try:
            cli(args, check=explicit_failure)
        except Fault as error:
            assert error.code == 'CHECK_SENTINEL'
        else:
            raise AssertionError('Explicit check failure was swallowed.')


def nodes(value, path=()):
    yield path, value
    if type(value) is dict:
        for key, item in value.items():
            yield from nodes(item, path+(key,))
    elif type(value) is list:
        for index, item in enumerate(value):
            yield from nodes(item, path+(index,))


def at(value, path):
    for key in path:
        value = value[key]
    return value


def replaced(value, path, replacement):
    result = deepcopy(value)
    if not path:
        return deepcopy(replacement)
    at(result, path[:-1])[path[-1]] = deepcopy(replacement)
    return result


def check_tree_mutations(actual, query):
    """Every supplied leaf/container, including prose, metadata and copy aliases."""
    for path, item in nodes(actual):
        if type(item) in (dict, list):
            for malformed in (None, [] if type(item) is dict else {}):
                rejection(lambda: query(replaced(actual, path, malformed)))
        if type(item) is dict:
            for key in item:
                omitted = dict(item)
                del omitted[key]
                rejection(lambda: query(replaced(actual, path, omitted)))
            extra = dict(item, unexpected=0)
            rejection(lambda: query(replaced(actual, path, extra)))
            if len(item) > 1:
                rejection(lambda: query(replaced(actual, path, dict(reversed(list(item.items()))))))
        elif type(item) is list:
            rejection(lambda: query(replaced(actual, path, item+[None])))
            if item:
                rejection(lambda: query(replaced(actual, path, item[:-1])))
                try:
                    _a.bit_exact(item[::-1], item, 'mutation-order')
                except Fault:
                    rejection(lambda: query(replaced(actual, path, item[::-1])))
        else:
            changed = item+' changed' if type(item) is str else True if type(item) in (int, float) else None
            rejection(lambda: query(replaced(actual, path, changed)))
            if type(item) in (int, float):
                changed = 0.5 if item != 0.5 else 0.25
                rejection(lambda: query(replaced(actual, path, changed)))


def check_zero_words(actual, expected_roles, query):
    for path, expected in nodes(expected_roles):
        if type(expected) is float and expected == 0.0:
            old = _a.binary64(at(actual, path))
            flipped = -0.0 if _a.word(old) == '0000000000000000' else 0.0
            rejection(lambda: query(replaced(actual, path, flipped)))


def check_record_mutations(state, actual_record):
    """Verify SUPPLIED actual successful root FIRST; never generate its baseline."""
    assert __debug__, 'Assertions must be enabled.'
    verify_record(state, actual_record)
    query = lambda changed: verify_record(state, changed)
    check_tree_mutations(actual_record, query)
    # Expected projection supplies types/WORD roles only, never baseline input.
    check_zero_words(actual_record, _a.expected_public(state), query)
    if actual_record['status'] == 'defined':
        check_coordinated_copies(actual_record, _a.expected_public(state), query)
        for index, step in enumerate(actual_record['steps']):
            for key, old in step['outputs'].items():
                changed = deepcopy(actual_record)
                value = 0.5 if old != 0.5 else 0.25
                changed['steps'][index]['outputs'][key] = value
                changed['outputs'][step['id']+'_'+key] = value
                rejection(lambda: query(changed))
    return dict(status='record-mutations-rejected', chapter='IV-56', scope='supplied-actual-record')


def check_coordinated_copies(actual, roles, query):
    """Change every equal WORD copy together; internal agreement cannot certify it."""
    groups = {}
    for path, expected in nodes(roles):
        if type(expected) is float:
            groups.setdefault(_a.word(expected), []).append(path)
    for paths in groups.values():
        changed = deepcopy(actual)
        old = _a.binary64(at(actual, paths[0]))
        replacement = 0.5 if old != 0.5 else 0.25
        for path in paths:
            at(changed, path[:-1])[path[-1]] = replacement
        rejection(lambda: query(changed))


def check_v3_mutations(state, actual_record, actual_packet):
    """SUPPLIED whole central/packet FIRST; every nested endpoint WORD role."""
    assert __debug__, 'Assertions must be enabled.'
    verify_gradient(state, actual_record, actual_packet)
    check_record_mutations(state, actual_record)
    query = lambda changed: verify_gradient(state, actual_record, changed)
    check_tree_mutations(actual_packet, query)
    # Roles ONLY after the actual producer input succeeded, never a baseline.
    roles = _a.expected_gradient_packet(state, actual_record, actual_packet)
    check_zero_words(actual_packet, roles, query)
    check_coordinated_copies(actual_packet, roles, query)
    broken = deepcopy(actual_record)
    broken['steps'][0]['label'] += ' changed'
    for central, reason in ((broken, 'record.steps[0].label: literal differs.'),
                            (actual_record, 'V3 ordered packet fields differ.')):
        error = rejection(lambda: verify_gradient(state, central, None))
        assert str(error) == reason  # Central diagnostic precedes packet schema.
    for factor in ('A', 'B'):
        for coordinate, old in enumerate(actual_packet[factor]):
            changed = deepcopy(actual_packet)
            value = 0.5 if old != 0.5 else 0.25
            changed[factor][coordinate] = value
            for name in ('plus', 'minus'):
                changed[name][factor][coordinate] = value
                changed[name]['evaluation'][factor][coordinate] = value
            rejection(lambda: query(changed))
    # Central JSON may legitimately spell +0 as integer 0. Verify that input,
    # then attack ALL endpoint/copy WORD zeros using expected float roles.
    integer_central = deepcopy(actual_record)
    central_roles = _a.expected_public(state)
    for path, role in nodes(central_roles):
        if type(role) is float and _a.word(role) == '0000000000000000':
            at(integer_central, path[:-1])[path[-1]] = 0
    verify_gradient(state, integer_central, actual_packet)
    check_zero_words(actual_packet, roles,
                     lambda changed: verify_gradient(state, integer_central, changed))
    return dict(status='first-v3-mutations-rejected', chapter='IV-56',
                scope='supplied-actual-packet; complete-central-and-endpoint-records')


if __name__ == '__main__':
    raise SystemExit(cli())
