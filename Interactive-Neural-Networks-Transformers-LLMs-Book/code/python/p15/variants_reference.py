"""IV60 independent scalar FIRST with owner-adopted public bindings.

Private FIRST predates producer/oracle reads; bindings use signed owner adoption.
All execution/checks UNRUN. NumPy is used only by generic indexed storage.
"""
import importlib.util
import math
from pathlib import Path
import sys


def _load_support():
    path = Path(__file__).resolve().with_name("decoder_reference.py")
    name = "_book_iv_p15_decoder_reference"
    if name in sys.modules:
        module = sys.modules[name]
        if Path(module.__file__).resolve() != path:
            raise ImportError("IV60 support module identity collision.")
        return module
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError("IV60 support loader unavailable.")
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    try:
        spec.loader.exec_module(module)
    except BaseException:
        if sys.modules.get(name) is module:
            del sys.modules[name]
        raise
    return module


_support = _load_support()
NumericalFault = _support.NumericalFault
_freeze = _support._freeze
_capture_record = _support._capture_record
_prefix = _support._prefix
variant_trace = _support.decoder_trace

DEFAULT_IV60 = _freeze(dict(
    mode=2, query00=1, query01=0, query10=0, query11=1,
    memory00=1, memory01=0, memory10=0, memory11=1, memory20=1, memory21=1,
    q=1, k=1, v=1, key0=1, key1=1, key2=1))
_FIELDS = tuple(DEFAULT_IV60)
_SOURCES = _FIELDS[1:11]
_GAINS = ("q", "k", "v")
_KEYS = ("key0", "key1", "key2")
_EMPTY_REASON = "This query has no allowed keys; no probability distribution exists."


def variant_state(value):
    raw = _capture_record(value, _FIELDS, "state")
    # Every finite slot was captured before even the first domain comparison.
    for key in _FIELDS:
        item = raw[key]
        if key == "mode":
            valid = item in (0, 1, 2)
            reason = "mode must be an integer in {0,1,2}."
        elif key in _KEYS:
            valid = item in (0, 1)
            reason = key + " must be an integer in {0,1}."
        else:
            bound = 4 if key in _SOURCES else 1
            valid = -bound <= item <= bound
            reason = f"{key} must be between {-bound} and {bound}."
        if not valid:
            raise NumericalFault("INVALID_INPUT", reason)
    # Domain checks precede conversion, including arbitrarily large finite ints.
    return _freeze({key: (int(raw[key]) if key == "mode" or key in _KEYS
                          else float(raw[key])) for key in _FIELDS})


def _preflight(state, prefix):
    _prefix(prefix)
    tq, tk = ((3, 3) if state["mode"] == 0 else
              (2, 2) if state["mode"] == 1 else (2, 3))
    allowed = [[state[_KEYS[j]] == 1 and (state["mode"] != 1 or j <= i)
                for j in range(tk)] for i in range(tq)]
    if any(not any(row) for row in allowed):
        raise NumericalFault("FULLY_MASKED_ROW", _EMPTY_REASON)
    return tq, tk, allowed


def _finite(value, label):
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", label + " must be finite.")
    return value


class _ScalarGraph:
    """Private operation/native captures, not public frames or tensor metadata."""
    def __init__(self):
        self.operations = []
        self.natives = []

    def binary(self, identifier, kind, left, right):
        if kind == "mul":
            output = left * right
        elif kind == "add":
            output = left + right
        elif kind == "sub":
            output = left - right
        elif kind == "div":
            output = left / right
        else:
            raise ValueError("Unknown private scalar operation.")
        _finite(output, identifier)
        self.operations.append(dict(id=identifier, kind=kind, left=left, right=right, output=output))
        return output

    def native(self, identifier, kind, argument):
        _finite(argument, identifier)
        if kind == "sqrt":
            if not 0.25 <= argument <= 4096.0:
                raise NumericalFault("INVALID_INPUT", "sqrt argument outside authored scope.")
            output = math.sqrt(argument)
        elif kind == "exp":
            if not -256.0 <= argument <= 0.0:
                raise NumericalFault("INVALID_INPUT", "exp argument outside authored scope.")
            output = math.exp(argument)
        else:
            raise ValueError("Unknown private native operation.")
        _finite(output, identifier)
        if output <= 0:
            reason = ("attention divisor must be positive." if kind == "sqrt"
                      else "allowed softmax terms must be positive.")
            raise NumericalFault("INVALID_INPUT", reason)
        leaf = dict(id=identifier, kind=kind, input=argument, output=output)
        self.natives.append(leaf)
        self.operations.append(leaf)
        return output


def _max_word(left, right):
    # Math.max prefers +0 on a mixed-zero tie; Python max preserves the first.
    if right > left or (right == left == 0.0 and math.copysign(1.0, right) > 0):
        return right
    return left


def _scalar_first(value, prefix):
    state = variant_state(value)
    tq, tk, allowed = _preflight(state, prefix)
    graph = _ScalarGraph()
    query = [state[key] for key in _FIELDS[1:5]]
    memory = [state[key] for key in _FIELDS[5:11]]
    qsource = memory if state["mode"] == 0 else query
    kvsource = query if state["mode"] == 1 else memory
    q, k, v = (state[key] for key in _GAINS)
    weights = dict(Q=[q, 0.0, q, q], K=[k, 0.0, 0.0, k], V=[v, v, 0.0, v])
    projected, projection_products = {}, {}
    for name, source, rows in (("Q", qsource, tq), ("K", kvsource, tk), ("V", kvsource, tk)):
        values, products = [], []
        for i in range(rows):
            for d in range(2):
                label = prefix + "_" + name + "_" + str(i) + "_" + str(d)
                p0 = graph.binary(label + "_p0", "mul", source[2*i], weights[name][d])
                p1 = graph.binary(label + "_p1", "mul", source[2*i+1], weights[name][2+d])
                products.extend((p0, p1))
                values.append(graph.binary(label + "_sum", "add", p0, p1))
        projected[name], projection_products[name] = values, products
    divisor = graph.native(prefix + "_sqrt2", "sqrt", 2.0)
    score_products, dots, scores = [], [], []
    for i in range(tq):
        for j in range(tk):
            label = prefix + "_score_" + str(i) + "_" + str(j)
            p0 = graph.binary(label + "_p0", "mul", projected["Q"][2*i], projected["K"][2*j])
            p1 = graph.binary(label + "_p1", "mul", projected["Q"][2*i+1], projected["K"][2*j+1])
            score_products.extend((p0, p1))
            dot = graph.binary(label + "_sum", "add", p0, p1)
            dots.append(dot)
            scores.append(graph.binary(label + "_scale", "div", dot, divisor))
    maxima, terms, denominators, probabilities, shifts = [], [], [], [], []
    for i in range(tq):
        maximum = -math.inf
        for j in range(tk):
            if allowed[i][j]:
                maximum = _max_word(maximum, scores[i*tk+j])
        maxima.append(_finite(maximum, "maximum"))
        row_terms, row_shifts = [], {}
        for j in range(tk):
            label = prefix + "_softmax_" + str(i) + "_" + str(j)
            if allowed[i][j]:
                shifted = graph.binary(label + "_shift", "sub", scores[i*tk+j], maximum)
                row_shifts[str(j)] = shifted
                row_terms.append(graph.native(label + "_exp", "exp", shifted))
            else:
                row_terms.append(0.0)
        denominator = 0.0
        for j in range(tk):
            denominator = graph.binary(prefix + "_denom_" + str(i) + "_" + str(j),
                                       "add", denominator, row_terms[j])
        if denominator <= 0:
            raise NumericalFault("INVALID_INPUT", "softmax denominator must be positive.")
        for j in range(tk):
            probabilities.append(graph.binary(prefix + "_prob_" + str(i) + "_" + str(j),
                                              "div", row_terms[j], denominator))
        terms.extend(row_terms)
        shifts.append(row_shifts)
        denominators.append(denominator)
    products, partials, output = [], [], []
    for i in range(tq):
        sums = [0.0, 0.0]
        for j in range(tk):
            for d in range(2):
                label = prefix + "_weighted_" + str(i) + "_" + str(j) + "_" + str(d)
                product = graph.binary(label + "_product", "mul", probabilities[i*tk+j], projected["V"][2*j+d])
                sums[d] = graph.binary(label + "_sum", "add", sums[d], product)
                products.append(product)
                partials.append(sums[d])
        output.extend(sums)
    captured = _freeze(dict(
        state=state, tq=tq, tk=tk, allowed=allowed,
        q_origin="memory" if state["mode"] == 0 else "query",
        kv_origin="query" if state["mode"] == 1 else "memory",
        query=query, memory=memory, qsource=qsource, kvsource=kvsource,
        weights=weights, projected=projected, projection_products=projection_products,
        divisor=divisor, score_products=score_products, dots=dots, scores=scores,
        maxima=maxima, shifts=shifts, terms=terms, denominators=denominators,
        probabilities=probabilities, products=products, partials=partials, output=output,
        operations=graph.operations, natives=graph.natives))
    return captured, _support._storage(output, tq, 2)


