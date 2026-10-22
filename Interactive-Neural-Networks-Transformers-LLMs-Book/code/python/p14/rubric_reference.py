"""IV58 canonical scalar mechanisms and adopted public binding; checks UNRUN.

No project imports. Python floats evaluate the literal graph; NumPy only stores
copies. Independent FIRST operands/results supply the complete public record.
"""
from copy import deepcopy
import math
import re
import struct
from types import MappingProxyType

import numpy as np

RAW_KEYS = ("scoreA00", "scoreA01", "scoreA10", "scoreA11",
            "scoreB00", "scoreB01", "scoreB10", "scoreB11", "w", "tau")
DEFAULT_IV58 = MappingProxyType(dict(zip(RAW_KEYS,
    (2.0, 0.0, 1.0, 2.0, 0.0, 2.0, 2.0, 1.0, 0.75, 1.25))))


class NumericalFault(ValueError):
    """Known semantic input fault; unknown exceptions retain their identity."""

    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def _number(value, label):
    # All finite integer magnitudes reach domain admission before float conversion.
    if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    return value


def _word(value):
    return struct.pack(">d", value)


def rubric_state(value):
    """Snapshot an exact dict, check ALL finite inputs, THEN domains, THEN floats.

    Python's exact dict carrier has no property descriptors/getters. Subclasses,
    mappings and custom keys are rejected before field access. No partial merge.
    """
    if type(value) is not dict:
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    if len(value) != 10 or any(type(key) is not str for key in value) or set(value) != set(RAW_KEYS):
        raise NumericalFault("INVALID_INPUT", "state must have exactly scoreA00, scoreA01, scoreA10, scoreA11, scoreB00, scoreB01, scoreB10, scoreB11, w, tau as own fields.")
    saved = {key: value[key] for key in RAW_KEYS}
    for key in RAW_KEYS:
        _number(saved[key], key)
    for key in RAW_KEYS[:8]:
        if saved[key] not in (0, 1, 2):
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer between 0 and 2.")
    if not 0 <= saved["w"] <= 1:
        raise NumericalFault("INVALID_INPUT", "w must be between 0 and 1.")
    if not 0 <= saved["tau"] <= 2:
        raise NumericalFault("INVALID_INPUT", "tau must be between 0 and 2.")
    # Score admission is VALUE; every raw/operand/storage copy remains WORD.
    return {key: float(saved[key]) for key in RAW_KEYS}


def _numeric_record(value, label):
    if type(value) is not dict or any(type(key) is not str for key in value):
        raise NumericalFault("INVALID_INPUT", f"{label} must be a plain numeric record.")
    saved = value.copy()
    for key, number in saved.items():
        _number(number, f"{label}.{key}")
    for key, number in saved.items():
        if not -float.fromhex("0x1.fffffffffffffp+1023") <= number <= float.fromhex("0x1.fffffffffffffp+1023"):
            raise NumericalFault("NONFINITE", f"{label}.{key} must be an actual finite number.")
    return saved


class _OperandTrace:
    """Independent FIRST operand frames, not the adopted six-field public steps."""

    def __init__(self):
        self.steps = []
        self._ids = set()

    def add(self, identifier, inputs, outputs):
        if type(identifier) is not str or not identifier or identifier in self._ids:
            raise NumericalFault("INVALID_INPUT", "Trace IDs must be nonempty and unique.")
        captured_inputs = _numeric_record(inputs, f"{identifier}.inputs")
        captured_outputs = _numeric_record(outputs, f"{identifier}.outputs")
        if len(self.steps) >= 512:
            raise NumericalFault("UNSUPPORTED_SIZE", "At most 512 operations are supported.")
        self.steps.append(deepcopy(dict(id=identifier, inputs=captured_inputs,
                                        outputs=captured_outputs)))
        self._ids.add(identifier)


def _operand_trace():
    return _OperandTrace()


