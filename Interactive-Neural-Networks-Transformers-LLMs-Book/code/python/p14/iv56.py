"""IV56 complete canonical public record — SOURCE ONLY, ALL CHECKS UNRUN.

Retained independent FIRST arithmetic supplies all values. Public helper/root
projections bind the owner-adopted ordered inventory. Exactly four project files:
transfer_reference.py, iv55.py, lora_reference.py, iv56.py (adjacent/file-relative).
Imports and queries run no checks; --self-check explicitly runs nine terminals.
"""
import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    "_p14_iv56_lora_reference", Path(__file__).resolve().with_name("lora_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent lora_reference.py")
_reference = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_reference)
_legacy = _reference._iv55

DEFAULT_IV56 = _reference.DEFAULT_IV56
NumericalFault = _reference.NumericalFault
lora_state = _reference.lora_state
evaluate_lora_mechanics = _reference.evaluate_lora_mechanics
lora_sgd_mechanics = _reference.lora_sgd_mechanics
mechanics_experiment = _reference.mechanics_experiment
strict_json = _legacy.strict_json


def _same_words(actual, expected):
    assert len(actual) == len(expected)
    for left, right in zip(actual, expected):
        assert type(left) is float and type(right) is float
        assert _reference._transfer._word(left) == _reference._transfer._word(right)


def _expect_fault(code, reason, operation, *args):
    try:
        operation(*args)
    except NumericalFault as fault:
        assert fault.code == code and str(fault) == reason
    else:
        raise AssertionError(f"Expected {code}: {reason}")


def check_raw_guards():
    default = dict(DEFAULT_IV56)
    assert tuple(lora_state(default)) == ("rank", "alpha", "initialization", "updates", "eta")
    for value in (None, [], (), {**default, "extra": 0}, {k: v for k, v in default.items() if k != "eta"}):
        code = "state must be a plain object." if type(value) is not dict else "state must have exactly rank, alpha, initialization, updates, eta as own fields."
        _expect_fault("INVALID_INPUT", code, lora_state, value)
    class DictSubclass(dict):
        pass
    _expect_fault("INVALID_INPUT", "state must be a plain object.", lora_state, DictSubclass(default))
    for key in default:
        for bad in (True, False, None, "0", float("nan"), float("inf"), -float("inf")):
            _expect_fault("NONFINITE", f"{key} must be an actual finite number.", lora_state, {**default, key: bad})
    for key in ("rank", "alpha"):
        for bad in (0, 3, 1.5, 10 ** 400):
            _expect_fault("INVALID_INPUT", f"{key} must be an integer 1 or 2.", lora_state, {**default, key: bad})
    for bad in (-1, 2, 0.5, 10 ** 400):
        _expect_fault("INVALID_INPUT", "initialization must be numeric 0 or 1.", lora_state, {**default, "initialization": bad})
    for bad in (-1, 4, 1.5, 10 ** 400):
        _expect_fault("INVALID_INPUT", "updates must be an integer from 0 to 3.", lora_state, {**default, "updates": bad})
    for bad in (-0.5, 2.5, 10 ** 400):
        _expect_fault("INVALID_INPUT", "eta must be between 0 and 2.", lora_state, {**default, "eta": bad})
    _expect_fault("NONFINITE", "eta must be an actual finite number.", lora_state,
                  {**default, "rank": 10 ** 400, "updates": 0, "initialization": 1, "eta": float("nan")})
    _same_words([lora_state({**default, "eta": -0.0})["eta"]], [-0.0])
    assert all(type(lora_state(default)[key]) is int for key in ("rank", "alpha", "initialization", "updates"))


def check_hand_anchors():
    """Paper-derived expectations only: none of these numbers initialize PRE."""
    result = mechanics_experiment(dict(DEFAULT_IV56))
    assert len(result["pre"]["stages"]) == 3 and len(result["pre"]["transitions"]) == 2
    for stage, diagonal in zip(result["pre"]["stages"], (0.0, 5.0 / 32.0, 295.0 / 1024.0)):
        _same_words(stage["weights"], [diagonal, 0.0, 0.0, diagonal])
    initial, final = result["adapter"]["stages"]
    _same_words(initial["readout"]["mathematicalGradient"],
                [-3645.0 / 16384.0, -5.0 / 32.0, 5.0 / 32.0, -3645.0 / 16384.0])
    _same_words(initial["gradientA"], [0.0, 0.0])
    _same_words(initial["gradientB"], [-3645.0 / 16384.0, 5.0 / 32.0])
    _same_words(final["A"], [1.0, 0.0])
    _same_words(final["B"], [3645.0 / 32768.0, -5.0 / 64.0])
    _same_words(final["weights"], [13085.0 / 32768.0, 0.0, -5.0 / 64.0, 295.0 / 1024.0])
    initial_loss = 3967925.0 / 16777216.0
    assert initial["readout"]["trainHalfMSE"] == initial_loss
    assert final["readout"]["trainHalfMSE"] == initial_loss * (1753.0 / 2048.0)
    full = mechanics_experiment({**dict(DEFAULT_IV56), "rank": 2, "alpha": 2})
    full_final = full["adapter"]["stages"][-1]
    _same_words(full_final["weights"],
                [13085.0 / 32768.0, 5.0 / 64.0, -5.0 / 64.0, 13085.0 / 32768.0])
    assert full_final["readout"]["trainHalfMSE"] == initial_loss * (729.0 / 1024.0)
    scaled = mechanics_experiment({**dict(DEFAULT_IV56), "rank": 2, "alpha": 1})["adapter"]["stages"][-1]
    _same_words(scaled["weights"],
                [41405.0 / 131072.0, 5.0 / 256.0, -5.0 / 256.0, 41405.0 / 131072.0])
    assert scaled["readout"]["trainHalfMSE"] == initial_loss * (15129.0 / 16384.0)
    # Separate mathematical limit: rounded entries need not retain ideal rank1.
    from fractions import Fraction
    epsilon = 2.0 ** -27
    A, B = [1.0, 1.0 + epsilon], [1.0, 1.0 + epsilon]
    data = result["data"]
    rounded = evaluate_lora_mechanics([0.0] * 4, A, B, data, 1, 1)["product"]
    a, b, c, d = [Fraction.from_float(value) for value in rounded]
    assert a * d - b * c == -Fraction(1, 2 ** 54)
    _same_words([rounded[0] * rounded[3] - rounded[1] * rounded[2]], [0.0])


