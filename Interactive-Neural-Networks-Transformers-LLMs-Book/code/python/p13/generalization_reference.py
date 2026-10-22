"""IV54 ordered fixed-feature regression mechanics — SOURCE ONLY, UNRUN.

NumPy stores the three-coordinate vectors; explicit scalar operations preserve
(predictionPlus + predictionMinus) + bias and dataset order. There is no BLAS,
vector reduction, tokenizer, old neural-network import or implicit self-check.
The public lesson record is a separate owner-adopted binding of this evidence.
"""
from copy import deepcopy
import math
import sys
from types import MappingProxyType

import numpy as np

DEFAULT_IV54 = MappingProxyType(dict(capacity=1, updates=2, corrupt=0, eta=0.25))
RAW_KEYS = ("capacity", "updates", "corrupt", "eta")


class NumericalFault(ValueError):
    """Only this known numerical/input failure becomes unavailable."""

    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def _number(value, label):
    # bool and numeric subclasses must not invoke coercion or custom hooks.
    if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    return value


def _finite(value, label):
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    return value


def raw_state(value):
    """Exact raw4 replacement; all four finite checks precede all domains.

    Ordinary dict is Python's data-only object boundary. Capture every value in
    contract order before validation. Huge ints reach domains before float().
    """
    if type(value) is not dict:
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    if len(value) != 4 or any(type(key) is not str for key in value) or set(value) != set(RAW_KEYS):
        raise NumericalFault("INVALID_INPUT", "state must have exactly capacity, updates, corrupt, eta as own fields.")
    raw = {key: value[key] for key in RAW_KEYS}
    for key in RAW_KEYS:
        _number(raw[key], key)
    if raw["capacity"] not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "capacity must be numeric 0 or 1.")
    if not 0 <= raw["updates"] <= 3 or int(raw["updates"]) != raw["updates"]:
        raise NumericalFault("INVALID_INPUT", "updates must be an integer from 0 to 3.")
    if raw["corrupt"] not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "corrupt must be numeric 0 or 1.")
    if not 0.0 <= raw["eta"] <= 2.0:
        raise NumericalFault("INVALID_INPUT", "eta must be between 0 and 2.")
    return dict(capacity=int(raw["capacity"]), updates=int(raw["updates"]),
                corrupt=int(raw["corrupt"]), eta=float(raw["eta"]))


def _theta(value):
    """Pure evaluation accepts any three representable finite coordinates.

    This is a state boundary, not the raw eta domain; there is no learned-state
    clipping. Compare unbounded ints before float conversion to avoid overflow.
    """
    if type(value) is not list or len(value) != 3:
        raise NumericalFault("INVALID_INPUT", "theta must be an ordinary dense three-entry array.")
    saved = value[:]
    for index, number in enumerate(saved):
        _number(number, f"theta[{index}]")
    for number in saved:
        if not -sys.float_info.max <= number <= sys.float_info.max:
            raise NumericalFault("NONFINITE", "theta requires representable finite binary64 coordinates.")
    return [float(number) for number in saved]


def fixed_data(corrupt):
    """Eight fixed feature maps, once per experiment; no random sampling.

    Each training row retains clean truth separately from its observed target.
    Validation rows have only clean truth and never contribute to a gradient.
    """
    _number(corrupt, "corrupt")
    if corrupt not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "corrupt must be numeric 0 or 1.")
    train_x = np.array([-1.0, -0.5, 0.5, 1.0], dtype=np.float64)
    valid_x = np.array([-0.75, -0.25, 0.25, 0.75], dtype=np.float64)
    rows = []
    for split, values in (("train", train_x), ("validation", valid_x)):
        for index in range(4):
            x = float(values[index])
            negative_x = -x
            phi_plus = max(0.0, x)
            phi_minus = max(0.0, negative_x)
            clean = abs(x)
            row = dict(split=split, index=index, x=x, negativeX=negative_x,
                       zero=0.0, phiPlus=phi_plus, phiMinus=phi_minus, cleanTarget=clean,
                       corrupted=int(split == "train" and index == 0 and corrupt == 1))
            if split == "train":
                row["observedTarget"] = 1.5 if row["corrupted"] else clean
            rows.append(row)
    return rows


