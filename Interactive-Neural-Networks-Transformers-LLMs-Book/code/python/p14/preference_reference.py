"""IV57 independent scalar mechanics and adopted public helper — UNRUN.

Python floats perform every scalar operation; math supplies exactly five exp
calls and one log1p call per evaluation. NumPy only stores detached arrays.
Private operands retain the independent FIRST. Public serialization copies those
operands without repeating arithmetic or native calls. Project dependencies: none.
"""
from copy import deepcopy
import math
import re
import struct
import sys
from types import MappingProxyType

import numpy as np

RAW_KEYS = ("policyA", "policyB", "referenceA", "referenceB", "preferred", "beta")
DEFAULT_IV57 = MappingProxyType(dict(policyA=-2.0, policyB=-2.0,
                                    referenceA=-2.0, referenceB=-2.0,
                                    preferred=0, beta=1.0))


class NumericalFault(ValueError):
    """Only this known semantic fault may become an unavailable record."""

    def __init__(self, code, reason):
        super().__init__(reason)
        self.code = code


def _number(value, label):
    # Like IV55/56, finite Python integers reach domain checks before conversion.
    if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    return value


def _finite(value, label):
    _number(value, label)
    if not -sys.float_info.max <= value <= sys.float_info.max:
        raise NumericalFault("NONFINITE", f"{label} requires a finite binary64 value.")
    return float(value)


def _word(value):
    return struct.pack(">d", value)


def _computed(value, label):
    if type(value) is not float or not math.isfinite(value):
        raise NumericalFault("NONFINITE", f"{label} must be finite.")
    return value


def preference_state(value):
    """Exact plain dict, ALL six finite types, THEN domains; no partial defaults."""
    if type(value) is not dict:
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    if len(value) != 6 or any(type(key) is not str for key in value) or set(value) != set(RAW_KEYS):
        raise NumericalFault("INVALID_INPUT", "state must have exactly policyA, policyB, referenceA, referenceB, preferred, beta as own fields.")
    saved = {key: value[key] for key in RAW_KEYS}
    for key in RAW_KEYS:
        _number(saved[key], key)
    for key in RAW_KEYS[:4]:
        if not -8.0 <= saved[key] <= -1.0:
            raise NumericalFault("INVALID_INPUT", f"{key} must be between -8 and -1.")
    if saved["preferred"] not in (0, 1):
        raise NumericalFault("INVALID_INPUT", "preferred must be numeric 0 or 1.")
    if not 0.0 <= saved["beta"] <= 2.0:
        raise NumericalFault("INVALID_INPUT", "beta must be between 0 and 2.")
    return {key: int(saved[key]) if key == "preferred" else float(saved[key]) for key in RAW_KEYS}


def _numeric_record(value, label):
    if type(value) is not dict or any(type(key) is not str for key in value):
        raise NumericalFault("INVALID_INPUT", f"{label} must be a plain numeric record.")
    saved = value.copy()
    for key, number in saved.items():
        _number(number, f"{label}.{key}")
    for key, number in saved.items():
        _finite(number, f"{label}.{key}")
    return saved


class _OperandTrace:
    """Private independent FIRST frames; never included in the public helper."""

    def __init__(self):
        self.steps = []

    def add(self, identifier, inputs, outputs):
        if type(identifier) is not str or not identifier:
            raise NumericalFault("INVALID_INPUT", "trace id must be a nonempty string.")
        # Both sides clear numeric validation before any frame is appended.
        captured_inputs = _numeric_record(inputs, "trace inputs")
        captured_outputs = _numeric_record(outputs, "trace outputs")
        if len(self.steps) >= 512:
            raise NumericalFault("INVALID_INPUT", "trace cannot exceed 512 frames.")
        if any(step["id"] == identifier for step in self.steps):
            raise NumericalFault("INVALID_INPUT", "trace ids must be unique.")
        self.steps.append(deepcopy(dict(id=identifier, inputs=captured_inputs,
                                        outputs=captured_outputs)))


def _operand_trace():
    return _OperandTrace()


