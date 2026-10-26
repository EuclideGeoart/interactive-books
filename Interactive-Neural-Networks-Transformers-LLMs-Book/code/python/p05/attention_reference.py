"""Shared IV22–24 source: strict states, explicit scalar loops, NumPy storage.

X uses row features: Q[b,t,f] = X[b,t,0]*WQ[0,f] + X[b,t,1]*WQ[1,f].
This is the transpose convention of a single column-vector map. No matmul,
BLAS reduction, broadcasting, learned parameters or value mixing is hidden here.
Keep this helper beside the lesson programs. Authored, never executed under hold.
"""
import argparse
from functools import wraps
import json
import math
import sys
from types import MappingProxyType
import numpy as np


class NumericalFault(ValueError):
    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def finite(value, label):
    # Accept actual numeric scalars, never booleans or numeric strings.
    if isinstance(value, (bool, np.bool_)) or not isinstance(value, (int, float, np.integer, np.floating)):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    try:
        value = float(value)
    except (ValueError, OverflowError) as error:
        raise NumericalFault("NONFINITE", f"{label} must be finite.") from error
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    return value


PROJECTION_DEFAULTS = MappingProxyType(dict(
    B=1, T=3, Dk=2, Dv=2,
    x000=1, x001=0, x010=0, x011=1, x020=1, x021=1,
    x100=1, x101=1, x110=-1, x111=0, x120=0, x121=2,
    wq00=1, wq01=0, wq10=0, wq11=1,
    wk00=1, wk01=0, wk10=0, wk11=1,
    wv00=1, wv01=0, wv10=0, wv11=1,
))
ATTENTION_DEFAULTS = MappingProxyType(dict(
    **PROJECTION_DEFAULTS, mode=1, valid0=1, valid1=1, valid2=1, shift=0,
))


def validated_state(state, attention=False):
    defaults = ATTENTION_DEFAULTS if attention else PROJECTION_DEFAULTS
    if type(state) not in (dict, MappingProxyType):
        raise NumericalFault("INVALID_INPUT", "Use a plain object containing exactly the named scalar fields.")
    if set(state) != set(defaults):
        raise NumericalFault("INVALID_INPUT", "Provide every named scalar field and no extra fields, including inactive slots.")
    integer_bounds = dict(B=(1, 2), T=(1, 3), Dk=(1, 2), Dv=(1, 2),
                          mode=(0, 3), valid0=(0, 1), valid1=(0, 1), valid2=(0, 1))
    result = {}
    # Defaults determine record order, regardless of the incoming object's order.
    for key in defaults:
        value = finite(state[key], key)
        low, high = integer_bounds.get(key, (-10000, 10000) if key == "shift" else (-4, 4))
        if value < low or value > high:
            raise NumericalFault("INVALID_INPUT", f"{key} must be between {low} and {high}.")
        if key in integer_bounds and not value.is_integer():
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer choice.")
        result[key] = int(value) if key in integer_bounds else value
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


class AttentionTrace:
    def __init__(self):
        self.outputs = {}
        self.steps = []

    def add(self, identifier, label, equation, explanation, inputs, values):
        inputs, values = numbers(inputs), numbers(values)
        self.outputs.update({f"{identifier}_{key}": value for key, value in values.items()})
        self.steps.append({"id": identifier, "label": label, "equation": equation,
                           "explanation": explanation, "inputs": inputs, "outputs": values})

    def result(self, summary, tensors):
        return {"status": "defined", "outputs": numbers({**summary, **self.outputs}),
                "steps": self.steps, "tensors": tensors}


def attention_trace():
    return AttentionTrace()


def tensor(identifier, shape, axes, values, provenance):
    array = np.asarray(values, dtype=np.float64)
    if array.size != math.prod(shape) or len(shape) != len(axes) or len(set(axes)) != len(axes):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: storage must match the named dimensions.")
    # Flatten into detached Python scalars; no record retains a view of an array.
    flat = [finite(value, identifier) for value in array.reshape(-1)]
    return {"id": identifier, "shape": list(shape), "axes": list(axes), "dtype": "float64",
            "values": flat, "provenance": provenance, "precision": 8}


