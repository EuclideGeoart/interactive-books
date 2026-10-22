"""Independent IV52 mathematics and RN witness; SOURCE ONLY, entirely UNRUN.

FIRST derivation is in B_MATH_REVIEW.md, saved before new A/B source reads.
Only old independent p12/p11/p10/p09 authorities are loaded. No producer,
canonical reference, NumPy, TS parser, fixture generator or implicit check leaf.
These mechanisms issue semantic evidence only; no whole-public-record verdict.
"""
from decimal import Decimal as D, ROUND_FLOOR, ROUND_CEILING
from fractions import Fraction as Q
from pathlib import Path
import importlib.util
import math

_spec = importlib.util.spec_from_file_location(
    '_iv52_old_independent_cache',
    Path(__file__).resolve().parents[1] / 'p12/cache_authority.py')
_a = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_a)
_rn, _tiny = _a._rn, _a._tiny
Fault, require, exact = _a.Fault, _a.require, _a.exact
Scalar, precision = _tiny.Scalar, _tiny.precision
Graph = _a.Graph
PUBLIC = (97, 98, 512, 256, 257)
PARAMETERS = tuple(f'u{d}{c}' for d in range(2) for c in range(5)) + tuple(f'b{c}' for c in range(5))
FIELDS = ('docA', 'docB', 'merges', 'batchSize') + PARAMETERS + (
    'eta', 'optimizer', 'beta1', 'beta2', 'epsilon', 'mA0', 'mA1', 'mB0', 'mB1')
DEFAULT_STATE = dict(docA='a', docB='b', merges=0, batchSize=2,
    u00=1, u01=0, u02=0, u03=0, u04=0, u10=0, u11=1, u12=0, u13=0, u14=0,
    b0=0, b1=0, b2=0, b3=0, b4=0, eta=0.1, optimizer=0,
    beta1=0.9, beta2=0.999, epsilon=1e-8, mA0=1, mA1=1, mB0=1, mB1=1)
FIXED_EMBEDDINGS = dict(e00=1, e01=0, e10=0, e11=1, e20=0, e21=0,
                        e30=0.5, e31=0.5, e40=1, e41=1)
SEMANTIC_ONLY = 'Independent semantic evidence only; complete public binding is a separate obligation.'
H = Q(1, 2**12)
V3_R = Q(8192, 2**53)
V3_G = Q(32768, 2**53)


class SemanticFault(Fault):
    """Independent fault predicate; public prose is adopted separately."""
    def __init__(self, code, field, stage):
        super().__init__(code, field+': '+stage)
        self.field, self.stage = field, stage


def raw_state(state):
    """JSON analogue only; JS descriptor/prototype guards are not certified."""
    if type(state) is not dict:
        raise SemanticFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in state) or set(state) != set(FIELDS):
        raise SemanticFault('INVALID_INPUT', 'state', 'own-fields')
    for key in FIELDS[:2]:
        if type(state[key]) is not str:
            raise SemanticFault('INVALID_INPUT', key, 'string-type')
    raw = {key: state[key] for key in FIELDS[:2]}
    for key in FIELDS[2:]:
        value = state[key]
        if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
            raise SemanticFault('NONFINITE', key, 'finite-number')
        if key in ('merges', 'batchSize', 'optimizer', 'mA0', 'mA1', 'mB0', 'mB1'):
            allowed = (0, 1, 2) if key == 'merges' else (1, 2) if key == 'batchSize' else (0, 1)
            valid = value in allowed
        elif key in PARAMETERS[:10]:
            valid = -2 <= value <= 2
        elif key in PARAMETERS[10:]:
            valid = -4 <= value <= 4
        elif key in ('beta1', 'beta2'):
            valid = 0 <= value < 1
        elif key == 'epsilon':
            valid = 1e-8 <= value <= 1
        else:
            valid = 0 <= value <= 1
        # Domain comparison precedes float conversion, including huge finite ints.
        if not valid:
            raise SemanticFault('INVALID_INPUT', key, 'numeric-domain')
        raw[key] = float(value)
    return raw


