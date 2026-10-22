"""Independent IV53 mechanisms; SOURCE ONLY, every execution UNRUN.

FIRST + IEEE zero-sign derivations precede new A/B reads in C_MATH_REVIEW.md.
Only the old independent training authority is loaded. No producer/canonical,
NumPy, TS parser, discovery, implicit check leaf, or history/issuance registry.
verify_mechanisms is semantic evidence only; bind_public verifies the whole
owner-adopted ordered record, with independent arithmetic and word-exact copies.
"""
from copy import deepcopy
from fractions import Fraction as Q
from pathlib import Path
import importlib.util
import json
import math
import struct

_spec = importlib.util.spec_from_file_location(
    '_iv53_independent_old_training', Path(__file__).resolve().with_name('training_authority.py'))
_p = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_p)
_a, _rn = _p._a, _p._rn
Fault, require = _p.Fault, _p.require
FIELDS = ('seed', 'split', 'mode', 'eta', 'optimizer')
STATE_FIELDS = ('theta', 'm', 'v', 'tAdam', 'completedUpdates', 'rng', 'order', 'cursor', 'epoch')
CONFIG_FIELDS = ('optimizer', 'eta', 'beta1', 'beta2', 'epsilon')
DEFAULT_STATE = dict(seed=0, split=1, mode=0, eta=0.1, optimizer=1)
M = 4294967296
TEXT_CAP = 8192  # UTF-16 code units, matching JS length, not Python code points.
COUNTER_CAP = 3
SEMANTIC_ONLY = 'Independent conditional mechanism evidence; public binding is a separate obligation.'
PREMISES = (
    'separate binary64 RN-even +,-,*,/; gradual underflow; no FMA; explicit IEEE zero signs',
    'actual sqrt/exp/log outcomes satisfy independent outward four-ULP elementary enclosures',
    'sqrt preserves signed zero; exp zero is positive; log zero has the sign prescribed in FIRST',
    'actual pow(1/2,t) equals exact dyadic 1/2,1/4,1/8 at t=1,2,3',
    'old full encoder witness is numeric, with no stronger old zero-sign origin claim',
    'one consistent maximum policy across all new readouts: JS Math.max (+0 wins) or Python first maximum; ordered-operand repetitions have identical bits',
    'same-backend deterministic operation order; no cross-language bit-identity assertion',
)


class SemanticFault(Fault):
    def __init__(self, code, field, stage):
        reason = ('checkpoint text exceeds 8192 UTF-16 code units.'
                  if field == 'checkpoint' and stage == 'text-cap' else field+': '+stage)
        super().__init__(code, reason)
        self.field, self.stage = field, stage


def guard(ok, code, field, stage):
    if not ok:
        raise SemanticFault(code, field, stage)


def finite(value, field):
    guard(type(value) in (int, float) and
          (type(value) is int or math.isfinite(value)), 'NONFINITE', field, 'finite-number')
    return value


def integer(value, field, low, high):
    finite(value, field)
    # Bound arbitrary Python ints BEFORE conversion; 1.0 has integer VALUE semantics.
    guard(low <= value <= high and (type(value) is int or value.is_integer()),
          'INVALID_INPUT', field, 'integer-domain')
    return int(value)


def binary64(value, field):
    finite(value, field)
    guard(type(value) is float or abs(value) <= (2**53-1)*2**971,
          'NONFINITE', field, 'binary64-overflow')
    return float(value)


def own_fields(value, names, field):
    guard(type(value) is dict, 'INVALID_INPUT', field, 'plain-object')
    guard(all(type(key) is str for key in value) and set(value) == set(names),
          'INVALID_INPUT', field, 'own-fields')


def dense(value, count, field):
    guard(type(value) is list and len(value) == count, 'INVALID_INPUT', field, 'array-shape')
    return list(value)


def raw_state(state):
    """JSON analogue: JS prototype/symbol/accessor guards remain owner test-source."""
    own_fields(state, FIELDS, 'state')
    raw = {key: state[key] for key in FIELDS}
    for key in FIELDS:  # ALL finite/type checks before ANY domain check.
        finite(raw[key], key)
    integer(raw['seed'], 'seed', 0, M-1)
    guard(raw['split'] in (1, 2), 'INVALID_INPUT', 'split', 'numeric-domain')
    guard(raw['mode'] in (0, 1, 2, 3), 'INVALID_INPUT', 'mode', 'numeric-domain')
    guard(0 <= raw['eta'] <= 1, 'INVALID_INPUT', 'eta', 'numeric-domain')
    guard(raw['optimizer'] in (0, 1), 'INVALID_INPUT', 'optimizer', 'numeric-domain')
    # Discrete raw slots have integer VALUE semantics; eta is a saved float.
    return {key: float(raw[key]) if key == 'eta' else int(raw[key]) for key in FIELDS}


def configuration(raw):
    return dict(optimizer=int(raw['optimizer']), eta=raw['eta'], beta1=0.5, beta2=0.5, epsilon=1e-8)


def config_input(config):
    own_fields(config, CONFIG_FIELDS, 'config')
    out = {key: finite(config[key], 'config.'+key) for key in CONFIG_FIELDS}
    guard(out['optimizer'] in (0, 1), 'INVALID_INPUT', 'config.optimizer', 'numeric-domain')
    guard(0 <= out['eta'] <= 1, 'INVALID_INPUT', 'config.eta', 'numeric-domain')
    for key, expected in (('beta1', 0.5), ('beta2', 0.5), ('epsilon', 1e-8)):
        guard(word(binary64(out[key], key)) == word(expected), 'INVALID_INPUT', key, 'fixed-config')
    return dict(optimizer=int(out['optimizer']), **{key: float(out[key]) for key in CONFIG_FIELDS[1:]})


def word(value):
    return struct.pack('>d', binary64(value, 'word value')).hex()


def from_word(source):
    guard(type(source) is str and len(source) == 16 and
          all(char in '0123456789abcdef' for char in source), 'INVALID_INPUT', 'word', 'hex16')
    bits = int(source, 16)
    guard((bits >> 52) & 2047 != 2047, 'NONFINITE', 'word', 'finite-bits')
    return struct.unpack('>d', bytes.fromhex(source))[0]


def word_evidence(value):
    encoded = word(value)
    high, low = struct.unpack('>ii', bytes.fromhex(encoded))
    return dict(value=value, word=encoded, high=high, low=low)


def state_input(state, config, remaining=0):
    config = config_input(config)
    r = integer(remaining, 'remaining', 0, COUNTER_CAP)
    own_fields(state, STATE_FIELDS, 'state')
    vectors = {key: dense(state[key], 15, key) for key in ('theta', 'm', 'v')}
    order = dense(state['order'], 2, 'order')
    for key in vectors:
        for i, value in enumerate(vectors[key]):
            finite(value, f'{key}[{i}]')
    for key in ('tAdam', 'completedUpdates', 'rng', 'cursor', 'epoch'):
        finite(state[key], key)
    for value in order:
        finite(value, 'order')
    out = {key: [binary64(v, key) for v in values] for key, values in vectors.items()}
    out.update(tAdam=integer(state['tAdam'], 'tAdam', 0, COUNTER_CAP),
        completedUpdates=integer(state['completedUpdates'], 'completedUpdates', 0, COUNTER_CAP),
        rng=integer(state['rng'], 'rng', 0, M-1),
        order=[integer(v, 'order', 0, 1) for v in order],
        cursor=integer(state['cursor'], 'cursor', 0, 1),
        epoch=integer(state['epoch'], 'epoch', 0, COUNTER_CAP))
    guard(all(v >= 0 for v in out['v']), 'INVALID_INPUT', 'v', 'nonnegative')
    guard(out['order'] in ([0, 1], [1, 0]), 'INVALID_INPUT', 'order', 'permutation')
    zero_moments = all(v == 0 for key in ('m', 'v') for v in out[key])
    guard(out['tAdam'] != 0 or zero_moments, 'INVALID_INPUT', 'm/v', 'zero-timestep')
    guard((config['optimizer'] == 1 and out['tAdam'] == out['completedUpdates']) or
          (config['optimizer'] == 0 and out['tAdam'] == 0 and zero_moments),
          'INVALID_INPUT', 'optimizer-state', 'coherence')
    guard(out['completedUpdates']+r <= COUNTER_CAP and
          out['epoch']+(out['cursor']+r)//2 <= COUNTER_CAP,
          'INVALID_INPUT', 'counters', 'suffix-headroom')
    # No completed=2*epoch+cursor or order=highbit(rng) decoder/history guards.
    return out


def lcg(seed):
    source = integer(seed, 'rng', 0, M-1)
    product = 1664525*source
    total = product+1013904223
    next_rng = total % M
    bit = next_rng//2147483648
    return dict(source=source, multiplier=1664525, product=product, increment=1013904223,
                sum=total, modulus=M, next=next_rng, bit=bit, order=[bit, 1-bit])


def initial_state(raw):
    draw = lcg(raw['seed'])
    state = dict(theta=[float(_p.DEFAULT_STATE[key]) for key in _p.PARAMETERS],
        m=[0.0]*15, v=[0.0]*15, tAdam=0, completedUpdates=0,
        rng=draw['next'], order=list(draw['order']), cursor=0, epoch=0)
    return state_input(state, configuration(raw), 3), draw


def identities_input(identities):
    # Exact compiled revisions are supplied ONLY after owner adoption; no invented defaults.
    guard(type(identities) is tuple and len(identities) == 3 and
          all(type(v) is str and 0 < len(v) <= 512 for v in identities),
          'INVALID_INPUT', 'identities', 'compiled-context')
    return identities


