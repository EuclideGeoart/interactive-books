"""IV63 independent Fraction/RN FIRST. SOURCE ONLY; ALL checks UNRUN.

Independent FIRST arithmetic precedes the owner-adopted public projection.
Only IV59 generic Graph/RN/trace semantics and IV54 pure RN are reused.
"""
from fractions import Fraction as Q
from pathlib import Path
from types import ModuleType
import importlib.util
import sys


def _identity(module, path):
    if (type(module) is not ModuleType
            or type(getattr(module, '__file__', None)) is not str
            or Path(module.__file__).resolve() != path
            or getattr(module, '__spec__', None) is None
            or not isinstance(module.__spec__.origin, str)
            or Path(module.__spec__.origin).resolve() != path):
        raise ImportError('IV63 resolved source identity collision.')


def _support_module():
    root = Path(__file__).resolve().parents[1]
    plan = (
        ('book_iv_oracle_p13_generalization_authority', root/'p13'/'generalization_authority.py'),
        ('book_iv_oracle_p15_decoder_authority', root/'p15'/'decoder_authority.py'),
    )
    # Inspect ALL incumbents, including dependent identities, before ANY staging.
    for name, path in plan:
        if name in sys.modules:
            _identity(sys.modules[name], path)
    first, second = plan[0][0], plan[1][0]
    if second in sys.modules:
        if first not in sys.modules or getattr(sys.modules[second], '_GENERIC', None) is not sys.modules[first]:
            raise ImportError('IV63 support dependency identity collision.')
    owned = []
    try:
        for name, path in plan:
            if name not in sys.modules:
                spec = importlib.util.spec_from_file_location(name, path)
                if name in sys.modules:
                    raise ImportError('IV63 cache changed during spec creation.')
                if spec is None or spec.loader is None:
                    raise ImportError('IV63 source loader unavailable.')
                module = importlib.util.module_from_spec(spec)
                if name in sys.modules:
                    raise ImportError('IV63 cache changed during module creation.')
                if spec.loader is None:
                    raise ImportError('IV63 source loader unavailable after module creation.')
                owned.append((name, module))
                sys.modules[name] = module
                spec.loader.exec_module(module)
                _identity(module, path)
                if sys.modules.get(name) is not module:
                    raise ImportError('IV63 staged support identity changed.')
        for name, path in plan:
            _identity(sys.modules[name], path)
        module = sys.modules[second]
        if getattr(module, '_GENERIC', None) is not sys.modules[first]:
            raise ImportError('IV63 loaded support dependency identity collision.')
        return module
    except BaseException:
        for name, module in reversed(owned):
            if name in sys.modules and sys.modules[name] is module:
                del sys.modules[name]
        raise


_SUPPORT = _support_module()
Fault = _SUPPORT.Fault
require = _SUPPORT.require
rn = _SUPPORT.rn
word = _SUPPORT.word
bit_exact = _SUPPORT.bit_exact
FIELDS = ('bits', 'mode', 'clip', 'w00', 'w01', 'w10', 'w11', 'w20', 'w21', 'x0', 'x1', 'x2')
DEFAULT_STATE = dict(zip(FIELDS, (2, 0, 2.0, -1.0, 0.25, 0.0, 0.5, 2.0, 0.75, 1.0, 2.0, -1.0)))
SCALE_UNDERFLOW = 'A nonzero calibration span produced a zero scale; choose a larger span or fewer bits.'
MAX_FINITE_INTEGER = ((1 << 53)-1) << 971


def finite_number(value, path):
    require(type(value) in (int, float) and -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER,
            path+' must be finite.', 'NONFINITE')
    return value


def scalar(value, path='scalar'):
    finite_number(value, path)
    return rn(Q(value)) if type(value) is int else value


def fraction(value):
    return Q(*scalar(value).as_integer_ratio())


def raw_state(value):
    require(type(value) is dict, 'state must be a plain object.', 'INVALID_INPUT')
    require(all(type(key) is str for key in value) and set(value) == set(FIELDS),
            'state must have exactly '+', '.join(FIELDS)+' as own fields.', 'INVALID_INPUT')
    raw = {key: value[key] for key in FIELDS}
    for key in FIELDS:
        finite_number(raw[key], 'state.'+key)
    for key in FIELDS:
        item = raw[key]
        if key == 'bits':
            valid = item in (2, 3, 4, 8)
            reason = 'bits must be an integer in {2,3,4,8}.'
        elif key == 'mode':
            valid = item in (0, 1)
            reason = 'mode must be an integer in {0,1}.'
        elif key == 'clip':
            valid = Q(1, 4) <= item <= 4
            reason = 'clip must be between 0.25 and 4.'
        else:
            valid = -4 <= item <= 4
            reason = key+' must be between -4 and 4.'
        require(valid, reason, 'INVALID_INPUT')
    return {key: int(raw[key]) if key in FIELDS[:2] else scalar(raw[key], key) for key in FIELDS}


def round_ties_to_even(value):
    value = scalar(value, 'roundTiesToEven input')
    require(-512 <= value <= 512, 'roundTiesToEven input must be between -512 and 512.', 'INVALID_INPUT')
    exact = fraction(value)
    lower = exact.numerator // exact.denominator
    distance = exact-lower
    return lower+int(distance > Q(1, 2) or (distance == Q(1, 2) and lower % 2 != 0))


class QuantizationGraph(_SUPPORT.Graph):
    """Private independent ledger. No producer trace IDs or metadata are claimed."""
    def __init__(self):
        super().__init__([])

    def minimum(self, identifier, left, right):
        a, b = scalar(left), scalar(right)
        result = a if a < b else b
        if a == 0 and b == 0:
            result = -0.0 if _SUPPORT.negative(a) or _SUPPORT.negative(b) else 0.0
        return self.save(identifier, 'min', [a, b], result)

    def negate(self, identifier, value):
        value = scalar(value)
        result = rn(-fraction(value), not _SUPPORT.negative(value))
        return self.save(identifier, 'negate', [value], result)

    def absolute(self, identifier, value):
        value = scalar(value)
        return self.save(identifier, 'abs', [value], rn(abs(fraction(value))))

    def integer_round(self, identifier, value):
        result = round_ties_to_even(value)
        exact = fraction(value)
        lower = exact.numerator // exact.denominator
        remainder = self.op(identifier+'.fraction', '-', value, rn(Q(lower)))
        self.save(identifier+'.integer', 'integer-rne', [value], result)
        return dict(value=value, floor=lower, fraction=remainder, rounded=result)


def affine(graph, prefix, weights, inputs):
    products, partials, outputs = [None]*6, [None]*6, []
    for column in range(2):
        running = 0.0
        for row in range(3):
            index = row*2+column
            stem = prefix+f'.o{column}.i{row}'
            product = graph.op(stem+'.product', '*', inputs[row], weights[index])
            running = graph.op(stem+'.add', '+', running, product)
            products[index], partials[index] = product, running
        outputs.append(running)
    return dict(initial=0.0, products=products, partials=partials, output=outputs)


def error_family(graph, prefix, reference, computed):
    differences, squares, absolutes, underflow, sse_partials, max_partials = [], [], [], [], [], []
    sse, maximum = 0.0, 0.0
    for index in range(len(reference)):
        stem = prefix+f'.{index}'
        difference = graph.op(stem+'.difference', '-', computed[index], reference[index])
        square = graph.op(stem+'.square', '*', difference, difference)
        absolute = graph.absolute(stem+'.absolute', difference)
        sse = graph.op(stem+'.sse', '+', sse, square)
        maximum = graph.maximum(stem+'.max', maximum, absolute)
        differences.append(difference)
        squares.append(square)
        absolutes.append(absolute)
        underflow.append(int(difference != 0 and square == 0))
        sse_partials.append(sse)
        max_partials.append(maximum)
    return dict(differences=differences, squares=squares, absolutes=absolutes,
                squareUnderflow=underflow, initial=0.0, ssePartials=sse_partials,
                maxPartials=max_partials, sse=sse, maxAbs=maximum)


