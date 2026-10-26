"""Part XII canonical NumPy and complete owner-adopted ordered records.

Keep the disclosed twelve-file relative source closure. External cache numeric
coherence is an INPUT PRECONDITION; metadata cannot certify finite forgeries.
Helpers return detached plain data and never mutate inputs. Python callers can
mutate their own returns; no freezing is claimed. All execution is deferred.
"""
import argparse
import importlib.util
import json
import math
from pathlib import Path
import sys
from types import MappingProxyType
import numpy as np

_ROOT = Path(__file__).resolve().parent.parent


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load canonical dependency: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_inference = _load("_p12_inference", _ROOT / "p11" / "inference_reference.py")
_choice = _load("_p12_choice", _ROOT / "p11" / "choice_reference.py")
_tiny, _iv39 = _inference._tiny, _inference._iv39
_bpe, _token = _inference._bpe, _inference._token
_component, _head, _ffn = _tiny._component, _tiny._head, _tiny._ffn
NumericalFault = _tiny.NumericalFault
_DEPENDENCY_FAULTS = (*_inference._DEPENDENCY_FAULTS, _choice.NumericalFault)
NUMERIC_DEFAULTS, ALL_IDS = _tiny.NUMERIC_DEFAULTS, _tiny.ALL_IDS
DEFAULT_IV48 = MappingProxyType(dict(text="aba", **NUMERIC_DEFAULTS))
DEFAULT_IV49 = MappingProxyType(dict(_inference.DEFAULT_IV44))
REVISION = "tiny-kv-v1"
CACHE_FIELDS = ("revision", "parameters", "ids", "positions", "keys", "values")


def detached(value):
    """Copy finite JSON; returned Python lists belong to their caller."""
    return json.loads(json.dumps(value, allow_nan=False, ensure_ascii=False))


def guarded(derive):
    def call(state):
        try:
            return derive(state)
        except _DEPENDENCY_FAULTS as error:
            return dict(status="unavailable", code=error.code, reason=str(error))
        except (OverflowError, FloatingPointError) as error:
            return dict(status="unavailable", code="NONFINITE", reason=str(error))
    call.__name__, call.__doc__ = derive.__name__, derive.__doc__
    return call


def _prefix(prefix):
    if type(prefix) is not str or not prefix:
        raise NumericalFault("INVALID_INPUT", "prefix must be an actual nonempty string.")


def _array(values, label):
    # Exact built-ins reject custom access before reading numerical entries.
    if type(values) is not list:
        raise NumericalFault("INVALID_INPUT", f"{label} must have the ordinary Array prototype.")
    if len(values) > 6:
        raise NumericalFault("UNSUPPORTED_SIZE", f"{label} exceeds 6 stored entries.")


def _token_length(length, allow_empty=True):
    if not allow_empty and not length:
        raise NumericalFault("UNAVAILABLE", "Numeric prefill requires at least one observed token.")
    if length > 3:
        raise NumericalFault("UNSUPPORTED_SIZE", "Cache prefixes support at most 3 observed tokens.")


def _active_id(value, active, label):
    if type(value) not in (int, float):
        raise NumericalFault("INVALID_INPUT", f"{label} must be an active public model ID.")
    try:
        number = float(value)
    except (ValueError, OverflowError) as error:
        raise NumericalFault("INVALID_INPUT", f"{label} must be an active public model ID.") from error
    if not math.isfinite(number) or not number.is_integer() or number not in active:
        raise NumericalFault("INVALID_INPUT", f"{label} must be an active public model ID.")
    return int(number)


def _cache(parameters, ids, keys, values):
    return detached(dict(revision=REVISION, parameters=parameters, ids=ids,
                         positions=list(range(len(ids))), keys=keys, values=values))


def empty_cache(parameters):
    """Validate all26; empty metadata emits no neural step or empty tensor."""
    return _cache(_tiny.numeric_parameters(parameters), [], [], [])


def _validated_append(parameters, expected_prefix_ids, cache, new_id, prefix):
    """Signed guard order, with zero new neural arithmetic before acceptance."""
    _prefix(prefix)
    target = _tiny.numeric_parameters(parameters)
    if type(cache) is not dict:
        raise NumericalFault("INVALID_INPUT", "cache must be a plain object.")
    if any(type(key) is not str for key in cache) or set(cache) != set(CACHE_FIELDS):
        raise NumericalFault("INVALID_INPUT", "cache requires exactly revision, parameters, ids, positions, keys, values as own data fields.")
    if type(cache["revision"]) is not str or cache["revision"] != REVISION:
        raise NumericalFault("INVALID_INPUT", "cache.revision must be tiny-kv-v1.")
    old = _tiny.numeric_parameters(cache["parameters"])
    for key in ("ids", "positions", "keys", "values"):
        _array(cache[key], f"cache.{key}")
    N = len(cache["ids"])
    _token_length(N)
    if len(cache["positions"]) != N or len(cache["keys"]) != 2 * N or len(cache["values"]) != 2 * N:
        raise NumericalFault("SHAPE_MISMATCH", "cache positions length must be N; keys and values lengths must be 2N.")
    ids = [_active_id(value, ALL_IDS[:3 + old["merges"]], f"cache.ids[{j}]") for j, value in enumerate(cache["ids"])]
    for j, value in enumerate(cache["positions"]):
        if type(value) not in (int, float) or value != j:
            raise NumericalFault("INVALID_INPUT", "CACHE_POSITION_MISMATCH: positions must be exact ordered integers 0..N-1.")
    keys = [_tiny.finite(value, f"cache.keys[{j}]") for j, value in enumerate(cache["keys"])]
    values = [_tiny.finite(value, f"cache.values[{j}]") for j, value in enumerate(cache["values"])]
    _array(expected_prefix_ids, "expectedPrefixIDs")
    _token_length(len(expected_prefix_ids))
    expected = [_active_id(value, ALL_IDS[:3 + target["merges"]], f"expectedPrefixIDs[{j}]") for j, value in enumerate(expected_prefix_ids)]
    scalar = _tiny.finite(new_id, "newID")
    if not scalar.is_integer() or scalar not in ALL_IDS[:3 + target["merges"]]:
        raise NumericalFault("INVALID_INPUT", "newID must be an active public model ID.")
    if any(target[key] != old[key] for key in NUMERIC_DEFAULTS):
        raise NumericalFault("UNAVAILABLE", "CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===.")
    if expected != ids:
        raise NumericalFault("UNAVAILABLE", "CACHE_PREFIX_MISMATCH: the requested ordered prefix must equal cache.ids.")
    if N >= 3:
        raise NumericalFault("UNSUPPORTED_SIZE", "Appending would exceed 3 observed cache entries.")
    return target, old, ids, keys, values, int(scalar)


def _scope(trace, saved, prefix, context):
    for step in saved.steps:
        trace.add(f"{prefix}_{step['id']}", f"{prefix}: {step['label']}", step["equation"],
                  f"{context} {step['explanation']}", step["inputs"], step["outputs"])


