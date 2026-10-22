"""IV-57 complete independent CLI/check SOURCE; every check UNRUN.

Three project modules: this file, preference_authority.py, and readonly
p13/generalization_authority.py (generic primitives/check_primitives ONLY).
_pydecimal is external stdlib. No producer/canonical imports or public baseline
fabrication. Ordinary imports/queries execute ZERO checks. Mutation hooks
require SUPPLIED actual complete producer captures and verify those FIRST.
"""
from copy import deepcopy
from contextlib import redirect_stdout, redirect_stderr
from io import StringIO
import importlib.util
import json
from pathlib import Path
import struct
import sys
from unittest.mock import patch

_authority_name = 'oracle.p14.preference_authority'
_authority_path = Path(__file__).resolve().with_name('preference_authority.py')
authority = sys.modules.get(_authority_name)
if authority is None:
    _authority_spec = importlib.util.spec_from_file_location(_authority_name, _authority_path)
    if _authority_spec is None or _authority_spec.loader is None:
        raise ImportError('Cannot load the file-relative IV57 authority.')
    authority = importlib.util.module_from_spec(_authority_spec)
    sys.modules[_authority_name] = authority
    try:
        _authority_spec.loader.exec_module(authority)
    except BaseException:
        del sys.modules[_authority_name]
        raise
elif Path(authority.__file__).resolve() != _authority_path:
    raise ImportError('IV57 authority module identity resolves to another file.')


def _expect_fault(action, code=None):
    try:
        action()
    except authority.Fault as error:
        assert code is None or error.code == code
        return error
    raise AssertionError('Expected declared '+str(code)+' fault.')


def _word_step(value, count):
    """Exact ordered-key neighbor, including the asymmetric grid around one."""
    key = authority.ordered_key(value)+count
    assert 0 <= key < 1 << 64
    bits = key ^ (1 << 63) if key >> 63 else ((1 << 64)-1) ^ key
    return authority.operand(struct.unpack('>d', bits.to_bytes(8, 'big'))[0], 'word-step')


def _internal_reference_case(state, ids):
    """Analytic-fed INTERNAL mechanism evidence, NEVER an actual public baseline.

    These internal leaves are not native observations, are not saved as fixtures,
    and never enter public verifiers or supplied-baseline mutation hooks.
    """
    raw = authority.raw_state(state)
    chosen, rejected = ('A', 'B') if raw['preferred'] == 0 else ('B', 'A')
    d_policy = authority.primitive('-', raw['policy'+chosen], raw['policy'+rejected])
    d_reference = authority.primitive('-', raw['reference'+chosen], raw['reference'+rejected])
    delta = authority.primitive('-', d_policy, d_reference)
    margin = authority.primitive('*', raw['beta'], delta)
    argument = authority.rn(-abs(authority.fraction(margin)), True)
    inputs = [raw[key] for key in authority.FIELDS[:4]]+[argument]
    records = [dict(id=ids[index], kind='exp', input=value,
                    output=authority.reference_word('exp', value))
               for index, value in enumerate(inputs)]
    t = records[4]['output']
    records.append(dict(id=ids[5], kind='log1p', input=t,
                        output=authority.reference_word('log1p', t)))
    return authority.replay(raw, records, ids)


