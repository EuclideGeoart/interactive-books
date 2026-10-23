"""IV62 actual scalar producer and owner-adopted copy projection; checks UNRUN.

Independent FIRST arithmetic is retained. Public callbacks occur only AFTER the
complete private scalar/native capture. Serialization performs no float work.
Only generic59 freeze/trace/prefix/indexed storage is reused.
"""
import importlib.util
import math
from pathlib import Path
import sys
from types import ModuleType


def _load_owned(name, path):
    """Stage only our identity; preserve incumbents and replacement modules."""
    path = str(path.resolve())
    incumbent = sys.modules.get(name)
    if name in sys.modules:
        if (type(incumbent) is not ModuleType
                or incumbent.__dict__.get("_IV62_OWNED_PATH") != path
                or type(incumbent.__dict__.get("__file__")) is not str
                or str(Path(incumbent.__dict__["__file__"]).resolve()) != path
                or incumbent.__dict__.get("_IV62_LOAD_COMPLETE") is not True):
            raise ImportError("Refusing an unknown or incomplete module identity: " + name)
        return incumbent
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load owned source: " + path)
    staged = importlib.util.module_from_spec(spec)
    if name in sys.modules:
        raise ImportError("Owned cache identity appeared before staging: " + name)
    staged._IV62_OWNED_PATH = path
    transaction = globals().get("_IV62_TRANSACTION")
    if transaction is not None:
        transaction.append((name, staged))
    sys.modules[name] = staged
    try:
        spec.loader.exec_module(staged)
        if sys.modules.get(name) is not staged:
            raise ImportError("Owned module identity replaced during loading: " + name)
        staged._IV62_LOAD_COMPLETE = True
    except BaseException:
        if sys.modules.get(name) is staged:
            del sys.modules[name]
        raise
    return staged


_support = _load_owned("_book_iv62_generic59", Path(__file__).with_name("decoder_reference.py"))
NumericalFault = _support.NumericalFault
_freeze = _support._freeze
# Exact alias: ordinary trace creation runs no checks.
moe_trace = _support.decoder_trace
DEFAULT_IV62 = _freeze(dict(
    topK=2, capacity=2, x00=1.0, x01=0.0, x10=0.0, x11=1.0,
    x20=1.0, x21=1.0, r0=1.0, r1=1.0, r2=1.0,
    b0=0.0, b1=0.0, b2=0.0, e0=1.0, e1=1.0, e2=1.0))
_FIELDS = tuple(DEFAULT_IV62)
_WR = ((1.0, 0.0, -1.0), (0.0, 1.0, -1.0))
_W1 = (((1.0, 0.0, 1.0), (0.0, 1.0, -1.0)),
       ((1.0, 0.0, 1.0), (0.0, 1.0, -1.0)),
       ((1.0, -1.0, 1.0), (1.0, 1.0, 0.0)))
_W2 = (((1.0, 0.0), (0.0, 1.0), (1.0, 1.0)),
       ((-1.0, 0.0), (0.0, 2.0), (0.5, -0.5)),
       ((0.5, 0.5), (1.0, -1.0), (0.0, 1.0)))
_B1 = (0.0, 0.0, 0.0)
_B2 = (0.0, 0.0)


def _finite(value, label):
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", label + " must be finite.")
    return value


def moe_state(value):
    """Capture exact builtin data once, all finite before any raw domain."""
    if type(value) not in (dict, _support._FrozenDict):
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    keys = tuple(value)
    if (len(keys) != len(_FIELDS) or any(type(key) is not str for key in keys)
            or set(keys) != set(_FIELDS)):
        raise NumericalFault("INVALID_INPUT", "state must have exactly " + ", ".join(_FIELDS) + " as own fields.")
    captured = {key: value[key] for key in _FIELDS}
    # All numbers precede every domain, including inactive fields and huge ints.
    for key, item in captured.items():
        if (type(item) not in (int, float)
                or not -1.7976931348623157e308 <= item <= 1.7976931348623157e308):
            raise NumericalFault("NONFINITE", "state." + key + " must be an actual finite number.")
    for key, item in captured.items():
        if key == "topK":
            if item not in (1, 2):
                raise NumericalFault("INVALID_INPUT", "topK must be an integer in {1,2}.")
        elif key == "capacity":
            if item not in (0, 1, 2, 3):
                raise NumericalFault("INVALID_INPUT", "capacity must be an integer between 0 and 3.")
        else:
            bound = 2 if key.startswith(("x", "b")) else 1
            if not -bound <= item <= bound:
                raise NumericalFault("INVALID_INPUT", f"{key} must be between {-bound} and {bound}.")
    return _freeze({key: int(captured[key]) if key in ("topK", "capacity") else float(captured[key])
                    for key in _FIELDS})


class _Capture:
    """Immutable scalar snapshots; private identifiers are not public frame IDs."""
    def __init__(self):
        self.operations = []
        self.natives = []
        self._ids = set()

    def add(self, identifier, inputs, outputs):
        if identifier in self._ids:
            raise RuntimeError("Duplicate private operation: " + identifier)
        before, after = dict(inputs), dict(outputs)
        for record in (before, after):
            for key, value in record.items():
                if type(key) is not str or type(value) not in (int, float):
                    raise TypeError("Private captures contain numeric scalars only.")
                _finite(value, identifier + "/" + key)
        self._ids.add(identifier)
        self.operations.append(_freeze(dict(id=identifier, inputs=before, outputs=after)))

    def exp(self, identifier, argument):
        _finite(argument, "exp argument")
        if not -12.0 <= argument <= 0.0:
            raise NumericalFault("INVALID_INPUT", "exp argument outside selected router bounds.")
        output = math.exp(argument)
        # Row guards follow all three calls, as in the actual stableSoftmax.
        self.natives.append(dict(id=identifier, kind="exp", input=argument, output=output))
        return output


def _expert(x, expert, context, capture, prefix):
    """Independent M3 loop: all hidden coordinates and all output products."""
    hidden, preactivation = [], []
    for m in range(3):
        w0, w1 = _W1[expert][0][m], _W1[expert][1][m]
        p0 = _finite(x[0] * w0, "hidden product0")
        p1 = _finite(x[1] * w1, "hidden product1")
        total = _finite(p0 + p1, "hidden direct sum")
        z = _finite(total + _B1[m], "hidden bias last")
        h = z if z > 0.0 else 0.0
        preactivation.append(z)
        hidden.append(h)
        capture.add(f"{prefix}_hidden_{m}", dict(x0=x[0], x1=x[1], w0=w0, w1=w1, bias=_B1[m]),
                    dict(product0=p0, product1=p1, sum=total, preactivation=z, activation=h))
    output = []
    for d in range(2):
        running = 0.0
        inputs, outputs = dict(bias=_B2[d]), {}
        for m in range(3):
            weight = _W2[expert][m][d]
            product = _finite(hidden[m] * weight, "output product")
            inputs[f"h{m}"], inputs[f"w{m}"] = hidden[m], weight
            running = _finite(running + product, "three-product output fold")
            outputs[f"product{m}"], outputs[f"running{m}"] = product, running
        value = _finite(running + _B2[d], "output bias last")
        outputs["value"] = value
        output.append(value)
        capture.add(f"{prefix}_output_{d}", inputs, outputs)
    return dict(context=context, input=list(x), preactivation=preactivation, hidden=hidden, output=output)


