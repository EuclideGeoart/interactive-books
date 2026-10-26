"""IV50: complete canonical NumPy budget and actual invalidation record.

No args uses defaults; complete JSON or '-' stdin replaces all nine raw fields.
--self-check alone invokes the explicit leaf outside ordinary fault handling.
Analytical sizes never allocate neural arrays. Keep the eleven-file closure.
All execution and checks remain DEFERRED under the human resource hold.
"""
import importlib.util
import math
from pathlib import Path
from types import MappingProxyType

_path = Path(__file__).resolve().with_name("cache_reference.py")
_spec = importlib.util.spec_from_file_location("_p12_iv50_cache", _path)
if _spec is None or _spec.loader is None:
    raise ImportError(f"Cannot load canonical dependency: {_path}")
_helper = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_helper)
NumericalFault = _helper.NumericalFault
DEFAULT_IV50 = MappingProxyType(dict(B=1, L=1, Hkv=1, T=2, Dk=2, Dv=2,
                                    bits=64, editKind=0, delta=0.5))
_BOUNDS = dict(B=(1, 4), L=(1, 64), Hkv=(1, 32), T=(0, 8192),
               Dk=(1, 256), Dv=(1, 256), editKind=(0, 5))
_EXPECTED_FAULTS = {
    ("UNAVAILABLE", "CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===."),
    ("UNAVAILABLE", "CACHE_PREFIX_MISMATCH: the requested ordered prefix must equal cache.ids."),
    ("INVALID_INPUT", "CACHE_POSITION_MISMATCH: positions must be exact ordered integers 0..N-1."),
}
_PAYLOAD_NAMES = ("batchLayers", "factor", "oldHeadRows", "KElements", "VElements", "payloadElements", "payloadBits", "payloadBytes")
_TOKEN_NAMES = ("featureWidth", "elementsPerToken", "bitsPerToken", "bytesPerToken", "nextPayloadBytes", "nextPayloadBits")
_WORK_NAMES = ("Tk", "nextSquare", "cachedScoreCells", "fullScoreCells", "cachedProjectedHeadRows", "fullProjectedHeadRows")


def budget_state(state):
    """Inspect the complete exact container before values; never coerce scalars."""
    if type(state) is not dict:
        raise NumericalFault("INVALID_INPUT", "Provide a plain object with exactly the nine IV50 data fields.")
    if any(type(key) is not str for key in state) or set(state) != set(DEFAULT_IV50):
        raise NumericalFault("INVALID_INPUT", "Provide every IV50 own field and no extra or symbol fields.")
    checked = {}
    for key in DEFAULT_IV50:
        value = state[key]
        if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
            raise NumericalFault("NONFINITE", f"{key} must be finite.")
        # Finite arbitrary-size Python integers must fail domain before float().
        if key == "bits":
            if value not in (8, 16, 32, 64):
                raise NumericalFault("INVALID_INPUT", "bits must be one of 8, 16, 32, 64.")
        elif key == "delta":
            if not -1 <= value <= 1:
                raise NumericalFault("INVALID_INPUT", "delta must be between -1 and 1, including when inactive.")
        else:
            low, high = _BOUNDS[key]
            if not low <= value <= high or (type(value) is float and not value.is_integer()):
                raise NumericalFault("INVALID_INPUT", f"{key} must be an integer from {low} to {high}.")
        checked[key] = float(value)
    return checked


