"""Shared IV19–21 source: strict states, scalar arithmetic and NumPy storage.

Keep this helper beside the lesson files. Each CLI accepts defaults, a complete
JSON replacement, or '-' for stdin. Authored under the runtime hold; not executed.
"""
import argparse
from functools import wraps
import json
import math
import sys
import numpy as np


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
    if isinstance(value, (bool, np.bool_)) or not isinstance(value, (int, float, np.integer, np.floating)):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    try:
        value = float(value)
    except (ValueError, OverflowError) as error:
        raise NumericalFault("NONFINITE", f"{label} must be finite.") from error
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    return value


def fixed_state(state, defaults, bounds, integers=()):
    # Validate inactive fields too; no merging, string coercion or clipping.
    if type(state) is not dict:
        raise NumericalFault("INVALID_INPUT", "Use a plain object containing exactly the named scalar fields.")
    if set(state) != set(defaults):
        raise NumericalFault("INVALID_INPUT", "Provide every named scalar field and no extra fields, including inactive slots.")
    result = {}
    for key in defaults:
        value = finite(state[key], key)
        low, high = bounds[key]
        if value < low or value > high:
            raise NumericalFault("INVALID_INPUT", f"{key} must be between {low} and {high}.")
        if key in integers and not value.is_integer():
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer choice.")
        result[key] = int(value) if key in integers else value
    return result


def guarded(derive):
    @wraps(derive)
    def call(state):
        try:
            return derive(state)
        except NumericalFault as error:
            return {"status": "unavailable", "code": error.code, "reason": str(error)}
        except (OverflowError, FloatingPointError) as error:
            return {"status": "unavailable", "code": "NONFINITE", "reason": str(error)}
    return call


def numbers(values):
    return {key: finite(value, key) for key, value in values.items()}


class Trace:
    def __init__(self):
        self.outputs = {}
        self.steps = []

    def add(self, identifier, label, equation, explanation, inputs, values):
        inputs, values = numbers(inputs), numbers(values)
        # Local names remain readable; aggregate keys cannot shadow the summary.
        self.outputs.update({f"{identifier}_{key}": value for key, value in values.items()})
        self.steps.append({"id": identifier, "label": label, "equation": equation,
                           "explanation": explanation, "inputs": inputs, "outputs": values})

    def result(self, summary, tensors):
        return {"status": "defined", "outputs": numbers({**summary, **self.outputs}),
                "steps": self.steps, "tensors": tensors}


def tensor(identifier, shape, axes, values, provenance, dtype="float64"):
    array = np.asarray(values, dtype=np.float64)
    if array.size != math.prod(shape) or len(shape) != len(axes) or len(set(axes)) != len(axes):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: storage must match the named dimensions.")
    flat = [finite(value, identifier) for value in array.reshape(-1)]
    if dtype == "int32":
        if any(not value.is_integer() for value in flat):
            raise NumericalFault("INVALID_INPUT", "Source IDs must be integers.")
        flat = [int(value) for value in flat]
    return {"id": identifier, "shape": list(shape), "axes": list(axes), "dtype": dtype,
            "values": flat, "provenance": provenance, "precision": 8}


RECURRENT_DEFAULTS = dict(x0=1, x1=2, x2=-1, wx=0.5, wh=0.5, b=0, h0=0,
                          T=3, activation=0, order=0)
RECURRENT_BOUNDS = {"x0": (-4, 4), "x1": (-4, 4), "x2": (-4, 4),
                    "wx": (-2, 2), "wh": (-2, 2), "b": (-2, 2), "h0": (-2, 2),
                    "T": (1, 3), "activation": (0, 1), "order": (0, 5)}
PERMUTATIONS = ((0, 1, 2), (0, 2, 1), (1, 0, 2),
                (1, 2, 0), (2, 0, 1), (2, 1, 0))


def activate(z, choice):
    state = finite(z if choice == 0 else math.tanh(z), "activation")
    square = finite(state * state, "stored activation square")
    # Stored 1-h*h can round to zero although the finite real tanh slope is positive.
    return state, 1.0 if choice == 0 else finite(1.0 - square, "stored tanh slope")