def encode(state, config, identities, remaining=0):
    config, identities = config_input(config), identities_input(identities)
    state = state_input(state, config, remaining)
    config_evidence = [word_evidence(config[key]) for key in CONFIG_FIELDS[1:]]
    groups = [[word_evidence(state[key][k]) for key in ('theta', 'm', 'v')] for k in range(15)]
    payload = [1, *identities, [config['optimizer'], *[item['word'] for item in config_evidence]],
        *[[groups[k][j]['word'] for k in range(15)] for j in range(3)],
        [state['tAdam'], state['completedUpdates']],
        [state['rng'], *state['order'], state['cursor'], state['epoch']]]
    text = json.dumps(payload, ensure_ascii=True, allow_nan=False, separators=(',', ':'))
    guard(utf16_units(text) <= TEXT_CAP, 'UNSUPPORTED_SIZE', 'checkpoint', 'text-cap')
    return dict(text=text, payload=payload, stateGroups=groups, configGroup=config_evidence)


def utf16_units(text):
    return sum(2 if ord(char) > 0xFFFF else 1 for char in text)


def checkpoint_json(text):
    guard(type(text) is str, 'INVALID_INPUT', 'checkpoint', 'string-type')
    guard(utf16_units(text) <= TEXT_CAP, 'UNSUPPORTED_SIZE', 'checkpoint', 'text-cap')
    def no_objects(_):
        raise SemanticFault('INVALID_INPUT', 'checkpoint', 'array-only')
    def no_constants(_):
        raise SemanticFault('INVALID_INPUT', 'checkpoint', 'standard-json')
    try:
        return json.loads(text, object_pairs_hook=no_objects, parse_constant=no_constants)
    except SemanticFault:
        raise
    except (ValueError, RecursionError) as error:  # ONLY the builtin parse call.
        raise SemanticFault('INVALID_INPUT', 'checkpoint', 'json-syntax') from error


def decode(text, expected_config, identities, remaining=0):
    config, identities = config_input(expected_config), identities_input(identities)
    r = integer(remaining, 'remaining', 0, COUNTER_CAP)
    data = dense(checkpoint_json(text), 10, 'checkpoint')
    guard(integer(data[0], 'version', 1, 1) == 1, 'INVALID_INPUT', 'version', 'revision')
    guard(all(type(data[i+1]) is str and data[i+1] == identities[i] for i in range(3)),
          'INVALID_INPUT', 'identities', 'context-mismatch')
    conf = dense(data[4], 5, 'config')
    theta, moments_m, moments_v = [dense(data[i], 15, f'slot{i}') for i in (5, 6, 7)]
    counters, iterator = dense(data[8], 2, 'counters'), dense(data[9], 5, 'iterator')
    optimizer = integer(conf[0], 'optimizer', 0, 1)
    decoded_config = [from_word(item) for item in conf[1:]]
    decoded = config_input(dict(zip(CONFIG_FIELDS, [optimizer, *decoded_config])))
    guard(decoded['optimizer'] == config['optimizer'] and all(
        word(decoded[key]) == word(config[key]) for key in CONFIG_FIELDS[1:]),
        'INVALID_INPUT', 'config', 'bit-mismatch')
    vectors = [[from_word(value) for value in values] for values in (theta, moments_m, moments_v)]
    state = state_input(dict(theta=vectors[0], m=vectors[1], v=vectors[2],
        tAdam=counters[0], completedUpdates=counters[1], rng=iterator[0],
        order=iterator[1:3], cursor=iterator[3], epoch=iterator[4]), config, r)
    return dict(state=state,
        stateGroups=[[word_evidence(state[key][k]) for key in ('theta', 'm', 'v')] for k in range(15)],
        configGroup=[word_evidence(decoded[key]) for key in CONFIG_FIELDS[1:]])


class SignedGraph(_p.Graph):
    """Old Fraction RN graph plus independently derived IEEE zero-sign rules.

    Unlike old numeric equality, new state-float copies must bind by words.
    Library zero signs are checked separately from old numeric enclosures.
    """
    def __init__(self, leaves, memo=None):
        require(type(leaves) is dict, "Signed RN graph requires explicit elementary leaves.")
        super().__init__(leaves, memo)
        self.signed_library = {}
        self.maxPolicies = {'js', 'python'}
        self.maximumMemo = {}

    def op(self, identifier, kind, left, right):
        a, b = self.scalar(left), self.scalar(right)
        qa, qb = _rn.fraction(a), _rn.fraction(b)
        require(kind in ('+', '-', '*', '/'), 'Unknown RN operation.')
        require(kind != '/' or qb != 0, 'Zero RN divisor.')
        value = {'+': lambda: qa+qb, '-': lambda: qa-qb,
                 '*': lambda: qa*qb, '/': lambda: qa/qb}[kind]()
        rounded = _rn.rn(value)
        if rounded == 0:
            negative_a, negative_b = word(a)[0] in '89abcdef', word(b)[0] in '89abcdef'
            if value:
                negative = value < 0
            elif kind in ('*', '/'):
                negative = negative_a != negative_b
            else:
                negative = a == 0 and b == 0 and negative_a and (negative_b if kind == '+' else not negative_b)
            rounded = -0.0 if negative else 0.0
        return self.save(identifier, kind, [a, b], rounded)

    def maximum(self, identifier, values):
        operands = [self.scalar(value) for value in values]
        require(bool(operands) and identifier in self.leaves, 'Missing actual maximum leaf '+identifier)
        actual = self.scalar(self.leaves[identifier])
        self.used.append(identifier)
        first = max(operands)
        js = (0.0 if any(value == 0 and word(value) == word(0.0) for value in operands)
              else -0.0) if first == 0 else first
        self.maxPolicies.intersection_update(policy for policy, value in
            (('js', js), ('python', first)) if word(actual) == word(value))
        require(bool(self.maxPolicies), 'No single known maximum policy explains the actual new graph.')
        key = tuple(word(value) for value in operands)
        require(key not in self.maximumMemo or self.maximumMemo[key] == word(actual),
                'Repeated ordered maximum operands have different bits.')
        self.maximumMemo[key] = word(actual)
        return self.save(identifier, 'max', operands, actual)

    def lib(self, identifier, name, operand):
        value = super().lib(identifier, name, operand)
        if not self.real:
            require(name in ('sqrt', 'exp', 'ln'), 'New graph has only sqrt/exp/log leaves.')
            if name == 'sqrt' and operand == 0:
                require(word(value) == word(operand), 'sqrt zero sign differs.')
            elif name == 'exp' and value == 0:
                require(word(value) == word(0.0), 'exp underflow zero must be positive.')
            elif name == 'ln' and value == 0:
                require(word(value) == word(-0.0 if operand < 1 else 0.0), 'log zero sign differs.')
        key = (name, word(operand))
        if key in self.signed_library:
            require(word(value) == self.signed_library[key], "Deterministic elementary bits differ.")
        self.signed_library[key] = word(value)
        return value


def optimizer(g, state, gradient, config, prefix):
    """General old-memory simultaneous recurrence for the bounded t=1..3 lesson."""
    state, config = state_input(state, config, 1), config_input(config)
    gradient = [binary64(value, 'gradient') for value in dense(gradient, 15, 'gradient')]
    adam = config['optimizer'] == 1
    t = state['tAdam']+1 if adam else 0
    setup = dict(tOld=state['tAdam'], completedOld=state['completedUpdates'], tNew=t)
    if adam:
        one_b1 = g.op(prefix+'.oneMinusBeta1', '-', 1, config['beta1'])
        one_b2 = g.op(prefix+'.oneMinusBeta2', '-', 1, config['beta2'])
        # Exact dyadic VALUE premise only; actual public helper powers must bind here.
        power1 = g.save(prefix+".beta1Power", "exact-dyadic-power", [config["beta1"], t], _rn.rn(Q(1, 2**t)))
        power2 = g.save(prefix+".beta2Power", "exact-dyadic-power", [config["beta2"], t], _rn.rn(Q(1, 2**t)))
        c1 = g.op(prefix+'.correction1', '-', 1, power1)
        c2 = g.op(prefix+'.correction2', '-', 1, power2)
        setup.update(oneMinusBeta1=one_b1, oneMinusBeta2=one_b2,
            beta1Power=power1, beta2Power=power2, correction1=c1, correction2=c2)
    theta, ms, vs, coordinates = [], [], [], []
    for k, key in enumerate(_p.PARAMETERS):
        stem, old, grad = prefix+'.'+key, state['theta'][k], gradient[k]
        evidence = dict(coordinate=key, old=old, gradient=grad, mOld=state['m'][k], vOld=state['v'][k])
        if adam:
            dm = g.op(stem+'.decayM', '*', config['beta1'], state['m'][k])
            nm = g.op(stem+'.newMPart', '*', one_b1, grad)
            m = g.op(stem+'.mNew', '+', dm, nm)
            square = g.op(stem+'.square', '*', grad, grad)
            dv = g.op(stem+'.decayV', '*', config['beta2'], state['v'][k])
            nv = g.op(stem+'.newVPart', '*', one_b2, square)
            v = g.op(stem+'.vNew', '+', dv, nv)
            mh, vh = g.op(stem+'.mHat', '/', m, c1), g.op(stem+'.vHat', '/', v, c2)
            root = g.lib(stem+'.root', 'sqrt', vh)
            denominator = g.op(stem+'.denominator', '+', root, config['epsilon'])
            normalized = g.op(stem+'.normalized', '/', mh, denominator)
            delta = g.op(stem+'.delta', '*', config['eta'], normalized)
            evidence.update(decayM=dm, newMPart=nm, mNew=m, square=square, decayV=dv,
                newVPart=nv, vNew=v, mHat=mh, vHat=vh, root=root, denominator=denominator, normalized=normalized)
        else:
            m, v = g.scalar(0), g.scalar(0)
            delta = g.op(stem+'.delta', '*', config['eta'], grad)
            evidence.update(mNew=m, vNew=v)
        value = g.op(stem+'.value', '-', old, delta)
        evidence.update(delta=delta, value=value)
        theta.append(value)
        ms.append(m)
        vs.append(v)
        coordinates.append(evidence)
    out = dict(state, theta=theta, m=ms, v=vs, tAdam=t, completedUpdates=state['completedUpdates']+1)
    return dict(state=out, setup=setup, coordinates=coordinates)


