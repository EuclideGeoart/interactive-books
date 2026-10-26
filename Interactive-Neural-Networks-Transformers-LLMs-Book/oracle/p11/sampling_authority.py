"""Independent IV46/47 conditional-witness authority. SOURCE ONLY; all UNRUN.

Only earlier independent authorities are loaded, by file-relative paths. The
continuous graph and its 4-ulp elementary-library premises remain separate from
exact Fraction RN predicates. No canonical, production or black-box sampler.
"""
from decimal import Decimal as D
from fractions import Fraction as Q
from pathlib import Path
import importlib.util
import json
import math
import sys

_spec = importlib.util.spec_from_file_location(
    '_p11b_independent_old', Path(__file__).resolve().with_name('inference_authority.py'))
_old = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_old)
Fault, Scalar, precision = _old.Fault, _old.Scalar, _old.precision
PUBLIC, NUMERIC = _old.PUBLIC, _old.NUMERIC
M = 4294967296
OPTIONS = ('temperature', 'topK', 'topP', 'seed')
FIELDS46 = ('V', 'z0', 'z1', 'z2', 'z3', 'z4') + OPTIONS
FIELDS47 = ('text',) + NUMERIC + ('strategy',) + OPTIONS + ('maxNew',)


def defaults46():
    return dict(V=3, z0=1, z1=0, z2=0, z3=0, z4=0,
                temperature=1, topK=3, topP=1, seed=0)


def defaults47():
    # Handmade fixture, not a canonical import or generated record.
    return json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p11/iv47.json').read_text())['defaultState']


def require(condition, reason, code='INVALID_WITNESS'):
    if not condition:
        raise Fault(code, reason)


def fields(value, names):
    _old.fields(value, names)


def number(value, key):
    return _old._tiny.number(value, key)


def domain(value, key, low, high, integer=False, open_low=False):
    x = number(value, key)
    if not ((x > low if open_low else x >= low) and x <= high) or (integer and not x.is_integer()):
        raise Fault('INVALID_INPUT', key+' is outside its signed raw domain.')
    return int(x) if integer else x


def options(raw, vocab):
    vocab = domain(vocab, 'V', 3, 5, True)
    fields(raw, OPTIONS)
    return dict(temperature=domain(raw['temperature'], 'temperature', .25, 4),
                topK=domain(raw['topK'], 'topK', 1, vocab, True),
                topP=domain(raw['topP'], 'topP', 0, 1, open_low=True),
                seed=domain(raw['seed'], 'seed', 0, M-1, True))


def validate46(state):
    fields(state, FIELDS46)
    raw = dict(V=domain(state['V'], 'V', 3, 5, True))
    for c in range(5):
        key = f'z{c}'
        raw[key] = domain(state[key], key, -40, 40)
    raw.update(options({key: state[key] for key in OPTIONS}, raw['V']))
    return raw


def prompt(text, merges):
    """The new three-token bound is local; old two-token helper is untouched."""
    if type(text) is not str:
        raise Fault('INVALID_INPUT', 'text must be an actual string.')
    budget = domain(merges, 'merges', 0, 2, True)
    if sum(2 if ord(char) > 65535 else 1 for char in text) > 6:
        raise Fault('UNSUPPORTED_SIZE', 'text exceeds six UTF-16 units.')
    try:
        storage = list(text.encode('utf-8', errors='strict'))
    except UnicodeEncodeError as error:
        raise Fault('INVALID_INPUT', 'text contains an unpaired surrogate.') from error
    if len(storage) > 6:
        raise Fault('UNSUPPORTED_SIZE', 'text exceeds six UTF-8 bytes.')
    if any(byte not in (97, 98) for byte in storage):
        raise Fault('UNAVAILABLE', 'Only raw a/b letters belong to this toy prompt.')
    if not storage:
        raise Fault('UNAVAILABLE', 'Empty text has no observed prompt token.')
    tokenization = _old._tiny.tokenize(storage, budget)
    ids = tokenization['ids'][:-1]
    if len(ids) > 3:
        raise Fault('UNSUPPORTED_SIZE', 'Actual BPE prompt exceeds three tokens; no cropping.')
    return dict(ids=ids, bytes=storage, rules=tokenization['rules'], corpusIDs=tokenization['corpusIDs'])


def validate47(state):
    fields(state, FIELDS47)
    if type(state['text']) is not str:
        raise Fault('INVALID_INPUT', 'text must be an actual string.')
    raw = dict(text=state['text'], **_old._tiny.validate_numeric({key: state[key] for key in NUMERIC}))
    raw['strategy'] = domain(state['strategy'], 'strategy', 0, 1, True)
    raw.update(options({key: state[key] for key in OPTIONS}, 3+int(raw['merges'])))
    raw['maxNew'] = domain(state['maxNew'], 'maxNew', 1, 2, True)
    return raw, prompt(raw['text'], raw['merges'])


def fraction(value):
    require(type(value) in (int, float) and math.isfinite(value), 'Expected an actual finite binary64 operand.')
    return Q.from_float(float(value))


def power2(exponent):
    return Q(2**exponent) if exponent >= 0 else Q(1, 2**(-exponent))


def rn(value):
    """Integer quotient/remainder rounding to binary64, including subnormals.

    No host floating arithmetic determines a rounding decision. Float conversion
    below is only of an exactly representable significand times a power of two.
    """
    value = Q(value)
    if value == 0:
        return 0.0
    sign = -1 if value < 0 else 1
    value = abs(value)
    exponent = value.numerator.bit_length()-value.denominator.bit_length()
    if value < power2(exponent):
        exponent -= 1
    quantum = max(-1074, exponent-52)
    scaled = value/power2(quantum)
    whole, remainder = divmod(scaled.numerator, scaled.denominator)
    if 2*remainder > scaled.denominator or (2*remainder == scaled.denominator and whole % 2):
        whole += 1
    rounded = whole*power2(quantum)
    if rounded > Q((2**53-1)*2**971):
        raise Fault('NONFINITE', 'An independently rounded intermediate overflows binary64.')
    return math.ldexp(float(sign*whole), quantum)


def add(left, right):
    return rn(fraction(left)+fraction(right))


def sub(left, right):
    return rn(fraction(left)-fraction(right))


def mul(left, right):
    return rn(fraction(left)*fraction(right))


def div(left, right):
    require(right != 0, 'A witness division denominator is zero.')
    return rn(fraction(left)/fraction(right))


def rng(seed):
    seed = domain(seed, 'seed', 0, M-1, True)
    low = (1664525*seed) % M
    signed = low if low < M//2 else low-M
    total = signed+1013904223
    next_seed = total % M
    return dict(initialSeed=seed, signedLowProduct=signed, increment=1013904223,
                sum=total, nextSeed=next_seed, uniform=rn(Q(next_seed, M)), drawCount=1)


def exact(actual, expected, path='record'):
    """Ordered structural equality; bool never equals numeric zero/one."""
    if type(expected) is dict:
        require(type(actual) is dict and list(actual) == list(expected), path+': ordered fields differ.')
        for key, value in expected.items():
            exact(actual[key], value, path+'.'+key)
    elif type(expected) in (list, tuple):
        require(type(actual) is list and len(actual) == len(expected), path+': array shape differs.')
        for i, value in enumerate(expected):
            exact(actual[i], value, path+f'[{i}]')
    elif type(expected) in (int, float):
        require(type(actual) in (int, float) and math.isfinite(actual) and actual == expected,
                path+': exact numeric operand/copy/predicate differs.')
    else:
        require(type(actual) is type(expected) and actual == expected, path+': literal differs.')


def enclose(actual, expected, path):
    fraction(actual)
    if isinstance(expected, Scalar):
        interval = expected.interval
        point = D.from_float(float(actual))
        require(interval.lo <= point <= interval.hi, path+': outside independent graph enclosure.')
    else:
        exact(actual, expected, path)


@precision
def library(actual, operand, name, path):
    """Bind a saved elementary result to this exact saved binary64 operand."""
    enclose(actual, Scalar(float(operand)).library(name), path)
    return float(actual)


