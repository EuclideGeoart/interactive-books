"""Independent IV43 authority; SOURCE ONLY — all evaluation deferred.

Fraction input/polynomials, independent variance/relative-angle truth, Decimal
transcendentals and propagated binary64 graph enclosures. No canonical imports.
The final ordered-record adapter is gated on the owner's adopted A inventory.
"""
from collections import Counter
from decimal import Decimal, localcontext, ROUND_HALF_EVEN, ROUND_FLOOR, ROUND_CEILING
from fractions import Fraction
from functools import wraps
from pathlib import Path
import json
import math

D = Decimal
PRECISION = 120
UNIT = D('1.1102230246251565404236316680908203125e-16')
# Upper bound on binary64's least positive subnormal, not a fitted tolerance.
ETA = D('5e-324')
PUBLIC = (97, 98, 512, 256, 257)
NUMERIC = ('merges',) + tuple(f'e{r}{d}' for r in range(5) for d in range(2)) + tuple(
    f'u{d}{c}' for d in range(2) for c in range(5)) + tuple(f'b{c}' for c in range(5))
FIELDS = ('text',) + NUMERIC


class Fault(ValueError):
    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def precision(function):
    @wraps(function)
    def run(*args, **kwargs):
        with localcontext() as ctx:
            ctx.prec = PRECISION
            ctx.rounding = ROUND_HALF_EVEN
            return function(*args, **kwargs)
    return run


def defaults():
    return json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p10/iv43.json').read_text())['defaultState']


def number(value, key):
    if type(value) not in (int, float):
        raise Fault('NONFINITE', f'{key} must be an actual finite binary64 number.')
    try:
        finite = math.isfinite(value)
    except OverflowError:
        finite = False
    if not finite:
        raise Fault('NONFINITE', f'{key} must be finite and representable as binary64.')
    return float(value)


def validate_numeric(state):
    if type(state) is not dict or set(state) != set(NUMERIC):
        raise Fault('INVALID_INPUT', 'Provide exactly the 26 own numeric parameters.')
    result = {}
    for key in NUMERIC:
        value = number(state[key], key)
        bound = 2 if key == 'merges' or key[0] in 'eu' else 4
        if key == 'merges':
            if value not in (0, 1, 2):
                raise Fault('INVALID_INPUT', 'merges must be an integer from zero to two.')
        elif not -bound <= value <= bound:
            raise Fault('INVALID_INPUT', f'{key} is outside its signed bound.')
        result[key] = value
    return result


def validate(state):
    if type(state) is not dict or set(state) != set(FIELDS):
        raise Fault('INVALID_INPUT', 'Provide exactly the 27 own chapter data fields.')
    if type(state['text']) is not str:
        raise Fault('INVALID_INPUT', 'text must be an actual string, without coercion.')
    s = dict(text=state['text'], **validate_numeric({k: state[k] for k in NUMERIC}))
    text = s['text']
    if sum(2 if ord(c) > 65535 else 1 for c in text) > 6:
        raise Fault('UNSUPPORTED_SIZE', 'text exceeds six UTF-16 units.')
    try:
        storage = text.encode('utf-8', errors='strict')
    except UnicodeEncodeError as error:
        raise Fault('INVALID_INPUT', 'text contains an unpaired surrogate.') from error
    if len(storage) > 6:
        raise Fault('UNSUPPORTED_SIZE', 'text exceeds six UTF-8 bytes.')
    if any(byte not in (97, 98) for byte in storage):
        raise Fault('UNAVAILABLE', 'The toy model accepts only raw a/b letters.')
    if not storage:
        raise Fault('UNAVAILABLE', 'Empty text has no conditional target.')
    return s, list(storage)


def tokenize(storage, budget):
    """Counter authority and functional disjoint partitions, not production BPE."""
    def replace(sequence, pair, identifier):
        if not sequence:
            return ()
        width = 2 if sequence[:2] == pair else 1
        return (identifier if width == 2 else sequence[0],) + replace(sequence[width:], pair, identifier)
    corpus, target, rules = (97, 98, 97, 98), tuple(storage), []
    expansions = {97: (97,), 98: (98,)}
    for rank in range(budget):
        counts = Counter(zip(corpus, corpus[1:]))
        pair = min(counts, key=lambda p: (-counts[p], p))
        identifier = 256 + rank
        expansions[identifier] = expansions[pair[0]] + expansions[pair[1]]
        rules.append(dict(id=identifier, left=pair[0], right=pair[1], bytes=list(expansions[identifier])))
        corpus = replace(corpus, pair, identifier)
        target = replace(target, pair, identifier)
    assert tuple(b for token in target for b in expansions[token]) == tuple(storage)
    return dict(ids=list(target) + [512], rules=rules, corpusIDs=list(corpus))


def decimal(value):
    if isinstance(value, Fraction):
        return D(value.numerator) / D(value.denominator)
    if type(value) is float:
        return D.from_float(value)
    return D(value)


def directed(function, rounding):
    with localcontext() as ctx:
        ctx.prec = PRECISION
        ctx.rounding = rounding
        return function()