def logical_counts(state, trace=None):
    """Validated scalar plan; no analytical dimension feeds array allocation."""
    B, L, Hkv, T, Dk, Dv, bits = (state[key] for key in ("B", "L", "Hkv", "T", "Dk", "Dv", "bits"))
    batch_layers = B * L
    factor = batch_layers * Hkv
    old_head_rows = factor * T
    keys, values = old_head_rows * Dk, old_head_rows * Dv
    elements = keys + values
    payload_bits = elements * bits
    payload_bytes = payload_bits / 8
    width = Dk + Dv
    token_elements = factor * width
    token_bits = token_elements * bits
    token_bytes = token_bits / 8
    next_bytes = payload_bytes + token_bytes
    next_bits = next_bytes * 8
    next_context = T + 1
    square = next_context * next_context
    cached_cells = factor * next_context
    full_cells = factor * square
    counts = dict(batchLayers=batch_layers, factor=factor, oldHeadRows=old_head_rows,
                  KElements=keys, VElements=values, payloadElements=elements,
                  payloadBits=payload_bits, payloadBytes=payload_bytes,
                  featureWidth=width, elementsPerToken=token_elements, bitsPerToken=token_bits,
                  bytesPerToken=token_bytes, nextPayloadBytes=next_bytes, nextPayloadBits=next_bits,
                  Tk=next_context, nextSquare=square, cachedScoreCells=cached_cells,
                  fullScoreCells=full_cells, cachedProjectedHeadRows=factor,
                  fullProjectedHeadRows=factor * next_context)
    if trace is not None:
        trace.add("planner_payload", "Count logical old K and V payload only", "batchLayers=B*L; factor=batchLayers*Hkv; oldHeadRows=factor*T; KElements=oldHeadRows*Dk; VElements=oldHeadRows*Dv; payloadElements=KElements+VElements; payloadBits=payloadElements*bits; payloadBytes=payloadBits/8",
                  "Analytical integer counts only. No planner-sized neural array is allocated. Q, weights, metadata, heap and allocator overhead are excluded.",
                  dict(B=B, L=L, Hkv=Hkv, T=T, Dk=Dk, Dv=Dv, bits=bits, bitsPerByte=8),
                  {key: counts[key] for key in _PAYLOAD_NAMES})
        trace.add("planner_token", "Add one logical token without allocating it", "featureWidth=Dk+Dv; elementsPerToken=factor*featureWidth; bitsPerToken=elementsPerToken*bits; bytesPerToken=bitsPerToken/8; nextPayloadBytes=payloadBytes+bytesPerToken; nextPayloadBits=nextPayloadBytes*8",
                  "T is the old analytical context. Even at T=8192 the analytical next length8193 does not enlarge the fixed two-token neural probe.",
                  dict(factor=factor, Dk=Dk, Dv=Dv, bits=bits, payloadBytes=payload_bytes, bitsPerByte=8),
                  {key: counts[key] for key in _TOKEN_NAMES})
        trace.add("planner_work", "Count next-query score cells and projected head rows", "Tk=T+1; nextSquare=Tk*Tk; cachedScoreCells=factor*Tk; fullScoreCells=factor*nextSquare; cachedProjectedHeadRows=factor; fullProjectedHeadRows=factor*Tk",
                  "Hq=Hkv simple MHA. One projected head row is the pair of K/V projected vectors for one head and token, not a distinct input embedding or a FLOP count. A cached query still reads all available keys and values; these are not timings or speedups.",
                  dict(T=T, oneNewToken=1, factor=factor), {key: counts[key] for key in _WORK_NAMES})
    return counts


def invalidation_probe(state, trace=None):
    """Actual fixed prefill and append, with only exact known-fault capture."""
    trace = _helper._tiny.tiny_trace() if trace is None else trace
    parameters = dict(_helper.NUMERIC_DEFAULTS)
    prefill = _helper.prefill_cache(parameters, [97, 98], trace, "prefill")
    baseline = _helper.detached(prefill["cache"])
    target, expected = dict(parameters), [97, 98]
    attempt = _helper.detached(baseline)
    kind = int(state["editKind"])
    field = {1: "e00", 4: "u00", 5: "e40"}.get(kind, "")
    target_value = 1.0 + state["delta"] if field else 1.0
    if field:
        target[field] = target_value
    if kind == 2:
        expected = [98, 97]
    if kind == 3:
        attempt["positions"] = [1, 2]
    changed = int(any(target[key] != parameters[key] for key in parameters))
    trace.add("probe_edit", "Prepare a detached request while preserving the coherent baseline", "edit1:e00=1+delta; edit2:expected=[98,97]; edit3:attempt.positions=[1,2]; edit4:u00=1+delta; edit5:e40=1+delta; otherwise unchanged; modelChanged=any actual target!==baseline",
              "The actual represented addition decides model identity, including ties-to-even and subnormal deltas. No tolerance or nonzero-delta heuristic is used. The original prefill cache is immutable; the attempt is never repaired or rebuilt at a changed origin.",
              dict(editKind=state["editKind"], delta=state["delta"], baseValue=1),
              dict(deltaUsed=int(bool(field)), targetValue=target_value, modelChanged=changed,
                   expectedID0=expected[0], expectedID1=expected[1], attemptPosition0=attempt["positions"][0], attemptPosition1=attempt["positions"][1]))
    before_steps = len(trace.steps)
    try:
        append = _helper.append_cached(target, expected, attempt, 97, trace, "probe")
    except NumericalFault as error:
        if (error.code, str(error)) not in _EXPECTED_FAULTS:
            raise
        append, fault = None, dict(code=error.code, reason=str(error))
    else:
        fault = None
    if append is None and len(trace.steps) != before_steps:
        raise RuntimeError("Rejected cache probe unexpectedly emitted neural frames.")
    return dict(parameters=parameters, target=target, expected=expected, baseline=baseline,
                attempt=attempt, prefill=prefill, append=append, fault=fault, trace=trace,
                beforeSteps=before_steps, modelChanged=changed, field=field,
                deltaUsed=int(bool(field)), targetValue=target_value)


def _count_tensor(identifier, axis, names, counts, provenance):
    record = _helper._float(identifier, [len(names)], [axis], [counts[key] for key in names], provenance)
    record["precision"] = 0
    return record