def _old_step(step):
    """Literal adopted old primitive prose; never parse TS or interpret math."""
    identifier, inputs = step["id"], step["inputs"]
    label, equation, explanation = step["label"], step["equation"], step["explanation"]
    head_id = identifier.removeprefix("heads_")
    if identifier.startswith(("ln1_", "ln2_")):
        if identifier.endswith("_statistics"):
            stem = identifier.removesuffix("_statistics")
            label = f"{stem}: feature-only mean and population variance"
            equation = "sum=x0+x1; mean=sum/2; centered=x-mean; squareSum=centered0²+centered1²; variance=squareSum/2; denominator=sqrt(variance+epsilon)"
            explanation = "Only these two features contribute. Epsilon is inside the square root; no batch or token statistics are mixed."
        else:
            explanation = "The source is the saved centered feature. Gamma and beta may change output mean and variance."
    elif identifier.startswith("ffn_hidden_"):
        explanation = "The same W1 and b1 apply separately to each token. Add bias after the two input products; no token sum occurs."
    elif identifier.startswith("ffn_relu_"):
        explanation = "ReLU means rectified linear unit: keep a positive value and replace a nonpositive value with zero, including zero itself."
    elif identifier.startswith("ffn_output_"):
        explanation = "Multiply then immediately accumulate hidden features in ascending order 0,1,2. Add b2 last. Output may be signed; there is no softmax or residual inside the FFN."
    elif head_id == "setup":
        label, equation = "Validate every scalar slot, then select active dimensions", "D=2; X[B,T,2]; WQ,WK[2,H*Dk]; WV[2,H*Dv]"
        explanation = "All inactive fields remain finite and bounded. Parameter names identify input d, head h and feature f, so changing width never relabels a head’s weights."
    elif head_id.startswith("project_"):
        role = head_id.split("_")[1]
        b, t, h, f = (int(inputs[key]) for key in ("b", "t", "h", "f"))
        label = f"{role}[{b},{t},head {h},feature {f}]: both input contributions"
        explanation = "One token row times the packed column h*F+f, keeping both input-feature rows. Weights are hand-set; no bias, activation or learning is hidden."
    elif head_id.startswith("reshape_"):
        role = head_id.split("_")[1]
        label, equation = f"{role}: reshape the packed feature axis", "[B,T,H*F] → [B,T,H,F]; feature=h*F+f"
        explanation = "Reshaping preserves every flat value and its order. H counts attention heads; F counts features within each head. No projection feature is dropped."
    elif head_id.startswith("permute_"):
        role = head_id.split("_")[1]
        b, t, h, f = (int(inputs[key]) for key in ("b", "t", "h", "f"))
        label = f"{role}: copy [{b},{t},{h},{f}] to [{b},{h},{t},{f}]"
        equation = "axes [0,2,1,3]; destination[b,h,t,f]=source[b,t,h,f]"
        explanation = "Moving the head axis is a declared permutation, separate from reshape. The recorded offsets are actual row-major flat indices; this indexed value is copied unchanged."
    elif head_id.startswith("score_"):
        explanation = "Matching features are multiplied inside this batch and head only. Dk, not H or T or Dv, supplies the scaling width. Signed scores are not probabilities."
    elif head_id.startswith("row_"):
        b, h, i = (int(inputs[key]) for key in ("b", "h", "i"))
        label = f"Batch {b}, head {h}, query {i}: key-axis stable softmax"
        explanation = "Each head has its own probabilities. Key validity is shared across batches and heads; queries remain. Forbidden terms are exactly zero, without an infinity sentinel or invented shifted value. Allowed terms can underflow; a large common shift can change low bits."
    elif head_id.startswith("head_mix_"):
        b, h, i, f = (int(inputs[key]) for key in ("b", "h", "i", "f"))
        label = f"OHeads[{b},{h},{i},{f}]: this head’s weighted values"
        explanation = "Use the real probability row and values in the same head and batch. Compute each product, then immediately accumulate in ascending key order, including actual zero times V for forbidden keys. No averaging across heads or extra division."
    elif head_id.startswith("concat_"):
        b, t, h, f, c = (int(inputs[key]) for key in ("b", "t", "h", "f", "concatFeature"))
        label = f"Join head {h}, feature {f} into C[{b},{t},{c}]"
        explanation = "Copy one actual head output unchanged. Concatenate in head order then within-head feature order; never average heads or mix batches."
    elif head_id.startswith("output_"):
        b, t, d = (int(inputs[key]) for key in ("b", "t", "d"))
        label = f"Y[{b},{t},{d}]: explicit output projection"
        equation = "product_c=C_c*WO[c,d]; running starts at 0; running_c=previous+product_c; Y=last running sum"
        explanation = "WO rows preserve named head/feature identity when Dv changes. Every joined feature contributes one recorded product and running sum. Y may be signed; no output softmax, bias, residual, dropout or normalization is added."
    elif identifier.startswith("input_"):
        t = int(inputs["t"])
        label, equation = f"Gather observed token at position {t}", "inputRow=compactRow(inputID); X[0,t,:]=E[inputRow,:]"
        explanation = "EOS is an ordinary available embedding row in this numeric kernel. There is no implicit stop rule or target lookup."
    elif identifier.startswith("rope_"):
        role, t = identifier.split("_")[1], int(inputs["t"])
        label = f"Rotate {role} pair at absolute position {t}"
        equation = "frequency=10000^0; angle=t*frequency; cos=cos(angle); sin=sin(angle); rotated0=x0*cos-x1*sin; rotated1=x0*sin+x1*cos"
        explanation = "The only adjacent feature pair has frequency1 and angle t radians. Q and K rotate; V keeps its original projection. Every product and both final coordinates are saved."
    elif identifier.startswith(("residual1_", "residual2_")):
        t, d = int(inputs["t"]), int(inputs["d"])
        if identifier.startswith("residual1_"):
            label, equation = f"First residual position {t}, feature {d}", "value=X+AttentionOutput"
            explanation = "Add identical named [B,T,D] shapes without broadcasting. The shortcut carries the original embedding."
        else:
            label, equation = f"Second residual position {t}, feature {d}", "value=R1+F"
            explanation = "The FFN applies to each token separately; the real third hidden coordinate is computed with zero weights."
    elif identifier.startswith("readout_"):
        t, c = int(inputs["t"]), int(inputs["c"])
        label = f"Readout position {t}, class {c}"
        explanation = "Final decoder features multiply only the active class columns. Bias is added last; targets are not operands."
    elif identifier.startswith("class_"):
        t, kind = int(identifier.split("_")[1]), identifier.split("_")[2]
        if kind == "max":
            label = f"Position {t}: active class maximum"
            explanation = "The maximum stabilizes exponentiation; every active class participates before the target is selected."
        elif kind == "exp":
            label = f"Position {t}: exponentiate class {int(inputs['c'])}"
            explanation = "At least one term is exp(0)=1. No probability is clipped or rounded for this calculation."
        elif kind == "normalize":
            label = f"Position {t}: class denominator and logsumexp"
            equation = "running starts at 0; running_c=previous+term_c; S=last running; logS=ln(S); LSE=max+logS"
            explanation = "Terms accumulate left to right in compact class order. NLL later uses the factored max-minus-target form, not subtraction of a rounded LSE."
        elif kind == "probability":
            label, equation = f"Position {t}: normalize class {int(inputs['c'])}", "probability=term/S"
            explanation = "This is the stored binary64 probability for a real active class, before display formatting."
        elif kind == "argmax":
            label, equation = f"Position {t}: computed-logit winner", "argmax computed logits; exact ties choose smallest compact class"
            explanation = "Stored probabilities can appear tied even for different computed logits. This prediction is inspected, never fed back into teacher forcing."
    return label, equation, explanation


def _copy_old_steps(saved, trace, prefix="", context=""):
    for step in saved.steps:
        label, equation, explanation = _old_step(step)
        trace.add(f"{prefix}_{step['id']}" if prefix else step["id"], f"{prefix}: {label}" if prefix else label,
                  equation, f"{context} {explanation}" if context else explanation, step["inputs"], step["outputs"])


def _float(identifier, shape, axes, values, provenance):
    return _tiny._float_tensor(identifier, shape, axes, np.array(values, dtype=np.float64).reshape(shape), provenance)


def _integer(identifier, axis, values, provenance):
    return _token.tensor(identifier, axis, np.array(values, dtype=np.int32), provenance)


def _tensor_values(forward, identifier):
    return next(record["values"] for record in forward["tensors"] if record["id"] == identifier)


def cache_tensors(cache, stem):
    if not cache["ids"]:
        return []
    N = len(cache["ids"])
    return [
        _integer(f"{stem}IDs", "CachePosition", cache["ids"], "Ordered observed public IDs; cache coherence is an external-helper input precondition."),
        _integer(f"{stem}Positions", "CachePosition", cache["positions"], "Absolute positions 0..N-1, not local append-query indices."),
        _float(f"{stem}Keys", [1, 1, N, 2], ["B", "H", "CachePosition", "Dk"], cache["keys"], "Saved already-rotated K. Appends retain prior coordinates exactly; no second rotation."),
        _float(f"{stem}Values", [1, 1, N, 2], ["B", "H", "CachePosition", "Dv"], cache["values"], "Saved unrotated projected V in observed-prefix order."),
    ]


def scoped_forward(parameters, ids, trace, prefix):
    _prefix(prefix)
    numeric = _tiny.numeric_parameters(parameters)
    _array(ids, "inputIDs")
    _token_length(len(ids), False)
    ids = [_active_id(value, ALL_IDS[:3 + numeric["merges"]], f"inputIDs[{i}]") for i, value in enumerate(ids)]
    saved = _tiny.tiny_trace()
    forward = _tiny.forward_tiny(numeric, ids, saved)
    context = f"Actual full-prefix call {prefix}, absolute positions 0..{len(ids) - 1}."
    _copy_old_steps(saved, trace, prefix, context)
    return dict(forward=forward, tensors=_copy_records(forward["tensors"], f"{prefix}_", context))


def prefill_cache(parameters, input_ids, trace, prefix="prefill"):
    _prefix(prefix)
    numeric = _tiny.numeric_parameters(parameters)
    saved = scoped_forward(numeric, input_ids, trace, prefix)
    forward = saved["forward"]
    keys, values = _tensor_values(forward, "RotatedKHeads"), _tensor_values(forward, "ProjectionVHeads")
    cache = _cache(numeric, forward["inputIDs"], keys, values)
    inputs, outputs = dict(N=forward["T"]), dict(cacheEntries=len(cache["ids"]))
    for j, identifier in enumerate(cache["ids"]):
        inputs[f"inputID{j}"] = identifier
        outputs[f"id{j}"], outputs[f"position{j}"] = identifier, cache["positions"][j]
    for i, value in enumerate(keys):
        inputs[f"rotatedK{i}"], outputs[f"key{i}"] = value, cache["keys"][i]
    for i, value in enumerate(values):
        inputs[f"projectedV{i}"], outputs[f"value{i}"] = value, cache["values"][i]
    trace.add(f"{prefix}_capture", "Capture actual full-prefill rotated keys and unrotated values", "cache.K=RotatedKHeads; cache.V=ProjectionVHeads; positions=0..N-1",
              "The constructor establishes coherence from real forward outputs. It retains no old queries, hidden rows, logits or probabilities in the cache. Full prefill evidence remains separately saved.", inputs, outputs)
    return detached(dict(cache=cache, forward=forward, tensors=[*saved["tensors"], *cache_tensors(cache, f"{prefix}_Cache")]))


def _new_norm(name, source, trace, provenance):
    saved = _tiny.tiny_trace()
    row = _component.feature_norm("layer", f"{name.lower()}_0", source["values"], [1, 1], [0, 0], 1, saved)
    _copy_old_steps(saved, trace)
    return _float(name, [1, 1, 2], ["B", "T", "D"], row["values"], provenance)


def _new_residual(identifier, prefix, left, right, trace):
    result = _component.same_shape_add(identifier, left, right)
    inputs, outputs = {}, {}
    for d in range(2):
        inputs[f"left{d}"], inputs[f"right{d}"] = left["values"][d], right["values"][d]
        outputs[f"value{d}"] = result["values"][d]
    trace.add(prefix, f"{identifier}: both new-row residual coordinates", "value_d=left_d+right_d",
              "Exact same named [B,T,D] shapes; no broadcast or hidden coordinate omission.", inputs, outputs)
    return result


