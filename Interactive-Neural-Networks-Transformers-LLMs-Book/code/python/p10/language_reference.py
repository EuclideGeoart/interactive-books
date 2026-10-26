"""Part X canonical NumPy boundaries and one-token conditional mathematics.

Public prediction IDs (97, 98, 512) name a, b, EOS; compact classes are
(0, 1, 2). Only a and b can be current inputs, so E has TWO rows. EOS
requires no input embedding here. PAD=768 is storage, never a class/gather.
All source is authored under the runtime hold: no reference or self-check run.
"""
import argparse
from functools import wraps
import json
import math
import sys
from types import MappingProxyType
import numpy as np

CLASS_IDS = (97, 98, 512)
CONTENT_IDS = (97, 98)
PAD = 768
PARAMETER_DEFAULTS = MappingProxyType(dict(
    e00=1, e01=0, e10=0, e11=1,
    u00=1, u01=0, u02=0, u10=0, u11=1, u12=0,
    b0=0, b1=0, b2=0,
))
IV40_DEFAULTS = MappingProxyType(dict(T=3, x0=97, x1=98, x2=97, **PARAMETER_DEFAULTS))
IV41_DEFAULTS = MappingProxyType(dict(s0=97, s1=98, s2=512, s3=768,
                                       m0=1, m1=1, m2=1, **PARAMETER_DEFAULTS))
IV42_DEFAULTS = MappingProxyType(dict(
    z00=1, z01=0, z02=0, z10=0, z11=1, z12=0, z20=0, z21=0, z22=1,
    y0=97, y1=98, y2=512, m0=1, m1=1, m2=1,
))


class NumericalFault(ValueError):
    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def finite(value, label):
    """No coercion of bool/string; catch huge Python integers before binary64 use."""
    if type(value) not in (int, float) and not isinstance(value, (np.integer, np.floating)):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    try:
        number = float(value)
    except (ValueError, OverflowError) as error:
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.") from error
    if not math.isfinite(number):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    return number


def language_state(state, chapter):
    """Validate the complete own raw state before sequence semantics or lookup.

    An exact dict has no inherited fields, descriptors or overridden getters.
    In particular, arbitrary Mapping objects and dict subclasses are rejected.
    Copy a read-only DEFAULT_IVxx with dict(DEFAULT_IVxx) before making edits.
    """
    if type(chapter) is not int or chapter not in (40, 41, 42):
        raise NumericalFault("INVALID_INPUT", "Use language chapter 40, 41 or 42.")
    defaults = {40: IV40_DEFAULTS, 41: IV41_DEFAULTS, 42: IV42_DEFAULTS}[chapter]
    if type(state) is not dict or any(type(key) is not str for key in state):
        raise NumericalFault("INVALID_INPUT", "Provide a plain object with exactly the named own scalar fields.")
    if set(state) != set(defaults):
        raise NumericalFault("INVALID_INPUT", "Provide every own scalar field and no extras, including inactive slots.")
    checked = {}
    for key in defaults:
        if type(state[key]) not in (int, float):
            raise NumericalFault("NONFINITE", f"{key} must be an actual finite number.")
        value = finite(state[key], key)
        if key == "T":
            low, high, integer = 1, 3, True
        elif key.startswith(("x", "s", "y")):
            choices = CONTENT_IDS if key.startswith("x") else (*CLASS_IDS, PAD) if key.startswith("s") else CLASS_IDS
            if value not in choices:
                raise NumericalFault("INVALID_INPUT", f"{key} must be one of the declared public token IDs.")
            checked[key] = int(value)
            continue
        elif key.startswith("m"):
            low, high, integer = 0, 1, True
        elif key.startswith("z"):
            low, high, integer = -40, 40, False
        elif key.startswith("b"):
            low, high, integer = -4, 4, False
        else:
            low, high, integer = -2, 2, False
        if not low <= value <= high or (integer and not value.is_integer()):
            raise NumericalFault("INVALID_INPUT", f"{key} must be {'an integer ' if integer else ''}between {low} and {high}.")
        checked[key] = int(value) if integer else value
    if chapter == 41:
        slots = [checked[f"s{t}"] for t in range(4)]
        if slots[0] not in CONTENT_IDS:
            raise NumericalFault("INVALID_INPUT", "The first slot must be a or b.")
        padding_seen, eos_seen = False, False
        for identifier in slots:
            if identifier == PAD:
                padding_seen = True
            elif padding_seen:
                raise NumericalFault("INVALID_INPUT", "PAD must form a contiguous tail; do not silently trim or reorder.")
            elif eos_seen:
                raise NumericalFault("INVALID_INPUT", "EOS may appear once, only as the last non-PAD token.")
            elif identifier == 512:
                eos_seen = True
    return checked