def evaluate_variant(value, trace, prefix):
    """Capture privately first; public observer callbacks then copy saved words."""
    mechanism, _ = _scalar_first(value, prefix)
    return _bind_variant(mechanism, trace, prefix)


def _tensor(identifier, shape, axes, values, provenance, dtype="float64"):
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype,
                values=list(values), provenance=provenance, precision=8 if dtype == "float64" else 0)


def _bind_variant(m, trace, prefix):
    """Only indexing/copies and integer metadata; no float/native arithmetic."""
    state, tq, tk = m["state"], m["tq"], m["tk"]
    qo, ko = (1 if m["q_origin"] == "memory" else 0), (1 if m["kv_origin"] == "memory" else 0)
    qs, ks = (1 if qo == 0 else 5), (1 if ko == 0 else 5)
    allowed = [keep for row in m["allowed"] for keep in row]
    trace.add(prefix + "_setup", "Capture both sources after complete mask preflight",
              "Q=Xq*WQ; K=Xkv*WK; V=Xkv*WV; S=Q*K^T/sqrt(2); P=allowedSoftmax(S); O=P*V",
              "All seventeen finite raw fields and their domains, then the ASCII prefix and every allowed row, are checked before this first frame. One attention sublayer is compared; padding excludes keys only and never removes a query.",
              dict(state), dict(state, B=1, H=1, Tq=tq, Tk=tk, D=2, Dk=2, Dv=2,
                                queryOrigin=qo, keyValueOrigin=ko, rawInputCount=17))
    for name, source, rows, origin, raw_start in (("Q", m["qsource"], tq, qo, qs),
                                                ("K", m["kvsource"], tk, ko, ks),
                                                ("V", m["kvsource"], tk, ko, ks)):
        for i in range(rows):
            for d in range(2):
                offset = 2*i+d
                trace.add(f"{prefix}_project_{name}_{i}_{d}",
                          f"{name} row {i}, feature {d}: two products then their direct sum",
                          "product0=x0*w0; product1=x1*w1; value=product0+product1",
                          "Source offsets address the selected origin; raw offsets address the complete raw17 record. Weight offsets address row-feature storage. There is no initial +0, bias, fused operation or zero-gain bypass.",
                          dict(i=i, d=d, origin=origin, sourceOffset0=2*i, sourceOffset1=2*i+1,
                               rawOffset0=raw_start+2*i, rawOffset1=raw_start+2*i+1,
                               weightOffset0=d, weightOffset1=2+d, outputOffset=offset,
                               x0=source[2*i], x1=source[2*i+1],
                               w0=m["weights"][name][d], w1=m["weights"][name][2+d]),
                          dict(product0=m["projection_products"][name][2*offset],
                               product1=m["projection_products"][name][2*offset+1],
                               value=m["projected"][name][offset]))
    natives = [dict(id=prefix+"_sqrt", kind="sqrt", input=m["natives"][0]["input"],
                    output=m["natives"][0]["output"])]
    trace.add(prefix+"_scale", "Compute the single key-width divisor", "divisor=sqrt(Dk)",
              "One actual sqrt(2) is reused by every score division, including forbidden score cells.",
              dict(Dk=2), dict(divisor=m["divisor"]))
    for i in range(tq):
        for j in range(tk):
            offset = i*tk+j
            trace.add(f"{prefix}_score_{i}_{j}",
                      f"Query {i}, key {j}: compute the finite score even when forbidden",
                      "product0=q0*k0; product1=q1*k1; dot=product0+product1; score=dot/divisor",
                      "Both key-width coordinates contribute in order. The Boolean eligibility decision controls softmax, not whether this score is calculated. Division has no added shift or +0 stage.",
                      dict(i=i, j=j, queryOffset0=2*i, queryOffset1=2*i+1, keyOffset0=2*j,
                           keyOffset1=2*j+1, q0=m["projected"]["Q"][2*i],
                           q1=m["projected"]["Q"][2*i+1], k0=m["projected"]["K"][2*j],
                           k1=m["projected"]["K"][2*j+1], divisor=m["divisor"], allowed=int(allowed[offset])),
                      dict(product0=m["score_products"][2*offset], product1=m["score_products"][2*offset+1],
                           dot=m["dots"][offset], score=m["scores"][offset]))
    leaf_index = 1
    for i in range(tq):
        inputs, outputs = dict(i=i, Tk=tk), dict(max=m["maxima"][i])
        for j in range(tk):
            offset = i*tk+j
            inputs[f"score{j}"], inputs[f"allowed{j}"] = m["scores"][offset], int(allowed[offset])
            if allowed[offset]:
                outputs[f"shifted{j}"] = m["shifts"][i][str(j)]
                leaf = m["natives"][leaf_index]
                natives.append(dict(id=f"{prefix}_exp_{i}_{j}", kind=leaf["kind"],
                                    input=leaf["input"], output=leaf["output"]))
                leaf_index += 1
            outputs[f"term{j}"] = m["terms"][offset]
        outputs["denominator"] = m["denominators"][i]
        for j in range(tk):
            outputs[f"probability{j}"] = m["probabilities"][i*tk+j]
        trace.add(f"{prefix}_row_{i}", f"Query {i}: allowed-only stable softmax in key order",
                  "max=Math.max(allowed scores); term[j]=allowed[j]?exp(score[j]-max):+0; denominator=fold(+0,terms); probability[j]=term[j]/denominator",
                  "The unchanged platform primitive prefers +0 on a mixed signed-zero maximum tie, exponentiates only allowed keys, adds all Tk terms from +0 and divides every term. Allowed shifted witnesses repeat its identical immutable subtraction; no extra exp is evaluated and forbidden shifts are absent.",
                  inputs, outputs)
    for i in range(tq):
        for j in range(tk):
            for d in range(2):
                offset = (i*tk+j)*2+d
                trace.add(f"{prefix}_weighted_{i}_{j}_{d}",
                          f"Query {i}, key {j}, value feature {d}: product then running sum",
                          "product=probability*value; sum=previous+product",
                          "Each output feature starts at literal +0 and visits every key in ascending order. A forbidden +0 probability still multiplies its actual value, so a negative value can produce a saved -0 product. No slot is skipped.",
                          dict(i=i, j=j, d=d, probabilityOffset=i*tk+j, valueOffset=2*j+d,
                               storageOffset=offset, outputOffset=2*i+d, allowed=int(allowed[i*tk+j]),
                               probability=m["probabilities"][i*tk+j], value=m["projected"]["V"][2*j+d],
                               previous=0.0 if j == 0 else m["partials"][offset-2]),
                          dict(product=m["products"][offset], sum=m["partials"][offset]))
    score_shape, score_axes = [1, 1, tq, tk], ["B", "H", "Tq", "Tk"]
    tensors = [
        _tensor(prefix+"_Raw", [17], ["RawField"], [state[key] for key in _FIELDS], "Captured raw17 in texts.rawFields order. mode/key0/key1/key2 are VALUE; thirteen source/gain fields are binary64 WORD, including -0."),
        _tensor(prefix+"_Query", [1, 2, 2], ["B", "QueryPosition", "D"], m["query"], "Unchanged raw query00,query01,query10,query11 words, including when inactive in encoder mode."),
        _tensor(prefix+"_Memory", [1, 3, 2], ["B", "MemoryPosition", "D"], m["memory"], "Unchanged raw memory00,memory01,memory10,memory11,memory20,memory21 words, including when inactive in decoder mode."),
        _tensor(prefix+"_KeyValidity", [3], ["KeySlot"], [state[key] for key in _KEYS], "Captured positional key bits for the selected K/V origin; key2 is validated but inactive in decoder mode. VALUE.", "int32"),
        _tensor(prefix+"_SourceOrigins", [2], ["SourceRole"], [qo, ko], "Q-source then K/V-source codes: query=0,memory=1. VALUE; equal numbers do not merge origins.", "int32"),
        _tensor(prefix+"_QuerySource", [1, tq, 2], ["B", "Tq", "D"], m["qsource"], "Q source WORD copies: memory in encoder mode, query in decoder/cross modes."),
        _tensor(prefix+"_KeyValueSource", [1, tk, 2], ["B", "Tk", "D"], m["kvsource"], "K/V source WORD copies: query in decoder mode, memory in encoder/cross modes."),
        _tensor(prefix+"_QuerySourceOffsets", [tq, 2], ["Tq", "D"], [qs+o for o in range(2*tq)], "Raw17 VALUE offsets for each Q-source coordinate, in row-major order.", "int32"),
        _tensor(prefix+"_KeyValueSourceOffsets", [tk, 2], ["Tk", "D"], [ks+o for o in range(2*tk)], "Raw17 VALUE offsets for each K/V-source coordinate, in row-major order.", "int32"),
        _tensor(prefix+"_WQ", [2, 2], ["D", "Dk"], m["weights"]["Q"], "Row-feature WQ=[[q,+0],[q,q]]: gain slots copy q WORD; structural zero is literal +0."),
        _tensor(prefix+"_WK", [2, 2], ["D", "Dk"], m["weights"]["K"], "Row-feature WK=[[k,+0],[+0,k]]: gain slots copy k WORD; structural zeros are literal +0."),
        _tensor(prefix+"_WV", [2, 2], ["D", "Dv"], m["weights"]["V"], "Row-feature WV=[[v,v],[+0,v]]: gain slots copy v WORD; structural zero is literal +0."),
        _tensor(prefix+"_QProducts", [tq, 2, 2], ["Tq", "Dk", "InputFeature"], m["projection_products"]["Q"], "Actual Q projection product0,product1 for each query row/output feature; direct sum without an initial +0."),
        _tensor(prefix+"_KProducts", [tk, 2, 2], ["Tk", "Dk", "InputFeature"], m["projection_products"]["K"], "Actual K projection product0,product1 for each key row/output feature; direct sum without an initial +0."),
        _tensor(prefix+"_VProducts", [tk, 2, 2], ["Tk", "Dv", "InputFeature"], m["projection_products"]["V"], "Actual V projection product0,product1 for each key row/output feature; direct sum without an initial +0."),
        _tensor(prefix+"_Q", [1, 1, tq, 2], ["B", "H", "Tq", "Dk"], m["projected"]["Q"], "Actual Q direct sums from the declared Q origin; singleton batch/head axes require no permutation."),
        _tensor(prefix+"_K", [1, 1, tk, 2], ["B", "H", "Tk", "Dk"], m["projected"]["K"], "Actual K direct sums from the declared K/V origin; source row j uses offset 2*j+d."),
        _tensor(prefix+"_V", [1, 1, tk, 2], ["B", "H", "Tk", "Dv"], m["projected"]["V"], "Actual V direct sums from the declared K/V origin; every row remains computed under padding."),
        _tensor(prefix+"_Divisor", [1], ["Scalar"], [m["divisor"]], "Actual single sqrt(2) output WORD, copied into every score division and the native ledger."),
        _tensor(prefix+"_ScoreProducts", [tq, tk, 2], ["Tq", "Tk", "Dk"], m["score_products"], "Actual score product0,product1 for every query/key pair, including forbidden pairs."),
        _tensor(prefix+"_Dots", score_shape, score_axes, m["dots"], "Direct product0+product1 WORD at offset i*Tk+j, without an initial +0."),
        _tensor(prefix+"_Scores", score_shape, score_axes, m["scores"], "Actual dot/divisor WORD for every query/key pair, including forbidden pairs; no shift or -Infinity sentinel."),
        _tensor(prefix+"_Allowed", score_shape, score_axes, allowed, "Boolean key eligibility: key[j] AND (mode!=decoder OR j<=i). Keys only; query rows are retained.", "bool"),
        _tensor(prefix+"_Maxima", [1, 1, tq], ["B", "H", "Tq"], m["maxima"], "Actual platform Math.max of allowed scores, including +0 preference on mixed-zero ties."),
        _tensor(prefix+"_Terms", score_shape, score_axes, m["terms"], "Actual platform exp outputs at allowed positions; forbidden positions are literal +0 with no exp call."),
        _tensor(prefix+"_Denominators", [1, 1, tq], ["B", "H", "Tq"], m["denominators"], "Actual platform Tk-ordered term sums from literal +0, copied without reassociation."),
        _tensor(prefix+"_Probabilities", score_shape, score_axes, m["probabilities"], "Actual platform term/denominator at every position; forbidden probabilities are +0."),
        _tensor(prefix+"_WeightedProducts", [tq, tk, 2], ["Tq", "Tk", "Dv"], m["products"], "Every actual P[i,j]*V[j,d] WORD at (i*Tk+j)*2+d; masked products can be -0."),
        _tensor(prefix+"_WeightedPartials", [tq, tk, 2], ["Tq", "Tk", "Dv"], m["partials"], "Actual updated sum after every product, with independent +0-initialized feature accumulators; traversal i,j,d."),
        _tensor(prefix+"_Output", [1, 1, tq, 2], ["B", "H", "Tq", "Dv"], m["output"], "Final saved +0-initialized, ascending-key weighted sums; no output projection, bias, residual or normalization."),
        _tensor(prefix+"_NativeArguments", [len(natives), 2], ["Native", "NativeField"], [word for leaf in natives for word in (leaf["input"], leaf["output"])], "Ordered actual native input,output WORD copies. Exp inputs functionally reconstruct the identical subtraction; exp outputs are actual platform terms. No extra native call in serialization."),
        _tensor(prefix+"_NativeKinds", [len(natives)], ["Native"], [0 if leaf["kind"] == "sqrt" else 1 for leaf in natives], "VALUE native kind codes in occurrence order: sqrt=0,exp=1; bind texts.nativeIds and texts.nativeKinds.", "int32"),
    ]
    mode_names = ["Encoder self-attention", "Decoder causal self-attention", "Cross-attention"]
    texts = dict(
        rawFields=list(_FIELDS), modeNames=mode_names, modeName=mode_names[state["mode"]],
        sourceNames=["query", "memory"], sourceRoles=["Q", "K/V"],
        querySource=m["q_origin"], keyValueSource=m["kv_origin"],
        inactiveFields=(list(_FIELDS[1:5]) if state["mode"] == 0 else list(_FIELDS[5:11])+["key2"] if state["mode"] == 1 else []),
        nativeIds=[leaf["id"] for leaf in natives], nativeKinds=[leaf["kind"] for leaf in natives],
        nativeFields=["input", "output"], projectionProductFields=["product0", "product1"], scoreProductFields=["product0", "product1"],
        scopePolicy="One hand-set attention sublayer with B=H=1 and D=Dk=Dv=2. No complete encoder/decoder block, output projection, residual, normalization, FFN, loss, training, generation or cache is computed.",
        sourcePolicy="Encoder Q/K/V use all three memory rows. Decoder Q/K/V use both query rows. Cross Q uses both query rows and K/V use all three memory rows. Numeric equality never changes source identity; all inactive raw fields remain editable, captured and validated.",
        maskPolicy="key0/key1/key2 are key-position validity for the selected K/V source. Encoder/cross allow each valid memory key for every query. Decoder intersects query-key validity with j<=i; key2 is inactive. Padding never deletes query rows. An empty row faults before any frame, projection or native call.",
        arithmeticPolicy="Compute all Q, then K, then V in row/feature order with two products and one direct sum. Compute one sqrt(2), all scores in i,j order, all softmax rows in i order, then every weighted product and partial sum in i,j,d order. Score division has no added +0. Output accumulators start +0 separately for each feature.",
        softmaxPolicy="The unchanged platform stableSoftmax computes allowed-only Math.max with +0 tie preference, actual allowed exp terms, forbidden literal +0 terms, a Tk-ordered denominator starting +0 and every term/denominator probability. Forbidden finite scores remain saved; forbidden shifts and native occurrences are absent.",
        nativePolicy="Occurrence order is one sqrt(2), then exp for allowed i,j pairs in row/key order. Each exp input repeats the same subtraction of the immutable score and actual maximum used by stableSoftmax: a functional witness, not physical call interception. Each exp output copies the actual term; serialization performs no extra exp.",
        wordPolicy="Thirteen raw source/gain fields, their source and weight copies, every arithmetic result and native argument/output use binary64 WORD including -0. mode, key bits, dimensions, origins, offsets, counts and native kind codes use VALUE; mask tensors use Boolean VALUE. Gain slots copy words directly and structural weight zeros are literal +0. Forbidden terms/probabilities are +0; weighted products retain their computed signs.",
        storagePolicy="All storage is row-major. Active source/output offset is 2*row+d, score offset is i*Tk+j, projection product offset is (row*2+d)*2+inputFeature and weighted product/partial offset is (i*Tk+j)*2+d. Raw offsets identify the separate raw17 origins. All tensors have at most four axes.",
        inactivePolicy=("The four query controls are inactive numerically but still captured and validated. Padded memory rows remain Q rows." if state["mode"] == 0 else "The six memory controls and key2 are inactive numerically but still captured and validated. key0 must be valid because query row0 cannot use a future key." if state["mode"] == 1 else "Both source streams and all three key bits are active. A memory key j>i remains eligible when its key bit is valid; no causal rule is applied across streams."))
    saved = _freeze(tensors)
    # Freeze children separately so output aliases the actual saved tensor object.
    return _support._FrozenDict(state=state, output=saved[29], natives=_freeze(natives),
                                tensors=saved, texts=_freeze(texts))


