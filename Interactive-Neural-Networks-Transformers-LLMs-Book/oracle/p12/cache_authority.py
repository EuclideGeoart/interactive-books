"""Part XII independent ordered public authority; SOURCE ONLY, UNRUN.

FIRST derivation precedes new A/B reads; see D_MATH_REVIEW.md. Only earlier
independent p10/p11 authorities supply math/RN/full-forward witnesses. Internal
semantic graph is distinct from the adopted public serialization. Only the
complete public binder issues a verified ordered-record report.
"""
from decimal import Decimal as D, ROUND_FLOOR, ROUND_CEILING
from fractions import Fraction as Q
from pathlib import Path
import importlib.util
import json
import math
import sys

_spec = importlib.util.spec_from_file_location(
    '_p12_old_independent_rn', Path(__file__).resolve().parents[1] / 'p11/sampling_authority.py')
_rn = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_rn)
_old, _tiny = _rn._old, _rn._old._tiny
Fault, Scalar, precision = _tiny.Fault, _tiny.Scalar, _tiny.precision
PUBLIC, NUMERIC = _tiny.PUBLIC, _tiny.NUMERIC
require, exact, fraction = _rn.require, _rn.exact, _rn.fraction
add, sub, mul, div = _rn.add, _rn.sub, _rn.mul, _rn.div
REVISION = 'tiny-kv-v1'
CACHE_FIELDS = ('revision', 'parameters', 'ids', 'positions', 'keys', 'values')
STEP_FIELDS = ('id', 'label', 'equation', 'explanation', 'inputs', 'outputs')
SEMANTIC_ONLY = 'Manuscript/semantic evidence only; use verify_record for complete public binding.'


def defaults(chapter):
    require(chapter in (48, 49), 'Only IV48/49 belong to this stage.', 'INVALID_INPUT')
    return _rn.strict_json((Path(__file__).resolve().parents[2] /
                           f'fixtures/p12/iv{chapter}.json').read_text())['defaultState']


def fields(value, names):
    _old.fields(value, names)


def validate(chapter, state):
    require(type(chapter) is int and chapter in (48,49), 'Only IV48/49 belong to this authority.', 'INVALID_INPUT')
    names = ('text',) + NUMERIC + (('nextID',) if chapter == 49 else ())
    if type(state) is not dict:
        raise Fault('INVALID_INPUT', 'Provide a plain object with exactly the named '+('input fields.' if chapter == 49 else 'data fields.'))
    if set(state) != set(names):
        raise Fault('INVALID_INPUT', 'Provide every field, including inactive parameters, and no extra or symbol fields.' if chapter == 49 else
                    'Provide every own field and no extra or symbol fields, including inactive parameters.')
    if type(state['text']) is not str:
        raise Fault('INVALID_INPUT', 'text must be an actual string, without coercion.')
    parameters = {}
    for key in NUMERIC:
        try:
            value = _tiny.number(state[key], key)
        except Fault as error:
            raise Fault(error.code, key+' must be finite.') from error
        if key == 'merges':
            if value not in (0,1,2):
                raise Fault('INVALID_INPUT', 'merges must be an integer from 0 to 2.')
        else:
            bound = 4 if key[0] == 'b' else 2
            if not -bound <= value <= bound:
                raise Fault('INVALID_INPUT', f'{key} must be between {-bound} and {bound}.')
        parameters[key] = value
    raw = dict(text=state['text'], **parameters)
    if chapter == 49:
        try:
            value = _tiny.number(state['nextID'], 'nextID')
        except Fault as error:
            raise Fault(error.code, 'nextID must be finite.') from error
        if not value.is_integer() or value not in PUBLIC[:3+int(parameters['merges'])]:
            raise Fault('INVALID_INPUT', 'nextID must be an active public ID: a97, b98, EOS512, ab256 with merges>=1, or abab257 with merges=2.')
        raw['nextID'] = int(value)
    # Both old independent helpers learn on abab and tokenize exactly once,
    # EOS off. Their distinct actual token caps are not interchangeable.
    text = raw['text']
    units = list(text.encode('utf-16-le', errors='surrogatepass'))
    if len(units)//2 > 6:
        raise Fault('UNSUPPORTED_SIZE', 'text exceeds the outer 6 UTF-16-unit guard for a 6-byte prompt.')
    # JSON can spell a valid surrogate pair separately. Scan UTF-16 units as
    # the JS boundary does, then let the independent native codec decode it.
    words = [units[i]+256*units[i+1] for i in range(0,len(units),2)]
    offset = 0
    while offset < len(words):
        word = words[offset]
        if 0xD800 <= word <= 0xDBFF:
            if offset+1 >= len(words) or not 0xDC00 <= words[offset+1] <= 0xDFFF:
                raise Fault('INVALID_INPUT', f'Unpaired high surrogate at UTF-16 offset {offset}.')
            offset += 2
        elif 0xDC00 <= word <= 0xDFFF:
            raise Fault('INVALID_INPUT', f'Unpaired low surrogate at UTF-16 offset {offset}.')
        else:
            offset += 1
    normalized_storage = bytes(units).decode('utf-16-le', errors='strict')
    storage = list(normalized_storage.encode('utf-8', errors='strict'))
    if len(storage) > 6:
        raise Fault('UNSUPPORTED_SIZE', 'The actual UTF-8 prompt exceeds 6 bytes.')
    if any(byte not in (97,98) for byte in storage):
        raise Fault('UNAVAILABLE', 'This toy prompt accepts raw a/b letters only; no normalization, unknown token or truncation is applied.' if chapter == 49 else
                    'This toy prompt accepts raw a/b letters only, without normalization, unknown tokens or truncation.')
    if not storage:
        raise Fault('UNAVAILABLE', 'An empty prompt has no observed first token to prefill.' if chapter == 49 else 'An empty prompt has no observed first token.')
    tokenization = _tiny.tokenize(storage,int(parameters['merges']))
    ids = tokenization['ids'][:-1]
    if len(ids) > (2 if chapter == 49 else 3):
        raise Fault('UNSUPPORTED_SIZE', 'The actual BPE prompt exceeds 2 tokens; change the text or merges explicitly.' if chapter == 49 else
                    'The actual BPE prompt exceeds 3 tokens; change text or merges explicitly.')
    tokens = dict(ids=ids,bytes=storage,rules=tokenization['rules'],corpusIDs=tokenization['corpusIDs'])
    return raw, tokens


def array(value, label):
    # JSON has no prototypes, symbols, descriptors or holes. D3 must exercise
    # those JS-only guards; this ordinary-list model never certifies them.
    if type(value) is not list:
        raise Fault('INVALID_INPUT', label+' must be an ordinary dense array.')
    if len(value) > 6:
        raise Fault('UNSUPPORTED_SIZE', label+' exceeds six stored entries.')
    return list(value)


def token_length(length, empty=True):
    if not empty and length == 0:
        raise Fault('UNAVAILABLE', 'Numeric prefill requires an observed token.')
    if length > 3:
        raise Fault('UNSUPPORTED_SIZE', 'Cache prefixes support at most three observed tokens.')


def active_ids(values, parameters, label):
    active = PUBLIC[:3+int(parameters['merges'])]
    if any(type(v) not in (int, float) or v not in active for v in values):
        raise Fault('INVALID_INPUT', label+' must contain active public integer IDs.')
    return [int(value) for value in values]


def prefix_input(prefix):
    if type(prefix) is not str or not prefix:
        raise Fault('INVALID_INPUT', 'prefix must be an actual nonempty string.')


def empty_cache(parameters):
    return dict(revision=REVISION, parameters=_tiny.validate_numeric(parameters),
                ids=[], positions=[], keys=[], values=[])


def cache_input(cache):
    """Structural precondition only: NEVER certifies finite payload coherence."""
    fields(cache, CACHE_FIELDS)
    if type(cache['revision']) is not str or cache['revision'] != REVISION:
        raise Fault('INVALID_INPUT', 'cache.revision must be tiny-kv-v1.')
    previous = _tiny.validate_numeric(cache['parameters'])
    # Every container/length is checked before any entry value is inspected.
    arrays = [array(cache[key], 'cache.'+key) for key in CACHE_FIELDS[2:]]
    ids, positions, keys, values = arrays
    N = len(ids)
    token_length(N)
    if len(positions) != N or len(keys) != 2*N or len(values) != 2*N:
        raise Fault('SHAPE_MISMATCH', 'Cache lengths must be N,N,2N,2N.')
    identifiers = active_ids(ids, previous, 'cache.ids')
    if any(type(p) not in (int, float) or p != j for j, p in enumerate(positions)):
        raise Fault('INVALID_INPUT', 'CACHE_POSITION_MISMATCH: positions must be exact integers 0..N-1.')
    keys = [_tiny.number(value, f'cache.keys[{i}]') for i, value in enumerate(keys)]
    values = [_tiny.number(value, f'cache.values[{i}]') for i, value in enumerate(values)]
    return dict(revision=REVISION, parameters=previous, ids=identifiers,
                positions=list(range(N)), keys=keys, values=values)


def append_guard(parameters, expected_prefix, cache, new_id, prefix='cache'):
    """Signed failure precedence; successful return is NOT a provenance proof."""
    prefix_input(prefix)
    numeric = _tiny.validate_numeric(parameters)
    before = cache_input(cache)
    expected = array(expected_prefix, 'expectedPrefixIDs')
    token_length(len(expected))
    expected = active_ids(expected, numeric, 'expectedPrefixIDs')
    identifier = _tiny.number(new_id, 'newID')
    if not identifier.is_integer() or identifier not in PUBLIC[:3+int(numeric['merges'])]:
        raise Fault('INVALID_INPUT', 'newID must be an active public model ID.')
    if any(numeric[key] != before['parameters'][key] for key in NUMERIC):
        raise Fault('UNAVAILABLE', 'CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree.')
    if expected != before['ids']:
        raise Fault('UNAVAILABLE', 'CACHE_PREFIX_MISMATCH: requested ordered prefix must equal cache.ids.')
    if len(expected) >= 3:
        raise Fault('UNSUPPORTED_SIZE', 'Appending would exceed three observed cache entries.')
    return numeric, before, int(identifier)


@precision
def elementary_bounds(operand, name):
    """Decimal120 elementary truth interval, before any binary64 allowance."""
    value = D.from_float(float(operand))
    if name in ('sin', 'cos'):
        require(value == value.to_integral_value() and abs(value) <= 2,
                'The fixed RoPE witness accepts integer absolute angles 0..2.')
        angle, start = int(value), int(name == 'sin')
        term = Q(angle) if start else Q(1)
        total, power = term, start
        for _ in range(95):
            term *= Q(-angle*angle, (power+1)*(power+2))
            total += term
            power += 2
        remainder = abs(term*Q(-angle*angle, (power+1)*(power+2)))
        lo, hi = total-remainder, total+remainder
        return (_tiny.directed(lambda: D(lo.numerator)/D(lo.denominator), ROUND_FLOOR),
                _tiny.directed(lambda: D(hi.numerator)/D(hi.denominator), ROUND_CEILING))
    require(name in ('sqrt', 'exp', 'ln'), 'Unexpected elementary function.')
    require(name != 'sqrt' or value >= 0, 'Negative sqrt witness argument.')
    require(name != 'ln' or value > 0, 'Nonpositive log witness argument.')
    rounded = getattr(value, name)()
    return rounded.next_minus(), rounded.next_plus()


def ulp(value):
    q = abs(fraction(value))
    if q == 0:
        return _rn.power2(-1074)
    exponent = q.numerator.bit_length()-q.denominator.bit_length()
    if q < _rn.power2(exponent):
        exponent -= 1
    return _rn.power2(max(-1074, exponent-52))


@precision
def library(actual, operand, name, memo, path):
    """Conditional all-library4ulp at the ACTUAL operand, no fitted epsilon."""
    point, argument = fraction(actual), fraction(operand)
    lo, hi = elementary_bounds(operand, name)
    if (lo <= 0 <= hi and (lo.is_zero() or lo.adjusted() < -1075)
            and (hi.is_zero() or hi.adjusted() < -1075)):
        # The expanded intervals contain the same finite binary64 grid points.
        loq = hiq = Q(0)
    else:
        loq, hiq = Q(lo), Q(hi)
    allowance = 4*max(ulp(_rn.rn(loq)), ulp(_rn.rn(hiq)))
    require(loq-allowance <= point <= hiq+allowance, path+': outside conditional four-ulp library premise.')
    key = (name, argument)
    if key in memo:
        exact(actual, memo[key], path+': deterministic elementary copy')
    memo[key] = float(actual)
    return float(actual)


