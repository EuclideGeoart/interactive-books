"""IV63 independent scalar FIRST with owner-adopted saved-only public binding.

Source only; every check is UNRUN. No producer/oracle source supplied this graph.
NumPy stores the actual reconstructed output, consumed before saved projection.
"""
import importlib.util
import math
from pathlib import Path
import sys
from types import FunctionType, ModuleType


# Cache certificates retain actual objects and code, never just a completion flag.
def _module_identity(module, path):
    if type(module) is not ModuleType:
        raise ImportError("Unknown IV63 owned module identity.")
    namespace = module.__dict__
    certificate = namespace.get("_IV63_CERTIFICATE")
    if (type(certificate) is not tuple or len(certificate) != 6
            or certificate[0] is not module or certificate[1] != path
            or type(namespace.get("__file__")) is not str
            or str(Path(namespace["__file__"]).resolve()) != path
            or namespace.get("__spec__") is not certificate[5]
            or str(Path(certificate[5].origin).resolve()) != path):
        raise ImportError("Unknown or incomplete IV63 owned source identity.")
    for name, function, code in certificate[2]:
        owner, dot, member = name.partition(".")
        actual = namespace.get(owner)
        if dot:
            actual = actual.__dict__.get(member) if isinstance(actual, type) else None
        if (actual is not function or type(function) is not FunctionType or function.__code__ is not code
                or str(Path(code.co_filename).resolve()) != path):
            raise ImportError("IV63 owned function identity changed.")
    for name, dependency in certificate[3]:
        if name not in sys.modules or sys.modules[name] is not dependency:
            raise ImportError("IV63 dependency cache identity changed.")
    for name, owned_object in certificate[4]:
        if namespace.get(name) is not owned_object:
            raise ImportError("IV63 owned dependency alias changed.")
    return module


def _load_support():
    name = "_book_iv63_generic59"
    path = str(Path(__file__).resolve().with_name("decoder_reference.py"))
    if name in sys.modules:
        return _module_identity(sys.modules[name], path)
    spec = importlib.util.spec_from_file_location(name, path)
    if name in sys.modules:
        raise ImportError("IV63 support identity appeared during specification creation.")
    if spec is None or spec.loader is None:
        raise ImportError("Cannot load adjacent generic59 source.")
    # Creation itself can install an incumbent: inspect again BEFORE staging.
    staged = importlib.util.module_from_spec(spec)
    if name in sys.modules:
        raise ImportError("IV63 support identity appeared during creation.")
    transaction = globals().get("_IV63_TRANSACTION")
    if transaction is not None:
        transaction.append((name, staged))
    sys.modules[name] = staged
    try:
        spec.loader.exec_module(staged)
        if name not in sys.modules or sys.modules[name] is not staged:
            raise ImportError("IV63 support identity changed during loading.")
        functions = tuple((key, staged.__dict__[key], staged.__dict__[key].__code__)
                          for key in ("_freeze", "_prefix", "_storage", "decoder_trace", "_numeric", "_trace_entries"))
        functions += tuple((owner + "." + key, staged.__dict__[owner].__dict__[key], staged.__dict__[owner].__dict__[key].__code__)
                           for owner, keys in (("NumericalFault", ("__init__",)),
                                               ("_FrozenDict", ("_readonly", "__setitem__", "__delitem__", "clear", "pop", "popitem", "setdefault", "update", "__ior__")),
                                               ("_FrozenList", ("_readonly", "__setitem__", "__delitem__", "append", "clear", "extend", "insert", "pop", "remove", "reverse", "sort", "__iadd__", "__imul__")),
                                               ("_PublicTrace", ("__init__", "__setattr__", "__delattr__", "add")))
                           for key in keys)
        aliases = tuple((key, staged.__dict__[key]) for key in
                        ("np", "NumericalFault", "_FrozenDict", "_FrozenList", "_PublicTrace"))
        staged._IV63_CERTIFICATE = (staged, path, functions, (("numpy", staged.np),), aliases, spec)
        return _module_identity(staged, path)
    except BaseException:
        if name in sys.modules and sys.modules[name] is staged:
            del sys.modules[name]
        raise


_support = _load_support()
NumericalFault = _support.NumericalFault
_freeze = _support._freeze
quantization_trace = _support.decoder_trace
DEFAULT_IV63 = _freeze(dict(bits=2, mode=0, clip=2.0, w00=-1.0, w01=0.25,
                           w10=0.0, w11=0.5, w20=2.0, w21=0.75,
                           x0=1.0, x1=2.0, x2=-1.0))
_FIELDS = tuple(DEFAULT_IV63)
_COUNT_FIELDS = ("clipped", "saturated", "lowEndpoint", "highEndpoint", "zeroPointCode")
_SCALE_UNDERFLOW = "A nonzero calibration span produced a zero scale; choose a larger span or fewer bits."


def _finite(value, label):
    if not math.isfinite(value):
        raise NumericalFault("NONFINITE", label + " must be finite.")
    return value


def quantization_state(value):
    """Capture all own built-in data before finite checks, then domains."""
    if type(value) not in (dict, _support._FrozenDict):
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    keys = tuple(value)
    if (len(keys) != len(_FIELDS) or any(type(key) is not str for key in keys)
            or set(keys) != set(_FIELDS)):
        raise NumericalFault("INVALID_INPUT", "state must have exactly " + ", ".join(_FIELDS) + " as own fields.")
    captured = {key: value[key] for key in _FIELDS}
    for key, item in captured.items():
        if (type(item) not in (int, float)
                or not -1.7976931348623157e308 <= item <= 1.7976931348623157e308):
            raise NumericalFault("NONFINITE", "state." + key + " must be finite.")
    for key, item in captured.items():
        if key == "bits":
            if item not in (2, 3, 4, 8):
                raise NumericalFault("INVALID_INPUT", "bits must be an integer in {2,3,4,8}.")
        elif key == "mode":
            if item not in (0, 1):
                raise NumericalFault("INVALID_INPUT", "mode must be an integer in {0,1}.")
        else:
            lower, upper = (0.25, 4) if key == "clip" else (-4, 4)
            if not lower <= item <= upper:
                raise NumericalFault("INVALID_INPUT", f"{key} must be between {lower} and {upper}.")
    return _freeze({key: int(captured[key]) if key in ("bits", "mode") else float(captured[key])
                    for key in _FIELDS})


def _round_details(value):
    if (type(value) not in (int, float)
            or not -1.7976931348623157e308 <= value <= 1.7976931348623157e308):
        raise NumericalFault("NONFINITE", "roundTiesToEven input must be finite.")
    if not -512 <= value <= 512:
        raise NumericalFault("INVALID_INPUT", "roundTiesToEven input must be between -512 and 512.")
    lower = math.floor(value)
    fraction = value - lower
    if fraction < 0.5:
        rounded = lower
    elif fraction > 0.5:
        rounded = lower + 1
    else:
        rounded = lower if lower % 2 == 0 else lower + 1
    return dict(lower=lower, fraction=fraction, halfway=int(fraction == 0.5), rounded=rounded)


def round_ties_to_even(value):
    return _round_details(value)["rounded"]


