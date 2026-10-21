"""IV-07 independently differentiated input polynomial; authored, not run.

The gradient authority is term-by-term differentiation of an expanded quartic.
Edge sums are secondary checks against that authority, not its implementation.
"""
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(state):
    required = ("x", "w", "b", "y")
    for key in required:
        if (key not in state or isinstance(state[key], bool)
                or not isinstance(state[key], (int, F)) or abs(state[key]) > 100):
            raise ValueError(f"{key} must be an exact finite scalar in [-100,100].")
    x, w, b, y = (F(state[key]) for key in required)
    c = b - y
    loss = (w**4*x**4 + 2*w**3*x**3 + (1+2*c)*w**2*x**2
            + 2*c*w*x + c*c) / 2
    d_w = 2*w**3*x**4 + 3*w**2*x**3 + (1+2*c)*w*x*x + c*x
    d_x = 2*w**4*x**3 + 3*w**3*x*x + (1+2*c)*w*w*x + c*w
    d_b = w*w*x*x + w*x + c
    # Derivative of the expanded quartic in q, independently of the edge sum.
    q = w*x
    d_q = 2*q**3 + 3*q*q + (1+2*c)*q + c
    expected = dict(loss=loss, adjLoss=F(1), adjError=d_b,
                    adjPrediction=d_b, adjR=d_b, adjS=d_b,
                    adjQ=d_q, adjX=d_x, adjW=d_w, adjB=d_b, adjY=-d_b)
    contributions = [d_b, d_b*q, d_b*q]
    accumulators = [d_b, d_b+d_b*q, d_b+2*d_b*q]
    assert loss == d_b*d_b/2
    assert sum(contributions) == d_q == accumulators[-1]
    assert d_w == d_q*x and d_x == d_q*w
    return expected, contributions, accumulators


def self_check():
    path = Path(__file__).resolve().parents[2] / "fixtures/p02/iv07.json"
    fixture = json.loads(path.read_text())
    base = {key: F(str(value)) for key, value in fixture["defaultState"].items()}
    assert fixture["inputOrder"] == ["x", "w", "b", "y"]
    assert fixture["jacobianShape"] == [1, 4]
    assert fixture["columnGradientShape"] == [4, 1]
    assert fixture["contributionOrder"] == ["r", "s_left", "s_right"]
    for case in fixture["cases"]:
        state = base | {key: F(str(value)) for key, value in case["patch"].items()}
        expected, contributions, accumulators = expectation(state)
        assert expected == {key: F(value) for key, value in case["expected"].items()}, case["id"]
        assert contributions == list(map(F, case["contributions"])), case["id"]
        assert accumulators == list(map(F, case["accumulators"])), case["id"]
    # Two cases deliberately defeat overwrite/deduplication of the square slots.
    cancellation = expectation(base | {"w": F(-1, 4)})[0]
    assert cancellation["adjQ"] == cancellation["adjW"] == cancellation["adjX"] == 0
    assert cancellation["adjB"] == F(-1, 4)
    zero_q = expectation(base | {"w": F(0), "b": F(0)})[0]
    assert zero_q["adjW"] == -2 and zero_q["adjQ"] == -1
    assert expectation(base | {"update": F(1), "eta": object()}) == expectation(base)
    for key in base:
        for invalid in (None, True, "1", float("nan"), float("inf"), F(-100001, 1000)):
            try:
                expectation(base | {key: invalid})
            except ValueError:
                pass
            else:
                raise AssertionError(f"Accepted invalid {key}: {invalid}")
        missing = dict(base)
        del missing[key]
        try:
            expectation(missing)
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted missing {key}")
    for patch in fixture["badPatches"]:
        try:
            expectation(base | {key: F(str(value)) for key, value in patch.items()})
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted out-of-bounds state: {patch}")
    for key in base:
        for boundary in (-100, 100):
            expectation(base | {key: F(boundary)})


if __name__ == "__main__":
    self_check()
    print("IV-07 independent Fraction assertions completed.")