def _evaluate_preference_mechanics(value, trace, prefix):
    """Full scalar graph, six ACTUAL native occurrences, and detached evidence.

    A structural trusted observer needs only add(id, inputs, outputs). Observer
    and programmer exceptions propagate. FIRST frame IDs are internal names;
    the adopted public view copies this completed graph in a separate phase.
    """
    state = preference_state(value)
    if type(prefix) is not str or re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", prefix) is None:
        raise NumericalFault("INVALID_INPUT", "prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.")
    elementary, operands = [], {}

    def save(name, inputs, outputs):
        for key, number in inputs.items():
            _finite(number, f"{name} input {key}")
        for key, number in outputs.items():
            _finite(number, f"{name} output {key}")
        operands[name] = deepcopy(dict(inputs=inputs, outputs=outputs))
        trace.add(f"{prefix}_{name}", inputs, outputs)

    def native(name, kind, argument):
        suffix = dict(rawExp0="policyA_exp", rawExp1="policyB_exp", rawExp2="referenceA_exp",
                      rawExp3="referenceB_exp", stableExp="stable_exp", logPart="log1p")[name]
        identifier = f"{prefix}_{suffix}"
        argument = _finite(argument, f"{identifier} argument")
        # No native re-evaluation for display, recording, p, q, or loss.
        result = math.exp(argument) if kind == "exp" else math.log1p(argument)
        result = _finite(result, f"{identifier} value")
        elementary.append(dict(id=identifier, kind=kind, input=argument, output=result))
        save(name, dict(argument=argument), dict(value=result))
        return result

    # Four separately observed raw exps precede all pair arithmetic.
    raw_probabilities = [native(f"rawExp{i}", "exp", state[key])
                         for i, key in enumerate(RAW_KEYS[:4])]
    policy_sum = _computed(raw_probabilities[0] + raw_probabilities[1], "policy pair sum")
    save("policySum", dict(left=raw_probabilities[0], right=raw_probabilities[1]), dict(value=policy_sum))
    reference_sum = _computed(raw_probabilities[2] + raw_probabilities[3], "reference pair sum")
    save("referenceSum", dict(left=raw_probabilities[2], right=raw_probabilities[3]), dict(value=reference_sum))
    policy_rest = _computed(1.0 - policy_sum, "policy remaining mass")
    save("policyRest", dict(one=1.0, pairSum=policy_sum), dict(value=policy_rest))
    reference_rest = _computed(1.0 - reference_sum, "reference remaining mass")
    save("referenceRest", dict(one=1.0, pairSum=reference_sum), dict(value=reference_rest))

    chosen = state["preferred"]
    rejected = 1 if chosen == 0 else 0
    policy = [state["policyA"], state["policyB"]]
    reference = [state["referenceA"], state["referenceB"]]
    chosen_policy, rejected_policy = policy[chosen], policy[rejected]
    chosen_reference, rejected_reference = reference[chosen], reference[rejected]
    save("selection", dict(policyA=policy[0], policyB=policy[1],
                           referenceA=reference[0], referenceB=reference[1], preferred=chosen),
         dict(chosenPolicy=chosen_policy, rejectedPolicy=rejected_policy,
              chosenReference=chosen_reference, rejectedReference=rejected_reference))
    d_policy = _computed(chosen_policy - rejected_policy, "policy log-probability difference")
    save("dPolicy", dict(chosen=chosen_policy, rejected=rejected_policy), dict(value=d_policy))
    d_reference = _computed(chosen_reference - rejected_reference, "reference log-probability difference")
    save("dReference", dict(chosen=chosen_reference, rejected=rejected_reference), dict(value=d_reference))
    delta = _computed(d_policy - d_reference, "reference-relative difference")
    save("delta", dict(policy=d_policy, reference=d_reference), dict(value=delta))
    beta = state["beta"]
    margin = _computed(beta * delta, "relative margin")
    save("margin", dict(beta=beta, delta=delta), dict(value=margin))
    neg_margin = _computed(-margin, "negative margin")
    save("negMargin", dict(margin=margin), dict(value=neg_margin))
    abs_margin = _computed(abs(margin), "absolute margin")
    save("absMargin", dict(margin=margin), dict(value=abs_margin))
    exp_argument = _computed(-abs_margin, "stable exponential argument")
    save("expArgument", dict(absolute=abs_margin), dict(value=exp_argument))
    t = native("stableExp", "exp", exp_argument)
    denominator = _computed(1.0 + t, "stable denominator")
    save("denominator", dict(one=1.0, t=t), dict(value=denominator))
    # Both signs of margin zero take this branch; q NEVER uses 1-p.
    p_numerator, q_numerator = (1.0, t) if margin >= 0.0 else (t, 1.0)
    probability = _computed(p_numerator / denominator, "pairwise preference probability")
    save("probability", dict(margin=margin, numerator=p_numerator, denominator=denominator), dict(value=probability))
    complement = _computed(q_numerator / denominator, "direct complement probability")
    save("complement", dict(margin=margin, numerator=q_numerator, denominator=denominator), dict(value=complement))
    log_part = native("logPart", "log1p", t)
    # The first max operand ensures a positive-zero tie for either margin sign.
    positive_part = _computed(max(0.0, neg_margin), "nonnegative loss part")
    save("positivePart", dict(zero=0.0, negMargin=neg_margin), dict(value=positive_part))
    loss = _computed(positive_part + log_part, "preference loss")
    save("loss", dict(positivePart=positive_part, logPart=log_part), dict(value=loss))

    negative_beta = _computed(-beta, "negative beta")
    save("negativeBeta", dict(beta=beta), dict(value=negative_beta))
    negative_delta = _computed(-delta, "negative delta")
    save("negativeDelta", dict(delta=delta), dict(value=negative_delta))
    minus = _computed(negative_beta * complement, "chosen policy formal gradient")
    save("minus", dict(negativeBeta=negative_beta, q=complement), dict(value=minus))
    plus = _computed(beta * complement, "rejected policy formal gradient")
    save("plus", dict(beta=beta, q=complement), dict(value=plus))
    beta_formal = _computed(negative_delta * complement, "beta formal gradient")
    save("betaFormal", dict(negativeDelta=negative_delta, q=complement), dict(value=beta_formal))
    formal = ([minus, plus, plus, minus, beta_formal] if chosen == 0
              else [plus, minus, minus, plus, beta_formal])
    coordinates = ("policyA", "policyB", "referenceA", "referenceB", "beta")
    save("formalMapping", dict(preferred=chosen, minus=minus, plus=plus, betaFormal=beta_formal),
         dict(zip(coordinates, formal)))
    mask = [1, 1, 0, 0, 0]
    effective = []
    for i, coordinate in enumerate(coordinates):
        enabled = mask[i]
        selected = formal[i] if enabled else 0.0
        effective.append(selected)
        save(f"effective{i}", dict(formal=formal[i], enabled=enabled, frozenZero=0.0),
             dict(value=selected))

    # Storage only: no NumPy arithmetic, reductions, exp, or gradient machinery.
    storage = dict(rawLogProbabilities=np.array(policy + reference, dtype=np.float64).reshape((2, 2)),
                   rawProbabilities=np.array(raw_probabilities, dtype=np.float64).reshape((2, 2)),
                   pairSums=np.array([policy_sum, reference_sum], dtype=np.float64),
                   remainingMasses=np.array([policy_rest, reference_rest], dtype=np.float64),
                   formalGradient=np.array(formal, dtype=np.float64),
                   effectiveGradient=np.array(effective, dtype=np.float64),
                   mask=np.array(mask, dtype=np.int32))
    return deepcopy(dict(state=state, loss=loss, margin=margin, probability=probability,
                         complement=complement, formalGradient=formal,
                         effectiveGradient=effective, mask=mask, elementary=elementary,
                         operands=operands, storage=storage))


