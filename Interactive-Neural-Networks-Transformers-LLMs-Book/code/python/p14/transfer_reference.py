"""IV55 canonical scalar mechanisms — SOURCE ONLY, ALL EXECUTION UNRUN.

The independent numerical FIRST is retained; the owner-adopted public inventory
is bound by adjacent iv55.py. NumPy stores arrays; Python float primitives do
all arithmetic in declared order, without BLAS, reductions or implicit checks.
"""
from copy import deepcopy
import math
import struct
import sys
from types import MappingProxyType

import numpy as np

RAW_KEYS = ("preUpdates", "updates", "scope", "eta")
DEFAULT_IV55 = MappingProxyType(dict(preUpdates=2, updates=1, scope=0, eta=0.5))


class NumericalFault(ValueError):
    """Only known input/numerical faults become public unavailable records."""

    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def _number(value, label):
    # Arbitrary-size ints are finite; inspect domains before converting to float.
    if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    return value


def _finite(value, label):
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    return value


def raw_state(value):
    """Capture exact dict data, check ALL finite types, then policy domains."""
    if type(value) is not dict:
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    if len(value) != 4 or any(type(key) is not str for key in value) or set(value) != set(RAW_KEYS):
        raise NumericalFault("INVALID_INPUT", "state must have exactly preUpdates, updates, scope, eta as own fields.")
    saved = {key: value[key] for key in RAW_KEYS}
    for key in RAW_KEYS:
        _number(saved[key], key)
    for key in RAW_KEYS[:2]:
        if not 0 <= saved[key] <= 3 or int(saved[key]) != saved[key]:
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer from 0 to 3.")
    if saved["scope"] not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "scope must be numeric 0 or 1.")
    if not 0.0 <= saved["eta"] <= 2.0:
        raise NumericalFault("INVALID_INPUT", "eta must be between 0 and 2.")
    return dict(preUpdates=int(saved["preUpdates"]), updates=int(saved["updates"]),
                scope=int(saved["scope"]), eta=float(saved["eta"]))


def _vector(value, size, label):
    """Capture every shape before any number or domain consumption."""
    if type(value) is not list:
        raise NumericalFault("INVALID_INPUT", f"{label} must be a dense ordinary array.")
    if len(value) != size:
        raise NumericalFault("SHAPE_MISMATCH", f"{label} requires exactly {size} entries.")
    return value[:]


def _data(value):
    return [_vector(row, 7, f"data[{i}]") for i, row in enumerate(_vector(value, 8, "data"))]


def _numbers(groups):
    for label, values in groups:
        for i, value in enumerate(values):
            _number(value, f"{label}[{i}]")


def _binary64(groups):
    for label, values in groups:
        for value in values:
            if not -sys.float_info.max <= value <= sys.float_info.max:
                raise NumericalFault("NONFINITE", f"{label} requires representable finite binary64 values.")
    return [[float(value) for value in values] for _, values in groups]


def _mask(values):
    for i, value in enumerate(values):
        if value not in (0, 1):
            raise NumericalFault("INVALID_INPUT", f"mask[{i}] must be numeric 0 or 1.")
    return [int(value) for value in values]


def _word(value):
    return struct.pack(">d", value)


def fixed_data():
    """Prepare the fixed features and both target pairs once, before cohorts."""
    xs = np.array([-1.0, -0.5, 0.5, 1.0, -0.75, -0.25, 0.25, 0.75], dtype=np.float64)
    matrix = np.empty((8, 7), dtype=np.float64)
    construction = []
    for i in range(8):
        x = float(xs[i])
        negative = _finite(-x, "negated x")
        plus, minus = max(0.0, x), max(0.0, negative)
        scaled_minus = _finite(0.5 * minus, "scaled negative feature")
        adapt0 = _finite(plus + scaled_minus, "adaptation target 0")
        scaled_plus = _finite(-0.5 * plus, "scaled positive feature")
        adapt1 = _finite(scaled_plus + minus, "adaptation target 1")
        matrix[i] = [x, plus, minus, plus, minus, adapt0, adapt1]
        construction.append(dict(x=x, negativeX=negative, zero=0.0,
                                 phiPlus=plus, phiMinus=minus, preTarget0=plus,
                                 preTarget1=minus, positiveScale=0.5, negativeScale=-0.5,
                                 scaledMinus=scaled_minus, adaptTarget0=adapt0,
                                 scaledPlus=scaled_plus, adaptTarget1=adapt1))
    return dict(data=matrix.tolist(), construction=construction)


def _mean(values):
    total, additions = 0.0, []
    for i, value in enumerate(values):
        old = total
        total = _finite(old + value, "dataset loss sum")
        additions.append(dict(index=i, old=old, value=value, total=total))
    mean = _finite(total / 4.0, "dataset mean")
    return dict(initialSum=0.0, additions=additions, sum=total, divisor=4.0, mean=mean)