def append_cached(parameters, expected_prefix_ids, cache, new_id, trace, prefix="cache"):
    """Compute one new neural row; external cache coherence is a precondition."""
    s, old, ids, old_keys, old_values, new_id = _validated_append(parameters, expected_prefix_ids, cache, new_id, prefix)
    N, V, Tk = len(ids), 3 + s["merges"], len(ids) + 1
    before, saved = _cache(old, ids, old_keys, old_values), _tiny.tiny_trace()
    row = ALL_IDS.index(new_id)
    E = np.array([[s[f"e{r}{d}"] for d in range(2)] for r in range(5)], dtype=np.float64)
    U = np.array([[s[f"u{d}{c}"] for c in range(5)] for d in range(2)], dtype=np.float64)
    bias = np.array([s[f"b{c}"] for c in range(5)], dtype=np.float64)
    X = E[row].copy().reshape(1, 1, 2)
    saved.add("input_0", f"Gather only new observed ID{new_id} at absolute position {N}", "inputRow=compactRow(newID); X=E[inputRow,:]",
              "Numeric helpers permit observed EOS; outer wrappers separately implement logical EOS stopping.",
              dict(position=N, newID=new_id), dict(inputRow=row, x0=float(X[0, 0, 0]), x1=float(X[0, 0, 1])))
    x_tensor = _float("X", [1, 1, 2], ["B", "T", "D"], X, "Only the new embedding row; local T=1, absolute position is saved separately.")
    n1 = _new_norm("LN1", x_tensor, saved, "New-row feature LayerNorm; population variance, epsilon1, gamma1, beta0.")
    tensors = [
        _integer("AllClassIDs", "ModelRow", ALL_IDS, "All possible compact model rows; public IDs are labels."),
        _integer("ClassIDs", "Class", ALL_IDS[:V], "Active compact prefix; V=3+merges."),
        _float("E", [5, 2], ["ModelRow", "D"], E, "All ten validated editable embeddings, including inactive rows."),
        _float("U", [2, 5], ["D", "ModelRow"], U, "All ten validated readout weights; active prefix alone produces logits."),
        _float("Bias", [5], ["ModelRow"], bias, "All five validated biases; inactive columns remain outside the distribution."),
        _integer("InputIDs", "LocalPosition", [new_id], "Exactly one new observed token is processed."),
        _integer("InputRows", "LocalPosition", [row], "Compact embedding row for the new token."),
        _integer("AbsoluteQueryPosition", "Query", [N], "Absolute N, distinct from the single local query index0."),
        *cache_tensors(before, "Before"), x_tensor, n1,
    ]
    hs = dict(_head.OUTPUT_HEAD_DEFAULTS)
    hs.update(B=1, T=1, H=1, Dk=2, Dv=2, mode=1, shift=0, x000=n1["values"][0], x001=n1["values"][1])
    for role in ("wq", "wk", "wv"):
        for d in range(2):
            for f in range(2):
                hs[f"{role}{d}0{f}"] = int(d == f)
    for f in range(2):
        for d in range(2):
            hs[f"wo0{f}{d}"] = int(f == d)
    child = _head.head_trace()
    projected = _head.project_heads(hs, child)
    _copy_old_steps(child, saved, "heads", "Source is the new LN1 row, local T=1.")
    tensors.extend({**record, "id": f"Projection{record['id']}", "provenance": f"New LN1 row only. {_tiny._PROJECTION_PROVENANCE[record['id']]}"} for record in projected["tensors"])
    rotated = {}
    angle = cosine = sine = 0.0
    for role in ("Q", "K"):
        x0, x1 = (float(projected[f"{role}Heads"][0, 0, 0, d]) for d in range(2))
        frequency = 10000 ** 0
        angle = _tiny.finite(N * frequency, "RoPE angle")
        cosine, sine = _tiny.finite(math.cos(angle), "RoPE cosine"), _tiny.finite(math.sin(angle), "RoPE sine")
        p0, p1 = _tiny.finite(x0 * cosine, "RoPE x0*cos"), _tiny.finite(x1 * sine, "RoPE x1*sin")
        p2, p3 = _tiny.finite(x0 * sine, "RoPE x0*sin"), _tiny.finite(x1 * cosine, "RoPE x1*cos")
        r0, r1 = _tiny.finite(p0 - p1, "RoPE first coordinate"), _tiny.finite(p2 + p3, "RoPE second coordinate")
        rotated[role] = np.array([r0, r1], dtype=np.float64).reshape(1, 1, 1, 2)
        saved.add(f"rope_{role}_0", f"Rotate new {role} at absolute position {N}", "frequency=10000^0; angle=N*frequency; rotated0=x0*cos-x1*sin; rotated1=x0*sin+x1*cos",
                  "Only the new Q/K rotate. Cached K is already rotated and V never rotates. Each product and coordinate is real arithmetic.",
                  dict(position=N, x0=x0, x1=x1, base=10000, exponent=0),
                  dict(frequency=frequency, angle=angle, cos=cosine, sin=sine, product0=p0, product1=p1, product2=p2, product3=p3, rotated0=r0, rotated1=r1))
    new_key, new_value = rotated["K"].reshape(-1).tolist(), projected["VHeads"].reshape(-1).tolist()
    tensors.extend([
        _float("RotatedQHeads", [1, 1, 1, 2], ["B", "H", "Query", "Dk"], rotated["Q"], "New query rotated at absolute N; Query length1."),
        _float("NewRotatedKHeads", [1, 1, 1, 2], ["B", "H", "NewPosition", "Dk"], rotated["K"], "Only the newly computed key, rotated once at absolute N."),
        _float("RoPEAngles", [1], ["Query"], [angle], "Actual absolute N times frequency1, radians."),
        _float("RoPECos", [1], ["Query"], [cosine], "Cosine used by new Q/K rotations."),
        _float("RoPESin", [1], ["Query"], [sine], "Sine used by new Q/K rotations."),
    ])
    after = _cache(s, [*ids, new_id], [*old_keys, *new_key], [*old_values, *new_value])
    copy_inputs = dict(N=N, newID=new_id, newK0=new_key[0], newK1=new_key[1], newV0=new_value[0], newV1=new_value[1])
    copy_outputs, retained_exact = dict(cacheEntries=Tk), 1
    for family, previous, current in (("ID", ids, after["ids"]), ("Position", before["positions"], after["positions"]), ("K", old_keys, after["keys"]), ("V", old_values, after["values"])):
        for i, value in enumerate(previous):
            copy_inputs[f"before{family}{i}"] = value
            equal = int(value == current[i])
            copy_outputs[f"retained{family}{i}"] = equal
            retained_exact = int(retained_exact and equal)
        for i, value in enumerate(current):
            copy_outputs[f"after{family}{i}"] = value
    copy_outputs["retainedExact"] = retained_exact
    if not retained_exact:
        raise NumericalFault("UNAVAILABLE", "Retained cache coordinates changed during append.")
    saved.add("append", "Copy prior K/V unchanged and append one actual new row", "after=[before,new]; retained_i=(before_i===after_i)",
              "Same-implementation retained-copy equality is a narrow check, separate from cross-library numerical witnesses. Empty-before has metadata only, never a zero-shape tensor.", copy_inputs, copy_outputs)
    tensors.extend(cache_tensors(after, "After"))
    K = np.array(after["keys"], dtype=np.float64).reshape(1, 1, Tk, 2)
    values = np.array(after["values"], dtype=np.float64).reshape(1, 1, Tk, 2)
    q = rotated["Q"]
    shape, axes = [1, 1, 1, Tk], ["B", "H", "Query", "Key"]
    raw, scores, logits, terms, probabilities = (np.empty(shape, dtype=np.float64) for _ in range(5))
    allowed = np.array([j <= N for j in after["positions"]], dtype=np.bool_).reshape(shape)
    divisor = _tiny.finite(math.sqrt(2), "sqrt(Dk)")
    for j in range(Tk):
        q0, q1, k0, k1 = float(q[0, 0, 0, 0]), float(q[0, 0, 0, 1]), float(K[0, 0, j, 0]), float(K[0, 0, j, 1])
        p0, p1 = _tiny.finite(q0 * k0, "score product0"), _tiny.finite(q1 * k1, "score product1")
        dot = _tiny.finite(p0 + p1, "raw score")
        score = _tiny.finite(dot / divisor, "scaled score")
        raw[0, 0, 0, j], scores[0, 0, 0, j] = dot, score
        saved.add(f"score_{j}", f"New absolute query {N} against cached key {j}", "product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)",
                  "The query axis has length1; the key axis has length N+1. Only this new query is evaluated.",
                  dict(position=N, j=j, Dk=2, divisor=divisor, q0=q0, k0=k0, q1=q1, k1=k1), dict(product0=p0, product1=p1, raw=dot, score=score))
    for j in range(Tk):
        logits[0, 0, 0, j] = _tiny.finite(float(scores[0, 0, 0, j]) + 0, "attention common shift")
    maximum = max(float(logits[0, 0, 0, j]) for j in range(Tk) if allowed[0, 0, 0, j])
    inputs, outputs, denominator = dict(position=N, shift=0), dict(max=maximum), 0.0
    for j in range(Tk):
        inputs.update({f"score{j}": float(scores[0, 0, 0, j]), f"keyPosition{j}": after["positions"][j], f"allowed{j}": int(allowed[0, 0, 0, j])})
        logit = float(logits[0, 0, 0, j])
        shift = _tiny.finite(logit - maximum, "attention shifted logit")
        term = _tiny.finite(math.exp(shift), "attention exp") if allowed[0, 0, 0, j] else 0.0
        terms[0, 0, 0, j] = term
        denominator = _tiny.finite(denominator + term, "attention denominator")
        outputs.update({f"logit{j}": logit, f"shifted{j}": shift, f"term{j}": term, f"running{j}": denominator})
    if not denominator > 0:
        raise NumericalFault("FULLY_MASKED_ROW", "The new query has no allowed key.")
    outputs["denominator"] = denominator
    for j in range(Tk):
        probability = _tiny.finite(float(terms[0, 0, 0, j]) / denominator, "attention probability")
        probabilities[0, 0, 0, j], outputs[f"p{j}"] = probability, probability
    saved.add("row", "Normalize every available key at the absolute append position", "logit=score+0; allowed=(keyPosition<=N); max=max(allowed logits); term=exp(logit-max); running starts0; p=term/denominator",
              "All available positions0..N are allowed. Comparing keys to local query0 would be wrong. Every shift, exponential and left-to-right running sum is retained.", inputs, outputs)
    O = np.empty((1, 1, 1, 2), dtype=np.float64)
    for d in range(2):
        inputs, outputs, running = dict(d=d), {}, 0.0
        for j in range(Tk):
            probability, value = float(probabilities[0, 0, 0, j]), float(values[0, 0, j, d])
            product = _tiny.finite(probability * value, "weighted V product")
            running = _tiny.finite(running + product, "weighted V running sum")
            inputs[f"p{j}"], inputs[f"v{j}"] = probability, value
            outputs[f"product{j}"], outputs[f"running{j}"] = product, running
        O[0, 0, 0, d], outputs["value"] = running, running
        saved.add(f"mix_{d}", f"Mix unrotated value feature {d}", "product_j=p_j*v_j; running starts0; running_j=previous+product_j; value=last running",
                  "Multiply then immediately accumulate in ascending cached-key order.", inputs, outputs)
    tensors.extend([
        _float("Attentionraw", shape, axes, raw, "Actual two-product new Q dot every cached K."),
        _float("Attentionscores", shape, axes, scores, "Raw dot products divided by sqrt(Dk=2)."),
        _head.tensor("Attentionallowed", shape, axes, allowed, "Allowed iff cached absolute key position <= absolute query N."),
        _float("Attentionlogits", shape, axes, logits, "Actual scaled scores plus the fixed common shift0."),
        _float("Attentionprobabilities", shape, axes, probabilities, "Stable softmax over the complete cached key axis; Query length1."),
        _float("AttentionOHeads", [1, 1, 1, 2], ["B", "H", "Query", "Dv"], O, "New query weighted sum of all unrotated cached V."),
    ])
    C = O.transpose(0, 2, 1, 3).copy().reshape(1, 1, 2)
    saved.add("concat", "Copy the one-head output into joined feature order", "C[d]=OHeads[0,0,0,d]; sourceOffset=d; destinationOffset=d",
              "H=1 still has a real declared copy; both coordinates and offsets are retained.",
              dict(sourceOffset0=0, sourceValue0=float(O[0, 0, 0, 0]), sourceOffset1=1, sourceValue1=float(O[0, 0, 0, 1])),
              dict(destinationOffset0=0, c0=float(C[0, 0, 0]), destinationOffset1=1, c1=float(C[0, 0, 1])))
    WO, attention = np.eye(2, dtype=np.float64), np.empty((1, 1, 2), dtype=np.float64)
    for d in range(2):
        inputs, outputs, running = dict(d=d), {}, 0.0
        for f in range(2):
            c, w = float(C[0, 0, f]), float(WO[f, d])
            product = _tiny.finite(c * w, "WO product")
            running = _tiny.finite(running + product, "WO running sum")
            inputs[f"c{f}"], inputs[f"w{f}"] = c, w
            outputs[f"product{f}"], outputs[f"running{f}"] = product, running
        attention[0, 0, d], outputs["value"] = running, running
        saved.add(f"output_{d}", f"Identity output projection feature {d}", "product0=c0*w0; running0=0+product0; product1=c1*w1; running1=running0+product1; value=running1",
                  "Identity WO is actually multiplied in the same order as the full-prefix kernel; neither products nor zero additions are bypassed.", inputs, outputs)
    tensors.extend([
        _float("AttentionC", [1, 1, 2], ["B", "T", "JoinedValue"], C, "One-head Query to local token-major joined-feature copy."),
        _float("AttentionWO", [2, 2], ["JoinedValue", "D"], WO, "Explicit identity2 output projection."),
        _float("AttentionOutput", [1, 1, 2], ["B", "T", "D"], attention, "C WO for one local row, with explicit identity WO."),
    ])
    r1 = _new_residual("R1", "residual1", x_tensor, tensors[-1], saved)
    n2 = _new_norm("LN2", r1, saved, "New-row feature LayerNorm of R1; population variance, epsilon1, gamma1, beta0.")
    fs = dict(B=1, T=1, f100=1, f101=0, f102=0, f110=0, f111=1, f112=0,
              fb10=0, fb11=0, fb12=0, f200=1, f201=0, f210=0, f211=1, f220=0, f221=0, fb20=0, fb21=0)
    child = _tiny.tiny_trace()
    ffn = _ffn.feed_forward(fs, n2, child, "ffn")
    _copy_old_steps(child, saved)
    ft = [{**record, "provenance": _tiny._FFN_PROVENANCE[record["id"]]} for record in ffn["tensors"]]
    y = _new_residual("Y", "residual2", r1, ffn["output"], saved)
    tensors.extend([r1, n2, *ft, y])
    z = np.empty(V, dtype=np.float64)
    for c in range(V):
        y0, y1, u0, u1, b = y["values"][0], y["values"][1], float(U[0, c]), float(U[1, c]), float(bias[c])
        p0, p1 = _tiny.finite(y0 * u0, "readout product0"), _tiny.finite(y1 * u1, "readout product1")
        summed = _tiny.finite(p0 + p1, "readout sum")
        z[c] = _tiny.finite(summed + b, "readout logit")
        saved.add(f"readout_{c}", f"Read out active compact class {c}", "product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias",
                  "Only V=3+merges active columns are output classes; all five storage columns were validated.",
                  dict(c=c, y0=y0, u0=u0, y1=y1, u1=u1, bias=b), dict(product0=p0, product1=p1, sum=summed, logit=float(z[c])))
    tensors.append(_float("Logits", [1, V], ["Position", "Class"], z, "Actual new Y times active U, then active Bias."))
    distribution = _choice.direct_distribution(z, np.array(ALL_IDS[:V], dtype=np.int32), saved, "class")
    tensors.extend({**record, "id": f"Choice{record['id']}"} for record in distribution["tensors"])
    _scope(trace, saved, prefix, f"True one-query append: local row0 is absolute position {N}; no prior query or old K/V projection is recomputed.")
    tensors = _copy_records(tensors, f"{prefix}_", f"Actual cached append {prefix}: local row0 is absolute {N}; no old query/K/V recomputation.")
    return detached(dict(before=before, cache=after, position=N, newID=new_id, distribution=distribution, tensors=tensors))


