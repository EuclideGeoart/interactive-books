"""IV57 canonical public record, strict CLI and explicit checks — ALL UNRUN.

Project closure is exactly this file plus adjacent preference_reference.py.
Public metadata follows the owner-adopted actual A inventory. Ordinary imports
and queries call no checks. Scalar mechanics remain independently authored.
"""
import importlib.util
from pathlib import Path

_spec = importlib.util.spec_from_file_location(
    "_p14_iv57_preference_reference", Path(__file__).resolve().with_name("preference_reference.py"))
if _spec is None or _spec.loader is None:
    raise ImportError("Cannot load adjacent preference_reference.py")
_reference = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_reference)

DEFAULT_IV57 = _reference.DEFAULT_IV57
NumericalFault = _reference.NumericalFault
preference_state = _reference.preference_state
preference_trace = _reference.preference_trace
evaluate_preference = _reference.evaluate_preference
_evaluate_preference_mechanics = _reference._evaluate_preference_mechanics


def _same_words(actual, expected):
    assert len(actual) == len(expected)
    for left, right in zip(actual, expected):
        assert type(left) is float and type(right) is float
        assert _reference._word(left) == _reference._word(right)


def _expect_fault(code, operation, *args):
    try:
        operation(*args)
    except NumericalFault as fault:
        assert fault.code == code
        return str(fault)
    raise AssertionError(f"Expected {code}")


def _evaluate(value=None, prefix="check"):
    trace = _reference._operand_trace()
    evaluation = _evaluate_preference_mechanics(dict(DEFAULT_IV57) if value is None else value, trace, prefix)
    return evaluation, trace


def check_raw_guards():
    default = dict(DEFAULT_IV57)
    assert tuple(preference_state(default)) == _reference.RAW_KEYS
    for bad in (None, [], (), {}, {**default, "extra": 0},
                {key: value for key, value in default.items() if key != "beta"}):
        _expect_fault("INVALID_INPUT", preference_state, bad)
    class DictSubclass(dict):
        pass
    _expect_fault("INVALID_INPUT", preference_state, DictSubclass(default))
    _expect_fault("INVALID_INPUT", preference_state, {**default, 7: 0})
    for key in default:
        for bad in (True, False, None, "0", float("nan"), float("inf"), -float("inf")):
            _expect_fault("NONFINITE", preference_state, {**default, key: bad})
        _expect_fault("INVALID_INPUT", preference_state, {**default, key: 10 ** 400})
    for key in _reference.RAW_KEYS[:4]:
        for bad in (-8.0001, -0.9999):
            _expect_fault("INVALID_INPUT", preference_state, {**default, key: bad})
        for endpoint in (-8.0, -1.0):
            assert preference_state({**default, key: endpoint})[key] == endpoint
    for bad in (-1, 0.5, 2):
        _expect_fault("INVALID_INPUT", preference_state, {**default, "preferred": bad})
    for bad in (-0.01, 2.01):
        _expect_fault("INVALID_INPUT", preference_state, {**default, "beta": bad})
    for bad in (-9, 10 ** 400):
        reason = _expect_fault("NONFINITE", preference_state,
                               {**default, "policyA": bad, "beta": float("nan")})
        assert reason == "beta must be an actual finite number."
    raw = preference_state({**default, "preferred": -0.0, "beta": -0.0})
    assert type(raw["preferred"]) is int and raw["preferred"] == 0
    _same_words([raw["beta"]], [-0.0])
    for key, expected in (("policyA", "policyA must be between -8 and -1."),
                          ("preferred", "preferred must be numeric 0 or 1."),
                          ("beta", "beta must be between 0 and 2.")):
        assert _expect_fault("INVALID_INPUT", preference_state, {**default, key: 3}) == expected
    # All raw guards precede prefix validation, even when beta is inactive.
    reason = _expect_fault("NONFINITE", evaluate_preference,
                           {**default, "beta": True}, preference_trace(), "!")
    assert reason == "beta must be an actual finite number."
    for prefix in ("", "0pair", "é", "pair-x", "pair\n", "pair\r", "pair\r\n", "pair\u2028", "pair\u2029", None, True):
        trace = preference_trace()
        assert _expect_fault("INVALID_INPUT", evaluate_preference, default, trace, prefix) == "prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores."
        assert trace.steps == []
    assert _evaluate(default, "Pair_2")[0]["state"] == default


