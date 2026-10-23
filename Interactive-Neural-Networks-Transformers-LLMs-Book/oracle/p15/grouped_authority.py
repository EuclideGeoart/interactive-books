"""IV61 independent FIRST Fraction/RN graph; SOURCE ONLY, all checks UNRUN.

Only generic IV59 arithmetic/native brackets/Graph and its generic IV54 provider
are reused. Private semantic IDs below are NOT an adopted public trace schema.
Public binding follows the signed actual owner adoption after this FIRST.
No IV61 producer or canonical source was read before saving this graph.
"""
from fractions import Fraction as Q
from pathlib import Path
import importlib.util
import sys


def _support():
    base = Path(__file__).resolve().parents[1]
    paths = {
        'book_iv_oracle_p15_decoder_authority': base / 'p15' / 'decoder_authority.py',
        'book_iv_oracle_p13_generalization_authority': base / 'p13' / 'generalization_authority.py',
    }
    before = {name: sys.modules[name] for name in paths if name in sys.modules}
    for name, path in paths.items():
        if name in before:
            module = before[name]
            if module is None or not isinstance(getattr(module, '__file__', None), (str, Path)) or Path(module.__file__).resolve() != path:
                raise ImportError('IV61 generic module identity collision: '+name)
    name = 'book_iv_oracle_p15_decoder_authority'
    if name in before:
        if any(key not in before for key in paths):
            raise ImportError('IV61 generic cache closure is incomplete.')
        return before[name]
    staged = {}
    try:
        # Stage dependencies ourselves so rollback owns exact objects, never incumbents.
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
                raise ImportError('IV61 generic module identity collision: '+key)
    except BaseException:
        for key, owned in staged.items():
            if sys.modules.get(key) is owned:
                sys.modules.pop(key, None)
        raise
    return sys.modules[name]


_GENERIC = _support()
Fault, require = _GENERIC.Fault, _GENERIC.require
rn, word, bit_exact = _GENERIC.rn, _GENERIC.word, _GENERIC.bit_exact
scalar, primitive = _GENERIC.scalar, _GENERIC.primitive
sqrt_reference, exp_reference = _GENERIC.sqrt_reference, _GENERIC.exp_reference
FIELDS = ('Hq', 'Hkv', 'elementBytes', 'q0', 'q1', 'q2', 'q3',
          'k0', 'k1', 'k2', 'k3', 'v0', 'v1', 'v2', 'v3', 'key0', 'key1')
CHOICES = ('Hq', 'Hkv', 'elementBytes', 'key0', 'key1')
DEFAULT_STATE = dict(zip(FIELDS, (4, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1)))
X = ((1.0, 0.0), (0.0, 1.0))
WQ = (((1.0, 0.0), (1.0, 0.0)), ((0.0, 1.0), (0.0, 1.0)),
      ((1.0, 1.0), (1.0, 1.0)), ((1.0, -1.0), (1.0, -1.0)))
WK = (((1.0, 0.0), (0.0, 1.0)), ((1.0, 1.0), (1.0, -1.0)),
      ((1.0, 0.0), (-1.0, 1.0)), ((0.0, 1.0), (1.0, 0.0)))
WV = (((1.0, 0.0), (0.0, 1.0)), ((2.0, 0.0), (0.0, 2.0)),
      ((1.0, 2.0), (2.0, -1.0)), ((-1.0, 1.0), (1.0, 1.0)))
CAP = 4


def raw_state(value):
    """JSON analogue: capture all 17 values, all finite checks, then all domains."""
    require(type(value) is dict, 'state must be a plain object.', 'INVALID_INPUT')
    require(all(type(key) is str for key in value) and set(value) == set(FIELDS),
            'state must have exactly '+', '.join(FIELDS)+' as own fields.', 'INVALID_INPUT')
    raw = {key: value[key] for key in FIELDS}
    for key in FIELDS:
        x = raw[key]
        require(type(x) in (int, float) and -sys.float_info.max <= x <= sys.float_info.max,
                'state.'+key+' must be an actual finite number.', 'NONFINITE')
    for key in FIELDS:
        x = raw[key]
        if key in ('Hq', 'Hkv'):
            valid = 1 <= x <= 4 and (type(x) is int or x.is_integer())
            reason = key+' must be an integer from 1 to 4.'
        elif key == 'elementBytes':
            valid = x in (2, 4, 8)
            reason = 'elementBytes must be exactly 2, 4 or 8.'
        elif key in ('key0', 'key1'):
            valid = x in (0, 1)
            reason = key+' must be an integer from 0 to 1.'
        else:
            valid = -1 <= x <= 1
            reason = key+' must be between -1 and 1.'
        require(valid, reason, 'INVALID_INPUT')
    require(raw['Hkv'] <= raw['Hq'] and raw['Hq'] % raw['Hkv'] == 0,
            'Hq must be divisible by Hkv, with Hkv no greater than Hq.', 'INVALID_INPUT')
    return {key: int(raw[key]) if key in CHOICES else scalar(raw[key], key) for key in FIELDS}


def _prefix(value):
    letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    require(type(value) is str and bool(value) and value[0] in letters
            and all(c in letters+'0123456789_' for c in value),
            'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.', 'INVALID_INPUT')


def _prepare(value, prefix):
    raw = raw_state(value)
    _prefix(prefix)
    mask = []
    for h in range(raw['Hq']):
        for i in range(2):
            allowed = [j <= i and raw['key'+str(j)] == 1 for j in range(2)]
            require(any(allowed), 'This query has no allowed keys; no probability distribution exists.', 'FULLY_MASKED_ROW')
            mask.extend(allowed)
    return raw, mask


def admit_native(actual, identifier, kind, argument):
    """Own ID/kind/argument admission before CAP4; exp at either zero is +1."""
    require(type(actual) is dict and list(actual) == ['id', 'kind', 'input', 'output'],
            'Native occurrence requires ordered id/kind/input/output.', 'NATIVE_BINDING')
    require(type(actual['id']) is str and actual['id'] == identifier,
            'Native occurrence identity differs.', 'NATIVE_BINDING')
    require(type(actual['kind']) is str and actual['kind'] == kind and kind in ('sqrt', 'exp'),
            'Native occurrence kind differs.', 'NATIVE_BINDING')
    argument = scalar(argument)
    bit_exact(actual['input'], argument, identifier+'.input')
    output = scalar(actual['output'], identifier+'.output')
    require(output > 0, 'Native output must be positive finite.', 'NATIVE_OUTPUT')
    bracket = sqrt_reference(argument) if kind == 'sqrt' else exp_reference(argument)
    if kind == 'exp' and argument == 0:
        require(word(output) == word(1.0), 'exp(0) must be exact +1.', 'NATIVE_OUTPUT')
    require(abs(int(word(output), 16)-int(word(bracket['reference']), 16)) <= CAP,
            'Native output exceeds four positive ordered word steps.', 'NATIVE_OUTPUT')
    return output


class NativeGraph(_GENERIC.Graph):
    """Private graph using IV61 admission, never IV59 task evaluation."""
    def native(self, identifier, kind, argument):
        require(self.cursor < len(self.natives), 'Missing native occurrence '+identifier, 'NATIVE_BINDING')
        output = admit_native(self.natives[self.cursor], identifier, kind, argument)
        self.cursor += 1
        return self.save(identifier, kind, [scalar(argument)], output)


def _project(graph, prefix, label, bank, count, raw):
    values, evidence = [], []
    for h in range(count):
        for i in range(2):
            for d in range(2):
                base = prefix+f'.{label}.{h}.{i}.{d}'
                p0 = graph.op(base+'.p0', '*', X[i][0], bank[h][0][d])
                p1 = graph.op(base+'.p1', '*', X[i][1], bank[h][1][d])
                unscaled = graph.op(base+'.direct', '+', p0, p1)
                output = graph.op(base+'.gain', '*', unscaled, raw[label+str(h)])
                values.append(output)
                evidence.append(dict(products=[p0, p1], unscaled=unscaled, gain=raw[label+str(h)], output=output))
    return dict(values=values, evidence=evidence)


