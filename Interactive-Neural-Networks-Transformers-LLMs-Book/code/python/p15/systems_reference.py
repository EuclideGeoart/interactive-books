"""IV64 independent integer/scalar FIRST with signed public source binding.

Source only: all checks UNRUN. No clocks, decoder task, native math or verifier.
"""
import importlib.util
from pathlib import Path
import sys
from types import FunctionType, ModuleType


def _module_identity(module, path):
    if type(module) is not ModuleType:
        raise ImportError("Unknown IV64 owned module identity.")
    namespace = module.__dict__
    certificate = namespace.get("_IV64_CERTIFICATE")
    if (type(certificate) is not tuple or len(certificate) != 6
            or certificate[0] is not module or certificate[1] != path
            or type(namespace.get("__file__")) is not str
            or str(Path(namespace["__file__"]).resolve()) != path
            or namespace.get("__spec__") is not certificate[5]
            or type(certificate[5].origin) is not str
            or str(Path(certificate[5].origin).resolve()) != path):
        raise ImportError("Unknown or incomplete IV64 source identity.")
    for key, function, code in certificate[2]:
        owner, dot, member = key.partition(".")
        actual = namespace.get(owner)
        if dot:
            actual = actual.__dict__.get(member) if isinstance(actual, type) else None
        if (actual is not function or type(function) is not FunctionType or function.__code__ is not code
                or str(Path(code.co_filename).resolve()) != path):
            raise ImportError("IV64 function or code identity changed.")
    for name, dependency in certificate[3]:
        if name not in sys.modules or sys.modules[name] is not dependency:
            raise ImportError("IV64 dependency cache identity changed.")
    for key, dependency in certificate[4]:
        if namespace.get(key) is not dependency:
            raise ImportError("IV64 dependency alias changed.")
    return module


def _load_support():
    name = "_book_iv64_generic59"
    path = str(Path(__file__).resolve().with_name("decoder_reference.py"))
    if name in sys.modules:
        return _module_identity(sys.modules[name], path)
    spec = importlib.util.spec_from_file_location(name, path)
    if name in sys.modules:
        raise ImportError("IV64 support appeared during specification creation.")
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load adjacent IV64 generic support.")
    staged = importlib.util.module_from_spec(spec)
    if name in sys.modules:
        raise ImportError("IV64 support appeared during module creation.")
    transaction = globals().get("_IV64_TRANSACTION")
    if transaction is not None:
        transaction.append((name, staged))
    sys.modules[name] = staged
    try:
        spec.loader.exec_module(staged)
        if name not in sys.modules or sys.modules[name] is not staged:
            raise ImportError("IV64 support changed during loading.")
        functions = tuple((key, staged.__dict__[key], staged.__dict__[key].__code__)
                          for key in ("_freeze", "_prefix", "_storage", "decoder_trace", "_numeric", "_trace_entries"))
        functions += tuple((owner + "." + key, staged.__dict__[owner].__dict__[key],
                            staged.__dict__[owner].__dict__[key].__code__)
                           for owner, keys in (("NumericalFault", ("__init__",)),
                               ("_FrozenDict", ("_readonly", "__setitem__", "__delitem__", "clear", "pop", "popitem", "setdefault", "update", "__ior__")),
                               ("_FrozenList", ("_readonly", "__setitem__", "__delitem__", "append", "clear", "extend", "insert", "pop", "remove", "reverse", "sort", "__iadd__", "__imul__")),
                               ("_PublicTrace", ("__init__", "__setattr__", "__delattr__", "add"))) for key in keys)
        aliases = tuple((key, staged.__dict__[key]) for key in
                        ("np", "math", "re", "NumericalFault", "_FrozenDict", "_FrozenList", "_PublicTrace"))
        dependencies = (("numpy", staged.np), ("math", staged.math), ("re", staged.re))
        staged._IV64_CERTIFICATE = (staged, path, functions, dependencies, aliases, spec)
        return _module_identity(staged, path)
    except BaseException:
        if name in sys.modules and sys.modules[name] is staged:
            del sys.modules[name]
        raise


_support = _load_support()
NumericalFault = _support.NumericalFault
_freeze = _support._freeze
systems_trace = _support.decoder_trace
DEFAULT_IV64 = _freeze(dict(B=1, L=2, T=3, D=2, M=4, Hq=2, Hkv=1, F=8, V=8,
                           weightBits=16, kvBits=16))
_FIELDS = tuple(DEFAULT_IV64)
_BOUNDS = ((1, 4), (1, 4), (1, 16), (0, 8), (2, 16), (1, 4), (1, 4), (1, 32), (2, 32))


def systems_state(value):
    """Capture every raw data item, all finite values, then ordered domains."""
    if type(value) not in (dict, _support._FrozenDict):
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    keys = tuple(value)
    if (len(keys) != 11 or any(type(key) is not str for key in keys)
            or set(keys) != set(_FIELDS)):
        raise NumericalFault("INVALID_INPUT", "state must have exactly " + ", ".join(_FIELDS) + " as own fields.")
    captured = {key: value[key] for key in _FIELDS}
    for key, item in captured.items():
        if (type(item) not in (int, float)
                or not -1.7976931348623157e308 <= item <= 1.7976931348623157e308):
            raise NumericalFault("NONFINITE", "state." + key + " must be an actual finite number.")
    for index, key in enumerate(_FIELDS):
        item = captured[key]
        if index < 9:
            lower, upper = _BOUNDS[index]
            if not lower <= item <= upper or (type(item) is float and not item.is_integer()):
                raise NumericalFault("INVALID_INPUT", f"{key} must be an integer from {lower} to {upper}.")
        elif item not in (8, 16, 32):
            raise NumericalFault("INVALID_INPUT", key + " must be exactly 8, 16 or 32.")
    if captured["M"] % captured["Hq"] != 0:
        raise NumericalFault("INVALID_INPUT", "M must be divisible by Hq.")
    if captured["Hkv"] > captured["Hq"]:
        raise NumericalFault("INVALID_INPUT", "Hkv must be no greater than Hq.")
    if captured["Hq"] % captured["Hkv"] != 0:
        raise NumericalFault("INVALID_INPUT", "Hq must be divisible by Hkv.")
    return _freeze({key: int(captured[key]) for key in _FIELDS})


class _Capture:
    """Independent private numerical evidence; no producer metadata or callbacks."""
    def __init__(self):
        self.operations = []

    def add(self, stage, inputs, outputs):
        before, after = dict(inputs), dict(outputs)
        for record in (before, after):
            for key, value in record.items():
                if type(key) is not str:
                    raise TypeError("Private IV64 capture keys must be strings.")
                _support._numeric(value, stage + "/" + key)
        self.operations.append((stage, _freeze(before), _freeze(after)))


def _product(capture, stage, factors):
    running, inputs, outputs = 1, {}, {}
    for index, factor in enumerate(factors):
        if type(factor) is not int or not 0 <= factor < 2**53:
            raise RuntimeError("IV64 planner factors must be nonnegative exact integers.")
        inputs["factor" + str(index)] = factor
        running = running * factor
        if not 0 <= running < 2**53:
            raise RuntimeError("IV64 planner product exceeds the exact integer boundary.")
        outputs["partial" + str(index)] = running
    outputs["value"] = running
    capture.add(stage, inputs, outputs)
    return running


def _sum(capture, stage, terms):
    running, inputs, outputs = 0, {}, {}
    for index, term in enumerate(terms):
        if type(term) is not int or not 0 <= term < 2**53:
            raise RuntimeError("IV64 planner terms must be nonnegative exact integers.")
        inputs["term" + str(index)] = term
        running = running + term
        if not 0 <= running < 2**53:
            raise RuntimeError("IV64 planner sum exceeds the exact integer boundary.")
        outputs["partial" + str(index)] = running
    outputs["value"] = running
    capture.add(stage, inputs, outputs)
    return running


def _quotient(capture, stage, numerator, denominator):
    if type(numerator) is not int or type(denominator) is not int or denominator <= 0 or numerator % denominator:
        raise RuntimeError("IV64 planner quotient must be exact.")
    result = numerator // denominator
    capture.add(stage, dict(numerator=numerator, denominator=denominator), dict(value=result))
    return result


def _cache(capture, state, history, d, byte_width):
    factors = [state["B"], state["L"], state["Hkv"], history, d]
    k_elements = _product(capture, "cache K elements", factors)
    v_elements = _product(capture, "cache V elements", factors)
    k_bytes = _product(capture, "cache K bytes", [k_elements, byte_width])
    v_bytes = _product(capture, "cache V bytes", [v_elements, byte_width])
    total = _sum(capture, "cache K plus V bytes", [k_bytes, v_bytes])
    return dict(history=history, kElements=k_elements, vElements=v_elements,
                kBytes=k_bytes, vBytes=v_bytes, bytes=total)


def _scratch(capture, state, queries, history):
    five_m = _product(capture, "scratch five M", [5, state["M"]])
    features = _sum(capture, "scratch listed feature widths", [five_m, state["F"], state["V"]])
    feature_cells = _product(capture, "scratch feature cells", [state["B"], queries, features])
    score_cells = _product(capture, "scratch separate scores and probabilities", [2, state["B"], state["Hq"], queries, history])
    cells = _sum(capture, "scratch listed cells", [feature_cells, score_cells])
    byte_count = _product(capture, "scratch fixed four-byte accounting", [4, cells])
    return dict(queries=queries, history=history, featureCells=feature_cells,
                scoreCells=score_cells, cells=cells, bytes=byte_count)