def check_helper_guards_and_words():
    data = _legacy.fixed_data()["data"]
    base, A, B = [0.0] * 4, [1.0, 0.0], [0.0, 0.0]
    evaluate = evaluate_lora_mechanics
    _expect_fault("NONFINITE", "rank must be an actual finite number.", evaluate, None, None, None, None, True, None)
    _expect_fault("INVALID_INPUT", "rank must be an integer 1 or 2.", evaluate, None, None, None, None, 3, float("nan"))
    _expect_fault("SHAPE_MISMATCH", "B requires exactly 2 entries.", evaluate, [float("nan")] * 4, A, [], data, 1, 3)
    _expect_fault("SHAPE_MISMATCH", "data[7] requires exactly 7 entries.", evaluate, base, A, B, [*data[:7], []], 1, float("nan"))
    _expect_fault("NONFINITE", "base[0] must be an actual finite number.", evaluate, [True, 0.0, 0.0, 0.0], A, B, data, 1, 3)
    _expect_fault("NONFINITE", "alpha must be an actual finite number.", evaluate, base, A, B, data, 1, float("nan"))
    _expect_fault("NONFINITE", "base requires representable finite binary64 values.", evaluate, [10 ** 400] * 4, A, B, data, 1, 3)
    _expect_fault("INVALID_INPUT", "alpha must be an integer 1 or 2.", evaluate, base, A, B, data, 1, 3)
    _expect_fault("NONFINITE", "LoRA product term must be finite.", evaluate, base, [1e308, 0.0], [2.0, 0.0], data, 1, 1)
    sgd = lora_sgd_mechanics
    _expect_fault("SHAPE_MISMATCH", "gradientB requires exactly 2 entries.", sgd, [float("nan"), 0.0], B, B, [], 1, 3.0)
    _expect_fault("NONFINITE", "eta must be an actual finite number.", sgd, A, B, B, B, 1, float("nan"))
    _expect_fault("NONFINITE", "A requires representable finite binary64 values.", sgd, [10 ** 400, 0.0], B, B, B, 1, 3)
    _expect_fault("INVALID_INPUT", "eta must be between 0 and 2.", sgd, A, B, B, B, 1, 3)
    _expect_fault("NONFINITE", "LoRA SGD delta must be finite.", sgd, A, B, [1e308, 0.0], B, 1, 2.0)
    negative = sgd([-0.0, 0.0], B, [0.0, -0.0], B, 1, -0.0)
    _same_words([row["eta"] for row in negative["coordinates"]], [-0.0] * 4)
    _same_words([row["delta"] for row in negative["coordinates"]], [-0.0, 0.0, -0.0, -0.0])
    ambient = evaluate(base, [1.0, 2.0], [3.0, 4.0], data, 1, 1)
    _same_words(ambient["product"], [3.0, 6.0, 4.0, 8.0])
    base[0], A[0], B[0], data[0][1] = 99.0, 99.0, 99.0, 99.0
    assert ambient["base"][0] == 0.0 and ambient["A"][0] == 1.0 and ambient["B"][0] == 3.0
    assert ambient["data"][0][1] == 0.0
    # Unknown semantic failures must propagate through the actual helper call.
    original = _legacy.evaluate_transfer
    sentinel = RuntimeError("readout sentinel")
    try:
        def broken(*_args):
            raise sentinel
        _legacy.evaluate_transfer = broken
        try:
            evaluate([0.0] * 4, [1.0, 0.0], [0.0, 0.0], _legacy.fixed_data()["data"], 1, 1)
        except RuntimeError as fault:
            assert fault is sentinel
        else:
            raise AssertionError("Unknown helper failure was swallowed.")
    finally:
        _legacy.evaluate_transfer = original


def check_same_old_factor_graph():
    """Nonzero factors exercise both contractions, post-contraction c and SGD."""
    data = _legacy.fixed_data()["data"]
    A, B = [1.0, 2.0, -0.5, 0.25], [0.25, -0.5, 0.75, 1.0]
    evaluated = evaluate_lora_mechanics([0.25, 0.0, 0.0, 0.25], A, B, data, 2, 1)
    G = evaluated["readout"]["mathematicalGradient"]
    for name, rows in (("gradientA", evaluated["contractionsA"]), ("gradientB", evaluated["contractionsB"])):
        for coordinate, row in enumerate(rows):
            if name == "gradientA":
                k, feature = coordinate // 2, coordinate % 2
                operands = [(B[2 * o + k], G[2 * o + feature]) for o in range(2)]
            else:
                output, k = coordinate // 2, coordinate % 2
                operands = [(G[2 * output + i], A[2 * k + i]) for i in range(2)]
            total = 0.0
            for saved, (left, right) in zip(row["terms"], operands):
                product = left * right
                _same_words([saved["left"], saved["right"], saved["product"], saved["old"]], [left, right, product, total])
                total = total + product
                _same_words([saved["total"]], [total])
            _same_words([row["gradient"], evaluated[name][coordinate]], [0.5 * total, 0.5 * total])
    transition = lora_sgd_mechanics(A, B, evaluated["gradientA"], evaluated["gradientB"], 2, 0.5)
    for factor, old in enumerate((A, B)):
        gradient = evaluated["gradientA" if factor == 0 else "gradientB"]
        committed = transition["A" if factor == 0 else "B"]
        for coordinate in range(4):
            row = transition["coordinates"][4 * factor + coordinate]
            _same_words([row["old"], row["gradient"], row["delta"], row["proposed"], committed[coordinate]],
                        [old[coordinate], gradient[coordinate], 0.5 * gradient[coordinate],
                         old[coordinate] - 0.5 * gradient[coordinate], old[coordinate] - 0.5 * gradient[coordinate]])
    assert A == [1.0, 2.0, -0.5, 0.25] and B == [0.25, -0.5, 0.75, 1.0]


def check_controls_and_closure():
    """Every raw branch/update bound, frozen base, and exact declaration identities."""
    assert NumericalFault is _legacy.NumericalFault is _reference._transfer.NumericalFault
    assert strict_json is _legacy.strict_json
    assert _legacy.evaluate_transfer is _reference._transfer.evaluate_transfer
    assert _legacy.transfer_sgd is _reference._transfer.transfer_sgd
    assert _legacy.fixed_data is _reference._transfer.fixed_data
    for rank in (1, 2):
        for alpha in (1, 2):
            for initialization in (0, 1):
                for updates in range(4):
                    for eta in (0.0, -0.0, 0.5, 2.0):
                        result = mechanics_experiment(dict(rank=rank, alpha=alpha, initialization=initialization, updates=updates, eta=eta))
                        adapter, base = result["adapter"], result["base"]
                        assert len(adapter["stages"]) == updates + 1 and len(adapter["transitions"]) == updates
                        assert len(result["construction"]) == 8
                        _same_words(base, [295.0 / 1024.0, 0.0, 0.0, 295.0 / 1024.0])
                        for stage, evaluated in enumerate(adapter["stages"]):
                            _same_words(evaluated["base"], base)
                            assert evaluated["diagnosticOnly"] == int(stage == updates)
                            assert len(evaluated["materialization"]) == 4
                            assert len(evaluated["gradientA"]) == len(evaluated["gradientB"]) == 2 * rank
                            assert all(len(row["terms"]) == rank for row in evaluated["materialization"])
                            assert len(evaluated["readout"]["forwards"]) == 8
                            if initialization == 1:
                                _same_words(evaluated["gradientA"], [0.0] * (2 * rank))
                                _same_words(evaluated["gradientB"], [0.0] * (2 * rank))
                                _same_words(evaluated["weights"], base)
                                assert any(g != 0.0 for g in evaluated["readout"]["mathematicalGradient"])
                            if stage < updates:
                                transition = adapter["transitions"][stage]
                                assert len(transition["coordinates"]) == 4 * rank
                                _same_words(transition["A"], adapter["stages"][stage + 1]["A"])
                                _same_words(transition["B"], adapter["stages"][stage + 1]["B"])
                                _same_words([row["eta"] for row in transition["coordinates"]], [eta] * (4 * rank))
                        # Nested history, frozen copies and factors are detached.
                        adapter["stages"][0]["base"][0] = 99.0
                        assert result["base"][0] == 295.0 / 1024.0
                        assert result["preparedCopy"]["weights"][0] == 295.0 / 1024.0
                        adapter["initialA"][0] = 99.0
                        assert adapter["stages"][0]["A"][0] != 99.0


def run_query_cli(query, args=None, stdin=None):
    """Strict CLI boundary shared by run() and explicit boundary checks."""
    import json
    import sys
    args = sys.argv[1:] if args is None else args
    stdin = sys.stdin if stdin is None else stdin
    if args == ["--self-check"]:
        source_self_check()  # Explicit checks outside ALL parsing/query catches.
        print("IV56 canonical source self-checks completed (9 terminal checks).")
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv56.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    if not args:
        value = dict(DEFAULT_IV56)
    else:
        source = stdin.read() if args[0] == "-" else args[0]
        try:
            value = strict_json(source)
        except ValueError as fault:
            print(json.dumps(dict(status="unavailable", code="INVALID_INPUT", reason=str(fault)), allow_nan=False))
            return 0
    # Deliberately no ValueError catch around semantic evaluation or serialization.
    try:
        record = query(value)
    except NumericalFault as fault:
        record = dict(status="unavailable", code=fault.code, reason=str(fault))
    print(json.dumps(record, allow_nan=False))
    return 0