def document_truth(text, merges, field):
    """Native codec decides guards; old Counter BPE supplies complete evidence."""
    units = text.encode('utf-16-le', errors='surrogatepass')
    if len(units)//2 > 2:
        raise SemanticFault('UNSUPPORTED_SIZE', field, 'utf16-bound')
    try:
        decoded = units.decode('utf-16-le', errors='strict')
        storage = decoded.encode('utf-8', errors='strict')
    except (UnicodeDecodeError, UnicodeEncodeError) as error:
        raise SemanticFault('INVALID_INPUT', field, 'strict-surrogates') from error
    if len(storage) > 2:
        raise SemanticFault('UNSUPPORTED_SIZE', field, 'utf8-bound')
    if any(byte not in (97, 98) for byte in storage):
        raise SemanticFault('UNAVAILABLE', field, 'alphabet')
    if not storage:
        raise SemanticFault('UNAVAILABLE', field, 'empty')
    _, old = _a._old.tokenizer_record(dict(text=text, merges=int(merges)))
    content = list(_rn.tensor_values(old, 'TargetIDs'))
    exact(_rn.tensor_values(old, 'SourceBytes'), list(storage), field+'.native-byte-binding')
    require(len(content) in (1, 2) and all(token in PUBLIC[:3+int(merges)] and token != 512 for token in content),
            'Independent EOS-off tokenizer produced an invalid content stream.')
    return dict(text=text, bytes=list(storage), contentIDs=content, sequenceIDs=content+[512],
                inputIDs=content, targetIDs=(content+[512])[1:], oldRecord=old)


def prepare(state):
    raw = raw_state(state)
    docs = [document_truth(raw[key], raw['merges'], key) for key in FIELDS[:2]]
    active = list(PUBLIC[:3+int(raw['merges'])])
    rows = []
    N = 0
    for j in range(int(raw['batchSize'])):
        for t, (source, target) in enumerate(zip(docs[j]['inputIDs'], docs[j]['targetIDs'])):
            mask = int(raw[f'm{"AB"[j]}{t}'])
            N += mask
            rows.append(dict(doc=j, position=t, inputID=source, targetID=target,
                             targetRow=active.index(target), mask=mask, countRunning=N))
    if N == 0:
        raise SemanticFault('UNAVAILABLE', 'mask', 'all-masked')
    return dict(scope=SEMANTIC_ONLY, state=raw, documents=docs, activeIDs=active,
                rows=rows, validTargets=N)


def initial_parameters(raw):
    return dict(merges=raw['merges'], **FIXED_EMBEDDINGS, **{key: raw[key] for key in PARAMETERS})


def finite_features(features, count):
    require(type(features) is list and len(features) == count,
            'Expected one actual fixed-feature pair per selected real row.')
    out = []
    for row in features:
        require(type(row) is list and len(row) == 2, 'Fixed features must have explicit shape [Rows,2].')
        out.append([_tiny.number(value, 'fixed feature') for value in row])
    return out


@precision
def verify_old_forwards(prepared, fulls, memo=None):
    """All old frames, six-field prose and 57 tensors per isolated document.

    This consumes unscoped old records only. The public adapter must separately
    establish every scoped copy/provenance, alias, root inventory and ordering.
    """
    raw, docs = prepared['state'], prepared['documents']
    require(type(fulls) is list and len(fulls) == int(raw['batchSize']),
            'Exactly one old full forward is required per selected document.')
    memo = {} if memo is None else memo
    parameters, features, initial_rows = initial_parameters(raw), [], []
    for j, saved in enumerate(fulls):
        _a.verify_old_forward(parameters, docs[j]['inputIDs'], saved, memo)
        T, V = len(docs[j]['inputIDs']), len(prepared['activeIDs'])
        for step in saved['steps']:
            label, equation, explanation = _a.old_prose(step['id'], step['inputs'])
            exact(step, dict(id=step['id'], label=label, equation=equation,
                             explanation=explanation, inputs=step['inputs'], outputs=step['outputs']))
        def values(identifier):
            return _rn.tensor_values(saved, identifier)
        for t in range(T):
            features.append(values('Y')[2*t:2*t+2])
            initial_rows.append(dict(logits=values('Logits')[t*V:(t+1)*V],
                probabilities=values('P')[t*V:(t+1)*V], max=values('Max')[t], logS=values('LogS')[t],
                denominator=values('Denominator')[t], lse=values('LSE')[t],
                shifted=values('Shifted')[t*V:(t+1)*V], terms=values('Terms')[t*V:(t+1)*V]))
    return dict(features=finite_features(features, len(prepared['rows'])), before=initial_rows,
                fullForwardCalls=len(fulls), memo=memo)