def check_source_identity():
    """Exact existing nodes, declaring modules, arities, file and class identity."""
    assert __debug__, 'Assertions must be enabled.'
    assert sys.modules[_authority_name] is authority
    assert Path(authority.__file__).resolve() == _authority_path
    generic = authority._generic
    assert sys.modules['oracle.p13.generalization_authority'] is generic
    assert Path(generic.__file__).resolve() == authority._generic_path
    for name in ('Fault', 'word', 'fraction', 'negative', 'primitive', 'rn', 'bit_exact', 'check_primitives'):
        assert getattr(authority, name) is getattr(generic, name)
        assert getattr(authority, name).__module__ == generic.__name__
    assert authority.dec is sys.modules['_pydecimal']
    assert authority.dec.__spec__.name == '_pydecimal'
    assert Path(authority.dec.__file__).name == '_pydecimal.py'
    assert generic.check_primitives.__code__.co_argcount == 0
    for name, arity in (('raw_state', 1), ('operand', 2), ('reference_interval', 2),
                        ('isolate_reference', 2), ('reference_word', 2), ('admit_native', 4),
                        ('replay', 3), ('prove_default_pair', 5), ('verify_record', 2),
                        ('verify_gradient', 3), ('native_ids', 1)):
        node = getattr(authority, name)
        assert node.__module__ == authority.__name__
        assert node.__code__.co_argcount == arity
        assert Path(node.__code__.co_filename).resolve() == _authority_path
    for name, arity in (('self_check', 0), ('main', 1), ('strict_json', 1),
                        ('check_source_identity', 0), ('check_raw_guards', 0),
                        ('check_elementary_contract', 0), ('check_helper_guards', 0),
                        ('check_hand_cases', 1), ('check_public_schema', 0),
                        ('check_default_pair', 0), ('check_cli_contract', 0),
                        ('check_record_mutations', 2), ('check_v3_mutations', 3)):
        node = globals()[name]
        assert node.__module__ == __name__
        assert node.__code__.co_argcount == arity
        assert Path(node.__code__.co_filename).resolve() == Path(__file__).resolve()


def check_raw_guards():
    assert __debug__, 'Assertions must be enabled.'
    fixture = _fixture()
    for case in fixture['invalidRaw']:
        error = _expect_fault(lambda: authority.raw_state(case['state']), case['code'])
        assert (error.field, error.stage) == (case['field'], case['stage'])
        assert str(error) == case['reason']
        unavailable = dict(status='unavailable', code=case['code'], reason=case['reason'])
        report = authority.verify_record(case['state'], unavailable)
        assert report == dict(status='verified-expected-fault', chapter='IV-57',
                              scope='complete-unavailable-record', code=case['code'])
        bad = dict(unavailable, reason=case['reason']+' changed')
        _expect_fault(lambda: authority.verify_record(case['state'], bad), 'INVALID_WITNESS')
    for state in (None, [], True, 1, 'state'):
        error = _expect_fault(lambda: authority.raw_state(state), 'INVALID_INPUT')
        assert str(error) == 'state must be a plain object.'
    for key in authority.FIELDS:
        for value in (True, False, None, '1', float('inf'), float('-inf'), float('nan')):
            raw = dict(authority.DEFAULT_STATE)
            raw[key] = value
            error = _expect_fault(lambda: authority.raw_state(raw), 'NONFINITE')
            assert str(error) == key+' must be an actual finite number.'
    raw = dict(authority.DEFAULT_STATE, policyA=10**1000, beta=float('inf'))
    error = _expect_fault(lambda: authority.raw_state(raw), 'NONFINITE')
    assert error.field == 'beta'
    raw['beta'] = 1.0
    error = _expect_fault(lambda: authority.raw_state(raw), 'INVALID_INPUT')
    assert error.field == 'policyA'
    for key in ('preferred', 'beta'):
        raw = dict(authority.DEFAULT_STATE)
        raw[key] = 10**1000
        _expect_fault(lambda: authority.raw_state(raw), 'INVALID_INPUT')
    label = authority.raw_state(dict(authority.DEFAULT_STATE, preferred=-0.0, beta=-0.0))
    assert label['preferred'] == 0
    assert authority.word(label['beta']) == '8000000000000000'