def parameters(state):
    """Actual parameter arrays: content E[2,2], output U[2,3], bias[3]."""
    E = np.array([[state[f"e{r}{d}"] for d in range(2)] for r in range(2)], dtype=np.float64)
    U = np.array([[state[f"u{d}{c}"] for c in range(3)] for d in range(2)], dtype=np.float64)
    bias = np.array([state[f"b{c}"] for c in range(3)], dtype=np.float64)
    return E, U, bias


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


_JSON_INT = int


def run(derive, defaults):
    """No arg: defaults; one complete JSON state: replacement; '-': JSON stdin.

    This CLI never invokes source_self_check. Importing a wrapper likewise only
    declares its callable reference; it does not derive a lesson or run checks.
    """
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


def affine_values(E, U, bias, identifier):
    """Two explicit products, their sum and bias; never read a future target.

    The separate product arrays retain the exact operands/results for the adopted
    trace adapter. No dot()/BLAS reduction changes the addition order.
    """
    if identifier not in CONTENT_IDS:
        raise NumericalFault("INVALID_INPUT", "Only a or b has an active input embedding.")
    row = CONTENT_IDS.index(identifier)
    h = E[row].copy()
    product0 = np.empty(3, dtype=np.float64)
    product1 = np.empty(3, dtype=np.float64)
    sums = np.empty(3, dtype=np.float64)
    logits = np.empty(3, dtype=np.float64)
    for c in range(3):
        product0[c] = finite(float(h[0]) * float(U[0, c]), "first affine product")
        product1[c] = finite(float(h[1]) * float(U[1, c]), "second affine product")
        sums[c] = finite(float(product0[c]) + float(product1[c]), "affine sum")
        logits[c] = finite(float(sums[c]) + float(bias[c]), "affine logit")
    return row, h, product0, product1, sums, logits


def stable_values(logits):
    """Stable three-class normalization; shifted exponentials are actual values.

    With |z|<=40 the smallest exp is exp(-80)>0, and 1<=S<=3. The
    shifted maximum contributes exp(0)=1; no epsilon/clipping is necessary.
    """
    if type(logits) is not np.ndarray or logits.shape != (3,) or logits.dtype != np.dtype(np.float64):
        raise NumericalFault("SHAPE_MISMATCH", "A logit row requires float64 storage of shape [3].")
    maximum = max(finite(float(logits[c]), "logit") for c in range(3))
    shifted = np.empty(3, dtype=np.float64)
    terms = np.empty(3, dtype=np.float64)
    probabilities = np.empty(3, dtype=np.float64)
    denominator = 0.0
    for c in range(3):
        shifted[c] = finite(float(logits[c]) - maximum, "shifted logit")
        terms[c] = finite(math.exp(float(shifted[c])), "shifted exponential")
        denominator = finite(denominator + float(terms[c]), "softmax denominator")
    log_sum = finite(math.log(denominator), "log shifted exponential sum")
    lse = finite(maximum + log_sum, "logsumexp")
    for c in range(3):
        probabilities[c] = finite(float(terms[c]) / denominator, "class probability")
    # Strict greater-than preserves the lowest compact class on exact ties.
    argmax = 0
    for c in range(1, 3):
        if float(logits[c]) > float(logits[argmax]):
            argmax = c
    return maximum, shifted, terms, denominator, log_sum, lse, probabilities, argmax


def target_nll(maximum, target_logit, log_sum):
    """Factored NLL independently from P: (m-z_y)+log(S), never -log(P)."""
    gap = finite(maximum - target_logit, "target gap")
    return gap, finite(gap + log_sum, "negative log likelihood")


