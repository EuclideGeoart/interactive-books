"""IV59 independent ordered binary64 mechanisms; SOURCE ONLY, all checks UNRUN.

No IV59 producer/canonical source was read before this independent FIRST.
Only the generic IV54 Fault/require/RN/word/comparator/check entry is reused.
Complete helper/root metadata is bound AFTER the signed owner adoption;
independent FIRST arithmetic below remains the numerical authority.
"""
from fractions import Fraction as Q
from math import isqrt
from pathlib import Path
import importlib.util
import sys
import _pydecimal as decimal


def _generic_module():
    path = Path(__file__).resolve().parents[1] / 'p13' / 'generalization_authority.py'
    name = 'book_iv_oracle_p13_generalization_authority'
    if name in sys.modules:
        module = sys.modules[name]
        if module is None or not isinstance(getattr(module, '__file__', None), (str, Path)) or Path(module.__file__).resolve() != path:
            raise ImportError('IV59 generic module identity collision.')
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


_GENERIC = _generic_module()
Fault = _GENERIC.Fault
require = _GENERIC.require
rn = _GENERIC.rn
word = _GENERIC.word
bit_exact = _GENERIC.bit_exact
FIELDS = ('token0', 'token1', 'positionScale', 'q1', 'k1', 'v1', 'o1', 'f1',
          'q2', 'k2', 'v2', 'o2', 'f2', 'biasA', 'biasB', 'biasEOS')
GAIN_FIELDS = ('q', 'k', 'v', 'o', 'f')
DEFAULT_STATE = dict(zip(FIELDS, (97, 97, 0.5, 1, 1, 1, 0.5, 0.5,
                                 1, 0.5, 1, 0.25, 0.25, 0, 0, 0)))
TOKEN_IDS = (97, 98, 512)
EMBEDDINGS = ((1.0, 0.0), (0.0, 1.0), (0.0, 0.0))


def scalar(value, path='scalar'):
    require(type(value) in (int, float), path+': actual number required.', 'NONFINITE')
    word(value)  # Generic finite/exact-binary64 guard; unknown errors escape.
    return float(value)


def fraction(value):
    return Q(*scalar(value).as_integer_ratio())


def negative(value):
    return int(word(value), 16) >= 1 << 63


def primitive(kind, left, right):
    a, b = scalar(left), scalar(right)
    qa, qb = fraction(a), fraction(b)
    require(kind in ('+', '-', '*', '/'), 'Unknown scalar operation.')
    require(kind != '/' or qb != 0, 'Division by zero.', 'ZERO_DIVISOR')
    if kind == '+':
        exact = qa+qb
    elif kind == '-':
        exact = qa-qb
    elif kind == '*':
        exact = qa*qb
    else:
        exact = qa/qb
    if kind in ('*', '/'):
        minus_zero = negative(a) != negative(b)
    else:
        minus_zero = a == 0 and b == 0 and negative(a) and (negative(b) if kind == '+' else not negative(b))
    return rn(exact, minus_zero)


def _isolate(lower, upper, kind):
    require(lower <= upper, 'Reversed reference bracket.', 'INCONCLUSIVE_REFERENCE')
    lo, hi = rn(lower), rn(upper)
    require(word(lo) == word(hi), kind+': endpoint RN words differ.', 'INCONCLUSIVE_REFERENCE')
    return dict(lower=lower, upper=upper, reference=lo)