def _evaluate(raw, mask, graph, prefix):
    hq, hkv = raw['Hq'], raw['Hkv']
    groups = [h // (hq // hkv) for h in range(hq)]
    queries = _project(graph, prefix, 'q', WQ, hq, raw)
    keys = _project(graph, prefix, 'k', WK, hkv, raw)
    values = _project(graph, prefix, 'v', WV, hkv, raw)
    scale = graph.native(prefix+'.sqrtDk', 'sqrt', 2.0)
    scores, dots, dot_products = [], [], []
    for h in range(hq):
        g = groups[h]
        for i in range(2):
            for j in range(2):
                base = prefix+f'.score.{h}.{i}.{j}'
                products = [graph.op(base+f'.p{d}', '*', queries['values'][(h*2+i)*2+d],
                                     keys['values'][(g*2+j)*2+d]) for d in range(2)]
                dot = graph.op(base+'.direct', '+', products[0], products[1])
                dots.append(dot)
                dot_products.extend(products)
                scores.append(graph.op(base+'.scale', '/', dot, scale))
    probabilities, terms, rows = [], [], []
    for h in range(hq):
        for i in range(2):
            base = prefix+f'.softmax.{h}.{i}'
            start = (h*2+i)*2
            allowed = [j for j in range(2) if mask[start+j]]
            maximum = scores[start+allowed[0]]
            for j in allowed[1:]:
                maximum = graph.maximum(base+f'.max{j}', maximum, scores[start+j])
            shifted, row_terms = {}, [0.0, 0.0]
            for j in allowed:
                shifted[j] = graph.op(base+f'.shift{j}', '-', scores[start+j], maximum)
                row_terms[j] = graph.native(base+f'.exp{j}', 'exp', shifted[j])
            denominator = graph.sum(base+'.denominator', row_terms)
            require(denominator['total'] > 0, 'Softmax denominator must be positive.', 'ZERO_DIVISOR')
            row_p = [graph.op(base+f'.prob{j}', '/', row_terms[j], denominator['total'])
                     if mask[start+j] else 0.0 for j in range(2)]
            probabilities.extend(row_p)
            terms.extend(row_terms)
            rows.append(dict(maximum=maximum, shifted=shifted, terms=row_terms,
                             denominator=denominator, probabilities=row_p))
    outputs = [0.0] * (hq*4)
    products, partials, reads = [], [], []
    for h in range(hq):
        g = groups[h]
        for i in range(2):
            for j in range(2):
                for d in range(2):
                    base = prefix+f'.weighted.{h}.{i}.{j}.{d}'
                    target, source = (h*2+i)*2+d, (g*2+j)*2+d
                    product = graph.op(base+'.product', '*', probabilities[(h*2+i)*2+j], values['values'][source])
                    outputs[target] = graph.op(base+'.add', '+', outputs[target], product)
                    products.append(product)
                    partials.append(outputs[target])
                    reads.append(dict(head=h, group=g, cacheOffset=source))
    joined = []
    for i in range(2):
        for h in range(hq):
            for d in range(2):
                value = outputs[(h*2+i)*2+d]
                joined.append(graph.save(prefix+f'.join.{i}.{h}.{d}', 'copy', [value], value))
    nk = graph.op(prefix+'.cache.K', '*', 4.0, float(hkv))
    nv = graph.op(prefix+'.cache.V', '*', 4.0, float(hkv))
    count = graph.op(prefix+'.cache.total', '+', nk, nv)
    payload = graph.op(prefix+'.cache.bytes', '*', count, float(raw['elementBytes']))
    graph.finish()
    return dict(raw=raw, groups=groups, queries=queries, keys=keys, values=values,
                scale=scale, dotProducts=dot_products, dots=dots, scores=scores,
                mask=mask, rows=rows, terms=terms, probabilities=probabilities,
                weightedProducts=products, weightedPartials=partials, cacheReads=reads,
                headOutputs=outputs, joined=joined,
                cache=dict(keyElements=int(nk), valueElements=int(nv), totalElements=int(count), logicalBytes=int(payload)),
                operations=graph.operations)


def mechanisms(state, natives, prefix='grouped'):
    """Private admitted-leaf mechanism evidence, not a public-record verdict."""
    raw, mask = _prepare(state, prefix)
    return _evaluate(raw, mask, NativeGraph(natives), prefix)


class _ReferenceGraph(NativeGraph):
    """Private reference leaves for explicit mechanism checks, never public data."""
    def __init__(self):
        """Explicit private reference-graph construction."""
        if not __debug__:
            raise RuntimeError('IV61 explicit checks require non-optimized mode.')
        super().__init__([])

    def native(self, identifier, kind, argument):
        """Explicit private reference leaf, never an ordinary verification leaf."""
        if not __debug__:
            raise RuntimeError('IV61 explicit checks require non-optimized mode.')
        bracket = sqrt_reference(argument) if kind == 'sqrt' else exp_reference(argument)
        actual = dict(id=identifier, kind=kind, input=argument, output=bracket['reference'])
        self.natives.append(actual)
        return super().native(identifier, kind, argument)


def _reference_mechanisms(state):
    """Explicit private-only mechanism check; no public baseline generation."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    raw, mask = _prepare(state, 'grouped')
    return _evaluate(raw, mask, _ReferenceGraph(), 'grouped')


def _expect_fault(code, action):
    """Only deliberate typed faults satisfy an explicit negative check."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    try:
        action()
    except Fault as error:
        require(error.code == code, 'Unexpected fault code: '+error.code)
        return
    raise AssertionError('Expected '+code)


def check_scalars():
    """Exact ties, cancellation, gradual underflow and WORD sign anchors."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    bit_exact(rn(Q(1)+Q(1, 1 << 53)), 1.0)
    bit_exact(rn(Q(1)+Q(3, 1 << 53)), rn(Q(1)+Q(1, 1 << 51)))
    bit_exact(rn(Q(1, 1 << 1075)), 0.0)
    require(word(rn(Q(-1, 1 << 1075))) == '8000000000000000', 'Negative underflow sign.')
    bit_exact(primitive('+', -0.0, -0.0), -0.0)
    bit_exact(primitive('+', 0.0, -0.0), 0.0)
    bit_exact(primitive('-', -0.0, 0.0), -0.0)
    bit_exact(primitive('-', -1.0, -1.0), 0.0)
    bit_exact(primitive('*', 0.0, -1.0), -0.0)
    bit_exact(primitive('/', -0.0, 2.0), -0.0)
    _expect_fault('ZERO_DIVISOR', lambda: primitive('/', 1.0, 0.0))
    require(Q(*primitive('/', 1.0, 3.0).as_integer_ratio()) != Q(1, 3), 'Division must round.')


def check_raw_guards():
    """All finite checks precede domains, then prefix, then whole-row preflight."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    _expect_fault('INVALID_INPUT', lambda: raw_state([]))
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, extra=1)))
    for key in FIELDS:
        for invalid in (True, '1', None, float('nan'), float('inf'), -float('inf')):
            _expect_fault('NONFINITE', lambda key=key, invalid=invalid: raw_state(dict(DEFAULT_STATE, **{key: invalid})))
    for key in ('Hq', 'Hkv'):
        for invalid in (-0.0, 0, 5, 1.5, 10**308):
            _expect_fault('INVALID_INPUT', lambda key=key, invalid=invalid: raw_state(dict(DEFAULT_STATE, **{key: invalid})))
    for key in FIELDS[3:15]:
        _expect_fault('INVALID_INPUT', lambda key=key: raw_state(dict(DEFAULT_STATE, **{key: 2})))
        bit_exact(raw_state(dict(DEFAULT_STATE, **{key: -0.0}))[key], -0.0)
    for key in ('key0', 'key1'):
        _expect_fault('INVALID_INPUT', lambda key=key: raw_state(dict(DEFAULT_STATE, **{key: 0.5})))
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, elementBytes=3)))
    for hq, hkv in ((4, 3), (3, 2), (2, 4)):
        _expect_fault('INVALID_INPUT', lambda hq=hq, hkv=hkv: raw_state(dict(DEFAULT_STATE, Hq=hq, Hkv=hkv)))
    # A dormant value still beats an earlier invalid head domain.
    _expect_fault('NONFINITE', lambda: _prepare(dict(DEFAULT_STATE, Hq=0, v3=float('nan')), 'bad!'))
    _expect_fault('INVALID_INPUT', lambda: _prepare(dict(DEFAULT_STATE, Hq=3, Hkv=2, key0=0), 'bad!'))
    for prefix in ('', '_x', 'a-b', 'é', 'a\n', None):
        _expect_fault('INVALID_INPUT', lambda prefix=prefix: _prepare(dict(DEFAULT_STATE, key0=0), prefix))
    _expect_fault('FULLY_MASKED_ROW', lambda: mechanisms(dict(DEFAULT_STATE, key0=0), None))
    require(_prepare(dict(DEFAULT_STATE, Hq=3, Hkv=1), 'A_0')[0]['Hq'] == 3, 'Odd query heads are valid.')