def _raw_state(state, observed_append=False):
    defaults = DEFAULT_IV49 if observed_append else DEFAULT_IV48
    if type(state) is not dict:
        reason = "Provide a plain object with exactly the named input fields." if observed_append else "Provide a plain object with exactly the named data fields."
        raise NumericalFault("INVALID_INPUT", reason)
    if any(type(key) is not str for key in state) or set(state) != set(defaults):
        reason = "Provide every field, including inactive parameters, and no extra or symbol fields." if observed_append else "Provide every own field and no extra or symbol fields, including inactive parameters."
        raise NumericalFault("INVALID_INPUT", reason)
    checked = _tiny.tiny_state({key: state[key] for key in DEFAULT_IV48})
    if observed_append:
        next_id = _tiny.finite(state["nextID"], "nextID")
        if not next_id.is_integer() or next_id not in ALL_IDS[:3 + checked["numeric"]["merges"]]:
            raise NumericalFault("INVALID_INPUT", "nextID must be an active public ID: a97, b98, EOS512, ab256 with merges>=1, or abab257 with merges=2.")
        checked["nextID"] = int(next_id)
    return checked


def cache_prompt(text, merges, token_bound=3):
    """Real IV39 once, then the adopted outer text/token semantics in order."""
    if type(text) is not str:
        raise NumericalFault("INVALID_INPUT", "text must be an actual string.")
    merges = _tiny.finite(merges, "merges")
    if not merges.is_integer() or not 0 <= merges <= 2:
        raise NumericalFault("INVALID_INPUT", "merges must be an integer from 0 to 2.")
    if _token.utf16_length(text) > 6:
        raise NumericalFault("UNSUPPORTED_SIZE", "text exceeds the outer 6 UTF-16-unit guard for a 6-byte prompt.")
    prompt = _iv39.derive_iv39(dict(corpus="abab", text=text, merges=int(merges), eos=0))
    if prompt["status"] != "defined":
        raise NumericalFault(prompt["code"], prompt["reason"])
    values = lambda identifier: next((record["values"] for record in prompt["tensors"] if record["id"] == identifier), [])
    data = values("SourceBytes")
    if len(data) > 6:
        raise NumericalFault("UNSUPPORTED_SIZE", "The actual UTF-8 prompt exceeds 6 bytes.")
    if any(byte not in (97, 98) for byte in data):
        reason = "This toy prompt accepts raw a/b letters only, without normalization, unknown tokens or truncation." if token_bound == 3 else "This toy prompt accepts raw a/b letters only; no normalization, unknown token or truncation is applied."
        raise NumericalFault("UNAVAILABLE", reason)
    if not data:
        reason = "An empty prompt has no observed first token." if token_bound == 3 else "An empty prompt has no observed first token to prefill."
        raise NumericalFault("UNAVAILABLE", reason)
    ids = np.array(values("TargetIDs"), dtype=np.int32)
    if len(ids) > token_bound:
        reason = "The actual BPE prompt exceeds 3 tokens; change text or merges explicitly." if token_bound == 3 else "The actual BPE prompt exceeds 2 tokens; change the text or merges explicitly."
        raise NumericalFault("UNSUPPORTED_SIZE", reason)
    return prompt, ids