def sqrt_reference(argument):
    """Exact rational 256-fractional-bit isqrt enclosure; no native sqrt."""
    x = fraction(argument)
    require(Q(1, 4) <= x <= 4096, 'sqrt reference argument outside [1/4,4096].', 'REFERENCE_DOMAIN')
    scale = 1 << 256
    n, d = x.numerator, x.denominator
    k = isqrt((n*scale*scale)//d)
    lower = Q(k, scale)
    upper = lower if k*k*d == n*scale*scale else Q(k+1, scale)
    return _isolate(lower, upper, 'sqrt')


def exp_reference(argument):
    """RN120 exp plus context neighbors at the exact binary64 argument.

    Decimal.exp is RN; directed-context transcendental rounding is NOT assumed.
    """
    x = scalar(argument)
    require(-256 <= x <= 0, 'exp reference argument outside [-256,0].', 'REFERENCE_DOMAIN')
    if x == 0:
        return dict(lower=Q(1), upper=Q(1), reference=1.0)
    exact = decimal.Decimal.from_float(x)
    context = decimal.Context(prec=120, rounding=decimal.ROUND_HALF_EVEN,
                              Emin=-999999, Emax=999999)
    center = context.exp(exact)
    low_decimal = context.next_minus(center)
    high_decimal = context.next_plus(center)
    require(low_decimal.is_finite() and high_decimal.is_finite(),
            'exp context neighbors must be finite.', 'INCONCLUSIVE_REFERENCE')
    lower = Q(*low_decimal.as_integer_ratio())
    upper = Q(*high_decimal.as_integer_ratio())
    return _isolate(lower, upper, 'exp')


def admit_native(actual, identifier, kind, argument):
    """Bind occurrence/kind/argument BEFORE the positive-finite word budget."""
    require(type(actual) is dict and list(actual) == ['id', 'kind', 'input', 'output'],
            'Native occurrence requires ordered id/kind/input/output.', 'NATIVE_BINDING')
    require(type(actual['id']) is str and actual['id'] == identifier,
            'Native occurrence identity differs.', 'NATIVE_BINDING')
    require(type(actual['kind']) is str and actual['kind'] == kind,
            'Native occurrence kind differs.', 'NATIVE_BINDING')
    bit_exact(actual['input'], scalar(argument), identifier+'.input')
    require(kind in ('sqrt', 'exp'), 'Unsupported native kind.', 'NATIVE_BINDING')
    output = scalar(actual['output'], identifier+'.output')
    require(output > 0, identifier+': native output must be positive finite.', 'NATIVE_OUTPUT')
    bounds = sqrt_reference(argument) if kind == 'sqrt' else exp_reference(argument)
    if kind == 'exp' and argument == 0:
        require(word(output) == word(1.0), identifier+': exp(0) must be exact +1.', 'NATIVE_OUTPUT')
    distance = abs(int(word(output), 16)-int(word(bounds['reference']), 16))
    require(distance <= 4, identifier+': native output exceeds four ordered word steps.', 'NATIVE_OUTPUT')
    return output


class Graph:
    """Independent semantic operation ledger, never a claimed producer trace."""
    def __init__(self, natives):
        require(type(natives) is list, 'A complete native occurrence list is required.', 'NATIVE_BINDING')
        self.natives = [dict(item) if type(item) is dict else item for item in natives]
        self.cursor = 0
        self.operations = []
        self.identifiers = set()

    def save(self, identifier, kind, inputs, output):
        require(type(identifier) is str and identifier and identifier not in self.identifiers,
                'Empty or repeated semantic operation ID.')
        self.identifiers.add(identifier)
        self.operations.append(dict(id=identifier, kind=kind, inputs=list(inputs), output=output))
        return output

    def op(self, identifier, kind, left, right):
        a, b = scalar(left), scalar(right)
        return self.save(identifier, kind, [a, b], primitive(kind, a, b))

    def relu(self, identifier, value):
        x = scalar(value)
        return self.save(identifier, 'relu', [x], x if x > 0 else 0.0)

    def maximum(self, identifier, left, right):
        a, b = scalar(left), scalar(right)
        output = a if a > b else b
        if a == 0 and b == 0:
            output = -0.0 if negative(a) and negative(b) else 0.0
        return self.save(identifier, 'max', [a, b], output)

    def sum(self, identifier, values):
        total = 0.0
        partials = []
        for index, value in enumerate(values):
            total = self.op(identifier+f'.add{index}', '+', total, value)
            partials.append(total)
        return dict(initial=0.0, partials=partials, total=total)

    def native(self, identifier, kind, argument):
        require(self.cursor < len(self.natives), 'Missing native occurrence '+identifier, 'NATIVE_BINDING')
        output = admit_native(self.natives[self.cursor], identifier, kind, argument)
        self.cursor += 1
        return self.save(identifier, kind, [scalar(argument)], output)

    def finish(self):
        require(self.cursor == len(self.natives), 'Extra native occurrences.', 'NATIVE_BINDING')


def _finite_raw(value, path):
    require(type(value) in (int, float) and
            (type(value) is int or -sys.float_info.max <= value <= sys.float_info.max),
            path+' must be an actual finite number.', 'NONFINITE')
    return value


def _fields(value, names, path):
    require(type(value) is dict, path+' must be a plain object.', 'INVALID_INPUT')
    require(all(type(key) is str for key in value) and set(value) == set(names),
            path+' must have exactly '+', '.join(names)+' as own fields.', 'INVALID_INPUT')
    raw = {key: value[key] for key in names}
    for key in names:
        _finite_raw(raw[key], path+'.'+key)
    return raw


def raw_state(value):
    raw = _fields(value, FIELDS, 'state')
    for key in FIELDS:
        x = raw[key]
        if key in FIELDS[:2]:
            require(x in TOKEN_IDS, key+' must be an integer token ID in {97,98,512}.', 'INVALID_INPUT')
        else:
            low, high = (0, 1) if key == 'positionScale' else (-2, 2) if key.startswith('bias') else (-1, 1)
            require(low <= x <= high, key+f' must be between {low} and {high}.', 'INVALID_INPUT')
    return {key: int(raw[key]) if key in FIELDS[:2] else scalar(raw[key], key) for key in FIELDS}


def _prefix(prefix):
    first = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    require(type(prefix) is str and bool(prefix) and prefix[0] in first
            and all(char in first+'0123456789_' for char in prefix),
            'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.', 'INVALID_INPUT')


def block_arguments(features, gains, prefix):
    require(type(features) is list, 'features must be an ordinary dense array.', 'INVALID_INPUT')
    require(len(features) in (2, 4, 6),
            'features must contain 2, 4 or 6 words for B=1,T=1..3,D=2.', 'INVALID_INPUT')
    copied = list(features)
    for index, value in enumerate(copied):
        _finite_raw(value, f'features[{index}]')
    for index, value in enumerate(copied):
        require(-16 <= value <= 16, f'features[{index}] must be between -16 and 16.', 'INVALID_INPUT')
    captured = _fields(gains, GAIN_FIELDS, 'gains')
    for key in GAIN_FIELDS:
        require(-1 <= captured[key] <= 1, 'gains.'+key+' must be between -1 and 1.', 'INVALID_INPUT')
    _prefix(prefix)
    return [scalar(value) for value in copied], {key: scalar(captured[key]) for key in GAIN_FIELDS}


def layer_norm(graph, prefix, features):
    """Population LN, width2, epsilon1/4, gamma1, beta+0; no algebraic shortcut."""
    rows, values = [], []
    for row in range(len(features)//2):
        stem = prefix+f'.row{row}'
        x = features[2*row:2*row+2]
        total = graph.op(stem+'.sum', '+', x[0], x[1])
        mean = graph.op(stem+'.mean', '/', total, 2.0)
        centered = [graph.op(stem+f'.center{d}', '-', x[d], mean) for d in range(2)]
        squares = [graph.op(stem+f'.square{d}', '*', centered[d], centered[d]) for d in range(2)]
        square_sum = graph.op(stem+'.squareSum', '+', squares[0], squares[1])
        variance = graph.op(stem+'.variance', '/', square_sum, 2.0)
        argument = graph.op(stem+'.epsilon', '+', variance, 0.25)
        denominator = graph.native(stem+'.sqrt', 'sqrt', argument)
        normalized, scaled, output = [], [], []
        for d in range(2):
            n = graph.op(stem+f'.divide{d}', '/', centered[d], denominator)
            s = graph.op(stem+f'.scale{d}', '*', 1.0, n)
            y = graph.op(stem+f'.affine{d}', '+', s, 0.0)
            normalized.append(n); scaled.append(s); output.append(y)
        values.extend(output)
        rows.append(dict(input=x, total=total, mean=mean, centered=centered, squares=squares,
                         squareSum=square_sum, variance=variance, argument=argument,
                         denominator=denominator, normalized=normalized, scaled=scaled, output=output))
    return dict(rows=rows, values=values)


def project(graph, prefix, features, gain):
    weights = [gain, 0.0, 0.0, gain]
    cells, values = [], []
    for row in range(len(features)//2):
        for d in range(2):
            stem = prefix+f'.row{row}.d{d}'
            p0 = graph.op(stem+'.product0', '*', features[2*row], weights[d])
            p1 = graph.op(stem+'.product1', '*', features[2*row+1], weights[2+d])
            value = graph.op(stem+'.sum', '+', p0, p1)
            cells.append(dict(products=[p0, p1], value=value)); values.append(value)
    # H1: split and permutation copy actual words; no numerical operation added.
    return dict(weights=weights, cells=cells, values=values,
                split=list(values), heads=list(values))


def softmax(graph, prefix, logits, allowed, first_maximum=False):
    require(type(allowed) is list and len(allowed) == len(logits)
            and all(type(item) is bool for item in allowed), 'Boolean mask shape differs.')
    candidates = [index for index, item in enumerate(allowed) if item]
    require(bool(candidates), 'No allowed key.', 'FULLY_MASKED_ROW')
    maximum = logits[candidates[0]]
    for index in candidates[1:]:
        if first_maximum:
            maximum = graph.save(prefix+f'.max{index}', 'first-max', [maximum, logits[index]],
                                 logits[index] if logits[index] > maximum else maximum)
        else:
            maximum = graph.maximum(prefix+f'.max{index}', maximum, logits[index])
    shifted, terms = [], []
    for index, value in enumerate(logits):
        if allowed[index]:
            argument = graph.op(prefix+f'.shift{index}', '-', value, maximum)
            term = graph.native(prefix+f'.exp{index}', 'exp', argument)
            shifted.append(argument); terms.append(term)
        else:
            shifted.append(None); terms.append(0.0)
    reduction = graph.sum(prefix+'.denominator', terms)
    probabilities = [graph.op(prefix+f'.probability{index}', '/', term, reduction['total'])
                     for index, term in enumerate(terms)]
    return dict(logits=list(logits), allowed=list(allowed), maximum=maximum, shifted=shifted,
                terms=terms, reduction=reduction, probabilities=probabilities)


def attention(graph, prefix, q, k, v, output_gain):
    count = len(q)//2
    divisor = graph.native(prefix+'.sqrtWidth', 'sqrt', 2.0)
    raw, scores, score_cells = [], [], []
    for i in range(count):
        for j in range(count):
            stem = prefix+f'.score{i}_{j}'
            p0 = graph.op(stem+'.product0', '*', q[2*i], k[2*j])
            p1 = graph.op(stem+'.product1', '*', q[2*i+1], k[2*j+1])
            dot = graph.op(stem+'.sum', '+', p0, p1)
            score = graph.op(stem+'.divide', '/', dot, divisor)
            raw.append(dot); scores.append(score)
            score_cells.append(dict(products=[p0, p1], dot=dot, score=score, divisor=divisor))
    rows, probabilities, logits, allowed = [], [], [], []
    for i in range(count):
        row_logits = [graph.op(prefix+f'.row{i}.logit{j}', '+', scores[i*count+j], 0.0)
                      for j in range(count)]
        row_allowed = [j <= i for j in range(count)]
        row = softmax(graph, prefix+f'.row{i}', row_logits, row_allowed)
        rows.append(row); probabilities.extend(row['probabilities'])
        logits.extend(row_logits); allowed.extend(row_allowed)
    mixed, mix_cells = [], []
    for i in range(count):
        for d in range(2):
            stem = prefix+f'.mix{i}_{d}'
            total, products, partials = 0.0, [], []
            for j in range(count):
                p = graph.op(stem+f'.product{j}', '*', probabilities[i*count+j], v[2*j+d])
                total = graph.op(stem+f'.add{j}', '+', total, p)
                products.append(p); partials.append(total)
            mixed.append(total); mix_cells.append(dict(products=products, partials=partials, value=total))
    joined = list(mixed)  # B1,H1 token-major join preserves every actual word.
    weights = [output_gain, 0.0, 0.0, output_gain]
    output, output_cells = [], []
    for i in range(count):
        for d in range(2):
            stem = prefix+f'.output{i}_{d}'
            total, products, partials = 0.0, [], []
            for c in range(2):
                p = graph.op(stem+f'.product{c}', '*', joined[2*i+c], weights[2*c+d])
                total = graph.op(stem+f'.add{c}', '+', total, p)
                products.append(p); partials.append(total)
            output.append(total); output_cells.append(dict(products=products, partials=partials, value=total))
    return dict(divisor=divisor, raw=raw, scores=scores, scoreCells=score_cells, logits=logits,
                allowed=allowed, rows=rows, probabilities=probabilities, mixCells=mix_cells,
                mixed=mixed, joined=joined, weights=weights, outputCells=output_cells, output=output)


def feed_forward(graph, prefix, features, gain):
    w1, b1 = [1.0, 0.0, 0.0, 0.0, 1.0, 0.0], [0.0, 0.0, 0.0]
    w2, b2 = [gain, 0.0, 0.0, gain, 0.0, 0.0], [0.0, 0.0]
    pre, hidden_cells = [], []
    for i in range(len(features)//2):
        for m in range(3):
            stem = prefix+f'.hidden{i}_{m}'
            p0 = graph.op(stem+'.product0', '*', features[2*i], w1[m])
            p1 = graph.op(stem+'.product1', '*', features[2*i+1], w1[3+m])
            total = graph.op(stem+'.sum', '+', p0, p1)
            z = graph.op(stem+'.bias', '+', total, b1[m])
            pre.append(z); hidden_cells.append(dict(products=[p0, p1], total=total, preactivation=z))
    hidden = [graph.relu(prefix+f'.relu{index}', z) for index, z in enumerate(pre)]
    output, output_cells = [], []
    for i in range(len(features)//2):
        for d in range(2):
            stem = prefix+f'.output{i}_{d}'
            total, products, partials = 0.0, [], []
            for m in range(3):
                p = graph.op(stem+f'.product{m}', '*', hidden[3*i+m], w2[2*m+d])
                total = graph.op(stem+f'.add{m}', '+', total, p)
                products.append(p); partials.append(total)
            value = graph.op(stem+'.bias', '+', total, b2[d])
            output.append(value); output_cells.append(dict(products=products, partials=partials, total=total, value=value))
    return dict(w1=w1, b1=b1, w2=w2, b2=b2, hiddenCells=hidden_cells, preactivation=pre,
                hidden=hidden, outputCells=output_cells, output=output)


def block(graph, prefix, features, gains):
    norm1 = layer_norm(graph, prefix+'.ln1', features)
    q = project(graph, prefix+'.q', norm1['values'], gains['q'])
    k = project(graph, prefix+'.k', norm1['values'], gains['k'])
    v = project(graph, prefix+'.v', norm1['values'], gains['v'])
    attended = attention(graph, prefix+'.attention', q['heads'], k['heads'], v['heads'], gains['o'])
    r1 = [graph.op(prefix+f'.residual1.{index}', '+', value, attended['output'][index])
          for index, value in enumerate(features)]
    norm2 = layer_norm(graph, prefix+'.ln2', r1)
    ffn = feed_forward(graph, prefix+'.ffn', norm2['values'], gains['f'])
    y = [graph.op(prefix+f'.residual2.{index}', '+', value, ffn['output'][index])
         for index, value in enumerate(r1)]
    return dict(input=list(features), gains=dict(gains), norm1=norm1, q=q, k=k, v=v,
                attention=attended, residual1=r1, norm2=norm2, ffn=ffn, output=y)


def block_mechanisms(features, gains, prefix, natives):
    copied, captured = block_arguments(features, gains, prefix)
    graph = Graph(natives)
    evidence = block(graph, prefix, copied, captured)
    graph.finish()
    return dict(block=evidence, natives=graph.natives, operations=graph.operations)


def readout(graph, prefix, features, biases):
    weights = [1.0, 0.0, 0.0, 0.0, 1.0, 0.0]
    logits, cells = [], []
    for i in range(len(features)//2):
        for c in range(3):
            stem = prefix+f'.row{i}.class{c}'
            p0 = graph.op(stem+'.product0', '*', features[2*i], weights[c])
            p1 = graph.op(stem+'.product1', '*', features[2*i+1], weights[3+c])
            total = graph.op(stem+'.sum', '+', p0, p1)
            value = graph.op(stem+'.bias', '+', total, biases[c])
            logits.append(value); cells.append(dict(products=[p0, p1], total=total, value=value))
    rows, selected = [], []
    for i in range(len(features)//2):
        row_logits = logits[3*i:3*i+3]
        row = softmax(graph, prefix+f'.row{i}', row_logits, [True, True, True], first_maximum=True)
        best = 0
        for c in range(1, 3):
            if row_logits[c] > row_logits[best]:
                best = c
        row['argmaxIndex'] = best; row['argmaxId'] = TOKEN_IDS[best]
        row['selectedProbability'] = row['probabilities'][best]
        rows.append(row); selected.append(TOKEN_IDS[best])
    return dict(weights=weights, biases=list(biases), cells=cells, logits=logits,
                rows=rows, selected=selected, nextToken=selected[-1])


def _evaluate(state, graph):
    """Internal numerical evidence ONLY; this is not a public-record verdict."""
    s = raw_state(state)
    tokens = [s['token0'], s['token1']]
    embedding = [value for token in tokens for value in EMBEDDINGS[TOKEN_IDS.index(token)]]
    position = [0.0, 0.0, 0.0, s['positionScale']]
    x0 = [graph.op(f'input.add{index}', '+', value, position[index])
          for index, value in enumerate(embedding)]
    gains1 = {key: s[key+'1'] for key in GAIN_FIELDS}
    first = block(graph, 'block1', x0, gains1)
    gains2 = {key: s[key+'2'] for key in GAIN_FIELDS}
    second = block(graph, 'block2', first['output'], gains2)
    head = readout(graph, 'head', second['output'], [s[key] for key in FIELDS[13:]])
    graph.finish()
    return dict(state=s, tokens=tokens, embedding=embedding, position=position, x0=x0,
                block1=first, block2=second, head=head,
                natives=graph.natives, operations=graph.operations)


def mechanisms(state, natives):
    return _evaluate(state, Graph(natives))


def check_primitives():
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    _GENERIC.check_primitives()
    for kind, a, b, expected in (
        ('+', -0.0, -0.0, '8000000000000000'),
        ('+', -0.0, 0.0, '0000000000000000'),
        ('-', -0.0, 0.0, '8000000000000000'),
        ('-', -0.0, -0.0, '0000000000000000'),
        ('*', -0.0, 2.0, '8000000000000000'),
        ('/', 0.0, -2.0, '8000000000000000'),
    ):
        assert word(primitive(kind, a, b)) == expected
    assert word(primitive('+', rn(Q(1)), rn(Q(1, 1 << 53)))) == word(1.0)
    _expect_fault('ZERO_DIVISOR', lambda: primitive('/', 1.0, 0.0))
    _expect_fault('INVALID_WITNESS', lambda: primitive('unknown', 1.0, 1.0))
    _expect_fault('NONFINITE', lambda: primitive('+', True, 1.0))
    _expect_fault('NONFINITE', lambda: primitive('+', float('inf'), 1.0))
    graph = Graph([])
    assert word(graph.relu('relu', -0.0)) == word(0.0)
    assert word(graph.maximum('maximum', -0.0, 0.0)) == word(0.0)
    _expect_fault('INVALID_WITNESS', lambda: graph.relu('relu', 1.0))


def _expect_fault(code, action):
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    try:
        action()
    except Fault as error:
        assert error.code == code, (error.code, code)
    else:
        raise AssertionError('Expected authority fault '+code)


def check_native_references():
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    for argument, expected in ((0.25, 0.5), (1.0, 1.0), (4.0, 2.0), (4096.0, 64.0)):
        bounds = sqrt_reference(argument)
        assert bounds['lower'] == bounds['upper'] == fraction(expected)
        assert word(bounds['reference']) == word(expected)
    for argument in (0.5, 2.0, 5.0, 4095.0):
        bounds = sqrt_reference(argument)
        assert bounds['lower']**2 <= fraction(argument) <= bounds['upper']**2
        assert bounds['upper']-bounds['lower'] <= Q(1, 1 << 256)
    assert word(sqrt_reference(2.0)['reference']) == '3ff6a09e667f3bcd'
    for argument in (-256.0, -1.0, -0.5, -0.0, 0.0):
        assert exp_reference(argument)['reference'] > 0
    assert exp_reference(0.0)['lower'] == exp_reference(-0.0)['upper'] == Q(1)
    _expect_fault('REFERENCE_DOMAIN', lambda: sqrt_reference(0.0))
    _expect_fault('REFERENCE_DOMAIN', lambda: sqrt_reference(4097.0))
    _expect_fault('REFERENCE_DOMAIN', lambda: exp_reference(-257.0))
    _expect_fault('REFERENCE_DOMAIN', lambda: exp_reference(0.5))
    _expect_fault('INCONCLUSIVE_REFERENCE', lambda: _isolate(Q(1), Q(2), 'test'))
    reference = sqrt_reference(2.0)['reference']
    valid = dict(id='native', kind='sqrt', input=2.0, output=reference)
    assert word(admit_native(valid, 'native', 'sqrt', 2.0)) == word(reference)
    four = dict(valid, output=rn(fraction(reference)+Q(4, 1 << 52)))
    assert word(admit_native(four, 'native', 'sqrt', 2.0)) == word(four['output'])
    five = dict(valid, output=rn(fraction(reference)+Q(5, 1 << 52)))
    _expect_fault('NATIVE_OUTPUT', lambda: admit_native(five, 'native', 'sqrt', 2.0))
    for patch in (dict(id='wrong'), dict(kind='exp')):
        _expect_fault('NATIVE_BINDING', lambda patch=patch: admit_native(dict(valid, **patch), 'native', 'sqrt', 2.0))
    _expect_fault('INVALID_WITNESS', lambda: admit_native(dict(valid, input=1.0), 'native', 'sqrt', 2.0))
    _expect_fault('NATIVE_OUTPUT', lambda: admit_native(dict(valid, output=-0.0), 'native', 'sqrt', 2.0))
    _expect_fault('NONFINITE', lambda: admit_native(dict(valid, output=float('inf')), 'native', 'sqrt', 2.0))
    exact_exp = dict(id='zero', kind='exp', input=-0.0, output=1.0)
    assert admit_native(exact_exp, 'zero', 'exp', -0.0) == 1.0
    _expect_fault('INVALID_WITNESS', lambda: admit_native(exact_exp, 'zero', 'exp', 0.0))
    _expect_fault('NATIVE_OUTPUT', lambda: admit_native(dict(exact_exp, output=rn(Q(1)+Q(1, 1 << 52))), 'zero', 'exp', -0.0))
    _expect_fault('NATIVE_BINDING', lambda: Graph([valid]).finish())
    _expect_fault('NATIVE_BINDING', lambda: Graph([]).native('native', 'sqrt', 2.0))


def check_raw_guards():
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    assert list(raw_state(DEFAULT_STATE)) == list(FIELDS)
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, token0=99)))
    _expect_fault('NONFINITE', lambda: raw_state(dict(DEFAULT_STATE, token0=False)))
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, positionScale=1 << 10000)))
    _expect_fault('NONFINITE', lambda: raw_state(dict(DEFAULT_STATE, token0=99, biasEOS=False)))
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, extra=0)))
    _expect_fault('INVALID_INPUT', lambda: raw_state({key: value for key, value in DEFAULT_STATE.items() if key != 'f2'}))
    gains = dict(q=1, k=1, v=1, o=0, f=0)
    assert block_arguments([1, 0, 0, 1, 0.5, -0.0], gains, 'Block_3')[0][-1] == 0
    _expect_fault('INVALID_INPUT', lambda: block_arguments([0], gains, 'a'))
    _expect_fault('INVALID_INPUT', lambda: block_arguments([17, 0], dict(gains, q=False), 'a'))
    _expect_fault('NONFINITE', lambda: block_arguments([0, 0], dict(gains, q=False), 'a'))
    _expect_fault('INVALID_INPUT', lambda: block_arguments([0, 0], gains, 'a.b'))
    _expect_fault('INVALID_INPUT', lambda: block_arguments([0, 0], gains, 'é'))