def check_cli_and_query_isolation():
    """Boundary callbacks isolate parser failures; actual public queries are also checked."""
    import contextlib
    import io
    import json
    observed = []
    def query(value):
        observed.append(value)
        return {"received": lora_state(value)}
    def invoke(callback, args, source=""):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = run_query_cli(callback, args, io.StringIO(source))
        return code, out.getvalue(), err.getvalue()
    for args, source in (([], ""), (["-"], '{"rank":1,"alpha":1,"initialization":0,"updates":0,"eta":-0}')):
        code, output, error = invoke(query, args, source)
        assert code == 0 and not error
        if args:
            _same_words([json.loads(output)["received"]["eta"]], [-0.0])
    for source in ("{", "{} {}", '{"eta":0,"eta":1}', "NaN", "Infinity", "-Infinity", "null", "{}"):
        code, output, error = invoke(query, [source])
        assert code == 0 and not error
        assert tuple(json.loads(output)) == ("status", "code", "reason")
    for args in (["{}", "{}"], ["--unknown"]):
        code, output, error = invoke(query, args)
        assert code == 2 and not output and "Usage:" in error
    for sentinel in (ValueError("semantic sentinel"), json.JSONDecodeError("semantic parser class", "", 0), MemoryError("resource sentinel")):
        def broken(_value):
            raise sentinel
        try:
            invoke(broken, ["{}"])
        except type(sentinel) as fault:
            assert fault is sentinel
        else:
            raise AssertionError("Unknown semantic failure was swallowed.")
    original_parser = globals()["strict_json"]
    try:
        for sentinel in (RecursionError("parser sentinel"), OverflowError("parser sentinel")):
            def broken_parser(_source):
                raise sentinel
            globals()["strict_json"] = broken_parser
            try:
                invoke(query, ["{}"])
            except type(sentinel) as fault:
                assert fault is sentinel
            else:
                raise AssertionError("Unknown parser/resource failure was swallowed.")
    finally:
        globals()["strict_json"] = original_parser
    # Patch an explicit list, not reflection/discovery. Same real IV55 identities.
    targets = [(globals(), "source_self_check")]
    targets.extend((globals(), name) for name in FIRST_CHECK_DECLARATIONS)
    targets.extend((_legacy.__dict__, name) for name in ("source_self_check", "check_raw_guards", "check_hand_anchors",
                   "check_helper_guards_and_words", "check_memorizer", "check_controls_and_structure",
                   "check_public_record", "check_query_check_isolation", "check_cli_boundary"))
    saved = [(namespace, name, namespace[name]) for namespace, name in targets]
    try:
        def forbidden():
            raise AssertionError("Implicit check called by a query.")
        for namespace, name, _old in saved:
            namespace[name] = forbidden
        mechanics_experiment(dict(DEFAULT_IV56))
        assert derive_iv56(dict(DEFAULT_IV56))["status"] == "defined"
        assert derive_iv56(None)["status"] == "unavailable"
        invoke(derive_iv56, [])
        invoke(derive_iv56, ["{}"])
        invoke(query, [])
    finally:
        for namespace, name, old in saved:
            namespace[name] = old
    original_check = globals()["source_self_check"]
    calls = []
    try:
        def explicit():
            calls.append("explicit")
        globals()["source_self_check"] = explicit
        code, output, error = invoke(query, ["--self-check"])
        assert code == 0 and not error and calls == ["explicit"]
        assert "9 terminal checks" in output
        sentinel = AssertionError("explicit check sentinel")
        def failed():
            raise sentinel
        globals()["source_self_check"] = failed
        try:
            invoke(query, ["--self-check"])
        except AssertionError as fault:
            assert fault is sentinel
        else:
            raise AssertionError("Explicit check failure was swallowed.")
    finally:
        globals()["source_self_check"] = original_check


# Names are an inventory for review, never used to discover/invoke checks.
FIRST_CHECK_DECLARATIONS = (
    "check_raw_guards", "check_hand_anchors", "check_helper_guards_and_words",
    "check_same_old_factor_graph", "check_controls_and_closure", "check_cli_and_query_isolation",
    "check_public_helpers", "check_public_record", "check_public_cli",
)


def source_self_check():
    """Nine explicit terminal checks; only a deliberate caller may invoke this."""
    if not __debug__:
        raise RuntimeError("Explicit source checks require assertions enabled.")
    check_raw_guards()
    check_hand_anchors()
    check_helper_guards_and_words()
    check_same_old_factor_graph()
    check_controls_and_closure()
    check_cli_and_query_isolation()
    check_public_helpers()
    check_public_record()
    check_public_cli()


# Literal adopted metadata; the independent FIRST arithmetic remains upstream.
_STEP_PROSE = {
    "setup": (
        "Freeze an actual prepared readout and learn additive factors",
        "W_eff=W0+(alpha/r)*BA; A:[r,2]; B:[2,r]; trainable=4r; full=4; PRE updates=2 at eta0.5",
        "First really prepare W0 from zero. Then optimize only the factors of an additive update. Editing any raw field restarts this complete declared experiment. The structural bound describes the exact-real factorization, while the saved effective matrix follows explicit binary64 operations."),
    "pre_initial": (
        "Start actual PRE at positive-zero weights",
        "weights=[+0,+0,+0,+0]",
        "These authored zeros start the feature-copy target task. The next three evaluations and two full-coordinate transitions actually construct the frozen base; no prepared fraction is inserted."),
    "pre_stats": (
        "Save the actual PRE state and its diagnostic status",
        "diagnosticOnly=(stage==2); hasNextUpdate=(stage<2); losses belong to this evaluated W",
        "Stage zero precedes updates. Stages one and two follow complete simultaneous full-coordinate updates. Retain the final PRE gradient without a third step; its evaluated weights become the frozen adapter base."),
    "adapt_initial": (
        "Copy the actual PRE2 base and initialize both factors",
        "base=copy(final evaluated PRE weights); A=initialization0?first r identity rows:positive zeros; B=positive zeros",
        "The four base entries are copied exactly and stay frozen for every adapter stage. Initialization chooses actual factor words and shapes. Identity-row A permits B to learn immediately; both-zero factors stall through the real bilinear chain rule."),
    "adapt_stats": (
        "Save one complete adapter state and whether another step follows",
        "diagnosticOnly=(stage==requestedUpdates); hasNextUpdate=(stage<requestedUpdates); losses and both gradients belong to the saved factor pair",
        "Only actual evaluated states enter the trajectory. Stage zero already has a materialized matrix, eight forwards, two losses and both factor gradients. Final-stage gradients are diagnostic only. Even a stalled or zero-rate run retains all requested arithmetic and states."),
    "finish": (
        "Report the actual final adapter losses and honest parameter counts",
        "report saved final losses; factor trainables=4r versus full4; frozen base4 remains stored; structural exact-real rank bound=r",
        "Compare actual evaluated losses, not fitted curves. Rank one saves no trainable coordinates in this toy and rank two uses more; the frozen base remains stored. Structural rank concerns the real factorization and does not certify rounded-matrix rank. Counts describe source work, not measured time, memory or LLM performance."),
}