def check_elementary_contract():
    assert __debug__, 'Assertions must be enabled.'
    one = authority.Q(1)
    assert authority.word_distance(1.0, _word_step(1.0, -1)) == 1
    assert authority.fraction(_word_step(1.0, -1)) == one-authority.Q(1, 1 << 53)
    assert authority.fraction(_word_step(1.0, 1)) == one+authority.Q(1, 1 << 52)
    _expect_fault(lambda: authority.isolate_reference(one, one+authority.Q(1, 1 << 52)),
                  'INCONCLUSIVE_REFERENCE')
    for zero in (0.0, -0.0):
        record = dict(id='zero', kind='exp', input=zero, output=1.0)
        assert authority.admit_native(record, 'zero', 'exp', zero) == 1.0
        for steps in (-4, -1, 1, 4):
            record['output'] = _word_step(1.0, steps)
            _expect_fault(lambda: authority.admit_native(record, 'zero', 'exp', zero), 'INVALID_WITNESS')
    # +/-cap4 and +/-5, including an exp reference rounding to binade boundary1.
    tiny = authority.rn(-authority.Q(1, 1 << 1074))
    for kind, argument in (('exp', -1.0), ('exp', tiny), ('log1p', 1.0)):
        reference = authority.reference_word(kind, argument)
        for steps in (-5, -4, 4, 5):
            output = _word_step(reference, steps)
            assert authority.word_distance(output, reference) == abs(steps)
            record = dict(id='primitiveCheck', kind=kind, input=argument, output=output)
            if abs(steps) == 4:
                authority.bit_exact(authority.admit_native(record, 'primitiveCheck', kind, argument), output)
            else:
                _expect_fault(lambda: authority.admit_native(record, 'primitiveCheck', kind, argument), 'INVALID_WITNESS')
    lower, upper = authority.reference_interval('log1p', 1.0)
    assert authority.Q(56, 81) < lower < upper < authority.Q(1123, 1620)
    x = authority.Q(1, 1 << 57)
    lower, upper = authority.reference_interval('log1p', authority.rn(x))
    assert x-x*x/2 < lower < upper < x
    assert authority.word(authority.reference_word('exp', tiny)) == authority.word(1.0)
    _expect_fault(lambda: authority.reference_word('exp', -29.0), 'INVALID_WITNESS')
    _expect_fault(lambda: authority.reference_word('log1p', 0.0), 'INVALID_WITNESS')
    record = dict(id='argumentCheck', kind='exp', input=0.0, output=1.0)
    _expect_fault(lambda: authority.admit_native(record, 'argumentCheck', 'exp', -0.0), 'INVALID_WITNESS')
    _expect_fault(lambda: authority.admit_native(record, 'otherID', 'exp', 0.0), 'INVALID_WITNESS')
    _expect_fault(lambda: authority.admit_native(record, 'argumentCheck', 'log1p', 0.0), 'INVALID_WITNESS')
    for field in ('input', 'output'):
        for value in (True, '1', None, 10**1000, float('inf'), float('nan')):
            bad = dict(record)
            bad[field] = value
            _expect_fault(lambda: authority.admit_native(bad, 'argumentCheck', 'exp', 0.0), 'NONFINITE')


def check_helper_guards():
    assert __debug__, 'Assertions must be enabled.'
    ids = authority.native_ids('pair')
    evidence = _internal_reference_case(authority.DEFAULT_STATE, ids)
    graph = authority.Replay(evidence['elementary'], ids)
    for bad in (True, '1', None, 10**1000, float('inf'), float('nan')):
        _expect_fault(lambda: graph.save('badInput', 'copy', [bad], 1.0), 'NONFINITE')
        _expect_fault(lambda: graph.save('badOutput', 'copy', [1.0], bad), 'NONFINITE')
        _expect_fault(lambda: graph.op('badOperand', '+', bad, 1.0), 'NONFINITE')
    assert not graph.operations
    graph.op('once', '+', 1.0, 1.0)
    _expect_fault(lambda: graph.op('once', '+', 1.0, 1.0), 'INVALID_WITNESS')
    _expect_fault(lambda: authority.Replay([], ids), 'INVALID_WITNESS')
    _expect_fault(lambda: authority.Replay(evidence['elementary'], [ids[0]]*6), 'INVALID_WITNESS')
    for prefix in ('', '0pair', '_pair', 'pair\n', 'pair\r', 'pair\r\n', 'pair\u2028', 'pair\u2029', 'épair', 'pair-name', True):
        error = _expect_fault(lambda: authority.native_ids(prefix), 'INVALID_INPUT')
        assert str(error) == 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.'
    for prefix in ('pair', 'v3Plus', 'v3Minus', 'A_1'):
        assert len(authority.native_ids(prefix)) == 6
    # The expected native/copy ledger has float WORD roles, even from JSON ints.
    assert all(type(record[field]) is float for record in evidence['elementary'] for field in ('input', 'output'))
    for actual, expected in ((True, 0), (True, 0.0), (0, -0.0), (-0.0, 0.0)):
        _expect_fault(lambda: authority.bit_exact(actual, expected), 'INVALID_WITNESS')
    authority.bit_exact(-0.0, 0)  # Selector VALUE.
    authority.bit_exact(0, 0.0)   # A JSON integer spelling is a valid WORD+0.
    assert type(graph.copy('copyZero', -0.0)) is float
    assert authority.word(graph.operations[-1]['output']) == '8000000000000000'