def check_trace_guards():
    # Both sides validate and save the same detached numeric records.
    def append(trace, identifier, inputs, outputs):
        return trace.add(identifier, "label", "equation", "explanation", inputs, outputs)
    for side in ("inputs", "outputs"):
        for bad in (True, False, "0", None, float("nan"), float("inf"), 10 ** 400, -(10 ** 400)):
            trace = preference_trace()
            inputs, outputs = dict(value=1.0), dict(value=2.0)
            (inputs if side == "inputs" else outputs)["value"] = bad
            _expect_fault("NONFINITE", append, trace, "bad", inputs, outputs)
            assert trace.steps == []
        for bad in ([], (), {1: 0.0}):
            trace = preference_trace()
            _expect_fault("INVALID_INPUT", append, trace, "bad", bad if side == "inputs" else {},
                          bad if side == "outputs" else {})
            assert trace.steps == []
    trace = preference_trace()
    source, result = dict(value=-0.0), dict(value=2.0)
    append(trace, "first", source, result)
    source["value"], result["value"] = 99.0, 99.0
    _same_words([trace.steps[0]["inputs"]["value"], trace.steps[0]["outputs"]["value"]], [-0.0, 2.0])
    assert tuple(trace.steps[0]) == ("id", "label", "equation", "explanation", "inputs", "outputs")
    assert _expect_fault("INVALID_INPUT", append, trace, "first", {"bad": True}, {}) == "Trace IDs must be nonempty and unique."
    for identifier in ("", None, True):
        assert _expect_fault("INVALID_INPUT", append, trace, identifier, {}, {}) == "Trace IDs must be nonempty and unique."
    for side in ("inputs", "outputs"):
        args = [dict(value=1.0), dict(value=1.0)]
        args[0 if side == "inputs" else 1]["value"] = False
        assert _expect_fault("NONFINITE", append, trace, "bad", *args) == f"bad.{side}.value must be an actual finite number."
        # Reject carriers with custom reads; never execute a getter-like items().
        class Changing(dict):
            def items(self):
                raise AssertionError("Trace reread a custom carrier.")
        args[0 if side == "inputs" else 1] = Changing(value=1.0)
        _expect_fault("INVALID_INPUT", append, trace, "custom", *args)
    for i in range(1, 512):
        append(trace, f"frame{i}", {}, {})
    assert _expect_fault("NONFINITE", append, trace, "overflow", {}, {"bad": True}) == "overflow.outputs.bad must be an actual finite number."
    assert _expect_fault("INVALID_INPUT", append, trace, "first", {}, {}) == "Trace IDs must be nonempty and unique."
    assert _expect_fault("UNSUPPORTED_SIZE", append, trace, "overflow", {}, {}) == "At most 512 operations are supported."
    assert len(trace.steps) == 512
    # Structural observer accepted; no factory/issuance brand is consulted.
    class Observer:
        def __init__(self):
            self.steps = []
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            self.steps.append(dict(id=identifier, label=label, equation=equation, explanation=explanation,
                                   inputs=inputs.copy(), outputs=outputs.copy()))
    observer = Observer()
    evaluate_preference(dict(DEFAULT_IV57), observer, "observer")
    assert observer.steps[0]["id"] == "observer_policyA_exp" and len(observer.steps) == 16
    sentinel = RuntimeError("observer sentinel")
    class BrokenObserver:
        def add(self, *_args):
            raise sentinel
    try:
        evaluate_preference(dict(DEFAULT_IV57), BrokenObserver(), "observer")
    except RuntimeError as fault:
        assert fault is sentinel
    else:
        raise AssertionError("Observer failure was swallowed.")


def check_hand_cases_and_signed_zero():
    default = dict(DEFAULT_IV57)
    center, trace = _evaluate(default)
    _same_words([center["margin"], center["probability"], center["complement"]], [0.0, 0.5, 0.5])
    _same_words(center["formalGradient"], [-0.5, 0.5, 0.5, -0.5, -0.0])
    _same_words(center["effectiveGradient"], [-0.5, 0.5, 0.0, 0.0, 0.0])
    _same_words([center["elementary"][4]["input"], center["elementary"][4]["output"]], [-0.0, 1.0])
    assert 0.69 < center["loss"] < 0.70  # Independent hand enclosure of ln(2).
    assert center["mask"] == [1, 1, 0, 0, 0]
    assert center["storage"]["mask"].dtype == _reference.np.dtype("int32")
    assert center["storage"]["rawProbabilities"].shape == (2, 2)
    for name, array in center["storage"].items():
        if name != "mask":
            assert array.dtype == _reference.np.dtype("float64")
    for beta, expected in ((0.0, [-0.0, 0.0, 0.0, -0.0, -0.5]),
                            (-0.0, [0.0, -0.0, -0.0, 0.0, -0.5])):
        result, _ = _evaluate({**default, "policyA": -1.0, "beta": beta})
        _same_words(result["formalGradient"], expected)
        _same_words(result["effectiveGradient"], expected[:2] + [0.0, 0.0, 0.0])
        _same_words([result["margin"]], [beta])
        _same_words([result["operands"]["positivePart"]["outputs"]["value"]], [0.0])
        assert len(result["elementary"]) == 6
    a, _ = _evaluate({**default, "policyA": -1.0})
    b, _ = _evaluate({**default, "policyA": -1.0, "preferred": 1})
    assert a["margin"] == 1.0 and b["margin"] == -1.0
    assert a["loss"] < center["loss"] < b["loss"]
    _same_words([a["probability"], a["complement"]], [b["complement"], b["probability"]])
    assert a["formalGradient"][0] < 0.0 < b["formalGradient"][0]
    assert a["formalGradient"][4] < 0.0 < b["formalGradient"][4]
    for label, expected_margin in ((0, 28.0), (1, -28.0)):
        extreme, _ = _evaluate(dict(policyA=-1.0, policyB=-8.0, referenceA=-8.0,
                                    referenceB=-1.0, preferred=label, beta=2.0))
        assert extreme["margin"] == expected_margin
        assert 0.0 < extreme["complement"] < 1.0
        assert 0.0 < extreme["probability"] < 1.0 and extreme["loss"] > 0.0
        if label == 0:
            assert extreme["complement"] < 0.000000000001
        for remaining in extreme["storage"]["remainingMasses"].tolist():
            assert 0.0 < remaining < 1.0
    # Evidence detaches the state, trace, arrays, and returned gradient lists.
    raw = dict(DEFAULT_IV57)
    captured, history = _evaluate(raw)
    raw["policyA"] = -8.0
    captured["formalGradient"][0] = 99.0
    captured["storage"]["rawProbabilities"][0, 0] = 99.0
    assert captured["state"]["policyA"] == -2.0
    assert captured["storage"]["formalGradient"][0] == -0.5
    assert history.steps[0]["outputs"]["value"] != 99.0
    assert captured["operands"]["formalMapping"]["outputs"]["policyA"] == -0.5