def source_self_check():
    """DEFERRED: an owner must explicitly call this after lifting the hold.

    These assert declarations exercise numerical boundaries/storage directly;
    they are neither an oracle nor a replacement for independent D assurance.
    """
    s = language_state(dict(IV40_DEFAULTS), 40)
    E, U, bias = parameters(s)
    assert E.shape == (2, 2) and E.dtype == np.dtype(np.float64)
    assert U.shape == (2, 3) and bias.shape == (3,)
    _, _, p0, p1, sums, logits = affine_values(E, U, bias, 97)
    assert logits.tolist() == [1.0, 0.0, 0.0]
    assert (p0 + p1).tolist() == sums.tolist()
    m, shifts, terms, total, log_sum, lse, probabilities, argmax = stable_values(logits)
    assert m == 1 and argmax == 0 and shifts.tolist() == [0.0, -1.0, -1.0]
    assert terms[0] == 1 and math.isclose(total, 1 + 2 / math.e)
    assert math.isclose(sum(probabilities), 1) and lse == m + log_sum
    assert target_nll(m, 0.0, log_sum)[1] == 1 + log_sum
    for bad in (True, np.bool_(True), "1", float("nan"), float("inf"), 10 ** 10000):
        try:
            language_state({**dict(IV40_DEFAULTS), "e11": bad}, 40)
        except NumericalFault as error:
            assert error.code == "NONFINITE"
        else:
            raise AssertionError("Inactive/bool/huge/nonfinite parameter accepted")
    for patch in ({"T": 1.5}, {"x2": 512}, {"e11": 3}, {"extra": 0}):
        try:
            language_state({**dict(IV40_DEFAULTS), **patch}, 40)
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Invalid exact state accepted")
    tiny = float.fromhex("0x0.0000000000001p-1022")
    near = np.array([0.0, tiny, 0.0], dtype=np.float64)
    near_values = stable_values(near)
    assert near_values[7] == 1
    assert near_values[6][0] == near_values[6][1] == near_values[6][2]
    assert stable_values(np.zeros(3, dtype=np.float64))[7] == 0
    for bad_stage in (99, True):
        try:
            language_state(dict(IV40_DEFAULTS), bad_stage)
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Invalid chapter accepted")
    try:
        distribution(None, "bad", LanguageTrace())
    except NumericalFault as error:
        assert error.code == "SHAPE_MISMATCH"
    else:
        raise AssertionError("Non-array logit row accepted")
    row = distribution(near, "near", LanguageTrace())
    for bad_weight in (2, True, "0", float("nan")):
        try:
            target_loss(row, 97, bad_weight, "bad", LanguageTrace())
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Invalid target weight accepted")
    class GetterDict(dict):
        def __getitem__(self, key):
            raise AssertionError("Validation read a user getter")
    try:
        language_state(GetterDict(IV40_DEFAULTS), 40)
    except NumericalFault as error:
        assert error.code == "INVALID_INPUT"
    else:
        raise AssertionError("Mapping subclass accepted")


class LanguageTrace:
    """Detached finite StepRecords, in declaration order, with flat output aliases."""
    def __init__(self):
        self.steps = []
        self.outputs = {}

    def add(self, identifier, label, equation, explanation, inputs, outputs):
        if len(self.steps) >= 512:
            raise NumericalFault("UNSUPPORTED_SIZE", "At most 512 trace steps are supported.")
        inputs = {key: finite(value, key) for key, value in inputs.items()}
        outputs = {key: finite(value, key) for key, value in outputs.items()}
        self.steps.append(dict(id=identifier, label=label, equation=equation,
                               explanation=explanation, inputs=inputs, outputs=outputs))
        self.outputs.update({f"{identifier}_{key}": value for key, value in outputs.items()})

    def result(self, summary, tensors):
        # Signed first aliases precede ALL flattened step outputs. No state update.
        outputs = {key: finite(value, key) for key, value in {**summary, **self.outputs}.items()}
        return dict(status="defined", outputs=outputs, steps=self.steps, tensors=tensors)


def tensor(identifier, shape, axes, values, provenance, dtype="float64"):
    """Require real shaped NumPy storage, then detach in dense row-major order."""
    if type(shape) is not list or type(axes) is not list or not 1 <= len(shape) <= 4 or len(shape) != len(axes):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: name each of 1–4 axes uniquely.")
    if any(type(axis) is not str or not axis for axis in axes) or len(set(axes)) != len(axes):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: each axis needs a unique name.")
    if any(type(d) is not int or not 1 <= d <= 64 for d in shape) or math.prod(shape) > 4096:
        raise NumericalFault("UNSUPPORTED_SIZE", f"{identifier}: dimensions 1–64 and at most 4096 elements required.")
    if dtype not in ("float64", "int32"):
        raise NumericalFault("INVALID_INPUT", f"{identifier}: require float64 or int32 storage.")
    if type(values) is not np.ndarray or values.shape != tuple(shape) or values.dtype != np.dtype(dtype):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: shaped storage and declared dtype must agree.")
    flattened = []
    for index, value in enumerate(values.reshape(-1, order="C")):
        number = finite(value, f"{identifier}[{index}]")
        if dtype == "int32":
            if not number.is_integer() or not -2147483648 <= number <= 2147483647:
                raise NumericalFault("INVALID_INPUT", f"{identifier}[{index}] must be int32.")
            number = int(number)
        flattened.append(number)
    return dict(id=identifier, shape=list(shape), axes=list(axes), dtype=dtype,
                values=flattened, provenance=provenance, precision=0 if dtype == "int32" else 8)


def class_row(identifier):
    if identifier not in CLASS_IDS:
        raise NumericalFault("INVALID_INPUT", "A prediction target must be a=97, b=98 or EOS=512; PAD is not a class.")
    return CLASS_IDS.index(identifier)