class Interval:
    """Outward Decimal interval for the documented COMPUTED binary64 graph."""
    def __init__(self, lo, hi=None):
        self.lo, self.hi = D(lo), D(lo if hi is None else hi)
        assert self.lo <= self.hi

    def round(self, factor=1):
        # Library factor16*u bounds the owner's 4-ulp premise. Basic ops use u.
        magnitude = max(self.lo.copy_abs(), self.hi.copy_abs())
        if magnitude == 0 and factor == 1:
            return self
        error = directed(lambda: factor * UNIT * magnitude + (4 if factor == 16 else 1) * ETA, ROUND_CEILING)
        return Interval(directed(lambda: self.lo-error, ROUND_FLOOR), directed(lambda: self.hi+error, ROUND_CEILING))

    def operation(self, other, kind):
        if kind == '+':
            lo = directed(lambda: self.lo+other.lo, ROUND_FLOOR)
            hi = directed(lambda: self.hi+other.hi, ROUND_CEILING)
        elif kind == '-':
            lo = directed(lambda: self.lo-other.hi, ROUND_FLOOR)
            hi = directed(lambda: self.hi-other.lo, ROUND_CEILING)
        else:
            if kind == '/':
                assert other.lo > 0 or other.hi < 0, 'A denominator interval must exclude zero.'
            function = (lambda a, b: a*b) if kind == '*' else (lambda a, b: a/b)
            lo = min(directed(lambda a=a, b=b: function(a, b), ROUND_FLOOR)
                     for a in (self.lo, self.hi) for b in (other.lo, other.hi))
            hi = max(directed(lambda a=a, b=b: function(a, b), ROUND_CEILING)
                     for a in (self.lo, self.hi) for b in (other.lo, other.hi))
        return Interval(lo, hi).round()

    def library(self, name):
        if name == 'sqrt':
            assert self.lo >= 0
        if name == 'ln':
            assert self.lo > 0
        # Decimal sqrt/exp/ln are correctly rounded to nearest; next endpoints
        # enclose Decimal rounding independently of the binary64 library premise.
        lo = getattr(self.lo, name)().next_minus()
        hi = getattr(self.hi, name)().next_plus()
        return Interval(lo, hi).round(16)


class Scalar:
    """Independent ideal value plus a separate computed-graph interval."""
    def __init__(self, value, interval=None, rational=None):
        self.q = rational if rational is not None else (
            value if isinstance(value, Fraction) else Fraction.from_float(value) if type(value) is float
            else Fraction(value) if type(value) is int else None)
        self.value = decimal(self.q if self.q is not None else value)
        if interval is not None:
            self.interval = interval
        elif type(value) is float:
            # Decimal.from_float is exact even for a 1074-bit subnormal divisor.
            self.interval = Interval(D.from_float(value))
        elif self.q is not None:
            self.interval = Interval(
                directed(lambda: D(self.q.numerator)/D(self.q.denominator), ROUND_FLOOR),
                directed(lambda: D(self.q.numerator)/D(self.q.denominator), ROUND_CEILING))
        else:
            self.interval = Interval(self.value)

    @staticmethod
    def of(value):
        return value if isinstance(value, Scalar) else Scalar(value)

    def operation(self, other, kind):
        other = Scalar.of(other)
        function = {'+': lambda a, b: a+b, '-': lambda a, b: a-b,
                    '*': lambda a, b: a*b, '/': lambda a, b: a/b}[kind]
        q = function(self.q, other.q) if self.q is not None and other.q is not None else None
        value = decimal(q) if q is not None else function(self.value, other.value)
        return Scalar(value, self.interval.operation(other.interval, kind), q)

    def __add__(self, other): return self.operation(other, '+')
    def __sub__(self, other): return self.operation(other, '-')
    def __mul__(self, other): return self.operation(other, '*')
    def __truediv__(self, other): return self.operation(other, '/')
    def __neg__(self): return Scalar(0)-self
    def __radd__(self, other): return Scalar.of(other)+self
    def __rsub__(self, other): return Scalar.of(other)-self
    def __rmul__(self, other): return Scalar.of(other)*self

    def library(self, name):
        return Scalar(getattr(self.value, name)(), self.interval.library(name))

    def truth(self, value):
        """Replace the mathematical expression, NEVER its computed envelope."""
        return Scalar(value, self.interval)

    def relu(self):
        return Scalar(max(self.value, D(0)), Interval(max(self.interval.lo, D(0)), max(self.interval.hi, D(0))))

    def envelope(self):
        radius = max(abs(self.value-self.interval.lo), abs(self.interval.hi-self.value))
        return dict(value=str(self.value), error=str(radius.next_plus() if radius else radius))


@precision
def trigonometry(angle):
    """Exact rational alternating Taylor enclosure on the integer domain [-2,2]."""
    if type(angle) is not int or abs(angle) > 2:
        raise Fault('INVALID_INPUT', 'RoPE authority angle must be an integer from -2 to two.')
    values = []
    for start in (1, 0):
        term = Fraction(angle) if start else Fraction(1)
        total = term
        power = start
        # 96 terms is fixed before execution; next-term bound is exact Fraction.
        for _ in range(95):
            term *= Fraction(-angle*angle, (power+1)*(power+2))
            total += term
            power += 2
        remainder = abs(term * Fraction(-angle*angle, (power+1)*(power+2)))
        lo = directed(lambda: D((total-remainder).numerator)/D((total-remainder).denominator), ROUND_FLOOR)
        hi = directed(lambda: D((total+remainder).numerator)/D((total+remainder).denominator), ROUND_CEILING)
        ideal = decimal(total)
        # Even cos(0)/sin(0) gets the declared library allowance.
        error = directed(lambda: 16*UNIT+4*ETA, ROUND_CEILING)
        values.append(Scalar(ideal, Interval(directed(lambda: lo-error, ROUND_FLOOR), directed(lambda: hi+error, ROUND_CEILING))))
    return dict(sin=values[0], cos=values[1])


def maximum(values):
    return Scalar(max(v.value for v in values), Interval(max(v.interval.lo for v in values), max(v.interval.hi for v in values)))


def norm(row):
    x, y = row
    delta = (x.value-y.value)/2
    variance_truth = delta*delta
    stats = dict(sum=x+y)
    stats['mean'] = stats['sum']/2
    stats['centered0'], stats['centered1'] = x-stats['mean'], y-stats['mean']
    stats['square0'], stats['square1'] = stats['centered0']*stats['centered0'], stats['centered1']*stats['centered1']
    stats['squareSum'] = stats['square0']+stats['square1']
    stats['variance'] = (stats['squareSum']/2).truth(variance_truth)
    stats['variancePlusEpsilon'] = stats['variance']+1
    stats['denominator'] = stats['variancePlusEpsilon'].library('sqrt')
    h = delta/(1+variance_truth).sqrt()
    # Retain the actual centered/division/affine graph while truth uses delta.
    normalized = [(stats[f'centered{d}']/stats['denominator']).truth(h if d == 0 else -h) for d in range(2)]
    scaled = [v*1 for v in normalized]
    output = [v+0 for v in scaled]
    return dict(statistics=stats, normalized=normalized, scaled=scaled, values=output)


