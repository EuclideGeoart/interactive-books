"""IV61 independent scalar graph with the owner-adopted public binding.

Source only: every check is UNRUN. Independent FIRST preceded producer reads.
Observer callbacks replay immutable captures AFTER the entire scalar graph.
"""
import importlib.util
import math
from pathlib import Path
import sys
from types import MappingProxyType, ModuleType


def _load_support():
    """Load only the adjacent generic support, with exact cache identity."""
    path = Path(__file__).resolve().with_name("decoder_reference.py")
    name = "_book_iv_p15_grouped_decoder_support"
    if name in sys.modules:
        cached = sys.modules[name]
        if (type(cached) is not ModuleType or
                Path(getattr(cached, "__file__", "")).resolve() != path or
                getattr(getattr(cached, "__spec__", None), "origin", None) != str(path)):
            raise ImportError("IV61 generic support cache has an unexpected file identity.")
        return cached
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load adjacent decoder_reference.py.")
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    global _owned_support
    _owned_support = module
    try:
        spec.loader.exec_module(module)
        if (sys.modules.get(name) is not module or
                Path(getattr(module, "__file__", "")).resolve() != path or
                getattr(getattr(module, "__spec__", None), "origin", None) != str(path)):
            raise ImportError("IV61 generic support cache identity changed while loading.")
    except BaseException:
        if sys.modules.get(name) is module:
            sys.modules.pop(name)
        raise
    return module


_support = _load_support()
NumericalFault = _support.NumericalFault
_freeze = _support._freeze
_finite = _support._finite
_prefix = _support._prefix
_numeric = _support._numeric
# Exact factory alias, not a wrapper and never a decoder task invocation.
group_trace = _support.decoder_trace
_FIELDS = ("Hq", "Hkv", "elementBytes", "q0", "q1", "q2", "q3",
           "k0", "k1", "k2", "k3", "v0", "v1", "v2", "v3", "key0", "key1")
_CHOICES = ("Hq", "Hkv", "elementBytes", "key0", "key1")
_DEFAULT_RAW = _freeze(dict(zip(_FIELDS, (4, 2, 2, 1.0, 1.0, 1.0, 1.0,
                                           1.0, 1.0, 1.0, 1.0,
                                           1.0, 1.0, 1.0, 1.0, 1, 1))))
_X = (1.0, 0.0, 0.0, 1.0)
_WQ = ((1.0, 0.0, 1.0, 0.0), (0.0, 1.0, 0.0, 1.0),
       (1.0, 1.0, 1.0, 1.0), (1.0, -1.0, 1.0, -1.0))
_WK = ((1.0, 0.0, 0.0, 1.0), (1.0, 1.0, 1.0, -1.0),
       (1.0, 0.0, -1.0, 1.0), (0.0, 1.0, 1.0, 0.0))
_WV = ((1.0, 0.0, 0.0, 1.0), (2.0, 0.0, 0.0, 2.0),
       (1.0, 2.0, 2.0, -1.0), (-1.0, 1.0, 1.0, 1.0))



def _capture_state(value):
    """Private raw17 capture: all fields, all finite, domains in order, pairing."""
    if type(value) not in (dict, _support._FrozenDict):
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    keys = tuple(value)
    if (len(keys) != len(_FIELDS) or any(type(key) is not str for key in keys)
            or set(keys) != set(_FIELDS)):
        raise NumericalFault("INVALID_INPUT", "state must have exactly " + ", ".join(_FIELDS) + " as own fields.")
    captured = {key: value[key] for key in _FIELDS}
    for key in _FIELDS:
        _numeric(captured[key], "state." + key)
    for key in _FIELDS:
        item = captured[key]
        if key in ("Hq", "Hkv"):
            valid = 1 <= item <= 4 and int(item) == item
            reason = key + " must be an integer from 1 to 4."
        elif key == "elementBytes":
            valid = item in (2, 4, 8)
            reason = "elementBytes must be exactly 2, 4 or 8."
        elif key in ("key0", "key1"):
            valid = item in (0, 1)
            reason = key + " must be an integer from 0 to 1."
        else:
            valid = -1 <= item <= 1
            reason = key + " must be between -1 and 1."
        if not valid:
            raise NumericalFault("INVALID_INPUT", reason)
    if captured["Hkv"] > captured["Hq"] or captured["Hq"] % captured["Hkv"] != 0:
        raise NumericalFault("INVALID_INPUT", "Hq must be divisible by Hkv, with Hkv no greater than Hq.")
    return _freeze({key: float(captured[key]) for key in _FIELDS})


class _Capture:
    """Private scalar captures, deliberately independent of public frame metadata."""
    def __init__(self):
        self.steps = []
        self.natives = []
        self.ids = set()

    def add(self, identifier, inputs, outputs):
        if identifier in self.ids:
            raise NumericalFault("INVALID_INPUT", "Duplicate private capture ID.")
        for record in (inputs, outputs):
            for key, value in record.items():
                _finite(value, identifier + "/" + key)
        self.ids.add(identifier)
        self.steps.append(_freeze(dict(id=identifier, inputs=inputs, outputs=outputs)))

    def leaf(self, identifier, kind, argument):
        _finite(argument, identifier)
        if kind == "sqrt":
            if argument != 2.0:
                raise NumericalFault("INVALID_INPUT", "IV61 sqrt argument must be two.")
            result = _finite(math.sqrt(argument), identifier)
        elif kind == "exp" and -4.0 <= argument <= 0.0:
            result = _finite(math.exp(argument), identifier)
        else:
            raise NumericalFault("INVALID_INPUT", "IV61 native argument is outside the signed scope.")
        if result <= 0.0 or any(item["id"] == identifier for item in self.natives):
            raise NumericalFault("INVALID_INPUT", "Invalid or duplicate IV61 native leaf.")
        self.natives.append(_freeze(dict(id=identifier, kind=kind, input=argument, output=result)))
        return result