def _loss(prediction, target):
    error = _finite(prediction - target, "loss error")
    square = _finite(error * error, "loss square")
    half = _finite(square / 2.0, "half loss")
    return dict(target=target, error=error, square=square, divisor=2.0, half=half)


def _mean(values, divisor):
    """Every actual addition, including the first +0.0, is retained."""
    total, additions = 0.0, []
    for index, value in enumerate(values):
        previous = total
        total = _finite(previous + value, "ordered sum")
        additions.append(dict(index=index, previousSum=previous, value=value, sum=total))
    mean = _finite(total / divisor, "ordered mean")
    return dict(initialSum=0.0, values=values[:], additions=additions,
                sum=total, divisor=divisor, mean=mean)


def _evaluate(theta, data, capacity):
    """Internal trusted fixed-data path; all eight forwards share this theta."""
    samples = []
    for row in data:
        plus = _finite(theta[0] * row["phiPlus"], "aPlus feature product")
        minus = _finite(theta[1] * row["phiMinus"], "aMinus feature product")
        feature_sum = _finite(plus + minus, "feature product sum")
        prediction = _finite(feature_sum + theta[2], "bias addition")
        sample = dict(split=row["split"], index=row["index"], theta=theta[:],
                      phiPlus=row["phiPlus"], phiMinus=row["phiMinus"],
                      plusProduct=plus, minusProduct=minus, featureSum=feature_sum,
                      bias=theta[2], prediction=prediction)
        # Compute both losses independently even when observed equals clean.
        clean = _loss(prediction, row["cleanTarget"])
        if row["split"] == "train":
            sample["observed"] = _loss(prediction, row["observedTarget"])
        sample["clean"] = clean
        samples.append(sample)
    train, validation = samples[:4], samples[4:]
    observed_mean = _mean([row["observed"]["half"] for row in train], 4.0)
    clean_mean = _mean([row["clean"]["half"] for row in train], 4.0)
    validation_mean = _mean([row["clean"]["half"] for row in validation], 4.0)

    # Four observed errors alone drive all three mathematical derivatives.
    gradients, mathematical = [], []
    for coordinate in range(3):
        contributions, terms, additions, total = [], [], [], 0.0
        for index in range(4):
            error = train[index]["observed"]["error"]
            if coordinate < 2:
                feature = data[index]["phiPlus" if coordinate == 0 else "phiMinus"]
                term = _finite(feature * error, "feature-error product")
                contributions.append(dict(index=index, feature=feature, error=error, product=term))
            else:
                # Bias directly sums errors; no fictitious 1*error operation.
                term = error
                contributions.append(dict(index=index, error=error))
            terms.append(term)
            previous = total
            total = _finite(previous + term, "gradient sum")
            additions.append(dict(index=index, previousSum=previous, value=term, sum=total))
        mean = _finite(total / 4.0, "mathematical gradient")
        contraction = dict(initialSum=0.0, values=terms, additions=additions,
                           sum=total, divisor=4.0, mean=mean)
        mathematical.append(contraction["mean"])
        gradients.append(dict(coordinate=coordinate, contributions=contributions, contraction=contraction))
    mask = [1, capacity, 1]
    effective = [mathematical[0], mathematical[1] if capacity == 1 else 0.0, mathematical[2]]

    omissions = []
    saved_losses = [row["clean"]["half"] for row in validation]
    for omitted in range(4):
        included = [index for index in range(4) if index != omitted]
        reduction = _mean([saved_losses[index] for index in included], 3.0)
        omissions.append(dict(omittedIndex=omitted, includedIndices=included, reduction=reduction))
    # Initialize from a genuine saved mean, never an Infinity sentinel.
    minimum = maximum = omissions[0]["reduction"]["mean"]
    comparisons = []
    for index in range(1, 4):
        candidate = omissions[index]["reduction"]["mean"]
        old_minimum, old_maximum = minimum, maximum
        less, greater = candidate < old_minimum, candidate > old_maximum
        minimum = candidate if less else old_minimum
        maximum = candidate if greater else old_maximum
        comparisons.append(dict(index=index, candidate=candidate, oldMinimum=old_minimum,
                                oldMaximum=old_maximum, less=int(less), greater=int(greater),
                                minimum=minimum, maximum=maximum))
    return dict(theta=theta[:], samples=samples, observedTrain=observed_mean, cleanTrain=clean_mean,
                validation=validation_mean, gradients=gradients, mathematicalGradient=mathematical,
                mask=mask, effectiveGradient=effective, omissions=omissions,
                rangeInitial=omissions[0]["reduction"]["mean"], comparisons=comparisons,
                minimum=minimum, maximum=maximum)