def recovery(state, config, mode, original_seed, remaining):
    state = state_input(state, config, remaining)
    mode = integer(mode, 'mode', 0, 3)
    seed = integer(original_seed, 'seed', 0, M-1)
    out = deepcopy(state)
    if mode == 1:
        out['m'], out['v'] = [0.0]*15, [0.0]*15
    elif mode == 2:
        out['rng'] = seed
    elif mode == 3:
        out['cursor'] = 0
    return state_input(out, config, remaining)


def normal_history(state, raw):
    """A separate trajectory proposition, deliberately not called by decode."""
    n = state['completedUpdates']
    guard(state['epoch'] == n//2 and state['cursor'] == n % 2,
          'INVALID_WITNESS', 'normal-history', 'counter-relation')
    draw = lcg(raw['seed'])
    for _ in range(state['epoch']):
        draw = lcg(draw['next'])
    guard(state['rng'] == draw['next'] and state['order'] == draw['order'],
          'INVALID_WITNESS', 'normal-history', 'rng-order-relation')


def state_comparison(left, right):
    comparisons = {key: [word(a) == word(b) for a, b in zip(left[key], right[key])]
                   for key in ('theta', 'm', 'v')}
    comparisons.update({key: left[key] == right[key] for key in STATE_FIELDS[3:]})
    return comparisons


def fixed_context(fulls):
    """Independent old integer BPE + both COMPLETE old forwards, never raw Y trust."""
    prepared = _p.prepare(dict(_p.DEFAULT_STATE, batchSize=2, merges=0, mA0=1, mB0=1))
    old = _p.verify_old_forwards(prepared, fulls)
    require(len(old['features']) == 2 and all(value != 0 for row in old['features'] for value in row),
            'Expected actual nonzero old one-token fixed features.')
    return dict(prepared=prepared, old=old)


def transition(g, state, config, features, prefix):
    """Actual same-evaluation one-row readout/loss/gradient; no copied old P."""
    before = state_input(state, config, 1)
    doc = before['order'][before['cursor']]
    y = features[doc]
    dist = _p.readout(g, y, before['theta'], 3, prefix+'.readout')
    row = dict(doc=doc, position=0, inputID=97+doc, targetID=512, targetRow=2, mask=1)
    loss = _p.row_loss(g, row, dist, 1, prefix+'.loss')
    reduction = _p.reduce_losses(g, [loss], 1, prefix+'.loss')
    loss.update(lossSum=reduction['sum'], meanNLL=reduction['mean'])
    prepared = dict(rows=[row], validTargets=1, activeIDs=[97, 98, 512])
    # Old independent contractions use fixed local names; the new scope is explicit.
    start = len(g.nodes)
    grad = _p.gradients(g, prepared, [y], [dist])
    for node in g.nodes[start:]:
        node['id'] = prefix+'.'+node['id']
    updated = optimizer(g, before, grad['values'], config, prefix+'.optimizer')
    after = updated['state']
    draw = None
    if before['cursor'] == 1:
        draw = lcg(before['rng'])
        after.update(rng=draw['next'], order=list(draw['order']), cursor=0, epoch=before['epoch']+1)
    else:
        after['cursor'] = 1
    after = state_input(after, config, 0)
    return dict(before=before, doc=doc, features=list(y), distribution=dist, loss=loss,
                gradient=grad, optimizer=updated, draw=draw, after=after)


def verify_mechanisms(state, fulls, elementary_leaves, identities):
    """Conditional semantic replay only, NOT a public full-record verdict.

    fulls are unscoped old records; the later binder must prove all scoped copies,
    provenance/metadata/aliases/texts and extract these exact leaves in order.
    """
    raw = raw_state(state)
    config = configuration(raw)
    context = fixed_context(fulls)
    g = SignedGraph(elementary_leaves, context['old']['memo'])
    initial, initial_draw = initial_state(raw)
    baseline, prefix_rows, suffix_rows = [], [], []
    current = deepcopy(initial)
    for i in range(3):
        item = transition(g, current, config, context['old']['features'], f'baseline_{i+1}')
        current = item['after']
        normal_history(current, raw)
        baseline.append(item)
    baseline_final = current
    current = deepcopy(initial)
    for i in range(int(raw['split'])):
        item = transition(g, current, config, context['old']['features'], f'prefix_{i+1}')
        current = item['after']
        normal_history(current, raw)
        prefix_rows.append(item)
    remaining = 3-int(raw['split'])
    saved = encode(current, config, identities, remaining)
    decoded = decode(saved['text'], config, identities, remaining)
    restored = recovery(decoded['state'], config, raw['mode'], raw['seed'], remaining)
    current = restored
    for i in range(remaining):
        item = transition(g, current, config, context['old']['features'], f'resume_{int(raw["split"])+i+1}')
        current = item['after']
        if raw['mode'] == 0:
            normal_history(current, raw)
        suffix_rows.append(item)
    g.finish()
    return dict(scope=SEMANTIC_ONLY, raw=raw, config=config, context=context,
        initial=initial, initialDraw=initial_draw, baseline=baseline, prefix=prefix_rows,
        suffix=suffix_rows, saved=saved, decoded=decoded, restored=restored,
        baselineFinal=baseline_final, resumedFinal=current,
        comparison=state_comparison(baseline_final, current), graph=g.nodes,
        maxPolicies=sorted(g.maxPolicies))


