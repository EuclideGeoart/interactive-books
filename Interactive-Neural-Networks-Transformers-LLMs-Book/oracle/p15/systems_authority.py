"""IV64 independent integer/Fraction-RN authority; adopted public binding.

FIRST is preserved; serialization copies independently saved evidence only.
SOURCE ONLY, all checks UNRUN. No canonical IV64 source read or imported.
"""
from pathlib import Path
from types import CodeType, FunctionType, ModuleType
import importlib.util
import struct
import sys

_MISSING = object()
_DECLARATIONS = {}


def _module_file(module, path):
    if type(module) is not ModuleType:
        raise ImportError('IV64 module cache requires an actual module.')
    filename = module.__dict__.get('__file__')
    if type(filename) not in (str, type(path)) or Path(filename).resolve() != path:
        raise ImportError('IV64 module real-file identity collision.')
    spec = module.__dict__.get('__spec__')
    origin = getattr(spec,'origin',None)
    if type(origin) is not str or Path(origin).resolve() != path:
        raise ImportError('IV64 module specification identity collision.')


def _source_identity(module, path):
    """Compare declarations with actual source, then pin object/code identities."""
    _module_file(module, path)
    source_bytes = path.read_bytes()
    source = compile(source_bytes, str(path), 'exec', dont_inherit=True)
    declarations = []
    for code in source.co_consts:
        if type(code) is not CodeType or code.co_name.startswith('<'):
            continue
        declared = module.__dict__.get(code.co_name)
        if code.co_flags & 2:  # CO_NEWLOCALS: a module-level function, not a class body.
            candidates = ((declared, code),)
        else:
            if type(declared) is not type or declared.__module__ != module.__name__:
                raise ImportError('IV64 declaring class identity collision: '+code.co_name)
            declarations.append((declared,declared.__bases__,declared.__mro__))
            candidates = tuple((vars(declared).get(child.co_name), child) for child in code.co_consts
                               if type(child) is CodeType and not child.co_name.startswith('<'))
        for function, expected in candidates:
            if (type(function) is not FunctionType or function.__globals__ is not module.__dict__
                    or function.__module__ != module.__name__ or function.__code__ != expected
                    or Path(function.__code__.co_filename).resolve() != path):
                raise ImportError('IV64 declaring function/source identity collision: '+expected.co_name)
            pending = [function.__code__]
            while pending:
                nested = pending.pop()
                if Path(nested.co_filename).resolve() != path:
                    raise ImportError('IV64 nested declaring code path collision.')
                pending.extend(child for child in nested.co_consts if type(child) is CodeType)
            declarations.append((function, function.__code__, function.__defaults__, function.__kwdefaults__, function.__closure__))
    certificate = tuple(declarations)
    previous = _DECLARATIONS.get(module)
    if previous is not None and (previous[0] != source_bytes or len(previous[1]) != len(certificate) or any(
            len(old) != len(new) or any(left is not right for left, right in zip(old, new))
            for old, new in zip(previous[1], certificate))):
        raise ImportError('IV64 pinned declaration/code identity changed.')
    _DECLARATIONS[module] = (source_bytes,certificate)


def _guard_modules(entries, expected):
    for name, path in entries:
        module = expected[name]
        if sys.modules.get(name, _MISSING) is not module:
            raise ImportError('IV64 incumbent module identity changed: '+name)
        if module is not _MISSING:
            _module_file(module, path)
            if module.__dict__.get('__name__') != name:
                raise ImportError('IV64 declaring module/cache name collision.')
            _source_identity(module, path)
    generic, decoder = (expected[name] for name, _ in entries)
    if decoder is not _MISSING and (generic is _MISSING or decoder.__dict__.get('_GENERIC') is not generic):
        raise ImportError('IV64 decoder dependency identity collision.')
    if decoder is not _MISSING:
        for alias in ('Fault', 'require', 'rn', 'word', 'bit_exact'):
            if decoder.__dict__.get(alias) is not generic.__dict__.get(alias):
                raise ImportError('IV64 readonly alias dependency identity collision.')


def _support_module():
    root = Path(__file__).resolve().parents[1]
    entries = (('book_iv_oracle_p13_generalization_authority', root/'p13'/'generalization_authority.py'),
               ('book_iv_oracle_p15_decoder_authority', root/'p15'/'decoder_authority.py'))
    expected = {name: sys.modules.get(name, _MISSING) for name, _ in entries}
    owned = []
    try:
        _guard_modules(entries, expected)  # ALL incumbents before any loader callback.
        for name, path in entries:
            if expected[name] is not _MISSING:
                continue
            spec = importlib.util.spec_from_file_location(name, path)
            _guard_modules(entries, expected)
            if (spec is None or getattr(spec,'loader',None) is None or getattr(spec,'name',None) != name
                    or type(getattr(spec,'origin',None)) is not str or Path(spec.origin).resolve() != path):
                raise ImportError('IV64 support specification identity collision.')
            module = importlib.util.module_from_spec(spec)
            _guard_modules(entries, expected)  # creation may run arbitrary loader code.
            _module_file(module, path)
            sys.modules[name] = module
            owned.append((name, module))
            expected[name] = module
            spec.loader.exec_module(module)
            _guard_modules(entries, expected)
        return expected[entries[-1][0]]
    except BaseException:
        for name, module in reversed(owned):
            if sys.modules.get(name, _MISSING) is module:
                del sys.modules[name]
            _DECLARATIONS.pop(module,None)
        raise


_BASE = _support_module()
Fault = _BASE.Fault
word = _BASE.word
rn = _BASE.rn
bit_exact = _BASE.bit_exact
FIELDS = ('B', 'L', 'T', 'D', 'M', 'Hq', 'Hkv', 'F', 'V', 'weightBits', 'kvBits')
BOUNDS = ((1, 4), (1, 4), (1, 16), (0, 8), (2, 16), (1, 4), (1, 4), (1, 32), (2, 32))
DEFAULT_STATE = dict(zip(FIELDS, (1, 2, 3, 2, 4, 2, 1, 8, 8, 16, 16)))
MAX_FINITE_INTEGER = ((1 << 53)-1) << 971


class InputFault(Fault):
    def __init__(self, code, field, stage):
        super().__init__(code, field+': '+stage)
        self.field, self.stage = field, stage


def known_fault(error):
    return ((type(error) is Fault and type(error.code) is str and error.code in ('INVALID_WITNESS', 'ZERO_DIVISOR', 'INVALID_INPUT', 'INVALID_REQUEST', 'NONFINITE', 'UNSUPPORTED_SIZE'))
            or (type(error) is InputFault and type(error.code) is str and error.code in ('NONFINITE', 'INVALID_INPUT'))
            or (type(error) is _BASE._GENERIC.SemanticFault and type(error.code) is str and error.code == 'NONFINITE'))


def _require(condition, reason, code='INVALID_WITNESS'):
    if not condition:
        raise Fault(code, reason)


def _finite(value, field):
    if type(value) not in (int, float) or not -MAX_FINITE_INTEGER <= value <= MAX_FINITE_INTEGER:
        raise InputFault('NONFINITE', field, 'finite-binary64-number')
    return value


def raw_state(value):
    if type(value) is not dict:
        raise InputFault('INVALID_INPUT', 'state', 'plain-record')
    if any(type(key) is not str for key in value) or set(value) != set(FIELDS):
        raise InputFault('INVALID_INPUT', 'state', 'exact-own-fields')
    raw = {key: value[key] for key in FIELDS}
    for key in FIELDS:
        _finite(raw[key], key)
    for key, (low, high) in zip(FIELDS[:9], BOUNDS):
        x = raw[key]
        if not (low <= x <= high and (type(x) is int or x.is_integer())):
            raise InputFault('INVALID_INPUT', key, 'integer-domain')
    for key in FIELDS[9:]:
        if raw[key] not in (8, 16, 32):
            raise InputFault('INVALID_INPUT', key, 'bits-choice')
    if raw['M'] % raw['Hq'] != 0:
        raise InputFault('INVALID_INPUT', 'M', 'divisible-by-Hq')
    if raw['Hkv'] > raw['Hq']:
        raise InputFault('INVALID_INPUT', 'Hkv', 'at-most-Hq')
    if raw['Hq'] % raw['Hkv'] != 0:
        raise InputFault('INVALID_INPUT', 'Hq', 'divisible-by-Hkv')
    return {key: int(raw[key]) for key in FIELDS}


def _prefix(value):
    letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    if not (type(value) is str and value and value[0] in letters
            and all(char in letters+'0123456789_' for char in value)):
        raise InputFault('INVALID_INPUT', 'prefix', 'ASCII-identifier')
    return value