def check_native_schedule_and_trace():
    math = _reference.math
    original_exp, original_log1p = math.exp, math.log1p
    observed = []
    def exp(argument):
        result = original_exp(argument)
        observed.append(("exp", argument, result))
        return result
    def log1p(argument):
        result = original_log1p(argument)
        observed.append(("log1p", argument, result))
        return result
    try:
        math.exp, math.log1p = exp, log1p
        for beta in (0.0, -0.0, 1.0, 2.0):
            observed.clear()
            result, trace = _evaluate({**dict(DEFAULT_IV57), "policyA": -1.0, "beta": beta}, "native")
            assert [kind for kind, _, _ in observed] == ["exp"] * 5 + ["log1p"]
            leaves = result["elementary"]
            assert len(leaves) == len(observed) == 6
            assert [leaf["id"] for leaf in leaves] == [f"native_{suffix}" for suffix in ("policyA_exp", "policyB_exp", "referenceA_exp", "referenceB_exp", "stable_exp", "log1p")]
            by_id = {frame["id"]: frame for frame in trace.steps}
            internal_names = ("rawExp0", "rawExp1", "rawExp2", "rawExp3", "stableExp", "logPart")
            for name, leaf, (kind, argument, output) in zip(internal_names, leaves, observed):
                assert tuple(leaf) == ("id", "kind", "input", "output")
                assert leaf["kind"] == kind
                _same_words([leaf["input"], leaf["output"]], [argument, output])
                frame = by_id[f"native_{name}"]
                _same_words([frame["inputs"]["argument"], frame["outputs"]["value"]], [argument, output])
            _same_words([leaves[5]["input"]], [leaves[4]["output"]])
            order = [frame["id"].removeprefix("native_") for frame in trace.steps]
            assert order == ["rawExp0", "rawExp1", "rawExp2", "rawExp3", "policySum", "referenceSum",
                             "policyRest", "referenceRest", "selection", "dPolicy", "dReference", "delta", "margin",
                             "negMargin", "absMargin", "expArgument", "stableExp", "denominator", "probability",
                             "complement", "logPart", "positivePart", "loss", "negativeBeta", "negativeDelta",
                             "minus", "plus", "betaFormal", "formalMapping", "effective0", "effective1",
                             "effective2", "effective3", "effective4"]
    finally:
        math.exp, math.log1p = original_exp, original_log1p


def _same_numeric_map(actual, expected):
    assert tuple(actual) == tuple(expected)
    for key, value in expected.items():
        if type(value) is int:  # Declared VALUE selectors/counts only.
            assert type(actual[key]) in (int, float) and actual[key] == value
        else:
            _same_words([actual[key]], [value])