def readout(g, features, theta, V, prefix):
    logits, products = [], []
    for c in range(V):
        stem = prefix+f'.class{c}'
        p0 = g.op(stem+'.product0', '*', features[0], theta[c])
        p1 = g.op(stem+'.product1', '*', features[1], theta[5+c])
        total = g.op(stem+'.sum', '+', p0, p1)
        logits.append(g.op(stem+'.logit', '+', total, theta[10+c]))
        products.append([p0, p1, total])
    dist = _a.distribution_graph(g, logits, prefix+'.distribution', True)
    return dict(logits=logits, products=products, **dist)


def row_loss(g, row, distribution, N, prefix):
    target = row['targetRow']
    gap = g.op(prefix+'.gap', '-', distribution['max'], distribution['logits'][target])
    nll = g.op(prefix+'.nll', '+', gap, distribution['logS'])
    weighted = g.op(prefix+'.weightedNLL', '*', row['mask'], nll)
    return dict(targetID=row['targetID'], targetRow=target, requestedMask=row['mask'],
                max=distribution['max'], targetLogit=distribution['logits'][target],
                probability=distribution['probabilities'][target], gap=gap, nll=nll,
                weightedNLL=weighted, denominator=N)


def reduce_losses(g, rows, N, prefix):
    total, running = g.scalar(0), []
    for i, row in enumerate(rows):
        total = g.op(prefix+f'.running{i}', '+', total, row['weightedNLL'])
        running.append(total)
    return dict(sum=total, running=running, mean=g.op(prefix+'.mean', '/', total, N))