def source_self_check():
    """Explicit deferred mechanism leaf. No actual public fixture generation."""
    assert __debug__, 'Assertions must be enabled.'
    fixture = json.loads((Path(__file__).resolve().parents[2]/'fixtures/p13/iv53.json').read_text(encoding='utf-8'))
    for case in fixture['lcg']:
        actual = lcg(case['seed'])
        assert actual['next'] == case['next'] and actual['bit'] == case['bit']
        assert actual['product']+actual['increment'] == actual['sum'] < 2**53
        assert actual['sum'] == case['quotient']*M+case['next']
    for case in fixture['words']:
        value = from_word(case['word'])
        evidence = word_evidence(value)
        assert evidence['word'] == case['word']
        assert [evidence['high'], evidence['low']] == case['halves']
    bit_exact({'copy':-0.0},{'copy':-0.0})
    try:
        bit_exact({'copy':0.0},{'copy':-0.0})
    except Fault:
        pass
    else:
        raise AssertionError('New float copy lost its zero sign.')
    assert word(raw_state(DEFAULT_STATE | {'eta':-0.0})['eta'])=='8000000000000000'
    for case in fixture['codecFaults']:
        try:
            from_word(case['word'])
        except SemanticFault as error:
            assert error.code == case['code']
        else:
            raise AssertionError("Invalid IEEE word accepted.")
    for case in fixture['rnZeroSigns']:
        graph = SignedGraph({})
        left, right = from_word(case['left']), from_word(case['right'])
        actual = graph.op(case['id'], case['op'], left, right)
        assert word(actual) == case['result'], case['id']
        graph.finish()
    raw = raw_state(DEFAULT_STATE)
    config = configuration(raw)
    initial, _ = initial_state(raw)
    identities = ('D-check-model', 'D-check-data-tokenizer', 'D-check-separate-RN')
    # All 49 words and BOTH directions are inspected, including every zero sign.
    external = deepcopy(initial)
    for key in ('theta', 'm', 'v'):
        external[key] = [-0.0 if i % 2 else 0.0 for i in range(15)]
    encoded = encode(external, config, identities, 1.0)
    decoded = decode(encoded['text'], config, identities, 1.0)
    assert len(encoded['stateGroups']) == len(decoded['stateGroups']) == 15
    assert len(encoded['configGroup']) == len(decoded['configGroup']) == 4
    for key in ('theta', 'm', 'v'):
        assert [word(v) for v in external[key]] == [word(v) for v in decoded['state'][key]]
    assert encoded['configGroup'] == decoded['configGroup']
    assert len(encoded['payload']) == 10
    # Integer VALUE spellings are accepted; object forms and nonstandard constants are not.
    payload = deepcopy(encoded['payload'])
    payload[0], payload[4][0] = 1.0, 1.0
    payload[8] = [0.0, 0.0]
    payload[9] = [float(initial['rng']), 0.0, 1.0, 0.0, 0.0]
    assert decode(json.dumps(payload), config, identities, 1.0)['state']['rng'] == initial['rng']
    negative_eta = dict(config, eta=-0.0)
    saved_negative = encode(external, negative_eta, identities)
    assert decode(saved_negative['text'], negative_eta, identities)['configGroup'][0]['word'] == '8000000000000000'
    for text, expected_code in (
        (saved_negative['text'], 'INVALID_INPUT'),
        ('[]'+'\U0001f600'*4096, 'UNSUPPORTED_SIZE'),
        ('[', 'INVALID_INPUT'), ('[NaN]', 'INVALID_INPUT'),
        ('{"x":1,"x":2}', 'INVALID_INPUT'),
    ):
        try:
            decode(text, dict(config, eta=0.0), identities)
        except SemanticFault as error:
            assert error.code == expected_code
            if expected_code == 'UNSUPPORTED_SIZE':
                assert str(error) == 'checkpoint text exceeds 8192 UTF-16 code units.'
        else:
            raise AssertionError('Malformed/mismatched checkpoint accepted.')
    assert utf16_units('\U0001f600') == 2 and utf16_units('\ud800') == 1
    assert utf16_units(' '*TEXT_CAP) == TEXT_CAP
    # Counter headroom is bounded honestly, including external structural histories.
    fabricated = dict(initial, tAdam=1, completedUpdates=1, epoch=0, cursor=0, rng=M-1)
    state_input(fabricated, config, 2.0)  # Both normal-history relations deliberately fail.
    try:
        normal_history(fabricated, raw)
    except SemanticFault:
        pass
    else:
        raise AssertionError('Fabricated state accidentally certified normal.')
    assert state_input(fabricated, config, -0.0)['rng'] == M-1
    for remaining in (True, 4, -1, 0.5, 10**400):
        try:
            state_input(initial, config, remaining)
        except SemanticFault:
            pass
        else:
            raise AssertionError('Invalid suffix accepted.')
    for key in FIELDS:
        try:
            raw_state(DEFAULT_STATE | {key: 10**400})
        except SemanticFault as error:
            assert error.code == 'INVALID_INPUT'
        else:
            raise AssertionError('Huge integer converted before domain check.')
    # Nonfinite/type priority precedes an earlier finite-domain error.
    try:
        raw_state(DEFAULT_STATE | {'seed': -1, 'optimizer': None})
    except SemanticFault as error:
        assert (error.code, error.field) == ('NONFINITE', 'optimizer')
    else:
        raise AssertionError('Raw finite/domain precedence changed.')
    # General repeated memory/counter recurrence, not IV52 zero-at-each-call.
    current = deepcopy(initial)
    for t, moment in ((1, 0.5), (2, 0.75), (3, 0.875)):
        prefix = f'hand{t}'
        leaves = {prefix+'.'+key+'.root': 1.0 for key in _p.PARAMETERS}
        graph = SignedGraph(leaves)
        result = optimizer(graph, current, [1.0]*15, dict(config, eta=0.0), prefix)
        graph.finish()
        current = result['state']
        assert current['m'] == current['v'] == [moment]*15
        assert current['tAdam'] == current['completedUpdates'] == t
        assert result['setup']['beta1Power'] == result['setup']['beta2Power'] == 2.0**(-t)
        assert [word(v) for v in current['theta']] == [word(v) for v in initial['theta']]
    # Decode/pure codec/recovery are detached and do not consume RNG.
    prefix_state = dict(initial, tAdam=1, completedUpdates=1, cursor=1)
    original = deepcopy(prefix_state)
    for mode in (0, 1, 2, 3):
        changed = recovery(prefix_state, config, mode, 3, 2.0)
        allowed = () if mode == 0 else ('m', 'v') if mode == 1 else ('rng',) if mode == 2 else ('cursor',)
        for key in STATE_FIELDS:
            if key not in allowed:
                assert changed[key] == prefix_state[key]
        assert prefix_state == original
    # sqrt(-0) must preserve sign despite the older rational enclosure's zero equality.
    graph = SignedGraph({'sqrtZero': -0.0})
    assert word(graph.lib('sqrtZero', 'sqrt', -0.0)) == '8000000000000000'
    graph.finish()
    for name, operand, actual in (('sqrt', -0.0, 0.0), ('exp', -1000.0, -0.0), ('ln', 1.0, -0.0)):
        graph = SignedGraph({'badSign': actual})
        try:
            graph.lib('badSign', name, operand)
        except Fault:
            pass
        else:
            raise AssertionError('Elementary zero sign was certified by numeric equality.')
    # Signed underflow is checked independently of old rn(0)'s normalization.
    graph = SignedGraph({})
    assert word(graph.op('underflow', '/', from_word('8000000000000001'), 2)) == '8000000000000000'
    graph.finish()
    # Config and float arrays stay detached; no parsed object API or history brand.
    decoded['state']['m'][0] = 1.0
    assert word(external['m'][0]) == '0000000000000000'
    try:
        decode('['*1500+']'*1500, config, identities)
    except SemanticFault as error:
        assert error.code == 'INVALID_INPUT'
    else:
        raise AssertionError('Wrong/deep nested shape accepted.')
    graph = SignedGraph({'mixedZero':-0.0,'sameZero':-0.0,'positiveMax':1.0})
    assert word(graph.maximum('mixedZero',[-0.0,0.0]))=='8000000000000000'
    assert graph.maxPolicies=={'python'}
    assert word(graph.maximum('sameZero', [-0.0, -0.0])) == '8000000000000000'
    assert graph.maximum('positiveMax', [-0.0, 0.0, 1.0]) == 1.0
    graph.finish()
    graph = SignedGraph({'first':0.0,'second':-0.0})
    graph.maximum('first',[-0.0,0.0])  # Selects js globally.
    try:
        graph.maximum('second',[-0.0,0.0])
    except Fault:
        pass
    else:
        raise AssertionError('Arbitrary per-step zero-maximum policy accepted.')
    for case in fixture['maximumPolicy']['cases']:
        operands = [from_word(value) for value in case['operands']]
        for policy in ('js','python'):
            graph = SignedGraph({'maximum':from_word(case[policy])})
            assert word(graph.maximum('maximum',operands))==case[policy]
            assert policy in graph.maxPolicies
            graph.finish()


# Public metadata is literal source contract; arithmetic remains the independent graph.
IDENTITIES = (
    'iv53:tiny-b1-d2-h1-ffn3-default-encoder-v1',
    'iv53:a,b:abab-bpe-lex-v1:merges0:eos-off+512:position0:classes97,98,512:target512:mask1:b1-v1',
    'iv53:binary64-separate-rn:class-ascending:gradient-feature-order:adam-half-eps1e-8:lcg32-highbit-eager-prefetch-v1',
)
DISCRETE = ('tAdam', 'completedUpdates', 'rng', 'order0', 'order1', 'cursor', 'epoch')


def bit_exact(actual, expected, path='record'):
    """Ordered full comparison; floating evidence preserves every finite word."""
    if type(expected) is dict:
        require(type(actual) is dict and list(actual) == list(expected), path+': ordered fields differ.')
        for key in expected:
            bit_exact(actual[key], expected[key], path+'.'+key)
    elif type(expected) in (list, tuple):
        require(type(actual) is list and len(actual) == len(expected), path+': array shape differs.')
        for i, value in enumerate(expected):
            bit_exact(actual[i], value, path+f'[{i}]')
    elif type(expected) is float:
        require(type(actual) in (int, float) and
                (type(actual) is int or math.isfinite(actual)), path+': finite float required.')
        require(word(actual) == word(expected), path+': binary64 word differs.')
    elif type(expected) is int:
        require(type(actual) in (int, float) and actual == expected, path+': integer value differs.')
    else:
        require(type(actual) is type(expected) and actual == expected, path+': literal differs.')


class BitWitness(_a.PublicWitness):
    def step(self, identifier, inputs, outputs, prose):
        label, equation, explanation = prose
        expected = dict(id=identifier, label=label, equation=equation,
                        explanation=explanation, inputs=inputs, outputs=outputs)
        self.peek(identifier)
        bit_exact(self.record['steps'][len(self.steps)], expected, identifier)
        self.steps.append(expected)

    def finish(self, outputs, texts):
        final = dict(outputs)
        for step in self.steps:
            for key, value in step['outputs'].items():
                alias = step['id']+'_'+key
                require(alias not in final, 'Duplicate summary/output alias '+alias)
                final[alias] = value
        bit_exact(self.record, dict(status='defined', outputs=final, steps=self.steps,
                                   tensors=self.tensors, texts=texts))


def discrete(state):
    return [state['tAdam'], state['completedUpdates'], state['rng'], *state['order'], state['cursor'], state['epoch']]


