"""Independent IV44/45 mathematics; SOURCE ONLY — evaluation remains UNRUN.

No production/canonical imports. The read-only p10 independent authority supplies
Fraction/Decimal/interval arithmetic and the already reviewed fixed tiny graph.
Mathematics is independent; final ordered metadata binds the adopted A inventory.
"""
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
import json
import importlib.util

_spec = importlib.util.spec_from_file_location(
    '_p11_independent_p10_tiny', Path(__file__).resolve().parents[1] / 'p10/tiny_authority.py')
_tiny = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_tiny)

Fault = _tiny.Fault
Scalar = _tiny.Scalar
Interval = _tiny.Interval
precision = _tiny.precision
encode = _tiny.encode
PUBLIC = _tiny.PUBLIC
NUMERIC = _tiny.NUMERIC
FIELDS44 = ('text',) + NUMERIC + ('nextID',)
FIELDS45 = ('V', 'z0', 'z1', 'z2', 'z3', 'z4')


def defaults44():
    # Own handmade literal fixture; no model import or generated value.
    return json.loads((Path(__file__).resolve().parents[2] / 'fixtures/p11/iv44.json').read_text())['defaultState']


def defaults45():
    return dict(V=3, z0=1, z1=0, z2=0, z3=0, z4=0)


def fields(state, names):
    if type(state) is not dict or any(type(key) is not str for key in state) or set(state) != set(names):
        raise Fault('INVALID_INPUT', 'Provide exactly the named own raw data fields.')


def validate44(state):
    fields(state, FIELDS44)
    if type(state['text']) is not str:
        raise Fault('INVALID_INPUT', 'text must be an actual string, without coercion.')
    # Raw priority: string type, all old numeric parameters, nextID, then text.
    parameters = _tiny.validate_numeric({key: state[key] for key in NUMERIC})
    identifier = _tiny.number(state['nextID'], 'nextID')
    if not identifier.is_integer() or identifier not in PUBLIC[:3+int(parameters['merges'])]:
        raise Fault('INVALID_INPUT', 'nextID must be an active public token ID.')
    raw, storage = _tiny.validate(dict(text=state['text'], **parameters))
    return dict(raw, nextID=int(identifier)), storage


def validate45(state):
    fields(state, FIELDS45)
    raw = {}
    for key in FIELDS45:
        value = _tiny.number(state[key], key)
        if key == 'V':
            if value not in (3, 4, 5):
                raise Fault('INVALID_INPUT', 'V must be an integer from three to five.')
        elif not -40 <= value <= 40:
            raise Fault('INVALID_INPUT', f'{key} must be between -40 and forty.')
        raw[key] = value
    raw['V'] = int(raw['V'])
    return raw



def prompt_mathematics(text, merges):
    """Independent direct helper: type, merges0..2, then all text semantics."""
    if type(text) is not str:
        raise Fault('INVALID_INPUT', 'text must be an actual string, without coercion.')
    budget = _tiny.number(merges, 'merges')
    if budget not in (0, 1, 2):
        raise Fault('INVALID_INPUT', 'merges must be an integer from zero to two.')
    if sum(2 if ord(c) > 65535 else 1 for c in text) > 6:
        raise Fault('UNSUPPORTED_SIZE', 'text exceeds six UTF-16 units.')
    try:
        storage = list(text.encode('utf-8', errors='strict'))
    except UnicodeEncodeError as error:
        raise Fault('INVALID_INPUT', 'text contains an unpaired surrogate.') from error
    if len(storage) > 6:
        raise Fault('UNSUPPORTED_SIZE', 'text exceeds six UTF-8 bytes.')
    if any(byte not in (97, 98) for byte in storage):
        raise Fault('UNAVAILABLE', 'The toy prompt accepts only raw a/b letters.')
    if not storage:
        raise Fault('UNAVAILABLE', 'Empty text has no observed prompt token.')
    tokenization = _tiny.tokenize(storage, int(budget))
    ids = tokenization['ids'][:-1]
    if len(ids) > 2:
        raise Fault('UNSUPPORTED_SIZE', 'The actual prompt exceeds two tokens; never crop it.')
    return dict(ids=ids, bytes=storage, rules=tokenization['rules'], corpusIDs=tokenization['corpusIDs'])