class _ReferenceGraph(Graph):
    """Self-check-only isolated reference leaves, never a producer baseline."""
    def __init__(self):
        super().__init__([])

    def native(self, identifier, kind, argument):
        reference = sqrt_reference(argument) if kind == 'sqrt' else exp_reference(argument)
        self.natives.append(dict(id=identifier, kind=kind, input=scalar(argument), output=reference['reference']))
        return super().native(identifier, kind, argument)


def check_hand_anchors(fixture):
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    assert fixture['chapter'] == 'IV-59'
    assert fixture['provenance'] == 'manual rational and symbolic derivation; no producer-generated values'
    bit_exact(fixture['default']['state'], DEFAULT_STATE)
    zero = dict(DEFAULT_STATE, o1=0.0, f1=0.0, o2=0.0, f2=0.0)
    bit_exact(fixture['zeroOutputGain']['state'], zero)
    evidence = _evaluate(zero, _ReferenceGraph())
    bit_exact(evidence['x0'], [1.0, 0.0, 1.0, 0.5])
    bit_exact(evidence['block1']['output'], evidence['x0'])
    bit_exact(evidence['block2']['input'], evidence['block1']['output'])
    bit_exact(evidence['block2']['output'], evidence['x0'])
    bit_exact(evidence['head']['logits'], [1.0, 0.0, 0.0, 1.0, 0.5, 0.0])
    bit_exact(fixture['zeroOutputGain']['logits'], evidence['head']['logits'])
    bit_exact(evidence['head']['selected'], [97, 97])
    assert evidence['head']['nextToken'] == 97
    # Derived count of THIS independent graph; not adopted producer metadata.
    assert len(evidence['natives']) == 22
    assert sum(item['kind'] == 'sqrt' for item in evidence['natives']) == 10
    for layer in ('block1', 'block2'):
        b = evidence[layer]
        assert len(b['ffn']['preactivation']) == len(b['ffn']['hidden']) == 6
        bit_exact(b['attention']['allowed'], [True, False, True, True])
        assert word(b['attention']['probabilities'][1]) == '0000000000000000'
        bit_exact(b['ffn']['hidden'][2::3], [0.0, 0.0])
        assert len(b['attention']['scoreCells']) == 4
    row0 = evidence['block1']['norm1']['rows'][0]
    bit_exact([row0['total'], row0['mean'], *row0['centered'], *row0['squares'],
               row0['squareSum'], row0['variance'], row0['argument']],
              [1.0, 0.5, 0.5, -0.5, 0.25, 0.25, 0.5, 0.25, 0.5])
    # Round every operation against admitted leaves, then compare all own copies.
    bit_exact(mechanisms(zero, evidence['natives']), evidence)
    default = _evaluate(DEFAULT_STATE, _ReferenceGraph())
    bit_exact(default['block2']['input'], default['block1']['output'])
    assert any(word(a) != word(b) for a, b in zip(default['block1']['output'], default['x0']))
    assert len(default['operations']) == len({item['id'] for item in default['operations']})
    for count in (1, 2, 3):
        graph = _ReferenceGraph()
        gains = dict(q=1.0, k=0.5, v=-1.0, o=0.0, f=0.0)
        features = [1.0, -0.5]*count
        result = block(graph, 'probe', features, gains)
        graph.finish()
        bit_exact(result['output'], features)
        assert len(graph.natives) == 2*count+1+count*(count+1)//2
        bit_exact(block_mechanisms(features, gains, 'probe', graph.natives)['block'], result)
    _expect_fault('INVALID_WITNESS', lambda: verify(DEFAULT_STATE, {}))
    touched = []
    _expect_fault('INVALID_WITNESS', lambda: check_public_mutation(DEFAULT_STATE, {}, lambda record: touched.append(record)))
    assert touched == []


def check_public_mutation(state, record, mutate):
    """Supplied actual baseline FIRST; only then clone, mutate and re-verify.

    The owner supplies actual mutation paths; no generated record is substituted.
    """
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    verify(state, record)
    from copy import deepcopy
    changed = deepcopy(record)
    mutate(changed)
    try:
        verify(state, changed)
    except Fault as error:
        return error.code
    raise AssertionError('Supplied public record mutation was not rejected.')


def self_check(fixture):
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    check_primitives()
    check_native_references()
    check_raw_guards()
    check_hand_anchors(fixture)
    check_maximum_contracts()
    check_loader_identity()

# D2 metadata adoption: literal producer declarations, never producer arithmetic.
STAT_FIELDS = ('sum', 'mean', 'centered0', 'centered1', 'square0', 'square1',
               'squareSum', 'variance', 'variancePlusEpsilon', 'denominator')
FRAME_FIELDS = ('id', 'label', 'equation', 'explanation', 'inputs', 'outputs')
HELPERS = {
    'decoderState': {'helper', 'value'},
    'DEFAULT_IV59': {'helper'},
    'decoderBlock': {'helper', 'features', 'gains', 'prefix'},
    'evaluateDecoder': {'helper', 'value', 'prefix'},
    'decoderTrace': {'helper', 'calls'},
}


def _frame(identifier, label, equation, explanation, inputs, outputs):
    return dict(id=identifier, label=_plain(label), equation=_plain(equation), explanation=_plain(explanation),
                inputs=dict(inputs), outputs=dict(outputs))


def _trace_number(value, path):
    """Capture a JS number without weakening the exact arithmetic witness guard."""
    require(type(value) in (int, float) and -sys.float_info.max <= value <= sys.float_info.max,
            path+' must be an actual finite number.', 'NONFINITE')
    if type(value) is int and not -9007199254740991 <= value <= 9007199254740991:
        return float(value)
    return value