def check_public_helper_and_serialization():
    """Bind every helper field, frame operand and tensor cell to saved FIRST."""
    layouts = [
        ("policyA_exp", "argument", "value"), ("policyB_exp", "argument", "value"),
        ("referenceA_exp", "argument", "value"), ("referenceB_exp", "argument", "value"),
        ("masses", "policyProbabilityA policyProbabilityB referenceProbabilityA referenceProbabilityB one", "policySum referenceSum policyRemaining referenceRemaining"),
        ("selection", "preferred policyA policyB referenceA referenceB", "chosenPolicy rejectedPolicy chosenReference rejectedReference"),
        ("relative", "chosenPolicy rejectedPolicy chosenReference rejectedReference beta", "dPolicy dReference delta margin"),
        ("stability", "margin", "negMargin absMargin expArgument"), ("stable_exp", "argument", "value"),
        ("denominator", "one t", "denominator"), ("sigmoids", "margin t denominator one", "probability complement"),
        ("log1p", "argument", "value"), ("loss", "positiveZero negMargin logPart", "positivePart loss"),
        ("gradient_products", "beta delta complement", "negativeBeta negativeDelta minus plus betaFormal"),
        ("formal", "preferred minus plus betaFormal", "policyA policyB referenceA referenceB beta"),
        ("mask", "positiveZero formal0 enabled0 formal1 enabled1 formal2 enabled2 formal3 enabled3 formal4 enabled4", "effective0 effective1 effective2 effective3 effective4"),
    ]
    tensor_layouts = [
        ("Raw", [6], ["RawField"]), ("Probabilities", [2, 2], ["Model", "Response"]),
        ("Masses", [2, 2], ["Model", "MassField"]), ("Selected", [2, 2], ["Model", "PreferenceRole"]),
        ("Relative", [4], ["RelativeField"]), ("Stable", [10], ["StableField"]),
        ("GradientProducts", [5], ["GradientProductField"]), ("FormalGradient", [5], ["Coordinate"]),
        ("EffectiveGradient", [5], ["Coordinate"]), ("Mask", [5], ["Coordinate"]),
        ("Elementary", [6, 2], ["NativeCall", "NativeField"]),
    ]
    cases = [{}, {"preferred": 1}, {"preferred": -0.0, "beta": -0.0}, {"beta": 0.0, "policyA": -1.0},
             {"beta": -0.0, "policyA": -1.0}, {"beta": float.fromhex("0x0.0000000000001p-1022")},
             dict(policyA=-1.0, policyB=-8.0, referenceA=-8.0, referenceB=-1.0, beta=2.0),
             dict(policyA=-8.0, policyB=-1.0, referenceA=-1.0, referenceB=-8.0, beta=2.0, preferred=1)]
    for prefix in ("pair", "v3Plus", "v3Minus"):
        for patch in cases:
            captured, _ = _evaluate({**dict(DEFAULT_IV57), **patch}, prefix)
            op, state = captured["operands"], captured["state"]
            def value(name):
                return op[name]["outputs"]["value"]
            # Serialization must not execute ANY graph/native primitive again.
            math = _reference.math
            original_exp, original_log1p, original_computed = math.exp, math.log1p, _reference._computed
            def forbidden(*_args):
                raise AssertionError("Public serialization repeated a numerical primitive.")
            trace = preference_trace()
            try:
                math.exp = math.log1p = _reference._computed = forbidden
                helper = _reference._public_evaluation(captured, trace, prefix)
            finally:
                math.exp, math.log1p, _reference._computed = original_exp, original_log1p, original_computed
            assert tuple(helper) == ("state", "loss", "margin", "probability", "complement", "formalGradient", "effectiveGradient", "mask", "elementary", "tensors")
            _same_numeric_map(helper["state"], state)
            for key in ("loss", "margin", "probability", "complement"):
                _same_words([helper[key]], [captured[key]])
            for key in ("formalGradient", "effectiveGradient"):
                _same_words(helper[key], captured[key])
            assert helper["mask"] == [1, 1, 0, 0, 0]
            assert len(helper["elementary"]) == 6 and len(trace.steps) == 16
            for frame, (suffix, inputs, outputs) in zip(trace.steps, layouts):
                assert tuple(frame) == ("id", "label", "equation", "explanation", "inputs", "outputs")
                assert frame["id"] == f"{prefix}_{suffix}"
                assert tuple(frame["inputs"]) == tuple(inputs.split()) and tuple(frame["outputs"]) == tuple(outputs.split())
                assert all(type(frame[key]) is str and frame[key] for key in ("label", "equation", "explanation"))
            frames = {frame["id"].removeprefix(prefix + "_"): frame for frame in trace.steps}
            for actual, original in zip(helper["elementary"], captured["elementary"]):
                assert tuple(actual) == ("id", "kind", "input", "output")
                assert actual["id"] == original["id"] and actual["kind"] == original["kind"]
                _same_words([actual["input"], actual["output"]], [original["input"], original["output"]])
                frame = next(frame for frame in trace.steps if frame["id"] == actual["id"])
                _same_numeric_map(frame["inputs"], dict(argument=actual["input"]))
                _same_numeric_map(frame["outputs"], dict(value=actual["output"]))
                assert frame["equation"] == f'value={actual["kind"]}(argument)'
            probabilities = [value(f"rawExp{i}") for i in range(4)]
            selected = op["selection"]["outputs"]
            relative = dict(dPolicy=value("dPolicy"), dReference=value("dReference"), delta=value("delta"), margin=value("margin"))
            stability = {key: value(key) for key in ("negMargin", "absMargin", "expArgument")}
            products = {key: value(key) for key in ("negativeBeta", "negativeDelta", "minus", "plus", "betaFormal")}
            expected = {
                "masses": (dict(policyProbabilityA=probabilities[0], policyProbabilityB=probabilities[1], referenceProbabilityA=probabilities[2], referenceProbabilityB=probabilities[3], one=1.0), dict(policySum=value("policySum"), referenceSum=value("referenceSum"), policyRemaining=value("policyRest"), referenceRemaining=value("referenceRest"))),
                "selection": (dict(preferred=state["preferred"], **{key: state[key] for key in _reference.RAW_KEYS[:4]}), selected),
                "relative": (dict(**selected, beta=state["beta"]), relative),
                "stability": (dict(margin=captured["margin"]), stability),
                "denominator": (dict(one=1.0, t=value("stableExp")), dict(denominator=value("denominator"))),
                "sigmoids": (dict(margin=captured["margin"], t=value("stableExp"), denominator=value("denominator"), one=1.0), dict(probability=captured["probability"], complement=captured["complement"])),
                "loss": (dict(positiveZero=0.0, negMargin=value("negMargin"), logPart=value("logPart")), dict(positivePart=value("positivePart"), loss=captured["loss"])),
                "gradient_products": (dict(beta=state["beta"], delta=value("delta"), complement=captured["complement"]), products),
                "formal": (dict(preferred=state["preferred"], minus=value("minus"), plus=value("plus"), betaFormal=value("betaFormal")), op["formalMapping"]["outputs"]),
            }
            mask_inputs, mask_outputs = dict(positiveZero=0.0), {}
            for i in range(5):
                mask_inputs[f"formal{i}"] = captured["formalGradient"][i]
                mask_inputs[f"enabled{i}"] = captured["mask"][i]
                mask_outputs[f"effective{i}"] = captured["effectiveGradient"][i]
            expected["mask"] = (mask_inputs, mask_outputs)
            for suffix, (inputs, outputs) in expected.items():
                _same_numeric_map(frames[suffix]["inputs"], inputs)
                _same_numeric_map(frames[suffix]["outputs"], outputs)
            tensor_values = [list(state.values()), probabilities,
                             [value("policySum"), value("policyRest"), value("referenceSum"), value("referenceRest")],
                             list(selected.values()), list(relative.values()),
                             [*stability.values(), value("stableExp"), value("denominator"), captured["probability"], captured["complement"], value("logPart"), value("positivePart"), captured["loss"]],
                             list(products.values()), captured["formalGradient"], captured["effectiveGradient"], captured["mask"],
                             [number for leaf in captured["elementary"] for number in (leaf["input"], leaf["output"])]]
            assert len(helper["tensors"]) == 11 and sum(len(t["values"]) for t in helper["tensors"]) == 64
            for tensor, (suffix, shape, axes), values in zip(helper["tensors"], tensor_layouts, tensor_values):
                assert tuple(tensor) == ("id", "shape", "axes", "dtype", "values", "provenance", "precision")
                assert tensor["id"] == f"{prefix}_{suffix}" and tensor["shape"] == shape and tensor["axes"] == axes
                assert tensor["dtype"] == ("int32" if suffix == "Mask" else "float64")
                assert tensor["precision"] == (0 if suffix == "Mask" else 8)
                assert len(tensor["values"]) == len(values)
                assert type(tensor["provenance"]) is str
                assert tensor["provenance"].startswith("Exact " if suffix == "Selected" else "Actual ")
                for actual, expected_value in zip(tensor["values"], values):
                    if type(expected_value) is int:
                        assert actual == expected_value and type(actual) in (int, float)
                    else:
                        _same_words([actual], [expected_value])
            # Mutate every returned container family; retained FIRST/frame words survive.
            helper["state"]["policyA"] = 99.0
            helper["formalGradient"][0] = helper["effectiveGradient"][0] = 99.0
            helper["mask"][0] = 0
            helper["elementary"][0]["output"] = helper["tensors"][1]["values"][0] = 99.0
            _same_words([state["policyA"]], [op["selection"]["inputs"]["policyA"]])
            _same_words([frames["formal"]["outputs"]["policyA"]], [captured["formalGradient"][0]])
            _same_words([trace.steps[0]["outputs"]["value"]], [captured["elementary"][0]["output"]])
            assert captured["mask"][0] == 1


