"""Independent expanded per-sample polynomials for IV-10; authored, NOT RUN.

No implementation imports, NumPy, autograd, finite differences or generators.
Shared parameters accumulate independently differentiated sample polynomials.
"""
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(state):
    keys = ("x00", "x01", "x10", "x11", "w00", "w01", "w10", "w11",
            "b0", "b1", "y00", "y01", "y10", "y11", "reduction",
            "g0", "g1", "v0", "v1")
    if not isinstance(state, dict):
        raise ValueError("Use the declared two-sample, two-output scalar record.")
    if any(key not in keys for key in state):
        raise ValueError("Unknown fields cannot alter the declared fixed axes.")
    for key in keys:
        if (key not in state or isinstance(state[key], bool)
                or not isinstance(state[key], (int, F)) or abs(state[key]) > 20):
            raise ValueError(f"{key} must be an exact finite scalar in [-20,20].")
    if state["reduction"] not in (0, 1):
        raise ValueError("reduction must be 0 (sum) or 1 (sample mean).")
    q = {key: F(state[key]) for key in keys}
    factor = F(1, 2) if q["reduction"] == 1 else F(1)
    predictions, errors, sample_losses, raw_dw, raw_dx = [], [], [], [], []
    for sample in range(2):
        x0, x1 = q[f"x{sample}0"], q[f"x{sample}1"]
        sample_loss, dx0, dx1 = F(0), F(0), F(0)
        for output in range(2):
            w0, w1 = q[f"w{output}0"], q[f"w{output}1"]
            r = q[f"b{output}"]-q[f"y{sample}{output}"]
            # Differentiate the expanded quadratic, not E outer X from A.
            sample_loss += (w0*w0*x0*x0+w1*w1*x1*x1+r*r
                            + 2*w0*w1*x0*x1+2*w0*r*x0+2*w1*r*x1)/2
            raw_dw.extend([w0*x0*x0+w1*x0*x1+r*x0,
                           w1*x1*x1+w0*x0*x1+r*x1])
            dx0 += w0*w0*x0+w0*w1*x1+w0*r
            dx1 += w1*w1*x1+w0*w1*x0+w1*r
            errors.append(w0*x0+w1*x1+r)
            predictions.append(w0*x0+w1*x1+q[f"b{output}"])
        sample_losses.append(sample_loss)
        raw_dx.extend([dx0, dx1])
    # Sum corresponding coefficient partials over samples, then scale once.
    dw = [factor*(raw_dw[index]+raw_dw[4+index]) for index in range(4)]
    db = [factor*(errors[output]+errors[2+output]) for output in range(2)]
    dx = [factor*value for value in raw_dx]
    vjp = [q["g0"]*q["w00"]+q["g1"]*q["w10"],
           q["g0"]*q["w01"]+q["g1"]*q["w11"]]
    jvp = [q["w00"]*q["v0"]+q["w01"]*q["v1"],
           q["w10"]*q["v0"]+q["w11"]*q["v1"]]
    assert sample_losses == [(errors[2*s]**2+errors[2*s+1]**2)/2 for s in range(2)]
    for sample in range(2):
        for output in range(2):
            for feature in range(2):
                assert raw_dw[4*sample+2*output+feature] == errors[2*sample+output]*q[f"x{sample}{feature}"]
        for feature in range(2):
            assert raw_dx[2*sample+feature] == sum(errors[2*sample+o]*q[f"w{o}{feature}"] for o in range(2))
    return {
        "scalars": dict(loss=factor*sum(sample_losses), factor=factor),
        "arrays": dict(predictions=predictions, errors=errors, sampleLosses=sample_losses,
                       perSampleDW=raw_dw, dW=dw, dB=db, dX=dx, vjp=vjp, jvp=jvp),
    }


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]
                          / "fixtures/p02/iv10.json").read_text())
    base = {key: F(str(value)) for key, value in fixture["defaultState"].items()}
    assert len(base) == 19
    for case in fixture["cases"]:
        state = base | {key: F(str(value)) for key, value in case["patch"].items()}
        result = expectation(state)
        assert result["scalars"] == {key: F(value) for key, value in case["scalars"].items()}, case["id"]
        assert result["arrays"] == {key: list(map(F, values)) for key, values in case["arrays"].items()}, case["id"]
        summed = expectation(state | {"reduction": F(0)})
        mean = expectation(state | {"reduction": F(1)})
        assert summed["scalars"]["loss"] == 2*mean["scalars"]["loss"]
        for key in ("dW", "dB", "dX"):
            assert summed["arrays"][key] == [2*value for value in mean["arrays"][key]]
        for key in ("predictions", "errors", "sampleLosses", "perSampleDW", "vjp", "jvp"):
            assert summed["arrays"][key] == mean["arrays"][key]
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
        for boundary in ((0, 1) if key == "reduction" else (-20, 20)):
            expectation(base | {key: F(boundary)})
    for patch in fixture["badPatches"]:
        try:
            expectation(base | {key: F(str(value)) for key, value in patch.items()})
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted invalid patch {patch}")
    original = expectation(base)
    zero_demo = expectation(base | {key: F(0) for key in ("g0", "g1", "v0", "v1")})
    assert zero_demo["scalars"] == original["scalars"]
    for key in ("dW", "dB", "dX", "perSampleDW"):
        assert zero_demo["arrays"][key] == original["arrays"][key]
    assert zero_demo["arrays"]["vjp"] == zero_demo["arrays"]["jvp"] == [0, 0]
    for patch in ({"ignored": F(0)}, {"samples": F(3)}, {"W": [[1, 2], [3, 4]]}):
        try:
            expectation(base | patch)
        except ValueError:
            pass
        else:
            raise AssertionError(f"Accepted unsupported fields {patch}")


if __name__ == "__main__":
    self_check()
    print("IV-10 independent Fraction assertions completed.")
