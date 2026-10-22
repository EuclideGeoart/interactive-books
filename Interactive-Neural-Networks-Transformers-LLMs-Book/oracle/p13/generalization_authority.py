"""Independent IV54 Fraction/RN mechanisms. SOURCE ONLY; all execution UNRUN.

FIRST derivation precedes any new A/B read; see D_MATH_REVIEW.md. This small
closure deliberately avoids the old SignedGraph's transitive text-model imports.
Only fractions/math/struct are imported; no producer, canonical, NumPy or parser.
Whole verdicts additionally require complete public and endpoint binding below.
"""
from fractions import Fraction as Q
import math
import struct

FIELDS = ('capacity', 'updates', 'corrupt', 'eta')
COORDINATES = ('aPlus', 'aMinus', 'b')
DEFAULT_STATE = dict(capacity=1, updates=2, corrupt=0, eta=0.25)
H_STEP = Q(1, 4096)
SEMANTIC_ONLY = 'Independent primitive mechanism evidence; complete public binding required.'


class Fault(ValueError):
    """Only deliberately declared authority failures belong in the query catch."""
    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


class SemanticFault(Fault):
    def __init__(self, code, field, stage):
        super().__init__(code, field+': '+stage)
        self.field, self.stage = field, stage


def require(condition, reason, code='INVALID_WITNESS'):
    if not condition:
        raise Fault(code, reason)


def finite(value, field):
    if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
        raise SemanticFault('NONFINITE', field, 'finite-number')
    return value


def raw_state(state):
    """JSON analogue; JS prototype/symbol/descriptor guards need owner test source."""
    if type(state) is not dict:
        raise SemanticFault('INVALID_INPUT', 'state', 'plain-object')
    if any(type(key) is not str for key in state) or set(state) != set(FIELDS):
        raise SemanticFault('INVALID_INPUT', 'state', 'own-fields')
    raw = {key: state[key] for key in FIELDS}
    for key in FIELDS:  # ALL actual finite-number checks before ANY domain.
        finite(raw[key], key)
    for key in FIELDS[:3]:
        high = 3 if key == 'updates' else 1
        value = raw[key]
        if not (0 <= value <= high and (type(value) is int or value.is_integer())):
            raise SemanticFault('INVALID_INPUT', key, 'integer-domain')
    # Huge finite Python ints are domain-checked before float conversion.
    if not 0 <= raw['eta'] <= 2:
        raise SemanticFault('INVALID_INPUT', 'eta', 'numeric-domain')
    return dict(capacity=int(raw['capacity']), updates=int(raw['updates']),
                corrupt=int(raw['corrupt']), eta=float(raw['eta']))


def binary64(value, field='scalar'):
    finite(value, field)
    if type(value) is int:
        require(abs(value) <= ((1 << 53)-1) << 971, field+': outside finite binary64.')
        converted = float(value)
        require(converted == value, field+': integer must be exactly binary64 representable.')
        return converted
    return value


def word(value):
    return struct.pack('>d', binary64(value)).hex()


def fraction(value):
    return Q(*binary64(value).as_integer_ratio())


def power_two(exponent):
    return Q(1 << exponent) if exponent >= 0 else Q(1, 1 << -exponent)


def nearest_even(numerator, denominator):
    quotient, remainder = divmod(numerator, denominator)
    doubled = remainder << 1
    return quotient + int(doubled > denominator or (doubled == denominator and quotient & 1))


def rn(value, negative_zero=False):
    """Exact rational -> binary64 bits, including ties, gradual underflow, overflow.

    Integer comparisons choose the binade and significand; native floating
    arithmetic never computes the rounded answer. Overflow is a typed fault.
    """
    value = Q(value)
    negative = value < 0 or (value == 0 and negative_zero)
    magnitude = abs(value)
    sign = int(negative) << 63
    if magnitude == 0:
        bits = sign
    else:
        n, d = magnitude.numerator, magnitude.denominator
        exponent = n.bit_length()-d.bit_length()
        if magnitude < power_two(exponent):
            exponent -= 1
        if exponent < -1022:
            significand = nearest_even(n << 1074, d)
            bits = sign | significand  # 2^52 carries into the smallest normal.
        else:
            shift = 52-exponent
            significand = nearest_even(n << shift, d) if shift >= 0 else nearest_even(n, d << -shift)
            if significand == 1 << 53:
                significand >>= 1
                exponent += 1
            if exponent > 1023:
                raise SemanticFault('NONFINITE', 'primitive', 'binary64-overflow')
            bits = sign | ((exponent+1023) << 52) | (significand-(1 << 52))
    return struct.unpack('>d', bits.to_bytes(8, 'big'))[0]


def negative(value):
    return bool(struct.unpack('>Q', struct.pack('>d', binary64(value)))[0] >> 63)


def primitive(kind, left, right):
    a, b = binary64(left), binary64(right)
    qa, qb = fraction(a), fraction(b)
    require(kind in ('+', '-', '*', '/'), 'Unknown primitive kind.')
    require(kind != '/' or qb != 0, 'Zero primitive divisor.')
    if kind == '+':
        exact = qa+qb
    elif kind == '-':
        exact = qa-qb
    elif kind == '*':
        exact = qa*qb
    else:
        exact = qa/qb
    if kind in ('*', '/'):
        zero_sign = negative(a) != negative(b)
    else:
        # Opposite nonzero cancellation is +0 under RN; like-signed zeros keep sign.
        zero_sign = a == 0 and b == 0 and negative(a) and (negative(b) if kind == '+' else not negative(b))
    return rn(exact, zero_sign)


def bit_exact(actual, expected, path='record'):
    """Ordered plain-data comparison: float WORD roles versus integer VALUE roles."""
    if type(expected) is dict:
        require(type(actual) is dict and list(actual) == list(expected), path+': ordered fields differ.')
        for key in expected:
            bit_exact(actual[key], expected[key], path+'.'+key)
    elif type(expected) in (list, tuple):
        require(type(actual) is list and len(actual) == len(expected), path+': array shape differs.')
        for index, item in enumerate(expected):
            bit_exact(actual[index], item, path+f'[{index}]')
    elif type(expected) is float:
        require(type(actual) in (int, float), path+': finite numeric float role required.')
        require(word(actual) == word(expected), path+': binary64 word differs.')
    elif type(expected) is int:
        require(type(actual) in (int, float) and actual == expected, path+': integer value differs.')
    else:
        require(type(actual) is type(expected) and actual == expected, path+': literal differs.')