def _planner(state, capture):
    B, L, T, D, M, Hq, Hkv, F, V, weight_bits, kv_bits = (state[key] for key in _FIELDS)
    d = _quotient(capture, "head width", M, Hq)
    J = _product(capture, "shared projected width", [Hkv, d])
    group_width = _quotient(capture, "query heads per KV group", Hq, Hkv)
    groups = []
    for head in range(Hq):
        group = head // group_width
        capture.add("contiguous sharing", dict(head=head, groupWidth=group_width), dict(group=group))
        groups.append(group)
    weight_bytes_each = _quotient(capture, "weight bytes per scalar", weight_bits, 8)
    cache_bytes_each = _quotient(capture, "cache bytes per scalar", kv_bits, 8)
    matrices = [_product(capture, label, shape) for label, shape in
                (("WQ parameters", [M, M]), ("WK parameters", [M, J]), ("WV parameters", [M, J]),
                 ("WO parameters", [M, M]), ("W1 parameters", [M, F]), ("W2 parameters", [F, M]))]
    layer_parameters = _sum(capture, "six matrices per layer", matrices)
    layer_total = _product(capture, "distinct layers", [L, layer_parameters])
    embedding = _product(capture, "one tied embedding readout", [V, M])
    parameters = _sum(capture, "all parameters", [embedding, layer_total])
    weight_bytes = _product(capture, "uniform weight payload", [parameters, weight_bytes_each])
    base = _sum(capture, "per-token matrix base", [layer_total, embedding])
    prefill_cache = _cache(capture, state, T, d, cache_bytes_each)
    growth = _cache(capture, state, 1, d, cache_bytes_each)
    dense = _product(capture, "computed dense prefill scores", [B, L, Hq, T, T])
    t_plus_one = _sum(capture, "T plus one", [T, 1])
    triangular_twice = _product(capture, "twice causal triangle", [T, t_plus_one])
    triangular = _quotient(capture, "causal triangle", triangular_twice, 2)
    allowed = _product(capture, "allowed causal prefill scores", [B, L, Hq, triangular])
    prefill_base = _product(capture, "prefill base MAC", [B, T, base])
    prefill_attention = _product(capture, "prefill score and value MAC", [2, d, dense])
    prefill_mac = _sum(capture, "prefill matrix MAC", [prefill_base, prefill_attention])
    prefill_scratch = _scratch(capture, state, T, T)
    prefill_accounted = _sum(capture, "prefill accounted bytes", [weight_bytes, prefill_cache["bytes"], prefill_scratch["bytes"]])
    appends, cell_terms, mac_terms = [], [], []
    for j in range(1, D + 1):
        history = _sum(capture, "append includes own KV", [T, j])
        cells = _product(capture, "append score cells", [B, L, Hq, history])
        base_mac = _product(capture, "append base MAC", [B, base])
        attention_mac = _product(capture, "append score and value MAC", [2, d, cells])
        mac = _sum(capture, "append matrix MAC", [base_mac, attention_mac])
        cache = _cache(capture, state, history, d, cache_bytes_each)
        scratch = _scratch(capture, state, 1, history)
        accounted = _sum(capture, "append accounted bytes", [weight_bytes, cache["bytes"], scratch["bytes"]])
        appends.append(dict(j=j, history=history, cells=cells, baseMAC=base_mac, attentionMAC=attention_mac,
                            mac=mac, cache=cache, scratch=scratch, accountedBytes=accounted))
        cell_terms.append(cells)
        mac_terms.append(mac)
    appended_cells = _sum(capture, "increasing-j score total", cell_terms)
    appended_mac = _sum(capture, "increasing-j MAC total", mac_terms)
    d_times_t = _product(capture, "closed-form D times T", [D, T])
    d_plus_one = _sum(capture, "D plus one", [D, 1])
    d_triangle_twice = _product(capture, "twice appended triangle", [D, d_plus_one])
    d_triangle = _quotient(capture, "appended triangle", d_triangle_twice, 2)
    history_sum = _sum(capture, "closed-form appended history sum", [d_times_t, d_triangle])
    closed_cells = _product(capture, "closed-form appended score total", [B, L, Hq, history_sum])
    closed_base = _product(capture, "closed-form append base MAC", [B, D, base])
    closed_attention = _product(capture, "closed-form append attention MAC", [2, d, closed_cells])
    closed_mac = _sum(capture, "closed-form append MAC", [closed_base, closed_attention])
    if appended_cells != closed_cells or appended_mac != closed_mac:
        raise RuntimeError("IV64 ordered append totals must match the closed form.")
    total_mac = _sum(capture, "prefill plus append MAC", [prefill_mac, appended_mac])
    matrix_flops = _product(capture, "matrix FLOPs convention only", [2, total_mac])
    final_history = _sum(capture, "final forwarded history", [T, D])
    final_cache = _cache(capture, state, final_history, d, cache_bytes_each)
    result = dict(d=d, J=J, groupWidth=group_width, groups=groups, matrixParameters=matrices,
                  layerParameters=layer_parameters, embeddingParameters=embedding,
                  parameters=parameters, weightBytesEach=weight_bytes_each, cacheBytesEach=cache_bytes_each,
                  weightBytes=weight_bytes, metadataBytes=0, activationBytesEach=4, baseMAC=base,
                  prefillCache=prefill_cache, growthCache=growth, denseCells=dense, allowedCells=allowed,
                  prefillMAC=prefill_mac, prefillScratch=prefill_scratch, prefillAccountedBytes=prefill_accounted,
                  appends=appends, appendCells=appended_cells, closedAppendCells=closed_cells,
                  appendMAC=appended_mac, closedAppendMAC=closed_mac, totalMAC=total_mac,
                  matrixFLOPs=matrix_flops, finalHistory=final_history, finalCache=final_cache)
    if appends:
        result["lastAppend"] = appends[-1]
    else:
        result["appendAbsence"] = "D=0: no appended forward pass, append-row table or last-append scratch exists."
    return result