def check_public_root_and_native_schedule():
    """Whole root/alias/copy contract, with exactly six real native calls."""
    import json
    math = _reference.math
    original_exp, original_log1p = math.exp, math.log1p
    observed = []
    def exp(argument):
        result = original_exp(argument)
        observed.append(("exp", argument, result))
        return result
    def log1p(argument):
        result = original_log1p(argument)
        observed.append(("log1p", argument, result))
        return result
    try:
        math.exp, math.log1p = exp, log1p
        for beta in (0.0, -0.0, 1.0, 2.0):
            for preferred in (0, 1):
                observed.clear()
                raw = {**dict(DEFAULT_IV57), "beta": beta, "preferred": preferred}
                root = derive_iv57(raw)
                assert tuple(root) == ("status", "outputs", "steps", "tensors", "texts") and root["status"] == "defined"
                assert [kind for kind, _, _ in observed] == ["exp"] * 5 + ["log1p"]
                assert len(root["steps"]) == 18 and len(root["outputs"]) == 87 and len(root["tensors"]) == 11
                assert [s["id"] for s in root["steps"]] == ["setup", *[f"pair_{name}" for name in ("policyA_exp", "policyB_exp", "referenceA_exp", "referenceB_exp", "masses", "selection", "relative", "stability", "stable_exp", "denominator", "sigmoids", "log1p", "loss", "gradient_products", "formal", "mask")], "finish"]
                steps = {step["id"]: step for step in root["steps"]}
                outputs = root["outputs"]
                aliases = [f'{s["id"]}_{key}' for s in root["steps"] for key in s["outputs"]]
                assert tuple(outputs) == ("preferenceLoss", "relativeMargin", "pairwisePreferenceProbability", "policyChosenGradient", *aliases)
                assert len(set(aliases)) == 83
                for step in root["steps"]:
                    assert tuple(step) == ("id", "label", "equation", "explanation", "inputs", "outputs")
                    for key, number in step["outputs"].items():
                        _same_numeric_map({key: outputs[f'{step["id"]}_{key}']}, {key: number})
                _same_numeric_map(steps["setup"]["inputs"], preference_state(raw))
                _same_numeric_map(steps["setup"]["outputs"], dict(**preference_state(raw), pairCount=1, responseCount=2, differentiableCoordinates=5, policyCoordinates=2, frozenCoordinates=3, optimizerSteps=0))
                counts = dict(rawExponentialCalls=4, stableExponentialCalls=1, exponentialCalls=5, log1pCalls=1,
                              pairSumAdditions=2, remainingMassSubtractions=2, logDifferenceSubtractions=2,
                              relativeSubtractions=1, marginMultiplications=1, marginNegations=1, absoluteValues=1,
                              stableArgumentNegations=1, denominatorAdditions=1, probabilityDivisions=2,
                              lossMaxSelections=1, lossAdditions=1, gradientNegations=2, gradientMultiplications=3,
                              chosenRejectedCopies=4, formalCoordinateCopies=5, effectiveCoordinateSelections=5,
                              enabledGradientCopies=2, frozenPositiveZeros=3, elementaryOccurrences=6, frames=18, tensorCount=11)
                summaries = {key: outputs[key] for key in ("preferenceLoss", "relativeMargin", "pairwisePreferenceProbability", "policyChosenGradient")}
                _same_numeric_map(steps["finish"]["outputs"], dict(**summaries, **counts))
                _same_numeric_map(steps["finish"]["inputs"], dict(loss=summaries["preferenceLoss"], margin=summaries["relativeMargin"], probability=summaries["pairwisePreferenceProbability"], preferred=preferred, chosenGradient=summaries["policyChosenGradient"]))
                _same_words([outputs["preferenceLoss"], outputs["relativeMargin"], outputs["pairwisePreferenceProbability"], outputs["policyChosenGradient"]],
                            [steps["pair_loss"]["outputs"]["loss"], steps["pair_relative"]["outputs"]["margin"], steps["pair_sigmoids"]["outputs"]["probability"], steps["pair_formal"]["outputs"]["policyA" if preferred == 0 else "policyB"]])
                texts = root["texts"]
                assert tuple(texts) == tuple("prompt responseLabels responseTexts labelPolicy inputPolicy shapePolicy probabilityPolicy relativePolicy objectivePolicy gradientPolicy effectivePolicy zeroPolicy betaPolicy limitsPolicy numericPolicy admissionPolicy diagnosticPolicy computePolicy provenance rawFields modelKeys responseKeys preferenceRoles coordinateKeys massFields relativeFields stableFields gradientProductFields elementaryFields elementaryIds elementaryKinds integerValuePolicy".split())
                assert texts["prompt"] == "Suggest a short break" and texts["responseLabels"] == ["A", "B"]
                assert texts["responseTexts"] == ["Stretch your arms for a moment", "Look away from your screen for a moment"]
                assert texts["rawFields"] == list(_reference.RAW_KEYS) and texts["coordinateKeys"] == ["policyA", "policyB", "referenceA", "referenceB", "beta"]
                arrays = dict(modelKeys=["policy", "reference"], responseKeys=["A", "B"], preferenceRoles=["chosen", "rejected"],
                              massFields=["sum", "remaining"], relativeFields=["dPolicy", "dReference", "delta", "margin"],
                              stableFields=["negMargin", "absMargin", "expArgument", "t", "denominator", "probability", "complement", "logPart", "positivePart", "loss"],
                              gradientProductFields=["negativeBeta", "negativeDelta", "minus", "plus", "betaFormal"], elementaryFields=["input", "output"])
                for key, expected in arrays.items():
                    assert texts[key] == expected
                assert texts["elementaryIds"] == [f"pair_{suffix}" for suffix in ("policyA_exp", "policyB_exp", "referenceA_exp", "referenceB_exp", "stable_exp", "log1p")]
                assert texts["elementaryKinds"] == ["exp"] * 5 + ["log1p"]
                for identifier, (kind, argument, result) in zip(texts["elementaryIds"], observed):
                    frame = steps[identifier]
                    assert frame["equation"] == f"value={kind}(argument)"
                    _same_words([frame["inputs"]["argument"], frame["outputs"]["value"]], [argument, result])
                _same_words(root["tensors"][-1]["values"], [number for _, argument, result in observed for number in (argument, result)])
                # Complete finite JSON serialization retains float negative zeros.
                decoded = json.loads(json.dumps(root, allow_nan=False))
                _same_words([decoded["steps"][0]["inputs"]["beta"]], [beta])
                assert decoded["texts"] == texts
                saved_word = _reference._word(outputs["preferenceLoss"])
                raw["policyA"] = 99.0
                root["tensors"][5]["values"][-1] = root["steps"][-1]["outputs"]["preferenceLoss"] = 99.0
                assert _reference._word(outputs["preferenceLoss"]) == saved_word
    finally:
        math.exp, math.log1p = original_exp, original_log1p


