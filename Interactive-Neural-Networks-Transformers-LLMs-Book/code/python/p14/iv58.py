"""IV58 canonical public root, strict CLI and explicit checks; all checks UNRUN.

Exactly one adjacent project helper is loaded by its file-relative identity.
Ordinary imports and queries call no checks.
"""
import importlib.util
import json
from pathlib import Path
import sys

_HELPER_PATH = Path(__file__).resolve().with_name("rubric_reference.py")
_SPEC = importlib.util.spec_from_file_location("iv58_rubric_reference", _HELPER_PATH)
if _SPEC is None or _SPEC.loader is None:
    raise ImportError("Cannot load the adjacent IV58 rubric helper.")
_reference = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_reference)
DEFAULT_IV58 = _reference.DEFAULT_IV58
NumericalFault = _reference.NumericalFault
rubric_state = _reference.rubric_state


class ParseFault(ValueError):
    """Only known JSON syntax/carrier faults enter the CLI parse-fault branch."""


def strict_json(source):
    """Full replacement JSON; reject duplicates/nonfinite tokens, preserve -0."""
    def pairs(entries):
        saved = {}
        for key, value in entries:
            if key in saved:
                raise ParseFault("Duplicate JSON object key.")
            saved[key] = value
        return saved

    def constant(_token):
        raise ParseFault("Nonfinite JSON constant.")

    def integer(token):
        if token == "-0":
            return -0.0
        try:
            return int(token)
        except ValueError as fault:
            raise ParseFault("JSON integer exceeds the supported parser size.") from fault

    def floating(token):
        value = float(token)
        if not _reference.math.isfinite(value):
            raise ParseFault("Nonfinite JSON number.")
        return value

    try:
        return json.loads(source, object_pairs_hook=pairs,
                          parse_constant=constant, parse_int=integer, parse_float=floating)
    except json.JSONDecodeError as fault:
        raise ParseFault(str(fault)) from fault


def run():
    """Stable zero-argument CLI; explicit check failures escape all fault catches."""
    args = sys.argv[1:]
    if args == ["--self-check"]:
        source_self_check()
        print("IV58 explicit checks completed.")
        return 0
    if len(args) > 1 or (args and args[0].startswith("--")):
        print("Usage: iv58.py [JSON|-|--self-check]", file=sys.stderr)
        return 2
    if not args:
        value = dict(DEFAULT_IV58)
    else:
        source = sys.stdin.read() if args[0] == "-" else args[0]
        try:
            value = strict_json(source)
        except ParseFault as fault:
            print(json.dumps(dict(status="unavailable", code="INVALID_INPUT", reason=str(fault)), allow_nan=False))
            return 0
    print(json.dumps(derive_iv58(value), allow_nan=False))
    return 0


def _evaluate(value=None, prefix="check", trace=None):
    observer = _reference._operand_trace() if trace is None else trace
    result = _reference._evaluate_rubric_mechanics(
        dict(DEFAULT_IV58) if value is None else value, observer, prefix)
    return result, observer


def _same_words(actual, expected):
    assert len(actual) == len(expected)
    assert all(type(value) is float for value in actual)
    assert all(_reference._word(a) == _reference._word(b) for a, b in zip(actual, expected))


def _expect_fault(code, operation, *args):
    try:
        operation(*args)
    except NumericalFault as fault:
        assert fault.code == code
    else:
        raise AssertionError(f"Expected known fault {code}.")


def check_raw_guards():
    raw = dict(DEFAULT_IV58)
    _same_words(list(rubric_state(raw).values()), list(DEFAULT_IV58.values()))
    for key in _reference.RAW_KEYS:
        for bad in (True, False, None, "0", float("nan"), float("inf"), -float("inf")):
            _expect_fault("NONFINITE", rubric_state, dict(raw, **{key: bad}))
        _expect_fault("INVALID_INPUT", rubric_state, {k: v for k, v in raw.items() if k != key})
        _expect_fault("INVALID_INPUT", rubric_state, dict(raw, **{key: 10 ** 1000}))
        _expect_fault("INVALID_INPUT", rubric_state, dict(raw, **{key: -(10 ** 1000)}))
        saved = rubric_state(dict(raw, **{key: -0.0}))
        _same_words([saved[key]], [-0.0])
    for key in _reference.RAW_KEYS[:8]:
        for bad in (-1, 3, 0.5):
            _expect_fault("INVALID_INPUT", rubric_state, dict(raw, **{key: bad}))
    for key, bad in (("w", -0.01), ("w", 1.01), ("tau", -0.01), ("tau", 2.01)):
        _expect_fault("INVALID_INPUT", rubric_state, dict(raw, **{key: bad}))
    _expect_fault("NONFINITE", rubric_state, dict(raw, scoreA00=3.0, tau=float("nan")))
    _expect_fault("NONFINITE", _reference._evaluate_rubric_mechanics,
                  dict(raw, tau=float("nan")), _reference._operand_trace(), "bad\n")
    for value in (None, [], dict(raw, extra=0.0), dict(raw, **{"other": 0.0})):
        _expect_fault("INVALID_INPUT", rubric_state, value)
    class DictSubclass(dict):
        def __getitem__(self, key):
            raise AssertionError("A rejected mapping must not be read.")
    _expect_fault("INVALID_INPUT", rubric_state, DictSubclass(raw))
    for w in (0.0, 1.0):
        for key in _reference.RAW_KEYS[:8]:
            _expect_fault("INVALID_INPUT", rubric_state, dict(raw, w=w, **{key: 3.0}))
    for prefix in ("", "1bad", "bad-name", "bad\n", "é", None):
        _expect_fault("INVALID_INPUT", _reference._evaluate_rubric_mechanics,
                      raw, _reference._operand_trace(), prefix)
    for prefix in ("rubric", "v3Plus", "v3Minus", "A_09"):
        _evaluate(prefix=prefix)