class StoppedQuantization(Fault):
    """Owned scale fault retains the FIRST graph at its exact stopping point."""
    def __init__(self, evidence):
        super().__init__('UNAVAILABLE', SCALE_UNDERFLOW)
        self.evidence = evidence


def mechanisms(value):
    state = raw_state(value)
    graph = QuantizationGraph()
    weights, inputs = [state[key] for key in FIELDS[3:9]], [state[key] for key in FIELDS[9:]]
    qmax = (1 << state['bits'])-1
    negative_clip = graph.negate('clip.negative', state['clip'])
    clipped, clipping = [], []
    for index, weight in enumerate(weights):
        upper = graph.minimum(f'clip.{index}.upper', state['clip'], weight)
        clipped.append(graph.maximum(f'clip.{index}.lower', negative_clip, upper))
        clipping.append(int(weight < negative_clip or weight > state['clip']))
    memberships = [list(range(6))] if state['mode'] == 0 else [[0, 2, 4], [1, 3, 5]]
    groups, cells, reconstructed, codes = [], [None]*6, [None]*6, [None]*6
    evidence = dict(state=state, qmax=qmax, weights=weights, input=inputs, clipped=clipped,
                    clipping=clipping, groups=groups, cells=cells, codes=codes,
                    reconstructed=reconstructed, operations=graph.operations)
    for number, indices in enumerate(memberships):
        prefix = f'group.{number}'
        lower, upper = 0.0, 0.0
        lower_partials, upper_partials = [], []
        for index in indices:
            lower = graph.minimum(prefix+f'.fit{index}.lower', lower, clipped[index])
            upper = graph.maximum(prefix+f'.fit{index}.upper', upper, clipped[index])
            lower_partials.append(lower)
            upper_partials.append(upper)
        span = graph.op(prefix+'.span', '-', upper, lower)
        group = dict(index=number, indices=list(indices), initial=0.0,
                     lowerPartials=lower_partials, upperPartials=upper_partials,
                     lower=lower, upper=upper, span=span, zeroGroup=int(span == 0))
        groups.append(group)
        if span == 0:
            group.update(scale=1.0, zeroPoint=0,
                         omitted=['scale division', 'zero ratio division', 'zero ratio integer rounding',
                                  'cell scaled divisions', 'cell integer rounding', 'arithmetic reconstruction'])
            for index in indices:
                codes[index], reconstructed[index] = 0, 0.0
                cells[index] = dict(index=index, group=number, raw=weights[index], clipped=clipped[index],
                                    clipping=clipping[index], policy='all-zero group',
                                    code=0, reconstructed=0.0, saturation=0)
        else:
            scale = graph.op(prefix+'.scale', '/', span, rn(Q(qmax)))
            group['scale'] = scale
            if scale == 0:
                raise StoppedQuantization(evidence)
            negated_lower = graph.negate(prefix+'.negateLower', lower)
            zero_ratio = graph.op(prefix+'.zeroRatio', '/', negated_lower, scale)
            zero_rounding = graph.integer_round(prefix+'.zeroRounding', zero_ratio)
            zero_point = max(0, min(qmax, zero_rounding['rounded']))
            group.update(scale=scale, negatedLower=negated_lower, zeroRatio=zero_ratio,
                         zeroRounding=zero_rounding, zeroPoint=zero_point)
            for index in indices:
                stem = prefix+f'.cell{index}'
                scaled = graph.op(stem+'.scaled', '/', clipped[index], scale)
                rounding = graph.integer_round(stem+'.rounding', scaled)
                candidate = graph.save(stem+'.candidate', 'integer-add',
                                       [rounding['rounded'], zero_point], rounding['rounded']+zero_point)
                code = max(0, min(qmax, candidate))
                centered = graph.save(stem+'.centered', 'integer-subtract', [code, zero_point], code-zero_point)
                weight = graph.op(stem+'.reconstruct', '*', rn(Q(centered)), scale)
                codes[index], reconstructed[index] = code, weight
                cells[index] = dict(index=index, group=number, raw=weights[index], clipped=clipped[index],
                                    clipping=clipping[index], scaled=scaled, rounding=rounding,
                                    candidate=candidate, code=code, centered=centered, reconstructed=weight,
                                    saturation=int(candidate < 0 or candidate > qmax))
    original_path = affine(graph, 'original', weights, inputs)
    clipped_path = affine(graph, 'clipped', clipped, inputs)
    reconstructed_path = affine(graph, 'reconstructed', reconstructed, inputs)
    errors = {}
    for space, original, limited, restored in (
            ('weight', weights, clipped, reconstructed),
            ('output', original_path['output'], clipped_path['output'], reconstructed_path['output'])):
        errors[space] = {}
        for family, reference, computed in (
                ('clipping', original, limited), ('quantization', limited, restored), ('total', original, restored)):
            errors[space][family] = error_family(graph, space+'.'+family, reference, computed)
    graph.finish()
    evidence.update(paths=dict(original=original_path, clipped=clipped_path, reconstructed=reconstructed_path),
                    errors=errors)
    return evidence


def verify(state, record):
    expected, helper, fault = _expected_public(state)
    if helper == 'quantizationTrace':
        _SUPPORT._trace_exact(record, expected)
    else:
        bit_exact(record, expected)
    if helper is not None:
        if fault is not None:
            return dict(status='verified-expected-helper-fault', chapter='IV-63',
                        scope='complete-captured-helper-fault', code=fault)
        return dict(status='verified-helper', chapter='IV-63',
                    scope='complete-ordered-public-helper', helper=helper)
    if fault is not None:
        return dict(status='verified-expected-fault', chapter='IV-63',
                    scope='complete-unavailable-record', code=fault)
    return dict(status='verified', chapter='IV-63', scope='complete-ordered-public-record',
                frames=len(record['steps']), tensors=len(record['tensors']),
                outputs=len(record['outputs']), texts=len(record['texts']))


def _at(value, path):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    for key in path:
        value = value[key]
    return value


def _replace(value, path, replacement):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    require(bool(path), 'Mutation requires a nonroot cell path.')
    _at(value, path[:-1])[path[-1]] = replacement


def _number_cells(value, path=()):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    cells = []
    if type(value) in (int, float):
        finite_number(value, 'numeric cell')
        cells.append((path, value))
    elif type(value) is dict:
        for key, item in value.items():
            cells.extend(_number_cells(item, path+(key,)))
    elif type(value) is list:
        for index, item in enumerate(value):
            cells.extend(_number_cells(item, path+(index,)))
    return cells


def different_finite_word(value):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    import struct
    original = word(scalar(value))
    bits = int(original, 16) ^ 1
    changed = struct.unpack('>d', bits.to_bytes(8, 'big'))[0]
    finite_number(changed, 'mutated word')
    require(word(changed) != original and changed != value, 'Mutation must change a finite word and numeric value.')
    return changed


def _assert_rejected(state, record):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    try:
        verify(state, record)
    except Fault as error:
        return
    raise AssertionError('An altered public record was accepted.')


def check_public_mutation(state, record, mutate):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    verify(state, record)  # Actual supplied baseline FIRST, before clone or callback.
    from copy import deepcopy
    changed = deepcopy(record)
    mutate(changed)
    _assert_rejected(state, changed)


