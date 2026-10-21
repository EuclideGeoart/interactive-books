"""Independent expanded-polynomial IV-08 authority; authored, NOT EXECUTED.

No NumPy/TS import, training run, floating oracle, or fixture generation.
The companion worksheet establishes every literal before this source.
"""
from fractions import Fraction as F
import json
from pathlib import Path


PARAMETERS = ("w1", "b1", "w2", "b2")


def polynomial(state: dict[str, F]) -> tuple[F, F, tuple[F, F, F, F]]:
    """Differentiate the piecewise polynomial, rather than replay a backward DAG."""
    x, w1, b1, w2 = (state[key] for key in ("x", "w1", "b1", "w2"))
    z, c = w1 * x + b1, state["b2"] - state["y"]
    if z > 0:
        loss = (w2**2 * z**2 + 2 * w2 * z * c + c**2) / 2
        gradients = (
            x * (w2**2 * z + w2 * c),
            w2**2 * z + w2 * c,
            w2 * z**2 + z * c,
            w2 * z + c,
        )
    else:
        # At zero these are selected backward values, not a classical gradient.
        loss, gradients = c**2 / 2, (F(0), F(0), F(0), c)
    return z, loss, gradients


def expectations(state: dict[str, F]) -> dict[str, F]:
    if state["eta"] < 0:
        raise ValueError("The learning rate must be nonnegative.")
    z, loss, gradients = polynomial(state)
    a = max(F(0), z)
    prediction = state["w2"] * a + state["b2"]
    error = prediction - state["y"]
    # Each new parameter uses the old polynomial gradient: simultaneous SGD.
    updated = dict(state)
    for key, gradient in zip(PARAMETERS, gradients):
        updated[key] = state[key] - state["eta"] * gradient
    next_z, next_loss, _ = polynomial(updated)
    next_prediction = updated["w2"] * max(F(0), next_z) + updated["b2"]
    dw1, db1, dw2, db2 = gradients
    return {
        "z1": z, "a1": a, "prediction": prediction, "error": error, "loss": loss,
        "dPrediction": error, "dW1": dw1, "dB1": db1, "dW2": dw2, "dB2": db2,
        "dA1": state["w2"] * error, "dZ1": db1,
        "nextW1": updated["w1"], "nextB1": updated["b1"],
        "nextW2": updated["w2"], "nextB2": updated["b2"],
        "nextZ1": next_z, "nextPrediction": next_prediction, "nextLoss": next_loss,
    }


def self_check() -> None:
    fixture_path = Path(__file__).resolve().parents[2] / "fixtures/p02/iv08.json"
    fixture = json.loads(fixture_path.read_text(encoding="utf-8"))
    assert fixture["parameterOrder"] == list(PARAMETERS)
    assert {case["id"] for case in fixture["cases"]} == {
        "canonical", "inactive", "kink", "eta-zero", "eta-too-large", "other-active"
    }
    results = {}
    for case in fixture["cases"]:
        state = {key: F(str(value)) for key, value in case["state"].items()}
        actual = expectations(state)
        expected = {key: F(value) for key, value in case["expected"].items()}
        assert actual == expected, (case["id"], actual, expected)
        z, a, error = actual["z1"], actual["a1"], actual["error"]
        slope = F(1) if z > 0 else F(0)
        # Local-factor chain rule is independently compared with the polynomial.
        local_gradient = (
            error * state["w2"] * slope * state["x"],
            error * state["w2"] * slope,
            error * a,
            error,
        )
        assert local_gradient == tuple(actual[key] for key in ("dW1", "dB1", "dW2", "dB2"))
        assert actual["loss"] == error**2 / 2
        assert actual["nextLoss"] == (actual["nextPrediction"] - state["y"])**2 / 2
        results[case["id"]] = actual

    canonical = results["canonical"]
    assert canonical["loss"] == F(49, 32)
    assert tuple(canonical[key] for key in ("dW1", "dB1", "dW2", "dB2")) == (F(7, 4), F(7, 8), F(-7, 2), F(-7, 4))
    assert tuple(canonical[key] for key in ("nextW1", "nextB1", "nextW2", "nextB2")) == (F(25, 32), F(-7, 64), F(-1, 16), F(15, 32))
    assert canonical["nextLoss"] == F(405769, 2097152)
    assert results["eta-zero"]["nextLoss"] == canonical["loss"]
    assert results["eta-too-large"]["nextLoss"] == F(121, 32) > canonical["loss"]
    assert results["inactive"]["dW2"] == 0 and results["inactive"]["dB2"] != 0
    assert results["kink"]["dZ1"] == 0
    # For the kink fixture: left and right b1 slopes differ (0 versus 3/8).
    assert F(0) != F(-3, 4) * F(-1, 2)
    negative = {key: F(str(value)) for key, value in fixture["cases"][0]["state"].items()}
    negative["eta"] = F(-1, 8)
    try:
        expectations(negative)
    except ValueError:
        pass
    else:
        raise AssertionError("Negative learning rate was accepted.")


if __name__ == "__main__":
    self_check()
    print("IV-08 exact polynomial, local-factor and hand-fixture assertions completed.")