def check_observer_guards_and_identity():
    trace = _reference._operand_trace()
    inputs, outputs = dict(zero=-0.0), dict(flag=1)
    trace.add("one", inputs, outputs)
    inputs["zero"], outputs["flag"] = 2.0, 0
    _same_words([trace.steps[0]["inputs"]["zero"]], [-0.0])
    assert trace.steps[0]["outputs"] == dict(flag=1)
    _expect_fault("INVALID_INPUT", trace.add, "one", dict(x=float("nan")), {})
    _expect_fault("NONFINITE", trace.add, "two", {}, dict(x=float("nan")))
    assert len(trace.steps) == 1
    full = _reference._operand_trace()
    for index in range(512):
        full.add(f"frame{index}", {}, {})
    _expect_fault("NONFINITE", full.add, "overflow", {}, dict(x=float("inf")))
    _expect_fault("UNSUPPORTED_SIZE", full.add, "overflow", {}, {})
    _expect_fault("INVALID_INPUT", full.add, "frame0", dict(x=float("nan")), {})
    assert len(full.steps) == 512
    class Observer:
        def __init__(self):
            self.steps = []
        def add(self, identifier, inputs, outputs):
            self.steps.append(dict(id=identifier, inputs=inputs.copy(), outputs=outputs.copy()))
    captured, structural = _evaluate(trace=Observer())
    assert captured["ranks"] == [1, -1, 1]
    assert structural.steps[0]["id"] == "check_raw"
    for fault in (RuntimeError("unknown observer error"), NumericalFault("OTHER", "observer semantic identity")):
        class BrokenObserver:
            def add(self, identifier, inputs, outputs):
                raise fault
        try:
            _evaluate(trace=BrokenObserver())
        except Exception as caught:
            assert caught is fault
        else:
            raise AssertionError("Observer exception identity was lost.")


def check_hand_cases_and_storage():
    captured, trace = _evaluate()
    _same_words(captured["products"], [1.5, 0.0, 0.75, 0.5, 0.0, 0.5, 1.5, 0.25])
    _same_words(captured["scores"], [1.5, 1.25, 0.5, 1.75])
    _same_words(captured["means"], [1.375, 1.125])
    _same_words(captured["criterion_means"], [1.5, 1.0, 1.0, 1.5])
    _same_words(captured["criterion_difference"], [1.0, -2.0, -2.0, 1.0])
    _same_words(captured["criterion_disagreement"], [1.0, 2.0, 2.0, 1.0])
    _same_words(captured["aggregate_difference"], [0.25, -1.25])
    _same_words(captured["aggregate_disagreement"], [0.25, 1.25])
    _same_words(captured["weight_gradient"], [2.0, -1.0, -2.0, 1.0, 0.5, -0.5])
    assert captured["ranks"] == [1, -1, 1] and captured["category"] == 1
    assert captured["passes"] == [1, 1, 0, 1, 1, 0]
    by_id = {frame["id"]: frame for frame in trace.steps}
    assert by_id["check_rank_annotator0"]["inputs"] == dict(scoreA=1.5, scoreB=0.5)
    assert by_id["check_pass_A1"]["inputs"] == dict(score=1.25, tau=1.25)
    assert by_id["check_annotatorAgreementCategory"]["inputs"] == dict(annotator0Rank=1, annotator1Rank=-1)
    for w, means, ranks, category in ((0.25, [1.125, 1.375], [-1, 1, -1], 1),
                                      (0.5, [1.25, 1.25], [0, 0, 0], 0),
                                      (0.0, [1.0, 1.5], [-1, 1, -1], 1),
                                      (1.0, [1.5, 1.0], [1, -1, 1], 1)):
        result, _ = _evaluate(dict(DEFAULT_IV58, w=w))
        _same_words(result["means"], means)
        assert result["ranks"] == ranks and result["category"] == category
        if w == 0.5:
            assert result["passes"][4:] == [1, 1]
    for tau, flags in ((0.0, [1, 1]), (2.0, [0, 0]), (1.125, [1, 1]), (1.375, [1, 0])):
        result, _ = _evaluate(dict(DEFAULT_IV58, tau=tau))
        assert result["passes"][4:] == flags
        _same_words(result["means"], captured["means"])
    one_tie = dict.fromkeys(_reference.RAW_KEYS, 0.0)
    one_tie.update(w=0.75, tau=1.25, scoreA10=2.0)
    result, _ = _evaluate(one_tie)
    assert result["ranks"] == [0, 1, 1] and result["category"] == 2
    same_strict = dict(DEFAULT_IV58)
    for key in _reference.RAW_KEYS[:8]:
        same_strict[key] = 2.0 if key.startswith("scoreA") else 0.0
    result, _ = _evaluate(same_strict)
    assert result["ranks"] == [1, 1, 1] and result["category"] == 3
    all_zero = dict.fromkeys(_reference.RAW_KEYS, -0.0)
    result, negative_trace = _evaluate(all_zero)
    _same_words(list(result["state"].values()), [-0.0] * 10)
    _same_words(result["products"], [0.0, -0.0] * 4)
    _same_words(result["scores"], [0.0] * 4)
    _same_words(result["criterion_disagreement"], [0.0] * 4)
    _same_words(list(negative_trace.steps[0]["outputs"].values()), [-0.0] * 10)
    storage = _reference._storage(result)
    assert storage["raw"].dtype.name == "float64"
    assert storage["products"].shape == (2, 2, 2)
    assert storage["scores"].shape == (2, 2)
    assert storage["criterion_means"].shape == (2, 2)
    assert storage["ranks"].dtype.name == "int32"
    assert storage["passes"].dtype.name == "int32"
    _same_words(storage["raw"].tolist(), [-0.0] * 10)
    result["state"]["scoreA00"] = 2.0
    _same_words(storage["raw"].tolist(), [-0.0] * 10)


