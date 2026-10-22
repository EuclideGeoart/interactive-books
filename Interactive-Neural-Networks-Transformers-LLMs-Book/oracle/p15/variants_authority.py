"""IV60 independent FIRST; source only, ALL checks UNRUN.

The saved FIRST mechanism packet supplies independent numerical authority. Public verification
binds the owner-adopted complete IV60 inventory after own-leaf admission and RN replay.
Only readonly IV59 generic RN/native primitives (and their generic IV54 provider)
are called. No old task graph, producer, canonical, NumPy, native sqrt or exp.
"""
from pathlib import Path
from types import MappingProxyType, ModuleType
import importlib.util
import sys


def _generic_module():
    path = Path(__file__).resolve().with_name('decoder_authority.py')
    name = 'book_iv_oracle_p15_decoder_authority'
    if name in sys.modules:
        module = sys.modules[name]
        if not isinstance(module, ModuleType) or not isinstance(getattr(module, '__file__', None), (str, Path)) or Path(module.__file__).resolve() != path:
            raise ImportError('IV60 generic module identity collision.')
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
word = _GENERIC.word
bit_exact = _GENERIC.bit_exact
primitive = _GENERIC.primitive
Graph = _GENERIC.Graph
FIELDS = ('mode', 'query00', 'query01', 'query10', 'query11',
          'memory00', 'memory01', 'memory10', 'memory11', 'memory20', 'memory21',
          'q', 'k', 'v', 'key0', 'key1', 'key2')
FEATURES = FIELDS[1:11]
GAINS = FIELDS[11:14]
KEYS = FIELDS[14:17]
DEFAULT_STATE = MappingProxyType(dict(zip(FIELDS, (2, 1, 0, 0, 1, 1, 0, 0, 1,
                                                               1, 1, 1, 1, 1, 1, 1, 1))))
MASK_REASON = 'This query has no allowed keys; no probability distribution exists.'


def raw_state(value):
    """Exact-dict JSON boundary; JS descriptors/prototypes need owner TS tests."""
    require(type(value) is dict, 'state must be a plain object.', 'INVALID_INPUT')
    require(all(type(key) is str for key in value) and set(value) == set(FIELDS),
            'state must have exactly '+', '.join(FIELDS)+' as own fields.', 'INVALID_INPUT')
    raw = {key: value[key] for key in FIELDS}
    for key in FIELDS:  # All finite numbers precede EVERY domain test.
        number = raw[key]
        require(type(number) in (int, float) and
                (type(number) is int or -sys.float_info.max <= number <= sys.float_info.max),
                'state.'+key+' must be an actual finite number.', 'NONFINITE')
    for key in FIELDS:
        number = raw[key]
        if key == 'mode' or key in KEYS:
            high = 2 if key == 'mode' else 1
            require(0 <= number <= high and (type(number) is int or number.is_integer()),
                    'mode must be an integer in {0,1,2}.' if key == 'mode' else key+' must be an integer in {0,1}.', 'INVALID_INPUT')
        else:
            bound = 4 if key in FEATURES else 1
            require(-bound <= number <= bound, key+f' must be between {-bound} and {bound}.', 'INVALID_INPUT')
    # Finite arbitrary-size ints were checked against domains before conversion.
    return MappingProxyType({key: int(raw[key]) if key == 'mode' or key in KEYS else float(raw[key])
                             for key in FIELDS})