class SignedGraph:
    """Small independent primitive ledger; no elementary-library leaves needed."""
    def __init__(self):
        self.operations = []
        self.identifiers = set()

    def save(self, identifier, kind, inputs, output):
        require(identifier not in self.identifiers, 'Repeated primitive identifier '+identifier)
        self.identifiers.add(identifier)
        self.operations.append(dict(id=identifier, kind=kind, inputs=inputs, output=output))
        return output

    def op(self, identifier, kind, left, right):
        a, b = binary64(left), binary64(right)
        return self.save(identifier, kind, [a, b], primitive(kind, a, b))

    def absolute(self, identifier, value):
        a = binary64(value)
        return self.save(identifier, 'abs', [a], rn(abs(fraction(a))))

    def relu(self, identifier, value):
        a = binary64(value)
        require(a != 0, 'Fixed-input ReLU requires nonzero x, with no mixed-zero max tie.')
        return self.save(identifier, 'max', [0.0, a], a if a > 0 else 0.0)

    def sum(self, identifier, values):
        total, partials = 0.0, []
        for index, value in enumerate(values):
            total = self.op(identifier+f'.add{index}', '+', total, value)
            partials.append(total)
        return total, partials

    def mean(self, identifier, values):
        total, partials = self.sum(identifier, values)
        return dict(values=list(values), initial=0.0, partials=partials, total=total,
                    count=len(values), divisor=float(len(values)),
                    mean=self.op(identifier+'.divide', '/', total, float(len(values))))


def dataset(corrupt, graph):
    rows = []
    for index, x in enumerate((-1.0, -0.5, 0.5, 1.0, -0.75, -0.25, 0.25, 0.75)):
        stem = f'data.{index}'
        negated = graph.op(stem+'.negate', '*', -1.0, x)
        plus = graph.relu(stem+'.plus', x)
        minus = graph.relu(stem+'.minus', negated)
        clean = graph.absolute(stem+'.target', x)
        observed = 1.5 if index == 0 and corrupt == 1 else clean
        rows.append(dict(index=index, split=0 if index < 4 else 1, x=x, negated=negated,
                         phiPlus=plus, phiMinus=minus, cleanTarget=clean, observedTarget=observed))
    return rows


def half_loss(graph, prefix, prediction, target):
    error = graph.op(prefix+'.error', '-', prediction, target)
    square = graph.op(prefix+'.square', '*', error, error)
    half = graph.op(prefix+'.half', '/', square, 2.0)
    return dict(target=target, error=error, square=square, divisor=2.0, halfLoss=half)


def evaluate(theta, rows, graph, prefix):
    """Full independent stage at one saved theta; no state/control clipping."""
    require(type(theta) is list and len(theta) == 3, 'Theta requires three coordinates.')
    theta = [binary64(value, 'theta') for value in theta]
    require(type(rows) is list and len(rows) == 8, 'Expected the eight authored data rows.')
    samples = []
    for index, row in enumerate(rows):
        stem = prefix+f'.sample{index}'
        p = graph.op(stem+'.plusProduct', '*', theta[0], row['phiPlus'])
        m = graph.op(stem+'.minusProduct', '*', theta[1], row['phiMinus'])
        summed = graph.op(stem+'.featureSum', '+', p, m)
        prediction = graph.op(stem+'.bias', '+', summed, theta[2])
        observed = half_loss(graph, stem+'.observed', prediction, row['observedTarget']) if index < 4 else None
        clean = half_loss(graph, stem+'.clean', prediction, row['cleanTarget'])
        samples.append(dict(index=index, plusProduct=p, minusProduct=m, featureSum=summed,
                            prediction=prediction, observed=observed, clean=clean))
    observed_mean = graph.mean(prefix+'.observedMean', [item['observed']['halfLoss'] for item in samples[:4]])
    clean_mean = graph.mean(prefix+'.cleanMean', [item['clean']['halfLoss'] for item in samples[:4]])
    validation_losses = [item['clean']['halfLoss'] for item in samples[4:]]
    validation_mean = graph.mean(prefix+'.validationMean', validation_losses)
    contractions = []
    for coordinate in range(3):
        stem = prefix+f'.gradient{coordinate}'
        products = []
        for index in range(4):
            error = samples[index]['observed']['error']
            if coordinate < 2:
                feature = rows[index]['phiPlus' if coordinate == 0 else 'phiMinus']
                products.append(graph.op(stem+f'.product{index}', '*', feature, error))
            else:
                products.append(error)  # Actual direct bias sum; no invented 1*error.
        contractions.append(graph.mean(stem, products))
    omissions = []
    for omitted in range(4):
        included = [index for index in range(4) if index != omitted]
        mean = graph.mean(prefix+f'.omit{omitted}', [validation_losses[index] for index in included])
        omissions.append(dict(omitted=omitted, included=included, reduction=mean))
    low = high = omissions[0]['reduction']['mean']
    comparisons = []
    for index in range(1, 4):
        candidate = omissions[index]['reduction']['mean']
        less, greater = int(candidate < low), int(candidate > high)
        new_low, new_high = candidate if less else low, candidate if greater else high
        comparisons.append(dict(index=index, candidate=candidate, oldMinimum=low, oldMaximum=high,
                                less=less, greater=greater, minimum=new_low, maximum=new_high))
        low, high = new_low, new_high
    return dict(theta=list(theta), samples=samples, observedReduction=observed_mean,
                cleanReduction=clean_mean, validationReduction=validation_mean,
                contractions=contractions, gradient=[item['mean'] for item in contractions],
                omissions=omissions, rangeComparisons=comparisons, minimum=low, maximum=high)


