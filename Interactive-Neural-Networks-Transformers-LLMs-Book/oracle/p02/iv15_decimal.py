"""IV-15 independent product / exponential authority. AUTHORED, NOT RUN.

Linear/ReLU Fraction paths exclude a parameter without ever dividing by it.
Decimal tanh uses exponential identities and a separate analytic path product
for EACH parameter, not a translated reverse recurrence. No model imports.
First-adaptive updates here are REAL arithmetic; binary64's explicit moment
operation order (including underflow) is a separately declared machine policy.
"""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
from math import prod
import json
from pathlib import Path

BOUNDS = {"x": (-10, 10), "y": (-10, 10), "depth": (1, 8),
          "alpha": (-4, 4), "probeIndex": (0, 7), "probeDelta": (-4, 4),
          "activation": (0, 2), "lambda": (0, 2), "eta": (0, 1),
          "epsilon": (F(1, 100000000), 1)}


def validate(state, kind):
    if not isinstance(state, dict) or set(state) != set(BOUNDS):
        raise ValueError("Supply exactly the ten declared scalar fields.")
    for key, (low, high) in BOUNDS.items():
        value = state[key]
        if isinstance(value, bool) or not isinstance(value, (int, kind)):
            raise ValueError(f"{key} must be a finite exact scalar, not a coerced value.")
        if kind is D and not D(value).is_finite():
            raise ValueError(f"{key} must be finite.")
        lower = D("1e-8") if kind is D and key == "epsilon" else low
        if not lower <= value <= high:
            raise ValueError(f"{key} is outside its declared bounds.")
    for key in ("depth", "probeIndex", "activation"):
        if state[key] != int(state[key]):
            raise ValueError(f"{key} must be an integer choice.")
    if state["probeIndex"] >= state["depth"]:
        raise ValueError("probeIndex must stay below depth; never clamp after a depth edit.")


def finish(state, weights, h, slopes, zero):
    """Closed path factors with explicit empty products, valid at zero weights."""
    depth = len(weights)
    factors = [weights[i]*slopes[i] for i in range(depth)]
    error = h[-1]-state["y"]
    # h[i] is the input to zero-based layer i. Each derivative is independent.
    data = [error*h[i]*slopes[i]*prod(factors[i+1:], start=zero+1)
            for i in range(depth)]
    input_gradient = error*prod(factors, start=zero+1)
    d_h = [error*prod(factors[i:], start=zero+1) for i in range(depth+1)]
    d_z = [error*slopes[i]*prod(factors[i+1:], start=zero+1) for i in range(depth)]
    penalty = state["lambda"]*sum((w*w for w in weights), zero)/2
    total = [g+state["lambda"]*w for g, w in zip(data, weights)]
    loss = error*error/2
    sgd = [w-state["eta"]*g for w, g in zip(weights, total)]
    shrink = [(1-state["eta"]*state["lambda"])*w-state["eta"]*g
              for w, g in zip(weights, data)]
    coupled = [w-state["eta"]*g/(abs(g)+state["epsilon"]) for w, g in zip(weights, total)]
    adamw = [w-state["eta"]*g/(abs(g)+state["epsilon"])-state["eta"]*state["lambda"]*w
             for w, g in zip(weights, data)]
    return {
        "scalars": dict(prediction=h[-1], error=error, dataLoss=loss,
                        penalty=penalty, objective=loss+penalty,
                        inputGradient=input_gradient,
                        dataNormSquared=sum((g*g for g in data), zero),
                        totalNormSquared=sum((g*g for g in total), zero)),
        "arrays": dict(weights=weights, h=h, slopes=slopes, dataGradients=data,
                       totalGradients=total, dH=d_h, dZ=d_z),
        "updates": dict(sgd=sgd, shrink=shrink, coupled=coupled, adamw=adamw),
    }


def exact_expectation(state):
    validate(state, F)
    if state["activation"] not in (0, 1):
        raise ValueError("Transcendental tanh belongs to the Decimal authority.")
    weights = [state["alpha"]+(state["probeDelta"] if i == state["probeIndex"] else 0)
               for i in range(int(state["depth"]))]
    h, slopes = [F(state["x"])], []
    for w in weights:
        z = w*h[-1]
        slope = F(1) if state["activation"] == 0 else F(z > 0)
        slopes.append(slope)
        h.append(z*slope)
    result = finish(state, weights, h, slopes, F(0))
    assert result["updates"]["sgd"] == result["updates"]["shrink"]
    if state["activation"] == 0:
        # Direct polynomial identity independently checks the path-product form.
        prediction = F(state["x"])*prod(weights, start=F(1))
        error = prediction-state["y"]
        assert result["scalars"]["prediction"] == prediction
        assert result["arrays"]["dataGradients"] == [
            error*state["x"]*prod(weights[:i]+weights[i+1:], start=F(1))
            for i in range(len(weights))]
    for name, next_weights in result["updates"].items():
        next_h = state["x"]
        for w in next_weights:
            z = w*next_h
            next_h = z if state["activation"] == 0 or z > 0 else F(0)
        next_loss = (next_h-state["y"])**2/2
        next_penalty = state["lambda"]*sum((w*w for w in next_weights), F(0))/2
        result.setdefault("next", {})[name] = dict(prediction=next_h, dataLoss=next_loss,
                                                   objective=next_loss+next_penalty)
    return result