def _minimum(left, right):
    if left == 0.0 and right == 0.0:
        return -0.0 if math.copysign(1.0, left) < 0 or math.copysign(1.0, right) < 0 else 0.0
    return left if left < right else right


def _maximum(left, right):
    if left == 0.0 and right == 0.0:
        return 0.0 if math.copysign(1.0, left) > 0 or math.copysign(1.0, right) > 0 else -0.0
    return left if left > right else right


class _Capture:
    """Private scalar tuples, deliberately without public IDs or metadata."""
    def __init__(self):
        self.operations = []
        self.fault = None

    def add(self, stage, inputs, outputs):
        before, after = dict(inputs), dict(outputs)
        for record in (before, after):
            for key, item in record.items():
                if type(key) is not str or type(item) not in (int, float):
                    raise TypeError("Private IV63 captures require numeric scalar data.")
                _finite(item, stage + "/" + key)
        self.operations.append((stage, _freeze(before), _freeze(after)))


def _affine(weights, x, capture, stage):
    products, partials, output = [None] * 6, [None] * 6, []
    for column in range(2):
        running = 0.0
        for row in range(3):
            previous = running
            weight = weights[2 * row + column]
            product = _finite(x[row] * weight, "affine product")
            running = _finite(previous + product, "affine partial")
            products[2 * row + column] = product
            partials[2 * row + column] = running
            capture.add(stage, dict(row=row, column=column, x=x[row], weight=weight, previous=previous),
                        dict(product=product, running=running))
        output.append(running)
    return dict(products=products, partials=partials, output=output)


def _error_family(reference, measured, capture, stage):
    differences, squares, absolutes, partials, maxima, underflows = [], [], [], [], [], []
    sse, max_abs = 0.0, 0.0
    for index in range(len(reference)):
        difference = _finite(measured[index] - reference[index], "error difference")
        square = _finite(difference * difference, "error square")
        absolute = abs(difference)
        previous, previous_max = sse, max_abs
        sse = _finite(previous + square, "error SSE")
        max_abs = _maximum(previous_max, absolute)
        underflow = int(difference != 0.0 and square == 0.0)
        differences.append(difference)
        squares.append(square)
        absolutes.append(absolute)
        partials.append(sse)
        maxima.append(max_abs)
        underflows.append(underflow)
        capture.add(stage, dict(index=index, reference=reference[index], measured=measured[index],
                                previous=previous, previousMax=previous_max),
                    dict(difference=difference, square=square, absolute=absolute, sse=sse,
                         maxAbs=max_abs, squareUnderflow=underflow))
    return dict(differences=differences, squares=squares, absolutes=absolutes,
                partials=partials, maxima=maxima, squareUnderflows=underflows, sse=sse, maxAbs=max_abs)


def _capture_quantization(value, prefix, capture=None):
    """All private arithmetic, storage and saved copies precede any observer."""
    state = quantization_state(value)
    _support._prefix(prefix)
    if capture is None:
        capture = _Capture()
    weights = [state[key] for key in _FIELDS[3:9]]
    x = [state[key] for key in _FIELDS[9:]]
    qmax = 2 ** state["bits"] - 1
    groups = (tuple(range(6)),) if state["mode"] == 0 else ((0, 2, 4), (1, 3, 5))
    counts = [0, 0, 0, 0, 0]
    capture.add("inputs", state, dict(Q=qmax, groups=len(groups)))
    clipped, clipping = [], []
    for index, weight in enumerate(weights):
        inner = _minimum(state["clip"], weight)
        result = _maximum(-state["clip"], inner)
        changed = int(weight < -state["clip"] or weight > state["clip"])
        clipped.append(result)
        clipping.append(changed)
        capture.add("clip", dict(index=index, weight=weight, clip=state["clip"], inner=inner),
                    dict(clipped=result, clipping=changed))
    fits, cells = [], [None] * 6
    codes, reconstructed = [None] * 6, [None] * 6
    for group, indices in enumerate(groups):
        group_counts = [0, 0, 0, 0, 0]
        lower, upper = 0.0, 0.0
        for index in indices:
            previous_lower, previous_upper = lower, upper
            lower = _minimum(lower, clipped[index])
            upper = _maximum(upper, clipped[index])
            capture.add("fit", dict(group=group, index=index, clipped=clipped[index],
                                    previousLower=previous_lower, previousUpper=previous_upper),
                        dict(lower=lower, upper=upper))
        span = _finite(upper - lower, "calibration span")
        capture.add("span", dict(group=group, lower=lower, upper=upper), dict(span=span, zeroGroup=int(span == 0.0)))
        if span == 0.0:
            fits.append(dict(group=group, indices=indices, lower=lower, upper=upper, span=span,
                             zeroGroup=1, scale=1.0, zeroPoint=0, counts=group_counts,
                             omitted="No scale division, zero-ratio rounding, cell division or arithmetic dequantization in the all-zero policy branch."))
            capture.add("zero_policy", dict(group=group, lower=lower, upper=upper, span=span), dict(scale=1.0, zeroPoint=0))
            for index in indices:
                codes[index], reconstructed[index] = 0, 0.0
                cells[index] = dict(group=group, index=index, clipped=clipped[index],
                                    zeroGroup=1, code=0, reconstructed=0.0, saturation=0,
                                    lowEndpoint=1, highEndpoint=0, zeroPointCode=1)
                capture.add("zero_cell_policy", dict(group=group, index=index, clipped=clipped[index]),
                            dict(code=0, reconstructed=0.0, saturation=0,
                                 lowEndpoint=1, highEndpoint=0, zeroPointCode=1))
                for k, decision in enumerate((clipping[index], 0, 1, 0, 1)):
                    group_counts[k] += decision
                    counts[k] += decision
            capture.add("group_counts", dict(group=group, cells=len(indices)), dict(zip(_COUNT_FIELDS, group_counts)))
            continue
        scale = _finite(span / qmax, "calibration scale")
        capture.add("scale", dict(group=group, span=span, qmax=qmax), dict(scale=scale))
        if scale == 0.0:
            capture.fault = NumericalFault("UNAVAILABLE", _SCALE_UNDERFLOW)
            raise capture.fault
        negative_lower = -lower
        ratio = _finite(negative_lower / scale, "zero-point quotient")
        zero_round = _round_details(ratio)
        rounded_zero = zero_round["rounded"]
        zero_point = max(0, min(qmax, rounded_zero))
        fits.append(dict(group=group, indices=indices, lower=lower, upper=upper, span=span,
                         zeroGroup=0, scale=scale, negativeLower=negative_lower, zeroRatio=ratio,
                         zeroFloor=zero_round["lower"], zeroFraction=zero_round["fraction"],
                         zeroHalfway=zero_round["halfway"], roundedZero=rounded_zero, zeroPoint=zero_point,
                         counts=group_counts))
        capture.add("zero_point", dict(group=group, lower=lower, negativeLower=negative_lower,
                                       scale=scale, qmax=qmax),
                    dict(ratio=ratio, floor=zero_round["lower"], fraction=zero_round["fraction"],
                         halfway=zero_round["halfway"], rounded=rounded_zero, zeroPoint=zero_point))
        for index in indices:
            scaled = _finite(clipped[index] / scale, "weight quotient")
            cell_round = _round_details(scaled)
            rounded = cell_round["rounded"]
            candidate = rounded + zero_point
            code = max(0, min(qmax, candidate))
            centered = code - zero_point
            result = _finite(centered * scale, "reconstructed weight")
            saturation = int(candidate < 0 or candidate > qmax)
            low_endpoint, high_endpoint, zero_code = int(code == 0), int(code == qmax), int(code == zero_point)
            codes[index], reconstructed[index] = code, result
            cells[index] = dict(group=group, index=index, clipped=clipped[index], zeroGroup=0,
                                scaled=scaled, floor=cell_round["lower"], fraction=cell_round["fraction"],
                                halfway=cell_round["halfway"], rounded=rounded, candidate=candidate, code=code,
                                centered=centered, reconstructed=result, saturation=saturation,
                                lowEndpoint=low_endpoint, highEndpoint=high_endpoint, zeroPointCode=zero_code)
            capture.add("cell", dict(group=group, index=index, clipped=clipped[index], scale=scale,
                                     zeroPoint=zero_point, qmax=qmax),
                        dict(scaled=scaled, floor=cell_round["lower"], fraction=cell_round["fraction"],
                             halfway=cell_round["halfway"], rounded=rounded, candidate=candidate, code=code,
                             centered=centered, reconstructed=result, saturation=saturation,
                             lowEndpoint=low_endpoint, highEndpoint=high_endpoint, zeroPointCode=zero_code))
            for k, decision in enumerate((clipping[index], saturation, low_endpoint, high_endpoint, zero_code)):
                group_counts[k] += decision
                counts[k] += decision
        capture.add("group_counts", dict(group=group, cells=len(indices)), dict(zip(_COUNT_FIELDS, group_counts)))
    capture.add("counts", dict(cells=6, groups=len(groups)), dict(zip(_COUNT_FIELDS, counts)))
    original = _affine(weights, x, capture, "original_affine")
    clipped_path = _affine(clipped, x, capture, "clipped_affine")
    rebuilt = _affine(reconstructed, x, capture, "reconstructed_affine")
    # Ordinary Y is read from actual indexed binary64 storage, not a decorative copy.
    stored = _support._storage(rebuilt["output"], 1, 2)
    rebuilt["output"] = [float(stored[0, 0, column]) for column in range(2)]
    weight_errors, output_errors = {}, {}
    for name, before, after in (("clipping", weights, clipped),
                                ("quantization", clipped, reconstructed),
                                ("total", weights, reconstructed)):
        weight_errors[name] = _error_family(before, after, capture, "weight_" + name)
    for name, before, after in (("clipping", original["output"], clipped_path["output"]),
                                ("quantization", clipped_path["output"], rebuilt["output"]),
                                ("total", original["output"], rebuilt["output"])):
        output_errors[name] = _error_family(before, after, capture, "output_" + name)
    return _freeze(dict(state=state, weights=weights, x=x, qmax=qmax, clipped=clipped,
                        clipping=clipping, fits=fits, cells=cells, codes=codes,
                        reconstructed=reconstructed, counts=counts, original=original, clippedPath=clipped_path,
                        rebuilt=rebuilt, weightErrors=weight_errors, outputErrors=output_errors,
                        operations=capture.operations))