def check_hand_cases(fixture):
    assert __debug__, 'Assertions must be enabled.'
    ids = authority.native_ids('pair')
    for case in fixture['handCases']:
        evidence = _internal_reference_case(case['state'], ids)
        assert evidence['scope'] == authority.MECHANISM_SCOPE
        assert [item['kind'] for item in evidence['elementary']] == ['exp']*5+['log1p']
        for name, rational in case.get('exactScalars', {}).items():
            assert authority.fraction(evidence[name]) == authority.Q(rational)
        for name, expected in case.get('wordScalars', {}).items():
            assert authority.word(evidence[name]) == expected
        for name, expected in case.get('wordVectors', {}).items():
            assert [authority.word(value) for value in evidence[name]] == expected
        assert evidence['mask'] == [1, 1, 0, 0, 0]
        assert all(authority.word(value) == '0000000000000000' for value in evidence['effectiveGradient'][2:])
        assert all(0 < value < 1 for value in evidence['remainingMass'])


def check_public_schema():
    """Static declarations only; no generated public baseline or mutation input."""
    assert __debug__, 'Assertions must be enabled.'
    assert authority.ROOT_FIELDS == ['status', 'outputs', 'steps', 'tensors', 'texts']
    assert authority.HELPER_FIELDS == ['state', 'loss', 'margin', 'probability', 'complement', 'formalGradient', 'effectiveGradient', 'mask', 'elementary', 'tensors']
    assert authority.STEP_FIELDS == ['id', 'label', 'equation', 'explanation', 'inputs', 'outputs']
    assert authority.PACKET_FIELDS == ['coordinate', 'h', 'state', 'elementary', 'plus', 'minus', 'difference', 'denominator', 'central', 'gradient']
    assert len(authority.FRAME_METADATA)+len(authority.NATIVE_SUFFIXES) == 16
    assert len(authority.TENSOR_METADATA) == 11
    assert sum(authority.math.prod(shape) for _, shape, _, _ in authority.TENSOR_METADATA) == 64
    assert len(authority._public_texts()) == 32
    for _, shape, axes, provenance in authority.TENSOR_METADATA:
        assert len(shape) == len(axes) and all(type(size) is int and size > 0 for size in shape)
        assert type(provenance) is str and provenance
    error = _expect_fault(lambda: authority.verify_record(authority.DEFAULT_STATE, {}), 'INVALID_WITNESS')
    assert str(error) == 'record: ordered fields differ.'
    error = _expect_fault(lambda: authority.verify_gradient(authority.DEFAULT_STATE, {}, None), 'INVALID_WITNESS')
    assert str(error) == 'record: ordered fields differ.'