def derive_iv50(state):
    """Complete owner-adopted record; raw known faults alone are unavailable."""
    try:
        s = budget_state(state)
    except NumericalFault as error:
        return dict(status="unavailable", code=error.code, reason=str(error))
    trace = _helper._tiny.tiny_trace()
    trace.add("setup", "Separate a logical budget from a fixed actual invalidation probe", "planner inputs never set neural dimensions; probe B=L=Hkv=1,N=2,Dk=Dv=2,bits=64,V=3,newID=97",
              "All nine raw fields, including inactive delta, validate before any calculation. The probe uses default26 untrained parameters and already observed IDs[97,98], without a tokenizer or full-append reference.",
              s, dict(probeB=1, probeL=1, probeHkv=1, probeN=2, probeDk=2, probeDv=2, probeBits=64, probeClassCount=3, newID=97))
    p = logical_counts(s, trace)
    tensors = [
        _count_tensor("PlannerPayload", "PayloadMetric", _PAYLOAD_NAMES, p, "Analytical payload metrics in payloadMetricNames order; exact integer binary64, never int32; no payload allocation."),
        _count_tensor("PlannerToken", "TokenMetric", _TOKEN_NAMES, p, "Analytical one-token metrics in tokenMetricNames order; hypothetical bits do not mutate the actual float64 probe."),
        _count_tensor("PlannerWork", "WorkMetric", _WORK_NAMES, p, "Analytical MHA work metrics in workMetricNames order; score cells and paired K/V head rows, not latency or FLOPs."),
    ]
    probe = invalidation_probe(s, trace)
    tensors.extend(probe["prefill"]["tensors"])
    parameter_names = list(probe["parameters"])
    tensors.extend([
        _helper._float("ProbeBaselineParameters", [26], ["Parameter"], list(probe["parameters"].values()), "All26 default prefill parameters in parameterNames order; baseline is independent of planner dimensions."),
        _helper._float("ProbeTargetParameters", [26], ["Parameter"], list(probe["target"].values()), "Actual represented requested parameters in parameterNames order, including inactive fields."),
        _helper._integer("ProbeExpectedIDs", "RequestedPosition", probe["expected"], "Independently requested ordered prefix, distinct from the attempted cache IDs."),
        *_helper.cache_tensors(probe["attempt"], "attempt_"),
    ])
    appended, fault = probe["append"], probe["fault"]
    accepted = {}
    if appended is not None:
        tensors.extend(appended["tensors"])
        copies = next(step["outputs"] for step in trace.steps if step["id"] == "probe_append")
        distribution = appended["distribution"]
        accepted = dict(retainedExact=copies["retainedExact"], appendNextRow=distribution["nextRow"],
                        appendNextID=distribution["nextID"], appendNextProbability=distribution["nextProbability"])
    reuse_accepted = int(appended is not None)
    append_frames = len(trace.steps) - probe["beforeSteps"]
    append_rows, append_cells = reuse_accepted, 3 * reuse_accepted
    entries = len(appended["cache"]["ids"] if appended is not None else probe["prefill"]["cache"]["ids"])
    trace.add("probe_outcome", "Save the actual guarded append outcome", "reuseAccepted=(actual append returned); rejected attempt emits zero neural frames/tensors; accepted attempt keeps every actual output",
              "Only the three exact declared cache code/reason pairs are captured. Unknown errors propagate. On rejection append predictions, retained-copy flags and probe neural tensors are absent, not filled with zeros.",
              dict(editKind=s["editKind"], modelChanged=probe["modelChanged"], beforeAppendFrames=probe["beforeSteps"]),
              dict(reuseAccepted=reuse_accepted, appendFrames=append_frames, appendQueryRows=append_rows,
                   appendScoreCells=append_cells, cacheEntries=entries, **accepted))
    harness_rows, harness_cells = 2 + append_rows, 4 + append_cells
    trace.add("finish", "Count actual probe calls separately from analytical work", "actualHarnessRows=2+appendQueryRows; actualHarnessScoreCells=4+appendScoreCells",
              "The actual harness has one two-row prefill and optionally one new-row append. Analytical T, layers, heads, widths and storage bits never change those calls. No elapsed time, measured speedup or quantizer is present.",
              dict(prefillQueryRows=2, appendQueryRows=append_rows, prefillScoreCells=4, appendScoreCells=append_cells),
              dict(actualHarnessRows=harness_rows, actualHarnessScoreCells=harness_cells))
    last = probe["prefill"]["forward"]["rows"][1]
    summary = dict(payloadBytes=p["payloadBytes"], nextPayloadBytes=p["nextPayloadBytes"], bytesPerToken=p["bytesPerToken"], reuseAccepted=reuse_accepted,
                   **s, batchLayers=p["batchLayers"], factor=p["factor"], oldHeadRows=p["oldHeadRows"], KElements=p["KElements"], VElements=p["VElements"],
                   payloadElements=p["payloadElements"], payloadBits=p["payloadBits"], featureWidth=p["featureWidth"], elementsPerToken=p["elementsPerToken"],
                   bitsPerToken=p["bitsPerToken"], nextPayloadBits=p["nextPayloadBits"], Tk=p["Tk"], nextSquare=p["nextSquare"],
                   cachedScoreCells=p["cachedScoreCells"], fullScoreCells=p["fullScoreCells"], cachedProjectedHeadRows=p["cachedProjectedHeadRows"], fullProjectedHeadRows=p["fullProjectedHeadRows"],
                   probeB=1, probeL=1, probeHkv=1, probeN=2, probeDk=2, probeDv=2, probeBits=64, probeClassCount=3, newID=97,
                   deltaUsed=probe["deltaUsed"], targetValue=probe["targetValue"], modelChanged=probe["modelChanged"], prefillQueryRows=2,
                   appendQueryRows=append_rows, prefillScoreCells=4, appendScoreCells=append_cells, actualHarnessRows=harness_rows,
                   actualHarnessScoreCells=harness_cells, cacheEntries=entries, appendFrames=append_frames,
                   prefillNextRow=last["nextRow"], prefillNextID=last["nextID"], prefillNextProbability=last["nextProbability"], **accepted)
    texts = dict(
        plannerScope="Logical K+V storage only; excludes queries, weights, metadata, heap and allocator overhead. No planner-sized allocation occurs.",
        storagePolicy="8/16/32/64 bits are hypothetical logical storage scenarios. The actual probe remains float64; no quantizer or dtype mutation is implemented.",
        workPolicy="Hq=Hkv simple MHA. A projected head row is the pair of K/V vectors for one head and token, not distinct input embeddings or FLOPs. IV61 introduces GQA. Cached attention still reads all available keys and values, so longer contexts increase work and bandwidth; no latency or speedup is measured.",
        probeScope="Independent actual probe: B=L=Hkv=1, old N=2, Dk=Dv=2, bits64, merges0, default26 untrained parameters, observed IDs[97,98], supplied newID97. Analytical dimensions never feed neural arrays.",
        editField=probe["field"] or "none", attemptStatus="accepted" if appended is not None else "rejected",
        failureCode=fault["code"] if fault is not None else "", failureReason=fault["reason"] if fault is not None else "",
        modelIdentityPolicy="All26 numeric parameters must agree under numeric ===; signed zeros are equivalent. Actual readout-only or inactive embedding edits invalidate under this conservative policy even though they do not change old K/V mathematically in this one-layer toy.",
        positionPolicy="Origin0 only: positions must be exact ordered integers0..N-1 and expectedPrefixIDs must separately match cache.ids. A changed origin is rejected, never silently repaired.",
        roundingPolicy="At1 the spacing upward is2^-52 and downward2^-53. RN ties-even leaves1 unchanged for represented delta in[-2^-54,+2^-53], including both endpoints, signed zeros and +/-Number.MIN_VALUE. +2^-52 and -2^-53 change the target. Compare the actual represented1+delta, never a tolerance or merely delta!=0.",
        cacheTrust="The probe constructs its own coherent prefill and preserves that immutable baseline. Shape/finite/model/prefix checks cannot certify arbitrary externally supplied K/V; external helper coherence remains a precondition.",
        payloadMetricNames=list(_PAYLOAD_NAMES), tokenMetricNames=list(_TOKEN_NAMES), workMetricNames=list(_WORK_NAMES), parameterNames=parameter_names)
    return _helper.chapter_record(summary, trace, tensors, texts)