def _capture_moe(value, prefix="moe", callback=None):
    """Actual scalar producer FIRST; observers see only the COMPLETE capture."""
    state = moe_state(value)
    _support._prefix(prefix)
    if callback is not None and not callable(callback):
        raise TypeError("callback must be callable.")
    capture = _Capture()
    x = [[state[f"x{t}{d}"] for d in range(2)] for t in range(3)]
    logits, router = [], []
    for t in range(3):
        row = []
        for e in range(3):
            p0 = _finite(x[t][0] * _WR[0][e], "router product0")
            p1 = _finite(x[t][1] * _WR[1][e], "router product1")
            total = _finite(p0 + p1, "router direct sum")
            scaled = _finite(total * state[f"r{e}"], "router postprojection gain")
            score = _finite(scaled + state[f"b{e}"], "router bias last")
            record = dict(product0=p0, product1=p1, sum=total, scaled=scaled, logit=score)
            capture.add(f"{prefix}_router_{t}_{e}",
                        dict(x0=x[t][0], x1=x[t][1], w0=_WR[0][e], w1=_WR[1][e],
                             gain=state[f"r{e}"], bias=state[f"b{e}"]), record)
            router.append(record)
            row.append(score)
        logits.append(row)
    rows = []
    for t, scores in enumerate(logits):
        maximum = scores[0]
        for score in scores[1:]:
            if score > maximum or (score == maximum == 0.0 and math.copysign(1.0, score) > 0.0):
                maximum = score
        shifts, terms, running_sums = [], [], []
        for e in range(3):
            shift = _finite(scores[e] - maximum, "shifted router logit")
            term = capture.exp(f"{prefix}_exp_{t}_{e}", shift)
            shifts.append(shift)
            terms.append(term)
        denominator = 0.0
        for e, term in enumerate(terms):
            before = denominator
            denominator = _finite(denominator + term, "softmax denominator")
            running_sums.append(denominator)
            capture.add(f"{prefix}_sum_{t}_{e}", dict(before=before, term=term), dict(value=denominator))
        if denominator <= 0.0:
            raise NumericalFault("INVALID_INPUT", "router denominator must be positive.")
        probabilities = []
        for e, term in enumerate(terms):
            probability = _finite(term / denominator, "router probability")
            probabilities.append(probability)
            capture.add(f"{prefix}_probability_{t}_{e}", dict(term=term, denominator=denominator), dict(value=probability))
        for e in range(3):
            _finite(terms[e], "router exp term")
            if terms[e] <= 0.0:
                raise NumericalFault("INVALID_INPUT", "router exp term must be positive.")
            if probabilities[e] <= 0.0:
                raise NumericalFault("INVALID_INPUT", "router probability must be positive.")
            capture.add(f"{prefix}_exp_capture_{t}_{e}", dict(logit=scores[e], maximum=maximum),
                        dict(shifted=shifts[e], term=terms[e]))
        # Insertion uses actual logits, direct comparisons and ascending-ID ties.
        ranking = []
        for e in range(3):
            position = 0
            while position < len(ranking) and not scores[e] > scores[ranking[position]]:
                position += 1
            ranking.insert(position, e)
        selected = ranking[:state["topK"]]
        selected_sum, selected_running = 0.0, []
        for rank, e in enumerate(selected):
            before = selected_sum
            selected_sum = _finite(selected_sum + probabilities[e], "selected probability fold")
            selected_running.append(selected_sum)
            capture.add(f"{prefix}_selected_sum_{t}_{rank}", dict(before=before, probability=probabilities[e], expert=e),
                        dict(value=selected_sum))
        if selected_sum <= 0.0:
            raise NumericalFault("INVALID_INPUT", "selected probability sum must be positive.")
        gates = []
        for rank, e in enumerate(selected):
            gate = _finite(probabilities[e] / selected_sum, "selected gate")
            if gate <= 0.0:
                raise NumericalFault("INVALID_INPUT", "selected gate must be positive.")
            gates.append(gate)
            capture.add(f"{prefix}_gate_{t}_{rank}", dict(expert=e, probability=probabilities[e], denominator=selected_sum),
                        dict(value=gate))
        rows.append(dict(maximum=maximum, shifted=shifts, terms=terms, running=running_sums,
                         denominator=denominator, probabilities=probabilities, ranking=ranking,
                         selected=selected, selectedRunning=selected_running, selectedSum=selected_sum, gates=gates))
    loads, assignments = [0, 0, 0], []
    for t, row in enumerate(rows):
        for rank, e in enumerate(row["selected"]):
            before = loads[e]
            admitted = before < state["capacity"]
            slot = before if admitted else -1
            if admitted:
                loads[e] += 1
            context = dict(token=t, rank=rank, expert=e, slot=slot, sourceOffset=2*t, localB=0, localT=0)
            capture.add(f"{prefix}_dispatch_{t}_{rank}", dict(count=before, capacity=state["capacity"], expert=e),
                        dict(admitted=int(admitted), slot=slot, count=loads[e]))
            invocation = None
            if admitted:
                invocation = _expert(x[t], e, context, capture, f"{prefix}_expert_{t}_{rank}_{e}")
                gained = []
                for d, source in enumerate(invocation["output"]):
                    result = _finite(source * state[f"e{e}"], "expert post-output gain")
                    gained.append(result)
                    capture.add(f"{prefix}_postgain_{t}_{rank}_{d}", dict(source=source, gain=state[f"e{e}"]), dict(value=result))
                invocation["gained"] = gained
            assignments.append(dict(context=context, admitted=admitted, gate=row["gates"][rank],
                                    countBefore=before, countAfter=loads[e], invocation=invocation))
    output, losses = [], []
    for t in range(3):
        routes = assignments[t*state["topK"]:(t+1)*state["topK"]]
        kept, lost, accepted = 0.0, 0.0, 0
        for rank, route in enumerate(routes):
            before_kept, before_lost = kept, lost
            if route["admitted"]:
                kept = _finite(kept + route["gate"], "kept gate mass")
                accepted += 1
            else:
                lost = _finite(lost + route["gate"], "lost gate mass")
            capture.add(f"{prefix}_mass_{t}_{rank}", dict(kept=before_kept, lost=before_lost, gate=route["gate"], admitted=int(route["admitted"])),
                        dict(kept=kept, lost=lost))
        losses.append(dict(kept=kept, lost=lost, accepted=accepted, dropped=state["topK"]-accepted, fullyLost=accepted == 0))
        for d in range(2):
            running = 0.0
            for rank, route in enumerate(routes):
                before = running
                if route["admitted"]:
                    source = route["invocation"]["gained"][d]
                    contribution = _finite(route["gate"] * source, "gated contribution")
                    inputs = dict(before=before, gate=route["gate"], expertOutput=source, computed=1)
                else:
                    contribution = 0.0
                    inputs = dict(before=before, gate=route["gate"], computed=0)
                running = _finite(running + contribution, "rank-ordered combine")
                capture.add(f"{prefix}_combine_{t}_{d}_{rank}", inputs, dict(contribution=contribution, value=running))
            output.append(running)
    result = _freeze(dict(state=state, bank=dict(router=_WR, W1=_W1, b1=_B1, W2=_W2, b2=_B2),
                          input=x, router=router, logits=logits, rows=rows, assignments=assignments,
                          loads=loads, losses=losses, output=output, natives=capture.natives, operations=capture.operations))
    # No callbacks during arithmetic: observers cannot alter this private evaluation.
    if callback is not None:
        for operation in result["operations"]:
            callback(operation)
    return result


def _private_storage(capture):
    """Only indexed NumPy storage of already captured scalars; no contraction."""
    return _support._storage(capture["output"], 3, 2)


def _tensor(identifier, shape, axes, values, provenance, dtype="float64"):
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype,
                values=list(values), provenance=provenance, precision=0 if dtype == "int32" else 8)


def _check_copies(saved, prefix):
    """Explicit eager private-copy check; never invoked by ordinary queries."""
    if not __debug__:
        raise RuntimeError("Explicit IV62 copy check refuses optimized Python (-O).")
    import struct
    def word(value):
        if not __debug__:
            raise RuntimeError("Explicit IV62 WORD helper refuses optimized Python (-O).")
        return struct.pack(">d", value)
    operations = {item["id"]: item for item in saved["operations"]}
    assert len(operations) == len(saved["operations"])
    assert len(saved["natives"]) == 9
    for t in range(3):
        row = saved["rows"][t]
        for e in range(3):
            leaf = saved["natives"][3*t+e]
            assert tuple(leaf) == ("id", "kind", "input", "output")
            assert leaf["id"] == f"{prefix}_exp_{t}_{e}" and leaf["kind"] == "exp"
            frame = operations[f"{prefix}_exp_capture_{t}_{e}"]
            assert word(leaf["input"]) == word(frame["outputs"]["shifted"]) == word(row["shifted"][e])
            assert word(leaf["output"]) == word(frame["outputs"]["term"]) == word(row["terms"][e])
            assert word(leaf["output"]) == word(operations[f"{prefix}_sum_{t}_{e}"]["inputs"]["term"])
            assert word(leaf["output"]) == word(operations[f"{prefix}_probability_{t}_{e}"]["inputs"]["term"])
            assert word(row["probabilities"][e]) == word(operations[f"{prefix}_probability_{t}_{e}"]["outputs"]["value"])
            assert leaf["output"] > 0.0
            if leaf["input"] == 0.0:
                assert word(leaf["output"]) == word(1.0)
        for d in range(2):
            final = operations[f"{prefix}_combine_{t}_{d}_{saved['state']['topK']-1}"]["outputs"]["value"]
            assert word(saved["output"][2*t+d]) == word(final)
    for route in saved["assignments"]:
        t, rank, e = (route["context"][key] for key in ("token", "rank", "expert"))
        assert route["context"]["sourceOffset"] == 2*t
        assert route["context"]["localB"] == route["context"]["localT"] == 0
        assert word(route["gate"]) == word(saved["rows"][t]["gates"][rank])
        if not route["admitted"]:
            assert route["context"]["slot"] == -1 and route["invocation"] is None
            for d in range(2):
                frame = operations[f"{prefix}_combine_{t}_{d}_{rank}"]
                assert "expertOutput" not in frame["inputs"] and frame["inputs"]["computed"] == 0
                assert word(frame["outputs"]["contribution"]) == word(0.0)
            continue
        invocation = route["invocation"]
        assert invocation["context"] == route["context"]
        for d in range(2):
            assert word(invocation["input"][d]) == word(saved["input"][t][d])
            affine = operations[f"{prefix}_expert_{t}_{rank}_{e}_output_{d}"]
            for m in range(3):
                assert f"product{m}" in affine["outputs"] and f"running{m}" in affine["outputs"]
                assert word(affine["inputs"][f"h{m}"]) == word(invocation["hidden"][m])
            assert word(affine["outputs"]["value"]) == word(invocation["output"][d])
            gain = operations[f"{prefix}_postgain_{t}_{rank}_{d}"]
            combine = operations[f"{prefix}_combine_{t}_{d}_{rank}"]
            assert word(gain["inputs"]["source"]) == word(invocation["output"][d])
            assert word(gain["outputs"]["value"]) == word(invocation["gained"][d]) == word(combine["inputs"]["expertOutput"])
    accepted = sum(int(route["admitted"]) for route in saved["assignments"])
    # Manual private-event inventory only, NOT the eventual A frame inventory.
    assert len(saved["operations"]) == 36 + 18*saved["state"]["topK"] + 7*accepted