def _affine(source, weights, capture, stage):
    output = []
    for row in range(len(source) // 2):
        for column in range(2):
            running = 0.0
            for feature in range(2):
                operand, weight = source[2 * row + feature], weights[2 * feature + column]
                previous = running
                product = operand * weight
                running = previous + product
                capture.add(stage, dict(row=row, column=column, feature=feature,
                            operand=operand, weight=weight, previous=previous),
                            dict(product=product, partial=running))
            output.append(running)
    return output


def _toy(rows, capture):
    if type(rows) not in (int, float) or not -1.7976931348623157e308 <= rows <= 1.7976931348623157e308:
        raise NumericalFault("NONFINITE", "rows must be an actual finite number.")
    if rows not in (1, 3):
        raise NumericalFault("INVALID_INPUT", "rows must be exactly 1 or 3.")
    rows = int(rows)
    x = [1.0, 0.0] if rows == 1 else [1.0, 0.0, 0.0, 1.0, 1.0, 1.0]
    w1, w2 = [1.0, -1.0, 1.0, 1.0], [1.0, 2.0, -1.0, 1.0]
    start = len(capture.operations)
    linear = _affine(x, w1, capture, "toy first affine")
    hidden = []
    for index, value in enumerate(linear):
        activated = value if value > 0.0 else 0.0
        capture.add("toy ReLU", dict(index=index, linear=value), dict(activated=activated))
        hidden.append(activated)
    computed_y = _affine(hidden, w2, capture, "toy second affine")
    stored = _support._storage(computed_y, rows, 2)
    # Storage is consumed in full before any saved projection or external callback.
    y = []
    for row in range(rows):
        for column in range(2):
            actual = float(stored[0, row, column])
            _support._numeric(actual, "stored toy Y")
            y.append(actual)
    checksum, folds = 0.0, []
    for row in range(rows):
        for column in range(2):
            actual = y[2 * row + column]
            previous = checksum
            checksum = previous + actual
            folds.append(checksum)
            capture.add("toy ordinary indexed checksum", dict(row=row, column=column, actual=actual, previous=previous),
                        dict(checksum=checksum))
    return dict(rows=rows, x=x, w1=w1, w2=w2, linear=linear, hidden=hidden,
                y=y, checksumFolds=folds, checksum=checksum,
                workCounts=[rows * 8, rows * 8, rows * 2, rows * 2],
                operations=capture.operations[start:])


def _first(value, prefix):
    """Complete private capture BEFORE public projection or supplied callbacks."""
    state = systems_state(value)
    _support._prefix(prefix)
    capture = _Capture()
    planner = _planner(state, capture)
    counts = _planner_details(state, planner)
    one = _toy(1, capture)
    three = _toy(3, capture)
    return _freeze(dict(state=state, planner=planner, counts=counts, one=one, three=three, operations=capture.operations))


def check_mechanism():
    if not __debug__:
        raise RuntimeError("Explicit IV64 math check refuses optimized Python (-O).")
    import struct
    evidence = _first(dict(DEFAULT_IV64), "first")
    p = evidence["planner"]
    assert (p["d"], p["J"], p["groups"], p["matrixParameters"]) == (2, 2, [0, 0], [16, 8, 8, 16, 32, 32])
    assert (p["layerParameters"], p["parameters"], p["weightBytes"], p["baseMAC"]) == (112, 256, 512, 256)
    assert (p["denseCells"], p["allowedCells"], p["appendCells"], p["closedAppendCells"]) == (36, 24, 36, 36)
    assert (p["prefillMAC"], p["appendMAC"], p["totalMAC"], p["matrixFLOPs"]) == (912, 656, 1568, 3136)
    assert (p["prefillCache"]["bytes"], p["finalCache"]["bytes"], p["growthCache"]["bytes"]) == (48, 80, 16)
    assert (p["prefillScratch"]["bytes"], p["prefillAccountedBytes"]) == (576, 1136)
    assert [(a["history"], a["cells"], a["mac"], a["cache"]["bytes"], a["scratch"]["bytes"], a["accountedBytes"])
            for a in p["appends"]] == [(4, 16, 320, 64, 208, 784), (5, 20, 336, 80, 224, 816)]
    b2 = _first(dict(DEFAULT_IV64, B=2), "batch")["planner"]
    assert (b2["weightBytes"], b2["finalCache"]["bytes"], b2["totalMAC"]) == (512, 160, 3136)
    mha = _first(dict(DEFAULT_IV64, Hkv=2), "mha")["planner"]
    assert (mha["J"], mha["layerParameters"], mha["parameters"], mha["weightBytes"], mha["totalMAC"]) == (4, 128, 288, 576, 1728)
    assert (mha["prefillCache"]["bytes"], mha["finalCache"]["bytes"], mha["denseCells"]) == (96, 160, 36)
    bits8 = _first(dict(DEFAULT_IV64, weightBits=8, kvBits=8), "bits")["planner"]
    assert (bits8["weightBytes"], bits8["prefillCache"]["bytes"], bits8["finalCache"]["bytes"], bits8["totalMAC"]) == (256, 24, 40, 1568)
    zero = _first(dict(DEFAULT_IV64, D=-0.0), "zero")["planner"]
    assert zero["appends"] == [] and "lastAppend" not in zero and "appendAbsence" in zero
    assert zero["appendMAC"] == zero["closedAppendMAC"] == zero["appendCells"] == zero["closedAppendCells"] == 0
    assert zero["finalCache"] == zero["prefillCache"] and zero["totalMAC"] == 912
    materialized = _first(dict(DEFAULT_IV64, D=3), "last")["planner"]
    assert materialized["totalMAC"] == 1920 and materialized["lastAppend"]["mac"] == 352
    assert materialized["finalCache"]["bytes"] == 96
    upper = _first(dict(B=4, L=4, T=16, D=8, M=16, Hq=4, Hkv=4, F=32, V=32,
                        weightBits=32, kvBits=32), "upper")["planner"]
    assert (upper["d"], upper["J"], upper["layerParameters"], upper["parameters"], upper["weightBytes"], upper["baseMAC"]) == (4, 16, 2048, 8704, 34816, 8704)
    assert (upper["denseCells"], upper["appendCells"], upper["prefillMAC"], upper["appendMAC"], upper["totalMAC"], upper["matrixFLOPs"]) == (16384, 10496, 688128, 362496, 1050624, 2101248)
    assert (upper["prefillCache"]["bytes"], upper["finalCache"]["bytes"], upper["growthCache"]["bytes"]) == (32768, 49152, 2048)
    assert (upper["prefillScratch"]["bytes"], upper["lastAppend"]["scratch"]["bytes"], upper["prefillAccountedBytes"], upper["lastAppend"]["accountedBytes"]) == (69632, 5376, 137216, 89344)
    assert _first(dict(DEFAULT_IV64, M=8, Hq=4, Hkv=2), "groups")["planner"]["groups"] == [0, 0, 1, 1]
    one, three = evidence["one"], evidence["three"]
    assert one["linear"] == [1, -1] and one["hidden"] == [1, 0] and one["y"] == [1, 2]
    assert three["linear"] == [1, -1, 1, 1, 2, 0] and three["hidden"] == [1, 0, 1, 1, 2, 0]
    assert three["y"] == [1, 2, 0, 3, 2, 4] and three["checksumFolds"] == [1, 3, 3, 6, 8, 12]
    assert one["checksumFolds"] == [1, 3] and (one["checksum"], three["checksum"]) == (3, 12)
    # These literal tables are manual products/partials, never generated success gold.
    hidden_products = [[1.0, 0.0, -1.0, 0.0], [0.0, 1.0, -0.0, 1.0], [1.0, 1.0, -1.0, 1.0]]
    hidden_partials = [[1.0, 1.0, -1.0, -1.0], [0.0, 1.0, 0.0, 1.0], [1.0, 2.0, -1.0, 0.0]]
    output_products = [[1.0, -0.0, 2.0, 0.0], [1.0, -1.0, 2.0, 1.0], [2.0, -0.0, 4.0, 0.0]]
    output_partials = [[1.0, 1.0, 2.0, 2.0], [1.0, 0.0, 2.0, 3.0], [2.0, 2.0, 4.0, 4.0]]
    for toy in (one, three):
        for stage, products, partials in (("toy first affine", hidden_products, hidden_partials),
                                         ("toy second affine", output_products, output_partials)):
            saved = [operation for operation in toy["operations"] if operation[0] == stage]
            assert len(saved) == 4 * toy["rows"]
            for index, (_, before, after) in enumerate(saved):
                row, cell = divmod(index, 4)
                assert struct.pack(">d", after["product"]) == struct.pack(">d", products[row][cell])
                assert struct.pack(">d", after["partial"]) == struct.pack(">d", partials[row][cell])
                if before["feature"] == 0:
                    assert struct.pack(">d", before["previous"]) == struct.pack(">d", 0.0)
        assert len([op for op in toy["operations"] if op[0] == "toy ReLU"]) == 2 * toy["rows"]
    for _, before, after in evidence["operations"]:
        assert all(type(item) in (int, float) for item in before.values())
        assert all(type(item) in (int, float) for item in after.values())
    try:
        three["y"][0] = 9
    except TypeError:
        pass
    else:
        raise AssertionError("Private evidence must be detached and immutable.")


def check_guards():
    if not __debug__:
        raise RuntimeError("Explicit IV64 guard check refuses optimized Python (-O).")
    default = dict(DEFAULT_IV64)
    cases = [({}, "INVALID_INPUT"), (dict(default, extra=1), "INVALID_INPUT"),
             (list(default.values()), "INVALID_INPUT")]
    for key in _FIELDS:
        for invalid in (True, "1", None, float("nan"), float("inf"), -(10**400), 10**400):
            cases.append((dict(default, **{key: invalid}), "NONFINITE"))
    for index, key in enumerate(_FIELDS[:9]):
        lower, upper = _BOUNDS[index]
        for invalid in (lower - 1, upper + 1, lower + 0.5):
            cases.append((dict(default, **{key: invalid}), "INVALID_INPUT"))
    for key in _FIELDS[9:]:
        for invalid in (0, 7, 8.5, 64):
            cases.append((dict(default, D=0, **{key: invalid}), "INVALID_INPUT"))
    cases += [(dict(default, M=5), "INVALID_INPUT"), (dict(default, Hkv=3), "INVALID_INPUT"),
              (dict(default, M=6, Hq=3, Hkv=2), "INVALID_INPUT"),
              (dict(default, B=0, kvBits=float("nan")), "NONFINITE")]
    for value, expected in cases:
        try:
            _first(value, "!")
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == expected
            assert "prefix" not in error.reason
        else:
            raise AssertionError("Invalid raw state must fail before prefix.")
    for value, reason in ((dict(default, M=5, Hkv=3), "M must be divisible by Hq."),
                          (dict(default, Hkv=3), "Hkv must be no greater than Hq."),
                          (dict(default, M=6, Hq=3, Hkv=2), "Hq must be divisible by Hkv.")):
        try:
            systems_state(value)
        except NumericalFault as error:
            assert error.reason == reason
        else:
            raise AssertionError("Sharing preflight must keep declared precedence.")
    for prefix in ("", "_x", "1x", "é", "a-b", 1, None):
        try:
            _first(default, prefix)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "INVALID_INPUT" and "prefix" in error.reason
        else:
            raise AssertionError("ASCII prefix must validate last.")
    assert systems_state(dict(default, D=-0.0))["D"] == 0
    for invalid in (True, 0, 2, 4, 1.5, float("nan"), 10**400):
        capture = _Capture()
        try:
            _toy(invalid, capture)
        except NumericalFault as error:
            assert type(error) is NumericalFault and capture.operations == []
        else:
            raise AssertionError("Toy row admission must precede work.")


def check_storage_and_public():
    if not __debug__:
        raise RuntimeError("Explicit IV64 storage check refuses optimized Python (-O).")
    original = _support._storage
    reads, calls = [], []

    class Stored:
        def __init__(self, values, rows):
            if not __debug__:
                raise RuntimeError("Explicit IV64 storage constructor refuses -O.")
            self.values, self.rows = values, rows

        def __getitem__(self, index):
            if not __debug__:
                raise RuntimeError("Explicit IV64 storage indexing hook refuses -O.")
            reads.append((self.rows, index))
            _, row, column = index
            return self.values[2 * row + column] + (1.0 if row == column == 0 else 0.0)

    def storage(values, rows, cols):
        if not __debug__:
            raise RuntimeError("Explicit IV64 storage hook refuses optimized Python (-O).")
        calls.append((rows, cols, list(values)))
        return Stored(values, rows)

    class Observer:
        def add(self, *args):
            if not __debug__:
                raise RuntimeError("Explicit IV64 observer hook refuses optimized Python (-O).")
            assert len(reads) == 8 and len(calls) == 2
            observed.append(args)

    try:
        _support._storage = storage
        evidence = _first(dict(DEFAULT_IV64), "storage")
        assert calls == [(1, 2, [1, 2]), (3, 2, [1, 2, 0, 3, 2, 4])]
        assert reads == [(1, (0, 0, 0)), (1, (0, 0, 1)), (3, (0, 0, 0)), (3, (0, 0, 1)),
                         (3, (0, 1, 0)), (3, (0, 1, 1)), (3, (0, 2, 0)), (3, (0, 2, 1))]
        assert evidence["one"]["y"] == [2, 2] and evidence["one"]["checksum"] == 4
        assert evidence["three"]["y"] == [2, 2, 0, 3, 2, 4] and evidence["three"]["checksum"] == 13
        reads.clear()
        calls.clear()
        observed = []
        result = evaluate_systems(dict(DEFAULT_IV64), Observer(), "storage")
        assert len(observed) == 78
        assert result["summary"]["oneRowChecksum"] == 4 and result["summary"]["threeRowChecksum"] == 13
        assert next(t for t in result["tensors"] if t["id"] == "storage_toy3_Y")["values"] == [2, 2, 0, 3, 2, 4]
        unknown = MemoryError("storage identity")

        def failed_storage(values, rows, cols):
            if not __debug__:
                raise RuntimeError("Explicit IV64 failing storage hook refuses -O.")
            raise unknown

        _support._storage = failed_storage
        try:
            _first(dict(DEFAULT_IV64), "unknown")
        except BaseException as error:
            assert error is unknown
        else:
            raise AssertionError("Unknown storage error must preserve identity.")
    finally:
        _support._storage = original
    trace = systems_trace()
    assert systems_trace is _support.decoder_trace
    result = evaluate_systems(dict(DEFAULT_IV64), trace, "ordinary")
    assert tuple(result) == ("state", "summary", "tensors", "texts")
    assert len(trace.steps) == 78 and len(result["tensors"]) == 33


def source_self_check():
    if not __debug__:
        raise RuntimeError("Explicit IV64 reference aggregate refuses optimized Python (-O).")
    check_mechanism()
    check_guards()
    check_storage_and_public()
    check_inspection()
    check_public()
    check_once_capture()
    check_trace()


# Additional integer partials are captured here, never recovered during serialization.
def _save_count(frames, tag, inputs, outputs):
    for item in outputs.values():
        if type(item) is not int or not 0 <= item < 2**53:
            raise NumericalFault("UNSUPPORTED_SIZE", "IV64 count intermediates must be nonnegative safe integers.")
    frames.append((tag, dict(inputs), dict(outputs)))


def _cache_details(state, saved):
    B, L, Hkv = state["B"], state["L"], state["Hkv"]
    kBL = B * L
    kGroups = kBL * Hkv
    kRows = kGroups * saved["history"]
    vBL = B * L
    vGroups = vBL * Hkv
    vRows = vGroups * saved["history"]
    totalElements = saved["kElements"] + saved["vElements"]
    return dict(history=saved["history"], kBL=kBL, kGroups=kGroups, kRows=kRows,
                KElements=saved["kElements"], KBytes=saved["kBytes"], vBL=vBL, vGroups=vGroups,
                vRows=vRows, VElements=saved["vElements"], VBytes=saved["vBytes"],
                totalElements=totalElements, totalBytes=saved["bytes"])


def _scratch_details(state, saved, weight_bytes, cache_bytes):
    Bq = state["B"] * saved["queries"]
    fiveM = 5 * state["M"]
    plusF = fiveM + state["F"]
    width = plusF + state["V"]
    featureElements = Bq * width
    BHq = state["B"] * state["Hq"]
    headQueries = BHq * saved["queries"]
    scoreElements = headQueries * saved["history"]
    probabilityElements = headQueries * saved["history"]
    scorePair = scoreElements + probabilityElements
    totalElements = featureElements + scorePair
    weightAndCache = weight_bytes + cache_bytes
    accountedBytes = weightAndCache + saved["bytes"]
    return dict(q=saved["queries"], history=saved["history"], Bq=Bq, fiveM=fiveM, plusF=plusF,
                width=width, featureElements=featureElements, BHq=BHq, headQueries=headQueries,
                scoreElements=scoreElements, probabilityElements=probabilityElements, scorePair=scorePair,
                totalElements=totalElements, scratchBytes=saved["bytes"], weightAndCache=weightAndCache,
                accountedBytes=accountedBytes)


def _planner_details(s, p):
    """Save every adopted integer intermediate alongside the independent FIRST."""
    B, L, T, D, M, Hq, Hkv, F, V, weightBits, kvBits = (s[key] for key in _FIELDS)
    frames, parameterLedger, cacheLedger, causalRows, scratchLedger, appendRows = [], [], [], [], [], []
    d, J, groupWidth = p["d"], p["J"], p["groupWidth"]
    weightBytesPerScalar, kvBytesPerScalar = p["weightBytesEach"], p["cacheBytesEach"]
    _save_count(frames, "dimensions", dict(M=M, Hq=Hq, Hkv=Hkv, weightBits=weightBits, kvBits=kvBits, bitsPerByte=8),
                dict(d=d, J=J, groupWidth=groupWidth, weightBytesPerScalar=weightBytesPerScalar, kvBytesPerScalar=kvBytesPerScalar))
    for h, group in enumerate(p["groups"]):
        _save_count(frames, "map_" + str(h), dict(h=h, groupWidth=groupWidth), dict(group=group))
    partial = 0
    for n, (inputWidth, outputWidth) in enumerate(((M, M), (M, J), (M, J), (M, M), (M, F), (F, M))):
        previous, product = partial, p["matrixParameters"][n]
        partial = previous + product
        parameterLedger.extend((inputWidth, outputWidth, product, partial))
        _save_count(frames, "parameter_" + str(n), dict(n=n, inputWidth=inputWidth, outputWidth=outputWidth, previous=previous),
                    dict(product=product, partial=partial))
    A = p["layerParameters"]
    embeddingParameters = p["embeddingParameters"]
    layerParameters = L * A
    parameters, weightBytes, metadataBytes = p["parameters"], p["weightBytes"], p["metadataBytes"]
    representedBytes = weightBytes + metadataBytes
    weights = dict(embeddingParameters=embeddingParameters, layerParameters=layerParameters, parameters=parameters,
                   weightBytes=weightBytes, metadataBytes=metadataBytes, representedBytes=representedBytes)
    _save_count(frames, "weights", dict(V=V, M=M, L=L, A=A, weightBytesPerScalar=weightBytesPerScalar), weights)
    layerMatrixMAC, readoutMAC = L * A, M * V
    baseMACPerToken = p["baseMAC"]
    _save_count(frames, "base", dict(L=L, A=A, M=M, V=V),
                dict(layerMatrixMAC=layerMatrixMAC, readoutMAC=readoutMAC, baseMACPerToken=baseMACPerToken))
    growth = _cache_details(s, p["growthCache"])
    cacheInputs = dict(B=B, L=L, Hkv=Hkv, history=1, d=d, kvBytesPerScalar=kvBytesPerScalar)
    _save_count(frames, "cache_growth", cacheInputs, growth)
    cacheLedger.extend(growth[key] for key in ("history", "KElements", "VElements", "totalElements", "KBytes", "VBytes", "totalBytes"))
    BL = B * L
    BLHq = BL * Hq
    prefillHeadQueries = BLHq * T
    prefillDenseCells = p["denseCells"]
    _save_count(frames, "dense", dict(B=B, L=L, Hq=Hq, T=T),
                dict(BL=BL, BLHq=BLHq, prefillHeadQueries=prefillHeadQueries, prefillDenseCells=prefillDenseCells))
    causalSum = 0
    for i in range(T):
        keys, previous = i + 1, causalSum
        causalSum = previous + keys
        causalRows.extend((keys, previous, causalSum))
        _save_count(frames, "causal_" + str(i), dict(i=i, previous=previous), dict(keys=keys, partial=causalSum))
    nextT = T + 1
    triangleProduct = T * nextT
    triangle = triangleProduct // 2
    prefillAllowedCells = BLHq * causalSum
    closedAllowedCells = BLHq * triangle
    if prefillAllowedCells != closedAllowedCells or prefillAllowedCells != p["allowedCells"]:
        raise RuntimeError("IV64 causal counts must match the closed form.")
    _save_count(frames, "allowed", dict(T=T, BLHq=BLHq, causalSum=causalSum, divisor=2),
                dict(nextT=nextT, triangleProduct=triangleProduct, triangle=triangle,
                     prefillAllowedCells=prefillAllowedCells, closedAllowedCells=closedAllowedCells))
    prefillCache = _cache_details(s, p["prefillCache"])
    _save_count(frames, "cache_prefill", dict(cacheInputs, history=T), prefillCache)
    cacheLedger.extend(prefillCache[key] for key in ("history", "KElements", "VElements", "totalElements", "KBytes", "VBytes", "totalBytes"))
    prefillScratch = _scratch_details(s, p["prefillScratch"], representedBytes, prefillCache["totalBytes"])
    scratchInputs = dict(B=B, q=T, history=T, M=M, F=F, V=V, Hq=Hq, featureBuffers=5, activationBytes=4,
                         representedBytes=representedBytes, cacheBytes=prefillCache["totalBytes"])
    _save_count(frames, "scratch_prefill", scratchInputs, prefillScratch)
    scratchLedger.extend(prefillScratch.values())
    prefillRows = B * T
    prefillBaseMAC = prefillRows * baseMACPerToken
    prefillScoreMAC = d * prefillDenseCells
    prefillMessageMAC = d * prefillDenseCells
    prefillBaseAndScores = prefillBaseMAC + prefillScoreMAC
    prefillMAC = p["prefillMAC"]
    _save_count(frames, "prefill", dict(B=B, T=T, baseMACPerToken=baseMACPerToken, d=d, prefillDenseCells=prefillDenseCells),
                dict(prefillRows=prefillRows, prefillBaseMAC=prefillBaseMAC, prefillScoreMAC=prefillScoreMAC,
                     prefillMessageMAC=prefillMessageMAC, prefillBaseAndScores=prefillBaseAndScores, prefillMAC=prefillMAC))
    appendScoreCells, appendMAC = 0, 0
    finalCache, finalScratch = prefillCache, prefillScratch
    for row in p["appends"]:
        j, history, scoreCells, baseMAC, matrixMAC = (row[key] for key in ("j", "history", "cells", "baseMAC", "mac"))
        scoreMAC = d * scoreCells
        messageMAC = d * scoreCells
        baseAndScores = baseMAC + scoreMAC
        previousCells, previousMAC = appendScoreCells, appendMAC
        appendScoreCells = previousCells + scoreCells
        appendMAC = previousMAC + matrixMAC
        _save_count(frames, "append_" + str(j), dict(T=T, j=j, BLHq=BLHq, B=B, baseMACPerToken=baseMACPerToken,
                    d=d, previousCells=previousCells, previousMAC=previousMAC),
                    dict(history=history, scoreCells=scoreCells, baseMAC=baseMAC, scoreMAC=scoreMAC, messageMAC=messageMAC,
                         baseAndScores=baseAndScores, matrixMAC=matrixMAC, appendScoreCells=appendScoreCells, appendMAC=appendMAC))
        finalCache = _cache_details(s, row["cache"])
        _save_count(frames, "cache_append_" + str(j), dict(cacheInputs, history=history), finalCache)
        cacheLedger.extend(finalCache[key] for key in ("history", "KElements", "VElements", "totalElements", "KBytes", "VBytes", "totalBytes"))
        finalScratch = _scratch_details(s, row["scratch"], representedBytes, finalCache["totalBytes"])
        _save_count(frames, "scratch_append_" + str(j), dict(scratchInputs, q=1, history=history, cacheBytes=finalCache["totalBytes"]), finalScratch)
        scratchLedger.extend(finalScratch.values())
        appendRows.extend((j, history, scoreCells, matrixMAC, finalCache["KBytes"], finalCache["VBytes"], finalCache["totalBytes"],
                           finalScratch["scratchBytes"], finalScratch["accountedBytes"], appendScoreCells, appendMAC))
    DT, nextD = D * T, D + 1
    appendTriangleProduct = D * nextD
    appendTriangle = appendTriangleProduct // 2
    historySum = DT + appendTriangle
    closedAppendCells, closedAppendMAC = p["closedAppendCells"], p["closedAppendMAC"]
    batchAppends = B * D
    appendBaseMAC = batchAppends * baseMACPerToken
    appendScoreMAC = d * closedAppendCells
    appendMessageMAC = d * closedAppendCells
    appendBaseAndScores = appendBaseMAC + appendScoreMAC
    if appendScoreCells != closedAppendCells or appendMAC != closedAppendMAC:
        raise RuntimeError("IV64 ordered append totals must match the closed form.")
    _save_count(frames, "appendClosed", dict(D=D, T=T, BLHq=BLHq, B=B, baseMACPerToken=baseMACPerToken, d=d,
                divisor=2, appendScoreCells=appendScoreCells, appendMAC=appendMAC),
                dict(DT=DT, nextD=nextD, appendTriangleProduct=appendTriangleProduct, appendTriangle=appendTriangle,
                     historySum=historySum, closedAppendCells=closedAppendCells, batchAppends=batchAppends,
                     appendBaseMAC=appendBaseMAC, appendScoreMAC=appendScoreMAC, appendMessageMAC=appendMessageMAC,
                     appendBaseAndScores=appendBaseAndScores, closedAppendMAC=closedAppendMAC))
    analytical = dict(d=d, J=J, groupWidth=groupWidth, parameters=parameters, weightBytes=weightBytes, metadataBytes=metadataBytes,
                     prefillKBytes=prefillCache["KBytes"], prefillVBytes=prefillCache["VBytes"], prefillCacheBytes=prefillCache["totalBytes"],
                     finalKBytes=finalCache["KBytes"], finalVBytes=finalCache["VBytes"], finalCacheBytes=finalCache["totalBytes"], cacheGrowthBytes=growth["totalBytes"],
                     prefillDenseCells=prefillDenseCells, prefillAllowedCells=prefillAllowedCells, appendScoreCells=appendScoreCells,
                     baseMACPerToken=baseMACPerToken, prefillMAC=prefillMAC, appendMAC=appendMAC, totalMAC=p["totalMAC"], matrixFLOPs=p["matrixFLOPs"],
                     prefillScratchBytes=prefillScratch["scratchBytes"], prefillAccountedBytes=prefillScratch["accountedBytes"],
                     finalScratchBytes=finalScratch["scratchBytes"], finalAccountedBytes=finalScratch["accountedBytes"],
                     finalHistory=p["finalHistory"], selectedOutputsWithoutEOS=nextD)
    _save_count(frames, "totals", dict(prefillMAC=prefillMAC, appendMAC=appendMAC, T=T, D=D, two=2), analytical)
    return dict(frames=frames, analytical=analytical, parameterLedger=parameterLedger,
                weightLedger=[embeddingParameters, layerParameters, parameters, weightBytesPerScalar, weightBytes, metadataBytes, representedBytes],
                cacheLedger=cacheLedger, causalRows=causalRows,
                prefillCounts=[prefillDenseCells, prefillAllowedCells, prefillMAC, prefillScratch["scratchBytes"], prefillScratch["accountedBytes"]],
                appendRows=appendRows, appendTotals=[appendScoreCells, closedAppendCells, historySum, appendBaseMAC, appendScoreMAC, appendMessageMAC, appendMAC],
                scratchLedger=scratchLedger)


def _inspection(toy):
    """Copy saved independent scalar evidence; no floating arithmetic here."""
    affine1, affine2, folds = [], [], []
    for stage, before, after in toy["operations"]:
        if stage in ("toy first affine", "toy second affine"):
            target = affine1 if stage == "toy first affine" else affine2
            target.extend((before["operand"], before["weight"], after["product"], before["previous"], after["partial"]))
        elif stage == "toy ordinary indexed checksum":
            folds.extend((before["previous"], before["actual"], after["checksum"]))
    return _freeze(dict(algorithm="iv64-mlp-ordered-fold-v1", rows=toy["rows"], X=toy["x"], W1=toy["w1"], W2=toy["w2"],
                        affine1=affine1, hiddenLinear=toy["linear"], hidden=toy["hidden"], affine2=affine2,
                        Y=toy["y"], checksumFolds=folds, checksum=toy["checksum"], productsPerRow=8, additionsPerRow=8, reluPerRow=2))


def toy_inspection(rows):
    """One independent completed run's saved inspection, not a callable factory."""
    return _inspection(_toy(rows, _Capture()))


# Owner-adopted literal prose only; numerical evidence remains independently computed.
_COUNT_METADATA = {
    "dimensions": ("Derive head widths and hypothetical scalar bytes",
        "d=M/Hq; J=Hkv*d; groupWidth=Hq/Hkv; weightBytesPerScalar=weightBits/8; kvBytesPerScalar=kvBits/8",
        "All eleven raw fields have already passed structural, finite, integer and sharing checks. Bit choices change logical payload only; the real toy always uses binary64."),
    "map": ("Query head {h}: shared K and V group", "group=floor(h/groupWidth)",
        "Contiguous sharing uses this same group for keys and values. It does not merge query heads or expand the stored KV groups."),
    "parameter": ("Per-layer {name} weights", "product=inputWidth*outputWidth; partial=previous+product",
        "Count every scalar in this bias-free row-feature matrix, then add it in Q,K,V,O,FF1,FF2 order. Distinct layers will each store this complete set."),
    "weights": ("Store tied embeddings once and distinct layers separately",
        "embeddingParameters=V*M; layerParameters=L*A; parameters=embeddingParameters+layerParameters; weightBytes=parameters*weightBytesPerScalar; metadataBytes=0; representedBytes=weightBytes+metadataBytes",
        "The input embedding and all-row output readout share one table. Zero metadata is an explicit fictional raw-format assumption, not a claim about actual quantized checkpoints."),
    "base": ("Matrix terms for one processed token", "layerMatrixMAC=L*A; readoutMAC=M*V; baseMACPerToken=layerMatrixMAC+readoutMAC",
        "Every processed row gets all layer projections, the ordinary two-matrix FFN and the tied-table readout. Attention contractions are added separately."),
    "cache": ("Logical K plus V payload: {tag}",
        "kBL=B*L; kGroups=kBL*Hkv; kRows=kGroups*history; KElements=kRows*d; KBytes=KElements*kvBytesPerScalar; vBL=B*L; vGroups=vBL*Hkv; vRows=vGroups*history; VElements=vRows*d; VBytes=VElements*kvBytesPerScalar; totalElements=KElements+VElements; totalBytes=KBytes+VBytes",
        "Count original K and V groups separately, then sum once. This is logical represented storage across layers, without query tensors, expanded KV copies, allocator overhead or measured traffic. The growth row counts one added history position."),
    "dense": ("Dense computed prefill score cells", "BL=B*L; BLHq=BL*Hq; prefillHeadQueries=BLHq*T; prefillDenseCells=prefillHeadQueries*T",
        "The declared dense algorithm computes forbidden future scores and dense probability-times-value products too. Hq counts score paths; Hkv is not the score multiplier."),
    "causal": ("Prompt query {i}: count allowed keys", "keys=i+1; partial=previous+keys",
        "Causal eligibility includes this position itself. This ordered triangle describes allowed cells, not reduced dense matrix work."),
    "allowed": ("Separate causal eligibility from dense computed cells",
        "nextT=T+1; triangleProduct=T*nextT; triangle=triangleProduct/2; prefillAllowedCells=BLHq*causalSum; closedAllowedCells=BLHq*triangle",
        "The actual increasing-query sum and its closed form are both retained. Dense computed cells remain the arithmetic multiplier."),
    "scratch": ("Declared one-layer scratch: {tag}",
        "Bq=B*q; fiveM=5*M; plusF=fiveM+F; width=plusF+V; featureElements=Bq*width; BHq=B*Hq; headQueries=BHq*q; scoreElements=headQueries*history; probabilityElements=headQueries*history; scorePair=scoreElements+probabilityElements; totalElements=featureElements+scorePair; scratchBytes=4*totalElements; weightAndCache=representedBytes+cacheBytes; accountedBytes=weightAndCache+scratchBytes",
        "Five M-wide buffers are X/residual, Q, joined messages, attention projection and FFN output; also retain F-wide hidden, V-wide logits and separate one-layer scores/probabilities. Four bytes per scalar is hypothetical activation accounting. This ledger is not physical peak allocation, bandwidth or runtime heap usage."),
    "prefill": ("Matrix MACs for the actual planned prefill",
        "prefillRows=B*T; prefillBaseMAC=prefillRows*baseMACPerToken; prefillScoreMAC=d*prefillDenseCells; prefillMessageMAC=d*prefillDenseCells; prefillBaseAndScores=prefillBaseMAC+prefillScoreMAC; prefillMAC=prefillBaseAndScores+prefillMessageMAC",
        "Both dense attention contractions count every computed cell. Matrix MACs exclude softmax, ReLU, residuals, lookup, control, copies, checksum, allocation and data movement."),
    "append": ("Append pass {j}: include its own K and V",
        "history=T+j; scoreCells=BLHq*history; baseMAC=B*baseMACPerToken; scoreMAC=d*scoreCells; messageMAC=d*scoreCells; baseAndScores=baseMAC+scoreMAC; matrixMAC=baseAndScores+messageMAC; appendScoreCells=previousCells+scoreCells; appendMAC=previousMAC+matrixMAC",
        "One new query per sequence attends through T+j, including its own position. Increase j in order and retain the real computed row and both running totals."),
    "appendClosed": ("Retain the append closed form alongside actual rows",
        "DT=D*T; nextD=D+1; appendTriangleProduct=D*nextD; appendTriangle=appendTriangleProduct/2; historySum=DT+appendTriangle; closedAppendCells=BLHq*historySum; batchAppends=B*D; appendBaseMAC=batchAppends*baseMACPerToken; appendScoreMAC=d*closedAppendCells; appendMessageMAC=d*closedAppendCells; appendBaseAndScores=appendBaseMAC+appendScoreMAC; closedAppendMAC=appendBaseAndScores+appendMessageMAC",
        "The closed form checks the increasing-j row aggregate without substituting a fictional table. D=0 gives real zero aggregate work and no append rows."),
    "totals": ("Keep analytical resources separate from neural correctness and time",
        "totalMAC=prefillMAC+appendMAC; matrixFLOPs=2*totalMAC; finalHistory=T+D; selectedOutputsWithoutEOS=D+1; other fields copy saved counts",
        "D counts appended forward passes. With a nonempty prompt, no EOS and stopping immediately after the final selection, G=D+1 selected outputs leaves the final selected token outside cache. FLOPs mean matrix operations only. No elapsed time follows."),
}
_PARAMETER_NAMES = ("Q", "K", "V", "O", "FF1", "FF2")
_TEXTS = dict(
    parameterFields=["inputWidth", "outputWidth", "product", "partial"],
    weightFields=["embeddingParameters", "layerParameters", "parameters", "weightBytesPerScalar", "weightBytes", "metadataBytes", "representedBytes"],
    cacheFields=["history", "KElements", "VElements", "totalElements", "KBytes", "VBytes", "totalBytes"],
    causalFields=["keys", "previous", "partial"], prefillFields=["denseCells", "allowedCells", "matrixMAC", "scratchBytes", "accountedBytes"],
    appendFields=["j", "history", "scoreCells", "matrixMAC", "KBytes", "VBytes", "cacheBytes", "scratchBytes", "accountedBytes", "cumulativeScoreCells", "cumulativeMAC"],
    appendTotalFields=["actualScoreCells", "closedScoreCells", "historySum", "baseMAC", "scoreMAC", "messageMAC", "actualMAC"],
    scratchFields=["q", "history", "Bq", "fiveM", "plusF", "width", "featureElements", "BHq", "headQueries", "scoreElements", "probabilityElements", "scorePair", "totalElements", "scratchBytes", "weightAndCache", "accountedBytes"],
    affineFields=["left", "right", "product", "previous", "sum"], foldFields=["previous", "value", "sum"],
    workCountFields=["products", "affineAdditions", "reluDecisions", "checksumAdditions"],
    toyAlgorithm="iv64-mlp-ordered-fold-v1", toyEvidence="probe-correctness", timingStatus="NOT_MEASURED",
    architecturePolicy="Hypothetical bias-free decoder-shaped accounting: L distinct layers, tied embedding/readout [V,M] stored once, Q/O [M,M], K/V [M,J], ordinary FFN [M,F] then [F,M]. No norm, position, bias or gating parameters; no padding, EOS, early stop, scheduler or queue. All processed rows get readout. No hypothetical neural array is allocated.",
    axesPolicy="Analytical shapes only: X [B,q,M], Q [B,Hq,q,d], each per-layer original K/V [B,Hkv,S,d], scores/probabilities [B,Hq,q,S], joined [B,q,M], logits [B,q,V]. Prefill q=S=T; append q=1,S=T+j. Layers contribute counts, never an allocated rank-five cache.",
    countPolicy="Exact nonnegative integer factors and ordered sums below 2^53. Dense computed prefill cells and causal-allowed cells are separate. Both K and V are counted once, using Hkv; score paths use Hq. MAC means a scalar matrix product term; matrix FLOPs=2*MAC, not all executed operations or fused instruction counts.",
    scratchPolicy="Declared one-layer simultaneous buffer ledger only: five M-wide arrays, one F-wide hidden, one V-wide logits, separate scores and probabilities at hypothetical four bytes/scalar. Retain all-layer cache and shared weights separately. Exclude masks, IDs, selection buffers, headers, alignment, allocator reservation, library temporaries, traces, JIT/code/OS/device copies and traffic; no physical peak or bandwidth claim.",
    representationPolicy="weightBits/kvBits choose uniform represented bytes only; metadata=0 is an explicit fictional raw-format assumption. No packing, scales, zero points, rounding, quantization, cast or quality experiment. Fixed toy inputs, weights and buffers remain binary64 at every planner choice.",
    generationPolicy="D counts appended forward passes, not selected tokens. With nonempty prompt, G>=1, no EOS and stop after the final selection, D=G-1 and cache length T+D excludes the final selected token. Forwarding it is a different policy. No actual generation is performed.",
    toyPolicy="Independent one-row then three-row factories each run exactly once. Eight products and eight additions per row in affine paths, two ReLU decisions, plus two checksum additions and buffer/index/control work. Per coordinate start literal +0, compute both terms in increasing feature order; inactive ReLU is literal +0. Inspection and trace copy saved floats only. These hand-set untrained independent samples are not a transformer, attention, cache, token or server benchmark.",
    rolePolicy="Raw state, counts, dimensions, indices, metadata and WorkCounts use VALUE (D=-0 equals zero). Every other toy tensor value and every toy floating frame operand/result/checksum/copy uses WORD, including literal +0, computed -0 and integral-looking floats. No native elementary functions or native witness fields exist.",
    timingPolicy="NOT_MEASURED has no numeric duration or rate. This pure model never samples a clock, warms up or repeats work. A separate parent-owned explicit-action controller must reuse createToyWork; synthetic clocks cannot establish real measurement. Counts and checksum correctness do not prove speedup, memory-boundness, hardware execution or quality.",
    validationPolicy="SOURCE ONLY: all executable checks, canonical/oracle parity, typecheck, build, browser, accessibility, offline and timing checks remain UNRUN under the human FluxGeo hold. Owner adoption is separate from runtime acceptance.",
)


def _tensor(identifier, shape, axes, values, provenance, precision):
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype="float64", values=list(values),
                provenance=provenance, precision=precision)