def _losses(predictions, data, task):
    rows = []
    target_start = 3 if task == 0 else 5
    for i in range(8):
        p0, p1 = predictions[2 * i:2 * i + 2]
        t0, t1 = data[i][target_start:target_start + 2]
        e0 = _finite(p0 - t0, "output 0 error")
        e1 = _finite(p1 - t1, "output 1 error")
        s0 = _finite(e0 * e0, "output 0 square")
        s1 = _finite(e1 * e1, "output 1 square")
        h0 = _finite(s0 / 2.0, "output 0 half-loss")
        h1 = _finite(s1 / 2.0, "output 1 half-loss")
        sample_loss = _finite(h0 + h1, "sample loss")
        components = [dict(prediction=p0, target=t0, error=e0, square=s0, divisor=2.0, half=h0),
                      dict(prediction=p1, target=t1, error=e1, square=s1, divisor=2.0, half=h1)]
        rows.append(dict(components=components, sampleLoss=sample_loss))
    # Both datasets independently reduce four SAVED sums of two output halves.
    train = _mean([rows[i]["sampleLoss"] for i in range(4)])
    validation = _mean([rows[i]["sampleLoss"] for i in range(4, 8)])
    return dict(rows=rows, train=train, validation=validation)


def _evaluate(weights, data, task, mask):
    """Scalar W:[2,2] times phi:[2,1]; batch storage uses explicit row samples."""
    stored = np.array(weights, dtype=np.float64).reshape((2, 2))
    features = np.array([[row[1], row[2]] for row in data], dtype=np.float64)
    predictions, forwards = [], []
    for i in range(8):
        products = []
        for o in range(2):
            for feature in range(2):
                left, right = float(stored[o, feature]), float(features[i, feature])
                product = _finite(left * right, f"forward product {o}{feature}")
                products.append(dict(weight=left, feature=right, product=product))
        # All four products precede the two sums, just as in the adopted source.
        prediction0 = _finite(products[0]["product"] + products[1]["product"], "prediction 0")
        prediction1 = _finite(products[2]["product"] + products[3]["product"], "prediction 1")
        values = [prediction0, prediction1]
        predictions.extend(values)
        forwards.append(dict(products=products, predictions=values))
    losses = _losses(predictions, data, task)
    mathematical, effective, gradients = [], [], []
    for o in range(2):
        for feature in range(2):
            total, contributions = 0.0, []
            for i in range(4):
                error = losses["rows"][i]["components"][o]["error"]
                phi = float(features[i, feature])
                product = _finite(error * phi, "gradient contribution")
                old = total
                total = _finite(old + product, "gradient sum")
                contributions.append(dict(sample=i, error=error, feature=phi, product=product,
                                          old=old, total=total))
            gradient = _finite(total / 4.0, "mathematical gradient")
            mathematical.append(gradient)
            gradients.append(dict(initialSum=0.0, contributions=contributions,
                                  sum=total, divisor=4.0, mathematical=gradient))
    # Mathematical contractions complete before the conditional optimizer mask.
    for i, gradient in enumerate(gradients):
        used = mathematical[i] if mask[i] else 0.0
        effective.append(used)
        gradient.update(enabled=mask[i], effective=used)
    return dict(weights=weights[:], task=task, mask=mask[:], forwards=forwards,
                predictions=predictions, losses=losses, gradients=gradients,
                trainHalfMSE=losses["train"]["mean"],
                validationHalfMSE=losses["validation"]["mean"],
                mathematicalGradient=mathematical, effectiveGradient=effective)


def evaluate_transfer(weights_value, data_value, task_value, mask_value):
    """Accept ambient finite arrays; numerical coherence remains caller-owned."""
    weights = _vector(weights_value, 4, "weights")
    data = _data(data_value)
    mask = _vector(mask_value, 4, "mask")
    groups = [("weights", weights), *[(f"data[{i}]", row) for i, row in enumerate(data)],
              ("task", [task_value]), ("mask", mask)]
    _numbers(groups)
    if task_value not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "task must be numeric 0 or 1.")
    mask = _mask(mask)
    converted = _binary64(groups)
    return _evaluate(converted[0], converted[1:9], int(task_value), mask)


def _sgd(weights, mathematical, effective, mask, eta):
    rows, proposals = [], []
    for i in range(4):
        delta = _finite(eta * effective[i], "SGD delta")
        proposed = _finite(weights[i] - delta, "SGD proposed")
        proposals.append(proposed)
        rows.append(dict(old=weights[i], mathematical=mathematical[i],
                         effective=effective[i], enabled=mask[i], eta=eta,
                         delta=delta, proposed=proposed))
    # All proposals precede publication. A frozen coordinate copies its OLD WORD.
    committed = [proposals[i] if mask[i] else weights[i] for i in range(4)]
    for i in range(4):
        rows[i]["committed"] = committed[i]
    return dict(weights=committed, coordinates=rows)


