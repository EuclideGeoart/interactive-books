"""IV-08: explicit NumPy scalar backpropagation, not autograd.

Later owner-run JSON CLI examples (not executed during the resource hold):
    python code/python/p02/iv08.py
    python code/python/p02/iv08.py '{"x":2,"y":1,"w1":1,"b1":0,"w2":-0.5,"b2":0.25,"eta":0.125}'
    python code/python/p02/iv08.py - < state.json

All seven fields are required when supplying a state. Inputs/parameters have
absolute value at most 100; eta is in [0,2]. Bounds apply to the supplied state,
not to the computed update. All arithmetic uses NumPy float64 scalars.
"""

import argparse
import json
import sys

import numpy as np


DEFAULT_IV08 = {
    "x": 2, "y": 1, "w1": 1, "b1": 0, "w2": -0.5, "b2": 0.25, "eta": 0.125,
}


class ParseFault(ValueError):
    """Owned JSON syntax/profile failure, separate from numerical validation."""


_JSON_INT = int


def _members(pairs):
    value = {}
    for key, member in pairs:
        if key in value:
            raise ParseFault("Duplicate JSON object members are not allowed.")
        value[key] = member
    return value


def _constant(token):
    raise ParseFault(f"Nonstandard JSON constant {token} is not allowed.")


def _integer(token):
    if token == "-0":
        return -0.0
    try:
        return _JSON_INT(token)
    except ValueError as error:
        if type(error) is not ValueError:
            raise
        raise ParseFault("JSON integer exceeds the interpreter's conversion capacity.") from error


class NumericalFault(ValueError):
    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def finite(value, label):
    # Reject implicit string, boolean and array-to-scalar coercions at the boundary.
    if isinstance(value, bool) or not isinstance(value, (int, float, np.integer, np.floating)):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    try:
        value = np.float64(value)
    except (OverflowError, ValueError) as error:
        raise NumericalFault("NONFINITE", f"{label} must be finite.") from error
    if not np.isfinite(value):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    return value


def bounded(value, minimum, maximum, label):
    value = finite(value, label)
    if value < minimum or value > maximum:
        raise NumericalFault("INVALID_INPUT", f"{label} must be between {minimum} and {maximum}.")
    return value


def tensor(identifier, value, provenance):
    # A one-element [1,1] record preserves the mathematical column convention.
    return {
        "id": identifier, "shape": [1, 1], "axes": ["row", "column"],
        "dtype": "float64", "values": [float(value)],
        "provenance": provenance, "precision": 8,
    }



# Fresh loss evaluations for the optional diagnostic; no backward values reused.
def diagnostic_forward(state):
    x, y = state["x"], state["y"]
    w1, b1, w2, b2 = state["w1"], state["b1"], state["w2"], state["b2"]
    firstProduct = finite(w1 * x, "diagnostic w1*x")
    z1 = finite(firstProduct + b1, "diagnostic z1")
    a1 = finite(np.float64(z1 if z1 > 0 else 0), "diagnostic a1")
    secondProduct = finite(w2 * a1, "diagnostic w2*a1")
    prediction = finite(secondProduct + b2, "diagnostic prediction")
    error = finite(prediction - y, "diagnostic error")
    errorSquared = finite(error * error, "diagnostic errorSquared")
    loss = finite(errorSquared / np.float64(2), "diagnostic loss")
    return {"z1": z1, "prediction": prediction, "loss": loss}