def mechanisms(state):
    """Independent full arithmetic evidence, not an application public record."""
    raw = raw_state(state)
    graph = SignedGraph()
    rows = dataset(raw['corrupt'], graph)
    theta, stages, transitions = [0.0, 0.0, 0.0], [], []
    mask = [1, raw['capacity'], 1]
    for stage in range(raw['updates']+1):
        current = evaluate(theta, rows, graph, f'stage{stage}')
        effective = [current['gradient'][index] if mask[index] else 0.0 for index in range(3)]
        current.update(stage=stage, mask=list(mask), effective=effective)
        stages.append(current)
        if stage == raw['updates']:
            continue  # Final contractions are diagnostic, never an extra optimizer step.
        updates, next_theta = [], []
        for coordinate in range(3):
            stem = f'update{stage}.{coordinate}'
            delta = graph.op(stem+'.delta', '*', raw['eta'], effective[coordinate])
            proposed = graph.op(stem+'.proposed', '-', theta[coordinate], delta)
            committed = proposed if mask[coordinate] else 0.0
            updates.append(dict(coordinate=coordinate, old=theta[coordinate],
                                mathematical=current['gradient'][coordinate], effective=effective[coordinate],
                                enabled=mask[coordinate], eta=raw['eta'], delta=delta,
                                proposed=proposed, committed=committed))
            next_theta.append(committed)
        transitions.append(dict(stage=stage, old=list(theta), coordinates=updates, next=list(next_theta)))
        theta = next_theta  # Commit all coordinates together only after old-state arithmetic.
    count, updates = raw['updates']+1, raw['updates']
    work = dict(stageCount=count, forwardSampleEvaluations=8*count, featureMaps=8,
                gradientBatches=count, gradientRowContributions=4*count, optimizerBatches=updates,
                usedForUpdateRows=4*updates, storedCoordinateUpdateRecords=3*updates,
                enabledCoordinateUpdates=(2+raw['capacity'])*updates, omissionMeans=4*count)
    return dict(scope=SEMANTIC_ONLY, state=raw, rows=rows, stages=stages,
                transitions=transitions, work=work, operations=graph.operations)


def exact_quadratic(theta, corrupt):
    """Real quadratic and gradient, independent matrix identity at represented theta."""
    t = [fraction(value) for value in theta]
    h = ((Q(5,16),Q(0),Q(3,8)), (Q(0),Q(5,16),Q(3,8)), (Q(3,8),Q(3,8),Q(1)))
    c = (Q(5,16), Q(7 if corrupt else 5,16), Q(7,8) if corrupt else Q(3,4))
    ht = [sum((h[i][j]*t[j] for j in range(3)), Q(0)) for i in range(3)]
    gradient = [ht[i]-c[i] for i in range(3)]
    loss = sum((t[i]*ht[i]/2-c[i]*t[i] for i in range(3)), Q(15,32) if corrupt else Q(5,16))
    return loss, gradient


def central_mechanisms(state, stage, coordinate):
    """Prior-proof domain only; returns semantic evidence, NEVER a zero verdict.

    Whole public central root and actual helper endpoint/copy binding are a
    separate binding obligation. No arbitrary-eta diagnostic is silently frozen.
    """
    saved = mechanisms(state)
    raw = saved['state']
    require(raw['eta'] in (0.25, 2.0), 'Outside predeclared exact V3 eta domain.')
    require(type(stage) is int and 0 <= stage <= raw['updates'], 'Invalid saved stage.')
    require(type(coordinate) is int and coordinate in (0,1,2), 'Invalid coordinate.')
    require(coordinate != 1 or raw['capacity'] == 1, 'V3 excludes the frozen coordinate.')
    base = saved['stages'][stage]
    graph = SignedGraph()
    h = rn(H_STEP)
    plus, minus = list(base['theta']), list(base['theta'])
    plus[coordinate] = graph.op('endpoint.plus', '+', plus[coordinate], h)
    minus[coordinate] = graph.op('endpoint.minus', '-', minus[coordinate], h)
    expected_center = fraction(base['theta'][coordinate])
    require(fraction(plus[coordinate]) == expected_center+H_STEP and
            fraction(minus[coordinate]) == expected_center-H_STEP and plus[coordinate] != minus[coordinate],
            'Endpoints must be distinct exact symmetric perturbations.')
    plus_evaluation = evaluate(plus, saved['rows'], graph, 'plus')
    minus_evaluation = evaluate(minus, saved['rows'], graph, 'minus')
    numerator = graph.op('central.difference', '-', plus_evaluation['observedReduction']['mean'],
                         minus_evaluation['observedReduction']['mean'])
    denominator = graph.op('central.denominator', '*', 2.0, h)
    central = graph.op('central.divide', '/', numerator, denominator)
    return dict(scope=SEMANTIC_ONLY, state=raw, stage=stage, coordinate=coordinate, h=h,
                base=base, plusTheta=plus, minusTheta=minus,
                plusEvaluation=plus_evaluation, minusEvaluation=minus_evaluation,
                difference=numerator, denominator=denominator, central=central,
                gradient=base['gradient'][coordinate], operations=graph.operations)


def check_primitives():
    """Explicit terminal declaration; no imports/queries call it implicitly."""
    assert __debug__, 'Assertions must be enabled.'
    assert word(rn(Q(0))) == '0000000000000000'
    assert word(rn(Q(0), True)) == '8000000000000000'
    assert fraction(rn(Q(1)+power_two(-53))) == Q(1)  # Tie to even below odd successor.
    assert fraction(rn(Q(1)+3*power_two(-53))) == Q(1)+power_two(-51)
    assert word(rn(power_two(-1075))) == '0000000000000000'
    assert word(rn(-power_two(-1075))) == '8000000000000000'
    assert word(rn(3*power_two(-1075))) == '0000000000000002'
    assert word(rn(power_two(-1022)-power_two(-1075))) == '0010000000000000'
    for kind, a, b, hex_word in (
        ('+',-0.0,-0.0,'8000000000000000'), ('+',-0.0,0.0,'0000000000000000'),
        ('-',-0.0,0.0,'8000000000000000'), ('-',-0.0,-0.0,'0000000000000000'),
        ('-',1.0,1.0,'0000000000000000'), ('*',-0.0,2.0,'8000000000000000'),
        ('*',-0.0,-2.0,'0000000000000000'), ('/',0.0,-2.0,'8000000000000000')):
        assert word(primitive(kind,a,b)) == hex_word
    try:
        rn(power_two(1024))
    except SemanticFault as error:
        assert error.code == 'NONFINITE' and error.stage == 'binary64-overflow'
    else:
        raise AssertionError('Overflow must be classified.')
    for actual, expected in ((-0.0,0.0), (0, -0.0), (True,1), (True,1.0)):
        try:
            bit_exact(actual,expected)
        except Fault:
            pass
        else:
            raise AssertionError('Float word/discrete bool mutation accepted.')