class PublicTrace:
    """JSON projection of factory collection; no serialized callable is claimed."""
    def __init__(self):
        self.outputs, self.steps, self.ids = {}, [], set()

    def add(self, identifier, label, equation, explanation, inputs, outputs):
        require(type(identifier) is str and identifier and identifier not in self.ids,
                'Trace IDs must be nonempty and unique.', 'INVALID_INPUT')
        captured = []
        for side, values in (('inputs', inputs), ('outputs', outputs)):
            copy = {}
            for key, value in _entries(values):
                require(type(key) is str, 'Trace operand keys must be strings.')
                copy[key] = _trace_number(value, identifier+'.'+side+'.'+key)
            captured.append(copy)
        require(len(self.steps) < 512, 'At most 512 operations are supported.', 'UNSUPPORTED_SIZE')
        self.steps.append(_frame(identifier, label, equation, explanation, *captured))
        self.ids.add(identifier)
        for key, value in captured[1].items():
            alias = identifier+'_'+key
            # The actual factory uses {}, whose legacy __proto__ setter ignores numeric assignments.
            if alias != '__proto__':
                self.outputs[alias] = value

    def snapshot(self):
        return dict(outputs=dict(self.outputs), steps=list(self.steps))


def _tensor(identifier, shape, axes, values, provenance, dtype='float64'):
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype,
                values=list(values), provenance=provenance, precision=0 if dtype == 'int32' else 8)


def _native_names(prefix, count):
    return ([(prefix+f'_n1_0_{t}_sqrt', 'sqrt') for t in range(count)]
            + [(prefix+'_attn_sqrt', 'sqrt')]
            + [(prefix+f'_attn_exp_0_0_{i}_{j}', 'exp') for i in range(count) for j in range(i+1)]
            + [(prefix+f'_n2_0_{t}_sqrt', 'sqrt') for t in range(count)])


class BoundGraph(Graph):
    """Actual occurrence names bind at each independent native call site."""
    def __init__(self, natives, bindings):
        super().__init__(natives)
        self.bindings = list(bindings)
        require(len(natives) == len(bindings), 'Complete native occurrence count differs.', 'NATIVE_BINDING')

    def native(self, identifier, kind, argument):
        require(self.cursor < len(self.bindings), 'Unexpected independent native occurrence.', 'NATIVE_BINDING')
        public_id, public_kind = self.bindings[self.cursor]
        require(kind == public_kind, 'Native graph kind differs.', 'NATIVE_BINDING')
        output = admit_native(self.natives[self.cursor], public_id, kind, argument)
        self.natives[self.cursor] = dict(id=public_id, kind=kind, input=scalar(argument), output=output)
        self.cursor += 1
        return self.save(identifier, kind, [scalar(argument)], output)


def _native_tensors(prefix, natives):
    return [
        _tensor(prefix+'_NativeArguments', [len(natives), 2], ['Native', 'NativeField'],
                [value for leaf in natives for value in (scalar(leaf['input']), scalar(leaf['output']))],
                'Ordered actual native input,output words; IDs and kinds are recorded in texts.nativeIds and texts.nativeKinds. No native evaluation occurs while serializing.'),
        _tensor(prefix+'_NativeKinds', [len(natives)], ['Native'],
                [0 if leaf['kind'] == 'sqrt' else 1 for leaf in natives],
                'Native kind codes in native occurrence order: sqrt=0, exp=1.', 'int32'),
    ]


def _native_texts(natives):
    return dict(nativeIds=[leaf['id'] for leaf in natives], nativeKinds=[leaf['kind'] for leaf in natives],
                nativeFields=['input', 'output'])


def _norm_projection(evidence, prefix, trace):
    count = len(evidence['values'])//2
    statistics, centered, normalized = [], [], []
    for t, row in enumerate(evidence['rows']):
        stats = dict(zip(STAT_FIELDS, (row['total'], row['mean'], *row['centered'], *row['squares'],
                                      row['squareSum'], row['variance'], row['argument'], row['denominator'])))
        trace.add(prefix+f'_0_{t}_statistics', f'0_{t}: feature-only mean and population variance',
                  'sum=x0+x1; mean=sum/2; centered=x-mean; squareSum=centered0²+centered1²; variance=squareSum/2; denominator=sqrt(variance+epsilon)',
                  'Only these two features contribute. Epsilon is inside the square root; no batch or token statistics are mixed.',
                  dict(x0=row['input'][0], x1=row['input'][1], epsilon=0.25), stats)
        for d in range(2):
            trace.add(prefix+f'_0_{t}_feature_{d}', f'0_{t}: affine feature {d}',
                      'normalized=source/denominator; scaled=gamma*normalized; value=scaled+beta',
                      'The source is the saved centered feature. Gamma and beta may change output mean and variance.',
                      dict(d=d, source=row['centered'][d], denominator=row['denominator'], gamma=1.0, beta=0.0),
                      dict(normalized=row['normalized'][d], scaled=row['scaled'][d], value=row['output'][d]))
        statistics.extend(stats.values()); centered.extend(row['centered']); normalized.extend(row['normalized'])
    shape, axes = [1, count, 2], ['B', 'T', 'D']
    return [
        _tensor(prefix+'_Gamma', [2], ['D'], [1.0, 1.0], 'Shared literal feature scales [1,1].'),
        _tensor(prefix+'_Beta', [2], ['D'], [0.0, 0.0], 'Shared literal feature offsets [+0,+0].'),
        _tensor(prefix+'_Statistics', [1, count, 10], ['B', 'T', 'NormStatistic'], statistics, 'Actual sum,mean,centered0,centered1,square0,square1,squareSum,variance,variancePlusEpsilon,denominator in token order.'),
        _tensor(prefix+'_Centered', shape, axes, centered, 'Actual saved input feature minus feature mean, before division.'),
        _tensor(prefix+'_Normalized', shape, axes, normalized, 'Actual centered/denominator words before gamma multiplication and beta addition.'),
        _tensor(prefix+'_Output', shape, axes, evidence['values'], 'Actual per-position feature LayerNorm affine output; gamma=[1,1], beta=[0,0], epsilon=1/4.'),
    ]


def _attention_state(evidence):
    count, gains = len(evidence['input'])//2, evidence['gains']
    s = dict(B=1, T=count, H=1, Dk=2, Dv=2)
    for b in range(2):
        for t in range(3):
            for d in range(2):
                s[f'x{b}{t}{d}'] = 0.0
    for name in ('q', 'k', 'v'):
        for d in range(2):
            for h in range(2):
                for f in range(2):
                    s[f'w{name}{d}{h}{f}'] = 0.0
    s.update(mode=1, valid0=1, valid1=1, valid2=1, shift=0.0)
    for h in range(2):
        for f in range(2):
            for d in range(2):
                s[f'wo{h}{f}{d}'] = 0.0
    for name in ('q', 'k', 'v'):
        s[f'w{name}000'] = gains[name]; s[f'w{name}101'] = gains[name]
    s['wo000'] = gains['o']; s['wo011'] = gains['o']
    for t in range(count):
        for d in range(2):
            s[f'x0{t}{d}'] = evidence['norm1']['values'][2*t+d]
    return s