def _texts(raw):
    return {
        "trainingScope": "A fixed two-feature neural regression readout predicts two numbers. First train all four readout coordinates on PRE, then freeze that actual prepared base and train only two adapter factors on ADAPT. There is no bias, token probability, Transformer or historical pretrained checkpoint.",
        "shapePolicy": "For one sample phi=[max(0,x),max(0,-x)]^T:[2,1]. W0:[2,2], A:[r,2], B:[2,r], BA:[2,2], scale=alpha/r and W_eff=W0+scale*BA:[2,2]. Prediction=W_eff phi:[2,1]. Batch feature rows F:[4,2] require F W_eff^T:[4,2]. AB has shape[r,r] and is a different multiplication.",
        "dataPolicy": "Prepare the accepted IV55 data once: training inputs [-1,-0.5,0.5,1] and held-out inputs [-0.75,-0.25,0.25,0.75]. PRE copies the two ReLU features; ADAPT targets T phi with T=[[1,0.5],[-0.5,1]]. All eight features and both target pairs are saved; validation never supplies a gradient.",
        "preparationPolicy": "Start PRE at four floating positive-zero weights, evaluate stages0,1,2, and actually perform two full-coordinate simultaneous updates at eta=0.5 using the unchanged IV55 helpers. Copy its final evaluated weights into W0. No discarded full IV55 experiment, fresh adaptation cohort or lookup is computed here.",
        "initializationPolicy": "Initialization zero copies the first r identity rows into A and positive zeros into B. Initial BA is zero and G_A is zero, but the actual identity-row A lets B receive nonzero gradients. This deterministic direction choice is not a random initialization." if raw["initialization"] == 0 else "Initialization one copies positive zeros into BOTH A and B. The actual chain rule then gives both factor gradients zero despite a nonzero readout gradient. Every requested operation is still performed: this is a real stalled branch, not a fabricated curve.",
        "materializationPolicy": "For each effective coordinate in row-major order, multiply B[o,k]*A[k,i] separately and add in increasing k from floating positive zero. Scale the completed sum, then add the frozen base entry. Only then call the actual ADAPT readout helper. W0 phi+scale*B(A phi) is not substituted because its rounding order differs.",
        "objectivePolicy": "Each sample saves two predictions, errors=prediction-target, separate error squares, each square divided by two, and the sum of those two half-losses. Each dataset adds its four saved sample losses in order from positive zero and divides by four. The denominator counts samples, not eight scalar outputs; both dataset means are computed independently.",
        "gradientPolicy": "The accepted readout helper computes every G_W[o,i] by four ordered training error*feature products, a reduction from positive zero, and division by four. G_A=scale*(B^T G_W) and G_B=scale*(G_W A^T) each use two separate products, an ordered reduction from positive zero, and scaling AFTER the contraction. All use the SAME OLD A, B, materialized W_eff and saved errors. They are derivatives of the underlying real expression at stored words, not derivatives of the rounding map.",
        "updatePolicy": "For every A coordinate then every B coordinate, compute delta=eta*gradient and proposed=old-delta using one coherent old evaluation. Publish the two complete proposals simultaneously. W0 is never proposed. Stages0..updates are all evaluated; final gradients are diagnostic only. Eta positive or negative zero still performs all multiplications, subtractions, commits and evaluations.",
        "rankPolicy": "structuralRankBound=r bounds the exact-real factorized expression scale*BA at the stored factor values. Separately rounded materialized entries can have a different exact algebraic rank. No numerical rank, SVD, tolerance or floating determinant certificate is reported.",
        "rankCounterexample": "Separate arithmetic limit, not a trajectory point: epsilon=2^-27, A=[1,1+epsilon], B=A^T and scale1 have exact-real rank1. Rounded BA stores bottom-right 1+2epsilon after losing epsilon squared. The exact determinant of those stored entries is -2^-54, while a naive rounded two-product determinant is positive zero. Neither a factor count nor that floating zero certifies rounded-matrix rank.",
        "parameterPolicy": "Full fine-tuning trains four readout coordinates. The adapter trains 4r: rank1 has four, EQUAL to full fine-tuning; rank2 has eight, MORE. Four frozen base coordinates remain stored, giving 4+4r base-and-factor coordinates before materialized matrices, gradients, optimizer records and trace storage. This toy demonstrates no trainable-count saving.",
        "analyticalCounts": "Separate analytical example only: a 4096 by 4096 readout has 16777216 full trainables; rank8 factors have 65536, a ratio of256. The frozen base still exists. These scalar counts are not measured bytes, memory, elapsed time, speed, quality or hardware evidence.",
        "scalePolicy": "Changing rank with alpha fixed changes scale=alpha/r as well as available directions. With identity-row A and zero B, the first effective step contains scale squared. Rank2/alpha2 has scale1 and matches the first full IV55 adaptation step; rank2/alpha1 has scale0.5 and one quarter of that effective step. Rank1 initially changes only its selected feature column. These finite-step outcomes are not a universal rank-quality ordering.",
        "evaluationPolicy": "Held-out inputs change magnitude on the same two feature rays. In exact real arithmetic their feature Gram matrix is half the training one, so held-out loss is half training loss for any fixed readout and these targets. Both means are still evaluated independently in binary64. This grid does not test new directions, nonlinear rules or population generalization.",
        "numericPolicy": "Every numeric primitive is a separate finite binary64 operation with round-to-nearest ties-to-even; no fused multiply-add or reordered contraction. Constants, accumulator zeros, data, factor and base copies, products, sums, scales and proposals preserve floating words including negative zero. Display precision never feeds computation.",
        "diagnosticPolicy": "A prior zero centered-difference budget is scoped ONLY to initial adapter stage0, initialization0, eta=positive0.5, h=2^-12, rank1/alpha1 or rank2/alpha1 or2, after whole central and complete endpoint binding. Every A and B coordinate participates. Initial A endpoint factor words differ while losses coincide because B stays zero; B endpoint losses differ. Rank1/alpha2, both-zero, other eta and later stages receive no exact finite-difference verdict here.",
        "computePolicy": "Work fields count this source algorithm: once-only data preparation, actual readout evaluations and ordered losses, readout and factor-gradient contractions, materialization and simultaneous coordinate proposals. Final diagnostics add arithmetic but no optimizer steps. scaleDivisions includes the wrapper coefficient and one coefficient per adapter evaluation. These counts do not measure runtime or storage bytes.",
        "provenance": "Self-authored fixed inputs and target rules; actual two-step PRE from positive zeros using readonly IV55 mechanisms; exact final-PRE base copies; deterministic identity-row or both-zero factors; all ADAPT points result from actual saved proposals and complete evaluations. No hand-derived expected fraction is an implementation input.",
        "rawFields": ["rank", "alpha", "initialization", "updates", "eta"],
        "parameterKeys": ["W00", "W01", "W10", "W11"],
        "cohortKeys": ["pre", "adapt"],
        "cohortLabels": ["Actual pretraining from zero", "Adapter on the actual frozen PRE2 base"],
        "taskKeys": ["PRE", "ADAPT"],
        "factorKeys": ["A", "B"],
        "initializationLabels": ["Identity rows in A; positive-zero B", "Both factors positive zero: stalled"],
        "dataFields": ["x", "phiPlus", "phiMinus", "preTarget0", "preTarget1", "adaptTarget0", "adaptTarget1"],
        "sampleKeys": ["train0", "train1", "train2", "train3", "validation0", "validation1", "validation2", "validation3"],
        "forwardFields": ["product00", "product01", "product10", "product11", "prediction0", "prediction1"],
        "lossFields": ["target0", "target1", "error0", "error1", "square0", "square1", "half0", "half1", "sampleLoss"],
        "datasetKeys": ["training", "validation"],
        "reductionFields": ["loss", "oldSum", "sum"],
        "gradientRowFields": ["error", "feature", "contribution", "oldSum", "sum"],
        "preUpdateFields": ["old", "mathematical", "effective", "enabled", "delta", "proposed", "committed"],
        "contractionFields": ["product", "oldSum", "sum"],
        "factorUpdateFields": ["old", "gradient", "delta", "proposed", "committed"],
        "stageFields": ["trainHalfMSE", "validationHalfMSE", "diagnosticOnly", "hasNextUpdate"],
        "integerValuePolicy": "All masks are int32 with precision0. Mixed float tables use integer VALUE roles only for pre Update.enabled and every Stats.diagnosticOnly/hasNextUpdate. Rank, alpha, initialization, requested-update counts, indices, dimensions and work counts are VALUE roles; eta, scale, losses, data, arithmetic constants and all copied factor/base words are WORD roles. Pure floating tables retain every zero sign.",
    }


def _step(trace, identifier, family, inputs, outputs):
    trace.add(identifier, *_STEP_PROSE[family], inputs, outputs)