def check_rounding_counterexamples_and_score_sensitivity():
    raw = dict(DEFAULT_IV58, w=float.fromhex("0x1.0000000000003p-3"))
    result, _ = _evaluate(raw)
    _same_words([result["complement"]], [float.fromhex("0x1.bffffffffffffp-1")])
    _same_words([result["scores"][1]], [float.fromhex("0x1.dffffffffffffp+0")])
    assert _reference._word(result["scores"][1]) != _reference._word(2.0 - raw["w"])
    result, _ = _evaluate(dict(DEFAULT_IV58, w=float.fromhex("0x1.fffffffffffffp-2")))
    _same_words([result["complement"]], [0.5])
    _same_words(result["scores"], [float.fromhex("0x1.fffffffffffffp-1"), 1.5, 1.0, 1.5])
    _same_words(result["means"], [1.25, 1.25])
    assert result["ranks"] == [-1, 0, 0] and result["category"] == 2
    center, _ = _evaluate()
    plus, _ = _evaluate(dict(DEFAULT_IV58, w=769.0 / 1024.0), prefix="v3Plus")
    minus, _ = _evaluate(dict(DEFAULT_IV58, w=767.0 / 1024.0), prefix="v3Minus")
    _same_words(plus["scores"], [1538.0 / 1024.0, 1279.0 / 1024.0, 510.0 / 1024.0, 1793.0 / 1024.0])
    _same_words(minus["scores"], [1534.0 / 1024.0, 1281.0 / 1024.0, 514.0 / 1024.0, 1791.0 / 1024.0])
    _same_words(plus["means"], [2817.0 / 2048.0, 2303.0 / 2048.0])
    _same_words(minus["means"], [2815.0 / 2048.0, 2305.0 / 2048.0])
    for key in _reference.RAW_KEYS:
        if key != "w":
            _same_words([plus["state"][key], minus["state"][key]], [center["state"][key]] * 2)
    denominator = 2.0 * (1.0 / 1024.0)
    quotient = [(a - b) / denominator for a, b in zip(
        plus["scores"] + plus["means"], minus["scores"] + minus["means"])]
    _same_words(quotient, [2.0, -1.0, -2.0, 1.0, 0.5, -0.5])
    _same_words(quotient, center["weight_gradient"])
    assert (plus["passes"][1], minus["passes"][1], center["passes"][1]) == (0, 1, 1)
    # Mechanism check only: no full public central/endpoint packet verdict here.


def check_cli_boundary_and_check_isolation():
    import contextlib
    import io
    for source in ('{"w":0,"w":1}', "NaN", "Infinity", "-Infinity", "1e9999", "-1e9999", "{", "{} trailing"):
        try:
            strict_json(source)
        except ParseFault:
            pass
        else:
            raise AssertionError("Malformed/ambiguous JSON was accepted.")
    _same_words(list(strict_json('{"score":-0,"weight":-0.0}').values()), [-0.0, -0.0])
    assert strict_json("1") == 1 and strict_json("null") is None
    old_argv, old_stdin = sys.argv, sys.stdin
    old_derive, old_check, old_parser = derive_iv58, source_self_check, strict_json
    calls = []
    def fake_derive(value):
        calls.append(value)
        return dict(captured=value)
    def bomb():
        raise AssertionError("Ordinary CLI must not run checks.")
    try:
        globals()["derive_iv58"], globals()["source_self_check"] = fake_derive, bomb
        for args, stdin, expected in (([], "", dict(DEFAULT_IV58)),
                                      (["{}"], "", {}), (["-"], "{\"w\":-0}", {"w": -0.0})):
            sys.argv, sys.stdin = ["iv58.py", *args], io.StringIO(stdin)
            with contextlib.redirect_stdout(io.StringIO()):
                assert run() == 0
            assert calls[-1] == expected
            if args == ["-"]:
                _same_words([calls[-1]["w"]], [-0.0])
        for args in (["--bad"], ["{}", "{}"], ["--self-check", "{}"]):
            sys.argv = ["iv58.py", *args]
            with contextlib.redirect_stderr(io.StringIO()):
                assert run() == 2
        sys.argv = ["iv58.py", "{"]
        out = io.StringIO()
        before = len(calls)
        with contextlib.redirect_stdout(out):
            assert run() == 0
        assert len(calls) == before
        assert json.loads(out.getvalue())["code"] == "INVALID_INPUT"
        for fault in (RuntimeError("unknown derive"), NumericalFault("OTHER", "uncaught semantic")):
            def broken_derive(value):
                raise fault
            globals()["derive_iv58"] = broken_derive
            sys.argv = ["iv58.py", "{}"]
            try:
                run()
            except Exception as caught:
                assert caught is fault
            else:
                raise AssertionError("Unknown derive exception was swallowed.")
        parser_fault = RuntimeError("unknown parser")
        def broken_parser(source):
            raise parser_fault
        globals()["strict_json"] = broken_parser
        try:
            run()
        except RuntimeError as caught:
            assert caught is parser_fault
        else:
            raise AssertionError("Unknown parser exception was swallowed.")
        sys.argv = ["iv58.py", "--self-check"]
        try:
            run()
        except AssertionError as caught:
            assert str(caught) == "Ordinary CLI must not run checks."
        else:
            raise AssertionError("Explicit check failure was swallowed.")
    finally:
        globals()["derive_iv58"], globals()["source_self_check"], globals()["strict_json"] = old_derive, old_check, old_parser
        sys.argv, sys.stdin = old_argv, old_stdin
    fault = derive_iv58({})
    assert list(fault) == ["status", "code", "reason"] and fault["status"] == "unavailable"
    assert derive_iv58(dict(DEFAULT_IV58))["status"] == "defined"

def source_self_check():
    """Explicit dispatch only. No imports/helpers/queries call any check node."""
    if not __debug__:
        raise RuntimeError("Explicit source checks require assertions enabled.")
    check_raw_guards()
    check_observer_guards_and_identity()
    check_hand_cases_and_storage()
    check_rounding_counterexamples_and_score_sensitivity()
    check_cli_boundary_and_check_isolation()
    check_public_binding()
    check_public_observer_and_once_capture()
    check_public_endpoints()
    check_query_isolation_and_parser_identity()




