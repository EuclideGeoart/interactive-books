"""Part VIII common boundaries: shaped NumPy storage and ordered scalar records.

The three lesson wrappers contain the calculations. This helper validates every
stored input (even an inactive one), detaches saved records, and loads the actual
protected IV-25 source by its file location. No attention algorithm is copied.
Python floats perform the arithmetic; NumPy gives arrays their explicit axes.
This is executable educational source, authored without importing or running it.
"""
import argparse
from functools import lru_cache, wraps
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import MappingProxyType
import numpy as np


class NumericalFault(ValueError):
    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def finite(value, label):
    """Accept real numeric scalars, never a bool, string, NaN or infinity."""
    if isinstance(value, (bool, np.bool_)) or not isinstance(value, (int, float, np.integer, np.floating)):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    try:
        value = float(value)
    except (ValueError, OverflowError) as error:
        raise NumericalFault("NONFINITE", f"{label} must be finite.") from error
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    return value


PERMUTATION_DEFAULTS = MappingProxyType(dict(
    permutation=4, signal=0,
    x000=1, x001=0, x010=0, x011=1, x020=1, x021=1,
    wq00=1, wq01=0, wq10=0, wq11=1,
    wk00=1, wk01=0, wk10=0, wk11=1,
    wv00=1, wv01=0, wv10=0, wv11=1,
))
ENCODING_DEFAULTS = MappingProxyType(dict(
    kind=1, base=10000, p0=0, p1=1, p2=2,
    x00=1, x01=0, x02=0, x03=0,
    x10=0, x11=1, x12=0, x13=0,
    x20=0, x21=0, x22=1, x23=0,
    l00=0, l01=0, l02=0, l03=0,
    l10=1, l11=0, l12=0, l13=0,
    l20=0, l21=1, l22=0, l23=0,
    l30=0, l31=0, l32=1, l33=0,
))
ROPE_DEFAULTS = MappingProxyType(dict(
    D=4, base=10000, m=1, n=3,
    q0=1, q1=2, q2=0, q3=1, k0=3, k1=-1, k2=2, k3=0,
))
PERMUTATIONS = ((0, 1, 2), (0, 2, 1), (1, 0, 2),
                (1, 2, 0), (2, 0, 1), (2, 1, 0))


def position_state(state, chapter):
    """Raw validation precedes learned-table and even-width semantic checks."""
    if type(chapter) is not int or chapter not in (34, 35, 36):
        raise NumericalFault("INVALID_INPUT", "Use position chapter 34, 35 or 36.")
    defaults = {34: PERMUTATION_DEFAULTS, 35: ENCODING_DEFAULTS, 36: ROPE_DEFAULTS}[chapter]
    if type(state) not in (dict, MappingProxyType):
        raise NumericalFault("INVALID_INPUT", "Use a plain object containing exactly the named scalar fields.")
    if set(state) != set(defaults):
        raise NumericalFault("INVALID_INPUT", "Provide every own scalar field and no extra fields, including inactive slots.")
    integer_bounds = (dict(permutation=(0, 5), signal=(0, 1)) if chapter == 34 else
                      dict(kind=(0, 1), p0=(0, 8), p1=(0, 8), p2=(0, 8)) if chapter == 35 else
                      dict(D=(2, 4), m=(0, 8), n=(0, 8)))
    result = {}
    for key in defaults:
        value = finite(state[key], key)
        bounds = (1, 10000) if key == "base" else (-2, 2) if chapter == 34 else (-4, 4)
        low, high = integer_bounds.get(key, bounds)
        if value < low or value > high:
            raise NumericalFault("INVALID_INPUT", f"{key} must be between {low} and {high}.")
        if key in integer_bounds and not value.is_integer():
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer choice.")
        result[key] = int(value) if key in integer_bounds else value
    if chapter == 35 and result["kind"] == 0 and any(result[f"p{t}"] > 3 for t in range(3)):
        raise NumericalFault("UNSUPPORTED_SIZE", "The learned table supports positions 0..3 only; no extrapolation, clamping or wrapping.")
    if chapter == 36 and result["D"] % 2:
        raise NumericalFault("SHAPE_MISMATCH", "RoPE requires an even feature width (D=2 or D=4).")
    return result


def guarded(derive):
    @wraps(derive)
    def call(state):
        try:
            return derive(state)
        except NumericalFault as error:
            return dict(status="unavailable", code=error.code, reason=str(error))
        except (OverflowError, FloatingPointError) as error:
            return dict(status="unavailable", code="NONFINITE", reason=str(error))
    return call


def numbers(values):
    return {key: finite(value, key) for key, value in values.items()}


class PositionTrace:
    def __init__(self):
        self.outputs = {}
        self.steps = []

    def add(self, identifier, label, equation, explanation, inputs, values):
        inputs, values = numbers(inputs), numbers(values)
        if len(self.steps) >= 512:
            raise NumericalFault("UNSUPPORTED_SIZE", "At most 512 trace steps are supported.")
        self.steps.append(dict(id=identifier, label=label, equation=equation,
                               explanation=explanation, inputs=inputs, outputs=values))
        self.outputs.update({f"{identifier}_{key}": value for key, value in values.items()})

    def result(self, summary, tensors):
        # Python dict insertion order keeps aliases before the flattened trace.
        return dict(status="defined", outputs=numbers({**summary, **self.outputs}),
                    steps=self.steps, tensors=tensors)