def bind_readout(w, prefix, y, theta, active, dist):
    """Complete finiteReadout steps and all eleven returned distribution tensors."""
    V = len(active)
    for c in range(V):
        p0, p1, total = dist['products'][c]
        w.step(prefix+f'_readout_{c}', dict(c=c, y0=y[0], u0=theta[c], y1=y[1], u1=theta[5+c], bias=theta[10+c]),
            dict(product0=p0, product1=p1, sum=total, logit=dist['logits'][c]),
            (f'Updated readout class {c}', 'product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias',
             'Two fixed-feature products in feature order, then bias last. Derived finite weights have no initial-editor bounds.'))
    zinputs = {f'z{c}': value for c, value in enumerate(dist['logits'])}
    w.step(prefix+'_class_max', zinputs, dict(max=dist['max']),
        ('Find the maximum active computed logit', 'max=max(z0,...,z[V-1])',
         'All active computed input logits participate. The maximum stabilizes exponentiation; it is not a rounded probability.'))
    for c in range(V):
        w.step(prefix+f'_class_exp_{c}', dict(c=c, logit=dist['logits'][c], max=dist['max']),
            dict(shifted=dist['shifted'][c], term=dist['terms'][c]),
            (f'Exponentiate active class {c}', 'shifted=logit-max; term=exp(shifted)',
             'No clipping, epsilon or display rounding feeds the distribution. Underflow is retained if a derived input reaches it.'))
    w.step(prefix+'_class_normalize', dict({f'term{c}': value for c, value in enumerate(dist['terms'])}, max=dist['max']),
        dict({f'running{c}': value for c, value in enumerate(dist['running'])}, denominator=dist['denominator'], logS=dist['logS'], lse=dist['lse']),
        ('Accumulate terms and compute logsumexp', 'running starts at 0; running_c=previous+term_c; logS=ln(S); LSE=max+logS',
         'The denominator adds terms in ascending compact class order. Every actual running sum is saved.'))
    for c in range(V):
        w.step(prefix+f'_class_probability_{c}', dict(c=c, term=dist['terms'][c], denominator=dist['denominator']),
            dict(probability=dist['probabilities'][c]),
            (f'Normalize active class {c}', 'probability=term/S',
             'This stored binary64 probability is displayed without feeding its formatting back into arithmetic.'))
    w.step(prefix+'_class_argmax', zinputs, {key: dist[key] for key in ('nextRow', 'nextID', 'nextProbability')},
        ('Choose the highest computed input logit', 'strict greater-than updates the winner; exact ties retain lowest compact index',
         'Greedy choice uses the saved logits, never argmax of rounded or stored probabilities. Compact index order differs from ascending public ID order.'))
    start = len(w.tensors)
    w.integer('ClassIDs', 'Class', active, 'Active compact prefix [97,98,512,256,257]; public IDs are labels, not offsets.')
    for identifier, key, provenance in (
        ('Z', 'logits', 'Actual finite computed input logits; no derived-input clipping.'),
        ('Shifted', 'shifted', 'Z minus the saved active maximum.'),
        ('Terms', 'terms', 'Actual exp(Shifted), before normalization.')):
        w.vector(identifier, 'Class', dist[key], provenance)
    for identifier, key, provenance in (
        ('Denominator', 'denominator', 'Actual left-to-right sum of active shifted terms.'),
        ('LogS', 'logS', 'Natural logarithm of Denominator.'), ('LSE', 'lse', 'Saved max+LogS in binary64.')):
        w.vector(identifier, 'Scalar', [dist[key]], provenance)
    w.vector('P', 'Class', dist['probabilities'], 'Terms/Denominator for active classes only, without clipping or padding.')
    w.integer('NextRow', 'Decision', [dist['nextRow']], 'Lowest compact index among highest computed logits.')
    w.integer('NextID', 'Decision', [dist['nextID']], 'Public class ID gathered at NextRow.')
    w.vector('NextProbability', 'Decision', [dist['nextProbability']], 'Stored P gathered at the computed-logit winner.')
    context = f'Actual {prefix} current readout on saved initial Y, not another encoder forward. '
    for i in range(start, len(w.tensors)):
        tensor = w.tensors[i]
        w.tensors[i] = dict(tensor, id=prefix+'_'+tensor['id'], provenance=context+tensor['provenance'])


def bind_gradients(w, prepared, old, result, prefix):
    rows, N, V = prepared['rows'], prepared['validTargets'], len(prepared['activeIDs'])
    grad = result['gradient']
    count = {f'running{r}': row['countRunning'] for r, row in enumerate(rows)}
    count['validTargets'] = N
    w.step(prefix+'_gradient_count', {f'mask{r}': row['mask'] for r, row in enumerate(rows)}, count,
        ('Count included gradient rows', 'N starts at 0; running_r=previous+mask_r',
         'Only actual rows, in document then position order, contribute. This repeats the wrapper count on the supplied gradient operands.'))
    for r, row in enumerate(rows):
        x = dict(r=r, targetID=row['targetID'], targetRow=row['targetRow'], mask=row['mask'], validTargets=N)
        out = {}
        for c, evidence in enumerate(grad['rowEvidence'][r]):
            out[f'active{c}'] = int(c < V)
            if c < V:
                x.update({f'probability{c}': evidence['probability'], f'indicator{c}': evidence['indicator']})
                out.update({f'difference{c}': evidence['difference'], f'masked{c}': evidence['masked']})
            out[f'gradient{c}'] = evidence['value']
        w.step(prefix+f'_gradient_row_{r}', x, out,
            (f'All five logit derivatives for row {r}', 'active: difference=P-indicator; masked=mask*difference; gradient=masked/N; inactive: gradient=0',
             'Every active class operand and result is retained. Inactive slots have structural zero derivatives without invented probabilities.'))
    for k, contraction in enumerate(grad['contractions']):
        c, d = k % 5, k//5 if k < 10 else -1
        x, out = dict(k=k, c=c, d=d, active=int(c < V)), {}
        for r in range(len(rows)):
            x[f'g{r}'] = grad['rowGradients'][r][c]
            if d >= 0:
                x[f'y{r}'] = old['features'][r][d]
                out[f'product{r}'] = contraction['products'][r]
            out[f'running{r}'] = contraction['running'][r]
        out['gradient'] = contraction['gradient']
        w.step(prefix+f'_gradient_parameter_{k}', x, out,
            ('Derivative '+_p.PARAMETERS[k],
             'product_r=Y[r,d]*g[r,c]; running starts at 0; running_r=previous+product_r' if d >= 0 else 'running starts at 0; running_r=previous+g[r,c]',
             'Immediately accumulate in document then position order. All fifteen parameters remain present, including inactive structural zeros.'))




def bind_draw(w, identifier, draw):
    w.step(identifier, dict(rng=draw['source'], multiplier=1664525, increment=1013904223,
        modulus=M, highDivisor=2147483648),
        dict(product=draw['product'], sum=draw['sum'], next=draw['next'], bit=draw['bit'],
             order0=draw['order'][0], order1=draw['order'][1]),
        ('Advance the actual future RNG and prefetch an order',
         'product=1664525*rng; sum=product+1013904223; next=sum%4294967296; bit=floor(next/2147483648); order=bit0?[0,1]:[1,0]',
         'All integer operands/results are exact below 2^53. This explicit pedagogical LCG is not cryptographic and does not promise independent shuffles.'))


def bind_state(w, prefix, state):
    for name, key, provenance in (
        ('Theta', 'theta', 'Detached actual continuation parameters in TRAINABLE_KEYS order; finite derived values have no raw editor clamp.'),
        ('M', 'm', 'Detached actual first moments, preserving all finite bits including signed zero.'),
        ('V', 'v', 'Detached actual nonnegative second moments; numerical nonnegativity admits signed zero.')):
        w.vector(prefix+'_'+name, 'Parameter', state[key], provenance)
    w.integer(prefix+'_Counters', 'Counter', [state['tAdam'], state['completedUpdates']],
        'Ordered Adam-only tAdam, global completedUpdates; bounded integer value semantics.')
    w.vector(prefix+'_RNG', 'RNGState', [state['rng']],
        'Exact uint32 future generator state stored as float64, never overflowed into signed int32.', precision=0)
    w.integer(prefix+'_Order', 'OrderPosition', state['order'],
        'Actual independently authoritative current prefetched two-item order.')
    w.integer(prefix+'_Position', 'IteratorField', [state['cursor'], state['epoch']],
        'Ordered cursor,epoch; structural state does not certify relation to completedUpdates.')