rubric_trace = _reference.rubric_trace
evaluate_rubric = _reference.evaluate_rubric


def derive_iv58(value):
    """Complete adopted root; only known numerical faults become unavailable."""
    try:
        raw = rubric_state(value)
        trace = rubric_trace()
        trace.add("setup", "Set up two authored responses and a fictional rating matrix",
            "raw=[scoreA00,scoreA01,scoreA10,scoreA11,scoreB00,scoreB01,scoreB10,scoreB11,w,tau]; responses=2; annotators=2; criteria=2",
            "The same short-break prompt and responses as IV57 receive invented clarity and context-fit ratings from two fictional annotators. Keep every raw numeric word, then evaluate the rubric without running or updating a model.",
            raw, dict(raw, responseCount=2, annotatorCount=2, criterionCount=2, rawInputCount=10))
        evaluated = evaluate_rubric(raw, trace, "rubric")
        tensors = evaluated["tensors"]
        category = next(step["outputs"]["annotatorAgreementCategory"] for step in trace.steps
                        if step["id"] == "rubric_agreement")
        summaries = dict(meanScoreA=evaluated["means"][0], meanScoreB=evaluated["means"][1],
                         meanRank=evaluated["ranks"][2], annotatorAgreementCategory=category)
        work = dict(complementSubtractions=1, scoreMultiplications=8, scoreAdditions=4,
            responseMeanAdditions=2, responseMeanDivisions=2, criterionMeanAdditions=4, criterionMeanDivisions=4,
            rankDecisions=3, agreementClassifications=1, thresholdComparisons=6,
            criterionDifferenceSubtractions=4, criterionAbsoluteValues=4, aggregateDifferenceSubtractions=2, aggregateAbsoluteValues=2,
            weightGradientSubtractions=4, meanGradientAdditions=2, meanGradientDivisions=2,
            nativeElementaryCalls=0, modelRuns=0, optimizerSteps=0, frames=len(trace.steps) + 1, tensorCount=len(tensors))
        trace.add("finish", "Report saved response means, mean rank and annotator ranking category",
            "meanScoreA=means[0]; meanScoreB=means[1]; meanRank=ranks[2]; annotatorAgreementCategory=savedAgreementCategory",
            "All four summaries copy the complete saved evaluation. A mean rank is separate from agreement between the two annotators. Source counts describe the declared calculation, not measurements of hardware, reliability, training or safety.",
            dict(meanA=evaluated["means"][0], meanB=evaluated["means"][1], rank=evaluated["ranks"][2], savedAgreementCategory=category),
            dict(summaries, **work))
        category_labels = ["both tie", "opposite strict orders", "one tie and one strict order", "same strict order"]
        texts = dict(
            prompt="Suggest a short break",
            responseLabels=["A", "B"],
            responseTexts=["Stretch your arms for a moment", "Look away from your screen for a moment"],
            annotatorLabels=["Fictional annotator 0", "Fictional annotator 1"],
            criterionLabels=["Clarity", "Context fit"],
            contextPolicy="The prompt and both responses are authored examples shared with IV57. Eight editable integer ratings belong to two fictional annotators and two invented criteria. They are not observed model outputs, human-study data, probabilities or validated safety labels.",
            inputPolicy="Provide exactly ten own data fields on an ordinary or null-prototype object. Check all descriptors, then all ten actual finite numbers, then all eight integer score domains [0,2], w in [0,1] and tau in [0,2], in raw order. No coercion, clipping, accessors, partial defaults or skipped zero-weight criteria. Every numeric raw copy retains its word, including score, w and tau negative zeros.",
            shapePolicy="Raw ratings use response A/B, annotator0/1, criterion clarity/contextFit row-major order. Products are [Response=2,Annotator=2,ProductField=2]; weighted scores [Response=2,Annotator=2]; response means [Response=2]; criterion tables [Response=2,Criterion=2]. Three comparisons are annotator0,annotator1,mean. Six threshold and score-sensitivity targets are A0,A1,B0,B1,meanA,meanB. No token, batch, model or parameter axis is implied.",
            scorePolicy="Save complement=1-w once. For A0,A1,B0,B1, compute product0=w*score0, product1=complement*score1, then score=product0+product1, in that order. Both products execute at w zero or one. Reuse the actual complement and products; do not simplify a row or renormalize the weights.",
            meanPolicy="For A then B, add the two saved annotator scores and divide by positive two. Next, for A clarity,A context fit,B clarity,B context fit, add the two raw annotator ratings and divide by positive two. These criterion means are unweighted views of the same matrix; no second weighting or hidden mean is applied.",
            rankPolicy="Compare the actual stored A and B operands for annotator0,annotator1 and the response means: +1 means A higher,0 tie,-1 B higher. No epsilon or ideal-score gap replaces the comparison. Agreement category0 means both tie,1 opposite strict orders,2 one tie and one strict order,3 the same strict order. Only the two annotator ranks define that category; the mean rank remains separate.",
            thresholdPolicy="The six flags compare actual A0,A1,B0,B1,meanA,meanB scores against tau with inclusive >=. Equality passes. They describe this chosen rubric threshold, not truth, calibrated confidence or safety. No pass counts or rates are computed, and ranks and thresholds have no claimed derivative.",
            disagreementPolicy="For each response and criterion subtract raw annotator1 from raw annotator0, then take the absolute value. Separately subtract their saved weighted scores, then take that absolute value. Criterion differences can cancel during aggregation: a small aggregate disagreement need not mean agreement on clarity or context fit, and neither measure identifies a correct annotator.",
            gradientPolicy="Hold all eight rating words fixed. Four formal derivatives of the real affine scores with respect to w are score0-score1 in A0,A1,B0,B1 order. Add each response pair of saved derivatives and divide by positive two for meanA and meanB. These six sensitivities are not derivatives of binary64 rounding, integer rating choices, tau, ranks, pass flags or absolute-value kinks. No optimizer or model update is performed.",
            zeroPolicy="All ten raw numbers, state fields, operands and copies use WORD comparison, including score negative zero admitted by integer VALUE membership. Arithmetic keeps its actual signs: 1-(-0) gives positive one, multiplication and division can preserve negative zero, opposite-zero addition gives positive zero, and abs gives positive zero. Rank codes, flags, categories, counts and indices use VALUE. Display rounding or ordinary JSON conversion of -0 to0 cannot establish a word-preserving capture.",
            numericPolicy="Each stated arithmetic primitive is a separate finite binary64 round-to-nearest ties-to-even operation, with no contraction or reassociation. Save actual inputs and outputs once on both sides of each factory frame. Observers are trusted structurally, not branded. There are no exp, log, native elementary-function admission tolerances, hidden model calls or sampled observations. Display precision never feeds computation.",
            boundsPolicy="With admitted ratings0,1,2, the actual rounded complement lies in [0,1] and exact w+complement lies in [1-2^-54,1+2^-54], which rounds to1. Multiplication by2 is exact here, so monotonicity bounds every actual weighted score and mean in [0,2]. Criterion means lie in {0,0.5,1,1.5,2}, and disagreement magnitudes are at most2. These are bounds, not permission to replace literal operations or clamp an output.",
            counterexamplePolicy="For unchanged default ratings, let u=2^-55 and w=1/8+3u. The saved complement is7/8-4u, and actual A1 is15/8-8u, whereas simplifying to RN(2-w) gives15/8. At w=1/2-2^-54, the complement rounds to1/2: annotator0 ranks B, annotator1 ties and both means round to5/4. Real formulas alone therefore cannot determine binary64 ranks near a tie.",
            diagnosticPolicy="The prior score-only centered-difference claim is restricted to exactly all ten default raw words, w=3/4 and h=2^-10, for all six targets A0,A1,B0,B1,meanA,meanB together. Verify the whole actual central record first, then complete fresh v3Plus/v3Minus helper records, traces, tensors, nine unchanged raw words, actual endpoints and quotients before a zero verdict. Plus A1 fails tau while minus and central A1 pass, central at equality. This is a score sensitivity, never a decision gradient or a zero-budget claim for other states.",
            computePolicy="Counts describe the declared scalar graph, three rank decisions, one agreement classification and six threshold comparisons. Frames include setup and finish, and tensorCount includes every pure-helper tensor. There is no total tensor-count cap, native call, model run or optimizer step. Snapshot and alias storage copies are not arithmetic work or hardware measurements. No pass count is hidden in the interface.",
            limitsPolicy="The IV57 training objective and this rubric proxy are different quantities: rubric ratings are neither log-probabilities nor losses. A lower objective does not imply higher rubric scores or safer behavior. Changing weights can reverse a ranking without changing response text; choosing weights or thresholds after viewing examples can overfit this proxy, as in III35. Two invented responses and annotators are no held-out population, empirical agreement study or alignment guarantee. Mathematical record consistency does not authenticate physical execution or rubric validity.",
            provenance="Self-authored fixed prompt, two benign responses, fictional annotators, clarity/context-fit criteria and editable integer scores. The chapter evaluates a transparent rubric and its limits without running a model, measuring behavior, training or certifying safety. Runtime validation remains deferred under the FluxGeo hold.",
            rawFields=list(_reference.RAW_KEYS), responseKeys=["A", "B"], annotatorKeys=["0", "1"], criterionKeys=["clarity", "contextFit"],
            productFields=["product0", "product1"], comparisonKeys=["annotator0", "annotator1", "mean"],
            thresholdTargetKeys=["A0", "A1", "B0", "B1", "meanA", "meanB"], scoreTargetKeys=["A0", "A1", "B0", "B1", "meanA", "meanB"],
            rankLabels=["B (-1)", "Tie (0)", "A (+1)"], agreementCategoryLabels=category_labels,
            rankResults=["A" if rank == 1 else "B" if rank == -1 else "tie" for rank in evaluated["ranks"]],
            agreementCategory=category_labels[category], passResults=["pass" if flag == 1 else "fail" for flag in evaluated["passes"]],
            integerValuePolicy="Only rubric_Ranks and rubric_Passes use int32 precision0; all other tensors use float64 precision8 and every numeric cell is WORD, including all ten rubric_Raw cells. In trace operands, rank0/rank1 and finish rank/savedAgreementCategory are VALUE; every other helper input is WORD. Trace rank, pass, category, setup counts and finish work-count outputs are VALUE; all raw, arithmetic, gradient and mean-summary outputs are WORD. The four primary summaries are WORD,WORD,VALUE,VALUE. Aliases retain their source roles. Exact ordered keys, IDs, labels, equations, explanations, axes, provenance and text require structured/string equality.")
        outputs = summaries.copy()
        for step in trace.steps:
            for key, entry in step["outputs"].items():
                alias = f"{step['id']}_{key}"
                if alias in outputs:
                    raise RuntimeError("IV58 output aliases must be unique.")
                outputs[alias] = entry
        return _reference.deepcopy(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))
    except NumericalFault as fault:
        if fault.code not in ("INVALID_INPUT", "NONFINITE", "SHAPE_MISMATCH", "UNSUPPORTED_SIZE"):
            raise
        return dict(status="unavailable", code=fault.code, reason=str(fault))