def check_hand_anchors(fixture):
    """Parameterized hand JSON, no fixture generation or producer answer import."""
    assert __debug__, 'Assertions must be enabled.'
    initial = mechanisms(dict(capacity=1,updates=0,corrupt=0,eta=0.25))['stages'][0]
    assert fraction(initial['observedReduction']['mean']) == Q(fixture['initial']['cleanTrainHalfMSE'])
    assert fraction(initial['validationReduction']['mean']) == Q(fixture['initial']['validationHalfMSE'])
    for name in ('firstCleanFull','firstCleanRestricted','firstNoisyFull','overshoot'):
        item = fixture[name]
        stage = mechanisms(item['state'])['stages'][-1]
        assert [fraction(value) for value in stage['theta']] == [Q(value) for value in item['theta']]
        assert fraction(stage['observedReduction']['mean']) == Q(item['observedTrainHalfMSE'])
        assert fraction(stage['validationReduction']['mean']) == Q(item['validationHalfMSE'])
        if 'cleanTrainHalfMSE' in item:
            assert fraction(stage['cleanReduction']['mean']) == Q(item['cleanTrainHalfMSE'])
    saved = mechanisms(fixture['default'])
    final = saved['stages'][-1]
    item = fixture['defaultFinal']
    assert [fraction(value) for value in final['theta']] == [Q(value) for value in item['theta']]
    assert fraction(final['observedReduction']['mean']) == Q(item['observedTrainHalfMSE'])
    assert fraction(final['validationReduction']['mean']) == Q(item['validationHalfMSE'])
    bit_exact(saved['work'],item['work'])
    for stage in (initial,final):
        expected = fixture['initial']['omissionMeansExactReal'] if stage is initial else item['omissionMeansExactReal']
        for actual, rational in zip(stage['omissions'],expected):
            bit_exact(actual['reduction']['mean'],rn(Q(rational)))
    for capacity in (0,1):
        for corrupt in (0,1):
            for eta in (0.25,2.0):
                result = mechanisms(dict(capacity=capacity,updates=3,corrupt=corrupt,eta=eta))
                for stage in result['stages']:
                    loss, gradient = exact_quadratic(stage['theta'],corrupt)
                    assert fraction(stage['observedReduction']['mean']) == loss
                    assert [fraction(value) for value in stage['gradient']] == gradient
                    if capacity == 0:
                        assert word(stage['theta'][1]) == word(0.0)
                        assert word(stage['effective'][1]) == word(0.0)
    for eta in (0.0,-0.0):
        result = mechanisms(dict(capacity=0,updates=3,corrupt=1,eta=eta))
        assert len(result['stages']) == 4 and len(result['transitions']) == 3
        assert all(stage['theta'] == [0.0,0.0,0.0] for stage in result['stages'])
        assert word(result['state']['eta']) == word(eta)
    # Arbitrary finite eta stays on the primitive RN path, not a zero V3 domain.
    arbitrary = mechanisms(dict(capacity=1,updates=3,corrupt=1,eta=0.1))
    assert len(arbitrary['stages']) == 4
    for operation in arbitrary['operations']:
        if operation['kind'] in ('+','-','*','/'):
            bit_exact(operation['output'],primitive(operation['kind'],*operation['inputs']))


def check_raw_guards():
    """All finite checks precede domains; bool and huge-int boundaries retained."""
    assert __debug__, 'Assertions must be enabled.'
    cases = ((None,'INVALID_INPUT','state','plain-object'),
             ({},'INVALID_INPUT','state','own-fields'),
             (dict(DEFAULT_STATE,capacity=True),'NONFINITE','capacity','finite-number'),
             (dict(DEFAULT_STATE,capacity=2,eta=float('inf')),'NONFINITE','eta','finite-number'),
             (dict(DEFAULT_STATE,capacity=1 << 2000),'INVALID_INPUT','capacity','integer-domain'),
             (dict(DEFAULT_STATE,eta=1 << 2000),'INVALID_INPUT','eta','numeric-domain'),
             (dict(DEFAULT_STATE,updates=0.5),'INVALID_INPUT','updates','integer-domain'))
    for state, code, field, stage in cases:
        try:
            raw_state(state)
        except SemanticFault as error:
            assert (error.code,error.field,error.stage) == (code,field,stage)
        else:
            raise AssertionError('Expected raw fault.')
    accepted = raw_state(dict(capacity=1.0,updates=-0.0,corrupt=-0.0,eta=-0.0))
    assert accepted['updates'] == 0 and word(accepted['eta']) == word(-0.0)


# Adopted public inventory; numbers below are independently retained RN evidence.
# Literal prose is a public contract, never a source of numerical answers.
def public_data(rows, corrupt, prefix):
    data, steps = [], []
    for row in rows:
        i = row['index']
        data.append([row[key] for key in ('x','phiPlus','phiMinus','cleanTarget','observedTarget')])
        steps.append(public_step(prefix+f'_{i}',
            'Compute fixed ReLU features and authored targets',
            'negatedX=-x; phiPlus=max(0,x); phiMinus=max(0,negatedX); cleanTarget=abs(x); observedTarget=corrupted?1.5:cleanTarget',
            'All eight nonzero inputs are authored and distinct. Only the first training label can be corrupted; validation labels remain clean. These fixed features are computed once.',
            dict(sample=i, training=int(i < 4), x=row['x'], zero=0.0, corrupt=corrupt, corruptTarget=1.5),
            dict(negatedX=row['negated'], phiPlus=row['phiPlus'], phiMinus=row['phiMinus'],
                 cleanTarget=row['cleanTarget'], corrupted=int(i == 0 and corrupt == 1), observedTarget=row['observedTarget'])))
    return data, steps


def public_step(identifier, label, equation, explanation, inputs, outputs):
    return dict(id=identifier, label=label, equation=equation, explanation=explanation, inputs=inputs, outputs=outputs)


def public_tensor(identifier, shape, axes, values, provenance, *, integer=False):
    return dict(id=identifier, shape=shape, axes=axes, dtype='int32' if integer else 'float64',
                values=values, provenance=provenance, precision=0 if integer else 8)