def check_whole_binding(state, record):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    verify(state, record)  # Actual supplied baseline FIRST, before traversal or clone.
    from copy import deepcopy
    if type(record) in (int, float):
        _assert_rejected(state, different_finite_word(record))
        if record == 0:
            verify(state, -0.0)
        return
    cells = _number_cells(record)
    for path, value in cells:
        changed = deepcopy(record)
        _replace(changed, path, different_finite_word(value))
        _assert_rejected(state, changed)
    expected, _, _ = _expected_public(state)
    for path, value in _number_cells(expected):
        if value != 0:
            continue
        changed = deepcopy(record)
        _replace(changed, path, 0.0 if _SUPPORT.negative(scalar(_at(record, path))) else -0.0)
        if type(value) is float:
            _assert_rejected(state, changed)
        else:
            verify(state, changed)
    for path, value in _nodes(record):
        if type(value) is str:
            changed = deepcopy(record)
            _replace(changed, path, value+' altered')
            _assert_rejected(state, changed)
        elif type(value) in (dict, list) and value:
            changed = deepcopy(record)
            target = _at(changed, path)
            if type(target) is dict:
                del target[next(iter(target))]
            else:
                target.pop()
            _assert_rejected(state, changed)
            if len(value) > 1:
                changed = deepcopy(record)
                target = _at(changed, path)
                if type(target) is dict:
                    items = list(target.items())[::-1]
                    target.clear(); target.update(items)
                else:
                    target[0], target[-1] = target[-1], target[0]
                if type(target) is dict or changed != record:
                    _assert_rejected(state, changed)


def _expect_fault(code, action, reason=None):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    try:
        action()
    except Fault as error:
        assert error.code == code
        if reason is not None:
            assert str(error) == reason
        return
    raise AssertionError('Expected declared fault '+code)


def _expect_numeric(actual, expected, role):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    require(role in ('WORD', 'VALUE'), 'Unknown fixture numeric role.')
    if type(expected) is list:
        assert type(actual) is list and len(actual) == len(expected)
        for index, value in enumerate(expected):
            _expect_numeric(actual[index], value, role)
    elif role == 'WORD':
        assert word(scalar(actual)) == word(scalar(expected))
    else:
        finite_number(actual, 'VALUE fixture')
        finite_number(expected, 'VALUE fixture')
        assert actual == expected and fraction(actual).denominator == 1


def check_hand_anchors(fixture):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    assert fixture['chapter'] == 'IV-63'
    assert fixture['publicBinding'] == 'OWNER_ADOPTED_COMPLETE_SOURCE_BINDING'
    assert [case['id'] for case in fixture['cases']] == [
        'owner-default-global', 'owner-default-per-output', 'dyadic-clipping-three-errors',
        'mixed-zero-channel-saturation', 'all-zero-signed-input', 'cancellation-global',
        'cancellation-per-output', 'stored-scale-code-boundary', 'nonzero-residual-square-underflow']
    for case in fixture['cases']:
        evidence = mechanisms(case['state'])
        assert case['expectations']
        for expectation in case['expectations']:
            _expect_numeric(_at(evidence, expectation['path']), expectation['value'], expectation['role'])
    assert [case['id'] for case in fixture['faultCases']] == [
        'positive-span-scale-underflow', 'first-per-output-group-scale-underflow',
        'later-nonzero-group-scale-underflow', 'later-group-after-completed-nonzero-group']
    for case in fixture['faultCases']:
        def invoke_case():
            if not __debug__:
                raise RuntimeError('IV63 authority requires assertions enabled.')
            return mechanisms(case['state'])
        _expect_fault(case['code'], invoke_case, case['reason'])


def check_rounding(fixture):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    for operand, expected in fixture['roundingCases']:
        result = round_ties_to_even(operand)
        assert type(result) is int and result == expected
    assert round_ties_to_even(0.5)+1 == 1
    assert round_ties_to_even(1.5) == 2
    for operand in (-513, 513, '0', True, None):
        def invoke_rounding():
            if not __debug__:
                raise RuntimeError('IV63 authority requires assertions enabled.')
            return round_ties_to_even(operand)
        _expect_fault('INVALID_INPUT' if type(operand) is int else 'NONFINITE', invoke_rounding)


def check_stored_scale_boundary():
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    d = 6004799503160661
    assert 3*d == (1 << 54)-1
    state = dict(DEFAULT_STATE)
    state.update(w00=0.0, w01=0.0, w10=rn(Q((1 << 53)-1, 1 << 53)),
                 w11=0.0, w20=2.0, w21=0.0, x0=0.0, x1=1.0, x2=0.0)
    evidence = mechanisms(state)
    stored = evidence['groups'][0]['scale']
    assert word(stored) == '3fe5555555555555'
    assert fraction(stored) == Q(d, 1 << 53)
    exact_quotient = fraction(state['w10'])/fraction(stored)
    assert exact_quotient == Q(3, 2)-Q(1, 2*d)
    assert exact_quotient < Q(3, 2)
    assert word(evidence['cells'][2]['scaled']) == word(1.5)
    assert evidence['codes'] == [0, 0, 2, 0, 3, 0]
    ideal = fraction(state['w10'])/Q(2, 3)
    assert ideal < Q(3, 2) and ideal > Q(1, 2)
    assert word(evidence['errors']['output']['total']['differences'][0]) == word(rn(Q(d+1, 1 << 54)))


def check_zero_and_roles():
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    for mode in (0, 1):
        for bits in (2, 3, 4, 8):
            state = dict(DEFAULT_STATE)
            state.update(mode=mode, bits=bits)
            for key in FIELDS[3:9]:
                state[key] = -0.0
            for key in FIELDS[9:]:
                state[key] = -0.0
            evidence = mechanisms(state)
            for value in evidence['weights']+evidence['clipped']+evidence['input']:
                assert word(value) == '8000000000000000'
            assert evidence['codes'] == [0]*6
            for group in evidence['groups']:
                assert group['zeroGroup'] == 1 and group['omitted']
                assert 'zeroRatio' not in group and 'zeroRounding' not in group
                assert word(group['lower']) == '8000000000000000'
                assert word(group['span']) == '0000000000000000'
            for cell in evidence['cells']:
                assert cell['policy'] == 'all-zero group'
                assert not any(key in cell for key in ('scaled', 'rounding', 'candidate', 'centered'))
                assert word(cell['reconstructed']) == '0000000000000000'
            assert not any(item['kind'] in ('/', 'integer-rne') for item in evidence['operations'])
    edited = dict(DEFAULT_STATE)
    edited['w10'] = -0.0
    evidence = mechanisms(edited)
    assert word(evidence['cells'][2]['scaled']) == '8000000000000000'
    assert word(evidence['cells'][2]['rounding']['fraction']) == '8000000000000000'
    assert word(evidence['cells'][2]['reconstructed']) == '0000000000000000'
    _expect_numeric(-0.0, 0, 'VALUE')
    assert word(-0.0) != word(0.0)
    bit_exact(-0.0, 0)  # Structural VALUE role accepts zero sign.
    try:
        bit_exact(-0.0, 0.0)
    except Fault:
        pass
    else:
        raise AssertionError('Floating WORD role lost its zero sign.')
    for value in (-0.0, 0.0, 1.0, -1.0, rn(Q(1, 1 << 1074)), rn(Q(MAX_FINITE_INTEGER))):
        different_finite_word(value)