def source_self_check():
    """DEFERRED explicit leaf: no dependency source_self_check calls."""
    assert __debug__, "Deferred checks require assertions enabled."
    _assert_public_records()
    _assert_cli()
    defaults = dict(DEFAULT_IV50)
    assert list(defaults) == ["B", "L", "Hkv", "T", "Dk", "Dv", "bits", "editKind", "delta"]
    state = budget_state(defaults)
    counts = logical_counts(state)
    assert counts["payloadBytes"] == 64 and counts["nextPayloadBytes"] == 96
    assert counts["bytesPerToken"] == 32 and counts["cachedScoreCells"] == 3 and counts["fullScoreCells"] == 9
    maximum = logical_counts(budget_state({**defaults, "B": 4, "L": 64, "Hkv": 32, "T": 8192, "Dk": 256, "Dv": 256}))
    for key, expected in dict(factor=8192, KElements=17179869184, VElements=17179869184,
                              payloadElements=34359738368, payloadBits=2199023255552,
                              payloadBytes=274877906944, elementsPerToken=4194304,
                              bitsPerToken=268435456, bytesPerToken=33554432,
                              nextPayloadBytes=274911461376, nextPayloadBits=2199291691008,
                              Tk=8193, nextSquare=67125249, cachedScoreCells=67117056,
                              fullScoreCells=549890039808, cachedProjectedHeadRows=8192,
                              fullProjectedHeadRows=67117056).items():
        assert maximum[key] == expected, key
    assert all(type(value) is float and value.is_integer() and 0 <= value < 2 ** 53 for value in maximum.values())
    for bits in (8, 16, 32, 64):
        old = logical_counts(budget_state({**defaults, "bits": bits}))
        assert old["payloadBytes"] == bits and old["bytesPerToken"] == bits / 2
        zero = logical_counts(budget_state({**defaults, "T": 0, "bits": bits}))
        assert all(zero[key] == 0 for key in ("KElements", "VElements", "payloadElements", "payloadBits", "payloadBytes"))
        assert zero["nextPayloadBytes"] == zero["bytesPerToken"] == bits / 2
        assert zero["Tk"] == zero["cachedScoreCells"] == zero["fullScoreCells"] == 1

    def rejects(raw, code):
        try:
            budget_state(raw)
        except NumericalFault as error:
            assert error.code == code, (error.code, str(error))
        else:
            raise AssertionError("Invalid raw state was accepted")

    class HostileDict(dict):
        def __iter__(self):
            raise AssertionError("Custom mapping iteration")
        def __getitem__(self, key):
            raise AssertionError("Custom mapping read")

    class Coercion:
        def __float__(self):
            raise AssertionError("Scalar coercion")

    rejects(HostileDict(defaults), "INVALID_INPUT")
    for invalid in (None, [], {}, {**defaults, "extra": 1}, {**defaults, 1: 1}):
        rejects(invalid, "INVALID_INPUT")
    for field in defaults:
        for value in (True, None, "1", Coercion(), float("nan"), float("inf"), -float("inf")):
            rejects({**defaults, field: value}, "NONFINITE")
        for value in (10 ** 1000, -(10 ** 1000)):
            rejects({**defaults, field: value}, "INVALID_INPUT")
        if field != "delta":
            rejects({**defaults, field: 0.5}, "INVALID_INPUT")
    rejects({**defaults, "delta": 1.0000000000000002}, "INVALID_INPUT")
    rejects({**defaults, "delta": -1.0000000000000002}, "INVALID_INPUT")
    assert budget_state({**defaults, "T": -0.0})["T"] == 0

    # Spacing differs across the binade at1; these are exact paper anchors.
    unchanged = (0.0, -0.0, 2.0 ** -53, -(2.0 ** -54), math.ulp(0.0), -math.ulp(0.0))
    changed = ((2.0 ** -52, 1.0000000000000002), (-(2.0 ** -53), 0.9999999999999999), (-1.0, 0.0), (1.0, 2.0))
    for delta in unchanged:
        assert 1.0 + delta == 1.0
    for delta, target in changed:
        assert 1.0 + delta == target and target != 1.0
    for kind, field in ((1, "e00"), (4, "u00"), (5, "e40")):
        for delta in (*unchanged, *(item[0] for item in changed)):
            result = invalidation_probe(budget_state({**defaults, "editKind": kind, "delta": delta}))
            actual_change = int(1.0 + delta != 1.0)
            public = derive_iv50({**defaults, "editKind": kind, "delta": delta})
            _assert_record(public, not actual_change)
            assert public["outputs"]["targetValue"] == 1.0 + delta
            assert result["target"][field] == 1.0 + delta and result["modelChanged"] == actual_change
            assert (result["append"] is None) == bool(actual_change)
            assert len(result["prefill"]["forward"]["tensors"]) == 57
            assert len(result["prefill"]["tensors"]) == 61 and result["beforeSteps"] == 114
            assert result["prefill"]["cache"] == result["baseline"] == result["attempt"]
            if actual_change:
                assert result["fault"] == dict(code="UNAVAILABLE", reason="CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===.")
                assert len(result["trace"].steps) == result["beforeSteps"]
            else:
                assert result["fault"] is None and len(result["trace"].steps) == 171
                appended = result["append"]
                assert appended["before"] == result["baseline"] and len(appended["tensors"]) == 67
                assert appended["cache"]["ids"] == [97, 98, 97] and appended["position"] == 2
                assert appended["cache"]["keys"][:4] == result["baseline"]["keys"]
                assert appended["cache"]["values"][:4] == result["baseline"]["values"]
    for kind in (0, 2, 3):
        for delta in (-1.0, 0.5, 1.0):
            result = invalidation_probe(budget_state({**defaults, "editKind": kind, "delta": delta}))
            assert result["modelChanged"] == 0 and result["target"] == result["parameters"]
            assert result["prefill"]["cache"] == result["baseline"]
            if kind == 0:
                assert result["append"] is not None and result["fault"] is None
            else:
                expected_fault = dict(code="UNAVAILABLE", reason="CACHE_PREFIX_MISMATCH: the requested ordered prefix must equal cache.ids.") if kind == 2 else dict(code="INVALID_INPUT", reason="CACHE_POSITION_MISMATCH: positions must be exact ordered integers 0..N-1.")
                assert result["append"] is None and result["fault"] == expected_fault
                assert len(result["trace"].steps) == 114
                assert all(step["id"] == "probe_edit" for step in result["trace"].steps if step["id"].startswith("probe_"))
                if kind == 2:
                    assert result["expected"] == [98, 97] and result["attempt"] == result["baseline"]
                else:
                    assert result["attempt"]["positions"] == [1, 2] and result["baseline"]["positions"] == [0, 1]

    # Only the exact known fault pairs may be handled; every other error escapes.
    original_append = _helper.append_cached
    try:
        for injected in (NumericalFault("UNAVAILABLE", "unknown failure"),
                         NumericalFault("INVALID_INPUT", "CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===."),
                         RuntimeError("unexpected append failure")):
            def broken_append(*args, **kwargs):
                raise injected
            _helper.append_cached = broken_append
            try:
                invalidation_probe(state)
            except Exception as error:
                assert error is injected
            else:
                raise AssertionError("Unknown append failure was swallowed")
    finally:
        _helper.append_cached = original_append

    root = Path(__file__).resolve().parent.parent
    closure = ((_helper, "p12/cache_reference.py"), (_helper._inference, "p11/inference_reference.py"),
               (_helper._choice, "p11/choice_reference.py"), (_helper._tiny, "p10/tiny_reference.py"),
               (_helper._iv39, "p09/iv39.py"), (_helper._bpe, "p09/bpe_reference.py"),
               (_helper._token, "p09/token_reference.py"), (_helper._component, "p07/component_reference.py"),
               (_helper._ffn, "p07/ffn_reference.py"), (_helper._head, "p06/head_reference.py"))
    assert len({Path(module.__file__).resolve() for module, _ in closure}) == 10
    for module, relative in closure:
        assert Path(module.__file__).resolve() == root / relative
    # The unchanged Tiny loader must restore absent, None and unrelated bindings.
    import sys
    from types import ModuleType
    missing = object()
    previous = sys.modules.get("component_reference", missing)
    try:
        for sentinel in (missing, None, ModuleType("unrelated_component")):
            if sentinel is missing:
                sys.modules.pop("component_reference", None)
            else:
                sys.modules["component_reference"] = sentinel
            tiny = _helper._load("_iv50_closure_sentinel", root / "p10" / "tiny_reference.py")
            assert sys.modules.get("component_reference", missing) is sentinel
            assert tiny._ffn.NumericalFault is tiny._component.NumericalFault
            assert tiny._ffn.finite is tiny._component.finite
    finally:
        if previous is missing:
            sys.modules.pop("component_reference", None)
        else:
            sys.modules["component_reference"] = previous