def public_evaluation(evidence, rows, capacity, prefix):
    """Complete helper return/trace from independent operands, never producer data."""
    steps, forward, train_losses, validation_losses = [], [], [], []
    theta, samples = evidence['theta'], evidence['samples']
    for sample, row in zip(samples, rows):
        i = sample['index']
        products = dict(productPlus=sample['plusProduct'], productMinus=sample['minusProduct'],
                        featureSum=sample['featureSum'], prediction=sample['prediction'])
        forward.extend(products.values())
        steps.append(public_step(prefix+f'_forward_{i}',
            'Evaluate both fixed features at the same current theta',
            'productPlus=aPlus*phiPlus; productMinus=aMinus*phiMinus; featureSum=productPlus+productMinus; prediction=featureSum+b',
            'Both products are performed in either capacity. Bias is added last; all eight rows use the same unchanged theta.',
            dict(sample=i, x=row['x'], phiPlus=row['phiPlus'], phiMinus=row['phiMinus'],
                 aPlus=theta[0], aMinus=theta[1], b=theta[2]), products))
        clean = sample['clean']
        outputs = dict(cleanError=clean['error'], cleanSquare=clean['square'], cleanHalf=clean['halfLoss'])
        if i < 4:
            observed = sample['observed']
            train_losses.extend([observed['target'], observed['error'], observed['square'], observed['halfLoss'],
                                 clean['target'], clean['error'], clean['square'], clean['halfLoss']])
            outputs.update(observedError=observed['error'], observedSquare=observed['square'], observedHalf=observed['halfLoss'])
            steps.append(public_step(prefix+f'_loss_{i}',
                'Compute separate observed and clean training losses',
                'cleanError=prediction-cleanTarget; cleanSquare=cleanError*cleanError; cleanHalf=cleanSquare/2; observedError=prediction-observedTarget; observedSquare=observedError*observedError; observedHalf=observedSquare/2',
                'Both sets of arithmetic are actually evaluated, even when the targets coincide. Only observed errors enter the optimizer.',
                dict(sample=i, prediction=sample['prediction'], observedTarget=observed['target'], cleanTarget=clean['target'], divisor=2.0), outputs))
        else:
            validation_losses.extend([clean['target'], clean['error'], clean['square'], clean['halfLoss']])
            steps.append(public_step(prefix+f'_loss_{i}',
                'Compute a held-out clean validation loss',
                'cleanError=prediction-cleanTarget; cleanSquare=cleanError*cleanError; cleanHalf=cleanSquare/2',
                'Validation never enters the training gradient. This is a real current-theta prediction, including at the final evaluated stage.',
                dict(sample=i, prediction=sample['prediction'], cleanTarget=clean['target'], divisor=2.0), outputs))
    means = []
    for name, key in (('observed_mean','observedReduction'),('clean_mean','cleanReduction'),('validation_mean','validationReduction')):
        reduction = evidence[key]
        inputs = dict(initialSum=0.0, divisor=4.0)
        inputs.update((f'loss{i}',value) for i,value in enumerate(reduction['values']))
        outputs = {f'sum{i}':value for i,value in enumerate(reduction['partials'])}
        outputs['mean'] = reduction['mean']
        means.append(reduction['mean'])
        steps.append(public_step(prefix+'_'+name,
            'Average four saved per-point half-losses in order',
            'sum starts at +0; sum0=sum+loss0; sum1=sum0+loss1; sum2=sum1+loss2; sum3=sum2+loss3; mean=sum3/4',
            'The association is sum(error squared divided by two) divided by four. Display rounding is never used as an operand.', inputs, outputs))
    gradient_rows = []
    for coordinate, reduction in enumerate(evidence['contractions']):
        inputs, outputs = dict(coordinate=coordinate, initialSum=0.0, divisor=4.0), {}
        for i in range(4):
            inputs[f'error{i}'] = samples[i]['observed']['error']
            if coordinate < 2:
                inputs[f'feature{i}'] = rows[i]['phiPlus' if coordinate == 0 else 'phiMinus']
                outputs[f'product{i}'] = reduction['values'][i]
            outputs[f'sum{i}'] = reduction['partials'][i]
            gradient_rows.extend([reduction['values'][i], reduction['partials'][i]])
        outputs['gradient'] = reduction['mean']
        steps.append(public_step(prefix+f'_gradient_{coordinate}',
            'Differentiate the observed training objective',
            'product_i=feature_i*observedError_i; sum starts at +0; sum_i=sum_previous+product_i in row order; gradient=sum3/4' if coordinate < 2 else
            'sum starts at +0; sum_i=sum_previous+observedError_i in row order; gradient=sum3/4',
            'All three mathematical gradients are evaluated, including the frozen coordinate and the final diagnostic stage. The bias sums errors directly without invented products.', inputs, outputs))
    mask = [1, int(capacity == 1), 1]
    gradient = evidence['gradient']
    effective = [value if mask[j] else 0.0 for j,value in enumerate(gradient)]
    steps.append(public_step(prefix+'_gate',
        'Select the enabled optimizer coordinates',
        'mask=[1,capacity==1?1:0,1]; effective_j=mask_j==1?mathematical_j:+0',
        'This is a conditional selector, not a multiplication or a claim that a frozen coordinate has zero mathematical derivative.',
        dict(capacity=capacity, mathematical0=gradient[0], mathematical1=gradient[1], mathematical2=gradient[2], frozenZero=0.0),
        dict(mask0=mask[0], mask1=mask[1], mask2=mask[2], effective0=effective[0], effective1=effective[1], effective2=effective[2])))
    omission_rows, omission_means = [], []
    for omission in evidence['omissions']:
        k, reduction = omission['omitted'], omission['reduction']
        inputs = dict(omitted=k, initialSum=0.0, divisor=3.0)
        for i, included in enumerate(omission['included']):
            loss, partial = reduction['values'][i], reduction['partials'][i]
            inputs[f'included{i}'], inputs[f'loss{i}'] = included, loss
            omission_rows.extend([included, loss, partial])
        outputs = {f'sum{i}':value for i,value in enumerate(reduction['partials'])}
        outputs['mean'] = reduction['mean']
        omission_means.append(reduction['mean'])
        steps.append(public_step(prefix+f'_omit_{k}',
            'Omit one saved validation loss and average the other three',
            'sum starts at +0; add the three included saved half-losses in original index order; mean=sum2/3',
            'No retraining, resplit or extra forward evaluation occurs. Division by three is generally rounded binary64; these overlapping subsets describe membership sensitivity.', inputs, outputs))
    range_rows = []
    for comparison in evidence['rangeComparisons']:
        range_rows.extend(comparison[key] for key in ('candidate','oldMinimum','oldMaximum','less','greater','minimum','maximum'))
        steps.append(public_step(prefix+f"_range_{comparison['index']}",
            'Compare actual omission means to the running range',
            'lower=value<oldMinimum; higher=value>oldMaximum; minimum=lower?value:oldMinimum; maximum=higher?value:oldMaximum',
            'Initialize both endpoints from omission mean zero, then compare means one through three. The resulting descriptive range is not a confidence interval.',
            dict(omission=comparison['index'], value=comparison['candidate'], oldMinimum=comparison['oldMinimum'], oldMaximum=comparison['oldMaximum']),
            dict(lower=comparison['less'], higher=comparison['greater'], minimum=comparison['minimum'], maximum=comparison['maximum'])))
    bounds = [evidence['minimum'], evidence['maximum']]
    specifications = [
        ('Theta', [3], ['Coordinate'], list(theta), 'Actual saved represented theta in aPlus,aMinus,b order; no raw-editor bounds on derived coordinates.'),
        ('Forward', [8,4], ['Sample','ForwardField'], forward, 'Actual two products, feature sum and bias-last prediction, in texts.forwardFields order.'),
        ('TrainLoss', [4,8], ['TrainSample','TrainLossField'], train_losses, 'Actual separately computed observed and clean fields in texts.trainLossFields order; authored truth remains distinct from optimizer labels.'),
        ('ValidationLoss', [4,4], ['ValidationSample','ValidationLossField'], validation_losses, 'Actual clean validation fields in texts.validationLossFields order; never gradient targets.'),
        ('Means', [3], ['Objective'], means, 'Ordered observed training, clean training, clean validation half-MSE; each averages four saved half-losses.'),
        ('GradientRows', [3,4,2], ['Coordinate','TrainSample','GradientRowField'], gradient_rows, 'Actual contribution and ordered partial sum; feature products for coordinates0/1, direct error contributions for bias2.'),
        ('MathematicalGradient', [3], ['Coordinate'], list(gradient), 'All three observed-objective derivatives at the same saved theta; final-stage values are diagnostic.'),
        ('EffectiveGradient', [3], ['Coordinate'], effective, 'Actual conditional optimizer selection; disabled coordinate is floating positive zero.'),
        ('OmissionRows', [4,3,3], ['Omission','IncludedPosition','OmissionRowField'], omission_rows, 'Included original index, saved loss and actual ordered partial sum; no total-minus-omitted shortcut.'),
        ('OmissionMeans', [4], ['Omission'], omission_means, 'Four actual division-by-three means in omitted-index order, generally rounded binary64.'),
        ('RangeComparisons', [3,7], ['Comparison','RangeField'], range_rows, 'Actual comparison operands, numeric flags and selected endpoints in texts.rangeFields order.'),
        ('OmissionRange', [2], ['Endpoint'], bounds, 'Minimum then maximum of the four actual omission means; descriptive membership sensitivity only.'),
    ]
    tensors = [public_tensor(prefix+'_'+suffix,shape,axes,values,provenance)
               for suffix,shape,axes,values,provenance in specifications]
    result = dict(theta=list(theta), predictions=[sample['prediction'] for sample in samples],
                  observedTrainHalfMSE=means[0], cleanTrainHalfMSE=means[1], validationHalfMSE=means[2],
                  mathematicalGradient=list(gradient), effectiveGradient=effective, mask=mask,
                  omissionMeans=omission_means, omissionRange=bounds, tensors=tensors)
    return result, steps