class PreferenceTrace:
    """Trusted structural observer; capture both numeric maps exactly once."""

    def __init__(self):
        self.steps = []
        self._ids = set()

    def add(self, identifier, label, equation, explanation, inputs, outputs):
        if type(identifier) is not str or not identifier or identifier in self._ids:
            raise NumericalFault("INVALID_INPUT", "Trace IDs must be nonempty and unique.")
        # Exact dictionaries have no getters; validate the copies that we save.
        captured_inputs = _numeric_record(inputs, f"{identifier}.inputs")
        captured_outputs = _numeric_record(outputs, f"{identifier}.outputs")
        if len(self.steps) >= 512:
            raise NumericalFault("UNSUPPORTED_SIZE", "At most 512 operations are supported.")
        frame = deepcopy(dict(id=identifier, label=label, equation=equation,
                              explanation=explanation, inputs=captured_inputs, outputs=captured_outputs))
        self.steps.append(frame)
        self._ids.add(identifier)


def preference_trace():
    return PreferenceTrace()


def _tensor(identifier, shape, axes, values, provenance, integer=False):
    """Bounded authored layouts; NumPy stores values, never computes the graph."""
    if not 1 <= len(shape) <= 4 or len(shape) != len(axes):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: name each of 1–4 axes uniquely.")
    if len(set(axes)) != len(axes) or any(type(axis) is not str or not axis for axis in axes):
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: each axis needs a unique name.")
    cells = 1
    for dimension in shape:
        if type(dimension) is not int or not 1 <= dimension <= 64:
            raise NumericalFault("UNSUPPORTED_SIZE", f"{identifier}: dimensions 1–64 and at most 4096 elements required.")
        cells *= dimension
    if cells > 4096:
        raise NumericalFault("UNSUPPORTED_SIZE", f"{identifier}: dimensions 1–64 and at most 4096 elements required.")
    if len(values) != cells:
        raise NumericalFault("SHAPE_MISMATCH", f"{identifier}: storage does not match dimensions.")
    for i, value in enumerate(values):
        _finite(value, f"{identifier}[{i}]")
    stored = np.array(values, dtype=np.int32 if integer else np.float64)
    return dict(id=identifier, shape=shape.copy(), axes=axes.copy(),
                dtype="int32" if integer else "float64", values=stored.tolist(),
                provenance=provenance, precision=0 if integer else 8)