def derive_iv60(value):
    try:
        trace = variant_trace()
        evaluated = evaluate_variant(value, trace, "variant")
        state, output, natives, tensors = (evaluated[key] for key in ("state", "output", "natives", "tensors"))
        setup = trace.steps[0]["outputs"]
        tq, tk = setup["Tq"], setup["Tk"]
        exp_calls = sum(leaf["kind"] == "exp" for leaf in natives)
        summary = dict(mode=state["mode"], queryOrigin=setup["queryOrigin"], keyValueOrigin=setup["keyValueOrigin"],
                       Tq=tq, Tk=tk, allowedPairs=exp_calls, outputRows=output["shape"][2], outputFeatures=output["shape"][3],
                       sqrtCalls=sum(leaf["kind"] == "sqrt" for leaf in natives), expCalls=exp_calls,
                       nativeElementaryCalls=len(natives), frames=len(trace.steps)+1, tensorCount=len(tensors))
        for i in range(tq):
            for d in range(2):
                summary[f"output{i}{d}"] = output["values"][2*i+d]
        trace.add("finish", "Read the saved attention output for every query",
                  "output[i,d]=saved weighted sum after the last key; output length=Tq",
                  "Copy each actual output word and source-graph count after the complete sublayer. Source origin codes are query=0,memory=1. Counts describe this declared computation, not hardware timing, a full architecture or learned capability.",
                  dict(mode=state["mode"], Tq=tq, Tk=tk), summary)
        texts = dict(evaluated["texts"],
                     graphStages=["Raw query rows", "Raw memory rows", "Selected Q source", "Selected K/V source", "Q projection", "K projection", "V projection", "Every finite score", "Allowed key mask", "Stable attention probabilities", "Weighted-value output"],
                     graphTensorIds=["variant_Query", "variant_Memory", "variant_QuerySource", "variant_KeyValueSource", "variant_Q", "variant_K", "variant_V", "variant_Scores", "variant_Allowed", "variant_Probabilities", "variant_Output"],
                     tracePolicy="No wrapper frame precedes raw/prefix/all-row mask preflight. The first helper setup frame carries all raw17 fields. The unchanged decoderTrace factory captures finite operands once, checks nonempty unique IDs before operands and the 512 cap after operands, then saves detached frozen six-field frames. Every frame output appears as frameId_key in root outputs, without recomputing arithmetic.",
                     summaryPolicy="mode, origins, dimensions, allowed-pair/native/frame/tensor counts and output sizes are VALUE. output00,output01 and later row coordinates are unchanged output WORD copies. All frame-output aliases retain their source VALUE or WORD role. Origin codes are query=0,memory=1; native kind codes are sqrt=0,exp=1.",
                     validationPolicy="SOURCE IMPLEMENTATION ONLY. All tests, independent executable authority, canonical parity, typecheck, build, browser, accessibility and offline checks are UNRUN under the human FluxGeo hold. Public inventory adoption and validation belong to the owner; this record is not runtime acceptance.")
        outputs = dict(summary)
        for step in trace.steps:
            for key, word in step["outputs"].items():
                alias = step["id"]+"_"+key
                if alias in outputs:
                    raise RuntimeError("IV60 output aliases must be unique.")
                outputs[alias] = word
        return _freeze(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))
    except NumericalFault as fault:
        return _fault_record(fault)