def run():
    """Strict defaults/full replacement JSON/stdin; assertions escape catches."""
    import argparse
    import json
    import sys
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("state", nargs="?")
    parser.add_argument("--self-check", action="store_true")
    args = parser.parse_args()
    if args.self_check:
        if args.state is not None:
            parser.error("--self-check cannot be combined with a state query")
        source_self_check()
        return
    try:
        if args.state is None:
            state = dict(DEFAULT_IV50)
        else:
            raw = sys.stdin.read() if args.state == "-" else args.state
            state = json.loads(raw, object_pairs_hook=_helper._json_object,
                               parse_constant=_helper._json_constant, parse_int=_helper._json_integer)
    except (ValueError, OSError) as error:
        result = dict(status="unavailable", code="INVALID_INPUT", reason=str(error))
    else:
        # Unknown numerical/mechanical failures must not become JSON input faults.
        result = derive_iv50(state)
    print(json.dumps(result, allow_nan=False, ensure_ascii=False, separators=(",", ":")))


def _assert_cli():
    """Deferred actual CLI assertions, called only by this file's check leaf."""
    import contextlib
    import io
    import json
    import sys
    original = sys.argv, sys.stdin, source_self_check, derive_iv50

    def forbidden_check():
        raise AssertionError("explicit check sentinel")

    try:
        globals()["source_self_check"] = forbidden_check
        raw = json.dumps(dict(DEFAULT_IV50), allow_nan=False)
        for arguments in ([], [raw], ["-"]):
            sys.argv, sys.stdin = [str(Path(__file__).resolve()), *arguments], io.StringIO(raw)
            with contextlib.redirect_stdout(io.StringIO()) as output:
                run()
            record = json.loads(output.getvalue())
            assert record["status"] == "defined" and record["outputs"]["payloadBytes"] == 64
            assert record["outputs"]["reuseAccepted"] == 1
        replacement = {**DEFAULT_IV50, "T": 0, "editKind": 2}
        sys.argv = [str(Path(__file__).resolve()), json.dumps(replacement)]
        with contextlib.redirect_stdout(io.StringIO()) as output:
            run()
        record = json.loads(output.getvalue())
        assert record["outputs"]["payloadBytes"] == 0 and record["outputs"]["reuseAccepted"] == 0
        for raw in ('{"B":1,"B":2}', '{"nested":{"x":1,"x":2}}', '[]', '{}', '{"B":1}',
                    'NaN', 'Infinity', '-Infinity', '{bad json', 'null'):
            sys.argv, sys.stdin = [str(Path(__file__).resolve()), "-"], io.StringIO(raw)
            with contextlib.redirect_stdout(io.StringIO()) as output:
                run()
            fault = json.loads(output.getvalue())
            assert list(fault) == ["status", "code", "reason"]
            assert fault["status"] == "unavailable" and fault["code"] == "INVALID_INPUT"
        for injected in (NumericalFault("UNAVAILABLE", "unexpected numerical failure"), RuntimeError("unexpected mechanics failure")):
            def broken_derive(state):
                raise injected
            globals()["derive_iv50"] = broken_derive
            sys.argv = [str(Path(__file__).resolve())]
            with contextlib.redirect_stdout(io.StringIO()) as output:
                try:
                    run()
                except Exception as error:
                    assert error is injected
                else:
                    raise AssertionError("CLI swallowed an unknown derive failure")
            assert not output.getvalue()
        globals()["derive_iv50"] = original[3]
        sys.argv = [str(Path(__file__).resolve()), "--self-check"]
        with contextlib.redirect_stdout(io.StringIO()) as output:
            try:
                run()
            except AssertionError as error:
                assert str(error) == "explicit check sentinel"
            else:
                raise AssertionError("Explicit self-check assertion was swallowed")
        assert not output.getvalue()
        sys.argv = [str(Path(__file__).resolve()), "--self-check", json.dumps(dict(DEFAULT_IV50))]
        with contextlib.redirect_stderr(io.StringIO()):
            try:
                run()
            except SystemExit as error:
                assert error.code == 2
            else:
                raise AssertionError("CLI combined --self-check with a state query")
    finally:
        sys.argv, sys.stdin = original[:2]
        globals()["source_self_check"], globals()["derive_iv50"] = original[2:]