def public_texts():
    return dict(
        trainingScope='A smaller scalar regression network with two fixed ReLU features and three stored readout coordinates. All actual stages0..updates are evaluated; the final gradient is diagnostic. This is not full Transformer or LLM training.',
        dataPolicy='Authored nonzero training x=[-1,-0.5,0.5,1] and distinct validation x=[-0.75,-0.25,0.25,0.75]. Clean truth is abs(x). Corrupt1 replaces only the first observed training target1 with1.5. Validation remains clean and never supplies gradients.',
        capacityPolicy='Capacity0 enables aPlus,b and freezes aMinus at positive zero; capacity1 enables all three. Both fixed features, both forward products and all three mathematical gradients are computed in either capacity. This is representational capacity, not a hardware speed claim.',
        objectivePolicy='Prediction=(aPlus*phiPlus+aMinus*phiMinus)+b. Each loss computes error=prediction-target, square=error*error, half=square/2. Each four-point mean accumulates those half-losses from floating positive zero in sample order, then divides by4. Observed and clean training losses are computed separately even when equal.',
        gradientPolicy='All three mathematical derivatives use only the current observed training errors. Feature coordinates sum feature*error in row order and divide by4; bias sums errors directly and divides by4. The derivative concerns the underlying real quadratic at represented theta, not rounding discontinuities. Effective gradients use a conditional selector with frozen positive zero.',
        updatePolicy='Each coordinate computes delta=eta*effective, proposed=old-delta, committed=enabled?proposed:positiveZero. All three proposals use the same old theta and gradient, then commit together. Eta0 still performs every requested transition. Every following stage genuinely reevaluates all eight samples, including final theta.',
        evaluationPolicy='The four omission means each sum the other three saved validation half-losses from positive zero in original index order, then divide by3. No retraining, resplit or extra prediction occurs. Their actual minimum/maximum are descriptive membership sensitivity, not a confidence interval or population error bound.',
        computePolicy='Work counts report actual feature maps, evaluated samples, gradient batches including the final diagnostic, row contributions, optimizer batches, stored/enabled coordinate updates and omission means. They are algorithmic counts, not FLOPs, timing, throughput, benchmarks or a scaling law.',
        numericPolicy='Separate binary64 round-to-nearest ties-to-even +,-,*,/ with gradual underflow and no fused multiply-add; fixed-input max/abs and explicit comparisons. All inputs and intermediates are finite-checked. Arbitrary valid eta can round or underflow; signed zero is preserved, including raw eta and delta/proposal records.',
        diagnosticPolicy='A centered gradient comparison with h=2^-12 has an exact arithmetic proof only for eta1/4 or2, stages0..3, either capacity or corruption choice, and enabled coordinates. The observed-training objective is quadratic. The proof covers distinct endpoints and every operation; signed-zero words need separate treatment. It does not extend to arbitrary learning rates.',
        scientificLimits='The grid is authored, not random, IID or population-representative; there is no unseen test set. More capacity or updates need not improve validation. A corrupted first step can accidentally lower this validation mean: noisy6969/131072 versus clean8381/131072. Repeated selection can overfit this same validation set. This toy cannot establish universal LLM scaling or frontier performance.',
        provenance='Authored toy inputs, clean abs(x) labels, one explicit optional wrong observed training label, positive-zero initialization and future live deterministic computation. Source authorship is not a claim that training or a historical measurement has already run.',
        rawFields=list(FIELDS), parameterKeys=list(COORDINATES),
        dataFields=['x','phiPlus','phiMinus','cleanTarget','observedTarget'],
        sampleKeys=['train0','train1','train2','train3','validation0','validation1','validation2','validation3'],
        forwardFields=['productPlus','productMinus','featureSum','prediction'],
        trainLossFields=['observedTarget','observedError','observedSquare','observedHalf','cleanTarget','cleanError','cleanSquare','cleanHalf'],
        validationLossFields=['cleanTarget','cleanError','cleanSquare','cleanHalf'],
        objectiveKeys=['observedTrainHalfMSE','cleanTrainHalfMSE','validationHalfMSE'],
        gradientRowFields=['contribution','sum'], omissionRowFields=['includedIndex','loss','sum'],
        rangeFields=['value','oldMinimum','oldMaximum','lower','higher','minimum','maximum'],
        endpointKeys=['minimum','maximum'], updateFields=['old','mathematical','effective','enabled','delta','proposed','committed'],
        stageFields=['observedTrainHalfMSE','cleanTrainHalfMSE','validationHalfMSE','omissionMinimum','omissionMaximum','diagnosticOnly','hasNextUpdate'])