def _count_binding(counts, trace, prefix):
    for tag, inputs, outputs in counts["frames"]:
        category, _, suffix = tag.partition("_")
        label, equation, explanation = _COUNT_METADATA[category]
        if category == "map":
            label = label.format(h=inputs["h"])
        elif category == "parameter":
            label = label.format(name=_PARAMETER_NAMES[inputs["n"]])
        elif category == "causal":
            label = label.format(i=inputs["i"])
        elif category in ("cache", "scratch"):
            label = label.format(tag=suffix)
        elif category == "append":
            label = label.format(j=inputs["j"])
        trace.add(prefix + "_" + tag, label, equation, explanation, inputs, outputs)


def _preview_binding(toy, trace, prefix, tensors):
    p = _inspection(toy)
    rows = p["rows"]
    tag = prefix + "_toy" + str(rows)
    for r in range(rows):
        for c in range(2):
            for k in range(2):
                offset = ((r * 2 + c) * 2 + k) * 5
                trace.add(f"{tag}_a1_{r}_{c}_{k}", f"Toy {rows}: first affine row {r}, hidden {c}, term {k}",
                    "product=left*right; sum=previous+product",
                    "Copy the actual saved binary64 operands, product and partial from the one completed factory run. The first partial starts at literal +0; no zero product is skipped and no arithmetic is replayed here.",
                    dict(r=r, c=c, k=k, left=p["affine1"][offset], right=p["affine1"][offset + 1], previous=p["affine1"][offset + 3]),
                    dict(product=p["affine1"][offset + 2], sum=p["affine1"][offset + 4]))
            trace.add(f"{tag}_relu_{r}_{c}", f"Toy {rows}: ReLU row {r}, hidden {c}", "value=linear>0 ? linear : +0",
                "Copy the saved hidden value after the actual ReLU decision. Literal +0 is the inactive branch; no bias is added.",
                dict(r=r, c=c, linear=p["hiddenLinear"][2 * r + c], zero=0.0), dict(value=p["hidden"][2 * r + c]))
        for c in range(2):
            for k in range(2):
                offset = ((r * 2 + c) * 2 + k) * 5
                trace.add(f"{tag}_a2_{r}_{c}_{k}", f"Toy {rows}: second affine row {r}, output {c}, term {k}",
                    "product=left*right; sum=previous+product",
                    "Copy saved hidden/weight operands, product and partial. Both terms were multiplied and added in increasing hidden-feature order from literal +0, with separate binary64 operations.",
                    dict(r=r, c=c, k=k, left=p["affine2"][offset], right=p["affine2"][offset + 1], previous=p["affine2"][offset + 3]),
                    dict(product=p["affine2"][offset + 2], sum=p["affine2"][offset + 4]))
        for c in range(2):
            offset = (2 * r + c) * 3
            trace.add(f"{tag}_checksum_{r}_{c}", f"Toy {rows}: consume output row {r}, coordinate {c}", "sum=previous+value",
                "Copy the actual saved row-major checksum fold after both output coordinates of this row were computed. This is correctness evidence, with no elapsed-time claim.",
                dict(r=r, c=c, previous=p["checksumFolds"][offset], value=p["checksumFolds"][offset + 1]), dict(sum=p["checksumFolds"][offset + 2]))
    products, additions, reluDecisions, checksumAdditions = toy["workCounts"]
    trace.add(tag + "_complete", f"Toy {rows}: one complete untimed batch",
        "checksum=copied saved fold; products=rows*8; additions=rows*8; reluDecisions=rows*2; checksumAdditions=rows*2",
        "The pure helper creates this independent workspace and runs it exactly once. No warmup, repetition, clock, asynchronous work or hypothetical planner dtype conversion occurs. Buffer stores and loop/index/control work are additional factory work.",
        dict(rows=rows, returnedChecksum=p["checksum"], productsPerRow=p["productsPerRow"], additionsPerRow=p["additionsPerRow"], reluPerRow=p["reluPerRow"]),
        dict(checksum=p["checksum"], products=products, additions=additions, reluDecisions=reluDecisions, checksumAdditions=checksumAdditions))
    specs = (
        ("X", [rows, 2], ["Row", "Input"], "X", "Actual fixed binary64 row-feature input; independent sample rows, not autoregressive tokens."),
        ("W1", [2, 2], ["Input", "Hidden"], "W1", "Actual fixed untrained row-feature first weights [[1,-1],[1,1]]; zero biases are omitted, not added."),
        ("W2", [2, 2], ["Hidden", "Output"], "W2", "Actual fixed untrained row-feature second weights [[1,2],[-1,1]]; shared by all rows."),
        ("Affine1", [rows, 2, 2, 5], ["Row", "Hidden", "Input", "AffineField"], "affine1", "Saved left,right,product,previous,sum per first-affine term, in row,hidden,input order. Every entry is a binary64 WORD, including +0 and computed -0."),
        ("HiddenLinear", [rows, 2], ["Row", "Hidden"], "hiddenLinear", "Saved final first-affine partials before ReLU; no floating recomputation while inspecting or tracing."),
        ("Hidden", [rows, 2], ["Row", "Hidden"], "hidden", "Saved actual ReLU outputs, with literal +0 for linear<=0."),
        ("Affine2", [rows, 2, 2, 5], ["Row", "Output", "Hidden", "AffineField"], "affine2", "Saved left,right,product,previous,sum per second-affine term, in row,output,hidden order. All zero products execute."),
        ("Y", [rows, 2], ["Row", "Output"], "Y", "Saved actual second-affine outputs consumed by the checksum; no constant-result replacement."),
        ("ChecksumFolds", [rows, 2, 3], ["Row", "Output", "FoldField"], "checksumFolds", "Saved previous,value,sum per actual row-major checksum addition, initialized literal +0."),
    )
    for suffix, shape, axes, field, provenance in specs:
        tensors.append(_tensor(tag + "_" + suffix, shape, axes, p[field], provenance, 8))
    tensors.append(_tensor(tag + "_Checksum", [1], ["Scalar"], [p["checksum"]],
        "Copy of the completed factory checksum WORD; deterministic correctness only, never a duration or measurement.", 8))
    tensors.append(_tensor(tag + "_WorkCounts", [4], ["WorkCount"], toy["workCounts"],
        "products,affineAdditions,reluDecisions,checksumAdditions for one complete batch; loop/index/control/buffer stores are additional.", 0))
    return p["checksum"]