def bind_update(w, prefix, item, config):
    before, after, dist, loss = (item[key] for key in ('before', 'after', 'distribution', 'loss'))
    doc = item['doc']
    bind_state(w, prefix+'_Before', before)
    w.step(prefix+'_select', dict(completedUpdates=before['completedUpdates'], rng=before['rng'],
        order0=before['order'][0], order1=before['order'][1], cursor=before['cursor'], epoch=before['epoch']),
        dict(docID=doc, inputID=97+doc, targetID=512, targetRow=2, mask=1, position=0, validTargets=1),
        ('Select the actual current prefetched sample',
         'docID=order[cursor]; inputID=sequence[0]; targetID=sequence[1]; mask=1; N=1',
         'One real current sample, with the known appended EOS target. Neither a prediction nor a fabricated inactive probability selects data.'))
    bind_readout(w, prefix, item['features'], before['theta'], [97, 98, 512], dist)
    w.step(prefix+'_loss', dict(docID=doc, position=0, targetID=512, targetRow=2, mask=1,
        max=dist['max'], targetLogit=loss['targetLogit'], logS=dist['logS'], probability=loss['probability'], previousSum=0.0, validTargets=1),
        {key: loss[key] for key in ('gap', 'nll', 'weightedNLL', 'lossSum', 'meanNLL')},
        ('Score the selected sample BEFORE its update',
         'gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=0+weightedNLL; meanNLL=lossSum/N',
         'The current genuine distribution supplies all operands. This is one pre-update loss, not a final-theta objective or a monotonic curve.'))
    w.vector(prefix+'_Loss', 'LossField', [dist['max'], loss['targetLogit'], dist['logS'], loss['probability'],
        *[loss[key] for key in ('gap', 'nll', 'weightedNLL', 'lossSum', 'meanNLL')]],
        'Actual same-evaluation pre-update loss fields in texts.lossFields order; every mask/add/division is performed.')
    prepared = dict(rows=[dict(targetID=512, targetRow=2, mask=1, countRunning=1)], validTargets=1, activeIDs=[97,98,512])
    bind_gradients(w, prepared, dict(features=[item['features']]), item, prefix)
    grad = item['gradient']
    w.tensor(prefix+'_dLogits', [1,5], ['PredictionRow','ModelRow'], grad['rowGradients'][0],
        'Actual same-evaluation mask*(P-indicator)/N; inactive structural zeros, no fabricated inactive P.')
    w.tensor(prefix+'_dU', [2,5], ['D','ModelRow'], grad['values'][:10],
        'Actual fixed Y products accumulated from zero in the accepted helper order.')
    w.vector(prefix+'_db', 'ModelRow', grad['db'], 'Actual same-evaluation logit derivatives accumulated from zero.')
    w.vector(prefix+'_Gradient', 'Parameter', grad['values'],
        'All fifteen analytic current-theta readout-only derivatives in TRAINABLE_KEYS order.')
    setup, adam = item['optimizer']['setup'], config['optimizer'] == 1
    out = dict(completedNew=after['completedUpdates'], tNew=after['tAdam'])
    if adam:
        out.update({key: setup[source] for key, source in (
            ('oneMinusBeta1','oneMinusBeta1'), ('oneMinusBeta2','oneMinusBeta2'),
            ('power1','beta1Power'), ('power2','beta2Power'), ('correction1','correction1'), ('correction2','correction2'))})
    w.step(prefix+'_optimizer_setup', dict(eta=config['eta'], optimizer=config['optimizer'],
        beta1=config['beta1'], beta2=config['beta2'], epsilon=config['epsilon'],
        tAdam=before['tAdam'], completedUpdates=before['completedUpdates']), out,
        ('Compute the common optimizer arithmetic once',
         'completedNew=completedUpdates+1; tNew=tAdam+1; oneMinusBeta=1-beta; power=beta**tNew; correction=1-power' if adam else 'completedNew=completedUpdates+1; tNew=0',
         'Global completed updates and Adam-only steps are distinct. Every coordinate below uses the same old state and gradient.'))
    for k, evidence in enumerate(item['optimizer']['coordinates']):
        inputs = dict(k=k, theta=before['theta'][k], gradient=grad['values'][k], eta=config['eta'],
                      mOld=before['m'][k], vOld=before['v'][k])
        if adam:
            inputs.update(beta1=config['beta1'], beta2=config['beta2'],
                oneMinusBeta1=setup['oneMinusBeta1'], oneMinusBeta2=setup['oneMinusBeta2'],
                correction1=setup['correction1'], correction2=setup['correction2'],
                epsilon=config['epsilon'], tNew=after['tAdam'])
            out = {key: evidence[source] for key, source in (
                ('mDecay','decayM'), ('mProduct','newMPart'), ('mNew','mNew'), ('square','square'),
                ('vDecay','decayV'), ('vProduct','newVPart'), ('vNew','vNew'), ('mHat','mHat'), ('vHat','vHat'),
                ('root','root'), ('denominator','denominator'), ('normalized','normalized'))}
        else:
            out = dict(mNew=0.0, vNew=0.0)
        # Updating an existing mNew preserves its original insertion position.
        out.update(mNew=evidence['mNew'], vNew=evidence['vNew'], delta=evidence['delta'], thetaNew=evidence['value'])
        w.step(prefix+f'_optimizer_parameter_{k}', inputs, out,
            ('Simultaneously update '+_p.PARAMETERS[k],
             'mDecay=beta1*mOld; mProduct=(1-beta1)*g; mNew=mDecay+mProduct; square=g*g; vDecay=beta2*vOld; vProduct=(1-beta2)*square; vNew=vDecay+vProduct; mHat=mNew/correction1; vHat=vNew/correction2; root=sqrt(vHat); denominator=root+epsilon; normalized=mHat/denominator; delta=eta*normalized; thetaNew=theta-delta' if adam else 'delta=eta*g; thetaNew=theta-delta; mNew=vNew=0',
             'The old arrays are never mutated. A complete new state is published only after every finite calculation succeeds; epsilon is outside sqrt.'))
    if item['draw'] is not None:
        bind_draw(w, prefix+'_rng', item['draw'])
    high = after['rng']//2147483648
    normal_count = 2*after['epoch']+after['cursor']
    w.step(prefix+'_advance', dict(cursor=before['cursor'], epoch=before['epoch'], rng=before['rng'],
        order0=before['order'][0], order1=before['order'][1], completedNew=after['completedUpdates'], tNew=after['tAdam']),
        dict(cursorIncrement=before['cursor']+1, wraps=int(before['cursor']==1), cursor=after['cursor'], epoch=after['epoch'],
             rng=after['rng'], order0=after['order'][0], order1=after['order'][1], completedUpdates=after['completedUpdates'],
             tAdam=after['tAdam'], highBit=high, normalCount=normal_count,
             normalCountRelation=int(after['completedUpdates']==normal_count), normalOrderRelation=int(after['order']==[high,1-high])),
        ('Commit the optimizer and actual iterator transition',
         'cursorIncrement=cursor+1; if2: cursor=0,epoch=epoch+1,draw/prefetch now; else keep RNG/order/epoch',
         'The complete next state is published after successful numerical work. Normal history relations are reported, not enforced after a declared faulty recovery.'))
    bind_state(w, prefix+'_After', after)


def bind_codec(w, phase, evidence, config):
    inputs, outputs = dict(optimizer=config['optimizer']), {}
    for key, entry in zip(CONFIG_FIELDS[1:], evidence['configGroup']):
        if phase == 'encode':
            inputs[key] = entry['value']
            outputs[key+'High'], outputs[key+'Low'] = entry['high'], entry['low']
        else:
            inputs[key+'High'], inputs[key+'Low'] = entry['high'], entry['low']
            outputs[key] = entry['value']
    w.step(phase+'_config', inputs, outputs,
        (phase+': four actual config words',
         'setFloat64(value,bigEndian); high=getInt32(0); low=getInt32(4); word=hex32(high)||hex32(low)' if phase == 'encode' else 'parse high/low hex; setUint32 halves bigEndian; value=getFloat64(0)',
         'Four genuine conversions in eta,beta1,beta2,epsilon order. Signed int32 halves are bit evidence, not overflowed unsigned tensor values.'))
    for k, group in enumerate(evidence['stateGroups']):
        inputs, outputs = dict(k=k), {}
        for key, entry in zip(('theta','m','v'), group):
            if phase == 'encode':
                inputs[key] = entry['value']
                outputs[key+'High'], outputs[key+'Low'] = entry['high'], entry['low']
            else:
                inputs[key+'High'], inputs[key+'Low'] = entry['high'], entry['low']
                outputs[key] = entry['value']
        w.step(phase+f'_parameter_{k}', inputs, outputs,
            (phase+f': all three state words at parameter {k}',
             'for theta,m,v: setFloat64(value,bigEndian); high=getInt32(0); low=getInt32(4); word=hex32(high)||hex32(low)' if phase == 'encode' else 'for theta,m,v: parse high/low hex; setUint32 halves bigEndian; value=getFloat64(0)',
             'Three actual conversions per grouped parameter frame; all fifteen coordinates and all forty-five state values are retained, including signed zero.'))


def codec_bits(evidence):
    entries = evidence['configGroup'] + [evidence['stateGroups'][k][a] for a in range(3) for k in range(15)]
    return [value for entry in entries for value in (entry['high'], entry['low'])]


def texts_for():
    return dict(docA='a', docB='b',
        trainingScope='Six genuine readout-only updates: baseline3 plus interrupted prefix and decoded suffix totaling3. Actual old fixed encoder features; no full Transformer gradients or final diagnostic evaluation.',
        tokenizerPolicy='Two actual IV51 helper calls use old EOS-off IV39 tokenization with corpus abab and merges0. Each helper appends exactly one explicit EOS512. Positions restart at zero.',
        objectivePolicy='Each consumed sample has one actual input token, known target EOS512, mask1 and N1. Its loss is evaluated BEFORE its associated update: gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=0+weightedNLL; meanNLL=lossSum/N.',
        optimizerPolicy='Fixed beta1=beta2=0.5 and represented epsilon1e-8, outside sqrt. Every coordinate uses the same old theta, moments and gradient; SGD leaves unused Adam moments/tAdam zero. Eta0 still consumes data and advances counters; Adam still updates moments.',
        iteratorPolicy='Draw one pedagogical uint32 LCG state to prefetch the initial two-item order. Select order[cursor]. After a successful update advance cursor; cursor2 resets0, increments epoch and immediately draws/prefetches the next order. RNG is the state for the next fresh order; saved current order is independently authoritative.',
        recoveryPolicy='Decode the valid normal prefix first. Mode0 restores all fields; mode1 changes ONLY m/v to positive zeros; mode2 changes ONLY future RNG to raw seed; mode3 changes ONLY cursor to0. Some interventions coincide with the baseline; no divergence is forced.',
        checkpointPolicy='Array-only standard JSON with ten fixed slots. Forty-five state and four config floats use sixteen-digit lowercase big-endian binary64 words. Decode validates structure/config/context, not authentic origin. Saved original text is retained; no editable parser UI or re-encode computation is needed.',
        numericCoherence='Actual saved Y comes from two complete old forwards. Each readout, NLL and gradient uses the same current-theta evaluation. Finite public helper operands alone do not authenticate encoder origin or historical execution. Normal count/order relations are witnessed facts, never universal decoder guards.',
        backendPolicy='Mode0 identity follows from exact decoded state and deterministic transitions on the same operation backend. Word losslessness does not prove cross-language, CPU/GPU, libm, compiler, fusion or nondeterministic backend identity. Changing selected samples means these pre-update losses are not one monotone evaluation curve.',
        powerPremise='The helper computes and retains actual powers, corrections, root and epsilon arithmetic. The conditional operation premise for beta=1/2 at t1,2,3 is exact powers 1/2,1/4,1/8 and corrections 1/2,3/4,7/8; the later independent validation must check this premise. No arbitrary pow accuracy claim.',
        provenance='Authored fixed raw a/b documents, actual old tokenizer and full forwards, deterministic default encoder and explicit seeded pedagogical LCG. No hidden randomness, external corpus, pretrained weights or history registry.',
        modelVocabulary=[f'compact row {row}: public ID {identifier}' for row, identifier in enumerate((97,98,512))],
        parameterKeys=list(_p.PARAMETERS),
        stateFields=['theta[15]','m[15]','v[15]','tAdam','completedUpdates','rng','order[2]','cursor','epoch'],
        checkpointSlots=['version','modelIdentity','dataIdentity','operationIdentity','config','thetaWords','mWords','vWords','counters','iterator'],
        configFields=['optimizer','etaWord','beta1Word','beta2Word','epsilonWord'],
        lossFields=['max','targetLogit','logS','probability','gap','nll','weightedNLL','lossSum','meanNLL'],
        comparisonFields=list(DISCRETE),
        bitWordOrder=['eta','beta1','beta2','epsilon']+[key+':'+name for key in ('theta','m','v') for name in _p.PARAMETERS],
        modelIdentity=IDENTITIES[0], dataIdentity=IDENTITIES[1], operationIdentity=IDENTITIES[2])