def _project(bank, gains, count, capture, prefix):
    result = []
    for head in range(count):
        for i in range(2):
            for d in range(2):
                x0, x1 = _X[2*i], _X[2*i+1]
                w0, w1 = bank[head][d], bank[head][2+d]
                p0 = _finite(x0 * w0, "projection product0")
                p1 = _finite(x1 * w1, "projection product1")
                unscaled = _finite(p0 + p1, "direct projection sum")
                scaled = _finite(unscaled * gains[head], "post-projection gain")
                capture.add(f"{prefix}_{head}_{i}_{d}",
                            dict(x0=x0, x1=x1, w0=w0, w1=w1, gain=gains[head]),
                            dict(product0=p0, product1=p1, unscaled=unscaled, scaled=scaled))
                result.append(scaled)
    return result


def _store_heads(values, count):
    """Indexed float64 storage only; no NumPy numerical contraction or reduction."""
    stored = _support.np.empty((1, count, 2, 2), dtype=_support.np.float64)
    for h in range(count):
        for i in range(2):
            for d in range(2):
                stored[0, h, i, d] = values[(h*2+i)*2+d]
    stored.flags.writeable = False
    return stored


def _scalar_graph(value, prefix):
    """Independent ordered graph; no trusted observer is invoked during arithmetic."""
    state = _capture_state(value)
    _prefix(prefix)
    Hq, Hkv = int(state["Hq"]), int(state["Hkv"])
    allowed = []
    for h in range(Hq):
        for i in range(2):
            row = [state[f"key{j}"] == 1 and j <= i for j in range(2)]
            if not any(row):
                raise NumericalFault("FULLY_MASKED_ROW", "This query has no allowed keys; no probability distribution exists.")
            allowed.extend(row)
    capture = _Capture()
    width = Hq // Hkv
    groups = [h // width for h in range(Hq)]
    q = _project(_WQ, [state[f"q{h}"] for h in range(4)], Hq, capture, prefix + "_Q")
    k = _project(_WK, [state[f"k{g}"] for g in range(4)], Hkv, capture, prefix + "_K")
    v = _project(_WV, [state[f"v{g}"] for g in range(4)], Hkv, capture, prefix + "_V")
    divisor = capture.leaf(prefix + "_sqrt", "sqrt", 2.0)
    capture.add(prefix + "_scale", dict(Dk=2.0), dict(divisor=divisor))
    raw, scores = [], []
    for h in range(Hq):
        g = groups[h]
        for i in range(2):
            for j in range(2):
                q0, q1 = q[(h*2+i)*2:(h*2+i)*2+2]
                k0, k1 = k[(g*2+j)*2:(g*2+j)*2+2]
                p0 = _finite(q0 * k0, "score product0")
                p1 = _finite(q1 * k1, "score product1")
                dot = _finite(p0 + p1, "direct score sum")
                score = _finite(dot / divisor, "scaled score")
                capture.add(f"{prefix}_score_{h}_{i}_{j}",
                            dict(group=g, q0=q0, q1=q1, k0=k0, k1=k1, divisor=divisor),
                            dict(product0=p0, product1=p1, raw=dot, score=score))
                raw.append(dot)
                scores.append(score)
    probabilities, softmax = [], []
    for h in range(Hq):
        for i in range(2):
            offset = (h*2+i)*2
            row, mask = scores[offset:offset+2], allowed[offset:offset+2]
            maximum = next(row[j] for j in range(2) if mask[j])
            for j in range(2):
                if mask[j] and (row[j] > maximum or
                        (row[j] == maximum == 0.0 and math.copysign(1.0, row[j]) > 0.0)):
                    maximum = row[j]
            terms, shifts, running = [], {}, []
            for j in range(2):
                term = 0.0
                if mask[j]:
                    argument = _finite(row[j] - maximum, "allowed shift")
                    shifts[f"shifted{j}"] = argument
                    term = capture.leaf(f"{prefix}_exp_{h}_{i}_{j}", "exp", argument)
                terms.append(term)
            denominator = 0.0
            for term in terms:
                denominator = _finite(denominator + term, "ordered denominator")
                running.append(denominator)
            if denominator <= 0.0:
                raise NumericalFault("NONFINITE", "Softmax denominator must be positive.")
            p = [_finite(terms[j] / denominator, "probability") if mask[j] else 0.0 for j in range(2)]
            outputs = dict(max=maximum, **shifts, term0=terms[0], term1=terms[1],
                           running0=running[0], running1=running[1], denominator=denominator,
                           p0=p[0], p1=p[1])
            capture.add(f"{prefix}_softmax_{h}_{i}",
                        dict(score0=row[0], score1=row[1], allowed0=int(mask[0]), allowed1=int(mask[1])), outputs)
            softmax.append(_freeze(outputs))
            probabilities.extend(p)
    products, partials, output = [], [], []
    for h in range(Hq):
        g = groups[h]
        for i in range(2):
            running = [0.0, 0.0]
            for j in range(2):
                for d in range(2):
                    probability = probabilities[(h*2+i)*2+j]
                    value = v[(g*2+j)*2+d]
                    before = running[d]
                    product = _finite(probability * value, "including masked product")
                    running[d] = _finite(before + product, "ordered weighted sum")
                    capture.add(f"{prefix}_weighted_{h}_{i}_{j}_{d}",
                                dict(group=g, probability=probability, value=value, before=before),
                                dict(product=product, running=running[d]))
                    products.append(product)
                    partials.append(running[d])
            output.extend(running)
    joined = []
    for i in range(2):
        for h in range(Hq):
            for d in range(2):
                source = (h*2+i)*2+d
                target = (i*Hq+h)*2+d
                word = output[source]
                joined.append(word)
                capture.add(f"{prefix}_join_{i}_{h}_{d}", dict(sourceOffset=source, targetOffset=target, source=word), dict(value=word))
    key_elements = 1 * 2 * Hkv * 2
    value_elements = 1 * 2 * Hkv * 2
    total_elements = key_elements + value_elements
    cache_bytes = total_elements * state["elementBytes"]
    counts = dict(keyElements=key_elements, valueElements=value_elements,
                  totalElements=total_elements, cacheBytes=cache_bytes, queryElements=1*2*Hq*2)
    capture.add(prefix + "_cache", dict(B=1, T=2, Hkv=Hkv, Dk=2, Dv=2, elementBytes=state["elementBytes"]), counts)
    evidence = _freeze(dict(state=state, X=_X, WQBank=_WQ, WKBank=_WK, WVBank=_WV,
                           groupWidth=width, groups=groups, Q=q, K=k, V=v,
                           divisor=divisor, raw=raw, scores=scores, allowed=allowed,
                           softmax=softmax, probabilities=probabilities,
                           products=products, partials=partials, output=output, joined=joined,
                           counts=counts, captures=capture.steps, natives=capture.natives))
    storage = MappingProxyType(dict(Q=_store_heads(q, Hq), K=_store_heads(k, Hkv),
                                    V=_store_heads(v, Hkv), output=_store_heads(output, Hq),
                                    joined=_support._storage(joined, 2, 2*Hq)))
    storage["joined"].flags.writeable = False
    return MappingProxyType(dict(evidence=evidence, storage=storage))


def _notify(graph, observer):
    """Post-capture callback timing differs from a live producer; copy saved operands only."""
    for frame in graph["evidence"]["captures"]:
        observer(frame["id"], dict(frame["inputs"]), dict(frame["outputs"]))


def group_state(value):
    return _capture_state(value)


def evaluate_grouped(value, trace, prefix):
    return _serialize(_scalar_graph(value, prefix), trace, prefix)


def check_mechanism():
    """Explicit independent mechanism checks; never public admission or implicit work."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 mechanism check refuses optimized Python (-O).")
    import struct
    def words(values):
        if not __debug__:
            raise RuntimeError("Explicit IV61 word-check helper refuses optimized Python (-O).")
        return [struct.pack(">d", value) for value in values]
    for Hq, Hkv, mapping in ((1,1,[0]), (2,1,[0,0]), (2,2,[0,1]),
                             (3,1,[0,0,0]), (3,3,[0,1,2]), (4,1,[0,0,0,0]),
                             (4,2,[0,0,1,1]), (4,4,[0,1,2,3])):
        graph = _scalar_graph(dict(_DEFAULT_RAW, Hq=Hq, Hkv=Hkv), "check")
        e = graph["evidence"]
        assert e["groups"] == mapping
        assert len(e["K"]) == len(e["V"]) == 4*Hkv
        assert len(e["natives"]) == 1+3*Hq
        assert e["counts"]["cacheBytes"] == 16*Hkv
        assert len(e["joined"]) == 4*Hq
        assert words(graph["storage"]["joined"][0].flat) == words(e["joined"])
        for i in range(2):
            for h in range(Hq):
                for d in range(2):
                    assert words([e["joined"][(i*Hq+h)*2+d]]) == words([e["output"][(h*2+i)*2+d]])
    default = _scalar_graph(dict(_DEFAULT_RAW), "default")["evidence"]
    assert default["joined"][:8] == [1.0,0.0,1.0,0.0,2.0,0.0,2.0,0.0]
    assert default["probabilities"][:2] == [1.0,0.0]
    assert default["joined"][10] < 1.0
    mha = _scalar_graph(dict(_DEFAULT_RAW, Hkv=4), "mha")["evidence"]
    assert mha["joined"][:8] == [1.0,0.0,2.0,0.0,1.0,2.0,-1.0,1.0]
    assert mha["joined"][10] > 1.0
    negative = _scalar_graph(dict(_DEFAULT_RAW, q0=-0.0, q2=-0.0), "negative")["evidence"]
    assert words(negative["Q"][:4]) == words([-0.0]*4)
    assert words(negative["raw"][:4]) == words([-0.0]*4)
    assert words([negative["softmax"][5]["shifted0"], negative["softmax"][5]["shifted1"]]) == words([-0.0,0.0])
    padded = _scalar_graph(dict(_DEFAULT_RAW, key1=0), "padded")["evidence"]
    assert len(padded["natives"]) == 9
    assert len(padded["products"]) == 32
    assert all(padded["probabilities"][j] == 0.0 for j in range(1,16,2))
    changed_bytes = _scalar_graph(dict(_DEFAULT_RAW, elementBytes=8), "bytes")["evidence"]
    for key in ("Q", "K", "V", "probabilities", "output", "joined"):
        assert words(default[key]) == words(changed_bytes[key])
    assert changed_bytes["counts"]["cacheBytes"] == 128


def check_public():
    """Explicit adopted serializer invariants; no producer baseline is synthesized."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 public check refuses optimized Python (-O).")
    _check_public_binding()