def evaluate_systems(value, trace, prefix):
    """Project one complete saved capture; observer callbacks occur afterward."""
    evidence = _first(value, prefix)
    state, counts = evidence["state"], evidence["counts"]
    D, T, Hq = state["D"], state["T"], state["Hq"]
    _count_binding(counts, trace, prefix)
    specs = [
        ("RawState", [11], ["RawField"], [state[key] for key in _FIELDS], "All eleven captured raw VALUE fields in texts.rawFields order; D=-0 is VALUE zero."),
        ("HeadToGroup", [Hq], ["QueryHead"], evidence["planner"]["groups"], "Contiguous shared K/V group per query head; no expanded cache is allocated."),
        ("ParameterLedger", [6, 4], ["Matrix", "ParameterField"], counts["parameterLedger"], "Q,K,V,O,FF1,FF2 rows; inputWidth,outputWidth,product,partial. Only scalar count evidence, never allocated model weights."),
        ("WeightLedger", [7], ["WeightField"], counts["weightLedger"], "embeddingParameters,layerParameters,parameters,weightBytesPerScalar,weightBytes,metadataBytes,representedBytes; zero metadata is an assumption."),
        ("CacheLedger", [D + 2, 7], ["CacheStage", "CacheField"], counts["cacheLedger"], "Rows: one-position growth, prefill, then performed append passes in increasing j. Fields: history,KElements,VElements,totalElements,KBytes,VBytes,totalBytes. No hypothetical cache tensor is allocated."),
        ("CausalRows", [T, 3], ["PromptQuery", "CausalField"], counts["causalRows"], "keys,previous,partial for actual increasing-query causal eligibility; dense computed work stays separate."),
        ("PrefillCounts", [5], ["PrefillField"], counts["prefillCounts"], "denseCells,allowedCells,matrixMAC,scratchBytes,accountedBytes for prefill; counts are not observations."),
    ]
    if D > 0:
        specs.append(("AppendRows", [D, 11], ["AppendPass", "AppendField"], counts["appendRows"],
            "j,history,scoreCells,matrixMAC,KBytes,VBytes,cacheBytes,scratchBytes,accountedBytes,cumulativeScoreCells,cumulativeMAC for performed passes only. Absent when D=0."))
    specs.extend((
        ("AppendTotals", [7], ["AppendTotalField"], counts["appendTotals"], "actualScoreCells,closedScoreCells,historySum,baseMAC,scoreMAC,messageMAC,actualMAC; a computed zero aggregate is retained at D=0."),
        ("ScratchLedger", [D + 1, 16], ["ScratchStage", "ScratchField"], counts["scratchLedger"], "Prefill then performed append rows. q,history,Bq,fiveM,plusF,width,featureElements,BHq,headQueries,scoreElements,probabilityElements,scorePair,totalElements,scratchBytes,weightAndCache,accountedBytes. Declared one-layer buffers only, not physical peak memory."),
        ("AnalyticalSummary", [27], ["AnalyticalField"], list(counts["analytical"].values()), "Saved analytical VALUE counts in texts.analyticalFields order; no toy float, clock, duration or rate."),
    ))
    tensors = [_tensor(prefix + "_" + suffix, shape, axes, values, provenance, 0) for suffix, shape, axes, values, provenance in specs]
    oneRowChecksum = _preview_binding(evidence["one"], trace, prefix, tensors)
    threeRowChecksum = _preview_binding(evidence["three"], trace, prefix, tensors)
    summary = dict(counts["analytical"], oneRowChecksum=oneRowChecksum, threeRowChecksum=threeRowChecksum)
    texts = dict(rawFields=list(_FIELDS), analyticalFields=list(counts["analytical"]), parameterNames=list(_PARAMETER_NAMES),
                 parameterFields=_TEXTS["parameterFields"], weightFields=_TEXTS["weightFields"],
                 cacheStages=["growth", "prefill"] + ["append_" + str(j) for j in range(1, D + 1)])
    for key in ("cacheFields", "causalFields", "prefillFields", "appendFields", "appendTotalFields", "scratchFields", "affineFields", "foldFields", "workCountFields",
                "toyAlgorithm", "toyEvidence", "timingStatus"):
        texts[key] = _TEXTS[key]
    texts["appendAbsence"] = (
        "D=0: no appended forward pass occurred; AppendRows and last-append detail are absent. Final cache and scratch copy prefill; append aggregates are computed zero."
        if D == 0 else "No absence: every requested append pass has its saved row, cache and scratch counts.")
    for key in ("architecturePolicy", "axesPolicy", "countPolicy", "scratchPolicy", "representationPolicy", "generationPolicy", "toyPolicy", "rolePolicy", "timingPolicy", "validationPolicy"):
        texts[key] = _TEXTS[key]
    return _freeze(dict(state=state, summary=summary, tensors=tensors, texts=texts))