def _expect_fault(value, code, prefix="moe"):
    if not __debug__:
        raise RuntimeError("Explicit IV62 fault check refuses optimized Python (-O).")
    try:
        _capture_moe(value, prefix)
    except NumericalFault as error:
        assert type(error) is NumericalFault and error.code == code
    else:
        raise AssertionError("Expected an input fault before any numerical capture.")


def check_private():
    """Authored local scalar regressions; not an independent numerical oracle."""
    if not __debug__:
        raise RuntimeError("Explicit IV62 scalar check refuses optimized Python (-O).")
    import struct
    def word(value):
        if not __debug__:
            raise RuntimeError("Explicit IV62 scalar WORD helper refuses optimized Python (-O).")
        return struct.pack(">d", value)
    default = _capture_moe(DEFAULT_IV62)
    _check_copies(default, "moe")
    assert default["logits"] == [[1.0, 0.0, -1.0], [0.0, 1.0, -1.0], [1.0, 1.0, -2.0]]
    assert [row["selected"] for row in default["rows"]] == [[0, 1], [1, 0], [0, 1]]
    assert [route["context"]["slot"] for route in default["assignments"]] == [0, 0, 1, 1, -1, -1]
    assert default["loads"] == [2, 2, 0]
    assert [route["invocation"]["hidden"] for route in default["assignments"][:4]] == [[1.0, 0.0, 1.0], [1.0, 0.0, 1.0], [0.0, 1.0, 0.0], [0.0, 1.0, 0.0]]
    assert [route["invocation"]["output"] for route in default["assignments"][:4]] == [[2.0, 1.0], [-0.5, -0.5], [0.0, 2.0], [0.0, 1.0]]
    for top_k in (1, 2):
        for capacity in (0, 1, 2, 3):
            current = _capture_moe(dict(DEFAULT_IV62, topK=top_k, capacity=capacity))
            _check_copies(current, "moe")
            expected = [min(capacity, 2), min(capacity, 1), 0] if top_k == 1 else [min(capacity, 3), min(capacity, 3), 0]
            assert current["loads"] == expected
            assert sum(expected) == sum(int(route["admitted"]) for route in current["assignments"])
            if capacity == 0:
                assert all(route["invocation"] is None for route in current["assignments"])
                assert all(loss["fullyLost"] for loss in current["losses"])
                assert all(word(value) == word(0.0) for value in current["output"])
    top_one = _capture_moe(dict(DEFAULT_IV62, topK=1, capacity=3))
    assert top_one["output"] == [2.0, 1.0, 0.0, 2.0, 1.0, 1.0]
    assert all(word(row["gates"][0]) == word(1.0) for row in top_one["rows"])
    capacity_three = _capture_moe(dict(DEFAULT_IV62, capacity=3))
    assert [word(value) for value in capacity_three["output"][4:]] == [word(0.0), word(1.5)]
    partial = _capture_moe(dict(DEFAULT_IV62, r2=-1.0))
    _check_copies(partial, "moe")
    assert [row["selected"] for row in partial["rows"]] == [[0, 2], [1, 2], [2, 0]]
    assert partial["loads"] == [2, 1, 2]
    assert [route["admitted"] for route in partial["assignments"]] == [True, True, True, True, False, True]
    assert partial["assignments"][1]["invocation"]["output"] == [0.5, 1.5]
    assert partial["assignments"][3]["invocation"]["output"] == [1.5, -0.5]
    assert not any(loss["fullyLost"] for loss in partial["losses"])
    for value in partial["output"][4:]:
        assert word(value) == word(partial["rows"][2]["gates"][1])
    zero_gain = _capture_moe(dict(DEFAULT_IV62, e0=0.0, e1=0.0, e2=0.0))
    assert zero_gain["loads"] == default["loads"]
    assert [route["invocation"]["output"] for route in zero_gain["assignments"][:4]] == [route["invocation"]["output"] for route in default["assignments"][:4]]
    assert all(value == 0.0 for value in zero_gain["output"])
    tied = _capture_moe(dict(DEFAULT_IV62, r0=0.0, r1=0.0, r2=0.0, capacity=3))
    assert all(row["selected"] == [0, 1] and row["gates"] == [0.5, 0.5] for row in tied["rows"])
    tiny = dict(DEFAULT_IV62, topK=1, capacity=3, r0=0.0, r1=0.0, r2=0.0, b1=float.fromhex("0x0.0000000000001p-1022"), b2=-1.0)
    score_trap = _capture_moe(tiny)
    assert all(row["selected"] == [1] for row in score_trap["rows"])
    signed = _capture_moe(dict(DEFAULT_IV62, capacity=-0.0, x01=-0.0, r2=-0.0, e2=-0.0))
    assert signed["state"]["capacity"] == 0
    for key in ("x01", "r2", "e2"):
        assert word(signed["state"][key]) == word(-0.0)
    _expect_fault(dict(DEFAULT_IV62, capacity=0, e2=float("nan")), "NONFINITE")
    _expect_fault(dict(DEFAULT_IV62, topK=0, e2=float("inf")), "NONFINITE")
    _expect_fault(dict(DEFAULT_IV62, capacity=0, x20=3.0), "INVALID_INPUT")
    _expect_fault(dict(DEFAULT_IV62, topK=True), "NONFINITE")
    _expect_fault(dict(DEFAULT_IV62, e2=10**400), "NONFINITE")
    _expect_fault(dict(topK=2), "INVALID_INPUT")
    _expect_fault(dict(DEFAULT_IV62, extra=0), "INVALID_INPUT")
    _expect_fault(DEFAULT_IV62, "INVALID_INPUT", "bad-prefix")
    class Accessor(dict):
        def __getitem__(self, key):
            if not __debug__:
                raise RuntimeError("Explicit IV62 accessor hook refuses optimized Python (-O).")
            raise AssertionError("Raw accessors must never run.")
    _expect_fault(Accessor(DEFAULT_IV62), "INVALID_INPUT")
    trace = moe_trace()
    actual_exp, calls = math.exp, []
    raw = dict(DEFAULT_IV62)
    def no_native(argument):
        if not __debug__:
            raise RuntimeError("Explicit IV62 disabled-native hook refuses optimized Python (-O).")
        raise AssertionError("No native call after complete capture.")
    def observe(operation):
        if not __debug__:
            raise RuntimeError("Explicit IV62 private-observer hook refuses optimized Python (-O).")
        # Mutation cannot affect the already completed, detached capture.
        raw["x00"] = -2.0
        math.exp = no_native
        calls.append(operation["id"])
        trace.add(operation["id"], "", "", "", operation["inputs"], operation["outputs"])
    try:
        observed = _capture_moe(raw, callback=observe)
        stored = _private_storage(observed)
        assert calls == [item["id"] for item in observed["operations"]]
        assert observed["state"]["x00"] == 1.0
        for t in range(3):
            for d in range(2):
                assert word(float(stored[0, t, d])) == word(observed["output"][2*t+d])
        for operation, frame in zip(observed["operations"], trace.steps):
            for key, value in operation["outputs"].items():
                assert word(value) == word(frame["outputs"][key]) == word(trace.outputs[frame["id"] + "_" + key])
    finally:
        math.exp = actual_exp
    marker = RuntimeError("Observer identity sentinel")
    def failed_observer(operation):
        if not __debug__:
            raise RuntimeError("Explicit IV62 private-failure hook refuses optimized Python (-O).")
        raise marker
    try:
        _capture_moe(DEFAULT_IV62, callback=failed_observer)
    except RuntimeError as error:
        assert error is marker
    else:
        raise AssertionError("Unknown observer error must escape unchanged.")
    try:
        default["output"][0] = 9.0
    except TypeError:
        pass
    else:
        raise AssertionError("Capture must be frozen.")