def project(s, trace):
    """Build real arrays, then trace Q, K, V in that order, each b,t,f."""
    B, T, Dk, Dv = s["B"], s["T"], s["Dk"], s["Dv"]
    # D stays 2; smaller Dk/Dv select leading weight COLUMNS, never input rows.
    X = np.empty((B, T, 2), dtype=np.float64)
    WQ = np.empty((2, Dk), dtype=np.float64)
    WK = np.empty((2, Dk), dtype=np.float64)
    WV = np.empty((2, Dv), dtype=np.float64)
    for b in range(B):
        for t in range(T):
            for d in range(2):
                X[b, t, d] = s[f"x{b}{t}{d}"]
    for weights, prefix, width in ((WQ, "wq", Dk), (WK, "wk", Dk), (WV, "wv", Dv)):
        for d in range(2):
            for f in range(width):
                weights[d, f] = s[f"{prefix}{d}{f}"]
    Q = np.empty((B, T, Dk), dtype=np.float64)
    K = np.empty((B, T, Dk), dtype=np.float64)
    V = np.empty((B, T, Dv), dtype=np.float64)
    trace.add("setup", "Validate all scalar inputs and select active dimensions", "D=2; X[B,T,D]; WQ,WK[D,Dk]; WV[D,Dv]",
              "All stored slots are validated. Active tensors use only the selected batches, time prefix and leading output columns; neither input-feature row is removed.",
              s, dict(B=B, T=T, D=2, Dk=Dk, Dv=Dv))
    aliases = {}
    for name, weights, output, width in (("Q", WQ, Q, Dk), ("K", WK, K, Dk), ("V", WV, V, Dv)):
        for b in range(B):
            for t in range(T):
                for f in range(width):
                    x0, x1 = float(X[b, t, 0]), float(X[b, t, 1])
                    w0, w1 = float(weights[0, f]), float(weights[1, f])
                    product0 = finite(x0 * w0, "projection product0")
                    product1 = finite(x1 * w1, "projection product1")
                    value = finite(product0 + product1, "projection value")
                    output[b, t, f] = value
                    aliases[f"{name.lower()}{b}{t}{f}"] = value
                    trace.add(f"project_{name}_{b}_{t}_{f}", f"{name}[{b},{t},{f}]: two input-feature contributions",
                              "product0=x0*w0; product1=x1*w1; value=product0+product1",
                              "One token row times one weight column. Both products are computed separately, then added; no bias, activation or training is hidden.",
                              dict(b=b, t=t, f=f, x0=x0, x1=x1, w0=w0, w1=w1),
                              dict(product0=product0, product1=product1, value=value))
    tensors = [
        tensor("X", [B, T, 2], ["B", "T", "D"], X, "Active input token rows, selected without padding or broadcasting."),
        tensor("WQ", [2, Dk], ["D", "Dk"], WQ, "Both input rows; leading Dk query columns of the editable WQ."),
        tensor("WK", [2, Dk], ["D", "Dk"], WK, "Both input rows; leading Dk key columns of the editable WK."),
        tensor("WV", [2, Dv], ["D", "Dv"], WV, "Both input rows; leading Dv value columns of the editable WV."),
        tensor("Q", [B, T, Dk], ["B", "T", "Dk"], Q, "Q=XWQ, with each coordinate traced as two products and one sum."),
        tensor("K", [B, T, Dk], ["B", "T", "Dk"], K, "K=XWK, with each coordinate traced as two products and one sum."),
        tensor("V", [B, T, Dv], ["B", "T", "Dv"], V, "V=XWV, available for later value mixing; not mixed in IV-22–24."),
    ]
    return dict(X=X, WQ=WQ, WK=WK, WV=WV, Q=Q, K=K, V=V, aliases=aliases, tensors=tensors)


