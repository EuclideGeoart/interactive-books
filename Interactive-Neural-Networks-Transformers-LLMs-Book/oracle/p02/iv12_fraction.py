"""IV-12 independent sample-polynomial/Fraction history. AUTHORED, NOT RUN."""
from fractions import Fraction as F
import json
from pathlib import Path


def expectation(state):
    bounds = {"w": (-10, 10), "eta": (0, 2), "batchSize": (1, 2),
              "order": (0, 1), "steps": (1, 8)}
    if not isinstance(state, dict) or set(state) != set(bounds):
        raise ValueError("Supply exactly the five declared starting fields.")
    for key, (low, high) in bounds.items():
        value = state[key]
        if isinstance(value, bool) or not isinstance(value, (int, F)) or not low <= value <= high:
            raise ValueError(f"Invalid exact scalar {key}.")
    if any(F(state[key]).denominator != 1 for key in ("batchSize", "order", "steps")):
        raise ValueError("Choices and step count must be integers.")
    w, eta = F(state["w"]), F(state["eta"])
    size, order, count = (int(state[key]) for key in ("batchSize", "order", "steps"))
    # Expanded objective and independently differentiated sample polynomials.
    objective = lambda z: (5*z*z-2*z+1)/4
    sample_loss = lambda z: [(z*z-2*z+1)/2, 2*z*z]
    history = dict(w=[w], loss=[objective(w)], batches=[], gradientSums=[],
                   gradients=[], batchLoss=[], details=[])
    for index in range(count):
        ids = [0, 1] if size == 2 else [(index+order) % 2]
        predictions, errors, partials = [w, 2*w], [w-1, 2*w], [w-1, 4*w]
        gradient_sum = sum((partials[sample] for sample in ids), F(0))
        gradient = gradient_sum/size
        losses = sample_loss(w)
        selected_loss = sum((losses[sample] for sample in ids), F(0))/size
        delta = eta*gradient
        history["details"].append(dict(predictions=[predictions[j] for j in ids],
                                       errors=[errors[j] for j in ids],
                                       partials=[partials[j] for j in ids],
                                       divisor=F(size), delta=delta))
        history["batches"].append(ids)
        history["gradientSums"].append(gradient_sum)
        history["gradients"].append(gradient)
        history["batchLoss"].append(selected_loss)
        w -= delta
        history["w"].append(w)
        history["loss"].append(objective(w))
    return history


def self_check():
    fixture = json.loads((Path(__file__).resolve().parents[2]/"fixtures/p02/iv12.json").read_text())
    base = {key: F(str(value)) for key, value in fixture["defaultState"].items()}
    for case in fixture["cases"]:
        state = base | {key: F(str(value)) for key, value in case["patch"].items()}
        actual = expectation(state)
        for key in ("w", "loss", "gradientSums", "gradients", "batchLoss"):
            assert actual[key] == list(map(F, case[key])), (case["id"], key)
        assert actual["batches"] == case["batches"]
    minimum = expectation(base | {"w": F(1, 5)})
    assert minimum["w"] == [F(1, 5)]*3
    assert minimum["loss"] == [F(1, 5)]*3
    # A legal starting value can leave the editor range on an actual update.
    outside = expectation(base | {"w": F(10), "eta": F(2), "steps": F(1)})
    assert outside["w"] == [F(10), F(-39)]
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
        for state in (missing, base | {key: True}, base | {key: None}, base | {key: "1"},
                      base | {key: []}, base | {key: float("inf")}):
            try:
                expectation(state)
            except ValueError:
                pass
            else:
                raise AssertionError(f"Accepted malformed {key}")
    for state in (None, [], base | {"samples": F(3)}):
        try:
            expectation(state)
        except ValueError:
            pass
        else:
            raise AssertionError("Accepted undeclared data")


if __name__ == "__main__":
    self_check()
    print("IV-12 independent Fraction assertions completed.")