def check_public_faults_and_unknown_errors():
    """Complete fault roots, native failure reasons and unknown identity escape."""
    default = dict(DEFAULT_IV57)
    for raw, code, reason in (
        (None, "INVALID_INPUT", "state must be a plain object."),
        ({}, "INVALID_INPUT", "state must have exactly policyA, policyB, referenceA, referenceB, preferred, beta as own fields."),
        ({**default, "policyA": -9, "beta": float("nan")}, "NONFINITE", "beta must be an actual finite number."),
        ({**default, "policyA": -9}, "INVALID_INPUT", "policyA must be between -8 and -1."),
        ({**default, "preferred": 2}, "INVALID_INPUT", "preferred must be numeric 0 or 1."),
        ({**default, "beta": 3}, "INVALID_INPUT", "beta must be between 0 and 2."),
    ):
        root = derive_iv57(raw)
        assert tuple(root) == ("status", "code", "reason")
        assert root == dict(status="unavailable", code=code, reason=reason)
    original_evaluate = evaluate_preference
    for sentinel in (ValueError("semantic sentinel"), TypeError("programmer sentinel"), MemoryError("resource sentinel")):
        def broken(*_args):
            raise sentinel
        try:
            globals()["evaluate_preference"] = broken
            try:
                derive_iv57(default)
            except type(sentinel) as fault:
                assert fault is sentinel
            else:
                raise AssertionError("Public root swallowed an unknown exception.")
        finally:
            globals()["evaluate_preference"] = original_evaluate
    math = _reference.math
    original_exp, original_log1p = math.exp, math.log1p
    try:
        for bad in (True, float("nan"), float("inf")):
            math.exp = lambda _argument: bad
            assert derive_iv57(default) == dict(status="unavailable", code="NONFINITE", reason="pair_policyA_exp value must be an actual finite number.")
        math.exp = original_exp
        math.log1p = lambda _argument: float("nan")
        assert derive_iv57(default) == dict(status="unavailable", code="NONFINITE", reason="pair_log1p value must be an actual finite number.")
        sentinel = RuntimeError("native sentinel")
        def broken_native(_argument):
            raise sentinel
        math.exp = broken_native
        try:
            derive_iv57(default)
        except RuntimeError as fault:
            assert fault is sentinel
        else:
            raise AssertionError("Native exception identity was lost.")
    finally:
        math.exp, math.log1p = original_exp, original_log1p


def strict_json(source):
    """Full replacement JSON: no duplicate keys, nonfinite constants, or -0 loss."""
    import json
    def pairs(entries):
        result = {}
        for key, value in entries:
            if key in result:
                raise ValueError("Duplicate JSON object key.")
            result[key] = value
        return result
    def constant(_token):
        raise ValueError("Nonfinite JSON constant.")
    def integer(token):
        return -0.0 if token == "-0" else int(token)
    return json.loads(source, object_pairs_hook=pairs, parse_constant=constant, parse_int=integer)


