"""Book IV-06/07: explicit scalar DAG and small JSON/tensor helpers.

No autodiff engine: every operand edge and its local derivative is declared.
Keep this sibling beside iv06.py and iv07.py for their later execution.
"""
import argparse
from functools import wraps
import json
import sys
import numpy as np

DEFAULT_DAG = {"x": 2, "w": 0.5, "b": 1, "y": 1}
EDGES = [
    ("q_w", "w", "q", "dq/dw=x"),
    ("q_x", "x", "q", "dq/dx=w"),
    ("r_q", "q", "r", "dr/dq=1"),
    ("r_b", "b", "r", "dr/db=1"),
    ("s_left", "q", "s", "ds/dq_left=q_right"),
    ("s_right", "q", "s", "ds/dq_right=q_left"),
    ("prediction_r", "r", "prediction", "dp/dr=1"),
    ("prediction_s", "s", "prediction", "dp/ds=1"),
    ("error_prediction", "prediction", "error", "de/dp=1"),
    ("error_y", "y", "error", "de/dy=-1"),
    ("loss_error", "error", "loss", "dL/de=error"),
]
REVERSE_EDGES = ["loss_error", "error_prediction", "error_y", "prediction_r", "prediction_s",
                 "r_b", "r_q", "s_left", "s_right", "q_w", "q_x"]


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
    if isinstance(value, bool) or not isinstance(value, (int, float, np.integer, np.floating)):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    try:
        number = np.float64(value)
    except (ValueError, OverflowError) as error:
        raise NumericalFault("NONFINITE", f"{label} must be finite.") from error
    if not np.isfinite(number):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    return number


def guarded(derive):
    @wraps(derive)
    def call(state):
        try:
            return derive(state)
        except NumericalFault as error:
            return {"status": "unavailable", "code": error.code, "reason": str(error)}
        except (OverflowError, FloatingPointError) as error:
            return {"status": "unavailable", "code": "NONFINITE", "reason": str(error)}
        except (TypeError, AttributeError) as error:
            return {"status": "unavailable", "code": "UNAVAILABLE", "reason": str(error)}
    return call


def adjoint_key(node):
    return "adj" + node[0].upper() + node[1:]


def step(identifier, label, equation, explanation, inputs, outputs):
    return {"id": identifier, "label": label, "equation": equation, "explanation": explanation,
            "inputs": {key: float(finite(value, key)) for key, value in inputs.items()},
            "outputs": {key: float(finite(value, key)) for key, value in outputs.items()}}


def forward_dag(state):
    # JSON objects supply own keys; require a concrete dict and never fill missing fields.
    if type(state) is not dict:
        raise NumericalFault("INVALID_INPUT", "State must be a JSON object.")
    values = {}
    for key in DEFAULT_DAG:
        if key not in state:
            raise NumericalFault("NONFINITE", f"{key} must be an own finite field.")
        value = finite(state[key], key)
        if value < -100 or value > 100:
            raise NumericalFault("INVALID_INPUT", f"{key} must be between -100 and 100.")
        values[key] = value
    x, w, b, y = (values[key] for key in DEFAULT_DAG)
    # Store the product once; both square slots read precisely this q.
    q = finite(w * x, "q")
    r = finite(q + b, "r")
    s = finite(q * q, "s")
    prediction = finite(r + s, "prediction")
    error = finite(prediction - y, "error")
    error_square = finite(error * error, "errorSquare")
    loss = finite(error_square / np.float64(2), "loss")
    outputs = {"loss": loss, "prediction": prediction, "q": q, "r": r, "s": s,
               "error": error, "errorSquare": error_square, "x": x, "w": w, "b": b, "y": y,
               "local_q_w": x, "local_q_x": w, "local_r_q": 1, "local_r_b": 1,
               "local_s_left": q, "local_s_right": q, "local_prediction_r": 1,
               "local_prediction_s": 1, "local_error_prediction": 1, "local_error_y": -1,
               "local_loss_error": error}
    steps = [
        step("forward_q", "Forward: shared product q", "q=w*x", "Store q once. Its value is read by three outgoing operand edges.", {"w": w, "x": x}, {"q": q}),
        step("forward_r", "Forward: linear branch r", "r=q+b", "The linear branch keeps a direct path from q to prediction.", {"q": q, "b": b}, {"r": r}),
        step("forward_s", "Forward: tied product s", "s=q_left*q_right; q_left=q_right=q", "s_left and s_right are distinct operand slots reading the same q node.", {"q_left": q, "q_right": q}, {"s": s}),
        step("forward_prediction", "Forward: combine branches", "prediction=r+s", "Both branches contribute to one scalar prediction.", {"r": r, "s": s}, {"prediction": prediction}),
        step("forward_error", "Forward: signed error", "error=prediction-y", "The target enters here, after prediction.", {"prediction": prediction, "y": y}, {"error": error}),
        step("forward_loss", "Forward: half-squared loss", "loss=error*error/2", "This unary half-square has one error edge with local derivative error.", {"error": error}, {"errorSquare": error_square, "loss": loss}),
    ]
    return outputs, steps


def tensor(identifier, shape, axes, values, provenance):
    # All shapes here are fixed by the lesson, not user-provided tensor shapes.
    return {"id": identifier, "shape": shape, "axes": axes, "dtype": "float64",
            "values": [float(finite(value, identifier)) for value in values],
            "provenance": provenance, "precision": 8}


def result(outputs, steps, extra_tensors=None):
    tensors = [tensor(key, [1, 1], ["scalar_row", "scalar_column"], [value],
                      f"Explicit scalar DAG: {key}; local_* denotes one operand edge.")
               for key, value in outputs.items()]
    for operation in steps:
        for key, value in operation["outputs"].items():
            tensors.append(tensor(f'{operation["id"]}.{key}', [1, 1], ["scalar_row", "scalar_column"],
                                  [value], f'{operation["id"]}: {operation["equation"]}'))
    return {"status": "defined", "outputs": {key: float(finite(value, key)) for key, value in outputs.items()},
            "steps": steps, "tensors": tensors + (extra_tensors or [])}


def run(derive, defaults):
    """Later owner CLI: default, complete JSON argument, or '-' for JSON stdin."""
    parser = argparse.ArgumentParser(description=derive.__doc__)
    parser.add_argument("state", nargs="?")
    args = parser.parse_args()
    if args.state is not None:
        source = sys.stdin.read() if args.state == "-" else args.state
        try:
            state = json.loads(source, object_pairs_hook=_members, parse_constant=_constant, parse_int=_integer)
        except (json.JSONDecodeError, ParseFault) as error:
            output = {"status": "unavailable", "code": "INVALID_INPUT", "reason": str(error)}
        else:
            output = derive(state)
    else:
        state = dict(defaults)
        output = derive(state)
    # Direct DAG calls retain extra-field compatibility; the CLI admits only declared fields.
    if output["status"] == "defined" and any(key not in defaults for key in state):
        output = {"status": "unavailable", "code": "INVALID_INPUT", "reason": "Only the declared scalar fields are supported."}
    print(json.dumps(output, allow_nan=False, separators=(",", ":")))
