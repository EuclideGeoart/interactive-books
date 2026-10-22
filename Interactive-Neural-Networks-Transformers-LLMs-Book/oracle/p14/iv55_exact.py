"""IV55 independent complete public/V3 CLI and explicit checks; ALL UNRUN.

Execution closure: this CLI + adjacent transfer_authority.py + READ-ONLY generic
oracle/p13/generalization_authority.py. No producer/canonical/NumPy/TS parser.
Queries call ZERO checks. Mutation hooks first verify the ACTUAL supplied input;
independent role projections select attacks, never replace the successful input.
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
    '_iv55_independent_transfer', Path(__file__).resolve().with_name('transfer_authority.py'))
_a = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_a)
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
        # Narrow builtin JSON parse boundary; no semantic/backend catch here.
        if isinstance(error, Fault):
            raise
        raise Fault('INVALID_INPUT', 'Malformed JSON.') from error


def verify_record(state, record):
    return _a.verify_public_record(state, record)


def verify_gradient(state, record, packet):
    return _a.verify_gradient_packet(state, record, packet)


def source_self_check():
    """Explicit declarations only; parameterized actual-producer hooks are separate."""
    assert __debug__, 'Assertions must be enabled.'
    path = Path(__file__).resolve().parents[2] / 'fixtures' / 'p14' / 'iv55.json'
    fixture = strict_json(path.read_text(encoding='utf-8'))
    _a.check_primitives()  # ONLY generic old54 primitive check edge.
    _a.check_raw_guards()  # OWN55, never old54's same-named routine.
    _a.check_mechanisms(fixture)
    _a.check_prior_scope()
    _a.check_public_schema(fixture)
    check_cli_contract()


def emit(report):
    print(json.dumps(report, ensure_ascii=True, allow_nan=False, separators=(',', ':')))


def failed(error):
    return dict(status='verification-failed', chapter='IV-55', code=error.code, reason=str(error))


def cli(args=None, *, verify=verify_record, gradient=verify_gradient,
        check=source_self_check, stdin=None):
    args = sys.argv[1:] if args is None else args
    if not args or args == ['--self-check']:
        check()  # Explicit checks and unknown errors stay OUTSIDE query catch.
        print('IV55 independent source checks complete')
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


def rejected(query):
    try:
        query()
    except Fault:
        return
    raise AssertionError('Intended mutation was accepted.')


def check_cli_contract():
    """Unrun injected CLI/check tests; no producer and no successful fixture substitute."""
    assert __debug__, 'Assertions must be enabled.'
    calls = []
    def no_checks():
        raise AssertionError('A query must call ZERO check functions.')
    def verify(state, record):
        calls.append(('verify', state, record))
        return dict(status='verified', scope='complete-ordered-public-record')
    def gradient(state, record, packet):
        calls.append(('gradient', state, record, packet))
        return dict(status='verified-gradient')
    for mode, source, status in (
        ('--verify', '{"state":{"eta":-0.0},"record":{}}', 'verified'),
        ('--gradient', '{"state":{"eta":-0.0},"record":{},"packet":{}}', 'verified-gradient')):
        for argument in (source, '-'):
            output = StringIO()
            with redirect_stdout(output):
                assert cli([mode, argument], verify=verify, gradient=gradient,
                           check=no_checks, stdin=lambda: source) == 0
            assert json.loads(output.getvalue())['status'] == status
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
    assert len(calls) == 4
    _a.bit_exact(strict_json('-0'), -0.0)
    explicit = []
    for args in ([], ['--self-check']):
        with redirect_stdout(StringIO()):
            assert cli(args, check=lambda: explicit.append('check')) == 0
    assert explicit == ['check', 'check']
    for mode, source in (('--verify', '{"state":{},"record":{}}'),
                         ('--gradient', '{"state":{},"record":{},"packet":{}}')):
        def known(*unused):
            raise Fault('QUERY_SENTINEL', 'Known query fault')
        output = StringIO()
        with redirect_stdout(output):
            assert cli([mode, source], verify=known, gradient=known, check=no_checks) == 1
        assert json.loads(output.getvalue())['code'] == 'QUERY_SENTINEL'
        for error_type in (RuntimeError, ValueError, TypeError, AssertionError):
            def unknown(*unused):
                raise error_type('Unknown semantic/observer/programming error sentinel')
            try:
                cli([mode, source], verify=unknown, gradient=unknown, check=no_checks)
            except error_type as error:
                assert str(error) == 'Unknown semantic/observer/programming error sentinel'
            else:
                raise AssertionError('Unknown query failure was swallowed.')
    def explicit_failure():
        raise Fault('CHECK_SENTINEL', 'Explicit checks must escape query catch.')
    for args in ([], ['--self-check']):
        try:
            cli(args, check=explicit_failure)
        except Fault as error:
            assert error.code == 'CHECK_SENTINEL'
        else:
            raise AssertionError('Explicit check fault was swallowed.')
    # Actual known unavailable binding is checked without manufacturing a defined record.
    request = '{"state":null,"record":{"status":"unavailable","code":"INVALID_INPUT","reason":"state must be a plain object."}}'
    for argument in (request, '-'):
        output = StringIO()
        with redirect_stdout(output):
            assert cli(['--verify', argument], check=no_checks, stdin=lambda: request) == 0
        report = json.loads(output.getvalue())
        assert report['status'] == 'verified-expected-fault'
        assert report['scope'] == 'complete-unavailable-record'
    rejected(lambda: verify_record(dict(_a.DEFAULT_STATE), {}))
    rejected(lambda: verify_gradient(dict(_a.DEFAULT_STATE), {}, None))


def nodes(value, path=()):
    yield path, value
    if type(value) is dict:
        for key, item in value.items():
            yield from nodes(item, path+(key,))
    elif type(value) is list:
        for index, item in enumerate(value):
            yield from nodes(item, path+(index,))


def leaf_paths(value, path=()):
    for location, item in nodes(value, path):
        if type(item) not in (dict, list):
            yield location


def at(value, path):
    for key in path:
        value = value[key]
    return value


def replaced(value, path, replacement):
    if not path:
        return deepcopy(replacement)
    result = deepcopy(value)
    parent = at(result, path[:-1])
    parent[path[-1]] = deepcopy(replacement)
    return result


def changed_leaf(value, path):
    old = at(value, path)
    replacement = (old+' changed' if type(old) is str else
                   True if type(old) in (int, float) else None if old is not None else False)
    return replaced(value, path, replacement)


def structural_mutations(value):
    for path, item in nodes(value):
        if type(item) is dict:
            for key in item:
                omitted = dict(item)
                del omitted[key]
                yield replaced(value, path, omitted)
            extra = dict(item)
            extra['unexpected'] = 0
            yield replaced(value, path, extra)
            if len(item) > 1:
                yield replaced(value, path, dict(reversed(list(item.items()))))
        elif type(item) is list:
            if item:
                yield replaced(value, path, item[:-1])
                if item[::-1] != item:
                    yield replaced(value, path, item[::-1])
            yield replaced(value, path, item+[None])


def check_tree_mutations(actual, query):
    for path in leaf_paths(actual):
        rejected(lambda: query(changed_leaf(actual, path)))
        old = at(actual, path)
        if type(old) in (int, float):
            # A finite numeric attack must fail as well as a bool/type attack.
            changed = 0.5 if old != 0.5 else 0.25
            rejected(lambda: query(replaced(actual, path, changed)))
    for changed in structural_mutations(actual):
        rejected(lambda: query(changed))


def check_zero_words(actual, roles, query):
    for path, expected in nodes(roles):
        if type(expected) is float and expected == 0.0:
            old = _a.binary64(at(actual, path))
            flipped = -0.0 if _a.word(old) == '0000000000000000' else 0.0
            rejected(lambda: query(replaced(actual, path, flipped)))


def check_record_mutations(state, actual_record):
    """ACTUAL defined or expected-fault producer root must verify BEFORE attacks."""
    assert __debug__, 'Assertions must be enabled.'
    verify_record(state, actual_record)
    query = lambda changed: verify_record(state, changed)
    check_tree_mutations(actual_record, query)
    # Projection supplies WORD roles only; it is never passed as the baseline input.
    roles = _a.expected_public(state)
    check_zero_words(actual_record, roles, query)
    if actual_record['status'] == 'defined':
        for index, step in enumerate(actual_record['steps']):
            for key, old in step['outputs'].items():
                changed = deepcopy(actual_record)
                replacement = 0.5 if old != 0.5 else 0.25
                changed['steps'][index]['outputs'][key] = replacement
                changed['outputs'][step['id']+'_'+key] = replacement
                rejected(lambda: query(changed))  # Coordinated false value AND alias.
    return dict(status='record-mutations-rejected', chapter='IV-55', scope='parameterized-actual-record')


def packet_word_roles(state, actual_packet):
    """Typed slots ONLY, after supplied packet verification; no producer substitute."""
    p = actual_packet
    cohort = int(p['cohort'])
    evidence, selected, saved = _a.scoped_state(state, cohort, int(p['stage']), int(p['coordinate']))
    roles = {key: _a.binary64(p[key]) for key in ('h', 'difference', 'denominator', 'central', 'gradient')}
    roles['weights'] = [_a.binary64(item) for item in p['weights']]
    roles['data'] = [[_a.binary64(item) for item in row] for row in p['data']]
    roles['dataSteps'] = _a.public_data(evidence['data'], 'v3Data')
    for name, prefix in (('plus', 'v3Plus'), ('minus', 'v3Minus')):
        weights = [_a.binary64(item) for item in p[name]['weights']]
        internal = _a.evaluate(weights, evidence['data'], selected['task'], selected['mask'], _a.SignedGraph(), prefix)
        evaluation, steps = _a.public_evaluation(internal, evidence['data'], selected['task'], prefix)
        roles[name] = dict(weights=weights, evaluation=evaluation, steps=steps)
    return roles


def check_v3_mutations(state, actual_record, actual_packet):
    """ACTUAL full central root and actual packet verify first; no generated baseline."""
    assert __debug__, 'Assertions must be enabled.'
    verify_gradient(state, actual_record, actual_packet)
    check_record_mutations(state, actual_record)
    query = lambda changed: verify_gradient(state, actual_record, changed)
    check_tree_mutations(actual_packet, query)
    check_zero_words(actual_packet, packet_word_roles(state, actual_packet), query)
    broken_root = deepcopy(actual_record)
    broken_root['steps'][0]['label'] += ' changed'
    for central, reason in ((broken_root, 'record.steps[0].label: literal differs.'),
                            (actual_record, 'V3 ordered packet fields differ.')):
        try:
            verify_gradient(state, central, None)
        except Fault as error:
            assert str(error) == reason
        else:
            raise AssertionError('Two-defect central/packet precedence case was accepted.')
    # Coherently forged packet copies AND endpoint returns must still bind central.
    for coordinate in range(4):
        changed = deepcopy(actual_packet)
        replacement = 0.5 if changed['weights'][coordinate] != 0.5 else 0.25
        changed['weights'][coordinate] = replacement
        for name in ('plus', 'minus'):
            changed[name]['weights'][coordinate] = replacement
            changed[name]['evaluation']['weights'][coordinate] = replacement
        rejected(lambda: query(changed))
    return dict(status='v3-mutations-rejected', chapter='IV-55', scope='parameterized-actual-packet')


if __name__ == '__main__':
    raise SystemExit(cli())