def _evaluate_rubric_mechanics(value, trace, prefix):
    """Independent scalar graph; a trusted structural observer receives evidence.

    Every primitive is performed once, then checked and saved before observation.
    Prefix admission follows the complete raw guard sequence. No issuer brand.
    """
    state = rubric_state(value)
    if type(prefix) is not str or re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", prefix, flags=re.ASCII) is None:
        raise NumericalFault("INVALID_INPUT", "prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.")

    def save(name, inputs, result):
        if type(result) not in (int, float) or (type(result) is float and not math.isfinite(result)):
            raise NumericalFault("NONFINITE", f"{name} must be finite.")
        trace.add(f"{prefix}_{name}", inputs, {name: result})
        return result

    trace.add(f"{prefix}_raw", state, state)
    w, tau = state["w"], state["tau"]
    complement = save("complement", dict(one=1.0, w=w), 1.0 - w)
    products, scores = [], []
    rows = ("A0", "A1", "B0", "B1")
    for row, offset in zip(rows, (0, 2, 4, 6)):
        s0, s1 = state[RAW_KEYS[offset]], state[RAW_KEYS[offset + 1]]
        p = save(f"product{row}0", dict(w=w, score=s0), w * s0)
        q = save(f"product{row}1", dict(complement=complement, score=s1), complement * s1)
        score = save(f"score{row}", dict(product0=p, product1=q), p + q)
        products.extend((p, q))
        scores.append(score)
    means = []
    for response, offset in (("A", 0), ("B", 2)):
        total = save(f"sum{response}", dict(annotator0=scores[offset], annotator1=scores[offset + 1]),
                     scores[offset] + scores[offset + 1])
        means.append(save(f"mean{response}", dict(total=total, two=2.0), total / 2.0))
    criterion_means = []
    for response, offset in (("A", 0), ("B", 4)):
        for criterion in (0, 1):
            a = state[RAW_KEYS[offset + criterion]]
            b = state[RAW_KEYS[offset + 2 + criterion]]
            total = save(f"criterionSum{response}{criterion}", dict(annotator0=a, annotator1=b), a + b)
            criterion_means.append(save(f"criterionMean{response}{criterion}", dict(total=total, two=2.0), total / 2.0))
    ranks = []
    for name, a, b in (("annotator0", scores[0], scores[2]),
                       ("annotator1", scores[1], scores[3]), ("mean", means[0], means[1])):
        rank = 1 if a > b else -1 if a < b else 0
        ranks.append(save(f"rank_{name}", dict(scoreA=a, scoreB=b), rank))
    passes = []
    for name, score in zip((*rows, "meanA", "meanB"), (*scores, *means)):
        passes.append(save(f"pass_{name}", dict(score=score, tau=tau), 1 if score >= tau else 0))
    criterion_difference, criterion_disagreement = [], []
    for response, offset in (("A", 0), ("B", 4)):
        for criterion in (0, 1):
            a = state[RAW_KEYS[offset + criterion]]
            b = state[RAW_KEYS[offset + 2 + criterion]]
            difference = save(f"criterionDifference{response}{criterion}", dict(annotator0=a, annotator1=b), a - b)
            criterion_difference.append(difference)
            criterion_disagreement.append(save(f"criterionDisagreement{response}{criterion}", dict(difference=difference), abs(difference)))
    aggregate_difference, aggregate_disagreement = [], []
    for response, offset in (("A", 0), ("B", 2)):
        a, b = scores[offset], scores[offset + 1]
        difference = save(f"aggregateDifference{response}", dict(annotator0=a, annotator1=b), a - b)
        aggregate_difference.append(difference)
        aggregate_disagreement.append(save(f"aggregateDisagreement{response}", dict(difference=difference), abs(difference)))
    gradient = []
    for row, offset in zip(rows, (0, 2, 4, 6)):
        a, b = state[RAW_KEYS[offset]], state[RAW_KEYS[offset + 1]]
        gradient.append(save(f"weightGradient{row}", dict(criterion0=a, criterion1=b), a - b))
    for response, offset in (("A", 0), ("B", 2)):
        a, b = gradient[offset], gradient[offset + 1]
        total = save(f"weightGradientSum{response}", dict(annotator0=a, annotator1=b), a + b)
        gradient.append(save(f"weightGradientMean{response}", dict(total=total, two=2.0), total / 2.0))
    a, b = ranks[:2]
    category = 0 if a == 0 and b == 0 else 2 if a == 0 or b == 0 else 3 if a == b else 1
    category = save("annotatorAgreementCategory", dict(annotator0Rank=a, annotator1Rank=b), category)
    return dict(state=state, complement=complement, products=products, scores=scores,
                means=means, criterion_means=criterion_means, ranks=ranks, passes=passes,
                criterion_difference=criterion_difference,
                criterion_disagreement=criterion_disagreement,
                aggregate_difference=aggregate_difference,
                aggregate_disagreement=aggregate_disagreement,
                weight_gradient=gradient, category=category)