def _fault_record(fault):
    return _freeze(dict(status="unavailable", code=fault.code, reason=fault.reason))


def _require(condition, reason):
    if not condition:
        raise AssertionError(reason)


def _explicit_checks_only():
    if not __debug__:
        raise RuntimeError("Explicit IV60 checks refuse Python -O.")


def _expect_fault(code, callback, reason=None):
    try:
        callback()
    except NumericalFault as fault:
        _require(fault.code == code, "Wrong numerical fault precedence.")
        if reason is not None:
            _require(fault.reason == reason, "Wrong numerical fault reason.")
        return
    raise AssertionError("Expected numerical fault was not raised.")


def _word(value):
    return float(value).hex()


def check_mechanism():
    _explicit_checks_only()
    for mode, tq, tk, leaf_count in ((0, 3, 3, 10), (1, 2, 2, 4), (2, 2, 3, 7)):
        m, stored = _scalar_first(dict(DEFAULT_IV60, mode=mode), "Mechanism")
        _require((m["tq"], m["tk"]) == (tq, tk), "Wrong rectangular axes.")
        _require(len(m["natives"]) == leaf_count, "Missing or fabricated native occurrence.")
        _require(len(m["scores"]) == tq*tk, "Forbidden score was skipped.")
        _require(len(m["products"]) == tq*tk*2, "Weighted slot was skipped.")
        _require(m["projected"]["Q"] == ([1.0, 0.0, 1.0, 1.0, 2.0, 1.0] if mode == 0
                                           else [1.0, 0.0, 1.0, 1.0]), "Wrong Q orientation.")
        for i in range(tq):
            for d in range(2):
                _require(_word(stored[0, i, d]) == _word(m["output"][2*i+d]), "Indexed storage changed a word.")
        expected_native_ids = ["Mechanism_sqrt2"] + [
            "Mechanism_softmax_" + str(i) + "_" + str(j) + "_exp"
            for i in range(tq) for j in range(tk) if m["allowed"][i][j]]
        _require([leaf["id"] for leaf in m["natives"]] == expected_native_ids, "Wrong native traversal.")
        native_by_id = {leaf["id"]: leaf for leaf in m["natives"]}
        for i in range(tq):
            for j in range(tk):
                offset = i*tk+j
                if m["allowed"][i][j]:
                    leaf = native_by_id["Mechanism_softmax_" + str(i) + "_" + str(j) + "_exp"]
                    _require(_word(leaf["input"]) == _word(m["shifts"][i][str(j)]), "Exp input copy mismatch.")
                    _require(_word(leaf["output"]) == _word(m["terms"][offset]), "Exp output copy mismatch.")
                else:
                    _require(str(j) not in m["shifts"][i], "Fabricated forbidden shift.")
                    _require(_word(m["terms"][offset]) == _word(0.0), "Forbidden term is not +0.")
                    _require(_word(m["probabilities"][offset]) == _word(0.0), "Forbidden probability is not +0.")
        # Direct contractions have two products then one addition, never +0 folds.
        ops = m["operations"]
        cursor = 0
        for name, rows in (("Q", tq), ("K", tk), ("V", tk)):
            for i in range(rows):
                for d in range(2):
                    label = "Mechanism_" + name + "_" + str(i) + "_" + str(d)
                    _require([op["id"] for op in ops[cursor:cursor+3]] ==
                             [label+"_p0", label+"_p1", label+"_sum"], "Projection order changed.")
                    cursor += 3
        _require(ops[cursor]["id"] == "Mechanism_sqrt2", "sqrt traversal changed.")
        cursor += 1
        for i in range(tq):
            for j in range(tk):
                label = "Mechanism_score_" + str(i) + "_" + str(j)
                _require([op["id"] for op in ops[cursor:cursor+4]] ==
                         [label+"_p0", label+"_p1", label+"_sum", label+"_scale"], "Score order changed.")
                cursor += 4
        weighted_ids = []
        for i in range(tq):
            for j in range(tk):
                for d in range(2):
                    label = "Mechanism_weighted_"+str(i)+"_"+str(j)+"_"+str(d)
                    weighted_ids.extend((label+"_product", label+"_sum"))
        _require([op["id"] for op in ops[-len(weighted_ids):]] == weighted_ids, "Weighted i,j,d order changed.")
    decoder, _ = _scalar_first(dict(DEFAULT_IV60, mode=1), "DecoderAnchor")
    _require(decoder["output"] == [1.0, 1.0, 0.5, 1.0], "Manual decoder anchor failed.")
    padded, _ = _scalar_first(dict(DEFAULT_IV60, key1=0), "PaddingAnchor")
    _require(padded["probabilities"][:3] == [0.5, 0.0, 0.5], "Manual padding weights failed.")
    _require(padded["output"][:2] == [1.0, 1.5], "Manual padding output failed.")
    for mode in (0, 2):
        only_last, _ = _scalar_first(dict(DEFAULT_IV60, mode=mode, key0=0, key1=0), "OnlyLast")
        _require(only_last["output"] == [1.0, 2.0]*only_last["tq"], "Single memory key anchor failed.")
    negative, _ = _scalar_first(dict(DEFAULT_IV60, query00=-0.0, query01=-0.0, q=1), "DirectZero")
    _require(_word(negative["projected"]["Q"][0]) == _word(-0.0), "Inserted initial +0 in projection.")
    negative, _ = _scalar_first(dict(DEFAULT_IV60, q=-0.0, k=-0.0, v=-0.0), "GainZero")
    for name, gain_slots, zero_slots in (("Q", (0, 2, 3), (1,)), ("K", (0, 3), (1, 2)),
                                        ("V", (0, 1, 3), (2,))):
        _require(all(_word(negative["weights"][name][i]) == _word(-0.0) for i in gain_slots), "Gain word erased.")
        _require(all(_word(negative["weights"][name][i]) == _word(0.0) for i in zero_slots), "Structural zero inherited gain sign.")
    _require(_word(_max_word(-0.0, 0.0)) == _word(0.0), "Math.max mixed-zero tie failed.")
    _require(_word(_max_word(0.0, -0.0)) == _word(0.0), "Math.max reverse mixed-zero tie failed.")
    _require(_word(_max_word(-0.0, -0.0)) == _word(-0.0), "Math.max negative-zero tie failed.")
    signed, _ = _scalar_first(dict(DEFAULT_IV60, memory11=-1, key1=0), "MaskedNegative")
    _require(_word(signed["products"][3]) == _word(-0.0), "Forbidden weighted product sign erased.")
    for mode in (1, 2):
        before, _ = _scalar_first(dict(DEFAULT_IV60, mode=mode), "Origin")
        after, _ = _scalar_first(dict(DEFAULT_IV60, mode=mode, query10=1), "Origin")
        _require(before["output"][:2] == after["output"][:2], "Later query affected earlier output.")
    before, _ = _scalar_first(DEFAULT_IV60, "MemoryOrigin")
    after, _ = _scalar_first(dict(DEFAULT_IV60, memory20=2), "MemoryOrigin")
    _require(before["projected"]["Q"] == after["projected"]["Q"], "Memory edit changed cross Q.")
    _require(before["output"][:2] != after["output"][:2], "Cross memory j>i was incorrectly causal.")