def prefix_value(value):
    require(type(value) is str and bool(value) and value[0] in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
            and all(char in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_' for char in value),
            'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.', 'INVALID_INPUT')
    return value


def preflight(value, prefix):
    state = raw_state(value)
    prefix_value(prefix)
    query = tuple(state[name] for name in FEATURES[:4])
    memory = tuple(state[name] for name in FEATURES[4:])
    mode = state['mode']
    q_source = memory if mode == 0 else query
    kv_source = query if mode == 1 else memory
    tq, tk = len(q_source)//2, len(kv_source)//2
    allowed = [[bool(state[KEYS[j]]) and (mode != 1 or j <= i)
                for j in range(tk)] for i in range(tq)]
    # Entire matrix exists before any graph/native or future collector mutation.
    require(all(any(row) for row in allowed), MASK_REASON, 'FULLY_MASKED_ROW')
    return dict(state=state, qSource=q_source, kvSource=kv_source,
                qOrigin='memory' if mode == 0 else 'query',
                kvOrigin='query' if mode == 1 else 'memory', Tq=tq, Tk=tk, allowed=allowed)


def _project(graph, identifier, source, weights):
    products, projected = [], []
    for i in range(len(source)//2):
        for d in range(2):
            cell = identifier+f'.row{i}.d{d}'
            first = graph.op(cell+'.product0', '*', source[2*i], weights[d])
            second = graph.op(cell+'.product1', '*', source[2*i+1], weights[2+d])
            products.extend((first, second))
            projected.append(graph.op(cell+'.sum', '+', first, second))
    return dict(source=list(source), weights=list(weights), products=products, values=projected)


def _softmax(graph, identifier, scores, allowed):
    indices = [j for j, yes in enumerate(allowed) if yes]
    maximum = scores[indices[0]]
    maxima = [maximum]
    for j in indices[1:]:
        maximum = graph.maximum(identifier+f'.maximum{j}', maximum, scores[j])
        maxima.append(maximum)
    shifts, terms = {}, [0.0]*len(scores)
    for j in indices:
        shift = graph.op(identifier+f'.shift{j}', '-', scores[j], maximum)
        require(-96 <= shift <= 0, 'IV60 shift escaped the proved [-96,0] scope.', 'REFERENCE_DOMAIN')
        shifts[j] = shift
        terms[j] = graph.native(identifier+f'.exp{j}', 'exp', shift)
    denominator = graph.sum(identifier+'.denominator', terms)
    require(denominator['total'] > 0, 'Softmax denominator must be positive.', 'ZERO_DIVISOR')
    probabilities = [graph.op(identifier+f'.probability{j}', '/', term, denominator['total'])
                     for j, term in enumerate(terms)]
    return dict(maximum=maximum, maximumPartials=maxima, shifts=shifts, terms=terms,
                denominator=denominator, probabilities=probabilities)


def _evaluate(prepared, graph, prefix):
    """New IV60 graph; every floating operation uses exact RN or an own leaf."""
    state = prepared['state']
    q, k, v = (state[name] for name in GAINS)
    weights = dict(Q=[q, 0.0, q, q], K=[k, 0.0, 0.0, k], V=[v, v, 0.0, v])
    projected_q = _project(graph, prefix+'.Q', prepared['qSource'], weights['Q'])
    projected_k = _project(graph, prefix+'.K', prepared['kvSource'], weights['K'])
    projected_v = _project(graph, prefix+'.V', prepared['kvSource'], weights['V'])
    divisor = graph.native(prefix+'.sqrt2', 'sqrt', 2.0)
    require(divisor > 1, 'Admitted sqrt2 must exceed one.', 'NATIVE_OUTPUT')
    tq, tk = prepared['Tq'], prepared['Tk']
    score_products, dots, scores = [], [], []
    for i in range(tq):
        for j in range(tk):
            cell = prefix+f'.score{i}_{j}'
            first = graph.op(cell+'.product0', '*', projected_q['values'][2*i], projected_k['values'][2*j])
            second = graph.op(cell+'.product1', '*', projected_q['values'][2*i+1], projected_k['values'][2*j+1])
            score_products.extend((first, second))
            dot = graph.op(cell+'.dot', '+', first, second)
            dots.append(dot)
            scores.append(graph.op(cell+'.divide', '/', dot, divisor))
    rows = [_softmax(graph, prefix+f'.softmax{i}', scores[i*tk:(i+1)*tk], prepared['allowed'][i])
            for i in range(tq)]
    products, partials, output = [], [], []
    for i in range(tq):
        sums = [0.0, 0.0]
        for j in range(tk):
            for d in range(2):
                cell = prefix+f'.output{i}_{j}_{d}'
                product = graph.op(cell+'.product', '*', rows[i]['probabilities'][j], projected_v['values'][2*j+d])
                sums[d] = graph.op(cell+'.sum', '+', sums[d], product)
                products.append(product)
                partials.append(sums[d])
        output.extend(sums)
    return dict(state=state, Tq=tq, Tk=tk, qOrigin=prepared['qOrigin'], kvOrigin=prepared['kvOrigin'],
                allowed=prepared['allowed'], Q=projected_q, K=projected_k, V=projected_v,
                divisor=divisor, scoreProducts=score_products, dots=dots, scores=scores,
                rows=rows, weightedProducts=products, weightedPartials=partials, output=output)


def mechanisms(value, natives, prefix='variant'):
    """PRIVATE evidence API3; native IDs below are independent semantic IDs.

    The adopted _BoundGraph maps EACH actual occurrence, retaining its actual
    id/kind/input/output evidence; this API keeps its independent semantic IDs.
    """
    prepared = preflight(value, prefix)
    graph = Graph(natives)
    evidence = _evaluate(prepared, graph, prefix)
    graph.finish()
    evidence['natives'] = graph.natives
    evidence['operations'] = graph.operations
    return evidence


# Public serialization is literal adopted metadata over the saved FIRST graph.
# No projection, subtraction, reduction, division or native is re-evaluated here.
PublicTrace = _GENERIC.PublicTrace
FRAME_FIELDS = ('id', 'label', 'equation', 'explanation', 'inputs', 'outputs')
HELPERS = {'variantState': {'helper', 'value'}, 'DEFAULT_IV60': {'helper'},
           'evaluateVariant': {'helper', 'value', 'prefix'}, 'variantTrace': {'helper', 'calls'}}


def _keys(value, names, path):
    require(type(value) is dict and list(value) == list(names), path+': ordered fields differ.')


def _helper_selector(state):
    if type(state) is not dict or type(state.get('helper')) is not str:
        return None
    name = state['helper']
    return name if name in HELPERS and set(state) == HELPERS[name] else None


def _native_bindings(prepared, prefix):
    return [(prefix+'_sqrt', 'sqrt')]+[(prefix+f'_exp_{i}_{j}', 'exp')
            for i, row in enumerate(prepared['allowed']) for j, allowed in enumerate(row) if allowed]


class _BoundGraph(Graph):
    """Actual IDs bind at new independent call sites, before CAP4 admission."""
    def __init__(self, natives, bindings):
        super().__init__(natives)
        self.bindings = bindings
        require(len(self.natives) == len(bindings), 'Complete native occurrence count differs.', 'NATIVE_BINDING')

    def native(self, identifier, kind, argument):
        require(self.cursor < len(self.bindings), 'Unexpected IV60 native occurrence.', 'NATIVE_BINDING')
        public_id, public_kind = self.bindings[self.cursor]
        require(public_kind == kind, 'IV60 native graph kind differs.', 'NATIVE_BINDING')
        output = _GENERIC.admit_native(self.natives[self.cursor], public_id, kind, argument)
        # Keep the admitted input WORD, never a fresh native or algebraic argument.
        self.natives[self.cursor] = dict(id=public_id, kind=kind, input=float(argument), output=output)
        self.cursor += 1
        return self.save(identifier, kind, [argument], output)


def _bound_evidence(prepared, natives, prefix):
    graph = _BoundGraph(natives, _native_bindings(prepared, prefix))
    evidence = _evaluate(prepared, graph, prefix)
    graph.finish()
    evidence['natives'], evidence['operations'] = graph.natives, graph.operations
    return evidence


def _root_natives(record, prefix):
    _keys(record, ('status', 'outputs', 'steps', 'tensors', 'texts'), 'record')
    require(type(record['tensors']) is list and type(record['texts']) is dict, 'Complete root tensor/text records required.')
    texts = record['texts']
    require('nativeIds' in texts and 'nativeKinds' in texts, 'Missing native identity texts.', 'NATIVE_BINDING')
    names, kinds = texts['nativeIds'], texts['nativeKinds']
    require(type(names) is list and type(kinds) is list and len(names) == len(kinds), 'Native text shapes differ.', 'NATIVE_BINDING')
    matches = [t for t in record['tensors'] if type(t) is dict and t.get('id') == prefix+'_NativeArguments']
    require(len(matches) == 1 and 'values' in matches[0], 'Exactly one native argument table required.', 'NATIVE_BINDING')
    values = matches[0]['values']
    require(type(values) is list and len(values) == 2*len(names), 'Native table shape differs.', 'NATIVE_BINDING')
    return [dict(id=name, kind=kinds[i], input=values[2*i], output=values[2*i+1]) for i, name in enumerate(names)]


def _tensor(identifier, shape, axes, values, provenance, dtype='float64'):
    return dict(id=identifier, shape=shape, axes=axes, dtype=dtype, values=list(values),
                provenance=provenance, precision=8 if dtype == 'float64' else 0)


def _texts(evidence, prefix):
    s, natives = evidence['state'], evidence['natives']
    return dict(
        rawFields=list(FIELDS),
        modeNames=['Encoder self-attention', 'Decoder causal self-attention', 'Cross-attention'],
        modeName=['Encoder self-attention', 'Decoder causal self-attention', 'Cross-attention'][s['mode']],
        sourceNames=['query', 'memory'], sourceRoles=['Q', 'K/V'],
        querySource=evidence['qOrigin'], keyValueSource=evidence['kvOrigin'],
        inactiveFields=list(FEATURES[:4]) if s['mode'] == 0 else list(FEATURES[4:])+['key2'] if s['mode'] == 1 else [],
        nativeIds=[leaf['id'] for leaf in natives], nativeKinds=[leaf['kind'] for leaf in natives],
        nativeFields=['input', 'output'], projectionProductFields=['product0', 'product1'], scoreProductFields=['product0', 'product1'],
        scopePolicy='One hand-set attention sublayer with B=H=1 and D=Dk=Dv=2. No complete encoder/decoder block, output projection, residual, normalization, FFN, loss, training, generation or cache is computed.',
        sourcePolicy='Encoder Q/K/V use all three memory rows. Decoder Q/K/V use both query rows. Cross Q uses both query rows and K/V use all three memory rows. Numeric equality never changes source identity; all inactive raw fields remain editable, captured and validated.',
        maskPolicy='key0/key1/key2 are key-position validity for the selected K/V source. Encoder/cross allow each valid memory key for every query. Decoder intersects query-key validity with j<=i; key2 is inactive. Padding never deletes query rows. An empty row faults before any frame, projection or native call.',
        arithmeticPolicy='Compute all Q, then K, then V in row/feature order with two products and one direct sum. Compute one sqrt(2), all scores in i,j order, all softmax rows in i order, then every weighted product and partial sum in i,j,d order. Score division has no added +0. Output accumulators start +0 separately for each feature.',
        softmaxPolicy='The unchanged platform stableSoftmax computes allowed-only Math.max with +0 tie preference, actual allowed exp terms, forbidden literal +0 terms, a Tk-ordered denominator starting +0 and every term/denominator probability. Forbidden finite scores remain saved; forbidden shifts and native occurrences are absent.',
        nativePolicy='Occurrence order is one sqrt(2), then exp for allowed i,j pairs in row/key order. Each exp input repeats the same subtraction of the immutable score and actual maximum used by stableSoftmax: a functional witness, not physical call interception. Each exp output copies the actual term; serialization performs no extra exp.',
        wordPolicy='Thirteen raw source/gain fields, their source and weight copies, every arithmetic result and native argument/output use binary64 WORD including -0. mode, key bits, dimensions, origins, offsets, counts and native kind codes use VALUE; mask tensors use Boolean VALUE. Gain slots copy words directly and structural weight zeros are literal +0. Forbidden terms/probabilities are +0; weighted products retain their computed signs.',
        storagePolicy='All storage is row-major. Active source/output offset is 2*row+d, score offset is i*Tk+j, projection product offset is (row*2+d)*2+inputFeature and weighted product/partial offset is (i*Tk+j)*2+d. Raw offsets identify the separate raw17 origins. All tensors have at most four axes.',
        inactivePolicy='The four query controls are inactive numerically but still captured and validated. Padded memory rows remain Q rows.' if s['mode'] == 0 else 'The six memory controls and key2 are inactive numerically but still captured and validated. key0 must be valid because query row0 cannot use a future key.' if s['mode'] == 1 else 'Both source streams and all three key bits are active. A memory key j>i remains eligible when its key bit is valid; no causal rule is applied across streams.')


def _projection(evidence, prefix, trace):
    e, s = evidence, evidence['state']
    tq, tk = e['Tq'], e['Tk']
    qo, ko = int(e['qOrigin'] == 'memory'), int(e['kvOrigin'] == 'memory')
    qr, kr = (5 if qo else 1), (5 if ko else 1)
    setup = dict(s)
    setup.update(B=1, H=1, Tq=tq, Tk=tk, D=2, Dk=2, Dv=2, queryOrigin=qo, keyValueOrigin=ko, rawInputCount=17)
    trace.add(prefix+'_setup', 'Capture both sources after complete mask preflight', 'Q=Xq*WQ; K=Xkv*WK; V=Xkv*WV; S=Q*K^T/sqrt(2); P=allowedSoftmax(S); O=P*V',
              'All seventeen finite raw fields and their domains, then the ASCII prefix and every allowed row, are checked before this first frame. One attention sublayer is compared; padding excludes keys only and never removes a query.', dict(s), setup)
    for name, origin, raw_start in (('Q', qo, qr), ('K', ko, kr), ('V', ko, kr)):
        projected = e[name]
        for i in range(len(projected['values'])//2):
            for d in range(2):
                cell = 2*i+d
                trace.add(prefix+f'_project_{name}_{i}_{d}', f'{name} row {i}, feature {d}: two products then their direct sum', 'product0=x0*w0; product1=x1*w1; value=product0+product1',
                          'Source offsets address the selected origin; raw offsets address the complete raw17 record. Weight offsets address row-feature storage. There is no initial +0, bias, fused operation or zero-gain bypass.',
                          dict(i=i, d=d, origin=origin, sourceOffset0=2*i, sourceOffset1=2*i+1, rawOffset0=raw_start+2*i, rawOffset1=raw_start+2*i+1,
                               weightOffset0=d, weightOffset1=2+d, outputOffset=cell, x0=projected['source'][2*i], x1=projected['source'][2*i+1], w0=projected['weights'][d], w1=projected['weights'][2+d]),
                          dict(product0=projected['products'][2*cell], product1=projected['products'][2*cell+1], value=projected['values'][cell]))
    trace.add(prefix+'_scale', 'Compute the single key-width divisor', 'divisor=sqrt(Dk)',
              'One actual sqrt(2) is reused by every score division, including forbidden score cells.', dict(Dk=2), dict(divisor=e['divisor']))
    for i in range(tq):
        for j in range(tk):
            cell = i*tk+j
            trace.add(prefix+f'_score_{i}_{j}', f'Query {i}, key {j}: compute the finite score even when forbidden', 'product0=q0*k0; product1=q1*k1; dot=product0+product1; score=dot/divisor',
                      'Both key-width coordinates contribute in order. The Boolean eligibility decision controls softmax, not whether this score is calculated. Division has no added shift or +0 stage.',
                      dict(i=i, j=j, queryOffset0=2*i, queryOffset1=2*i+1, keyOffset0=2*j, keyOffset1=2*j+1,
                           q0=e['Q']['values'][2*i], q1=e['Q']['values'][2*i+1], k0=e['K']['values'][2*j], k1=e['K']['values'][2*j+1], divisor=e['divisor'], allowed=int(e['allowed'][i][j])),
                      dict(product0=e['scoreProducts'][2*cell], product1=e['scoreProducts'][2*cell+1], dot=e['dots'][cell], score=e['scores'][cell]))
    for i, row in enumerate(e['rows']):
        inputs, outputs = dict(i=i, Tk=tk), dict(max=row['maximum'])
        for j in range(tk):
            inputs['score'+str(j)] = e['scores'][i*tk+j]
            inputs['allowed'+str(j)] = int(e['allowed'][i][j])
            if j in row['shifts']:
                outputs['shifted'+str(j)] = row['shifts'][j]
            outputs['term'+str(j)] = row['terms'][j]
        outputs['denominator'] = row['denominator']['total']
        outputs.update(('probability'+str(j), value) for j, value in enumerate(row['probabilities']))
        trace.add(prefix+f'_row_{i}', f'Query {i}: allowed-only stable softmax in key order', 'max=Math.max(allowed scores); term[j]=allowed[j]?exp(score[j]-max):+0; denominator=fold(+0,terms); probability[j]=term[j]/denominator',
                  'The unchanged platform primitive prefers +0 on a mixed signed-zero maximum tie, exponentiates only allowed keys, adds all Tk terms from +0 and divides every term. Allowed shifted witnesses repeat its identical immutable subtraction; no extra exp is evaluated and forbidden shifts are absent.', inputs, outputs)
    for i in range(tq):
        for j in range(tk):
            for d in range(2):
                offset = (i*tk+j)*2+d
                previous = 0.0 if j == 0 else e['weightedPartials'][offset-2]
                trace.add(prefix+f'_weighted_{i}_{j}_{d}', f'Query {i}, key {j}, value feature {d}: product then running sum', 'product=probability*value; sum=previous+product',
                          'Each output feature starts at literal +0 and visits every key in ascending order. A forbidden +0 probability still multiplies its actual value, so a negative value can produce a saved -0 product. No slot is skipped.',
                          dict(i=i, j=j, d=d, probabilityOffset=i*tk+j, valueOffset=2*j+d, storageOffset=offset, outputOffset=2*i+d, allowed=int(e['allowed'][i][j]), probability=e['rows'][i]['probabilities'][j], value=e['V']['values'][2*j+d], previous=previous),
                          dict(product=e['weightedProducts'][offset], sum=e['weightedPartials'][offset]))
    query, memory = [s[name] for name in FEATURES[:4]], [s[name] for name in FEATURES[4:]]
    shape, axes = [1, 1, tq, tk], ['B', 'H', 'Tq', 'Tk']
    natives = e['natives']
    tensors = [
        _tensor(prefix+'_Raw', [17], ['RawField'], s.values(), 'Captured raw17 in texts.rawFields order. mode/key0/key1/key2 are VALUE; thirteen source/gain fields are binary64 WORD, including -0.'),
        _tensor(prefix+'_Query', [1, 2, 2], ['B', 'QueryPosition', 'D'], query, 'Unchanged raw query00,query01,query10,query11 words, including when inactive in encoder mode.'),
        _tensor(prefix+'_Memory', [1, 3, 2], ['B', 'MemoryPosition', 'D'], memory, 'Unchanged raw memory00,memory01,memory10,memory11,memory20,memory21 words, including when inactive in decoder mode.'),
        _tensor(prefix+'_KeyValidity', [3], ['KeySlot'], [s[name] for name in KEYS], 'Captured positional key bits for the selected K/V origin; key2 is validated but inactive in decoder mode. VALUE.', 'int32'),
        _tensor(prefix+'_SourceOrigins', [2], ['SourceRole'], [qo, ko], 'Q-source then K/V-source codes: query=0,memory=1. VALUE; equal numbers do not merge origins.', 'int32'),
        _tensor(prefix+'_QuerySource', [1, tq, 2], ['B', 'Tq', 'D'], e['Q']['source'], 'Q source WORD copies: memory in encoder mode, query in decoder/cross modes.'),
        _tensor(prefix+'_KeyValueSource', [1, tk, 2], ['B', 'Tk', 'D'], e['K']['source'], 'K/V source WORD copies: query in decoder mode, memory in encoder/cross modes.'),
        _tensor(prefix+'_QuerySourceOffsets', [tq, 2], ['Tq', 'D'], list(range(qr, qr+2*tq)), 'Raw17 VALUE offsets for each Q-source coordinate, in row-major order.', 'int32'),
        _tensor(prefix+'_KeyValueSourceOffsets', [tk, 2], ['Tk', 'D'], list(range(kr, kr+2*tk)), 'Raw17 VALUE offsets for each K/V-source coordinate, in row-major order.', 'int32'),
        _tensor(prefix+'_WQ', [2, 2], ['D', 'Dk'], e['Q']['weights'], 'Row-feature WQ=[[q,+0],[q,q]]: gain slots copy q WORD; structural zero is literal +0.'),
        _tensor(prefix+'_WK', [2, 2], ['D', 'Dk'], e['K']['weights'], 'Row-feature WK=[[k,+0],[+0,k]]: gain slots copy k WORD; structural zeros are literal +0.'),
        _tensor(prefix+'_WV', [2, 2], ['D', 'Dv'], e['V']['weights'], 'Row-feature WV=[[v,v],[+0,v]]: gain slots copy v WORD; structural zero is literal +0.'),
        _tensor(prefix+'_QProducts', [tq, 2, 2], ['Tq', 'Dk', 'InputFeature'], e['Q']['products'], 'Actual Q projection product0,product1 for each query row/output feature; direct sum without an initial +0.'),
        _tensor(prefix+'_KProducts', [tk, 2, 2], ['Tk', 'Dk', 'InputFeature'], e['K']['products'], 'Actual K projection product0,product1 for each key row/output feature; direct sum without an initial +0.'),
        _tensor(prefix+'_VProducts', [tk, 2, 2], ['Tk', 'Dv', 'InputFeature'], e['V']['products'], 'Actual V projection product0,product1 for each key row/output feature; direct sum without an initial +0.'),
        _tensor(prefix+'_Q', [1, 1, tq, 2], ['B', 'H', 'Tq', 'Dk'], e['Q']['values'], 'Actual Q direct sums from the declared Q origin; singleton batch/head axes require no permutation.'),
        _tensor(prefix+'_K', [1, 1, tk, 2], ['B', 'H', 'Tk', 'Dk'], e['K']['values'], 'Actual K direct sums from the declared K/V origin; source row j uses offset 2*j+d.'),
        _tensor(prefix+'_V', [1, 1, tk, 2], ['B', 'H', 'Tk', 'Dv'], e['V']['values'], 'Actual V direct sums from the declared K/V origin; every row remains computed under padding.'),
        _tensor(prefix+'_Divisor', [1], ['Scalar'], [e['divisor']], 'Actual single sqrt(2) output WORD, copied into every score division and the native ledger.'),
        _tensor(prefix+'_ScoreProducts', [tq, tk, 2], ['Tq', 'Tk', 'Dk'], e['scoreProducts'], 'Actual score product0,product1 for every query/key pair, including forbidden pairs.'),
        _tensor(prefix+'_Dots', shape, axes, e['dots'], 'Direct product0+product1 WORD at offset i*Tk+j, without an initial +0.'),
        _tensor(prefix+'_Scores', shape, axes, e['scores'], 'Actual dot/divisor WORD for every query/key pair, including forbidden pairs; no shift or -Infinity sentinel.'),
        _tensor(prefix+'_Allowed', shape, axes, [yes for row in e['allowed'] for yes in row], 'Boolean key eligibility: key[j] AND (mode!=decoder OR j<=i). Keys only; query rows are retained.', 'bool'),
        _tensor(prefix+'_Maxima', [1, 1, tq], ['B', 'H', 'Tq'], [row['maximum'] for row in e['rows']], 'Actual platform Math.max of allowed scores, including +0 preference on mixed-zero ties.'),
        _tensor(prefix+'_Terms', shape, axes, [term for row in e['rows'] for term in row['terms']], 'Actual platform exp outputs at allowed positions; forbidden positions are literal +0 with no exp call.'),
        _tensor(prefix+'_Denominators', [1, 1, tq], ['B', 'H', 'Tq'], [row['denominator']['total'] for row in e['rows']], 'Actual platform Tk-ordered term sums from literal +0, copied without reassociation.'),
        _tensor(prefix+'_Probabilities', shape, axes, [p for row in e['rows'] for p in row['probabilities']], 'Actual platform term/denominator at every position; forbidden probabilities are +0.'),
        _tensor(prefix+'_WeightedProducts', [tq, tk, 2], ['Tq', 'Tk', 'Dv'], e['weightedProducts'], 'Every actual P[i,j]*V[j,d] WORD at (i*Tk+j)*2+d; masked products can be -0.'),
        _tensor(prefix+'_WeightedPartials', [tq, tk, 2], ['Tq', 'Tk', 'Dv'], e['weightedPartials'], 'Actual updated sum after every product, with independent +0-initialized feature accumulators; traversal i,j,d.'),
        _tensor(prefix+'_Output', [1, 1, tq, 2], ['B', 'H', 'Tq', 'Dv'], e['output'], 'Final saved +0-initialized, ascending-key weighted sums; no output projection, bias, residual or normalization.'),
        _tensor(prefix+'_NativeArguments', [len(natives), 2], ['Native', 'NativeField'], [value for leaf in natives for value in (leaf['input'], leaf['output'])], 'Ordered actual native input,output WORD copies. Exp inputs functionally reconstruct the identical subtraction; exp outputs are actual platform terms. No extra native call in serialization.'),
        _tensor(prefix+'_NativeKinds', [len(natives)], ['Native'], [0 if leaf['kind'] == 'sqrt' else 1 for leaf in natives], 'VALUE native kind codes in occurrence order: sqrt=0,exp=1; bind texts.nativeIds and texts.nativeKinds.', 'int32'),
    ]
    return dict(state=dict(s), output=tensors[29], natives=natives, tensors=tensors, texts=_texts(e, prefix))


def _root_projection(evaluation, trace):
    e, s = evaluation, evaluation['state']
    setup = trace.steps[0]['outputs']
    tq, tk = setup['Tq'], setup['Tk']
    exp_calls = sum(leaf['kind'] == 'exp' for leaf in e['natives'])
    summary = dict(mode=s['mode'], queryOrigin=setup['queryOrigin'], keyValueOrigin=setup['keyValueOrigin'], Tq=tq, Tk=tk,
                   allowedPairs=exp_calls, outputRows=e['output']['shape'][2], outputFeatures=e['output']['shape'][3],
                   sqrtCalls=sum(leaf['kind'] == 'sqrt' for leaf in e['natives']), expCalls=exp_calls,
                   nativeElementaryCalls=len(e['natives']), frames=len(trace.steps)+1, tensorCount=len(e['tensors']))
    for i in range(tq):
        for d in range(2):
            summary[f'output{i}{d}'] = e['output']['values'][2*i+d]
    trace.add('finish', 'Read the saved attention output for every query', 'output[i,d]=saved weighted sum after the last key; output length=Tq',
              'Copy each actual output word and source-graph count after the complete sublayer. Source origin codes are query=0,memory=1. Counts describe this declared computation, not hardware timing, a full architecture or learned capability.', dict(mode=s['mode'], Tq=tq, Tk=tk), summary)
    texts = dict(e['texts'])
    texts.update(
        graphStages=['Raw query rows', 'Raw memory rows', 'Selected Q source', 'Selected K/V source', 'Q projection', 'K projection', 'V projection', 'Every finite score', 'Allowed key mask', 'Stable attention probabilities', 'Weighted-value output'],
        graphTensorIds=['variant_Query', 'variant_Memory', 'variant_QuerySource', 'variant_KeyValueSource', 'variant_Q', 'variant_K', 'variant_V', 'variant_Scores', 'variant_Allowed', 'variant_Probabilities', 'variant_Output'],
        tracePolicy='No wrapper frame precedes raw/prefix/all-row mask preflight. The first helper setup frame carries all raw17 fields. The unchanged decoderTrace factory captures finite operands once, checks nonempty unique IDs before operands and the 512 cap after operands, then saves detached frozen six-field frames. Every frame output appears as frameId_key in root outputs, without recomputing arithmetic.',
        summaryPolicy='mode, origins, dimensions, allowed-pair/native/frame/tensor counts and output sizes are VALUE. output00,output01 and later row coordinates are unchanged output WORD copies. All frame-output aliases retain their source VALUE or WORD role. Origin codes are query=0,memory=1; native kind codes are sqrt=0,exp=1.',
        validationPolicy='SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Public inventory adoption and validation belong to the owner; this record is not runtime acceptance.')
    outputs = dict(summary)
    for step in trace.steps:
        for key, value in step['outputs'].items():
            alias = step['id']+'_'+key
            if alias in outputs:
                raise RuntimeError('IV60 output aliases must be unique.')
            outputs[alias] = value
    return dict(status='defined', outputs=outputs, steps=list(trace.steps), tensors=e['tensors'], texts=texts)


def _captured(error, trace):
    result = dict(error=dict(code=error.code, reason=str(error)))
    if trace is not None:
        result['trace'] = trace.snapshot()
    return result


def _expected_public(state, record):
    name = _helper_selector(state)
    if name == 'DEFAULT_IV60':
        return dict(raw_state(dict(DEFAULT_STATE))), name, None
    if name == 'variantTrace':
        trace = PublicTrace()
        try:
            _GENERIC._trace_calls(state['calls'], trace)
        except Fault as error:
            if error.code not in ('INVALID_INPUT', 'NONFINITE', 'UNSUPPORTED_SIZE'):
                raise
            return _captured(error, trace), name, error.code
        return trace.snapshot(), name, None
    trace = PublicTrace() if name == 'evaluateVariant' else None
    try:
        if name == 'variantState':
            captured = raw_state(state['value'])
        else:
            prepared = preflight(state['value'] if name else state, state['prefix'] if name else 'variant')
    except Fault as error:
        if error.code not in ('INVALID_INPUT', 'NONFINITE', 'FULLY_MASKED_ROW'):
            raise
        if name:
            return _captured(error, trace), name, error.code
        return dict(status='unavailable', code=error.code, reason=str(error)), None, error.code
    if name == 'variantState':
        return dict(captured), name, None
    prefix = state['prefix'] if name else 'variant'
    if name:
        _keys(record, ('result', 'trace'), 'helper envelope')
        _keys(record['result'], ('state', 'output', 'natives', 'tensors', 'texts'), 'helper result')
        natives = record['result']['natives']
    else:
        natives = _root_natives(record, prefix)
        trace = PublicTrace()
    evidence = _bound_evidence(prepared, natives, prefix)
    evaluation = _projection(evidence, prefix, trace)
    expected = dict(result=evaluation, trace=trace.snapshot()) if name else _root_projection(evaluation, trace)
    return expected, name, None


def verify(state, record):
    """Complete ordered comparison follows OWN native admission and exact RN."""
    expected, helper, fault = _expected_public(state, record)
    compare = _GENERIC._trace_exact if helper == 'variantTrace' else bit_exact
    compare(record, expected)
    if helper:
        if fault:
            return dict(status='verified-expected-helper-fault', chapter='IV-60', scope='complete-captured-helper-fault', code=fault)
        return dict(status='verified-helper', chapter='IV-60', scope='complete-ordered-public-helper', helper=helper)
    if fault:
        return dict(status='verified-expected-fault', chapter='IV-60', scope='complete-unavailable-record', code=fault)
    return dict(status='verified', chapter='IV-60', scope='complete-ordered-public-record',
                frames=len(record['steps']), tensors=len(record['tensors']), outputs=len(record['outputs']), texts=len(record['texts']))


def check_public_mutation(state, record, mutate):
    """Supplied complete ACTUAL baseline first, before cloning or callback."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    verify(state, record)
    from copy import deepcopy
    mutated = deepcopy(record)
    mutate(mutated)
    _rejects(lambda: verify(state, mutated))


def _rejects(action):
    try:
        action()
    except Fault:
        return
    raise AssertionError('Mutation was accepted.')


def check_whole_binding(state, record):
    """Two-argument supplied-actual hook; no generated numeric public baseline."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    report = verify(state, record)  # FIRST, before deepcopy, probes or callback.
    from copy import deepcopy
    expected, helper, fault = _expected_public(state, record)
    compare = _GENERIC._trace_exact if helper == 'variantTrace' else bit_exact
    def visit(value):
        if type(value) is dict:
            missing = dict(value)
            if missing:
                missing.pop(next(iter(missing)))
                _rejects(lambda: compare(missing, value))
                if len(value) > 1:
                    _rejects(lambda: compare(dict(reversed(list(value.items()))), value))
            extra = "__extra__"
            while extra in value:
                extra += "_"
            _rejects(lambda: compare(dict(value, **{extra: 0}), value))
            for child in value.values():
                visit(child)
        elif type(value) is list:
            _rejects(lambda: compare(value+[None], value))
            for child in value:
                visit(child)
        elif type(value) is float:
            # Addition can round back to a large original; replacement cannot.
            _rejects(lambda: compare(0.0 if value != 0 else 1.0, value))
            if value == 0:
                opposite = 0.0 if word(value) == word(-0.0) else -0.0
                _rejects(lambda: compare(opposite, value))
        elif type(value) is int:
            _rejects(lambda: compare(value+1, value))
        elif type(value) is bool:
            _rejects(lambda: compare(not value, value))
        elif type(value) is str:
            _rejects(lambda: compare(value+'!', value))
        elif value is None:
            _rejects(lambda: compare(False, value))
    visit(expected)
    # Whole-verifier probes cover every top-level public family after admission.
    for key in expected:
        mutated = deepcopy(record)
        del mutated[key]
        _rejects(lambda: verify(state, mutated))
    return report


def _expect_fault(code, action):
    try:
        action()
    except Fault as error:
        require(error.code == code, 'Expected '+code+', received '+error.code)
        return error
    raise AssertionError('Expected authority failure '+code)


class _ReferenceGraph(Graph):
    """Explicit CHECK-ONLY independent leaves, never a producer baseline."""
    def __init__(self):
        super().__init__([])

    def native(self, identifier, kind, argument):
        reference = (_GENERIC.sqrt_reference(argument) if kind == 'sqrt'
                     else _GENERIC.exp_reference(argument))['reference']
        self.natives.append(dict(id=identifier, kind=kind, input=argument, output=reference))
        return super().native(identifier, kind, argument)


def _reference_evidence(value, prefix='variant'):
    prepared = preflight(value, prefix)
    graph = _ReferenceGraph()
    evidence = _evaluate(prepared, graph, prefix)
    graph.finish()
    evidence['natives'], evidence['operations'] = graph.natives, graph.operations
    return evidence


def check_primitives():
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    # These are NEW primitive anchors, not old59 task checks.
    from fractions import Fraction
    require(word(primitive('+', -0.0, -0.0)) == '8000000000000000', 'Direct -0 sum lost its sign.')
    require(word(primitive('+', 0.0, -0.0)) == '0000000000000000', 'Initial +0 sum sign differs.')
    require(word(primitive('*', 0.0, -1.0)) == '8000000000000000', 'Masked product must preserve -0.')
    require(word(_GENERIC.rn(Fraction(1)+Fraction(1, 1 << 53))) == word(1.0), 'Even midpoint rounded upward.')
    require(word(_GENERIC.rn(Fraction(1, 1 << 1075))) == word(0.0), 'Subnormal midpoint differs.')
    graph = Graph([])
    require(word(graph.maximum('mixed', -0.0, 0.0)) == word(0.0), 'Math.max must prefer +0.')
    require(word(graph.maximum('mixedReverse', 0.0, -0.0)) == word(0.0), 'Reverse Math.max must prefer +0.')
    require(word(graph.maximum('bothNegative', -0.0, -0.0)) == word(-0.0), 'Two negative zeros differ.')


def check_guards():
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    from unittest.mock import patch
    bad = dict(DEFAULT_STATE, mode=7, memory21=float('nan'))
    _expect_fault('NONFINITE', lambda: preflight(bad, '1bad'))
    bad = dict(DEFAULT_STATE, mode=1, key0=0, key2=2)
    _expect_fault('INVALID_INPUT', lambda: preflight(bad, '1bad'))
    empty = dict(DEFAULT_STATE, mode=1, key0=0)
    error = _expect_fault('FULLY_MASKED_ROW', lambda: preflight(empty, 'variant'))
    require(str(error) == MASK_REASON, 'Empty-row house message changed.')
    _expect_fault('INVALID_INPUT', lambda: preflight(empty, '1bad'))
    with patch.object(sys.modules[__name__], 'Graph', side_effect=AssertionError('Graph created before mask preflight')):
        _expect_fault('FULLY_MASKED_ROW', lambda: mechanisms(empty, []))
    for key in FIELDS:
        _expect_fault('NONFINITE', lambda key=key: raw_state(dict(DEFAULT_STATE, **{key: True})))
        _expect_fault('NONFINITE', lambda key=key: raw_state(dict(DEFAULT_STATE, **{key: float('inf')})))
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, memory21=10**400)))
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, extra=0)))
    missing = dict(DEFAULT_STATE)
    del missing['query00']
    _expect_fault('INVALID_INPUT', lambda: raw_state(missing))
    class Hostile(dict):
        def __getitem__(self, key):
            raise AssertionError('Dictionary subclass observer invoked.')
    _expect_fault('INVALID_INPUT', lambda: raw_state(Hostile(DEFAULT_STATE)))
    for field in FEATURES+GAINS:
        require(word(raw_state(dict(DEFAULT_STATE, **{field: -0.0}))[field]) == word(-0.0), 'Raw WORD copy changed.')
    require(raw_state(dict(DEFAULT_STATE, mode=-0.0, key0=-0.0))['mode'] == 0, 'Mode -0 VALUE is legal.')
    state = dict(DEFAULT_STATE)
    captured = raw_state(state)
    state['q'] = 0
    require(captured['q'] == 1, 'Capture is not detached.')
    try:
        captured['q'] = 0
    except TypeError:
        pass
    else:
        raise AssertionError('Captured state is mutable.')