def derive_iv56(value):
    """Bind the actual independent FIRST history to the full adopted public root."""
    try:
        evidence = mechanics_experiment(value)
        raw, data, pre, adapter = (evidence[key] for key in ("state", "data", "pre", "adapter"))
        rank, alpha, initialization, updates, eta = (raw[key] for key in ("rank", "alpha", "initialization", "updates", "eta"))
        scale = _reference._transfer._finite(float(alpha) / float(rank), "LoRA scale")
        trainable = 4 * rank
        trace, tensors = _reference.transfer_trace(), []
        tensor = _reference._tensor
        _step(trace, "setup", "setup", raw.copy(),
              dict(adapterTrainableParameters=trainable, fullFineTuneParameters=4, frozenBaseParameters=4,
                   storedBaseAndFactors=4 + trainable, structuralRankBound=rank, scale=scale,
                   fixedFeatures=2, outputsPerSample=2, trainSamples=4, validationSamples=4, preUpdates=2, preEta=0.5))
        for sample, row in enumerate(evidence["construction"]):
            inputs = dict(sample=sample, training=int(sample < 4), x=row["x"], positiveZero=row["zero"],
                          positiveHalf=row["positiveScale"], negativeHalf=row["negativeScale"])
            outputs = dict(negatedX=row["negativeX"])
            outputs.update({key: row[key] for key in ("phiPlus", "phiMinus", "preTarget0", "preTarget1", "scaledMinus", "adaptTarget0", "scaledPlus", "adaptTarget1")})
            trace.add(f"data_{sample}", *_legacy._STEP_PROSE["data"], inputs, outputs)
        tensors.append(tensor("Data", [8, 7], ["Sample", "DataField"], [entry for row in data for entry in row], "Actual once-prepared readonly55 data in texts.dataFields order; training rows0..3, held-out rows4..7."))
        initial = pre["initialWeights"]
        _step(trace, "pre_initial", "pre_initial", {f"source{i}": value for i, value in enumerate(initial)},
              {f"weight{i}": value for i, value in enumerate(initial)})
        tensors.append(tensor("pre_InitialWeights", [2, 2], ["Output", "Feature"], initial, "Actual PRE initialization: four authored floating positive zeros."))
        pre_metrics, pre_weights = [], []
        for stage, evaluated in enumerate(pre["stages"]):
            prefix = f"pre_stage_{stage}"
            readout = _reference._readout_records(evaluated, data, prefix, trace)
            stats = [readout["trainHalfMSE"], readout["validationHalfMSE"], int(stage == 2), int(stage < 2)]
            tensors.extend(readout["tensors"])
            tensors.append(tensor(f"{prefix}_Stats", [4], ["StageField"], stats, "Actual PRE losses,diagnosticOnly,hasNextUpdate in texts.stageFields order; final two entries are integer VALUE selectors."))
            inputs = dict(task=0, stage=stage, requestedUpdates=2)
            inputs.update({f"weight{i}": value for i, value in enumerate(evaluated["weights"])})
            inputs.update(trainHalfMSE=stats[0], validationHalfMSE=stats[1])
            _step(trace, f"{prefix}_stats", "pre_stats", inputs,
                  dict(zip(("trainHalfMSE", "validationHalfMSE", "diagnosticOnly", "hasNextUpdate"), stats)))
            pre_metrics.extend(stats[:2])
            pre_weights.extend(evaluated["weights"])
            if stage < 2:
                steps = []
                tensors.append(_legacy._update_records(pre["transitions"][stage], f"pre_update_{stage + 1}", steps))
                for step in steps:
                    trace.add(step["id"], step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])
        prepared = pre["stages"][-1]
        tensors.extend([
            tensor("pre_StageMetrics", [3, 2], ["Stage", "Dataset"], pre_metrics, "Actual PRE stages0,1,2; training then independently evaluated held-out loss."),
            tensor("pre_StageWeights", [3, 4], ["Stage", "Coordinate"], pre_weights, "Actual PRE evaluated weights in row-major 00,01,10,11 order; two real updates separate the three states."),
        ])
        base, A, B = evidence["base"], adapter["initialA"], adapter["initialB"]
        inputs = dict(rank=rank, alpha=alpha, initialization=initialization, scale=scale)
        inputs.update({f"base{i}": value for i, value in enumerate(base)})
        outputs = {f"base{i}": value for i, value in enumerate(base)}
        outputs.update({f"A{i}": value for i, value in enumerate(A)})
        outputs.update({f"B{i}": value for i, value in enumerate(B)})
        _step(trace, "adapt_initial", "adapt_initial", inputs, outputs)
        tensors.extend([
            tensor("FrozenBase", [2, 2], ["Output", "Feature"], base, "Exact floating-word copy of final evaluated pre_stage_2_Weights; retained and never proposed during adapter SGD."),
            tensor("adapt_InitialA", [rank, 2], ["Rank", "Feature"], A, "Actual first r identity rows for initialization0, or floating positive zeros for initialization1."),
            tensor("adapt_InitialB", [2, rank], ["Output", "Rank"], B, "Actual floating positive-zero B for either initialization; no randomness."),
        ])
        metrics, As, Bs, weights = [], [], [], []
        for stage, evaluated in enumerate(adapter["stages"]):
            prefix = f"adapt_stage_{stage}"
            public = _reference._evaluation_records(evaluated, data, prefix, trace)
            stats = [public["readout"]["trainHalfMSE"], public["readout"]["validationHalfMSE"], int(stage == updates), int(stage < updates)]
            tensors.extend(public["tensors"])
            tensors.append(tensor(f"{prefix}_Stats", [4], ["StageField"], stats, "Actual adapter losses,diagnosticOnly,hasNextUpdate in texts.stageFields order; final two entries are integer VALUE selectors."))
            _step(trace, f"{prefix}_stats", "adapt_stats",
                  dict(stage=stage, requestedUpdates=updates, rank=rank, alpha=alpha, initialization=initialization,
                       eta=eta, scale=public["scale"], trainHalfMSE=stats[0], validationHalfMSE=stats[1]),
                  dict(zip(("trainHalfMSE", "validationHalfMSE", "diagnosticOnly", "hasNextUpdate"), stats)))
            metrics.extend(stats[:2])
            As.extend(public["A"])
            Bs.extend(public["B"])
            weights.extend(public["weights"])
            if stage < updates:
                tensors.extend(_reference._update_records(adapter["transitions"][stage], rank, f"adapt_update_{stage + 1}", trace)["tensors"])
        adapter_stages, stage_count = updates + 1, updates + 4
        tensors.extend([
            tensor("adapt_StageMetrics", [adapter_stages, 2], ["Stage", "Dataset"], metrics, "Only actual adapter stages0..updates; independent training and held-out losses."),
            tensor("adapt_StageA", [adapter_stages, rank, 2], ["Stage", "Rank", "Feature"], As, "Exact copies of evaluated A at each actual adapter stage, including final diagnostic state."),
            tensor("adapt_StageB", [adapter_stages, 2, rank], ["Stage", "Output", "Rank"], Bs, "Exact copies of evaluated B at each actual adapter stage; both factor histories reflect simultaneous commits."),
            tensor("adapt_StageWeights", [adapter_stages, 4], ["Stage", "Coordinate"], weights, "Actual rematerialized effective readout at each stage in row-major 00,01,10,11 order."),
        ])
        samples, contractions = 8 * stage_count, 4 * rank * adapter_stages
        work = dict(
            featureMaps=len(data), featureNegations=len(data), featureMaxSelections=2 * len(data),
            preTargetCopies=2 * len(data), adaptTargetScalings=2 * len(data), adaptTargetAdditions=2 * len(data),
            preparedWeightCopies=len(base), pretrainingStages=3, adapterStages=adapter_stages, stageCount=stage_count,
            forwardSampleEvaluations=samples, forwardProducts=4 * samples, forwardSums=2 * samples,
            readoutGradientBatches=stage_count, readoutGradientContractions=4 * stage_count, gradientRowContributions=4 * stage_count,
            readoutGradientProducts=16 * stage_count, readoutGradientAdditions=16 * stage_count, readoutGradientDivisions=4 * stage_count,
            preOptimizerBatches=2, preCoordinateUpdates=8,
            adapterEvaluations=adapter_stages, scaleDivisions=1 + adapter_stages, materializationProducts=4 * rank * adapter_stages,
            materializationAdditions=4 * rank * adapter_stages, materializationScalings=4 * adapter_stages, baseAdditions=4 * adapter_stages,
            factorGradientContractions=contractions, factorGradientProducts=2 * contractions,
            factorGradientAdditions=2 * contractions, factorGradientScalings=contractions,
            adapterOptimizerBatches=updates, factorCoordinateUpdates=4 * rank * updates,
            factorUpdateProducts=4 * rank * updates, factorUpdateSubtractions=4 * rank * updates, finalDiagnosticBatches=2,
            lossSampleEvaluations=samples, lossComponentErrors=2 * samples, lossSquares=2 * samples, lossHalfDivisions=2 * samples,
            lossOutputSums=samples, orderedLossAdditions=samples, datasetMeanDivisions=2 * stage_count)
        first, final = adapter["stages"][0], adapter["stages"][-1]
        summaries = dict(adaptValidationLoss=final["readout"]["validationHalfMSE"], adaptTrainLoss=final["readout"]["trainHalfMSE"],
                         adapterTrainableParameters=trainable, structuralRankBound=rank)
        inputs = dict(raw, scale=scale, **summaries, **work)
        _step(trace, "finish", "finish", inputs, dict(summaries, **work))
        outputs = dict(summaries, **raw, scale=scale, fullFineTuneParameters=4, frozenBaseParameters=4,
                       storedBaseAndFactors=4 + trainable, fixedFeatures=2, outputsPerSample=2,
                       trainSamples=4, validationSamples=4, preUpdates=2, preEta=0.5,
                       pretrainingTrainLoss=prepared["trainHalfMSE"], pretrainingValidationLoss=prepared["validationHalfMSE"],
                       adaptInitialTrainLoss=first["readout"]["trainHalfMSE"], adaptInitialValidationLoss=first["readout"]["validationHalfMSE"])
        outputs.update({f"baseWeight{i}": value for i, value in enumerate(base)})
        outputs.update({f"adaptWeight{i}": value for i, value in enumerate(final["weights"])})
        outputs.update(work)
        outputs.update(frames=len(trace.steps), tensorCount=len(tensors))
        for step in trace.steps:
            for key, entry in step["outputs"].items():
                alias = f"{step['id']}_{key}"
                if alias in outputs:
                    raise RuntimeError("IV56 output aliases must be unique.")
                outputs[alias] = entry
        return _reference.deepcopy(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=_texts(raw)))
    except NumericalFault as fault:
        return dict(status="unavailable", code=fault.code, reason=str(fault))


