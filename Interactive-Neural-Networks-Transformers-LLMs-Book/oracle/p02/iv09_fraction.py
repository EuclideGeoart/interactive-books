"""Independent piecewise-polynomial Fraction authority for IV-09; NOT RUN.

Derived from p02b before inspecting A. No model, NumPy, reference or generator
imports. Exact-zero ReLU uses a selected slope; it is not a derivative claim.
"""
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(state):
    keys = ("x0", "x1", "w00", "w01", "w10", "w11",
            "b0", "b1", "v0", "v1", "c", "y")
    if not isinstance(state, dict):
        raise ValueError("Use a fixed two-input, two-hidden-neuron scalar record.")
    if any(key not in keys for key in state):
        raise ValueError("Unknown fields cannot alter the declared fixed axes.")
    for key in keys:
        if (key not in state or isinstance(state[key], bool)
                or not isinstance(state[key], (int, F)) or abs(state[key]) > 20):
            raise ValueError(f"{key} must be an exact finite scalar in [-20,20].")
    x0, x1, w00, w01, w10, w11, b0, b1, v0, v1, c, y = (
        F(state[key]) for key in keys)
    z = [w00*x0+w01*x1+b0, w10*x0+w11*x1+b1]
    slopes = [F(value > 0) for value in z]
    a = [slopes[h]*z[h] for h in range(2)]
    s0, s1 = slopes
    # Expand a fixed-region polynomial in independent inputs, not a reverse trace.
    k0 = v0*s0*w00+v1*s1*w10
    k1 = v0*s0*w01+v1*s1*w11
    k2 = c-y+v0*s0*b0+v1*s1*b1
    residual = k0*x0+k1*x1+k2
    loss = (k0*k0*x0*x0+k1*k1*x1*x1+k2*k2
            + 2*k0*k1*x0*x1+2*k0*k2*x0+2*k1*k2*x1)/2
    d_x = [k0*k0*x0+k0*k1*x1+k0*k2,
           k1*k1*x1+k0*k1*x0+k1*k2]
    d_a = [residual*v0, residual*v1]
    d_z = [residual*v0*s0, residual*v1*s1]
    d_w = [residual*v0*s0*x0, residual*v0*s0*x1,
           residual*v1*s1*x0, residual*v1*s1*x1]
    contributions = [w00*d_z[0], w10*d_z[1],
                     w01*d_z[0], w11*d_z[1]]
    assert loss == residual*residual/2
    assert d_x == [contributions[0]+contributions[1],
                   contributions[2]+contributions[3]]
    assert d_x == [residual*k0, residual*k1]
    return {
        "scalars": dict(prediction=residual+y, error=residual, loss=loss, dC=residual),
        "arrays": dict(z=z, a=a, slopes=slopes,
                       dV=[residual*s0*z[0], residual*s1*z[1]],
                       dA=d_a, dZ=d_z, dW=d_w, dB=d_z, dX=d_x,
                       inputContributions=contributions, forwardJacobian=[k0, k1]),
    }


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]
                          / "fixtures/p02/iv09.json").read_text())
    base = {key: F(str(value)) for key, value in fixture["defaultState"].items()}
    assert len(base) == 12
    for case in fixture["cases"]:
        state = base | {key: F(str(value)) for key, value in case["patch"].items()}
        result = expectation(state)
        assert result["scalars"] == {key: F(value) for key, value in case["scalars"].items()}, case["id"]
        assert result["arrays"] == {key: list(map(F, values)) for key, values in case["arrays"].items()}, case["id"]
    for key in base:
        for invalid in (None, True, "1", [], {}, float("nan"), float("inf"),
                        float("-inf"), F(20001, 1000), F(-20001, 1000)):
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
        for boundary in (-20, 20):
            expectation(base | {key: F(boundary)})
    for patch in fixture["badPatches"]:
        try:
            expectation(base | {key: F(str(value)) for key, value in patch.items()})
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted out-of-bounds {patch}")
    inactive = expectation(base | {"b1": F(1, 2)})
    kink = expectation(base | {"b1": F(2)})
    assert inactive["scalars"] == kink["scalars"]
    assert inactive["arrays"]["dZ"] == kink["arrays"]["dZ"]
    assert kink["arrays"]["z"][1] == kink["arrays"]["slopes"][1] == 0
    assert kink["arrays"]["dA"][1] != 0
    for patch in ({"ignored": F(0)}, {"width": F(3)}, {"W": [[1, 2], [3, 4]]}):
        try:
            expectation(base | patch)
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted unsupported fields {patch}")


if __name__ == "__main__":
    self_check()
    print("IV-09 independent Fraction assertions completed.")