class Graph:
    """Fixed cache graph, with an independent internal node/leaf inventory.

    Real mode propagates old independent Decimal/interval scalars. Witness mode
    rounds each basic operation from exact Fraction operands; only library
    results come from supplied evidence and are checked conditionally above.
    """
    def __init__(self, leaves=None, memo=None):
        self.real = leaves is None
        self.leaves = {} if leaves is None else leaves
        require(type(self.leaves) is dict, 'Library leaves must be an ordinary data record.')
        self.memo = {} if memo is None else memo
        self.nodes, self.used = [], []

    def scalar(self, value):
        return Scalar.of(value) if self.real else _tiny.number(value, 'graph operand')

    def save(self, identifier, kind, operands, value):
        self.nodes.append(dict(id=identifier, kind=kind, operands=operands, value=value))
        return value

    def op(self, identifier, kind, left, right):
        a, b = self.scalar(left), self.scalar(right)
        operations = {'+': lambda: a+b, '-': lambda: a-b, '*': lambda: a*b, '/': lambda: a/b}
        value = operations[kind]() if self.real else {'+': add, '-': sub, '*': mul, '/': div}[kind](a, b)
        return self.save(identifier, kind, [a, b], value)

    def lib(self, identifier, name, operand):
        operand = self.scalar(operand)
        if self.real:
            if name in ('sin', 'cos'):
                value = _tiny.trigonometry(int(operand.value))[name]
            else:
                value = operand.library(name)
        else:
            require(identifier in self.leaves, 'Missing elementary leaf '+identifier)
            self.used.append(identifier)
            value = library(self.leaves[identifier], operand, name, self.memo, identifier)
        return self.save(identifier, name, [operand], value)

    def maximum(self, identifier, values):
        operands = [self.scalar(value) for value in values]
        value = _tiny.maximum(operands) if self.real else max(operands)
        return self.save(identifier, 'max', operands, value)

    def relu(self, identifier, value):
        operand = self.scalar(value)
        result = operand.relu() if self.real else max(0.0, operand)
        return self.save(identifier, 'relu', [operand], result)

    def finish(self):
        if not self.real:
            require(list(self.leaves) == self.used, 'Elementary leaf inventory/order differs.')
        require(len({node['id'] for node in self.nodes}) == len(self.nodes), 'Duplicate internal graph node.')


def norm_graph(g, prefix, row):
    total = g.op(prefix+'.sum', '+', *row)
    mean = g.op(prefix+'.mean', '/', total, 2)
    centers = [g.op(prefix+f'.center{d}', '-', row[d], mean) for d in range(2)]
    squares = [g.op(prefix+f'.square{d}', '*', centers[d], centers[d]) for d in range(2)]
    square_sum = g.op(prefix+'.squareSum', '+', *squares)
    variance = g.op(prefix+'.variance', '/', square_sum, 2)
    vp = g.op(prefix+'.variancePlusEpsilon', '+', variance, 1)
    denominator = g.lib(prefix+'.denominator', 'sqrt', vp)
    result = []
    for d in range(2):
        normalized = g.op(prefix+f'.normalized{d}', '/', centers[d], denominator)
        scaled = g.op(prefix+f'.scaled{d}', '*', normalized, 1)
        result.append(g.op(prefix+f'.value{d}', '+', scaled, 0))
    return result


def projection_graph(g, row, name):
    result = []
    for d in range(2):
        p0 = g.op(name+f'.product0.{d}', '*', row[0], int(d == 0))
        p1 = g.op(name+f'.product1.{d}', '*', row[1], int(d == 1))
        result.append(g.op(name+f'.value{d}', '+', p0, p1))
    return result


def rotation_graph(g, row, position, name):
    angle = g.op(name+'.angle', '*', position, 1)
    cosine, sine = g.lib(name+'.cos', 'cos', angle), g.lib(name+'.sin', 'sin', angle)
    products = [g.op(name+f'.product{i}', '*', x, y) for i, (x, y) in enumerate(
        [(row[0], cosine), (row[1], sine), (row[0], sine), (row[1], cosine)])]
    return [g.op(name+'.value0', '-', products[0], products[1]),
            g.op(name+'.value1', '+', products[2], products[3])]


def distribution_graph(g, logits, prefix, with_choice):
    maximum = g.maximum(prefix+'.max', logits)
    shifted, terms, running, denominator = [], [], [], g.scalar(0)
    for c, value in enumerate(logits):
        shifted.append(g.op(prefix+f'.shifted{c}', '-', value, maximum))
        terms.append(g.lib(prefix+f'.term{c}', 'exp', shifted[-1]))
        denominator = g.op(prefix+f'.running{c}', '+', denominator, terms[-1])
        running.append(denominator)
    if not g.real:
        require(denominator > 0 and all(term >= 0 for term in terms), 'Invalid witnessed softmax denominator/terms.')
    probabilities = [g.op(prefix+f'.p{c}', '/', term, denominator) for c, term in enumerate(terms)]
    result = dict(max=maximum, shifted=shifted, terms=terms, running=running,
                  denominator=denominator, probabilities=probabilities)
    if with_choice:
        log_s = g.lib(prefix+'.logS', 'ln', denominator)
        result.update(logS=log_s, lse=g.op(prefix+'.lse', '+', maximum, log_s))
        if not g.real:
            row = max(range(len(logits)), key=lambda c: (fraction(logits[c]), -c))
            result.update(nextRow=row, nextID=PUBLIC[row], nextProbability=probabilities[row])
    return result


def new_row_graph(parameters, before, new_id, g):
    """Independent genuine one-query graph; before must already be witnessed."""
    N, V = len(before['ids']), 3+int(parameters['merges'])
    row = PUBLIC.index(new_id)
    x = [g.scalar(parameters[f'e{row}{d}']) for d in range(2)]
    normalized = norm_graph(g, 'ln1', x)
    q, k, v = [projection_graph(g, normalized, name) for name in ('Q', 'K', 'V')]
    query = rotation_graph(g, q, N, 'rope.Q')
    new_key = rotation_graph(g, k, N, 'rope.K')
    after = dict(revision=REVISION, parameters=dict(parameters), ids=before['ids']+[new_id],
                 positions=before['positions']+[N], keys=before['keys']+new_key, values=before['values']+v)
    divisor = g.lib('score.divisor', 'sqrt', 2)
    raw, scores = [], []
    for j in range(N+1):
        products = [g.op(f'score.{j}.product{d}', '*', query[d], after['keys'][2*j+d]) for d in range(2)]
        raw.append(g.op(f'score.{j}.raw', '+', *products))
        scores.append(g.op(f'score.{j}.value', '/', raw[-1], divisor))
    logits = [g.op(f'attention.logit{j}', '+', score, 0) for j, score in enumerate(scores)]
    allowed = [j <= N for j in after['positions']]
    require(all(allowed), 'Independently constructed absolute mask is inconsistent.')
    attention_distribution = distribution_graph(g, logits, 'attention', False)
    mixed = []
    for d in range(2):
        total = g.scalar(0)
        for j, p in enumerate(attention_distribution['probabilities']):
            product = g.op(f'mix.{d}.product{j}', '*', p, after['values'][2*j+d])
            total = g.op(f'mix.{d}.running{j}', '+', total, product)
        mixed.append(total)
    attention = []
    for d in range(2):
        total = g.scalar(0)
        for c in range(2):
            product = g.op(f'WO.{d}.product{c}', '*', mixed[c], int(c == d))
            total = g.op(f'WO.{d}.running{c}', '+', total, product)
        attention.append(total)
    r1 = [g.op(f'R1.{d}', '+', x[d], attention[d]) for d in range(2)]
    ln2 = norm_graph(g, 'ln2', r1)
    hidden = []
    for h in range(3):
        p0 = g.op(f'ffn.hidden{h}.product0', '*', ln2[0], int(h == 0))
        p1 = g.op(f'ffn.hidden{h}.product1', '*', ln2[1], int(h == 1))
        total = g.op(f'ffn.hidden{h}.sum', '+', p0, p1)
        z = g.op(f'ffn.hidden{h}.z', '+', total, 0)
        hidden.append(g.relu(f'ffn.hidden{h}.relu', z))
    ffn = []
    for d in range(2):
        total = g.scalar(0)
        for h in range(3):
            product = g.op(f'ffn.output{d}.product{h}', '*', hidden[h], int(h == d))
            total = g.op(f'ffn.output{d}.running{h}', '+', total, product)
        ffn.append(g.op(f'ffn.output{d}.value', '+', total, 0))
    y = [g.op(f'Y.{d}', '+', r1[d], ffn[d]) for d in range(2)]
    readout = []
    for c in range(V):
        products = [g.op(f'readout.{c}.product{d}', '*', y[d], parameters[f'u{d}{c}']) for d in range(2)]
        total = g.op(f'readout.{c}.sum', '+', *products)
        readout.append(g.op(f'readout.{c}.logit', '+', total, parameters[f'b{c}']))
    distribution = distribution_graph(g, readout, 'class', True)
    g.finish()
    return dict(before=before, cache=after, position=N, newID=new_id, X=x, LN1=normalized,
                projectedQ=q, projectedK=k, projectedV=v, query=query, newKey=new_key,
                raw=raw, scores=scores, allowed=allowed, attentionDistribution=attention_distribution,
                mixed=mixed, attention=attention, R1=r1, LN2=ln2, hidden=hidden, F=ffn,
                Y=y, logits=readout, distribution=distribution)


@precision
def closed_form_row(parameters, identifiers):
    """Relative-angle/antisymmetric-LN truth, separate from primitive replay."""
    s = _tiny.validate_numeric(parameters)
    token_length(len(identifiers), False)
    ids = active_ids(array(identifiers, 'inputIDs'), s, 'inputIDs')
    rows = [[D.from_float(s[f'e{PUBLIC.index(token)}{d}']) for d in range(2)] for token in ids]
    values = []
    for row in rows:
        delta = (row[0]-row[1])/2
        values.append(delta/(1+delta*delta).sqrt())
    N = len(ids)-1
    scores = [2*values[N]*values[j]*_tiny.trigonometry(j-N)['cos'].value/D(2).sqrt() for j in range(N+1)]
    maximum = max(scores)
    terms = [(score-maximum).exp() for score in scores]
    denominator = sum(terms, D(0))
    weights = [term/denominator for term in terms]
    a = sum((p*v for p, v in zip(weights, values)), D(0))
    r1 = [rows[N][0]+a, rows[N][1]-a]
    delta = (r1[0]-r1[1])/2
    r = delta/(1+delta*delta).sqrt()
    y = [r1[0]+max(r, D(0)), r1[1]+max(-r, D(0))]
    logits = [sum((y[d]*D.from_float(s[f'u{d}{c}']) for d in range(2)), D(0))+D.from_float(s[f'b{c}'])
              for c in range(3+int(s['merges']))]
    lm = max(logits)
    exps = [(z-lm).exp() for z in logits]
    partition = sum(exps, D(0))
    return dict(scores=scores, weights=weights, attention=[a, -a], Y=y, logits=logits,
                probabilities=[term/partition for term in exps])


def decode_ids(identifiers, rules):
    expansions = {97: (97,), 98: (98,)}
    for rule in rules:
        expansion = expansions[rule['left']]+expansions[rule['right']]
        require(list(expansion) == rule['bytes'], 'Independent learned expansion differs.')
        expansions[rule['id']] = expansion
    storage = []
    for i, identifier in enumerate(identifiers):
        if identifier == 512:
            require(i == len(identifiers)-1, 'EOS must be final in the logical result.')
        else:
            require(identifier in expansions, 'Missing actual learned decoder rule.')
            storage.extend(expansions[identifier])
    return storage, bytes(storage).decode('utf-8', errors='strict')