def _copy_records(records, stem, context):
    return [{**record, "id": f"{stem}{record['id']}", "provenance": f"{context} {record['provenance']}"} for record in records]


def _prompt_evidence(prompt, trace):
    for step in prompt["steps"]:
        trace.add(f"tokenizer_{step['id']}", step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])
    return _copy_records(prompt["tensors"], "tokenizer_", "Actual prompt BPE once, fixed corpus abab and EOS off.")


def compare_values(name, cached, full, shape, axes, trace, tensors):
    """Save each actual subtraction, absolute value and running maximum."""
    if len(cached) != len(full):
        raise NumericalFault("SHAPE_MISMATCH", f"{name}: comparison operands must have identical lengths.")
    a, b = (np.array(values, dtype=np.float64).reshape(shape) for values in (cached, full))
    delta, absolute, running = (np.empty(shape, dtype=np.float64) for _ in range(3))
    inputs, outputs, maximum = dict(count=len(cached), initialMaximum=0), {}, 0.0
    for i, (left, right) in enumerate(zip(cached, full)):
        inputs[f"cached{i}"], inputs[f"full{i}"] = left, right
        difference = _tiny.finite(left - right, f"{name} subtraction")
        error = _tiny.finite(abs(difference), f"{name} absolute error")
        maximum = max(maximum, error)
        delta.flat[i], absolute.flat[i], running.flat[i] = difference, error, maximum
        outputs[f"delta{i}"], outputs[f"absolute{i}"], outputs[f"runningMax{i}"] = difference, error, maximum
    outputs["maximum"] = maximum
    trace.add(f"compare_{name}", f"Compare every actual {name} coordinate", "delta_i=cached_i-full_i; absolute_i=abs(delta_i); runningMax_i=max(previous,absolute_i)",
              "These are actual saved operands, subtractions and maxima. No zero fill, rounding or universal cross-library bitwise assertion is used.", inputs, outputs)
    for suffix, data, provenance in (("Cached", a, "Actual cached operands."), ("Full", b, "Actual independently recomputed full-prefix operands."),
                                     ("Delta", delta, "Actual cached-full subtraction."), ("Abs", absolute, "Actual abs(Delta)."),
                                     ("RunningMax", running, "Actual running maximum from0 in flat coordinate order.")):
        tensors.append(_float(f"Compare{name}{suffix}", shape, axes, data, provenance))
    return maximum


_TOKENIZER_SUMMARY = ("corpusBytes", "byteCount", "actualMerges", "tokenCount", "requestedMerges", "corpusTokens", "eos", "byteBound", "vocabularyItems", "corpusEqual", "equal")
_MODEL_VOCABULARY = ["0: a / ID97", "1: b / ID98", "2: EOS / ID512", "3: ab / ID256 (merges>=1)", "4: abab / ID257 (merges=2)"]
_CACHE_TRUST = "External helper callers must supply coherent K/V. Finite metadata, freezing and structural checks do not certify arbitrary supplied payloads. The app constructs every cache internally."


def chapter_record(summary, trace, tensors, texts):
    """Detach the complete root, summary then every ordered scalar alias."""
    outputs = dict(summary)
    for step in trace.steps:
        outputs.update({f"{step['id']}_{key}": value for key, value in step["outputs"].items()})
    return detached(dict(status="defined", outputs=outputs, steps=trace.steps, tensors=tensors, texts=texts))


def cache_growth(state):
    """Complete IV48: genuine observed-token growth and one full reference."""
    checked = _raw_state(state)
    text, numeric = checked["text"], checked["numeric"]
    prompt, observed = cache_prompt(text, numeric["merges"])
    ids, trace, N, V = observed.tolist(), _tiny.tiny_trace(), len(observed), 3 + numeric["merges"]
    trace.add("setup", "Validate every raw field before interpreting text; start with empty cache metadata", "N=actual BPE token count1..3; active V=3+merges; fixed corpus abab; EOS off",
              "All26 numeric fields validate before Unicode/domain checks. The app accepts no raw K/V. Each cache row is constructed internally at its absolute position; the final reference is one genuine full-prefix call.",
              numeric, dict(utf16Units=_token.utf16_length(text), byteBound=6, tokenBound=3, observedTokens=N, classCount=V, initialCacheEntries=0))
    tensors = _prompt_evidence(prompt, trace)
    cache, cached_score_cells, retained_exact = empty_cache(numeric), 0, 1
    growth, query_rows, key_counts, copies = [], [], [], []
    for t, identifier in enumerate(ids):
        saved = append_cached(numeric, ids[:t], cache, identifier, trace, f"growth{t}")
        growth.append(saved)
        tensors.extend(saved["tensors"])
        cache = saved["cache"]
        cached_score_cells += len(cache["ids"])
        exact = int(saved["before"]["keys"] == cache["keys"][:2 * t] and saved["before"]["values"] == cache["values"][:2 * t])
        retained_exact = int(retained_exact and exact)
        query_rows.append(1)
        key_counts.append(len(cache["ids"]))
        copies.append(exact)
        trace.add(f"growth_count_{t}", f"Count actual query work after observed token {t}", "newQueryRows=1; runningQueryRows=previous+1; keyCount=t+1; runningScoreCells=previous+keyCount",
                  "One append computes one new neural row. Prior K/V is copied, not reprojected. These are toy operation counts, never timings.",
                  dict(t=t, previousQueryRows=t, previousScoreCells=cached_score_cells - len(cache["ids"]), newQueryRows=1, keyCount=len(cache["ids"])),
                  dict(cachedQueryRows=t + 1, cachedScoreCells=cached_score_cells, cacheEntries=len(cache["ids"]), retainedExact=exact))
    reference = scoped_forward(numeric, ids, trace, "reference")
    tensors.extend(reference["tensors"])
    full = reference["forward"]
    from_growth = lambda identifier: [value for t, saved in enumerate(growth) for value in _tensor_values(saved, f"growth{t}_{identifier}")]
    comparisons = {}
    for name, left, right, width, feature in (
        ("K", cache["keys"], _tensor_values(full, "RotatedKHeads"), 2, "Dk"),
        ("V", cache["values"], _tensor_values(full, "ProjectionVHeads"), 2, "Dv"),
        ("Attention", from_growth("AttentionOHeads"), _tensor_values(full, "AttentionOHeads"), 2, "Dv"),
        ("Y", from_growth("Y"), _tensor_values(full, "Y"), 2, "D"),
        ("Logits", from_growth("Logits"), _tensor_values(full, "Logits"), V, "Class"),
        ("P", [value for saved in growth for value in saved["distribution"]["probabilities"]], _tensor_values(full, "P"), V, "Class"),
    ):
        comparisons[f"{name}MaxError"] = compare_values(name, left, right, [N, width], ["Position", feature], trace, tensors)
    tensors.extend([
        _integer("ObservedIDs", "Position", ids, "Actual EOS-off observed BPE IDs, never sampled or retokenized."),
        _integer("GrowthQueryRows", "Append", query_rows, "Actual new query-row count for each genuine append."),
        _integer("GrowthKeyCounts", "Append", key_counts, "Actual available cached keys for each append."),
        _integer("GrowthRetainedExact", "Append", copies, "Computed same-implementation prior K/V equality flags; not a cross-library assertion."),
    ])
    trace.add("finish", "Report true cache growth and one complete reference", "cachedQueryRows=N; referenceQueryRows=N; actualHarnessRows=2*N",
              "Causality lets each new cached row be compared with its corresponding row of the single final full-prefix call. Every error is computed from actual saved operands.",
              dict(observedTokens=N, cachedQueryRows=len(growth), referenceQueryRows=full["T"], cachedScoreCells=cached_score_cells, referenceScoreCells=N * N),
              dict(cacheEntries=len(cache["ids"]), actualHarnessRows=len(growth) + full["T"], retainedExact=retained_exact, **comparisons))
    last = growth[-1]["distribution"]
    summary = dict(observedTokens=N, cacheEntries=len(cache["ids"]), cachedQueryRows=len(growth), YMaxError=comparisons["YMaxError"],
                   cachedScoreCells=cached_score_cells, referenceQueryRows=full["T"], referenceScoreCells=N * N, actualHarnessRows=len(growth) + full["T"],
                   retainedExact=retained_exact, KMaxError=comparisons["KMaxError"], VMaxError=comparisons["VMaxError"], AttentionMaxError=comparisons["AttentionMaxError"],
                   LogitsMaxError=comparisons["LogitsMaxError"], PMaxError=comparisons["PMaxError"], classCount=V, actualMerges=numeric["merges"],
                   B=1, D=2, H=1, Dk=2, Dv=2, hiddenWidth=3, byteBound=6, lastNextRow=last["nextRow"], lastNextID=last["nextID"], lastNextProbability=last["nextProbability"])
    summary.update({f"tokenizer_{key}": prompt["outputs"][key] for key in _TOKENIZER_SUMMARY})
    texts = dict(input=text, decoded=prompt["texts"]["decoded"], cacheRevision=cache["revision"], cacheTrust=_CACHE_TRUST,
                 modelIdentityPolicy="All26 numeric parameters must agree under numeric ===, including readout and inactive embeddings; signed zeros are equivalent. This is a conservative reuse policy, not the minimal mathematical K/V dependency.",
                 positionPolicy="Each cache entry stores absolute position j; each append has local query0 at absolute agreed prefix length N. Q/K rotate once; V never rotates.", modelVocabulary=_MODEL_VOCABULARY)
    texts.update({f"tokenizer_{key}": value for key, value in prompt["texts"].items()})
    return chapter_record(summary, trace, tensors, texts)