def check_native_admission():
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    from fractions import Fraction
    import struct
    reference = _GENERIC.sqrt_reference(2.0)['reference']
    leaf = dict(id='own.sqrt2', kind='sqrt', input=2.0, output=reference)
    _GENERIC.admit_native(leaf, 'own.sqrt2', 'sqrt', 2.0)
    for field, replacement in (('id', 'other'), ('kind', 'exp'), ('input', 1.0)):
        _expect_fault('NATIVE_BINDING' if field != 'input' else 'INVALID_WITNESS',
                      lambda field=field, replacement=replacement: _GENERIC.admit_native(
                          dict(leaf, **{field: replacement}), 'own.sqrt2', 'sqrt', 2.0))
    _expect_fault('NATIVE_BINDING', lambda: _GENERIC.admit_native(
        dict(leaf, id='other', output=float('nan')), 'own.sqrt2', 'sqrt', 2.0))
    def shifted(value, distance):
        bits = int(word(value), 16)+distance
        return struct.unpack('>d', bits.to_bytes(8, 'big'))[0]
    for distance in (-4, 4):
        _GENERIC.admit_native(dict(leaf, output=shifted(reference, distance)), 'own.sqrt2', 'sqrt', 2.0)
    for distance in (-5, 5):
        _expect_fault('NATIVE_OUTPUT', lambda distance=distance: _GENERIC.admit_native(
            dict(leaf, output=shifted(reference, distance)), 'own.sqrt2', 'sqrt', 2.0))
    for value in (0.0, -0.0, -1.0, float('inf'), float('nan')):
        _expect_fault('NATIVE_OUTPUT' if value in (0.0, -1.0) else 'NONFINITE',
                      lambda value=value: _GENERIC.admit_native(dict(leaf, output=value), 'own.sqrt2', 'sqrt', 2.0))
    for zero in (0.0, -0.0):
        exp = dict(id='own.exp', kind='exp', input=zero, output=1.0)
        _GENERIC.admit_native(exp, 'own.exp', 'exp', zero)
        _expect_fault('NATIVE_OUTPUT', lambda exp=exp, zero=zero: _GENERIC.admit_native(
            dict(exp, output=shifted(1.0, 1)), 'own.exp', 'exp', zero))
        _expect_fault('INVALID_WITNESS', lambda exp=exp, zero=zero: _GENERIC.admit_native(
            exp, 'own.exp', 'exp', -0.0 if word(zero) == word(0.0) else 0.0))
    require(_GENERIC.sqrt_reference(4.0)['lower'] == Fraction(2), 'Exact square did not collapse.')
    _GENERIC.exp_reference(-96.0)
    _expect_fault('REFERENCE_DOMAIN', lambda: _GENERIC.exp_reference(-257.0))
    _expect_fault('REFERENCE_DOMAIN', lambda: _GENERIC.sqrt_reference(0.0))