def _check_words(actual, expected):
    if not __debug__:
        raise RuntimeError("Explicit IV64 word comparison refuses optimized Python (-O).")
    import struct
    if type(expected) in (dict, _support._FrozenDict):
        assert type(actual) in (dict, _support._FrozenDict) and tuple(actual) == tuple(expected)
        for key in expected:
            _check_words(actual[key], expected[key])
    elif type(expected) in (list, tuple, _support._FrozenList):
        assert type(actual) in (list, tuple, _support._FrozenList) and len(actual) == len(expected)
        for left, right in zip(actual, expected):
            _check_words(left, right)
    elif type(expected) in (int, float):
        assert type(actual) in (int, float) and struct.pack(">d", actual) == struct.pack(">d", expected)
    else:
        assert type(actual) is type(expected) and actual == expected


def check_inspection():
    if not __debug__:
        raise RuntimeError("Explicit IV64 inspection check refuses optimized Python (-O).")
    keys = ("algorithm", "rows", "X", "W1", "W2", "affine1", "hiddenLinear", "hidden", "affine2", "Y", "checksumFolds",
            "checksum", "productsPerRow", "additionsPerRow", "reluPerRow")
    a1 = [
        1.0, 1.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 1.0,
        1.0, -1.0, -1.0, 0.0, -1.0, 0.0, 1.0, 0.0, -1.0, -1.0,
        0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0, 0.0, 1.0,
        0.0, -1.0, -0.0, 0.0, 0.0, 1.0, 1.0, 1.0, 0.0, 1.0,
        1.0, 1.0, 1.0, 0.0, 1.0, 1.0, 1.0, 1.0, 1.0, 2.0,
        1.0, -1.0, -1.0, 0.0, -1.0, 1.0, 1.0, 1.0, -1.0, 0.0,
    ]
    a2 = [
        1.0, 1.0, 1.0, 0.0, 1.0, 0.0, -1.0, -0.0, 1.0, 1.0,
        1.0, 2.0, 2.0, 0.0, 2.0, 0.0, 1.0, 0.0, 2.0, 2.0,
        1.0, 1.0, 1.0, 0.0, 1.0, 1.0, -1.0, -1.0, 1.0, 0.0,
        1.0, 2.0, 2.0, 0.0, 2.0, 1.0, 1.0, 1.0, 2.0, 3.0,
        2.0, 1.0, 2.0, 0.0, 2.0, 0.0, -1.0, -0.0, 2.0, 2.0,
        2.0, 2.0, 4.0, 0.0, 4.0, 0.0, 1.0, 0.0, 4.0, 4.0,
    ]
    folds = [0.0, 1.0, 1.0, 1.0, 2.0, 3.0, 3.0, 0.0, 3.0, 3.0, 3.0, 6.0, 6.0, 2.0, 8.0, 8.0, 4.0, 12.0]
    for rows in (1, 3):
        p = toy_inspection(rows)
        assert tuple(p) == keys
        expected = dict(algorithm="iv64-mlp-ordered-fold-v1", rows=rows,
                        X=[1.0, 0.0] if rows == 1 else [1.0, 0.0, 0.0, 1.0, 1.0, 1.0],
                        W1=[1.0, -1.0, 1.0, 1.0], W2=[1.0, 2.0, -1.0, 1.0],
                        affine1=a1[:20 * rows], hiddenLinear=[1.0, -1.0, 1.0, 1.0, 2.0, 0.0][:2 * rows],
                        hidden=[1.0, 0.0, 1.0, 1.0, 2.0, 0.0][:2 * rows], affine2=a2[:20 * rows],
                        Y=[1.0, 2.0, 0.0, 3.0, 2.0, 4.0][:2 * rows], checksumFolds=folds[:6 * rows],
                        checksum=3.0 if rows == 1 else 12.0, productsPerRow=8, additionsPerRow=8, reluPerRow=2)
        _check_words(p, expected)
        again = toy_inspection(rows)
        assert p is not again
        for field in keys[2:11]:
            assert p[field] is not again[field]
            try:
                p[field][0] = 7.0
            except TypeError:
                pass
            else:
                raise AssertionError("Inspection arrays must be detached immutable copies.")
        try:
            p["checksum"] = 0.0
        except TypeError:
            pass
        else:
            raise AssertionError("Inspection record must be immutable.")
    for rows, code, reason in ((True, "NONFINITE", "rows must be an actual finite number."),
                               (10**400, "NONFINITE", "rows must be an actual finite number."),
                               (2, "INVALID_INPUT", "rows must be exactly 1 or 3.")):
        try:
            toy_inspection(rows)
        except NumericalFault as error:
            assert type(error) is NumericalFault and (error.code, error.reason) == (code, reason)
        else:
            raise AssertionError("Inspection rows must validate before allocation.")