def evaluate_quantization(value, trace, prefix):
    """Capture/storage, then complete saved projection, then public callbacks."""
    capture = _Capture()
    try:
        mechanism = _capture_quantization(value, prefix, capture)
    except NumericalFault as error:
        if type(error) is not NumericalFault or capture.fault is not error:
            raise
        frames = _project_frames(capture.operations, prefix)
        _flush(trace, frames)
        raise
    frames = _project_frames(mechanism["operations"], prefix)
    result = _project_success(mechanism, prefix)
    _flush(trace, frames)
    return result


def _project_frames(operations, prefix):
    """Only names, literal metadata and saved scalar copies; no float replay."""
    frames = []
    for stage, before, after in operations:
        if stage == "inputs":
            identifier = prefix + "_inputs"
            label = "Capture all twelve validated raw controls"
            equation = "Q=2**bits-1; groups=(mode==0?1:2)"
            explanation = "All own data descriptors, then all finite operands, then all domains and finally the ASCII prefix were checked before this first frame. Weights use InputFeature,OutputFeature row storage."
            inputs, outputs = dict(before), dict(after)
        elif stage == "clip":
            cell = before["index"]
            identifier, label = f"{prefix}_clip_{cell}", f"Clip weight cell {cell}"
            equation = "clipped=max(-clip,min(clip,original)); clippedFlag=(original<-clip||original>clip)"
            explanation = "Compare the original operand with the strict symmetric bounds. Equality is not clipping; preserve the original and selected clipped WORD including -0."
            inputs = dict(cell=cell, original=before["weight"], clip=before["clip"])
            outputs = dict(clipped=after["clipped"], clippedFlag=after["clipping"])
        elif stage in ("fit", "span", "scale", "zero_policy", "zero_point", "zero_cell_policy", "cell", "group_counts"):
            group = before["group"]
            gp = f"{prefix}_g{group}"
            if stage == "fit":
                cell = before["index"]
                identifier, label = f"{gp}_fit_{cell}", f"Group {group}: include cell {cell} in calibration"
                equation = "lower=min(previousLower,clipped); upper=max(previousUpper,clipped)"
                explanation = "Both fit bounds start at literal +0 and visit group cells in input/row-major order. The lower bound can retain -0 while the upper is +0."
                inputs = dict(group=group, cell=cell, previousLower=before["previousLower"], previousUpper=before["previousUpper"], clipped=before["clipped"])
                outputs = dict(after)
            elif stage == "span":
                identifier, label = gp + "_span", f"Group {group}: classify the actual span"
                equation = "span=upper-lower; zeroGroup=(span==0)"
                explanation = "Including zero makes span zero exactly for a clipped all-zero group. A positive span whose scale underflows is a different branch."
                inputs, outputs = dict(before), dict(after)
            elif stage == "scale":
                identifier, label = gp + "_scale", f"Group {group}: divide the nonzero span by Q"
                equation = "scale=span/Q"
                explanation = "This is the actual stored binary64 quotient. If it is zero the computation becomes unavailable before any division by this scale; no epsilon or minimum-scale repair is allowed."
                inputs = dict(group=group, span=before["span"], Q=before["qmax"])
                outputs = dict(after)
            elif stage == "zero_policy":
                identifier, label = gp + "_zero_policy", f"Group {group}: assign the explicit all-zero convention"
                equation = "policy: scale=1; zeroPoint=0"
                explanation = "These are assigned policy values, not a division or integer-rounding result. Uncomputed arithmetic tensors are omitted with saved reasons."
                inputs, outputs = dict(before), dict(after)
            elif stage == "zero_point":
                identifier, label = gp + "_zero_point", f"Group {group}: round the stored zero-point quotient"
                equation = "negativeLower=-lower; zeroRatio=negativeLower/scale; roundedZero=RNE(zeroRatio); zeroPoint=max(0,min(Q,roundedZero))"
                explanation = "Integer nearest-even acts on the stored binary64 division result. Zero point and rounding decisions are small exact integers; the operand WORD signs are retained."
                inputs = dict(group=group, lower=before["lower"], scale=before["scale"], Q=before["qmax"])
                outputs = dict(negativeLower=before["negativeLower"], zeroRatio=after["ratio"], roundedZero=after["rounded"], zeroPoint=after["zeroPoint"])
            elif stage == "zero_cell_policy":
                cell = before["index"]
                identifier, label = f"{gp}_policy_{cell}", f"Group {group}: assign zero policy at cell {cell}"
                equation = "policy: code=0; reconstructed=+0; saturated=0; lowEndpoint=1; highEndpoint=0; zeroPointCode=1"
                explanation = "The clipped cell is numerically zero. Code, reconstruction and decisions are assigned by the explicit policy; no scaled quotient, rounded integer, centered subtraction or dequantization product is claimed."
                inputs = dict(group=group, cell=cell, clipped=before["clipped"])
                outputs = dict(code=after["code"], reconstructed=after["reconstructed"], saturated=after["saturation"], lowEndpoint=after["lowEndpoint"], highEndpoint=after["highEndpoint"], zeroPointCode=after["zeroPointCode"])
            elif stage == "cell":
                cell = before["index"]
                identifier, label = f"{gp}_quantize_{cell}", f"Group {group}: quantize cell {cell} using its stored quotient"
                equation = "scaled=clipped/scale; rounded=RNE(scaled); candidate=rounded+zeroPoint; code=max(0,min(Q,candidate)); centered=code-zeroPoint; reconstructed=centered*scale"
                explanation = "Round before adding the zero point, including negative halfway values. Strict candidate saturation differs from code endpoint occupancy. Reconstruction is this actual binary64 product."
                inputs = dict(group=group, cell=cell, clipped=before["clipped"], scale=before["scale"], zeroPoint=before["zeroPoint"], Q=before["qmax"])
                outputs = {key: after[key] for key in ("scaled", "rounded", "candidate", "code", "centered", "reconstructed")}
                outputs.update(saturated=after["saturation"], lowEndpoint=after["lowEndpoint"], highEndpoint=after["highEndpoint"], zeroPointCode=after["zeroPointCode"])
            else:
                identifier, label = gp + "_counts", f"Group {group}: save the five decision counts"
                equation = "counts=sum(each actual cell decision in this group)"
                explanation = "Each decision is counted from its actual current cell; clipping, strict saturation and endpoint/zero-point occupancy remain distinct."
                inputs, outputs = dict(before), dict(after)
        elif stage == "counts":
            identifier, label = prefix + "_counts", "Save whole-tensor decision counts"
            equation = "counts=sum(each actual cell decision across groups)"
            explanation = "These exact source decisions describe this quantizer, not measured hardware or model quality."
            inputs, outputs = dict(before), dict(after)
        elif stage in ("original_affine", "clipped_affine", "reconstructed_affine"):
            path, row, column = stage.removesuffix("_affine"), before["row"], before["column"]
            identifier, label = f"{prefix}_{path}_{row}_{column}", f"{path}: input {row} contributes to output {column}"
            equation = "product=x*weight; partial=previous+product"
            explanation = "Compute this binary64 product, then add to the saved running sum. Visit output features 0,1 and input features 0,1,2; include every zero product."
            inputs = dict(inputFeature=row, outputFeature=column, x=before["x"], weight=before["weight"], previous=before["previous"])
            outputs = dict(product=after["product"], partial=after["running"])
        elif stage in ("weight_clipping", "weight_quantization", "weight_total", "output_clipping", "output_quantization", "output_total"):
            cell = before["index"]
            identifier, label = f"{prefix}_{stage}_{cell}", f"Error cell {cell}: direct difference and independent reductions"
            equation = "difference=actual-reference; square=difference*difference; SSE=previousSSE+square; maxAbs=max(previousMaxAbs,abs(difference))"
            explanation = "Retain the original signed residual even if its square underflows. Every error family has its own subtraction, square, ordered +0 SSE fold and +0 maximum fold; no component sums manufacture total error."
            inputs = dict(cell=cell, reference=before["reference"], actual=before["measured"], previousSSE=before["previous"], previousMaxAbs=before["previousMax"])
            outputs = dict(difference=after["difference"], square=after["square"], absolute=after["absolute"], squaredUnderflow=after["squareUnderflow"], sse=after["sse"], maxAbs=after["maxAbs"])
        else:
            raise RuntimeError("Unknown private IV63 capture stage.")
        frames.append(dict(id=identifier, label=label, equation=equation, explanation=explanation, inputs=inputs, outputs=outputs))
    return _freeze(frames)