def check_raw_guards():
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    state = dict(DEFAULT_STATE)
    state.update(bits=5, x2='invalid')
    def finite_before_domain():
        if not __debug__:
            raise RuntimeError('IV63 authority requires assertions enabled.')
        return mechanisms(state)
    _expect_fault('NONFINITE', finite_before_domain, 'state.x2 must be finite.')
    state['x2'] = 0.0
    _expect_fault('INVALID_INPUT', finite_before_domain, 'bits must be an integer in {2,3,4,8}.')
    state['bits'] = 2
    state['x2'] = 1 << 2048
    _expect_fault('NONFINITE', finite_before_domain, 'state.x2 must be finite.')
    for key in FIELDS[3:9]:
        state[key] = 0.0
    _expect_fault('NONFINITE', finite_before_domain)  # Zero weights never skip x validation.
    for bad in ([], None, dict(DEFAULT_STATE, extra=0), {key: value for key, value in DEFAULT_STATE.items() if key != 'x2'}):
        def bad_shape():
            if not __debug__:
                raise RuntimeError('IV63 authority requires assertions enabled.')
            return raw_state(bad)
        _expect_fault('INVALID_INPUT', bad_shape)


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    root = Path(__file__).resolve().parents[1]
    names = ('book_iv_oracle_p13_generalization_authority', 'book_iv_oracle_p15_decoder_authority')
    before = {name: sys.modules[name] for name in names if name in sys.modules}
    original_spec = importlib.util.spec_from_file_location

    def forbidden_stage(name, path):
        if not __debug__:
            raise RuntimeError('IV63 authority requires assertions enabled.')
        raise AssertionError('Incumbent guard must precede staging.')

    try:
        for name in names:
            for incumbent in (None, ModuleType('wrong_source')):
                sys.modules[name] = incumbent
                importlib.util.spec_from_file_location = forbidden_stage
                try:
                    _support_module()
                except ImportError:
                    assert sys.modules[name] is incumbent
                else:
                    raise AssertionError('Invalid cache incumbent admitted.')
                finally:
                    importlib.util.spec_from_file_location = original_spec
                    for key in names:
                        if key in before:
                            sys.modules[key] = before[key]
                        else:
                            sys.modules.pop(key, None)
    finally:
        importlib.util.spec_from_file_location = original_spec
        for name in names:
            if name in before:
                sys.modules[name] = before[name]
            else:
                sys.modules.pop(name, None)

    class UnknownLoad(BaseException):
        pass

    sentinel = UnknownLoad('unknown identity must escape')
    for failed_index in (0, 1):
        for disposition in ('owned', 'none', 'replacement', 'deleted'):
            replacement = ModuleType('replacement')
            staged = []

            class ProbeLoader:
                def create_module(self, spec):
                    if not __debug__:
                        raise RuntimeError('IV63 authority requires assertions enabled.')
                    return None

                def exec_module(self, module):
                    if not __debug__:
                        raise RuntimeError('IV63 authority requires assertions enabled.')
                    index = len(staged)
                    staged.append((module.__name__, module))
                    module.__file__ = str(root/('p13/generalization_authority.py' if index == 0 else 'p15/decoder_authority.py'))
                    if index == failed_index:
                        if disposition == 'none':
                            sys.modules[module.__name__] = None
                        elif disposition == 'replacement':
                            sys.modules[module.__name__] = replacement
                        elif disposition == 'deleted':
                            del sys.modules[module.__name__]
                        raise sentinel

            def probe_spec(name, path):
                if not __debug__:
                    raise RuntimeError('IV63 authority requires assertions enabled.')
                return importlib.util.spec_from_loader(name, ProbeLoader(), origin=str(path))

            try:
                for name in names:
                    sys.modules.pop(name, None)
                importlib.util.spec_from_file_location = probe_spec
                try:
                    _support_module()
                except BaseException as error:
                    assert error is sentinel
                else:
                    raise AssertionError('Unknown loader failure swallowed.')
                for index, (name, module) in enumerate(staged):
                    if index == failed_index and disposition in ('none', 'replacement'):
                        assert name in sys.modules
                        assert sys.modules[name] is (None if disposition == 'none' else replacement)
                    else:
                        assert name not in sys.modules
            finally:
                importlib.util.spec_from_file_location = original_spec
                for name in names:
                    if name in before:
                        sys.modules[name] = before[name]
                    else:
                        sys.modules.pop(name, None)


def self_check(fixture):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    check_hand_anchors(fixture)
    check_rounding(fixture)
    check_stored_scale_boundary()
    check_zero_and_roles()
    check_raw_guards()
    check_protocol()
    check_complete_prefixes(fixture)
    check_projection_inventory(fixture)
    check_collector_identity(fixture)
    check_loader_identity()
    root = Path(__file__).resolve().parents[1]
    check_cache_stages(_support_module,
                       ('book_iv_oracle_p13_generalization_authority', 'book_iv_oracle_p15_decoder_authority'),
                       (root/'p13'/'generalization_authority.py', root/'p15'/'decoder_authority.py'))


# Public projection uses only stopped/completed FIRST evidence and adopted literals.
COUNT_FIELDS = ('clipped', 'saturated', 'lowEndpoint', 'highEndpoint', 'zeroPointCode')
HELPERS = {
    'DEFAULT_IV63': {'helper'},
    'quantizationState': {'helper', 'value'},
    'roundTiesToEven': {'helper', 'value'},
    'evaluateQuantization': {'helper', 'value', 'prefix'},
    'quantizationTrace': {'helper', 'calls'},
}
_tensor = _SUPPORT._tensor


def _decisions(evidence, index):
    cell = evidence['cells'][index]
    zp = evidence['groups'][cell['group']]['zeroPoint']
    return [cell['saturation'], int(cell['code'] == 0), int(cell['code'] == evidence['qmax']), int(cell['code'] == zp)]


def _counts(evidence, indices):
    counts = [0]*5
    for index in indices:
        for column, value in enumerate([evidence['clipping'][index]]+_decisions(evidence, index)):
            counts[column] += value
    return counts


def _texts(policies, omitted):
    return dict(
        rawFields=list(FIELDS), weightFields=list(FIELDS[3:9]), modeNames=['perTensor', 'perOutputChannel'],
        fitBoundFields=['lower', 'upper'], calibrationFields=['lower', 'upper', 'span', 'scale'],
        zeroPointOperandFields=['negativeLower', 'zeroRatio'], integerStageFields=['rounded', 'candidate', 'code', 'centered'],
        codeDecisionFields=list(COUNT_FIELDS[1:]), countFields=list(COUNT_FIELDS),
        affinePaths=['original', 'clipped', 'reconstructed'], errorFamilies=['clipping', 'quantization', 'total'],
        reductionFields=['sse', 'maxAbs'], groupPolicies=policies, uncomputed=omitted,
        rawPolicy='Exactly twelve own data descriptors are captured before all finite guards, all finite guards before any domains, then prefix last; no coercion, getters, merge or reread. bits/mode are VALUE; all ten remaining raw floats and their copies are WORD including -0.',
        roundingPolicy='Actual stored binary64 quotient first; nearest represented integer with exact ties to even, including negative halves; integer zero canonical +0. Never Math.round, epsilon, decimal preprocessing or RNE(scaled+zeroPoint). Public RNE input bound [-512,512].',
        zeroPolicy='Zero span assigns scale1,zeroPoint0,codes0,reconstructed+0 without fictitious division/RNE/dequantization arithmetic. Per-group absent tensors and reasons are saved in uncomputed. A nonzero span producing scale0 throws UNAVAILABLE before division by that scale.',
        arithmeticPolicy='All floating arithmetic is separately binary64 RN-even with gradual underflow. Three complete affine paths independently compute every product then ordered +0 accumulation; all cell/feature orders and WORD signs are retained. No native elementary calls.',
        errorPolicy='Three direct weight differences and three direct output differences each own their squares, absolutes, underflow flags and ordered SSE/maxAbs reductions. SSE uses squared units, maxAbs original units. No sqrt, relative norm, tolerance or inferred total from components; SSE0 is numeric zero, not WORD identity.',
        limitsPolicy='Isolated authored weight-only affine xW toy, not a quantized transformer, training run, integer hardware kernel or packed allocation. No speed, RAM, latency, throughput, quality, perplexity or deployment claim. No model/API/download or hidden computation.')