def extract_fulls(record):
    """Known fixed positions, then independent complete old verification below."""
    fulls = []
    for j, prefix in enumerate(('forwardA', 'forwardB')):
        context = f'Actual isolated {prefix} at initial weights; positions restart at zero. '
        steps = record['steps'][37+57*j:37+57*(j+1)]
        tensors = record['tensors'][41+57*j:41+57*(j+1)]
        require(len(steps)==len(tensors)==57, 'Both complete old forwards are mandatory.')
        for step in steps:
            require(step['id'].startswith(prefix+'_'), 'Old forward step scope/order differs.')
        for tensor in tensors:
            require(tensor['id'].startswith(prefix+'_') and tensor['provenance'].startswith(context),
                    'Old forward tensor scope/provenance differs.')
        fulls.append(dict(
            steps=[dict(step, id=step['id'][len(prefix)+1:]) for step in steps],
            tensors=[dict(tensor, id=tensor['id'][len(prefix)+1:], provenance=tensor['provenance'][len(context):]) for tensor in tensors]))
    return fulls


def elementary_leaves(record, raw):
    steps = {step['id']: step for step in record['steps']}
    leaves = {}
    branches = [('baseline',range(1,4)), ('prefix',range(1,int(raw['split'])+1)),
                ('resume',range(int(raw['split'])+1,4))]
    def take(identifier, key):
        require(identifier in steps and key in steps[identifier]['outputs'], 'Missing actual leaf '+identifier+'.'+key)
        return steps[identifier]['outputs'][key]
    for branch, indices in branches:
        for i in indices:
            prefix = f'{branch}_{i}'
            graph_prefix = prefix+'.readout.distribution'
            leaves[graph_prefix+'.max'] = take(prefix+'_class_max','max')
            for c in range(3):
                leaves[graph_prefix+f'.term{c}'] = take(prefix+f'_class_exp_{c}','term')
            leaves[graph_prefix+'.logS'] = take(prefix+'_class_normalize','logS')
            if raw['optimizer'] == 1:
                for k, key in enumerate(_p.PARAMETERS):
                    leaves[prefix+'.optimizer.'+key+'.root'] = take(prefix+f'_optimizer_parameter_{k}','root')
    return leaves


def bind_comparisons(w, evidence):
    prefix = evidence['prefix'][-1]['after']
    decoded, baseline, resumed = (evidence['decoded']['state'], evidence['baselineFinal'], evidence['resumedFinal'])
    roundtrip, final = [[],[],[]], [[],[],[]]
    for k in range(15):
        inputs, outputs = dict(k=k), {}
        for a, key in enumerate(('theta','m','v')):
            inputs.update({f'prefix{key}':prefix[key][k], f'decoded{key}':decoded[key][k],
                           f'baseline{key}':baseline[key][k], f'resumed{key}':resumed[key][k]})
            exact, equal = int(word(prefix[key][k])==word(decoded[key][k])), int(word(baseline[key][k])==word(resumed[key][k]))
            outputs.update({f'roundtrip{key}':exact, key+'Equal':equal})
            roundtrip[a].append(exact)
            final[a].append(equal)
        w.step(f'compare_parameter_{k}', inputs, outputs,
            ('Compare actual decoded and final coordinate bits',
             'finite float equality=Object.is, including signed zero; compare theta,m,v separately',
             'Every coordinate is compared. Final differences are allowed for declared interventions; unchanged interventions are also legitimate.'))
    pd, dd, bd, rd = [discrete(state) for state in (prefix,decoded,baseline,resumed)]
    inputs, outputs, round_fields, final_fields = {}, {}, [], []
    for i, key in enumerate(DISCRETE):
        inputs.update({'prefix_'+key:pd[i], 'decoded_'+key:dd[i], 'baseline_'+key:bd[i], 'resumed_'+key:rd[i]})
        exact, equal = int(pd[i]==dd[i]), int(bd[i]==rd[i])
        outputs.update({'roundtrip_'+key:exact, 'equal_'+key:equal})
        round_fields.append(exact)
        final_fields.append(equal)
    w.step('compare_fields', inputs, outputs,
        ('Compare every discrete continuation field',
         'integer fields use exact numeric value equality; order has two separately compared entries',
         'Weights alone cannot certify future RNG, iterator or optimizer-counter restoration. No normal-history relation is substituted for these actual field comparisons.'))
    w.tensor('RoundtripCoordinatesEqual',[3,15],['StateVector','Parameter'],sum(roundtrip,[]),
        'Object.is equality for prefix versus decoded theta,m,v, in that vector order.','int32')
    w.tensor('FinalCoordinatesEqual',[3,15],['StateVector','Parameter'],sum(final,[]),
        'Object.is equality for actual baseline versus resumed final theta,m,v, in that vector order.','int32')
    w.integer('RoundtripFieldsEqual','ContinuationField',round_fields,
        'Exact numeric equality for prefix versus decoded fields in texts.comparisonFields order.')
    w.integer('FinalFieldsEqual','ContinuationField',final_fields,
        'Exact numeric equality for baseline versus resumed fields in texts.comparisonFields order.')
    trajectory = {key:[] for key in ('sampleLoss','gradient','theta','m','v','fields')}
    for i, (a,b) in enumerate(zip(evidence['baseline'], evidence['prefix']+evidence['suffix'])):
        inputs = dict(baselineSample=a['doc'],resumedSample=b['doc'],baselineLoss=a['loss']['meanNLL'],resumedLoss=b['loss']['meanNLL'])
        outputs = dict(sampleEqual=int(a['doc']==b['doc']),lossEqual=int(word(a['loss']['meanNLL'])==word(b['loss']['meanNLL'])))
        trajectory['sampleLoss'].extend(outputs.values())
        for k in range(15):
            inputs.update({f'baselineGradient{k}':a['gradient']['values'][k], f'resumedGradient{k}':b['gradient']['values'][k]})
            equal = int(word(a['gradient']['values'][k])==word(b['gradient']['values'][k]))
            outputs[f'gradient{k}'] = equal
            trajectory['gradient'].append(equal)
            for key in ('theta','m','v'):
                inputs.update({f'baseline{key}{k}':a['after'][key][k], f'resumed{key}{k}':b['after'][key][k]})
                equal = int(word(a['after'][key][k])==word(b['after'][key][k]))
                outputs[f'{key}{k}'] = equal
                trajectory[key].append(equal)
        da, db = discrete(a['after']), discrete(b['after'])
        for f,key in enumerate(DISCRETE):
            inputs.update({'baseline_'+key:da[f], 'resumed_'+key:db[f]})
            outputs['equal_'+key] = int(da[f]==db[f])
            trajectory['fields'].append(outputs['equal_'+key])
        w.step(f'compare_update_{i+1}', inputs, outputs,
            ('Compare corresponding actual update records',
             'compare sample, pre-update loss, all15 gradients, all45 post-update coordinates and all7 discrete fields',
             'Corresponding optimizer-update indices are paired across different trace prefixes. Floating equality preserves zero signs; integer fields have value semantics.'))
    w.tensor('TrajectorySampleLossEqual',[3,2],['Update','Comparison'],trajectory['sampleLoss'],
        'Per update: actual sample identity, then Object.is pre-update loss equality.','int32')
    for suffix,key in (('Gradient','gradient'),('Theta','theta'),('M','m'),('V','v')):
        w.tensor('Trajectory'+suffix+'Equal',[3,15],['Update','Parameter'],trajectory[key],
            'Object.is comparison of corresponding actual baseline/interrupted update records; no tolerance or display rounding.','int32')
    w.tensor('TrajectoryFieldsEqual',[3,7],['Update','ContinuationField'],trajectory['fields'],
        'Per-update exact numeric field comparisons in texts.comparisonFields order.','int32')
    theta_equal,m_equal,v_equal = [int(all(row)) for row in final]
    return dict(roundtripEqual=int(all(sum(roundtrip,[])) and all(round_fields)),thetaEqual=theta_equal,mEqual=m_equal,vEqual=v_equal,
        countersEqual=int(all(final_fields[:2])),rngEqual=final_fields[2],orderEqual=int(all(final_fields[3:5])),
        cursorEqual=final_fields[5],epochEqual=final_fields[6],stateEqual=int(all(sum(final,[])) and all(final_fields)),
        trajectoryEqual=int(all(all(row) for row in trajectory.values())))