def _flush(trace, frames):
    for frame in frames:
        trace.add(frame["id"], frame["label"], frame["equation"], frame["explanation"], frame["inputs"], frame["outputs"])


def _tensor(identifier, shape, axes, values, provenance, dtype="float64"):
    # Only fixed internal shapes and already guarded captures reach this copier.
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype, values=list(values), provenance=provenance, precision=0 if dtype == "int32" else 8)


def _project_success(mechanism, prefix):
    """Complete tensor/text projection uses saved operands, never arithmetic."""
    state, x = mechanism["state"], mechanism["x"]
    axes = ["InputFeature", "OutputFeature"]
    tensors = [
        _tensor(prefix + "_Raw", [12], ["RawField"], [state[key] for key in _FIELDS], "Captured raw12 in declared order: bits,mode VALUE; clip,all six weights,all three inputs WORD including -0."),
        _tensor(prefix + "_X", [3], ["InputFeature"], x, "Actual captured x0,x1,x2 words; one row-feature input, no bias."),
        _tensor(prefix + "_WOriginal", [3, 2], axes, mechanism["weights"], "All six captured original weight words in w00,w01,w10,w11,w20,w21 row-major order; explicit transpose of column-weight notation."),
        _tensor(prefix + "_WClipped", [3, 2], axes, mechanism["clipped"], "Actual max(-clip,min(clip,w)) selections before calibration; original W remains unchanged."),
        _tensor(prefix + "_ClipFlags", [3, 2], axes, mechanism["clipping"], "Strict original<-clip or original>clip decisions; endpoints equal to clip are not clipped.", "int32"),
        _tensor(prefix + "_CellGroups", [3, 2], axes, [cell["group"] for cell in mechanism["cells"]], "Global mode maps all cells to group0; per-output mode maps output feature j to group j.", "int32"),
    ]
    policies, uncomputed = [], []
    for fit in mechanism["fits"]:
        group, members = fit["group"], fit["indices"]
        gp, count = f"{prefix}_g{group}", len(members)
        fit_steps = [(before, after) for stage, before, after in mechanism["operations"] if stage == "fit" and before["group"] == group]
        tensors.extend([
            _tensor(gp + "_Members", [count], ["GroupCell"], members, "Actual row-major weight-cell indices in this calibration group, in fit and quantization visit order.", "int32"),
            _tensor(gp + "_FitOperands", [count + 1], ["FitOperand"], [fit_steps[0][0]["previousLower"]] + [mechanism["clipped"][cell] for cell in members], "Literal +0 followed by the actual clipped group words used by both ordered fit folds."),
            _tensor(gp + "_FitPartials", [count, 2], ["GroupCell", "FitBound"], [after[key] for before, after in fit_steps for key in ("lower", "upper")], "Actual lower,upper after each group member; retain lower -0 and upper +0 as produced."),
            _tensor(gp + "_Calibration", [4], ["CalibrationField"], [fit[key] for key in ("lower", "upper", "span", "scale")], "Saved lower,upper,span,scale WORDs. For a zero group scale=1 is an explicit assigned policy, not a division result."),
            _tensor(gp + "_ZeroGroup", [1], ["Scalar"], [fit["zeroGroup"]], "Decision 1 for span==0, otherwise 0; this does not classify a positive-span zero-scale fault as a zero group.", "int32"),
            _tensor(gp + "_ZeroPoint", [1], ["Scalar"], [fit["zeroPoint"]], "Saved integer zero point; assigned 0 for a zero group, otherwise clamped actual RNE((-lower)/scale).", "int32"),
        ])
        if fit["zeroGroup"] == 1:
            policies.append(gp + ": all-zero policy; scale=1, zeroPoint=0, codes=0, reconstructed=+0 assigned; no scale division, zero-point division/RNE, cell division/RNE or arithmetic dequantization executed.")
            for suffix in ("ZeroPointOperands", "RoundedZero", "Scaled", "IntegerStages"):
                uncomputed.append(f"{gp}_{suffix}: omitted because this all-zero group assigns policy values without the corresponding arithmetic.")
        else:
            policies.append(gp + ": nonzero calibration; actual span/Q, (-lower)/scale, integer nearest-even then zero-point clamp; every cell divides by the stored scale, rounds before adding zeroPoint, clamps, centers and multiplies.")
            tensors.extend([
                _tensor(gp + "_ZeroPointOperands", [2], ["ZeroPointOperand"], [fit["negativeLower"], fit["zeroRatio"]], "Actual unary -lower and stored (-lower)/scale operands; no ideal rational quotient substitution."),
                _tensor(gp + "_RoundedZero", [1], ["Scalar"], [fit["roundedZero"]], "Actual nearest-even integer decision on the stored zero-point quotient, before clamping.", "int32"),
                _tensor(gp + "_Scaled", [count], ["GroupCell"], [mechanism["cells"][cell]["scaled"] for cell in members], "Actual clipped/scale binary64 quotient for each listed group member, before integer RNE."),
                _tensor(gp + "_IntegerStages", [count, 4], ["GroupCell", "IntegerStage"], [mechanism["cells"][cell][key] for cell in members for key in ("rounded", "candidate", "code", "centered")], "Actual rounded,candidate,code,centered integer decisions for each listed group member; RNE precedes zero-point addition.", "int32"),
            ])
        tensors.append(_tensor(gp + "_Counts", [5], ["CountField"], fit["counts"], "Independently accumulated group counts: clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode; occupancy does not imply saturation.", "int32"))
    tensors.extend([
        _tensor(prefix + "_Codes", [3, 2], axes, mechanism["codes"], "Actual code integers restored to original row-major weight order; ordinary int32 records, not packed b-bit allocations.", "int32"),
        _tensor(prefix + "_WReconstructed", [3, 2], axes, mechanism["reconstructed"], "Actual centered*scale words for nonzero groups; explicit policy +0 for zero groups, restored to original weight order."),
        _tensor(prefix + "_CodeFlags", [3, 2, 4], axes + ["CodeDecision"], [cell[key] for cell in mechanism["cells"] for key in ("saturation", "lowEndpoint", "highEndpoint", "zeroPointCode")], "Per-cell saturated,lowEndpoint,highEndpoint,zeroPointCode flags; zero policy assigns 0,1,0,1.", "int32"),
        _tensor(prefix + "_Counts", [5], ["CountField"], mechanism["counts"], "Actual whole-tensor counts independently accumulated from cell decisions: clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode.", "int32"),
    ])
    for path, key in (("original", "original"), ("clipped", "clippedPath"), ("reconstructed", "rebuilt")):
        saved = mechanism[key]
        pp = f"{prefix}_{path}"
        tensors.extend([
            _tensor(pp + "_Products", [3, 2], axes, saved["products"], "Actual x_i*weight_ij products, stored row-major; computation visits output feature then input feature."),
            _tensor(pp + "_Partials", [3, 2], axes, saved["partials"], "Actual running binary64 sums after each product; each output starts from literal +0."),
            _tensor(pp + "_Y", [2], ["OutputFeature"], saved["output"], "Actual independently accumulated xW output for this path; no bias, FMA, reassociation or error-based reconstruction."),
        ])
    output_index = len(tensors) - 1
    for kind, families, shape, names in (("weight", mechanism["weightErrors"], [3, 2], axes), ("output", mechanism["outputErrors"], [2], ["OutputFeature"])):
        for family in ("clipping", "quantization", "total"):
            saved, ep = families[family], f"{prefix}_{kind}_{family}"
            partials = [entry for pair in zip(saved["partials"], saved["maxima"]) for entry in pair]
            tensors.extend([
                _tensor(ep + "_Difference", shape, names, saved["differences"], "Actual direct actual-reference binary64 differences, preserving signed zero; not a sum of rounded component differences."),
                _tensor(ep + "_Squares", shape, names, saved["squares"], "Actual difference*difference binary64 products; zero squares can conceal nonzero residuals."),
                _tensor(ep + "_Absolute", shape, names, saved["absolutes"], "Actual Math.abs of each saved difference, in the original weight or output units."),
                _tensor(ep + "_SquaredUnderflow", shape, names, saved["squareUnderflows"], "Flag 1 exactly when difference!=0 and its actual rounded square==0; otherwise 0.", "int32"),
                _tensor(ep + "_ReductionPartials", [len(saved["differences"]), 2], ["ErrorCell", "ReductionField"], partials, "Actual running SSE,maxAbs after each cell in row-major weight or increasing output-feature order, from literal +0,+0."),
                _tensor(ep + "_Summary", [2], ["ReductionField"], [saved["sse"], saved["maxAbs"]], "Saved SSE,maxAbs; SSE has squared weight/output units and maxAbs has the original corresponding units. No square root or relative-error denominator."),
            ])
    texts = dict(
        rawFields=list(_FIELDS), weightFields=list(_FIELDS[3:9]), modeNames=["perTensor", "perOutputChannel"],
        fitBoundFields=["lower", "upper"], calibrationFields=["lower", "upper", "span", "scale"], zeroPointOperandFields=["negativeLower", "zeroRatio"],
        integerStageFields=["rounded", "candidate", "code", "centered"], codeDecisionFields=["saturated", "lowEndpoint", "highEndpoint", "zeroPointCode"], countFields=list(_COUNT_FIELDS),
        affinePaths=["original", "clipped", "reconstructed"], errorFamilies=["clipping", "quantization", "total"], reductionFields=["sse", "maxAbs"], groupPolicies=policies, uncomputed=uncomputed,
        rawPolicy="Exactly twelve own data descriptors are captured before all finite guards, all finite guards before any domains, then prefix last; no coercion, getters, merge or reread. bits/mode are VALUE; all ten remaining raw floats and their copies are WORD including -0.",
        roundingPolicy="Actual stored binary64 quotient first; nearest represented integer with exact ties to even, including negative halves; integer zero canonical +0. Never Math.round, epsilon, decimal preprocessing or RNE(scaled+zeroPoint). Public RNE input bound [-512,512].",
        zeroPolicy="Zero span assigns scale1,zeroPoint0,codes0,reconstructed+0 without fictitious division/RNE/dequantization arithmetic. Per-group absent tensors and reasons are saved in uncomputed. A nonzero span producing scale0 throws UNAVAILABLE before division by that scale.",
        arithmeticPolicy="All floating arithmetic is separately binary64 RN-even with gradual underflow. Three complete affine paths independently compute every product then ordered +0 accumulation; all cell/feature orders and WORD signs are retained. No native elementary calls.",
        errorPolicy="Three direct weight differences and three direct output differences each own their squares, absolutes, underflow flags and ordered SSE/maxAbs reductions. SSE uses squared units, maxAbs original units. No sqrt, relative norm, tolerance or inferred total from components; SSE0 is numeric zero, not WORD identity.",
        limitsPolicy="Isolated authored weight-only affine xW toy, not a quantized transformer, training run, integer hardware kernel or packed allocation. No speed, RAM, latency, throughput, quality, perplexity or deployment claim. No model/API/download or hidden computation.",
    )
    saved = _freeze(dict(state=state, tensors=tensors, texts=texts))
    return _support._FrozenDict(dict(state=saved["state"], output=saved["tensors"][output_index], tensors=saved["tensors"], texts=saved["texts"]))