def score(s, projection, trace):
    """Compute one feature product at a time; scaling is not normalization."""
    B, T, Dk = s["B"], s["T"], s["Dk"]
    Q, K = projection["Q"], projection["K"]
    raw = np.empty((B, T, T), dtype=np.float64)
    scores = np.empty((B, T, T), dtype=np.float64)
    divisor = finite(math.sqrt(Dk), "score divisor")
    aliases = {}
    for b in range(B):
        for i in range(T):
            for j in range(T):
                q0, k0 = float(Q[b, i, 0]), float(K[b, j, 0])
                inputs = dict(b=b, i=i, j=j, Dk=Dk, divisor=divisor, q0=q0, k0=k0)
                product0 = finite(q0 * k0, "score product0")
                values = dict(product0=product0)
                dot = product0
                if Dk == 2:
                    q1, k1 = float(Q[b, i, 1]), float(K[b, j, 1])
                    inputs.update(q1=q1, k1=k1)
                    product1 = finite(q1 * k1, "score product1")
                    values["product1"] = product1
                    dot = finite(product0 + product1, "raw score")
                scaled = finite(dot / divisor, "scaled score")
                raw[b, i, j], scores[b, i, j] = dot, scaled
                values.update(raw=dot, score=scaled)
                aliases[f"raw{b}{i}{j}"] = dot
                aliases[f"score{b}{i}{j}"] = scaled
                trace.add(f"score_{b}_{i}_{j}", f"Batch {b}: query {i} against key {j}",
                          "product0=q0*k0; raw=product0; score=raw/sqrt(Dk)" if Dk == 1 else
                          "product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)",
                          "Compare matching query/key features in the same batch. The divisor uses key-feature width Dk, not time length T or value width Dv. A signed score is not a probability.",
                          inputs, values)
    tensors = [tensor("raw", [B, T, T], ["B", "Query", "Key"], raw, "QK transpose: explicit feature products followed by their sum, within each batch."),
               tensor("scores", [B, T, T], ["B", "Query", "Key"], scores, "Raw query-key agreement divided by sqrt(Dk); not softmax probabilities.")]
    return dict(raw=raw, scores=scores, aliases=aliases, tensors=tensors)


def stable_softmax(logits, allowed):
    """Scalar counterpart of platform stableSoftmax; reject an empty support."""
    if len(logits) != len(allowed) or not 1 <= len(logits) <= 64:
        raise NumericalFault("SHAPE_MISMATCH", "A boolean allowed mask must match 1–64 logits.")
    logits = [finite(value, f"logit {j}") for j, value in enumerate(logits)]
    if any(type(value) is not bool for value in allowed):
        raise NumericalFault("INVALID_INPUT", "Every mask entry must be boolean.")
    candidates = [value for j, value in enumerate(logits) if allowed[j]]
    if not candidates:
        raise NumericalFault("FULLY_MASKED_ROW", "This query has no allowed keys; no probability distribution exists.")
    maximum = max(candidates)
    # Match Math.max zero ties without erasing an all-negative-zero maximum.
    if maximum == 0.0 and any(value == 0.0 and math.copysign(1.0, value) > 0.0 for value in candidates):
        maximum = 0.0
    terms = []
    denominator = 0.0
    for j in range(len(logits)):
        # An allowed exp can underflow to 0; the boolean mask still says allowed.
        term = math.exp(finite(logits[j] - maximum, "shifted logit")) if allowed[j] else 0.0
        terms.append(finite(term, "softmax term"))
        denominator = finite(denominator + term, "softmax denominator")
    probabilities = []
    for term in terms:
        probabilities.append(finite(term / denominator, "softmax probability"))
    return dict(max=maximum, terms=terms, denominator=denominator, probabilities=probabilities)