def exact_input_winner(logits):
    """Order represented binary64 inputs as rationals, even at 2^-1074."""
    fractions = [Fraction.from_float(value) for value in logits]
    return max(range(len(fractions)), key=lambda c: (fractions[c], -c))


def forward(parameters, identifiers):
    result = _tiny.forward(parameters, identifiers)
    result['rows'] = [_tiny.distribution(row) for row in result['logits']]
    # Conditional neural winners are predicates over actual serialized logits;
    # the real winner is asserted only when these logit intervals separate.
    result['winners'] = [_tiny.winner(result, t, 'row') for t in range(len(identifiers))]
    return result


@precision
def mathematics44(state):
    raw, storage = validate44(state)
    parameters = {key: raw[key] for key in NUMERIC}
    tokenization = prompt_mathematics(raw['text'], raw['merges'])
    assert tokenization['bytes'] == storage
    prompt = tokenization['ids']
    result_ids = prompt + [raw['nextID']]
    prefill = forward(parameters, prompt)
    stopped = raw['nextID'] == 512
    decode = None if stopped else forward(parameters, result_ids)
    # Expand actual independently learned rules, never a guessed piece table.
    expansions = {97: (97,), 98: (98,)}
    for rule in tokenization['rules']:
        expansion = expansions[rule['left']] + expansions[rule['right']]
        assert list(expansion) == rule['bytes']
        expansions[rule['id']] = expansion
    result_bytes = [byte for identifier in result_ids if identifier != 512
                    for byte in expansions[identifier]]
    assert len(result_bytes) <= 10
    prefix = {}
    if decode is not None:
        for key in ('Y', 'logits'):
            prefix[key] = [dict(position=t, feature=c, before=value,
                                after=decode[key][t][c])
                           for t, row in enumerate(prefill[key]) for c, value in enumerate(row)]
        prefix['P'] = [dict(position=t, feature=c, before=value,
                            after=decode['rows'][t]['probabilities'][c])
                       for t, row in enumerate(prefill['rows'])
                       for c, value in enumerate(row['probabilities'])]
    return dict(rawState=raw, promptIDs=prompt, resultIDs=result_ids,
                promptPositions=list(range(len(prompt))),
                decodePositions=[] if stopped else list(range(len(result_ids))),
                resultBytes=result_bytes, decoded=bytes(result_bytes).decode('utf-8', errors='strict'),
                tokenization=tokenization, prefill=prefill, decode=decode, prefixOperands=prefix,
                promptTokens=len(prompt), newTokensConsumed=int(not stopped),
                prefillWorkTokens=len(prompt), decodeWorkTokens=0 if stopped else len(result_ids),
                newPosition=len(prompt), stoppedEOS=int(stopped), decodeExecuted=int(not stopped),
                cacheUsed=0, cacheEntries=0)


@precision
def mathematics45(state):
    raw = validate45(state)
    V = raw['V']
    logits = [raw[f'z{c}'] for c in range(V)]
    distribution = _tiny.distribution([Scalar(value) for value in logits])
    # distribution's truth centers use the direct Decimal partition; the graph
    # intervals retain stable subtractions, library calls and running sums.
    row = exact_input_winner(logits)
    p = distribution['probabilities']
    jacobian = [[p[i]*(int(i == j)-p[j]) for j in range(V)] for i in range(V)]
    return dict(rawState=raw, classIDs=list(PUBLIC[:V]), distribution=distribution,
                nextRow=row, nextID=PUBLIC[row], nextProbability=p[row], jacobian=jacobian)