def expected_public(state):
    """Full expected record derived solely from the independent Fraction/RN graph."""
    saved = mechanisms(state)
    raw, rows, stages = saved['state'], saved['rows'], saved['stages']
    u, count, enabled = raw['updates'], len(stages), 2+raw['capacity']
    data, data_steps = public_data(rows,raw['corrupt'],'data')
    steps = [public_step('setup',
        'Declare the bounded training and validation experiment',
        'capacity0:2 enabled; capacity1:3 enabled; always3 stored; train4; validation4; fixedFeatures2',
        'Every raw finite-number check precedes every finite domain check, including controls inactive at zero updates. This smaller regression readout bridges from IV52 without claiming full model training.',
        dict(raw), dict(storedParameters=3, enabledParameters=enabled, trainSamples=4, validationSamples=4, fixedFeatures=2))]
    steps.extend(data_steps)
    mask = [1,raw['capacity'],1]
    steps.append(public_step('initial',
        'Initialize all stored coordinates at positive zero',
        'theta=[+0,+0,+0]; mask=[1,capacity==1?1:0,1]',
        'Every raw edit starts this experiment again from these initial coordinates. Inspection does not warm-start or change its numerical record.',
        dict(capacity=raw['capacity'], positiveZero=0.0),
        dict(theta0=0.0, theta1=0.0, theta2=0.0, mask0=mask[0], mask1=mask[1], mask2=mask[2])))
    tensors = [
        public_tensor('Data',[8,5],['Sample','DataField'],[v for row in data for v in row],
            'Actual once-computed authored data in texts.sampleKeys and texts.dataFields order; first four train, last four held-out validation; clean labels are abs(x).'),
        public_tensor('InitialTheta',[3],['Coordinate'],[0.0,0.0,0.0],
            'Authored floating positive-zero readout initialization in aPlus,aMinus,b order.'),
        public_tensor('EnabledMask',[3],['Coordinate'],mask,
            'Authored capacity-dependent integer selectors in aPlus,aMinus,b order; never feature or gradient multipliers.', integer=True)]
    stage_metrics, stage_theta = [], []
    for s, stage in enumerate(stages):
        prefix = f'stage_{s}'
        evaluated, evaluation_steps = public_evaluation(stage,rows,raw['capacity'],prefix)
        steps.extend(evaluation_steps)
        tensors.extend(evaluated['tensors'])
        metrics = [evaluated[key] for key in ('observedTrainHalfMSE','cleanTrainHalfMSE','validationHalfMSE')]
        stats = metrics+evaluated['omissionRange']+[int(s == u),int(s < u)]
        stage_metrics.extend(metrics)
        stage_theta.extend(stage['theta'])
        tensors.append(public_tensor(prefix+'_Stats',[7],['StageField'],stats,
            'Actual same-theta stage metrics and diagnostic/update selectors in texts.stageFields order.'))
        steps.append(public_step(prefix+'_stats',
            'Retain the evaluated stage and its actual update boundary',
            'all metrics belong to theta_stage; diagnosticOnly=(stage==updates); hasNextUpdate=(stage<updates)',
            'The final stage is an actual final-theta evaluation, with all three diagnostic gradients and no additional SGD update.',
            dict(stage=s, updates=u, theta0=stage['theta'][0], theta1=stage['theta'][1], theta2=stage['theta'][2]),
            dict(observedTrainHalfMSE=metrics[0], cleanTrainHalfMSE=metrics[1], validationHalfMSE=metrics[2],
                 omissionMinimum=stats[3], omissionMaximum=stats[4], diagnosticOnly=stats[5], hasNextUpdate=stats[6])))
        if s < u:
            transition, update_rows = saved['transitions'][s], []
            prefix = f'update_{s+1}'
            for j, coordinate in enumerate(transition['coordinates']):
                update_rows.extend(coordinate[key] for key in ('old','mathematical','effective','enabled','delta','proposed','committed'))
                steps.append(public_step(prefix+f'_coordinate_{j}',
                    'Propose one coordinate from the same old state',
                    'delta=eta*effective; proposed=old-delta; committed=enabled==1?proposed:+0',
                    'All three stored coordinates get real delta/proposal records. The frozen coordinate commits positive zero; no new coordinate is used to recompute another gradient.',
                    dict(coordinate=j, old=coordinate['old'], mathematical=coordinate['mathematical'], effective=coordinate['effective'],
                         enabled=coordinate['enabled'], eta=raw['eta'], frozenZero=0.0),
                    dict(delta=coordinate['delta'], proposed=coordinate['proposed'], committed=coordinate['committed'])))
            old, nxt = transition['old'], transition['next']
            steps.append(public_step(prefix+'_commit',
                'Publish the three simultaneous SGD coordinates together',
                'nextTheta=[committed0,committed1,committed2]',
                'This completes exactly one optimizer batch. A subsequent stage genuinely reevaluates all eight samples; no final diagnostic gradient causes another update.',
                dict(old0=old[0], old1=old[1], old2=old[2]), dict(theta0=nxt[0], theta1=nxt[1], theta2=nxt[2])))
            tensors.append(public_tensor(prefix+'_Update',[3,7],['Coordinate','UpdateField'],update_rows,
                'Actual old, mathematical, effective, enabled, delta, proposed, committed fields in texts.updateFields order; all proposals use the same old theta.'))
    tensors.extend([
        public_tensor('StageMetrics',[count,3],['Stage','Objective'],stage_metrics,
            'Only actual evaluated stages0..updates in texts.objectiveKeys order; no padded, interpolated, fitted or analytic-optimum points.'),
        public_tensor('StageTheta',[count,3],['Stage','Coordinate'],stage_theta,
            'Only actual same-stage readout coordinates in aPlus,aMinus,b order, including genuinely evaluated final theta.')])
    work = dict(featureMaps=8, stageCount=count, forwardSampleEvaluations=8*count, gradientBatches=count,
                gradientRowContributions=4*count, gradientContractions=3*count, optimizerBatches=u, usedForUpdateRows=4*u,
                storedCoordinateUpdateRecords=3*u, enabledCoordinateUpdates=enabled*u,
                omissionMeans=4*count, rangeComparisons=6*count, finalStage=u)
    steps.append(public_step('finish',
        'Report actual work and final evaluated state',
        'stageCount=actual evaluated stages; optimizerBatches=actual completed transitions; finalStage=stageCount-1',
        'Feature maps are computed once. Final diagnostic contractions count as gradient work but not optimizer work; all three stored-coordinate proposals count even when one is frozen.',
        dict(requestedUpdates=u, enabledParameters=enabled, storedParameters=3),dict(work)))
    final = stages[-1]
    outputs = dict(observedTrainHalfMSE=final['observedReduction']['mean'], cleanTrainHalfMSE=final['cleanReduction']['mean'],
                   validationHalfMSE=final['validationReduction']['mean'], enabledParameters=enabled)
    outputs.update(raw)
    outputs.update(storedParameters=3, fixedFeatures=2, trainSamples=4, validationSamples=4)
    outputs.update(work)
    outputs.update(finalTheta0=final['theta'][0], finalTheta1=final['theta'][1], finalTheta2=final['theta'][2],
                   omissionMinimum=final['minimum'], omissionMaximum=final['maximum'], frames=len(steps), tensorCount=len(tensors))
    for step in steps:
        for key,value in step['outputs'].items():
            alias = step['id']+'_'+key
            require(alias not in outputs, 'Independent output alias collision.')
            outputs[alias] = value
    return dict(status='defined', outputs=outputs, steps=steps, tensors=tensors, texts=public_texts())