def _attention_projection(evidence, prefix, trace):
    count, a = len(evidence['input'])//2, evidence['attention']
    x = evidence['norm1']['values']
    trace.add(prefix+'_setup', 'Validate every scalar slot, then select active dimensions',
              'D=2; X[B,T,2]; WQ,WK[2,H*Dk]; WV[2,H*Dv]',
              'All inactive fields remain finite and bounded. Parameter names identify input d, head h and feature f, so changing width never relabels a head’s weights.',
              _attention_state(evidence), dict(B=1, T=count, D=2, H=1, Dk=2, Dv=2))
    for name in ('Q', 'K', 'V'):
        p = evidence[name.lower()]
        for t in range(count):
            for f in range(2):
                cell = p['cells'][2*t+f]
                trace.add(prefix+f'_project_{name}_0_{t}_0_{f}', f'{name}[0,{t},head 0,feature {f}]: both input contributions',
                          'product0=x0*w0; product1=x1*w1; value=product0+product1',
                          'One token row times the packed column h*F+f, keeping both input-feature rows. Weights are hand-set; no bias, activation or learning is hidden.',
                          dict(b=0, t=t, h=0, f=f, x0=x[2*t], x1=x[2*t+1], w0=p['weights'][f], w1=p['weights'][2+f]),
                          dict(product0=cell['products'][0], product1=cell['products'][1], value=cell['value']))
    split_tensors = []
    for name in ('Q', 'K', 'V'):
        p = evidence[name.lower()]
        trace.add(prefix+'_reshape_'+name, name+': reshape the packed feature axis', '[B,T,H*F] → [B,T,H,F]; feature=h*F+f',
                  'Reshaping preserves every flat value and its order. H counts attention heads; F counts features within each head. No projection feature is dropped.',
                  dict(B=1, T=count, H=1, F=2, features=2, elements=2*count), dict(elements=2*count))
        for t in range(count):
            for f in range(2):
                source = p['split'][2*t+f]
                trace.add(prefix+f'_permute_{name}_0_0_{t}_{f}', f'{name}: copy [0,{t},0,{f}] to [0,0,{t},{f}]',
                          'axes [0,2,1,3]; destination[b,h,t,f]=source[b,t,h,f]',
                          'Moving the head axis is a declared permutation, separate from reshape. The recorded offsets are actual row-major flat indices; this indexed value is copied unchanged.',
                          dict(b=0, h=0, t=t, f=f, feature=f, sourceOffset=2*t+f, destinationOffset=2*t+f, sourceValue=source), dict(value=source))
        width = 'Dv' if name == 'V' else 'Dk'
        split_tensors.extend([
            _tensor(prefix+'_'+name+'Split', [1, count, 1, 2], ['B', 'T', 'H', width], p['split'], name+'Concat reshaped without changing flat order; feature=h*F+f.'),
            _tensor(prefix+'_'+name+'Heads', [1, 1, count, 2], ['B', 'H', 'T', width], p['heads'], name+'Split permuted by axes [0,2,1,3]; every copied source/destination offset is traced.'),
        ])
    for i in range(count):
        for j in range(count):
            cell = a['scoreCells'][i*count+j]
            q, k = evidence['q']['heads'], evidence['k']['heads']
            trace.add(prefix+f'_score_0_0_{i}_{j}', f'Batch 0, head 0: query {i} against key {j}',
                      'product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)',
                      'Matching features are multiplied inside this batch and head only. Dk, not H or T or Dv, supplies the scaling width. Signed scores are not probabilities.',
                      dict(b=0, h=0, i=i, j=j, Dk=2, divisor=a['divisor'], q0=q[2*i], k0=k[2*j], q1=q[2*i+1], k1=k[2*j+1]),
                      dict(product0=cell['products'][0], product1=cell['products'][1], raw=cell['dot'], score=cell['score']))
    for i, row in enumerate(a['rows']):
        inputs = dict(b=0, h=0, i=i, mode=1, shift=0.0)
        inputs.update((f'score{j}', a['scores'][i*count+j]) for j in range(count))
        inputs.update((f'allowed{j}', int(row['allowed'][j])) for j in range(count))
        outputs = dict(max=row['maximum'], denominator=row['reduction']['total'])
        outputs.update((f'shifted{j}', row['shifted'][j]) for j in range(i+1))
        outputs.update((f'term{j}', row['terms'][j]) for j in range(count))
        outputs.update((f'p{j}', row['probabilities'][j]) for j in range(count))
        trace.add(prefix+f'_row_0_0_{i}', f'Batch 0, head 0, query {i}: key-axis stable softmax',
                  'logit_j=score_j+shift; max=max(allowed logits); term_j=allowed_j?exp(logit_j-max):0; denominator=sum_j term_j; p_j=term_j/denominator',
                  'Each head has its own probabilities. Key validity is shared across batches and heads; queries remain. Forbidden terms are exactly zero, without an infinity sentinel or invented shifted value. Allowed terms can underflow; a large common shift can change low bits.', inputs, outputs)
    for i in range(count):
        for f in range(2):
            cell = a['mixCells'][2*i+f]
            inputs = dict(b=0, h=0, i=i, f=f)
            for j in range(count):
                inputs[f'p{j}'] = a['probabilities'][i*count+j]; inputs[f'v{j}'] = evidence['v']['heads'][2*j+f]
            outputs = {f'product{j}': cell['products'][j] for j in range(count)}
            outputs.update((f'running{j}', cell['partials'][j]) for j in range(count)); outputs['value'] = cell['value']
            trace.add(prefix+f'_head_mix_0_0_{i}_{f}', f'OHeads[0,0,{i},{f}]: this head’s weighted values',
                      'product_j=p_j*v_j; running starts at 0; running_j=previous+product_j; value=last running sum',
                      'Use the real probability row and values in the same head and batch. Compute each product, then immediately accumulate in ascending key order, including actual zero times V for forbidden keys. No averaging across heads or extra division.', inputs, outputs)
    for t in range(count):
        for f in range(2):
            source = a['mixed'][2*t+f]
            trace.add(prefix+f'_concat_0_{t}_0_{f}', f'Join head 0, feature {f} into C[0,{t},{f}]', 'C[b,t,h*Dv+f]=OHeads[b,h,t,f]',
                      'Copy one actual head output unchanged. Concatenate in head order then within-head feature order; never average heads or mix batches.',
                      dict(b=0, t=t, h=0, f=f, concatFeature=f, sourceOffset=2*t+f, destinationOffset=2*t+f, sourceValue=source), dict(value=source))
    for t in range(count):
        for d in range(2):
            cell = a['outputCells'][2*t+d]
            trace.add(prefix+f'_output_0_{t}_{d}', f'Y[0,{t},{d}]: explicit output projection',
                      'product_c=C_c*WO[c,d]; running starts at 0; running_c=previous+product_c; Y=last running sum',
                      'WO rows preserve named head/feature identity when Dv changes. Every joined feature contributes one recorded product and running sum. Y may be signed; no output softmax, bias, residual, dropout or normalization is added.',
                      dict(b=0, t=t, d=d, c0=a['joined'][2*t], w0=a['weights'][d], c1=a['joined'][2*t+1], w1=a['weights'][2+d]),
                      dict(product0=cell['products'][0], product1=cell['products'][1], running0=cell['partials'][0], running1=cell['partials'][1], value=cell['value']))
    tensors = [_tensor(prefix+'_X', [1, count, 2], ['B', 'T', 'D'], x, 'Active token rows; D=2 input features always retained.')]
    for name, axis, provenance in (
        ('Q', 'QueryFeature', 'Query columns packed by h*Dk+f from wq{d}{h}{f}.'),
        ('K', 'KeyFeature', 'Key columns packed by h*Dk+f from wk{d}{h}{f}.'),
        ('V', 'ValueFeature', 'Value columns packed by h*Dv+f from wv{d}{h}{f}.'),
    ):
        tensors.append(_tensor(prefix+'_W'+name, [2, 2], ['D', axis], evidence[name.lower()]['weights'], provenance))
    for name, axis, provenance in (
        ('Q', 'QueryFeature', 'XWQ; each packed coordinate has two products and one sum.'),
        ('K', 'KeyFeature', 'XWK; each packed coordinate has two products and one sum.'),
        ('V', 'ValueFeature', 'XWV; values are projected separately from queries and keys.'),
    ):
        tensors.append(_tensor(prefix+'_'+name+'Concat', [1, count, 2], ['B', 'T', axis], evidence[name.lower()]['values'], provenance))
    tensors.extend(split_tensors)
    shape, axes = [1, 1, count, count], ['B', 'H', 'Query', 'Key']
    for name, key, provenance in (
        ('raw', 'raw', 'Separate QHeads KHeads transpose products within every batch and head.'),
        ('scores', 'scores', 'raw/sqrt(Dk); the two-product order matches IV25 for H1,Dk2.'),
        ('allowed', 'allowed', 'Causal and/or valid-key mask; shared validity across B and H; every query retained.'),
        ('logits', 'logits', 'Finite score+shift, including forbidden cells; mask applied separately.'),
        ('probabilities', 'probabilities', 'Stable allowed-key softmax for each B/H/query independently; forbidden probabilities exactly zero.'),
    ):
        tensors.append(_tensor(prefix+'_'+name, shape, axes, a[key], provenance, 'bool' if name == 'allowed' else 'float64'))
    tensors.extend([
        _tensor(prefix+'_OHeads', [1, 1, count, 2], ['B', 'H', 'Query', 'Dv'], a['mixed'], 'Actual per-head P times VHeads; every product and running sum is traced.'),
        _tensor(prefix+'_C', [1, count, 2], ['B', 'T', 'JoinedValue'], a['joined'], 'OHeads permuted to token-major order then joined by c=h*Dv+f; values unchanged.'),
        _tensor(prefix+'_WO', [2, 2], ['JoinedValue', 'D'], a['weights'], 'wo{h}{f}{d} packed in h,f,d order, preserving parameter identity.'),
        _tensor(prefix+'_Y', [1, count, 2], ['B', 'T', 'D'], a['output'], 'Y=C WO, summing products in ascending joined-feature order from zero; no normalization.'),
    ])
    return tensors