def check_default_pair():
    """Independent internal lemma self-check, NEVER a public/actual V3 verdict."""
    assert __debug__, 'Assertions must be enabled.'
    fixture = _fixture()
    ids = authority.native_ids('pair')
    central = _internal_reference_case(authority.DEFAULT_STATE, ids)
    anchors = fixture['defaultPolicyFD']['wordAnchors']
    assert authority.word(-2.0) == anchors['center']
    assert authority.word(authority.H) == anchors['h']
    for coordinate in (0, 1):
        plus_state, minus_state = dict(authority.DEFAULT_STATE), dict(authority.DEFAULT_STATE)
        name = authority.FIELDS[coordinate]
        plus_state[name] = authority.primitive('+', -2.0, authority.H)
        minus_state[name] = authority.primitive('-', -2.0, authority.H)
        assert authority.word(plus_state[name]) == anchors['plusRaw']
        assert authority.word(minus_state[name]) == anchors['minusRaw']
        plus = _internal_reference_case(plus_state, authority.native_ids('v3Plus'))
        minus = _internal_reference_case(minus_state, authority.native_ids('v3Minus'))
        proof = authority.prove_default_pair(central, plus, minus, coordinate, authority.H)
        assert proof['scope'] == authority.MECHANISM_SCOPE
        assert authority.word(proof['central']) == anchors['coordinate'+str(coordinate)]
        assert authority.word(proof['denominator']) == anchors['denominator']
        assert proof['truncation'] == proof['rounding'] == proof['residual'] == 0
        unpaired = deepcopy(minus)
        unpaired['elementary'][5]['output'] = _word_step(unpaired['logPart'], 1)
        _expect_fault(lambda: authority.prove_default_pair(central, plus, unpaired, coordinate, authority.H), 'INVALID_WITNESS')
    for state in (dict(authority.DEFAULT_STATE, preferred=1), dict(authority.DEFAULT_STATE, beta=-0.0),
                  dict(authority.DEFAULT_STATE, referenceA=-3)):
        other = _internal_reference_case(state, ids)
        _expect_fault(lambda: authority.prove_default_pair(other, plus, minus, 0, authority.H), 'INVALID_WITNESS')


def _fixture():
    return strict_json((Path(__file__).resolve().parents[2]/'fixtures/p14/iv57.json').read_text(encoding='utf-8'))


def self_check():
    if not __debug__:
        raise RuntimeError('Assertions must be enabled.')
    check_source_identity()
    authority.check_primitives()  # ONLY check callable declared in readonly p13.
    check_raw_guards()
    check_elementary_contract()
    check_helper_guards()
    check_hand_cases(_fixture())
    check_public_schema()
    check_default_pair()
    check_cli_contract()
    return dict(status='self-check-complete', chapter='IV-57',
                scope='independent-mechanisms-schema-and-transport; actual-mutation-hooks-separate')


def strict_json(source):
    def pairs(items):
        result = {}
        for key, value in items:
            authority.require(key not in result, 'Duplicate query JSON key: '+key, 'INVALID_QUERY')
            result[key] = value
        return result
    def constant(value):
        raise authority.Fault('INVALID_QUERY', 'Nonfinite query JSON constant: '+value)
    def finite_float(value):
        number = float(value)
        authority.require(authority.math.isfinite(number), 'Nonfinite query JSON number.', 'INVALID_QUERY')
        return number
    try:
        return json.loads(source, object_pairs_hook=pairs, parse_constant=constant, parse_float=finite_float,
                          parse_int=lambda text: -0.0 if text == '-0' else int(text))
    except authority.Fault:
        raise
    except ValueError as error:
        raise authority.Fault('INVALID_QUERY', 'Malformed query JSON.') from error


def _emit_failure(error):
    print(json.dumps(dict(status='verification-failed', chapter='IV-57',
                          code=error.code, reason=str(error)), allow_nan=False))
    return 1


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv == ['--self-check']:
        # Explicit checks and their failures are OUTSIDE the query Fault catch.
        print(json.dumps(self_check(), allow_nan=False))
        return 0
    if len(argv) != 2 or argv[0] not in ('--verify', '--gradient'):
        sys.stderr.write('Usage: iv57_decimal.py [--self-check | --verify JSON|- | --gradient JSON|-]\n')
        return 2
    source = sys.stdin.read() if argv[1] == '-' else argv[1]
    try:
        payload = strict_json(source)
    except authority.Fault as error:
        return _emit_failure(error)
    # Semantic calls are outside the parser's narrow ValueError boundary.
    try:
        fields = {'state', 'record'} if argv[0] == '--verify' else {'state', 'record', 'packet'}
        authority.require(type(payload) is dict and set(payload) == fields,
                          'Query requires exactly '+', '.join(sorted(fields))+'.', 'INVALID_QUERY')
        if argv[0] == '--verify':
            report = authority.verify_record(payload['state'], payload['record'])
        else:
            report = authority.verify_gradient(payload['state'], payload['record'], payload['packet'])
    except authority.Fault as error:
        return _emit_failure(error)
    print(json.dumps(report, allow_nan=False))
    return 0