def _projection(e, prefix, trace):
    s, q = e['state'], e['qmax']
    group_count = 1 if s['mode'] == 0 else 2
    original, clipped, x = e['weights'], e['clipped'], e['input']
    shape, axes = [3, 2], ['InputFeature', 'OutputFeature']
    trace.add(prefix+'_inputs', 'Capture all twelve validated raw controls', 'Q=2**bits-1; groups=(mode==0?1:2)',
              'All own data descriptors, then all finite operands, then all domains and finally the ASCII prefix were checked before this first frame. Weights use InputFeature,OutputFeature row storage.',
              dict(s), dict(Q=q, groups=group_count))
    for cell in range(6):
        trace.add(prefix+f'_clip_{cell}', f'Clip weight cell {cell}', 'clipped=max(-clip,min(clip,original)); clippedFlag=(original<-clip||original>clip)',
                  'Compare the original operand with the strict symmetric bounds. Equality is not clipping; preserve the original and selected clipped WORD including -0.',
                  dict(cell=cell, original=original[cell], clip=s['clip']), dict(clipped=clipped[cell], clippedFlag=e['clipping'][cell]))
    tensors = [
        _tensor(prefix+'_Raw', [12], ['RawField'], list(s.values()), 'Captured raw12 in declared order: bits,mode VALUE; clip,all six weights,all three inputs WORD including -0.'),
        _tensor(prefix+'_X', [3], ['InputFeature'], x, 'Actual captured x0,x1,x2 words; one row-feature input, no bias.'),
        _tensor(prefix+'_WOriginal', shape, axes, original, 'All six captured original weight words in w00,w01,w10,w11,w20,w21 row-major order; explicit transpose of column-weight notation.'),
        _tensor(prefix+'_WClipped', shape, axes, clipped, 'Actual max(-clip,min(clip,w)) selections before calibration; original W remains unchanged.'),
        _tensor(prefix+'_ClipFlags', shape, axes, e['clipping'], 'Strict original<-clip or original>clip decisions; endpoints equal to clip are not clipped.', 'int32'),
        _tensor(prefix+'_CellGroups', shape, axes, [0 if s['mode'] == 0 else i % 2 for i in range(6)], 'Global mode maps all cells to group0; per-output mode maps output feature j to group j.', 'int32'),
    ]
    policies, omitted = [], []
    for g in e['groups']:
        number, members = g['index'], g['indices']
        gp = prefix+f'_g{number}'
        previous_lower, previous_upper = 0.0, 0.0
        fit = []
        for offset, cell in enumerate(members):
            lower, upper = g['lowerPartials'][offset], g['upperPartials'][offset]
            trace.add(gp+f'_fit_{cell}', f'Group {number}: include cell {cell} in calibration', 'lower=min(previousLower,clipped); upper=max(previousUpper,clipped)',
                      'Both fit bounds start at literal +0 and visit group cells in input/row-major order. The lower bound can retain -0 while the upper is +0.',
                      dict(group=number, cell=cell, previousLower=previous_lower, previousUpper=previous_upper, clipped=clipped[cell]), dict(lower=lower, upper=upper))
            previous_lower, previous_upper = lower, upper
            fit.extend([lower, upper])
        trace.add(gp+'_span', f'Group {number}: classify the actual span', 'span=upper-lower; zeroGroup=(span==0)',
                  'Including zero makes span zero exactly for a clipped all-zero group. A positive span whose scale underflows is a different branch.',
                  dict(group=number, lower=g['lower'], upper=g['upper']), dict(span=g['span'], zeroGroup=g['zeroGroup']))
        extras = []
        if g['zeroGroup']:
            policies.append(gp+': all-zero policy; scale=1, zeroPoint=0, codes=0, reconstructed=+0 assigned; no scale division, zero-point division/RNE, cell division/RNE or arithmetic dequantization executed.')
            for suffix in ('ZeroPointOperands', 'RoundedZero', 'Scaled', 'IntegerStages'):
                omitted.append(gp+'_'+suffix+': omitted because this all-zero group assigns policy values without the corresponding arithmetic.')
            trace.add(gp+'_zero_policy', f'Group {number}: assign the explicit all-zero convention', 'policy: scale=1; zeroPoint=0',
                      'These are assigned policy values, not a division or integer-rounding result. Uncomputed arithmetic tensors are omitted with saved reasons.',
                      dict(group=number, lower=g['lower'], upper=g['upper'], span=g['span']), dict(scale=g['scale'], zeroPoint=g['zeroPoint']))
        else:
            trace.add(gp+'_scale', f'Group {number}: divide the nonzero span by Q', 'scale=span/Q',
                      'This is the actual stored binary64 quotient. If it is zero the computation becomes unavailable before any division by this scale; no epsilon or minimum-scale repair is allowed.',
                      dict(group=number, span=g['span'], Q=q), dict(scale=g['scale']))
            if g['scale'] == 0:
                return None  # The retained graph ended here; no later projection exists.
            trace.add(gp+'_zero_point', f'Group {number}: round the stored zero-point quotient', 'negativeLower=-lower; zeroRatio=negativeLower/scale; roundedZero=RNE(zeroRatio); zeroPoint=max(0,min(Q,roundedZero))',
                      'Integer nearest-even acts on the stored binary64 division result. Zero point and rounding decisions are small exact integers; the operand WORD signs are retained.',
                      dict(group=number, lower=g['lower'], scale=g['scale'], Q=q),
                      dict(negativeLower=g['negatedLower'], zeroRatio=g['zeroRatio'], roundedZero=g['zeroRounding']['rounded'], zeroPoint=g['zeroPoint']))
            extras.extend([
                _tensor(gp+'_ZeroPointOperands', [2], ['ZeroPointOperand'], [g['negatedLower'], g['zeroRatio']], 'Actual unary -lower and stored (-lower)/scale operands; no ideal rational quotient substitution.'),
                _tensor(gp+'_RoundedZero', [1], ['Scalar'], [g['zeroRounding']['rounded']], 'Actual nearest-even integer decision on the stored zero-point quotient, before clamping.', 'int32'),
            ])
            policies.append(gp+': nonzero calibration; actual span/Q, (-lower)/scale, integer nearest-even then zero-point clamp; every cell divides by the stored scale, rounds before adding zeroPoint, clamps, centers and multiplies.')
        scaled, stages = [], []
        for cell in members:
            c = e['cells'][cell]
            decisions = _decisions(e, cell)
            if g['zeroGroup']:
                trace.add(gp+f'_policy_{cell}', f'Group {number}: assign zero policy at cell {cell}', 'policy: code=0; reconstructed=+0; saturated=0; lowEndpoint=1; highEndpoint=0; zeroPointCode=1',
                          'The clipped cell is numerically zero. Code, reconstruction and decisions are assigned by the explicit policy; no scaled quotient, rounded integer, centered subtraction or dequantization product is claimed.',
                          dict(group=number, cell=cell, clipped=clipped[cell]),
                          dict(code=c['code'], reconstructed=c['reconstructed'], saturated=decisions[0], lowEndpoint=decisions[1], highEndpoint=decisions[2], zeroPointCode=decisions[3]))
            else:
                rounded = c['rounding']['rounded']
                trace.add(gp+f'_quantize_{cell}', f'Group {number}: quantize cell {cell} using its stored quotient', 'scaled=clipped/scale; rounded=RNE(scaled); candidate=rounded+zeroPoint; code=max(0,min(Q,candidate)); centered=code-zeroPoint; reconstructed=centered*scale',
                          'Round before adding the zero point, including negative halfway values. Strict candidate saturation differs from code endpoint occupancy. Reconstruction is this actual binary64 product.',
                          dict(group=number, cell=cell, clipped=clipped[cell], scale=g['scale'], zeroPoint=g['zeroPoint'], Q=q),
                          dict(scaled=c['scaled'], rounded=rounded, candidate=c['candidate'], code=c['code'], centered=c['centered'], reconstructed=c['reconstructed'], saturated=decisions[0], lowEndpoint=decisions[1], highEndpoint=decisions[2], zeroPointCode=decisions[3]))
                scaled.append(c['scaled']); stages.extend([rounded, c['candidate'], c['code'], c['centered']])
        if not g['zeroGroup']:
            extras.extend([
                _tensor(gp+'_Scaled', [len(members)], ['GroupCell'], scaled, 'Actual clipped/scale binary64 quotient for each listed group member, before integer RNE.'),
                _tensor(gp+'_IntegerStages', [len(members), 4], ['GroupCell', 'IntegerStage'], stages, 'Actual rounded,candidate,code,centered integer decisions for each listed group member; RNE precedes zero-point addition.', 'int32'),
            ])
        counts = _counts(e, members)
        tensors.extend([
            _tensor(gp+'_Members', [len(members)], ['GroupCell'], members, 'Actual row-major weight-cell indices in this calibration group, in fit and quantization visit order.', 'int32'),
            _tensor(gp+'_FitOperands', [len(members)+1], ['FitOperand'], [0.0]+[clipped[cell] for cell in members], 'Literal +0 followed by the actual clipped group words used by both ordered fit folds.'),
            _tensor(gp+'_FitPartials', [len(members), 2], ['GroupCell', 'FitBound'], fit, 'Actual lower,upper after each group member; retain lower -0 and upper +0 as produced.'),
            _tensor(gp+'_Calibration', [4], ['CalibrationField'], [g['lower'], g['upper'], g['span'], g['scale']], 'Saved lower,upper,span,scale WORDs. For a zero group scale=1 is an explicit assigned policy, not a division result.'),
            _tensor(gp+'_ZeroGroup', [1], ['Scalar'], [g['zeroGroup']], 'Decision 1 for span==0, otherwise 0; this does not classify a positive-span zero-scale fault as a zero group.', 'int32'),
            _tensor(gp+'_ZeroPoint', [1], ['Scalar'], [g['zeroPoint']], 'Saved integer zero point; assigned 0 for a zero group, otherwise clamped actual RNE((-lower)/scale).', 'int32'),
            *extras,
            _tensor(gp+'_Counts', [5], ['CountField'], counts, 'Independently accumulated group counts: clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode; occupancy does not imply saturation.', 'int32'),
        ])
        trace.add(gp+'_counts', f'Group {number}: save the five decision counts', 'counts=sum(each actual cell decision in this group)',
                  'Each decision is counted from its actual current cell; clipping, strict saturation and endpoint/zero-point occupancy remain distinct.',
                  dict(group=number, cells=len(members)), dict(zip(COUNT_FIELDS, counts)))
    counts = _counts(e, range(6))
    tensors.extend([
        _tensor(prefix+'_Codes', shape, axes, e['codes'], 'Actual code integers restored to original row-major weight order; ordinary int32 records, not packed b-bit allocations.', 'int32'),
        _tensor(prefix+'_WReconstructed', shape, axes, e['reconstructed'], 'Actual centered*scale words for nonzero groups; explicit policy +0 for zero groups, restored to original weight order.'),
        _tensor(prefix+'_CodeFlags', [3, 2, 4], ['InputFeature', 'OutputFeature', 'CodeDecision'], [v for cell in range(6) for v in _decisions(e, cell)], 'Per-cell saturated,lowEndpoint,highEndpoint,zeroPointCode flags; zero policy assigns 0,1,0,1.', 'int32'),
        _tensor(prefix+'_Counts', [5], ['CountField'], counts, 'Actual whole-tensor counts independently accumulated from cell decisions: clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode.', 'int32'),
    ])
    trace.add(prefix+'_counts', 'Save whole-tensor decision counts', 'counts=sum(each actual cell decision across groups)',
              'These exact source decisions describe this quantizer, not measured hardware or model quality.',
              dict(cells=6, groups=group_count), dict(zip(COUNT_FIELDS, counts)))
    for path, weights in (('original', original), ('clipped', clipped), ('reconstructed', e['reconstructed'])):
        a = e['paths'][path]
        for j in range(2):
            previous = 0.0
            for i in range(3):
                cell = 2*i+j
                trace.add(prefix+f'_{path}_{i}_{j}', f'{path}: input {i} contributes to output {j}', 'product=x*weight; partial=previous+product',
                          'Compute this binary64 product, then add to the saved running sum. Visit output features 0,1 and input features 0,1,2; include every zero product.',
                          dict(inputFeature=i, outputFeature=j, x=x[i], weight=weights[cell], previous=previous),
                          dict(product=a['products'][cell], partial=a['partials'][cell]))
                previous = a['partials'][cell]
        ap = prefix+'_'+path
        tensors.extend([
            _tensor(ap+'_Products', shape, axes, a['products'], 'Actual x_i*weight_ij products, stored row-major; computation visits output feature then input feature.'),
            _tensor(ap+'_Partials', shape, axes, a['partials'], 'Actual running binary64 sums after each product; each output starts from literal +0.'),
            _tensor(ap+'_Y', [2], ['OutputFeature'], a['output'], 'Actual independently accumulated xW output for this path; no bias, FMA, reassociation or error-based reconstruction.'),
        ])
    output = tensors[-1]
    for space, values, eshape, eaxes in (
            ('weight', [original, clipped, e['reconstructed']], shape, axes),
            ('output', [e['paths'][path]['output'] for path in ('original', 'clipped', 'reconstructed')], [2], ['OutputFeature'])):
        for family, reference, actual in (('clipping', values[0], values[1]), ('quantization', values[1], values[2]), ('total', values[0], values[2])):
            err, ep = e['errors'][space][family], prefix+'_'+space+'_'+family
            previous_sse, previous_max = 0.0, 0.0
            reductions = []
            for cell in range(len(reference)):
                trace.add(ep+f'_{cell}', f'Error cell {cell}: direct difference and independent reductions', 'difference=actual-reference; square=difference*difference; SSE=previousSSE+square; maxAbs=max(previousMaxAbs,abs(difference))',
                          'Retain the original signed residual even if its square underflows. Every error family has its own subtraction, square, ordered +0 SSE fold and +0 maximum fold; no component sums manufacture total error.',
                          dict(cell=cell, reference=reference[cell], actual=actual[cell], previousSSE=previous_sse, previousMaxAbs=previous_max),
                          dict(difference=err['differences'][cell], square=err['squares'][cell], absolute=err['absolutes'][cell], squaredUnderflow=err['squareUnderflow'][cell], sse=err['ssePartials'][cell], maxAbs=err['maxPartials'][cell]))
                previous_sse, previous_max = err['ssePartials'][cell], err['maxPartials'][cell]
                reductions.extend([previous_sse, previous_max])
            tensors.extend([
                _tensor(ep+'_Difference', eshape, eaxes, err['differences'], 'Actual direct actual-reference binary64 differences, preserving signed zero; not a sum of rounded component differences.'),
                _tensor(ep+'_Squares', eshape, eaxes, err['squares'], 'Actual difference*difference binary64 products; zero squares can conceal nonzero residuals.'),
                _tensor(ep+'_Absolute', eshape, eaxes, err['absolutes'], 'Actual Math.abs of each saved difference, in the original weight or output units.'),
                _tensor(ep+'_SquaredUnderflow', eshape, eaxes, err['squareUnderflow'], 'Flag 1 exactly when difference!=0 and its actual rounded square==0; otherwise 0.', 'int32'),
                _tensor(ep+'_ReductionPartials', [len(reference), 2], ['ErrorCell', 'ReductionField'], reductions, 'Actual running SSE,maxAbs after each cell in row-major weight or increasing output-feature order, from literal +0,+0.'),
                _tensor(ep+'_Summary', [2], ['ReductionField'], [err['sse'], err['maxAbs']], 'Saved SSE,maxAbs; SSE has squared weight/output units and maxAbs has the original corresponding units. No square root or relative-error denominator.'),
            ])
    return dict(state=dict(s), output=output, tensors=tensors, texts=_texts(policies, omitted))


