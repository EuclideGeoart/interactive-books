"""IV-01 independent polynomial/closed-update authority; authored, not run."""
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(s):
    x, y, w, b, eta = (s[k] for k in ("x", "y", "w", "b", "eta"))
    if s["update"] not in (0, 1) or eta < 0:
        raise ValueError("Discrete update choice and nonnegative rate required.")
    prediction, c = w*x+b, b-y
    loss = (w*w*x*x + 2*w*x*c + c*c) / 2
    error = prediction-y
    dw, db = x*error, error
    proposed_w, proposed_b = w-eta*dw, b-eta*db
    # Closed form for the complete affine update, not a copied forward trace.
    fresh_prediction = prediction-eta*error*(x*x+1)
    fresh_loss = (fresh_prediction-y)**2/2
    assert fresh_prediction == proposed_w*x+proposed_b
    return dict(prediction=prediction, loss=loss, dW=dw, dB=db,
                proposedW=proposed_w, proposedB=proposed_b,
                freshPrediction=fresh_prediction, freshLoss=fresh_loss,
                shownPrediction=fresh_prediction if s["update"] else prediction,
                shownLoss=fresh_loss if s["update"] else loss)


def self_check():
    path = Path(__file__).resolve().parents[2] / "fixtures/p01/iv01.json"
    fixture = json.loads(path.read_text())
    for case in fixture["cases"]:
        state = {k:F(str(v)) for k,v in (fixture["defaultState"] | case["patch"]).items()}
        assert expectation(state) == {k:F(v) for k,v in case["expected"].items()}, case["id"]
    base = {k:F(str(v)) for k,v in fixture["defaultState"].items()}
    assert expectation(base)["prediction"] == expectation(base | {"y":F(1)})["prediction"]
    assert expectation(base | {"update":F(1), "eta":F(2)})["freshLoss"] > expectation(base)["loss"]


if __name__ == "__main__":
    self_check()
    print("IV-01 exact polynomial and one-update assertions completed.")