def check_public_binding():
    raw = dict(DEFAULT_IV58)
    trace = rubric_trace()
    result = evaluate_rubric(raw, trace, "rubric")
    assert list(result) == ["state", "complement", "products", "scores", "means", "criterionMeans", "ranks", "passes",
        "criterionDifference", "criterionDisagreement", "aggregateDifference", "aggregateDisagreement", "weightGradient", "tensors"]
    ids = ["rubric_complement", *[f"rubric_score_{row}" for row in ("A0", "A1", "B0", "B1")],
        "rubric_mean_A", "rubric_mean_B", *[f"rubric_criterionMean_{key}" for key in ("A0", "A1", "B0", "B1")],
        "rubric_rank_0", "rubric_rank_1", "rubric_rank_2", "rubric_agreement",
        *[f"rubric_pass_{key}" for key in ("A0", "A1", "B0", "B1", "meanA", "meanB")],
        *[f"rubric_criterionDisagreement_{key}" for key in ("A0", "A1", "B0", "B1")],
        "rubric_aggregateDisagreement_A", "rubric_aggregateDisagreement_B",
        *[f"rubric_weightGradient_{row}" for row in ("A0", "A1", "B0", "B1")],
        "rubric_weightGradient_meanA", "rubric_weightGradient_meanB"]
    assert len(trace.steps) == 33 and [step["id"] for step in trace.steps] == ids
    assert sum(len(step["outputs"]) for step in trace.steps) == 55
    expected = (
        ("Raw", [10], ["RawField"], list(DEFAULT_IV58.values())),
        ("Complement", [1], ["ComplementField"], [0.25]),
        ("Products", [2, 2, 2], ["Response", "Annotator", "ProductField"], [1.5, 0.0, 0.75, 0.5, 0.0, 0.5, 1.5, 0.25]),
        ("Scores", [2, 2], ["Response", "Annotator"], [1.5, 1.25, 0.5, 1.75]),
        ("Means", [2], ["Response"], [1.375, 1.125]),
        ("CriterionMeans", [2, 2], ["Response", "Criterion"], [1.5, 1.0, 1.0, 1.5]),
        ("Ranks", [3], ["Comparison"], [1, -1, 1]),
        ("Passes", [6], ["ThresholdTarget"], [1, 1, 0, 1, 1, 0]),
        ("CriterionDifference", [2, 2], ["Response", "Criterion"], [1.0, -2.0, -2.0, 1.0]),
        ("CriterionDisagreement", [2, 2], ["Response", "Criterion"], [1.0, 2.0, 2.0, 1.0]),
        ("AggregateDifference", [2], ["Response"], [0.25, -1.25]),
        ("AggregateDisagreement", [2], ["Response"], [0.25, 1.25]),
        ("WeightGradient", [6], ["ScoreTarget"], [2.0, -1.0, -2.0, 1.0, 0.5, -0.5]))
    assert len(result["tensors"]) == 13 and sum(len(t["values"]) for t in result["tensors"]) == 56
    for tensor, (suffix, shape, axes, values) in zip(result["tensors"], expected):
        assert list(tensor) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
        assert tensor["id"] == f"rubric_{suffix}" and tensor["shape"] == shape and tensor["axes"] == axes
        discrete = suffix in ("Ranks", "Passes")
        assert tensor["dtype"] == ("int32" if discrete else "float64") and tensor["precision"] == (0 if discrete else 8)
        assert type(tensor["provenance"]) is str and tensor["provenance"]
        if discrete:
            assert tensor["values"] == values and all(type(v) is int for v in tensor["values"])
        else:
            _same_words(tensor["values"], values)
    for step in trace.steps:
        assert list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"]
        assert all(type(step[key]) is str and step[key] for key in ("id", "label", "equation", "explanation"))
    assert trace.steps[1]["inputs"] == dict(w=0.75, score0=2.0, complement=0.25, score1=0.0)
    assert trace.steps[1]["outputs"] == dict(product0=1.5, product1=0.0, score=1.5)
    assert trace.steps[1]["equation"] == "product0=w*score0; product1=complement*score1; score=product0+product1"
    assert trace.steps[14]["inputs"] == dict(rank0=1, rank1=-1)
    assert trace.steps[14]["outputs"] == dict(annotatorAgreementCategory=1)
    root = derive_iv58(raw)
    assert list(root) == ["status", "outputs", "steps", "tensors", "texts"] and root["status"] == "defined"
    assert len(root["steps"]) == 35 and [s["id"] for s in root["steps"]] == ["setup", *ids, "finish"]
    assert root["steps"][1:-1] == trace.steps and root["tensors"] == result["tensors"]
    outputs = root["outputs"]
    assert len(outputs) == 99 and list(outputs)[:4] == ["meanScoreA", "meanScoreB", "meanRank", "annotatorAgreementCategory"]
    _same_words([outputs["meanScoreA"], outputs["meanScoreB"]], [1.375, 1.125])
    assert (outputs["meanRank"], outputs["annotatorAgreementCategory"]) == (1, 1)
    aliases = []
    for step in root["steps"]:
        for key, value in step["outputs"].items():
            alias = f"{step['id']}_{key}"
            aliases.append(alias)
            assert type(outputs[alias]) is type(value)
            if type(value) is float:
                _same_words([outputs[alias]], [value])
            else:
                assert outputs[alias] == value
    assert list(outputs)[4:] == aliases and len(set(aliases)) == 95
    work_keys = ["complementSubtractions", "scoreMultiplications", "scoreAdditions", "responseMeanAdditions", "responseMeanDivisions",
        "criterionMeanAdditions", "criterionMeanDivisions", "rankDecisions", "agreementClassifications", "thresholdComparisons",
        "criterionDifferenceSubtractions", "criterionAbsoluteValues", "aggregateDifferenceSubtractions", "aggregateAbsoluteValues",
        "weightGradientSubtractions", "meanGradientAdditions", "meanGradientDivisions", "nativeElementaryCalls", "modelRuns", "optimizerSteps", "frames", "tensorCount"]
    assert list(root["steps"][-1]["outputs"])[4:] == work_keys
    assert [root["steps"][-1]["outputs"][key] for key in work_keys] == [1, 8, 4, 2, 2, 4, 4, 3, 1, 6, 4, 4, 2, 2, 4, 2, 2, 0, 0, 0, 35, 13]
    assert list(root["texts"]) == ["prompt", "responseLabels", "responseTexts", "annotatorLabels", "criterionLabels", "contextPolicy",
        "inputPolicy", "shapePolicy", "scorePolicy", "meanPolicy", "rankPolicy", "thresholdPolicy", "disagreementPolicy", "gradientPolicy",
        "zeroPolicy", "numericPolicy", "boundsPolicy", "counterexamplePolicy", "diagnosticPolicy", "computePolicy", "limitsPolicy", "provenance",
        "rawFields", "responseKeys", "annotatorKeys", "criterionKeys", "productFields", "comparisonKeys", "thresholdTargetKeys", "scoreTargetKeys",
        "rankLabels", "agreementCategoryLabels", "rankResults", "agreementCategory", "passResults", "integerValuePolicy"]
    assert root["texts"]["rankResults"] == ["A", "B", "A"] and root["texts"]["agreementCategory"] == "opposite strict orders"
    assert root["texts"]["passResults"] == ["pass", "pass", "fail", "pass", "pass", "fail"]
    assert root["texts"]["responseTexts"] == ["Stretch your arms for a moment", "Look away from your screen for a moment"]
    result["state"]["scoreA00"] = 0.0
    result["scores"][0] = 0.0
    result["tensors"][0]["values"][0] = 0.0
    raw["scoreA00"] = 0.0
    _same_words([trace.steps[1]["inputs"]["score0"], trace.steps[1]["outputs"]["score"], root["tensors"][0]["values"][0]], [2.0, 1.5, 2.0])
    for key in _reference.RAW_KEYS:
        negative = dict(DEFAULT_IV58, **{key: -0.0})
        public_trace = rubric_trace()
        public = evaluate_rubric(negative, public_trace, "rubric")
        negative_root = derive_iv58(negative)
        _same_words([public["state"][key], public["tensors"][0]["values"][_reference.RAW_KEYS.index(key)],
            negative_root["steps"][0]["inputs"][key], negative_root["steps"][0]["outputs"][key],
            negative_root["outputs"][f"setup_{key}"]], [-0.0] * 5)
    assert derive_iv58({}) == dict(status="unavailable", code="INVALID_INPUT",
        reason="state must have exactly scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11, w, tau as own fields.")