class IntegerGraph:
    """Exact VALUE ledger; no hypothetical-sized neural arrays."""
    def __init__(self):
        self.operations, self.identifiers = [], set()

    def save(self, identifier, kind, inputs, partials, output, unit):
        _require(identifier not in self.identifiers, 'Repeated integer operation ID.')
        _require(all(type(x) is int and 0 <= x < 1 << 53 for x in inputs+partials+[output]),
                 'Integer ledger exceeded exact nonnegative binary64 scope.')
        self.identifiers.add(identifier)
        self.operations.append(dict(id=identifier, kind=kind, inputs=inputs,
                                    partials=partials, output=output, unit=unit))
        return output

    def product(self, identifier, factors, unit):
        value, partials = 1, []
        for factor in factors:
            value *= factor
            partials.append(value)
        return self.save(identifier, 'integer-product', list(factors), partials, value, unit)

    def total(self, identifier, terms, unit):
        value, partials = 0, []
        for term in terms:
            value += term
            partials.append(value)
        return self.save(identifier, 'ordered-integer-sum', list(terms), partials, value, unit)

    def quotient(self, identifier, numerator, denominator, unit):
        _require(type(denominator) is int and denominator > 0 and numerator % denominator == 0,
                 'Integer quotient must be exact.')
        return self.save(identifier, 'exact-integer-quotient', [numerator, denominator], [],
                         numerator//denominator, unit)


def _phase(graph, stem, state, q, history, d, base, weight_bytes, kv_bytes, dense=None):
    B, L, Hq, Hkv = (state[key] for key in ('B', 'L', 'Hq', 'Hkv'))
    M, F, V = (state[key] for key in ('M', 'F', 'V'))
    cells = graph.product(stem+'.scoreCells', [B, L, Hq, q, history], 'cells') if dense is None else dense
    k = graph.product(stem+'.K', [B, L, Hkv, history, d, kv_bytes], 'bytes')
    v = graph.product(stem+'.V', [B, L, Hkv, history, d, kv_bytes], 'bytes')
    cache = graph.total(stem+'.cache', [k, v], 'bytes')
    token_mac = graph.product(stem+'.tokenMAC', [B, q, base], 'MAC')
    attention_mac = graph.product(stem+'.attentionMAC', [2, d, cells], 'MAC')
    mac = graph.total(stem+'.MAC', [token_mac, attention_mac], 'MAC')
    five_m = graph.product(stem+'.fiveM', [5, M], 'elements-per-row')
    widths = graph.total(stem+'.scratchWidths', [five_m, F, V], 'elements-per-row')
    rows = graph.product(stem+'.scratchRows', [B, q, widths], 'elements')
    scores = graph.product(stem+'.scratchScores', [2, B, Hq, q, history], 'elements')
    scratch_elements = graph.total(stem+'.scratchElements', [rows, scores], 'elements')
    scratch = graph.product(stem+'.scratch', [4, scratch_elements], 'bytes')
    accounted = graph.total(stem+'.accounted', [weight_bytes, cache, scratch], 'bytes')
    return dict(q=q, history=history, scoreCells=cells, K=k, V=v, cache=cache,
                tokenMAC=token_mac, attentionMAC=attention_mac, MAC=mac,
                scratchRows=rows, scratchScores=scores, scratch=scratch, accounted=accounted)


def _planner(state):
    g = IntegerGraph()
    B, L, T, D, M, Hq, Hkv, F, V, wb, kb = (state[key] for key in FIELDS)
    d = g.quotient('headWidth', M, Hq, 'features')
    sharing = g.quotient('sharing', Hq, Hkv, 'query-heads-per-group')
    J = g.product('kvWidth', [Hkv, d], 'features')
    weights = [g.product('weights.'+name, [left, right], 'parameters') for name, left, right in
               (('Q', M, M), ('O', M, M), ('K', M, J), ('V', M, J), ('up', M, F), ('down', F, M))]
    layer = g.total('layerParameters', weights, 'parameters')
    embedding = g.product('embeddingParameters', [V, M], 'parameters')
    layers = g.product('layersParameters', [L, layer], 'parameters')
    parameters = g.total('parameters', [embedding, layers], 'parameters')
    weight_unit = g.quotient('weightUnitBytes', wb, 8, 'bytes-per-scalar')
    kv_unit = g.quotient('kvUnitBytes', kb, 8, 'bytes-per-scalar')
    weight = g.product('weightBytes', [parameters, weight_unit], 'bytes')
    readout = g.product('readoutMAC', [M, V], 'MAC')
    base = g.total('baseMAC', [layers, readout], 'MAC')
    dense = g.product('prefillDenseCells', [B, L, Hq, T, T], 'cells')
    next_t = g.total('Tplus1', [T, 1], 'positions')
    triangle_product = g.product('triangleProduct', [T, next_t], 'pairs-times-two')
    triangle = g.quotient('triangle', triangle_product, 2, 'pairs')
    allowed = g.product('prefillAllowedCells', [B, L, Hq, triangle], 'cells')
    prefill = _phase(g, 'prefill', state, T, T, d, base, weight, kv_unit, dense)
    growth_k = g.product('growthK', [B, L, Hkv, d, kv_unit], 'bytes')
    growth_v = g.product('growthV', [B, L, Hkv, d, kv_unit], 'bytes')
    growth = g.total('growth', [growth_k, growth_v], 'bytes')
    appended = []
    for j in range(1, D+1):
        stem = 'append'+str(j)
        history = g.total(stem+'.history', [T, j], 'positions')
        appended.append(_phase(g, stem, state, 1, history, d, base, weight, kv_unit))
    append_scores = g.total('appendScoreTotal', [row['scoreCells'] for row in appended], 'cells')
    append_mac = g.total('appendMACTotal', [row['MAC'] for row in appended], 'MAC')
    # Closed form is an independent equality, never a replacement for the row fold.
    dt = g.product('DT', [D, T], 'positions')
    next_d = g.total('Dplus1', [D, 1], 'positions')
    dd = g.product('DtriangleProduct', [D, next_d], 'positions-times-two')
    dtriangle = g.quotient('Dtriangle', dd, 2, 'positions')
    history_sum = g.total('appendHistoryClosed', [dt, dtriangle], 'positions')
    score_closed = g.product('appendScoreClosed', [B, L, Hq, history_sum], 'cells')
    append_base = g.product('appendBaseClosed', [B, D, base], 'MAC')
    append_attention = g.product('appendAttentionClosed', [2, d, score_closed], 'MAC')
    mac_closed = g.total('appendMACClosed', [append_base, append_attention], 'MAC')
    _require(append_scores == score_closed and append_mac == mac_closed, 'Append row/closed-form disagreement.')
    total = g.total('totalMAC', [prefill['MAC'], append_mac], 'MAC')
    flops = g.product('matrixFLOPs', [2, total], 'matrix-FLOPs')
    final_history = g.total('finalHistory', [T, D], 'positions')
    final_k = g.product('finalK', [B, L, Hkv, final_history, d, kv_unit], 'bytes')
    final_v = g.product('finalV', [B, L, Hkv, final_history, d, kv_unit], 'bytes')
    final_cache = g.total('finalCache', [final_k, final_v], 'bytes')
    return dict(state=dict(state), d=d, J=J, sharing=sharing, groups=[h//sharing for h in range(Hq)],
                layerWeights=weights, layerParameters=layer, parameters=parameters, weightBytes=weight,
                assumedMetadataBytes=0, baseMAC=base, prefillDenseCells=dense, prefillAllowedCells=allowed,
                prefill=prefill, append=appended, appendScoreTotal=append_scores, appendMAC=append_mac,
                appendScoreClosed=score_closed, appendMACClosed=mac_closed, totalMAC=total, matrixFLOPs=flops,
                cacheGrowth=growth, finalHistory=final_history, finalCache=final_cache,
                appendAbsence=None if appended else 'D=0: no appended forward pass or last-append snapshot.',
                operations=g.operations)


def _affine(graph, stem, inputs, weights):
    coordinates, values = [], []
    for output in range(2):
        total, products, partials = 0.0, [], []
        for feature in range(2):
            product = graph.op(stem+f'.o{output}.mul{feature}', '*', inputs[feature], weights[feature][output])
            products.append(product)
            total = graph.op(stem+f'.o{output}.add{feature}', '+', total, product)
            partials.append(total)
        coordinates.append(dict(coordinate=output, initial=0.0, products=products, partials=partials, value=total))
        values.append(total)
    return dict(inputs=list(inputs), weights=[list(row) for row in weights], coordinates=coordinates, values=values)


def toy_preview(rows):
    _finite(rows, 'rows')
    if rows not in (1, 3):
        raise InputFault('INVALID_INPUT', 'rows', 'one-or-three')
    rows = int(rows)
    x = ((1.0, 0.0), (0.0, 1.0), (1.0, 1.0))[:rows]
    w1, w2 = ((1.0, -1.0), (1.0, 1.0)), ((1.0, 2.0), (-1.0, 1.0))
    graph = _BASE.Graph([])  # Internal no-native cursor; never exported as a witness.
    evidence, outputs, checksum_partials = [], [], []
    checksum = 0.0
    for row, inputs in enumerate(x):
        stem = f'row{row}'
        hidden_linear = _affine(graph, stem+'.hidden', inputs, w1)
        hidden = [graph.relu(stem+f'.relu{index}', value) for index, value in enumerate(hidden_linear['values'])]
        output = _affine(graph, stem+'.output', hidden, w2)
        outputs.append(list(output['values']))
        for index, value in enumerate(output['values']):
            checksum = graph.op(stem+f'.checksum{index}', '+', checksum, value)
            checksum_partials.append(checksum)
        evidence.append(dict(row=row, hiddenLinear=hidden_linear, hidden=hidden, output=output))
    graph.finish()
    return dict(rows=rows, X=[list(row) for row in x], W1=[list(row) for row in w1], W2=[list(row) for row in w2],
                rowEvidence=evidence, Y=outputs, checksum=dict(initial=0.0, partials=checksum_partials, value=checksum),
                affineProducts=8*rows, affineAdds=8*rows, reluDecisions=2*rows, checksumAdds=2*rows,
                operations=graph.operations)


def mechanisms(value, prefix='systems'):
    state = raw_state(value)
    _prefix(prefix)  # Strictly after every raw finite/domain/sharing guard.
    return dict(planner=_planner(state), oneRow=toy_preview(1), threeRows=toy_preview(3))


def _capture_counts(state):
    """Extend FIRST with ALL public ordered factors/partials before projection."""
    graph, frames = IntegerGraph(), []
    B, L, T, D, M, Hq, Hkv, F, V, wb, kb = (state[key] for key in FIELDS)
    def multiply(a, b):
        return graph.product(str(len(graph.operations)), [a, b], 'public-count')
    def add(a, b):
        return graph.total(str(len(graph.operations)), [a, b], 'public-count')
    def divide(a, b):
        return graph.quotient(str(len(graph.operations)), a, b, 'public-count')
    def capture(kind, index, inputs, outputs):
        frames.append((kind, index, inputs, outputs))
    d, group = divide(M, Hq), divide(Hq, Hkv)
    J, wu, ku = multiply(Hkv, d), divide(wb, 8), divide(kb, 8)
    capture('dimensions', None, dict(M=M,Hq=Hq,Hkv=Hkv,weightBits=wb,kvBits=kb,bitsPerByte=8),
            dict(d=d,J=J,groupWidth=group,weightBytesPerScalar=wu,kvBytesPerScalar=ku))
    groups = [h//group for h in range(Hq)]
    for h, value in enumerate(groups):
        capture('map', h, dict(h=h,groupWidth=group), dict(group=value))
    parameters, A = [], 0
    for n, (left, right) in enumerate(((M,M),(M,J),(M,J),(M,M),(M,F),(F,M))):
        previous, product = A, multiply(left, right)
        A = add(previous, product)
        parameters.extend((left,right,product,A))
        capture('parameter', n, dict(n=n,inputWidth=left,outputWidth=right,previous=previous), dict(product=product,partial=A))
    embedding, layer = multiply(V,M), multiply(L,A)
    total = add(embedding,layer)
    weight, metadata = multiply(total,wu), 0
    represented = add(weight,metadata)
    capture('weights', None, dict(V=V,M=M,L=L,A=A,weightBytesPerScalar=wu),
            dict(embeddingParameters=embedding,layerParameters=layer,parameters=total,weightBytes=weight,metadataBytes=metadata,representedBytes=represented))
    layer_mac, readout = multiply(L,A), multiply(M,V)
    base = add(layer_mac,readout)
    capture('base', None, dict(L=L,A=A,M=M,V=V), dict(layerMatrixMAC=layer_mac,readoutMAC=readout,baseMACPerToken=base))
    caches, scratches = [], []
    def cache(history, tag):
        kbl = multiply(B,L); kg = multiply(kbl,Hkv); kr = multiply(kg,history)
        ke = multiply(kr,d); kbytes = multiply(ke,ku)
        vbl = multiply(B,L); vg = multiply(vbl,Hkv); vr = multiply(vg,history)
        ve = multiply(vr,d); vbytes = multiply(ve,ku)
        elements, payload = add(ke,ve), add(kbytes,vbytes)
        saved = dict(history=history,kBL=kbl,kGroups=kg,kRows=kr,KElements=ke,KBytes=kbytes,
                     vBL=vbl,vGroups=vg,vRows=vr,VElements=ve,VBytes=vbytes,totalElements=elements,totalBytes=payload)
        capture('cache', tag, dict(B=B,L=L,Hkv=Hkv,history=history,d=d,kvBytesPerScalar=ku), saved)
        caches.extend((history,ke,ve,elements,kbytes,vbytes,payload))
        return saved
    def scratch(q, history, payload, tag):
        bq, five = multiply(B,q), multiply(5,M)
        plus_f = add(five,F); width = add(plus_f,V); features = multiply(bq,width)
        bh = multiply(B,Hq); heads = multiply(bh,q)
        score, probability = multiply(heads,history), multiply(heads,history)
        pair = add(score,probability); elements = add(features,pair)
        size, wc = multiply(4,elements), add(represented,payload)
        accounted = add(wc,size)
        saved = dict(q=q,history=history,Bq=bq,fiveM=five,plusF=plus_f,width=width,featureElements=features,
                     BHq=bh,headQueries=heads,scoreElements=score,probabilityElements=probability,scorePair=pair,
                     totalElements=elements,scratchBytes=size,weightAndCache=wc,accountedBytes=accounted)
        capture('scratch', tag, dict(B=B,q=q,history=history,M=M,F=F,V=V,Hq=Hq,featureBuffers=5,
                                   activationBytes=4,representedBytes=represented,cacheBytes=payload), saved)
        scratches.extend(saved.values())
        return saved
    growth = cache(1,'growth')
    bl = multiply(B,L); blh = multiply(bl,Hq); queries = multiply(blh,T); dense = multiply(queries,T)
    capture('dense', None, dict(B=B,L=L,Hq=Hq,T=T), dict(BL=bl,BLHq=blh,prefillHeadQueries=queries,prefillDenseCells=dense))
    causal, causal_rows = 0, []
    for i in range(T):
        keys, previous = add(i,1), causal
        causal = add(previous,keys)
        causal_rows.extend((keys,previous,causal))
        capture('causal', i, dict(i=i,previous=previous), dict(keys=keys,partial=causal))
    next_t = add(T,1); triangle_product = multiply(T,next_t); triangle = divide(triangle_product,2)
    allowed, closed_allowed = multiply(blh,causal), multiply(blh,triangle)
    capture('allowed', None, dict(T=T,BLHq=blh,causalSum=causal,divisor=2),
            dict(nextT=next_t,triangleProduct=triangle_product,triangle=triangle,prefillAllowedCells=allowed,closedAllowedCells=closed_allowed))
    pc = cache(T,'prefill'); ps = scratch(T,T,pc['totalBytes'],'prefill')
    rows = multiply(B,T); pm = multiply(rows,base); sm, mm = multiply(d,dense), multiply(d,dense)
    combined = add(pm,sm); prefill = add(combined,mm)
    capture('prefill', None, dict(B=B,T=T,baseMACPerToken=base,d=d,prefillDenseCells=dense),
            dict(prefillRows=rows,prefillBaseMAC=pm,prefillScoreMAC=sm,prefillMessageMAC=mm,prefillBaseAndScores=combined,prefillMAC=prefill))
    cells, mac, append_rows, fc, fs = 0, 0, [], pc, ps
    for j in range(1,D+1):
        history = add(T,j); step_cells = multiply(blh,history); bm = multiply(B,base)
        sm, mm = multiply(d,step_cells), multiply(d,step_cells)
        combined = add(bm,sm); step_mac = add(combined,mm)
        previous_cells, previous_mac = cells, mac
        cells, mac = add(cells,step_cells), add(mac,step_mac)
        capture('append', j, dict(T=T,j=j,BLHq=blh,B=B,baseMACPerToken=base,d=d,previousCells=previous_cells,previousMAC=previous_mac),
                dict(history=history,scoreCells=step_cells,baseMAC=bm,scoreMAC=sm,messageMAC=mm,baseAndScores=combined,
                     matrixMAC=step_mac,appendScoreCells=cells,appendMAC=mac))
        fc = cache(history,'append_'+str(j)); fs = scratch(1,history,fc['totalBytes'],'append_'+str(j))
        append_rows.extend((j,history,step_cells,step_mac,fc['KBytes'],fc['VBytes'],fc['totalBytes'],fs['scratchBytes'],fs['accountedBytes'],cells,mac))
    dt = multiply(D,T); next_d = add(D,1); dtp = multiply(D,next_d); dtq = divide(dtp,2)
    hs = add(dt,dtq); cc = multiply(blh,hs); batches = multiply(B,D)
    bm = multiply(batches,base); sm, mm = multiply(d,cc), multiply(d,cc)
    combined = add(bm,sm); cm = add(combined,mm)
    capture('appendClosed', None, dict(D=D,T=T,BLHq=blh,B=B,baseMACPerToken=base,d=d,divisor=2,appendScoreCells=cells,appendMAC=mac),
            dict(DT=dt,nextD=next_d,appendTriangleProduct=dtp,appendTriangle=dtq,historySum=hs,closedAppendCells=cc,
                 batchAppends=batches,appendBaseMAC=bm,appendScoreMAC=sm,appendMessageMAC=mm,appendBaseAndScores=combined,closedAppendMAC=cm))
    total_mac = add(prefill,mac); flops = multiply(2,total_mac); final_history = add(T,D); selected = add(D,1)
    analytical = dict(d=d,J=J,groupWidth=group,parameters=total,weightBytes=weight,metadataBytes=metadata,
        prefillKBytes=pc['KBytes'],prefillVBytes=pc['VBytes'],prefillCacheBytes=pc['totalBytes'],
        finalKBytes=fc['KBytes'],finalVBytes=fc['VBytes'],finalCacheBytes=fc['totalBytes'],cacheGrowthBytes=growth['totalBytes'],
        prefillDenseCells=dense,prefillAllowedCells=allowed,appendScoreCells=cells,baseMACPerToken=base,prefillMAC=prefill,
        appendMAC=mac,totalMAC=total_mac,matrixFLOPs=flops,prefillScratchBytes=ps['scratchBytes'],prefillAccountedBytes=ps['accountedBytes'],
        finalScratchBytes=fs['scratchBytes'],finalAccountedBytes=fs['accountedBytes'],finalHistory=final_history,selectedOutputsWithoutEOS=selected)
    capture('totals', None, dict(prefillMAC=prefill,appendMAC=mac,T=T,D=D,two=2), analytical)
    _require(allowed == closed_allowed and cells == cc and mac == cm, 'Independent ordered counts disagree with their closed forms.')
    return dict(frames=frames,analytical=analytical,groups=groups,parameters=parameters,
                weights=[embedding,layer,total,wu,weight,metadata,represented],caches=caches,causal=causal_rows,
                prefill=[dense,allowed,prefill,ps['scratchBytes'],ps['accountedBytes']],append=append_rows,
                appendTotals=[cells,cc,hs,bm,sm,mm,mac],scratch=scratches,operations=graph.operations)


def _inspection(evidence):
    """Only flatten saved FIRST words; no floating arithmetic during projection."""
    a1, a2, linear, hidden, folds = [], [], [], [], []
    previous_checksum = 0.0
    for row in evidence['rowEvidence']:
        for side, target in (('hiddenLinear', a1), ('output', a2)):
            for proof in row[side]['coordinates']:
                previous = proof['initial']
                for k, (product, partial) in enumerate(zip(proof['products'],proof['partials'])):
                    target.extend((row[side]['inputs'][k],row[side]['weights'][k][proof['coordinate']],product,previous,partial))
                    previous = partial
        linear.extend(row['hiddenLinear']['values']); hidden.extend(row['hidden'])
    for value, partial in zip((v for row in evidence['Y'] for v in row),evidence['checksum']['partials']):
        folds.extend((previous_checksum,value,partial)); previous_checksum = partial
    return dict(algorithm='iv64-mlp-ordered-fold-v1',rows=evidence['rows'],X=[v for row in evidence['X'] for v in row],
                W1=[v for row in evidence['W1'] for v in row],W2=[v for row in evidence['W2'] for v in row],
                affine1=a1,hiddenLinear=linear,hidden=hidden,affine2=a2,Y=[v for row in evidence['Y'] for v in row],
                checksumFolds=folds,checksum=evidence['checksum']['value'],productsPerRow=8,additionsPerRow=8,reluPerRow=2)


def _expect_error(kind, action, marker=None):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    try:
        action()
    except BaseException as error:
        assert type(error) is kind
        if marker is not None:
            assert error is marker
        return error
    raise AssertionError('Expected failure was not raised.')


def _expect_fault(code, action):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    try:
        action()
    except BaseException as error:
        if not known_fault(error):
            raise
        assert error.code == code
        return error
    raise AssertionError('Expected owned authority fault was not raised.')


def _subset(actual, expected):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    if type(expected) is dict:
        assert type(actual) is dict
        for key, value in expected.items():
            assert key in actual
            _subset(actual[key], value)
    elif type(expected) is list:
        assert type(actual) is list and len(actual) == len(expected)
        for left, right in zip(actual, expected):
            _subset(left, right)
    else:
        bit_exact(actual, expected)


def _changed_word(value):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    bits = int(word(value), 16) ^ 1
    changed = struct.unpack('>d', bits.to_bytes(8, 'big'))[0]
    assert word(changed) != word(value)
    return changed  # Mantissa-bit toggle leaves every finite exponent finite.


def check_primitives():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    bit_exact(_BASE.primitive('*', 0.0, -1.0), -0.0)
    bit_exact(_BASE.primitive('+', 0.0, -0.0), 0.0)
    bit_exact(_BASE.primitive('+', -0.0, -0.0), -0.0)
    bit_exact(_BASE.primitive('+', 1.0, -1.0), 0.0)
    bit_exact(rn(_BASE.Q(1, 1 << 1075)), 0.0)
    assert word(rn(_BASE.Q(1, 1 << 1074))) == '0000000000000001'
    bit_exact(-0.0, 0)  # VALUE zero ignores sign.
    _expect_fault('INVALID_WITNESS', lambda: bit_exact(-0.0, 0.0))
    for value in (0.0, -0.0, 1.0, -1.0, sys.float_info.max, -sys.float_info.max, 2.0**100):
        changed = _changed_word(value)
        assert -sys.float_info.max <= changed <= sys.float_info.max
    class Impostor(Fault):
        pass
    assert not known_fault(Impostor('INVALID_WITNESS', 'subclass must escape'))
    assert not known_fault(Fault('UNKNOWN_CODE', 'unknown code must escape'))
    marker = MemoryError('IV64 primitive unknown identity')
    saved = _BASE.primitive
    def unknown(*args):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        raise marker
    try:
        _BASE.primitive = unknown
        _expect_error(MemoryError, lambda: toy_preview(1), marker)
    finally:
        _BASE.primitive = saved


def check_raw_guards():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    assert raw_state(dict(DEFAULT_STATE, D=-0.0))['D'] == 0
    assert mechanisms(dict(DEFAULT_STATE, Hq=4, Hkv=2))['planner']['groups'] == [0, 0, 1, 1]
    _expect_fault('INVALID_INPUT', lambda: raw_state([]))
    _expect_fault('INVALID_INPUT', lambda: raw_state(dict(DEFAULT_STATE, extra=1)))
    _expect_fault('INVALID_INPUT', lambda: raw_state({key: value for key, value in DEFAULT_STATE.items() if key != 'D'}))
    for key in FIELDS:
        for invalid in (True, '1', None, float('nan'), float('inf'), 1 << 2000):
            error = _expect_fault('NONFINITE', lambda: mechanisms(dict(DEFAULT_STATE, **{key: invalid}), '!'))
            assert error.field == key
    error = _expect_fault('NONFINITE', lambda: mechanisms(dict(DEFAULT_STATE, B=0, kvBits=float('inf')), '!'))
    assert error.field == 'kvBits'
    error = _expect_fault('NONFINITE', lambda: mechanisms(dict(DEFAULT_STATE, B=0, V=MAX_FINITE_INTEGER+1), '!'))
    assert error.field == 'V'
    error = _expect_fault('INVALID_INPUT', lambda: mechanisms(dict(DEFAULT_STATE, B=0, V=MAX_FINITE_INTEGER), '!'))
    assert error.field == 'B'
    for changes, field, stage in (
        ({'B': 0, 'L': 0}, 'B', 'integer-domain'),
        ({'T': 0}, 'T', 'integer-domain'), ({'D': 0.5}, 'D', 'integer-domain'),
        ({'D': 0, 'kvBits': 3}, 'kvBits', 'bits-choice'),
        ({'M': 5, 'Hq': 2, 'Hkv': 3}, 'M', 'divisible-by-Hq'),
        ({'Hkv': 3}, 'Hkv', 'at-most-Hq'),
        ({'M': 6, 'Hq': 3, 'Hkv': 2}, 'Hq', 'divisible-by-Hkv')):
        error = _expect_fault('INVALID_INPUT', lambda: mechanisms(dict(DEFAULT_STATE, **changes), '!'))
        assert (error.field, error.stage) == (field, stage)
    for prefix in ('', '_x', 'a-b', 'é', None):
        error = _expect_fault('INVALID_INPUT', lambda: mechanisms(DEFAULT_STATE, prefix))
        assert error.field == 'prefix'
    for invalid in (True, '1', float('inf')):
        _expect_fault('NONFINITE', lambda: toy_preview(invalid))
    for invalid in (0, 2, 1.5, 4):
        _expect_fault('INVALID_INPUT', lambda: toy_preview(invalid))


def check_hand_anchors(fixture):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    assert fixture['chapter'] == 'IV-64' and fixture['execution'] == 'UNRUN'
    assert len(fixture['plannerCases']) == 7 and len(fixture['toyCases']) == 2
    for case in fixture['plannerCases']:
        result = mechanisms(dict(DEFAULT_STATE, **case['changes']))
        planner = result['planner']
        _subset(planner, case['expected'])
        if 'lastAppend' in case:
            _subset(planner['append'][-1], case['lastAppend'])
        assert planner['appendScoreTotal'] == planner['appendScoreClosed']
        assert planner['appendMAC'] == planner['appendMACClosed']
        for operation in planner['operations']:
            assert all(0 <= value < 1 << 22 for value in operation['inputs']+operation['partials']+[operation['output']])
        for actual, rows in ((result['oneRow'], 1), (result['threeRows'], 3)):
            bit_exact(actual['Y'], fixture['toyCases'][0 if rows == 1 else 1]['Y'])
    for case in fixture['toyCases']:
        actual = toy_preview(case['rows'])
        bit_exact(actual['Y'], case['Y'])
        bit_exact(actual['checksum']['partials'], case['checksumPartials'])
        bit_exact(actual['checksum']['value'], case['checksum'])
        assert len(actual['operations']) == 20*case['rows']
        assert actual['affineProducts'] == actual['affineAdds'] == 8*case['rows']
        assert actual['reluDecisions'] == actual['checksumAdds'] == 2*case['rows']
        for row, evidence in enumerate(actual['rowEvidence']):
            bit_exact(evidence['hiddenLinear']['values'], case['hiddenLinear'][row])
            bit_exact(evidence['hidden'], case['hidden'][row])
            for side, target in (('hiddenLinear', 'hidden'), ('output', 'output')):
                for coordinate, proof in enumerate(evidence[side]['coordinates']):
                    bit_exact(proof['initial'], 0.0)
                    bit_exact(proof['products'], case[target+'Products'][row][coordinate])
                    bit_exact(proof['partials'], case[target+'Partials'][row][coordinate])
                    bit_exact(proof['value'], proof['partials'][-1])
        total = 0.0
        for _ in range(128):
            total = _BASE.primitive('+', total, actual['checksum']['value'])
        bit_exact(total, 384.0 if case['rows'] == 1 else 1536.0)
    # Repetitions above prove only the scalar checksum fold, never timed workload execution.


def check_whole_binding(state, record):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    report = verify(state, record)  # Supplied ACTUAL baseline before roles/copy/traversal.
    expected, _, _ = expected_public(state, record)
    for path, value in _leaves(expected):
        changed = (_changed_word(value) if type(value) is float else value+1 if type(value) is int
                   else not value if type(value) is bool else value+' changed' if type(value) is str else 'changed')
        check_public_mutation(state, record, lambda candidate: _replace(candidate, path, changed))
        if type(value) is float and value == 0:
            opposite = 0.0 if word(value).startswith('8') else -0.0
            check_public_mutation(state, record, lambda candidate: _replace(candidate, path, opposite))
        if type(value) is int and value == 0:
            import copy
            candidate = copy.deepcopy(record)
            _replace(candidate,path,-0.0)
            verify(state,candidate)  # VALUE0 permits either binary64 zero sign.
    check_public_mutation(state,record,lambda candidate: candidate.update(__iv64_extra=True))
    check_public_mutation(state,record,lambda candidate: candidate.pop(next(iter(candidate))))
    def reverse_fields(candidate):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        items = list(candidate.items())[::-1]
        candidate.clear()
        candidate.update(items)
    if len(expected) > 1:
        check_public_mutation(state,record,reverse_fields)
    return report


def check_public_mutation(state, record, mutate):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    verify(state, record)  # BEFORE clone, traversal, role discovery, or callback.
    import copy
    candidate = copy.deepcopy(record)
    mutate(candidate)
    try:
        verify(state, candidate)
    except BaseException as error:
        if not known_fault(error) or error.code != 'INVALID_WITNESS':
            raise
        return
    raise AssertionError('Supplied public mutation was admitted.')


def check_baseline_first():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    class Untouchable:
        def __deepcopy__(self, memo):
            if not __debug__:
                raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
            raise AssertionError('Baseline must precede clone.')
    def callback(record):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        raise AssertionError('Baseline must precede callback.')
    state, record = Untouchable(), Untouchable()
    _expect_fault('INVALID_WITNESS', lambda: check_whole_binding(state, record))
    _expect_fault('INVALID_WITNESS', lambda: check_public_mutation(state, record, callback))


def check_loader_contract(load, entries):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    from types import SimpleNamespace
    names = [name for name, _ in entries]
    paths = dict(entries)
    original = {name: sys.modules.get(name, _MISSING) for name in names}
    certificates = load.__globals__['_DECLARATIONS']
    original_certificates = dict(certificates)
    saved_spec, saved_create = importlib.util.spec_from_file_location, importlib.util.module_from_spec
    plan, events = {}, []
    marker = MemoryError('IV64 loader unknown identity')
    replacement = ModuleType('iv64_loader_replacement')
    def restore():
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        for name, module in original.items():
            if module is _MISSING:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = module
    def clear():
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        for name in names:
            sys.modules.pop(name, None)
        events.clear()
    def event(stage, name):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        events.append((stage, name))
        if stage != plan.get('stage') or name != plan.get('name'):
            return
        if 'target' in plan:
            if plan['replacement'] is _MISSING:
                sys.modules.pop(plan['target'], None)
            else:
                sys.modules[plan['target']] = plan['replacement']
        if plan.get('raise'):
            raise marker
    class Loader:
        def exec_module(self, module):
            if not __debug__:
                raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
            saved_spec(module.__name__, paths[module.__name__]).loader.exec_module(module)
            event('exec', module.__name__)
    def specification(name, path):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        event('spec', name)
        if plan.get('badSpec') == 'none':
            return None
        return SimpleNamespace(name='wrong' if plan.get('badSpec') == 'name' else name,
            loader=None if plan.get('badSpec') == 'loader' else Loader(),
            origin='/iv64/wrong.py' if plan.get('badSpec') == 'origin' else str(path))
    def creation(spec):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        event('create', spec.name)
        if plan.get('badCreate') == 'none':
            return None
        if plan.get('badCreate') == 'file':
            return ModuleType(spec.name)
        return saved_create(saved_spec(spec.name, paths[spec.name]))
    try:
        importlib.util.spec_from_file_location = specification
        importlib.util.module_from_spec = creation
        for name in names:
            restore()
            events.clear()
            sys.modules[name] = None
            _expect_error(ImportError, load)
            assert sys.modules[name] is None and not events
            wrong = ModuleType(name)
            wrong.__file__ = '/iv64/wrong.py'
            sys.modules[name] = wrong
            _expect_error(ImportError, load)
            assert sys.modules[name] is wrong and not events
        restore()
        wrong_decoder = ModuleType(names[1])
        wrong_decoder.__file__ = str(paths[names[1]])
        wrong_decoder._GENERIC = replacement
        sys.modules[names[1]] = wrong_decoder
        _expect_error(ImportError, load)
        for stage in ('spec', 'create'):
            for index, loading in enumerate(names):
                for target in names:
                    for changed in (None, replacement, _MISSING):
                        if target in names[index:] and changed is _MISSING:
                            continue
                        clear()
                        for dependency in names[:index]:
                            sys.modules[dependency] = original[dependency]
                        plan.clear()
                        plan.update(stage=stage,name=loading,target=target,replacement=changed)
                        _expect_error(ImportError,load)
                        assert sys.modules.get(target,_MISSING) is changed
                        assert not any(item[0] == 'exec' for item in events)
        for marker in (MemoryError('IV64 loader resource identity'), KeyboardInterrupt('IV64 loader interrupt identity'),
                       SystemExit('IV64 loader exit identity')):
            for stage in ('spec', 'create', 'exec'):
                clear()
                plan.clear()
                plan.update(stage=stage, name=names[-1], **{'raise': True})
                _expect_error(type(marker), load, marker)
                assert all(name not in sys.modules for name in names)
        for target in (names[0], names[-1]):
            for changed in (None, replacement, _MISSING):
                clear()
                plan.clear()
                plan.update(stage='exec', name=names[-1], target=target, replacement=changed, **{'raise': True})
                _expect_error(type(marker), load, marker)
                assert sys.modules.get(target, _MISSING) is changed
                assert all(name == target or name not in sys.modules for name in names)
        for malformed in ('none', 'origin', 'name', 'loader'):
            clear()
            plan.clear()
            plan['badSpec'] = malformed
            _expect_error(ImportError, load)
            assert all(name not in sys.modules for name in names)
        for malformed in ('none','file'):
            clear()
            plan.clear()
            plan['badCreate'] = malformed
            _expect_error(ImportError,load)
            assert all(name not in sys.modules for name in names)
        clear()
        plan.clear()
        result = load()
        assert result is sys.modules[names[-1]]
        events.clear()
        assert load() is result and not events
    finally:
        importlib.util.spec_from_file_location, importlib.util.module_from_spec = saved_spec, saved_create
        restore()
        certificates.clear()
        certificates.update(original_certificates)
    assert load() is original[names[-1]]


def check_loader_identity():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    root = Path(__file__).resolve().parents[1]
    check_loader_contract(_support_module, (
        ('book_iv_oracle_p13_generalization_authority', root/'p13'/'generalization_authority.py'),
        ('book_iv_oracle_p15_decoder_authority', root/'p15'/'decoder_authority.py')))


def self_check(fixture):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    check_primitives()
    check_raw_guards()
    check_hand_anchors(fixture)
    check_baseline_first()
    check_public_contracts(fixture)
    check_loader_identity()
    check_declaring_identity()


# Literal metadata was transcribed only AFTER the owner adopted the actual A source.
_FRAME_METADATA = {
    'dimensions': ('Derive head widths and hypothetical scalar bytes',
        'd=M/Hq; J=Hkv*d; groupWidth=Hq/Hkv; weightBytesPerScalar=weightBits/8; kvBytesPerScalar=kvBits/8',
        'All eleven raw fields have already passed structural, finite, integer and sharing checks. Bit choices change logical payload only; the real toy always uses binary64.'),
    'map': ('Query head {}: shared K and V group', 'group=floor(h/groupWidth)',
        'Contiguous sharing uses this same group for keys and values. It does not merge query heads or expand the stored KV groups.'),
    'parameter': ('Per-layer {} weights', 'product=inputWidth*outputWidth; partial=previous+product',
        'Count every scalar in this bias-free row-feature matrix, then add it in Q,K,V,O,FF1,FF2 order. Distinct layers will each store this complete set.'),
    'weights': ('Store tied embeddings once and distinct layers separately',
        'embeddingParameters=V*M; layerParameters=L*A; parameters=embeddingParameters+layerParameters; weightBytes=parameters*weightBytesPerScalar; metadataBytes=0; representedBytes=weightBytes+metadataBytes',
        'The input embedding and all-row output readout share one table. Zero metadata is an explicit fictional raw-format assumption, not a claim about actual quantized checkpoints.'),
    'base': ('Matrix terms for one processed token', 'layerMatrixMAC=L*A; readoutMAC=M*V; baseMACPerToken=layerMatrixMAC+readoutMAC',
        'Every processed row gets all layer projections, the ordinary two-matrix FFN and the tied-table readout. Attention contractions are added separately.'),
    'cache': ('Logical K plus V payload: {}',
        'kBL=B*L; kGroups=kBL*Hkv; kRows=kGroups*history; KElements=kRows*d; KBytes=KElements*kvBytesPerScalar; vBL=B*L; vGroups=vBL*Hkv; vRows=vGroups*history; VElements=vRows*d; VBytes=VElements*kvBytesPerScalar; totalElements=KElements+VElements; totalBytes=KBytes+VBytes',
        'Count original K and V groups separately, then sum once. This is logical represented storage across layers, without query tensors, expanded KV copies, allocator overhead or measured traffic. The growth row counts one added history position.'),
    'dense': ('Dense computed prefill score cells', 'BL=B*L; BLHq=BL*Hq; prefillHeadQueries=BLHq*T; prefillDenseCells=prefillHeadQueries*T',
        'The declared dense algorithm computes forbidden future scores and dense probability-times-value products too. Hq counts score paths; Hkv is not the score multiplier.'),
    'causal': ('Prompt query {}: count allowed keys', 'keys=i+1; partial=previous+keys',
        'Causal eligibility includes this position itself. This ordered triangle describes allowed cells, not reduced dense matrix work.'),
    'allowed': ('Separate causal eligibility from dense computed cells',
        'nextT=T+1; triangleProduct=T*nextT; triangle=triangleProduct/2; prefillAllowedCells=BLHq*causalSum; closedAllowedCells=BLHq*triangle',
        'The actual increasing-query sum and its closed form are both retained. Dense computed cells remain the arithmetic multiplier.'),
    'scratch': ('Declared one-layer scratch: {}',
        'Bq=B*q; fiveM=5*M; plusF=fiveM+F; width=plusF+V; featureElements=Bq*width; BHq=B*Hq; headQueries=BHq*q; scoreElements=headQueries*history; probabilityElements=headQueries*history; scorePair=scoreElements+probabilityElements; totalElements=featureElements+scorePair; scratchBytes=4*totalElements; weightAndCache=representedBytes+cacheBytes; accountedBytes=weightAndCache+scratchBytes',
        'Five M-wide buffers are X/residual, Q, joined messages, attention projection and FFN output; also retain F-wide hidden, V-wide logits and separate one-layer scores/probabilities. Four bytes per scalar is hypothetical activation accounting. This ledger is not physical peak allocation, bandwidth or runtime heap usage.'),
    'prefill': ('Matrix MACs for the actual planned prefill',
        'prefillRows=B*T; prefillBaseMAC=prefillRows*baseMACPerToken; prefillScoreMAC=d*prefillDenseCells; prefillMessageMAC=d*prefillDenseCells; prefillBaseAndScores=prefillBaseMAC+prefillScoreMAC; prefillMAC=prefillBaseAndScores+prefillMessageMAC',
        'Both dense attention contractions count every computed cell. Matrix MACs exclude softmax, ReLU, residuals, lookup, control, copies, checksum, allocation and data movement.'),
    'append': ('Append pass {}: include its own K and V',
        'history=T+j; scoreCells=BLHq*history; baseMAC=B*baseMACPerToken; scoreMAC=d*scoreCells; messageMAC=d*scoreCells; baseAndScores=baseMAC+scoreMAC; matrixMAC=baseAndScores+messageMAC; appendScoreCells=previousCells+scoreCells; appendMAC=previousMAC+matrixMAC',
        'One new query per sequence attends through T+j, including its own position. Increase j in order and retain the real computed row and both running totals.'),
    'appendClosed': ('Retain the append closed form alongside actual rows',
        'DT=D*T; nextD=D+1; appendTriangleProduct=D*nextD; appendTriangle=appendTriangleProduct/2; historySum=DT+appendTriangle; closedAppendCells=BLHq*historySum; batchAppends=B*D; appendBaseMAC=batchAppends*baseMACPerToken; appendScoreMAC=d*closedAppendCells; appendMessageMAC=d*closedAppendCells; appendBaseAndScores=appendBaseMAC+appendScoreMAC; closedAppendMAC=appendBaseAndScores+appendMessageMAC',
        'The closed form checks the increasing-j row aggregate without substituting a fictional table. D=0 gives real zero aggregate work and no append rows.'),
    'totals': ('Keep analytical resources separate from neural correctness and time',
        'totalMAC=prefillMAC+appendMAC; matrixFLOPs=2*totalMAC; finalHistory=T+D; selectedOutputsWithoutEOS=D+1; other fields copy saved counts',
        'D counts appended forward passes. With a nonempty prompt, no EOS and stopping immediately after the final selection, G=D+1 selected outputs leaves the final selected token outside cache. FLOPs mean matrix operations only. No elapsed time follows.'),
    'finish': ('Retain resource counts and real untimed toy correctness separately',
        'summary=copied saved analytical counts and toy checksums; frames=helperFrames+1; tensorCount=saved tensors length',
        'All eleven raw fields and the prefix passed before any frame. Analytical integers describe the disclosed hypothetical model. Toy checksum words come from two independent actual one-run previews. No clock, duration, throughput, native elementary function or runtime validation is implied.'),
}
_PARAMETER_NAMES = ('Q','K','V','O','FF1','FF2')
_SCRATCH_FIELDS = ('q','history','Bq','fiveM','plusF','width','featureElements','BHq','headQueries','scoreElements','probabilityElements','scorePair','totalElements','scratchBytes','weightAndCache','accountedBytes')
_TOY_TENSORS = (
    ('X','X',('Row','Input'),'Actual fixed binary64 row-feature input; independent sample rows, not autoregressive tokens.'),
    ('W1','W1',('Input','Hidden'),'Actual fixed untrained row-feature first weights [[1,-1],[1,1]]; zero biases are omitted, not added.'),
    ('W2','W2',('Hidden','Output'),'Actual fixed untrained row-feature second weights [[1,2],[-1,1]]; shared by all rows.'),
    ('Affine1','affine1',('Row','Hidden','Input','AffineField'),'Saved left,right,product,previous,sum per first-affine term, in row,hidden,input order. Every entry is a binary64 WORD, including +0 and computed -0.'),
    ('HiddenLinear','hiddenLinear',('Row','Hidden'),'Saved final first-affine partials before ReLU; no floating recomputation while inspecting or tracing.'),
    ('Hidden','hidden',('Row','Hidden'),'Saved actual ReLU outputs, with literal +0 for linear<=0.'),
    ('Affine2','affine2',('Row','Output','Hidden','AffineField'),'Saved left,right,product,previous,sum per second-affine term, in row,output,hidden order. All zero products execute.'),
    ('Y','Y',('Row','Output'),'Saved actual second-affine outputs consumed by the checksum; no constant-result replacement.'),
    ('ChecksumFolds','checksumFolds',('Row','Output','FoldField'),'Saved previous,value,sum per actual row-major checksum addition, initialized literal +0.'),
    ('Checksum','checksum',('Scalar',),'Copy of the completed factory checksum WORD; deterministic correctness only, never a duration or measurement.'),
)


def _tensor(identifier, shape, axes, values, provenance, precision):
    return dict(id=identifier,shape=list(shape),axes=list(axes),dtype='float64',values=list(values),provenance=provenance,precision=precision)


def _texts(capture, state):
    D = state['D']
    return dict(
        rawFields=list(FIELDS),analyticalFields=list(capture['analytical']),parameterNames=list(_PARAMETER_NAMES),
        parameterFields=['inputWidth','outputWidth','product','partial'],
        weightFields=['embeddingParameters','layerParameters','parameters','weightBytesPerScalar','weightBytes','metadataBytes','representedBytes'],
        cacheStages=['growth','prefill']+['append_'+str(j) for j in range(1,D+1)],
        cacheFields=['history','KElements','VElements','totalElements','KBytes','VBytes','totalBytes'],
        causalFields=['keys','previous','partial'],prefillFields=['denseCells','allowedCells','matrixMAC','scratchBytes','accountedBytes'],
        appendFields=['j','history','scoreCells','matrixMAC','KBytes','VBytes','cacheBytes','scratchBytes','accountedBytes','cumulativeScoreCells','cumulativeMAC'],
        appendTotalFields=['actualScoreCells','closedScoreCells','historySum','baseMAC','scoreMAC','messageMAC','actualMAC'],
        scratchFields=list(_SCRATCH_FIELDS),affineFields=['left','right','product','previous','sum'],foldFields=['previous','value','sum'],
        workCountFields=['products','affineAdditions','reluDecisions','checksumAdditions'],
        toyAlgorithm='iv64-mlp-ordered-fold-v1',toyEvidence='probe-correctness',timingStatus='NOT_MEASURED',
        appendAbsence=('D=0: no appended forward pass occurred; AppendRows and last-append detail are absent. Final cache and scratch copy prefill; append aggregates are computed zero.' if D == 0 else 'No absence: every requested append pass has its saved row, cache and scratch counts.'),
        architecturePolicy='Hypothetical bias-free decoder-shaped accounting: L distinct layers, tied embedding/readout [V,M] stored once, Q/O [M,M], K/V [M,J], ordinary FFN [M,F] then [F,M]. No norm, position, bias or gating parameters; no padding, EOS, early stop, scheduler or queue. All processed rows get readout. No hypothetical neural array is allocated.',
        axesPolicy='Analytical shapes only: X [B,q,M], Q [B,Hq,q,d], each per-layer original K/V [B,Hkv,S,d], scores/probabilities [B,Hq,q,S], joined [B,q,M], logits [B,q,V]. Prefill q=S=T; append q=1,S=T+j. Layers contribute counts, never an allocated rank-five cache.',
        countPolicy='Exact nonnegative integer factors and ordered sums below 2^53. Dense computed prefill cells and causal-allowed cells are separate. Both K and V are counted once, using Hkv; score paths use Hq. MAC means a scalar matrix product term; matrix FLOPs=2*MAC, not all executed operations or fused instruction counts.',
        scratchPolicy='Declared one-layer simultaneous buffer ledger only: five M-wide arrays, one F-wide hidden, one V-wide logits, separate scores and probabilities at hypothetical four bytes/scalar. Retain all-layer cache and shared weights separately. Exclude masks, IDs, selection buffers, headers, alignment, allocator reservation, library temporaries, traces, JIT/code/OS/device copies and traffic; no physical peak or bandwidth claim.',
        representationPolicy='weightBits/kvBits choose uniform represented bytes only; metadata=0 is an explicit fictional raw-format assumption. No packing, scales, zero points, rounding, quantization, cast or quality experiment. Fixed toy inputs, weights and buffers remain binary64 at every planner choice.',
        generationPolicy='D counts appended forward passes, not selected tokens. With nonempty prompt, G>=1, no EOS and stop after the final selection, D=G-1 and cache length T+D excludes the final selected token. Forwarding it is a different policy. No actual generation is performed.',
        toyPolicy='Independent one-row then three-row factories each run exactly once. Eight products and eight additions per row in affine paths, two ReLU decisions, plus two checksum additions and buffer/index/control work. Per coordinate start literal +0, compute both terms in increasing feature order; inactive ReLU is literal +0. Inspection and trace copy saved floats only. These hand-set untrained independent samples are not a transformer, attention, cache, token or server benchmark.',
        rolePolicy='Raw state, counts, dimensions, indices, metadata and WorkCounts use VALUE (D=-0 equals zero). Every other toy tensor value and every toy floating frame operand/result/checksum/copy uses WORD, including literal +0, computed -0 and integral-looking floats. No native elementary functions or native witness fields exist.',
        timingPolicy='NOT_MEASURED has no numeric duration or rate. This pure model never samples a clock, warms up or repeats work. A separate parent-owned explicit-action controller must reuse createToyWork; synthetic clocks cannot establish real measurement. Counts and checksum correctness do not prove speedup, memory-boundness, hardware execution or quality.',
        validationPolicy='SOURCE ONLY: all executable checks, canonical/oracle parity, typecheck, build, browser, accessibility, offline and timing checks remain UNRUN under the human FluxGeo hold. Owner adoption is separate from runtime acceptance.')


def _toy_projection(p, prefix, trace):
    N, tag = p['rows'], prefix+'_toy'+str(p['rows'])
    for r in range(N):
        for c in range(2):
            for k in range(2):
                offset = ((r*2+c)*2+k)*5
                trace.add(tag+f'_a1_{r}_{c}_{k}',f'Toy {N}: first affine row {r}, hidden {c}, term {k}',
                    'product=left*right; sum=previous+product',
                    'Copy the actual saved binary64 operands, product and partial from the one completed factory run. The first partial starts at literal +0; no zero product is skipped and no arithmetic is replayed here.',
                    dict(r=r,c=c,k=k,left=p['affine1'][offset],right=p['affine1'][offset+1],previous=p['affine1'][offset+3]),
                    dict(product=p['affine1'][offset+2],sum=p['affine1'][offset+4]))
            trace.add(tag+f'_relu_{r}_{c}',f'Toy {N}: ReLU row {r}, hidden {c}','value=linear>0 ? linear : +0',
                'Copy the saved hidden value after the actual ReLU decision. Literal +0 is the inactive branch; no bias is added.',
                dict(r=r,c=c,linear=p['hiddenLinear'][2*r+c],zero=0.0),dict(value=p['hidden'][2*r+c]))
        for c in range(2):
            for k in range(2):
                offset = ((r*2+c)*2+k)*5
                trace.add(tag+f'_a2_{r}_{c}_{k}',f'Toy {N}: second affine row {r}, output {c}, term {k}',
                    'product=left*right; sum=previous+product',
                    'Copy saved hidden/weight operands, product and partial. Both terms were multiplied and added in increasing hidden-feature order from literal +0, with separate binary64 operations.',
                    dict(r=r,c=c,k=k,left=p['affine2'][offset],right=p['affine2'][offset+1],previous=p['affine2'][offset+3]),
                    dict(product=p['affine2'][offset+2],sum=p['affine2'][offset+4]))
        for c in range(2):
            offset = (2*r+c)*3
            trace.add(tag+f'_checksum_{r}_{c}',f'Toy {N}: consume output row {r}, coordinate {c}','sum=previous+value',
                'Copy the actual saved row-major checksum fold after both output coordinates of this row were computed. This is correctness evidence, with no elapsed-time claim.',
                dict(r=r,c=c,previous=p['checksumFolds'][offset],value=p['checksumFolds'][offset+1]),dict(sum=p['checksumFolds'][offset+2]))
    counts = [N*8,N*8,N*2,N*2]
    trace.add(tag+'_complete',f'Toy {N}: one complete untimed batch',
        'checksum=copied saved fold; products=rows*8; additions=rows*8; reluDecisions=rows*2; checksumAdditions=rows*2',
        'The pure helper creates this independent workspace and runs it exactly once. No warmup, repetition, clock, asynchronous work or hypothetical planner dtype conversion occurs. Buffer stores and loop/index/control work are additional factory work.',
        dict(rows=N,returnedChecksum=p['checksum'],productsPerRow=8,additionsPerRow=8,reluPerRow=2),
        dict(checksum=p['checksum'],products=counts[0],additions=counts[1],reluDecisions=counts[2],checksumAdditions=counts[3]))
    tensors = []
    for suffix,key,axes,prose in _TOY_TENSORS:
        shape = ([2,2] if key in ('W1','W2') else [N,2,2,5] if key in ('affine1','affine2') else
                 [N,2,3] if key == 'checksumFolds' else [1] if key == 'checksum' else [N,2])
        values = [p[key]] if key == 'checksum' else p[key]
        tensors.append(_tensor(tag+'_'+suffix,shape,axes,values,prose,8))
    tensors.append(_tensor(tag+'_WorkCounts',[4],['WorkCount'],counts,
        'products,affineAdditions,reluDecisions,checksumAdditions for one complete batch; loop/index/control/buffer stores are additional.',0))
    return tensors


def _projection(state, capture, toys, prefix, trace):
    for kind,index,inputs,outputs in capture['frames']:
        label,equation,explanation = _FRAME_METADATA[kind]
        if index is not None:
            label = label.format(_PARAMETER_NAMES[index] if kind == 'parameter' else index)
        identifier = kind if index is None else kind+'_'+str(index)
        trace.add(prefix+'_'+identifier,label,equation,explanation,inputs,outputs)
    D,T,Hq = (state[key] for key in ('D','T','Hq'))
    definitions = [
        ('RawState',[11],['RawField'],[state[key] for key in FIELDS],'All eleven captured raw VALUE fields in texts.rawFields order; D=-0 is VALUE zero.'),
        ('HeadToGroup',[Hq],['QueryHead'],capture['groups'],'Contiguous shared K/V group per query head; no expanded cache is allocated.'),
        ('ParameterLedger',[6,4],['Matrix','ParameterField'],capture['parameters'],'Q,K,V,O,FF1,FF2 rows; inputWidth,outputWidth,product,partial. Only scalar count evidence, never allocated model weights.'),
        ('WeightLedger',[7],['WeightField'],capture['weights'],'embeddingParameters,layerParameters,parameters,weightBytesPerScalar,weightBytes,metadataBytes,representedBytes; zero metadata is an assumption.'),
        ('CacheLedger',[D+2,7],['CacheStage','CacheField'],capture['caches'],'Rows: one-position growth, prefill, then performed append passes in increasing j. Fields: history,KElements,VElements,totalElements,KBytes,VBytes,totalBytes. No hypothetical cache tensor is allocated.'),
        ('CausalRows',[T,3],['PromptQuery','CausalField'],capture['causal'],'keys,previous,partial for actual increasing-query causal eligibility; dense computed work stays separate.'),
        ('PrefillCounts',[5],['PrefillField'],capture['prefill'],'denseCells,allowedCells,matrixMAC,scratchBytes,accountedBytes for prefill; counts are not observations.'),
    ]
    if D:
        definitions.append(('AppendRows',[D,11],['AppendPass','AppendField'],capture['append'],
            'j,history,scoreCells,matrixMAC,KBytes,VBytes,cacheBytes,scratchBytes,accountedBytes,cumulativeScoreCells,cumulativeMAC for performed passes only. Absent when D=0.'))
    definitions.extend((
        ('AppendTotals',[7],['AppendTotalField'],capture['appendTotals'],'actualScoreCells,closedScoreCells,historySum,baseMAC,scoreMAC,messageMAC,actualMAC; a computed zero aggregate is retained at D=0.'),
        ('ScratchLedger',[D+1,16],['ScratchStage','ScratchField'],capture['scratch'],'Prefill then performed append rows. q,history,Bq,fiveM,plusF,width,featureElements,BHq,headQueries,scoreElements,probabilityElements,scorePair,totalElements,scratchBytes,weightAndCache,accountedBytes. Declared one-layer buffers only, not physical peak memory.'),
        ('AnalyticalSummary',[27],['AnalyticalField'],list(capture['analytical'].values()),'Saved analytical VALUE counts in texts.analyticalFields order; no toy float, clock, duration or rate.'),
    ))
    tensors = [_tensor(prefix+'_'+name,shape,axes,values,prose,0) for name,shape,axes,values,prose in definitions]
    for toy in toys:
        tensors.extend(_toy_projection(toy,prefix,trace))
    summary = dict(capture['analytical'],oneRowChecksum=toys[0]['checksum'],threeRowChecksum=toys[1]['checksum'])
    return dict(state=dict(state),summary=summary,tensors=tensors,texts=_texts(capture,state))


_HELPERS = {'DEFAULT_IV64': {'helper'}, 'systemsState': {'helper','value'},
            'evaluateSystems': {'helper','value','prefix'}, 'systemsTrace': {'helper','calls'},
            'createToyWork': {'helper','rows'}}


def _helper_selector(state):
    if type(state) is not dict or any(type(key) is not str for key in state) or type(state.get('helper')) is not str:
        return None
    name = state['helper']
    return name if name in _HELPERS and set(state) == _HELPERS[name] else None


def _public_fault(error):
    # Harness/verifier faults are CLI rejections, never modeled producer returns.
    if type(error) not in (InputFault,Fault) or type(error.code) is not str:
        raise error
    if type(error) is Fault and error.code not in ('INVALID_INPUT','NONFINITE','UNSUPPORTED_SIZE'):
        raise error
    if type(error) is InputFault:
        field, stage = error.field, error.stage
        domains = {
            'plain-record': ('INVALID_INPUT',('state',)),
            'exact-own-fields': ('INVALID_INPUT',('state',)),
            'finite-binary64-number': ('NONFINITE',FIELDS+('rows',)),
            'integer-domain': ('INVALID_INPUT',FIELDS[:9]),
            'bits-choice': ('INVALID_INPUT',FIELDS[9:]),
            'divisible-by-Hq': ('INVALID_INPUT',('M',)),
            'at-most-Hq': ('INVALID_INPUT',('Hkv',)),
            'divisible-by-Hkv': ('INVALID_INPUT',('Hq',)),
            'ASCII-identifier': ('INVALID_INPUT',('prefix',)),
            'one-or-three': ('INVALID_INPUT',('rows',)),
        }
        if type(stage) is not str or stage not in domains:
            raise error
        code, fields = domains[stage]
        if error.code != code or type(field) is not str or field not in fields:
            raise error
        if stage == 'plain-record':
            reason = 'state must be a plain object.'
        elif stage == 'exact-own-fields':
            reason = 'state must have exactly '+', '.join(FIELDS)+' as own fields.'
        elif stage == 'finite-binary64-number':
            reason = ('rows' if field == 'rows' else 'state.'+field)+' must be an actual finite number.'
        elif stage == 'integer-domain':
            low, high = BOUNDS[FIELDS.index(field)]
            reason = f'{field} must be an integer from {low} to {high}.'
        elif stage == 'bits-choice':
            reason = field+' must be exactly 8, 16 or 32.'
        elif stage == 'divisible-by-Hq':
            reason = 'M must be divisible by Hq.'
        elif stage == 'at-most-Hq':
            reason = 'Hkv must be no greater than Hq.'
        elif stage == 'divisible-by-Hkv':
            reason = 'Hq must be divisible by Hkv.'
        elif stage == 'ASCII-identifier':
            reason = 'prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.'
        elif stage == 'one-or-three':
            reason = 'rows must be exactly 1 or 3.'
        else:
            raise error
    else:
        reason = str(error)
    return dict(code=error.code,reason=reason)


def expected_public(state, record):
    """Record is deliberately untouched until independent expected capture finishes."""
    helper = _helper_selector(state)
    trace = _BASE.PublicTrace() if helper in ('evaluateSystems','systemsTrace') or helper is None else None
    try:
        if helper == 'DEFAULT_IV64':
            return dict(DEFAULT_STATE), helper, None
        if helper == 'systemsTrace':
            _BASE._trace_calls(state['calls'],trace)
            return trace.snapshot(), helper, None
        if helper == 'createToyWork':
            p = _inspection(toy_preview(state['rows']))
            return dict(rows=p['rows'],checksum=p['checksum'],inspection=p), helper, None
        raw = raw_state(state['value'] if helper is not None else state)
        if helper == 'systemsState':
            return raw, helper, None
        prefix = _prefix(state['prefix'] if helper is not None else 'systems')
        # All private arithmetic, including both fixed previews, precedes publication.
        capture = _capture_counts(raw)
        toys = [_inspection(toy_preview(rows)) for rows in (1,3)]
        evaluated = _projection(raw,capture,toys,prefix,trace)
        if helper is not None:
            return dict(result=evaluated,trace=trace.snapshot()), helper, None
        summary = dict(evaluated['summary'],frames=len(trace.steps)+1,tensorCount=len(evaluated['tensors']))
        label,equation,explanation = _FRAME_METADATA['finish']
        trace.add('finish',label,equation,explanation,
                  dict(oneRowChecksum=summary['oneRowChecksum'],threeRowChecksum=summary['threeRowChecksum'],
                       frames=summary['frames'],tensorCount=summary['tensorCount']),summary)
        outputs = dict(summary)
        for step in trace.steps:
            for key,value in step['outputs'].items():
                alias = step['id']+'_'+key
                if alias in outputs:
                    raise RuntimeError('IV64 output aliases must be unique.')
                outputs[alias] = value
        return dict(status='defined',outputs=outputs,steps=list(trace.steps),tensors=evaluated['tensors'],texts=evaluated['texts']), None, None
    except Fault as error:
        fault = _public_fault(error)  # Exact class/code BEFORE stopped collector or projection.
        if helper is None:
            return dict(status='unavailable',**fault), None, fault['code']
        captured = dict(error=fault)
        if trace is not None:
            captured['trace'] = trace.snapshot()
        return captured, helper, fault['code']


def verify(state, record):
    expected, helper, fault = expected_public(state,record)
    # Reuse IV59's bounded integer-spelling WORD normalization, never weaken IV54.
    _BASE._trace_exact(record,expected)
    if helper is not None:
        if fault is not None:
            return dict(status='verified-expected-helper-fault',chapter='IV-64',scope='complete-captured-helper-fault',code=fault)
        return dict(status='verified-helper',chapter='IV-64',scope='complete-ordered-public-helper',helper=helper)
    if fault is not None:
        return dict(status='verified-expected-fault',chapter='IV-64',scope='complete-unavailable-record',code=fault)
    return dict(status='verified',chapter='IV-64',scope='complete-ordered-public-record',frames=len(record['steps']),
                tensors=len(record['tensors']),outputs=len(record['outputs']),texts=len(record['texts']))


def _leaves(value, path=()):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    result = [(path,value)] if path and type(value) in (dict,list) else []
    if type(value) in (dict,list):
        items = value.items() if type(value) is dict else enumerate(value)
        for key, child in items:
            result.extend(_leaves(child,path+(key,)))
    else:
        result.append((path,value))
    return result


def _at(value, path):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    for key in path:
        value = value[key]
    return value


def _replace(value, path, changed):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    _at(value,path[:-1])[path[-1]] = changed


def check_public_contracts(fixture):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    # Only literal hand records and negative witnesses here; NEVER generate a numerical positive baseline.
    for case in fixture['publicCases']:
        report = verify(case['state'],case['record'])
        assert report['status'] == case['status']
    for case in fixture['harnessRejections']:
        _expect_fault('INVALID_REQUEST',lambda: verify(case['state'],case['record']))
    default_capture = _capture_counts(raw_state(DEFAULT_STATE))
    for anchor in fixture['orderedCountAnchors']:
        actual = [outputs for kind,index,inputs,outputs in default_capture['frames']
                  if kind == anchor['kind'] and index == anchor['index']]
        assert len(actual) == 1
        bit_exact(actual[0],anchor['outputs'])
    for query in ({'helper':'systemsState'},dict(DEFAULT_STATE,helper='systemsState'),{'helper':'unknown'}):
        _expect_fault('INVALID_WITNESS',lambda: verify(query,{}))
    for case in fixture['plannerCases']:
        state = raw_state(dict(DEFAULT_STATE,**case['changes']))
        capture = _capture_counts(state)
        planner = _planner(state)
        analytical = capture['analytical']
        assert analytical['totalMAC'] == planner['totalMAC']
        assert analytical['finalCacheBytes'] == planner['finalCache']
        assert analytical['appendScoreCells'] == planner['appendScoreTotal']
        for operation in capture['operations']:
            assert all(0 <= v < 1 << 22 for v in operation['inputs']+operation['partials']+[operation['output']])
        assert len(capture['operations']) == 94+2*state['T']+35*state['D']
        if state['D'] == 0:
            assert capture['append'] == [] and capture['appendTotals'] == [0]*7
            assert analytical['finalScratchBytes'] == analytical['prefillScratchBytes']
    for case in fixture['toyCases']:
        inspection = _inspection(toy_preview(case['rows']))
        bit_exact(inspection['Y'],[v for row in case['Y'] for v in row])
        bit_exact(inspection['checksumFolds'][2::3],case['checksumPartials'])
        for side in ('affine1','affine2'):
            assert len(inspection[side]) == 20*case['rows']
    trace = _BASE.PublicTrace()
    for index in range(512):
        trace.add('s'+str(index),'','','',{}, {})
    _expect_fault('INVALID_INPUT',lambda: _BASE._trace_calls([
        dict(id='s0',label='',equation='',explanation='',inputs={'x':float('inf')},outputs={})],trace))
    _expect_fault('NONFINITE',lambda: trace.add('full','','','',{},dict(x=10**400)))
    _expect_fault('UNSUPPORTED_SIZE',lambda: trace.add('full','','','',{},{}))
    assert len(trace.steps) == 512
    class ForeignInput(InputFault):
        pass
    for error in (Fault('UNKNOWN_CODE','unknown'),MemoryError('resource'),InputFault('UNKNOWN_CODE','x','x'),
                  ForeignInput('NONFINITE','x','subclass')):
        _expect_error(type(error),lambda: _public_fault(error),error)
    saved = _BASE.PublicTrace
    marker = MemoryError('IV64 unknown collector construction')
    def broken():
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        raise marker
    try:
        _BASE.PublicTrace = broken
        _expect_error(MemoryError,lambda: expected_public(DEFAULT_STATE,{}),marker)
    finally:
        _BASE.PublicTrace = saved
    saved_calls, saved_trace = _BASE._trace_calls, _BASE.PublicTrace
    class NoProjection(_BASE.PublicTrace):
        def snapshot(self):
            if not __debug__:
                raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
            raise AssertionError('Nonpublic fault must escape before stopped projection.')
    def rejected_calls(calls, trace):
        if not __debug__:
            raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
        raise marker
    try:
        _BASE.PublicTrace, _BASE._trace_calls = NoProjection, rejected_calls
        for code in ('INVALID_REQUEST','INVALID_WITNESS','ZERO_DIVISOR'):
            marker = Fault(code,'Nonpublic marker must retain identity.')
            _expect_error(Fault,lambda: expected_public(dict(helper='systemsTrace',calls=[]),{}),marker)
            _expect_error(Fault,lambda: verify(dict(helper='systemsTrace',calls=[]),{}),marker)
        for marker in (InputFault('NONFINITE','state','plain-record'),
                       InputFault('INVALID_INPUT','rows','integer-domain'),
                       _BASE._GENERIC.SemanticFault('NONFINITE','unknown','not-modeled')):
            _expect_error(type(marker),lambda: _public_fault(marker),marker)
    finally:
        _BASE._trace_calls, _BASE.PublicTrace = saved_calls, saved_trace
    good = dict(id='keep',label='',equation='',explanation='',inputs={},outputs=dict(x=-0.0))
    for bad, code, count in ((dict(good),'INVALID_INPUT',1),
            (dict(id='bad',label='',equation='',explanation='',inputs=dict(x=float('inf')),outputs={}),'NONFINITE',1),
            (None,'UNSUPPORTED_SIZE',512)):
        calls = [good,bad] if bad is not None else [dict(id='s'+str(i),label='',equation='',explanation='',inputs={},outputs={}) for i in range(513)]
        captured, helper, fault = expected_public(dict(helper='systemsTrace',calls=calls),{})
        assert helper == 'systemsTrace' and fault == code and captured['error']['code'] == code
        assert len(captured['trace']['steps']) == count
        if count == 1:
            bit_exact(captured['trace']['outputs'],dict(keep_x=-0.0))


def check_actual_packets(packets):
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    # The lead supplies actual producer captures; an incomplete positive campaign is an error.
    required = {'root-default','root-D0','root-upper','root-B2','root-MHA','root-8bit','root-D3',
                'helper-default','helper-state','helper-evaluate','helper-trace','helper-toy1','helper-toy3'}
    assert type(packets) is dict and set(packets) == required
    for name, packet in packets.items():
        assert type(packet) is dict and list(packet) == ['state','record']
        report = check_whole_binding(packet['state'],packet['record'])
        assert report['status'] == ('verified' if name.startswith('root-') else 'verified-helper')
        if name.startswith('root-'):
            changes = {'root-default':{},'root-D0':{'D':0},
                'root-upper':dict(B=4,L=4,T=16,D=8,M=16,Hq=4,Hkv=4,F=32,V=32,weightBits=32,kvBits=32),
                'root-B2':{'B':2},'root-MHA':{'Hkv':2},'root-8bit':{'weightBits':8,'kvBits':8},'root-D3':{'D':3}}[name]
            bit_exact(raw_state(packet['state']),dict(DEFAULT_STATE,**changes))
        else:
            expected_helper = {'helper-default':'DEFAULT_IV64','helper-state':'systemsState','helper-evaluate':'evaluateSystems',
                               'helper-trace':'systemsTrace','helper-toy1':'createToyWork','helper-toy3':'createToyWork'}[name]
            assert _helper_selector(packet['state']) == expected_helper
            if name in ('helper-toy1','helper-toy3'):
                assert packet['state']['rows'] == (1 if name == 'helper-toy1' else 3)


def check_declaring_identity():
    if not __debug__:
        raise RuntimeError('IV64 explicit checks require assertions; remove -O.')
    module = _BASE
    path = Path(module.__file__).resolve()
    _source_identity(module,path)
    original, code = module.scalar, module.scalar.__code__
    clone = ModuleType(module.__name__)
    clone.__dict__.update(module.__dict__)
    _expect_error(ImportError,lambda: _source_identity(clone,path))
    try:
        module.scalar = FunctionType(code,module.__dict__,original.__name__,original.__defaults__,original.__closure__)
        _expect_error(ImportError,lambda: _source_identity(module,path))
        module.scalar = original
        original.__code__ = module.word.__code__
        _expect_error(ImportError,lambda: _source_identity(module,path))
    finally:
        module.scalar = original
        original.__code__ = code
    _source_identity(module,path)