def check_public():
    if not __debug__:
        raise RuntimeError("Explicit IV64 public helper check refuses optimized Python (-O).")
    expected_summary = dict(d=2, J=2, groupWidth=2, parameters=256, weightBytes=512, metadataBytes=0,
        prefillKBytes=24, prefillVBytes=24, prefillCacheBytes=48, finalKBytes=40, finalVBytes=40, finalCacheBytes=80,
        cacheGrowthBytes=16, prefillDenseCells=36, prefillAllowedCells=24, appendScoreCells=36, baseMACPerToken=256,
        prefillMAC=912, appendMAC=656, totalMAC=1568, matrixFLOPs=3136, prefillScratchBytes=576, prefillAccountedBytes=1136,
        finalScratchBytes=224, finalAccountedBytes=816, finalHistory=5, selectedOutputsWithoutEOS=3,
        oneRowChecksum=3.0, threeRowChecksum=12.0)
    trace = systems_trace()
    result = evaluate_systems(dict(DEFAULT_IV64), trace, "probe")
    assert tuple(result) == ("state", "summary", "tensors", "texts")
    assert tuple(result["state"]) == _FIELDS
    _check_words(result["summary"], expected_summary)
    assert len(trace.steps) == 78 and len(trace.outputs) == 296 and len(result["tensors"]) == 33
    assert sum(len(t["values"]) for t in result["tensors"]) == 432
    assert len(result["texts"]) == 29 and result["texts"]["timingStatus"] == "NOT_MEASURED"
    assert tuple(result["texts"]) == ("rawFields", "analyticalFields", "parameterNames", "parameterFields", "weightFields", "cacheStages", "cacheFields",
        "causalFields", "prefillFields", "appendFields", "appendTotalFields", "scratchFields", "affineFields", "foldFields", "workCountFields", "toyAlgorithm",
        "toyEvidence", "timingStatus", "appendAbsence", "architecturePolicy", "axesPolicy", "countPolicy", "scratchPolicy", "representationPolicy", "generationPolicy",
        "toyPolicy", "rolePolicy", "timingPolicy", "validationPolicy")
    expected_tags = ["dimensions", "map_0", "map_1"] + ["parameter_" + str(i) for i in range(6)]
    expected_tags += ["weights", "base", "cache_growth", "dense", "causal_0", "causal_1", "causal_2", "allowed", "cache_prefill", "scratch_prefill", "prefill",
                      "append_1", "cache_append_1", "scratch_append_1", "append_2", "cache_append_2", "scratch_append_2", "appendClosed", "totals"]
    assert [frame["id"] for frame in trace.steps[:28]] == ["probe_" + tag for tag in expected_tags]
    aliases = {}
    for frame in trace.steps:
        assert tuple(frame) == ("id", "label", "equation", "explanation", "inputs", "outputs")
        assert all(type(frame[key]) is str and frame[key] for key in ("id", "label", "equation", "explanation"))
        for key, item in frame["outputs"].items():
            alias = frame["id"] + "_" + key
            assert alias not in aliases
            aliases[alias] = item
    _check_words(trace.outputs, aliases)
    for t in result["tensors"]:
        assert tuple(t) == ("id", "shape", "axes", "dtype", "values", "provenance", "precision")
        assert t["dtype"] == "float64" and len(t["shape"]) == len(t["axes"]) <= 4
        cells = 1
        for size in t["shape"]:
            assert 1 <= size <= 64
            cells *= size
        assert cells == len(t["values"]) <= 4096
        assert t["provenance"]
    tensors = {t["id"]: t for t in result["tensors"]}
    assert tensors["probe_ParameterLedger"]["values"] == [4, 4, 16, 16, 4, 2, 8, 24, 4, 2, 8, 32, 4, 4, 16, 48, 4, 8, 32, 80, 8, 4, 32, 112]
    assert tensors["probe_CacheLedger"]["values"] == [1, 4, 4, 8, 8, 8, 16, 3, 12, 12, 24, 24, 24, 48, 4, 16, 16, 32, 32, 32, 64, 5, 20, 20, 40, 40, 40, 80]
    assert tensors["probe_CausalRows"]["values"] == [1, 0, 1, 2, 1, 3, 3, 3, 6]
    assert tensors["probe_AppendTotals"]["values"] == [36, 36, 9, 512, 72, 72, 656]
    assert tensors["probe_AppendRows"]["values"] == [1, 4, 16, 320, 32, 32, 64, 208, 784, 16, 320, 2, 5, 20, 336, 40, 40, 80, 224, 816, 36, 656]
    assert tensors["probe_ScratchLedger"]["values"] == [3, 3, 3, 20, 28, 36, 108, 2, 6, 18, 18, 36, 144, 576, 560, 1136,
        1, 4, 1, 20, 28, 36, 36, 2, 2, 8, 8, 16, 52, 208, 576, 784,
        1, 5, 1, 20, 28, 36, 36, 2, 2, 10, 10, 20, 56, 224, 592, 816]
    frames = {frame["id"]: frame for frame in trace.steps}
    numeric_frames = {
        "dimensions": dict(d=2, J=2, groupWidth=2, weightBytesPerScalar=2, kvBytesPerScalar=2),
        "weights": dict(embeddingParameters=32, layerParameters=224, parameters=256, weightBytes=512, metadataBytes=0, representedBytes=512),
        "base": dict(layerMatrixMAC=224, readoutMAC=32, baseMACPerToken=256),
        "dense": dict(BL=2, BLHq=4, prefillHeadQueries=12, prefillDenseCells=36),
        "allowed": dict(nextT=4, triangleProduct=12, triangle=6, prefillAllowedCells=24, closedAllowedCells=24),
        "prefill": dict(prefillRows=3, prefillBaseMAC=768, prefillScoreMAC=72, prefillMessageMAC=72, prefillBaseAndScores=840, prefillMAC=912),
        "append_1": dict(history=4, scoreCells=16, baseMAC=256, scoreMAC=32, messageMAC=32, baseAndScores=288, matrixMAC=320, appendScoreCells=16, appendMAC=320),
        "append_2": dict(history=5, scoreCells=20, baseMAC=256, scoreMAC=40, messageMAC=40, baseAndScores=296, matrixMAC=336, appendScoreCells=36, appendMAC=656),
        "appendClosed": dict(DT=6, nextD=3, appendTriangleProduct=6, appendTriangle=3, historySum=9, closedAppendCells=36, batchAppends=2,
            appendBaseMAC=512, appendScoreMAC=72, appendMessageMAC=72, appendBaseAndScores=584, closedAppendMAC=656),
        "totals": {key: item for key, item in expected_summary.items() if key not in ("oneRowChecksum", "threeRowChecksum")},
    }
    for h in range(2):
        numeric_frames["map_" + str(h)] = dict(group=0)
    for n, (product, partial) in enumerate(((16, 16), (8, 24), (8, 32), (16, 48), (32, 80), (32, 112))):
        numeric_frames["parameter_" + str(n)] = dict(product=product, partial=partial)
    for i, (keys, partial) in enumerate(((1, 1), (2, 3), (3, 6))):
        numeric_frames["causal_" + str(i)] = dict(keys=keys, partial=partial)
    for tag, values in (
        ("growth", [1, 2, 2, 2, 4, 8, 2, 2, 2, 4, 8, 8, 16]),
        ("prefill", [3, 2, 2, 6, 12, 24, 2, 2, 6, 12, 24, 24, 48]),
        ("append_1", [4, 2, 2, 8, 16, 32, 2, 2, 8, 16, 32, 32, 64]),
        ("append_2", [5, 2, 2, 10, 20, 40, 2, 2, 10, 20, 40, 40, 80])):
        numeric_frames["cache_" + tag] = dict(zip(("history", "kBL", "kGroups", "kRows", "KElements", "KBytes", "vBL", "vGroups", "vRows", "VElements", "VBytes", "totalElements", "totalBytes"), values))
    for tag, values in (
        ("prefill", [3, 3, 3, 20, 28, 36, 108, 2, 6, 18, 18, 36, 144, 576, 560, 1136]),
        ("append_1", [1, 4, 1, 20, 28, 36, 36, 2, 2, 8, 8, 16, 52, 208, 576, 784]),
        ("append_2", [1, 5, 1, 20, 28, 36, 36, 2, 2, 10, 10, 20, 56, 224, 592, 816])):
        numeric_frames["scratch_" + tag] = dict(zip(("q", "history", "Bq", "fiveM", "plusF", "width", "featureElements", "BHq", "headQueries", "scoreElements", "probabilityElements", "scorePair", "totalElements", "scratchBytes", "weightAndCache", "accountedBytes"), values))
    assert set(numeric_frames) == set(expected_tags)
    for suffix, expected in numeric_frames.items():
        _check_words(frames["probe_" + suffix]["outputs"], expected)
    for rows in (1, 3):
        p = toy_inspection(rows)
        tag = "probe_toy" + str(rows)
        for suffix, field in (("X", "X"), ("W1", "W1"), ("W2", "W2"), ("Affine1", "affine1"), ("HiddenLinear", "hiddenLinear"),
                              ("Hidden", "hidden"), ("Affine2", "affine2"), ("Y", "Y"), ("ChecksumFolds", "checksumFolds")):
            t = tensors[tag + "_" + suffix]
            _check_words(t["values"], p[field])
            assert t["precision"] == 8 and t["values"] is not p[field]
        _check_words(tensors[tag + "_Checksum"]["values"], [p["checksum"]])
        assert tensors[tag + "_WorkCounts"]["values"] == [rows * 8, rows * 8, rows * 2, rows * 2]
        assert tensors[tag + "_WorkCounts"]["precision"] == 0
        for r in range(rows):
            for c in range(2):
                for kind in ("a1", "a2"):
                    field = "affine1" if kind == "a1" else "affine2"
                    for k in range(2):
                        offset = ((r * 2 + c) * 2 + k) * 5
                        frame = frames[f"{tag}_{kind}_{r}_{c}_{k}"]
                        _check_words(frame["inputs"], dict(r=r, c=c, k=k, left=p[field][offset], right=p[field][offset + 1], previous=p[field][offset + 3]))
                        _check_words(frame["outputs"], dict(product=p[field][offset + 2], sum=p[field][offset + 4]))
                relu = frames[f"{tag}_relu_{r}_{c}"]
                _check_words(relu["inputs"], dict(r=r, c=c, linear=p["hiddenLinear"][2 * r + c], zero=0.0))
                _check_words(relu["outputs"], dict(value=p["hidden"][2 * r + c]))
                fold = frames[f"{tag}_checksum_{r}_{c}"]
                offset = (2 * r + c) * 3
                _check_words(fold["inputs"], dict(r=r, c=c, previous=p["checksumFolds"][offset], value=p["Y"][2 * r + c]))
                _check_words(fold["outputs"], dict(sum=p["checksumFolds"][offset + 2]))
        _check_words(frames[tag + "_complete"]["outputs"], dict(checksum=p["checksum"], products=rows * 8, additions=rows * 8, reluDecisions=rows * 2, checksumAdditions=rows * 2))
    for state, frame_count, tensor_count, cells, aliases_count in (
        (dict(DEFAULT_IV64, D=-0.0), 72, 32, 364, 220),
        (dict(B=4, L=4, T=16, D=8, M=16, Hq=4, Hkv=4, F=32, V=32, weightBits=32, kvBits=32), 111, 33, 677, 552)):
        collector = systems_trace()
        public = evaluate_systems(state, collector, "edge")
        assert (len(collector.steps), len(public["tensors"]), sum(len(t["values"]) for t in public["tensors"]), len(collector.outputs)) == (frame_count, tensor_count, cells, aliases_count)
        if state["D"] == 0:
            assert not any(t["id"] == "edge_AppendRows" for t in public["tensors"])
            assert public["texts"]["cacheStages"] == ["growth", "prefill"]
            assert "D=0:" in public["texts"]["appendAbsence"]
            assert public["summary"]["appendMAC"] == public["summary"]["appendScoreCells"] == 0
            assert public["summary"]["finalCacheBytes"] == public["summary"]["prefillCacheBytes"]
            assert public["summary"]["finalScratchBytes"] == public["summary"]["prefillScratchBytes"]