def check_public_observer_and_once_capture():
    trace = rubric_trace()
    inputs, outputs = dict(x=-0.0), dict(flag=1)
    trace.add("one", "label", "equation", "explanation", inputs, outputs)
    inputs["x"], outputs["flag"] = 2.0, 0
    _same_words([trace.steps[0]["inputs"]["x"]], [-0.0])
    assert trace.steps[0]["outputs"] == dict(flag=1)
    _expect_fault("INVALID_INPUT", trace.add, "one", "l", "e", "x", dict(x=float("nan")), {})
    _expect_fault("NONFINITE", trace.add, "two", "l", "e", "x", {}, dict(x=float("nan")))
    old_number = _reference._number
    reads = []
    def counted_number(value, label):
        reads.append(label)
        return old_number(value, label)
    try:
        _reference._number = counted_number
        trace.add("capture", "l", "e", "x", dict(a=-0.0), dict(b=1.0))
        assert reads == ["capture.inputs.a", "capture.outputs.b"]
        reads.clear()
        _expect_fault("INVALID_INPUT", trace.add, "capture", "l", "e", "x", dict(a=float("nan")), {})
        assert reads == []
    finally:
        _reference._number = old_number
    full = rubric_trace()
    for i in range(512):
        full.add(f"frame{i}", "l", "e", "x", {}, {})
    _expect_fault("NONFINITE", full.add, "overflow", "l", "e", "x", {}, dict(x=float("inf")))
    _expect_fault("UNSUPPORTED_SIZE", full.add, "overflow", "l", "e", "x", {}, {})
    _expect_fault("INVALID_INPUT", full.add, "frame0", "l", "e", "x", dict(x=float("nan")), {})
    assert len(full.steps) == 512
    for prefix in ("", "é", "1bad", "bad\n", "bad-name", None):
        _expect_fault("INVALID_INPUT", evaluate_rubric, dict(DEFAULT_IV58), rubric_trace(), prefix)
    _expect_fault("NONFINITE", evaluate_rubric, dict(DEFAULT_IV58, scoreA00=3.0, tau=float("nan")), rubric_trace(), "bad\n")
    raw = dict(DEFAULT_IV58)
    class Observer:
        def __init__(self):
            self.steps = []
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            self.steps.append(dict(id=identifier, label=label, equation=equation, explanation=explanation,
                                   inputs=inputs.copy(), outputs=outputs.copy()))
            raw["scoreA00"] = 0.0
            inputs.clear()
            outputs.clear()
    observer = Observer()
    result = evaluate_rubric(raw, observer, "external")
    assert len(observer.steps) == 33 and observer.steps[14]["id"] == "external_agreement"
    _same_words(result["scores"], [1.5, 1.25, 0.5, 1.75])
    _same_words([result["state"]["scoreA00"]], [2.0])
    for fault in (RuntimeError("public observer"), NumericalFault("OTHER", "unknown semantic"), MemoryError("resource")):
        class BrokenObserver:
            def add(self, identifier, label, equation, explanation, inputs, outputs):
                raise fault
        try:
            evaluate_rubric(dict(DEFAULT_IV58), BrokenObserver(), "external")
        except Exception as caught:
            assert caught is fault
        else:
            raise AssertionError("Public observer exception identity was lost.")
    old = globals()["evaluate_rubric"]
    try:
        for fault in (NumericalFault("OTHER", "unknown semantic"), RuntimeError("programmer"), MemoryError("resource")):
            def broken(value, trace, prefix):
                raise fault
            globals()["evaluate_rubric"] = broken
            try:
                derive_iv58(dict(DEFAULT_IV58))
            except Exception as caught:
                assert caught is fault
            else:
                raise AssertionError("Unknown root exception was swallowed.")
    finally:
        globals()["evaluate_rubric"] = old