def decimal_expectation(state, precision=80):
    validate(state, D)
    with localcontext() as context:
        context.prec = precision
        state = {key: D(value) for key, value in state.items()}
        weights = [state["alpha"]+(state["probeDelta"] if i == state["probeIndex"] else 0)
                   for i in range(int(state["depth"]))]
        h, slopes = [state["x"]], []
        for w in weights:
            z = w*h[-1]
            if state["activation"] == 2:
                q = (-2*abs(z)).exp()
                value = (1-q)/(1+q) if z >= 0 else -(1-q)/(1+q)
                slope = 4*q/(1+q)**2
            else:
                slope = D(1) if state["activation"] == 0 else D(z > 0)
                value = z*slope
            h.append(value)
            slopes.append(slope)
        result = finish(state, weights, h, slopes, D(0))
        for name, next_weights in result["updates"].items():
            next_h = state["x"]
            for w in next_weights:
                z = w*next_h
                if state["activation"] == 2:
                    q = (-2*abs(z)).exp()
                    next_h = (1-q)/(1+q) if z >= 0 else -(1-q)/(1+q)
                else:
                    next_h = z if state["activation"] == 0 or z > 0 else D(0)
            next_loss = (next_h-state["y"])**2/2
            next_penalty = state["lambda"]*sum((w*w for w in next_weights), D(0))/2
            result.setdefault("next", {})[name] = dict(prediction=next_h, dataLoss=next_loss,
                                                       objective=next_loss+next_penalty)
        # Rounding of independently arranged Decimal expressions is allowed;
        # no implementation value can populate or relax this real authority.
        assert all(value.is_finite() for value in result["scalars"].values())
        assert all(value.is_finite() for values in result["arrays"].values() for value in values)
        return result


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p02/iv15.json").read_text())
    base = {key: F(str(value)) for key, value in fixture["defaultState"].items()}
    for case in fixture["cases"]:
        state = base | {key: F(str(value)) for key, value in case["patch"].items()}
        actual = exact_expectation(state)
        for key, value in case.get("scalars", {}).items():
            assert actual["scalars"][key] == F(value), (case["id"], key)
        for group in ("arrays", "updates"):
            for key, values in case.get(group, {}).items():
                assert actual[group][key] == list(map(F, values)), (case["id"], key)
        for name, value in case.get("nextPrediction", {}).items():
            assert actual["next"][name]["prediction"] == F(value), (case["id"], name)
    decimal_base = {key: D(str(value)) for key, value in fixture["defaultState"].items()}
    for case in fixture["nonlinearCases"]:
        state = decimal_base | {key: D(str(value)) for key, value in case["patch"].items()}
        actual, higher = decimal_expectation(state), decimal_expectation(state, 110)
        for key, value in actual["scalars"].items():
            assert abs(value-higher["scalars"][key]) < D("1e-65"), (case["id"], key)
        for key, values in actual["arrays"].items():
            for value, other in zip(values, higher["arrays"][key]):
                assert abs(value-other) < D("1e-65"), (case["id"], key)
        for name, values in actual["updates"].items():
            for value, other in zip(values, higher["updates"][name]):
                assert abs(value-other) < D("1e-65"), (case["id"], name)
        for name, values in actual["next"].items():
            for key, value in values.items():
                assert abs(value-higher["next"][name][key]) < D("1e-65"), (case["id"], name, key)
        for key, (low, high) in case["scalars"].items():
            assert D(low) <= actual["scalars"][key] <= D(high), (case["id"], key)
        if "analyticSlope" in case:
            assert D(0) < actual["arrays"]["slopes"][0] < D(case["analyticSlope"]["upper"])
    for patch in fixture["badPatches"]:
        try:
            exact_expectation(base | {key: F(str(value)) for key, value in patch.items()})
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted invalid state: {patch}")
    for kind, defaults in ((F, base), (D, decimal_base)):
        for key in defaults:
            missing = dict(defaults)
            del missing[key]
            for invalid in (missing, defaults | {key: True}, defaults | {key: None},
                            defaults | {key: "1"}, defaults | {key: []}, defaults | {key: {}}):
                try:
                    validate(invalid, kind)
                except ValueError:
                    pass
                else:
                    raise AssertionError(f"Accepted malformed {key}")
        for invalid in (None, [], defaults | {"ignored": 0}):
            try:
                validate(invalid, kind)
            except ValueError:
                pass
            else:
                raise AssertionError("Accepted unknown state shape")
    for value in (D("NaN"), D("Infinity"), D("-Infinity")):
        try:
            validate(decimal_base | {"x": value}, D)
        except ValueError:
            pass
        else:
            raise AssertionError("Accepted nonfinite Decimal")


if __name__ == "__main__":
    self_check()
    print("IV-15 independent Fraction/Decimal assertions completed; not framework evidence.")