def bind_public(raw, record):
    """Strict whole five-root verdict, including order, copies and signed words."""
    expected = expected_public(raw)
    bit_exact(record,expected)
    return dict(status='verified', chapter='IV-54', scope='complete-ordered-public-record',
                frames=len(expected['steps']), tensors=len(expected['tensors']))


def verify_central_record(state, record, packet):
    """Whole central root FIRST; complete actual helper evidence BEFORE zero claim."""
    bind_public(state,record)
    raw = raw_state(state)
    fields = ['stage','coordinate','h','theta','data','dataSteps','plus','minus','difference','denominator','central','gradient']
    require(type(packet) is dict and list(packet) == fields, 'Gradient packet ordered fields differ.')
    stage, coordinate = packet['stage'], packet['coordinate']
    # Discrete roles accept integer VALUE, including JSON 1.0, never bool.
    require(type(stage) in (int,float) and stage in range(raw['updates']+1), 'Invalid saved stage.')
    require(type(coordinate) in (int,float) and coordinate in (0,1,2), 'Invalid coordinate.')
    stage, coordinate = int(stage), int(coordinate)
    central = central_mechanisms(raw,stage,coordinate)
    saved = mechanisms(raw)
    data, data_steps = public_data(saved['rows'],raw['corrupt'],'v3Data')
    plus, plus_steps = public_evaluation(central['plusEvaluation'],saved['rows'],raw['capacity'],'v3Plus')
    minus, minus_steps = public_evaluation(central['minusEvaluation'],saved['rows'],raw['capacity'],'v3Minus')
    expected = dict(stage=stage, coordinate=coordinate, h=central['h'], theta=central['base']['theta'],
                    data=data, dataSteps=data_steps,
                    plus=dict(theta=central['plusTheta'], evaluation=plus, steps=plus_steps),
                    minus=dict(theta=central['minusTheta'], evaluation=minus, steps=minus_steps),
                    difference=central['difference'], denominator=central['denominator'], central=central['central'], gradient=central['gradient'])
    bit_exact(packet,expected,'packet')
    # Actual copies are tied back to the already-bound central record as well.
    by_id = {tensor['id']:tensor for tensor in record['tensors']}
    bit_exact(packet['theta'],[binary64(v) for v in by_id[f'stage_{stage}_Theta']['values']],'packet.theta central copy')
    bit_exact(packet['gradient'],binary64(by_id[f'stage_{stage}_MathematicalGradient']['values'][coordinate]),'packet.gradient central copy')
    bit_exact([v for row in packet['data'] for v in row],[binary64(v) for v in by_id['Data']['values']],'packet.data central copy')
    for endpoint in ('plus','minus'):
        bit_exact(packet[endpoint]['evaluation']['theta'],[binary64(v) for v in packet[endpoint]['theta']],endpoint+' helper theta copy')
    # Prior proof in D_FIRST_PREPARATION §8, signed p13d: ONLY this fixed family.
    # Endpoint /3 diagnostics are bound above but never enter the objective proof.
    exact_loss, exact_gradient = exact_quadratic(central['base']['theta'],raw['corrupt'])
    require(fraction(central['base']['observedReduction']['mean']) == exact_loss, 'Central objective violates prior exactness proof.')
    for name in ('plus','minus'):
        loss, unused_gradient = exact_quadratic(central[name+'Theta'],raw['corrupt'])
        require(fraction(central[name+'Evaluation']['observedReduction']['mean']) == loss,
                name+' objective violates prior exactness proof.')
    require(fraction(packet['gradient']) == exact_gradient[coordinate], 'Gradient violates prior exactness proof.')
    require(fraction(packet['central']) == exact_gradient[coordinate], 'Nonzero residual under prior zero budget.')
    return dict(status='verified-gradient', chapter='IV-54', scope='complete-central-root-and-endpoint-evidence',
                stage=stage, coordinate=coordinate, R=0, G=0, truncation=0, residual=0)