# Public names share the exact four-file loader identities above.
evaluate_lora = _reference.evaluate_lora
lora_sgd = _reference.lora_sgd
transfer_trace = _reference.transfer_trace


def run():
    """Stable zero-argument CLI; complete default, JSON replacement or stdin."""
    return run_query_cli(derive_iv56)



def check_public_helpers():
    """Full helper schema, nested copies, all tensor metadata and zero words."""
    data = _legacy.fixed_data()["data"]
    evaluation_keys = ("base", "A", "B", "rank", "alpha", "scale", "product", "delta", "weights", "readout", "gradientA", "gradientB", "tensors")
    readout_keys = ("weights", "predictions", "trainHalfMSE", "validationHalfMSE", "mathematicalGradient", "effectiveGradient", "mask", "tensors")
    readout_suffixes = ("Weights", "Predictions", "Forward", "Loss", "Reductions", "Means", "GradientRows", "MathematicalGradient", "EffectiveGradient", "Mask")
    for rank in (1, 2):
        A, B = [1.0, -0.0] * rank, [-0.0, 0.25] * rank
        trace = transfer_trace()
        result = evaluate_lora([0.25, -0.0, 0.0, 0.25], A, B, data, rank, 1, trace, "ambient")
        assert tuple(result) == evaluation_keys and tuple(result["readout"]) == readout_keys
        assert len(result["tensors"]) == 21 and len(result["readout"]["tensors"]) == 10
        assert len(trace.steps) == 27 + 4 * rank
        assert sum(len(step["outputs"]) for step in trace.steps) == 167 + 32 * rank
        assert tuple(trace.steps[0]["outputs"])[0] == "scale"
        assert all("scale" not in step["outputs"] for step in trace.steps[1:])
        tensors = result["tensors"]
        expected_ids = [f"ambient_{suffix}" for suffix in ("Base", "A", "B", "ProductRows", "Product", "Delta", "Weights")]
        expected_ids += [f"ambient_readout_{suffix}" for suffix in readout_suffixes]
        expected_ids += [f"ambient_{suffix}" for suffix in ("GradientRowsA", "GradientRowsB", "GradientA", "GradientB")]
        assert [tensor["id"] for tensor in tensors] == expected_ids
        _same_words(result["A"], A)
        _same_words(result["B"], B)
        for key, position in (("base", 0), ("A", 1), ("B", 2), ("product", 4), ("delta", 5), ("weights", 6), ("gradientA", 19), ("gradientB", 20)):
            _same_words(result[key], tensors[position]["values"])
        _same_words(result["weights"], result["readout"]["weights"])
        _same_words(result["weights"], tensors[6]["values"])
        _same_words(result["readout"]["weights"], tensors[7]["values"])
        for combined, nested in zip(tensors[7:17], result["readout"]["tensors"]):
            assert tuple(combined) == ("id", "shape", "axes", "dtype", "values", "provenance", "precision")
            assert combined == nested and combined is not nested and combined["values"] is not nested["values"]
            if combined["dtype"] == "float64":
                _same_words(combined["values"], nested["values"])
        assert tensors[3]["shape"] == [2, 2, rank, 3]
        assert tensors[17]["shape"] == [rank, 2, 2, 3]
        assert tensors[18]["shape"] == [2, rank, 2, 3]
        assert tensors[16]["dtype"] == "int32" and tensors[16]["precision"] == 0
        # Every retained term/old/new partial is present in the actual public table.
        first = trace.steps[0]
        partial = 0.0
        for k in range(rank):
            term = first["outputs"][f"product{k}"]
            _same_words(tensors[3]["values"][3 * k:3 * k + 3], [term, partial, first["outputs"][f"sum{k}"]])
            partial = first["outputs"][f"sum{k}"]
        updated_trace = transfer_trace()
        updated = lora_sgd(A, B, result["gradientA"], result["gradientB"], rank, -0.0, updated_trace, "step")
        assert tuple(updated) == ("A", "B", "tensors")
        assert len(updated_trace.steps) == 4 * rank + 1 and len(updated["tensors"]) == 2
        assert sum(len(step["outputs"]) for step in updated_trace.steps) == 16 * rank
        assert tuple(updated_trace.steps[-1]["inputs"]) == tuple([f"oldA{i}" for i in range(2 * rank)] + [f"oldB{i}" for i in range(2 * rank)])
        assert tuple(updated_trace.steps[-1]["outputs"]) == tuple([f"A{i}" for i in range(2 * rank)] + [f"B{i}" for i in range(2 * rank)])
        for factor, tensor in enumerate(updated["tensors"]):
            assert tensor["shape"] == ([rank, 2, 5] if factor == 0 else [2, rank, 5])
            assert tensor["dtype"] == "float64" and tensor["precision"] == 8
            for coordinate in range(2 * rank):
                step = updated_trace.steps[factor * 2 * rank + coordinate]
                _same_words([step["inputs"]["eta"]], [-0.0])
                _same_words(tensor["values"][coordinate * 5:coordinate * 5 + 5],
                            [step["inputs"]["old"], step["inputs"]["gradient"], *step["outputs"].values()])
        result["readout"]["tensors"][0]["values"][0] = 99.0
        assert tensors[7]["values"][0] != 99.0 and result["weights"][0] != 99.0
        result["A"][0] = 99.0
        assert A[0] == 1.0 and tensors[1]["values"][0] == 1.0
    prefix_reason = "prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores."
    args = ([0.0] * 4, [1.0, 0.0], [0.0, 0.0], data, 1, 1, transfer_trace())
    for prefix in (None, "", "1bad", "bad-prefix", "a\n", "é"):
        _expect_fault("INVALID_INPUT", prefix_reason, evaluate_lora, *args, prefix)
    _expect_fault("INVALID_INPUT", "rank must be an integer 1 or 2.", evaluate_lora, None, None, None, None, 3, 3, None, "bad-prefix")
    _expect_fault("NONFINITE", "alpha must be an actual finite number.", evaluate_lora, *args[:5], float("nan"), None, "bad-prefix")
    _expect_fault("INVALID_INPUT", prefix_reason, lora_sgd, [0.0] * 2, [0.0] * 2, [0.0] * 2, [0.0] * 2, 1, 0.5, None, "bad-prefix")
    sentinel = RuntimeError("observer sentinel")
    class Observer:
        def add(self, *_args):
            raise sentinel
    try:
        evaluate_lora(*args[:6], Observer(), "observer")
    except RuntimeError as fault:
        assert fault is sentinel
    else:
        raise AssertionError("Unknown observer failure was swallowed.")
    for bad in (True, False, None, "0", float("nan"), float("inf"), -float("inf"), 10 ** 400):
        for inputs, outputs in (({"n": bad}, {}), ({}, {"n": bad})):
            rejected_trace = transfer_trace()
            _expect_fault("NONFINITE", "n must be finite.", rejected_trace.add, "bad", "", "", "", inputs, outputs)
            assert rejected_trace.steps == []
    trace = transfer_trace()
    trace.add("same", "label", "equation", "explanation", {}, {})
    _expect_fault("INVALID_INPUT", "Trace IDs must be nonempty and unique.", trace.add, "same", "", "", "", {}, {})
    for index in range(511):
        trace.add(f"s{index}", "", "", "", {}, {})
    _expect_fault("UNSUPPORTED_SIZE", "At most 512 operations are supported.", trace.add, "overflow", "", "", "", {}, {})