@precision
def mathematics(chapter, state):
    raw, tokens = validate(chapter, state)
    parameters, ids = {key: raw[key] for key in NUMERIC}, tokens['ids']
    before, appends = empty_cache(parameters), []
    if chapter == 48:
        for token in ids:
            g = Graph()
            result = new_row_graph(parameters, before, token, g)
            appends.append(dict(nodes=g.nodes, result=result))
            before = result['cache']
        full = _old.forward(parameters, ids)
        return dict(scope='manuscript-math-only', rawState=raw, tokenization=tokens,
                    appends=appends, full=full, closedForm=closed_form_row(parameters, ids),
                    comparisonPolicy='Actual deltas require validated saved operands; no ideal zero fill.',
                    finalBinding=SEMANTIC_ONLY)
    prefill = _old.forward(parameters, ids)
    before = dict(revision=REVISION, parameters=parameters, ids=list(ids), positions=list(range(len(ids))),
                  keys=_tiny.flatten(prefill['rotated']), values=_tiny.flatten(prefill['projection']))
    logical_ids = ids+[raw['nextID']]
    storage, decoded = decode_ids(logical_ids, tokens['rules'])
    stopped = raw['nextID'] == 512
    append, full = None, None
    if not stopped:
        g = Graph()
        append = dict(result=new_row_graph(parameters, before, raw['nextID'], g), nodes=g.nodes)
        full = _old.forward(parameters, logical_ids)
    return dict(scope='manuscript-math-only', rawState=raw, tokenization=tokens, prefill=prefill,
                cacheBefore=before, append=append, full=full, resultIDs=logical_ids,
                resultBytes=storage, decoded=decoded, stoppedEOS=int(stopped),
                harnessRows=len(ids) if stopped else 2*len(ids)+2,
                cachedNewRows=0 if stopped else 1, fullAppendRows=0 if stopped else len(ids)+1,
                cachedScoreCells=0 if stopped else len(ids)+1,
                fullAppendScoreCells=0 if stopped else (len(ids)+1)**2, finalBinding=SEMANTIC_ONLY)


def public_steps(steps):
    """Validate every public step field before taking a private projection."""
    require(type(steps) is list, 'Public steps must be an ordinary array.')
    result = []
    for step in steps:
        require(type(step) is dict and list(step) == list(STEP_FIELDS), 'Every public step requires all six ordered fields.')
        for key in STEP_FIELDS[:4]:
            require(type(step[key]) is str and bool(step[key].strip()), 'Public step strings must be nonempty.')
        for key in ('inputs', 'outputs'):
            require(type(step[key]) is dict, 'Step operands must be ordinary data records.')
            for value in step[key].values():
                require(type(value) in (int, float) and math.isfinite(value),
                        'Expected an actual finite binary64 operand.')
        result.append({key: step[key] for key in ('id', 'inputs', 'outputs')})
    require(len({item['id'] for item in result}) == len(result), 'Duplicate public step ID.')
    return result


@precision
def verify_old_forward(parameters, identifiers, saved, memo):
    """Retain and check every old F frame and all 57 tensors, not cropped rows."""
    fields(saved, ('steps', 'tensors'))
    numeric = dict(steps=public_steps(saved['steps']), tensors=saved['tensors'])
    result = _rn.verify_forward(parameters, identifiers, numeric, memo)
    # The old enclosure is conservative. Tighten every elementary primitive to
    # this stage's explicit four-ulp premise at its actual saved argument.
    for step in numeric['steps']:
        name, x, y = step['id'], step['inputs'], step['outputs']
        if name.startswith(('ln1_', 'ln2_')) and name.endswith('_statistics'):
            library(y['denominator'], y['variancePlusEpsilon'], 'sqrt', memo, name)
        elif name.startswith('rope_'):
            for kind in ('sin', 'cos'):
                library(y[kind], y['angle'], kind, memo, name+'.'+kind)
        elif name.startswith('heads_score_'):
            library(x['divisor'], 2, 'sqrt', memo, name+'.divisor')
        elif name.startswith('heads_row_'):
            for j in range(int(x['i'])+1):
                library(y[f'term{j}'], y[f'shifted{j}'], 'exp', memo, name+f'.term{j}')
        elif name.startswith('class_') and '_exp_' in name:
            library(y['term'], y['shifted'], 'exp', memo, name+'.term')
        elif name.startswith('class_') and name.endswith('_normalize'):
            library(y['logS'], y['denominator'], 'ln', memo, name+'.logS')
    result['tensors'] = numeric['tensors']
    result['frameCount'] = len(numeric['steps'])
    return result


def _verify_append(parameters, expected, prior_verified, new_id, saved, memo):
    """Internal: caller establishes prior cache from verified growth/prefill.

    No structural cache-input check is promoted to numeric provenance. The
    independently fixed node inventory includes every basic primitive operand.
    """
    fields(saved, ('leaves', 'nodes', 'result'))
    numeric, before, identifier = append_guard(parameters, expected, prior_verified, new_id)
    g = Graph(saved['leaves'], memo)
    result = new_row_graph(numeric, before, identifier, g)
    exact(saved['nodes'], g.nodes, 'append.internal-primitive-graph')
    exact(saved['result'], result, 'append.internal-result')
    # Exact result binding checks ALL K/V, including every retained old entry,
    # without assuming equal libraries for an unrelated implementation record.
    return result


def _verified_prefill(parameters, identifiers, saved, cache, memo):
    result = verify_old_forward(parameters, identifiers, saved, memo)
    expected = dict(revision=REVISION, parameters=dict(parameters), ids=list(identifiers),
                    positions=list(range(len(identifiers))),
                    keys=_rn.tensor_values(saved, 'RotatedKHeads'),
                    values=_rn.tensor_values(saved, 'ProjectionVHeads'))
    cache_input(cache)
    exact(cache, expected, 'prefill.produced-cache')
    return result, expected


def _comparison(cached_verified, full_verified, saved):
    """Only called AFTER both source operands are independently validated."""
    require(len(cached_verified) == len(full_verified) and len(cached_verified) > 0,
            'Comparison sources must have the same nonzero width.')
    delta, absolute, running, maximum = [], [], [], 0.0
    for cached, full in zip(cached_verified, full_verified):
        difference = sub(cached, full)
        error = abs(difference)
        maximum = max(maximum, error)
        delta.append(difference)
        absolute.append(error)
        running.append(maximum)
    expected = dict(cached=list(cached_verified), full=list(full_verified), delta=delta,
                    absolute=absolute, runningMax=running, maximum=maximum)
    exact(saved, expected, 'comparison.validated-actual-operands')
    return maximum


@precision
def verify_growth_evidence(state, saved):
    """PRIVATE stage schema; no public-record verification report is issued."""
    raw, tokens = validate(48, state)
    fields(saved, ('appends', 'full', 'comparisons'))
    require(type(saved['appends']) is list and len(saved['appends']) == len(tokens['ids']),
            'One actual new-query witness is required for every observed token.')
    parameters = {key: raw[key] for key in NUMERIC}
    before, actual_rows, memo = empty_cache(parameters), [], {}
    for i, token in enumerate(tokens['ids']):
        result = _verify_append(parameters, tokens['ids'][:i], before, token, saved['appends'][i], memo)
        before = result['cache']
        actual_rows.append(result)
    full = verify_old_forward(parameters, tokens['ids'], saved['full'], memo)
    require(full['frameCount'] == len(tokens['ids'])**2+43*len(tokens['ids'])+3*len(tokens['ids'])*(3+int(raw['merges']))+4,
            'Missing complete old full-prefix evidence.')
    names = ('K', 'V', 'Attention', 'Y', 'Logits', 'P')
    fields(saved['comparisons'], names)
    source = dict(K=before['keys'], V=before['values'],
                  Attention=[v for row in actual_rows for v in row['mixed']],
                  Y=[v for row in actual_rows for v in row['Y']],
                  Logits=[v for row in actual_rows for v in row['logits']],
                  P=[v for row in actual_rows for v in row['distribution']['probabilities']])
    full_names = ('RotatedKHeads', 'ProjectionVHeads', 'AttentionOHeads', 'Y', 'Logits', 'P')
    maxima = {name: _comparison(source[name], _rn.tensor_values(saved['full'], identifier), saved['comparisons'][name])
              for name, identifier in zip(names, full_names)}
    return dict(scope='independent-semantic-stage-only', cache=before, rows=actual_rows,
                comparisonMaxima=maxima, finalBinding=SEMANTIC_ONLY)


@precision
def verify_decode_evidence(state, saved):
    """PRIVATE stage: one real prefill; EOS forbids all new neural evidence."""
    raw, tokens = validate(49, state)
    fields(saved, ('prefill', 'cacheBefore', 'append', 'full', 'comparisons',
                   'resultIDs', 'resultBytes', 'decoded', 'stoppedEOS', 'work'))
    parameters = {key: raw[key] for key in NUMERIC}
    ids, memo = tokens['ids'], {}
    _, before = _verified_prefill(parameters, ids, saved['prefill'], saved['cacheBefore'], memo)
    stopped, logical_ids = raw['nextID'] == 512, ids+[raw['nextID']]
    storage, decoded = decode_ids(logical_ids, tokens['rules'])
    exact(saved['resultIDs'], logical_ids)
    exact(saved['resultBytes'], storage)
    exact(saved['decoded'], decoded)
    exact(saved['stoppedEOS'], int(stopped))
    N = len(ids)
    work = dict(harnessRows=N if stopped else 2*N+2,
                cachedNewRows=0 if stopped else 1, fullAppendRows=0 if stopped else N+1,
                cachedScoreCells=0 if stopped else N+1, fullAppendScoreCells=0 if stopped else (N+1)**2,
                cacheEntries=N if stopped else N+1)
    exact(saved['work'], work)
    if stopped:
        exact(saved['append'], None, 'EOS.no-append-neural-work')
        exact(saved['full'], None, 'EOS.no-full-append-work')
        exact(saved['comparisons'], {}, 'EOS.no-phantom-comparisons')
        return dict(scope='independent-semantic-stage-only', cache=before, stoppedEOS=1, finalBinding=SEMANTIC_ONLY)
    result = _verify_append(parameters, ids, before, raw['nextID'], saved['append'], memo)
    full = verify_old_forward(parameters, logical_ids, saved['full'], memo)
    names = ('K', 'V', 'Attention', 'Y', 'Logits', 'P')
    fields(saved['comparisons'], names)
    source = dict(K=result['cache']['keys'], V=result['cache']['values'], Attention=result['mixed'],
                  Y=result['Y'], Logits=result['logits'], P=result['distribution']['probabilities'])
    full_names = ('RotatedKHeads', 'ProjectionVHeads', 'AttentionOHeads', 'Y', 'Logits', 'P')
    maxima = {}
    for name, identifier in zip(names, full_names):
        target = _rn.tensor_values(saved['full'], identifier)
        if name not in ('K', 'V'):
            target = target[-len(source[name]):]
        maxima[name] = _comparison(source[name], target, saved['comparisons'][name])
    return dict(scope='independent-semantic-stage-only', cache=result['cache'], stoppedEOS=0,
                cachedNextID=result['distribution']['nextID'], fullNextID=full['id'], predictionsEqual=int(result['distribution']['nextID'] == full['id']),
                comparisonMaxima=maxima, finalBinding=SEMANTIC_ONLY)


def public_record_shape(record):
    names = ('status', 'outputs', 'steps', 'tensors', 'texts')
    require(type(record) is dict and list(record) == list(names), 'Defined root inventory/order differs.')
    exact(record['status'], 'defined')
    public_steps(record['steps'])
    require(type(record['outputs']) is dict and type(record['texts']) is dict, 'Root output/text records are required.')
    for value in record['outputs'].values():
        require(type(value) in (int, float) and math.isfinite(value),
                'Expected an actual finite binary64 operand.')
    require(type(record['tensors']) is list, 'Tensor records must be an ordinary array.')
    tensor_ids = []
    for tensor in record['tensors']:
        require(type(tensor) is dict and list(tensor) == ['id', 'shape', 'axes', 'dtype', 'values', 'provenance', 'precision'],
                'Every ordered tensor field is mandatory.')
        require(type(tensor['id']) is str and bool(tensor['id']), 'Tensor ID must be a nonempty string.')
        tensor_ids.append(tensor['id'])
        require(type(tensor['shape']) is list and 1 <= len(tensor['shape']) <= 4 and
                all(type(n) is int and 1 <= n <= 64 for n in tensor['shape']), 'Tensor dimensions must be positive supported integers.')
        require(type(tensor['axes']) is list and len(tensor['axes']) == len(tensor['shape']) and
                all(type(axis) is str and axis for axis in tensor['axes']) and len(set(tensor['axes'])) == len(tensor['axes']), 'Tensor named axes differ.')
        require(type(tensor['values']) is list and len(tensor['values']) == math.prod(tensor['shape']) <= 4096,
                'Tensor flat value count differs.')
        require(tensor['dtype'] in ('float64', 'int32', 'bool'), 'Unsupported tensor dtype.')
        require(type(tensor['provenance']) is str and bool(tensor['provenance']), 'Tensor provenance is required.')
        require(type(tensor['precision']) is int and 0 <= tensor['precision'] <= 12, 'Invalid tensor display precision.')
        for value in tensor['values']:
            if tensor['dtype'] == 'bool':
                require(type(value) is bool, 'Boolean tensor must contain actual booleans.')
            elif tensor['dtype'] == 'float64':
                require(type(value) in (int, float) and math.isfinite(value),
                        'Expected an actual finite binary64 operand.')
            else:
                point = fraction(value)
                if tensor['dtype'] == 'int32':
                    require(point.denominator == 1 and -(2**31) <= point < 2**31, 'Invalid int32 tensor entry.')
    require(len(set(tensor_ids)) == len(tensor_ids), 'Duplicate tensor ID.')