def _project_moe(saved, prefix):
    """Copy only saved operands; arithmetic below is structural indexing/counting."""
    state, rows = saved["state"], saved["rows"]
    K = state["topK"]
    ops = {item["id"]: item for item in saved["operations"]}
    frames, invocation_tensors, invocation_prefixes = [], [], []
    contributions = [0.0] * (6 * K)
    bank = saved["bank"]
    def add(identifier, label, equation, explanation, inputs, outputs):
        frames.append(dict(id=identifier, label=label, equation=equation,
                           explanation=explanation, inputs=inputs, outputs=outputs))
    def tensor(suffix, shape, axes, values, provenance, dtype="float64"):
        return _tensor(prefix + "_" + suffix, shape, axes, values, provenance, dtype)
    for t in range(3):
        for expert in range(3):
            op = ops[f"{prefix}_router_{t}_{expert}"]
            add(op["id"], f"Router at token {t}, expert {expert}",
                "product0=x0*w0; product1=x1*w1; sum=product0+product1; scaled=sum*gain; logit=scaled+bias",
                "Compute both feature products, add them directly, multiply this expert router gain, then add its bias last. Zero coefficients and capacity zero do not skip work.",
                dict(t=t, expert=expert, **op["inputs"]), dict(op["outputs"]))
    for t, row in enumerate(rows):
        inputs = dict(t=t, logit0=saved["logits"][t][0], logit1=saved["logits"][t][1], logit2=saved["logits"][t][2])
        outputs = dict(max=row["maximum"])
        for expert in range(3):
            outputs[f"shifted{expert}"] = row["shifted"][expert]
            outputs[f"term{expert}"] = row["terms"][expert]
        outputs["denominator"] = row["denominator"]
        outputs.update({f"probability{expert}": row["probabilities"][expert] for expert in range(3)})
        add(f"{prefix}_softmax_{t}", f"Full three-expert stable softmax at token {t}",
            "max=Math.max(logits); term_e=exp(logit_e-max); denominator=((+0+term0)+term1)+term2; probability_e=term_e/denominator",
            "The unchanged stableSoftmax computes all three native exponentials before top-k or capacity. Saved shifts reconstruct its arguments from identical immutable operands; this is a functional witness, not physical interception.", inputs, outputs)
        add(f"{prefix}_rank_{t}", f"Rank actual computed logits at token {t}",
            "descending computed logit; exact ties ascending expert ID",
            "Compare saved finite logits directly with greater/less. Rounded probabilities and display decimals never choose an expert.",
            dict(inputs), {f"expert{rank}": expert for rank, expert in enumerate(row["ranking"])})
        for rank, expert in enumerate(row["selected"]):
            op = ops[f"{prefix}_selected_sum_{t}_{rank}"]
            add(f"{prefix}_selectedSum_{t}_{rank}", f"Selected-probability fold at token {t}, rank {rank}",
                "sum=previous+probability",
                "Start from literal +0 and add selected full-softmax probabilities in rank order before any admission decision.",
                dict(t=t, rank=rank, expert=expert, previous=op["inputs"]["before"], probability=op["inputs"]["probability"]),
                dict(sum=op["outputs"]["value"]))
        for rank, expert in enumerate(row["selected"]):
            add(f"{prefix}_gate_{t}_{rank}", f"Pre-drop gate at token {t}, rank {rank}",
                "gate=probability/selectedSum",
                "Divide the saved selected probability by the completed selected-probability sum. Do not replace this operation with a selected-only softmax or renormalize after drops.",
                dict(t=t, rank=rank, expert=expert, probability=row["probabilities"][expert], selectedSum=row["selectedSum"]),
                dict(gate=row["gates"][rank]))
    for route in saved["assignments"]:
        context = route["context"]
        t, rank, expert, slot = (context[key] for key in ("token", "rank", "expert", "slot"))
        mass = ops[f"{prefix}_mass_{t}_{rank}"]
        add(f"{prefix}_dispatch_{t}_{rank}", f"Admission at token {t}, rank {rank}, expert {expert}",
            "admitted=countBefore<capacity; slot=admitted?countBefore:-1; increment only admitted expert; fold kept or lost gate separately",
            "Visit tokens then ranks. Capacity counts assignments per expert; rejection does not increment load, reroute, add a residual or redistribute a gate.",
            dict(t=t, rank=rank, expert=expert, capacity=state["capacity"], countBefore=route["countBefore"],
                 gate=route["gate"], keptBefore=mass["inputs"]["kept"], lostBefore=mass["inputs"]["lost"]),
            dict(admitted=int(route["admitted"]), slot=slot, countAfter=route["countAfter"],
                 keptMass=mass["outputs"]["kept"], lostMass=mass["outputs"]["lost"]))
        if not route["admitted"]:
            continue
        call = f"{prefix}_t{t}_r{rank}_e{expert}_s{slot}"
        invocation_prefixes.append(call)
        inv = route["invocation"]
        x0, x1 = inv["input"]
        add(call + "_context", f"Dispatch original token {t}, rank {rank} to expert {expert}, slot {slot}",
            "localX[0,0,0]=X[sourceOffset]; localX[0,0,1]=X[sourceOffset+1]",
            "Original token/rank/expert/slot identify this invocation. The unchanged feedForward uses a separate local batch 0 and local token 0; its local t is never the original token index.",
            dict(originalToken=t, rank=rank, expert=expert, slot=slot, sourceOffset=context["sourceOffset"], localB=0, localT=0, x0=x0, x1=x1),
            dict(localX0=x0, localX1=x1))
        for m in range(3):
            op = ops[f"{prefix}_expert_{t}_{rank}_{expert}_hidden_{m}"]
            add(f"{call}_ffn_hidden_0_0_{m}", f"Hidden affine [0,0,{m}]",
                "product0=x0*w0; product1=x1*w1; sum=product0+product1; preactivation=sum+bias",
                "The same W1 and b1 apply separately to each token. Add bias after the two input products; no token sum occurs.",
                dict(b=0, t=0, m=m, **op["inputs"]),
                {key: op["outputs"][key] for key in ("product0", "product1", "sum", "preactivation")})
        for m in range(3):
            add(f"{call}_ffn_relu_0_0_{m}", f"ReLU [0,0,{m}]", "activation=max(0,preactivation)",
                "ReLU means rectified linear unit: keep a positive value and replace a nonpositive value with zero, including zero itself.",
                dict(b=0, t=0, m=m, preactivation=inv["preactivation"][m]), dict(activation=inv["hidden"][m]))
        for d in range(2):
            op = ops[f"{prefix}_expert_{t}_{rank}_{expert}_output_{d}"]
            before, after = op["inputs"], op["outputs"]
            add(f"{call}_ffn_output_0_0_{d}", f"FFN output [0,0,{d}]",
                "product_m=h_m*w_m; running starts at 0; running_m=previous+product_m; sum=running2; value=sum+bias",
                "Multiply then immediately accumulate hidden features in ascending order 0,1,2. Add b2 last. Output may be signed; there is no softmax or residual inside the FFN.",
                dict(b=0, t=0, d=d, h0=before["h0"], w0=before["w0"], h1=before["h1"], w1=before["w1"], h2=before["h2"], w2=before["w2"], bias=before["bias"]),
                dict(product0=after["product0"], product1=after["product1"], product2=after["product2"],
                     running0=after["running0"], running1=after["running1"], running2=after["running2"], sum=after["running2"], value=after["value"]))
        for d in range(2):
            op = ops[f"{prefix}_postgain_{t}_{rank}_{d}"]
            add(f"{call}_gain_{d}", f"Post-output expert gain at original token {t}, rank {rank}, feature {d}", "scaled=value*gain",
                "Multiply the actual completed M3 expert output by its gain after all hidden/output products, ReLUs and biases. A zero gain still follows a full admitted expert invocation.",
                dict(t=t, rank=rank, expert=expert, slot=slot, d=d, value=op["inputs"]["source"], gain=op["inputs"]["gain"]),
                dict(scaled=op["outputs"]["value"]))
        invocation_tensors.extend([
            _tensor(call + "_Context", [7], ["ContextField"], [t, rank, expert, slot, context["sourceOffset"], 0, 0],
                    "Original token,rank,expert,slot,sourceOffset,localB,localT in that order; local B/T indices are 0, not original token IDs.", "int32"),
            _tensor(call + "_Input", [1, 1, 2], ["B", "T", "D"], inv["input"],
                    "Exact original token feature words copied to local B=1,T=1,D=2; context records the original token, rank, expert and admitted slot."),
            _tensor(call + "_ffn_W1", [2, 3], ["D", "HiddenFeature"], [v for row in bank["W1"][expert] for v in row],
                    "Shared input-to-hidden weights, f1{d}{m}; M=3 hidden features."),
            _tensor(call + "_ffn_b1", [3], ["HiddenFeature"], bank["b1"], "Shared hidden bias, added after the two products."),
            _tensor(call + "_ffn_Z", [1, 1, 3], ["B", "T", "HiddenFeature"], inv["preactivation"], "Hidden preactivations X W1+b1; no batch or token mixing."),
            _tensor(call + "_ffn_Hidden", [1, 1, 3], ["B", "T", "HiddenFeature"], inv["hidden"], "ReLU(Z)=max(0,Z), before the second affine layer."),
            _tensor(call + "_ffn_W2", [3, 2], ["HiddenFeature", "D"], [v for row in bank["W2"][expert] for v in row], "Shared hidden-to-output weights, f2{m}{d}."),
            _tensor(call + "_ffn_b2", [2], ["D"], bank["b2"], "Shared output bias, added after all three running sums."),
            _tensor(call + "_ffn_F", [1, 1, 2], ["B", "T", "D"], inv["output"], "ReLU(X W1+b1) W2+b2, independently per token with shared parameters."),
            _tensor(call + "_PostGain", [1, 1, 2], ["B", "T", "D"], inv["gained"], "Actual completed expert F words multiplied by the selected expert post-output gain; no gain moved into weights or before ReLU."),
        ])
    for t in range(3):
        for d in range(2):
            for rank in range(K):
                route = saved["assignments"][t*K+rank]
                expert = route["context"]["expert"]
                op = ops[f"{prefix}_combine_{t}_{d}_{rank}"]
                before, after = op["inputs"], op["outputs"]
                inputs = dict(t=t, rank=rank, expert=expert, d=d, admitted=int(route["admitted"]))
                if route["admitted"]:
                    inputs.update(gate=before["gate"], expertOutput=before["expertOutput"], previous=before["before"])
                    label, equation, explanation = (f"Combine token {t}, feature {d}, rank {rank}",
                        "contribution=gate*expertOutput; value=previous+contribution",
                        "Use the original pre-drop gate and the saved postgain output of this admitted invocation. Start each output coordinate at +0 and fold ranks in order.")
                else:
                    inputs["previous"] = before["before"]
                    label, equation, explanation = (f"Dropped contribution at token {t}, feature {d}, rank {rank}",
                        "contribution=+0 (drop policy); value=previous+contribution",
                        "This literal +0 is a dropped message policy, not a computed expert output. No MLP or multiplication by an unevaluated expert result occurs.")
                add(op["id"], label, equation, explanation, inputs, dict(after))
                contributions[2*(t*K+rank)+d] = after["contribution"]
    assignment_shape, assignment_axes = [3, K], ["T", "Rank"]
    routes, losses = saved["assignments"], saved["losses"]
    counts = [3*K, sum(loss["accepted"] for loss in losses), sum(loss["dropped"] for loss in losses),
              sum(int(loss["fullyLost"]) for loss in losses), sum(int(0 < loss["accepted"] < K) for loss in losses)]
    tensors = [
        tensor("Raw", [17], ["RawField"], [state[key] for key in _FIELDS], "Captured raw17 in rawFields order; topK/capacity are VALUE, all other raw cells WORD including -0."),
        tensor("X", [1, 3, 2], ["B", "T", "D"], [v for row in saved["input"] for v in row], "Six actual raw input feature words in original token order; no lookup or token reordering."),
        tensor("RouterWeights", [2, 3], ["D", "Expert"], [v for row in bank["router"] for v in row], "Fixed row-feature router matrix [[1,+0,-1],[+0,1,-1]]; gains are applied after both products and their direct sum."),
        tensor("RouterGains", [3], ["Expert"], [state[f"r{e}"] for e in range(3)], "Actual r0,r1,r2 postprojection gain words."),
        tensor("RouterBiases", [3], ["Expert"], [state[f"b{e}"] for e in range(3)], "Actual b0,b1,b2 words, added after router gain."),
        tensor("ExpertGains", [3], ["Expert"], [state[f"e{e}"] for e in range(3)], "Actual e0,e1,e2 post-output gain words, including unused experts."),
        tensor("ExpertW1", [3, 2, 3], ["Expert", "D", "HiddenFeature"], [v for expert in bank["W1"] for row in expert for v in row], "All three fixed meaningful M3 expert W1 banks in row-feature storage, including unselected experts."),
        tensor("ExpertB1", [3, 3], ["Expert", "HiddenFeature"], list(bank["b1"])*3, "All three fixed hidden bias banks; every coordinate is literal +0 and is added last."),
        tensor("ExpertW2", [3, 3, 2], ["Expert", "HiddenFeature", "D"], [v for expert in bank["W2"] for row in expert for v in row], "All three fixed output banks; all three hidden products and ordered running sums remain real work."),
        tensor("ExpertB2", [3, 2], ["Expert", "D"], list(bank["b2"])*3, "All three fixed output bias banks, literal +0 added after three products and running sums."),
        tensor("RouterStages", [1, 3, 3, 5], ["B", "T", "Expert", "RouterField"], [value for record in saved["router"] for value in record.values()], "Actual product0,product1,sum,scaled,logit in token/expert order."),
        tensor("Logits", [1, 3, 3], ["B", "T", "Expert"], [v for row in saved["logits"] for v in row], "Actual computed finite router logits; these words alone determine expert ranking."),
        tensor("Maxima", [3], ["T"], [row["maximum"] for row in rows], "Actual Math.max-selected full-row maxima, including its +0 preference."),
        tensor("Shifted", [1, 3, 3], ["B", "T", "Expert"], [v for row in rows for v in row["shifted"]], "Functional native-argument witnesses: the identical immutable logit-minus-max subtraction used by unchanged stableSoftmax, without another exp."),
        tensor("Terms", [1, 3, 3], ["B", "T", "Expert"], [v for row in rows for v in row["terms"]], "All nine actual native exp outputs, including capacity zero."),
        tensor("Denominators", [3], ["T"], [row["denominator"] for row in rows], "Actual stableSoftmax denominators from +0 then term0,term1,term2 in expert order."),
        tensor("Probabilities", [1, 3, 3], ["B", "T", "Expert"], [v for row in rows for v in row["probabilities"]], "Full three-expert probabilities before top-k selection or capacity."),
        tensor("Ranking", [3, 3], ["T", "Rank"], [v for row in rows for v in row["ranking"]], "All expert IDs sorted by descending actual computed logits and exact lower-ID ties.", "int32"),
        tensor("SelectedExperts", assignment_shape, assignment_axes, [route["context"]["expert"] for route in routes], "First topK distinct expert IDs from each full computed-logit ranking.", "int32"),
        tensor("SelectedProbabilities", assignment_shape, assignment_axes, [row["probabilities"][e] for row in rows for e in row["selected"]], "Unchanged selected full-softmax probability words in token/rank order."),
        tensor("SelectedSums", [3], ["T"], [row["selectedSum"] for row in rows], "Completed +0 rank folds over selected full probabilities, before admission."),
        tensor("Gates", assignment_shape, assignment_axes, [v for row in rows for v in row["gates"]], "Actual selected probability divided by selected sum before capacity; never renormalized after drops."),
        tensor("Admitted", assignment_shape, assignment_axes, [int(route["admitted"]) for route in routes], "1 if this token/rank assignment was admitted, 0 if capacity dropped it; not an expert-output value.", "int32"),
        tensor("Slots", assignment_shape, assignment_axes, [route["context"]["slot"] for route in routes], "Per-expert zero-based admitted slot; -1 means dropped and allocates no slot.", "int32"),
        *invocation_tensors,
        tensor("Loads", [3], ["Expert"], saved["loads"], "Final per-expert admitted assignment counts, reset for every evaluation.", "int32"),
        tensor("TokenAccepted", [3], ["T"], [loss["accepted"] for loss in losses], "Number of admitted assignments for each original token.", "int32"),
        tensor("TokenDropped", [3], ["T"], [loss["dropped"] for loss in losses], "Number of dropped selected assignments for each original token.", "int32"),
        tensor("FullyLost", [3], ["T"], [int(loss["fullyLost"]) for loss in losses], "1 exactly when no assignment was admitted for this token; zero output alone does not establish loss.", "int32"),
        tensor("PartiallyDropped", [3], ["T"], [int(0 < loss["accepted"] < K) for loss in losses], "1 exactly when some but not all selected assignments were dropped.", "int32"),
        tensor("KeptMass", [3], ["T"], [loss["kept"] for loss in losses], "Independent +0 rank fold of admitted pre-drop gates; not computed as one minus lost mass."),
        tensor("LostMass", [3], ["T"], [loss["lost"] for loss in losses], "Independent +0 rank fold of dropped pre-drop gates; not a quality, norm or probability of failure."),
        tensor("GatedContributions", [1, 3, K, 2], ["B", "T", "Rank", "D"], contributions, "Admitted gate times saved postgain output; dropped cells are literal +0 policy messages, not computed expert outputs."),
        tensor("Y", [1, 3, 2], ["B", "T", "D"], saved["output"], "Actual per-original-token branch output, +0 then rank-ordered admitted gated messages and explicit dropped-policy +0 additions. No residual or fallback."),
        tensor("Counts", [5], ["CountField"], counts, "Selected assignments,accepted assignments,dropped assignments,fully lost tokens,partially dropped tokens in that order.", "int32"),
        tensor("NativeArguments", [9, 2], ["Native", "NativeField"], [v for leaf in saved["natives"] for v in (leaf["input"], leaf["output"])], "Actual exp argument functional witnesses and actual exp outputs in token/expert occurrence order; no native call during serialization."),
        tensor("NativeKinds", [9], ["Native"], [1]*9, "Native kind code exp=1 for all nine occurrences; no sqrt occurs.", "int32"),
    ]
    texts = dict(
        rawFields=list(_FIELDS), routerFields=["product0", "product1", "sum", "scaled", "logit"],
        contextFields=["originalToken", "rank", "expert", "slot", "sourceOffset", "localB", "localT"],
        countFields=["selectedAssignments", "acceptedAssignments", "droppedAssignments", "fullyLostTokens", "partiallyDroppedTokens"],
        nativeIds=[leaf["id"] for leaf in saved["natives"]], nativeKinds=[leaf["kind"] for leaf in saved["natives"]], nativeFields=["input", "output"], invocationPrefixes=invocation_prefixes,
        inputPolicy="Exact raw17 own data fields on a plain/null-prototype object: all descriptors, then all finite actual numbers, then domains in raw order, then ASCII prefix. Validate unused values even at capacity zero; no coercion, clamp, default merge or getter call.",
        architecturePolicy="Isolated hand-set MoE branch B1,T3,D2,E3,M3. Router has two products, direct sum, per-expert gain, bias last. Full stable three-expert softmax precedes top-k. Each admitted assignment alone calls the unchanged lower p07 feedForward with B1,T1 and the complete M3 bank.",
        routingPolicy="Rank actual computed logits descending and exact ties by lowest expert ID. Fold selected full probabilities from +0 in rank order, then divide each by that completed sum before capacity. No sorting rounded probabilities or selected-only softmax substitution.",
        capacityPolicy="Reset expert loads each evaluation; visit token then rank. Admit if that expert load is below capacity, allocate its old count as slot and increment only on admission. No reroute, fallback, implicit residual or post-drop redistribution. Fully lost means no admitted assignment, not merely a zero vector.",
        invocationPolicy="Only accepted invocations have Context, Input, detached namespaced unchanged W1,b1,Z,Hidden,W2,b2,F tensors and PostGain. Prefix records original token/rank/expert/slot; unchanged FFN frames use local b=0,t=0. No unselected or dropped hidden/output tensor is fabricated.",
        combinePolicy="Complete every admitted M3 affine/ReLU/affine before multiplying expert post-output gain. For each original token and feature start +0 and fold selected ranks: admitted gate times saved postgain output, dropped literal +0 message, then addition. Keep and lost gate masses are separate +0 rank folds.",
        nativePolicy="Exactly nine actual stableSoftmax exp calls in token/expert order at every valid capacity, including zero; no sqrt/log. Returned max/terms/denominator/probabilities are actual helper values. Argument witnesses repeat identical immutable-operand subtractions; no physical interception and no native call during projection or serialization.",
        nativeAdmissionPolicy="Future independent admission binds each native ID/kind/WORD input before positive finite output and CAP4 distance from independent RN-even exp, argument [-256,0]; exp(0) must be exact +1. Actual router shifts lie in [-12,0]. This declared policy is not executed evidence or a libm WORD-parity claim.",
        zeroPolicy="Every floating operand, intermediate and copy retains binary64 WORD including -0. Only raw topK/capacity and explicit dimensions, IDs, indices, decisions, slots, loads and source counts use VALUE. Structural drop contributions and accumulator initializers are literal +0. ReLU uses unchanged Math.max(+0,z).",
        limitsPolicy="Untrained fixed toy; forward only. No attention, residual, load-balancing loss, gradients, training, sampling, model API, measured speed or quality claim. Capacity counts assignments, not features; discarded signed messages can remove cancellation. All runtime validation remains deferred.",
        provenance="Signed IV62 owner-selected meaningful M3/raw17 model, distinct from the independent preparation paper M2 candidate. Hand-set banks, no external dataset or model.")
    return _freeze(dict(frames=frames, tensors=tensors, texts=texts))