def check_graph():
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    evidence = _reference_evidence(dict(DEFAULT_STATE, mode=1))
    bit_exact(evidence['output'], [1.0, 1.0, 0.5, 1.0], 'decoder.dyadic.output')
    bit_exact(evidence['Q']['values'], [1.0, 0.0, 1.0, 1.0], 'decoder.Q')
    bit_exact(evidence['V']['values'], [1.0, 1.0, 0.0, 1.0], 'decoder.V')
    require(evidence['allowed'] == [[True, False], [True, True]], 'Causal mask differs.')
    require(1 not in evidence['rows'][0]['shifts'], 'Forbidden shift invented.')
    require(len(evidence['natives']) == 4, 'Decoder native traversal differs.')
    replay = mechanisms(dict(DEFAULT_STATE, mode=1), evidence['natives'])
    bit_exact(replay['operations'], evidence['operations'], 'private own-leaf replay')
    operations = evidence['operations']
    first_ids = [operation['id'] for operation in operations[:3]]
    require(first_ids == ['variant.Q.row0.d0.product0', 'variant.Q.row0.d0.product1', 'variant.Q.row0.d0.sum'],
            'Projection must be direct two-product addition.')
    ids = [operation['id'] for operation in operations]
    require(ids.index('variant.K.row0.d0.product0') > ids.index('variant.Q.row1.d1.sum') and
            ids.index('variant.V.row0.d0.product0') > ids.index('variant.K.row1.d1.sum') and
            ids.index('variant.sqrt2') > ids.index('variant.V.row1.d1.sum'), 'Q/K/V/native traversal differs.')
    require(ids.index('variant.score1_1.divide') < ids.index('variant.softmax0.shift0') and
            ids.index('variant.softmax1.probability1') < ids.index('variant.output0_0_0.product'),
            'All scores then all softmax rows then weighted output required.')
    cross = _reference_evidence(dict(DEFAULT_STATE))
    require((cross['Tq'], cross['Tk'], cross['qOrigin'], cross['kvOrigin']) == (2, 3, 'query', 'memory'),
            'Unequal-axis source routing differs.')
    for mode, count, tq in ((0, 10, 3), (1, 4, 2), (2, 7, 2)):
        result = _reference_evidence(dict(DEFAULT_STATE, mode=mode))
        require(len(result['natives']) == count and result['Tq'] == tq, 'Mode leaf/row traversal differs.')
    zeros = _reference_evidence(dict(DEFAULT_STATE, query00=-0.0, query01=-0.0))
    require(word(zeros['Q']['values'][0]) == word(-0.0), 'An initialized projection sum was substituted.')
    signed = _reference_evidence(dict(DEFAULT_STATE, memory11=-1.0, key1=0))
    require(word(signed['weightedProducts'][3]) == word(-0.0), 'Forbidden weighted product lost its sign.')
    require(len(signed['weightedProducts']) == 2*3*2, 'Forbidden weighted products were omitted.')
    for gain in GAINS:
        result = _reference_evidence(dict(DEFAULT_STATE, **{gain: -0.0}))
        weight = result[gain.upper()]['weights']
        patterns = {'q': (0, 2, 3), 'k': (0, 3), 'v': (0, 1, 3)}
        for index in range(4):
            bit_exact(weight[index], -0.0 if index in patterns[gain] else 0.0, gain+'.weight')
        require(len(result['natives']) == 7, 'Zero gain bypassed the graph.')
    for mode in (0, 2):
        only = _reference_evidence(dict(DEFAULT_STATE, mode=mode, key0=0, key1=0))
        bit_exact(only['output'], [1.0, 2.0]*only['Tq'], 'only key2 output')
    padded = _reference_evidence(dict(DEFAULT_STATE, key1=0))
    bit_exact(padded['output'][:2], [1.0, 1.5], 'padded dyadic row0')
    changed_memory = _reference_evidence(dict(DEFAULT_STATE, memory20=2))
    bit_exact(changed_memory['Q'], cross['Q'], 'cross Q independent of memory')
    changed_query = _reference_evidence(dict(DEFAULT_STATE, query10=1))
    bit_exact(changed_query['output'][:2], cross['output'][:2], 'cross earlier row independence')
    for raw in (dict(DEFAULT_STATE, mode=1, memory20=2), dict(DEFAULT_STATE, mode=1, query10=1)):
        changed = _reference_evidence(raw)
        bit_exact(changed['output'][:2], evidence['output'][:2], 'decoder earlier row independence')
    _expect_fault('NATIVE_BINDING', lambda: mechanisms(dict(DEFAULT_STATE), cross['natives'][:-1]))
    _expect_fault('NATIVE_BINDING', lambda: mechanisms(dict(DEFAULT_STATE), cross['natives']+cross['natives'][:1]))