def cached_vs_full(state):
    """Complete IV49: one shared prefill, genuine new row/full path, EOS absence."""
    checked = _raw_state(state, True)
    text, numeric, next_id = checked["text"], checked["numeric"], checked["nextID"]
    prompt, observed = cache_prompt(text, numeric["merges"], 2)
    ids, trace, N, V = observed.tolist(), _tiny.tiny_trace(), len(observed), 3 + numeric["merges"]
    stopped, result_ids = int(next_id == 512), [*ids, next_id]
    trace.add("setup", "Validate all raw fields before text semantics; tokenize exactly once", "N=actual prompt tokens1..2; nextID is external observed input; active V=3+merges",
              "All numeric parameters and nextID validate before Unicode/domain interpretation, even when nextID is EOS. Both real comparison paths share one actual full-prefill call.",
              dict(**numeric, nextID=next_id), dict(utf16Units=_token.utf16_length(text), byteBound=6, tokenBound=2, promptTokens=N, classCount=V))
    tensors = _prompt_evidence(prompt, trace)
    prefill = prefill_cache(numeric, ids, trace, "prefill")
    tensors.extend(prefill["tensors"])
    before, comparisons, predictions = prefill["forward"]["rows"][-1], {}, {}
    decode_executed = 1 - stopped
    cached_rows, full_rows = decode_executed, 0 if stopped else N + 1
    cached_cells, full_cells = (0, 0) if stopped else (N + 1, (N + 1) * (N + 1))
    cache_entries = len(prefill["cache"]["ids"])
    trace.add("append_decision", "Append the external ID logically and apply EOS stopping", "ResultIDs=[PromptIDs,nextID]; nextID=512 => no append neural work",
              "The supplied nextID is not replaced by a model prediction. EOS is a logical tail marker decoded without an EOS gather, new cache row, second forward, copy comparison or phantom delta.",
              dict(promptTokens=N, nextID=next_id, EOS=512),
              dict(logicalResultTokens=len(result_ids), stoppedEOS=stopped, decodeExecuted=decode_executed, absoluteAppendPosition=N,
                   cachedNewQueryRows=cached_rows, fullNewQueryRows=full_rows, cachedScoreCells=cached_cells, fullScoreCells=full_cells))
    if not stopped:
        cached = append_cached(numeric, ids, prefill["cache"], next_id, trace, "cached")
        tensors.extend(cached["tensors"])
        uncached = scoped_forward(numeric, result_ids, trace, "uncached")
        tensors.extend(uncached["tensors"])
        full, cache_entries = uncached["forward"], len(cached["cache"]["ids"])
        for name, left, right, shape, axes in (
            ("K", cached["cache"]["keys"], _tensor_values(full, "RotatedKHeads"), [N + 1, 2], ["Position", "Dk"]),
            ("V", cached["cache"]["values"], _tensor_values(full, "ProjectionVHeads"), [N + 1, 2], ["Position", "Dv"]),
            ("Attention", _tensor_values(cached, "cached_AttentionOHeads"), _tensor_values(full, "AttentionOHeads")[N * 2:], [1, 2], ["Position", "Dv"]),
            ("Y", _tensor_values(cached, "cached_Y"), _tensor_values(full, "Y")[N * 2:], [1, 2], ["Position", "D"]),
            ("Logits", cached["distribution"]["logits"], _tensor_values(full, "Logits")[N * V:], [1, V], ["Position", "Class"]),
            ("P", cached["distribution"]["probabilities"], _tensor_values(full, "P")[N * V:], [1, V], ["Position", "Class"]),
        ):
            comparisons[f"{name}MaxError"] = compare_values(name, left, right, shape, axes, trace, tensors)
        last, distribution = full["rows"][N], cached["distribution"]
        retained_exact = int(cached["before"]["keys"] == cached["cache"]["keys"][:N * 2] and cached["before"]["values"] == cached["cache"]["values"][:N * 2])
        predictions.update(cachedNextRow=distribution["nextRow"], cachedNextID=distribution["nextID"], cachedNextProbability=distribution["nextProbability"],
                           fullNextRow=last["nextRow"], fullNextID=last["nextID"], fullNextProbability=last["nextProbability"],
                           predictionsEqual=int(distribution["nextID"] == last["nextID"]), retainedExact=retained_exact)
        trace.add("prediction_comparison", "Compare actual computed-logit decisions and retained copies", "predictionsEqual=(cachedNextID===fullNextID); exact ties use lowest compact index in each real path",
                  "Agreement of IDs alone does not establish numerical equivalence. Six complete operand/error families are retained separately; same-implementation copied K/V equality is a narrower fact.",
                  dict(cachedNextRow=distribution["nextRow"], cachedNextID=distribution["nextID"], fullNextRow=last["nextRow"], fullNextID=last["nextID"]),
                  dict(predictionsEqual=predictions["predictionsEqual"], retainedExact=retained_exact))
    reverse = _token.TokenTrace()
    decoded = _bpe.decode_bpe_ids(np.array(result_ids, dtype=np.int32), _inference._tokenizer_rules(prompt), stopped, "result", reverse)
    for step in reverse.steps:
        trace.add(step["id"], step["label"], step["equation"], step["explanation"], step["inputs"], step["outputs"])
    tensors.extend([
        _integer("PromptIDs", "PromptPosition", ids, "Actual EOS-off prompt BPE IDs."),
        _integer("ResultIDs", "LogicalPosition", result_ids, "Retained prompt IDs plus exactly one supplied ID; terminal EOS is logical only."),
        _integer("ResultBytes", "Bytes", decoded["bytes"], "Actual strict reverse-decoder expansions with the same learned rules; EOS emits no bytes."),
    ])
    harness_rows = N + cached_rows + full_rows
    trace.add("finish", "Count actual harness work and distinguish overlapping cold logical paths", "harness=N+cachedNewQueryRows+fullNewQueryRows; coldCached=N+cachedNewQueryRows; coldFull=N+fullNewQueryRows",
              "The prefill is shared once. Do not add the two cold logical path totals as actual work. Counts concern this one-layer toy, with no latency, training-quality or universal speedup claim.",
              dict(promptTokens=N, cachedNewQueryRows=cached_rows, fullNewQueryRows=full_rows, prefillScoreCells=N * N, cachedScoreCells=cached_cells, fullScoreCells=full_cells),
              dict(actualHarnessRows=harness_rows, cacheEntries=cache_entries, resultByteCount=len(decoded["bytes"]), coldCachedRows=N + cached_rows, coldFullRows=N + full_rows))
    summary = dict(promptTokens=N, cacheEntries=cache_entries, cachedNewQueryRows=cached_rows, comparisonAvailable=decode_executed,
                   stoppedEOS=stopped, decodeExecuted=decode_executed, nextID=next_id, logicalResultTokens=len(result_ids), absoluteAppendPosition=N,
                   prefillQueryRows=N, fullNewQueryRows=full_rows, actualHarnessRows=harness_rows, coldCachedRows=N + cached_rows, coldFullRows=N + full_rows,
                   prefillScoreCells=N * N, cachedScoreCells=cached_cells, fullScoreCells=full_cells, actualHarnessScoreCells=N * N + cached_cells + full_cells,
                   classCount=V, actualMerges=numeric["merges"], B=1, D=2, H=1, Dk=2, Dv=2, hiddenWidth=3, byteBound=6,
                   prefillNextRow=before["nextRow"], prefillNextID=before["nextID"], prefillNextProbability=before["nextProbability"],
                   **predictions, **comparisons, resultByteCount=len(decoded["bytes"]))
    summary.update({f"tokenizer_{key}": prompt["outputs"][key] for key in _TOKENIZER_SUMMARY})
    texts = dict(input=text, decoded=decoded["decoded"],
                 nextIDSource="External observed input; not asserted to be a model-generated selection. A generator can later feed its selected public ID into the same append primitive.",
                 stopPolicy="EOS512 is appended logically then strict reverse-decoded; no new neural row, full append call, cache entry or comparison is computed.",
                 cacheRevision=prefill["cache"]["revision"], cacheTrust=_CACHE_TRUST,
                 modelIdentityPolicy="All26 numeric parameters must agree under numeric ===, including readout and inactive embeddings; signed zeros are equivalent. This conservative policy exceeds the minimal K/V dependency.",
                 comparisonPolicy="One shared real prefill, one genuine cached new query and one separate full-prefix append call. Inspection selects saved paths only. Compare all six error families as well as actual computed-logit decisions.",
                 modelVocabulary=_MODEL_VOCABULARY)
    texts.update({f"tokenizer_{key}": value for key, value in prompt["texts"].items()})
    return chapter_record(summary, trace, tensors, texts)


def _json_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def _json_constant(value):
    raise ValueError(f"Invalid JSON constant: {value}")


_JSON_INT = int


def _json_integer(token):
    return -0.0 if token == "-0" else _JSON_INT(token)