def evaluate_moe(value, trace, prefix):
    """Scalar capture, consumed indexed NumPy Y storage, projection, callbacks."""
    captured = _capture_moe(value, prefix)
    stored = _private_storage(captured)
    # Copy binary64 cells back to ordinary words; no arithmetic or contraction.
    captured = _freeze(dict(captured, output=[float(stored[0, t, d]) for t in range(3) for d in range(2)]))
    projected = _project_moe(captured, prefix)
    saved = _freeze(dict(state=captured["state"], natives=captured["natives"],
                         tensors=projected["tensors"], texts=projected["texts"]))
    for frame in projected["frames"]:
        trace.add(frame["id"], frame["label"], frame["equation"], frame["explanation"], frame["inputs"], frame["outputs"])
    # Construct once without recursively copying the selected Y a second time.
    return _support._FrozenDict(dict(state=saved["state"], output=saved["tensors"][-4],
                                    natives=saved["natives"], tensors=saved["tensors"], texts=saved["texts"]))


def _check_public_copies(saved, result, trace, prefix):
    """Local capture-to-public consistency, never an RN/native admission oracle."""
    if not __debug__:
        raise RuntimeError("Explicit IV62 public-copy check refuses optimized Python (-O).")
    import struct
    def word(value):
        if not __debug__:
            raise RuntimeError("Explicit IV62 public WORD helper refuses optimized Python (-O).")
        return struct.pack(">d", value)
    def words(values):
        if not __debug__:
            raise RuntimeError("Explicit IV62 public WORD-list helper refuses optimized Python (-O).")
        return [word(value) for value in values]
    K = saved["state"]["topK"]
    A = sum(int(route["admitted"]) for route in saved["assignments"])
    assert tuple(result) == ("state", "output", "natives", "tensors", "texts")
    assert tuple(result["state"]) == _FIELDS
    assert words(result["state"].values()) == words(saved["state"].values())
    assert result["output"] is result["tensors"][32+10*A]
    assert len(trace.steps) == 15+15*K+11*A
    assert len(trace.outputs) == 87+33*K+35*A
    assert len(result["tensors"]) == 36+10*A
    assert sum(len(tensor["values"]) for tensor in result["tensors"]) == 247+21*K+36*A
    assert len(result["texts"]) == 19
    tensors = {tensor["id"]: tensor for tensor in result["tensors"]}
    steps = {frame["id"]: frame for frame in trace.steps}
    ops = {op["id"]: op for op in saved["operations"]}
    assert len(tensors) == len(result["tensors"]) and len(steps) == len(trace.steps)
    for tensor in result["tensors"]:
        assert tuple(tensor) == ("id", "shape", "axes", "dtype", "values", "provenance", "precision")
        assert len(tensor["shape"]) == len(tensor["axes"]) and len(set(tensor["axes"])) == len(tensor["axes"])
        size = 1
        for dimension in tensor["shape"]:
            assert 1 <= dimension <= 64
            size *= dimension
        assert size == len(tensor["values"])
        assert tensor["precision"] == (0 if tensor["dtype"] == "int32" else 8)
    for frame in trace.steps:
        assert tuple(frame) == ("id", "label", "equation", "explanation", "inputs", "outputs")
        for key, value in frame["outputs"].items():
            assert word(trace.outputs[frame["id"]+"_"+key]) == word(value)
    def cells(suffix):
        if not __debug__:
            raise RuntimeError("Explicit IV62 tensor-cell helper refuses optimized Python (-O).")
        return tensors[prefix+"_"+suffix]["values"]
    assert words(cells("Raw")) == words(saved["state"].values())
    assert words(cells("X")) == words(v for row in saved["input"] for v in row)
    assert words(cells("RouterWeights")) == words(v for row in saved["bank"]["router"] for v in row)
    assert words(cells("ExpertW1")) == words(v for expert in saved["bank"]["W1"] for row in expert for v in row)
    assert words(cells("ExpertW2")) == words(v for expert in saved["bank"]["W2"] for row in expert for v in row)
    assert words(cells("ExpertB1")) == words(list(saved["bank"]["b1"])*3)
    assert words(cells("ExpertB2")) == words(list(saved["bank"]["b2"])*3)
    for suffix, stem in (("RouterGains", "r"), ("RouterBiases", "b"), ("ExpertGains", "e")):
        assert words(cells(suffix)) == words(saved["state"][f"{stem}{e}"] for e in range(3))
    assert words(cells("RouterStages")) == words(v for record in saved["router"] for v in record.values())
    for suffix, key in (("Logits", "logits"),):
        assert words(cells(suffix)) == words(v for row in saved[key] for v in row)
    for suffix, key in (("Maxima", "maximum"), ("Denominators", "denominator"), ("SelectedSums", "selectedSum")):
        assert words(cells(suffix)) == words(row[key] for row in saved["rows"])
    for suffix, key in (("Shifted", "shifted"), ("Terms", "terms"), ("Probabilities", "probabilities"), ("Gates", "gates")):
        assert words(cells(suffix)) == words(v for row in saved["rows"] for v in row[key])
    assert cells("Ranking") == [e for row in saved["rows"] for e in row["ranking"]]
    assert cells("SelectedExperts") == [route["context"]["expert"] for route in saved["assignments"]]
    assert words(cells("SelectedProbabilities")) == words(row["probabilities"][e] for row in saved["rows"] for e in row["selected"])
    assert cells("Admitted") == [int(route["admitted"]) for route in saved["assignments"]]
    assert cells("Slots") == [route["context"]["slot"] for route in saved["assignments"]]
    assert cells("Loads") == saved["loads"]
    for suffix, key in (("TokenAccepted", "accepted"), ("TokenDropped", "dropped"), ("FullyLost", "fullyLost")):
        assert cells(suffix) == [int(loss[key]) for loss in saved["losses"]]
    assert cells("PartiallyDropped") == [int(0 < loss["accepted"] < K) for loss in saved["losses"]]
    assert words(cells("KeptMass")) == words(loss["kept"] for loss in saved["losses"])
    assert words(cells("LostMass")) == words(loss["lost"] for loss in saved["losses"])
    assert words(cells("Y")) == words(saved["output"])
    assert cells("Counts") == [3*K, A, 3*K-A, sum(int(loss["fullyLost"]) for loss in saved["losses"]), sum(cells("PartiallyDropped"))]
    assert cells("NativeKinds") == [1]*9
    assert words(cells("NativeArguments")) == words(v for leaf in saved["natives"] for v in (leaf["input"], leaf["output"]))
    assert result["texts"]["nativeIds"] == [leaf["id"] for leaf in saved["natives"]]
    for index, leaf in enumerate(result["natives"]):
        assert tuple(leaf) == ("id", "kind", "input", "output")
        assert leaf["id"] == saved["natives"][index]["id"] and leaf["kind"] == "exp"
        assert words((leaf["input"], leaf["output"])) == words((saved["natives"][index]["input"], saved["natives"][index]["output"]))
    expected_ids = [f"{prefix}_router_{t}_{e}" for t in range(3) for e in range(3)]
    for t, row in enumerate(saved["rows"]):
        expected_ids.extend([f"{prefix}_softmax_{t}", f"{prefix}_rank_{t}"])
        expected_ids.extend(f"{prefix}_selectedSum_{t}_{rank}" for rank in range(K))
        expected_ids.extend(f"{prefix}_gate_{t}_{rank}" for rank in range(K))
        soft = steps[f"{prefix}_softmax_{t}"]
        assert tuple(soft["outputs"]) == ("max", "shifted0", "term0", "shifted1", "term1", "shifted2", "term2", "denominator", "probability0", "probability1", "probability2")
        for e in range(3):
            router = steps[f"{prefix}_router_{t}_{e}"]
            assert words(router["outputs"].values()) == words(saved["router"][3*t+e].values())
            assert word(soft["inputs"][f"logit{e}"]) == word(router["outputs"]["logit"])
            assert word(soft["outputs"][f"shifted{e}"]) == word(result["natives"][3*t+e]["input"])
            assert word(soft["outputs"][f"term{e}"]) == word(result["natives"][3*t+e]["output"])
        for rank, e in enumerate(row["selected"]):
            fold = steps[f"{prefix}_selectedSum_{t}_{rank}"]
            gate = steps[f"{prefix}_gate_{t}_{rank}"]
            assert word(fold["inputs"]["probability"]) == word(row["probabilities"][e])
            assert word(fold["outputs"]["sum"]) == word(row["selectedRunning"][rank])
            assert word(gate["inputs"]["selectedSum"]) == word(row["selectedSum"])
            assert word(gate["outputs"]["gate"]) == word(row["gates"][rank])
    invocations = []
    for route in saved["assignments"]:
        t, rank, e, slot = (route["context"][key] for key in ("token", "rank", "expert", "slot"))
        dispatch_id = f"{prefix}_dispatch_{t}_{rank}"
        expected_ids.append(dispatch_id)
        dispatch = steps[dispatch_id]
        mass = ops[f"{prefix}_mass_{t}_{rank}"]
        assert word(dispatch["inputs"]["gate"]) == word(route["gate"])
        assert dispatch["outputs"]["countAfter"] == route["countAfter"]
        assert words(dispatch["outputs"][key] for key in ("keptMass", "lostMass")) == words(mass["outputs"].values())
        for d in range(2):
            combine = steps[f"{prefix}_combine_{t}_{d}_{rank}"]
            private = ops[combine["id"]]
            assert words(combine["outputs"].values()) == words(private["outputs"].values())
            assert word(cells("GatedContributions")[2*(t*K+rank)+d]) == word(private["outputs"]["contribution"])
            if not route["admitted"]:
                assert tuple(combine["inputs"]) == ("t", "rank", "expert", "d", "admitted", "previous")
        if not route["admitted"]:
            assert not any(identifier.startswith(f"{prefix}_t{t}_r{rank}_") for identifier in tensors)
            continue
        c = f"{prefix}_t{t}_r{rank}_e{e}_s{slot}"
        invocations.append(c)
        expected_ids.append(c+"_context")
        expected_ids.extend(f"{c}_ffn_hidden_0_0_{m}" for m in range(3))
        expected_ids.extend(f"{c}_ffn_relu_0_0_{m}" for m in range(3))
        expected_ids.extend(f"{c}_ffn_output_0_0_{d}" for d in range(2))
        expected_ids.extend(f"{c}_gain_{d}" for d in range(2))
        inv = route["invocation"]
        assert tensors[c+"_Context"]["values"] == [t, rank, e, slot, 2*t, 0, 0]
        for suffix, key in (("Input", "input"), ("ffn_Z", "preactivation"), ("ffn_Hidden", "hidden"), ("ffn_F", "output"), ("PostGain", "gained")):
            assert words(tensors[c+"_"+suffix]["values"]) == words(inv[key])
        for m in range(3):
            hidden = steps[f"{c}_ffn_hidden_0_0_{m}"]
            relu = steps[f"{c}_ffn_relu_0_0_{m}"]
            op = ops[f"{prefix}_expert_{t}_{rank}_{e}_hidden_{m}"]
            assert words(hidden["outputs"].values()) == words(op["outputs"][key] for key in ("product0", "product1", "sum", "preactivation"))
            assert word(relu["inputs"]["preactivation"]) == word(hidden["outputs"]["preactivation"])
            assert word(relu["outputs"]["activation"]) == word(inv["hidden"][m])
        for d in range(2):
            output = steps[f"{c}_ffn_output_0_0_{d}"]
            op = ops[f"{prefix}_expert_{t}_{rank}_{e}_output_{d}"]
            assert tuple(output["outputs"]) == ("product0", "product1", "product2", "running0", "running1", "running2", "sum", "value")
            assert word(output["outputs"]["sum"]) == word(op["outputs"]["running2"])
            for key, value in op["outputs"].items():
                assert word(output["outputs"][key]) == word(value)
            gain = steps[f"{c}_gain_{d}"]
            combine = steps[f"{prefix}_combine_{t}_{d}_{rank}"]
            assert word(gain["inputs"]["value"]) == word(output["outputs"]["value"])
            assert word(gain["outputs"]["scaled"]) == word(combine["inputs"]["expertOutput"])
    expected_ids.extend(f"{prefix}_combine_{t}_{d}_{rank}" for t in range(3) for d in range(2) for rank in range(K))
    assert [frame["id"] for frame in trace.steps] == expected_ids
    assert result["texts"]["invocationPrefixes"] == invocations