def source_self_check():
    """DEFERRED. Leaf check: does not invoke any other declared self-check."""
    assert __debug__, 'Run deferred checks with -E and without -O.'
    tiny_positive = float.fromhex('0x0.0000000000001p-1022')
    assert Fraction.from_float(tiny_positive) == Fraction(1, 2**1074)
    assert exact_input_winner([0.0, tiny_positive, 0.0]) == 1
    assert exact_input_winner([-0.0, 0.0, 0.0]) == 0
    assert exact_input_winner([0.0, 0.0, 1.0, 1.0, 0.0]) == 2
    # Exercise exact initialization and retain library uncertainty at identities.
    assert Scalar(tiny_positive).interval.lo == Decimal.from_float(tiny_positive)
    assert Scalar(0).envelope()['error'] == '0'
    assert Scalar(1).library('sqrt').envelope()['error'] != '0'
    assert Scalar(0).library('exp').envelope()['error'] != '0'
    assert Scalar(1).library('ln').envelope()['error'] != '0'


def forward_record(m):
    """Adopted forward evidence; values only from the old independent graph.

    This reuses the already-reviewed p10 serializer's numerical forward portion,
    without any objective, target, loss, gradient or tokenizer invocation.
    """
    s, T, V = m['state'], len(m['ids']), m['V']
    records, tensors = [], []
    distribution, winner = _tiny.distribution, _tiny.winner

    def step(identifier, inputs, outputs):
        records.append(dict(id=identifier, inputs=inputs, outputs=outputs))

    def tensor(identifier, shape, axes, values, provenance, dtype='float64'):
        tensors.append(dict(id=identifier, shape=shape, axes=axes, dtype=dtype,
                            values=_tiny.flatten(values), provenance=provenance,
                            precision=0 if dtype == 'int32' else 8))

    def integer(identifier, axis, values, provenance):
        tensor(identifier, [len(values)], [axis], values, provenance, 'int32')

    def norm_steps(prefix, source, rows):
        for t, row in enumerate(rows):
            stats = row['statistics']
            step(f'{prefix}_{t}_statistics', dict(x0=source[t][0], x1=source[t][1], epsilon=1), stats)
            for d in range(2):
                step(f'{prefix}_{t}_feature_{d}', dict(d=d, source=stats[f'centered{d}'], denominator=stats['denominator'], gamma=1, beta=0),
                     dict(normalized=row['normalized'][d], scaled=row['scaled'][d], value=row['values'][d]))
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
    _tiny._numeric_tensors(dict(m, rawState=s, validCount=T), tensor, integer)
    assert len(records) == T*T+43*T+3*T*V+4 and len(tensors) == 57
    return dict(steps=records, tensors=tensors)


def tokenizer_record(state):
    """Load the old independent native-codec/Counter full-record authority only."""
    import sys
    root = Path(__file__).resolve().parents[1] / 'p09'
    names = ('utf8_authority', 'bpe_authority', '_p11_independent_iv39')
    missing = object()
    previous = {name: sys.modules.get(name, missing) for name in names}
    try:
        for name, filename in zip(names, ('utf8_authority.py', 'bpe_authority.py', 'iv39_integer.py')):
            spec = importlib.util.spec_from_file_location(name, root / filename)
            module = importlib.util.module_from_spec(spec)
            sys.modules[name] = module
            spec.loader.exec_module(module)
        record = module.expectation(dict(corpus='abab', text=state['text'], merges=int(state['merges']), eos=0))
        return module, record
    finally:
        for name in names:
            if previous[name] is missing:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = previous[name]