def _storage(captured):
    """Detached row-major storage only; no NumPy arithmetic or public metadata."""
    return dict(raw=np.array(list(captured["state"].values()), dtype=np.float64),
                products=np.array(captured["products"], dtype=np.float64).reshape(2, 2, 2),
                scores=np.array(captured["scores"], dtype=np.float64).reshape(2, 2),
                means=np.array(captured["means"], dtype=np.float64),
                criterion_means=np.array(captured["criterion_means"], dtype=np.float64).reshape(2, 2),
                ranks=np.array(captured["ranks"], dtype=np.int32),
                passes=np.array(captured["passes"], dtype=np.int32),
                criterion_difference=np.array(captured["criterion_difference"], dtype=np.float64).reshape(2, 2),
                criterion_disagreement=np.array(captured["criterion_disagreement"], dtype=np.float64).reshape(2, 2),
                aggregate_difference=np.array(captured["aggregate_difference"], dtype=np.float64),
                aggregate_disagreement=np.array(captured["aggregate_disagreement"], dtype=np.float64),
                weight_gradient=np.array(captured["weight_gradient"], dtype=np.float64))


class _RubricTrace:
    """Six-field public frames; capture both numeric sides once before capacity."""

    def __init__(self):
        self.steps = []
        self._ids = set()

    def add(self, identifier, label, equation, explanation, inputs, outputs):
        if type(identifier) is not str or not identifier or identifier in self._ids:
            raise NumericalFault("INVALID_INPUT", "Trace IDs must be nonempty and unique.")
        saved_inputs = _numeric_record(inputs, f"{identifier}.inputs")
        saved_outputs = _numeric_record(outputs, f"{identifier}.outputs")
        if len(self.steps) >= 512:
            raise NumericalFault("UNSUPPORTED_SIZE", "At most 512 operations are supported.")
        self.steps.append(deepcopy(dict(id=identifier, label=label, equation=equation,
            explanation=explanation, inputs=saved_inputs, outputs=saved_outputs)))
        self._ids.add(identifier)


def rubric_trace():
    return _RubricTrace()


_FRAME_PROSE = {
    "complement": (
        "Save the context-fit weight once", "complement=1-w",
        "One actual rounded subtraction supplies every context-fit product. Do not reconstruct an ideal complement or simplify a later score."),
    "score": (
        "Combine two criterion ratings for one annotator", "product0=w*score0; product1=complement*score1; score=product0+product1",
        "Compute both products, including at zero weights, then add their actual saved values. A rating is an invented rubric judgment, not a probability or observed model behavior."),
    "mean": (
        "Average the two saved annotator scores", "sum=annotator0+annotator1; mean=sum/2",
        "Each response mean divides its actual two-score sum by the literal positive two exactly once. A mean can conceal disagreement between annotators."),
    "criterionMean": (
        "Keep one criterion visible across annotators", "sum=annotator0+annotator1; mean=sum/2",
        "Average the two raw ratings for this response and criterion. Clarity is criterion zero and context fit is criterion one; no weight is applied again."),
    "rank": (
        "Compare the actual saved A and B scores", "rank=scoreA>scoreB?1:scoreA<scoreB?-1:0",
        "Comparisons zero and one use their annotator scores; comparison two uses response means. A tie is explicit, with no epsilon, ideal-gap shortcut or tie-to-A rule."),
    "agreement": (
        "Distinguish ties from strict ranking agreement or reversal", "category=bothTie?0:oneTie?2:sameStrict?3:1",
        "Category zero means both tie; one means opposite strict orders; two means one tie and one strict order; three means the same strict order. Only the two annotator ranks enter; the mean rank is separate."),
    "pass": (
        "Apply the inclusive rubric threshold", "pass=score>=tau?1:0",
        "Equality passes. This flag describes the chosen threshold for an authored rating matrix; it is neither a safety label nor a probability, and it has no claimed derivative."),
    "criterionDisagreement": (
        "Measure disagreement before combining criteria", "difference=annotator0-annotator1; disagreement=abs(difference)",
        "Subtract the raw annotator ratings in annotator-zero minus annotator-one order, then take the absolute value. This retains criterion-level disagreement that weighted aggregation can conceal."),
    "aggregateDisagreement": (
        "Measure disagreement after combining criteria", "difference=annotator0-annotator1; disagreement=abs(difference)",
        "Use the actual saved weighted scores. Opposing criterion differences can cancel, so a small aggregate disagreement does not establish criterion agreement or annotator correctness."),
    "weightGradient": (
        "Differentiate the real weighted score with respect to w", "gradient=score0-score1",
        "Hold the integer ratings fixed. This is the formal derivative of the real affine score, not a derivative of the rounded complement, score labels, ranks or threshold decisions."),
    "meanGradient": (
        "Average the two formal score sensitivities", "sum=annotator0+annotator1; gradient=sum/2",
        "Use the actual two stored formal derivatives in response order, add, then divide by positive two. No optimizer, model update or gradient of a discrete assessment is involved."),
}