def content_row(identifier):
    if identifier not in CONTENT_IDS:
        raise NumericalFault("INVALID_INPUT", "A computed input must be a=97 or b=98; E has only two content rows.")
    return CONTENT_IDS.index(identifier)


def distribution(logits, prefix, trace):
    """Bind actual NumPy stable row values to the owner-adopted ordered record."""
    maximum, shifted, terms, denominator, logS, lse, probabilities, next_row = stable_values(logits)
    trace.add(f"{prefix}_max", "Find the row maximum", "m=max(z0,z1,z2)",
              "Every class is allowed. This maximum is a numerical stabilizer, not a target lookup.",
              dict(z0=logits[0], z1=logits[1], z2=logits[2]), dict(max=maximum))
    for c in range(3):
        trace.add(f"{prefix}_exp_{c}", f"Shift and exponentiate class {c}", "shifted=z_c-m; term=exp(shifted)",
                  "Subtract the same maximum from all classes. At least one term is exactly exp(0)=1; no clipping or epsilon is used.",
                  dict(c=c, logit=logits[c], max=maximum), dict(shifted=shifted[c], term=terms[c]))
    trace.add(f"{prefix}_normalize", "Sum shifted terms and save logsumexp", "S=(term0+term1)+term2; logS=ln(S); LSE=m+logS",
              "The shared stableSoftmax adds the three terms left to right from zero. LSE is saved, while NLL will use the factored max-minus-target form.",
              dict(term0=terms[0], term1=terms[1], term2=terms[2], max=maximum),
              dict(denominator=denominator, logS=logS, lse=lse))
    for c in range(3):
        trace.add(f"{prefix}_probability_{c}", f"Normalize class {c}", "P_c=term_c/S",
                  "This is the stored binary64 probability, before any display formatting; class rows are compact indices, not public IDs.",
                  dict(c=c, term=terms[c], denominator=denominator), dict(probability=probabilities[c]))
    next_id, next_probability = CLASS_IDS[next_row], float(probabilities[next_row])
    trace.add(f"{prefix}_argmax", "Select the most probable next class", "argmax computed logits; on an exact logit tie keep the smallest compact class",
              "Order is a,b,EOS. Stored probabilities may round to an apparent tie even for unequal logits. Keep the selected class probability; never feed the prediction back as a teacher-forced input.",
              dict(z0=logits[0], z1=logits[1], z2=logits[2]),
              dict(nextRow=next_row, nextID=next_id, nextProbability=next_probability))
    return dict(logits=logits.copy(), max=maximum, shifted=shifted, terms=terms,
                denominator=denominator, logS=logS, lse=lse, probabilities=probabilities,
                nextRow=next_row, nextID=next_id, nextProbability=next_probability)


def affine_distribution(state, t, public_id, prefix, trace):
    """A current-token-only calculation: no target argument exists here."""
    E, U, bias = parameters(state)
    input_row, h, product0, product1, sums, logits = affine_values(E, U, bias, public_id)
    trace.add(f"{prefix}_input", f"Read observed current token at position {t}",
              "r=contentRow(currentID); h=E[r,:]; receptiveStart=receptiveEnd=t",
              "Only the observed current token enters this one-token affine conditional. A later target is not an operand; older prefix tokens are outside this declared field.",
              dict(t=t, publicID=public_id), dict(inputRow=input_row, receptiveStart=t, receptiveEnd=t, h0=h[0], h1=h[1]))
    for c in range(3):
        trace.add(f"{prefix}_affine_{c}", f"Output affine for compact class {c}",
                  "product0=h0*u0; product1=h1*u1; sum=product0+product1; logit=sum+bias",
                  "Both products, their sum and the bias addition are actual operands and results. No target or predicted previous token enters this affine.",
                  dict(c=c, h0=h[0], h1=h[1], u0=U[0, c], u1=U[1, c], bias=bias[c]),
                  dict(product0=product0[c], product1=product1[c], sum=sums[c], logit=logits[c]))
    row = distribution(logits, prefix, trace)
    row.update(inputRow=input_row, h=h)
    return row