def derive_iv08(state):
    """Return the same numeric output names and operation IDs as deriveIV08."""
    try:
        values = {}
        for key in DEFAULT_IV08:
            values[key] = bounded(state.get(key), 0 if key == "eta" else -100,
                                  2 if key == "eta" else 100, key)
        x, y = values["x"], values["y"]
        w1, b1, w2, b2 = values["w1"], values["b1"], values["w2"], values["b2"]
        eta = values["eta"]

        # Forward pass: each product and sum is recorded before it is reused.
        firstProduct = finite(w1 * x, "w1*x")
        z1 = finite(firstProduct + b1, "z1")
        a1 = finite(np.float64(z1 if z1 > 0 else 0), "a1")
        secondProduct = finite(w2 * a1, "w2*a1")
        prediction = finite(secondProduct + b2, "prediction")
        error = finite(prediction - y, "error")
        errorSquared = finite(error * error, "errorSquared")
        loss = finite(errorSquared / np.float64(2), "loss")

        # Reverse chain rule: incoming loss sensitivity times the local factor.
        dLossDError = error  # d(error**2/2)/dError = error.
        dErrorDPrediction = np.float64(1)
        dPrediction = finite(dLossDError * dErrorDPrediction, "dPrediction")
        dPredictionDW2 = a1
        dW2 = finite(dPrediction * dPredictionDW2, "dW2")
        dPredictionDB2 = np.float64(1)
        dB2 = finite(dPrediction * dPredictionDB2, "dB2")
        dPredictionDA1 = w2  # Original w2, never the updated output weight.
        dA1 = finite(dPrediction * dPredictionDA1, "dA1")
        # At z1=0 the derivative is undefined; deliberately choose subgradient 0.
        dA1DZ1 = np.float64(1 if z1 > 0 else 0)
        dZ1 = finite(dA1 * dA1DZ1, "dZ1")
        dZ1DW1 = x
        dW1 = finite(dZ1 * dZ1DW1, "dW1")
        dZ1DB1 = np.float64(1)
        dB1 = finite(dZ1 * dZ1DB1, "dB1")

        # Simultaneous SGD: first compute every delta from the original gradient.
        deltaW1 = finite(eta * dW1, "eta*dW1")
        deltaB1 = finite(eta * dB1, "eta*dB1")
        deltaW2 = finite(eta * dW2, "eta*dW2")
        deltaB2 = finite(eta * dB2, "eta*dB2")
        nextW1 = finite(w1 - deltaW1, "nextW1")
        nextB1 = finite(b1 - deltaB1, "nextB1")
        nextW2 = finite(w2 - deltaW2, "nextW2")
        nextB2 = finite(b2 - deltaB2, "nextB2")

        # Fresh forward pass: re-evaluate ReLU rather than reusing a1.
        nextFirstProduct = finite(nextW1 * x, "nextW1*x")
        nextZ1 = finite(nextFirstProduct + nextB1, "nextZ1")
        nextA1 = finite(np.float64(nextZ1 if nextZ1 > 0 else 0), "nextA1")
        nextSecondProduct = finite(nextW2 * nextA1, "nextW2*nextA1")
        nextPrediction = finite(nextSecondProduct + nextB2, "nextPrediction")
        nextError = finite(nextPrediction - y, "nextError")
        nextErrorSquared = finite(nextError * nextError, "nextErrorSquared")
        nextLoss = finite(nextErrorSquared / np.float64(2), "nextLoss")

        outputs = {
            "prediction": prediction, "loss": loss, "nextPrediction": nextPrediction, "nextLoss": nextLoss,
            "z1": z1, "a1": a1, "error": error, "dPrediction": dPrediction,
            "dW1": dW1, "dB1": dB1, "dW2": dW2, "dB2": dB2, "dA1": dA1, "dZ1": dZ1,
            "nextW1": nextW1, "nextB1": nextB1, "nextW2": nextW2, "nextB2": nextB2, "nextZ1": nextZ1,
        }
        steps = [
            {
                "id": "forward-hidden", "label": "First affine layer", "equation": "z1 = w1*x + b1",
                "explanation": "Multiply the input by the first weight, then add its bias.",
                "inputs": {"w1": w1, "x": x, "b1": b1}, "outputs": {"firstProduct": firstProduct, "z1": z1},
            },
            {
                "id": "forward-relu", "label": "Hidden ReLU", "equation": "a1 = max(0, z1)",
                "explanation": "Keep a positive preactivation; replace a nonpositive one by zero.",
                "inputs": {"z1": z1}, "outputs": {"a1": a1},
            },
            {
                "id": "forward-output", "label": "Second affine layer", "equation": "prediction = w2*a1 + b2",
                "explanation": "The output is linear: multiply the hidden activation, then add b2.",
                "inputs": {"w2": w2, "a1": a1, "b2": b2}, "outputs": {"secondProduct": secondProduct, "prediction": prediction},
            },
            {
                "id": "forward-loss", "label": "Error and half-squared loss", "equation": "error = prediction-y; loss = error*error/2",
                "explanation": "Use one sample, with no batch sum or averaging.",
                "inputs": {"prediction": prediction, "y": y}, "outputs": {"error": error, "errorSquared": errorSquared, "loss": loss},
            },
            {
                "id": "backward-loss", "label": "Differentiate the loss", "equation": "dL/dError = (1/2)*2*error = error",
                "explanation": "The incoming derivative dL/dL is 1. The local slope of the half-square is error.",
                "inputs": {"incoming": np.float64(1), "error": error}, "outputs": {"dLossDError": dLossDError},
            },
            {
                "id": "backward-prediction", "label": "Through the subtraction", "equation": "dPrediction = dLossDError * dErrorDPrediction",
                "explanation": "Holding y fixed, the local derivative of prediction-y with respect to prediction is 1.",
                "inputs": {"dLossDError": dLossDError, "dErrorDPrediction": dErrorDPrediction}, "outputs": {"dPrediction": dPrediction},
            },
            {
                "id": "backward-w2", "label": "Output weight gradient", "equation": "dW2 = dPrediction * a1",
                "explanation": "The accumulated loss sensitivity is dPrediction; the local derivative with respect to w2 is a1.",
                "inputs": {"dPrediction": dPrediction, "dPredictionDW2": dPredictionDW2}, "outputs": {"dW2": dW2},
            },
            {
                "id": "backward-b2", "label": "Output bias gradient", "equation": "dB2 = dPrediction * 1",
                "explanation": "Adding b2 has local derivative 1, so the output bias receives the full incoming sensitivity.",
                "inputs": {"dPrediction": dPrediction, "dPredictionDB2": dPredictionDB2}, "outputs": {"dB2": dB2},
            },
            {
                "id": "backward-a1", "label": "Return to the hidden activation", "equation": "dA1 = dPrediction * w2",
                "explanation": "The local derivative with respect to a1 is the original output weight w2.",
                "inputs": {"dPrediction": dPrediction, "dPredictionDA1": dPredictionDA1}, "outputs": {"dA1": dA1},
            },
            {
                "id": "backward-z1", "label": "Through ReLU", "equation": "dZ1 = dA1 * (z1 > 0 ? 1 : 0)",
                "explanation": ("ReLU has no unique derivative at zero. This computation explicitly chooses subgradient 0." if z1 == 0
                                else "The local ReLU derivative is 1 on the positive branch and 0 on the negative branch."),
                "inputs": {"dA1": dA1, "z1": z1, "dA1DZ1": dA1DZ1}, "outputs": {"dZ1": dZ1},
            },
            {
                "id": "backward-w1", "label": "First weight gradient", "equation": "dW1 = dZ1 * x",
                "explanation": "The local derivative of w1*x+b1 with respect to w1 is the fixed input x.",
                "inputs": {"dZ1": dZ1, "dZ1DW1": dZ1DW1}, "outputs": {"dW1": dW1},
            },
            {
                "id": "backward-b1", "label": "First bias gradient", "equation": "dB1 = dZ1 * 1",
                "explanation": "The local derivative with respect to b1 is 1. All four parameter gradients are now available.",
                "inputs": {"dZ1": dZ1, "dZ1DB1": dZ1DB1}, "outputs": {"dB1": dB1},
            },
            {
                "id": "sgd-deltas", "label": "Scale the original gradients", "equation": "deltaTheta = eta * dTheta",
                "explanation": "Compute all four deltas before applying any update; gradients are not recomputed halfway through.",
                "inputs": {"eta": eta, "dW1": dW1, "dB1": dB1, "dW2": dW2, "dB2": dB2},
                "outputs": {"deltaW1": deltaW1, "deltaB1": deltaB1, "deltaW2": deltaW2, "deltaB2": deltaB2},
            },
            {
                "id": "sgd-simultaneous", "label": "Simultaneous SGD", "equation": "nextTheta = theta - deltaTheta",
                "explanation": "Subtract each delta from its original parameter. x, y and eta remain fixed.",
                "inputs": {"w1": w1, "b1": b1, "w2": w2, "b2": b2, "deltaW1": deltaW1, "deltaB1": deltaB1, "deltaW2": deltaW2, "deltaB2": deltaB2},
                "outputs": {"nextW1": nextW1, "nextB1": nextB1, "nextW2": nextW2, "nextB2": nextB2},
            },
            {
                "id": "fresh-hidden", "label": "Fresh first layer", "equation": "nextZ1 = nextW1*x + nextB1",
                "explanation": "Start a new forward pass with the updated parameters and the same input.",
                "inputs": {"nextW1": nextW1, "x": x, "nextB1": nextB1}, "outputs": {"nextFirstProduct": nextFirstProduct, "nextZ1": nextZ1},
            },
            {
                "id": "fresh-relu", "label": "Fresh ReLU", "equation": "nextA1 = max(0, nextZ1)",
                "explanation": "Re-evaluate the branch; the update may have crossed the ReLU kink.",
                "inputs": {"nextZ1": nextZ1}, "outputs": {"nextA1": nextA1},
            },
            {
                "id": "fresh-output", "label": "Fresh prediction", "equation": "nextPrediction = nextW2*nextA1 + nextB2",
                "explanation": "Use both the new hidden activation and the new output parameters.",
                "inputs": {"nextW2": nextW2, "nextA1": nextA1, "nextB2": nextB2}, "outputs": {"nextSecondProduct": nextSecondProduct, "nextPrediction": nextPrediction},
            },
            {
                "id": "fresh-loss", "label": "Fresh loss", "equation": "nextError = nextPrediction-y; nextLoss = nextError*nextError/2",
                "explanation": "Measure the actual new error. A positive learning rate does not guarantee a smaller loss.",
                "inputs": {"nextPrediction": nextPrediction, "y": y}, "outputs": {"nextError": nextError, "nextErrorSquared": nextErrorSquared, "nextLoss": nextLoss},
            },
        ]
        # Convert NumPy scalars at the JSON boundary; never round computational values.
        original_state = {key: float(value) for key, value in values.items()}
        updated_state = dict(original_state, w1=float(nextW1), b1=float(nextB1),
                             w2=float(nextW2), b2=float(nextB2))
        displayed_state = original_state
        h = np.float64(2 ** -12)
        for parameter, analytic in {"w1": dW1, "b1": dB1, "w2": dW2, "b2": dB2}.items():
            minusTheta = finite(values[parameter] - h, "diagnostic theta-h")
            plusTheta = finite(values[parameter] + h, "diagnostic theta+h")
            minus = diagnostic_forward(dict(values, **{parameter: minusTheta}))
            plus = diagnostic_forward(dict(values, **{parameter: plusTheta}))
            smooth = (z1 != 0 and minus["z1"] != 0 and plus["z1"] != 0
                      and (minus["z1"] > 0) == (z1 > 0) and (plus["z1"] > 0) == (z1 > 0))
            diagnostic_outputs = {}
            if smooth:
                lossDifference = finite(plus["loss"] - minus["loss"], "diagnostic lossDifference")
                twoH = finite(np.float64(2) * h, "diagnostic twoH")
                centralDifference = finite(lossDifference / twoH, "diagnostic centralDifference")
                analyticDifference = finite(centralDifference - analytic, "diagnostic analyticDifference")
                absoluteResidual = finite(np.abs(analyticDifference), "diagnostic absoluteResidual")
                diagnostic_outputs = {
                    "minusPrediction": minus["prediction"], "plusPrediction": plus["prediction"],
                    "minusLoss": minus["loss"], "plusLoss": plus["loss"],
                    "lossDifference": lossDifference, "twoH": twoH, "centralDifference": centralDifference,
                    "analyticDifference": analyticDifference, "absoluteResidual": absoluteResidual,
                }
            steps.append({
                "id": f"diagnostic-{parameter}", "label": f"Optional numerical diagnostic: {parameter}",
                "equation": ("centralDifference = (plusLoss-minusLoss)/(2*h); absoluteResidual = abs(centralDifference-analytic)"
                             if smooth else "No comparison: ReLU kink reached or crossed"),
                "explanation": ("Original pre-update parameters, with only this parameter perturbed by h=2^-12. Fresh loss evaluations give an approximate derivative and absolute analytic residual. No pass/fail or independent oracle authority is claimed."
                                if smooth else "Skipped: baseline or perturbed hidden preactivation is zero or changes sign. No derivative comparison is made across a ReLU kink. These are the original pre-update parameters."),
                "inputs": dict(original_state, z1=z1, h=h, analytic=analytic, minusTheta=minusTheta,
                               plusTheta=plusTheta, minusZ1=minus["z1"], plusZ1=plus["z1"]),
                "outputs": diagnostic_outputs,
            })
        tensors = [tensor(key, values[key], "Authored toy input or original parameter; eta is the step size.")
                   for key in DEFAULT_IV08]
        for step in steps:
            if step["id"] == "sgd-simultaneous":
                displayed_state = updated_state
            diagnostic = step["id"].startswith("diagnostic-")
            step["state"] = dict(original_state if diagnostic else displayed_state)
            for field in ("inputs", "outputs"):
                step[field] = {key: float(value) for key, value in step[field].items()}
            for key, value in step["outputs"].items():
                tensor_id = f'{step["id"]}.{key}' if diagnostic else key
                tensors.append(tensor(tensor_id, value, f'{step["id"]}: {step["equation"]}'))
        return {"status": "defined", "tensors": tensors, "steps": steps,
                "outputs": {key: float(value) for key, value in outputs.items()}}
    except NumericalFault as error:
        return {"status": "unavailable", "code": error.code, "reason": str(error)}
    except (OverflowError, FloatingPointError):
        return {"status": "unavailable", "code": "NONFINITE", "reason": "Nonfinite scalar arithmetic."}
    except (TypeError, AttributeError) as error:
        return {"status": "unavailable", "code": "UNAVAILABLE", "reason": str(error)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("state", nargs="?", help="Complete JSON state, '-' for stdin, or omit for the default.")
    args = parser.parse_args()
    if args.state is not None:
        source = sys.stdin.read() if args.state == "-" else args.state
        try:
            state = json.loads(source, object_pairs_hook=_members, parse_constant=_constant, parse_int=_integer)
        except (json.JSONDecodeError, ParseFault) as error:
            result = {"status": "unavailable", "code": "INVALID_INPUT", "reason": str(error)}
        else:
            result = derive_iv08(state)
    else:
        state = dict(DEFAULT_IV08)
        result = derive_iv08(state)
    # Keep the protected derivation and its first required-field fault unchanged.
    if result["status"] == "defined" and any(key not in DEFAULT_IV08 for key in state):
        result = {"status": "unavailable", "code": "INVALID_INPUT", "reason": "Only the declared scalar fields are supported."}
    print(json.dumps(result, allow_nan=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