def check_boundaries():
    _explicit_checks_only()
    class Hostile(dict):
        def __getitem__(self, key):
            raise AssertionError("Untrusted descriptor was invoked.")
    _expect_fault("INVALID_INPUT", lambda: variant_state(Hostile(DEFAULT_IV60)))
    _expect_fault("INVALID_INPUT", lambda: variant_state(dict(DEFAULT_IV60, extra=1)))
    _expect_fault("NONFINITE", lambda: variant_state(dict(DEFAULT_IV60, mode=9, memory21=math.nan)))
    _expect_fault("NONFINITE", lambda: variant_state(dict(DEFAULT_IV60, query00=True)))
    _expect_fault("INVALID_INPUT", lambda: variant_state(dict(DEFAULT_IV60, memory21=10**400)))
    _expect_fault("INVALID_INPUT", lambda: variant_state(dict(DEFAULT_IV60, mode=1, key2=2)))
    _expect_fault("INVALID_INPUT", lambda: _scalar_first(dict(DEFAULT_IV60, mode=1, key0=0), "1bad"))
    _expect_fault("FULLY_MASKED_ROW", lambda: _scalar_first(dict(DEFAULT_IV60, mode=1, key0=0), "Valid"), _EMPTY_REASON)
    _expect_fault("FULLY_MASKED_ROW", lambda: _scalar_first(dict(DEFAULT_IV60, key0=0, key1=0, key2=0), "Valid"), _EMPTY_REASON)
    state = variant_state(dict(DEFAULT_IV60, mode=-0.0, key0=-0.0, q=-0.0))
    _require(state["mode"] == 0 and state["key0"] == 0, "VALUE zeros rejected.")
    _require(_word(state["q"]) == _word(-0.0), "WORD zero erased.")
    state = variant_state(DEFAULT_IV60)
    _require(state is not DEFAULT_IV60, "State was not detached.")
    try:
        state["q"] = 0
    except TypeError:
        pass
    else:
        raise AssertionError("State is mutable.")
    collector = variant_trace()
    collector.add("Existing", "Existing", "x=x", "Trusted existing frame", {"x": 1}, {"x": 1})
    before = _freeze(dict(outputs=collector.outputs, steps=collector.steps, ids=sorted(collector._ids)))
    _expect_fault("FULLY_MASKED_ROW", lambda: evaluate_variant(dict(DEFAULT_IV60, mode=1, key0=0), collector, "Valid"), _EMPTY_REASON)
    after = _freeze(dict(outputs=collector.outputs, steps=collector.steps, ids=sorted(collector._ids)))
    _require(before == after, "Empty-row preflight mutated existing collector.")
    marker = RuntimeError("Unknown identity")
    original = _ScalarGraph.native
    def fail_native(self, identifier, kind, argument):
        raise marker
    _ScalarGraph.native = fail_native
    try:
        _expect_fault("FULLY_MASKED_ROW", lambda: _scalar_first(dict(DEFAULT_IV60, mode=1, key0=0), "Valid"))
        try:
            _scalar_first(DEFAULT_IV60, "Unknown")
        except RuntimeError as error:
            _require(error is marker, "Unknown exception identity replaced.")
        else:
            raise AssertionError("Native exception was swallowed.")
    finally:
        _ScalarGraph.native = original