def normalize(s, scored, trace):
    """Retain every query; mask keys, then normalize along each row's key axis."""
    B, T = s["B"], s["T"]
    # Keep real finite logits for forbidden keys too; never invent -infinity.
    allowed = np.empty((B, T, T), dtype=np.bool_)
    logits = np.empty((B, T, T), dtype=np.float64)
    probabilities = np.empty((B, T, T), dtype=np.float64)
    aliases = {}
    causal = s["mode"] in (1, 3)
    padding = s["mode"] in (2, 3)
    for b in range(B):
        for i in range(T):
            row_logits, row_allowed = [], []
            inputs = dict(b=b, i=i, mode=s["mode"], shift=s["shift"])
            for j in range(T):
                value = float(scored["scores"][b, i, j])
                inputs[f"score{j}"] = value
                permit = (not causal or j <= i) and (not padding or s[f"valid{j}"] == 1)
                allowed[b, i, j] = permit
                logit = finite(value + s["shift"], "shifted score")
                logits[b, i, j] = logit
                row_logits.append(logit)
                row_allowed.append(permit)
            for j in range(T):
                inputs[f"allowed{j}"] = 1 if row_allowed[j] else 0
            if not any(row_allowed):
                raise NumericalFault("FULLY_MASKED_ROW", f"Batch {b}, query {i} has no allowed keys; no probability distribution exists.")
            row = stable_softmax(row_logits, row_allowed)
            values = dict(max=row["max"], denominator=row["denominator"])
            # These are the actual shifted operands passed to exp; forbidden keys
            # have no shifted operand and therefore no fabricated shifted field.
            for j in range(T):
                if row_allowed[j]:
                    values[f"shifted{j}"] = finite(row_logits[j] - row["max"], "shifted logit")
            for j in range(T):
                values[f"term{j}"] = row["terms"][j]
            for j in range(T):
                probability = row["probabilities"][j]
                values[f"p{j}"] = probability
                probabilities[b, i, j] = probability
                aliases[f"p{b}{i}{j}"] = probability
            trace.add(f"row_{b}_{i}", f"Batch {b}: masked key-axis softmax for query {i}",
                      "logit_j=score_j+shift; max=max(allowed logits); term_j=allowed_j?exp(logit_j-max):0; denominator=sum_j term_j; p_j=term_j/denominator",
                      "Keys alone are masked; every query remains. Terms sum in increasing key order. Forbidden keys have exact zero probability; allowed terms can also underflow to zero in binary64. The common shift preserves real softmax but can change rounded results.",
                      inputs, values)
    allowed_record = tensor("allowed", [B, T, T], ["B", "Query", "Key"], allowed.astype(np.float64),
                            "True means this key may contribute to this query; key validity is shared across batches.")
    # Validate 0/1 storage through tensor first, then expose actual JSON booleans.
    allowed_record["values"] = [bool(value) for value in allowed_record["values"]]
    allowed_record["dtype"] = "bool"
    tensors = [allowed_record,
               tensor("logits", [B, T, T], ["B", "Query", "Key"], logits, "Finite score+common shift for every active key, including forbidden keys; no mask sentinel."),
               tensor("probabilities", [B, T, T], ["B", "Query", "Key"], probabilities,
                      "Allowed-key stable softmax along the key axis only. Forbidden keys have exactly zero; allowed exponential underflow is separately possible.")]
    return dict(allowed=allowed, logits=logits, probabilities=probabilities, aliases=aliases, tensors=tensors)


_JSON_INT = int


def run(derive, defaults):
    """No argument: defaults. A JSON object fully replaces them; '-' reads stdin."""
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
            result = {"status": "unavailable", "code": "INVALID_INPUT", "reason": str(error)}
        else:
            result = derive(state)
    else:
        result = derive(dict(defaults))
    print(json.dumps(result, allow_nan=False, separators=(",", ":")))