def _assert_record(record, accepted):
    """Deferred whole-record/order/absence assertion utility, not an oracle."""
    assert list(record) == ["status", "outputs", "steps", "tensors", "texts"] and record["status"] == "defined"
    assert len(record["steps"]) == (177 if accepted else 120)
    assert len(record["tensors"]) == (138 if accepted else 71)
    summary = ("payloadBytes nextPayloadBytes bytesPerToken reuseAccepted B L Hkv T Dk Dv bits editKind delta "
               "batchLayers factor oldHeadRows KElements VElements payloadElements payloadBits featureWidth elementsPerToken "
               "bitsPerToken nextPayloadBits Tk nextSquare cachedScoreCells fullScoreCells cachedProjectedHeadRows fullProjectedHeadRows "
               "probeB probeL probeHkv probeN probeDk probeDv probeBits probeClassCount newID deltaUsed targetValue modelChanged "
               "prefillQueryRows appendQueryRows prefillScoreCells appendScoreCells actualHarnessRows actualHarnessScoreCells "
               "cacheEntries appendFrames prefillNextRow prefillNextID prefillNextProbability").split()
    conditional = ["retainedExact", "appendNextRow", "appendNextID", "appendNextProbability"]
    if accepted:
        summary.extend(conditional)
    assert len(summary) == (57 if accepted else 53)
    flattened = {}
    for step in record["steps"]:
        assert list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"]
        assert all(type(step[key]) is str and step[key] for key in ("id", "label", "equation", "explanation"))
        assert all(type(value) in (int, float) and math.isfinite(value) for value in (*step["inputs"].values(), *step["outputs"].values()))
        for key, value in step["outputs"].items():
            alias = f"{step['id']}_{key}"
            assert alias not in flattened
            flattened[alias] = value
    assert list(record["outputs"]) == [*summary, *flattened]
    assert {key: record["outputs"][key] for key in flattened} == flattened
    assert len({step["id"] for step in record["steps"]}) == len(record["steps"])
    assert len({tensor["id"] for tensor in record["tensors"]}) == len(record["tensors"])
    assert [step["id"] for step in record["steps"][:4]] == ["setup", "planner_payload", "planner_token", "planner_work"]
    assert sum(step["id"].startswith("prefill_") for step in record["steps"]) == 113
    assert record["steps"][116]["id"] == "prefill_capture" and record["steps"][117]["id"] == "probe_edit"
    assert [step["id"] for step in record["steps"][-2:]] == ["probe_outcome", "finish"]
    assert record["steps"][-2]["inputs"]["beforeAppendFrames"] == 118
    neural = [step for step in record["steps"] if step["id"].startswith("probe_") and step["id"] not in ("probe_edit", "probe_outcome")]
    assert len(neural) == (57 if accepted else 0)
    assert list(record["texts"]) == ("plannerScope storagePolicy workPolicy probeScope editField attemptStatus failureCode failureReason "
                                      "modelIdentityPolicy positionPolicy roundingPolicy cacheTrust payloadMetricNames tokenMetricNames workMetricNames parameterNames").split()
    for key, names in (("payloadMetricNames", _PAYLOAD_NAMES), ("tokenMetricNames", _TOKEN_NAMES), ("workMetricNames", _WORK_NAMES)):
        assert record["texts"][key] == list(names)
    assert record["texts"]["parameterNames"] == list(_helper.NUMERIC_DEFAULTS)
    for index, item in enumerate(record["tensors"]):
        assert list(item) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
        assert len(item["shape"]) == len(item["axes"]) == len(set(item["axes"]))
        assert all(type(size) is int and 1 <= size <= 64 for size in item["shape"])
        assert math.prod(item["shape"]) == len(item["values"]) <= 64
        expected_type = {"float64": float, "int32": int, "bool": bool}[item["dtype"]]
        assert all(type(value) is expected_type and math.isfinite(value) for value in item["values"])
        assert item["precision"] == (0 if index < 3 or item["dtype"] == "int32" else 8)
        assert type(item["provenance"]) is str and item["provenance"]
    assert [item["id"] for item in record["tensors"][:3]] == ["PlannerPayload", "PlannerToken", "PlannerWork"]
    for item, names, axis in zip(record["tensors"][:3], (_PAYLOAD_NAMES, _TOKEN_NAMES, _WORK_NAMES), ("PayloadMetric", "TokenMetric", "WorkMetric")):
        assert item["dtype"] == "float64" and item["shape"] == [len(names)] and item["axes"] == [axis]
        assert item["values"] == [record["outputs"][key] for key in names]
        assert all(value.is_integer() and 0 <= value < 2 ** 53 for value in item["values"])
    assert sum(item["id"].startswith("prefill_") for item in record["tensors"]) == 61
    assert [item["id"] for item in record["tensors"][64:71]] == ["ProbeBaselineParameters", "ProbeTargetParameters", "ProbeExpectedIDs", "attempt_IDs", "attempt_Positions", "attempt_Keys", "attempt_Values"]
    assert sum(item["id"].startswith("probe_") for item in record["tensors"]) == (67 if accepted else 0)
    outputs = record["outputs"]
    assert outputs["reuseAccepted"] == int(accepted) and outputs["appendFrames"] == (57 if accepted else 0)
    assert outputs["appendQueryRows"] == int(accepted) and outputs["appendScoreCells"] == (3 if accepted else 0)
    assert outputs["actualHarnessRows"] == 2 + int(accepted) and outputs["actualHarnessScoreCells"] == 4 + 3 * int(accepted)
    assert outputs["cacheEntries"] == (3 if accepted else 2)
    if accepted:
        assert outputs["retainedExact"] == 1 and record["texts"]["attemptStatus"] == "accepted"
        assert record["texts"]["failureCode"] == record["texts"]["failureReason"] == ""
        for family in ("Keys", "Values", "IDs", "Positions"):
            assert _helper._tensor_values(record, f"prefill_Cache{family}") == _helper._tensor_values(record, f"probe_Before{family}")
    else:
        assert record["texts"]["attemptStatus"] == "rejected"
        assert not any(key in outputs or key in record["steps"][-2]["outputs"] for key in conditional)
        assert (record["texts"]["failureCode"], record["texts"]["failureReason"]) in _EXPECTED_FAULTS
    assert _helper.detached(record) == record


