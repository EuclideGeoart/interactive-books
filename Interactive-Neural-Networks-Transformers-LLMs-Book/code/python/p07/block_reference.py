"""Part VII: actual pre-norm composition, reusing the existing stage kernels.

N1=LN1(X); A=MHA(N1,mask); R1=X+A; N2=LN2(R1); F=FFN(N2); Y=R1+F.
Both residual paths are always on. M=3 hidden features is distinct from H heads.
There is no hidden postnorm, head average, output softmax, dropout or training.
NumPy stores actual intermediate arrays; reused helpers own the arithmetic.
This source has not been imported, executed or runtime-validated.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType
import numpy as np
from component_reference import (
    NORM_DEFAULTS, NumericalFault, feature_norm, finite, same_shape_add, tensor,
)
from ffn_reference import FFN_PARAMETERS, feed_forward

# Resolve the unchanged head helper relative to THIS file, never the caller's cwd.
_head_path = Path(__file__).resolve().parent.parent / "p06" / "head_reference.py"
_head_spec = importlib.util.spec_from_file_location("_p07_p06_head_reference", _head_path)
_head = importlib.util.module_from_spec(_head_spec)
_head_spec.loader.exec_module(_head)

_block_defaults = dict(_head.OUTPUT_HEAD_DEFAULTS)
# Replacing existing X values preserves every p06 default's original key position.
_block_defaults.update({key: value for key, value in NORM_DEFAULTS.items() if key.startswith("x")})
_block_defaults.update(FFN_PARAMETERS)
_block_defaults.update(
    n1gamma0=1, n1gamma1=1, n1beta0=0, n1beta1=0, n1epsilon=3,
    n2gamma0=1, n2gamma1=1, n2beta0=0, n2beta1=0, n2epsilon=3,
)
BLOCK_DEFAULTS = MappingProxyType(_block_defaults)
del _block_defaults


def block_state(state):
    """Validate all 81 raw fields once, including every inactive head/X slot."""
    if type(state) not in (dict, MappingProxyType):
        raise NumericalFault("INVALID_INPUT", "Use a plain object containing exactly the named scalar fields.")
    if set(state) != set(BLOCK_DEFAULTS):
        raise NumericalFault("INVALID_INPUT", "Provide every own scalar field and no extra fields, including inactive slots.")
    integer_bounds = dict(B=(1, 2), T=(1, 3), H=(1, 2), Dk=(1, 2), Dv=(1, 2),
                          mode=(0, 3), valid0=(0, 1), valid1=(0, 1), valid2=(0, 1))
    result = {}
    for key in BLOCK_DEFAULTS:
        value = finite(state[key], key)
        low, high = integer_bounds.get(
            key, (-10000, 10000) if key == "shift" else
            (1e-8, 4) if key in ("n1epsilon", "n2epsilon") else (-4, 4))
        if value < low or value > high:
            raise NumericalFault("INVALID_INPUT", f"{key} must be between {low} and {high}.")
        if key in integer_bounds and not value.is_integer():
            raise NumericalFault("INVALID_INPUT", f"{key} must be an integer choice.")
        result[key] = int(value) if key in integer_bounds else value
    return result


def _norm_stage(s, input_record, trace, name):
    """Use actual width-two feature_norm and save its eight stage-local tensors."""
    B, T = s["B"], s["T"]
    shape, axes = [B, T, 2], ["B", "T", "D"]
    stat_shape, stat_axes = [B, T, 1], ["B", "T", "Statistic"]
    prefix = name.lower()
    X = np.array(input_record["values"], dtype=np.float64).reshape(shape)
    gamma = np.array([s[f"{prefix}gamma{d}"] for d in range(2)], dtype=np.float64)
    beta = np.array([s[f"{prefix}beta{d}"] for d in range(2)], dtype=np.float64)
    mean, variance, denominator = (np.empty(stat_shape, dtype=np.float64) for _ in range(3))
    centered, normalized, output = (np.empty(shape, dtype=np.float64) for _ in range(3))
    aliases = {}
    for b in range(B):
        for t in range(T):
            row = feature_norm("layer", f"{prefix}_{b}_{t}", X[b, t].tolist(),
                               gamma.tolist(), beta.tolist(), s[f"{prefix}epsilon"], trace)
            statistics = row["statistics"]
            mean[b, t, 0], variance[b, t, 0] = statistics["mean"], statistics["variance"]
            denominator[b, t, 0] = statistics["denominator"]
            for d in range(2):
                centered[b, t, d] = statistics[f"centered{d}"]
                normalized[b, t, d] = row["normalized"][d]
                output[b, t, d] = row["values"][d]
                aliases[f"{prefix}{b}{t}{d}"] = row["values"][d]
    tensors = [
        tensor(f"{name}Gamma", [2], ["D"], gamma.tolist(), f"{name} independent learned per-feature scales."),
        tensor(f"{name}Beta", [2], ["D"], beta.tolist(), f"{name} independent learned per-feature offsets."),
        tensor(f"{name}Mean", stat_shape, stat_axes, mean.reshape(-1).tolist(), f"{name} per-token mean across exactly two features."),
        tensor(f"{name}Variance", stat_shape, stat_axes, variance.reshape(-1).tolist(), f"{name} population variance from actual centered squares."),
        tensor(f"{name}Denominator", stat_shape, stat_axes, denominator.reshape(-1).tolist(), f"{name} sqrt(variance+epsilon), using this stage's own positive epsilon."),
        tensor(f"{name}Centered", shape, axes, centered.reshape(-1).tolist(), f"{name} input features minus their own token mean."),
        tensor(f"{name}Normalized", shape, axes, normalized.reshape(-1).tolist(), f"{name} centered features divided by the saved denominator."),
        tensor(name, shape, axes, output.reshape(-1).tolist(), f"{name} normalized features times gamma then plus beta, from feature_norm."),
    ]
    return dict(output=tensors[-1], tensors=tensors, aliases=aliases)


def _attention_stage(s, n1, trace):
    """Copy every real p06 child record, adapting its distinct known fault class."""
    # Raw state was validated already. Derived N1 may exceed [-4,4]: DO NOT head_state it.
    head_input = {key: s[key] for key in _head.OUTPUT_HEAD_DEFAULTS}
    B, T = s["B"], s["T"]
    for b in range(B):
        for t in range(T):
            for d in range(2):
                head_input[f"x{b}{t}{d}"] = n1["values"][(b * T + t) * 2 + d]
    child_trace = _head.head_trace()
    try:
        projected = _head.project_heads(head_input, child_trace)
        attended = _head.attend_heads(head_input, projected, child_trace)
        joined = _head.join_heads(head_input, attended, child_trace)
    except _head.NumericalFault as error:
        # The p07 guarded wrapper catches component faults, not p06's distinct class.
        raise NumericalFault(error.code, str(error)) from error
    for step in child_trace.steps:
        if step["id"] != "setup":
            trace.add(f"attn_{step['id']}", f"Attention: {step['label']}",
                      step["equation"], step["explanation"], step["inputs"], step["outputs"])
    tensors, aliases = [], {}
    for stage in (projected, attended, joined):
        for record in stage["tensors"]:
            # Preserve the real bool allowed mask, precision, axes and flat value order.
            tensors.append({**record, "id": f"Attn{record['id']}", "shape": list(record["shape"]),
                            "axes": list(record["axes"]), "values": list(record["values"])})
        aliases.update({f"attn_{key}": value for key, value in stage["aliases"].items()})
    return dict(output=tensors[-1], tensors=tensors, aliases=aliases)


def _residual_stage(identifier, prefix, left, right, trace):
    """The saved values come from same_shape_add, with no second addition."""
    result = same_shape_add(identifier, left, right)
    B, T, _ = result["shape"]
    aliases = {}
    for b in range(B):
        for t in range(T):
            for d in range(2):
                index = (b * T + t) * 2 + d
                value = result["values"][index]
                trace.add(f"{prefix}_{b}_{t}_{d}", f"{identifier} residual [{b},{t},{d}]",
                          "value=skip+branch",
                          "Actual same-shape addition; both operands have identical B,T,D axes and dimensions.",
                          dict(b=b, t=t, d=d, skip=left["values"][index], branch=right["values"][index]),
                          dict(value=value))
                aliases[f"{identifier.lower()}{b}{t}{d}"] = value
    return dict(output=result, aliases=aliases)


def transformer_block(s, trace):
    """Compose the six declared stages from validated raw state, without partial success."""
    B, T = s["B"], s["T"]
    X = tensor("X", [B, T, 2], ["B", "T", "D"],
               [s[f"x{b}{t}{d}"] for b in range(B) for t in range(T) for d in range(2)],
               "Original block input retained for the first identity skip.")
    n1 = _norm_stage(s, X, trace, "N1")
    attention = _attention_stage(s, n1["output"], trace)
    r1 = _residual_stage("R1", "r1", X, attention["output"], trace)
    n2 = _norm_stage(s, r1["output"], trace, "N2")
    ffn = feed_forward(s, n2["output"], trace, "ffn")
    y = _residual_stage("Y", "r2", r1["output"], ffn["output"], trace)
    # Semantic aliases follow final outputs/dimensions in the wrapper's summary.
    aliases = {**n1["aliases"], **attention["aliases"], **r1["aliases"], **n2["aliases"],
               **{f"ff_{key}": value for key, value in ffn["aliases"].items()}}
    tensors = [X, *n1["tensors"], *attention["tensors"], r1["output"],
               *n2["tensors"], *ffn["tensors"], y["output"]]
    return dict(output=y["output"], final_aliases=y["aliases"], aliases=aliases, tensors=tensors)