def check_direct_graph():
    """Deferred runtime call evidence: fail if any old task function is called."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    provider = Path(_GENERIC.__file__).resolve()
    generic = Path(_GENERIC._GENERIC.__file__).resolve()
    permitted_provider = {'__init__', '<listcomp>', 'save', 'op', 'maximum', 'sum', 'native', 'finish',
                          'scalar', 'fraction', 'negative', 'primitive', 'admit_native',
                          '_isolate', 'sqrt_reference', 'exp_reference'}
    permitted_generic = {'require', 'finite', 'binary64', 'word', 'bit_exact', 'rn', 'power_two', 'nearest_even', '__init__'}
    calls = []
    def profile(frame, event, argument):
        if event == 'call':
            path = Path(frame.f_code.co_filename).resolve()
            if path in (provider, generic):
                calls.append((path, frame.f_code.co_name))
    previous = sys.getprofile()
    sys.setprofile(profile)
    try:
        evidence = _reference_evidence(dict(DEFAULT_STATE))
        mechanisms(dict(DEFAULT_STATE), evidence['natives'])
    finally:
        sys.setprofile(previous)
    require(bool(calls), 'No generic mechanism calls observed.')
    require(all(name in (permitted_provider if path == provider else permitted_generic)
                for path, name in calls), 'Old task function entered the IV60 mechanism graph.')


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    from unittest.mock import patch
    provider_name = 'book_iv_oracle_p15_decoder_authority'
    generic_name = 'book_iv_oracle_p13_generalization_authority'
    provider_path = Path(__file__).resolve().with_name('decoder_authority.py')
    generic_path = Path(__file__).resolve().parents[1] / 'p13' / 'generalization_authority.py'
    require(_generic_module() is _GENERIC, 'Generic provider identity was not cached.')
    require(sys.modules[generic_name] is _GENERIC._GENERIC and Path(_GENERIC._GENERIC.__file__).resolve() == generic_path,
            'Generic54 identity differs.')
    for collision in (None, ModuleType('wrong')):
        with patch.dict(sys.modules, {provider_name: collision}):
            try:
                _generic_module()
            except ImportError:
                pass
            else:
                raise AssertionError('Cached provider collision was accepted.')
    sentinel = RuntimeError('unknown loader identity')
    class BrokenLoader:
        def create_module(self, spec):
            return None

        def exec_module(self, module):
            raise sentinel
    from importlib.machinery import ModuleSpec
    with patch.dict(sys.modules):
        del sys.modules[provider_name]
        spec = ModuleSpec(provider_name, BrokenLoader(), origin=str(provider_path))
        with patch.object(importlib.util, 'spec_from_file_location', return_value=spec):
            try:
                _generic_module()
            except RuntimeError as error:
                require(error is sentinel, 'Unknown loader exception identity changed.')
            else:
                raise AssertionError('Unknown loader exception swallowed.')
        require(provider_name not in sys.modules, 'Failed module was not rolled back.')


def check_hand_anchors(fixture):
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    require(type(fixture) is dict and fixture.get('chapter') == 'IV-60' and fixture.get('status') == 'SOURCE_ONLY_UNRUN',
            'IV60 literal fixture identity differs.')
    bit_exact(dict(raw_state(fixture['defaultState'])), dict(raw_state(dict(DEFAULT_STATE))), 'fixture.defaultState')
    for anchor in fixture['dyadicAnchors']:
        state = dict(DEFAULT_STATE)
        state.update(anchor['edits'])
        result = _reference_evidence(state)
        values = result[anchor['field']]
        actual = values if 'slice' not in anchor else values[anchor['slice'][0]:anchor['slice'][1]]
        bit_exact(actual, anchor['expected'], anchor['name'])
    for anchor in fixture['faultAnchors']:
        state = dict(DEFAULT_STATE)
        state.update(anchor['edits'])
        error = _expect_fault(anchor['code'], lambda: preflight(state, anchor['prefix']))
        if 'reason' in anchor:
            require(str(error) == anchor['reason'], 'Literal house error reason differs.')


def check_public_protocol():
    """Literal nonnumeric/fault/trace packets only; no generated valid root."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    from unittest.mock import patch
    plain_reason = 'state must be a plain object.'
    fault = dict(status='unavailable', code='INVALID_INPUT', reason=plain_reason)
    bit_exact(verify(None, fault), dict(status='verified-expected-fault', chapter='IV-60', scope='complete-unavailable-record', code='INVALID_INPUT'))
    for selector in (dict(helper='variantState', value=None), dict(helper='evaluateVariant', value=None, prefix='bad!')):
        record = dict(error=dict(code='INVALID_INPUT', reason=plain_reason))
        if selector['helper'] == 'evaluateVariant':
            record['trace'] = dict(outputs={}, steps=[])
        bit_exact(verify(selector, record), dict(status='verified-expected-helper-fault', chapter='IV-60', scope='complete-captured-helper-fault', code='INVALID_INPUT'))
    bit_exact(verify(dict(helper='DEFAULT_IV60'), dict(DEFAULT_STATE)), dict(status='verified-helper', chapter='IV-60', scope='complete-ordered-public-helper', helper='DEFAULT_IV60'))
    require(verify(dict(helper='variantState', value=dict(reversed(list(DEFAULT_STATE.items())))), dict(DEFAULT_STATE))['helper'] == 'variantState', 'Raw input enumeration became a domain constraint.')
    require(_helper_selector(dict(DEFAULT_STATE, helper='variantState')) is None, 'Raw17 plus helper must remain ordinary root input.')
    require(_helper_selector(dict(helper='variantState', value={}, extra=0)) is None, 'Unknown selector fieldset was recognized.')
    empty = dict(DEFAULT_STATE, mode=1, key0=0)
    error = dict(code='FULLY_MASKED_ROW', reason=MASK_REASON)
    verify(empty, dict(status='unavailable', **error))
    verify(dict(helper='evaluateVariant', value=empty, prefix='p'), dict(error=error, trace=dict(outputs={}, steps=[])))
    # Failed raw/prefix/mask preflight must precede any capture/native evidence.
    with patch.object(sys.modules[__name__], '_bound_evidence', side_effect=AssertionError('premature native graph')):
        verify(dict(helper='evaluateVariant', value=empty, prefix='p'), dict(error=error, trace=dict(outputs={}, steps=[])))
    calls = [dict(id='x', label='L', equation='E', explanation='X', inputs={'2': -0.0, '1': 1e300}, outputs={'n': 1e300, 'z': -0.0})]
    step = dict(id='x', label='L', equation='E', explanation='X', inputs={'1': 1e300, '2': -0.0}, outputs={'n': 1e300, 'z': -0.0})
    record = dict(outputs={'x_n': 1e300, 'x_z': -0.0}, steps=[step])
    selector = dict(helper='variantTrace', calls=calls)
    check_whole_binding(selector, record)
    # JSON may spell a finite WORD as an integer which is not exactly binary64.
    integer_calls = [dict(id='i', label='L', equation='E', explanation='X', inputs={'n': 9007199254740993}, outputs={'n': 9007199254740993})]
    rounded_step = dict(id='i', label='L', equation='E', explanation='X', inputs={'n': 9007199254740992.0}, outputs={'n': 9007199254740992.0})
    rounded = dict(outputs={'i_n': 9007199254740992.0}, steps=[rounded_step])
    verify(dict(helper='variantTrace', calls=integer_calls), rounded)
    integer_record = dict(outputs={'i_n': 9007199254740993}, steps=[dict(rounded_step, inputs={'n': 9007199254740993}, outputs={'n': 9007199254740993})])
    verify(dict(helper='variantTrace', calls=integer_calls), integer_record)
    _rejects(lambda: bit_exact(9007199254740993, 9007199254740992.0))  # Strict generic unchanged.
    check_public_mutation(selector, record, lambda saved: saved['outputs'].__setitem__('x_z', 0.0))
    duplicate = dict(helper='variantTrace', calls=calls+[calls[0]])
    captured = dict(error=dict(code='INVALID_INPUT', reason='Trace IDs must be nonempty and unique.'), trace=record)
    verify(duplicate, captured)
    nonfinite = dict(calls[0], id='bad', inputs={'n': float('inf')})
    verify(dict(helper='variantTrace', calls=calls+[nonfinite]), dict(error=dict(code='NONFINITE', reason='bad.inputs.n must be an actual finite number.'), trace=record))
    _expect_fault('INVALID_REQUEST', lambda: verify(dict(helper='variantTrace', calls=[{}]), {}))
    _expect_fault('INVALID_REQUEST', lambda: verify(dict(helper='variantTrace', calls=None), {}))
    try:
        verify(dict(helper='variantTrace', calls=[dict(calls[0], inputs=None)]), {})
    except TypeError:
        pass
    else:
        raise AssertionError('Unknown trusted operand error was swallowed.')
    # Prototype setter alias omission is the unchanged collector contract.
    proto_call = dict(id='__proto', label='', equation='', explanation='', inputs={}, outputs={'_': 1})
    proto_step = dict(proto_call, outputs={'_': 1.0})
    verify(dict(helper='variantTrace', calls=[proto_call]), dict(outputs={}, steps=[proto_step]))
    cap_calls = [dict(id='c'+str(i), label='', equation='', explanation='', inputs={}, outputs={}) for i in range(513)]
    cap_record = dict(error=dict(code='UNSUPPORTED_SIZE', reason='At most 512 operations are supported.'), trace=dict(outputs={}, steps=cap_calls[:512]))
    verify(dict(helper='variantTrace', calls=cap_calls), cap_record)
    # Inputs are captured before the cap guard; duplicate IDs precede operands.
    cap_calls[-1]['inputs'] = {'n': float('inf')}
    cap_record['error'] = dict(code='NONFINITE', reason='c512.inputs.n must be an actual finite number.')
    verify(dict(helper='variantTrace', calls=cap_calls), cap_record)
    cap_calls[-1]['id'] = 'c0'
    cap_record['error'] = dict(code='INVALID_INPUT', reason='Trace IDs must be nonempty and unique.')
    verify(dict(helper='variantTrace', calls=cap_calls), cap_record)
    called = []
    _rejects(lambda: check_public_mutation(None, {}, called.append))
    require(not called, 'Mutation callback ran before complete actual baseline acceptance.')
    with patch.object(sys.modules[__name__], '_expected_public', side_effect=RuntimeError('unknown public identity')) as mocked:
        marker = mocked.side_effect
        try:
            verify(None, {})
        except RuntimeError as caught:
            require(caught is marker, 'Unknown verifier error identity changed.')
        else:
            raise AssertionError('Unknown verifier error was swallowed.')