def check_public():
    if not __debug__:
        raise RuntimeError("Explicit IV62 public check refuses optimized Python (-O).")
    for K in (1, 2):
        for C in (0, 1, 2, 3):
            for r2 in (1.0, -1.0):
                state = dict(DEFAULT_IV62, topK=K, capacity=C, r2=r2, x01=-0.0, e2=-0.0)
                saved = _capture_moe(state, "copy")
                trace = moe_trace()
                result = evaluate_moe(state, trace, "copy")
                _check_public_copies(saved, result, trace, "copy")
                state["x00"] = -2.0
                assert result["state"]["x00"] == 1.0
                try:
                    result["output"]["values"][0] = 99.0
                except TypeError:
                    pass
                else:
                    raise AssertionError("Public tensors must be frozen.")
    trace = moe_trace()
    marker = RuntimeError("Unknown public collector sentinel")
    class Observer:
        def add(self, *args):
            if not __debug__:
                raise RuntimeError("Explicit IV62 observer hook refuses optimized Python (-O).")
            raise marker
    try:
        evaluate_moe(DEFAULT_IV62, Observer(), "copy")
    except RuntimeError as error:
        assert error is marker
    else:
        raise AssertionError("Unknown public callback exception must retain identity.")
    actual_exp = math.exp
    def disabled(argument):
        if not __debug__:
            raise RuntimeError("Explicit IV62 native hook refuses optimized Python (-O).")
        raise AssertionError("No native during public callbacks/projection.")
    class CapturedObserver:
        def add(self, *args):
            if not __debug__:
                raise RuntimeError("Explicit IV62 capture hook refuses optimized Python (-O).")
            math.exp = disabled
            trace.add(*args)
    try:
        result = evaluate_moe(DEFAULT_IV62, CapturedObserver(), "captured")
        assert len(trace.steps) == 89 and len(result["natives"]) == 9
        assert result["output"] is result["tensors"][-4]
    finally:
        math.exp = actual_exp
    marker = RuntimeError("Unknown native sentinel")
    def fail_native(argument):
        if not __debug__:
            raise RuntimeError("Explicit IV62 failure hook refuses optimized Python (-O).")
        raise marker
    try:
        math.exp = fail_native
        try:
            evaluate_moe(DEFAULT_IV62, moe_trace(), "unknown")
        except RuntimeError as error:
            assert error is marker
        else:
            raise AssertionError("Unknown native exception must retain identity.")
    finally:
        math.exp = actual_exp
    trace = moe_trace()
    try:
        evaluate_moe(dict(DEFAULT_IV62, capacity=0, e2=float("nan")), trace, "bad-prefix")
    except NumericalFault as error:
        assert error.code == "NONFINITE" and error.reason == "state.e2 must be an actual finite number."
        assert trace.steps == []
    else:
        raise AssertionError("Raw finite guard must precede prefix and callbacks.")