def check_native_admission():
    """ID/kind/argument before CAP4, signed-zero arguments, extra/missing leaves."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    import struct
    reference = sqrt_reference(2.0)['reference']
    bits = int(word(reference), 16)
    for distance in (-4, 4):
        value = struct.unpack('>d', (bits+distance).to_bytes(8, 'big'))[0]
        bit_exact(admit_native(dict(id='n', kind='sqrt', input=2.0, output=value), 'n', 'sqrt', 2.0), value)
    for distance in (-5, 5):
        value = struct.unpack('>d', (bits+distance).to_bytes(8, 'big'))[0]
        _expect_fault('NATIVE_OUTPUT', lambda value=value: admit_native(dict(id='n', kind='sqrt', input=2.0, output=value), 'n', 'sqrt', 2.0))
    _expect_fault('NATIVE_BINDING', lambda: admit_native(dict(id='wrong', kind='sqrt', input=2.0, output=-1.0), 'n', 'sqrt', 2.0))
    _expect_fault('NATIVE_BINDING', lambda: admit_native(dict(id='n', kind='exp', input=2.0, output=-1.0), 'n', 'sqrt', 2.0))
    _expect_fault('INVALID_WITNESS', lambda: admit_native(dict(id='n', kind='exp', input=0.0, output=1.0), 'n', 'exp', -0.0))
    for zero in (0.0, -0.0):
        bit_exact(admit_native(dict(id='n', kind='exp', input=zero, output=1.0), 'n', 'exp', zero), 1.0)
        _expect_fault('NATIVE_OUTPUT', lambda zero=zero: admit_native(dict(id='n', kind='exp', input=zero, output=rn(Q(1)+Q(1, 1 << 52))), 'n', 'exp', zero))
    _expect_fault('NATIVE_OUTPUT', lambda: admit_native(dict(id='n', kind='sqrt', input=2.0, output=0.0), 'n', 'sqrt', 2.0))
    _expect_fault('NONFINITE', lambda: admit_native(dict(id='n', kind='sqrt', input=2.0, output=float('inf')), 'n', 'sqrt', 2.0))
    _expect_fault('NATIVE_BINDING', lambda: mechanisms(DEFAULT_STATE, []))
    graph = NativeGraph([dict(id='extra', kind='exp', input=0.0, output=1.0)])
    _expect_fault('NATIVE_BINDING', graph.finish)
    for kind, argument in (('sqrt', 2.0), ('exp', -4.0), ('exp', -1.0)):
        bracket = sqrt_reference(argument) if kind == 'sqrt' else exp_reference(argument)
        bit_exact(rn(bracket['lower']), rn(bracket['upper']))
    reference = exp_reference(-1.0)['reference']
    bits = int(word(reference), 16)
    for distance in (-5, -4, 4, 5):
        value = struct.unpack('>d', (bits+distance).to_bytes(8, 'big'))[0]
        leaf = dict(id='e', kind='exp', input=-1.0, output=value)
        if abs(distance) <= 4:
            bit_exact(admit_native(leaf, 'e', 'exp', -1.0), value)
        else:
            _expect_fault('NATIVE_OUTPUT', lambda leaf=leaf: admit_native(leaf, 'e', 'exp', -1.0))
    for kind, argument in (('sqrt', 0.0), ('exp', -257.0), ('exp', 1.0)):
        _expect_fault('REFERENCE_DOMAIN', lambda kind=kind, argument=argument: admit_native(dict(id='n', kind=kind, input=argument, output=1.0), 'n', kind, argument))
    original = globals()['sqrt_reference']
    sentinel = MemoryError('native provider resource identity')
    def failed_reference(argument):
        """Explicit provider error injection in the actual native check."""
        if not __debug__:
            raise RuntimeError('IV61 explicit checks require non-optimized mode.')
        raise sentinel
    globals()['sqrt_reference'] = failed_reference
    try:
        try:
            admit_native(dict(id='n', kind='sqrt', input=2.0, output=1.0), 'n', 'sqrt', 2.0)
        except MemoryError as error:
            require(error is sentinel, 'Provider resource error identity must survive.')
        else:
            raise AssertionError('Provider resource error was swallowed.')
    finally:
        globals()['sqrt_reference'] = original


def check_hand_anchors(fixture):
    """Literal dyadic anchors plus independent graph invariants, no public baseline."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    require(type(fixture) is dict and fixture.get('chapter') == 'IV-61', 'IV61 literal fixture required.')
    for case in fixture['anchors']:
        raw = dict(DEFAULT_STATE, **case['edits'])
        evidence = _reference_mechanisms(raw)
        hq, hkv = raw['Hq'], raw['Hkv']
        bit_exact(evidence['groups'], case['groups'])
        bit_exact(evidence['joined'][:2*hq], [float(x) for x in case['joinedRow0']])
        bit_exact(evidence['cache'], case['cache'])
        require(len(evidence['keys']['values']) == 4*hkv and len(evidence['values']['values']) == 4*hkv, 'Cache must retain groups, never expanded query copies.')
        require(len(evidence['queries']['values']) == 4*hq and len(evidence['joined']) == 4*hq, 'Query and join sizes must retain all heads.')
        require(len(evidence['scores']) == 4*hq and len(evidence['weightedProducts']) == 8*hq, 'Full scores and masked weighted slots required.')
        natives = [op for op in evidence['operations'] if op['kind'] in ('sqrt', 'exp')]
        require(len(natives) == 1+hq*(2+raw['key1']), 'Native occurrence count scales with query heads.')
        for i in range(2):
            for h in range(hq):
                for d in range(2):
                    bit_exact(evidence['joined'][(i*hq+h)*2+d], evidence['headOutputs'][(h*2+i)*2+d])
        if 'row1Dots' in case:
            actual = [evidence['dots'][(h*2+1)*2:(h*2+1)*2+2] for h in range(hq)]
            bit_exact(actual, [[float(x) for x in pair] for pair in case['row1Dots']])
        if 'joinedRow1' in case:
            bit_exact(evidence['joined'][2*hq:], [float(x) for x in case['joinedRow1']])
    zero = dict(DEFAULT_STATE, **{key: 0 for key in FIELDS[3:15]})
    evidence = _reference_mechanisms(zero)
    bit_exact(evidence['joined'], [0.0]*16)
    for h in range(4):
        bit_exact(evidence['probabilities'][h*4:h*4+4], [1.0, 0.0, 0.5, 0.5])
    negative = _reference_mechanisms(dict(DEFAULT_STATE, q0=-0.0))
    bit_exact(negative['queries']['values'][:4], [-0.0]*4)
    bit_exact(negative['dots'][0], -0.0)
    negative = _reference_mechanisms(dict(DEFAULT_STATE, q2=-0.0))
    bit_exact(negative['scores'][10:12], [-0.0, 0.0])
    bit_exact(negative['rows'][5]['maximum'], 0.0)
    bit_exact(list(negative['rows'][5]['shifted'].values()), [-0.0, 0.0])
    bit_exact(negative['rows'][5]['terms'], [1.0, 1.0])
    signed_value = _reference_mechanisms(dict(DEFAULT_STATE, v1=-1))
    bit_exact(signed_value["weightedProducts"][19], -0.0)
    bit_exact(signed_value["headOutputs"][9], 0.0)
    changed = _reference_mechanisms(dict(DEFAULT_STATE, elementBytes=8))
    baseline = _reference_mechanisms(DEFAULT_STATE)
    for key in ('queries', 'keys', 'values', 'scores', 'probabilities', 'headOutputs', 'joined'):
        bit_exact(changed[key], baseline[key])
    require(changed['cache']['logicalBytes'] == 128, 'Storage assumption changes count alone.')


