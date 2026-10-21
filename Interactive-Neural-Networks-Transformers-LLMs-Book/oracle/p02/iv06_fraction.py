"""IV-06 independent expanded-polynomial Fraction authority; authored, not run.

Inputs are exact int/Fraction values. This does not import the DAG, NumPy
reference, IV-07 implementation, or any fixture generator.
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
    # Expanded in the independent input variables, not a replay of the DAG.
    loss = (w**4*x**4 + 2*w**3*x**3 + (1+2*c)*w**2*x**2
            + 2*c*w*x + c*c) / 2
    values = dict(q=w*x, r=w*x+b, s=w*w*x*x,
                  prediction=w*w*x*x+w*x+b, error=w*w*x*x+w*x+c,
                  loss=loss)
    assert loss == values["error"]**2 / 2
    factors = dict(q_w=x, q_x=w, r_q=F(1), r_b=F(1),
                   s_left=w*x, s_right=w*x, prediction_r=F(1),
                   prediction_s=F(1), error_prediction=F(1), error_y=F(-1),
                   loss_error=values["error"])
    return values, factors


def self_check():
    path = Path(__file__).resolve().parents[2] / "fixtures/p02/iv06.json"
    fixture = json.loads(path.read_text())
    base = {key: F(str(value)) for key, value in fixture["defaultState"].items()}
    for case in fixture["cases"]:
        state = base | {key: F(str(value)) for key, value in case["patch"].items()}
        values, factors = expectation(state)
        assert values == {key: F(value) for key, value in case["expected"].items()}, case["id"]
        expected_factors = fixture["localConstants"] | case["locals"]
        assert factors == {key: F(value) for key, value in expected_factors.items()}, case["id"]
    assert expectation(base | {"ignored": object()}) == expectation(base)
    for key in base:
        for invalid in (None, True, "1", float("nan"), float("inf"), F(100001, 1000)):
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
    print("IV-06 independent Fraction assertions completed.")