def check_mechanism():
    if not __debug__:
        raise RuntimeError("Explicit IV63 mechanism check refuses optimized Python (-O).")
    import struct
    for value, expected in ((-2.5, -2), (-1.5, -2), (-0.5, 0), (0.5, 0), (1.5, 2), (2.5, 2),
                            (-0.5000000000000001, -1), (-0.49999999999999994, 0),
                            (0.49999999999999994, 0), (0.5000000000000001, 1), (-512, -512), (512, 512)):
        assert round_ties_to_even(value) == expected
    assert type(round_ties_to_even(-0.5)) is int
    default = dict(DEFAULT_IV63)
    result = _capture_quantization(default, "first")
    assert result["codes"] == [0, 1, 1, 1, 3, 2]
    assert result["reconstructed"] == [-1, 0, 0, 0, 2, 1]
    assert result["original"]["output"] == [-3, 0.5]
    assert result["rebuilt"]["output"] == [-3, -1]
    assert result["weightErrors"]["total"]["sse"] == 0.375
    assert result["outputErrors"]["total"]["sse"] == 2.25
    assert result["weightErrors"]["total"]["maxAbs"] == 0.5
    assert result["outputErrors"]["total"]["maxAbs"] == 1.5
    channel = _capture_quantization(dict(default, mode=1), "channel")
    assert channel["weightErrors"]["total"]["sse"] == 0.0
    assert channel["rebuilt"]["output"] == [-3, 0.5]
    zero = dict(default, mode=1, **{key: -0.0 for key in _FIELDS[3:9]})
    result = _capture_quantization(zero, "zero")
    assert all(fit["zeroGroup"] == 1 for fit in result["fits"])
    assert all("zeroRatio" not in fit for fit in result["fits"])
    assert all("scaled" not in cell for cell in result["cells"])
    assert struct.pack(">d", result["fits"][0]["lower"]) == struct.pack(">d", -0.0)
    assert struct.pack(">d", result["fits"][0]["upper"]) == struct.pack(">d", 0.0)
    assert all(struct.pack(">d", value) == struct.pack(">d", 0.0) for value in result["reconstructed"])
    saturation = dict(default, mode=1, w00=-1.5, w10=0.0, w20=1.5,
                      w01=0.0, w11=0.0, w21=0.0, x0=1.0, x1=1.0, x2=1.0)
    result = _capture_quantization(saturation, "saturation")
    assert result["reconstructed"] == [-2, 0, 0, 0, 1, 0]
    assert [cell["saturation"] for cell in result["cells"]] == [0, 0, 0, 0, 1, 0]
    assert result["rebuilt"]["output"] == [-1, 0]
    assert result["fits"][1]["zeroGroup"] == 1
    clipped = _capture_quantization(dict(saturation, clip=1.5, w20=2.0), "clipped")
    assert clipped["clipping"] == [0, 0, 0, 0, 1, 0]
    assert clipped["original"]["output"] == [0.5, 0]
    assert clipped["clippedPath"]["output"] == [0, 0]
    assert clipped["rebuilt"]["output"] == [-1, 0]
    assert clipped["outputErrors"]["clipping"]["differences"] == [-0.5, 0]
    assert clipped["outputErrors"]["quantization"]["differences"] == [-1, 0]
    assert clipped["outputErrors"]["total"]["differences"] == [-1.5, 0]
    cancellation = dict(default, w00=-1.0, w01=-0.5, w10=0.5, w11=0.25, w20=2.0, w21=1.0)
    global_result = _capture_quantization(cancellation, "global")
    channel_result = _capture_quantization(dict(cancellation, mode=1), "channels")
    assert global_result["weightErrors"]["total"]["sse"] == 0.5625
    assert channel_result["weightErrors"]["total"]["sse"] == 0.3125
    assert global_result["outputErrors"]["total"]["sse"] == 1.0
    assert channel_result["outputErrors"]["total"]["sse"] == 1.25
    boundary = dict(default, w00=0.0, w01=0.0, w10=0.9999999999999999,
                    w11=0.0, w20=2.0, w21=0.0, x0=0.0, x1=1.0, x2=0.0)
    result = _capture_quantization(boundary, "boundary")
    assert result["cells"][2]["scaled"] == 1.5
    assert result["codes"][2] == 2
    tiny = float.fromhex("0x0.0000000000001p-1022")
    try:
        _capture_quantization(dict(zero, w20=tiny), "underflow")
    except NumericalFault as error:
        assert type(error) is NumericalFault and error.code == "UNAVAILABLE" and error.reason == _SCALE_UNDERFLOW
    else:
        raise AssertionError("Nonzero scale underflow must not take the zero policy.")
    capture = _Capture()
    residual = _error_family([0.0], [tiny], capture, "tiny_error")
    assert residual["differences"] == [tiny] and residual["squares"] == [0.0]
    assert residual["squareUnderflows"] == [1]