def check_captures():
    """Explicit storage/callback isolation checks on the independent private graph."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 capture check refuses optimized Python (-O).")
    import struct
    graph = _scalar_graph(dict(_DEFAULT_RAW), "capture")
    evidence = graph["evidence"]
    for key in ("Q", "K", "V", "output", "joined"):
        assert [struct.pack(">d", x) for x in graph["storage"][key].flat] == [struct.pack(">d", x) for x in evidence[key]]
        assert not graph["storage"][key].flags.writeable
    seen = []
    def observe(identifier, inputs, outputs):
        if not __debug__:
            raise RuntimeError("Explicit IV61 observer check hook refuses optimized Python (-O).")
        seen.append(identifier)
        inputs.clear()
        outputs.clear()
    _notify(graph, observe)
    assert seen == [frame["id"] for frame in evidence["captures"]]
    assert evidence["captures"][0]["inputs"] and evidence["captures"][0]["outputs"]
    sentinel = RuntimeError("observer sentinel")
    def fail(identifier, inputs, outputs):
        if not __debug__:
            raise RuntimeError("Explicit IV61 failure hook refuses optimized Python (-O).")
        raise sentinel
    try:
        _notify(graph, fail)
    except RuntimeError as fault:
        assert fault is sentinel
    else:
        raise AssertionError("Observer exception was hidden.")
    collector = group_trace()
    collector.add("existing", "Existing", "x=x", "Prior immutable frame.", dict(x=-0.0), dict(x=-0.0))
    old_steps = tuple(collector.steps)
    old_outputs = dict(collector.outputs)
    for value, prefix, expected in (
            (dict(_DEFAULT_RAW, Hq=3, Hkv=2, key0=0), "!", "INVALID_INPUT"),
            (dict(_DEFAULT_RAW, key0=0), "!", "INVALID_INPUT"),
            (dict(_DEFAULT_RAW, key0=0), "masked", "FULLY_MASKED_ROW")):
        try:
            _notify(_scalar_graph(value, prefix), observe)
        except NumericalFault as fault:
            assert fault.code == expected
        else:
            raise AssertionError("Invalid input reached capture replay.")
        assert tuple(collector.steps) == old_steps and collector.outputs == old_outputs
    assert len(seen) == len(evidence["captures"])
    for frame in evidence["captures"]:
        if "_softmax_" in frame["id"] and frame["inputs"]["allowed1"] == 0:
            assert "shifted1" not in frame["outputs"]
    assert group_trace is _support.decoder_trace


# Adopted metadata below projects FIRST captures; no floating/native arithmetic.
DEFAULT_IV61 = _DEFAULT_RAW
_CACHE_FIELDS = ("keyElements", "valueElements", "totalElements", "logicalBytes", "queryElements", "scoreCells")
_SUMMARY_FIELDS = ("Hq", "Hkv", "joinedWidth") + _CACHE_FIELDS + ("sqrtCalls", "expCalls", "nativeElementaryCalls", "frames", "tensorCount")


def _tensor(identifier, shape, axes, values, provenance, dtype="float64"):
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype,
                values=list(values), provenance=provenance, precision=0 if dtype == "int32" else 8)


def _serialize(graph, trace, prefix):
    """Replay public callbacks AFTER complete scalar/native capture and indexed storage."""
    e = graph["evidence"]
    s = e["state"]
    H, K = int(s["Hq"]), int(s["Hkv"])
    captures = {frame["id"]: frame for frame in e["captures"]}
    projection = {kind: [] for kind in ("q", "k", "v")}
    score_evidence, maxima, coordinates, shifted, terms, denominators = [], [], [], [], [], []
    for h in range(H):
        trace.add(f"{prefix}_map_{h}", f"Query head {h}: contiguous KV group", "group=floor(h/groupWidth); groupWidth=Hq/Hkv",
                  "Both the key and value lookup use this same group. Every query head retains its own score, probability and output path.",
                  dict(h=h, Hq=s["Hq"], Hkv=s["Hkv"], groupWidth=e["groupWidth"]), dict(group=e["groups"][h]))
    for kind, count in (("q", H), ("k", K), ("v", K)):
        for n in range(count):
            for i in range(2):
                for d in range(2):
                    frame = captures[f"{prefix}_{kind.upper()}_{n}_{i}_{d}"]
                    before, after = frame["inputs"], frame["outputs"]
                    output = dict(product0=after["product0"], product1=after["product1"], unscaled=after["unscaled"], value=after["scaled"])
                    projection[kind].extend(output.values())
                    trace.add(f"{prefix}_{kind}_{n}_{i}_{d}", f"{kind.upper()} projection {n}, position {i}, feature {d}",
                              "product0=x0*w0; product1=x1*w1; unscaled=product0+product1; value=unscaled*gain",
                              "Project the same basis source through this disclosed matrix, then apply its gain. Both products and their direct sum execute even for zero entries; gain is never moved into the weights.",
                              dict(n=n, i=i, d=d, **before), output)
    trace.add(prefix + "_sqrt", "One shared square root of the key width", "divisor=sqrt(Dk)",
              "Dk is two for every head. This one actual native square root supplies every score division; neither query-head nor KV-group count changes its argument.",
              dict(Dk=2), dict(divisor=e["divisor"]))
    for h in range(H):
        g = e["groups"][h]
        for i in range(2):
            for j in range(2):
                frame = captures[f"{prefix}_score_{h}_{i}_{j}"]
                b, a = frame["inputs"], frame["outputs"]
                score_evidence.extend((a["product0"], a["product1"], a["raw"]))
                trace.add(frame["id"], f"Head {h}, query {i}, key {j}: score from group {g}",
                          "product0=q0*k0; product1=q1*k1; dot=product0+product1; score=dot/divisor",
                          "Read the original shared key cache by group index. Compute both products, the direct sum and division for every key, including forbidden future or padded keys.",
                          dict(h=h, g=g, i=i, j=j, q0=b["q0"], q1=b["q1"], k0=b["k0"], k1=b["k1"], Dk=2, divisor=b["divisor"]),
                          dict(product0=a["product0"], product1=a["product1"], dot=a["raw"], score=a["score"]))
    for h in range(H):
        for i in range(2):
            frame = captures[f"{prefix}_softmax_{h}_{i}"]
            b, a = frame["inputs"], frame["outputs"]
            output = dict(max=a["max"])
            for j in range(2):
                key = f"shifted{j}"
                if key in a:
                    shifted.append(a[key])
                    coordinates.extend((h, i, j))
                    output[key] = a[key]
            output.update(term0=a["term0"], term1=a["term1"], denominator=a["denominator"], probability0=a["p0"], probability1=a["p1"])
            maxima.append(a["max"])
            terms.extend((a["term0"], a["term1"]))
            denominators.append(a["denominator"])
            trace.add(f"{prefix}_row_{h}_{i}", f"Head {h}, query {i}: causal stable probabilities",
                      "max=Math.max(allowed scores); term[j]=allowed[j]?exp(score[j]-max):+0; denominator=(+0+term0)+term1; probability[j]=term[j]/denominator",
                      "The unchanged stableSoftmax selects the allowed maximum, preserving Math.max zero ties, and evaluates only allowed exponentials in key order. Saved shifted fields repeat its immutable subtraction as a functional witness; masked fields and native leaves are absent. Structural masked terms and probabilities are +0.",
                      dict(h=h, g=e["groups"][h], i=i, **b), output)
    for h in range(H):
        for i in range(2):
            for j in range(2):
                for d in range(2):
                    frame = captures[f"{prefix}_weighted_{h}_{i}_{j}_{d}"]
                    b, a = frame["inputs"], frame["outputs"]
                    trace.add(frame["id"], f"Head {h}, query {i}, key {j}, value feature {d}", "product=probability*value; sum=previous+product",
                              "Each feature accumulator starts at literal +0. Every key product and addition executes, including masked probability times a negative value and its possible -0 product.",
                              dict(h=h, g=b["group"], i=i, j=j, d=d, probability=b["probability"], value=b["value"], previous=b["before"]),
                              dict(product=a["product"], sum=a["running"]))
    for i in range(2):
        for h in range(H):
            for d in range(2):
                frame = captures[f"{prefix}_join_{i}_{h}_{d}"]
                b, a = frame["inputs"], frame["outputs"]
                trace.add(frame["id"], f"Query {i}: copy head {h}, feature {d} into the join", "Joined[(i*Hq+h)*2+d]=HeadOutputs[(h*2+i)*2+d]",
                          "Move the head axis beside its value-feature axis and copy into h*Dv+d. All Hq heads remain; no sum, average, output projection or expanded KV cache is constructed.",
                          dict(i=i, h=h, d=d, sourceOffset=b["sourceOffset"], destinationOffset=b["targetOffset"], value=b["source"]), dict(value=a["value"]))
    counts = dict(keyElements=e["counts"]["keyElements"], valueElements=e["counts"]["valueElements"], totalElements=e["counts"]["totalElements"],
                  logicalBytes=e["counts"]["cacheBytes"], queryElements=e["counts"]["queryElements"], scoreCells=len(e["scores"]))
    trace.add(prefix + "_cache", "Count one layer of logical key and value payload",
              "keyElements=B*Tk*Hkv*Dk; valueElements=B*Tk*Hkv*Dv; totalElements=keyElements+valueElements; logicalBytes=totalElements*elementBytes; queryElements=B*Tq*Hq*Dk; scoreCells=B*Hq*Tq*Tk",
              "Add K and V once before multiplying by the analytical byte assumption. Q activations and score cells are separate counts, excluded from cache payload. Binary64 arithmetic and actual allocation do not change with elementBytes.",
              dict(B=1, Tq=2, Tk=2, Hq=s["Hq"], Hkv=s["Hkv"], Dk=2, Dv=2, elementBytes=s["elementBytes"]), dict(counts))
    shape, axes = [1, H, 2, 2], ["B", "Hq", "Tq", "Tk"]
    natives = e["natives"]
    tensors = [
        _tensor(prefix + "_Raw", [17], ["RawField"], [s[key] for key in _FIELDS], "Captured raw17 in declared order. Choices use VALUE; all twelve gain words, including inactive gains and -0, use WORD."),
        _tensor(prefix + "_X", [1,2,2], ["B","T","Din"], e["X"], "Fixed basis-feature source rows [1,+0],[+0,1]; this same source feeds all projections."),
        _tensor(prefix + "_WQBank", [4,2,2], ["QueryHeadBank","Din","Dk"], [x for row in e["WQBank"] for x in row], "All four hand-set query matrices, row-feature orientation, including inactive heads; every structural zero is literal +0."),
        _tensor(prefix + "_WKBank", [4,2,2], ["KVGroupBank","Din","Dk"], [x for row in e["WKBank"] for x in row], "All four hand-set key matrices, including inactive groups; active groups are projected once, not once per query head."),
        _tensor(prefix + "_WVBank", [4,2,2], ["KVGroupBank","Din","Dv"], [x for row in e["WVBank"] for x in row], "All four hand-set value matrices, including inactive groups; these are weights, not retained KV payload."),
        _tensor(prefix + "_HeadToGroup", [H], ["Hq"], e["groups"], "Uniform contiguous mapping floor(h/(Hq/Hkv)); both key and value caches use this index.", "int32"),
        _tensor(prefix + "_QProjection", [H,2,2,4], ["Hq","Tq","Dk","ProjectionField"], projection["q"], "Actual product0,product1,unscaled,value for every active query coordinate, in h,i,d order."),
        _tensor(prefix + "_KProjection", [K,2,2,4], ["Hkv","Tk","Dk","ProjectionField"], projection["k"], "Actual product0,product1,unscaled,value for every active key coordinate, in g,j,d order."),
        _tensor(prefix + "_VProjection", [K,2,2,4], ["Hkv","Tk","Dv","ProjectionField"], projection["v"], "Actual product0,product1,unscaled,value for every active value coordinate, in g,j,d order."),
        _tensor(prefix + "_Q", [1,H,2,2], ["B","Hq","Tq","Dk"], e["Q"], "Actual projected and post-gain queries; every active query head remains independent of KV sharing."),
        _tensor(prefix + "_KCache", [1,K,2,2], ["B","Hkv","Tk","Dk"], e["K"], "Original active shared key storage, exactly 4*Hkv words. No Hq-expanded key cache exists."),
        _tensor(prefix + "_VCache", [1,K,2,2], ["B","Hkv","Tk","Dv"], e["V"], "Original active shared value storage, exactly 4*Hkv words. No Hq-expanded value cache exists."),
        _tensor(prefix + "_ScoreEvidence", [H,2,2,3], ["Hq","Tq","Tk","ScoreField"], score_evidence, "Actual product0,product1,dot for all score cells, including forbidden cells; direct two-product sum."),
        _tensor(prefix + "_Scores", shape, axes, e["scores"], "Every actual dot divided by the one saved sqrt(Dk) word, in h,i,j order."),
        _tensor(prefix + "_Allowed", shape, axes, [int(x) for x in e["allowed"]], "Allowed=1 iff the key bit is one and j<=i. Padding affects keys only; no query or head is removed.", "int32"),
        _tensor(prefix + "_RowMaxima", [1,H,2], ["B","Hq","Tq"], maxima, "Actual unchanged stableSoftmax Math.max over allowed scores, including its +0 preference on zero ties."),
        _tensor(prefix + "_AllowedCoordinates", [len(shifted),3], ["AllowedCell","IndexField"], coordinates, "h,i,j of each allowed shifted argument and exp occurrence, in h,i,j order; no forbidden placeholder.", "int32"),
        _tensor(prefix + "_Shifted", [len(shifted)], ["AllowedCell"], shifted, "Functional exp-argument witnesses from identical immutable score-minus-max operands; no physical interception or masked entry."),
        _tensor(prefix + "_Terms", shape, axes, terms, "Actual stableSoftmax exp outputs at allowed cells and literal +0 terms at masked cells."),
        _tensor(prefix + "_Denominators", [1,H,2], ["B","Hq","Tq"], denominators, "Actual stableSoftmax reduction (+0+term0)+term1, including each masked +0 addition."),
        _tensor(prefix + "_Probabilities", shape, axes, e["probabilities"], "Actual unchanged term/denominator words; masked probabilities are structural +0, never renormalized in a view."),
        _tensor(prefix + "_WeightedProducts", [H,2,2,2], ["Hq","Tq","Tk","Dv"], e["products"], "Actual probability*sharedValue for every h,i,j,d, including masked signed-zero products; B=1 omitted."),
        _tensor(prefix + "_WeightedPartials", [H,2,2,2], ["Hq","Tq","Tk","Dv"], e["partials"], "Actual previous+product after every h,i,j,d operation, from separate literal +0 feature accumulators; B=1 omitted."),
        _tensor(prefix + "_HeadOutputs", [1,H,2,2], ["B","Hq","Tq","Dv"], e["output"], "Final key1 partials copied per head,query,value-feature; no head averaging."),
        _tensor(prefix + "_Joined", [1,2,2*H], ["B","Tq","JoinedFeature"], e["joined"], "Indexed copies of all head-output coordinates in token,query-head,value-feature order; no output projection."),
        _tensor(prefix + "_CacheCounts", [6], ["CacheField"], counts.values(), "keyElements,valueElements,totalElements,logicalBytes,queryElements,scoreCells; exact analytical counts, not measured resident memory or traffic.", "int32"),
        _tensor(prefix + "_NativeArguments", [len(natives),2], ["Native","NativeField"], [x for leaf in natives for x in (leaf["input"], leaf["output"])], "Saved native input,output pairs in occurrence order: one sqrt, then allowed exp leaves. Serialization performs no native math."),
        _tensor(prefix + "_NativeKinds", [len(natives)], ["Native"], [0 if leaf["kind"] == "sqrt" else 1 for leaf in natives], "Native kind codes in occurrence order: sqrt=0,exp=1.", "int32"),
    ]
    texts = dict(
        rawFields=list(_FIELDS), projectionFields=["product0","product1","unscaled","value"], scoreFields=["product0","product1","dot"],
        allowedCoordinateFields=["h","i","j"], cacheFields=list(_CACHE_FIELDS), nativeIds=[leaf["id"] for leaf in natives], nativeKinds=[leaf["kind"] for leaf in natives], nativeFields=["input","output"],
        mappingPolicy="Hq and Hkv each range from one to four with Hq divisible by Hkv. Both K and V use floor(h/(Hq/Hkv)); modulo would change fixed head identities for GQA4/2. Hq=Hkv=1 is the coincident single-head endpoint.",
        projectionPolicy="One fixed basis source, all four disclosed matrices in each weight bank, then twelve independently editable post-projection gains. Compute active Q heads once, active K groups once, then active V groups once. Inactive gains remain captured, visible and validated.",
        attentionPolicy="Compute all raw scores before any row softmax, including forbidden cells. Causality and key validity intersect. One sqrt(Dk=2) supplies every score. Each query-head row keeps its own stable probabilities over original shared K/V storage.",
        nativePolicy="One actual sqrt, then allowed stableSoftmax exp outputs in h,i,j order. The shifted arguments repeat the same subtraction of identical immutable operands as the unchanged primitive: functional witnesses, not physical interception. Masked cells have no shifted field or native leaf. No native math occurs in serialization.",
        zeroPolicy="Every scalar operand, arithmetic result and copy uses binary64 WORD, including -0. Choices, dimensions, indices, decisions and analytical counts use VALUE. Projections and dots add their two products directly. Weighted feature folds start at +0 and retain every masked product and addition.",
        cachePolicy="KCache and VCache each retain 4*Hkv active binary64 words. Logical payload=(keyElements+valueElements)*elementBytes for one layer. The 2/4/8-byte assumption changes counts only; it performs no cast or quantization. Q, weights, outputs, evidence copies, array overhead, traffic and timing are excluded.",
        limitsPolicy="Hand-set forward-only attention toy: B=1,Tq=Tk=2,Din=Dk=Dv=2. No learned parameters, output projection, residual, FFN, tokenizer, generation, training, quantization, measured memory or speedup. Changing Hkv can change outputs and does not losslessly compress arbitrary MHA.")
    saved = _freeze(dict(state=s, natives=natives, tensors=tensors, texts=texts))
    # Preserve the adopted helper output/tensor identity after recursive freezing.
    return _support._FrozenDict(state=saved["state"], output=saved["tensors"][24], natives=saved["natives"], tensors=saved["tensors"], texts=saved["texts"])


def _check_public_binding():
    """Explicit source invariants; no supplied producer baseline is invented here."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 binding check refuses optimized Python (-O).")
    for H, K in ((1,1),(2,1),(2,2),(3,1),(3,3),(4,1),(4,2),(4,4)):
        for key1 in (0,1):
            for element_bytes in (2,4,8):
                trace = group_trace()
                result = evaluate_grouped(dict(DEFAULT_IV61, Hq=H, Hkv=K, key1=key1, elementBytes=element_bytes, q3=-0.0), trace, "pub")
                assert tuple(result) == ("state", "output", "natives", "tensors", "texts")
                assert result["output"] is result["tensors"][24]
                assert len(result["tensors"]) == 28 and len(result["texts"]) == 15
                assert len(trace.steps) == 23*H+8*K+2
                assert len(trace.outputs) == (67+key1)*H+32*K+7
                assert sum(len(t["values"]) for t in result["tensors"]) == 78+77*H+40*K+7*H*(2+key1)
                assert result["tensors"][25]["values"][3] == 8*K*element_bytes
                assert result["tensors"][10]["shape"] == result["tensors"][11]["shape"] == [1,K,2,2]
                assert tuple(trace.steps[-1]["inputs"]) == ("B","Tq","Tk","Hq","Hkv","Dk","Dv","elementBytes")
                assert _word(result["tensors"][0]["values"][6]) == _word(-0.0)
                for n, frame in enumerate(trace.steps):
                    assert tuple(frame) == ("id","label","equation","explanation","inputs","outputs")
                    for field, value in frame["outputs"].items():
                        assert _word(trace.outputs[frame["id"] + "_" + field]) == _word(value)
                for t in result["tensors"]:
                    assert tuple(t) == ("id","shape","axes","dtype","values","provenance","precision")
                _check_copies(result, trace, "pub")
                for n, leaf in enumerate(result["natives"]):
                    assert tuple(leaf) == ("id","kind","input","output")
                    assert _word(leaf["input"]) == _word(result["tensors"][26]["values"][2*n])
                    assert _word(leaf["output"]) == _word(result["tensors"][26]["values"][2*n+1])
                for h in range(H):
                    for i in range(2):
                        for j in range(2):
                            offset = (h*2+i)*2+j
                            if not result["tensors"][14]["values"][offset]:
                                assert _word(result["tensors"][18]["values"][offset]) == _word(0.0)
                                assert _word(result["tensors"][20]["values"][offset]) == _word(0.0)
                try:
                    result["output"]["values"][0] = 9.0
                except TypeError:
                    pass
                else:
                    raise AssertionError("Public tensor is mutable.")
    # Callback sees the completely finished independent graph, even on its first frame.
    from unittest.mock import patch
    graph = _scalar_graph(dict(DEFAULT_IV61), "observer")
    seen = []
    class Observer:
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            if not __debug__:
                raise RuntimeError("Explicit IV61 public observer hook refuses optimized Python (-O).")
            seen.append(identifier)
            inputs.clear()
            outputs.clear()
            assert len(graph["evidence"]["natives"]) == 13
    with patch.object(sys.modules[__name__], "_scalar_graph", return_value=graph):
        evaluate_grouped(dict(DEFAULT_IV61), Observer(), "observer")
    assert seen[0] == "observer_map_0" and seen[-1] == "observer_cache"