def check_trace():
    if not __debug__:
        raise RuntimeError("Explicit IV62 trace check refuses optimized Python (-O).")
    import struct
    assert moe_trace is _support.decoder_trace
    trace = moe_trace()
    calls = []
    class Once:
        def items(self):
            if not __debug__:
                raise RuntimeError("Explicit IV62 operand hook refuses optimized Python (-O).")
            calls.append("items")
            if len(calls) != 1:
                raise AssertionError("Capture operands exactly once.")
            return [("2", -0.0), ("1", 1), ("plain", 2.0)]
    trace.add("ordered", "label", "equation", "explanation", Once(), {"out": -0.0})
    assert calls == ["items"] and tuple(trace.steps[0]["inputs"]) == ("1", "2", "plain")
    assert struct.pack(">d", trace.outputs["ordered_out"]) == struct.pack(">d", -0.0)
    class Unreadable:
        def items(self):
            if not __debug__:
                raise RuntimeError("Explicit IV62 unreadable hook refuses optimized Python (-O).")
            raise AssertionError("ID rejection must precede operand access.")
    for identifier in ("", "ordered"):
        try:
            trace.add(identifier, "", "", "", Unreadable(), {})
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT" and error.reason == "Trace IDs must be nonempty and unique."
        else:
            raise AssertionError("Reject empty/duplicate ID.")
    trace.add("_", "", "", "", {}, {"proto__": 1})
    assert "__proto__" not in trace.outputs
    trace.add("a", "", "", "", {}, {"b_c": 1.0})
    trace.add("a_b", "", "", "", {}, {"c": 2.0})
    assert trace.outputs["a_b_c"] == 2.0
    frame = trace.steps[0]
    trace.add("reuse", "", "", "", frame["inputs"], frame["outputs"])
    assert trace.steps[-1]["inputs"] == frame["inputs"]
    capped = moe_trace()
    for index in range(512):
        capped.add(str(index), "", "", "", {}, {})
    try:
        capped.add("over", "", "", "", {"huge": 10**400}, {})
    except NumericalFault as error:
        assert error.code == "NONFINITE"
    else:
        raise AssertionError("Finite guard must precede frame cap and integer conversion.")
    try:
        capped.add("over", "", "", "", {}, {})
    except NumericalFault as error:
        assert error.code == "UNSUPPORTED_SIZE" and len(capped.steps) == 512
    else:
        raise AssertionError("Enforce the inherited 512-frame cap.")
    marker = RuntimeError("Unknown operand sentinel")
    class Fails:
        def items(self):
            if not __debug__:
                raise RuntimeError("Explicit IV62 operand-failure hook refuses optimized Python (-O).")
            raise marker
    try:
        trace.add("unknown", "", "", "", Fails(), {})
    except RuntimeError as error:
        assert error is marker
    else:
        raise AssertionError("Unknown operand error must retain identity.")