def forward(s, trace, prefix=""):
    """Permute source identities first, then evaluate only the active prefix."""
    def name(key):
        return f"{prefix}_{key}" if prefix else key

    T = s["T"]
    sources = np.array([s["x0"], s["x1"], s["x2"]], dtype=np.float64)
    source_ids = np.array(PERMUTATIONS[s["order"]], dtype=np.int32)
    ordered = np.empty(3, dtype=np.float64)
    for position in range(3):
        ordered[position] = sources[int(source_ids[position])]
    X = np.empty((1, T, 1), dtype=np.float64)
    states = np.empty((1, T + 1, 1), dtype=np.float64)
    z = np.empty((1, T, 1), dtype=np.float64)
    slopes = np.empty((1, T, 1), dtype=np.float64)
    states[0, 0, 0] = s["h0"]
    trace.add(name("sequence"), f"{prefix or 'Current'}: ordered active sequence",
              "permute three source identities; take leading T; initialize h0",
              "Inactive positions are skipped, not zero-padded. Every calculation starts from this explicit h0.",
              s, dict(source0=source_ids[0], source1=source_ids[1], source2=source_ids[2], T=T, h0=s["h0"]))
    for t in range(1, T + 1):
        x, previous = float(ordered[t - 1]), float(states[0, t - 1, 0])
        input_product = finite(s["wx"] * x, "wx*x")
        recurrent_product = finite(s["wh"] * previous, "wh*previousState")
        partial_sum = finite(input_product + recurrent_product, "input plus recurrent product")
        preactivation = finite(partial_sum + s["b"], "z")
        state, slope = activate(preactivation, s["activation"])
        X[0, t - 1, 0], states[0, t, 0] = x, state
        z[0, t - 1, 0], slopes[0, t - 1, 0] = preactivation, slope
        trace.add(name(f"forward_{t}"), f"{prefix or 'Current'}: forward time {t}",
                  "inputProduct=wx*x; recurrentProduct=wh*previousState; z=(inputProduct+recurrentProduct)+b; state=a(z); slope=1 or 1-state²",
                  "The same wx, wh and b are reused at each time. A stored tanh slope can round to zero although the finite real derivative is positive.",
                  dict(t=t, sourceId=int(source_ids[t - 1]), x=x, wx=s["wx"], wh=s["wh"], b=s["b"],
                       previousState=previous, activation=s["activation"]),
                  dict(previousState=previous, inputProduct=input_product, recurrentProduct=recurrent_product,
                       partialSum=partial_sum, z=preactivation, state=state, slope=slope))
    tensors = [
        tensor(name("X"), [1, T, 1], ["B", "T", "D"], X, "Actual active ordered inputs; inactive positions omitted."),
        tensor(name("states"), [1, T + 1, 1], ["B", "State", "H"], states, "Explicit h0 followed by every actual recurrent state."),
        tensor(name("z"), [1, T, 1], ["B", "T", "H"], z, "Actual preactivations."),
        tensor(name("slopes"), [1, T, 1], ["B", "T", "H"], slopes, "Stored linear or 1-state² slopes; saturation can produce zero."),
        tensor(name("sourceIds"), [3], ["Position"], source_ids, "Source identity at each ordered position, even when values coincide.", "int32"),
        tensor(name("orderedValues"), [3], ["Position"], ordered, "Full permutation before selecting the active prefix."),
        tensor(name("sourceValues"), [3], ["Source"], sources, "Original source values indexed by identity."),
    ]
    return dict(X=X, states=states, z=z, slopes=slopes, tensors=tensors)


def run(derive, defaults):
    """No argument uses defaults; a JSON object fully replaces them; '-' reads stdin."""
    parser = argparse.ArgumentParser(description=derive.__doc__)
    parser.add_argument("state", nargs="?")
    args = parser.parse_args()
    if args.state is not None:
        source = sys.stdin.read() if args.state == "-" else args.state
        try:
            state = json.loads(source, object_pairs_hook=_members, parse_constant=_constant, parse_int=_integer)
        except (json.JSONDecodeError, ParseFault) as error:
            result = {"status": "unavailable", "code": "INVALID_INPUT", "reason": str(error)}
        else:
            result = derive(state)
    else:
        state = dict(defaults)
        result = derive(state)
    print(json.dumps(result, allow_nan=False, separators=(",", ":")))
