"""IV-11 independent expanded-polynomial authority. AUTHORED, NOT RUN.

Exact rational differences establish truncation, not binary64 roundoff. Lost
binary64 steps are covered separately by literal rounding cases in unit source.
"""
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(state):
    bounds = {"theta": (-10, 10), "y": (-10, 10), "mode": (0, 1),
              "epsilon": (F(1, 10**16), 1)}
    if not isinstance(state, dict) or set(state) != set(bounds):
        raise ValueError("Supply exactly theta, y, mode, epsilon as own fields.")
    for key, (low, high) in bounds.items():
        value = state[key]
        if isinstance(value, bool) or not isinstance(value, (int, F)) or not low <= value <= high:
            raise ValueError(f"Invalid exact scalar {key}.")
    if state["mode"] not in (0, 1):
        raise ValueError("mode must be 0 or 1.")
    q, y, h = (F(state[key]) for key in ("theta", "y", "epsilon"))
    if state["mode"] == 0:
        # Expanded polynomial coefficients are independent of the chained loss.
        def loss(z):
            return z**4/2-y*z*z+y*y/2
        analytic = 2*q**3-2*y*q
        truncation = abs(2*q*h*h)
        smooth = True
    else:
        def loss(z):
            return (max(F(0), z)-y)**2/2
        analytic = q-y if q > 0 else F(0)
        truncation = None
        smooth = q-h > 0 or q+h < 0
    plus, minus = loss(q+h), loss(q-h)
    central = (plus-minus)/(2*h)
    if state["mode"] == 0:
        assert central-analytic == 2*q*h*h
    return dict(plusLoss=plus, minusLoss=minus, analytic=analytic,
                central=central, truncation=truncation, smooth=smooth)


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p02/iv11.json").read_text())
    base = {key: F(str(value)) for key, value in fixture["defaultState"].items()}
    for case in fixture["cases"]:
        state = base | {key: F(str(value)) for key, value in case["patch"].items()}
        actual = expectation(state)
        for key in ("plusLoss", "minusLoss", "analytic", "central"):
            assert actual[key] == F(case[key]), (case["id"], key)
        if case["truncation"] is None:
            assert actual["truncation"] is None
        else:
            assert actual["truncation"] == F(case["truncation"])
        assert actual["smooth"] is case["smooth"], case["id"]
    # The conservative diagnostic excludes a smooth loss composed with a kink.
    boundary = expectation(base | {"theta": F(0), "y": F(0), "mode": F(1)})
    assert boundary["analytic"] == 0 and boundary["smooth"] is False
    # Editor bounds do not clamp diagnostic evaluation at theta +/- h.
    outer = expectation(base | {"theta": F(10), "epsilon": F(1)})
    assert outer["plusLoss"] == F(14641, 2)
    assert outer["minusLoss"] == F(6561, 2)
    assert outer["central"] == 2020 and outer["analytic"] == 2000
    for patch in fixture["badPatches"]:
        try:
            expectation(base | {key: F(str(value)) for key, value in patch.items()})
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted {patch}")
    for key in base:
        missing = dict(base)
        del missing[key]
        for invalid_state in (missing, base | {key: None}, base | {key: True},
                              base | {key: "1"}, base | {key: []}, base | {key: float("nan")}):
            try:
                expectation(invalid_state)
            except ValueError:
                pass
            else:
                raise AssertionError(f"Accepted invalid {key}")
    for state in (None, [], base | {"width": F(2)}):
        try:
            expectation(state)
        except ValueError:
            pass
        else:
            raise AssertionError("Accepted undeclared record")


if __name__ == "__main__":
    self_check()
    print("IV-11 independent Fraction assertions completed.")