def check_cli_contract():
    assert __debug__, 'Assertions must be enabled.'
    calls = []
    def no_checks():
        raise AssertionError('Ordinary query executed a check.')
    def verify(state, record):
        calls.append(('verify', state, record))
        return dict(status='transport-sentinel')
    def gradient(state, record, packet):
        calls.append(('gradient', state, record, packet))
        return dict(status='transport-sentinel')
    with patch.dict(globals(), self_check=no_checks), patch.object(authority, 'verify_record', verify), patch.object(authority, 'verify_gradient', gradient):
        for mode, source in (('--verify', '{"state":{"beta":-0},"record":{}}'),
                             ('--gradient', '{"state":{"beta":-0.0},"record":{},"packet":{}}')):
            for argument in (source, '-'):
                output = StringIO()
                with patch.object(sys, 'stdin', StringIO(source)), redirect_stdout(output):
                    assert main([mode, argument]) == 0
                assert json.loads(output.getvalue()) == dict(status='transport-sentinel')
                authority.bit_exact(calls[-1][1]['beta'], -0.0)
        assert len(calls) == 4
        for source in ('{', '[]', '{"state":{},"state":{},"record":{}}',
                       '{"state":{"beta":1,"beta":2},"record":{}}',
                       '{"state":NaN,"record":{}}', '{"state":Infinity,"record":{}}',
                       '{"state":-Infinity,"record":{}}', '{"state":1e999,"record":{}}',
                       '{"state":{},"record":{},"extra":0}', '{"state":{}}'):
            output = StringIO()
            with redirect_stdout(output):
                assert main(['--verify', source]) == 1
            report = json.loads(output.getvalue())
            assert list(report) == ['status', 'chapter', 'code', 'reason']
            assert report['status'] == 'verification-failed' and report['code'] == 'INVALID_QUERY'
        with redirect_stdout(StringIO()):
            assert main(['--gradient', '{"state":{},"record":{}}']) == 1
        assert len(calls) == 4
        for args in (['--verify'], ['--gradient'], ['--unknown', '{}'], ['--verify', '{}', '{}'], ['--self-check', '{}']):
            with redirect_stderr(StringIO()):
                assert main(args) == 2
    explicit = []
    with patch.dict(globals(), self_check=lambda: explicit.append('check') or dict(status='check-sentinel')):
        for args in ([], ['--self-check']):
            with redirect_stdout(StringIO()):
                assert main(args) == 0
    assert explicit == ['check', 'check']
    for mode, source, node in (('--verify', '{"state":{},"record":{}}', 'verify_record'),
                               ('--gradient', '{"state":{},"record":{},"packet":{}}', 'verify_gradient')):
        sentinel = authority.Fault('QUERY_SENTINEL', 'Known query failure')
        with patch.object(authority, node, side_effect=sentinel), redirect_stdout(StringIO()) as output:
            assert main([mode, source]) == 1
        assert json.loads(output.getvalue())['reason'] == str(sentinel)
        for error_type in (RuntimeError, ValueError, TypeError, AssertionError, MemoryError, OSError, RecursionError):
            error = error_type('Unknown semantic sentinel')
            with patch.object(authority, node, side_effect=error):
                try:
                    main([mode, source])
                except error_type as actual:
                    assert actual is error
                else:
                    raise AssertionError('Unknown semantic exception was converted.')
    for error in (authority.Fault('CHECK_SENTINEL', 'Explicit check failed'), ValueError('Explicit check failed')):
        def failed_check():
            raise error
        with patch.dict(globals(), self_check=failed_check):
            try:
                main(['--self-check'])
            except type(error) as actual:
                assert actual is error
            else:
                raise AssertionError('Explicit check failure entered the query catch.')


def _nodes(value, path=()):
    yield path, value
    if type(value) is dict:
        for key, item in value.items():
            yield from _nodes(item, path+(key,))
    elif type(value) is list:
        for index, item in enumerate(value):
            yield from _nodes(item, path+(index,))