def check_closure():
    _explicit_checks_only()
    _require(Path(_support.__file__).resolve() == Path(__file__).resolve().with_name("decoder_reference.py"),
             "Support escaped same-folder closure.")
    _require(_load_support() is _support, "Support loader identity changed.")
    _require(NumericalFault is _support.NumericalFault, "Fault identity changed.")
    _require(variant_trace is _support.decoder_trace, "Collector identity changed.")
    _require(_freeze is _support._freeze, "Frozen record identity changed.")
    _require(_capture_record is _support._capture_record and _prefix is _support._prefix,
             "Generic boundary identity changed.")
    _require(sys.modules.get("_book_iv_p15_decoder_reference") is _support, "Support cached key changed.")
    _require(NumericalFault.__module__ == _support.__name__ and
             variant_trace.__module__ == _support.__name__ and
             variant_trace.__code__ is _support.decoder_trace.__code__, "Generic declaring module/code changed.")
    _require(type(variant_trace()) is _support._PublicTrace, "Generic collector class identity changed.")
    for function, arity in ((_load_support, 0), (variant_state, 1), (_preflight, 2), (_finite, 2),
                             (_ScalarGraph.__init__, 1), (_ScalarGraph.binary, 5), (_ScalarGraph.native, 4),
                             (_max_word, 2), (_scalar_first, 2), (evaluate_variant, 3), (_tensor, 6),
                             (_bind_variant, 3), (derive_iv60, 1), (_fault_record, 1), (_require, 2),
                             (_explicit_checks_only, 0), (_expect_fault, 3), (_word, 1), (_same, 2),
                             (check_mechanism, 0), (check_boundaries, 0), (check_closure, 0),
                             (check_public_binding, 0), (check_copies, 0), (check_capture_callbacks, 0)):
        _require(function.__module__ == __name__ and function.__code__.co_argcount == arity and
                 Path(function.__code__.co_filename).resolve() == Path(__file__).resolve(),
                 "Local declaration/code identity changed.")


def _same(actual, expected):
    """Explicit-check comparison of complete ordered records and binary64 copies."""
    if type(expected) in (dict, _support._FrozenDict):
        _require(type(actual) in (dict, _support._FrozenDict) and tuple(actual) == tuple(expected),
                 "Ordered record keys differ.")
        for key in expected:
            _same(actual[key], expected[key])
    elif type(expected) in (list, tuple, _support._FrozenList):
        _require(type(actual) in (list, tuple, _support._FrozenList) and len(actual) == len(expected),
                 "Array shape differs.")
        for left, right in zip(actual, expected):
            _same(left, right)
    elif type(expected) is float:
        _require(type(actual) in (int, float) and (type(actual) is int or math.isfinite(actual)) and
                 -1.7976931348623157e308 <= actual <= 1.7976931348623157e308 and
                 _word(actual) == _word(expected), "WORD copy differs.")
    else:
        _require(type(actual) is type(expected) and actual == expected, "Literal/VALUE differs.")