def check_guards():
    if not __debug__:
        raise RuntimeError("Explicit IV63 guard check refuses optimized Python (-O).")
    default = dict(DEFAULT_IV63)
    for invalid in (True, "0", None, [], float("nan"), float("inf"), 10**400):
        try:
            round_ties_to_even(invalid)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == "NONFINITE" and error.reason == "roundTiesToEven input must be finite."
        else:
            raise AssertionError("RNE rejects non-numeric/nonfinite input before its domain.")
    for invalid in (-513, 513):
        try:
            round_ties_to_even(invalid)
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT" and error.reason == "roundTiesToEven input must be between -512 and 512."
        else:
            raise AssertionError("RNE has an explicit bounded domain.")
    for value, code in ((dict(default, bits=0, x2=True), "NONFINITE"),
                        (dict(default, bits=0, x2=10**400), "NONFINITE"),
                        (dict(default, w21=5), "INVALID_INPUT"), ({}, "INVALID_INPUT")):
        try:
            quantization_state(value)
        except NumericalFault as error:
            assert type(error) is NumericalFault and error.code == code
        else:
            raise AssertionError("Expected a raw boundary fault.")
    try:
        _capture_quantization(dict(default, x2=False), "bad-prefix")
    except NumericalFault as error:
        assert error.code == "NONFINITE"
    else:
        raise AssertionError("All raw finite checks precede prefix.")
    for field in _FIELDS:
        for item in (True, "0", None, float("nan"), float("inf"), 10**400):
            try:
                quantization_state(dict(default, **{field: item}))
            except NumericalFault as error:
                assert error.code == "NONFINITE" and error.reason == f"state.{field} must be finite."
            else:
                raise AssertionError("All raw fields have actual finite guards.")
    for field, item, reason in (("bits", 2.5, "bits must be an integer in {2,3,4,8}."),
                                ("mode", 2, "mode must be an integer in {0,1}."),
                                ("clip", 0, "clip must be between 0.25 and 4."),
                                ("w00", 5, "w00 must be between -4 and 4."),
                                ("x2", -5, "x2 must be between -4 and 4.")):
        try:
            evaluate_quantization(dict(default, **{field: item}), object(), "bad-prefix")
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT" and error.reason == reason
        else:
            raise AssertionError("All domains precede prefix or observer access.")
    for prefix in ("", "0bad", "bad-prefix", "a\n", "é", None, 1):
        try:
            evaluate_quantization(default, object(), prefix)
        except NumericalFault as error:
            assert error.reason == "prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores."
        else:
            raise AssertionError("ASCII prefix guard precedes capture and observer access.")