def _root_projection(result, trace):
    s, tensors = result['state'], result['tensors']
    first = trace.steps[0]['outputs']
    counts = next(t['values'] for t in tensors if t['id'] == 'quantization_Counts')
    summary = dict(bits=s['bits'], mode=s['mode'], inputFeatures=3, outputFeatures=2,
                   groups=first['groups'], codeMax=first['Q'], **dict(zip(COUNT_FIELDS, counts)),
                   expCalls=0, sqrtCalls=0, nativeElementaryCalls=0, frames=len(trace.steps)+1, tensorCount=len(tensors))
    trace.add('finish', 'Save the actual quantizer source graph counts', 'output=quantization_reconstructed_Y; counts=quantization_Counts; nativeElementaryCalls=0',
              'Copy the saved whole-tensor decisions and source graph sizes after all three actual affine paths and all six direct error reductions. Source counts do not measure hardware speed, storage or model quality.',
              dict(bits=s['bits'], mode=s['mode'], groups=first['groups'], codeMax=first['Q']), summary)
    texts = dict(result['texts'])
    texts.update(
        tracePolicy='Exact unchanged decoderTrace alias. Empty/duplicate IDs fail before finite operands; the 512-frame cap follows operand capture. Frames are detached finite six-field snapshots. Full raw/domain/prefix preflight precedes the first frame; a positive-span zero-scale fault retains only the actual collector prefix. Every saved frame output is copied to root outputs as frameId_key.',
        summaryPolicy='All sixteen primary summary fields and their finish aliases use VALUE choices, dimensions, decisions or source counts. Raw tensor fields0,1 use VALUE and fields2..11 WORD. Other floating operands/results/copies use WORD including -0; explicitly structural integers use VALUE. Helper output is the very same saved reconstructed_Y TensorRecord in its tensors list. No natives field or empty-native tensor.',
        validationPolicy='SOURCE IMPLEMENTATION ONLY. All checks UNRUN under the human FluxGeo hold: imports, numerical references/oracles, fixture generation, tests, typecheck, build, browser, accessibility, offline and performance. Source inventory requires owner adoption; runtime validation and chapter acceptance remain pending.')
    outputs = dict(summary)
    for key, value in trace.outputs.items():
        if key in outputs:
            raise RuntimeError('IV63 output aliases must be unique.')
        outputs[key] = value
    return dict(status='defined', outputs=outputs, steps=list(trace.steps), tensors=tensors, texts=texts)