def distribution(logits, target=None):
    m = maximum(logits)
    shifted = [z-m for z in logits]
    terms = [s.library('exp') for s in shifted]
    sums, denominator = [], Scalar(0)
    for term in terms:
        before = denominator
        denominator = denominator+term
        sums.append((before, denominator))
    log_s = denominator.library('ln')
    direct = [z.value.exp() for z in logits]
    partition = sum(direct, D(0))
    probabilities = [(term/denominator).truth(direct[c]/partition) for c, term in enumerate(terms)]
    result = dict(logits=logits, maximum=m, shifted=shifted, terms=terms, sums=sums,
                  denominator=denominator, logDenominator=log_s,
                  lse=(m+log_s).truth(partition.ln()), probabilities=probabilities)
    if target is not None:
        result['targetRow'] = target
        result['nll'] = ((m-logits[target])+log_s).truth(partition.ln()-logits[target].value)
    return result


@precision
def forward(numeric, input_ids):
    s = validate_numeric(numeric)
    if type(input_ids) is not list:
        raise Fault('INVALID_INPUT', 'Input IDs must be an actual dense list.')
    if not input_ids:
        raise Fault('UNAVAILABLE', 'No observed token for numeric forward.')
    if len(input_ids) > 3:
        raise Fault('UNSUPPORTED_SIZE', 'Numeric forward supports at most three positions.')
    vocab = 3+int(s['merges'])
    if any(type(token) not in (int, float) or token not in PUBLIC[:vocab] for token in input_ids):
        raise Fault('INVALID_INPUT', 'Every observed ID must be an active public token ID.')
    ids = [int(token) for token in input_ids]
    e = [[Scalar(s[f'e{r}{d}']) for d in range(2)] for r in range(5)]
    u = [[Scalar(s[f'u{d}{c}']) for c in range(vocab)] for d in range(2)]
    b = [Scalar(s[f'b{c}']) for c in range(vocab)]
    x = [e[PUBLIC.index(token)] for token in ids]
    ln1 = [norm(row) for row in x]
    q = [row['values'] for row in ln1]
    trig = [trigonometry(t) for t in range(len(ids))]
    rotated, rotation = [], []
    for t, row in enumerate(q):
        cosine, sine = trig[t]['cos'], trig[t]['sin']
        p = [row[0]*cosine, row[1]*sine, row[0]*sine, row[1]*cosine]
        rotated.append([p[0]-p[1], p[2]+p[3]])
        rotation.append(p)
    scale = Scalar(2).library('sqrt')
    raw, scores, attention = [], [], []
    for i in range(len(ids)):
        raw_row, score_row = [], []
        for j in range(len(ids)):
            actual_graph = rotated[i][0]*rotated[j][0]+rotated[i][1]*rotated[j][1]
            relative = trigonometry(j-i)['cos'].value
            # This truth is derived independently by R_i^T R_j, not rotations.
            dot_truth = 2*q[i][0].value*q[j][0].value*relative
            dot = actual_graph.truth(dot_truth)
            raw_row.append(dot)
            score_row.append((dot/scale).truth(dot_truth/D(2).sqrt()))
        raw.append(raw_row)
        scores.append(score_row)
        allowed = distribution(score_row[:i+1])
        attention.append(allowed['probabilities']+[Scalar(0)]*(len(ids)-i-1))
    weighted, mixtures = [], []
    for i in range(len(ids)):
        products = [[attention[i][j]*q[j][d] for j in range(len(ids))] for d in range(2)]
        mixed = [sum(products[d], Scalar(0)) for d in range(2)]
        weighted.append(products)
        mixtures.append(mixed)
    r1 = [[x[t][d]+mixtures[t][d] for d in range(2)] for t in range(len(ids))]
    ln2 = [norm(row) for row in r1]
    hidden = [[row['values'][0].relu(), row['values'][1].relu(), Scalar(0)] for row in ln2]
    y = [[r1[t][d]+hidden[t][d] for d in range(2)] for t in range(len(ids))]
    products = [[[y[t][d]*u[d][c] for d in range(2)] for c in range(vocab)] for t in range(len(ids))]
    logits = [[products[t][c][0]+products[t][c][1]+b[c] for c in range(vocab)] for t in range(len(ids))]
    return dict(state=s, ids=ids, V=vocab, E=e, U=u, b=b, X=x, ln1=ln1,
                projection=q, trig=trig, rotationProducts=rotation, rotated=rotated,
                raw=raw, scores=scores, attention=attention, weighted=weighted,
                mixtures=mixtures, R1=r1, ln2=ln2, hidden=hidden, Y=y,
                readoutProducts=products, logits=logits)


@precision
def mathematics(state):
    s, storage = validate(state)
    tokens = tokenize(storage, int(s['merges']))
    sequence = tokens['ids']
    if len(sequence)-1 > 3:
        raise Fault('UNSUPPORTED_SIZE', 'The encoded sequence exceeds three conditional positions.')
    result = forward({k: s[k] for k in NUMERIC}, sequence[:-1])
    result.update(rawState=s, tokenizer=tokens, bytes=storage, targets=sequence[1:])
    count, vocab = len(result['ids']), result['V']
    rows = [distribution(result['logits'][t], PUBLIC.index(sequence[t+1])) for t in range(count)]
    total = sum((row['nll'] for row in rows), Scalar(0))
    mean = total/count
    gradients = [[(rows[t]['probabilities'][c]-int(c == rows[t]['targetRow']))/count
                  for c in range(vocab)] for t in range(count)]
    gradient_products = [[[result['Y'][t][d]*gradients[t][c] for t in range(count)]
                          for c in range(vocab)] for d in range(2)]
    du = [[sum(gradient_products[d][c], Scalar(0)) for c in range(vocab)] for d in range(2)]
    db = [sum((gradients[t][c] for t in range(count)), Scalar(0)) for c in range(vocab)]
    result.update(rows=rows, validCount=count, lossSum=total, meanNLL=mean,
                  perplexity=mean.library('exp'), dLogits=gradients, dU=du, db=db,
                  gradientProducts=gradient_products)
    return result