def _must_reject(state, record):
    """A deliberate mismatch is evidence only after an actual baseline verified."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    try:
        verify(state, record)
    except Fault:
        return
    raise AssertionError('Mutated public record was accepted.')


def check_public_mutation(state, record, mutate):
    """Verify supplied ACTUAL baseline BEFORE deepcopy and BEFORE callback."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    verify(state, record)
    from copy import deepcopy
    changed = deepcopy(record)
    replacement = mutate(changed)
    if replacement is not None:
        changed = replacement
    require(changed != record or repr(changed) != repr(record), 'Mutation must change the supplied public record.')
    _must_reject(state, changed)


def _entries(value, path=()):
    """Explicit mutation traversal; never an ordinary verification path."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    entries = [(path, value)]
    if type(value) is dict:
        for key, item in value.items():
            entries.extend(_entries(item, path+(key,)))
    elif type(value) is list:
        for index, item in enumerate(value):
            entries.extend(_entries(item, path+(index,)))
    return entries


def _replace(value, path, replacement):
    """Explicit mutation replacement, including direct-entry optimized refusal."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    if not path:
        return replacement
    target = value
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = replacement
    return value


def check_whole_binding(state, record):
    """Baseline-FIRST traversal; no public record is generated by the oracle."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    verify(state, record)
    from copy import deepcopy
    for path, value in _entries(record):
        if type(value) is bool:
            alternatives = [not value]
        elif type(value) in (int, float):
            alternatives = [1.0 if value == 0 else 0.0]
        elif type(value) is str:
            alternatives = [value+'!']
        elif value is None:
            alternatives = ['changed']
        elif type(value) is list:
            alternatives = [value+[None]]
            if value:
                alternatives.append(value[:-1])
        elif type(value) is dict:
            added = dict(value)
            extra = '__iv61_extra__'
            while extra in added:
                extra += '_'
            added[extra] = None
            alternatives = [added]
            if value:
                removed = dict(value)
                del removed[next(iter(removed))]
                alternatives.append(removed)
            if len(value) > 1:
                alternatives.append(dict(reversed(list(value.items()))))
        else:
            raise AssertionError('Supplied baseline is not plain public data.')
        for replacement in alternatives:
            _must_reject(state, _replace(deepcopy(record), path, replacement))
        if type(value) in (int, float) and value == 0:
            changed = _replace(deepcopy(record), path, 0.0 if word(float(value)).startswith('8') else -0.0)
            if _word_role(state, record, path):
                _must_reject(state, changed)
            else:
                verify(state, changed)


def self_check(fixture):
    """Explicit private/protocol checks; numerical public baselines stay supplied."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    check_scalars()
    check_raw_guards()
    check_native_admission()
    check_loader_identity()
    check_hand_anchors(fixture)
    check_public_contracts(fixture)
    return ('independent scalar/guard/native/manual sources', 'adopted public protocol sources; real baselines supplied separately')