_TENSOR_SCHEMA = (
    ("Raw", (10,), ("RawField",), "raw", "Actual ten raw numeric words in scoreA00,scoreA01,scoreA10,scoreA11,scoreB00,scoreB01,scoreB10,scoreB11,w,tau order, including score negative zeros; integer admission does not normalize copies."),
    ("Complement", (1,), ("ComplementField",), "complement", "Actual once-computed binary64 context-fit weight 1-w, reused by all four context-fit products."),
    ("Products", (2, 2, 2), ("Response", "Annotator", "ProductField"), "products", "Actual product0=w*clarity then product1=complement*contextFit, in response A/B then annotator0/1 order; both products are evaluated even at zero weights."),
    ("Scores", (2, 2), ("Response", "Annotator"), "scores", "Actual saved sums product0+product1 in A0,A1,B0,B1 order; no algebraic score substitution."),
    ("Means", (2,), ("Response",), "means", "Actual saved two-annotator score sums divided by positive two, response A then B."),
    ("CriterionMeans", (2, 2), ("Response", "Criterion"), "criterion_means", "Actual raw-rating sums divided by positive two in A clarity,A context fit,B clarity,B context fit order; no second weighting."),
    ("Ranks", (3,), ("Comparison",), "ranks", "Actual three-way rank codes for annotator0,annotator1,mean; +1 A,0 tie,-1 B, all integer VALUE roles."),
    ("Passes", (6,), ("ThresholdTarget",), "passes", "Actual inclusive threshold flags in A0,A1,B0,B1,meanA,meanB order; all integer VALUE roles."),
    ("CriterionDifference", (2, 2), ("Response", "Criterion"), "criterion_difference", "Actual signed raw-rating differences annotator0-annotator1 in A clarity,A context fit,B clarity,B context fit order."),
    ("CriterionDisagreement", (2, 2), ("Response", "Criterion"), "criterion_disagreement", "Actual absolute values of the four saved criterion differences in response then criterion order; abs of either signed zero is positive zero."),
    ("AggregateDifference", (2,), ("Response",), "aggregate_difference", "Actual signed weighted-score differences annotator0-annotator1, response A then B; criterion cancellation can reduce these differences."),
    ("AggregateDisagreement", (2,), ("Response",), "aggregate_disagreement", "Actual absolute values of the two saved aggregate differences, response A then B; these do not replace criterion-level disagreement."),
    ("WeightGradient", (6,), ("ScoreTarget",), "weight_gradient", "Actual formal real w derivatives in A0,A1,B0,B1,meanA,meanB order; four raw criterion differences then two stored-gradient means, all floating WORD roles."),
)