def check_once_capture():
    if not __debug__:
        raise RuntimeError("Explicit IV64 once-capture check refuses optimized Python (-O).")
    global _first, _planner, _planner_details, _toy, _affine
    saved_first, saved_planner, saved_details, saved_toy, saved_affine = _first, _planner, _planner_details, _toy, _affine
    saved_storage = _support._storage
    calls, toy_calls = [], []
    raw = dict(DEFAULT_IV64)
    collector = systems_trace()

    def forbidden(*args):
        if not __debug__:
            raise RuntimeError("Explicit IV64 no-replay hook refuses optimized Python (-O).")
        raise AssertionError("Projection must not replay numerical work or access NumPy storage.")

    def toy(rows, capture):
        if not __debug__:
            raise RuntimeError("Explicit IV64 toy counter refuses optimized Python (-O).")
        toy_calls.append(rows)
        return saved_toy(rows, capture)

    def first(value, prefix):
        if not __debug__:
            raise RuntimeError("Explicit IV64 capture hook refuses optimized Python (-O).")
        global _planner, _planner_details, _toy, _affine
        calls.append((value, prefix))
        evidence = saved_first(value, prefix)
        _planner = _planner_details = _toy = _affine = forbidden
        _support._storage = forbidden
        return evidence

    class Observer:
        def add(self, *args):
            if not __debug__:
                raise RuntimeError("Explicit IV64 after-capture observer refuses optimized Python (-O).")
            assert toy_calls == [1, 3] and len(calls) == 1
            raw["M"] = 16
            collector.add(*args)

    try:
        _toy, _first = toy, first
        result = evaluate_systems(raw, Observer(), "once")
        assert len(calls) == 1 and toy_calls == [1, 3] and result["state"]["M"] == 4
        assert result["summary"]["parameters"] == 256 and result["summary"]["threeRowChecksum"] == 12
        assert len(collector.steps) == 78
    finally:
        _first, _planner, _planner_details, _toy, _affine = saved_first, saved_planner, saved_details, saved_toy, saved_affine
        _support._storage = saved_storage
    collector = systems_trace()
    unknown = MemoryError("observer identity")

    class FailingObserver:
        def add(self, *args):
            if not __debug__:
                raise RuntimeError("Explicit IV64 failing observer refuses optimized Python (-O).")
            if len(collector.steps) == 2:
                raise unknown
            collector.add(*args)

    try:
        evaluate_systems(dict(DEFAULT_IV64), FailingObserver(), "partial")
    except BaseException as error:
        assert error is unknown and len(collector.steps) == 2
    else:
        raise AssertionError("Unknown callback exception must preserve identity and actual partial history.")
    for value, prefix in (({}, "ok"), (dict(DEFAULT_IV64), "!")):
        untouched = systems_trace()
        try:
            evaluate_systems(value, untouched, prefix)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Invalid helper input must fail before callbacks.")
        assert untouched.steps == [] and untouched.outputs == {}
    existing = systems_trace()
    existing.add("prior", "label", "equation", "explanation", {}, dict(saved=7.0))
    evaluate_systems(dict(DEFAULT_IV64), existing, "priorHelper")
    assert len(existing.steps) == 79 and existing.steps[0]["id"] == "prior" and existing.outputs["prior_saved"] == 7.0


def check_trace():
    if not __debug__:
        raise RuntimeError("Explicit IV64 generic trace check refuses optimized Python (-O).")
    trace = systems_trace()
    assert systems_trace is _support.decoder_trace
    reads = []

    class Items:
        def items(self):
            if not __debug__:
                raise RuntimeError("Explicit IV64 items-once hook refuses optimized Python (-O).")
            reads.append(True)
            return [("z", -0.0), ("10", 10), ("2", 2), ("01", 1), ("0", 0), ("4294967295", 7)]

    trace.add("numeric", "label", "equation", "explanation", Items(), dict(huge=10**100, large=1000000000000000128))
    assert reads == [True]
    frame = trace.steps[0]
    assert tuple(frame["inputs"]) == ("0", "2", "10", "z", "01", "4294967295")
    _check_words(frame["inputs"]["z"], -0.0)
    _check_words(frame["outputs"], dict(huge=1e100, large=1000000000000000100.0))
    reuse = systems_trace()
    reuse.add("reuse", "l", "e", "x", frame["inputs"], frame["outputs"])
    _check_words(reuse.steps[0]["inputs"], frame["inputs"])
    raw = dict(z=-0.0)
    trace.add("saved", "l", "e", "x", {}, raw)
    raw["z"] = 9.0
    _check_words(trace.steps[1]["outputs"]["z"], -0.0)
    trace.add("_", "l", "e", "x", {}, dict(proto__=1))
    assert "__proto__" not in trace.outputs and trace.steps[-1]["outputs"]["proto__"] == 1
    trace.add("a", "l", "e", "x", {}, dict(b_c=1.0))
    trace.add("a_b", "l", "e", "x", {}, dict(c=2.0))
    assert trace.outputs["a_b_c"] == 2.0
    for identifier, inputs, outputs, code, reason in (
        ("a", dict(bad=float("nan")), {}, "INVALID_INPUT", "Trace IDs must be nonempty and unique."),
        ("", {}, {}, "INVALID_INPUT", "Trace IDs must be nonempty and unique."),
        ("bad", dict(x=10**400), {}, "NONFINITE", "bad.inputs.x must be an actual finite number."),
        ("bad", {}, dict(x=True), "NONFINITE", "bad.outputs.x must be an actual finite number.")):
        before = len(trace.steps)
        try:
            trace.add(identifier, "l", "e", "x", inputs, outputs)
        except NumericalFault as error:
            assert type(error) is NumericalFault and (error.code, error.reason) == (code, reason)
        else:
            raise AssertionError("Trace preflight must preserve order and exact reasons.")
        assert len(trace.steps) == before
    full = systems_trace()
    for index in range(512):
        full.add("f" + str(index), "l", "e", "x", {}, {})
    for outputs, code in ((dict(x=float("inf")), "NONFINITE"), (dict(x=0.0), "UNSUPPORTED_SIZE")):
        try:
            full.add("overflow", "l", "e", "x", {}, outputs)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == code
        else:
            raise AssertionError("Finite preflight must precede the collector cap.")
        assert len(full.steps) == 512
    unknown = ValueError("trusted items identity")

    class BrokenItems:
        def items(self):
            if not __debug__:
                raise RuntimeError("Explicit IV64 throwing items hook refuses optimized Python (-O).")
            raise unknown

    try:
        systems_trace().add("unknown", "l", "e", "x", BrokenItems(), {})
    except BaseException as error:
        assert error is unknown
    else:
        raise AssertionError("Trusted observer errors must retain identity.")