@precision
def self_check():
    """Explicit deferred self-check, NEVER called on import or normal queries."""
    base = defaults()
    truth = mathematics(base)
    assert truth['ids'] == [97,98] and truth['targets'] == [98,512]
    assert truth['validCount'] == 2 and truth['V'] == 3
    alpha = D(1)/D(5).sqrt()
    assert abs(truth['ln1'][0]['values'][0].value-alpha) < D('1e-115')
    c = trigonometry(1)['cos'].value
    r = (D(2).sqrt()*alpha*alpha*(1+c)).exp()
    d = (r-1)/(r+1)
    assert abs(truth['attention'][1][0].value-1/(1+r)) < D('1e-115')
    assert abs(truth['mixtures'][1][0].value+alpha*d) < D('1e-115')
    for patch, logits, partition in [({'merges':1}, [D('.5'),D('.5'),D(0),D(0)], 2*D('.5').exp()+2),
                                    ({'text':'abab','merges':2}, [D(1),D(1),D(0),D(0),D(0)], 2*D(1).exp()+3)]:
        transfer = mathematics(base | patch)
        assert [z.value for z in transfer['logits'][0]] == logits
        assert abs(transfer['perplexity'].value-partition) < D('1e-114')
    for budget, ids in [(1,[256,256,256,512]),(2,[257,256,512])]:
        assert tokenize([97,98,97,98,97,98],budget)['ids'] == ids
    for state, code in [(base|{'text':''},'UNAVAILABLE'), (base|{'text':'bbbbbb','merges':2},'UNSUPPORTED_SIZE'),
                        (base|{'text':'🦊🦊'},'UNSUPPORTED_SIZE'), (base|{'text':'ééé'},'UNAVAILABLE'),
                        (base|{'text':'\ud800'},'INVALID_INPUT'), (base|{'text':'aaaaaa\ud800'},'UNSUPPORTED_SIZE')]:
        try:
            mathematics(state)
        except Fault as error:
            assert error.code == code
        else:
            raise AssertionError(code)
    expected = mathematics(base)['meanNLL'].value
    with localcontext() as ctx:
        ctx.prec = 7
        assert mathematics(base)['meanNLL'].value == expected
    assert trigonometry(0)['cos'].envelope()['error'] != '0'


def _tokenizer_record(state):
    """Load ONLY the earlier independent native-codec/Counter authority.

    Temporarily bind its bare independent imports to absolute sibling files;
    neither cwd modules nor any production/canonical helper supply answers.
    """
    import importlib.util
    import sys
    root = Path(__file__).resolve().parents[1] / 'p09'
    names = ('utf8_authority', 'bpe_authority', '_iv43_p09_independent')
    missing = object()
    previous = {name: sys.modules.get(name, missing) for name in names}
    try:
        for name, filename in zip(names, ('utf8_authority.py', 'bpe_authority.py', 'iv39_integer.py')):
            spec = importlib.util.spec_from_file_location(name, root / filename)
            module = importlib.util.module_from_spec(spec)
            sys.modules[name] = module
            spec.loader.exec_module(module)
        return module.expectation(dict(corpus='abab', text=state['text'], merges=int(state['merges']), eos=1))
    finally:
        for name in names:
            if previous[name] is missing:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = previous[name]


def flatten(values):
    if isinstance(values, (list, tuple)):
        return [item for value in values for item in flatten(value)]
    return [values]