def _evaluate(value, prefix, trace):
    captured = raw_state(value)
    _SUPPORT._prefix(prefix)
    try:
        evidence = mechanisms(captured)
    except StoppedQuantization as error:
        if type(error) is not StoppedQuantization:
            raise
        _projection(error.evidence, prefix, trace)
        raise
    return _projection(evidence, prefix, trace)


def _expected_public(state):
    name = None
    if type(state) is dict and type(state.get('helper')) is str:
        candidate = state['helper']
        if candidate in HELPERS and set(state) == HELPERS[candidate]:
            name = candidate
    if name == 'DEFAULT_IV63':
        return raw_state(DEFAULT_STATE), name, None
    trace = _SUPPORT.PublicTrace() if name in ('evaluateQuantization', 'quantizationTrace') or name is None else None
    try:
        if name == 'quantizationState':
            result = raw_state(state['value'])
        elif name == 'roundTiesToEven':
            result = round_ties_to_even(state['value'])
        elif name == 'quantizationTrace':
            _SUPPORT._trace_calls(state['calls'], trace)
            result = trace.snapshot()
        elif name == 'evaluateQuantization':
            result = dict(result=_evaluate(state['value'], state['prefix'], trace), trace=trace.snapshot())
        else:
            result = _root_projection(_evaluate(state, 'quantization', trace), trace)
    except Fault as error:
        if (type(error) not in (Fault, _SUPPORT._GENERIC.SemanticFault, StoppedQuantization)
                or error.code not in ('INVALID_INPUT', 'NONFINITE', 'UNAVAILABLE', 'UNSUPPORTED_SIZE')):
            raise
        result = (_SUPPORT._captured(error, trace) if name is not None else
                  dict(status='unavailable', code=error.code, reason=str(error)))
        return result, name, error.code
    return result, name, None


def _nodes(value, path=()):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    nodes = [(path, value)]
    if type(value) is dict:
        for key, child in value.items():
            nodes.extend(_nodes(child, path+(key,)))
    elif type(value) is list:
        for index, child in enumerate(value):
            nodes.extend(_nodes(child, path+(index,)))
    return nodes


def check_protocol():
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    assert list(verify({'value': -0.5, 'helper': 'roundTiesToEven'}, -0.0)) == ['status', 'chapter', 'scope', 'helper']
    assert verify({'helper': 'roundTiesToEven', 'value': 1.5}, 2)['status'] == 'verified-helper'
    assert verify({'helper': 'roundTiesToEven', 'value': '1'},
                  {'error': {'code': 'NONFINITE', 'reason': 'roundTiesToEven input must be finite.'}})['code'] == 'NONFINITE'
    assert verify({'helper': 'quantizationState', 'value': None},
                  {'error': {'code': 'INVALID_INPUT', 'reason': 'state must be a plain object.'}})['status'] == 'verified-expected-helper-fault'
    invalid_root = dict(status='unavailable', code='INVALID_INPUT', reason='state must have exactly '+', '.join(FIELDS)+' as own fields.')
    assert verify(dict(DEFAULT_STATE, helper='DEFAULT_IV63'), invalid_root)['status'] == 'verified-expected-fault'
    assert verify({'helper': 'quantizationTrace', 'calls': [
        {'id': 'a', 'label': '', 'equation': '', 'explanation': '', 'inputs': {'x': 1}, 'outputs': {'y': -0.0}}]},
        {'outputs': {'a_y': -0.0}, 'steps': [
            {'id': 'a', 'label': '', 'equation': '', 'explanation': '', 'inputs': {'x': 1}, 'outputs': {'y': -0.0}}]})['helper'] == 'quantizationTrace'
    # No whole successful numerical producer baseline is synthesized here.
    global mechanisms
    saved = mechanisms
    class ForeignFault(Fault):
        pass
    class ForeignStopped(StoppedQuantization):
        pass
    marker = None
    def foreign(value):
        if not __debug__:
            raise RuntimeError('IV63 authority requires assertions enabled.')
        raise marker
    try:
        mechanisms = foreign
        for marker in (ForeignFault('INVALID_INPUT', 'foreign semantic subclass'), ForeignStopped({})):
            for query in (dict(DEFAULT_STATE), {'helper': 'evaluateQuantization', 'value': dict(DEFAULT_STATE), 'prefix': 'p'}):
                try:
                    verify(query, {})
                except BaseException as error:
                    assert error is marker
                else:
                    raise AssertionError('Foreign Fault subclasses must escape before projection or record comparison.')
    finally:
        mechanisms = saved