def check_public_binding():
    _explicit_checks_only()
    tensor_names = ("Raw", "Query", "Memory", "KeyValidity", "SourceOrigins", "QuerySource",
                    "KeyValueSource", "QuerySourceOffsets", "KeyValueSourceOffsets", "WQ", "WK", "WV",
                    "QProducts", "KProducts", "VProducts", "Q", "K", "V", "Divisor", "ScoreProducts",
                    "Dots", "Scores", "Allowed", "Maxima", "Terms", "Denominators", "Probabilities",
                    "WeightedProducts", "WeightedPartials", "Output", "NativeArguments", "NativeKinds")
    text_names = ("rawFields", "modeNames", "modeName", "sourceNames", "sourceRoles", "querySource",
                  "keyValueSource", "inactiveFields", "nativeIds", "nativeKinds", "nativeFields",
                  "projectionProductFields", "scoreProductFields", "scopePolicy", "sourcePolicy", "maskPolicy",
                  "arithmeticPolicy", "softmaxPolicy", "nativePolicy", "wordPolicy", "storagePolicy", "inactivePolicy",
                  "graphStages", "graphTensorIds", "tracePolicy", "summaryPolicy", "validationPolicy")
    for mode in (0, 1, 2):
        for bits in ((0, 0, 0), (0, 0, 1), (0, 1, 0), (0, 1, 1),
                     (1, 0, 0), (1, 0, 1), (1, 1, 0), (1, 1, 1)):
            value = dict(DEFAULT_IV60, mode=mode, key0=bits[0], key1=bits[1], key2=bits[2])
            root = derive_iv60(value)
            if (mode == 1 and bits[0] == 0) or not any(bits):
                _same(root, dict(status="unavailable", code="FULLY_MASKED_ROW", reason=_EMPTY_REASON))
                continue
            tq, tk = (3 if mode == 0 else 2), (2 if mode == 1 else 3)
            allowed_pairs = (2+bits[1] if mode == 1 else tq*sum(bits))
            frame_count = 3+3*tq+4*tk+3*tq*tk
            aliases = 28+8*tq+12*tk+10*tq*tk+allowed_pairs
            summary_count = 13+2*tq
            _require(tuple(root) == ("status", "outputs", "steps", "tensors", "texts") and root["status"] == "defined",
                     "Defined root schema differs.")
            _require(len(root["steps"]) == frame_count and len(root["tensors"]) == 32 and
                     len(root["outputs"]) == aliases+2*summary_count, "Mode/padding inventory differs.")
            _same([tensor["id"] for tensor in root["tensors"]], ["variant_"+name for name in tensor_names])
            _require(tuple(root["texts"]) == text_names, "Ordered text inventory differs.")
            _require(root["outputs"]["nativeElementaryCalls"] == 1+allowed_pairs, "Native cardinality differs.")
            cells = 0
            for index, tensor in enumerate(root["tensors"]):
                _require(tuple(tensor) == ("id", "shape", "axes", "dtype", "values", "provenance", "precision"),
                         "Tensor schema differs.")
                expected_dtype = "bool" if index == 22 else "int32" if index in (3, 4, 7, 8, 31) else "float64"
                _require(tensor["dtype"] == expected_dtype and tensor["precision"] == (8 if expected_dtype == "float64" else 0),
                         "Tensor dtype/precision differs.")
                size = 1
                for dimension in tensor["shape"]:
                    size *= dimension
                _require(1 <= len(tensor["shape"]) <= 4 and len(tensor["axes"]) == len(tensor["shape"]) and
                         len(set(tensor["axes"])) == len(tensor["axes"]) and len(tensor["values"]) == size,
                         "Tensor shape/axes/storage differ.")
                cells += size
            _require(cells == 45+14*tq+16*tk+11*tq*tk+3*(1+allowed_pairs), "Mode/padding cell inventory differs.")
            expected_aliases = dict(root["steps"][-1]["outputs"])
            for step in root["steps"]:
                _require(tuple(step) == ("id", "label", "equation", "explanation", "inputs", "outputs"), "Frame schema differs.")
                for key, word in step["outputs"].items():
                    expected_aliases[step["id"]+"_"+key] = word
            _same(root["outputs"], expected_aliases)
            _require(root["steps"][0]["id"] == "variant_setup" and root["steps"][-1]["id"] == "finish",
                     "Wrapper inserted an early frame.")
            _require(tuple(root["steps"][0]["inputs"]) == _FIELDS, "Raw declared capture order differs.")
            for i in range(tq):
                for d in range(2):
                    _same(root["outputs"][f"output{i}{d}"], root["tensors"][29]["values"][2*i+d])
                    _same(root["outputs"][f"finish_output{i}{d}"], root["tensors"][29]["values"][2*i+d])
    state_input = dict(DEFAULT_IV60)
    state = variant_state(state_input)
    state_input["q"] = 0
    _require(state["q"] == 1.0 and state is not DEFAULT_IV60, "State capture is not detached.")
    trace = variant_trace()
    helper = evaluate_variant(DEFAULT_IV60, trace, "Alias")
    _require(tuple(helper) == ("state", "output", "natives", "tensors", "texts") and
             helper["output"] is helper["tensors"][29], "Helper output alias/order differs.")
    for target, key, value in ((helper, "output", None), (helper["output"], "precision", 0),
                               (helper["output"]["values"], 0, 99), (helper["state"], "q", 0),
                               (trace.steps[0]["outputs"], "q", 0)):
        try:
            target[key] = value
        except TypeError:
            pass
        else:
            raise AssertionError("Public snapshot is mutable.")
    _expect_fault("INVALID_INPUT", lambda: evaluate_variant(DEFAULT_IV60, variant_trace(), "1bad"))
    _expect_fault("INVALID_INPUT", lambda: variant_state(dict(DEFAULT_IV60, mode=0.5)),
                  "mode must be an integer in {0,1,2}.")
    _expect_fault("NONFINITE", lambda: variant_state(dict(DEFAULT_IV60, mode=9, memory21=math.nan)),
                  "state.memory21 must be an actual finite number.")
    _same(derive_iv60({}), dict(status="unavailable", code="INVALID_INPUT",
                               reason="state must have exactly "+", ".join(_FIELDS)+" as own fields."))


def check_copies():
    _explicit_checks_only()
    for mode in (0, 1, 2):
        for key1 in (0, 1):
            m, _ = _scalar_first(dict(DEFAULT_IV60, mode=mode, key1=key1,
                                      query00=-0.0, q=-0.0, v=-1), "Copies")
            trace = variant_trace()
            helper = _bind_variant(m, trace, "Copies")
            tq, tk = m["tq"], m["tk"]
            tensor_sources = ([m["state"][key] for key in _FIELDS], m["query"], m["memory"],
                              [m["state"][key] for key in _KEYS],
                              [1 if m["q_origin"] == "memory" else 0, 1 if m["kv_origin"] == "memory" else 0],
                              m["qsource"], m["kvsource"],
                              [(5 if mode == 0 else 1)+i for i in range(2*tq)],
                              [(1 if mode == 1 else 5)+i for i in range(2*tk)],
                              m["weights"]["Q"], m["weights"]["K"], m["weights"]["V"],
                              m["projection_products"]["Q"], m["projection_products"]["K"], m["projection_products"]["V"],
                              m["projected"]["Q"], m["projected"]["K"], m["projected"]["V"], [m["divisor"]],
                              m["score_products"], m["dots"], m["scores"],
                              [keep for row in m["allowed"] for keep in row], m["maxima"], m["terms"],
                              m["denominators"], m["probabilities"], m["products"], m["partials"], m["output"],
                              [word for leaf in m["natives"] for word in (leaf["input"], leaf["output"])],
                              [0 if leaf["kind"] == "sqrt" else 1 for leaf in m["natives"]))
            for tensor, expected in zip(helper["tensors"], tensor_sources):
                _same(tensor["values"], expected)
            _same(helper["state"], m["state"])
            _same(trace.steps[0]["inputs"], m["state"])
            _same({key: trace.steps[0]["outputs"][key] for key in _FIELDS}, m["state"])
            by_id = {step["id"]: step for step in trace.steps}
            for name, source, rows in (("Q", m["qsource"], tq), ("K", m["kvsource"], tk), ("V", m["kvsource"], tk)):
                for i in range(rows):
                    for d in range(2):
                        frame = by_id[f"Copies_project_{name}_{i}_{d}"]
                        offset = 2*i+d
                        _same([frame["inputs"][key] for key in ("x0", "x1", "w0", "w1")],
                              [source[2*i], source[2*i+1], m["weights"][name][d], m["weights"][name][2+d]])
                        _same(list(frame["outputs"].values()),
                              [m["projection_products"][name][2*offset], m["projection_products"][name][2*offset+1],
                               m["projected"][name][offset]])
            _same(by_id["Copies_scale"]["outputs"]["divisor"], m["divisor"])
            leaf_index = 1
            _same(helper["natives"][0], dict(id="Copies_sqrt", kind="sqrt", input=m["natives"][0]["input"],
                                            output=m["natives"][0]["output"]))
            for i in range(tq):
                row = by_id[f"Copies_row_{i}"]
                _same(row["outputs"]["max"], m["maxima"][i])
                _same(row["outputs"]["denominator"], m["denominators"][i])
                for j in range(tk):
                    offset = i*tk+j
                    score = by_id[f"Copies_score_{i}_{j}"]
                    _same([score["inputs"][key] for key in ("q0", "q1", "k0", "k1", "divisor")],
                          [m["projected"]["Q"][2*i], m["projected"]["Q"][2*i+1],
                           m["projected"]["K"][2*j], m["projected"]["K"][2*j+1], m["divisor"]])
                    _same(list(score["outputs"].values()), [m["score_products"][2*offset],
                          m["score_products"][2*offset+1], m["dots"][offset], m["scores"][offset]])
                    _same(row["inputs"][f"score{j}"], m["scores"][offset])
                    _same(row["outputs"][f"term{j}"], m["terms"][offset])
                    _same(row["outputs"][f"probability{j}"], m["probabilities"][offset])
                    if m["allowed"][i][j]:
                        _same(row["outputs"][f"shifted{j}"], m["shifts"][i][str(j)])
                        leaf = helper["natives"][leaf_index]
                        _same(leaf, dict(id=f"Copies_exp_{i}_{j}", kind="exp", input=m["natives"][leaf_index]["input"],
                                         output=m["natives"][leaf_index]["output"]))
                        _same(leaf["input"], row["outputs"][f"shifted{j}"])
                        _same(leaf["output"], row["outputs"][f"term{j}"])
                        leaf_index += 1
                    else:
                        _require(f"shifted{j}" not in row["outputs"], "Forbidden shifted copy fabricated.")
                    for d in range(2):
                        pos = 2*offset+d
                        weighted = by_id[f"Copies_weighted_{i}_{j}_{d}"]
                        _same([weighted["inputs"][key] for key in ("probability", "value", "previous")],
                              [m["probabilities"][offset], m["projected"]["V"][2*j+d],
                               0.0 if j == 0 else m["partials"][pos-2]])
                        _same(list(weighted["outputs"].values()), [m["products"][pos], m["partials"][pos]])
            _require(leaf_index == len(helper["natives"]), "Native occurrence missing or duplicated.")
            aliases = {step["id"]+"_"+key: word for step in trace.steps for key, word in step["outputs"].items()}
            _same(trace.outputs, aliases)
            for key, expected in zip(("nativeIds", "nativeKinds"),
                                     ([leaf["id"] for leaf in helper["natives"]], [leaf["kind"] for leaf in helper["natives"]])):
                _same(helper["texts"][key], expected)
    # E's independent mixed-zero case binds own arguments, not only probabilities.
    trace = variant_trace()
    helper = evaluate_variant(dict(DEFAULT_IV60, query00=-0.0, query01=-0.0, memory10=0, memory11=-1), trace, "Mixed")
    _same(helper["tensors"][15]["values"][:2], [-0.0, -0.0])
    _same(helper["tensors"][21]["values"][:3], [-0.0, 0.0, -0.0])
    _same(helper["tensors"][23]["values"][0], 0.0)
    row = next(step for step in trace.steps if step["id"] == "Mixed_row_0")
    _same([row["outputs"][f"shifted{j}"] for j in range(3)], [-0.0, 0.0, -0.0])
    _same([leaf["input"] for leaf in helper["natives"][1:4]], [-0.0, 0.0, -0.0])
    _same([leaf["output"] for leaf in helper["natives"][1:4]], [1.0, 1.0, 1.0])
    _same(helper["tensors"][30]["values"][2:8], [-0.0, 1.0, 0.0, 1.0, -0.0, 1.0])