def check_public_endpoints():
    center_trace = rubric_trace()
    center = evaluate_rubric(dict(DEFAULT_IV58), center_trace, "rubric")
    central_root = derive_iv58(dict(DEFAULT_IV58))
    endpoints = []
    for prefix, w, scores, means, flag in (
        ("v3Plus", 769.0 / 1024.0, [1538.0 / 1024.0, 1279.0 / 1024.0, 510.0 / 1024.0, 1793.0 / 1024.0], [2817.0 / 2048.0, 2303.0 / 2048.0], 0),
        ("v3Minus", 767.0 / 1024.0, [1534.0 / 1024.0, 1281.0 / 1024.0, 514.0 / 1024.0, 1791.0 / 1024.0], [2815.0 / 2048.0, 2305.0 / 2048.0], 1)):
        raw = dict(DEFAULT_IV58, w=w)
        trace = rubric_trace()
        endpoint = evaluate_rubric(raw, trace, prefix)
        root = derive_iv58(raw)
        assert len(endpoint) == 14 and len(trace.steps) == 33 and len(root["steps"]) == 35
        assert len(endpoint["tensors"]) == 13 and len(root["outputs"]) == 99 and len(root["texts"]) == 36
        _same_words(endpoint["scores"], scores)
        _same_words(endpoint["means"], means)
        _same_words(endpoint["weightGradient"], [2.0, -1.0, -2.0, 1.0, 0.5, -0.5])
        assert endpoint["passes"][1] == flag and root["outputs"]["rubric_pass_A1_pass"] == flag
        for key in _reference.RAW_KEYS:
            _same_words([endpoint["state"][key]], [raw[key]])
            if key != "w":
                _same_words([endpoint["state"][key]], [center["state"][key]])
        for actual, central_step, root_step in zip(trace.steps, center_trace.steps, root["steps"][1:-1]):
            suffix = actual["id"][len(prefix):]
            assert central_step["id"] == root_step["id"] == f"rubric{suffix}"
            assert list(actual) == list(central_step) == list(root_step)
            for key in ("label", "equation", "explanation"):
                assert actual[key] == central_step[key] == root_step[key]
            assert actual["inputs"] == root_step["inputs"] and actual["outputs"] == root_step["outputs"]
        for actual, central_tensor, root_tensor in zip(endpoint["tensors"], center["tensors"], root["tensors"]):
            assert actual["id"][len(prefix):] == central_tensor["id"][6:] == root_tensor["id"][6:]
            for key in ("shape", "axes", "dtype", "provenance", "precision"):
                assert actual[key] == central_tensor[key] == root_tensor[key]
            if actual["dtype"] == "float64":
                _same_words(actual["values"], root_tensor["values"])
            else:
                assert actual["values"] == root_tensor["values"]
        for key, text in root["texts"].items():
            if key not in ("rankResults", "agreementCategory", "passResults"):
                assert text == central_root["texts"][key]
        endpoints.append(endpoint)
    denominator = 2.0 * (1.0 / 1024.0)
    quotient = [(a - b) / denominator for a, b in zip(endpoints[0]["scores"] + endpoints[0]["means"],
                                                     endpoints[1]["scores"] + endpoints[1]["means"])]
    _same_words(quotient, center["weightGradient"])
    assert center["passes"][1] == 1
    # Self-check of actual full sources, not an independent packet verdict.