def check_loader_identity():
    """Support loader same-file cache/collisions/rollback/unknown identity source."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    from types import SimpleNamespace
    names = ('book_iv_oracle_p15_decoder_authority', 'book_iv_oracle_p13_generalization_authority')
    saved = {key: sys.modules[key] for key in names}
    require(_support() is _GENERIC, 'Same-file support cache must preserve identity.')
    del sys.modules[names[1]]
    try:
        try:
            _support()
        except ImportError:
            pass
        else:
            raise AssertionError('Incomplete support closure accepted.')
    finally:
        sys.modules[names[1]] = saved[names[1]]
    for name in names:
        for invalid in (None, SimpleNamespace(__file__='/iv61/wrong-support.py')):
            sys.modules[name] = invalid
            try:
                try:
                    _support()
                except ImportError:
                    pass
                else:
                    raise AssertionError('Support cache collision accepted.')
                require(sys.modules[name] is invalid, 'Collision must remain unchanged.')
            finally:
                sys.modules[name] = saved[name]
    spec_original = importlib.util.spec_from_file_location
    sentinel = RuntimeError('unknown support failure')
    class BrokenLoader:
        def create_module(self, spec):
            """Explicit loader injection."""
            if not __debug__:
                raise RuntimeError('IV61 explicit checks require non-optimized mode.')
            return None
        def exec_module(self, module):
            """Explicit loader injection."""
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
    replacement = SimpleNamespace(__file__='/iv61/unowned-support.py')
    importlib.util.spec_from_file_location = broken_spec
    try:
        try:
            _support()
        except RuntimeError as error:
            require(error is sentinel, 'Unknown support error must retain identity.')
        else:
            raise AssertionError('Broken support load unexpectedly succeeded.')
        require(sys.modules[names[0]] is replacement and sys.modules[names[1]] is saved[names[1]], 'Rollback must preserve unexpected incumbents and preexisting support.')
    finally:
        importlib.util.spec_from_file_location = spec_original
        sys.modules.update(saved)
    _check_loader_transactions(_support, {key: Path(saved[key].__file__).resolve() for key in names})


# Public metadata below was bound AFTER the independent FIRST and owner adoption.
CACHE_FIELDS = ('keyElements', 'valueElements', 'totalElements', 'logicalBytes', 'queryElements', 'scoreCells')
SUMMARY_FIELDS = ('Hq', 'Hkv', 'joinedWidth')+CACHE_FIELDS+('sqrtCalls', 'expCalls', 'nativeElementaryCalls', 'frames', 'tensorCount')
HELPERS = {'groupState': {'helper', 'value'}, 'DEFAULT_IV61': {'helper'},
           'evaluateGrouped': {'helper', 'value', 'prefix'}, 'groupTrace': {'helper', 'calls'}}
FRAME_FIELDS = ('id', 'label', 'equation', 'explanation', 'inputs', 'outputs')
PublicTrace = _GENERIC.PublicTrace


def _keys(value, names, path):
    require(type(value) is dict and list(value) == list(names), path+': ordered fields differ.')


def _capture(value, ancestors=()):
    """Capture the complete supplied central data BEFORE projection/admission."""
    if value is None or type(value) in (str, bool):
        return value
    if type(value) in (int, float):
        require(-sys.float_info.max <= value <= sys.float_info.max, 'Supplied public data must be finite.')
        return value
    require(type(value) in (dict, list), 'Supplied public data must be plain JSON data.')
    require(not any(value is item for item in ancestors), 'Supplied public data must be acyclic.')
    parents = ancestors+(value,)
    if type(value) is list:
        return [_capture(item, parents) for item in value]
    require(all(type(key) is str for key in value), 'Supplied public keys must be strings.')
    return {key: _capture(item, parents) for key, item in value.items()}


def _native_ids(raw, prefix):
    result = [(prefix+'_sqrt', 'sqrt')]
    for h in range(raw['Hq']):
        for i in range(2):
            for j in range(2):
                if j <= i and raw['key'+str(j)] == 1:
                    result.append((prefix+f'_exp_{h}_{i}_{j}', 'exp'))
    return result


class BoundGraph(NativeGraph):
    """Map only native occurrence names; retain the independent FIRST RN graph."""
    def __init__(self, natives, raw, prefix):
        super().__init__(natives)
        self.bindings = _native_ids(raw, prefix)
        require(len(self.natives) == len(self.bindings), 'Complete native occurrence inventory required.', 'NATIVE_BINDING')
        self.prefix = prefix

    def native(self, identifier, kind, argument):
        if identifier == self.prefix+'.sqrtDk':
            public = self.prefix+'_sqrt'
        else:
            stem, h, i, exp = identifier[len(self.prefix)+1:].split('.')
            require(stem == 'softmax' and exp.startswith('exp'), 'Unknown private native operation.')
            public = self.prefix+f'_exp_{h}_{i}_{exp[3:]}'
        require(self.cursor < len(self.bindings) and self.bindings[self.cursor] == (public, kind),
                'Independent native order differs.', 'NATIVE_BINDING')
        return super().native(public, kind, argument)


def _supplied_natives(record, raw, prefix, helper):
    """Require the complete supplied envelope and inventory before any leaf budget."""
    if helper:
        _keys(record, ('result', 'trace'), 'evaluateGrouped envelope')
        result = record['result']
        _keys(result, ('state', 'output', 'natives', 'tensors', 'texts'), 'helper result')
        _keys(record['trace'], ('outputs', 'steps'), 'helper trace')
    else:
        _keys(record, ('status', 'outputs', 'steps', 'tensors', 'texts'), 'root')
        require(record['status'] == 'defined', 'Defined supplied root required.')
        result = record
    tensors, texts = result['tensors'], result['texts']
    require(type(tensors) is list and len(tensors) == 28 and type(texts) is dict,
            'Complete 28-tensor and text inventory required.')
    require(len(texts) == (15 if helper else 20), 'Complete ordered text inventory required.')
    collector = record['trace'] if helper else record
    require(type(collector['outputs']) is dict and type(collector['steps']) is list,
            'Complete collector outputs and steps required.')
    require(len(collector['steps']) == 23*raw['Hq']+8*raw['Hkv']+(2 if helper else 3), 'Complete frame inventory required.')
    aliases = (67+raw['key1'])*raw['Hq']+32*raw['Hkv']+(7 if helper else 35)
    require(len(collector['outputs']) == aliases, 'Complete output inventory required.')
    for step in collector['steps']:
        _keys(step, FRAME_FIELDS, 'frame')
        require(type(step['inputs']) is dict and type(step['outputs']) is dict, 'Complete frame operands required.')
    for item in tensors+([result['output']] if helper else []):
        _keys(item, ('id','shape','axes','dtype','values','provenance','precision'), 'tensor')
        require(type(item['shape']) is list and type(item['axes']) is list and type(item['values']) is list,
                'Complete tensor storage required.')
    bindings = _native_ids(raw, prefix)
    require(texts.get('nativeIds') == [name for name, kind in bindings]
            and texts.get('nativeKinds') == [kind for name, kind in bindings],
            'Complete ordered native identity texts required.', 'NATIVE_BINDING')
    table = tensors[26]
    require(type(table) is dict and table.get('id') == prefix+'_NativeArguments'
            and type(table.get('values')) is list and len(table['values']) == 2*len(bindings),
            'Complete supplied native table required.', 'NATIVE_BINDING')
    if helper:
        natives = result['natives']
        require(type(natives) is list and len(natives) == len(bindings), 'Complete helper natives required.', 'NATIVE_BINDING')
        return natives
    return [dict(id=name, kind=kind, input=table['values'][2*n], output=table['values'][2*n+1])
            for n, (name, kind) in enumerate(bindings)]


def _tensor(prefix, suffix, shape, axes, values, provenance, integer=False):
    return dict(id=prefix+'_'+suffix, shape=list(shape), axes=list(axes), dtype='int32' if integer else 'float64',
                values=list(values), provenance=provenance, precision=0 if integer else 8)


def _projection(e, prefix, natives, trace):
    """Serialize saved independent operands/results only; no native/float recompute."""
    raw, groups = e['raw'], e['groups']
    natives = [dict(id=leaf['id'], kind=leaf['kind'], input=scalar(leaf['input']), output=scalar(leaf['output'])) for leaf in natives]
    hq, hkv = raw['Hq'], raw['Hkv']
    for h, g in enumerate(groups):
        trace.add(prefix+f'_map_{h}', f'Query head {h}: contiguous KV group', 'group=floor(h/groupWidth); groupWidth=Hq/Hkv',
                  'Both the key and value lookup use this same group. Every query head retains its own score, probability and output path.',
                  dict(h=h, Hq=hq, Hkv=hkv, groupWidth=hq//hkv), dict(group=g))
    projection_arrays = []
    for label, bank, saved, count in (('q', WQ, e['queries'], hq), ('k', WK, e['keys'], hkv), ('v', WV, e['values'], hkv)):
        flattened = []
        for n in range(count):
            for i in range(2):
                for d in range(2):
                    cell = saved['evidence'][(n*2+i)*2+d]
                    p0, p1 = cell['products']
                    outputs = dict(product0=p0, product1=p1, unscaled=cell['unscaled'], value=cell['output'])
                    flattened.extend(outputs.values())
                    trace.add(prefix+f'_{label}_{n}_{i}_{d}', f'{label.upper()} projection {n}, position {i}, feature {d}',
                              'product0=x0*w0; product1=x1*w1; unscaled=product0+product1; value=unscaled*gain',
                              'Project the same basis source through this disclosed matrix, then apply its gain. Both products and their direct sum execute even for zero entries; gain is never moved into the weights.',
                              dict(n=n, i=i, d=d, x0=X[i][0], x1=X[i][1], w0=bank[n][0][d], w1=bank[n][1][d], gain=cell['gain']), outputs)
        projection_arrays.append(flattened)
    trace.add(prefix+'_sqrt', 'One shared square root of the key width', 'divisor=sqrt(Dk)',
              'Dk is two for every head. This one actual native square root supplies every score division; neither query-head nor KV-group count changes its argument.',
              dict(Dk=2), dict(divisor=e['scale']))
    score_evidence = []
    for h in range(hq):
        g = groups[h]
        for i in range(2):
            for j in range(2):
                s = (h*2+i)*2+j
                p0, p1 = e['dotProducts'][2*s:2*s+2]
                score_evidence.extend((p0, p1, e['dots'][s]))
                trace.add(prefix+f'_score_{h}_{i}_{j}', f'Head {h}, query {i}, key {j}: score from group {g}',
                          'product0=q0*k0; product1=q1*k1; dot=product0+product1; score=dot/divisor',
                          'Read the original shared key cache by group index. Compute both products, the direct sum and division for every key, including forbidden future or padded keys.',
                          dict(h=h, g=g, i=i, j=j, q0=e['queries']['values'][(h*2+i)*2], q1=e['queries']['values'][(h*2+i)*2+1],
                               k0=e['keys']['values'][(g*2+j)*2], k1=e['keys']['values'][(g*2+j)*2+1], Dk=2, divisor=e['scale']),
                          dict(product0=p0, product1=p1, dot=e['dots'][s], score=e['scores'][s]))
    coordinates, shifts = [], []
    for h in range(hq):
        for i in range(2):
            row = e['rows'][h*2+i]
            outputs = dict(max=row['maximum'])
            for j, value in row['shifted'].items():
                coordinates.extend((h, i, j)); shifts.append(value)
                outputs['shifted'+str(j)] = value
            outputs.update(term0=row['terms'][0], term1=row['terms'][1], denominator=row['denominator']['total'],
                           probability0=row['probabilities'][0], probability1=row['probabilities'][1])
            offset = (h*2+i)*2
            trace.add(prefix+f'_row_{h}_{i}', f'Head {h}, query {i}: causal stable probabilities',
                      'max=Math.max(allowed scores); term[j]=allowed[j]?exp(score[j]-max):+0; denominator=(+0+term0)+term1; probability[j]=term[j]/denominator',
                      'The unchanged stableSoftmax selects the allowed maximum, preserving Math.max zero ties, and evaluates only allowed exponentials in key order. Saved shifted fields repeat its immutable subtraction as a functional witness; masked fields and native leaves are absent. Structural masked terms and probabilities are +0.',
                      dict(h=h, g=groups[h], i=i, score0=e['scores'][offset], score1=e['scores'][offset+1], allowed0=int(e['mask'][offset]), allowed1=int(e['mask'][offset+1])), outputs)
    for h in range(hq):
        g = groups[h]
        for i in range(2):
            for j in range(2):
                for d in range(2):
                    w = ((h*2+i)*2+j)*2+d
                    previous = 0.0 if j == 0 else e['weightedPartials'][w-2]
                    trace.add(prefix+f'_weighted_{h}_{i}_{j}_{d}', f'Head {h}, query {i}, key {j}, value feature {d}',
                              'product=probability*value; sum=previous+product',
                              'Each feature accumulator starts at literal +0. Every key product and addition executes, including masked probability times a negative value and its possible -0 product.',
                              dict(h=h, g=g, i=i, j=j, d=d, probability=e['probabilities'][(h*2+i)*2+j], value=e['values']['values'][(g*2+j)*2+d], previous=previous),
                              dict(product=e['weightedProducts'][w], sum=e['weightedPartials'][w]))
    for i in range(2):
        for h in range(hq):
            for d in range(2):
                source, destination = (h*2+i)*2+d, (i*hq+h)*2+d
                value = e['headOutputs'][source]
                trace.add(prefix+f'_join_{i}_{h}_{d}', f'Query {i}: copy head {h}, feature {d} into the join',
                          'Joined[(i*Hq+h)*2+d]=HeadOutputs[(h*2+i)*2+d]',
                          'Move the head axis beside its value-feature axis and copy into h*Dv+d. All Hq heads remain; no sum, average, output projection or expanded KV cache is constructed.',
                          dict(i=i, h=h, d=d, sourceOffset=source, destinationOffset=destination, value=value), dict(value=value))
    counts = dict(e['cache'], queryElements=4*hq, scoreCells=4*hq)
    trace.add(prefix+'_cache', 'Count one layer of logical key and value payload',
              'keyElements=B*Tk*Hkv*Dk; valueElements=B*Tk*Hkv*Dv; totalElements=keyElements+valueElements; logicalBytes=totalElements*elementBytes; queryElements=B*Tq*Hq*Dk; scoreCells=B*Hq*Tq*Tk',
              'Add K and V once before multiplying by the analytical byte assumption. Q activations and score cells are separate counts, excluded from cache payload. Binary64 arithmetic and actual allocation do not change with elementBytes.',
              dict(B=1, Tq=2, Tk=2, Hq=hq, Hkv=hkv, Dk=2, Dv=2, elementBytes=raw['elementBytes']), counts)
    specs = [
        ('Raw', [17], ['RawField'], [raw[key] for key in FIELDS], 'Captured raw17 in declared order. Choices use VALUE; all twelve gain words, including inactive gains and -0, use WORD.', False),
        ('X', [1,2,2], ['B','T','Din'], [x for row in X for x in row], 'Fixed basis-feature source rows [1,+0],[+0,1]; this same source feeds all projections.', False),
        ('WQBank', [4,2,2], ['QueryHeadBank','Din','Dk'], [x for matrix in WQ for row in matrix for x in row], 'All four hand-set query matrices, row-feature orientation, including inactive heads; every structural zero is literal +0.', False),
        ('WKBank', [4,2,2], ['KVGroupBank','Din','Dk'], [x for matrix in WK for row in matrix for x in row], 'All four hand-set key matrices, including inactive groups; active groups are projected once, not once per query head.', False),
        ('WVBank', [4,2,2], ['KVGroupBank','Din','Dv'], [x for matrix in WV for row in matrix for x in row], 'All four hand-set value matrices, including inactive groups; these are weights, not retained KV payload.', False),
        ('HeadToGroup', [hq], ['Hq'], groups, 'Uniform contiguous mapping floor(h/(Hq/Hkv)); both key and value caches use this index.', True),
        ('QProjection', [hq,2,2,4], ['Hq','Tq','Dk','ProjectionField'], projection_arrays[0], 'Actual product0,product1,unscaled,value for every active query coordinate, in h,i,d order.', False),
        ('KProjection', [hkv,2,2,4], ['Hkv','Tk','Dk','ProjectionField'], projection_arrays[1], 'Actual product0,product1,unscaled,value for every active key coordinate, in g,j,d order.', False),
        ('VProjection', [hkv,2,2,4], ['Hkv','Tk','Dv','ProjectionField'], projection_arrays[2], 'Actual product0,product1,unscaled,value for every active value coordinate, in g,j,d order.', False),
        ('Q', [1,hq,2,2], ['B','Hq','Tq','Dk'], e['queries']['values'], 'Actual projected and post-gain queries; every active query head remains independent of KV sharing.', False),
        ('KCache', [1,hkv,2,2], ['B','Hkv','Tk','Dk'], e['keys']['values'], 'Original active shared key storage, exactly 4*Hkv words. No Hq-expanded key cache exists.', False),
        ('VCache', [1,hkv,2,2], ['B','Hkv','Tk','Dv'], e['values']['values'], 'Original active shared value storage, exactly 4*Hkv words. No Hq-expanded value cache exists.', False),
        ('ScoreEvidence', [hq,2,2,3], ['Hq','Tq','Tk','ScoreField'], score_evidence, 'Actual product0,product1,dot for all score cells, including forbidden cells; direct two-product sum.', False),
        ('Scores', [1,hq,2,2], ['B','Hq','Tq','Tk'], e['scores'], 'Every actual dot divided by the one saved sqrt(Dk) word, in h,i,j order.', False),
        ('Allowed', [1,hq,2,2], ['B','Hq','Tq','Tk'], [int(x) for x in e['mask']], 'Allowed=1 iff the key bit is one and j<=i. Padding affects keys only; no query or head is removed.', True),
        ('RowMaxima', [1,hq,2], ['B','Hq','Tq'], [row['maximum'] for row in e['rows']], 'Actual unchanged stableSoftmax Math.max over allowed scores, including its +0 preference on zero ties.', False),
        ('AllowedCoordinates', [len(shifts),3], ['AllowedCell','IndexField'], coordinates, 'h,i,j of each allowed shifted argument and exp occurrence, in h,i,j order; no forbidden placeholder.', True),
        ('Shifted', [len(shifts)], ['AllowedCell'], shifts, 'Functional exp-argument witnesses from identical immutable score-minus-max operands; no physical interception or masked entry.', False),
        ('Terms', [1,hq,2,2], ['B','Hq','Tq','Tk'], e['terms'], 'Actual stableSoftmax exp outputs at allowed cells and literal +0 terms at masked cells.', False),
        ('Denominators', [1,hq,2], ['B','Hq','Tq'], [row['denominator']['total'] for row in e['rows']], 'Actual stableSoftmax reduction (+0+term0)+term1, including each masked +0 addition.', False),
        ('Probabilities', [1,hq,2,2], ['B','Hq','Tq','Tk'], e['probabilities'], 'Actual unchanged term/denominator words; masked probabilities are structural +0, never renormalized in a view.', False),
        ('WeightedProducts', [hq,2,2,2], ['Hq','Tq','Tk','Dv'], e['weightedProducts'], 'Actual probability*sharedValue for every h,i,j,d, including masked signed-zero products; B=1 omitted.', False),
        ('WeightedPartials', [hq,2,2,2], ['Hq','Tq','Tk','Dv'], e['weightedPartials'], 'Actual previous+product after every h,i,j,d operation, from separate literal +0 feature accumulators; B=1 omitted.', False),
        ('HeadOutputs', [1,hq,2,2], ['B','Hq','Tq','Dv'], e['headOutputs'], 'Final key1 partials copied per head,query,value-feature; no head averaging.', False),
        ('Joined', [1,2,2*hq], ['B','Tq','JoinedFeature'], e['joined'], 'Indexed copies of all head-output coordinates in token,query-head,value-feature order; no output projection.', False),
        ('CacheCounts', [6], ['CacheField'], list(counts.values()), 'keyElements,valueElements,totalElements,logicalBytes,queryElements,scoreCells; exact analytical counts, not measured resident memory or traffic.', True),
        ('NativeArguments', [len(natives),2], ['Native','NativeField'], [x for leaf in natives for x in (scalar(leaf['input']), scalar(leaf['output']))], 'Saved native input,output pairs in occurrence order: one sqrt, then allowed exp leaves. Serialization performs no native math.', False),
        ('NativeKinds', [len(natives)], ['Native'], [0 if leaf['kind'] == 'sqrt' else 1 for leaf in natives], 'Native kind codes in occurrence order: sqrt=0,exp=1.', True),
    ]
    tensors = [_tensor(prefix, *spec) for spec in specs]
    texts = dict(
        rawFields=list(FIELDS), projectionFields=['product0','product1','unscaled','value'], scoreFields=['product0','product1','dot'],
        allowedCoordinateFields=['h','i','j'], cacheFields=list(CACHE_FIELDS), nativeIds=[leaf['id'] for leaf in natives],
        nativeKinds=[leaf['kind'] for leaf in natives], nativeFields=['input','output'],
        mappingPolicy='Hq and Hkv each range from one to four with Hq divisible by Hkv. Both K and V use floor(h/(Hq/Hkv)); modulo would change fixed head identities for GQA4/2. Hq=Hkv=1 is the coincident single-head endpoint.',
        projectionPolicy='One fixed basis source, all four disclosed matrices in each weight bank, then twelve independently editable post-projection gains. Compute active Q heads once, active K groups once, then active V groups once. Inactive gains remain captured, visible and validated.',
        attentionPolicy='Compute all raw scores before any row softmax, including forbidden cells. Causality and key validity intersect. One sqrt(Dk=2) supplies every score. Each query-head row keeps its own stable probabilities over original shared K/V storage.',
        nativePolicy='One actual sqrt, then allowed stableSoftmax exp outputs in h,i,j order. The shifted arguments repeat the same subtraction of identical immutable operands as the unchanged primitive: functional witnesses, not physical interception. Masked cells have no shifted field or native leaf. No native math occurs in serialization.',
        zeroPolicy='Every scalar operand, arithmetic result and copy uses binary64 WORD, including -0. Choices, dimensions, indices, decisions and analytical counts use VALUE. Projections and dots add their two products directly. Weighted feature folds start at +0 and retain every masked product and addition.',
        cachePolicy='KCache and VCache each retain 4*Hkv active binary64 words. Logical payload=(keyElements+valueElements)*elementBytes for one layer. The 2/4/8-byte assumption changes counts only; it performs no cast or quantization. Q, weights, outputs, evidence copies, array overhead, traffic and timing are excluded.',
        limitsPolicy='Hand-set forward-only attention toy: B=1,Tq=Tk=2,Din=Dk=Dv=2. No learned parameters, output projection, residual, FFN, tokenizer, generation, training, quantization, measured memory or speedup. Changing Hkv can change outputs and does not losslessly compress arbitrary MHA.')
    return dict(state=raw, output=tensors[24], natives=natives, tensors=tensors, texts=texts)


def _root_projection(evaluated, trace):
    raw, tensors, natives = evaluated['state'], evaluated['tensors'], evaluated['natives']
    summary = dict(Hq=raw['Hq'], Hkv=raw['Hkv'], joinedWidth=evaluated['output']['shape'][2])
    summary.update(zip(CACHE_FIELDS, tensors[25]['values']))
    summary.update(sqrtCalls=1, expCalls=len(natives)-1, nativeElementaryCalls=len(natives), frames=len(trace.steps)+1, tensorCount=len(tensors))
    trace.add('finish', 'Retain every query head and count the original shared cache', 'output=grouped_Joined; logicalBytes=grouped_CacheCounts[3]',
              'Copy the actual joined width and saved one-layer logical counts after all numerical work. Head sharing changes the original K/V storage, while each query head retains its own output. Native/frame/tensor counts describe this source graph, not measured hardware work.',
              {key: summary[key] for key in SUMMARY_FIELDS[:9]}, summary)
    texts = dict(evaluated['texts'])
    texts.update(
        graphStages=['Basis source and fixed weight banks','Contiguous query-head to KV-group mapping','Project Q, then shared K, then shared V; apply gains last','All head-specific scores','Causal and key-valid stable probabilities','Every weighted value product and ordered sum','Copy every head into the join','One-layer logical cache accounting'],
        graphTensorIds=['grouped_X','grouped_HeadToGroup','grouped_Q','grouped_KCache','grouped_VCache','grouped_Scores','grouped_Allowed','grouped_Probabilities','grouped_HeadOutputs','grouped_Joined','grouped_CacheCounts'],
        tracePolicy='The exact unchanged decoderTrace factory captures detached finite frame operands once, rejects duplicate or empty IDs before operands, and applies its 512-frame cap after operands. No wrapper frame precedes complete raw, prefix and whole-mask preflight. Every frame output is copied to root outputs as frameId_key; finish is last.',
        summaryPolicy='All fourteen primary summary fields are VALUE dimensions or source counts. Cache summaries copy grouped_CacheCounts; joinedWidth copies the actual Joined shape. Binary64 WORD operands/results remain in tensors, natives, frame fields and aliases, including signed zero. Helper output is the same saved Joined TensorRecord exposed in its tensor list.',
        validationPolicy='SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Source adoption and validation belong to the owner; this record is not runtime acceptance.')
    outputs = dict(summary)
    for step in trace.steps:
        for key, value in step['outputs'].items():
            alias = step['id']+'_'+key
            if alias in outputs:
                raise RuntimeError('IV61 output aliases must be unique.')
            outputs[alias] = value
    return dict(status='defined', outputs=outputs, steps=list(trace.steps), tensors=tensors, texts=texts)


def _helper_selector(state):
    if type(state) is not dict or type(state.get('helper')) is not str:
        return None
    name = state['helper']
    return name if name in HELPERS and set(state) == HELPERS[name] else None


def _captured(error, trace):
    result = dict(error=dict(code=error.code, reason=str(error)))
    if trace is not None:
        result['trace'] = trace.snapshot()
    return result


def _expected_public(state, record):
    helper = _helper_selector(state)
    trace = PublicTrace() if helper in ('evaluateGrouped', 'groupTrace') or helper is None else None
    if helper == 'groupTrace':
        try:
            _GENERIC._trace_calls(state['calls'], trace)
        except Fault as error:
            if error.code not in ('INVALID_INPUT', 'NONFINITE', 'UNSUPPORTED_SIZE'):
                raise
            return _captured(error, trace), helper, error.code
        return trace.snapshot(), helper, None
    try:
        if helper == 'DEFAULT_IV61':
            return raw_state(DEFAULT_STATE), helper, None
        if helper == 'groupState':
            return raw_state(state['value']), helper, None
        value, prefix = (state['value'], state['prefix']) if helper == 'evaluateGrouped' else (state, 'grouped')
        raw, mask = _prepare(value, prefix)
    except Fault as error:
        if error.code not in ('INVALID_INPUT', 'NONFINITE', 'FULLY_MASKED_ROW'):
            raise
        expected = _captured(error, trace) if helper else dict(status='unavailable', code=error.code, reason=str(error))
        return expected, helper, error.code
    natives = _supplied_natives(record, raw, prefix, helper == 'evaluateGrouped')
    graph = BoundGraph(natives, raw, prefix)
    evidence = _evaluate(raw, mask, graph, prefix)
    evaluated = _projection(evidence, prefix, graph.natives, trace)
    expected = dict(result=evaluated, trace=trace.snapshot()) if helper else _root_projection(evaluated, trace)
    return expected, helper, None


def verify(state, record):
    """Complete supplied capture, own native admission, exact RN and ALL copies."""
    supplied = _capture(record)
    expected, helper, fault = _expected_public(state, supplied)
    if helper == 'groupTrace':
        _GENERIC._trace_exact(supplied, expected)
    else:
        bit_exact(supplied, expected)
    if helper:
        if fault is not None:
            return dict(status='verified-expected-helper-fault', chapter='IV-61', scope='complete-captured-helper-fault', code=fault)
        return dict(status='verified-helper', chapter='IV-61', scope='complete-ordered-public-helper', helper=helper)
    if fault is not None:
        return dict(status='verified-expected-fault', chapter='IV-61', scope='complete-unavailable-record', code=fault)
    return dict(status='verified', chapter='IV-61', scope='complete-ordered-public-record', frames=len(supplied['steps']),
                tensors=len(supplied['tensors']), outputs=len(supplied['outputs']), texts=len(supplied['texts']))


def _frame_word(step, side, key):
    """Explicit mutation role lookup."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    if side == 'outputs':
        return list(step['outputs']) not in (['group'], list(CACHE_FIELDS), list(SUMMARY_FIELDS))
    return key in ('x0','x1','w0','w1','gain','q0','q1','k0','k1','divisor','score0','score1','probability','value','previous')