def check_capture_callbacks():
    _explicit_checks_only()
    original_first, original_binary, original_native = _scalar_first, _ScalarGraph.binary, _ScalarGraph.native
    captured, visits = [], []
    marker = RuntimeError("Observer identity")
    def capture(value, prefix):
        saved = original_first(value, prefix)
        captured.append(saved)
        return saved
    def native(self, identifier, kind, argument):
        visits.append(identifier)
        return original_native(self, identifier, kind, argument)
    def forbidden(*args):
        raise AssertionError("Serialization performed scalar/native arithmetic.")
    class Observer:
        def __init__(self):
            self.trace = variant_trace()
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            _require(len(captured) == 1 and len(visits) == 7, "Callback preceded complete private capture.")
            return self.trace.add(identifier, label, equation, explanation, inputs, outputs)
    class FailingObserver:
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            raise marker
    globals()["_scalar_first"] = capture
    _ScalarGraph.native = native
    try:
        observer = Observer()
        actual = evaluate_variant(DEFAULT_IV60, observer, "Observe")
        _require(len(captured) == 1 and len(visits) == 7, "Private capture or native occurrence repeated.")
        _ScalarGraph.binary, _ScalarGraph.native = forbidden, forbidden
        again_trace = variant_trace()
        again = _bind_variant(captured[0][0], again_trace, "Observe")
        _same(actual, again)
        _same(observer.trace.steps, again_trace.steps)
        _same(observer.trace.outputs, again_trace.outputs)
        _ScalarGraph.binary, _ScalarGraph.native = original_binary, original_native
        root_saved = original_first(DEFAULT_IV60, "variant")
        root_calls = []
        def saved_root(value, prefix):
            _require(value is DEFAULT_IV60 and prefix == "variant", "Root capture call changed.")
            root_calls.append(prefix)
            return root_saved
        globals()["_scalar_first"] = saved_root
        _ScalarGraph.binary, _ScalarGraph.native = forbidden, forbidden
        root = derive_iv60(DEFAULT_IV60)
        _require(root_calls == ["variant"] and root["status"] == "defined", "Root recaptured or failed.")
        _same(root["tensors"][29]["values"], root_saved[0]["output"])
        _same(root["tensors"][30]["values"],
              [word for leaf in root_saved[0]["natives"] for word in (leaf["input"], leaf["output"])])
        globals()["_scalar_first"] = capture
        _ScalarGraph.binary, _ScalarGraph.native = original_binary, original_native
        try:
            evaluate_variant(DEFAULT_IV60, FailingObserver(), "ObserverFailure")
        except RuntimeError as error:
            _require(error is marker, "Unknown observer error identity changed.")
        else:
            raise AssertionError("Observer error swallowed.")
    finally:
        globals()["_scalar_first"] = original_first
        _ScalarGraph.binary, _ScalarGraph.native = original_binary, original_native
    class Items:
        def __init__(self):
            self.visits = 0
        def items(self):
            self.visits += 1
            return [("2", -0.0), ("0", 1.0), ("named", 2.0)]
    inputs, outputs = Items(), Items()
    trace = variant_trace()
    trace.add("Once", "Once", "x=x", "Trusted once-items", inputs, outputs)
    _require(inputs.visits == outputs.visits == 1, "Collector reread trusted operands.")
    _require(tuple(trace.steps[0]["inputs"]) == ("0", "2", "named"), "Canonical index order changed.")
    _same(trace.outputs["Once_2"], -0.0)
    _expect_fault("INVALID_INPUT", lambda: trace.add("Once", "", "", "", None, None),
                  "Trace IDs must be nonempty and unique.")
    _expect_fault("NONFINITE", lambda: trace.add("Bad", "", "", "", {"x": math.nan}, {}),
                  "Bad.inputs.x must be an actual finite number.")
    _require("Bad" not in trace._ids and len(trace.steps) == 1, "Failing frame partially committed.")
    capped = variant_trace()
    for i in range(512):
        capped.add("Cap"+str(i), "", "", "", {}, {})
    _expect_fault("NONFINITE", lambda: capped.add("Beyond", "", "", "", {"x": math.nan}, {}))
    _expect_fault("UNSUPPORTED_SIZE", lambda: capped.add("Beyond", "", "", "", {}, {}),
                  "At most 512 operations are supported.")
    _require("Beyond" not in capped._ids and len(capped.steps) == 512, "Cap failure committed a frame.")
    proto = variant_trace()
    proto.add("_", "", "", "", {}, {"proto__": -0.0, "kept": 1.0})
    _require("__proto__" not in proto.outputs and tuple(proto.steps[0]["outputs"]) == ("proto__", "kept"),
             "Inherited setter alias omission changed.")
    _same(proto.steps[0]["outputs"]["proto__"], -0.0)
    class ThrowingItems:
        def items(self):
            raise marker
    try:
        proto.add("Unknown", "", "", "", ThrowingItems(), {})
    except RuntimeError as error:
        _require(error is marker and "Unknown" not in proto._ids, "Trusted observer error changed/committed.")
    else:
        raise AssertionError("Unknown operand observer error swallowed.")
    def fail_public_native(self, identifier, kind, argument):
        raise marker
    _ScalarGraph.native = fail_public_native
    try:
        try:
            derive_iv60(DEFAULT_IV60)
        except RuntimeError as error:
            _require(error is marker, "Root replaced unknown native error.")
        else:
            raise AssertionError("Root swallowed unknown native error.")
    finally:
        _ScalarGraph.native = original_native