def check_storage():
    """Pin actual consumed indexed Y storage and its completion before observers."""
    if not __debug__:
        raise RuntimeError("Explicit IV62 storage check refuses optimized Python (-O).")
    import struct
    actual_storage = _private_storage
    def word(value):
        if not __debug__:
            raise RuntimeError("Explicit IV62 storage WORD helper refuses optimized Python (-O).")
        return struct.pack(">d", value)
    for inject_sign in (False, True):
        calls, stored_words, captures = [], [], []
        trace = moe_trace()
        def storage_spy(captured):
            if not __debug__:
                raise RuntimeError("Explicit IV62 storage hook refuses optimized Python (-O).")
            calls.append("storage")
            captures.append(captured)
            storage = actual_storage(captured)
            assert storage.shape == (1, 3, 2) and str(storage.dtype) == "float64"
            for t in range(3):
                for d in range(2):
                    assert word(float(storage[0, t, d])) == word(captured["output"][2*t+d])
            if inject_sign:
                # Fault injection proves the public Y consumes storage, even -0.
                storage[0, 0, 0] = -0.0
            stored_words.extend(word(float(storage[0, t, d])) for t in range(3) for d in range(2))
            return storage
        class StoredObserver:
            def add(self, *args):
                if not __debug__:
                    raise RuntimeError("Explicit IV62 stored-observer hook refuses optimized Python (-O).")
                assert calls == ["storage"] and len(stored_words) == 6
                trace.add(*args)
        try:
            globals()["_private_storage"] = storage_spy
            result = evaluate_moe(dict(DEFAULT_IV62, capacity=0, x01=-0.0), StoredObserver(), "store")
            assert calls == ["storage"]
            assert [word(value) for value in result["output"]["values"]] == stored_words
            assert result["output"] is result["tensors"][-4]
            if inject_sign:
                assert word(result["output"]["values"][0]) == word(-0.0)
                assert word(trace.outputs["store_combine_0_0_1_value"]) == word(0.0)
            else:
                _check_public_copies(captures[0], result, trace, "store")
        finally:
            globals()["_private_storage"] = actual_storage