def _word_role(state, record, path):
    """Adopted contextual roles; never infer WORD versus VALUE from Python type."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    helper = _helper_selector(state)
    if helper == 'groupTrace':
        return True
    if helper in ('groupState', 'DEFAULT_IV61'):
        return len(path) == 1 and path[0] in FIELDS and path[0] not in CHOICES
    if helper == 'evaluateGrouped':
        if path and path[0] == 'result':
            local, item = path[1:], record['result']
            if len(local) == 2 and local[0] == 'state':
                return local[1] not in CHOICES
            if len(local) == 3 and local[0] == 'natives':
                return local[2] in ('input','output')
            if len(local) == 3 and local[:2] == ('output','values'):
                return True
        elif path and path[0] == 'trace':
            local, item = path[1:], record['trace']
        else:
            return False
    else:
        local, item = path, record
    if len(local) == 4 and local[0] == 'tensors' and local[2] == 'values':
        tensor = item['tensors'][local[1]]
        return tensor['dtype'] == 'float64' and not (local[1] == 0 and local[3] in (0,1,2,15,16))
    if len(local) == 4 and local[0] == 'steps' and local[2] in ('inputs','outputs'):
        return _frame_word(item['steps'][local[1]], local[2], local[3])
    if len(local) == 2 and local[0] == 'outputs':
        if helper is None and local[1] in SUMMARY_FIELDS:
            return False
        for step in item.get('steps', []):
            for key in step['outputs']:
                if local[1] == step['id']+'_'+key:
                    return _frame_word(step, 'outputs', key)
    return False


def check_public_contracts(fixture):
    """Literal helper/fault/trace anchors, not a generated numerical public baseline."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    for selector in (dict(helper='groupState', value=dict(DEFAULT_STATE)), dict(helper='DEFAULT_IV61')):
        report = verify(selector, dict(DEFAULT_STATE))
        bit_exact(report, dict(status='verified-helper', chapter='IV-61', scope='complete-ordered-public-helper', helper=selector['helper']))
        check_whole_binding(selector, dict(DEFAULT_STATE))
    for case in fixture['faults']:
        state = dict(DEFAULT_STATE, **case['edits']) if 'edits' in case else case['state']
        record = dict(status='unavailable', code=case['code'], reason=case['reason'])
        bit_exact(verify(state, record), dict(status='verified-expected-fault', chapter='IV-61', scope='complete-unavailable-record', code=case['code']))
        check_whole_binding(state, record)
    require(len(fixture['suppliedBaselineOperations']) == 7, 'Literal future supplied-baseline operations must remain complete.')
    invalid = dict(DEFAULT_STATE, key0=0)
    reason = 'This query has no allowed keys; no probability distribution exists.'
    captured = dict(error=dict(code='FULLY_MASKED_ROW', reason=reason), trace=dict(outputs={}, steps=[]))
    verify(dict(helper='evaluateGrouped', value=invalid, prefix='A_0'), captured)
    check_whole_binding(dict(helper='evaluateGrouped', value=invalid, prefix='A_0'), captured)
    verify(dict(helper='groupState', value={}), dict(error=dict(code='INVALID_INPUT', reason='state must have exactly '+', '.join(FIELDS)+' as own fields.')))
    verify(dict(helper='groupState', value=invalid), invalid)
    check_whole_binding(dict(helper='groupState', value=invalid), invalid)
    signed = dict(DEFAULT_STATE, q0=-0.0, key1=-0.0)
    check_whole_binding(dict(helper='groupState', value=signed), signed)
    for state in ({'helper':'groupState'}, dict(DEFAULT_STATE, helper='groupState'), {'helper':'unknown'}):
        require(_helper_selector(state) is None, 'Partial or unknown helper selector must use raw root guard.')
    _expect_fault('INVALID_REQUEST', lambda: verify(dict(helper='groupTrace', calls=[{}]), {}))
    _expect_fault('INVALID_WITNESS', lambda: verify(dict(helper='evaluateGrouped', value=dict(DEFAULT_STATE), prefix='A_0'), {}))
    # Literal trace frames exercise Object.entries ordering, collision and __proto__.
    call = dict(id='_', label='literal', equation='copy', explanation='external WORD', inputs={'10':2,'2':1,'01':3}, outputs={'proto__':0,'z':-0.0})
    expected_step = dict(id='_', label='literal', equation='copy', explanation='external WORD', inputs={'2':1.0,'10':2.0,'01':3.0}, outputs={'proto__':0.0,'z':-0.0})
    selector = dict(helper='groupTrace', calls=[call])
    baseline = dict(outputs={'__z':-0.0}, steps=[expected_step])
    verify(selector, baseline)
    check_whole_binding(selector, baseline)
    duplicate = dict(error=dict(code='INVALID_INPUT', reason='Trace IDs must be nonempty and unique.'), trace=baseline)
    verify(dict(helper='groupTrace', calls=[call, call]), duplicate)
    first = dict(id='a', label='one', equation='x', explanation='copy', inputs={}, outputs={'b_c':1})
    second = dict(id='a_b', label='two', equation='x', explanation='copy', inputs={}, outputs={'c':2})
    frames = [dict(first, outputs={'b_c':1.0}), dict(second, outputs={'c':2.0})]
    verify(dict(helper='groupTrace', calls=[first,second]), dict(outputs={'a_b_c':2.0}, steps=frames))
    # Unsafe integer spellings normalize ONLY in the expected floating trace role.
    large = 9007199254740993
    call = dict(id='large', label='literal', equation='copy', explanation='WORD', inputs={'x':large}, outputs={'y':large})
    verify(dict(helper='groupTrace', calls=[call]), dict(outputs={'large_y':large}, steps=[dict(call)]))
    calls = []
    _expect_fault('INVALID_WITNESS', lambda: check_public_mutation(dict(DEFAULT_STATE), {}, lambda value: calls.append(value)))
    require(calls == [], 'Incomplete supplied baseline must fail BEFORE mutation callback.')
    _expect_fault('INVALID_WITNESS', lambda: check_whole_binding(dict(DEFAULT_STATE), {}))