def _word(value):
    """Explicit check-only word helper; never called by imports or normal queries."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 word-check helper refuses optimized Python (-O).")
    import struct
    return struct.pack(">d", float(_numeric(value, "check operand")))


def _check_copies(result, trace, prefix):
    """Explicit saved-copy checks only; native captures are not accuracy references."""
    if not __debug__:
        raise RuntimeError("Explicit IV61 copy check refuses optimized Python (-O).")
    tensors = result["tensors"]
    frames = {frame["id"]: frame for frame in trace.steps}
    leaves = {leaf["id"]: leaf for leaf in result["natives"]}
    H = int(result["state"]["Hq"])
    divisor = leaves[prefix+"_sqrt"]["output"]
    assert _word(frames[prefix+"_sqrt"]["outputs"]["divisor"]) == _word(divisor)
    allowed_ordinal = 0
    for h in range(H):
        g = tensors[5]["values"][h]
        for i in range(2):
            row = frames[f"{prefix}_row_{h}_{i}"]
            assert _word(row["outputs"]["max"]) == _word(tensors[15]["values"][h*2+i])
            assert _word(row["outputs"]["denominator"]) == _word(tensors[19]["values"][h*2+i])
            for j in range(2):
                score_offset = (h*2+i)*2+j
                score = frames[f"{prefix}_score_{h}_{i}_{j}"]
                assert _word(score["inputs"]["divisor"]) == _word(divisor)
                assert _word(score["outputs"]["score"]) == _word(tensors[13]["values"][score_offset])
                assert _word(row["inputs"][f"score{j}"]) == _word(tensors[13]["values"][score_offset])
                assert _word(row["outputs"][f"term{j}"]) == _word(tensors[18]["values"][score_offset])
                assert _word(row["outputs"][f"probability{j}"]) == _word(tensors[20]["values"][score_offset])
                leaf_id = f"{prefix}_exp_{h}_{i}_{j}"
                if tensors[14]["values"][score_offset]:
                    leaf = leaves[leaf_id]
                    assert _word(row["outputs"][f"shifted{j}"]) == _word(leaf["input"])
                    assert _word(tensors[17]["values"][allowed_ordinal]) == _word(leaf["input"])
                    assert tensors[16]["values"][3*allowed_ordinal:3*allowed_ordinal+3] == [h,i,j]
                    assert _word(row["outputs"][f"term{j}"]) == _word(leaf["output"])
                    allowed_ordinal += 1
                else:
                    assert leaf_id not in leaves and f"shifted{j}" not in row["outputs"]
                for d in range(2):
                    weighted = frames[f"{prefix}_weighted_{h}_{i}_{j}_{d}"]
                    offset = score_offset*2+d
                    assert weighted["inputs"]["g"] == g
                    assert _word(weighted["inputs"]["probability"]) == _word(tensors[20]["values"][score_offset])
                    assert _word(weighted["inputs"]["value"]) == _word(tensors[11]["values"][(g*2+j)*2+d])
                    assert _word(weighted["outputs"]["product"]) == _word(tensors[21]["values"][offset])
                    assert _word(weighted["outputs"]["sum"]) == _word(tensors[22]["values"][offset])
                    previous = 0.0 if j == 0 else tensors[22]["values"][offset-2]
                    assert _word(weighted["inputs"]["previous"]) == _word(previous)
            for d in range(2):
                source, target = (h*2+i)*2+d, (i*H+h)*2+d
                word = tensors[23]["values"][source]
                join = frames[f"{prefix}_join_{i}_{h}_{d}"]
                assert _word(word) == _word(tensors[22]["values"][((h*2+i)*2+1)*2+d])
                assert join["inputs"]["sourceOffset"] == source and join["inputs"]["destinationOffset"] == target
                assert _word(join["inputs"]["value"]) == _word(word)
                assert _word(join["outputs"]["value"]) == _word(word)
                assert _word(tensors[24]["values"][target]) == _word(word)
    assert allowed_ordinal == len(tensors[17]["values"])