def _at(value, path):
    for key in path:
        value = value[key]
    return value


def _replaced(value, path, replacement):
    if not path:
        return replacement
    changed = deepcopy(value)
    _at(changed, path[:-1])[path[-1]] = replacement
    return changed


def _check_tree(actual, query):
    """Isolated schema/order/literal/primitive attacks on a verified SUPPLIED tree."""
    for path, value in _nodes(actual):
        if type(value) is dict:
            if value:
                missing = dict(value)
                del missing[next(iter(missing))]
                _expect_fault(lambda: query(_replaced(actual, path, missing)), None)
            if len(value) > 1:
                reversed_map = dict(reversed(list(value.items())))
                _expect_fault(lambda: query(_replaced(actual, path, reversed_map)), None)
        elif type(value) is list:
            if value:
                _expect_fault(lambda: query(_replaced(actual, path, value[:-1])), None)
                if all(type(item) in (str, dict) for item in value) and value != list(reversed(value)):
                    _expect_fault(lambda: query(_replaced(actual, path, list(reversed(value)))), None)
        elif type(value) is str:
            _expect_fault(lambda: query(_replaced(actual, path, value+' changed')), None)
        elif type(value) in (int, float):
            replacement = 0.25 if value != 0.25 else 0.5
            _expect_fault(lambda: query(_replaced(actual, path, replacement)), None)
            _expect_fault(lambda: query(_replaced(actual, path, True)), None)


def _check_zero_words(actual, roles, query):
    for path, expected in _nodes(roles):
        if type(expected) is float and expected == 0.0:
            flipped = 0.0 if authority.negative(expected) else -0.0
            _expect_fault(lambda: query(_replaced(actual, path, flipped)), 'INVALID_WITNESS')


def check_record_mutations(state, record):
    """Verify SUPPLIED actual baseline FIRST, then bounded isolated/coherent edits."""
    if not __debug__:
        raise RuntimeError('Assertions must be enabled.')
    report = authority.verify_record(state, record)
    query = lambda changed: authority.verify_record(state, changed)
    _check_tree(record, query)
    if report['status'] != 'verified':
        return dict(status='record-mutations-checked', chapter='IV-57', scope='supplied-actual-unavailable-record')
    evidence = authority._record_evidence(authority.raw_state(state), record)
    roles = authority._root_projection(evidence)
    _check_zero_words(record, roles, query)
    for index, position in enumerate(authority.NATIVE_POSITIONS):
        frame = position+1
        bad_argument = deepcopy(record)
        old = bad_argument['steps'][frame]['inputs']['argument']
        bad_argument['steps'][frame]['inputs']['argument'] = _word_step(old, 1)
        _expect_fault(lambda: query(bad_argument), 'INVALID_WITNESS')
        leaf = evidence['elementary'][index]
        reference = authority.reference_word(leaf['kind'], leaf['input'])
        bad_output = _replaced(record, ('steps', frame, 'outputs', 'value'), _word_step(reference, 5))
        _expect_fault(lambda: query(bad_output), 'INVALID_WITNESS')
    # Changing a step AND its public alias does not repair its primitive/copy.
    for index, step in enumerate(record['steps']):
        key = next(iter(step['outputs']))
        changed = deepcopy(record)
        value = 0.25 if step['outputs'][key] != 0.25 else 0.5
        changed['steps'][index]['outputs'][key] = value
        changed['outputs'][step['id']+'_'+key] = value
        _expect_fault(lambda: query(changed), 'INVALID_WITNESS')
    # A deliberate coherent admitted alternate from the SUPPLIED native baseline.
    # Only a raw-probability leaf changes; all its dependent fields are replayed.
    leaves = deepcopy(evidence['elementary'])
    original = leaves[0]['output']
    reference = authority.reference_word('exp', leaves[0]['input'])
    alternate = _word_step(original, 1)
    if authority.word_distance(alternate, reference) > authority.ELEMENTARY_WORD_STEP_CAP:
        alternate = _word_step(original, -1)
    assert authority.word(alternate) != authority.word(original)
    leaves[0]['output'] = alternate
    coherent_evidence = authority.replay(state, leaves, authority.native_ids('pair'))
    coherent = authority._root_projection(coherent_evidence)
    assert authority.verify_record(state, coherent)['status'] == 'verified'
    assert coherent != record
    return dict(status='record-mutations-checked', chapter='IV-57', scope='supplied-actual-record',
                isolatedFailures='rejected', coherentAdmittedAlternative='verified', universalMutationKill=False)