def check_public_record():
    """Whole ordered root/steps/tensors/texts, source counts and saved copies."""
    summaries = ("adaptValidationLoss adaptTrainLoss adapterTrainableParameters structuralRankBound "
                 "rank alpha initialization updates eta scale fullFineTuneParameters frozenBaseParameters storedBaseAndFactors "
                 "fixedFeatures outputsPerSample trainSamples validationSamples preUpdates preEta "
                 "pretrainingTrainLoss pretrainingValidationLoss adaptInitialTrainLoss adaptInitialValidationLoss "
                 "baseWeight0 baseWeight1 baseWeight2 baseWeight3 adaptWeight0 adaptWeight1 adaptWeight2 adaptWeight3 "
                 "featureMaps featureNegations featureMaxSelections preTargetCopies adaptTargetScalings adaptTargetAdditions "
                 "preparedWeightCopies pretrainingStages adapterStages stageCount forwardSampleEvaluations forwardProducts forwardSums "
                 "readoutGradientBatches readoutGradientContractions gradientRowContributions readoutGradientProducts readoutGradientAdditions readoutGradientDivisions "
                 "preOptimizerBatches preCoordinateUpdates adapterEvaluations scaleDivisions materializationProducts materializationAdditions materializationScalings baseAdditions "
                 "factorGradientContractions factorGradientProducts factorGradientAdditions factorGradientScalings adapterOptimizerBatches factorCoordinateUpdates "
                 "factorUpdateProducts factorUpdateSubtractions finalDiagnosticBatches lossSampleEvaluations lossComponentErrors lossSquares lossHalfDivisions "
                 "lossOutputSums orderedLossAdditions datasetMeanDivisions frames tensorCount").split()
    text_keys = ("trainingScope shapePolicy dataPolicy preparationPolicy initializationPolicy materializationPolicy objectivePolicy gradientPolicy updatePolicy "
                 "rankPolicy rankCounterexample parameterPolicy analyticalCounts scalePolicy evaluationPolicy numericPolicy diagnosticPolicy computePolicy provenance "
                 "rawFields parameterKeys cohortKeys cohortLabels taskKeys factorKeys initializationLabels dataFields sampleKeys forwardFields lossFields datasetKeys "
                 "reductionFields gradientRowFields preUpdateFields contractionFields factorUpdateFields stageFields integerValuePolicy").split()
    assert len(summaries) == 76 and len(text_keys) == 38
    for rank in (1, 2):
        for alpha in (1, 2):
            for initialization in (0, 1):
                for updates in range(4):
                    for eta in (0.0, -0.0, 0.5, 2.0):
                        raw = dict(rank=rank, alpha=alpha, initialization=initialization, updates=updates, eta=eta)
                        record = derive_iv56(raw)
                        assert tuple(record) == ("status", "outputs", "steps", "tensors", "texts") and record["status"] == "defined"
                        outputs, steps, tensors, texts = (record[key] for key in ("outputs", "steps", "tensors", "texts"))
                        assert list(outputs)[:76] == summaries and list(texts) == text_keys
                        assert sum(type(value) is str for value in texts.values()) == 20
                        assert sum(type(value) is list for value in texts.values()) == 18
                        assert len(steps) == outputs["frames"] == 122 + 4 * rank + updates * (29 + 8 * rank)
                        assert len(tensors) == outputs["tensorCount"] == 68 + 24 * updates
                        assert len(outputs) == 892 + 36 * rank + updates * (171 + 48 * rank)
                        assert outputs["adapterTrainableParameters"] == 4 * rank and outputs["fullFineTuneParameters"] == 4
                        assert outputs["scaleDivisions"] == updates + 2 and outputs["stageCount"] == updates + 4
                        _same_words([outputs["eta"], steps[0]["inputs"]["eta"], steps[-1]["inputs"]["eta"]], [eta] * 3)
                        aliases = []
                        for step in steps:
                            assert tuple(step) == ("id", "label", "equation", "explanation", "inputs", "outputs")
                            assert all(type(step[key]) is str and step[key] for key in ("id", "label", "equation", "explanation"))
                            for key, value in step["outputs"].items():
                                alias = f"{step['id']}_{key}"
                                aliases.append(alias)
                                if type(value) is float:
                                    _same_words([outputs[alias]], [value])
                                else:
                                    assert type(value) is int and type(outputs[alias]) is int and outputs[alias] == value
                        assert list(outputs)[76:] == aliases and len(set(aliases)) == len(aliases)
                        assert len({step["id"] for step in steps}) == len(steps)
                        assert len({tensor["id"] for tensor in tensors}) == len(tensors)
                        by_id = {tensor["id"]: tensor for tensor in tensors}
                        by_step = {step["id"]: step for step in steps}
                        assert tuple(by_step["pre_initial"]["inputs"]) == ("source0", "source1", "source2", "source3")
                        assert by_step["pre_initial"]["equation"] == "weights=[+0,+0,+0,+0]"
                        assert by_id["pre_InitialWeights"]["provenance"] == "Actual PRE initialization: four authored floating positive zeros."
                        expected_steps = ["setup", *[f"data_{i}" for i in range(8)], "pre_initial"]
                        expected_tensors = ["Data", "pre_InitialWeights"]
                        for cohort, requested in (("pre", 2), ("adapt", updates)):
                            if cohort == "adapt":
                                expected_steps.append("adapt_initial")
                                expected_tensors.extend(["FrozenBase", "adapt_InitialA", "adapt_InitialB"])
                            for stage in range(requested + 1):
                                prefix = f"{cohort}_stage_{stage}"
                                readout_prefix = prefix if cohort == "pre" else f"{prefix}_readout"
                                if cohort == "adapt":
                                    expected_steps.extend(f"{prefix}_materialize_{i}" for i in range(4))
                                    expected_tensors.extend(f"{prefix}_{suffix}" for suffix in ("Base", "A", "B", "ProductRows", "Product", "Delta", "Weights"))
                                expected_steps.extend(f"{readout_prefix}_forward_{i}" for i in range(8))
                                expected_steps.extend(f"{readout_prefix}_loss_{i}" for i in range(8))
                                expected_steps.extend(f"{readout_prefix}_mean_{i}" for i in range(2))
                                expected_steps.extend(f"{readout_prefix}_gradient_{i}" for i in range(4))
                                expected_steps.append(f"{readout_prefix}_mask")
                                expected_tensors.extend(f"{readout_prefix}_{suffix}" for suffix in ("Weights", "Predictions", "Forward", "Loss", "Reductions", "Means", "GradientRows", "MathematicalGradient", "EffectiveGradient", "Mask"))
                                if cohort == "adapt":
                                    for factor in ("A", "B"):
                                        expected_steps.extend(f"{prefix}_gradient{factor}_{i}" for i in range(2 * rank))
                                    expected_tensors.extend(f"{prefix}_{suffix}" for suffix in ("GradientRowsA", "GradientRowsB", "GradientA", "GradientB"))
                                    _same_words(by_id[f"{prefix}_Base"]["values"], by_id["FrozenBase"]["values"])
                                expected_steps.append(f"{prefix}_stats")
                                expected_tensors.append(f"{prefix}_Stats")
                                stats = by_id[f"{prefix}_Stats"]["values"]
                                assert stats[2:] == [int(stage == requested), int(stage < requested)]
                                assert all(type(flag) is int for flag in stats[2:])
                                _same_words(stats[:2], by_id[f"{readout_prefix}_Means"]["values"])
                                if stage < requested:
                                    update_prefix = f"{cohort}_update_{stage + 1}"
                                    if cohort == "pre":
                                        expected_steps.extend(f"{update_prefix}_coordinate_{i}" for i in range(4))
                                        expected_tensors.append(f"{update_prefix}_Update")
                                    else:
                                        for factor in ("A", "B"):
                                            expected_steps.extend(f"{update_prefix}_{factor}_{i}" for i in range(2 * rank))
                                        expected_tensors.extend([f"{update_prefix}_UpdateA", f"{update_prefix}_UpdateB"])
                                    expected_steps.append(f"{update_prefix}_commit")
                            expected_tensors.extend([f"{cohort}_StageMetrics"] + (["pre_StageWeights"] if cohort == "pre" else ["adapt_StageA", "adapt_StageB", "adapt_StageWeights"]))
                        expected_steps.append("finish")
                        assert [step["id"] for step in steps] == expected_steps
                        assert [tensor["id"] for tensor in tensors] == expected_tensors
                        for tensor in tensors:
                            assert tuple(tensor) == ("id", "shape", "axes", "dtype", "values", "provenance", "precision")
                            assert len(tensor["shape"]) == len(tensor["axes"])
                            cells = 1
                            for dimension in tensor["shape"]:
                                assert type(dimension) is int and 1 <= dimension <= 64
                                cells *= dimension
                            assert len(tensor["values"]) == cells <= 4096 and tensor["provenance"]
                            integer = tensor["id"].endswith("_Mask")
                            assert tensor["dtype"] == ("int32" if integer else "float64")
                            assert tensor["precision"] == (0 if integer else 8)
                            for index, value in enumerate(tensor["values"]):
                                mixed = (tensor["id"].endswith("_Stats") and index >= 2) or (tensor["id"].startswith("pre_update_") and index % 7 == 3)
                                assert type(value) is (int if integer or mixed else float)
                        _same_words(by_id["FrozenBase"]["values"], by_id["pre_stage_2_Weights"]["values"])
                        _same_words([outputs[f"baseWeight{i}"] for i in range(4)], by_id["FrozenBase"]["values"])
                        _same_words([outputs[f"adaptWeight{i}"] for i in range(4)], by_id[f"adapt_stage_{updates}_Weights"]["values"])
                        for key, value in steps[-1]["outputs"].items():
                            assert steps[-1]["inputs"][key] == outputs[key] == value
                        assert texts["initializationPolicy"].startswith("Initialization zero" if initialization == 0 else "Initialization one")
    for raw, code, reason in (
            (None, "INVALID_INPUT", "state must be a plain object."),
            ({}, "INVALID_INPUT", "state must have exactly rank, alpha, initialization, updates, eta as own fields."),
            ({**dict(DEFAULT_IV56), "rank": 3}, "INVALID_INPUT", "rank must be an integer 1 or 2."),
            ({**dict(DEFAULT_IV56), "alpha": 3}, "INVALID_INPUT", "alpha must be an integer 1 or 2."),
            ({**dict(DEFAULT_IV56), "initialization": 2}, "INVALID_INPUT", "initialization must be numeric 0 or 1."),
            ({**dict(DEFAULT_IV56), "updates": 4}, "INVALID_INPUT", "updates must be an integer from 0 to 3."),
            ({**dict(DEFAULT_IV56), "eta": 3}, "INVALID_INPUT", "eta must be between 0 and 2."),
            ({**dict(DEFAULT_IV56), "rank": 3, "eta": True}, "NONFINITE", "eta must be an actual finite number.")):
        fault = derive_iv56(raw)
        assert tuple(fault) == ("status", "code", "reason")
        assert fault == dict(status="unavailable", code=code, reason=reason)
    record = derive_iv56(dict(DEFAULT_IV56))
    record["tensors"][0]["values"][0] = 99.0
    assert record["steps"][1]["inputs"]["x"] == -1.0
    record["steps"][0]["outputs"]["scale"] = 99.0
    assert record["outputs"]["setup_scale"] == 1.0