def filters(base_p, scaled, opt):
    """Exact RN decisions from already independently validated binary64 P."""
    V = len(scaled)
    require(3 <= V <= 5 and len(base_p) == V, 'Sampler operand widths differ.')
    for value in base_p:
        fraction(value)
        require(value >= 0, 'A saved base probability is negative.')
    ranked = sorted(range(V), key=lambda c: (-fraction(scaled[c]), PUBLIC[c]))
    k_mask = [int(c in ranked[:opt['topK']]) for c in range(V)]
    mass, k_running = 0.0, []
    for c in ranked[:opt['topK']]:
        mass = add(mass, base_p[c])
        k_running.append(mass)
    require(mass > 0, 'Top-k retained mass is not positive.')
    k_p = [div(base_p[c], mass) if k_mask[c] else 0.0 for c in range(V)]
    p_running, keep, cumulative = [], [], 0.0
    for c in ranked[:opt['topK']]:
        cumulative = add(cumulative, k_p[c])
        keep.append(c)
        p_running.append(cumulative)
        if opt['topP'] != 1 and cumulative >= opt['topP']:
            break
    keep_mask = [int(c in keep) for c in range(V)]
    final_mass, final_running = 0.0, []
    for c in keep:
        final_mass = add(final_mass, k_p[c])
        final_running.append(final_mass)
    require(final_mass > 0, 'Nucleus retained mass is not positive.')
    final_p = [div(k_p[c], final_mass) if keep_mask[c] else 0.0 for c in range(V)]
    order = sorted(keep, key=lambda c: PUBLIC[c])
    cdf, cumulative = [], 0.0
    for c in order:
        cumulative = add(cumulative, final_p[c])
        cdf.append(cumulative)
    draw = rng(opt['seed'])
    selected, fallback = None, 0
    for c, boundary in zip(order, cdf):
        if final_p[c] > 0 and draw['uniform'] < boundary:
            selected = c
            break
    if selected is None:
        positive = [c for c in order if final_p[c] > 0]
        require(bool(positive), 'No positive CDF support.')
        selected, fallback = positive[-1], 1
    return dict(rank=ranked, rankIDs=[PUBLIC[c] for c in ranked], topKMask=k_mask,
                topKRunning=k_running, topKMass=mass, topKP=k_p, nucleusRows=keep,
                nucleusRunning=p_running, nucleusMask=keep_mask,
                nucleusMassRunning=final_running, nucleusMass=final_mass, finalP=final_p,
                cdfRows=order, cdfIDs=[PUBLIC[c] for c in order], cdf=cdf,
                rng=draw, sampledRow=selected, sampledID=PUBLIC[selected],
                sampledProbability=final_p[selected], candidateCount=len(keep), fallback=fallback)


@precision
def mathematics46(state):
    raw = validate46(state)
    z = [raw[f'z{c}'] for c in range(raw['V'])]
    scaled = [div(value, raw['temperature']) for value in z]
    graph = distribution_graph(scaled)
    return dict(rawState=raw, scaled=scaled, continuous=_old.encode(graph),
                rng=rng(raw['seed']), branchConditioning='Filter/CDF predicates require verified actual stored baseP, not these ideal centers.')


def source_self_check():
    """Deferred leaf assertions. No other declared check is invoked."""
    assert __debug__, 'Run deferred checks without -O.'
    assert rng(0) == dict(initialSeed=0, signedLowProduct=0, increment=1013904223,
                         sum=1013904223, nextSeed=1013904223, uniform=1013904223/4294967296, drawCount=1)
    assert rng(1013904223)['nextSeed'] == 1196435762
    assert rng(M-1)['signedLowProduct'] == -1664525
    assert rng(M-1)['nextSeed'] == 1012239698
    assert Q(3*1013904223, M) < 1 and Q(3*1196435762, M) < 1
    assert rn(Q(1)+Q(1, 2**53)) == 1
    assert rn(Q(1)+Q(3, 2**53)) == float.fromhex('0x1.0000000000002p+0')
    assert rn(Q(1, 2**1075)) == 0
    assert rn(Q(3, 2**1075)) == float.fromhex('0x0.0000000000002p-1022')
    assert div(float.fromhex('0x0.0000000000001p-1022'), 4) == 0
    uniform = filters([.2]*5, [0]*5, options(dict(temperature=1, topK=3, topP=1, seed=0), 5))
    assert uniform['rank'] == [0,1,3,4,2] and uniform['topKMask'] == [1,1,0,1,0]
    assert uniform['candidateCount'] == 3 and uniform['cdfRows'] == [0,1,3]
    tie = filters([.1,.1,.3,.3,.2], [0,0,1,1,0], options(dict(temperature=1, topK=1, topP=1, seed=M-1), 5))
    assert tie['sampledID'] == 256 and tie['sampledProbability'] == 1 and tie['rng']['drawCount'] == 1
    tails = filters([1,0,0], [0,-1000,-1000], options(dict(temperature=1, topK=3, topP=1, seed=0), 3))
    assert tails['candidateCount'] == 3 and tails['sampledID'] == 97
    # Equality at a CDF boundary belongs to the following positive interval.
    u = rng(0)['uniform']
    boundary = filters([u,1-u,0], [1,0,-1], options(dict(temperature=1, topK=3, topP=1, seed=0), 3))
    assert boundary['cdf'][0] == u and boundary['sampledID'] == 98
    assert prompt('aaa', 0)['ids'] == [97,97,97]
    assert prompt('ababab', 2)['ids'] == [257,256]
    assert rng(634785765)['nextSeed'] == 0
    assert rng(2782269413)['uniform'] == .5
    assert rng(2147483648)['nextSeed'] == 3161387871
    half = filters([.25,.25,.125],[0,0,-1],dict(temperature=1,topK=2,topP=1,seed=2782269413))
    assert half['finalP']==[.5,.5,0] and half['cdf']==[.5,1] and half['sampledID']==98 and half['fallback']==0
    zero = filters([0,.5,.5],[-1000,0,0],dict(temperature=1,topK=3,topP=1,seed=634785765))
    assert zero['finalP']==[0,.5,.5] and zero['cdf']==[0,.5,1] and zero['sampledID']==98
    opt = dict(temperature=1, topK=3, topP=1, seed=0)
    for bad_v, code in [(float('nan'), 'NONFINITE'), (float('inf'), 'NONFINITE'),
                        (True, 'NONFINITE'), (2, 'INVALID_INPUT'), (3.5, 'INVALID_INPUT')]:
        try:
            options(None, bad_v)
        except Fault as error:
            assert error.code == code
        else:
            raise AssertionError('Invalid direct-helper V was accepted.')
    assert options(opt, 3)['topK'] == 3
    third = float.fromhex('0x1.5555555555555p-2')
    base = dict(max=0, shifted=[0,0,0], terms=[1,1,1], running=[1,2,3],
                denominator=3, logS=1.0986122886681098, lse=1.0986122886681098,
                P=[third]*3, greedyRow=0, greedyID=97, greedyProbability=third)
    verified = verify_distribution([0,0,0], base)
    assert verified['P'] == [third]*3
    evidence = dict(scaled=[0,0,0], base=base, filters=filter_evidence([third]*3,[0,0,0],opt))
    assert verify_sampling_operands([0,0,0], opt, evidence)['filters']['sampledID'] == 97
    for broken in [base | dict(P=[True,third,third]), base | dict(greedyProbability=True),
                   base | dict(terms=[1, float.fromhex('0x1.0000000000001p+0'), 1])]:
        try:
            verify_distribution([0,0,0], broken)
        except Fault as error:
            assert error.code == 'INVALID_WITNESS'
        else:
            raise AssertionError('Boolean or inconsistent floating copy was accepted.')


@precision
def verify_distribution(logits, saved, cache=None):
    """Continuous enclosure, actual-logit greedy predicate and exact RN copies."""
    V = len(logits)
    require(3 <= V <= 5, 'Base distribution width is outside the sampler domain.')
    for value in logits:
        fraction(value)
    names = ('max','shifted','terms','running','denominator','logS','lse','P',
             'greedyRow','greedyID','greedyProbability')
    require(type(saved) is dict and list(saved) == list(names), 'Base operand inventory differs.')
    for key in ('shifted','terms','running','P'):
        require(type(saved[key]) is list and len(saved[key]) == V, 'Base '+key+' width differs.')
    maximum = max(logits)
    exact(saved['max'], maximum, 'base.max')
    shifted = [sub(z, maximum) for z in logits]
    exact(saved['shifted'], shifted, 'base.shifted')
    graph = distribution_graph(logits)
    denominator, running, terms, calls = 0.0, [], [], {} if cache is None else cache
    for c, value in enumerate(saved['terms']):
        term = saved_library(value, shifted[c], 'exp', calls, f'base.terms[{c}]')
        require(term >= 0, 'A shifted exp witness is negative.')
        enclose(term, graph['terms'][c], f'base.graph-term[{c}]')
        terms.append(term)
        denominator = add(denominator, term)
        running.append(denominator)
    require(denominator > 0, 'Base denominator must be positive.')
    exact(saved['running'], running, 'base.running')
    exact(saved['denominator'], denominator, 'base.denominator')
    log_s = saved_library(saved['logS'], denominator, 'ln', calls, 'base.logS')
    exact(saved['lse'], add(maximum, log_s), 'base.lse')
    p = [div(term, denominator) for term in terms]
    exact(saved['P'], p, 'base.P')
    for c in range(V):
        enclose(p[c], graph['probabilities'][c], f'base.graph-P[{c}]')
    winner = max(range(V), key=lambda c: (fraction(logits[c]), -c))
    exact(saved['greedyRow'], winner, 'base.greedyRow')
    exact(saved['greedyID'], PUBLIC[winner], 'base.greedyID')
    exact(saved['greedyProbability'], p[winner], 'base.greedyProbability')
    return dict(logits=list(logits), **saved)