def _residual_projection(prefix, frame_prefix, skip, branch, values, trace):
    for t in range(len(values)//2):
        for d in range(2):
            index = 2*t+d
            trace.add(frame_prefix+f'_0_{t}_{d}', prefix+f'[0,{t},{d}]: skip plus branch', 'value=skip+branch',
                      'The unchanged same-shape primitive performs this actual feature addition. Both residuals are always on; no broadcasting or zero-gain bypass occurs.',
                      dict(b=0, t=t, d=d, skip=skip['values'][index], branch=branch['values'][index]), dict(value=values[index]))
    return _tensor(prefix, skip['shape'], skip['axes'], values,
                   'Exact named-shape addition of '+skip['id']+' and '+branch['id']+'; no broadcasting.')


def _ffn_projection(evidence, features, prefix, trace):
    count = len(features)//2
    for t in range(count):
        for m in range(3):
            cell = evidence['hiddenCells'][3*t+m]
            trace.add(prefix+f'_hidden_0_{t}_{m}', f'Hidden affine [0,{t},{m}]',
                      'product0=x0*w0; product1=x1*w1; sum=product0+product1; preactivation=sum+bias',
                      'The same W1 and b1 apply separately to each token. Add bias after the two input products; no token sum occurs.',
                      dict(b=0, t=t, m=m, x0=features[2*t], x1=features[2*t+1], w0=evidence['w1'][m], w1=evidence['w1'][3+m], bias=evidence['b1'][m]),
                      dict(product0=cell['products'][0], product1=cell['products'][1], sum=cell['total'], preactivation=cell['preactivation']))
    for t in range(count):
        for m in range(3):
            trace.add(prefix+f'_relu_0_{t}_{m}', f'ReLU [0,{t},{m}]', 'activation=max(0,preactivation)',
                      'ReLU means rectified linear unit: keep a positive value and replace a nonpositive value with zero, including zero itself.',
                      dict(b=0, t=t, m=m, preactivation=evidence['preactivation'][3*t+m]), dict(activation=evidence['hidden'][3*t+m]))
    for t in range(count):
        for d in range(2):
            cell = evidence['outputCells'][2*t+d]
            trace.add(prefix+f'_output_0_{t}_{d}', f'FFN output [0,{t},{d}]',
                      'product_m=h_m*w_m; running starts at 0; running_m=previous+product_m; sum=running2; value=sum+bias',
                      'Multiply then immediately accumulate hidden features in ascending order 0,1,2. Add b2 last. Output may be signed; there is no softmax or residual inside the FFN.',
                      dict(b=0, t=t, d=d, h0=evidence['hidden'][3*t], w0=evidence['w2'][d], h1=evidence['hidden'][3*t+1], w1=evidence['w2'][2+d], h2=evidence['hidden'][3*t+2], w2=evidence['w2'][4+d], bias=evidence['b2'][d]),
                      dict(product0=cell['products'][0], product1=cell['products'][1], product2=cell['products'][2], running0=cell['partials'][0], running1=cell['partials'][1], running2=cell['partials'][2], sum=cell['total'], value=cell['value']))
    return [
        _tensor(prefix+'_W1', [2, 3], ['D', 'HiddenFeature'], evidence['w1'], 'Shared input-to-hidden weights, f1{d}{m}; M=3 hidden features.'),
        _tensor(prefix+'_b1', [3], ['HiddenFeature'], evidence['b1'], 'Shared hidden bias, added after the two products.'),
        _tensor(prefix+'_Z', [1, count, 3], ['B', 'T', 'HiddenFeature'], evidence['preactivation'], 'Hidden preactivations X W1+b1; no batch or token mixing.'),
        _tensor(prefix+'_Hidden', [1, count, 3], ['B', 'T', 'HiddenFeature'], evidence['hidden'], 'ReLU(Z)=max(0,Z), before the second affine layer.'),
        _tensor(prefix+'_W2', [3, 2], ['HiddenFeature', 'D'], evidence['w2'], 'Shared hidden-to-output weights, f2{m}{d}.'),
        _tensor(prefix+'_b2', [2], ['D'], evidence['b2'], 'Shared output bias, added after all three running sums.'),
        _tensor(prefix+'_F', [1, count, 2], ['B', 'T', 'D'], evidence['output'], 'ReLU(X W1+b1) W2+b2, independently per token with shared parameters.'),
    ]


def _block_texts(natives):
    return dict(
        **_native_texts(natives), gainFields=list(GAIN_FIELDS), normStatisticFields=list(STAT_FIELDS),
        featurePolicy='One batch, one to three positions, two features per position. Block output keeps B,T,D axes and feeds the next block directly; it is never a token lookup.',
        kernelPolicy='Unchanged p07 featureNorm, p06 projectHeads/attendHeads/joinHeads, p07 feedForward and sameShapeAdd perform all scalar arithmetic. All inactive attention state slots are explicit +0 except validity=1; active dimensions are B1,H1,Dk2,Dv2,mode1,shift+0. Every matrix coordinate and all three FFN hidden coordinates are computed at every gain.',
        nativePolicy='Occurrence order is LN1 sqrt by token, one sqrt(Dk), allowed attention exp by query/key, then LN2 sqrt by token. LN arguments/outputs and attention divisor/terms copy actual primitive records. Old stableSoftmax trace shifted values repeat the same subtraction of immutable logit and max operands as its exp arguments: functional reconstruction, not a physical instruction trace. Masked cells have no exp occurrence. No native math occurs in serialization.',
        zeroPolicy='Feature words, gain words, arithmetic results and every copy retain binary64 WORD, including allowed -0. Diagonal weights copy gains; every off-diagonal or inactive weight is literal +0. Dimensions, indices, mask decisions and native kind codes use VALUE.',
        limitsPolicy='Forward-only authored toy. No differentiated loss, training, optimizer, dropout, sampling, KV cache, physical timing or production-model claim. Public input features are bounded [-16,16], gains [-1,1]; epsilon=1/4, gamma=[1,1], beta=[0,0], width-three ReLU FFN.')


def _block_projection(evidence, prefix, natives, trace):
    count = len(evidence['input'])//2
    features = _tensor(prefix+'_Features', [1, count, 2], ['B', 'T', 'D'], evidence['input'], 'Actual captured per-position block features; repeated token IDs do not merge positions.')
    gains = _tensor(prefix+'_Gains', [5], ['Gain'], [evidence['gains'][key] for key in GAIN_FIELDS], 'Actual q,k,v,o,f gain words; diagonal slots copy these words and off-diagonal slots are literal +0.')
    n1 = _norm_projection(evidence['norm1'], prefix+'_n1', trace)
    attention_tensors = _attention_projection(evidence, prefix+'_attn', trace)
    r1 = _residual_projection(prefix+'_R1', prefix+'_r1', features, attention_tensors[-1], evidence['residual1'], trace)
    n2 = _norm_projection(evidence['norm2'], prefix+'_n2', trace)
    ffn_tensors = _ffn_projection(evidence['ffn'], evidence['norm2']['values'], prefix+'_ffn', trace)
    output = _residual_projection(prefix+'_Output', prefix+'_r2', r1, ffn_tensors[-1], evidence['output'], trace)
    tensors = [features, gains, *n1, *attention_tensors, r1, *n2, *ffn_tensors, output, *_native_tensors(prefix, natives)]
    return dict(features=list(evidence['input']), gains=dict(evidence['gains']), output=output,
                natives=list(natives), tensors=tensors, texts=_block_texts(natives))


def _evaluation_texts(natives):
    return dict(
        **_native_texts(natives), rawFields=list(FIELDS), vocabularyLabels=['a', 'b', 'EOS'], gainFields=list(GAIN_FIELDS), normStatisticFields=list(STAT_FIELDS), readoutFields=['product0', 'product1', 'sum', 'logit'],
        inputPolicy='Exact own-data raw16 on a plain/null-prototype object: all descriptors, then all actual finite numbers, then domains in raw order, then ASCII prefix. Tokens are integer members {97,98,512}; positionScale [0,1]; ten gains [-1,1]; three biases [-2,2]. No coercion, clamping, partial defaults or skipped inactive computation.',
        architecturePolicy='B1,T2,D2,H1,Dk2,Dv2. Look up both observed IDs, add absolute positions, compute two distinct pre-norm causal blocks on actual per-position features, then compute all three readout logits and class probabilities at both positions. Block2 consumes block1 output words, never token IDs or re-embedded values.',
        headPolicy='U rows [1,0,0],[0,1,0]; each logit uses two products, sum, bias last. Stable class softmax saves exp arguments/outputs, ordered +0 term sum and divisions. Greedy strict-greater scan over ascending IDs keeps the smallest token ID on exact logit ties. Only the last observed row supplies nextTokenId and nextTokenProbability; no token is appended.',
        nativePolicy='Both complete block-native ledgers precede output-head exp occurrences in token/class order. LN sqrt and attention sqrt(Dk) save actual outputs. Old attention shifted arguments repeat the identical immutable-operand subtraction used internally by stableSoftmax: functional word reconstruction, not a physical instruction trace. Output-head exp arguments are captured directly. No log, sin, cos or native call during serialization.',
        numericPolicy='Separate finite binary64 scalar operations retain primitive order without contraction or reassociation. Every numeric operand/result/copy uses WORD including admitted -0, except explicit token IDs, indices, dimensions, mask decisions, kind codes and counts use VALUE. Display precision8 is presentation only. Root Raw token cells are VALUE and its other fourteen cells are WORD.',
        nativeAdmissionPolicy='Declared future independent policy: positive finite sqrt outputs with argument [1/4,4096] and exp outputs with argument [-256,0], at most four ordered binary64 word steps from an independently isolated RN-even reference. Admit each complete TS/canonical record separately, then require exact scalar/copy words inside it. This is neither bit-exact libm parity nor validation evidence.',
        limitsPolicy='Authored forward-only toy with hand-set embeddings, gains, norms, FFN and readout. Two blocks are neither two generated tokens nor two optimizer steps. An observed EOS is an input embedding; generated-EOS stopping is not implemented. No loss, gradient, training, sampling, cache, latency, production intelligence or physical-trace claim. Runtime validation remains deferred under the FluxGeo hold.',
        provenance='Owner-chosen IV59 toy within the human full-book source authorization; these concrete model choices are not attributed to the human or the dossier. No external model or dataset.')


def _evaluation_projection(evidence, prefix, trace):
    e, head, s = evidence, evidence['head'], evidence['state']
    for t in range(2):
        for d in range(2):
            index = 2*t+d
            trace.add(prefix+f'_embedding_{t}_{d}', f'Observed position {t}, feature {d}: lookup then add position', 'feature=embedding+position',
                      'Look up this observed token ID in the authored E table and add the displayed absolute-position coordinate. An observed EOS has its explicit zero row; no token is generated or silently stopped.',
                      dict(t=t, d=d, tokenId=e['tokens'][t], row=TOKEN_IDS.index(e['tokens'][t]), embedding=e['embedding'][index], position=e['position'][index]), dict(feature=e['x0'][index]))
    first = _block_projection(e['block1'], prefix+'_block1', e['natives'][:8], trace)
    second = _block_projection(e['block2'], prefix+'_block2', e['natives'][8:16], trace)
    readout_values = []
    for t in range(2):
        for c in range(3):
            cell = head['cells'][3*t+c]
            readout_values.extend([*cell['products'], cell['total'], cell['value']])
            trace.add(prefix+f'_readout_{t}_{c}', f'Readout at position {t}, class {c}',
                      'product0=x0*u0; product1=x1*u1; sum=product0+product1; logit=sum+bias',
                      'Both final block features contribute through actual products for every class, including zero weights. Add that class bias last. U is hand-set, not trained.',
                      dict(t=t, c=c, x0=e['block2']['output'][2*t], x1=e['block2']['output'][2*t+1], u0=head['weights'][c], u1=head['weights'][3+c], bias=head['biases'][c]),
                      dict(product0=cell['products'][0], product1=cell['products'][1], sum=cell['total'], logit=cell['value']))
    maxima, shifted, terms, denominators, probabilities = [], [], [], [], []
    indices, ids, selected = [], [], []
    for t, row in enumerate(head['rows']):
        logits, maximum = row['logits'], row['maximum']
        maxima.append(maximum); shifted.extend(row['shifted']); terms.extend(row['terms'])
        denominators.append(row['reduction']['total']); probabilities.extend(row['probabilities'])
        indices.append(row['argmaxIndex']); ids.append(row['argmaxId']); selected.append(row['selectedProbability'])
        trace.add(prefix+f'_classMax_{t}', f'Stable class maximum at position {t}', 'max=logit0; scan class1,class2; replace only on strict greater',
                  'The maximum is selected from the actual saved logits. Class order is a,b,EOS with ascending IDs 97,98,512.',
                  dict(logit0=logits[0], logit1=logits[1], logit2=logits[2]), dict(max=maximum))
        for c in range(3):
            trace.add(prefix+f'_classExp_{t}_{c}', f'Stable class exponential at position {t}, class {c}', 'shifted=logit-max; term=exp(shifted)',
                      'Save the exact argument and output at this native exp call. The argument is nonpositive; there is no logarithm or hidden loss.',
                      dict(logit=logits[c], max=maximum), dict(shifted=row['shifted'][c], term=row['terms'][c]))
        for c in range(3):
            previous = 0.0 if c == 0 else row['reduction']['partials'][c-1]
            trace.add(prefix+f'_classSum_{t}_{c}', f'Ordered class denominator at position {t}, class {c}', 'sum=previous+term',
                      'Start from literal +0 and immediately add terms in class order 0,1,2. Keep this actual running sum; do not simplify equal terms.',
                      dict(previous=previous, term=row['terms'][c]), dict(sum=row['reduction']['partials'][c]))
        for c in range(3):
            trace.add(prefix+f'_classProbability_{t}_{c}', f'Class probability at position {t}, class {c}', 'probability=term/denominator',
                      'Divide the saved class term by the final saved ordered denominator. Display rounding is never an operand.',
                      dict(term=row['terms'][c], denominator=row['reduction']['total']), dict(probability=row['probabilities'][c]))
        trace.add(prefix+f'_argmax_{t}', f'Greedy recommendation from position {t}', 'index=first maximum logit; tokenId=IDS[index]; probability=probabilities[index]',
                  'Strict-greater scanning retains the smallest actual token ID on an exact logit tie. This row recommends the next token after this observed prefix; it does not append it.',
                  dict(logit0=logits[0], logit1=logits[1], logit2=logits[2], probability0=row['probabilities'][0], probability1=row['probabilities'][1], probability2=row['probabilities'][2]),
                  dict(index=row['argmaxIndex'], tokenId=row['argmaxId'], probability=row['selectedProbability']))
    tensors = [
        _tensor(prefix+'_Raw', [16], ['RawField'], list(s.values()), 'Captured raw16 in declared field order; token0/token1 cells are integer VALUE, all other cells binary64 WORD.'),
        _tensor(prefix+'_TokenIds', [1, 2], ['B', 'T'], e['tokens'], 'Both observed input token IDs; EOS is an ordinary explicit lookup row here.', 'int32'),
        _tensor(prefix+'_VocabularyIds', [3], ['Vocab'], TOKEN_IDS, 'Class order and strict-tie ID order: a=97,b=98,EOS=512.', 'int32'),
        _tensor(prefix+'_E', [3, 2], ['Vocab', 'D'], [1.0, 0.0, 0.0, 1.0, 0.0, 0.0], 'Authored embedding rows [1,0],[0,1],[0,0] for a,b,EOS.'),
        _tensor(prefix+'_Positions', [1, 2, 2], ['B', 'T', 'D'], e['position'], 'Literal P0=[+0,+0], P1=[+0,positionScale]; disclosed absolute position addition.'),
        _tensor(prefix+'_Embeddings', [1, 2, 2], ['B', 'T', 'D'], e['embedding'], 'Actual E lookup copies before position addition.'),
        _tensor(prefix+'_Features', [1, 2, 2], ['B', 'T', 'D'], e['x0'], 'Actual lookup plus position sums; first block input, retained on its residual skip.'),
        *first['tensors'], *second['tensors'],
        _tensor(prefix+'_U', [2, 3], ['D', 'Vocab'], head['weights'], 'Authored feature-last readout rows [1,0,0],[0,1,0].'),
        _tensor(prefix+'_Bias', [3], ['Vocab'], head['biases'], 'Actual biasA,biasB,biasEOS words, added after both feature products.'),
        _tensor(prefix+'_Readout', [1, 2, 3, 4], ['B', 'T', 'Vocab', 'ReadoutField'], readout_values, 'Actual product0,product1,sum,logit per position and class.'),
        _tensor(prefix+'_Logits', [1, 2, 3], ['B', 'T', 'Vocab'], head['logits'], 'Actual final readout logits before stable class softmax.'),
        _tensor(prefix+'_ClassMaxima', [1, 2], ['B', 'T'], maxima, 'Actual selected maximum logit per observed position.'),
        _tensor(prefix+'_ClassShifted', [1, 2, 3], ['B', 'T', 'Vocab'], shifted, 'Actual direct exp arguments, each saved once as logit minus row maximum.'),
        _tensor(prefix+'_ClassTerms', [1, 2, 3], ['B', 'T', 'Vocab'], terms, 'Actual native exp outputs; no log native exists in this family.'),
        _tensor(prefix+'_ClassDenominators', [1, 2], ['B', 'T'], denominators, 'Final ordered +0 then term0,term1,term2 running sums.'),
        _tensor(prefix+'_Probabilities', [1, 2, 3], ['B', 'T', 'Vocab'], probabilities, 'Actual term/final denominator probabilities at every observed position.'),
        _tensor(prefix+'_ArgmaxIndices', [1, 2], ['B', 'T'], indices, 'Smallest class index on exact actual-logit ties.', 'int32'),
        _tensor(prefix+'_ArgmaxIds', [1, 2], ['B', 'T'], ids, 'Actual selected token IDs in observed-position order.', 'int32'),
        _tensor(prefix+'_SelectedProbabilities', [1, 2], ['B', 'T'], selected, 'Unchanged copies of the actual selected class probabilities.'),
        *_native_tensors(prefix, e['natives']),
    ]
    return dict(state=s, features=e['x0'], block1=first, block2=second, logits=head['logits'], probabilities=probabilities,
                argmaxIndices=indices, argmaxIds=ids, selectedProbabilities=selected, nextTokenId=ids[1], nextTokenProbability=selected[1],
                natives=e['natives'], tensors=tensors, texts=_evaluation_texts(e['natives']))


def _setup(state, trace):
    outputs = dict(state)
    outputs.update(B=1, T=2, D=2, H=1, Dk=2, Dv=2, M=3, Vocab=3, blockCount=2, rawInputCount=16)
    trace.add('setup', 'Capture the complete two-block decoder toy', 'X0=E[observedIds]+P; Y1=block1(X0); Y2=block2(Y1); logits=Y2*U+bias; probabilities=stableClassSoftmax(logits)',
              'Sixteen actual finite inputs are captured before domains. Both observed positions traverse both pre-norm blocks, every width-three FFN coordinate and the same three-class readout. These owner-authored parameters are hand-set; no training or generation step is hidden.', state, outputs)


def _root_projection(evaluation, trace):
    e = evaluation
    summary = dict(nextTokenId=e['nextTokenId'], nextTokenProbability=e['nextTokenProbability'], blockCount=2,
                   observedPositions=2, featureWidth=2, hiddenWidth=3, vocabularySize=3,
                   sqrtCalls=sum(leaf['kind'] == 'sqrt' for leaf in e['natives']), expCalls=sum(leaf['kind'] == 'exp' for leaf in e['natives']),
                   nativeElementaryCalls=len(e['natives']), frames=len(trace.steps)+1, tensorCount=len(e['tensors']))
    trace.add('finish', 'Recommend from the last observed position', 'nextTokenId=argmaxIds[1]; nextTokenProbability=selectedProbabilities[1]',
              'Copy the selected ID and probability from position one, after both actual blocks. Position zero remains inspectable. Counts describe the declared source graph; they measure neither hardware work nor training, and no token is appended.',
              dict(lastPosition=1, index=e['argmaxIndices'][1], tokenId=e['argmaxIds'][1], probability=e['selectedProbabilities'][1]), summary)
    texts = dict(e['texts'])
    texts.update(
        graphStages=['Observed token IDs', 'Embedding lookup', 'Absolute position addition', 'Pre-norm causal block 1', 'Pre-norm causal block 2', 'Three-class readout', 'Stable class probabilities', 'Last-row greedy recommendation'],
        graphTensorIds=['decoder_TokenIds', 'decoder_Embeddings', 'decoder_Features', 'decoder_block1_Output', 'decoder_block2_Output', 'decoder_Logits', 'decoder_Probabilities', 'decoder_ArgmaxIds'],
        block1NativeIds=e['block1']['texts']['nativeIds'], block1NativeKinds=e['block1']['texts']['nativeKinds'],
        block2NativeIds=e['block2']['texts']['nativeIds'], block2NativeKinds=e['block2']['texts']['nativeKinds'],
        tracePolicy='Every actual primitive frame is retained with prefixed block IDs and unchanged kernel label, equation, explanation and operand-key order. The local factory captures finite inputs/outputs once, checks nonempty unique IDs before operands and the 512 cap after operands, then freezes detached frames. Every frame output appears as frameId_key in root outputs; no alias recomputes arithmetic.',
        summaryPolicy='nextTokenId is the last observed row selected token ID (VALUE); nextTokenProbability is its unchanged actual probability word. All other primary summaries are integer VALUE source counts. Root nativeIds/nativeKinds bind decoder_NativeArguments input/output rows and decoder_NativeKinds codes; block native tensors/texts bind the identical occurrences again.',
        validationPolicy='SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Source adoption and validation belong to the owner; this record is not runtime acceptance.')
    outputs = dict(summary)
    for key, value in trace.outputs.items():
        if key in outputs:
            raise RuntimeError('IV59 output aliases must be unique.')
        outputs[key] = value
    return dict(status='defined', outputs=outputs, steps=list(trace.steps), tensors=e['tensors'], texts=texts)


def _keys(value, names, path):
    require(type(value) is dict and list(value) == list(names), path+': ordered fields differ.')


def _root_natives(record, prefix):
    """Read supplied leaves only; all tables, metadata and copies bind later."""
    _keys(record, ('status', 'outputs', 'steps', 'tensors', 'texts'), 'record')
    require(type(record['tensors']) is list and type(record['texts']) is dict,
            'Complete root tensor/text records required.')
    texts = record['texts']
    require('nativeIds' in texts and 'nativeKinds' in texts, 'Missing native identity texts.', 'NATIVE_BINDING')
    names, kinds = texts['nativeIds'], texts['nativeKinds']
    require(type(names) is list and type(kinds) is list and len(names) == len(kinds),
            'Native text shapes differ.', 'NATIVE_BINDING')
    matches = [t for t in record['tensors'] if type(t) is dict and t.get('id') == prefix+'_NativeArguments']
    require(len(matches) == 1 and 'values' in matches[0], 'Exactly one native argument table required.', 'NATIVE_BINDING')
    values = matches[0]['values']
    require(type(values) is list and len(values) == 2*len(names), 'Native table shape differs.', 'NATIVE_BINDING')
    return [dict(id=name, kind=kinds[i], input=values[2*i], output=values[2*i+1]) for i, name in enumerate(names)]


def _evaluation_bindings(prefix):
    return (_native_names(prefix+'_block1', 2)+_native_names(prefix+'_block2', 2)
            + [(prefix+f'_readout_exp_{t}_{c}', 'exp') for t in range(2) for c in range(3)])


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


def _trace_calls(calls, trace):
    require(type(calls) is list, 'Trace calls must be a list.', 'INVALID_REQUEST')
    # These are harness invocation records, not an extra producer input guard.
    for call in calls:
        require(type(call) is dict and list(call) == list(FRAME_FIELDS),
                'Each trace call requires ordered id,label,equation,explanation,inputs,outputs.', 'INVALID_REQUEST')
    for call in calls:
        identifier = call['id']
        require(type(identifier) is str and identifier and identifier not in trace.ids,
                'Trace IDs must be nonempty and unique.', 'INVALID_INPUT')
        words = []
        for side in ('inputs', 'outputs'):
            captured = {}
            for key, value in _entries(call[side]):
                captured[key] = float(_trace_number(value, identifier+'.'+side+'.'+key))
            words.append(captured)
        trace.add(identifier, call['label'], call['equation'], call['explanation'], *words)


def _helper_expected(name, state, record):
    trace = PublicTrace() if name in ('decoderBlock', 'evaluateDecoder', 'decoderTrace') else None
    if name == 'DEFAULT_IV59':
        return raw_state(DEFAULT_STATE), None
    if name == 'decoderTrace':
        try:
            _trace_calls(state['calls'], trace)
        except Fault as error:
            if error.code not in ('INVALID_INPUT', 'NONFINITE', 'UNSUPPORTED_SIZE'):
                raise
            return _captured(error, trace), error.code
        return trace.snapshot(), None
    # Only the actual operand guards become captured NumericalFault evidence.
    # Verification/native/reference faults never masquerade as helper throws.
    try:
        if name == 'decoderState':
            captured = raw_state(state['value'])
        elif name == 'decoderBlock':
            features, gains = block_arguments(state['features'], state['gains'], state['prefix'])
        else:
            captured = raw_state(state['value']); _prefix(state['prefix'])
    except Fault as error:
        if error.code not in ('INVALID_INPUT', 'NONFINITE'):
            raise
        return _captured(error, trace), error.code
    if name == 'decoderState':
        return captured, None
    _keys(record, ('result', 'trace'), 'helper envelope')
    result = record['result']
    require(type(result) is dict and 'natives' in result, 'Complete helper native ledger required.', 'NATIVE_BINDING')
    prefix = state['prefix']
    if name == 'decoderBlock':
        graph = BoundGraph(result['natives'], _native_names(prefix, len(features)//2))
        evidence = block(graph, prefix, features, gains); graph.finish()
        expected = _block_projection(evidence, prefix, graph.natives, trace)
    else:
        evidence = _evaluate(captured, BoundGraph(result['natives'], _evaluation_bindings(prefix)))
        expected = _evaluation_projection(evidence, prefix, trace)
    return dict(result=expected, trace=trace.snapshot()), None


def _expected_public(state, record):
    name = _helper_selector(state)
    if name is not None:
        expected, fault = _helper_expected(name, state, record)
        return expected, name, fault
    try:
        captured = raw_state(state)
    except Fault as error:
        if error.code not in ('INVALID_INPUT', 'NONFINITE'):
            raise
        return dict(status='unavailable', code=error.code, reason=str(error)), None, error.code
    evidence = _evaluate(captured, BoundGraph(_root_natives(record, 'decoder'), _evaluation_bindings('decoder')))
    trace = PublicTrace(); _setup(captured, trace)
    evaluation = _evaluation_projection(evidence, 'decoder', trace)
    return _root_projection(evaluation, trace), None, None


def _trace_exact(actual, expected, path='record'):
    """Bind trace WORD roles after decoding finite integer spellings as JS numbers."""
    if type(expected) is dict:
        require(type(actual) is dict and list(actual) == list(expected), path+': ordered fields differ.')
        for key in expected:
            _trace_exact(actual[key], expected[key], path+'.'+key)
    elif type(expected) is list:
        require(type(actual) is list and len(actual) == len(expected), path+': array shape differs.')
        for index, value in enumerate(expected):
            _trace_exact(actual[index], value, path+f'[{index}]')
    elif type(expected) is float:
        require(type(actual) in (int, float) and -sys.float_info.max <= actual <= sys.float_info.max,
                path+': finite numeric float role required.')
        bit_exact(float(actual), expected, path)
    else:
        bit_exact(actual, expected, path)


def verify(state, record):
    """Admit every native, then bind the ENTIRE ordered public record before report."""
    expected, helper, fault = _expected_public(state, record)
    if helper == 'decoderTrace':
        _trace_exact(record, expected)
    else:
        bit_exact(record, expected)
    if helper is not None:
        if fault is not None:
            return dict(status='verified-expected-helper-fault', chapter='IV-59', scope='complete-captured-helper-fault', code=fault)
        return dict(status='verified-helper', chapter='IV-59', scope='complete-ordered-public-helper', helper=helper)
    if fault is not None:
        return dict(status='verified-expected-fault', chapter='IV-59', scope='complete-unavailable-record', code=fault)
    return dict(status='verified', chapter='IV-59', scope='complete-ordered-public-record',
                frames=len(record['steps']), tensors=len(record['tensors']), outputs=len(record['outputs']), texts=len(record['texts']))


def check_maximum_contracts():
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    attention_graph, head_graph = _ReferenceGraph(), _ReferenceGraph()
    attention_row = softmax(attention_graph, 'attention', [-0.0, 0.0], [True, True])
    head_row = softmax(head_graph, 'head', [-0.0, 0.0], [True, True], first_maximum=True)
    assert word(attention_row['maximum']) == word(0.0)
    assert word(head_row['maximum']) == word(-0.0)
    assert word(attention_row['shifted'][0]) == word(-0.0)
    assert word(head_row['shifted'][0]) == word(0.0)
    # VALUE -0 remains legitimate; arithmetic/copy WORD -0 must bind.
    bit_exact(-0.0, 0)
    assert verify(dict(helper='DEFAULT_IV59'), raw_state(DEFAULT_STATE)) == dict(status='verified-helper', chapter='IV-59', scope='complete-ordered-public-helper', helper='DEFAULT_IV59')
    trace_query = dict(helper='decoderTrace', calls=[dict(id='keep', label='label', equation='equation', explanation='explanation', inputs={'2': -0.0, '1': 1.0}, outputs={'z': -0.0})])
    expected_trace = dict(outputs={'keep_z': -0.0}, steps=[dict(id='keep', label='label', equation='equation', explanation='explanation', inputs={'1': 1.0, '2': -0.0}, outputs={'z': -0.0})])
    assert verify(trace_query, expected_trace)['status'] == 'verified-helper'
    numeric_query = dict(helper='decoderTrace', calls=[dict(id='large', label='', equation='', explanation='',
                         inputs={'x': 2**53+1, 'y': 10**300}, outputs={'z': -0.0})])
    numeric_record = dict(outputs={'large_z': -0.0}, steps=[dict(id='large', label='', equation='', explanation='',
                          inputs={'x': 9007199254740992.0, 'y': 1e300}, outputs={'z': -0.0})])
    assert verify(numeric_query, numeric_record)['status'] == 'verified-helper'
    spelling = 1000000000000000100
    spelling_query = dict(helper='decoderTrace', calls=[dict(id='spelling', label='', equation='', explanation='', inputs={}, outputs={'x': spelling})])
    spelling_record = dict(outputs={'spelling_x': spelling}, steps=[dict(id='spelling', label='', equation='', explanation='', inputs={}, outputs={'x': spelling})])
    assert verify(spelling_query, spelling_record)['status'] == 'verified-helper'
    for huge in (10**400, -(10**400)):
        for side in ('inputs', 'outputs'):
            bad_call = dict(id='bad', label='', equation='', explanation='', inputs={}, outputs={})
            bad_call[side] = {'x': huge}
            bad_query = dict(helper='decoderTrace', calls=numeric_query['calls']+[bad_call])
            bad_record = dict(error=dict(code='NONFINITE', reason='bad.'+side+'.x must be an actual finite number.'), trace=numeric_record)
            assert verify(bad_query, bad_record)['status'] == 'verified-expected-helper-fault'
    _expect_fault('INVALID_WITNESS', lambda: _trace_exact(True, 1.0))
    _expect_fault('INVALID_WITNESS', lambda: _trace_exact(10**400, 1.0))
    _expect_fault('INVALID_WITNESS', lambda: _trace_exact(0.0, -0.0))
    duplicate = dict(helper='decoderTrace', calls=trace_query['calls']+[dict(id='keep', label='', equation='', explanation='', inputs={'bad': float('inf')}, outputs={})])
    captured_duplicate = dict(error=dict(code='INVALID_INPUT', reason='Trace IDs must be nonempty and unique.'), trace=expected_trace)
    assert verify(duplicate, captured_duplicate)['status'] == 'verified-expected-helper-fault'
    proto_trace = PublicTrace(); proto_trace.add('__proto', '', '', '', {}, {'_': 1.0})
    assert proto_trace.outputs == {} and proto_trace.steps[0]['outputs'] == {'_': 1.0}
    _expect_fault('INVALID_WITNESS', lambda: bit_exact(-0.0, 0.0))
    assert _helper_selector(dict(DEFAULT_STATE, helper='decoderBlock')) is None
    assert _helper_selector(dict(helper='decoderBlock', features=[1, 0], gains={}, prefix='p', extra=0)) is None
    root_state = dict(DEFAULT_STATE, helper='decoderState')
    error = dict(status='unavailable', code='INVALID_INPUT', reason='state must have exactly '+', '.join(FIELDS)+' as own fields.')
    assert verify(root_state, error)['status'] == 'verified-expected-fault'
    query = dict(helper='decoderBlock', features=[17, 0], gains=dict(q=False), prefix='')
    captured = dict(error=dict(code='INVALID_INPUT', reason='features[0] must be between -16 and 16.'), trace=dict(outputs={}, steps=[]))
    assert verify(query, captured)['status'] == 'verified-expected-helper-fault'
    trace = PublicTrace()
    for index in range(512):
        trace.add('s'+str(index), '', '', '', {}, {})
    _expect_fault('INVALID_INPUT', lambda: trace.add('s0', '', '', '', dict(x=float('inf')), {}))
    _expect_fault('NONFINITE', lambda: trace.add('full', '', '', '', dict(x=float('inf')), {}))
    _expect_fault('NONFINITE', lambda: trace.add('full', '', '', '', dict(x=10**400), {}))
    _expect_fault('NONFINITE', lambda: trace.add('full', '', '', '', {}, dict(x=-(10**400))))
    _expect_fault('UNSUPPORTED_SIZE', lambda: trace.add('full', '', '', '', {}, {}))
    assert len(trace.steps) == 512


def _at(value, path):
    for key in path:
        value = value[key]
    return value


def _replace(value, path, replacement):
    parent = _at(value, path[:-1])
    parent[path[-1]] = replacement


def check_whole_binding(state, record):
    """Explicit OWNER entry; requires a supplied actual root/helper, never generates one."""
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    verify(state, record)  # Complete actual baseline BEFORE every later assertion.
    expected, helper, fault = _expected_public(state, record)
    compare = _trace_exact if helper == 'decoderTrace' else bit_exact
    if helper is None and fault is None:
        assert len(record['steps']) == 198
        assert len(record['tensors']) == 115
        assert sum(len(t['values']) for t in record['tensors']) == 640
        assert len(record['outputs']) == 642 and len(record['texts']) == 25
    from copy import deepcopy
    for key in record:
        check_public_mutation(state, record, lambda changed, key=key: changed.pop(key))
    check_public_mutation(state, record, lambda changed: changed.update(__extra_field__=0))
    if len(record) > 1:
        _expect_fault('INVALID_WITNESS', lambda: compare(dict(reversed(list(record.items()))), expected))
    probes = [((), expected)]
    value_zero, word_zero = None, None
    while probes:
        path, value = probes.pop()
        if type(value) is dict:
            if path and value:
                changed = deepcopy(record)
                _replace(changed, path, dict(reversed(list(value.items()))))
                if len(value) > 1:
                    _expect_fault('INVALID_WITNESS', lambda: compare(changed, expected))
            probes.extend((path+(key,), child) for key, child in value.items())
        elif type(value) is list:
            if value:
                changed = deepcopy(record); _replace(changed, path, _at(changed, path)[:-1])
                _expect_fault('INVALID_WITNESS', lambda: compare(changed, expected))
            probes.extend((path+(i,), child) for i, child in enumerate(value))
        else:
            if type(value) is int and value == 0 and value_zero is None:
                value_zero = path
            if type(value) is float and value == 0 and word_zero is None:
                word_zero = path
            if type(value) is float:
                replacement = 0.0 if value != 0 else 1.0
            elif type(value) is int:
                replacement = value+1
            elif type(value) is bool:
                replacement = not value
            elif type(value) is str:
                replacement = value+' changed'
            else:
                continue
            changed = deepcopy(record); _replace(changed, path, replacement)
            _expect_fault('INVALID_WITNESS', lambda: compare(changed, expected))
    if value_zero is not None:
        changed = deepcopy(record); _replace(changed, value_zero, -0.0)
        verify(state, changed)
    if word_zero is not None:
        flipped = 0.0 if negative(_at(expected, word_zero)) else -0.0
        check_public_mutation(state, record, lambda changed: _replace(changed, word_zero, flipped))
    # Whole verifier mutations, including root/native/copy and recursive helpers.
    if helper is None and fault is None:
        paths = [('steps', 1, 'outputs', 'feature'), ('tensors', 0, 'values', 2),
                 ('texts', 'nativeIds', 0), ('outputs', 'nextTokenProbability'),
                 ('tensors', 113, 'values', 1), ('steps', 5, 'outputs', 'denominator')]
    elif helper in ('decoderBlock', 'evaluateDecoder') and fault is None:
        paths = [('result', 'natives', 0, 'id'), ('result', 'natives', 0, 'output'),
                 ('result', 'tensors', 0, 'provenance'), ('trace', 'steps', 0, 'label')]
        if helper == 'evaluateDecoder':
            paths.extend([('result', 'block1', 'natives', 0, 'input'), ('result', 'block2', 'output', 'values', 0)])
    else:
        paths = []
    for path in paths:
        old = _at(record, path)
        replacement = old+' changed' if type(old) is str else (0.0 if old != 0 else 1.0)
        check_public_mutation(state, record, lambda changed, path=path, replacement=replacement: _replace(changed, path, replacement))


def _entries(value):
    """Object.entries order on the JSON-representable trusted operand domain."""
    if value is None:
        raise TypeError('Cannot convert undefined or null to object')
    if type(value) is dict:
        require(all(type(key) is str for key in value), 'JSON object keys must be strings.')
        indices, rest = [], []
        for key in value:
            canonical_index = (bool(key) and len(key) <= 10 and all(c in '0123456789' for c in key)
                               and (key == '0' or key[0] != '0') and int(key) < 4294967295)
            (indices if canonical_index else rest).append(key)
        return [(key, value[key]) for key in sorted(indices, key=int)+rest]
    if type(value) in (list, str):
        return [(str(index), item) for index, item in enumerate(value)]
    if type(value) in (int, float, bool):
        return []
    raise TypeError('Trusted trace operands must be JSON-representable.')


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV59 self-checks require assertions; remove -O.')
    name = 'book_iv_oracle_p13_generalization_authority'
    original = sys.modules.get(name)
    marker = RuntimeError('IV59 generic-loader identity marker')
    saved_spec = importlib.util.spec_from_file_location
    class FailingLoader:
        def create_module(self, spec):
            return None
        def exec_module(self, module):
            raise marker
    try:
        sys.modules[name] = None
        try:
            _generic_module()
        except ImportError:
            pass
        else:
            raise AssertionError('Cached generic collision was admitted.')
        sys.modules.pop(name, None)
        importlib.util.spec_from_file_location = lambda key, path: importlib.util.spec_from_loader(key, FailingLoader())
        try:
            _generic_module()
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError('Unknown loader error was swallowed.')
        assert name not in sys.modules
    finally:
        importlib.util.spec_from_file_location = saved_spec
        if original is None:
            sys.modules.pop(name, None)
        else:
            sys.modules[name] = original
    assert _generic_module() is _GENERIC


def _plain(value, ancestors=()):
    if value is None or type(value) in (str, bool):
        return value
    if type(value) in (int, float):
        if not -sys.float_info.max <= value <= sys.float_info.max:
            raise TypeError('Trace values must be finite, plain JSON data.')
        return scalar(value)
    if type(value) not in (dict, list):
        raise TypeError('Copy typed arrays to plain arrays before tracing.')
    if any(value is ancestor for ancestor in ancestors):
        raise TypeError('Cyclic trace state is unsupported.')
    next_ancestors = ancestors+(value,)
    if type(value) is list:
        return [_plain(child, next_ancestors) for child in value]
    return {key: _plain(child, next_ancestors) for key, child in _entries(value)}