def gradients(g, prepared, features, distributions):
    N, V = prepared['validTargets'], len(prepared['activeIDs'])
    row_gradients, row_evidence = [], []
    for i, (row, dist) in enumerate(zip(prepared['rows'], distributions)):
        values, evidence = [], []
        for c in range(5):
            if c < V:
                difference = g.op(f'gradient.row{i}.class{c}.difference', '-', dist['probabilities'][c], int(c == row['targetRow']))
                masked = g.op(f'gradient.row{i}.class{c}.masked', '*', row['mask'], difference)
                value = g.op(f'gradient.row{i}.class{c}.value', '/', masked, N)
                evidence.append(dict(active=1, probability=dist['probabilities'][c], indicator=int(c == row['targetRow']),
                                     difference=difference, masked=masked, value=value))
            else:
                value = g.scalar(0)
                evidence.append(dict(active=0, indicator=0, difference=g.scalar(0), masked=g.scalar(0), value=value))
            values.append(value)
        row_gradients.append(values)
        row_evidence.append(evidence)
    values, contractions = [], []
    for k, key in enumerate(PARAMETERS):
        c = k % 5
        running, products, sums = g.scalar(0), [], []
        for i, row_gradient in enumerate(row_gradients):
            product = (g.op(f'gradient.{key}.product{i}', '*', features[i][k//5], row_gradient[c])
                       if k < 10 else row_gradient[c])
            running = g.op(f'gradient.{key}.running{i}', '+', running, product)
            products.append(product)
            sums.append(running)
        values.append(running)
        contractions.append(dict(coordinate=key, products=products, running=sums, gradient=running))
    return dict(values=values, dU=[values[:5], values[5:10]], db=values[10:],
                rowGradients=row_gradients, rowEvidence=row_evidence, contractions=contractions)


def optimizer(g, raw, gradient):
    """One simultaneous step; separate real graph and exact-RN witness modes."""
    setup = dict(tOld=0, completedOld=0)
    if raw['optimizer'] == 1:
        one_minus_b1 = g.op('optimizer.oneMinusBeta1', '-', 1, raw['beta1'])
        one_minus_b2 = g.op('optimizer.oneMinusBeta2', '-', 1, raw['beta2'])
        # For the only IV52 timestep, beta**1 is the exact copy beta.
        power1, power2 = g.scalar(raw['beta1']), g.scalar(raw['beta2'])
        correction1 = g.op('optimizer.correction1', '-', 1, power1)
        correction2 = g.op('optimizer.correction2', '-', 1, power2)
        setup.update(tNew=1, oneMinusBeta1=one_minus_b1, oneMinusBeta2=one_minus_b2,
                     beta1Power=power1, beta2Power=power2, correction1=correction1, correction2=correction2)
    else:
        setup['tNew'] = 0
    theta, moments_m, moments_v, updates = [], [], [], []
    for k, key in enumerate(PARAMETERS):
        stem, old, grad = 'optimizer.'+key, raw[key], gradient[k]
        update = dict(coordinate=key, old=old, gradient=grad, mOld=0, vOld=0)
        if raw['optimizer'] == 1:
            decay_m = g.op(stem+'.decayM', '*', raw['beta1'], 0)
            new_m_part = g.op(stem+'.newMPart', '*', one_minus_b1, grad)
            m_new = g.op(stem+'.mNew', '+', decay_m, new_m_part)
            square = g.op(stem+'.square', '*', grad, grad)
            decay_v = g.op(stem+'.decayV', '*', raw['beta2'], 0)
            new_v_part = g.op(stem+'.newVPart', '*', one_minus_b2, square)
            v_new = g.op(stem+'.vNew', '+', decay_v, new_v_part)
            m_hat = g.op(stem+'.mHat', '/', m_new, correction1)
            v_hat = g.op(stem+'.vHat', '/', v_new, correction2)
            root = g.lib(stem+'.root', 'sqrt', v_hat)
            denominator = g.op(stem+'.denominator', '+', root, raw['epsilon'])
            normalized = g.op(stem+'.normalized', '/', m_hat, denominator)
            delta = g.op(stem+'.delta', '*', raw['eta'], normalized)
            update.update(decayM=decay_m, newMPart=new_m_part, mNew=m_new, square=square,
                decayV=decay_v, newVPart=new_v_part, vNew=v_new, mHat=m_hat, vHat=v_hat,
                root=root, denominator=denominator, normalized=normalized)
        else:
            m_new, v_new = g.scalar(0), g.scalar(0)
            delta = g.op(stem+'.delta', '*', raw['eta'], grad)
            update.update(mNew=m_new, vNew=v_new)
        value = g.op(stem+'.value', '-', old, delta)
        update.update(delta=delta, value=value)
        theta.append(value)
        moments_m.append(m_new)
        moments_v.append(v_new)
        updates.append(update)
    return dict(setup=setup, coordinates=updates, theta=theta, m=moments_m, v=moments_v,
                tAdam=setup['tNew'], completedUpdates=1)


def training_graph(prepared, features, before, graph):
    """Features/before must originate in the caller's old independent proof.

    No finite feature array alone certifies encoder provenance. This function
    checks numeric shape/coherence only; verify_old_forwards establishes origin.
    """
    raw, N, V = prepared['state'], prepared['validTargets'], len(prepared['activeIDs'])
    require(len(features) == len(before) == len(prepared['rows']), 'Training row counts differ.')
    before_losses = [row_loss(graph, row, dist, N, f'before.row{i}')
                     for i, (row, dist) in enumerate(zip(prepared['rows'], before))]
    before_reduction = reduce_losses(graph, before_losses, N, 'before.reduction')
    gradient = gradients(graph, prepared, features, before)
    update = optimizer(graph, raw, gradient['values'])
    after = [readout(graph, feature, update['theta'], V, f'after.row{i}') for i, feature in enumerate(features)]
    after_losses = [row_loss(graph, row, dist, N, f'after.row{i}.loss')
                    for i, (row, dist) in enumerate(zip(prepared['rows'], after))]
    after_reduction = reduce_losses(graph, after_losses, N, 'after.reduction')
    graph.finish()
    return dict(scope=SEMANTIC_ONLY, beforeLosses=before_losses, beforeReduction=before_reduction,
                gradient=gradient, update=update, after=after, afterLosses=after_losses,
                afterReduction=after_reduction, fullForwardCalls=int(raw['batchSize']), postReadoutRows=len(features),
                validTargets=N, graph=graph.nodes)


@precision
def mathematics(state):
    """Independent exact-real/interval evidence, never a public verified record."""
    prepared = prepare(state)
    features, before = [], []
    for doc in prepared['documents'][:int(prepared['state']['batchSize'])]:
        model = _tiny.forward(initial_parameters(prepared['state']), doc['inputIDs'])
        features.extend(model['Y'])
        for logits in model['logits']:
            distribution = _tiny.distribution(logits)
            before.append(dict(logits=logits, probabilities=distribution['probabilities'],
                               max=distribution['maximum'], logS=distribution['logDenominator']))
    return dict(prepared=prepared, features=features,
                result=training_graph(prepared, features, before, Graph()))


@precision
def verify_training_evidence(state, fulls, elementary_leaves):
    """Conditional primitive proof only; cannot issue a whole-record verdict."""
    prepared = prepare(state)
    old = verify_old_forwards(prepared, fulls)
    graph = Graph(elementary_leaves, old['memo'])
    result = training_graph(prepared, old['features'], old['before'], graph)
    return dict(prepared=prepared, old=old, result=result)


class RealInterval:
    """Exact rational interval for ideal fixed-stored-Y V3 mathematics.

    Basic operations add no binary64 error. Monotone elementary endpoints use
    correctly rounded Decimal120 results with outward neighbors. This ideal
    interval is separate from the witnessed Fraction RN graph being compared.
    """
    def __init__(self, lo, hi=None):
        self.lo, self.hi = Q(lo), Q(lo if hi is None else hi)
        require(self.lo <= self.hi, 'Reversed ideal interval.')

    @staticmethod
    def of(value):
        return value if isinstance(value, RealInterval) else RealInterval(Q.from_float(value) if type(value) is float else value)

    def __add__(self, other):
        other = self.of(other)
        return RealInterval(self.lo+other.lo, self.hi+other.hi)

    def __sub__(self, other):
        other = self.of(other)
        return RealInterval(self.lo-other.hi, self.hi-other.lo)

    def __mul__(self, other):
        other = self.of(other)
        values = [a*b for a in (self.lo, self.hi) for b in (other.lo, other.hi)]
        return RealInterval(min(values), max(values))

    def __truediv__(self, other):
        other = self.of(other)
        require(other.lo > 0 or other.hi < 0, 'Ideal denominator interval includes zero.')
        return self * RealInterval(1/other.hi, 1/other.lo)

    @precision
    def library(self, name):
        require(name in ('sqrt', 'exp', 'ln'), 'Unsupported ideal elementary function.')
        require(name != 'sqrt' or self.lo >= 0, 'Negative ideal sqrt.')
        require(name != 'ln' or self.lo > 0, 'Nonpositive ideal log.')
        lo = _tiny.directed(lambda: D(self.lo.numerator)/D(self.lo.denominator), ROUND_FLOOR)
        hi = _tiny.directed(lambda: D(self.hi.numerator)/D(self.hi.denominator), ROUND_CEILING)
        return RealInterval(Q(getattr(lo, name)().next_minus()), Q(getattr(hi, name)().next_plus()))

    def distance(self, value):
        value = Q.from_float(value) if type(value) is float else Q(value)
        return max(abs(value-self.lo), abs(value-self.hi))


def ideal_fixed_objective(prepared, features, theta):
    """Exact real extension at stored features, independent of producer loss."""
    N, V = prepared['validTargets'], len(prepared['activeIDs'])
    total, grads = RealInterval(0), [RealInterval(0) for _ in PARAMETERS]
    for row, feature in zip(prepared['rows'], features):
        y = [RealInterval.of(value) for value in feature]
        z = [y[0]*theta[c] + y[1]*theta[5+c] + theta[10+c] for c in range(V)]
        # Any fixed common shift is valid for the exact objective. Choosing an
        # interval endpoint avoids making an unproved ordering decision.
        shift = max(value.hi for value in z)
        terms = [(value-shift).library('exp') for value in z]
        den = RealInterval(0)
        for term in terms:
            den = den+term
        nll = (RealInterval(shift)-z[row['targetRow']])+den.library('ln')
        total = total+nll*row['mask']
        for c in range(V):
            delta = (terms[c]/den-int(c == row['targetRow']))*row['mask']/N
            for d in range(2):
                grads[5*d+c] = grads[5*d+c]+y[d]*delta
            grads[10+c] = grads[10+c]+delta
    return total/N, grads


def fixed_objective_graph(prepared, features, theta, graph, prefix):
    V, N = len(prepared['activeIDs']), prepared['validTargets']
    distributions = [readout(graph, feature, theta, V, prefix+f'.row{i}') for i, feature in enumerate(features)]
    losses = [row_loss(graph, row, dist, N, prefix+f'.row{i}.loss')
              for i, (row, dist) in enumerate(zip(prepared['rows'], distributions))]
    reduction = reduce_losses(graph, losses, N, prefix+'.reduction')
    return reduction['mean'], distributions


@precision
def verify_v3(state, fulls, coordinate, endpoints, analytic_gradient):
    """Predeclared owner-paper constants, independently audited before execution.

    Only default/dyadic-boundary centers, a/b one-byte batch2, N2, V3 or5.
    R=8192u, G=32768u; subtraction/division must fit the reserved R/h.
    All endpoint leaves are witnessed independently; no whole-record verdict.
    """
    prepared = prepare(state)
    raw = prepared['state']
    require(raw['docA'] == 'a' and raw['docB'] == 'b' and raw['merges'] in (0, 2) and raw['batchSize'] == 2,
            'V3 is predeclared only for a/b one-byte batch2 with V3 or5.')
    require(type(coordinate) is str and coordinate in PARAMETERS, 'V3 coordinate must name a readout parameter.')
    k = PARAMETERS.index(coordinate)
    boundary = 2 if k < 10 else 4
    require(raw[coordinate] in (DEFAULT_STATE[coordinate], -boundary, boundary) and
            all(raw[key] == 1 for key in ('mA0', 'mB0')),
            'V3 requires a selected default or dyadic raw-boundary center, with both real masks1.')
    require(type(endpoints) is dict and list(endpoints) == ['minus', 'plus'], 'V3 endpoint leaf inventory differs.')
    old = verify_old_forwards(prepared, fulls)
    features = old['features']
    require(all(abs(value) < 3 for row in features for value in row), 'Actual stored feature premise |Y|<3 failed.')
    theta = [raw[key] for key in PARAMETERS]
    x = _rn.fraction(theta[k])
    minus, plus = _rn.rn(x-H), _rn.rn(x+H)
    require(_rn.fraction(minus) == x-H and _rn.fraction(plus) == x+H,
            'V3 endpoint representation is not exact.')
    require(minus != plus and _rn.fraction(plus)-_rn.fraction(minus) == 2*H, 'Collapsed/asymmetric V3 endpoints.')
    observed, radius = [], []
    for label, point in (('minus', minus), ('plus', plus)):
        perturbed = list(theta)
        perturbed[k] = point
        graph = Graph(endpoints[label], old['memo'])
        loss, _ = fixed_objective_graph(prepared, features, perturbed, graph, label)
        graph.finish()
        ideal, _ = ideal_fixed_objective(prepared, features, perturbed)
        observed.append(loss)
        radius.append(ideal.distance(loss))
    require(max(radius) <= V3_R, 'V3 endpoint roundoff exceeds predeclared R; do not widen it.')
    # Bind the actual analytic value, rather than accepting any nearby derivative.
    analytic_graph = Graph({})
    computed = gradients(analytic_graph, prepared, features, old['before'])['values'][k]
    analytic_graph.finish()
    analytic = _tiny.number(analytic_gradient, 'analytic gradient')
    exact(analytic, computed, 'V3 exact RN analytic-gradient copy')
    _, ideal_gradient = ideal_fixed_objective(prepared, features, theta)
    analytic_roundoff = ideal_gradient[k].distance(analytic)
    require(analytic_roundoff <= V3_G, 'V3 analytic-gradient roundoff exceeds predeclared G.')
    difference = _rn.sub(observed[1], observed[0])
    central = _rn.div(difference, float(2*H))
    exact_numerator = _rn.fraction(observed[1])-_rn.fraction(observed[0])
    arithmetic_roundoff = abs(_rn.fraction(difference)-exact_numerator)/(2*H)
    arithmetic_roundoff += abs(_rn.fraction(central)-_rn.fraction(difference)/(2*H))
    require(arithmetic_roundoff <= V3_R/H, 'V3 quotient arithmetic exceeds its reserved R/h.')
    inactive = (k % 5) >= len(prepared['activeIDs'])
    M3 = Q(0) if inactive else Q(27, 4) if k < 10 else Q(1, 4)
    bound = M3*H*H/6 + 2*V3_R/H + V3_G
    discrepancy = abs(_rn.fraction(central)-_rn.fraction(analytic))
    require(discrepancy <= bound, 'V3 discrepancy exceeds independently predeclared error budget.')
    return dict(scope='conditional-fixed-feature-V3-only', coordinate=coordinate, h=H, M3=M3,
                R=V3_R, G=V3_G, endpointRoundoff=radius, analyticRoundoff=analytic_roundoff,
                subtractionDivisionRoundoff=arithmetic_roundoff, central=central, analytic=analytic,
                discrepancy=discrepancy, bound=bound)


def source_self_check():
    """Explicit deferred leaf only; no old/new declared leaf runs on queries."""
    assert __debug__, 'Assertions must be enabled.'
    fixture = _rn.strict_json((Path(__file__).resolve().parents[2] / 'fixtures/p13/iv52.json').read_text(encoding='utf-8'))
    exact(fixture['defaultState'], DEFAULT_STATE)
    assert len(FIELDS) == 28 and len(PARAMETERS) == 15
    assert H == Q(1, 4096) and V3_R == Q(1, 2**40) and V3_G == Q(1, 2**38)
    for case in fixture['tokenCases']:
        m = prepare(DEFAULT_STATE | case['patch'])
        exact([doc['sequenceIDs'] for doc in m['documents']], case['sequences'], case['id'])
        exact(m['validTargets'], case['N'], case['id']+'.count')
        exact([row['mask'] for row in m['rows']], case['realMasks'], case['id']+'.realMasks')
    for case in fixture['semanticFaults']:
        try:
            prepare(DEFAULT_STATE | case['patch'])
        except SemanticFault as error:
            exact([error.code, error.field, error.stage], case['expect'], case['id'])
        else:
            raise AssertionError('Expected independent semantic fault '+case['id'])
    for key in FIELDS[2:]:
        for bad in (True, None, '1', [], {}, float('inf'), float('nan')):
            try:
                raw_state(DEFAULT_STATE | {key: bad})
            except SemanticFault as error:
                assert (error.code, error.field, error.stage) == ('NONFINITE', key, 'finite-number')
            else:
                raise AssertionError('Nonnumeric/nonfinite accepted: '+key)
        try:
            raw_state(DEFAULT_STATE | {key: 10**400})
        except SemanticFault as error:
            assert (error.code, error.field, error.stage) == ('INVALID_INPUT', key, 'numeric-domain')
        else:
            raise AssertionError('Huge finite integer accepted: '+key)
    # A hand dyadic SGD step checks simultaneous parameters and detached arrays.
    raw = raw_state(DEFAULT_STATE | {'eta': 0.5})
    gradient = [0.25]*15
    graph = Graph({})
    updated = optimizer(graph, raw, gradient)
    graph.finish()
    exact(updated['theta'], [raw[key]-0.125 for key in PARAMETERS])
    exact(updated['m'], [0]*15)
    exact(updated['v'], [0]*15)
    assert updated['tAdam'] == 0 and updated['completedUpdates'] == 1
    exact(gradient, [0.25]*15)
    # beta0 makes first m=2,v=4,root=2 exactly; epsilon1 is outside sqrt.
    raw = raw_state(DEFAULT_STATE | {'optimizer': 1, 'beta1': 0, 'beta2': 0, 'epsilon': 1, 'eta': 0.5})
    leaves = {'optimizer.'+key+'.root': 2 for key in PARAMETERS}
    graph = Graph(leaves)
    updated = optimizer(graph, raw, [2]*15)
    graph.finish()
    exact(updated['m'], [2]*15)
    exact(updated['v'], [4]*15)
    exact(updated['theta'], [_rn.sub(raw[key], _rn.rn(Q(1, 3))) for key in PARAMETERS])
    assert updated['tAdam'] == updated['completedUpdates'] == 1
    # No actual record is generated or imported for these explicit check leaves.
    interval = RealInterval(Q(1, 3))
    assert (interval+interval).lo == Q(2, 3)
    assert (interval*3).lo == 1
    assert Q(2291, 405) > Q(11, 2)
    assert Q(1, 8) > Q(1, 16)


@precision
def anchor_intervals():
    """Hand algebra evaluated only on explicit invocation; no expected floats."""
    one = RealInterval(1)
    alpha = one/RealInterval(5).library('sqrt')
    d = alpha+Q(1, 2)
    r = d/(one+d*d).library('sqrt')
    A = one+alpha+r
    Z = A.library('exp')+(RealInterval(0)-alpha).library('exp')+one
    p, q, s = A.library('exp')/Z, (RealInterval(0)-alpha).library('exp')/Z, one/Z
    G, J = (A*p-alpha*q)/2, (p+q)/2
    Hgrad, K = (A*q-alpha*p)/2, (A-alpha)*(s-one)/2
    zero = RealInterval(0)
    return dict(alpha=alpha, A=A, features=[[A, zero-alpha], [zero-alpha, A]],
                mean=Z.library('ln'), gradient=[G, Hgrad, K, zero, zero, Hgrad, G, K, zero, zero, J, J, s-one, zero, zero])


@precision
def check_analytic_anchors():
    """Deferred independent real anchors and exact counterexample obligations."""
    assert __debug__, 'Assertions must be enabled.'
    anchor = anchor_intervals()
    model = mathematics(DEFAULT_STATE)
    def contains(scalar, ideal):
        # The old graph's binary64 enclosure must include this independent
        # rational/Decimal real anchor, not merely agree at a rounded center.
        lo = _tiny.directed(lambda: D(ideal.lo.numerator)/D(ideal.lo.denominator), ROUND_FLOOR)
        hi = _tiny.directed(lambda: D(ideal.hi.numerator)/D(ideal.hi.denominator), ROUND_CEILING)
        assert scalar.interval.lo <= lo <= hi <= scalar.interval.hi
    contains(model['result']['beforeReduction']['mean'], anchor['mean'])
    for actual_row, expected_row in zip(model['features'], anchor['features']):
        for actual, expected in zip(actual_row, expected_row):
            contains(actual, expected)
    for actual, expected in zip(model['result']['gradient']['values'], anchor['gradient']):
        contains(actual, expected)
    fixture = _rn.strict_json((Path(__file__).resolve().parents[2] / 'fixtures/p13/iv52.json').read_text(encoding='utf-8'))
    mean_case = mathematics(DEFAULT_STATE | fixture['meanOfMeansCounterexample']['patch'])
    losses = mean_case['result']['beforeLosses']
    doc_mean = (losses[0]['nll']+(losses[1]['nll']+losses[2]['nll'])/2)/2
    difference = doc_mean-mean_case['result']['beforeReduction']['mean']
    contains(difference, RealInterval(Q(1, 6)))
    increase = mathematics(DEFAULT_STATE | fixture['lossIncreaseCounterexample']['patch'])['result']
    assert increase['afterReduction']['mean'].interval.lo > increase['beforeReduction']['mean'].interval.hi
    assert increase['update']['theta'][11].interval.hi < -4