@_p.precision
def bind_public(raw, record):
    """ONE producer at a time: independent math first, then every public copy."""
    _a.public_record_shape(record)
    require(len(record['steps']) == 496 and len(record['tensors']) == 389,
            'Complete adopted IV53 inventory requires 496 steps and 389 tensors.')
    fulls = extract_fulls(record)
    evidence = verify_mechanisms(raw, fulls, elementary_leaves(record, raw), IDENTITIES)
    config, prepared = evidence['config'], evidence['context']['prepared']
    w, texts, tokenizer_summary = BitWitness(record), texts_for(), {}
    w.step('setup', dict(raw),
        dict(totalUpdates=3, realUpdates=6, tokenizerCalls=2, appendedEOS=2, fullForwardCalls=2,
             classCount=3, trainableParameters=15, beta1=0.5, beta2=0.5, epsilon=1e-8),
        ('Declare the fixed three-update resumption experiment',
         'baseline3; prefix=split; suffix=3-split; actual updates=6',
         'All five raw finite-number checks precede every finite domain check. Only the fifteen readout parameters train; all old full-forward evidence is retained.'))
    for j, doc in enumerate(prepared['documents']):
        scope = 'doc'+'AB'[j]
        old = doc['oldRecord']
        for step in old['steps']:
            w.step(scope+'_'+step['id'], step['inputs'], step['outputs'], _a.text_prose(step['id'],step['inputs']))
        w.extend_tensors(old['tensors'],scope+'_',f'Actual {scope} IV39 call; fixed corpus abab, EOS off. ')
        tokenizer_summary.update({scope+'_'+key:old['outputs'][key] for key in _a.TOKENIZER_SUMMARY})
        texts.update({scope+'_'+key:value for key,value in old['texts'].items()})
        w.step(scope+'_append_eos',dict(docID=j,contentTokens=1,tokenizerEOS=0),dict(eosPosition=1,eosID=512,sequenceTokens=2),
            (scope+': append exactly one EOS','sequenceIDs=[...actual EOS-off TargetIDs,512]',
             'The helper returned these genuine content IDs and this one appended EOS. This frame records that actual append; no second append is performed.'))
        w.integer(scope+'_ContentIDs','ContentPosition',doc['contentIDs'],
            'Actual old EOS-off TargetIDs, copied without lookup or retokenization.')
        w.integer(scope+'_SequenceIDs','DocumentPosition',doc['sequenceIDs'],
            'Actual content IDs followed by exactly one explicit EOS512.')
    w.integer('ActiveIDs','Class',[97,98,512],
        'Restricted active prediction classes, not the full tokenizer vocabulary; public IDs are labels.')
    for j, full in enumerate(fulls):
        scope = 'forward'+'AB'[j]
        # Full old numeric/prose/57-tensor authority has already run above.
        # Its zero-valued origins retain the explicitly declared old exception.
        for step in full['steps']:
            w.step(scope+'_'+step['id'],step['inputs'],step['outputs'],_a.old_prose(step['id'],step['inputs']))
        w.extend_tensors(full['tensors'],scope+'_',f'Actual isolated {scope} at initial weights; positions restart at zero. ')
    bind_draw(w,'initial_rng',evidence['initialDraw'])
    initial = evidence['initial']
    bind_state(w,'Initial',initial)
    high = initial['rng']//2147483648
    w.step('initial_state',dict(seed=raw['seed'],rng=initial['rng'],order0=initial['order'][0],order1=initial['order'][1]),
        dict(tAdam=initial['tAdam'],completedUpdates=initial['completedUpdates'],cursor=initial['cursor'],epoch=initial['epoch'],
             normalCountRelation=int(initial['completedUpdates']==2*initial['epoch']+initial['cursor']),
             normalOrderRelation=int(initial['order']==[high,1-high])),
        ('Detach the common prefetched starting state',
         'theta=default U,bias; m=v=positive zeros; tAdam=completedUpdates=cursor=epoch=0; preserve actual prefetched RNG/order',
         'Baseline and interrupted runs each detach this identical actual starting state. Normal history relations hold here and are not decoder authenticity guards.'))
    for i,item in enumerate(evidence['baseline']):
        bind_update(w,f'baseline_{i+1}',item,config)
    bind_state(w,'BaselineFinal',evidence['baselineFinal'])
    for i,item in enumerate(evidence['prefix']):
        bind_update(w,f'prefix_{i+1}',item,config)
    bind_state(w,'Prefix',evidence['prefix'][-1]['after'])
    bind_codec(w,'encode',evidence['saved'],config)
    bind_codec(w,'decode',evidence['decoded'],config)
    decoded,recovered = evidence['decoded']['state'],evidence['restored']
    bind_state(w,'Decoded',decoded)
    bind_state(w,'Recovered',recovered)
    w.step('recovery',dict(mode=raw['mode'],seed=raw['seed'],decodedRNG=decoded['rng'],decodedCursor=decoded['cursor']),
        dict(resetMoments=int(raw['mode']==1),resetFutureRNG=int(raw['mode']==2),resetCursor=int(raw['mode']==3),
             rng=recovered['rng'],cursor=recovered['cursor'],epoch=recovered['epoch'],tAdam=recovered['tAdam'],completedUpdates=recovered['completedUpdates']),
        ('Apply only the declared recovery intervention AFTER valid decode',
         'mode0: complete; mode1: m/v=positive zero; mode2: rng=raw seed; mode3: cursor=0',
         'Retain the original checkpoint text and decoded state. The transformed state passes the same structural guard; legal continuation state does not authenticate historical restoration.'))
    for i,item in enumerate(evidence['suffix']):
        bind_update(w,f'resume_{int(raw["split"])+i+1}',item,config)
    bind_state(w,'ResumedFinal',evidence['resumedFinal'])
    saved = evidence['saved']
    texts.update(checkpointJSON=saved['text'],checkpointWords=sum(saved['payload'][5:8],[]),
                 checkpointConfigWords=saved['payload'][4][1:])
    for identifier, codec in (('CheckpointBits',saved),('DecodedBits',evidence['decoded'])):
        w.tensor(identifier,[49,2],['Word','Half'],codec_bits(codec),
            'All49 actual big-endian binary64 conversions: four config then theta15,m15,v15; signed int32 high/low halves, no flattened oversized axis.','int32')
    comparison = bind_comparisons(w,evidence)
    draws = 1+sum(item['draw'] is not None for item in evidence['baseline']+evidence['prefix']+evidence['suffix'])
    require(draws==3, 'Actual eager-prefetch draw inventory differs.')
    a,b = evidence['baselineFinal'],evidence['resumedFinal']
    w.step('finish',dict(tokenizerFrames=34,forwardFrames=114,split=raw['split'],mode=raw['mode']),
        dict(realUpdates=6,readoutCalls=6,rngDraws=draws,**{key:comparison[key] for key in
             ('roundtripEqual','thetaEqual','mEqual','vEqual','stateEqual','trajectoryEqual')},
             baselineCompleted=a['completedUpdates'],resumedCompleted=b['completedUpdates']),
        ('Disclose the actual complete experiment and comparisons',
         'realUpdates=3+split+(3-split); full state/trajectory equality reduce every saved flag',
         'No final objective evaluation, extra encoder calls, dropped no-op updates or truncated helper frames. Bit losslessness and same-backend deterministic continuation are separate from external origin/backend guarantees.'))
    interrupted = evidence['prefix']+evidence['suffix']
    summary = dict(raw)
    summary.update(totalUpdates=3,realUpdates=6,baselineUpdates=3,prefixUpdates=int(raw['split']),resumeUpdates=3-int(raw['split']),
        tokenizerCalls=2,appendedEOS=2,fullForwardCalls=2,readoutCalls=6,classCount=3,trainableParameters=15,validTargets=1,
        checkpointSlots=10,stateWords=45,configWords=4,totalWords=49,checkpointCharacters=utf16_units(saved['text']),checkpointLimit=TEXT_CAP,
        encodeFrames=16,decodeFrames=16,rngDraws=draws,**comparison,
        baselineCompleted=a['completedUpdates'],resumedCompleted=b['completedUpdates'],baselineTAdam=a['tAdam'],resumedTAdam=b['tAdam'],
        baselineLossBefore3=evidence['baseline'][2]['loss']['meanNLL'],resumedLossBefore3=interrupted[2]['loss']['meanNLL'],
        frames=len(w.steps),tensorCount=len(w.tensors),**tokenizer_summary)
    require(len(w.steps)==496 and len(w.tensors)==389 and len(summary)==67 and len(texts)==49,
            'Complete independently bound public inventory differs.')
    require(comparison['roundtripEqual']==1, 'Full checkpoint roundtrip is not lossless.')
    if raw['mode']==0:
        require(comparison['stateEqual']==comparison['trajectoryEqual']==1,
                'Same-backend normal restoration induction failed.')
    w.finish(summary,texts)
    return dict(status='verified',chapter='IV-53',scope='complete-ordered-public-record',
        frames=len(w.steps),tensors=len(w.tensors),summaries=len(summary),texts=len(texts),
        conditionalPremises=list(PREMISES),maximumPolicies=evidence['maxPolicies'])