def run(derive, defaults, self_check):
    """Default/full replacement JSON/'-' queries; --self-check is explicit only."""
    parser = argparse.ArgumentParser(description=derive.__doc__)
    parser.add_argument("state", nargs="?")
    parser.add_argument("--self-check", action="store_true")
    args = parser.parse_args()
    if args.self_check:
        if args.state is not None:
            parser.error("--self-check cannot be combined with a state query")
        self_check()  # Deliberately outside query fault catch: assertions must fail.
        return
    try:
        if args.state is None:
            state = dict(defaults)
        else:
            raw = sys.stdin.read() if args.state == "-" else args.state
            state = json.loads(raw, object_pairs_hook=_json_object,
                               parse_constant=_json_constant, parse_int=_json_integer)
        result = derive(state)
    except (ValueError, OSError) as error:
        result = dict(status="unavailable", code="INVALID_INPUT", reason=str(error))
    print(json.dumps(result, allow_nan=False, ensure_ascii=False, separators=(",", ":")))


def _assert_complete_record(record, frame_count, tensor_count):
    """Deferred assertion utility, reached only from explicit check leaves."""
    assert list(record) == ["status", "outputs", "steps", "tensors", "texts"] and record["status"] == "defined"
    assert len(record["steps"]) == frame_count < 480 and len(record["tensors"]) == tensor_count
    assert len({step["id"] for step in record["steps"]}) == frame_count
    assert len({item["id"] for item in record["tensors"]}) == tensor_count
    flattened = {}
    for step in record["steps"]:
        assert list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"]
        assert all(type(step[key]) is str and step[key] for key in ("id", "label", "equation", "explanation"))
        assert all(type(value) in (int, float) and math.isfinite(value) for value in (*step["inputs"].values(), *step["outputs"].values()))
        for key, value in step["outputs"].items():
            alias = f"{step['id']}_{key}"
            assert alias not in flattened
            flattened[alias] = value
    assert list(record["outputs"])[-len(flattened):] == list(flattened)
    assert {key: record["outputs"][key] for key in flattened} == flattened
    assert all(type(value) in (int, float) and math.isfinite(value) for value in record["outputs"].values())
    for item in record["tensors"]:
        assert list(item) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
        assert len(item["shape"]) == len(item["axes"]) == len(set(item["axes"]))
        assert all(type(size) is int and 1 <= size <= 64 for size in item["shape"])
        assert math.prod(item["shape"]) == len(item["values"]) <= 4096
        expected_type = {"float64": float, "int32": int, "bool": bool}[item["dtype"]]
        assert all(type(value) is expected_type and math.isfinite(value) for value in item["values"])
        assert item["precision"] == (0 if item["dtype"] == "int32" else 8)
        assert type(item["provenance"]) is str and item["provenance"]
    assert all(type(value) is str or (type(value) is list and all(type(entry) is str for entry in value)) for value in record["texts"].values())
    assert detached(record) == record