def check_query_isolation_and_parser_identity():
    import contextlib
    import io
    names = ("source_self_check", "check_raw_guards", "check_observer_guards_and_identity", "check_hand_cases_and_storage",
        "check_rounding_counterexamples_and_score_sensitivity", "check_cli_boundary_and_check_isolation", "check_public_binding",
        "check_public_observer_and_once_capture", "check_public_endpoints", "check_query_isolation_and_parser_identity")
    saved = {name: globals()[name] for name in names}
    argv, stdin = sys.argv, sys.stdin
    marker = NumericalFault("OTHER", "check invocation escaped")
    def forbidden():
        raise marker
    try:
        for name in names:
            globals()[name] = forbidden
        assert evaluate_rubric(dict(DEFAULT_IV58), rubric_trace(), "noChecks")["ranks"] == [1, -1, 1]
        assert derive_iv58(dict(DEFAULT_IV58))["status"] == "defined"
        assert derive_iv58({})["status"] == "unavailable"
        for args, source, status in (([], "", "defined"), ([json.dumps(dict(DEFAULT_IV58))], "", "defined"),
                                      (["-"], json.dumps(dict(DEFAULT_IV58)), "defined"), (["{}"], "", "unavailable"),
                                      (["{"], "", "unavailable"), (["NaN"], "", "unavailable"),
                                      (["1e9999"], "", "unavailable"), (["{" + '"w":0,"w":1' + "}"], "", "unavailable")):
            sys.argv, sys.stdin = ["iv58.py", *args], io.StringIO(source)
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                assert run() == 0
            assert json.loads(out.getvalue())["status"] == status
        sys.argv = ["iv58.py", "--self-check"]
        try:
            run()
        except NumericalFault as caught:
            assert caught is marker
        else:
            raise AssertionError("Explicit semantic check failure was caught as an input fault.")
    finally:
        globals().update(saved)
        sys.argv, sys.stdin = argv, stdin
    old_int = globals().get("int")
    had_int = "int" in globals()
    try:
        for fault in (ValueError("digit limit"), RuntimeError("parser programmer"), MemoryError("parser resource")):
            def integer_failure(token):
                raise fault
            globals()["int"] = integer_failure
            try:
                strict_json("1")
            except ParseFault as caught:
                assert type(fault) is ValueError and caught.__cause__ is fault
                assert str(caught) == "JSON integer exceeds the supported parser size."
            except Exception as caught:
                assert type(fault) is not ValueError and caught is fault
            else:
                raise AssertionError("Parser boundary failed to preserve exception identity.")
        _same_words([strict_json("-0")], [-0.0])
    finally:
        if had_int:
            globals()["int"] = old_int
        else:
            globals().pop("int", None)
    assert derive_iv58(dict(DEFAULT_IV58, scoreA00=10 ** 1000))["code"] == "INVALID_INPUT"


if __name__ == "__main__":
    raise SystemExit(run())