def _assert_public_records():
    """Deferred complete canonical assertions; no independent authority import."""
    state = dict(DEFAULT_IV50)
    for patch in ({}, dict(B=4, L=64, Hkv=32, T=8192, Dk=256, Dv=256), dict(T=0)):
        for kind in range(6):
            raw = {**state, **patch, "editKind": kind}
            record = derive_iv50(raw)
            _assert_record(record, kind == 0)
            assert raw == {**state, **patch, "editKind": kind}
            assert _helper._tensor_values(record, "attempt_Positions") == ([1, 2] if kind == 3 else [0, 1])
            assert _helper._tensor_values(record, "prefill_CachePositions") == [0, 1]
            assert _helper._tensor_values(record, "ProbeExpectedIDs") == ([98, 97] if kind == 2 else [97, 98])
    for raw, reason in (([], "Provide a plain object with exactly the nine IV50 data fields."),
                        ({}, "Provide every IV50 own field and no extra or symbol fields."),
                        ({**state, "B": 10 ** 1000, "delta": float("nan")}, "B must be an integer from 1 to 4."),
                        ({**state, "bits": 10 ** 1000}, "bits must be one of 8, 16, 32, 64."),
                        ({**state, "delta": 10 ** 1000}, "delta must be between -1 and 1, including when inactive.")):
        assert derive_iv50(raw) == dict(status="unavailable", code="INVALID_INPUT", reason=reason)
    record = derive_iv50(state)
    assert derive_iv50(dict(reversed(list(state.items())))) == record
    assert record["outputs"]["payloadBytes"] == 64 and record["outputs"]["nextPayloadBytes"] == 96
    record["tensors"][0]["values"].clear()
    record["texts"]["parameterNames"].clear()
    record["steps"][0]["inputs"].clear()
    fresh = derive_iv50(state)
    assert fresh["tensors"][0]["values"] and fresh["texts"]["parameterNames"] and fresh["steps"][0]["inputs"]
    assert state == dict(DEFAULT_IV50)


if __name__ == "__main__":
    run()