def check_public():
    if not __debug__:
        raise RuntimeError("Explicit IV63 public check refuses optimized Python (-O).")
    import struct
    default = dict(DEFAULT_IV63)
    zero = dict(default, **{key: -0.0 for key in _FIELDS[3:9]})
    mixed = dict(default, mode=1, w01=0.0, w11=0.0, w21=0.0)
    for value, frames, tensors, cells, aliases, omissions in (
            (default, 66, 66, 347, 283, 0), (zero, 65, 62, 314, 256, 4),
            (dict(default, mode=1), 70, 77, 362, 295, 0),
            (mixed, 69, 73, 344, 280, 4), (dict(zero, mode=1), 68, 69, 326, 265, 8)):
        trace = quantization_trace()
        result = evaluate_quantization(value, trace, "p")
        assert list(result) == ["state", "output", "tensors", "texts"]
        assert result["output"] is result["tensors"][-37]
        assert result["output"]["id"] == "p_reconstructed_Y"
        assert len(trace.steps) == frames and len(trace.outputs) == aliases
        assert len(result["tensors"]) == tensors
        assert sum(len(tensor["values"]) for tensor in result["tensors"]) == cells
        assert len(result["texts"]) == 20 and len(result["texts"]["uncomputed"]) == omissions
        for step in trace.steps:
            assert list(step) == ["id", "label", "equation", "explanation", "inputs", "outputs"]
            for key, item in step["outputs"].items():
                assert struct.pack(">d", trace.outputs[step["id"] + "_" + key]) == struct.pack(">d", item)
        for tensor in result["tensors"]:
            assert list(tensor) == ["id", "shape", "axes", "dtype", "values", "provenance", "precision"]
            assert tensor["values"] and tensor["provenance"]
            assert tensor["precision"] == (0 if tensor["dtype"] == "int32" else 8)
            if tensor["dtype"] == "int32":
                assert all(type(item) is int for item in tensor["values"])
        ids = [tensor["id"] for tensor in result["tensors"]]
        for fit in result["texts"]["uncomputed"]:
            assert fit.split(":", 1)[0] not in ids
        try:
            result["tensors"][0]["values"][0] = 8
        except TypeError:
            pass
        else:
            raise AssertionError("Saved public tensor values must be immutable.")
        try:
            result["state"]["x0"] = 4
        except TypeError:
            pass
        else:
            raise AssertionError("Saved public state must be immutable.")
    signed = dict(default, mode=-0.0, w10=-0.0, x0=-0.0)
    result = evaluate_quantization(signed, quantization_trace(), "s")
    indexed = {tensor["id"]: tensor for tensor in result["tensors"]}
    assert struct.pack(">d", result["state"]["w10"]) == struct.pack(">d", -0.0)
    assert struct.pack(">d", indexed["s_Raw"]["values"][5]) == struct.pack(">d", -0.0)
    assert struct.pack(">d", indexed["s_WClipped"]["values"][2]) == struct.pack(">d", -0.0)
    assert struct.pack(">d", indexed["s_X"]["values"][0]) == struct.pack(">d", -0.0)
    default["w00"] = 4.0
    assert result["state"]["w00"] == -1.0


def check_trace():
    if not __debug__:
        raise RuntimeError("Explicit IV63 trace check refuses optimized Python (-O).")
    import struct
    assert quantization_trace is _support.decoder_trace
    trace = quantization_trace()
    before, after = {"b": -0.0, "2": 2, "0": -0.0, "01": 1}, {"v": -0.0}
    trace.add("a", "l", "e", "why", before, after)
    before["b"], after["v"] = 8, 8
    assert list(trace.steps[0]["inputs"]) == ["0", "2", "b", "01"]
    assert struct.pack(">d", trace.outputs["a_v"]) == struct.pack(">d", -0.0)
    for identifier in ("", "a"):
        try:
            trace.add(identifier, "", "", "", {"bad": float("nan")}, {})
        except NumericalFault as error:
            assert error.reason == "Trace IDs must be nonempty and unique."
        else:
            raise AssertionError("IDs are checked before operands.")
    for index in range(1, 512):
        trace.add(str(index), "", "", "", {}, {})
    try:
        trace.add("full", "", "", "", {"bad": float("nan")}, {})
    except NumericalFault as error:
        assert error.code == "NONFINITE" and error.reason == "full.inputs.bad must be an actual finite number."
    else:
        raise AssertionError("Operands precede the frame cap.")
    try:
        trace.add("full", "", "", "", {}, {})
    except NumericalFault as error:
        assert error.code == "UNSUPPORTED_SIZE" and len(trace.steps) == 512
    else:
        raise AssertionError("The unchanged collector caps frames at512.")
    proto = quantization_trace()
    proto.add("_", "", "", "", {"__proto__": -0.0}, {"proto__": 1})
    assert "__proto__" not in proto.outputs and "__proto__" in proto.steps[0]["inputs"]
    unknown = ValueError("foreign operand observer")

    class UnknownItems:
        def items(self):
            if not __debug__:
                raise RuntimeError("Explicit IV63 operand hook refuses optimized Python (-O).")
            raise unknown

    try:
        quantization_trace().add("foreign", "", "", "", UnknownItems(), {})
    except ValueError as error:
        assert error is unknown
    else:
        raise AssertionError("Unknown trusted operand exceptions retain identity.")