def _public_evaluation(captured, trace, prefix):
    """Copy the retained FIRST graph into the adopted record; no math replay."""
    state, op = captured["state"], captured["operands"]
    def saved(name):
        return op[name]["outputs"]["value"]
    def add(suffix, label, equation, explanation, inputs, outputs):
        trace.add(f"{prefix}_{suffix}", label, equation, explanation, inputs, outputs)
    elementary = captured["elementary"]
    def native(index):
        leaf = elementary[index]
        exponential = leaf["kind"] == "exp"
        trace.add(leaf["id"],
                  "Evaluate this actual exponential occurrence" if exponential else "Evaluate the actual stable logarithm occurrence",
                  "value=exp(argument)" if exponential else "value=log1p(argument)",
                  "Record this call separately even when another argument is equal. Raw response probabilities and the stable loss term have distinct occurrences." if exponential else "Reuse the actual stable exponential as the argument. log1p evaluates log(1+argument) without first rounding that addition in this producer.",
                  dict(argument=leaf["input"]), dict(value=leaf["output"]))
    probabilities = [saved(f"rawExp{i}") for i in range(4)]
    for i in range(4):
        native(i)
    policy_sum, reference_sum = saved("policySum"), saved("referenceSum")
    policy_rest, reference_rest = saved("policyRest"), saved("referenceRest")
    add("masses", "Keep the probability mass outside the two authored responses",
        "policySum=policyProbabilityA+policyProbabilityB; referenceSum=referenceProbabilityA+referenceProbabilityB; policyRemaining=1-policySum; referenceRemaining=1-referenceSum",
        "These are probabilities from log-probabilities, not a softmax over A and B. Their sums are below one in the admitted range; the rest belongs to unspecified other outcomes. Do not renormalize the pair.",
        dict(policyProbabilityA=probabilities[0], policyProbabilityB=probabilities[1], referenceProbabilityA=probabilities[2], referenceProbabilityB=probabilities[3], one=1.0),
        dict(policySum=policy_sum, referenceSum=reference_sum, policyRemaining=policy_rest, referenceRemaining=reference_rest))
    selected = op["selection"]["outputs"]
    add("selection", "Use the label to select chosen and rejected log-probabilities",
        "chosenPolicy=preferred==0?policyA:policyB; rejectedPolicy=preferred==0?policyB:policyA; chosenReference=preferred==0?referenceA:referenceB; rejectedReference=preferred==0?referenceB:referenceA",
        "Label zero chooses A; label one chooses B. These are copies of the actual raw log-probabilities. The authored label is a ranking for this example, not evidence of truth or safety.",
        dict(preferred=state["preferred"], **{key: state[key] for key in RAW_KEYS[:4]}), selected.copy())
    relative = dict(dPolicy=saved("dPolicy"), dReference=saved("dReference"), delta=saved("delta"), margin=saved("margin"))
    add("relative", "Compare the policy preference against the reference preference",
        "dPolicy=chosenPolicy-rejectedPolicy; dReference=chosenReference-rejectedReference; delta=dPolicy-dReference; margin=beta*delta",
        "Each difference is in natural-log units. Delta measures the change in the labeled preference relative to the reference; beta scales that comparison. These are separate saved subtractions and one multiplication, including beta zero.",
        dict(**selected, beta=state["beta"]), relative.copy())
    stability = dict(negMargin=saved("negMargin"), absMargin=saved("absMargin"), expArgument=saved("expArgument"))
    add("stability", "Prepare one bounded exponential argument",
        "negMargin=-margin; absMargin=abs(margin); expArgument=-absMargin",
        "The stable exponential argument is between -28 and zero. At either signed margin zero, abs returns positive zero and its negation is negative zero. The same exponential will feed both probabilities and the loss.",
        dict(margin=captured["margin"]), stability.copy())
    native(4)
    t, denominator = saved("stableExp"), saved("denominator")
    add("denominator", "Add the shared stable denominator", "denominator=1+t",
        "Keep this actual rounded addition for both direct ratios. No second exponential is evaluated for a negative margin.",
        dict(one=1.0, t=t), dict(denominator=denominator))
    add("sigmoids", "Compute both logistic probabilities by direct division",
        "if margin>=0: probability=1/denominator; complement=t/denominator; else: probability=t/denominator; complement=1/denominator",
        "Probability is sigmoid(margin), not the raw policy probability of the chosen response. Complement is sigmoid(-margin), computed directly rather than by subtracting probability from one. Either signed zero uses the nonnegative branch.",
        dict(margin=captured["margin"], t=t, denominator=denominator, one=1.0),
        dict(probability=captured["probability"], complement=captured["complement"]))
    native(5)
    log_part, positive_part = saved("logPart"), saved("positivePart")
    add("loss", "Add the two stable parts of the pairwise logistic loss", "positivePart=max(+0,negMargin); loss=positivePart+logPart",
        "This equals log(1+exp(-margin)) in real arithmetic. The maximum chooses positive zero at either zero tie. There is one pair, no hidden batch average and no optimizer update.",
        dict(positiveZero=0.0, negMargin=stability["negMargin"], logPart=log_part), dict(positivePart=positive_part, loss=captured["loss"]))
    products = {key: saved(key) for key in ("negativeBeta", "negativeDelta", "minus", "plus", "betaFormal")}
    add("gradient_products", "Apply the chain rule to the saved direct complement",
        "negativeBeta=-beta; negativeDelta=-delta; minus=negativeBeta*complement; plus=beta*complement; betaFormal=negativeDelta*complement",
        "The real derivative of loss with respect to margin is -complement. Compute both signed beta products separately and retain beta sensitivity even when beta is frozen or zero. These are rounded evaluations of real partial derivatives, not derivatives of rounding.",
        dict(beta=state["beta"], delta=relative["delta"], complement=captured["complement"]), products.copy())
    add("formal", "Map all five formal partials back to raw coordinate order",
        "preferred==0?[minus,plus,plus,minus,betaFormal]:[plus,minus,minus,plus,betaFormal]",
        "Coordinate order is policyA, policyB, referenceA, referenceB, beta. Reference derivatives copy the actual opposite policy products. Preferred is discrete and has no derivative; holding the other inputs fixed still defines formal reference and beta sensitivities.",
        dict(preferred=state["preferred"], minus=products["minus"], plus=products["plus"], betaFormal=products["betaFormal"]),
        op["formalMapping"]["outputs"].copy())
    mask_inputs, mask_outputs = dict(positiveZero=0.0), {}
    for i in range(5):
        mask_inputs[f"formal{i}"] = captured["formalGradient"][i]
        mask_inputs[f"enabled{i}"] = captured["mask"][i]
        mask_outputs[f"effective{i}"] = captured["effectiveGradient"][i]
    add("mask", "Select policy sensitivities and explicit frozen positive zeros", "effective_i=enabled_i==1?formal_i:+0; mask=[1,1,0,0,0]",
        "Enabled policy entries copy their formal words, including signed zeros. Frozen reference and beta entries are explicit positive zeros, not products with zero. Freezing does not reset reference scores, erase formal derivatives or perform an update.",
        mask_inputs, mask_outputs)
    def table(suffix, shape, axes, values, provenance, integer=False):
        return _tensor(f"{prefix}_{suffix}", shape, axes, values, provenance, integer)
    tensors = [
        table("Raw", [6], ["RawField"], list(state.values()), "Actual raw fields policyA,policyB,referenceA,referenceB,preferred,beta; preferred is an integer VALUE selector, all other entries preserve floating WORDs."),
        table("Probabilities", [2, 2], ["Model", "Response"], probabilities, "Actual four native raw exp results in policy then reference, A then B order; no pair renormalization."),
        table("Masses", [2, 2], ["Model", "MassField"], [policy_sum, policy_rest, reference_sum, reference_rest], "Actual saved pair sum and remaining mass for policy then reference; remaining=1-sum from each actual sum."),
        table("Selected", [2, 2], ["Model", "PreferenceRole"], list(selected.values()), "Exact chosen then rejected raw log-probability copies, policy then reference; selection uses the discrete authored label."),
        table("Relative", [4], ["RelativeField"], list(relative.values()), "Actual saved dPolicy,dReference,delta,margin in dependency order; margin=beta*delta even for signed-zero beta."),
        table("Stable", [10], ["StableField"], [*stability.values(), t, denominator, captured["probability"], captured["complement"], log_part, positive_part, captured["loss"]], "Actual negMargin,absMargin,expArgument,t,denominator,probability,complement,logPart,positivePart,loss; one shared stable exp and one log1p."),
        table("GradientProducts", [5], ["GradientProductField"], list(products.values()), "Actual saved negativeBeta,negativeDelta,minus,plus,betaFormal; reference formal partials later copy the actual plus/minus words."),
        table("FormalGradient", [5], ["Coordinate"], captured["formalGradient"], "Actual five formal partials in policyA,policyB,referenceA,referenceB,beta order, including signed-zero words and frozen-coordinate sensitivities."),
        table("EffectiveGradient", [5], ["Coordinate"], captured["effectiveGradient"], "Actual selected formal policy copies followed by three explicit floating positive zeros; no optimizer or parameter update is performed."),
        table("Mask", [5], ["Coordinate"], captured["mask"], "Actual selectors [1,1,0,0,0] in policyA,policyB,referenceA,referenceB,beta order; all entries are integer VALUE roles.", True),
        table("Elementary", [6, 2], ["NativeCall", "NativeField"], [number for leaf in elementary for number in (leaf["input"], leaf["output"])], "Actual native argument and returned value for each distinct raw policyA,policyB,referenceA,referenceB exp, then stable exp and log1p occurrence; IDs and kinds accompany this table in root texts."),
    ]
    return deepcopy(dict(state=state, loss=captured["loss"], margin=captured["margin"],
                         probability=captured["probability"], complement=captured["complement"],
                         formalGradient=captured["formalGradient"], effectiveGradient=captured["effectiveGradient"],
                         mask=captured["mask"], elementary=elementary, tensors=tensors))


def evaluate_preference(value, trace, prefix):
    """Public ten-field helper; caller supplies a trusted six-argument observer.

    Complete independent scalar capture precedes public serialization. Only the
    private graph owns arithmetic/native calls; serialization copies its words.
    """
    captured = _evaluate_preference_mechanics(value, _operand_trace(), prefix)
    return _public_evaluation(captured, trace, prefix)