def check_public_cli():
    """Actual zero-argument run(): default/JSON/stdin/fault/usage and isolation."""
    import contextlib
    import io
    import json
    import sys
    saved_argv, saved_stdin = sys.argv, sys.stdin
    def invoke(args, source=""):
        sys.argv, sys.stdin = ["iv56.py", *args], io.StringIO(source)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            status = run()
        return status, out.getvalue(), err.getvalue()
    try:
        for args, source in (([], ""), ([json.dumps(dict(DEFAULT_IV56))], ""),
                             (["-"], '{"rank":2,"alpha":1,"initialization":1,"updates":0,"eta":-0}')):
            code, output, error = invoke(args, source)
            assert code == 0 and not error
            record = json.loads(output)
            assert tuple(record) == ("status", "outputs", "steps", "tensors", "texts")
            assert record["status"] == "defined"
            if args == ["-"]:
                _same_words([record["outputs"]["eta"]], [-0.0])
                assert record["outputs"]["rank"] == 2 and record["outputs"]["updates"] == 0
            else:
                assert record["outputs"]["frames"] == 163 and len(record["outputs"]) == 1147
        for source in ("{", "{} {}", '{"eta":0,"eta":1}', "NaN", "Infinity", "-Infinity", "1" * 5000,
                       "null", "[]", "true", "{}", '{"rank":3,"alpha":1,"initialization":0,"updates":0,"eta":1e999}'):
            code, output, error = invoke([source])
            assert code == 0 and not error
            fault = json.loads(output)
            assert tuple(fault) == ("status", "code", "reason") and fault["status"] == "unavailable"
        for args in (["{}", "{}"], ["--unknown"]):
            code, output, error = invoke(args)
            assert code == 2 and not output and "Usage:" in error
        original = globals()["mechanics_experiment"]
        try:
            for sentinel in (ValueError("semantic sentinel"), json.JSONDecodeError("semantic class", "", 0), MemoryError("resource sentinel")):
                def broken(_value):
                    raise sentinel
                globals()["mechanics_experiment"] = broken
                try:
                    invoke([])
                except type(sentinel) as fault:
                    assert fault is sentinel
                else:
                    raise AssertionError("Unknown actual public semantic failure was swallowed.")
        finally:
            globals()["mechanics_experiment"] = original
        # Fresh loading uses adjacent absolute paths even with cwd/module shadows.
        import tempfile
        import os
        original_cwd, source_path = Path.cwd(), Path(__file__).resolve()
        with tempfile.TemporaryDirectory() as directory:
            for name in ("iv55", "transfer_reference", "lora_reference"):
                Path(directory, f"{name}.py").write_text('raise AssertionError("cwd shadow imported")\n')
            try:
                os.chdir(directory)
                spec = importlib.util.spec_from_file_location("_iv56_closure_check", source_path)
                module = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(module)
                assert module._legacy is module._reference._iv55
                assert module.NumericalFault is module._legacy.NumericalFault is module._reference._transfer.NumericalFault
                assert module.strict_json is module._legacy.strict_json
                assert module.source_self_check.__globals__ is module.__dict__
                assert module.check_public_record.__globals__ is module.__dict__
                assert module._legacy.source_self_check.__globals__ is module._legacy.__dict__
                assert module._legacy.check_public_record.__globals__ is module._legacy.__dict__
                assert module._legacy.check_hand_anchors.__globals__ is module._legacy.__dict__
                assert module._legacy.evaluate_transfer is module._reference._transfer.evaluate_transfer
                assert module._legacy.transfer_sgd is module._reference._transfer.transfer_sgd
                assert module._legacy.fixed_data is module._reference._transfer.fixed_data
                assert [Path(item.__file__).resolve() for item in (module, module._reference, module._legacy, module._reference._transfer)] == [source_path, source_path.with_name("lora_reference.py"), source_path.with_name("iv55.py"), source_path.with_name("transfer_reference.py")]
                assert module._legacy.__name__ == "_p14_iv56_iv55"
                assert module._reference._transfer.__name__ == "_p14_iv55_transfer_reference"
                assert module.derive_iv56(dict(DEFAULT_IV56))["status"] == "defined"
            finally:
                os.chdir(original_cwd)
    finally:
        sys.argv, sys.stdin = saved_argv, saved_stdin


if __name__ == "__main__":
    raise SystemExit(run())