def target_loss(row, target_id, weight, prefix, trace):
    """Look up the observed class AFTER prediction, retaining real masked NLL."""
    if isinstance(weight, (bool, np.bool_)) or not isinstance(weight, (int, float, np.integer, np.floating)) or weight not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "Target loss weight must be numeric 0 or 1.")
    target = class_row(target_id)
    target_logit, probability = float(row["logits"][target]), float(row["probabilities"][target])
    gap, nll = target_nll(row["max"], target_logit, row["logS"])
    contribution = finite(weight * nll, "weighted NLL")
    trace.add(f"{prefix}_target", "Score the observed next target after prediction", "gap=m-z_y; nll=gap+logS; contribution=weight*nll",
              "NLL is negative log likelihood in nats (natural-log units). It is computed from logits, not -log of a rounded probability or a rounded LSE subtraction. A manual zero weight leaves the actual NLL visible.",
              dict(targetID=target_id, targetRow=target, targetLogit=target_logit, max=row["max"], logS=row["logS"], probability=probability, weight=weight),
              dict(gap=gap, nll=nll, contribution=contribution))
    return dict(targetID=target_id, targetRow=target, targetLogit=target_logit,
                probability=probability, gap=gap, nll=nll, weight=weight, contribution=contribution)


def reduce_loss(losses, trace):
    """Both numerator and denominator use the effective numeric masks."""
    count, loss_sum = 0, 0.0
    for k, loss in enumerate(losses):
        weight, nll, contribution = loss["weight"], loss["nll"], loss["contribution"]
        previous_count, previous_sum = count, loss_sum
        count += weight
        loss_sum = finite(previous_sum + contribution, "weighted loss sum")
        trace.add(f"reduce_{k}", f"Accumulate computed loss row {k}",
                  "count=previousCount+weight; contribution=weight*nll; lossSum=previousLossSum+contribution",
                  "The effective numeric mask controls both numerator and denominator. Uncomputed PAD rows never enter this list.",
                  dict(k=k, weight=weight, nll=nll, previousCount=previous_count, previousLossSum=previous_sum),
                  dict(validCount=count, contribution=contribution, lossSum=loss_sum))
    if count == 0:
        raise NumericalFault("UNAVAILABLE", "No valid target remains: every target is PAD or has effective mask 0. Mean NLL and perplexity are undefined.")
    mean_nll = finite(loss_sum / count, "mean NLL")
    perplexity = finite(math.exp(mean_nll), "perplexity")
    trace.add("reduction", "Average over valid targets and exponentiate", "meanNLL=lossSum/validCount; perplexity=exp(meanNLL)",
              "The denominator counts effective targets, not storage slots or all computed rows. Perplexity is an exponential of mean NLL, not an arithmetic mean of inverse probabilities.",
              dict(validCount=count, lossSum=loss_sum), dict(meanNLL=mean_nll, perplexity=perplexity))
    return dict(validCount=count, lossSum=loss_sum, meanNLL=mean_nll, perplexity=perplexity)


def class_tensors():
    return [tensor("ClassIDs", [3], ["Class"], np.array(CLASS_IDS, dtype=np.int32),
                   "Compact prediction class c=0,1,2 maps to public ID a=97,b=98,EOS=512; PAD is excluded.", "int32")]


def parameter_tensors(state):
    E, U, bias = parameters(state)
    return [
        tensor("EmbeddingIDs", [2], ["Content"], np.array(CONTENT_IDS, dtype=np.int32),
               "Embedding row r=0,1 maps only to a=97,b=98; EOS is never an active input.", "int32"),
        tensor("E", [2, 2], ["Content", "Feature"], E, "All four editable content embedding entries; no EOS or PAD row."),
        tensor("U", [2, 3], ["Feature", "Class"], U, "All six editable output weights; feature-last h[2] times U[2,3]."),
        tensor("Bias", [3], ["Class"], bias, "All three editable output biases, added after the two-product sum."),
    ]


def distribution_tensors(rows, axis):
    """Only actual computed rows enter these arrays; no PAD numeric padding."""
    if not rows:
        return []
    n = len(rows)
    return [
        tensor("Logits", [n, 3], [axis, "Class"], np.stack([r["logits"] for r in rows]), "Actual pre-softmax logits in compact a,b,EOS class order."),
        tensor("Shifted", [n, 3], [axis, "Class"], np.stack([r["shifted"] for r in rows]), "Each saved logit minus that row's maximum."),
        tensor("Terms", [n, 3], [axis, "Class"], np.stack([r["terms"] for r in rows]), "exp(Shifted), from the shared stableSoftmax; no masked classes."),
        tensor("Max", [n], [axis], np.array([r["max"] for r in rows], dtype=np.float64), "Maximum of the three logits for each computed row."),
        tensor("Denominator", [n], [axis], np.array([r["denominator"] for r in rows], dtype=np.float64), "Left-to-right sum from zero of the three shifted exponential terms."),
        tensor("LogS", [n], [axis], np.array([r["logS"] for r in rows], dtype=np.float64), "Natural log of the shifted exponential denominator."),
        tensor("LSE", [n], [axis], np.array([r["lse"] for r in rows], dtype=np.float64), "Saved max+LogS; not subtracted from a target logit to compute NLL."),
        tensor("P", [n, 3], [axis, "Class"], np.stack([r["probabilities"] for r in rows]), "Terms/Denominator, actual binary64 probabilities before display rounding."),
        tensor("NextRows", [n], [axis], np.array([r["nextRow"] for r in rows], dtype=np.int32), "Argmax computed logit; exact logit ties choose the lowest row a,b,EOS.", "int32"),
        tensor("NextIDs", [n], [axis], np.array([r["nextID"] for r in rows], dtype=np.int32), "Public prediction IDs mapped from NextRows; these are not teacher-forced inputs.", "int32"),
    ]