def _assert_comparisons(record, row_shape, class_shape):
    """Actual errors/copies within Python; not independent numerical authority."""
    tensors = {item["id"]: item for item in record["tensors"]}
    steps = {step["id"]: step for step in record["steps"]}
    for name in ("K", "V", "Attention", "Y", "Logits", "P"):
        stem, maximum = f"Compare{name}", 0.0
        cached, full = tensors[f"{stem}Cached"]["values"], tensors[f"{stem}Full"]["values"]
        shape = [len(cached) // 2, 2] if name in ("K", "V") else class_shape if name in ("Logits", "P") else row_shape
        axes = ["Position", {"K": "Dk", "V": "Dv", "Attention": "Dv", "Y": "D", "Logits": "Class", "P": "Class"}[name]]
        inputs, outputs = ["count", "initialMaximum"], []
        for i, (left, right) in enumerate(zip(cached, full)):
            difference, error = left - right, abs(left - right)
            maximum = max(maximum, error)
            assert tensors[f"{stem}Delta"]["values"][i] == difference
            assert tensors[f"{stem}Abs"]["values"][i] == error
            assert tensors[f"{stem}RunningMax"]["values"][i] == maximum
            inputs.extend((f"cached{i}", f"full{i}"))
            outputs.extend((f"delta{i}", f"absolute{i}", f"runningMax{i}"))
        outputs.append("maximum")
        assert record["outputs"][f"{name}MaxError"] == steps[f"compare_{name}"]["outputs"]["maximum"] == maximum
        assert list(steps[f"compare_{name}"]["inputs"]) == inputs
        assert list(steps[f"compare_{name}"]["outputs"]) == outputs
        for suffix, provenance in (("Cached", "Actual cached operands."), ("Full", "Actual independently recomputed full-prefix operands."), ("Delta", "Actual cached-full subtraction."), ("Abs", "Actual abs(Delta)."), ("RunningMax", "Actual running maximum from0 in flat coordinate order.")):
            assert tensors[f"{stem}{suffix}"]["shape"] == shape and tensors[f"{stem}{suffix}"]["axes"] == axes
            assert tensors[f"{stem}{suffix}"]["provenance"] == provenance


def source_self_check():
    """DEFERRED explicit helper leaf; invokes NO dependency self-check."""
    assert __debug__, "Deferred checks require assertions enabled."
    parameters = dict(NUMERIC_DEFAULTS)
    assert len(parameters) == 26 and len(DEFAULT_IV48) == 27 and len(DEFAULT_IV49) == 28
    assert Path(_inference.__file__).resolve() == _ROOT / "p11" / "inference_reference.py"
    assert Path(_choice.__file__).resolve() == _ROOT / "p11" / "choice_reference.py"
    cache, rows = empty_cache(parameters), []
    assert list(cache) == list(CACHE_FIELDS) and cache["ids"] == cache["keys"] == cache["values"] == []
    for identifier in (97, 98, 97):
        before = detached(cache)
        trace = _tiny.tiny_trace()
        saved = append_cached(parameters, cache["ids"], cache, identifier, trace)
        assert cache == before and saved["before"] == before
        assert saved["cache"]["keys"][:-2] == before["keys"]
        assert saved["cache"]["values"][:-2] == before["values"]
        assert len(trace.steps) == len(saved["cache"]["ids"]) + 3 * (3 + parameters["merges"]) + 45
        assert len(saved["tensors"]) == (63 if not before["ids"] else 67)
        assert all(step["id"].startswith("cache_") for step in trace.steps)
        assert saved["before"]["parameters"] is not saved["cache"]["parameters"]
        for record in saved["tensors"]:
            assert list(record) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
            assert len(record["shape"]) == len(record["axes"]) == len(set(record["axes"]))
            assert all(type(size) is int and 1 <= size <= 64 for size in record["shape"])
            assert math.prod(record["shape"]) == len(record["values"]) <= 4096
            assert record["precision"] == (0 if record["dtype"] == "int32" else 8)
            expected_type = {"float64": float, "int32": int, "bool": bool}[record["dtype"]]
            assert all(type(value) is expected_type for value in record["values"])
        assert all(list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"] for step in trace.steps)
        rows.append(saved)
        cache = saved["cache"]
    full = _tiny.forward_tiny(parameters, [97, 98, 97], _tiny.tiny_trace())
    assert cache["keys"] == _tensor_values(full, "RotatedKHeads")
    assert cache["values"] == _tensor_values(full, "ProjectionVHeads")
    for position, saved in enumerate(rows):
        assert saved["distribution"]["logits"] == full["rows"][position]["logits"]
        assert saved["distribution"]["probabilities"] == full["rows"][position]["probabilities"]
        assert saved["distribution"]["nextID"] == (97, 98, 97)[position]
    prefill = prefill_cache(parameters, [97, 98], _tiny.tiny_trace())
    trace = _tiny.tiny_trace()
    numeric_eos = append_cached(parameters, [97, 98], prefill["cache"], 512, trace)
    assert numeric_eos["cache"]["ids"] == [97, 98, 512]
    assert numeric_eos["cache"]["keys"][-2:] == [0, 0]
    assert numeric_eos["cache"]["values"][-2:] == [0, 0]

    def rejects(call, code, reason=""):
        try:
            call()
        except _DEPENDENCY_FAULTS as error:
            assert error.code == code and reason in str(error), (error.code, str(error))
        else:
            raise AssertionError("Invalid helper boundary accepted")

    def attempt(model=parameters, expected=None, supplied=None, identifier=97, prefix="cache"):
        saved_trace = _tiny.tiny_trace()
        try:
            return append_cached(model, [97, 98] if expected is None else expected,
                                 prefill["cache"] if supplied is None else supplied, identifier, saved_trace, prefix)
        except _DEPENDENCY_FAULTS:
            assert not saved_trace.steps
            raise

    class HostileList(list):
        def __getitem__(self, index):
            raise AssertionError("Custom list indexing must not run")

    class HostileDict(dict):
        def __getitem__(self, key):
            raise AssertionError("Custom dict indexing must not run")

    rejects(lambda: attempt(prefix=None, model={}), "INVALID_INPUT", "prefix")
    rejects(lambda: attempt(supplied=HostileDict(prefill["cache"])), "INVALID_INPUT")
    rejects(lambda: attempt(supplied={**prefill["cache"], "keys": HostileList()}), "INVALID_INPUT")
    rejects(lambda: attempt(supplied={**prefill["cache"], "ids": [float("nan"), 98], "values": []}), "SHAPE_MISMATCH")
    rejects(lambda: attempt(expected=HostileList([97, 98])), "INVALID_INPUT")
    rejects(lambda: attempt(supplied={**prefill["cache"], "keys": [0] * 7}), "UNSUPPORTED_SIZE")
    rejects(lambda: attempt(supplied={**prefill["cache"], "ids": [float("nan"), 98], "values": [0] * 7}), "UNSUPPORTED_SIZE")
    rejects(lambda: attempt(expected=[97] * 4), "UNSUPPORTED_SIZE")
    rejects(lambda: attempt(expected=[97] * 7), "UNSUPPORTED_SIZE")
    rejects(lambda: attempt(supplied={**prefill["cache"], "positions": [0, 0]}), "INVALID_INPUT", "CACHE_POSITION_MISMATCH")
    rejects(lambda: attempt(supplied={**prefill["cache"], "ids": [True, 98]}), "INVALID_INPUT")
    rejects(lambda: attempt(identifier=True), "NONFINITE")
    rejects(lambda: attempt(identifier=float("nan")), "NONFINITE")
    rejects(lambda: attempt(identifier=256), "INVALID_INPUT")
    rejects(lambda: attempt(model={**parameters, "u04": 1}), "UNAVAILABLE", "CACHE_MODEL_MISMATCH")
    rejects(lambda: attempt(model={**parameters, "e40": 0}), "UNAVAILABLE", "CACHE_MODEL_MISMATCH")
    rejects(lambda: attempt(expected=[98, 97]), "UNAVAILABLE", "CACHE_PREFIX_MISMATCH")
    rejects(lambda: attempt(supplied=cache, expected=[97, 98, 97]), "UNSUPPORTED_SIZE")
    rejects(lambda: attempt(supplied=cache, expected=[98, 97, 97]), "UNAVAILABLE", "CACHE_PREFIX_MISMATCH")
    rejects(lambda: prefill_cache(parameters, HostileList([97]), _tiny.tiny_trace()), "INVALID_INPUT")
    rejects(lambda: prefill_cache(parameters, [], _tiny.tiny_trace()), "UNAVAILABLE")
    # Simultaneous faults pin the signed structural -> entries -> request order.
    rejects(lambda: attempt(model={}, supplied=HostileDict()), "INVALID_INPUT", "every own field")
    rejects(lambda: attempt(supplied={**prefill["cache"], "revision": "other", "parameters": {}}), "INVALID_INPUT", "revision")
    rejects(lambda: attempt(supplied={**prefill["cache"], "parameters": {}, "keys": HostileList()}), "INVALID_INPUT", "every own field")
    rejects(lambda: attempt(supplied={**prefill["cache"], "ids": [97] * 4, "values": HostileList()}), "INVALID_INPUT", "ordinary Array prototype")
    rejects(lambda: attempt(supplied={**prefill["cache"], "ids": [97] * 4}), "UNSUPPORTED_SIZE")
    rejects(lambda: attempt(supplied={**prefill["cache"], "ids": [True, 98], "positions": [0, 0]}), "INVALID_INPUT", "cache.ids")
    rejects(lambda: attempt(supplied={**prefill["cache"], "positions": [0, 0], "keys": [float("nan")] * 4}), "INVALID_INPUT", "CACHE_POSITION_MISMATCH")
    rejects(lambda: attempt(supplied={**prefill["cache"], "keys": [float("nan")] * 4}, expected=HostileList()), "NONFINITE", "cache.keys")
    rejects(lambda: attempt(supplied={**prefill["cache"], "values": [True] * 4}, identifier=256), "NONFINITE", "cache.values")
    rejects(lambda: attempt(expected=[True], identifier=float("nan")), "INVALID_INPUT", "expectedPrefixIDs")
    rejects(lambda: attempt(model={**parameters, "u04": 1}, expected=[98, 97], identifier=True), "NONFINITE", "newID")
    rejects(lambda: attempt(model={**parameters, "u04": 1}, expected=[98, 97]), "UNAVAILABLE", "CACHE_MODEL_MISMATCH")
    rejects(lambda: attempt(supplied={**cache, "positions": [1, 2, 3]}, expected=[98, 97, 97]), "INVALID_INPUT", "CACHE_POSITION_MISMATCH")
    for invalid_ids, code in (((), "INVALID_INPUT"), ([97] * 4, "UNSUPPORTED_SIZE"), ([True], "INVALID_INPUT")):
        rejected_trace = _tiny.tiny_trace()
        rejects(lambda: prefill_cache(parameters, invalid_ids, rejected_trace), code)
        assert not rejected_trace.steps
    # Numeric equality deliberately equates signed zero and rounded-away edits.
    assert attempt(model={**parameters, "u04": -0.0})["cache"]["parameters"]["u04"] == 0
    assert attempt(model={**parameters, "e00": 1 + math.ulp(0.0)})["cache"]["parameters"]["e00"] == 1
    for model in ({**parameters, "merges": 2, "e00": -0.75, "e01": 1.25, "u00": -1.5, "b4": 0.5},
                  {**parameters, **{key: 0 for key in parameters if key != "merges"}}):
        coherent = prefill_cache(model, [97, 98], _tiny.tiny_trace())["cache"]
        appended = append_cached(model, [97, 98], coherent, 97, _tiny.tiny_trace())
        reference_full = _tiny.forward_tiny(model, [97, 98, 97], _tiny.tiny_trace())
        assert appended["cache"]["keys"] == _tensor_values(reference_full, "RotatedKHeads")
        assert appended["cache"]["values"] == _tensor_values(reference_full, "ProjectionVHeads")
        assert appended["distribution"]["logits"] == reference_full["rows"][-1]["logits"]
        assert appended["distribution"]["probabilities"] == reference_full["rows"][-1]["probabilities"]
        if not any(model[key] for key in model if key != "merges"):
            assert appended["distribution"]["nextRow"] == 0 and appended["distribution"]["nextID"] == 97
    try:
        json.loads('{"text":"a","text":"b"}', object_pairs_hook=_json_object)
    except ValueError as error:
        assert "Duplicate JSON key: text" in str(error)
    else:
        raise AssertionError("Duplicate CLI JSON keys were accepted")
    assert list(prefill) == ["cache", "forward", "tensors"]
    assert len(prefill["tensors"]) == 61
    assert list(saved) == ["before", "cache", "position", "newID", "distribution", "tensors"]
    assert list(saved["distribution"]) == ["classIDs", "logits", "max", "shifted", "terms", "denominator", "logS", "lse", "probabilities", "nextRow", "nextID", "nextProbability", "tensors"]
    assert len(saved["distribution"]["tensors"]) == 11
    for bad in (10 ** 1000, float("inf"), True, None):
        rejects(lambda: attempt(supplied={**prefill["cache"], "ids": [bad, 98]}), "INVALID_INPUT")
        rejects(lambda: attempt(supplied={**prefill["cache"], "positions": [bad, 1]}), "INVALID_INPUT", "CACHE_POSITION_MISMATCH")
    # Exercise CLI routing with local streams; no subprocess or dependency checks.
    class Stream:
        def __init__(self, value=""):
            self.value = value
        def read(self):
            return self.value
        def write(self, value):
            self.value += value
            return len(value)
        def flush(self):
            pass

    original = sys.argv, sys.stdin, sys.stdout
    calls = []

    def query(value):
        calls.append(value)
        return dict(status="defined", value=value)

    def forbidden_check():
        raise AssertionError("Ordinary CLI query invoked a self-check")

    try:
        raw = json.dumps(dict(DEFAULT_IV48), allow_nan=False)
        for argument in ([], [raw], ["-"]):
            sys.argv, sys.stdin, sys.stdout = ["iv48.py", *argument], Stream(raw), Stream()
            run(query, DEFAULT_IV48, forbidden_check)
            assert json.loads(sys.stdout.value)["value"] == dict(DEFAULT_IV48)
        assert len(calls) == 3
        for raw in ('{"text":"a","text":"b"}', '[]', '{"text":"a"}'):
            sys.argv, sys.stdin, sys.stdout = ["iv48.py", "-"], Stream(raw), Stream()
            run(guarded(cache_growth), DEFAULT_IV48, forbidden_check)
            fault = json.loads(sys.stdout.value)
            assert list(fault) == ["status", "code", "reason"] and fault["code"] == "INVALID_INPUT"
        for constant in ("NaN", "Infinity", "-Infinity"):
            sys.argv, sys.stdin, sys.stdout = ["iv48.py", "-"], Stream(constant), Stream()
            run(query, DEFAULT_IV48, forbidden_check)
            fault = json.loads(sys.stdout.value)
            assert fault == dict(status="unavailable", code="INVALID_INPUT", reason=f"Invalid JSON constant: {constant}")
        assert len(calls) == 3
        sys.argv, sys.stdout = ["iv48.py", "--self-check"], Stream()
        try:
            run(query, DEFAULT_IV48, forbidden_check)
        except AssertionError as error:
            assert "invoked a self-check" in str(error)
        else:
            raise AssertionError("--self-check assertion was swallowed")
        assert not sys.stdout.value
    finally:
        sys.argv, sys.stdin, sys.stdout = original
    # A finite forged cache is structurally accepted under the EXPLICIT precondition.
    forged = detached(prefill["cache"])
    forged["keys"][0] += 0.25
    accepted = attempt(supplied=forged)
    assert accepted["cache"]["keys"][0] == forged["keys"][0]
    assert forged["keys"][0] != prefill["cache"]["keys"][0]
    saved = attempt()
    saved["cache"]["keys"].clear()
    saved["tensors"][0]["values"].clear()
    assert attempt()["cache"]["keys"] and attempt()["tensors"][0]["values"]
    assert parameters == dict(NUMERIC_DEFAULTS)


if __name__ == "__main__":
    run(guarded(cache_growth), DEFAULT_IV48, source_self_check)