def verify_record(chapter, state, record):
    """Verify the entire actual public record, including the unavailable branch."""
    require(type(chapter) is int and chapter in (48,49), 'Only IV48/49 belong to this authority.', 'INVALID_INPUT')
    try:
        raw,tokens = validate(chapter, state)
    except Fault as error:
        require(type(record) is dict and list(record) == ['status', 'code', 'reason'], 'Fault record inventory differs.')
        exact(record['status'], 'unavailable')
        exact(record['code'], error.code)
        exact(record['reason'], str(error), 'record.reason')
        return dict(status='verified-expected-fault', chapter=f'IV-{chapter}', code=error.code,
                    scope='complete-unavailable-record')
    return bind_public(chapter,raw,tokens,record)


def encode(value):
    if isinstance(value, D):
        return str(value)
    if isinstance(value, Scalar):
        return value.envelope()
    if type(value) is dict:
        return {key: encode(item) for key, item in value.items()}
    if type(value) in (list, tuple):
        return [encode(item) for item in value]
    return value


def cli(chapter, check_leaf):
    args = sys.argv[1:]
    if not args or args == ['--self-check']:
        # Assertions deliberately escape the query JSON fault handler.
        check_leaf()
        print(f'IV{chapter} independent assertions complete')
        return 0
    try:
        require(args[0] in ('--verify', '--math'), 'Use --verify JSON|- or --math [JSON|-].', 'INVALID_INPUT')
        mode, rest = args[0], args[1:]
        require(len(rest) == 1 if mode == '--verify' else len(rest) <= 1,
                'Supply one complete JSON argument or stdin marker.', 'INVALID_INPUT')
        value = defaults(chapter) if not rest else _rn.strict_json(sys.stdin.read() if rest[0] == '-' else rest[0])
        if mode == '--verify':
            fields(value, ('state', 'record'))
            result = verify_record(chapter, value['state'], value['record'])
        else:
            result = encode(mathematics(chapter, value))
    except (Fault, ValueError, TypeError, OverflowError, KeyError, IndexError, AttributeError) as error:
        result = dict(status='verification-failed', chapter=f'IV-{chapter}',
                      code=error.code if isinstance(error, Fault) else 'INVALID_INPUT', reason=str(error))
        print(json.dumps(result, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
        return 1
    print(json.dumps(result, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
    return 0


class PublicWitness(_rn.Witness):
    """Collect the adopted six-field record, never interpret supplied equations."""
    def step(self, identifier, inputs, outputs, prose):
        label, equation, explanation = prose
        expected = dict(id=identifier, label=label, equation=equation,
                        explanation=explanation, inputs=inputs, outputs=outputs)
        self.peek(identifier)
        exact(self.record['steps'][len(self.steps)], expected, identifier)
        self.steps.append(expected)


def old_prose(identifier, x):
    """Declared old source metadata only; numeric truth stays in old authorities."""
    if identifier.startswith(('ln1_', 'ln2_')):
        prefix = identifier.rsplit('_', 1)[0] if identifier.endswith('_statistics') else identifier.rsplit('_feature_', 1)[0]
        if identifier.endswith('_statistics'):
            return (prefix+': feature-only mean and population variance',
                    'sum=x0+x1; mean=sum/2; centered=x-mean; squareSum=centered0²+centered1²; variance=squareSum/2; denominator=sqrt(variance+epsilon)',
                    'Only these two features contribute. Epsilon is inside the square root; no batch or token statistics are mixed.')
        return (f'{prefix}: affine feature {int(x["d"])}',
                'normalized=source/denominator; scaled=gamma*normalized; value=scaled+beta',
                'The source is the saved centered feature. Gamma and beta may change output mean and variance.')
    if identifier == 'heads_setup':
        return ('Validate every scalar slot, then select active dimensions', 'D=2; X[B,T,2]; WQ,WK[2,H*Dk]; WV[2,H*Dv]',
                'All inactive fields remain finite and bounded. Parameter names identify input d, head h and feature f, so changing width never relabels a head’s weights.')
    if identifier.startswith('heads_project_'):
        name = identifier.split('_')[2]
        return (f'{name}[0,{int(x["t"])},head 0,feature {int(x["f"])}]: both input contributions',
                'product0=x0*w0; product1=x1*w1; value=product0+product1',
                'One token row times the packed column h*F+f, keeping both input-feature rows. Weights are hand-set; no bias, activation or learning is hidden.')
    if identifier.startswith('heads_reshape_'):
        name = identifier.split('_')[2]
        return (name+': reshape the packed feature axis', '[B,T,H*F] → [B,T,H,F]; feature=h*F+f',
                'Reshaping preserves every flat value and its order. H counts attention heads; F counts features within each head. No projection feature is dropped.')
    if identifier.startswith('heads_permute_'):
        name = identifier.split('_')[2]
        t, f = int(x['t']), int(x['f'])
        return (f'{name}: copy [0,{t},0,{f}] to [0,0,{t},{f}]', 'axes [0,2,1,3]; destination[b,h,t,f]=source[b,t,h,f]',
                'Moving the head axis is a declared permutation, separate from reshape. The recorded offsets are actual row-major flat indices; this indexed value is copied unchanged.')
    if identifier.startswith('ffn_hidden_'):
        return (f'Hidden affine [0,{int(x["t"])},{int(x["m"])}]', 'product0=x0*w0; product1=x1*w1; sum=product0+product1; preactivation=sum+bias',
                'The same W1 and b1 apply separately to each token. Add bias after the two input products; no token sum occurs.')
    if identifier.startswith('ffn_relu_'):
        return (f'ReLU [0,{int(x["t"])},{int(x["m"])}]', 'activation=max(0,preactivation)',
                'ReLU means rectified linear unit: keep a positive value and replace a nonpositive value with zero, including zero itself.')
    if identifier.startswith('ffn_output_'):
        return (f'FFN output [0,{int(x["t"])},{int(x["d"])}]', 'product_m=h_m*w_m; running starts at 0; running_m=previous+product_m; sum=running2; value=sum+bias',
                'Multiply then immediately accumulate hidden features in ascending order 0,1,2. Add b2 last. Output may be signed; there is no softmax or residual inside the FFN.')
    if identifier.startswith('input_'):
        return (f'Gather observed token at position {int(x["t"])}', 'inputRow=compactRow(inputID); X[0,t,:]=E[inputRow,:]',
                'EOS is an ordinary available embedding row in this numeric kernel. There is no implicit stop rule or target lookup.')
    if identifier.startswith('rope_'):
        name, t = identifier.split('_')[1], int(x['t'])
        return (f'Rotate {name} pair at absolute position {t}', 'frequency=10000^0; angle=t*frequency; cos=cos(angle); sin=sin(angle); rotated0=x0*cos-x1*sin; rotated1=x0*sin+x1*cos',
                'The only adjacent feature pair has frequency1 and angle t radians. Q and K rotate; V keeps its original projection. Every product and both final coordinates are saved.')
    if identifier.startswith('heads_score_'):
        return (f'Batch 0, head 0: query {int(x["i"])} against key {int(x["j"])}', 'product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)',
                'Matching features are multiplied inside this batch and head only. Dk, not H or T or Dv, supplies the scaling width. Signed scores are not probabilities.')
    if identifier.startswith('heads_row_'):
        return (f'Batch 0, head 0, query {int(x["i"])}: key-axis stable softmax', 'logit_j=score_j+shift; max=max(allowed logits); term_j=allowed_j?exp(logit_j-max):0; denominator=sum_j term_j; p_j=term_j/denominator',
                'Each head has its own probabilities. Key validity is shared across batches and heads; queries remain. Forbidden terms are exactly zero, without an infinity sentinel or invented shifted value. Allowed terms can underflow; a large common shift can change low bits.')
    if identifier.startswith('heads_head_mix_'):
        return (f'OHeads[0,0,{int(x["i"])},{int(x["f"])}]: this head’s weighted values', 'product_j=p_j*v_j; running starts at 0; running_j=previous+product_j; value=last running sum',
                'Use the real probability row and values in the same head and batch. Compute each product, then immediately accumulate in ascending key order, including actual zero times V for forbidden keys. No averaging across heads or extra division.')
    if identifier.startswith('heads_concat_'):
        return (f'Join head 0, feature {int(x["f"])} into C[0,{int(x["t"])},{int(x["concatFeature"])}]', 'C[b,t,h*Dv+f]=OHeads[b,h,t,f]',
                'Copy one actual head output unchanged. Concatenate in head order then within-head feature order; never average heads or mix batches.')
    if identifier.startswith('heads_output_'):
        return (f'Y[0,{int(x["t"])},{int(x["d"])}]: explicit output projection', 'product_c=C_c*WO[c,d]; running starts at 0; running_c=previous+product_c; Y=last running sum',
                'WO rows preserve named head/feature identity when Dv changes. Every joined feature contributes one recorded product and running sum. Y may be signed; no output softmax, bias, residual, dropout or normalization is added.')
    if identifier.startswith('residual1_'):
        return (f'First residual position {int(x["t"])}, feature {int(x["d"])}', 'value=X+AttentionOutput',
                'Add identical named [B,T,D] shapes without broadcasting. The shortcut carries the original embedding.')
    if identifier.startswith('residual2_'):
        return (f'Second residual position {int(x["t"])}, feature {int(x["d"])}', 'value=R1+F',
                'The FFN applies to each token separately; the real third hidden coordinate is computed with zero weights.')
    if identifier.startswith('readout_'):
        return (f'Readout position {int(x["t"])}, class {int(x["c"])}', 'product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias',
                'Final decoder features multiply only the active class columns. Bias is added last; targets are not operands.')
    if identifier.startswith('class_'):
        t = int(identifier.split('_')[1])
        if identifier.endswith('_max'):
            return (f'Position {t}: active class maximum', 'max=max(active logits)', 'The maximum stabilizes exponentiation; every active class participates before the target is selected.')
        if '_exp_' in identifier:
            return (f'Position {t}: exponentiate class {int(x["c"])}', 'shifted=logit-max; term=exp(shifted)', 'At least one term is exp(0)=1. No probability is clipped or rounded for this calculation.')
        if identifier.endswith('_normalize'):
            return (f'Position {t}: class denominator and logsumexp', 'running starts at 0; running_c=previous+term_c; S=last running; logS=ln(S); LSE=max+logS',
                    'Terms accumulate left to right in compact class order. NLL later uses the factored max-minus-target form, not subtraction of a rounded LSE.')
        if '_probability_' in identifier:
            return (f'Position {t}: normalize class {int(x["c"])}', 'probability=term/S', 'This is the stored binary64 probability for a real active class, before display formatting.')
        if identifier.endswith('_argmax'):
            return (f'Position {t}: computed-logit winner', 'argmax computed logits; exact ties choose smallest compact class',
                    'Stored probabilities can appear tied even for different computed logits. This prediction is inspected, never fed back into teacher forcing.')
    raise Fault('INVALID_WITNESS', 'Unknown fixed old metadata stage '+identifier)


def text_prose(identifier, x):
    if identifier == 'setup':
        return ('Declare learned byte-pair encoding and both exact inputs', 'byte IDs=0..255; learned ID=256+rank; EOS=512; each text field<=24 UTF-8 bytes',
                'Validate every raw field before corpus then target Unicode semantics. Train on the corpus byte stream including spaces; encode the separate target using learned ranks. No normalization, word splitting, inferred EOS or pretrained vocabulary is used.')
    if '_scalar_' in identifier:
        return (f'Encode scalar {int(x["scalarIndex"])}: U+{int(x["codePoint"]):04X}', 'supplementary cp=(high−55296)*1024+(low−56320)+65536; split cp into payload groups; add UTF-8 prefix bits',
                'A continuation byte has prefix 10 and six payload bits (base 64). Lead prefixes are 0, 110, 1110 or 11110. UTF-16 offsets count storage units, not perceived characters. No normalization or BOM stripping occurs.')
    if identifier.startswith('train_count_'):
        return (f'Count round {int(x["rank"])} pair at current-token position {int(x["position"])}', 'frequency(left,right)=previous frequency+1; next counting position=position+1',
                'Count every adjacent occurrence, including overlaps. The table starts empty each round. In aaaa, aa occurs at positions 0, 1 and 2 even though replacement will consume only two disjoint pairs.')
    if identifier.startswith('train_compare_'):
        rank = int(identifier.split('_')[2])
        return (f'Compare round {rank} candidate {int(x["candidateIndex"])}', 'take=first candidate or greater frequency or (equal frequency and numerically smaller (left,right))',
                'Compare integer IDs, left first and then right, not string keys or encounter order. Candidate columns use numeric tuple order. The first comparison uses best IDs -1 and frequency 0 as an explicit empty-best sentinel.')
    if identifier.startswith('train_select_'):
        return (f'Select round {int(x["rank"])} winning pair', 'newID=256+rank; select greatest frequency, then smallest numeric pair',
                'Frequency 1 is eligible. Requested merges are a budget; actual merges stop early only when no adjacent pair remains.')
    if identifier.startswith('train_rule_'):
        return (f'Build rule {int(identifier.split("_")[2])} byte expansion', 'new bytes=left bytes followed by right bytes',
                'Both operands are bytes or earlier merge IDs. Their complete concatenation defines the new ID and cannot create a cycle. A piece may end inside a UTF-8 scalar, so its label uses ID and exact JSON bytes.')
    if '_replace_' in identifier:
        return (f'{identifier.split("_")[0]}: rank {int(x["rank"])}, current-token position {int(x["position"])}',
                'matched=(currentID=left and nextID=right); emit matched?newID:currentID; consumed=matched?2:1; nextPosition=position+consumed',
                'Positions index the current token list, not original bytes. A match consumes two tokens and emits one; a nonmatch copies one token. Advancing past both matched operands prevents overlapping replacements. The complete pass snapshots and position/consumed/nextPosition retain every scan; nextID -1 means no next token, never a token or padding item.')
    if '_expand_' in identifier:
        return (f'{identifier.split("_")[0]}: expand ID at token {int(x["index"])}', 'ID → validated byte expansion',
                'Byte IDs expand to their own byte; learned IDs expand to their validated concatenated bytes. Concatenate every expansion before strict UTF-8 decoding; no replacement-character guess or input copy is used.')
    if identifier.endswith('_strip_eos'):
        return (identifier.split('_')[0]+': strip explicit tail EOS', 'EOS emits no text bytes',
                'The decoder has validated the unique required tail marker. Its empty expansion is a control convention, not a lost source character.')
    if '_decode_' in identifier:
        return (f'Decode UTF-8 scalar {int(x["scalarIndex"])}', 'accumulator=previous*64+payload; reconstruct UTF-16 units from the validated scalar',
                'Remove lead/continuation prefixes, combine payloads in byte order, reject non-shortest encodings and invalid scalars, then append actual reconstructed units. U+FEFF and noncharacters are preserved.')
    if identifier == 'roundtrip':
        return ('Compare both actual strict reconstructions with the original strings', 'corpusEqual=(corpusDecoded===corpus); equal=(targetDecoded===text)',
                'Expand real corpus and target IDs separately, concatenate real bytes, strictly reconstruct Unicode scalars, and only then compare strings. Empty content reconstructs the empty string; optional target EOS emits no bytes.')
    raise Fault('INVALID_WITNESS', 'Unknown fixed text metadata stage '+identifier)


def bind_tokenizer(w, state, tokens):
    module, record = _old.tokenizer_record(state)
    exact(_rn.tensor_values(record,'TargetIDs'),tokens['ids'],'tokenizer.actual-observed-IDs')
    exact(_rn.tensor_values(record,'SourceBytes'),tokens['bytes'],'tokenizer.actual-source-bytes')
    for key,field in [('RuleIDs','id'),('RuleLeft','left'),('RuleRight','right')]:
        values = _rn.tensor_values(record,key) if tokens['rules'] else []
        exact(values,[rule[field] for rule in tokens['rules']],'tokenizer.'+key)
    for rule in tokens['rules']:
        exact(_rn.tensor_values(record,f'Rule{rule["id"]}Bytes'),rule['bytes'],'tokenizer.learned-expansion')
    for step in record['steps']:
        w.step('tokenizer_'+step['id'], step['inputs'], step['outputs'], text_prose(step['id'], step['inputs']))
    w.extend_tensors(record['tensors'], 'tokenizer_', 'Actual prompt BPE once, fixed corpus abab and EOS off. ')
    return module, record


def bind_full(w, parameters, ids, prefix):
    T, V = len(ids), 3+int(parameters['merges'])
    count = T*T+43*T+3*T*V+4
    start, stem = len(w.steps), prefix+'_'
    public = w.record['steps'][start:start+count]
    require(len(public) == count, 'Missing complete full-prefix steps.')
    context = f'Actual full-prefix call {prefix}, absolute positions 0..{T-1}.'
    unscoped = []
    for step in public:
        require(step['id'].startswith(stem), 'Full-prefix scope/order differs.')
        identifier = step['id'][len(stem):]
        label, equation, explanation = old_prose(identifier, step['inputs'])
        exact(step['label'], prefix+': '+label)
        exact(step['equation'], equation)
        exact(step['explanation'], context+' '+explanation)
        unscoped.append(dict(step, id=identifier, label=label, explanation=explanation))
    offset = len(w.tensors)
    scoped_tensors = w.record['tensors'][offset:offset+57]
    require(len(scoped_tensors) == 57, 'Missing all 57 full-prefix tensors.')
    tensors = []
    for tensor in scoped_tensors:
        require(tensor['id'].startswith(stem) and tensor['provenance'].startswith(context+' '), 'Full tensor provenance/scope differs.')
        tensors.append(dict(tensor, id=tensor['id'][len(stem):], provenance=tensor['provenance'][len(context)+1:]))
    saved = dict(steps=unscoped, tensors=tensors)
    result = verify_old_forward(parameters, ids, saved, w.libraries)
    # All numeric fields and old tensor metadata are checked above; retain the
    # complete checked public evidence, never a cropped final-row projection.
    for step in public:
        w.steps.append(step)
    w.tensors.extend(scoped_tensors)
    result['saved'] = saved
    return result


def bind_append(w, parameters, before, token, prefix):
    """Explicit public adapter to D1's fixed graph; only elementary leaves read."""
    N, V = len(before['ids']), 3+int(parameters['merges'])
    start, tensor_start = len(w.steps), len(w.tensors)
    public = {step['id']: step for step in w.record['steps']}
    def leaf(identifier, key, side='outputs'):
        require(prefix+'_'+identifier in public, 'Missing elementary evidence '+identifier)
        return public[prefix+'_'+identifier][side][key]
    leaves = {'ln1.denominator': leaf('ln1_0_statistics', 'denominator')}
    for name in ('Q', 'K'):
        for kind in ('cos', 'sin'):
            leaves[f'rope.{name}.{kind}'] = leaf(f'rope_{name}_0', kind)
    leaves['score.divisor'] = leaf('score_0', 'divisor', 'inputs')
    leaves.update({f'attention.term{j}': leaf('row', f'term{j}') for j in range(N+1)})
    leaves['ln2.denominator'] = leaf('ln2_0_statistics', 'denominator')
    leaves.update({f'class.term{c}': leaf(f'class_exp_{c}', 'term') for c in range(V)})
    leaves['class.logS'] = leaf('class_normalize', 'logS')
    graph = Graph(leaves, w.libraries)
    result = new_row_graph(parameters, before, token, graph)
    nodes = {node['id']: node['value'] for node in graph.nodes}
    def value(identifier):
        return nodes[identifier]
    context = f'True one-query append: local row0 is absolute position {N}; no prior query or old K/V projection is recomputed.'
    def step(identifier, inputs, outputs, prose):
        label, equation, explanation = prose
        w.step(prefix+'_'+identifier, inputs, outputs, (prefix+': '+label, equation, context+' '+explanation))
    def inherited(identifier, inputs, outputs):
        prose = old_prose(identifier, inputs)
        if identifier.startswith('heads_'):
            prose = ('heads: '+prose[0], prose[1], 'Source is the new LN1 row, local T=1. '+prose[2])
        step(identifier, inputs, outputs, prose)
    def norm(name, row):
        keys = [('sum','sum'),('mean','mean'),('centered0','center0'),('centered1','center1'),
                ('square0','square0'),('square1','square1'),('squareSum','squareSum'),('variance','variance'),
                ('variancePlusEpsilon','variancePlusEpsilon'),('denominator','denominator')]
        inherited(name+'_0_statistics', dict(x0=row[0],x1=row[1],epsilon=1),
                  {key:value(name+'.'+node) for key,node in keys})
        for d in range(2):
            inherited(name+f'_0_feature_{d}', dict(d=d,source=value(name+f'.center{d}'),denominator=value(name+'.denominator'),gamma=1,beta=0),
                      {key:value(name+f'.{key}{d}') for key in ('normalized','scaled','value')})
    row = PUBLIC.index(token)
    x, ln1 = result['X'], result['LN1']
    step('input_0', dict(position=N,newID=token), dict(inputRow=row,x0=x[0],x1=x[1]),
         (f'Gather only new observed ID{token} at absolute position {N}', 'inputRow=compactRow(newID); X=E[inputRow,:]',
          'Numeric helpers permit observed EOS; outer wrappers separately implement logical EOS stopping.'))
    norm('ln1', x)
    hs = dict(B=1,T=1,H=1,Dk=2,Dv=2,
              x000=ln1[0],x001=ln1[1],x010=0,x011=1,x020=1,x021=1,
              x100=1,x101=1,x110=-1,x111=0,x120=0,x121=2,
              wq000=1,wq001=0,wq010=0,wq011=1,wq100=0,wq101=1,wq110=1,wq111=0,
              wk000=1,wk001=0,wk010=0,wk011=1,wk100=0,wk101=1,wk110=1,wk111=0,
              wv000=1,wv001=0,wv010=0,wv011=1,wv100=0,wv101=1,wv110=1,wv111=0,
              mode=1,valid0=1,valid1=1,valid2=1,shift=0,
              wo000=1,wo001=0,wo010=0,wo011=1,wo100=1,wo101=-1,wo110=0,wo111=.5)
    inherited('heads_setup', hs, dict(B=1,T=1,D=2,H=1,Dk=2,Dv=2))
    for name in ('Q','K','V'):
        for f in range(2):
            inherited(f'heads_project_{name}_0_0_0_{f}', dict(b=0,t=0,h=0,f=f,x0=ln1[0],x1=ln1[1],w0=int(f==0),w1=int(f==1)),
                      dict(product0=value(name+f'.product0.{f}'),product1=value(name+f'.product1.{f}'),value=value(name+f'.value{f}')))
    for name in ('Q','K','V'):
        inherited('heads_reshape_'+name, dict(B=1,T=1,H=1,F=2,features=2,elements=2), dict(elements=2))
        for f in range(2):
            coordinate = result['projected'+name][f]
            inherited(f'heads_permute_{name}_0_0_0_{f}', dict(b=0,h=0,t=0,f=f,feature=f,sourceOffset=f,destinationOffset=f,sourceValue=coordinate),dict(value=coordinate))
    for name in ('Q','K'):
        pair = result['projected'+name]
        output = dict(frequency=1,angle=value('rope.'+name+'.angle'),cos=value('rope.'+name+'.cos'),sin=value('rope.'+name+'.sin'))
        output.update({f'product{i}':value(f'rope.{name}.product{i}') for i in range(4)})
        output.update(rotated0=value('rope.'+name+'.value0'),rotated1=value('rope.'+name+'.value1'))
        step(f'rope_{name}_0', dict(position=N,x0=pair[0],x1=pair[1],base=10000,exponent=0), output,
             (f'Rotate new {name} at absolute position {N}', 'frequency=10000^0; angle=N*frequency; rotated0=x0*cos-x1*sin; rotated1=x0*sin+x1*cos',
              'Only the new Q/K rotate. Cached K is already rotated and V never rotates. Each product and coordinate is real arithmetic.'))
    after = result['cache']
    inputs = dict(N=N,newID=token,newK0=result['newKey'][0],newK1=result['newKey'][1],newV0=result['projectedV'][0],newV1=result['projectedV'][1])
    outputs = dict(cacheEntries=N+1)
    for name, field in [('ID','ids'),('Position','positions'),('K','keys'),('V','values')]:
        for i, point in enumerate(before[field]):
            inputs[f'before{name}{i}'] = point
            outputs[f'retained{name}{i}'] = int(point == after[field][i])
        outputs.update({f'after{name}{i}':point for i,point in enumerate(after[field])})
    outputs['retainedExact'] = 1
    step('append', inputs, outputs, ('Copy prior K/V unchanged and append one actual new row', 'after=[before,new]; retained_i=(before_i===after_i)',
         'Same-implementation retained-copy equality is a narrow check, separate from cross-library numerical witnesses. Empty-before has metadata only, never a zero-shape tensor.'))
    for j in range(N+1):
        step(f'score_{j}', dict(position=N,j=j,Dk=2,divisor=value('score.divisor'),q0=result['query'][0],k0=after['keys'][2*j],q1=result['query'][1],k1=after['keys'][2*j+1]),
             dict(product0=value(f'score.{j}.product0'),product1=value(f'score.{j}.product1'),raw=value(f'score.{j}.raw'),score=value(f'score.{j}.value')),
             (f'New absolute query {N} against cached key {j}', 'product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)',
              'The query axis has length1; the key axis has length N+1. Only this new query is evaluated.'))
    ad = result['attentionDistribution']
    inputs, outputs = dict(position=N,shift=0), dict(max=ad['max'])
    for j in range(N+1):
        inputs.update({f'score{j}':result['scores'][j],f'keyPosition{j}':j,f'allowed{j}':1})
        outputs.update({f'logit{j}':value(f'attention.logit{j}'),f'shifted{j}':ad['shifted'][j],f'term{j}':ad['terms'][j],f'running{j}':ad['running'][j]})
    outputs['denominator'] = ad['denominator']
    outputs.update({f'p{j}':point for j,point in enumerate(ad['probabilities'])})
    step('row', inputs, outputs, ('Normalize every available key at the absolute append position',
         'logit=score+0; allowed=(keyPosition<=N); max=max(allowed logits); term=exp(logit-max); running starts0; p=term/denominator',
         'All available positions0..N are allowed. Comparing keys to local query0 would be wrong. Every shift, exponential and left-to-right running sum is retained.'))
    for d in range(2):
        inputs, outputs = dict(d=d), {}
        for j in range(N+1):
            inputs.update({f'p{j}':ad['probabilities'][j],f'v{j}':after['values'][2*j+d]})
            outputs.update({f'product{j}':value(f'mix.{d}.product{j}'),f'running{j}':value(f'mix.{d}.running{j}')})
        outputs['value'] = result['mixed'][d]
        step(f'mix_{d}', inputs, outputs, (f'Mix unrotated value feature {d}', 'product_j=p_j*v_j; running starts0; running_j=previous+product_j; value=last running',
             'Multiply then immediately accumulate in ascending cached-key order.'))
    mixed = result['mixed']
    step('concat', dict(sourceOffset0=0,sourceValue0=mixed[0],sourceOffset1=1,sourceValue1=mixed[1]),dict(destinationOffset0=0,c0=mixed[0],destinationOffset1=1,c1=mixed[1]),
         ('Copy the one-head output into joined feature order', 'C[d]=OHeads[0,0,0,d]; sourceOffset=d; destinationOffset=d',
          'H=1 still has a real declared copy; both coordinates and offsets are retained.'))
    for d in range(2):
        outputs = {key:value(f'WO.{d}.{key}') for key in ('product0','running0','product1','running1')}
        outputs['value'] = result['attention'][d]
        step(f'output_{d}', dict(d=d,c0=mixed[0],w0=int(d==0),c1=mixed[1],w1=int(d==1)), outputs,
             (f'Identity output projection feature {d}', 'product0=c0*w0; running0=0+product0; product1=c1*w1; running1=running0+product1; value=running1',
              'Identity WO is actually multiplied in the same order as the full-prefix kernel; neither products nor zero additions are bypassed.'))
    def residual(name, left, right, output, tensor_name):
        inputs, outputs = {}, {}
        for d in range(2):
            inputs.update({f'left{d}':left[d],f'right{d}':right[d]})
            outputs[f'value{d}'] = output[d]
        step(name, inputs, outputs, (tensor_name+': both new-row residual coordinates', 'value_d=left_d+right_d',
             'Exact same named [B,T,D] shapes; no broadcast or hidden coordinate omission.'))
    residual('residual1', x, result['attention'], result['R1'], 'R1')
    norm('ln2', result['R1'])
    ln2 = result['LN2']
    for h in range(3):
        inherited(f'ffn_hidden_0_0_{h}', dict(b=0,t=0,m=h,x0=ln2[0],x1=ln2[1],w0=int(h==0),w1=int(h==1),bias=0),
                  dict(product0=value(f'ffn.hidden{h}.product0'),product1=value(f'ffn.hidden{h}.product1'),sum=value(f'ffn.hidden{h}.sum'),preactivation=value(f'ffn.hidden{h}.z')))
    for h in range(3):
        inherited(f'ffn_relu_0_0_{h}',dict(b=0,t=0,m=h,preactivation=value(f'ffn.hidden{h}.z')),dict(activation=result['hidden'][h]))
    for d in range(2):
        inputs = dict(b=0,t=0,d=d)
        for h in range(3):
            inputs.update({f'h{h}':result['hidden'][h],f'w{h}':int(h==d)})
        inputs['bias'] = 0
        outputs = {key:value(f'ffn.output{d}.{key}') for key in ('product0','product1','product2','running0','running1','running2')}
        outputs.update(sum=value(f'ffn.output{d}.running2'),value=result['F'][d])
        inherited(f'ffn_output_0_0_{d}', inputs, outputs)
    residual('residual2', result['R1'], result['F'], result['Y'], 'Y')
    y = result['Y']
    for c in range(V):
        step(f'readout_{c}',dict(c=c,y0=y[0],u0=parameters[f'u0{c}'],y1=y[1],u1=parameters[f'u1{c}'],bias=parameters[f'b{c}']),
             {key:value(f'readout.{c}.{key}') for key in ('product0','product1','sum','logit')},
             (f'Read out active compact class {c}', 'product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias',
              'Only V=3+merges active columns are output classes; all five storage columns were validated.'))
    cd, z = result['distribution'], result['logits']
    zinputs = {f'z{c}':point for c,point in enumerate(z)}
    step('class_max', zinputs, dict(max=cd['max']), ('Find the maximum active computed logit', 'max=max(z0,...,z[V-1])',
         'All active computed input logits participate. The maximum stabilizes exponentiation; it is not a rounded probability.'))
    for c in range(V):
        step(f'class_exp_{c}',dict(c=c,logit=z[c],max=cd['max']),dict(shifted=cd['shifted'][c],term=cd['terms'][c]),
             (f'Exponentiate active class {c}', 'shifted=logit-max; term=exp(shifted)',
              'No clipping, epsilon or display rounding feeds the distribution. Underflow is retained if a derived input reaches it.'))
    inputs = {f'term{c}':point for c,point in enumerate(cd['terms'])}
    inputs['max'] = cd['max']
    outputs = {f'running{c}':point for c,point in enumerate(cd['running'])}
    outputs.update(denominator=cd['denominator'],logS=cd['logS'],lse=cd['lse'])
    step('class_normalize', inputs, outputs, ('Accumulate terms and compute logsumexp', 'running starts at 0; running_c=previous+term_c; logS=ln(S); LSE=max+logS',
         'The denominator adds terms in ascending compact class order. Every actual running sum is saved.'))
    for c in range(V):
        step(f'class_probability_{c}',dict(c=c,term=cd['terms'][c],denominator=cd['denominator']),dict(probability=cd['probabilities'][c]),
             (f'Normalize active class {c}', 'probability=term/S', 'This stored binary64 probability is displayed without feeding its formatting back into arithmetic.'))
    step('class_argmax', zinputs, {key:cd[key] for key in ('nextRow','nextID','nextProbability')},
         ('Choose the highest computed input logit', 'strict greater-than updates the winner; exact ties retain lowest compact index',
          'Greedy choice uses the saved logits, never argmax of rounded or stored probabilities. Compact index order differs from ascending public ID order.'))
    append_tensors(w, parameters, result, nodes, prefix)
    require(len(w.steps)-start == N+1+3*V+45, 'Append G inventory differs.')
    require(len(w.tensors)-tensor_start == (67 if N else 63), 'Append tensor inventory differs.')
    return result


def cache_tensors(w, cache, stem):
    N = len(cache['ids'])
    if not N:
        return
    w.integer(stem+'IDs','CachePosition',cache['ids'],'Ordered observed public IDs; cache coherence is an external-helper input precondition.')
    w.integer(stem+'Positions','CachePosition',cache['positions'],'Absolute positions 0..N-1, not local append-query indices.')
    w.tensor(stem+'Keys',[1,1,N,2],['B','H','CachePosition','Dk'],cache['keys'],'Saved already-rotated K. Appends retain prior coordinates exactly; no second rotation.')
    w.tensor(stem+'Values',[1,1,N,2],['B','H','CachePosition','Dv'],cache['values'],'Saved unrotated projected V in observed-prefix order.')


def append_tensors(w, s, r, nodes, prefix):
    N, V = r['position'], len(r['logits'])
    start = len(w.tensors)
    def t(identifier, shape, axes, values, provenance, dtype='float64'):
        w.tensor(identifier,shape,axes,values,provenance,dtype)
    def i(identifier, axis, values, provenance):
        w.integer(identifier,axis,values,provenance)
    i('AllClassIDs','ModelRow',list(PUBLIC),'All possible compact model rows; public IDs are labels.')
    i('ClassIDs','Class',list(PUBLIC[:V]),'Active compact prefix; V=3+merges.')
    t('E',[5,2],['ModelRow','D'],[s[f'e{row}{d}'] for row in range(5) for d in range(2)],'All ten validated editable embeddings, including inactive rows.')
    t('U',[2,5],['D','ModelRow'],[s[f'u{d}{c}'] for d in range(2) for c in range(5)],'All ten validated readout weights; active prefix alone produces logits.')
    t('Bias',[5],['ModelRow'],[s[f'b{c}'] for c in range(5)],'All five validated biases; inactive columns remain outside the distribution.')
    i('InputIDs','LocalPosition',[r['newID']],'Exactly one new observed token is processed.')
    i('InputRows','LocalPosition',[PUBLIC.index(r['newID'])],'Compact embedding row for the new token.')
    i('AbsoluteQueryPosition','Query',[N],'Absolute N, distinct from the single local query index0.')
    cache_tensors(w,r['before'],'Before')
    t('X',[1,1,2],['B','T','D'],r['X'],'Only the new embedding row; local T=1, absolute position is saved separately.')
    t('LN1',[1,1,2],['B','T','D'],r['LN1'],'New-row feature LayerNorm; population variance, epsilon1, gamma1, beta0.')
    t('ProjectionX',[1,1,2],['B','T','D'],r['LN1'],'New LN1 row only. Active token rows; D=2 input features always retained.')
    for name,axis,provenance in [('Q','QueryFeature','Query columns packed by h*Dk+f from wq{d}{h}{f}.'),('K','KeyFeature','Key columns packed by h*Dk+f from wk{d}{h}{f}.'),('V','ValueFeature','Value columns packed by h*Dv+f from wv{d}{h}{f}.')]:
        t('ProjectionW'+name,[2,2],['D',axis],[1,0,0,1],'New LN1 row only. '+provenance)
    for name,axis,provenance in [('Q','QueryFeature','XWQ; each packed coordinate has two products and one sum.'),('K','KeyFeature','XWK; each packed coordinate has two products and one sum.'),('V','ValueFeature','XWV; values are projected separately from queries and keys.')]:
        t('Projection'+name+'Concat',[1,1,2],['B','T',axis],r['projected'+name],'New LN1 row only. '+provenance)
    for name in ('Q','K','V'):
        width = 'Dv' if name == 'V' else 'Dk'
        t('Projection'+name+'Split',[1,1,1,2],['B','T','H',width],r['projected'+name],f'New LN1 row only. {name}Concat reshaped without changing flat order; feature=h*F+f.')
        t('Projection'+name+'Heads',[1,1,1,2],['B','H','T',width],r['projected'+name],f'New LN1 row only. {name}Split permuted by axes [0,2,1,3]; every copied source/destination offset is traced.')
    t('RotatedQHeads',[1,1,1,2],['B','H','Query','Dk'],r['query'],'New query rotated at absolute N; Query length1.')
    t('NewRotatedKHeads',[1,1,1,2],['B','H','NewPosition','Dk'],r['newKey'],'Only the newly computed key, rotated once at absolute N.')
    t('RoPEAngles',[1],['Query'],[nodes['rope.K.angle']],'Actual absolute N times frequency1, radians.')
    t('RoPECos',[1],['Query'],[nodes['rope.K.cos']],'Cosine used by new Q/K rotations.')
    t('RoPESin',[1],['Query'],[nodes['rope.K.sin']],'Sine used by new Q/K rotations.')
    cache_tensors(w,r['cache'],'After')
    shape, axes = [1,1,1,N+1], ['B','H','Query','Key']
    t('Attentionraw',shape,axes,r['raw'],'Actual two-product new Q dot every cached K.')
    t('Attentionscores',shape,axes,r['scores'],'Raw dot products divided by sqrt(Dk=2).')
    t('Attentionallowed',shape,axes,r['allowed'],'Allowed iff cached absolute key position <= absolute query N.','bool')
    t('Attentionlogits',shape,axes,[nodes[f'attention.logit{j}'] for j in range(N+1)],'Actual scaled scores plus the fixed common shift0.')
    t('Attentionprobabilities',shape,axes,r['attentionDistribution']['probabilities'],'Stable softmax over the complete cached key axis; Query length1.')
    t('AttentionOHeads',[1,1,1,2],['B','H','Query','Dv'],r['mixed'],'New query weighted sum of all unrotated cached V.')
    t('AttentionC',[1,1,2],['B','T','JoinedValue'],r['mixed'],'One-head Query to local token-major joined-feature copy.')
    t('AttentionWO',[2,2],['JoinedValue','D'],[1,0,0,1],'Explicit identity2 output projection.')
    t('AttentionOutput',[1,1,2],['B','T','D'],r['attention'],'C WO for one local row, with explicit identity WO.')
    t('R1',[1,1,2],['B','T','D'],r['R1'],'Exact named-shape addition of X and AttentionOutput; no broadcasting.')
    t('LN2',[1,1,2],['B','T','D'],r['LN2'],'New-row feature LayerNorm of R1; population variance, epsilon1, gamma1, beta0.')
    t('W1',[2,3],['D','HiddenFeature'],[1,0,0,0,1,0],'Shared input-to-hidden weights, f1{d}{m}; M=3 hidden features.')
    t('b1',[3],['HiddenFeature'],[0,0,0],'Shared hidden bias, added after the two products.')
    t('Z',[1,1,3],['B','T','HiddenFeature'],[nodes[f'ffn.hidden{h}.z'] for h in range(3)],'Hidden preactivations X W1+b1; no batch or token mixing.')
    t('Hidden',[1,1,3],['B','T','HiddenFeature'],r['hidden'],'ReLU(Z)=max(0,Z), before the second affine layer.')
    t('W2',[3,2],['HiddenFeature','D'],[1,0,0,1,0,0],'Shared hidden-to-output weights, f2{m}{d}.')
    t('b2',[2],['D'],[0,0],'Shared output bias, added after all three running sums.')
    t('F',[1,1,2],['B','T','D'],r['F'],'ReLU(X W1+b1) W2+b2, independently per token with shared parameters.')
    t('Y',[1,1,2],['B','T','D'],r['Y'],'Exact named-shape addition of R1 and F; no broadcasting.')
    t('Logits',[1,V],['Position','Class'],r['logits'],'Actual new Y times active U, then active Bias.')
    cd = r['distribution']
    i('ChoiceClassIDs','Class',list(PUBLIC[:V]),'Active compact prefix [97,98,512,256,257]; public IDs are labels, not offsets.')
    for name,values,provenance in [('Z',r['logits'],'Actual finite computed input logits; no derived-input clipping.'),('Shifted',cd['shifted'],'Z minus the saved active maximum.'),('Terms',cd['terms'],'Actual exp(Shifted), before normalization.')]:
        t('Choice'+name,[V],['Class'],values,provenance)
    for name,key,provenance in [('Denominator','denominator','Actual left-to-right sum of active shifted terms.'),('LogS','logS','Natural logarithm of Denominator.'),('LSE','lse','Saved max+LogS in binary64.')]:
        t('Choice'+name,[1],['Scalar'],[cd[key]],provenance)
    t('ChoiceP',[V],['Class'],cd['probabilities'],'Terms/Denominator for active classes only, without clipping or padding.')
    i('ChoiceNextRow','Decision',[cd['nextRow']],'Lowest compact index among highest computed logits.')
    i('ChoiceNextID','Decision',[cd['nextID']],'Public class ID gathered at NextRow.')
    t('ChoiceNextProbability',[1],['Decision'],[cd['nextProbability']],'Stored P gathered at the computed-logit winner.')
    context = f'Actual cached append {prefix}: local row0 is absolute {N}; no old query/K/V recomputation. '
    for index in range(start,len(w.tensors)):
        tensor = w.tensors[index]
        w.tensors[index] = dict(tensor,id=prefix+'_'+tensor['id'],provenance=context+tensor['provenance'])


def bind_comparison(w, name, cached, full, shape, axes):
    require(len(cached) == len(full) > 0, 'Comparison source widths differ.')
    inputs, outputs = dict(count=len(cached),initialMaximum=0), {}
    delta, absolute, running, maximum = [], [], [], 0.0
    for i,(left,right) in enumerate(zip(cached,full)):
        inputs.update({f'cached{i}':left,f'full{i}':right})
        difference = sub(left,right)
        error = abs(difference)
        maximum = max(maximum,error)
        delta.append(difference); absolute.append(error); running.append(maximum)
        outputs.update({f'delta{i}':difference,f'absolute{i}':error,f'runningMax{i}':maximum})
    outputs['maximum'] = maximum
    w.step('compare_'+name,inputs,outputs,(f'Compare every actual {name} coordinate',
           'delta_i=cached_i-full_i; absolute_i=abs(delta_i); runningMax_i=max(previous,absolute_i)',
           'These are actual saved operands, subtractions and maxima. No zero fill, rounding or universal cross-library bitwise assertion is used.'))
    for suffix,values,provenance in [('Cached',cached,'Actual cached operands.'),('Full',full,'Actual independently recomputed full-prefix operands.'),('Delta',delta,'Actual cached-full subtraction.'),('Abs',absolute,'Actual abs(Delta).'),('RunningMax',running,'Actual running maximum from0 in flat coordinate order.')]:
        w.tensor('Compare'+name+suffix,shape,axes,values,provenance)
    return maximum


TOKENIZER_SUMMARY = ('corpusBytes','byteCount','actualMerges','tokenCount','requestedMerges','corpusTokens','eos','byteBound','vocabularyItems','corpusEqual','equal')
VOCABULARY = ['0: a / ID97','1: b / ID98','2: EOS / ID512','3: ab / ID256 (merges>=1)','4: abab / ID257 (merges=2)']
CACHE_TRUST = 'External helper callers must supply coherent K/V. Finite metadata, freezing and structural checks do not certify arbitrary supplied payloads. The app constructs every cache internally.'


def tokenizer_summary(record):
    return {'tokenizer_'+key:record['outputs'][key] for key in TOKENIZER_SUMMARY}


def tokenizer_texts(record):
    return {'tokenizer_'+key:value for key,value in record['texts'].items()}


def bind_growth(w, raw, tokens):
    s = {key:raw[key] for key in NUMERIC}
    ids, N, V = tokens['ids'], len(tokens['ids']), 3+int(s['merges'])
    w.step('setup',s,dict(utf16Units=len(raw['text']),byteBound=6,tokenBound=3,observedTokens=N,classCount=V,initialCacheEntries=0),
           ('Validate every raw field before interpreting text; start with empty cache metadata', 'N=actual BPE token count1..3; active V=3+merges; fixed corpus abab; EOS off',
            'All26 numeric fields validate before Unicode/domain checks. The app accepts no raw K/V. Each cache row is constructed internally at its absolute position; the final reference is one genuine full-prefix call.'))
    _, tokenizer = bind_tokenizer(w,raw,tokens)
    before, rows, score_cells = empty_cache(s), [], 0
    for t,token in enumerate(ids):
        result = bind_append(w,s,before,token,f'growth{t}')
        rows.append(result); before = result['cache']; score_cells += t+1
        w.step(f'growth_count_{t}',dict(t=t,previousQueryRows=t,previousScoreCells=score_cells-t-1,newQueryRows=1,keyCount=t+1),
               dict(cachedQueryRows=t+1,cachedScoreCells=score_cells,cacheEntries=t+1,retainedExact=1),
               (f'Count actual query work after observed token {t}', 'newQueryRows=1; runningQueryRows=previous+1; keyCount=t+1; runningScoreCells=previous+keyCount',
                'One append computes one new neural row. Prior K/V is copied, not reprojected. These are toy operation counts, never timings.'))
    reference = bind_full(w,s,ids,'reference')['saved']
    sources = [before['keys'],before['values'],[v for r in rows for v in r['mixed']],
               [v for r in rows for v in r['Y']],[v for r in rows for v in r['logits']],
               [v for r in rows for v in r['distribution']['probabilities']]]
    comparisons = {}
    for name,left,full_id,width,axis in zip(('K','V','Attention','Y','Logits','P'),sources,
            ('RotatedKHeads','ProjectionVHeads','AttentionOHeads','Y','Logits','P'),(2,2,2,2,V,V),('Dk','Dv','Dv','D','Class','Class')):
        comparisons[name+'MaxError'] = bind_comparison(w,name,left,_rn.tensor_values(reference,full_id),[N,width],['Position',axis])
    w.integer('ObservedIDs','Position',ids,'Actual EOS-off observed BPE IDs, never sampled or retokenized.')
    w.integer('GrowthQueryRows','Append',[1]*N,'Actual new query-row count for each genuine append.')
    w.integer('GrowthKeyCounts','Append',list(range(1,N+1)),'Actual available cached keys for each append.')
    w.integer('GrowthRetainedExact','Append',[1]*N,'Computed same-implementation prior K/V equality flags; not a cross-library assertion.')
    w.step('finish',dict(observedTokens=N,cachedQueryRows=N,referenceQueryRows=N,cachedScoreCells=score_cells,referenceScoreCells=N*N),
           dict(cacheEntries=N,actualHarnessRows=2*N,retainedExact=1,**comparisons),
           ('Report true cache growth and one complete reference', 'cachedQueryRows=N; referenceQueryRows=N; actualHarnessRows=2*N',
            'Causality lets each new cached row be compared with its corresponding row of the single final full-prefix call. Every error is computed from actual saved operands.'))
    last = rows[-1]['distribution']
    outputs = dict(observedTokens=N,cacheEntries=N,cachedQueryRows=N,YMaxError=comparisons['YMaxError'],
                   cachedScoreCells=score_cells,referenceQueryRows=N,referenceScoreCells=N*N,actualHarnessRows=2*N,
                   retainedExact=1,KMaxError=comparisons['KMaxError'],VMaxError=comparisons['VMaxError'],AttentionMaxError=comparisons['AttentionMaxError'],
                   LogitsMaxError=comparisons['LogitsMaxError'],PMaxError=comparisons['PMaxError'],classCount=V,actualMerges=s['merges'],
                   B=1,D=2,H=1,Dk=2,Dv=2,hiddenWidth=3,byteBound=6,lastNextRow=last['nextRow'],lastNextID=last['nextID'],lastNextProbability=last['nextProbability'])
    outputs.update(tokenizer_summary(tokenizer))
    texts = dict(input=raw['text'],decoded=tokenizer['texts']['decoded'],cacheRevision=REVISION,cacheTrust=CACHE_TRUST,
                 modelIdentityPolicy='All26 numeric parameters must agree under numeric ===, including readout and inactive embeddings; signed zeros are equivalent. This is a conservative reuse policy, not the minimal mathematical K/V dependency.',
                 positionPolicy='Each cache entry stores absolute position j; each append has local query0 at absolute agreed prefix length N. Q/K rotate once; V never rotates.',modelVocabulary=VOCABULARY)
    texts.update(tokenizer_texts(tokenizer))
    w.finish(outputs,texts)
    return N+1


def bind_prefill(w, parameters, ids):
    full = bind_full(w,parameters,ids,'prefill')
    N = len(ids)
    cache = dict(revision=REVISION,parameters=dict(parameters),ids=list(ids),positions=list(range(N)),
                 keys=_rn.tensor_values(full['saved'],'RotatedKHeads'),values=_rn.tensor_values(full['saved'],'ProjectionVHeads'))
    inputs, outputs = dict(N=N), dict(cacheEntries=N)
    for j,token in enumerate(ids):
        inputs[f'inputID{j}'] = token
        outputs.update({f'id{j}':token,f'position{j}':j})
    for i,point in enumerate(cache['keys']):
        inputs[f'rotatedK{i}'] = point; outputs[f'key{i}'] = point
    for i,point in enumerate(cache['values']):
        inputs[f'projectedV{i}'] = point; outputs[f'value{i}'] = point
    w.step('prefill_capture',inputs,outputs,('Capture actual full-prefill rotated keys and unrotated values',
           'cache.K=RotatedKHeads; cache.V=ProjectionVHeads; positions=0..N-1',
           'The constructor establishes coherence from real forward outputs. It retains no old queries, hidden rows, logits or probabilities in the cache. Full prefill evidence remains separately saved.'))
    cache_tensors(w,cache,'prefill_Cache')
    return full,cache


def bind_reverse(w, module, ids, rules, stopped):
    storage, decoded = decode_ids(ids,rules)
    expansions = {97:[97],98:[98]}
    expansions.update({rule['id']:rule['bytes'] for rule in rules})
    offset = 0
    for i,token in enumerate(ids[:-1] if stopped else ids):
        values = expansions[token]
        outputs = dict(byteOffset=offset,byteWidth=len(values))
        outputs.update({f'byte{j}':point for j,point in enumerate(values)})
        inputs = dict(index=i,id=token)
        w.step(f'result_expand_{i}',inputs,outputs,text_prose(f'result_expand_{i}',inputs))
        offset += len(values)
    if stopped:
        inputs = dict(index=len(ids)-1,id=512)
        w.step('result_strip_eos',inputs,dict(stripped=1),text_prose('result_strip_eos',inputs))
    for step in module.scalar_records(module.truth24(decoded),'result'):
        w.step(step['id'],step['inputs'],step['outputs'],text_prose(step['id'],step['inputs']))
    return storage,decoded


def bind_decode(w, raw, tokens):
    s = {key:raw[key] for key in NUMERIC}
    ids, N, V = tokens['ids'],len(tokens['ids']),3+int(s['merges'])
    token, stopped = raw['nextID'],int(raw['nextID']==512)
    logical = ids+[token]
    w.step('setup',dict(**s,nextID=token),dict(utf16Units=len(raw['text']),byteBound=6,tokenBound=2,promptTokens=N,classCount=V),
           ('Validate all raw fields before text semantics; tokenize exactly once', 'N=actual prompt tokens1..2; nextID is external observed input; active V=3+merges',
            'All numeric parameters and nextID validate before Unicode/domain interpretation, even when nextID is EOS. Both real comparison paths share one actual full-prefill call.'))
    module, tokenizer = bind_tokenizer(w,raw,tokens)
    prefill, before = bind_prefill(w,s,ids)
    executed, full_rows = 1-stopped,0 if stopped else N+1
    cached_cells, full_cells = (0,0) if stopped else (N+1,(N+1)**2)
    cache_entries = N
    w.step('append_decision',dict(promptTokens=N,nextID=token,EOS=512),
           dict(logicalResultTokens=N+1,stoppedEOS=stopped,decodeExecuted=executed,absoluteAppendPosition=N,cachedNewQueryRows=executed,fullNewQueryRows=full_rows,cachedScoreCells=cached_cells,fullScoreCells=full_cells),
           ('Append the external ID logically and apply EOS stopping', 'ResultIDs=[PromptIDs,nextID]; nextID=512 => no append neural work',
            'The supplied nextID is not replaced by a model prediction. EOS is a logical tail marker decoded without an EOS gather, new cache row, second forward, copy comparison or phantom delta.'))
    comparisons, predictions = {}, {}
    if not stopped:
        cached = bind_append(w,s,before,token,'cached')
        full = bind_full(w,s,logical,'uncached')
        # Deterministic libraries and unchanged old inputs require these narrow
        # same-implementation prefix copies, not cross-language output equality.
        for identifier,field in [('RotatedKHeads','keys'),('ProjectionVHeads','values')]:
            exact(_rn.tensor_values(full['saved'],identifier)[:2*N],before[field],'uncached.retained-prefix.'+field)
        cache_entries = N+1
        sources = [cached['cache']['keys'],cached['cache']['values'],cached['mixed'],cached['Y'],cached['logits'],cached['distribution']['probabilities']]
        for name,left,full_id,width,axis in zip(('K','V','Attention','Y','Logits','P'),sources,
                ('RotatedKHeads','ProjectionVHeads','AttentionOHeads','Y','Logits','P'),(2,2,2,2,V,V),('Dk','Dv','Dv','D','Class','Class')):
            right = _rn.tensor_values(full['saved'],full_id)
            if name not in ('K','V'):
                right = right[-width:]
            comparisons[name+'MaxError'] = bind_comparison(w,name,left,right,[N+1 if name in ('K','V') else 1,width],['Position',axis])
        cd = cached['distribution']
        predictions = dict(cachedNextRow=cd['nextRow'],cachedNextID=cd['nextID'],cachedNextProbability=cd['nextProbability'],
                           fullNextRow=full['row'],fullNextID=full['id'],fullNextProbability=full['greedyProbability'],
                           predictionsEqual=int(cd['nextID']==full['id']),retainedExact=1)
        w.step('prediction_comparison',{key:predictions[key] for key in ('cachedNextRow','cachedNextID','fullNextRow','fullNextID')},
               dict(predictionsEqual=predictions['predictionsEqual'],retainedExact=1),
               ('Compare actual computed-logit decisions and retained copies', 'predictionsEqual=(cachedNextID===fullNextID); exact ties use lowest compact index in each real path',
                'Agreement of IDs alone does not establish numerical equivalence. Six complete operand/error families are retained separately; same-implementation copied K/V equality is a narrower fact.'))
    storage, decoded = bind_reverse(w,module,logical,tokens['rules'],stopped)
    w.integer('PromptIDs','PromptPosition',ids,'Actual EOS-off prompt BPE IDs.')
    w.integer('ResultIDs','LogicalPosition',logical,'Retained prompt IDs plus exactly one supplied ID; terminal EOS is logical only.')
    w.integer('ResultBytes','Bytes',storage,'Actual strict reverse-decoder expansions with the same learned rules; EOS emits no bytes.')
    harness = N+executed+full_rows
    w.step('finish',dict(promptTokens=N,cachedNewQueryRows=executed,fullNewQueryRows=full_rows,prefillScoreCells=N*N,cachedScoreCells=cached_cells,fullScoreCells=full_cells),
           dict(actualHarnessRows=harness,cacheEntries=cache_entries,resultByteCount=len(storage),coldCachedRows=N+executed,coldFullRows=N+full_rows),
           ('Count actual harness work and distinguish overlapping cold logical paths', 'harness=N+cachedNewQueryRows+fullNewQueryRows; coldCached=N+cachedNewQueryRows; coldFull=N+fullNewQueryRows',
            'The prefill is shared once. Do not add the two cold logical path totals as actual work. Counts concern this one-layer toy, with no latency, training-quality or universal speedup claim.'))
    outputs = dict(promptTokens=N,cacheEntries=cache_entries,cachedNewQueryRows=executed,comparisonAvailable=executed,stoppedEOS=stopped,decodeExecuted=executed,nextID=token,
                   logicalResultTokens=N+1,absoluteAppendPosition=N,prefillQueryRows=N,fullNewQueryRows=full_rows,actualHarnessRows=harness,coldCachedRows=N+executed,coldFullRows=N+full_rows,
                   prefillScoreCells=N*N,cachedScoreCells=cached_cells,fullScoreCells=full_cells,actualHarnessScoreCells=N*N+cached_cells+full_cells,
                   classCount=V,actualMerges=s['merges'],B=1,D=2,H=1,Dk=2,Dv=2,hiddenWidth=3,byteBound=6,
                   prefillNextRow=prefill['row'],prefillNextID=prefill['id'],prefillNextProbability=prefill['greedyProbability'])
    outputs.update(predictions); outputs.update(comparisons); outputs['resultByteCount'] = len(storage)
    outputs.update(tokenizer_summary(tokenizer))
    texts = dict(input=raw['text'],decoded=decoded,
                 nextIDSource='External observed input; not asserted to be a model-generated selection. A generator can later feed its selected public ID into the same append primitive.',
                 stopPolicy='EOS512 is appended logically then strict reverse-decoded; no new neural row, full append call, cache entry or comparison is computed.',cacheRevision=REVISION,cacheTrust=CACHE_TRUST,
                 modelIdentityPolicy='All26 numeric parameters must agree under numeric ===, including readout and inactive embeddings; signed zeros are equivalent. This conservative policy exceeds the minimal K/V dependency.',
                 comparisonPolicy='One shared real prefill, one genuine cached new query and one separate full-prefix append call. Inspection selects saved paths only. Compare all six error families as well as actual computed-logit decisions.',modelVocabulary=VOCABULARY)
    texts.update(tokenizer_texts(tokenizer))
    w.finish(outputs,texts)
    return 1 if stopped else 3


@precision
def bind_public(chapter, raw, tokens, record):
    public_record_shape(record)
    require(len(record['steps']) <= 512, 'Public trace exceeds the hard cap.')
    # Match finish's last-write aliases; this is only a necessary condition.
    aliases = {}
    for step in record['steps']:
        require(all(isinstance(key, str) for key in step['outputs']), 'Step output names must be strings.')
        aliases.update({step['id']+'_'+key: value for key, value in step['outputs'].items()})
    for key, value in aliases.items():
        require(key in record['outputs'], 'Missing actual step-output alias '+key)
        exact(record['outputs'][key], value, 'record.outputs.'+key)
    witness = PublicWitness(record)
    calls = (bind_growth if chapter == 48 else bind_decode)(witness,raw,tokens)
    cap_steps,cap_tensors = (439,325) if chapter == 48 else (453,255)
    require(len(witness.steps) <= cap_steps and len(witness.tensors) <= cap_tensors, 'Adopted wrapper source bound differs.')
    return dict(status='verified',chapter=f'IV-{chapter}',scope='complete-ordered-numeric-record',
                modelCalls=calls,stepCount=len(witness.steps),tensorCount=len(witness.tensors),
                branchConditioning='Each record is independently witnessed at its actual operands under deterministic all-library4ulp; no universal cross-language greedy equality is imposed.')


def check_record_mutations(chapter, state, record):
    """Deferred assurance helper for D3's actual TS/Python saved records.

    Not a declared assertion leaf and never invoked by imports or query paths.
    Each independently verified record is the baseline for one mutation at a
    time; failures need no universal TS-versus-Python float comparison.
    """
    import copy
    report = verify_record(chapter,state,record)
    assert report['status'] in ('verified','verified-expected-fault')
    checked = 0
    def reject(candidate, path):
        nonlocal checked
        try:
            verify_record(chapter,state,candidate)
        except (Fault,ValueError,TypeError,OverflowError,KeyError,IndexError,AttributeError):
            checked += 1
        else:
            raise AssertionError('Public mutation was accepted: '+repr(path))
    def at(candidate,path):
        node = candidate
        for key in path:
            node = node[key]
        return node
    def visit(node,path):
        if type(node) is dict:
            for key in node:
                candidate = copy.deepcopy(record)
                del at(candidate,path)[key]
                reject(candidate,path+(key,'removed'))
                visit(node[key],path+(key,))
            candidate = copy.deepcopy(record)
            at(candidate,path)['unexpected'] = 0
            reject(candidate,path+('extra',))
            if len(node) > 1:
                candidate = copy.deepcopy(record)
                reordered = dict(reversed(list(at(candidate,path).items())))
                if path:
                    at(candidate,path[:-1])[path[-1]] = reordered
                else:
                    candidate = reordered
                reject(candidate,path+('reordered',))
        elif type(node) is list:
            for index,child in enumerate(node):
                visit(child,path+(index,))
            candidate = copy.deepcopy(record)
            at(candidate,path).append(copy.deepcopy(node[0]) if node else 0)
            reject(candidate,path+('extra',))
            if node:
                candidate = copy.deepcopy(record)
                at(candidate,path).pop()
                reject(candidate,path+('removed',))
            if len(node) > 1 and node[0] != node[-1]:
                candidate = copy.deepcopy(record)
                at(candidate,path).reverse()
                reject(candidate,path+('reordered',))
        else:
            replacement = (not node) if type(node) is bool else (math.nextafter(float(node),math.inf) if type(node) in (int,float) else node+' [mutated]')
            candidate = copy.deepcopy(record)
            at(candidate,path[:-1])[path[-1]] = replacement
            reject(candidate,path)
            if type(node) in (int,float):
                candidate = copy.deepcopy(record)
                at(candidate,path[:-1])[path[-1]] = bool(node)
                reject(candidate,path+('numeric-bool',))
    visit(record,())
    return dict(status='mutation-checks-complete',chapter=f'IV-{chapter}',mutations=checked)