def target_tensors(losses, axis):
    if not losses:
        return []
    n = len(losses)
    return [
        tensor("TargetLogits", [n], [axis], np.array([r["targetLogit"] for r in losses], dtype=np.float64), "Actual logit gathered at the compact target class, after the causal prediction."),
        tensor("TargetProbability", [n], [axis], np.array([r["probability"] for r in losses], dtype=np.float64), "Actual saved probability gathered for a non-PAD target; never used as a rounded NLL input."),
        tensor("NLL", [n], [axis], np.array([r["nll"] for r in losses], dtype=np.float64), "Factored (max-targetLogit)+LogS in natural-log units, including manually masked computed rows."),
        tensor("Weights", [n], [axis], np.array([r["weight"] for r in losses], dtype=np.int32), "Effective numeric 0/1 weights of computed target rows only.", "int32"),
        tensor("Contributions", [n], [axis], np.array([r["contribution"] for r in losses], dtype=np.float64), "Weight*NLL; manual mask zero is a real weighted zero, not an uncomputed PAD loss."),
    ]


def derive40(state):
    """Actual continuation chain, conditioned on the already-given first token."""
    s = language_state(state, 40)
    trace = LanguageTrace()
    T, transition_count = s["T"], s["T"] - 1
    ids = np.array([s[f"x{t}"] for t in range(T)], dtype=np.int32)
    rows, losses = [], []
    trace.add("setup", "Validate the full state and disclose the receptive field", "contextLength=T; transitionCount=T-1; receptiveField=1",
              "All stored token slots and all thirteen parameters are checked, even when inactive. The full observed prefix is visible, but this affine toy uses only its current token.",
              s, dict(contextLength=T, transitionCount=transition_count, receptiveField=1))
    likelihood, conditional_nll = 1.0, 0.0
    for t in range(T):
        row = affine_distribution(s, t, int(ids[t]), f"row_{t}", trace)
        rows.append(row)
        if t < transition_count:
            # Only the completed causal row can be scored against its next token.
            loss = target_loss(row, int(ids[t + 1]), 1, f"row_{t}", trace)
            losses.append(loss)
            previous_likelihood, previous_nll = likelihood, conditional_nll
            likelihood = finite(previous_likelihood * loss["probability"], "conditional likelihood")
            conditional_nll = finite(previous_nll + loss["nll"], "conditional NLL")
            trace.add(f"transition_{t}", f"Include observed transition {t} to {t + 1}",
                      "likelihood=previousLikelihood*targetProbability; conditionalNLL=previousNLL+nll",
                      "Only after computing the causal distribution does the observed next token select a class. The first token is given, so no first-token or BOS probability is invented.",
                      dict(t=t, previousLikelihood=previous_likelihood, probability=loss["probability"], previousNLL=previous_nll, nll=loss["nll"]),
                      dict(likelihood=likelihood, conditionalNLL=conditional_nll))
    trace.add("conditional", "Finish the observed continuation conditional on the first token",
              "likelihood=product of observed transition probabilities; conditionalNLL=sum of transition NLLs",
              "At T=1 there are no transitions: the empty product is 1 and the empty sum is 0 by definition. The current next-token distribution still exists; empty data is not predictive success.",
              dict(transitionCount=transition_count), dict(likelihood=likelihood, conditionalNLL=conditional_nll))
    last = rows[-1]
    tensors = [
        *class_tensors(), *parameter_tensors(s),
        tensor("InputIDs", [T], ["Position"], ids, "Observed active prefix; the first token is given, not assigned a model probability.", "int32"),
        tensor("InputRows", [T], ["Position"], np.array([r["inputRow"] for r in rows], dtype=np.int32), "Compact a/b embedding row for each observed current token.", "int32"),
        tensor("ReceptiveStart", [T], ["Position"], np.arange(T, dtype=np.int32), "Inclusive receptive-field start; only the current position is read.", "int32"),
        tensor("ReceptiveEnd", [T], ["Position"], np.arange(T, dtype=np.int32), "Inclusive receptive-field end, equal to the current position.", "int32"),
        tensor("H", [T, 2], ["Position", "Feature"], np.stack([r["h"] for r in rows]), "Actual E row gathered from the current observed token only."),
        *distribution_tensors(rows, "Position"),
    ]
    # No zero-length Transition tensor and no fake last-row NLL for T=1.
    if transition_count > 0:
        tensors.extend([
            tensor("TargetPositions", [transition_count], ["Transition"], np.arange(1, T, dtype=np.int32), "Observed next-token position selected only after each causal distribution.", "int32"),
            tensor("TargetIDs", [transition_count], ["Transition"], np.array([r["targetID"] for r in losses], dtype=np.int32), "Observed continuation IDs x1 through x(T-1); x0 is given.", "int32"),
            tensor("TargetRows", [transition_count], ["Transition"], np.array([r["targetRow"] for r in losses], dtype=np.int32), "Compact prediction class for each observed next target.", "int32"),
            *target_tensors(losses, "Transition"),
        ])
    return trace.result(dict(contextLength=T, nextID=last["nextID"], nextProbability=last["nextProbability"],
                             conditionalNLL=conditional_nll, likelihood=likelihood, receptiveField=1), tensors)