def filter_evidence(base_p, scaled, opt):
    """All actual visited branch predicates, including post-selection entries."""
    result = filters(base_p, scaled, opt)
    keep = result['nucleusRows']
    result['nucleusBefore'] = [0.0]+result['nucleusRunning'][:-1]
    result['nucleusCrossed'] = [int(value >= opt['topP']) for value in result['nucleusRunning']]
    result['nucleusContinue'] = [int(r+1 < opt['topK'] and (opt['topP'] == 1 or not crossed))
                                 for r, crossed in enumerate(result['nucleusCrossed'])]
    result['nucleusIDs'] = [PUBLIC[c] for c in keep]
    result['cdfBefore'] = [0.0]+result['cdf'][:-1]
    positive = [int(result['finalP'][c] > 0) for c in result['cdfRows']]
    below = [int(result['rng']['uniform'] < value) for value in result['cdf']]
    chosen, take = False, []
    for is_positive, is_below in zip(positive, below):
        current = int(not chosen and is_positive and is_below)
        take.append(current)
        chosen = chosen or bool(current)
    result['cdfPositive'] = positive
    result['cdfBelow'] = below
    result['cdfTake'] = take
    result['positiveCount'] = sum(positive)
    result['lastPositive'] = max(i for i, value in enumerate(positive) if value)
    result['selectedCDFIndex'] = result['cdfRows'].index(result['sampledRow'])
    return result


@precision
def verify_sampling_operands(logits, raw_options, saved):
    """Semantic helper; verify_record additionally binds every actual record copy."""
    require(type(logits) is list and 3 <= len(logits) <= 5, 'Sampler requires three to five actual finite logits.')
    opt = options(raw_options, len(logits))
    for value in logits:
        fraction(value)
    require(type(saved) is dict and list(saved) == ['scaled','base','filters'], 'Semantic sampler evidence inventory differs.')
    scaled = [div(value, opt['temperature']) for value in logits]
    exact(saved['scaled'], scaled, 'sampler.scaled')
    base = verify_distribution(scaled, saved['base'])
    decisions = filter_evidence(base['P'], scaled, opt)
    exact(saved['filters'], decisions, 'sampler.filters')
    return dict(scaled=scaled, base=base, filters=decisions)


def checked_report(chapter, model_calls, draws, steps, tensors):
    """Success is emitted only after the complete ordered record comparison."""
    return dict(status='verified', chapter=f'IV-{chapter}',
                scope='complete-ordered-numeric-record', modelCalls=model_calls,
                rngDraws=draws, stepCount=steps, tensorCount=tensors,
                branchConditioning='Every discrete decision is exact conditional on independently validated saved binary64 operands; no universal elementary-library path claim.')


def verify_record(chapter, state, record):
    """Independently reject bad states or bind the entire actual conditional path."""
    require(chapter in (46,47), 'Only IV46/47 belong to this authority.')
    try:
        validated = (validate46 if chapter == 46 else validate47)(state)
    except Fault as error:
        require(type(record) is dict and list(record) == ['status','code','reason'],
                'An expected-fault record must contain only ordered status,code,reason.')
        exact(record['status'], 'unavailable', 'record.status')
        exact(record['code'], error.code, 'record.code')
        require(type(record['reason']) is str and bool(record['reason'].strip()),
                'An expected-fault record needs a nonempty actual string reason.')
        return dict(status='verified-expected-fault', chapter=f'IV-{chapter}',
                    code=error.code, scope='complete-unavailable-record')
    witness = Witness(numeric_record(record, chapter))
    if chapter == 46:
        verify46(witness, validated)
        calls, draws = 0, 1
    else:
        calls, draws = verify47(witness, *validated)
    return checked_report(chapter, calls, draws, len(witness.steps), len(witness.tensors))


_JSON_INT = int


def _json_integer(token):
    return -0.0 if token == '-0' else _JSON_INT(token)


def strict_json(source):
    def object_pairs(pairs):
        value = {}
        for key, item in pairs:
            require(key not in value, 'Duplicate JSON object field: '+key, 'INVALID_INPUT')
            value[key] = item
        return value
    def constant(value):
        raise Fault('INVALID_INPUT', 'Non-JSON numeric constant: '+value)
    return json.loads(source, object_pairs_hook=object_pairs,
                      parse_constant=constant, parse_int=_json_integer)


@precision
def mathematical_query(chapter, state):
    if chapter == 46:
        return mathematics46(state)
    raw, tokens = validate47(state)
    model = _old.forward({key: raw[key] for key in NUMERIC}, tokens['ids'])
    return dict(rawState=raw, prompt=tokens, firstForward=_old.encode(_old.forward_record(model)),
                firstRNG=rng(raw['seed']) if raw['strategy'] == 1 else None,
                branchConditioning='Initial-prefix enclosures only. Later prefixes depend on verified actual emissions; no ideal sequence is imposed.')