def position_trace():
    return PositionTrace()


def tensor(identifier, shape, axes, values, provenance, dtype="float64"):
    """Require actual shaped storage; serialize a detached, dense named tensor."""
    if type(shape) is not list or type(axes) is not list or not 1 <= len(shape) <= 4 or len(shape) != len(axes):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: name each of 1–4 axes uniquely.")
    if any(type(axis) is not str or not axis for axis in axes) or len(set(axes)) != len(axes):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: each axis needs a unique name.")
    if any(type(d) is not int or not 1 <= d <= 64 for d in shape) or math.prod(shape) > 4096:
        raise NumericalFault("UNSUPPORTED_SIZE", f"{identifier}: dimensions 1–64 and at most 4096 elements required.")
    if dtype not in ("float64", "int32", "bool"):
        raise NumericalFault("INVALID_INPUT", f"{identifier}: unsupported dtype.")
    array = np.asarray(values)
    if array.shape != tuple(shape):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: storage must match the named dimensions.")
    flat = []
    for index, value in enumerate(array.reshape(-1)):
        if dtype == "bool":
            if not isinstance(value, (bool, np.bool_)):
                raise NumericalFault("INVALID_INPUT", f"{identifier}[{index}] must be boolean.")
            flat.append(bool(value))
        else:
            value = finite(value, f"{identifier}[{index}]")
            if dtype == "int32":
                if not value.is_integer() or not -2147483648 <= value <= 2147483647:
                    raise NumericalFault("INVALID_INPUT", f"{identifier}[{index}] must be int32.")
                value = int(value)
            flat.append(value)
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype,
                values=flat, provenance=provenance, precision=8)


def _load_source(identifier, path):
    spec = importlib.util.spec_from_file_location(identifier, path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load canonical Python source at {path}.")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@lru_cache(maxsize=1)
def _protected_iv25():
    """Load only this Book's p05 sources; restore temporary legacy import names."""
    root = Path(__file__).resolve().parent.parent / "p05"
    attention = _load_source("_p08_p05_attention", root / "attention_reference.py")
    # value_reference and iv25 use legacy sibling imports. Bind BOTH names to
    # these exact file-loaded modules, then restore any caller's existing names.
    names = ("attention_reference", "value_reference")
    missing = object()
    previous = {name: sys.modules.get(name, missing) for name in names}
    try:
        sys.modules["attention_reference"] = attention
        values = _load_source("_p08_p05_values", root / "value_reference.py")
        sys.modules["value_reference"] = values
        return _load_source("_p08_p05_iv25", root / "iv25.py")
    finally:
        for name in names:
            if previous[name] is missing:
                sys.modules.pop(name, None)
            else:
                sys.modules[name] = previous[name]


def protected_attention(s, X):
    """Compose the valid 33-field child state and call unchanged derive_iv25."""
    canonical = _protected_iv25()
    child = dict(canonical.ATTENTION_DEFAULTS)
    child.update(B=1, T=3, Dk=2, Dv=2, mode=0, valid0=1, valid1=1, valid2=1, shift=0)
    for t in range(3):
        for d in range(2):
            child[f"x0{t}{d}"] = float(X[0, t, d])
    for prefix in ("wq", "wk", "wv"):
        for d in range(2):
            for f in range(2):
                child[f"{prefix}{d}{f}"] = s[f"{prefix}{d}{f}"]
    result = canonical.derive_iv25(child)
    if result["status"] == "unavailable":
        # The adapter keeps the child's known fault, never any partial tensors.
        raise NumericalFault(result["code"], result["reason"])
    return result


def append_attention(trace, child, prefix, label):
    """Retain every child step, INCLUDING setup, and clone tensor metadata."""
    for step in child["steps"]:
        trace.add(f"{prefix}_{step['id']}", f"{label}: {step['label']}",
                  step["equation"], step["explanation"], step["inputs"], step["outputs"])
    tensors = [dict(id=f"{label}{record['id']}", shape=list(record["shape"]),
                    axes=list(record["axes"]), dtype=record["dtype"], values=list(record["values"]),
                    provenance=record["provenance"], precision=record["precision"])
               for record in child["tensors"]]
    aliases = {f"{prefix}_{key}": value for key, value in child["outputs"].items()}
    return dict(tensors=tensors, aliases=aliases)


_JSON_INT = int


def run(derive, defaults):
    """No argument uses defaults; JSON replaces the full state; '-' reads stdin."""
    class ParseFault(ValueError):
        """Only locally owned JSON profile/conversion faults."""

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
        except ValueError as fault:
            if type(fault) is not ValueError:
                raise
            raise ParseFault("JSON integer exceeds the interpreter's conversion capacity.") from fault

    parser = argparse.ArgumentParser(description=derive.__doc__)
    parser.add_argument("state", nargs="?")
    args = parser.parse_args()
    if args.state is not None:
        source = sys.stdin.read() if args.state == "-" else args.state
        try:
            state = json.loads(source, object_pairs_hook=_members,
                               parse_constant=_constant, parse_int=_integer)
        except (json.JSONDecodeError, ParseFault) as error:
            result = dict(status="unavailable", code="INVALID_INPUT", reason=str(error))
        else:
            result = derive(state)
    else:
        result = derive(dict(defaults))
    print(json.dumps(result, allow_nan=False, separators=(",", ":")))