def derive41(state):
    """Separate physical storage metadata from compact, real computed rows."""
    s = language_state(state, 41)
    trace = LanguageTrace()
    slots = np.array([s[f"s{t}"] for t in range(4)], dtype=np.int32)
    input_ids, target_ids = slots[:-1].copy(), slots[1:].copy()
    target_rows = np.empty(3, dtype=np.int32)
    requested = np.array([s[f"m{t}"] for t in range(3)], dtype=np.int32)
    padding, computed, effective = (np.empty(3, dtype=np.int32) for _ in range(3))
    positions, rows, losses = [], [], []
    trace.add("setup", "Validate four physical slots and three requested masks", "physicalSlots=4; physicalRows=3; classCount=3; receptiveField=1",
              "Non-PAD tokens form a prefix starting with a/b; optional EOS is the last non-PAD token. PAD is storage only. All thirteen parameters are validated, including unused rows.",
              s, dict(physicalSlots=4, physicalRows=3, classCount=3, receptiveField=1))
    for t in range(3):
        input_id, target_id, requested_mask = int(input_ids[t]), int(target_ids[t]), int(requested[t])
        is_padding = int(target_id == PAD)
        # The PAD sentinel controls existence; a target class never enters affine.
        row = None if is_padding else affine_distribution(s, t, input_id, f"row_{t}", trace)
        loss = None if row is None else target_loss(row, target_id, requested_mask, f"row_{t}", trace)
        target_row = -1 if loss is None else loss["targetRow"]
        is_computed, effective_mask = (0, 0) if row is None else (1, requested_mask)
        target_rows[t], padding[t], computed[t], effective[t] = target_row, is_padding, is_computed, effective_mask
        explanation = (
            "This row uses the actual observed input, even if the preceding prediction disagrees. Manual mask 0 preserves its true logits, probability and NLL, then excludes its contribution and count."
            if row is not None else
            "The target is PAD: no embedding gather, class probability or NLL is computed. targetRow=-1 is metadata, never a gather index. An EOS input in this ignored physical row needs no embedding."
        )
        trace.add(f"row_{t}_alignment", f"Physical row {t}: observed input and next target",
                  "inputID=s[t]; targetID=s[t+1]; computed=1-isPadding; effectiveMask=computed*requestedMask", explanation,
                  dict(t=t, inputID=input_id, targetID=target_id, requestedMask=requested_mask),
                  dict(targetRow=target_row, isPadding=is_padding, computed=is_computed, effectiveMask=effective_mask))
        if row is not None:
            positions.append(t)
            rows.append(row)
            losses.append(loss)
    # A zero effective count faults before allocating any nonexistent loss tensor.
    summary = reduce_loss(losses, trace)
    K = len(rows)
    tensors = [
        *class_tensors(), *parameter_tensors(s),
        tensor("Slots", [4], ["PhysicalSlot"], slots, "All four physical storage slots, including the untrimmed PAD tail.", "int32"),
        tensor("InputIDs", [3], ["PhysicalRow"], input_ids, "Physical row t reads actual slot s[t], not a previous argmax.", "int32"),
        tensor("TargetIDs", [3], ["PhysicalRow"], target_ids, "Physical row t targets s[t+1]; PAD768 remains visible storage metadata.", "int32"),
        tensor("TargetRows", [3], ["PhysicalRow"], target_rows, "Compact target class for non-PAD rows; -1 marks PAD and is never gathered.", "int32"),
        tensor("RequestedMask", [3], ["PhysicalRow"], requested, "All three learner-requested numeric 0/1 masks, before structural PAD exclusion.", "int32"),
        tensor("IsPadding", [3], ["PhysicalRow"], padding, "1 exactly when the physical row targets PAD768.", "int32"),
        tensor("Computed", [3], ["PhysicalRow"], computed, "1 for a real non-PAD target, including a manually masked row; 0 for uncomputed PAD.", "int32"),
        tensor("EffectiveMask", [3], ["PhysicalRow"], effective, "Requested mask for a computed row; zero for PAD. Both numerator and denominator use this mask.", "int32"),
        tensor("ComputedPositions", [K], ["ComputedRow"], np.array(positions, dtype=np.int32), "Explicit compact computed-row index to physical row t map; no fake PAD numeric rows.", "int32"),
        tensor("InputRows", [K], ["ComputedRow"], np.array([r["inputRow"] for r in rows], dtype=np.int32), "Compact a/b embedding rows for computed positions only.", "int32"),
        tensor("H", [K, 2], ["ComputedRow", "Feature"], np.stack([r["h"] for r in rows]), "Current observed input embeddings for computed positions only; no EOS or PAD embedding."),
        *distribution_tensors(rows, "ComputedRow"), *target_tensors(losses, "ComputedRow"),
    ]
    return trace.result(summary, tensors)