def evaluate_rubric(value, trace, prefix):
    """Serialize saved independent FIRST operands/results in adopted public order.

    Trusted observer callbacks occur AFTER full scalar capture, unlike TS's
    interleaved callbacks. Exceptions escape unchanged; no backend is branded.
    """
    private = _operand_trace()
    captured = _evaluate_rubric_mechanics(value, private, prefix)
    frames = {step["id"]: step for step in private.steps}

    def frame(name):
        return frames[f"{prefix}_{name}"]

    def output(name):
        return frame(name)["outputs"][name]

    def emit(suffix, family, inputs, outputs):
        trace.add(f"{prefix}_{suffix}", *_FRAME_PROSE[family],
                  deepcopy(inputs), deepcopy(outputs))

    emit("complement", "complement", frame("complement")["inputs"],
         dict(complement=output("complement")))
    for row in ("A0", "A1", "B0", "B1"):
        first, second = frame(f"product{row}0"), frame(f"product{row}1")
        emit(f"score_{row}", "score",
             dict(w=first["inputs"]["w"], score0=first["inputs"]["score"],
                  complement=second["inputs"]["complement"], score1=second["inputs"]["score"]),
             dict(product0=output(f"product{row}0"), product1=output(f"product{row}1"),
                  score=output(f"score{row}")))
    for response in ("A", "B"):
        emit(f"mean_{response}", "mean",
             dict(**frame(f"sum{response}")["inputs"], two=frame(f"mean{response}")["inputs"]["two"]),
             dict(sum=output(f"sum{response}"), mean=output(f"mean{response}")))
    for response in ("A", "B"):
        for criterion in (0, 1):
            key = f"{response}{criterion}"
            emit(f"criterionMean_{key}", "criterionMean",
                 dict(**frame(f"criterionSum{key}")["inputs"], two=frame(f"criterionMean{key}")["inputs"]["two"]),
                 dict(sum=output(f"criterionSum{key}"), mean=output(f"criterionMean{key}")))
    for index, name in enumerate(("annotator0", "annotator1", "mean")):
        emit(f"rank_{index}", "rank", frame(f"rank_{name}")["inputs"],
             dict(rank=output(f"rank_{name}")))
    agreement = frame("annotatorAgreementCategory")
    emit("agreement", "agreement",
         dict(rank0=agreement["inputs"]["annotator0Rank"], rank1=agreement["inputs"]["annotator1Rank"]),
         agreement["outputs"])
    for target in ("A0", "A1", "B0", "B1", "meanA", "meanB"):
        emit(f"pass_{target}", "pass", frame(f"pass_{target}")["inputs"],
             {"pass": output(f"pass_{target}")})
    for response in ("A", "B"):
        for criterion in (0, 1):
            key = f"{response}{criterion}"
            emit(f"criterionDisagreement_{key}", "criterionDisagreement",
                 frame(f"criterionDifference{key}")["inputs"],
                 dict(difference=output(f"criterionDifference{key}"), disagreement=output(f"criterionDisagreement{key}")))
    for response in ("A", "B"):
        emit(f"aggregateDisagreement_{response}", "aggregateDisagreement",
             frame(f"aggregateDifference{response}")["inputs"],
             dict(difference=output(f"aggregateDifference{response}"), disagreement=output(f"aggregateDisagreement{response}")))
    for row in ("A0", "A1", "B0", "B1"):
        saved = frame(f"weightGradient{row}")["inputs"]
        emit(f"weightGradient_{row}", "weightGradient",
             dict(score0=saved["criterion0"], score1=saved["criterion1"]),
             dict(gradient=output(f"weightGradient{row}")))
    for response in ("A", "B"):
        emit(f"weightGradient_mean{response}", "meanGradient",
             dict(**frame(f"weightGradientSum{response}")["inputs"], two=frame(f"weightGradientMean{response}")["inputs"]["two"]),
             dict(sum=output(f"weightGradientSum{response}"), gradient=output(f"weightGradientMean{response}")))
    storage = _storage(captured)
    storage["complement"] = np.array([captured["complement"]], dtype=np.float64)
    tensors = []
    for suffix, shape, axes, key, provenance in _TENSOR_SCHEMA:
        discrete = key in ("ranks", "passes")
        tensors.append(dict(id=f"{prefix}_{suffix}", shape=list(shape), axes=list(axes),
            dtype="int32" if discrete else "float64", values=storage[key].reshape(-1).tolist(),
            provenance=provenance, precision=0 if discrete else 8))
    return deepcopy(dict(state=captured["state"], complement=captured["complement"],
        products=captured["products"], scores=captured["scores"], means=captured["means"],
        criterionMeans=captured["criterion_means"], ranks=captured["ranks"], passes=captured["passes"],
        criterionDifference=captured["criterion_difference"], criterionDisagreement=captured["criterion_disagreement"],
        aggregateDifference=captured["aggregate_difference"], aggregateDisagreement=captured["aggregate_disagreement"],
        weightGradient=captured["weight_gradient"], tensors=tensors))