def _check_loader_transactions(load, paths):
    """Explicit cold-load failure at EACH owned file; exact incumbent ownership."""
    if not __debug__:
        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
    from types import SimpleNamespace
    saved = {name: sys.modules[name] for name in paths if name in sys.modules}
    original = importlib.util.spec_from_file_location
    for target in paths:
        for replace in (False, True):
            for name in paths:
                sys.modules.pop(name, None)
            sentinel = RuntimeError('owned loader transaction failure')
            replacement = SimpleNamespace(__file__='/iv61/unowned-transaction.py')
            class ProbeLoader:
                def create_module(self, spec):
                    """Explicit staged-module fixture."""
                    if not __debug__:
                        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
                    return None
                def exec_module(self, module):
                    """Inject inside the real transaction before source execution."""
                    if not __debug__:
                        raise RuntimeError('IV61 explicit checks require non-optimized mode.')
                    if replace:
                        sys.modules[target] = replacement
                    raise sentinel
            def injected_spec(name, path):
                """Explicit targeted loader injection; all other files use originals."""
                if not __debug__:
                    raise RuntimeError('IV61 explicit checks require non-optimized mode.')
                spec = original(name, path)
                if name == target:
                    spec.loader = ProbeLoader()
                return spec
            importlib.util.spec_from_file_location = injected_spec
            try:
                try:
                    load()
                except RuntimeError as error:
                    require(error is sentinel, 'Cold-load unknown failure identity differs.')
                else:
                    raise AssertionError('Injected cold load unexpectedly succeeded.')
                for name in paths:
                    if replace and name == target:
                        require(sys.modules.get(name) is replacement, 'Unowned incumbent must survive failed transaction.')
                    else:
                        require(name not in sys.modules, 'Exact staged modules must roll back.')
            finally:
                importlib.util.spec_from_file_location = original
                for name in paths:
                    sys.modules.pop(name, None)
                sys.modules.update(saved)