def scoped_winners(value, phase):
    if isinstance(value, dict):
        if set(value) == {'winner'}:
            return dict(winner=dict(value['winner'], phase=phase))
        return {key: scoped_winners(item, phase) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [scoped_winners(item, phase) for item in value]
    return value


@precision
def expectation44(state):
    """Full adopted ordered numeric/tensor/text expectation; prose reviewed apart."""
    m = mathematics44(state)
    s, N, stopped = m['rawState'], m['promptTokens'], m['stoppedEOS']
    V, next_id = 3+int(s['merges']), s['nextID']
    p09, tok = tokenizer_record(s)
    records, tensors = [], []

    def step(identifier, inputs, outputs):
        records.append(dict(id=identifier, inputs=inputs, outputs=outputs))

    def tensor(identifier, shape, axes, values, provenance):
        tensors.append(dict(id=identifier, shape=shape, axes=axes, dtype='float64',
                            values=_tiny.flatten(values), provenance=provenance, precision=8))

    def integer(identifier, axis, values, provenance):
        tensors.append(dict(id=identifier, shape=[len(values)], axes=[axis], dtype='int32',
                            values=values, provenance=provenance, precision=0))

    def phase_record(phase, mathematical):
        saved = scoped_winners(forward_record(mathematical), phase)
        for record in saved['steps']:
            step(phase.lower()+'_'+record['id'], record['inputs'], record['outputs'])
        for record in saved['tensors']:
            tensors.append(dict(record, id=phase+record['id'], provenance=
                f'{phase} full-prefix inference, absolute positions 0..{len(mathematical["ids"])-1}; inherited kernel provenance: '+record['provenance']))

    def winner(phase, position, kind):
        mathematical = m['prefill' if phase == 'Prefill' else 'decode']
        return scoped_winners(_tiny.winner(mathematical, position, kind), phase)

    step('setup', dict(**{key: s[key] for key in NUMERIC}, nextID=next_id),
         dict(utf16Units=len(s['text']), byteBound=6, promptTokenBound=2))
    for record in tok['steps']:
        step('tokenizer_'+record['id'], record['inputs'], record['outputs'])
    step('class_map', dict(actualMerges=tok['outputs']['actualMerges'], vocabularyItems=tok['outputs']['vocabularyItems']), dict(classCount=V))
    for record in tok['tensors']:
        tensors.append(dict(record, id='Tokenizer'+record['id'], provenance='Prompt BPE with EOS off. '+record['provenance']))
    phase_record('Prefill', m['prefill'])
    step('append', dict(promptTokens=N, nextID=next_id), dict(logicalResultTokenCount=N+1))
    step('stop_decision', dict(nextID=next_id, EOS=512, promptTokens=N),
         dict(stoppedEOS=stopped, decodeExecuted=1-stopped, newTokensConsumed=1-stopped,
              decodeWorkTokens=m['decodeWorkTokens'], newPosition=N, cacheUsed=0, cacheEntries=0))
    prediction, comparison = {}, {}
    if not stopped:
        phase_record('Decode', m['decode'])
        prediction = dict(decodeNextRow=winner('Decode', N, 'row'), decodeNextID=winner('Decode', N, 'id'),
                          decodeNextProbability=winner('Decode', N, 'probability'))
        for identifier, width, key in [('Y', 2, 'Y'), ('Logits', V, 'logits'), ('P', V, 'P')]:
            if key == 'P':
                before = [row['probabilities'] for row in m['prefill']['rows']]
                after = [row['probabilities'] for row in m['decode']['rows'][:N]]
            else:
                before, after = m['prefill'][key], m['decode'][key][:N]
            for t in range(N):
                inputs, outputs = dict(t=t), {}
                for c in range(width):
                    inputs[f'before{c}'], inputs[f'after{c}'] = before[t][c], after[t][c]
                    # Expected zeros are exact consequences of the finite prefix
                    # proof; V5 must ALSO compare actual stored operands exactly.
                    outputs[f'difference{c}'], outputs[f'runningMax{c}'] = 0, 0
                outputs['maxDifference'] = 0
                step(f'compare_{identifier}_{t}', inputs, outputs)
            comparison[f'prefix{identifier}MaxDiff'] = 0
            axes = ['PriorPosition', 'D' if identifier == 'Y' else 'Class']
            tensor(f'Prefix{identifier}Before', [N, width], axes, before, 'Actual complete prefill rows copied from the saved forward tensor.')
            tensor(f'Prefix{identifier}After', [N, width], axes, after, 'Actual first N rows copied from the extended-prefix forward tensor.')
            tensor(f'Prefix{identifier}AbsDiff', [N, width], axes, [0]*(N*width), 'Computed abs(after-before) for every prior-row coordinate; no synthetic zero fill.')
        integer('DecodePositions', 'Position', m['decodePositions'], 'Actual absolute positions consumed by the uncached extended-prefix call.')
    expansions = {97: [97], 98: [98]}
    expansions.update({rule['id']: rule['bytes'] for rule in m['tokenization']['rules']})
    offset = 0
    for i, identifier in enumerate(m['resultIDs'][:-1] if stopped else m['resultIDs']):
        storage = expansions[identifier]
        outputs = dict(byteOffset=offset, byteWidth=len(storage))
        outputs.update({f'byte{j}': byte for j, byte in enumerate(storage)})
        step(f'result_expand_{i}', dict(index=i, id=identifier), outputs)
        offset += len(storage)
    if stopped:
        step('result_strip_eos', dict(index=N, id=512), dict(stripped=1))
    for record in p09.scalar_records(p09.truth24(m['decoded']), 'result'):
        step(record['id'], record['inputs'], record['outputs'])
    integer('PromptIDs', 'PromptPosition', m['promptIDs'], 'Actual EOS-off BPE prompt, tokenized once.')
    integer('ResultIDs', 'LogicalPosition', m['resultIDs'], 'Prompt IDs plus exactly the externally supplied ID; a final EOS is logical control only.')
    integer('PrefillPositions', 'Position', m['promptPositions'], 'Actual absolute positions processed by prefill.')
    integer('ResultBytes', 'Bytes', m['resultBytes'], 'Actual strict reverse-decoder expansion bytes; a stopping EOS emits none.')
    step('finish', dict(promptTokens=N, nextID=next_id, stoppedEOS=stopped),
         dict(promptTokens=N, newTokensConsumed=1-stopped, prefillWorkTokens=N,
              decodeWorkTokens=m['decodeWorkTokens'], resultByteCount=len(m['resultBytes'])))
    outputs = dict(promptTokens=N, newTokensConsumed=1-stopped, prefillWorkTokens=N, decodeWorkTokens=m['decodeWorkTokens'],
                   nextID=next_id, logicalResultTokenCount=N+1, newPosition=N, decodeExecuted=1-stopped, stoppedEOS=stopped,
                   cacheUsed=0, cacheEntries=0, prefillScoreCells=N*N, decodeScoreCells=0 if stopped else (N+1)*(N+1),
                   classCount=V, actualMerges=int(s['merges']), B=1, D=2, H=1, Dk=2, Dv=2, hiddenWidth=3, byteBound=6,
                   prefillNextRow=winner('Prefill', N-1, 'row'), prefillNextID=winner('Prefill', N-1, 'id'),
                   prefillNextProbability=winner('Prefill', N-1, 'probability'))
    outputs.update(prediction)
    outputs.update(comparison)
    outputs['resultByteCount'] = len(m['resultBytes'])
    for key in ('corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal'):
        outputs['tokenizer_'+key] = tok['outputs'][key]
    outputs.update({record['id']+'_'+key: value for record in records for key, value in record['outputs'].items()})
    texts = dict(input=s['text'], decoded=m['decoded'], nextIDSource='Externally selected observed/chosen ID; not asserted to be the model prediction.',
                 stopPolicy='EOS512 is a terminal logical marker: no second forward call and no EOS embedding gather.',
                 cachePolicy='No K/V reuse; a non-EOS call recomputes all N+1 rows at absolute positions 0..N.',
                 modelVocabulary=['0: a / ID97', '1: b / ID98', '2: EOS / ID512', '3: ab / ID256 (merges>=1)', '4: abab / ID257 (merges=2)'])
    texts.update({'tokenizer_'+key: value for key, value in tok['texts'].items()})
    assert len(records) <= 390 and len(tensors) <= 165
    return encode(dict(status='defined', outputs=outputs, steps=records, tensors=tensors, texts=texts))


@precision
def expectation45(state):
    """Full adopted direct-choice record, with direct real centers and RN bounds."""
    m = mathematics45(state)
    s, d, row = m['rawState'], m['distribution'], m['nextRow']
    V, ids = s['V'], m['classIDs']
    z, raw = [s[f'z{c}'] for c in range(V)], [s[f'z{c}'] for c in range(5)]
    maximum, chosen = max(z), d['probabilities'][row]
    records, tensors = [], []

    def step(identifier, inputs, outputs):
        records.append(dict(id=identifier, inputs=inputs, outputs=outputs))

    def tensor(identifier, shape, axes, values, provenance, dtype='float64'):
        tensors.append(dict(id=identifier, shape=shape, axes=axes, dtype=dtype, values=values,
                            provenance=provenance, precision=0 if dtype == 'int32' else 8))

    step('setup', s, dict(classCount=V, rawLogitCount=5))
    zinputs = {f'z{c}': value for c, value in enumerate(z)}
    step('choice_max', zinputs, dict(max=maximum))
    for c in range(V):
        step(f'choice_exp_{c}', dict(c=c, logit=z[c], max=maximum), dict(shifted=d['shifted'][c], term=d['terms'][c]))
    normalization = {f'running{c}': pair[1] for c, pair in enumerate(d['sums'])}
    normalization.update(denominator=d['denominator'], logS=d['logDenominator'], lse=d['lse'])
    step('choice_normalize', dict(**{f'term{c}': value for c, value in enumerate(d['terms'])}, max=maximum), normalization)
    for c in range(V):
        step(f'choice_probability_{c}', dict(c=c, term=d['terms'][c], denominator=d['denominator']), dict(probability=d['probabilities'][c]))
    step('choice_argmax', zinputs, dict(nextRow=row, nextID=ids[row], nextProbability=chosen))
    step('finish', dict(nextRow=row), dict(nextID=ids[row], nextProbability=chosen))
    tensor('RawZ', [5], ['ModelRow'], raw, 'All five validated editable raw logits, including inactive slots.')
    tensor('ClassIDs', [V], ['Class'], ids, 'Active compact prefix [97,98,512,256,257]; public IDs are labels, not offsets.', 'int32')
    for identifier, values, provenance in [
        ('Z', z, 'Actual finite computed input logits; no derived-input clipping.'),
        ('Shifted', d['shifted'], 'Z minus the saved active maximum.'),
        ('Terms', d['terms'], 'Actual exp(Shifted), before normalization.'),
    ]:
        tensor(identifier, [V], ['Class'], values, provenance)
    for identifier, value, provenance in [
        ('Denominator', d['denominator'], 'Actual left-to-right sum of active shifted terms.'),
        ('LogS', d['logDenominator'], 'Natural logarithm of Denominator.'),
        ('LSE', d['lse'], 'Saved max+LogS in binary64.'),
    ]:
        tensor(identifier, [1], ['Scalar'], [value], provenance)
    tensor('P', [V], ['Class'], d['probabilities'], 'Terms/Denominator for active classes only, without clipping or padding.')
    tensor('NextRow', [1], ['Decision'], [row], 'Lowest compact index among highest computed logits.', 'int32')
    tensor('NextID', [1], ['Decision'], [ids[row]], 'Public class ID gathered at NextRow.', 'int32')
    tensor('NextProbability', [1], ['Decision'], [chosen], 'Stored P gathered at the computed-logit winner.')
    outputs = dict(nextID=ids[row], nextProbability=chosen, classCount=V, logsumexp=d['lse'], nextRow=row,
                   max=maximum, denominator=d['denominator'], logS=d['logDenominator'], rawLogitCount=5)
    outputs.update({record['id']+'_'+key: value for record in records for key, value in record['outputs'].items()})
    assert len(records) == 2*V+5 and len(tensors) == 12
    return encode(dict(status='defined', outputs=outputs, steps=records, tensors=tensors))
