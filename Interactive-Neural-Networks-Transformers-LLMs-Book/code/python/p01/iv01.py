"""IV-01: a fixed scalar neuron, an explicit proposal, and optionally one update."""
import numpy as np
from reference import validate, choice, finite, guarded, tensor, step, result, run

DEFAULT_IV01 = {"x": 2, "y": 5, "w": 1, "b": 0, "eta": 0.125, "update": 0}


@guarded
def derive_iv01(state):
    """Every update uses both derivatives at the original parameter state."""
    s = validate(state, DEFAULT_IV01, {"eta": (0, 2)})
    choice(s["update"], [0, 1], "update")
    x, y, w, b, eta, update = (s[key] for key in DEFAULT_IV01)
    # Prediction does not read y. The target enters only the loss calculation.
    product = finite(w * x, "w*x")
    prediction = finite(product + b, "prediction")
    error = finite(prediction - y, "error")
    squaredError = finite(error * error, "squaredError")
    loss = finite(squaredError / np.float64(2), "loss")
    dW = finite(error * x, "dW")
    dB = error
    deltaW = finite(eta * dW, "deltaW")
    deltaB = finite(eta * dB, "deltaB")
    proposedW = finite(w - deltaW, "proposedW")
    proposedB = finite(b - deltaB, "proposedB")
    # Fixed mode shows the proposal but does not apply it.
    nextW, nextB = (proposedW, proposedB) if update == 1 else (w, b)
    nextProduct = finite(nextW * x, "nextProduct")
    nextPrediction = finite(nextProduct + nextB, "nextPrediction")
    nextError = finite(nextPrediction - y, "nextError")
    nextSquaredError = finite(nextError * nextError, "nextSquaredError")
    nextLoss = finite(nextSquaredError / np.float64(2), "nextLoss")
    updated = dict(s, w=nextW, b=nextB)
    steps = [
        step("forward", "Fixed forward calculation", "prediction=w*x+b", "The target is not an operand of the prediction.", {"w": w, "x": x, "b": b}, {"product": product, "prediction": prediction}, s),
        step("loss", "Compare with the target", "error=prediction-y; loss=error*error/2", "Changing y changes loss, not the fixed prediction.", {"prediction": prediction, "y": y}, {"error": error, "squaredError": squaredError, "loss": loss}, s),
        step("gradients", "Local loss sensitivities", "dW=error*x; dB=error", "Both gradients use the original parameters.", {"error": error, "x": x}, {"dW": dW, "dB": dB}, s),
        step("proposal", "Proposed simultaneous update", "proposedW=w-eta*dW; proposedB=b-eta*dB", "A proposal is not an applied update.", {"w": w, "b": b, "eta": eta, "dW": dW, "dB": dB}, {"deltaW": deltaW, "deltaB": deltaB, "proposedW": proposedW, "proposedB": proposedB}, s),
        step("apply", "Apply exactly one simultaneous update" if update == 1 else "Keep the parameters fixed", "nextParameters = update ? proposedParameters : originalParameters", "Only update=1 applies the proposal.", {"update": update, "w": w, "b": b, "proposedW": proposedW, "proposedB": proposedB}, {"nextW": nextW, "nextB": nextB}, updated),
        step("fresh", "Fresh prediction and loss", "nextPrediction=nextW*x+nextB; nextLoss=(nextPrediction-y)^2/2", "Recompute the actual outcome.", {"nextW": nextW, "x": x, "nextB": nextB, "y": y}, {"nextProduct": nextProduct, "nextPrediction": nextPrediction, "nextError": nextError, "nextSquaredError": nextSquaredError, "nextLoss": nextLoss}, updated),
    ]
    tensors = [tensor("parametersBefore", [2, 1], ["parameter", "column"], [w, b], "Authored toy: rows w,b; original values."),
               tensor("gradients", [2, 1], ["parameter", "column"], [dW, dB], "Analytic gradients; rows w,b."),
               tensor("parametersProposed", [2, 1], ["parameter", "column"], [proposedW, proposedB], "One SGD proposal; rows w,b."),
               tensor("parametersAfter", [2, 1], ["parameter", "column"], [nextW, nextB], "Applied values conditional on update; rows w,b.")]
    return result(tensors, steps, {"prediction": prediction, "loss": loss, "nextPrediction": nextPrediction, "nextLoss": nextLoss,
                                  "error": error, "dW": dW, "dB": dB, "proposedW": proposedW, "proposedB": proposedB,
                                  "nextW": nextW, "nextB": nextB, "update": update})


if __name__ == "__main__":
    run(derive_iv01, DEFAULT_IV01)