def encode(value):
    if isinstance(value, Scalar):
        return value.envelope()
    if isinstance(value, dict):
        return {key: encode(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [encode(item) for item in value]
    return value


def winner(truth, position, kind):
    logits = truth['logits'][position]
    ideal = max(range(truth['V']), key=lambda c: (logits[c].value, -c))
    separated = ideal if all(ideal == c or logits[ideal].interval.lo > logits[c].interval.hi for c in range(truth['V'])) else -1
    return dict(winner=dict(position=position, kind=kind, separated=separated))


@precision
def expectation(state):
    """Owner-adopted FULL numeric/ordered-tensor/text V5 projection.

    Labels/equations/explanations are separately reviewed prose. This matches
    the established p10a numeric() contract, not a production math import.
    """
    m = mathematics(state)
    s, T, V = m['rawState'], m['validCount'], m['V']
    tok = _tokenizer_record(s)
    records, tensors = [], []

    def step(identifier, inputs, outputs):
        records.append(dict(id=identifier, inputs=inputs, outputs=outputs))

    def tensor(identifier, shape, axes, values, provenance, dtype='float64'):
        tensors.append(dict(id=identifier, shape=shape, axes=axes, dtype=dtype,
                            values=flatten(values), provenance=provenance, precision=0 if dtype == 'int32' else 8))

    def integer(identifier, axis, values, provenance):
        tensor(identifier, [len(values)], [axis], values, provenance, 'int32')

    def norm_steps(prefix, source, rows):
        for t, row in enumerate(rows):
            stats = row['statistics']
            step(f'{prefix}_{t}_statistics', dict(x0=source[t][0], x1=source[t][1], epsilon=1), stats)
            for d in range(2):
                step(f'{prefix}_{t}_feature_{d}', dict(d=d, source=stats[f'centered{d}'], denominator=stats['denominator'], gamma=1, beta=0),
                     dict(normalized=row['normalized'][d], scaled=row['scaled'][d], value=row['values'][d]))

    step('setup', m['state'], dict(utf16Units=len(s['text']), byteBound=6, eos=1, corpusUnits=4))
    for record in tok['steps']:
        step('tokenizer_'+record['id'], record['inputs'], record['outputs'])
    step('class_map', dict(actualMerges=int(s['merges']), vocabularyItems=257+int(s['merges'])),
         dict(classCount=V, **{f'id{c}': token for c, token in enumerate(PUBLIC[:V])}))
    for t, token in enumerate(m['ids']):
        step(f'input_{t}', dict(t=t, inputID=token), dict(inputRow=PUBLIC.index(token), x0=m['X'][t][0], x1=m['X'][t][1]))
    norm_steps('ln1', m['X'], m['ln1'])
    q = m['projection']
    # Literal inherited OUTPUT_HEAD_DEFAULTS insertion order, active overrides.
    hs = dict(B=1,T=T,H=1,Dk=2,Dv=2,
              x000=1,x001=0,x010=0,x011=1,x020=1,x021=1,
              x100=1,x101=1,x110=-1,x111=0,x120=0,x121=2,
              wq000=1,wq001=0,wq010=0,wq011=1,wq100=0,wq101=1,wq110=1,wq111=0,
              wk000=1,wk001=0,wk010=0,wk011=1,wk100=0,wk101=1,wk110=1,wk111=0,
              wv000=1,wv001=0,wv010=0,wv011=1,wv100=0,wv101=1,wv110=1,wv111=0,
              mode=1,valid0=1,valid1=1,valid2=1,shift=0,
              wo000=1,wo001=0,wo010=0,wo011=1,wo100=1,wo101=-1,wo110=0,wo111=.5)
    for t in range(T):
        for d in range(2):
            hs[f'x0{t}{d}'] = q[t][d]
    step('heads_setup', hs, dict(B=1,T=T,D=2,H=1,Dk=2,Dv=2))
    for name in ('Q','K','V'):
        for t in range(T):
            for f in range(2):
                w0,w1 = int(f == 0),int(f == 1)
                step(f'heads_project_{name}_0_{t}_0_{f}', dict(b=0,t=t,h=0,f=f,x0=q[t][0],x1=q[t][1],w0=w0,w1=w1),
                     dict(product0=q[t][0] if w0 else 0,product1=q[t][1] if w1 else 0,value=q[t][f]))
    for name in ('Q','K','V'):
        step(f'heads_reshape_{name}', dict(B=1,T=T,H=1,F=2,features=2,elements=2*T), dict(elements=2*T))
        for t in range(T):
            for f in range(2):
                step(f'heads_permute_{name}_0_0_{t}_{f}', dict(b=0,h=0,t=t,f=f,feature=f,sourceOffset=2*t+f,destinationOffset=2*t+f,sourceValue=q[t][f]), dict(value=q[t][f]))
    for name in ('Q','K'):
        for t in range(T):
            cs, products, rotated = m['trig'][t], m['rotationProducts'][t], m['rotated'][t]
            step(f'rope_{name}_{t}', dict(t=t,x0=q[t][0],x1=q[t][1],base=10000,exponent=0),
                 dict(frequency=1,angle=t,cos=cs['cos'],sin=cs['sin'],
                      product0=products[0],product1=products[1],product2=products[2],product3=products[3],rotated0=rotated[0],rotated1=rotated[1]))
    for i in range(T):
        for j in range(T):
            qi,kj = m['rotated'][i],m['rotated'][j]
            step(f'heads_score_0_0_{i}_{j}', dict(b=0,h=0,i=i,j=j,Dk=2,divisor=Scalar(2).library('sqrt'),q0=qi[0],k0=kj[0],q1=qi[1],k1=kj[1]),
                 dict(product0=qi[0]*kj[0],product1=qi[1]*kj[1],raw=m['raw'][i][j],score=m['scores'][i][j]))
    for i in range(T):
        dist = distribution(m['scores'][i][:i+1])
        inputs = dict(b=0,h=0,i=i,mode=1,shift=0)
        inputs.update({f'score{j}': value for j,value in enumerate(m['scores'][i])})
        inputs.update({f'allowed{j}': int(j <= i) for j in range(T)})
        outputs = dict(max=dist['maximum'],denominator=dist['denominator'])
        outputs.update({f'shifted{j}': value for j,value in enumerate(dist['shifted'])})
        outputs.update({f'term{j}': dist['terms'][j] if j <= i else 0 for j in range(T)})
        outputs.update({f'p{j}': m['attention'][i][j] if j <= i else 0 for j in range(T)})
        step(f'heads_row_0_0_{i}', inputs, outputs)
    for i in range(T):
        for f in range(2):
            inputs, products, running = dict(b=0,h=0,i=i,f=f), {}, {}
            total = Scalar(0)
            for j in range(T):
                inputs[f'p{j}'],inputs[f'v{j}'] = m['attention'][i][j],q[j][f]
                product = m['weighted'][i][f][j]
                products[f'product{j}'] = product if j <= i else 0
                total = total+product
                running[f'running{j}'] = total
            step(f'heads_head_mix_0_0_{i}_{f}', inputs, dict(**products,**running,value=m['mixtures'][i][f]))
    for t in range(T):
        for f in range(2):
            value = m['mixtures'][t][f]
            step(f'heads_concat_0_{t}_0_{f}',dict(b=0,t=t,h=0,f=f,concatFeature=f,sourceOffset=2*t+f,destinationOffset=2*t+f,sourceValue=value),dict(value=value))
    for t in range(T):
        for d in range(2):
            c0,c1 = m['mixtures'][t]
            p0,p1 = (c0,0) if d == 0 else (0,c1)
            step(f'heads_output_0_{t}_{d}',dict(b=0,t=t,d=d,c0=c0,w0=int(d==0),c1=c1,w1=int(d==1)),
                 dict(product0=p0,product1=p1,running0=p0,running1=m['mixtures'][t][d],value=m['mixtures'][t][d]))
    for t in range(T):
        for d in range(2):
            step(f'residual1_{t}_{d}',dict(t=t,d=d,left=m['X'][t][d],right=m['mixtures'][t][d]),dict(value=m['R1'][t][d]))
    norm_steps('ln2', m['R1'], m['ln2'])
    for t in range(T):
        n = m['ln2'][t]['values']
        for h in range(3):
            p0,p1 = (n[0],0) if h == 0 else (0,n[1]) if h == 1 else (0,0)
            pre = n[h] if h < 2 else 0
            step(f'ffn_hidden_0_{t}_{h}',dict(b=0,t=t,m=h,x0=n[0],x1=n[1],w0=int(h==0),w1=int(h==1),bias=0),dict(product0=p0,product1=p1,sum=pre,preactivation=pre))
    for t in range(T):
        for h in range(3):
            step(f'ffn_relu_0_{t}_{h}',dict(b=0,t=t,m=h,preactivation=m['ln2'][t]['values'][h] if h<2 else 0),dict(activation=m['hidden'][t][h] if h<2 else 0))
    for t in range(T):
        h0,h1,h2 = m['hidden'][t]
        for d in range(2):
            p0,p1 = (h0,0) if d == 0 else (0,h1)
            value = m['hidden'][t][d]
            step(f'ffn_output_0_{t}_{d}',dict(b=0,t=t,d=d,h0=h0,w0=int(d==0),h1=h1,w1=int(d==1),h2=0,w2=0,bias=0),
                 dict(product0=p0,product1=p1,product2=0,running0=p0,running1=value,running2=value,sum=value,value=value))
    for t in range(T):
        for d in range(2):
            step(f'residual2_{t}_{d}',dict(t=t,d=d,left=m['R1'][t][d],right=m['hidden'][t][d]),dict(value=m['Y'][t][d]))
    for t,row in enumerate(m['rows']):
        for c in range(V):
            p0,p1 = m['readoutProducts'][t][c]
            step(f'readout_{t}_{c}',dict(t=t,c=c,y0=m['Y'][t][0],u0=s[f'u0{c}'],y1=m['Y'][t][1],u1=s[f'u1{c}'],bias=s[f'b{c}']),dict(product0=p0,product1=p1,sum=p0+p1,logit=m['logits'][t][c]))
        zinputs = {f'z{c}': z for c,z in enumerate(row['logits'])}
        step(f'class_{t}_max',zinputs,dict(max=row['maximum']))
        for c in range(V):
            step(f'class_{t}_exp_{c}',dict(t=t,c=c,logit=row['logits'][c],max=row['maximum']),dict(shifted=row['shifted'][c],term=row['terms'][c]))
        outputs = {f'running{c}': pair[1] for c,pair in enumerate(row['sums'])}
        outputs.update(denominator=row['denominator'],logS=row['logDenominator'],lse=row['lse'])
        step(f'class_{t}_normalize',dict(**{f'term{c}': term for c,term in enumerate(row['terms'])},max=row['maximum']),outputs)
        for c in range(V):
            step(f'class_{t}_probability_{c}',dict(t=t,c=c,term=row['terms'][c],denominator=row['denominator']),dict(probability=row['probabilities'][c]))
        step(f'class_{t}_argmax',zinputs,dict(nextRow=winner(m,t,'row'),nextID=winner(m,t,'id'),nextProbability=winner(m,t,'probability')))
    running_loss = Scalar(0)
    for t,row in enumerate(m['rows']):
        target = row['targetRow']
        step(f'target_lookup_{t}',dict(t=t,targetID=m['targets'][t],V=V),dict(targetRow=target))
        step(f'loss_{t}',dict(t=t,targetID=m['targets'][t],targetRow=target,max=row['maximum'],targetLogit=row['logits'][target],logS=row['logDenominator'],probability=row['probabilities'][target]),
             dict(gap=row['maximum']-row['logits'][target],nll=row['nll']))
    for t,row in enumerate(m['rows']):
        before = running_loss
        running_loss = running_loss+row['nll']
        step(f'reduce_{t}',dict(t=t,previousLossSum=before,nll=row['nll']),dict(lossSum=running_loss))
    summary4 = dict(validCount=T,lossSum=m['lossSum'],meanNLL=m['meanNLL'],perplexity=m['perplexity'])
    step('reduction',dict(T=T,lossSum=m['lossSum']),summary4)
    for t,row in enumerate(m['rows']):
        for c in range(V):
            indicator = int(c == row['targetRow'])
            step(f'gradient_{t}_{c}',dict(t=t,c=c,targetRow=row['targetRow'],probability=row['probabilities'][c],T=T),dict(indicator=indicator,difference=row['probabilities'][c]-indicator,gradient=m['dLogits'][t][c]))
    for d in range(2):
        for c in range(V):
            inputs,outputs,total = dict(d=d,c=c),{},Scalar(0)
            for t in range(T):
                inputs[f'y{t}'],inputs[f'g{t}'] = m['Y'][t][d],m['dLogits'][t][c]
                product = m['gradientProducts'][d][c][t]
                total = total+product
                outputs[f'product{t}'],outputs[f'running{t}'] = product,total
            outputs['gradient'] = m['dU'][d][c]
            step(f'readout_gradient_{d}_{c}',inputs,outputs)
    for c in range(V):
        total,outputs = Scalar(0),{}
        for t in range(T):
            total = total+m['dLogits'][t][c]
            outputs[f'running{t}'] = total
        outputs['gradient'] = m['db'][c]
        step(f'bias_gradient_{c}',dict(c=c,**{f'g{t}':m['dLogits'][t][c] for t in range(T)}),outputs)
    step('finish',dict(contextLength=T,classCount=V),summary4)
    for item in tok['tensors']:
        tensors.append(dict(item,id='Tokenizer'+item['id']))
    _numeric_tensors(m, tensor, integer)
    integer('SequenceIDs','Sequence',m['tokenizer']['ids'],'Actual ranked BPE result with one final EOS; the first piece is given.')
    integer('TargetIDs','Position',m['targets'],'sequence[1:]; final EOS included exactly once as a scored continuation.')
    integer('TargetRows','Position',[r['targetRow'] for r in m['rows']],'Active compact class of each observed shifted target.')
    for identifier, vals, provenance in [
        ('TargetLogits',[r['logits'][r['targetRow']] for r in m['rows']],'Actual class logit gathered after computing the entire causal distribution.'),
        ('TargetProbability',[r['probabilities'][r['targetRow']] for r in m['rows']],'Actual target class probability; never rounded before loss computation.'),
        ('TargetGap',[r['maximum']-r['logits'][r['targetRow']] for r in m['rows']],'Saved max-targetLogit used in the factored NLL.'),
        ('NLL',[r['nll'] for r in m['rows']],'TargetGap+LogS for every shifted target, including EOS.'),
    ]:
        tensor(identifier,[T],['Position'],vals,provenance)
    tensor('dLogits',[T,V],['Position','Class'],m['dLogits'],'(P-oneHot(target))/T for the actual mean objective.')
    tensor('dU',[2,5],['D','ModelRow'],[row+[0]*(5-V) for row in m['dU']],'Conditional readout gradient sum_t Y[t,d]*dLogits[t,c]; inactive raw class columns have structural zero dependency.')
    tensor('db',[5],['ModelRow'],m['db']+[0]*(5-V),'Conditional readout bias gradient sum_t dLogits[t,c]; inactive raw biases have structural zero dependency.')
    outputs = dict(**summary4,classCount=V,actualMerges=int(s['merges']),contextLength=T,B=1,D=2,H=1,Dk=2,Dv=2,hiddenWidth=3,byteBound=6,
                   nextRow=winner(m,T-1,'row'),nextID=winner(m,T-1,'id'),nextProbability=winner(m,T-1,'probability'))
    for key in ('corpusBytes','byteCount','actualMerges','tokenCount','requestedMerges','corpusTokens','eos','byteBound','vocabularyItems','corpusEqual','equal'):
        outputs['tokenizer_'+key] = tok['outputs'][key]
    outputs.update({record['id']+'_'+key:value for record in records for key,value in record['outputs'].items()})
    texts = dict(input=s['text'],decoded=tok['texts']['decoded'],
                 objective='Conditional continuation through EOS given the first encoded piece; no probability for that first piece.',
                 gradientScope='Analytic readout U/bias derivatives with decoder features fixed; no embedding/full-block gradient, optimizer update or training.',
                 modelVocabulary=['0: a / ID97','1: b / ID98','2: EOS / ID512','3: ab / ID256','4: abab / ID257'])
    texts.update({'tokenizer_'+key:value for key,value in tok['texts'].items()})
    assert len(records) <= 287
    assert len(tensors) == (85,96,104)[int(s['merges'])]
    return encode(dict(status='defined',outputs=outputs,steps=records,tensors=tensors,texts=texts))


def _numeric_tensors(m, tensor, integer):
    """Literal adopted tensor metadata; arithmetic values come only from math."""
    s,T,V = m['rawState'],m['validCount'],m['V']
    q,rows = m['projection'],m['rows']
    integer('AllClassIDs','ModelRow',list(PUBLIC),'Full compact model row map: a,b,EOS,ab,abab; public IDs are not storage offsets.')
    integer('ClassIDs','Class',list(PUBLIC[:V]),'Active prefix of the full model row map; V=3+merges.')
    tensor('E',[5,2],['ModelRow','D'],[[s[f'e{r}{d}'] for d in range(2)] for r in range(5)],'All ten validated editable embeddings, including EOS and inactive learned pieces.')
    tensor('U',[2,5],['D','ModelRow'],[[s[f'u{d}{c}'] for c in range(5)] for d in range(2)],'All ten validated editable readout weights; only the first V columns contribute logits.')
    tensor('Bias',[5],['ModelRow'],[s[f'b{c}'] for c in range(5)],'All five validated editable biases; inactive columns have no objective dependency.')
    integer('InputIDs','Position',m['ids'],'Observed public IDs supplied directly to the numeric kernel; active EOS is permitted.')
    integer('InputRows','Position',[PUBLIC.index(token) for token in m['ids']],'Compact model row gathered for each observed ID; never index by public ID512.')
    tensor('X',[1,T,2],['B','T','D'],m['X'],'Actual gathered E rows; B=1, token-major storage and D=2.')
    tensor('LN1',[1,T,2],['B','T','D'],q,'Per-token feature layer norm of X; population variance, gamma=(1,1), beta=(0,0), epsilon=1 inside sqrt.')
    suffix = ' Source is LN1; ProjectionQHeads and ProjectionKHeads are unrotated.'
    tensor('ProjectionX',[1,T,2],['B','T','D'],q,'Active token rows; D=2 input features always retained.'+suffix)
    for name,axis,provenance in [
        ('WQ','QueryFeature','Query columns packed by h*Dk+f from wq{d}{h}{f}.'),
        ('WK','KeyFeature','Key columns packed by h*Dk+f from wk{d}{h}{f}.'),
        ('WV','ValueFeature','Value columns packed by h*Dv+f from wv{d}{h}{f}.'),
    ]:
        tensor('Projection'+name,[2,2],['D',axis],[1,0,0,1],provenance+suffix)
    for name,axis,provenance in [
        ('Q','QueryFeature','XWQ; each packed coordinate has two products and one sum.'),
        ('K','KeyFeature','XWK; each packed coordinate has two products and one sum.'),
        ('V','ValueFeature','XWV; values are projected separately from queries and keys.'),
    ]:
        tensor('Projection'+name+'Concat',[1,T,2],['B','T',axis],q,provenance+suffix)
    for name in ('Q','K','V'):
        width = 'Dv' if name == 'V' else 'Dk'
        tensor('Projection'+name+'Split',[1,T,1,2],['B','T','H',width],q,f'{name}Concat reshaped without changing flat order; feature=h*F+f.'+suffix)
        tensor('Projection'+name+'Heads',[1,1,T,2],['B','H','T',width],q,f'{name}Split permuted by axes [0,2,1,3]; every copied source/destination offset is traced.'+suffix)
    for name in ('Q','K'):
        tensor('Rotated'+name+'Heads',[1,1,T,2],['B','H','T','Dk'],m['rotated'],f'Actual RoPE(Projection{name}Heads) supplied as attendHeads {name}Heads; original projection is retained separately.')
    tensor('RoPEAngles',[T],['Position'],list(range(T)),'Absolute position t times the single-pair frequency1, in radians.')
    tensor('RoPECos',[T],['Position'],[r['cos'] for r in m['trig']],'Stored cos(angle) used in the Q pair rotation; K uses the same angle.')
    tensor('RoPESin',[T],['Position'],[r['sin'] for r in m['trig']],'Stored sin(angle) used in the Q pair rotation; K uses the same angle.')
    suffix = ' QHeads=RotatedQHeads; KHeads=RotatedKHeads; VHeads=ProjectionVHeads.'
    shape,axes = [1,1,T,T],['B','H','Query','Key']
    tensor('Attentionraw',shape,axes,m['raw'],'Separate QHeads KHeads transpose products within every batch and head.'+suffix)
    tensor('Attentionscores',shape,axes,m['scores'],'raw/sqrt(Dk); the two-product order matches IV25 for H1,Dk2.'+suffix)
    tensor('Attentionallowed',shape,axes,[[j<=i for j in range(T)] for i in range(T)],'Causal and/or valid-key mask; shared validity across B and H; every query retained.'+suffix,'bool')
    tensor('Attentionlogits',shape,axes,m['scores'],'Finite score+shift, including forbidden cells; mask applied separately.'+suffix)
    tensor('Attentionprobabilities',shape,axes,[[p if j<=i else 0 for j,p in enumerate(row)] for i,row in enumerate(m['attention'])],'Stable allowed-key softmax for each B/H/query independently; forbidden probabilities exactly zero.'+suffix)
    tensor('AttentionOHeads',[1,1,T,2],['B','H','Query','Dv'],m['mixtures'],'Actual per-head P times VHeads; every product and running sum is traced.'+suffix)
    suffix = ' Source is AttentionOHeads; active WO is explicitly identity2.'
    tensor('AttentionC',[1,T,2],['B','T','JoinedValue'],m['mixtures'],'OHeads permuted to token-major order then joined by c=h*Dv+f; values unchanged.'+suffix)
    tensor('AttentionWO',[2,2],['JoinedValue','D'],[1,0,0,1],'wo{h}{f}{d} packed in h,f,d order, preserving parameter identity.'+suffix)
    tensor('AttentionOutput',[1,T,2],['B','T','D'],m['mixtures'],'Y=C WO, summing products in ascending joined-feature order from zero; no normalization.'+suffix)
    tensor('R1',[1,T,2],['B','T','D'],m['R1'],'Exact named-shape addition of X and AttentionOutput; no broadcasting.')
    n2 = [row['values'] for row in m['ln2']]
    tensor('LN2',[1,T,2],['B','T','D'],n2,'Per-token feature layer norm of R1; population variance, gamma=(1,1), beta=(0,0), epsilon=1 inside sqrt.')
    tensor('W1',[2,3],['D','HiddenFeature'],[1,0,0,0,1,0],'Shared input-to-hidden weights, f1{d}{m}; M=3 hidden features.')
    tensor('b1',[3],['HiddenFeature'],[0,0,0],'Shared hidden bias, added after the two products.')
    tensor('Z',[1,T,3],['B','T','HiddenFeature'],[row+[0] for row in n2],'Hidden preactivations X W1+b1; no batch or token mixing.')
    tensor('Hidden',[1,T,3],['B','T','HiddenFeature'],[[row[0],row[1],0] for row in m['hidden']],'ReLU(Z)=max(0,Z), before the second affine layer.')
    tensor('W2',[3,2],['HiddenFeature','D'],[1,0,0,1,0,0],'Shared hidden-to-output weights, f2{m}{d}.')
    tensor('b2',[2],['D'],[0,0],'Shared output bias, added after all three running sums.')
    tensor('F',[1,T,2],['B','T','D'],[row[:2] for row in m['hidden']],'ReLU(X W1+b1) W2+b2, independently per token with shared parameters.')
    tensor('Y',[1,T,2],['B','T','D'],m['Y'],'Exact named-shape addition of R1 and F; no broadcasting.')
    for identifier,shape,axes,data,provenance in [
        ('Logits',[T,V],['Position','Class'],m['logits'],'Final Y times the active U prefix, then active Bias; targets are not operands.'),
        ('Max',[T],['Position'],[r['maximum'] for r in rows],'Maximum computed active class logit at each position.'),
        ('Shifted',[T,V],['Position','Class'],[r['shifted'] for r in rows],'Computed class logit minus its saved row maximum.'),
        ('Terms',[T,V],['Position','Class'],[r['terms'] for r in rows],'Actual exp(Shifted) before left-to-right class summation.'),
        ('Denominator',[T],['Position'],[r['denominator'] for r in rows],'Shifted exponential sum from zero in ascending compact class order.'),
        ('LogS',[T],['Position'],[r['logDenominator'] for r in rows],'ln(Denominator), saved for factored NLL.'),
        ('LSE',[T],['Position'],[r['lse'] for r in rows],'Max+LogS; saved evidence, not subtracted from target logits to compute NLL.'),
        ('P',[T,V],['Position','Class'],[r['probabilities'] for r in rows],'Terms/Denominator for real active classes only; no inactive-class probabilities.'),
    ]:
        tensor(identifier,shape,axes,data,provenance)
    integer('NextRows','Position',[winner(m,t,'row') for t in range(T)],'Highest computed logit; exact ties keep the smallest compact class.')
    integer('NextIDs','Position',[winner(m,t,'id') for t in range(T)],'Public ID mapped from each computed-logit winner.')
    tensor('NextProbability',[T],['Position'],[winner(m,t,'probability') for t in range(T)],'Stored class probability of the computed-logit winner; never fed back as an observed input.')