def _texts(evaluated):
    """Exact adopted public strings; array IDs/kinds copy this actual evaluation."""
    return dict(
        prompt="Suggest a short break",
        responseLabels=["A", "B"],
        responseTexts=["Stretch your arms for a moment", "Look away from your screen for a moment"],
        labelPolicy="Preferred zero chooses A and one chooses B. These are author-written responses and an illustrative editable ranking, not model outputs, measured human-study preferences, objective truth or a safety judgment. Numeric ranking scores and ties are outside this strict-label example.",
        inputPolicy="Provide exactly six own data fields on an ordinary or null-prototype object. Check all descriptors, then all six actual finite numbers, then domains in raw order. Four log-probabilities lie in [-8,-1], preferred is numeric0or1, beta lies in [0,2] including negative zero. No coercion, clipping, getters or partial default filling.",
        shapePolicy="One prompt-response pair has scalar log-probabilities, margin, logistic probabilities and loss. Raw log-probabilities form [Model=2,Response=2] in policy/reference then A/B order. The five derivative coordinates are policyA,policyB,referenceA,referenceB,beta. There is no token, batch, hidden mean or parameter axis; preferred has no derivative.",
        probabilityPolicy="Exponentiate each of the four raw log-probabilities separately. Add the policy pair and reference pair, then compute each remaining mass as1-sum. Positive remaining mass belongs to unspecified other outcomes. Never divide by the two-response sum: the pair is not a complete modeled distribution.",
        relativePolicy="Copy chosen and rejected log-probabilities by the label. Compute dPolicy=chosenPolicy-rejectedPolicy, dReference=chosenReference-rejectedReference, delta=dPolicy-dReference and margin=beta*delta, in that order. The reference subtracts its own preference rather than supplying a target probability.",
        objectivePolicy="Compute negMargin=-margin, absMargin=abs(margin), expArgument=-absMargin, t=exp(expArgument), denominator=1+t. If margin>=0, probability=1/denominator then complement=t/denominator; otherwise probability=t/denominator then complement=1/denominator. Next compute logPart=log1p(t), positivePart=max(+0,negMargin), loss=positivePart+logPart. Complement is never1-probability.",
        gradientPolicy="The smooth real loss has margin derivative -complement. Compute negativeBeta=-beta, negativeDelta=-delta, minus=negativeBeta*complement, plus=beta*complement and betaFormal=negativeDelta*complement. For label0 map [minus,plus,plus,minus,betaFormal]; for label1 map [plus,minus,minus,plus,betaFormal]. Reference components are exact copies of the actual policy products.",
        effectivePolicy="All five formal partials describe independently varied coordinates with the other inputs held fixed. Select mask[1,1,0,0,0]: policy entries copy their formal values; frozen reference and beta entries are explicit floating positive zeros. Frozen does not mean a zero formal derivative or reset reference scores. No update or optimizer is run.",
        zeroPolicy="Beta positive or negative zero still evaluates all five exp calls, the log1p call and every declared arithmetic operation. Both signed margin zeros use the nonnegative branch; abs gives positive zero, expArgument negative zero, and max(+0,negMargin) positive zero. Preserve every raw/arithmetic/copy word; at default delta positive zero gives betaFormal negative zero. Frozen effective zeros are positive zero.",
        betaPolicy="At beta zero the real loss is ln2 and policy/reference gradient magnitudes are zero, but formal beta sensitivity is -delta/2 and can be nonzero. Increasing beta decreases real loss when delta>0 and increases it when delta<0. A smaller objective value alone does not establish better response quality.",
        limitsPolicy="The real margin stays in [-28,28]. The stable exponential cannot overflow or underflow in that interval, while other small-beta products may round to signed zero. Log-probability coordinates are editable sensitivities, not already network-logit or neural-parameter gradients; normalized model constraints need an additional chain rule.",
        numericPolicy="Each stated arithmetic primitive is a separate finite binary64 operation with round-to-nearest ties-to-even, no contraction or reassociation. Save the actual native exp/log1p arguments and results in six distinct frames before independent assessment. Display precision never feeds computation; formal gradients evaluate the smooth real chain rule at stored values, not derivatives of the rounding map.",
        admissionPolicy="A separate authority may admit each producer own native words within four ordered finite binary64 word steps of an independently proved correctly rounded reference. Exp at either signed zero requires the exact positive-one word. Then exact-RN replay binds all arithmetic and copies. This per-call policy is not a whole-gradient tolerance, cross-language word equality or physical runtime provenance proof; unresolved reference enclosures fail closed.",
        diagnosticPolicy="The exact-zero centered-difference proof is restricted to all four raw log-probabilities WORD-2, preferred VALUE0, beta WORD+1, policy coordinate0or1 and h WORD2^-10. Verify the complete actual central record, both complete actual endpoint helpers, every native occurrence, paired stable-exp/log1p argument and result words, the common-logPart binade and all exact loss-difference/quotient/gradient words before any zero verdict. Any failed premise fails closed; no other state or coordinate inherits this claim.",
        computePolicy="Work counts describe one evaluation of the declared graph, including all four raw probability displays, one shared stable exponential, one log1p, all formal coordinates and all five effective selections. Copy counts cover the named selection/mapping stages, not serialization or snapshot storage. Frames include setup and finish; tensorCount includes every helper tensor. Counts are source bookkeeping, not timings or hardware evidence.",
        provenance="Self-authored fixed prompt, two benign responses, log-probability defaults and editable strict ranking. This chapter evaluates a transparent pairwise objective without training a model, measuring human preferences or certifying alignment. Runtime validation remains deferred under the FluxGeo hold.",
        rawFields=["policyA", "policyB", "referenceA", "referenceB", "preferred", "beta"],
        modelKeys=["policy", "reference"], responseKeys=["A", "B"], preferenceRoles=["chosen", "rejected"],
        coordinateKeys=["policyA", "policyB", "referenceA", "referenceB", "beta"], massFields=["sum", "remaining"],
        relativeFields=["dPolicy", "dReference", "delta", "margin"],
        stableFields=["negMargin", "absMargin", "expArgument", "t", "denominator", "probability", "complement", "logPart", "positivePart", "loss"],
        gradientProductFields=["negativeBeta", "negativeDelta", "minus", "plus", "betaFormal"], elementaryFields=["input", "output"],
        elementaryIds=[leaf["id"] for leaf in evaluated["elementary"]],
        elementaryKinds=[leaf["kind"] for leaf in evaluated["elementary"]],
        integerValuePolicy="Preferred, masks, coordinate selectors, shapes, indices and work counts use VALUE comparison. In pair_Raw only preferred at index4 is VALUE; all other mixed-table entries are WORD. pair_Mask is int32 precision0. All other tensors are float64 precision8, with their true arithmetic/copy entries compared by WORD including signed zeros. Text, field order, IDs, kinds, axes and provenance require exact structured/string comparison.")


def derive_iv57(value):
    """Complete root; catch known numerical faults only, preserving their reason."""
    try:
        raw, trace = preference_state(value), preference_trace()
        trace.add("setup", "Set up one authored preference pair and a fixed reference comparison",
                  "raw=[policyA,policyB,referenceA,referenceB,preferred,beta]; mask=[1,1,0,0,0]; optimizerSteps=0",
                  "The prompt and both responses are authored examples. Four independent log-probability inputs represent policy and reference scores for A and B; a discrete label chooses their comparison order. Evaluate the objective and sensitivities without updating any model or renormalizing this pair.",
                  raw.copy(), dict(**raw, pairCount=1, responseCount=2, differentiableCoordinates=5, policyCoordinates=2, frozenCoordinates=3, optimizerSteps=0))
        evaluated = evaluate_preference(raw, trace, "pair")
        tensors = evaluated["tensors"]
        summaries = dict(preferenceLoss=evaluated["loss"], relativeMargin=evaluated["margin"],
                         pairwisePreferenceProbability=evaluated["probability"],
                         policyChosenGradient=evaluated["formalGradient"][0 if raw["preferred"] == 0 else 1])
        work = dict(rawExponentialCalls=4, stableExponentialCalls=1, exponentialCalls=5, log1pCalls=1,
                    pairSumAdditions=2, remainingMassSubtractions=2, logDifferenceSubtractions=2,
                    relativeSubtractions=1, marginMultiplications=1, marginNegations=1, absoluteValues=1,
                    stableArgumentNegations=1, denominatorAdditions=1, probabilityDivisions=2,
                    lossMaxSelections=1, lossAdditions=1, gradientNegations=2, gradientMultiplications=3,
                    chosenRejectedCopies=4, formalCoordinateCopies=5, effectiveCoordinateSelections=5,
                    enabledGradientCopies=2, frozenPositiveZeros=3, elementaryOccurrences=len(evaluated["elementary"]),
                    frames=len(trace.steps) + 1, tensorCount=len(tensors))
        trace.add("finish", "Report the same saved loss, relative margin and chosen-policy sensitivity",
                  "preferenceLoss=pair.loss; relativeMargin=pair.margin; pairwisePreferenceProbability=pair.probability; policyChosenGradient=pair.formalGradient[preferred==0?0:1]",
                  "These four summaries copy the complete evaluated pair. A lower loss means a more favorable labeled policy-versus-reference comparison under this objective. It establishes neither factual correctness nor safety. Counts describe the declared source operations, not measured time, memory, training or backend accuracy.",
                  dict(loss=evaluated["loss"], margin=evaluated["margin"], probability=evaluated["probability"], preferred=raw["preferred"], chosenGradient=summaries["policyChosenGradient"]),
                  dict(**summaries, **work))
        texts = _texts(evaluated)
        outputs = summaries.copy()
        for step in trace.steps:
            for key, entry in step["outputs"].items():
                alias = f'{step["id"]}_{key}'
                if alias in outputs:
                    raise RuntimeError("IV57 output aliases must be unique.")
                outputs[alias] = entry
        return _reference.deepcopy(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))
    except NumericalFault as fault:
        return dict(status="unavailable", code=fault.code, reason=str(fault))