def evaluate_generalization(theta, capacity, corrupt):
    """Pure arbitrary-state endpoint: finite theta[3], capacity/corrupt 0 or 1.

    Fresh data and a full eight-row evaluation are returned. This endpoint does
    not authenticate training history and performs no update or self-check.
    """
    saved = _theta(theta)
    _number(capacity, "capacity")
    _number(corrupt, "corrupt")
    if capacity not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "capacity must be numeric 0 or 1.")
    if corrupt not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "corrupt must be numeric 0 or 1.")
    return _evaluate(saved, fixed_data(corrupt), int(capacity))


def mechanics_experiment(value):
    """Complete numerical evidence, not the adopted five-field lesson root.

    u transitions give u+1 evaluated stages, including a final diagnostic
    gradient. The NumPy vector is replaced only after all three updates have
    been computed from the same saved old theta and gradient.
    """
    raw = raw_state(value)
    data = fixed_data(raw["corrupt"])
    theta = np.array([0.0, 0.0, 0.0], dtype=np.float64)
    stages, updates = [], []
    for stage_index in range(raw["updates"] + 1):
        old = [float(theta[index]) for index in range(3)]
        evaluation = _evaluate(old, data, raw["capacity"])
        evaluation["stage"] = stage_index
        evaluation["usedForUpdate"] = int(stage_index < raw["updates"])
        stages.append(evaluation)
        if stage_index == raw["updates"]:
            break
        coordinates, next_theta = [], []
        for coordinate in range(3):
            mathematical = evaluation["mathematicalGradient"][coordinate]
            effective = evaluation["effectiveGradient"][coordinate]
            enabled = evaluation["mask"][coordinate]
            delta = _finite(raw["eta"] * effective, "eta effective-gradient product")
            proposed = _finite(old[coordinate] - delta, "coordinate subtraction")
            committed = proposed if enabled == 1 else 0.0
            coordinates.append(dict(coordinate=coordinate, old=old[coordinate],
                                    mathematicalGradient=mathematical, effectiveGradient=effective,
                                    enabled=enabled, eta=raw["eta"], delta=delta,
                                    proposed=proposed, committed=committed))
            next_theta.append(committed)
        updates.append(dict(stage=stage_index, before=old[:], coordinates=coordinates, after=next_theta[:]))
        theta = np.array(next_theta, dtype=np.float64)
    stage_count = len(stages)
    enabled_count = 2 + raw["capacity"]
    work = dict(stageCount=stage_count, forwardSampleEvaluations=8 * stage_count,
                featureMaps=8, gradientBatches=stage_count, gradientRowContributions=4 * stage_count,
                optimizerBatches=len(updates), usedForUpdateRows=4 * len(updates),
                storedCoordinateUpdateRecords=3 * len(updates), enabledCoordinateUpdates=enabled_count * len(updates),
                omissionMeans=4 * stage_count, gradientContractions=3 * stage_count,
                featureGradientProducts=8 * stage_count, lossRecords=12 * stage_count,
                lossMeanAdditions=12 * stage_count, gradientAdditions=12 * stage_count,
                omissionAdditions=12 * stage_count, rangeComparisons=6 * stage_count)
    return dict(raw=raw, data=deepcopy(data), initialTheta=[0.0, 0.0, 0.0],
                stages=stages, updates=updates, finalTheta=stages[-1]["theta"][:],
                enabledParameters=enabled_count, storedParameters=3, work=work)