def derive42(state):
    """Direct stable NLL and its analytic weighted-mean logit derivatives."""
    s = language_state(state, 42)
    trace = LanguageTrace()
    logits = np.array([[s[f"z{t}{c}"] for c in range(3)] for t in range(3)], dtype=np.float64)
    ids = np.array([s[f"y{t}"] for t in range(3)], dtype=np.int32)
    masks = np.array([s[f"m{t}"] for t in range(3)], dtype=np.int32)
    rows, losses = [], []
    trace.add("setup", "Validate direct logits, target IDs and numeric masks", "rowCount=3; classCount=3; logits in [-40,40]; masks in {0,1}",
              "Every row is computed, even with manual mask zero. Public IDs map to three compact prediction classes; PAD is not available here.",
              s, dict(rowCount=3, classCount=3))
    for t in range(3):
        row_logits = logits[t].copy()
        trace.add(f"row_{t}_logits", f"Read all three logits for row {t}", "z=[z_t0,z_t1,z_t2]",
                  "These are editable finite scores, not probabilities. The target is consulted only after the complete probability distribution is computed.",
                  dict(t=t, z0=row_logits[0], z1=row_logits[1], z2=row_logits[2]),
                  dict(z0=row_logits[0], z1=row_logits[1], z2=row_logits[2]))
        row = distribution(row_logits, f"row_{t}", trace)
        rows.append(row)
        losses.append(target_loss(row, int(ids[t]), int(masks[t]), f"row_{t}", trace))
    summary = reduce_loss(losses, trace)
    gradient = np.empty((3, 3), dtype=np.float64)
    for t in range(3):
        for c in range(3):
            weight, target = losses[t]["weight"], losses[t]["targetRow"]
            probability = float(rows[t]["probabilities"][c])
            indicator = int(c == target)
            factor = finite(weight / summary["validCount"], "mean-gradient factor")
            difference = finite(probability - indicator, "probability minus one-hot")
            # Store positive exact zero on masked rows, not signed zero from 0*x.
            value = 0.0 if weight == 0 else finite(factor * difference, "logit gradient")
            gradient[t, c] = value
            trace.add(f"gradient_{t}_{c}", f"Mean-loss derivative for row {t}, class {c}",
                      "indicator=1(c==targetRow); factor=weight/count; difference=P-indicator; gradient=factor*difference",
                      "One-hot means 1 at the target class and 0 elsewhere. A masked row has exact zero derivatives. This analytic derivative is a calculation, not independent numerical validation or a parameter update.",
                      dict(t=t, c=c, weight=weight, validCount=summary["validCount"], probability=probability, targetRow=target),
                      dict(indicator=indicator, factor=factor, difference=difference, gradient=value))
    tensors = [
        *class_tensors(),
        tensor("TargetIDs", [3], ["Row"], ids, "Observed public target IDs for the three direct-logit rows; no PAD.", "int32"),
        tensor("TargetRows", [3], ["Row"], np.array([r["targetRow"] for r in losses], dtype=np.int32), "Public targets mapped explicitly to compact class rows 0,1,2.", "int32"),
        *distribution_tensors(rows, "Row"), *target_tensors(losses, "Row"),
        tensor("dLogits", [3, 3], ["Row", "Class"], gradient, "Analytic weighted-mean NLL derivative (weight/count)*(P-oneHot); exact zero on masked rows, no parameter update."),
    ]
    return trace.result(summary, tensors)