def run():
    """Strict zero-argument entrypoint; explicit checks OUTSIDE all fault catches."""
    import json
    import sys
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()
        print("IV57 explicit source self-checks completed.")
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv57.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    if not args:
        value = dict(DEFAULT_IV57)
    else:
        source = sys.stdin.read() if args[0] == "-" else args[0]
        try:
            value = strict_json(source)
        except ValueError as fault:
            print(json.dumps(dict(status="unavailable", code="INVALID_INPUT", reason=str(fault)), allow_nan=False))
            return 0
    print(json.dumps(derive_iv57(value), allow_nan=False))
    return 0


def check_cli_boundary_and_check_isolation():
    """In-process CLI checks are explicit source, never ordinary-query work."""
    import contextlib
    import io
    import json
    import sys
    saved_argv, saved_stdin = sys.argv, sys.stdin
    original_derive, original_check, original_parser = derive_iv57, source_self_check, strict_json
    def invoke(args, source=""):
        sys.argv, sys.stdin = ["iv57.py", *args], io.StringIO(source)
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            status = run()
        return status, out.getvalue(), err.getvalue()
    def forbidden_check():
        raise AssertionError("Ordinary query called a self-check.")
    try:
        globals()["source_self_check"] = forbidden_check
        for source in ("{", "{} {}", '{"beta":0,"beta":1}', "NaN", "Infinity", "-Infinity",
                       "1" * 5000, "null", "[]", "true", "{}"):
            code, output, error = invoke([source])
            assert code == 0 and not error
            assert tuple(json.loads(output)) == ("status", "code", "reason")
            assert json.loads(output)["status"] == "unavailable"
        code, output, error = invoke(["-"], '{"policyA":-9,"policyB":-2,"referenceA":-2,"referenceB":-2,"preferred":0,"beta":1e999}')
        assert code == 0 and not error
        assert json.loads(output) == dict(status="unavailable", code="NONFINITE", reason="beta must be an actual finite number.")
        for args in (["{}", "{}"], ["--unknown"], ["--self-check", "{}"]):
            code, output, error = invoke(args)
            assert code == 2 and not output and "Usage:" in error
        # Valid default/replacement/stdin return complete roots without checks.
        for args, source in (([], ""), ([json.dumps(dict(DEFAULT_IV57))], ""),
                             (["-"], '{"policyA":-2,"policyB":-2,"referenceA":-2,"referenceB":-2,"preferred":-0,"beta":-0}')):
            code, output, error = invoke(args, source)
            record = json.loads(output)
            assert code == 0 and not error and record["status"] == "defined"
            assert tuple(record) == ("status", "outputs", "steps", "tensors", "texts")
            assert len(record["steps"]) == 18 and len(record["outputs"]) == 87
        parsed = strict_json('{"beta":-0}')
        _same_words([parsed["beta"]], [-0.0])
        seen = []
        def capture(value):
            seen.append(value)
            return dict(status="unavailable", code="INVALID_INPUT", reason="capture only")
        globals()["derive_iv57"] = capture
        invoke([])
        invoke(["-"], '{"beta":-0}')
        assert seen[0] == dict(DEFAULT_IV57) and tuple(seen[1]) == ("beta",)
        _same_words([seen[1]["beta"]], [-0.0])
        for sentinel in (ValueError("semantic sentinel"), json.JSONDecodeError("semantic JSON class", "", 0),
                         MemoryError("resource sentinel")):
            def broken(_value):
                raise sentinel
            globals()["derive_iv57"] = broken
            try:
                invoke([])
            except type(sentinel) as fault:
                assert fault is sentinel
            else:
                raise AssertionError("Unknown semantic/resource exception was swallowed.")
        for sentinel in (TypeError("parser programmer sentinel"), MemoryError("parser resource sentinel")):
            def broken_parser(_source):
                raise sentinel
            globals()["strict_json"] = broken_parser
            try:
                invoke(["{}"])
            except type(sentinel) as fault:
                assert fault is sentinel
            else:
                raise AssertionError("Unknown parser exception was swallowed.")
        # Even a KNOWN fault injected into the explicit check must escape run().
        for sentinel in (NumericalFault("NONFINITE", "check sentinel"), AssertionError("check assertion")):
            def broken_check():
                raise sentinel
            globals()["source_self_check"] = broken_check
            try:
                invoke(["--self-check"])
            except type(sentinel) as fault:
                assert fault is sentinel
            else:
                raise AssertionError("Explicit self-check failure was swallowed.")
    finally:
        globals()["derive_iv57"], globals()["source_self_check"], globals()["strict_json"] = original_derive, original_check, original_parser
        sys.argv, sys.stdin = saved_argv, saved_stdin


def source_self_check():
    """Only explicit dispatch reaches these checks; no public acceptance claim."""
    if not __debug__:
        raise RuntimeError("Explicit source checks require assertions enabled.")
    check_raw_guards()
    check_trace_guards()
    check_hand_cases_and_signed_zero()
    check_native_schedule_and_trace()
    check_public_helper_and_serialization()
    check_public_root_and_native_schedule()
    check_public_faults_and_unknown_errors()
    check_cli_boundary_and_check_isolation()


if __name__ == "__main__":
    raise SystemExit(run())