def transfer_sgd(weights_value, mathematical_value, effective_value, mask_value, eta_value):
    weights = _vector(weights_value, 4, "weights")
    mathematical = _vector(mathematical_value, 4, "mathematical")
    effective = _vector(effective_value, 4, "effective")
    mask = _vector(mask_value, 4, "mask")
    groups = [("weights", weights), ("mathematical", mathematical), ("effective", effective),
              ("mask", mask), ("eta", [eta_value])]
    _numbers(groups)
    mask = _mask(mask)
    if not 0.0 <= eta_value <= 2.0:
        raise NumericalFault("INVALID_INPUT", "eta must be between 0 and 2.")
    weights, mathematical, effective, _, eta = _binary64(groups)
    eta = eta[0]
    for i in range(4):
        expected = mathematical[i] if mask[i] else 0.0
        if _word(effective[i]) != _word(expected):
            raise NumericalFault("INVALID_INPUT", f"effective[{i}] must match the conditional mathematical gradient.")
    return _sgd(weights, mathematical, effective, mask, eta)


def _memorize(data, prepared_predictions):
    # The actual dictionary has x,target0,target1 columns, hence physical stride3.
    dictionary = [[data[i][0], data[i][5], data[i][6]] for i in range(4)]
    keys = [row[0] for row in dictionary]
    targets = [row[1:3] for row in dictionary]
    predictions, matches, selections = [], [], []
    for i in range(8):
        comparisons, first = [], -1
        for k in range(4):
            equal = data[i][0] == dictionary[k][0]
            old = first
            if equal and first == -1:
                first = k
            comparisons.append(dict(keyIndex=k, x=data[i][0], key=dictionary[k][0],
                                    equal=int(equal), oldMatch=old, match=first))
        kind, source_row = (0, first) if first >= 0 else (1, i)
        index0 = 3 * first + 1 if first >= 0 else 2 * i
        source = dictionary[first][1:3] if first >= 0 else prepared_predictions[2 * i:2 * i + 2]
        predictions.extend(source)
        matches.append(first)
        selections.append(dict(sample=i, comparisons=comparisons, match=first,
                               dictionary=int(first >= 0), sourceRow=source_row,
                               sourceKind=kind, sourceIndex0=index0, sourceIndex1=index0 + 1,
                               sourceValues=source[:], prediction=source[:]))
    losses = _losses(predictions, data, 1)
    return dict(keys=keys, targets=targets, dictionary=dictionary,
                preparedPredictions=prepared_predictions[:], predictions=predictions,
                matches=matches, selections=selections, losses=losses,
                trainHalfMSE=losses["train"]["mean"], validationHalfMSE=losses["validation"]["mean"])


def memorize_transfer(data_value, prepared_predictions_value):
    data = _data(data_value)
    predictions = _vector(prepared_predictions_value, 16, "preparedPredictions")
    groups = [*[(f"data[{i}]", row) for i, row in enumerate(data)], ("preparedPredictions", predictions)]
    _numbers(groups)
    converted = _binary64(groups)
    return _memorize(converted[:8], converted[8])


def _cohort(start, data, task, mask, updates, eta):
    stages, transitions, weights = [], [], start[:]
    for stage in range(updates + 1):
        evaluated = _evaluate(weights, data, task, mask)
        evaluated["stage"] = stage
        evaluated["diagnosticOnly"] = int(stage == updates)
        stages.append(evaluated)
        if stage < updates:
            transition = _sgd(weights, evaluated["mathematicalGradient"], evaluated["effectiveGradient"], mask, eta)
            transitions.append(transition)
            weights = transition["weights"][:]
    return dict(initialWeights=start[:], task=task, mask=mask[:], eta=eta,
                stages=stages, transitions=transitions)


def mechanics_experiment(value):
    """Real PRE, copied-prepared ADAPT, fresh ADAPT and saved-prediction lookup."""
    state = raw_state(value)
    prepared_data = fixed_data()
    data = prepared_data["data"]
    pre = _cohort([0.0, 0.0, 0.0, 0.0], data, 0, [1, 1, 1, 1], state["preUpdates"], 0.5)
    pre_final = pre["stages"][-1]
    copied = pre_final["weights"][:]
    mask = [1, 1, 1, 1] if state["scope"] == 0 else [1, 0, 0, 1]
    prepared = _cohort(copied, data, 1, mask, state["updates"], state["eta"])
    fresh = _cohort([0.0, 0.0, 0.0, 0.0], data, 1, mask, state["updates"], state["eta"])
    memorizer = _memorize(data, pre_final["predictions"])
    return deepcopy(dict(state=state, data=data, construction=prepared_data["construction"],
                         preparedCopy=dict(sourceWeights=pre_final["weights"][:], weights=copied[:]),
                         pre=pre, prepared=prepared, fresh=fresh, memorizer=memorizer))