def cli(chapter, self_check):
    args = sys.argv[1:]
    if not args or args == ['--self-check']:
        # Deliberately outside JSON fault handling; a failed assertion is nonzero.
        self_check()
        print(f'IV{chapter} independent assertions complete')
        return 0
    try:
        require(args[0] in ('--verify','--math'), 'Use --verify JSON|- or --math [JSON|-].', 'INVALID_INPUT')
        mode, rest = args[0], args[1:]
        require(len(rest) == 1 if mode == '--verify' else len(rest) <= 1,
                'Supply exactly one complete JSON value or stdin marker.', 'INVALID_INPUT')
        value = ((defaults46() if chapter == 46 else defaults47()) if not rest
                 else strict_json(sys.stdin.read() if rest[0] == '-' else rest[0]))
        if mode == '--verify':
            fields(value, ('state','record'))
            result = verify_record(chapter, value['state'], value['record'])
        else:
            result = mathematical_query(chapter, value)
    except (Fault, ValueError, TypeError, OverflowError, KeyError, IndexError, AttributeError) as error:
        result = dict(status='verification-failed', chapter=f'IV-{chapter}',
                      code=error.code if isinstance(error, Fault) else 'INVALID_INPUT', reason=str(error))
        print(json.dumps(result, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
        return 1
    print(json.dumps(result, allow_nan=False, ensure_ascii=True, separators=(',', ':')))
    return 0


@precision
def distribution_graph(logits):
    """Stable independent graph even for derived logits far outside raw bounds.

    Earlier direct authority uses an unshifted Decimal truth partition because
    its raw logits are bounded. Derived helpers need this shifted partition to
    avoid Decimal exp(1e308) overflow for a valid stable binary64 distribution.
    """
    z = [Scalar(float(value)) for value in logits]
    maximum = Scalar(float(max(logits)))
    shifted = [value-maximum for value in z]
    terms = [value.library('exp') for value in shifted]
    denominator, sums = Scalar(0), []
    for term in terms:
        before = denominator
        denominator = denominator+term
        sums.append((before, denominator))
    log_s = denominator.library('ln')
    return dict(logits=z, maximum=maximum, shifted=shifted, terms=terms, sums=sums,
                denominator=denominator, logDenominator=log_s, lse=maximum+log_s,
                probabilities=[term/denominator for term in terms])




def numeric_record(record, chapter):
    """Require the full public record BEFORE making a private math projection."""
    names = ['status','outputs','steps','tensors']+(['texts'] if chapter == 47 else [])
    require(type(record) is dict and list(record) == names, 'Defined root inventory/order differs.')
    exact(record['status'], 'defined')
    require(type(record['steps']) is list and type(record['tensors']) is list, 'Evidence arrays must be actual lists.')
    result = dict(record)
    steps = []
    for item in record['steps']:
        require(type(item) is dict, 'Step must be an actual data record.')
        keys = list(item)
        require(keys == ['id','label','equation','explanation','inputs','outputs'], 'A public witness requires every full ordered step field.')
        for key in ('label','equation','explanation'):
            require(type(item[key]) is str and bool(item[key].strip()), 'Step prose must be actual nonempty strings.')
        require(type(item['id']) is str and type(item['inputs']) is dict and type(item['outputs']) is dict, 'Step identifier/operands are malformed.')
        for value in list(item['inputs'].values())+list(item['outputs'].values()):
            fraction(value)
        steps.append(dict(id=item['id'], inputs=item['inputs'], outputs=item['outputs']))
    require(len(set(item['id'] for item in steps)) == len(steps), 'Duplicate step identifier.')
    require(all(type(item) is dict and type(item.get('id')) is str for item in record['tensors']), 'Tensor identifiers are malformed.')
    require(len(set(item['id'] for item in record['tensors'])) == len(record['tensors']), 'Duplicate tensor identifier.')
    result['steps'] = steps
    return result


class Witness:
    """Ordered evidence collector for exactly the two signed chapter mechanisms."""
    def __init__(self, record):
        self.record, self.steps, self.tensors, self.libraries = record, [], [], {}

    def peek(self, identifier):
        index = len(self.steps)
        require(index < len(self.record['steps']), 'Missing actual step '+identifier)
        saved = self.record['steps'][index]
        exact(saved['id'], identifier)
        return saved['outputs']

    def step(self, identifier, inputs, outputs):
        expected = dict(id=identifier, inputs=inputs, outputs=outputs)
        self.peek(identifier)
        exact(self.record['steps'][len(self.steps)], expected, identifier)
        self.steps.append(expected)

    def tensor(self, identifier, shape, axes, values, provenance, dtype='float64', precision=None):
        self.tensors.append(dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype,
            values=list(values), provenance=provenance, precision=(0 if dtype == 'int32' else 8) if precision is None else precision))

    def vector(self, identifier, axis, values, provenance, dtype='float64', precision=None):
        self.tensor(identifier, [len(values)], [axis], values, provenance, dtype, precision)

    def integer(self, identifier, axis, values, provenance):
        self.vector(identifier, axis, values, provenance, 'int32')

    def extend_tensors(self, records, stem='', provenance=''):
        self.tensors.extend(dict(item, id=stem+item['id'], provenance=provenance+item['provenance'])
                            for item in records)

    def finish(self, outputs, texts=None):
        final = dict(outputs)
        for item in self.steps:
            final.update({item['id']+'_'+key: value for key, value in item['outputs'].items()})
        expected = dict(status='defined', outputs=final, steps=self.steps, tensors=self.tensors)
        if texts is not None:
            expected['texts'] = texts
        exact(self.record, expected)


def saved_library(actual, operand, name, cache, path):
    value = library(actual, operand, name, path)
    key = (name, fraction(operand))
    if key in cache:
        exact(value, cache[key], path+': deterministic library copy')
    cache[key] = value
    return value


def tensor_values(record, identifier):
    matches = [item for item in record['tensors'] if item['id'] == identifier]
    require(len(matches) == 1 and type(matches[0].get('values')) is list, 'Missing/duplicate tensor '+identifier)
    return matches[0]['values']


def bind_forward_graph(actual, expected, root, copies, path='forward'):
    """Earlier independent serializer's entire ordered graph and metadata."""
    if isinstance(expected, Scalar):
        enclose(actual, expected, path)
        key = id(expected)
        if key in copies:
            exact(actual, copies[key], path+': same saved scalar copy')
        copies[key] = actual
    elif type(expected) is dict and list(expected) == ['winner']:
        selector = expected['winner']
        V = len(tensor_values(root, 'ClassIDs'))
        t = selector['position']
        z = tensor_values(root, 'Logits')[t*V:(t+1)*V]
        for value in z:
            fraction(value)
        row = max(range(V), key=lambda c: (fraction(z[c]), -c))
        if selector['separated'] >= 0:
            exact(row, selector['separated'], path+': separated winner')
        value = row if selector['kind'] == 'row' else PUBLIC[row] if selector['kind'] == 'id' else tensor_values(root, 'P')[t*V+row]
        exact(actual, value, path)
    elif type(expected) is dict:
        require(type(actual) is dict and list(actual) == list(expected), path+': ordered keys differ.')
        for key, value in expected.items():
            bind_forward_graph(actual[key], value, root, copies, path+'.'+key)
    elif type(expected) in (list, tuple):
        require(type(actual) is list and len(actual) == len(expected), path+': ordered array differs.')
        for i, value in enumerate(expected):
            bind_forward_graph(actual[i], value, root, copies, path+f'[{i}]')
    else:
        exact(actual, expected, path)


@precision
def verify_forward(parameters, ids, saved, cache):
    """Fixed tiny forward validator, not a trace language/interpreter.

    First enclose every value with the old independent graph/57-tensor serializer;
    then enforce each actual primitive and exact aliases over the saved operands.
    """
    model = _old.forward(parameters, ids)
    expected = _old.forward_record(model)
    bind_forward_graph(saved, expected, saved, {})
    T, V = len(ids), 3+int(parameters['merges'])
    def lib(value, operand, name, path):
        return saved_library(value, operand, name, cache, path)
    for item in saved['steps']:
        name, x, y = item['id'], item['inputs'], item['outputs']
        def out(key, value):
            exact(y[key], value, name+'.'+key)
        if name.startswith(('ln1_','ln2_')) and name.endswith('_statistics'):
            total = add(x['x0'], x['x1']); mean = div(total, 2)
            centers = [sub(x[f'x{d}'], mean) for d in range(2)]
            squares = [mul(value, value) for value in centers]
            square_sum = add(*squares); variance = div(square_sum, 2)
            vp = add(variance, x['epsilon'])
            values = dict(sum=total, mean=mean, centered0=centers[0], centered1=centers[1],
                          square0=squares[0], square1=squares[1], squareSum=square_sum,
                          variance=variance, variancePlusEpsilon=vp)
            for key, value in values.items(): out(key, value)
            lib(y['denominator'], vp, 'sqrt', name+'.denominator')
        elif name.startswith(('ln1_','ln2_')) and '_feature_' in name:
            normalized = div(x['source'], x['denominator']); scaled = mul(normalized, x['gamma'])
            out('normalized', normalized); out('scaled', scaled); out('value', add(scaled, x['beta']))
        elif name.startswith('heads_project_'):
            p0, p1 = mul(x['x0'],x['w0']), mul(x['x1'],x['w1'])
            out('product0',p0); out('product1',p1); out('value',add(p0,p1))
        elif name.startswith('heads_permute_') or name.startswith('heads_concat_'):
            out('value',x['sourceValue'])
        elif name.startswith('rope_'):
            t = int(x['t'])
            truth = _old._tiny.trigonometry(t)
            for key in ('cos','sin'):
                enclose(y[key],truth[key],name+'.'+key)
                ck = (key,Q(t))
                if ck in cache: exact(y[key],cache[ck],name+': shared trigonometric copy')
                cache[ck] = y[key]
            out('frequency',1); out('angle',t)
            p = [mul(x['x0'],y['cos']),mul(x['x1'],y['sin']),mul(x['x0'],y['sin']),mul(x['x1'],y['cos'])]
            for i, value in enumerate(p): out(f'product{i}',value)
            out('rotated0',sub(p[0],p[1])); out('rotated1',add(p[2],p[3]))
        elif name.startswith('heads_score_'):
            lib(x['divisor'],2,'sqrt',name+'.divisor')
            p0,p1 = mul(x['q0'],x['k0']),mul(x['q1'],x['k1'])
            raw = add(p0,p1)
            out('product0',p0); out('product1',p1); out('raw',raw); out('score',div(raw,x['divisor']))
        elif name.startswith('heads_row_'):
            i = int(x['i']); maximum = max(x[f'score{j}'] for j in range(i+1))
            out('max',maximum)
            den, terms = 0.0, []
            for j in range(T):
                if j <= i:
                    shifted = sub(x[f'score{j}'],maximum); out(f'shifted{j}',shifted)
                    term = lib(y[f'term{j}'],shifted,'exp',name+f'.term{j}')
                    require(term >= 0,'Negative attention exponential.')
                else:
                    term = 0.0; out(f'term{j}',0)
                terms.append(term); den = add(den,term)
            require(den > 0,'Nonpositive attention denominator.'); out('denominator',den)
            for j in range(T):
                probability = div(terms[j],den) if j<=i else 0
                out(f'p{j}',probability)
                exact(tensor_values(saved,'Attentionprobabilities')[i*T+j], probability,
                      name+f': saved attention P[{j}] copy')
        elif name.startswith('heads_head_mix_'):
            total = 0.0
            for j in range(T):
                product = mul(x[f'p{j}'],x[f'v{j}']); total = add(total,product)
                out(f'product{j}',product); out(f'running{j}',total)
            out('value',total)
        elif name.startswith('heads_output_'):
            total = 0.0
            for j in range(2):
                product = mul(x[f'c{j}'],x[f'w{j}']); total = add(total,product)
                out(f'product{j}',product); out(f'running{j}',total)
            out('value',total)
        elif name.startswith(('residual1_','residual2_')):
            out('value',add(x['left'],x['right']))
        elif name.startswith('ffn_hidden_'):
            p0,p1 = mul(x['x0'],x['w0']),mul(x['x1'],x['w1']); total = add(p0,p1)
            out('product0',p0); out('product1',p1); out('sum',total); out('preactivation',add(total,x['bias']))
        elif name.startswith('ffn_relu_'):
            out('activation',max(0,x['preactivation']))
        elif name.startswith('ffn_output_'):
            total = 0.0
            for h in range(3):
                product = mul(x[f'h{h}'],x[f'w{h}']); total = add(total,product)
                out(f'product{h}',product); out(f'running{h}',total)
            out('sum',total); out('value',add(total,x['bias']))
        elif name.startswith('readout_'):
            p0,p1 = mul(x['y0'],x['u0']),mul(x['y1'],x['u1']); total = add(p0,p1)
            out('product0',p0); out('product1',p1); out('sum',total); out('logit',add(total,x['bias']))
        elif name.startswith('class_'):
            if name.endswith('_max'):
                out('max',max(x.values()))
            elif '_exp_' in name:
                shifted = sub(x['logit'],x['max']); out('shifted',shifted)
                lib(y['term'],shifted,'exp',name+'.term')
                require(y['term'] >= 0,'Negative readout exponential.')
            elif name.endswith('_normalize'):
                den = 0.0
                for c in range(V): den=add(den,x[f'term{c}']); out(f'running{c}',den)
                require(den > 0,'Nonpositive readout denominator.'); out('denominator',den)
                log_s=lib(y['logS'],den,'ln',name+'.logS'); out('lse',add(x['max'],log_s))
            elif '_probability_' in name:
                out('probability',div(x['term'],x['denominator']))
            elif name.endswith('_argmax'):
                t = int(name.split('_')[1]); z=[x[f'z{c}'] for c in range(V)]
                row=max(range(V),key=lambda c:(fraction(z[c]),-c))
                out('nextRow',row); out('nextID',PUBLIC[row]); out('nextProbability',tensor_values(saved,'P')[t*V+row])
            else:
                raise Fault('INVALID_WITNESS','Unexpected fixed forward class stage.')
        else:
            # Only literal gather/setup/reshape stages have no floating arithmetic;
            # the complete old independent record comparison already checks them.
            require(name.startswith(('input_','heads_reshape_')) or name == 'heads_setup',
                    'Unexpected fixed tiny forward stage: '+name)
    verify_forward_copies(saved, T, V, parameters)
    return dict(logits=tensor_values(saved,'Logits')[-V:], probabilities=tensor_values(saved,'P')[-V:],
                row=tensor_values(saved,'NextRows')[-1], id=tensor_values(saved,'NextIDs')[-1],
                greedyProbability=tensor_values(saved,'NextProbability')[-1])


def verify_forward_copies(saved, T, V, parameters):
    """Close recreated independent nodes at actual readout/attention boundaries.

    bind_forward_graph already binds every repeated Scalar identity exactly,
    including norm/projection/rotation/residual/FFN tensors. Attention's row
    distribution is independently recreated by the old serializer; its P must
    ALSO equal the actual mixture/tensor P. Maxima use saved logits, not centers.
    """
    steps = {item['id']: item for item in saved['steps']}
    def values(identifier):
        return tensor_values(saved, identifier)
    for t in range(T):
        z, p = values('Logits')[t*V:(t+1)*V], values('P')[t*V:(t+1)*V]
        winner = max(range(V), key=lambda c: (fraction(z[c]), -c))
        maximum = steps[f'class_{t}_max']
        exact(maximum['inputs'], {f'z{c}': z[c] for c in range(V)})
        exact(maximum['outputs'], dict(max=z[winner]))
        exact(values('Max')[t], z[winner])
        terms = [steps[f'class_{t}_exp_{c}']['outputs']['term'] for c in range(V)]
        norm = steps[f'class_{t}_normalize']
        exact(norm['inputs'], dict(**{f'term{c}': terms[c] for c in range(V)}, max=z[winner]))
        for c in range(V):
            readout = steps[f'readout_{t}_{c}']
            exact(readout['inputs'], dict(t=t,c=c,y0=values('Y')[2*t],u0=parameters[f'u0{c}'],
                                         y1=values('Y')[2*t+1],u1=parameters[f'u1{c}'],bias=parameters[f'b{c}']))
            exact(readout['outputs']['logit'], z[c])
            exp = steps[f'class_{t}_exp_{c}']
            exact(exp['inputs'], dict(t=t,c=c,logit=z[c],max=z[winner]))
            exact(values('Shifted')[t*V+c], exp['outputs']['shifted'])
            exact(values('Terms')[t*V+c], terms[c])
            probability = steps[f'class_{t}_probability_{c}']
            exact(probability['inputs'], dict(t=t,c=c,term=terms[c],denominator=norm['outputs']['denominator']))
            exact(probability['outputs'], dict(probability=p[c]))
        for tensor_id, key in [('Denominator','denominator'),('LogS','logS'),('LSE','lse')]:
            exact(values(tensor_id)[t], norm['outputs'][key])
        greedy = dict(nextRow=winner,nextID=PUBLIC[winner],nextProbability=p[winner])
        exact(steps[f'class_{t}_argmax']['inputs'], maximum['inputs'])
        exact(steps[f'class_{t}_argmax']['outputs'], greedy)
        for tensor_id, key in [('NextRows','nextRow'),('NextIDs','nextID'),('NextProbability','nextProbability')]:
            exact(values(tensor_id)[t], greedy[key])
        row = steps[f'heads_row_0_0_{t}']
        for j in range(T):
            exact(row['inputs'][f'score{j}'], values('Attentionscores')[t*T+j])
            exact(row['outputs'][f'p{j}'], values('Attentionprobabilities')[t*T+j])


def bind_distribution(w, logits, prefix):
    """Read only library witnesses; all other base operands are independently RN."""
    V, maximum = len(logits), max(logits)
    zinputs = {f'z{c}': value for c, value in enumerate(logits)}
    w.step(prefix+'_max', zinputs, dict(max=maximum))
    shifted, terms, running, denominator = [], [], [], 0.0
    for c, z in enumerate(logits):
        shift = sub(z, maximum)
        term = w.peek(prefix+f'_exp_{c}')['term']
        fraction(term)
        shifted.append(shift); terms.append(term)
        w.step(prefix+f'_exp_{c}', dict(c=c,logit=z,max=maximum), dict(shifted=shift,term=term))
        denominator = add(denominator,term); running.append(denominator)
    require(denominator > 0, 'Nonpositive saved base denominator.')
    log_s = w.peek(prefix+'_normalize')['logS']
    fraction(log_s)
    lse = add(maximum,log_s)
    norm = {f'running{c}': value for c,value in enumerate(running)}
    norm.update(denominator=denominator,logS=log_s,lse=lse)
    w.step(prefix+'_normalize', dict(**{f'term{c}': value for c,value in enumerate(terms)},max=maximum), norm)
    p = [div(value,denominator) for value in terms]
    for c in range(V):
        w.step(prefix+f'_probability_{c}', dict(c=c,term=terms[c],denominator=denominator), dict(probability=p[c]))
    winner = max(range(V),key=lambda c:(fraction(logits[c]),-c))
    w.step(prefix+'_argmax', zinputs, dict(nextRow=winner,nextID=PUBLIC[winner],nextProbability=p[winner]))
    base = dict(max=maximum,shifted=shifted,terms=terms,running=running,denominator=denominator,
                logS=log_s,lse=lse,P=p,greedyRow=winner,greedyID=PUBLIC[winner],greedyProbability=p[winner])
    return verify_distribution(logits,base,w.libraries)


def bind_sampling(w, logits, raw_options, prefix='sample'):
    """The adopted sampler's full ordered steps, 39 tensors and exact branches."""
    V, opt = len(logits), options(raw_options,len(logits))
    scaled = [div(value,opt['temperature']) for value in logits]
    w.step(prefix+'_scale', dict(temperature=opt['temperature'],**{f'logit{c}':v for c,v in enumerate(logits)}),
           {f'scaled{c}':v for c,v in enumerate(scaled)})
    base = bind_distribution(w,scaled,prefix+'_base')
    d = filter_evidence(base['P'],scaled,opt)
    x, y = {}, {}
    for c in range(V): x.update({f'scaled{c}':scaled[c],f'publicID{c}':PUBLIC[c]})
    for r,c in enumerate(d['rank']): y.update({f'compact{r}':c,f'publicID{r}':PUBLIC[c],f'score{r}':scaled[c]})
    w.step(prefix+'_rank',x,y)
    x, y = dict(topK=opt['topK']), {}
    for r,c in enumerate(d['rank']):
        x.update({f'compact{r}':c,f'publicID{r}':PUBLIC[c],f'baseP{r}':base['P'][c]})
        y[f'keep{r}'] = int(r<opt['topK'])
        if r<opt['topK']:
            x[f'before{r}'] = 0 if r==0 else d['topKRunning'][r-1]
            y[f'running{r}'] = d['topKRunning'][r]
    y['mass'] = d['topKMass']; w.step(prefix+'_topk_mass',x,y)
    x = dict(mass=d['topKMass'])
    for c in range(V): x.update({f'baseP{c}':base['P'][c],f'keep{c}':d['topKMask'][c]})
    w.step(prefix+'_topk_normalize',x,{f'topKP{c}':d['topKP'][c] for c in range(V)})
    x,y = dict(topP=opt['topP'],topK=opt['topK']),{}
    for r,c in enumerate(d['nucleusRows']):
        x.update({f'compact{r}':c,f'publicID{r}':PUBLIC[c],f'topKP{r}':d['topKP'][c],f'before{r}':d['nucleusBefore'][r]})
        y.update({f'running{r}':d['nucleusRunning'][r],f'keep{r}':1,f'crossed{r}':d['nucleusCrossed'][r],f'continue{r}':d['nucleusContinue'][r]})
    y['candidateCount'] = d['candidateCount']; w.step(prefix+'_nucleus',x,y)
    x,y = {},{}
    for r,c in enumerate(d['nucleusRows']):
        x.update({f'compact{r}':c,f'topKP{r}':d['topKP'][c],f'before{r}':0 if r==0 else d['nucleusMassRunning'][r-1]})
        y[f'running{r}'] = d['nucleusMassRunning'][r]
    y['mass'] = d['nucleusMass']; w.step(prefix+'_final_mass',x,y)
    x = dict(mass=d['nucleusMass'])
    for c in range(V): x.update({f'topKP{c}':d['topKP'][c],f'keep{c}':d['nucleusMask'][c]})
    w.step(prefix+'_final_normalize',x,{f'finalP{c}':d['finalP'][c] for c in range(V)})
    x,y = {},{}
    for i,c in enumerate(d['cdfRows']):
        x.update({f'compact{i}':c,f'publicID{i}':PUBLIC[c],f'probability{i}':d['finalP'][c],f'before{i}':d['cdfBefore'][i]})
        y.update({f'running{i}':d['cdf'][i],f'positive{i}':d['cdfPositive'][i]})
    y.update(positiveCount=d['positiveCount'],lastPositive=d['lastPositive']); w.step(prefix+'_cdf',x,y)
    draw = d['rng']
    w.step(prefix+'_rng',dict(seed=opt['seed'],multiplier=1664525,increment=1013904223,modulus=M),
           dict(signedProduct=draw['signedLowProduct'],sum=draw['sum'],nextSeed=draw['nextSeed'],uniform=draw['uniform'],drawCount=1))
    x,y = dict(uniform=draw['uniform']),{}
    for i,c in enumerate(d['cdfRows']):
        x.update({f'compact{i}':c,f'probability{i}':d['finalP'][c],f'cumulative{i}':d['cdf'][i]})
        y.update({f'positive{i}':d['cdfPositive'][i],f'below{i}':d['cdfBelow'][i],f'take{i}':d['cdfTake'][i]})
    y.update(fallback=d['fallback'],selectedCDFIndex=d['selectedCDFIndex'],sampledRow=d['sampledRow'],sampledID=d['sampledID'],
             sampledProbability=d['sampledProbability'],candidateCount=d['candidateCount'])
    w.step(prefix+'_select',x,y)
    w.vector('InputLogits','Class',logits,'Validated actual sampler logits; derived logits are not clipped.')
    w.vector('ScaledLogits','Class',scaled,'Actual InputLogits/temperature in compact order.')
    bp = 'Full scaled-logit base distribution; its Next metadata is greedy, not sampled. '
    w.integer('BaseClassIDs','Class',list(PUBLIC[:V]),bp+'Active compact prefix [97,98,512,256,257]; public IDs are labels, not offsets.')
    for identifier,axis,vals,source,dtype in [
        ('Z','Class',scaled,'Actual finite computed input logits; no derived-input clipping.','float64'),
        ('Shifted','Class',base['shifted'],'Z minus the saved active maximum.','float64'),
        ('Terms','Class',base['terms'],'Actual exp(Shifted), before normalization.','float64'),
        ('Denominator','Scalar',[base['denominator']],'Actual left-to-right sum of active shifted terms.','float64'),
        ('LogS','Scalar',[base['logS']],'Natural logarithm of Denominator.','float64'),
        ('LSE','Scalar',[base['lse']],'Saved max+LogS in binary64.','float64'),
        ('P','Class',base['P'],'Terms/Denominator for active classes only, without clipping or padding.','float64'),
        ('NextRow','Decision',[base['greedyRow']],'Lowest compact index among highest computed logits.','int32'),
        ('NextID','Decision',[base['greedyID']],'Public class ID gathered at NextRow.','int32'),
        ('NextProbability','Decision',[base['greedyProbability']],'Stored P gathered at the computed-logit winner.','float64'),
    ]: w.vector('Base'+identifier,axis,vals,bp+source,dtype)
    for identifier,axis,vals,source,dtype in [
        ('RankCompact','Rank',d['rank'],'Descending computed ScaledLogits; exact ties ascend public ID.','int32'),
        ('RankIDs','Rank',d['rankIDs'],'Public IDs gathered at RankCompact.','int32'),
        ('TopKMask','Class',d['topKMask'],'Complete active compact mask; first topK ranks are1.','int32'),
        ('TopKRunning','TopKRank',d['topKRunning'],'Actual baseP rank-order running sums from zero.','float64'),
        ('TopKMass','Scalar',[d['topKMass']],'Last actual TopKRunning value, required positive.','float64'),
        ('TopKP','Class',d['topKP'],'Kept BaseP/TopKMass; removed compact classes exact0.','float64'),
        ('NucleusCompact','NucleusRank',d['nucleusRows'],'Actual visited top-k rank prefix, including first crossing; topP1 visits all.','int32'),
        ('NucleusIDs','NucleusRank',d['nucleusIDs'],'Public IDs at actual visited nucleus ranks.','int32'),
        ('NucleusBefore','NucleusRank',d['nucleusBefore'],'Actual cumulative operand before each visited TopKP addition.','float64'),
        ('NucleusRunning','NucleusRank',d['nucleusRunning'],'Actual cumulative TopKP in visited rank order.','float64'),
        ('NucleusCrossed','NucleusRank',d['nucleusCrossed'],'Exact saved cumulative>=topP predicate for each visit.','int32'),
        ('NucleusContinue','NucleusRank',d['nucleusContinue'],'Actual next-visit decision, including topP===1 special policy.','int32'),
        ('FinalMask','Class',d['nucleusMask'],'Complete active compact mask of actually visited nucleus entries.','int32'),
        ('FinalRunning','NucleusRank',d['nucleusMassRunning'],'Second actual kept TopKP mass accumulation in rank order, from zero.','float64'),
        ('FinalMass','Scalar',[d['nucleusMass']],'Last actual FinalRunning value, required positive.','float64'),
        ('FinalP','Class',d['finalP'],'Actual kept TopKP/FinalMass; all removed entries exact0.','float64'),
        ('CDFCompact','CDFEntry',d['cdfRows'],'Retained compact indices sorted separately by ascending public ID.','int32'),
        ('CDFIDs','CDFEntry',d['cdfIDs'],'Ascending public IDs, including retained zero-probability entries.','int32'),
        ('CDFBefore','CDFEntry',d['cdfBefore'],'Actual final-P cumulative operand before each public-order addition.','float64'),
        ('CDFRunning','CDFEntry',d['cdf'],'Actual public-order cumulative sum; last entry is not forced to1.','float64'),
    ]: w.vector(identifier,axis,vals,source,dtype)
    w.vector('RNGState','StateEndpoint',[opt['seed'],draw['nextSeed']],
             'Initial and next unsigned uint32 states stored exactly in float64, without int32 conversion.',precision=0)
    w.vector('RNGArithmetic','IntegerOperand',[draw['signedLowProduct'],draw['increment'],draw['sum']],
             'Actual signed imul low32 product, increment and exact integer-valued sum in float64.',precision=0)
    w.vector('Uniform','Draw',[draw['uniform']],'Exact dyadic nextSeed/2^32, in [0,1); exactly one draw.')
    w.integer('SampledRow','Decision',[d['sampledRow']],'Compact class selected from the actual final CDF and draw.')
    w.integer('SampledID','Decision',[d['sampledID']],'Public ID at SampledRow; distinct from BaseNextID greedy metadata.')
    w.vector('SampledProbability','Decision',[d['sampledProbability']],'Stored FinalP gathered at SampledRow, never the base greedy probability.')
    return dict(d,base=base,scaled=scaled)


def verify46(w, raw):
    V = raw['V']
    w.step('setup',raw,dict(classCount=V,rawLogitCount=5))
    w.vector('RawZ','ModelRow',[raw[f'z{c}'] for c in range(5)],'All five validated editable raw logits, including inactive slots.')
    d = bind_sampling(w,[raw[f'z{c}'] for c in range(V)],{key:raw[key] for key in OPTIONS})
    draw,base = d['rng'],d['base']
    w.step('finish',dict(sampledRow=d['sampledRow'],selectedCDFIndex=d['selectedCDFIndex']),
           dict(sampledID=d['sampledID'],sampledProbability=d['sampledProbability'],candidateCount=d['candidateCount'],nextSeed=draw['nextSeed']))
    w.finish(dict(sampledID=d['sampledID'],sampledProbability=d['sampledProbability'],candidateCount=d['candidateCount'],nextSeed=draw['nextSeed'],
        classCount=V,sampledRow=d['sampledRow'],selectedCDFIndex=d['selectedCDFIndex'],positiveCount=d['positiveCount'],fallback=d['fallback'],
        drawCount=1,initialSeed=raw['seed'],uniform=draw['uniform'],temperature=raw['temperature'],topK=raw['topK'],topP=raw['topP'],
        baseGreedyRow=base['greedyRow'],baseGreedyID=base['greedyID'],baseGreedyProbability=base['greedyProbability'],
        max=base['max'],denominator=base['denominator'],logS=base['logS'],logsumexp=base['lse'],
        topKMass=d['topKMass'],finalMass=d['nucleusMass'],cdfTotal=d['cdf'][-1],rawLogitCount=5))
    require(len(w.steps)==2*V+15 and len(w.tensors)==40,'IV46 complete inventory count differs.')


def verify_recomputed_prefix(previous, current, prior_length, V):
    """Same retained causal prefix and parameters imply identical saved copies."""
    for identifier,width in [('Y',2),('Logits',V),('P',V)]:
        exact(tensor_values(current,identifier)[:prior_length*width],
              tensor_values(previous,identifier), 'recomputed-prefix.'+identifier)


def bind_call(w, parameters, observed, call_index):
    """Unscope exactly one fixed old forward record, then restore actual metadata."""
    T, V = len(observed), 3+int(parameters['merges'])
    prefix,stem = f'call{call_index}_',f'Call{call_index}'
    count = T*T+43*T+3*T*V+4
    start = len(w.steps)
    steps = w.record['steps'][start:start+count]
    require(len(steps)==count and all(item['id'].startswith(prefix) for item in steps), 'Incomplete/wrong call step scope.')
    steps = [dict(item,id=item['id'][len(prefix):]) for item in steps]
    start = len(w.tensors)
    tensors = w.record['tensors'][start:start+57]
    provenance = f'Actual call{call_index} '+('prefill' if call_index==0 else 'uncached full-prefix decode')+f', absolute positions 0..{T-1}. '
    require(len(tensors)==57, 'Each actual call requires all57 tensors.')
    local = []
    for item in tensors:
        require(item['id'].startswith(stem) and type(item.get('provenance')) is str and item['provenance'].startswith(provenance),
                'Wrong call tensor scope/provenance.')
        local.append(dict(item,id=item['id'][len(stem):],provenance=item['provenance'][len(provenance):]))
    saved = dict(steps=steps,tensors=local)
    last = verify_forward(parameters,observed,saved,w.libraries)
    for item in steps: w.step(prefix+item['id'],item['inputs'],item['outputs'])
    w.extend_tensors(local,stem,provenance)
    return saved,last


def verify47(w, raw, tokens):
    parameters = {key:raw[key] for key in NUMERIC}
    V, N, sampling = 3+int(raw['merges']),len(tokens['ids']),raw['strategy']==1
    p09,tok = _old.tokenizer_record(raw)
    exact(tensor_values(tok,'TargetIDs'),tokens['ids'],'independent-prompt-IDs')
    exact(tensor_values(tok,'SourceBytes'),tokens['bytes'],'independent-prompt-bytes')
    w.step('setup',dict(**parameters,strategy=raw['strategy'],**{key:raw[key] for key in OPTIONS},maxNew=raw['maxNew']),
           dict(utf16Units=len(raw['text']),byteBound=6,promptTokenBound=3,promptTokens=N,classCount=V))
    for item in tok['steps']: w.step('tokenizer_'+item['id'],item['inputs'],item['outputs'])
    w.extend_tensors(tok['tensors'],'Tokenizer','Prompt BPE with EOS off, once. ')
    observed,result_ids,generated = list(tokens['ids']),list(tokens['ids']),[]
    consumed,lengths,last_rows,positions,rows,model_p,base_p,policy_p,work_running,score_running = ([] for _ in range(10))
    seed,work,scores,draws,stop = raw['seed'],0,0,0,0
    summary,previous = {},None
    for j in range(raw['maxNew']):
        require(1<=len(observed)<=3 and 512 not in observed,'Invalid reconstructed observed prefix.')
        saved,last = bind_call(w,parameters,observed,j)
        if previous is not None:
            verify_recomputed_prefix(previous,saved,lengths[-1],V)
            consumed[-1]=1
        previous = saved
        T,slot,seed_before = len(observed),len(result_ids),seed
        work+=T; scores+=T*T
        selected_row,selected_id = last['row'],last['id']
        sample_summary = {}
        if sampling:
            tensor_start = len(w.tensors)
            opt = dict(temperature=raw['temperature'],topK=raw['topK'],topP=raw['topP'],seed=seed)
            sample = bind_sampling(w,last['logits'],opt,f'call{j}_sample')
            scoped = w.tensors[tensor_start:]
            del w.tensors[tensor_start:]
            w.extend_tensors(scoped,f'Call{j}Sample',f'Actual call{j} last-row sampling. ')
            if raw['temperature']==1:
                exact(sample['base']['P'],last['probabilities'],'temperature1.baseP-is-modelP')
            selected_row,selected_id = sample['sampledRow'],sample['sampledID']
            base_p.append(sample['base']['P'][selected_row]); policy_p.append(sample['sampledProbability'])
            seed=sample['rng']['nextSeed']; draws+=1
            sample_summary = {f'call{j}SelectedSamplingProbability':policy_p[-1],f'call{j}SelectedTemperatureBaseProbability':base_p[-1],
                              f'call{j}Uniform':sample['rng']['uniform'],f'call{j}CandidateCount':sample['candidateCount'],f'call{j}Fallback':sample['fallback']}
        selected_model_p = last['probabilities'][selected_row]
        decision = dict(selectedRow=selected_row,selectedID=selected_id,selectedModelProbability=selected_model_p)
        if sampling: decision.update(selectedTemperatureBaseProbability=base_p[-1],selectedSamplingProbability=policy_p[-1])
        decision.update(seedAfter=seed,rngDrawCount=draws,cacheUsed=0,cacheEntries=0)
        w.step(f'call{j}_decision',dict(callIndex=j,observedLength=T,lastRow=T-1,outputPosition=slot,strategy=raw['strategy'],seedBefore=seed_before),decision)
        generated.append(selected_id); result_ids.append(selected_id); consumed.append(0)
        eos,budget,context = int(selected_id==512),int(len(generated)>=raw['maxNew']),int(len(result_ids)>3)
        stop = 1 if eos else 2 if budget else 3 if context else 0
        w.step(f'call{j}_append',dict(selectedID=selected_id,EOS=512,outputPosition=slot,maxNew=raw['maxNew'],contextLimit=3),
               dict(generatedTokens=len(generated),logicalResultTokenCount=len(result_ids),stoppedEOS=eos,budgetReached=budget,contextExceeded=context,stopCode=stop,continueLoop=int(stop==0)))
        lengths.append(T); last_rows.append(T-1); positions.append(slot); rows.append(selected_row); model_p.append(selected_model_p)
        work_running.append(work); score_running.append(scores)
        summary.update({f'call{j}WorkTokens':T,f'call{j}ScoreCells':T*T,f'call{j}LastRow':T-1,f'call{j}OutputPosition':slot,
                        f'call{j}SelectedRow':selected_row,f'call{j}SelectedID':selected_id,f'call{j}SelectedModelProbability':selected_model_p,
                        f'call{j}SeedBefore':seed_before,f'call{j}SeedAfter':seed,f'call{j}StopCode':stop,**sample_summary})
        if stop: break
        observed = list(result_ids)
    require(stop in (1,2,3),'Bounded generation must finish after an actual append.')
    calls,new_consumed = len(generated),sum(consumed)
    expansions = {97:[97],98:[98]}
    for rule in tokens['rules']:
        expansion = expansions[rule['left']]+expansions[rule['right']]
        exact(rule['bytes'],expansion,'learned-rule-expansion')
        expansions[rule['id']] = expansion
    storage = []
    for i,identifier in enumerate(result_ids[:-1] if stop==1 else result_ids):
        piece = expansions[identifier]
        w.step(f'result_expand_{i}',dict(index=i,id=identifier),
               dict(byteOffset=len(storage),byteWidth=len(piece),**{f'byte{k}':v for k,v in enumerate(piece)}))
        storage.extend(piece)
    if stop==1: w.step('result_strip_eos',dict(index=len(result_ids)-1,id=512),dict(stripped=1))
    decoded = bytes(storage).decode('utf-8',errors='strict')
    for item in p09.scalar_records(p09.truth24(decoded),'result'): w.step(item['id'],item['inputs'],item['outputs'])
    for identifier,axis,vals,provenance in [
        ('PromptIDs','PromptPosition',tokens['ids'],'Actual EOS-off BPE prompt, tokenized exactly once.'),
        ('GeneratedIDs','Emission',generated,'Actual emitted public IDs in decision order, including a stopping EOS if present.'),
        ('ResultIDs','LogicalPosition',result_ids,'Exact prompt IDs followed by actual emissions; no retokenization.'),
        ('ConsumedGenerated','Emission',consumed,'1 only if this generated ID was actually fed into a subsequent forward call; terminal tail remains0.'),
        ('ObservedIDs','ObservedPosition',observed,'Exact prefix processed by the final actual forward call; excludes the terminal emitted tail.'),
        ('CallLengths','ModelCall',lengths,'Actual number of observed token rows in each full-prefix call.'),
        ('CallLastRows','ModelCall',last_rows,'Actual last computed row used for each decision.'),
        ('OutputPositions','Emission',positions,'Absolute logical output slot selected by each last-row decision; terminal slot has no computed row.'),
        ('SelectedRows','Emission',rows,'Actual selected compact class for each emission.'),
    ]: w.integer(identifier,axis,vals,provenance)
    w.vector('SelectedModelProbabilities','Emission',model_p,'Actual unscaled last-row model P gathered at each selected compact class, including sampled non-greedy choices.')
    if sampling:
        w.vector('SelectedTemperatureBaseProbabilities','Emission',base_p,'Selected compact-class probabilities from the actual full temperature-scaled base distribution, before filtering.')
        w.vector('SelectedSamplingProbabilities','Emission',policy_p,'Actual FinalP gathered at each selected compact class; sampling-policy probability, separate from raw model P.')
    for identifier,axis,vals,provenance in [
        ('WorkRunning','ModelCall',work_running,'Actual cumulative number of token rows recomputed, including old-prefix rows.'),
        ('ScoreRunning','ModelCall',score_running,'Actual cumulative full T*T raw query/key score cells, including future masked cells.'),
        ('PendingID','PendingTail',[generated[-1]],'Final emitted logical ID, not processed by an extra neural call.'),
        ('PendingPosition','PendingTail',[len(result_ids)-1],'Logical slot of final unprocessed emitted ID; not a fabricated forward position.'),
        ('ResultBytes','Bytes',storage,'Actual learned-piece expansions passed to the strict reverse decoder; stopping EOS emits no bytes.'),
    ]: w.integer(identifier,axis,vals,provenance)
    w.step('finish',dict(promptTokens=N,maxNew=raw['maxNew'],strategy=raw['strategy'],initialSeed=raw['seed']),
           dict(generatedTokens=calls,modelCalls=calls,workTokens=work,finalSeed=seed,newTokensConsumed=new_consumed,rngDrawCount=draws,
                logicalResultTokenCount=len(result_ids),stopCode=stop,resultByteCount=len(storage)))
    outputs = dict(generatedTokens=calls,modelCalls=calls,workTokens=work,finalSeed=seed,promptTokens=N,newTokensConsumed=new_consumed,
                   generatedCount=calls,logicalResultTokenCount=len(result_ids),cacheUsed=0,cacheEntries=0,stoppedEOS=int(stop==1),
                   stopCode=stop,stoppedContext=int(stop==3),stoppedBudget=int(stop==2),currentObservedLength=len(observed),rngDrawCount=draws,
                   scoreCells=scores,pendingTail=1,pendingID=generated[-1],pendingPosition=len(result_ids)-1,selectedID=generated[-1],selectedModelProbability=model_p[-1])
    if sampling: outputs.update(selectedTemperatureBaseProbability=base_p[-1],selectedSamplingProbability=policy_p[-1])
    outputs.update(classCount=V,actualMerges=raw['merges'],strategy=raw['strategy'],temperature=raw['temperature'],topK=raw['topK'],topP=raw['topP'],
                   initialSeed=raw['seed'],maxNew=raw['maxNew'],B=1,D=2,H=1,Dk=2,Dv=2,hiddenWidth=3,byteBound=6,contextLimit=3,resultByteCount=len(storage))
    outputs.update(summary)
    for key in ('corpusBytes','byteCount','actualMerges','tokenCount','requestedMerges','corpusTokens','eos','byteBound','vocabularyItems','corpusEqual','equal'):
        outputs['tokenizer_'+key] = tok['outputs'][key]
    texts = dict(input=raw['text'],decoded=decoded,
        strategy='Sampling: temperature, full stable P, public-ID score ties, top-k, top-p, final normalization, ascending-public-ID CDF; one LCG draw per decision.' if sampling else 'Greedy: highest actual unscaled computed logit; exact ties retain lowest compact class; zero RNG draws.',
        stopReason='EOS' if stop==1 else 'TOKEN_BUDGET' if stop==2 else 'CONTEXT_LIMIT',
        stopPolicy='After appending: EOS first, then maxNew budget, then whether another full-prefix call would exceed three observed tokens.',
        pendingPolicy='The final emitted ID is logical output only. It is not fed through an extra forward call, RoPE position, embedding gather or readout.',
        cachePolicy='First call is prefill; subsequent call is uncached full-prefix decode at absolute positions 0..T-1. cacheUsed=0, cacheEntries=0.',
        platformPolicy='A seed fixes the LCG stream. Elementary-library rounding near filter or CDF boundaries may change a valid token path; each actual saved path needs conditional-witness verification.',
        modelVocabulary=['0: a / ID97','1: b / ID98','2: EOS / ID512','3: ab / ID256 (merges>=1)','4: abab / ID257 (merges=2)'])
    texts.update({'tokenizer_'+key:value for key,value in tok['texts'].items()})
    w.finish(outputs,texts)
    require(len(w.steps)<=436 and new_consumed==calls-1 and draws==(calls if sampling else 0),'IV47 work/trace/draw invariant differs.')
    return calls,draws


def check_record_mutations(chapter, state, record):
    """DEFERRED assertions on a caller-supplied ACTUAL full output, never a fixture generator.

    No query/import calls this. D3 may invoke it on each actual implementation
    after clearance. The prefix guard is exercised directly so a local alias
    rejection cannot mask a missing cross-call equality check.
    """
    assert verify_record(chapter,state,record)['status']=='verified'
    def rejects(action):
        try:
            action()
        except Fault as error:
            assert error.code=='INVALID_WITNESS'
        else:
            raise AssertionError('A broken actual-record witness was accepted.')
    def clone():
        return json.loads(json.dumps(record,allow_nan=False))
    missing = clone(); del missing['steps'][0]['label']
    rejects(lambda: verify_record(chapter,state,missing))
    projected = clone()
    projected['steps'] = [dict(id=s['id'],inputs=s['inputs'],outputs=s['outputs']) for s in projected['steps']]
    rejects(lambda: verify_record(chapter,state,projected))
    mixed = clone(); s=mixed['steps'][-1]
    mixed['steps'][-1] = dict(id=s['id'],inputs=s['inputs'],outputs=s['outputs'])
    rejects(lambda: verify_record(chapter,state,mixed))
    wrong_bool = clone(); wrong_bool['steps'][0]['outputs'][next(iter(wrong_bool['steps'][0]['outputs']))]=True
    rejects(lambda: verify_record(chapter,state,wrong_bool))
    wrong_fallback = clone()
    for s in wrong_fallback['steps']:
        if s['id'].endswith('_select') and 'fallback' in s['outputs']:
            s['outputs']['fallback']=1-s['outputs']['fallback']
            rejects(lambda: verify_record(chapter,state,wrong_fallback))
            break
    if chapter==47:
        stale = clone()
        selected = tensor_values(stale,'SelectedModelProbabilities')
        selected[-1]=math.nextafter(selected[-1],math.inf)
        # Only the LAST outer modelP tensor copy changes; every forward/earlier
        # prefix/sampler/decision/summary remains valid until exact final binding.
        rejects(lambda: verify_record(chapter,state,stale))
        if record['outputs']['modelCalls']==2:
            def call_copy(j):
                return dict(tensors=[dict(item,id=item['id'][5:]) for item in clone()['tensors']
                                     if item['id'] in [f'Call{j}Y',f'Call{j}Logits',f'Call{j}P']])
            previous,current = call_copy(0),call_copy(1)
            V,N = int(record['outputs']['classCount']),int(tensor_values(record,'CallLengths')[0])
            verify_recomputed_prefix(previous,current,N,V)
            # This is a changed old-prefix value WITHIN its continuous enclosure;
            # the direct copy guard must still reject it, before any other guard.
            raw,_ = validate47(state)
            model = _old.forward({key:raw[key] for key in NUMERIC},tensor_values(record,'Call1InputIDs'))
            mutation = None
            for identifier,width,graph in [('Y',2,model['Y']),('Logits',V,model['logits']),
                    ('P',V,[r['probabilities'] for r in model['rows']])]:
                points = _old._tiny.flatten(graph)
                for i,value in enumerate(tensor_values(current,identifier)[:N*width]):
                    for direction in (math.inf,-math.inf):
                        changed = math.nextafter(value,direction)
                        point = D.from_float(changed)
                        if math.isfinite(changed) and points[i].interval.lo <= point <= points[i].interval.hi:
                            mutation = (identifier,i,changed)
                            break
                    if mutation is not None: break
                if mutation is not None: break
            assert mutation is not None, 'Need an adjacent in-enclosure prefix point for this deferred case.'
            identifier,i,changed = mutation
            tensor_values(current,identifier)[i]=changed
            rejects(lambda: verify_recomputed_prefix(previous,current,N,V))


if __name__ == '__main__':
    # Deferred leaf entry point; chapter queries belong to the two wrapper CLIs.
    if len(sys.argv) == 1 or sys.argv[1:] == ['--self-check']:
        source_self_check()
        print('IV46/47 independent operand assertions complete')
    else:
        print(json.dumps(dict(status='verification-failed', code='INVALID_INPUT',
              reason='Use iv46_decimal.py or iv47_decimal.py for chapter --verify/--math queries.'),
              allow_nan=False, separators=(',', ':')))
        sys.exit(1)