def check_mixed_zero():
    """Independent E/owner WORD fixture: bind args, not just equal probabilities."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    state = dict(DEFAULT_STATE, query00=-0.0, query01=-0.0, memory11=-1.0)
    evidence = _reference_evidence(state)
    bit_exact(evidence['Q']['values'][:2], [-0.0, -0.0], 'mixed-zero Q')
    bit_exact(evidence['scores'][:3], [-0.0, 0.0, -0.0], 'mixed-zero scores')
    bit_exact(evidence['rows'][0]['maximum'], 0.0, 'mixed-zero Math.max')
    bit_exact([evidence['rows'][0]['shifts'][j] for j in range(3)], [-0.0, 0.0, -0.0], 'mixed-zero shifts')
    bit_exact([leaf['input'] for leaf in evidence['natives'][1:4]], [-0.0, 0.0, -0.0], 'mixed-zero native arguments')
    bit_exact([leaf['output'] for leaf in evidence['natives'][1:4]], [1.0, 1.0, 1.0], 'mixed-zero native outputs')
    bindings = _native_bindings(preflight(state, 'p'), 'p')
    leaves = [dict(id=identifier, kind=kind, input=leaf['input'], output=leaf['output'])
              for (identifier, kind), leaf in zip(bindings, evidence['natives'])]
    bound = _bound_evidence(preflight(state, 'p'), leaves, 'p')
    bit_exact(bound['natives'], leaves, 'actual own-ledger replay')
    leaves[1]['input'] = 0.0
    _expect_fault('INVALID_WITNESS', lambda: _bound_evidence(preflight(state, 'p'), leaves, 'p'))


def check_binding_call_graph(state, record):
    """Supplied actual record only; record exact generic code identities used."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    # Explicit boundary check, never reached from ordinary verify/import.
    provider, generic = _GENERIC, _GENERIC._GENERIC
    provider_functions = (provider.scalar, provider.fraction, provider.negative, provider.primitive,
                          provider.admit_native, provider._isolate, provider.sqrt_reference, provider.exp_reference,
                          provider._frame, provider._trace_number, provider._entries, provider._plain,
                          provider._trace_calls, provider._trace_exact)
    methods = (Graph.__init__, Graph.save, Graph.op, Graph.maximum, Graph.sum, Graph.finish,
               PublicTrace.__init__, PublicTrace.add, PublicTrace.snapshot)
    generic_functions = (generic.require, generic.finite, generic.binary64, generic.word, generic.bit_exact,
                         generic.rn, generic.power_two, generic.nearest_even, generic.Fault.__init__, generic.SemanticFault.__init__)
    permitted = {function.__code__ for function in provider_functions+methods+generic_functions}
    # Graph's list comprehension has a distinct code object in the same provider.
    from types import CodeType
    pending = list(permitted)
    while pending:
        for code in pending.pop().co_consts:
            if isinstance(code, CodeType) and code not in permitted:
                permitted.add(code)
                pending.append(code)
    paths = {Path(provider.__file__).resolve(), Path(generic.__file__).resolve()}
    observed = []
    def profile(frame, event, argument):
        if event == 'call' and Path(frame.f_code.co_filename).resolve() in paths:
            observed.append(frame.f_code)
    previous = sys.getprofile()
    sys.setprofile(profile)
    try:
        report = verify(state, record)
    finally:
        sys.setprofile(previous)
    require(bool(observed) and all(code in permitted for code in observed), 'Non-generic old task code entered IV60 public binding.')
    return report