def check_capture_storage_callbacks():
    if not __debug__:
        raise RuntimeError("Explicit IV63 capture/storage/callback check refuses optimized Python (-O).")
    import struct
    global _error_family, _project_success
    saved_storage, saved_errors, saved_project = _support._storage, _error_family, _project_success
    events, stored_words, output_operand_words = [], [], []
    source, trace = dict(DEFAULT_IV63), quantization_trace()

    def storage(values, rows, cols):
        if not __debug__:
            raise RuntimeError("Explicit IV63 storage hook refuses optimized Python (-O).")
        assert (rows, cols) == (1, 2) and not events
        stored = saved_storage(values, rows, cols)
        stored_words.extend(struct.pack(">d", stored[0, 0, column]) for column in range(2))
        events.append("storage")
        return stored

    def errors(reference, measured, capture, stage):
        if not __debug__:
            raise RuntimeError("Explicit IV63 error hook refuses optimized Python (-O).")
        assert events[0] == "storage" and "projected" not in events
        if stage in ("output_quantization", "output_total"):
            output_operand_words.append([struct.pack(">d", item) for item in measured])
            assert output_operand_words[-1] == stored_words
        result = saved_errors(reference, measured, capture, stage)
        events.append(stage)
        return result

    def project(mechanism, prefix):
        if not __debug__:
            raise RuntimeError("Explicit IV63 projection hook refuses optimized Python (-O).")
        assert events == ["storage", "weight_clipping", "weight_quantization", "weight_total", "output_clipping", "output_quantization", "output_total"]
        result = saved_project(mechanism, prefix)
        assert [struct.pack(">d", item) for item in result["output"]["values"]] == stored_words
        events.append("projected")
        return result

    class Observer:
        def add(self, identifier, label, equation, explanation, inputs, outputs):
            if not __debug__:
                raise RuntimeError("Explicit IV63 public callback hook refuses optimized Python (-O).")
            assert "projected" in events and len(output_operand_words) == 2
            source["w00"] = 4.0
            events.append("callback")
            trace.add(identifier, label, equation, explanation, inputs, outputs)

    try:
        _support._storage, _error_family, _project_success = storage, errors, project
        result = evaluate_quantization(source, Observer(), "saved")
        assert result["state"]["w00"] == -1.0 and source["w00"] == 4.0
        assert result["output"]["values"] == [-3, -1] and len(trace.steps) == 66
    finally:
        _support._storage, _error_family, _project_success = saved_storage, saved_errors, saved_project
    for unknown in (ValueError("callback"), MemoryError("callback resource"), KeyboardInterrupt("callback interrupt")):
        class FailingObserver:
            def add(self, identifier, label, equation, explanation, inputs, outputs):
                if not __debug__:
                    raise RuntimeError("Explicit IV63 failing callback hook refuses optimized Python (-O).")
                raise unknown
        try:
            evaluate_quantization(dict(DEFAULT_IV63), FailingObserver(), "abort")
        except BaseException as error:
            assert error is unknown
        else:
            raise AssertionError("Unknown callbacks retain identity and can abort flushing.")


def check_fault_prefixes():
    if not __debug__:
        raise RuntimeError("Explicit IV63 fault-prefix check refuses optimized Python (-O).")
    import struct
    global _capture_quantization
    saved_capture, saved_storage = _capture_quantization, _support._storage
    caught = []

    def capture(value, prefix, private=None):
        if not __debug__:
            raise RuntimeError("Explicit IV63 stopped capture hook refuses optimized Python (-O).")
        try:
            return saved_capture(value, prefix, private)
        except NumericalFault as error:
            assert private.fault is error
            caught.append((error, private))
            raise

    def no_storage(values, rows, cols):
        if not __debug__:
            raise RuntimeError("Explicit IV63 failure storage hook refuses optimized Python (-O).")
        raise AssertionError("Stopped quantizers must not enter NumPy storage.")

    tiny = float.fromhex("0x0.0000000000001p-1022")
    zero = dict(DEFAULT_IV63, **{key: 0.0 for key in _FIELDS[3:9]})
    cases = ((dict(zero, w20=tiny), 15, 29, 0, (0, 1, 2, 3, 4, 5)),
             (dict(zero, mode=1, w20=tiny), 12, 23, 0, (0, 2, 4)),
             (dict(zero, mode=1, w00=-1.0, w20=2.0, w21=tiny), 22, 71, 1, (1, 3, 5)),
             (dict(zero, mode=1, w21=tiny), 21, 56, 1, (1, 3, 5)))
    try:
        _capture_quantization, _support._storage = capture, no_storage
        for value, frame_count, alias_count, group, members in cases:
            trace = quantization_trace()
            caught.clear()
            try:
                evaluate_quantization(value, trace, "p")
            except NumericalFault as error:
                assert error is caught[0][0] and error.code == "UNAVAILABLE" and error.reason == _SCALE_UNDERFLOW
                assert caught[0][1].operations[-1][0] == "scale"
            else:
                raise AssertionError("Nonzero positive-span scale underflow must throw.")
            assert len(trace.steps) == frame_count and len(trace.outputs) == alias_count
            assert [step["id"] for step in trace.steps[:7]] == ["p_inputs"] + [f"p_clip_{cell}" for cell in range(6)]
            suffix = [f"p_g{group}_fit_{cell}" for cell in members] + [f"p_g{group}_span", f"p_g{group}_scale"]
            assert [step["id"] for step in trace.steps[-len(suffix):]] == suffix
            final = trace.steps[-1]
            assert list(final["inputs"]) == ["group", "span", "Q"] and list(final["outputs"]) == ["scale"]
            assert final["inputs"]["span"] == tiny
            assert struct.pack(">d", final["outputs"]["scale"]) == struct.pack(">d", 0.0)
            assert all(not step["id"].startswith((f"p_g{group}_zero_point", f"p_g{group}_quantize", "p_original", "p_output", "finish")) for step in trace.steps)
            if group == 1:
                assert trace.steps[7]["id"] == "p_g0_fit_0" and trace.steps[-len(suffix) - 1]["id"] == "p_g0_counts"
                assert any(step["id"] == "p_g0_zero_policy" for step in trace.steps) == (frame_count == 21)
        unknown = MemoryError("abort failure-prefix flush")
        forwarded = []

        class FailingObserver:
            def add(self, identifier, label, equation, explanation, inputs, outputs):
                if not __debug__:
                    raise RuntimeError("Explicit IV63 stopped-prefix callback hook refuses optimized Python (-O).")
                assert caught and caught[-1][1].fault is caught[-1][0]
                forwarded.append(identifier)
                if len(forwarded) == 2:
                    raise unknown

        try:
            evaluate_quantization(cases[0][0], FailingObserver(), "p")
        except MemoryError as error:
            assert error is unknown and forwarded == ["p_inputs", "p_clip_0"]
        else:
            raise AssertionError("Unknown observer failure can abort known-fault flushing.")
    finally:
        _capture_quantization, _support._storage = saved_capture, saved_storage