def check_v3_mutations(state, record, packet):
    """Complete SUPPLIED actual central/packet FIRST; no generated baseline."""
    if not __debug__:
        raise RuntimeError('Assertions must be enabled.')
    authority.verify_gradient(state, record, packet)
    check_record_mutations(state, record)
    query = lambda changed: authority.verify_gradient(state, record, changed)
    _check_tree(packet, query)
    central = authority._record_evidence(authority.raw_state(state), record)
    roles = deepcopy(packet)
    roles['state'] = central['state']
    roles['elementary'] = central['elementary']
    coordinate = int(packet['coordinate'])
    for side, operation, prefix in (('plus', '+', 'v3Plus'), ('minus', '-', 'v3Minus')):
        expected = dict(central['state'])
        key = authority.FIELDS[coordinate]
        expected[key] = authority.primitive(operation, expected[key], authority.H)
        endpoint = authority._endpoint_evidence(packet[side], expected, prefix, 'packet.'+side)
        helper, steps = authority._helper_projection(endpoint, prefix)
        roles[side] = dict(state=expected, evaluation=helper, steps=steps)
    _check_zero_words(packet, roles, query)
    # Exact bad-central/null versus good-central/null diagnostics distinguish order.
    broken = deepcopy(record)
    broken['steps'][0]['label'] += ' changed'
    for candidate, reason in ((broken, 'record.steps[0].label: literal differs.'),
                              (record, 'V3 ordered packet fields differ.')):
        error = _expect_fault(lambda: authority.verify_gradient(state, candidate, None), 'INVALID_WITNESS')
        assert str(error) == reason
    # JSON integer +0 spellings must not erase WORD-role checks at endpoints.
    integer_central = deepcopy(record)
    for path, expected in _nodes(authority._root_projection(central)):
        if type(expected) is float and authority.word(expected) == '0000000000000000':
            _at(integer_central, path[:-1])[path[-1]] = 0
    authority.verify_gradient(state, integer_central, packet)
    _check_zero_words(packet, roles, lambda changed: authority.verify_gradient(state, integer_central, changed))
    # Separately admitted, COHERENT endpoint words may still fail paired equality.
    changed = deepcopy(packet)
    endpoint_state = changed['minus']['state']
    leaves = deepcopy(changed['minus']['evaluation']['elementary'])
    old = leaves[5]['output']
    reference = authority.reference_word('log1p', leaves[5]['input'])
    alternate = _word_step(old, 1)
    if authority.word_distance(alternate, reference) > authority.ELEMENTARY_WORD_STEP_CAP:
        alternate = _word_step(old, -1)
    leaves[5]['output'] = alternate
    evidence = authority.replay(endpoint_state, leaves, authority.native_ids('v3Minus'))
    helper, steps = authority._helper_projection(evidence, 'v3Minus')
    changed['minus'] = dict(state=endpoint_state, evaluation=helper, steps=steps)
    changed['difference'] = authority.primitive('-', changed['plus']['evaluation']['loss'], helper['loss'])
    changed['central'] = authority.primitive('/', changed['difference'], changed['denominator'])
    error = _expect_fault(lambda: query(changed), 'INVALID_WITNESS')
    assert str(error) == 'V3 actual paired native output: binary64 word differs.'
    return dict(status='v3-mutations-checked', chapter='IV-57',
                scope='supplied-actual-packet; complete-central-and-endpoint-records',
                centralPrecedence='exact-distinct-diagnostics', unpairedAdmittedAlternative='rejected')


if __name__ == '__main__':
    raise SystemExit(main())