def check_complete_prefixes(fixture):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    for case in fixture['faultCases']:
        trace = _SUPPORT.PublicTrace()
        try:
            _evaluate(case['state'], 'p', trace)
        except StoppedQuantization as error:
            assert error.code == case['code'] and str(error) == case['reason']
            evidence = error.evidence
        else:
            raise AssertionError('Scale underflow must retain a stopped graph.')
        assert len(trace.steps) == case['prefixFrames']
        assert len(trace.outputs) == case['prefixAliases']
        failed = case['failedGroup']
        assert trace.steps[-1]['id'] == f'p_g{failed}_scale'
        assert list(trace.steps[-1]['inputs']) == ['group', 'span', 'Q']
        assert list(trace.steps[-1]['outputs']) == ['scale']
        assert word(trace.steps[-1]['outputs']['scale']) == '0000000000000000'
        assert word(evidence['groups'][-1]['scale']) == '0000000000000000'
        assert 'paths' not in evidence and 'errors' not in evidence
        expected_ids = ['p_inputs']+[f'p_clip_{i}' for i in range(6)]
        for group in range(failed+1):
            members = list(range(6)) if case['state']['mode'] == 0 else [group, group+2, group+4]
            expected_ids += [f'p_g{group}_fit_{i}' for i in members]+[f'p_g{group}_span']
            if group == failed:
                expected_ids.append(f'p_g{group}_scale')
            elif evidence['groups'][group]['zeroGroup']:
                expected_ids += [f'p_g{group}_zero_policy']+[f'p_g{group}_policy_{i}' for i in members]+[f'p_g{group}_counts']
            else:
                expected_ids += [f'p_g{group}_scale', f'p_g{group}_zero_point']+[f'p_g{group}_quantize_{i}' for i in members]+[f'p_g{group}_counts']
        assert [frame['id'] for frame in trace.steps] == expected_ids
        assert list(trace.outputs) == [frame['id']+'_'+key for frame in trace.steps for key in frame['outputs']]
        # Expected complete fault envelopes are built before comparison, never an optional empty prefix.
        envelope, helper, fault = _expected_public({'helper': 'evaluateQuantization', 'value': case['state'], 'prefix': 'p'})
        assert helper == 'evaluateQuantization' and fault == 'UNAVAILABLE'
        assert list(envelope) == ['error', 'trace'] and list(envelope['trace']) == ['outputs', 'steps']
        bit_exact(envelope['trace'], trace.snapshot())


def check_projection_inventory(fixture):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    for case in fixture['cases']:
        evidence = mechanisms(case['state'])
        trace = _SUPPORT.PublicTrace()
        result = _projection(evidence, 'quantization', trace)
        groups = len(evidence['groups'])
        nonzero = sum(not group['zeroGroup'] for group in evidence['groups'])
        cells = sum(len(group['indices']) for group in evidence['groups'] if not group['zeroGroup'])
        assert result['output'] is result['tensors'][-37]
        assert len(trace.steps) == 62+3*groups+nonzero
        assert len(result['tensors']) == 55+7*groups+4*nonzero
        assert sum(len(t['values']) for t in result['tensors']) == 302+12*groups+3*nonzero+5*cells
        assert len(trace.outputs) == 247+9*groups+3*nonzero+4*cells
        assert len(result['texts']) == 20
        for group in evidence['groups']:
            for suffix in ('ZeroPointOperands', 'RoundedZero', 'Scaled', 'IntegerStages'):
                identifier = 'quantization_g'+str(group['index'])+'_'+suffix
                assert any(t['id'] == identifier for t in result['tensors']) == (not group['zeroGroup'])
        root = _root_projection(result, trace)
        assert len(root['steps']) == 63+3*groups+nonzero and len(root['texts']) == 23
        assert len(root['outputs']) == 279+9*groups+3*nonzero+4*cells
        assert list(root) == ['status', 'outputs', 'steps', 'tensors', 'texts']
        # This is a projection invariant check, never a public positive-verification baseline.


def check_collector_identity(fixture):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    class UnknownCollector(BaseException):
        pass
    sentinel = UnknownCollector('collector identity')
    class Collector:
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            if not __debug__:
                raise RuntimeError('IV63 authority requires assertions enabled.')
            raise sentinel
    for state in [fixture['cases'][0]['state']]+[case['state'] for case in fixture['faultCases']]:
        try:
            _evaluate(state, 'p', Collector())
        except BaseException as error:
            assert error is sentinel
        else:
            raise AssertionError('Unknown collector failure was swallowed.')


def check_cache_stages(load, names, paths):
    if not __debug__:
        raise RuntimeError('IV63 authority requires assertions enabled.')
    before = {name: sys.modules[name] for name in names if name in sys.modules}
    original_spec = importlib.util.spec_from_file_location
    class UnknownStage(BaseException):
        pass
    sentinel = UnknownStage('prestage unknown identity')
    for failed_index in range(len(names)):
        for phase in ('spec', 'create'):
            for outcome in ('none', 'replacement', 'unknown-owned', 'unknown-none', 'unknown-replacement', 'unknown-deleted', 'no-spec', 'no-loader'):
                if phase == 'create' and outcome in ('no-spec', 'no-loader'):
                    continue
                replacement = ModuleType('prestage_replacement')
                executed = []
                def disturb():
                    if not __debug__:
                        raise RuntimeError('IV63 authority requires assertions enabled.')
                    key = names[failed_index]
                    if outcome in ('none', 'unknown-none'):
                        sys.modules[key] = None
                    elif outcome in ('replacement', 'unknown-replacement'):
                        sys.modules[key] = replacement
                    elif outcome == 'unknown-deleted':
                        sys.modules.pop(key, None)
                    if outcome.startswith('unknown-'):
                        raise sentinel
                class ProbeLoader:
                    def create_module(self, spec):
                        if not __debug__:
                            raise RuntimeError('IV63 authority requires assertions enabled.')
                        if names.index(spec.name) == failed_index and phase == 'create':
                            disturb()
                        return None
                    def exec_module(self, module):
                        if not __debug__:
                            raise RuntimeError('IV63 authority requires assertions enabled.')
                        index = names.index(module.__name__)
                        executed.append(index)
                        module.__file__ = str(paths[index])
                        if index:
                            setattr(module, '_GENERIC' if index == 1 else '_SUPPORT', sys.modules[names[index-1]])
                def probe_spec(name, path):
                    if not __debug__:
                        raise RuntimeError('IV63 authority requires assertions enabled.')
                    if names.index(name) == failed_index and phase == 'spec':
                        if outcome == 'no-spec':
                            return None
                        if outcome == 'no-loader':
                            return importlib.util.spec_from_loader(name, None, origin=str(path))
                        disturb()
                    return importlib.util.spec_from_loader(name, ProbeLoader(), origin=str(path))
                try:
                    for name in names:
                        sys.modules.pop(name, None)
                    importlib.util.spec_from_file_location = probe_spec
                    try:
                        load()
                    except BaseException as error:
                        if outcome.startswith('unknown-'):
                            assert error is sentinel
                        else:
                            assert isinstance(error, ImportError)
                    else:
                        raise AssertionError('Prestage interference was admitted.')
                    assert executed == list(range(failed_index))
                    for index, name in enumerate(names):
                        if index == failed_index and outcome in ('none', 'replacement', 'unknown-none', 'unknown-replacement'):
                            assert name in sys.modules and sys.modules[name] is (None if outcome in ('none', 'unknown-none') else replacement)
                        else:
                            assert name not in sys.modules
                finally:
                    importlib.util.spec_from_file_location = original_spec
                    for name in names:
                        if name in before:
                            sys.modules[name] = before[name]
                        else:
                            sys.modules.pop(name, None)