def self_check():
    """Explicit only; -O refusal is a real guard; require grading stays active."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    import json
    check_primitives()
    check_guards()
    check_native_admission()
    check_graph()
    check_direct_graph()
    check_loader_identity()
    path = Path(__file__).resolve().parents[2] / 'fixtures' / 'p15' / 'iv60.json'
    with path.open(encoding='utf-8') as stream:
        fixture = json.load(stream)
    check_hand_anchors(fixture)
    check_public_protocol()
    check_mixed_zero()
    check_padding_bindings()
    check_binding_call_graph(dict(helper='variantTrace', calls=[]), dict(outputs={}, steps=[]))
    return dict(status='self-checked', chapter='IV-60', scope='independent-mechanisms-and-public-protocol')


def check_padding_bindings():
    """All24 mode/padding cases, private graph only; no public baseline."""
    if not __debug__:
        raise RuntimeError('IV60 explicit self-check requires non-optimized Python.')
    for mode in (0, 1, 2):
        for bits in ((0, 0, 0), (0, 0, 1), (0, 1, 0), (0, 1, 1),
                     (1, 0, 0), (1, 0, 1), (1, 1, 0), (1, 1, 1)):
            state = dict(DEFAULT_STATE, mode=mode, **dict(zip(KEYS, bits)))
            valid = bool(bits[0]) if mode == 1 else any(bits)
            if not valid:
                _expect_fault('FULLY_MASKED_ROW', lambda: preflight(state, 'p'))
                continue
            prepared = preflight(state, 'p')
            expected = [('p_sqrt', 'sqrt')]
            tq, tk = (3 if mode == 0 else 2), (2 if mode == 1 else 3)
            expected.extend((f'p_exp_{i}_{j}', 'exp') for i in range(tq) for j in range(tk)
                            if bits[j] and (mode != 1 or j <= i))
            require(_native_bindings(prepared, 'p') == expected, 'Actual padding occurrence membership/order differs.')
            evidence = _reference_evidence(state, 'p')
            leaves = [dict(id=identifier, kind=kind, input=leaf['input'], output=leaf['output'])
                      for (identifier, kind), leaf in zip(expected, evidence['natives'])]
            replay = _bound_evidence(prepared, leaves, 'p')
            bit_exact(replay['output'], evidence['output'], 'padding own-leaf RN replay')
            bit_exact(replay['natives'], leaves, 'padding own-leaf occurrence copies')
