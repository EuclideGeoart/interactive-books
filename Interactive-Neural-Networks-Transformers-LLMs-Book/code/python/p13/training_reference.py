"""IV52 readout-only training mechanics; SOURCE ONLY, execution deferred.

Real NumPy storage, scalar-ordered products and sums. The fixed encoder is the
accepted old tiny decoder, not a reimplementation or a packed-mask simulator.
Public helpers accept numerical operands, not proof of encoder provenance; the
chapter wrapper must retain the actual old forward that supplied each Y row.
No import, ordinary query or helper invokes a self-check.
"""
import importlib.util
import math
from pathlib import Path
from types import MappingProxyType
import numpy as np

_ROOT = Path(__file__).resolve().parents[1]


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load canonical source: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_packing = _load("_iv52_packing", _ROOT / "p13" / "packing_reference.py")
_tiny = _load("_iv52_tiny", _ROOT / "p10" / "tiny_reference.py")
_choice = _load("_iv52_choice", _ROOT / "p11" / "choice_reference.py")
NumericalFault = _packing.NumericalFault
KNOWN_FAULTS = (NumericalFault, *_tiny._DEPENDENCY_FAULTS, _choice.NumericalFault)
ALL_IDS = (97, 98, 512, 256, 257)
PARAMETER_KEYS = tuple(f"u{d}{c}" for d in range(2) for c in range(5)) + tuple(f"b{c}" for c in range(5))
DEFAULT_IV52 = MappingProxyType(dict(
    docA="a", docB="b", merges=0, batchSize=2,
    u00=1, u01=0, u02=0, u03=0, u04=0,
    u10=0, u11=1, u12=0, u13=0, u14=0,
    b0=0, b1=0, b2=0, b3=0, b4=0,
    eta=0.1, optimizer=0, beta1=0.9, beta2=0.999, epsilon=1e-8,
    mA0=1, mA1=1, mB0=1, mB1=1,
))


def _numeric(value, label):
    """Finite derived binary64 numbers; initial editor bounds are separate."""
    if type(value) not in (int, float):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    if type(value) is int and abs(value) > int(float.fromhex("0x1.fffffffffffffp+1023")):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    result = float(value)
    if not math.isfinite(result):
        raise NumericalFault("NONFINITE", f"{label} must be an actual finite number.")
    return result


def finite(value, label):
    """Derived arithmetic follows the shared finite-result fault literal."""
    try:
        return _numeric(value, label)
    except NumericalFault as error:
        raise NumericalFault("NONFINITE", f"{label} must be finite.") from error


def training_state(state):
    """Exact raw28: names, both string types, all26 numerics, then tokenization.

    Exact built-in dict avoids invoking subclass accessors. Domain comparisons
    precede float conversion so arbitrary-precision finite ints fail domain.
    """
    if type(state) is not dict:
        raise NumericalFault("INVALID_INPUT", "state must be a plain object.")
    if any(type(key) is not str for key in state) or set(state) != set(DEFAULT_IV52):
        raise NumericalFault("INVALID_INPUT", "state must have exactly " + ", ".join(DEFAULT_IV52) + " as own fields.")
    for key in ("docA", "docB"):
        if type(state[key]) is not str:
            raise NumericalFault("INVALID_INPUT", f"{key} must be an actual string, without coercion.")
    checked = dict(docA=state["docA"], docB=state["docB"])
    for key in tuple(DEFAULT_IV52)[2:]:
        value = state[key]
        if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
            raise NumericalFault("NONFINITE", f"{key} must be an actual finite number.")
        if key == "merges":
            valid, reason = value in (0, 1, 2), "merges must be an integer from 0 to 2."
        elif key == "batchSize":
            valid, reason = value in (1, 2), "batchSize must be 1 or 2."
        elif key in PARAMETER_KEYS[:10]:
            valid, reason = -2 <= value <= 2, f"{key} must be between -2 and 2."
        elif key in PARAMETER_KEYS[10:]:
            valid, reason = -4 <= value <= 4, f"{key} must be between -4 and 4."
        elif key == "eta":
            valid, reason = 0 <= value <= 1, "eta must be between 0 and 1."
        elif key == "optimizer":
            valid, reason = value in (0, 1), "optimizer must be numeric 0 or 1."
        elif key in ("beta1", "beta2"):
            valid, reason = 0 <= value < 1, f"{key} must be at least 0 and less than 1."
        elif key == "epsilon":
            valid, reason = 1e-8 <= value <= 1, "epsilon must be between 1e-8 and 1."
        else:
            valid, reason = value in (0, 1), f"{key} must be numeric 0 or 1."
        if not valid:
            raise NumericalFault("INVALID_INPUT", reason)
        checked[key] = int(value) if key in ("merges", "batchSize", "optimizer", "mA0", "mA1", "mB0", "mB1") else float(value)
    return checked


def tokenize_training_documents(state):
    """Raw28 first, then TWO actual accepted EOS-off records plus explicit EOS.

    The full ten-field IV51 configuration is derived explicitly. No packing
    grid is evaluated; old tokenize_documents itself appends each EOS once.
    """
    checked = training_state(state)
    configuration = dict(docA=checked["docA"], docB=checked["docB"], merges=checked["merges"],
                         blockSize=6, isolate=1, m0=1, m1=1, m2=1, m3=1, m4=1)
    tokenized = _packing.tokenize_documents(configuration)
    return dict(state=checked, packingConfiguration=configuration,
                docA=tokenized["docA"], docB=tokenized["docB"])


class TrainingTrace:
    """Six-field scalar snapshots, with every actual grouped operand retained."""
    def __init__(self):
        self.steps = []

    def add(self, identifier, label, equation, explanation, inputs, outputs):
        if len(self.steps) >= 512:
            raise NumericalFault("UNSUPPORTED_SIZE", "At most 512 trace steps are supported.")
        self.steps.append(dict(id=identifier, label=label, equation=equation, explanation=explanation,
                               inputs={key: finite(value, key) for key, value in inputs.items()},
                               outputs={key: finite(value, key) for key, value in outputs.items()}))


def _prefix(prefix):
    if type(prefix) is not str or not prefix:
        raise NumericalFault("INVALID_INPUT", "prefix must be an actual nonempty string.")


def _object(value, names, label):
    if type(value) is not dict:
        raise NumericalFault("INVALID_INPUT", f"{label} must be a plain object.")
    if any(type(key) is not str for key in value) or set(value) != set(names):
        raise NumericalFault("INVALID_INPUT", f"{label} must have exactly {', '.join(names)} as own fields.")
    return {key: value[key] for key in names}


def _dense(value, minimum, maximum, label):
    if type(value) is not list:
        raise NumericalFault("INVALID_INPUT", f"{label} must be a dense ordinary array.")
    if not minimum <= len(value) <= maximum:
        size = str(minimum) if minimum == maximum else f"{minimum} to {maximum}"
        raise NumericalFault("SHAPE_MISMATCH", f"{label} requires {size} entries.")
    return value[:]


def _vector(value, minimum, maximum, label):
    return [_numeric(entry, f"{label}[{i}]") for i, entry in enumerate(_dense(value, minimum, maximum, label))]


def _classes(value):
    ids = _vector(value, 3, 5, "classIDs")
    if ids != list(ALL_IDS[:len(ids)]):
        raise NumericalFault("INVALID_INPUT", "classIDs must be the declared compact model prefix.")
    return [int(identifier) for identifier in ids]


def old_forward_prose(step):
    """Adopt complete TS tiny/component/head/FFN literals on new IV52 copies only."""
    identifier, x = step["id"], step["inputs"]
    if identifier.startswith(("ln1_", "ln2_")):
        stem = identifier.removesuffix("_statistics") if identifier.endswith("_statistics") else identifier.rsplit("_feature_", 1)[0]
        if identifier.endswith("_statistics"):
            return (f"{stem}: feature-only mean and population variance",
                    "sum=x0+x1; mean=sum/2; centered=x-mean; squareSum=centered0²+centered1²; variance=squareSum/2; denominator=sqrt(variance+epsilon)",
                    "Only these two features contribute. Epsilon is inside the square root; no batch or token statistics are mixed.")
        return (f"{stem}: affine feature {int(x['d'])}",
                "normalized=source/denominator; scaled=gamma*normalized; value=scaled+beta",
                "The source is the saved centered feature. Gamma and beta may change output mean and variance.")
    if identifier == "heads_setup":
        return ("Validate every scalar slot, then select active dimensions", "D=2; X[B,T,2]; WQ,WK[2,H*Dk]; WV[2,H*Dv]",
                "All inactive fields remain finite and bounded. Parameter names identify input d, head h and feature f, so changing width never relabels a head’s weights.")
    if identifier.startswith("heads_project_"):
        role = identifier.split("_")[2]
        return (f"{role}[{int(x['b'])},{int(x['t'])},head {int(x['h'])},feature {int(x['f'])}]: both input contributions",
                "product0=x0*w0; product1=x1*w1; value=product0+product1",
                "One token row times the packed column h*F+f, keeping both input-feature rows. Weights are hand-set; no bias, activation or learning is hidden.")
    if identifier.startswith("heads_reshape_"):
        role = identifier.split("_")[2]
        return (f"{role}: reshape the packed feature axis", "[B,T,H*F] → [B,T,H,F]; feature=h*F+f",
                "Reshaping preserves every flat value and its order. H counts attention heads; F counts features within each head. No projection feature is dropped.")
    if identifier.startswith("heads_permute_"):
        role = identifier.split("_")[2]
        b, t, h, f = (int(x[key]) for key in ("b", "t", "h", "f"))
        return (f"{role}: copy [{b},{t},{h},{f}] to [{b},{h},{t},{f}]", "axes [0,2,1,3]; destination[b,h,t,f]=source[b,t,h,f]",
                "Moving the head axis is a declared permutation, separate from reshape. The recorded offsets are actual row-major flat indices; this indexed value is copied unchanged.")
    if identifier.startswith("heads_score_"):
        return (f"Batch {int(x['b'])}, head {int(x['h'])}: query {int(x['i'])} against key {int(x['j'])}",
                "product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)",
                "Matching features are multiplied inside this batch and head only. Dk, not H or T or Dv, supplies the scaling width. Signed scores are not probabilities.")
    if identifier.startswith("heads_row_"):
        return (f"Batch {int(x['b'])}, head {int(x['h'])}, query {int(x['i'])}: key-axis stable softmax",
                "logit_j=score_j+shift; max=max(allowed logits); term_j=allowed_j?exp(logit_j-max):0; denominator=sum_j term_j; p_j=term_j/denominator",
                "Each head has its own probabilities. Key validity is shared across batches and heads; queries remain. Forbidden terms are exactly zero, without an infinity sentinel or invented shifted value. Allowed terms can underflow; a large common shift can change low bits.")
    if identifier.startswith("heads_head_mix_"):
        return (f"OHeads[{int(x['b'])},{int(x['h'])},{int(x['i'])},{int(x['f'])}]: this head’s weighted values",
                "product_j=p_j*v_j; running starts at 0; running_j=previous+product_j; value=last running sum",
                "Use the real probability row and values in the same head and batch. Compute each product, then immediately accumulate in ascending key order, including actual zero times V for forbidden keys. No averaging across heads or extra division.")
    if identifier.startswith("heads_concat_"):
        return (f"Join head {int(x['h'])}, feature {int(x['f'])} into C[{int(x['b'])},{int(x['t'])},{int(x['concatFeature'])}]",
                "C[b,t,h*Dv+f]=OHeads[b,h,t,f]",
                "Copy one actual head output unchanged. Concatenate in head order then within-head feature order; never average heads or mix batches.")
    if identifier.startswith("heads_output_"):
        return (f"Y[{int(x['b'])},{int(x['t'])},{int(x['d'])}]: explicit output projection",
                "product_c=C_c*WO[c,d]; running starts at 0; running_c=previous+product_c; Y=last running sum",
                "WO rows preserve named head/feature identity when Dv changes. Every joined feature contributes one recorded product and running sum. Y may be signed; no output softmax, bias, residual, dropout or normalization is added.")
    if identifier.startswith("ffn_hidden_"):
        return (f"Hidden affine [{int(x['b'])},{int(x['t'])},{int(x['m'])}]",
                "product0=x0*w0; product1=x1*w1; sum=product0+product1; preactivation=sum+bias",
                "The same W1 and b1 apply separately to each token. Add bias after the two input products; no token sum occurs.")
    if identifier.startswith("ffn_relu_"):
        return (f"ReLU [{int(x['b'])},{int(x['t'])},{int(x['m'])}]", "activation=max(0,preactivation)",
                "ReLU means rectified linear unit: keep a positive value and replace a nonpositive value with zero, including zero itself.")
    if identifier.startswith("ffn_output_"):
        return (f"FFN output [{int(x['b'])},{int(x['t'])},{int(x['d'])}]",
                "product_m=h_m*w_m; running starts at 0; running_m=previous+product_m; sum=running2; value=sum+bias",
                "Multiply then immediately accumulate hidden features in ascending order 0,1,2. Add b2 last. Output may be signed; there is no softmax or residual inside the FFN.")
    if identifier.startswith("input_"):
        return (f"Gather observed token at position {int(x['t'])}", "inputRow=compactRow(inputID); X[0,t,:]=E[inputRow,:]",
                "EOS is an ordinary available embedding row in this numeric kernel. There is no implicit stop rule or target lookup.")
    if identifier.startswith("rope_"):
        role = identifier.split("_")[1]
        return (f"Rotate {role} pair at absolute position {int(x['t'])}",
                "frequency=10000^0; angle=t*frequency; cos=cos(angle); sin=sin(angle); rotated0=x0*cos-x1*sin; rotated1=x0*sin+x1*cos",
                "The only adjacent feature pair has frequency1 and angle t radians. Q and K rotate; V keeps its original projection. Every product and both final coordinates are saved.")
    if identifier.startswith("residual1_"):
        return (f"First residual position {int(x['t'])}, feature {int(x['d'])}", "value=X+AttentionOutput",
                "Add identical named [B,T,D] shapes without broadcasting. The shortcut carries the original embedding.")
    if identifier.startswith("residual2_"):
        return (f"Second residual position {int(x['t'])}, feature {int(x['d'])}", "value=R1+F",
                "The FFN applies to each token separately; the real third hidden coordinate is computed with zero weights.")
    if identifier.startswith("readout_"):
        return (f"Readout position {int(x['t'])}, class {int(x['c'])}",
                "product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias",
                "Final decoder features multiply only the active class columns. Bias is added last; targets are not operands.")
    if identifier.startswith("class_"):
        t, kind = int(identifier.split("_")[1]), identifier.split("_")[2]
        if kind == "max":
            return (f"Position {t}: active class maximum", "max=max(active logits)",
                    "The maximum stabilizes exponentiation; every active class participates before the target is selected.")
        if kind == "exp":
            return (f"Position {t}: exponentiate class {int(x['c'])}", "shifted=logit-max; term=exp(shifted)",
                    "At least one term is exp(0)=1. No probability is clipped or rounded for this calculation.")
        if kind == "normalize":
            return (f"Position {t}: class denominator and logsumexp", "running starts at 0; running_c=previous+term_c; S=last running; logS=ln(S); LSE=max+logS",
                    "Terms accumulate left to right in compact class order. NLL later uses the factored max-minus-target form, not subtraction of a rounded LSE.")
        if kind == "probability":
            return (f"Position {t}: normalize class {int(x['c'])}", "probability=term/S",
                    "This is the stored binary64 probability for a real active class, before display formatting.")
        if kind == "argmax":
            return (f"Position {t}: computed-logit winner", "argmax computed logits; exact ties choose smallest compact class",
                    "Stored probabilities can appear tied even for different computed logits. This prediction is inspected, never fed back into teacher forcing.")
    raise AssertionError(f"Undeclared IV52 old-forward metadata family: {identifier}")


def finite_readout(y, theta, class_ids, trace, prefix):
    """Actual [2] feature row, [15] finite-derived readout, active classes3..5.

    Numeric coherence precondition: y is the actual fixed encoder row. Finite
    arrays do not certify origin. Return the full old direct_distribution record.
    """
    _prefix(prefix)
    features, weights = _vector(y, 2, 2, "y"), _vector(theta, 15, 15, "theta")
    ids = _classes(class_ids)
    Y, W = np.array(features, dtype=np.float64), np.array(weights, dtype=np.float64)
    logits = np.empty(len(ids), dtype=np.float64)
    for c in range(len(ids)):
        y0, y1, u0, u1, bias = float(Y[0]), float(Y[1]), float(W[c]), float(W[5+c]), float(W[10+c])
        product0, product1 = finite(y0 * u0, "readout product0"), finite(y1 * u1, "readout product1")
        summed = finite(product0 + product1, "readout sum")
        logit = finite(summed + bias, "readout logit")
        logits[c] = logit
        trace.add(f"{prefix}_readout_{c}", f"Updated readout class {c}",
                  "product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias",
                  "Two fixed-feature products in feature order, then bias last. Derived finite weights have no initial-editor bounds.",
                  dict(c=c, y0=y0, u0=u0, y1=y1, u1=u1, bias=bias),
                  dict(product0=product0, product1=product1, sum=summed, logit=logit))
    return _choice.direct_distribution(logits, ids, trace, f"{prefix}_class")


def readout_gradients(rows, class_ids, trace, prefix):
    """Rows: exact dict(y,probabilities,targetID,mask), in A/B-position order.

    Coherence precondition: each distribution belongs to this y and the same
    initial readout/classes. Bounds cannot prove normalization or model origin.
    NumPy holds the real [R,5] derivatives and [15] contractions; scalar floats
    perform each ordered subtraction, product, division and immediate addition.
    """
    _prefix(prefix)
    ids = _classes(class_ids)
    captured = [_object(row, ("y", "probabilities", "targetID", "mask"), f"rows[{r}]")
                for r, row in enumerate(_dense(rows, 1, 4, "rows"))]
    checked = []
    for r, row in enumerate(captured):
        y = _vector(row["y"], 2, 2, f"rows[{r}].y")
        probabilities = _vector(row["probabilities"], len(ids), len(ids), f"rows[{r}].probabilities")
        target_id = _numeric(row["targetID"], f"rows[{r}].targetID")
        mask = _numeric(row["mask"], f"rows[{r}].mask")
        if target_id not in ids:
            raise NumericalFault("INVALID_INPUT", f"rows[{r}].targetID must be an active class ID.")
        if mask not in (0, 1):
            raise NumericalFault("INVALID_INPUT", f"rows[{r}].mask must be numeric 0 or 1.")
        if any(p < 0 or p > 1 for p in probabilities) or not any(p > 0 for p in probabilities):
            raise NumericalFault("INVALID_INPUT", f"rows[{r}].probabilities must be nonnegative probabilities at most 1 with at least one positive entry.")
        checked.append(dict(y=y, probabilities=probabilities, targetID=target_id,
                            targetRow=ids.index(target_id), mask=mask))
    n, count_inputs, count_outputs = 0, {}, {}
    for r, row in enumerate(checked):
        count_inputs[f"mask{r}"] = row["mask"]
        n += row["mask"]
        count_outputs[f"running{r}"] = n
    if n == 0:
        raise NumericalFault("UNAVAILABLE", "No selected real target has mask 1; the masked mean is undefined.")
    trace.add(f"{prefix}_count", "Count included gradient rows", "N starts at 0; running_r=previous+mask_r",
              "Only actual rows, in document then position order, contribute. This repeats the wrapper count on the supplied gradient operands.",
              count_inputs, {**count_outputs, "validTargets": n})
    row_gradients = np.zeros((len(checked), 5), dtype=np.float64)
    for r, row in enumerate(checked):
        inputs = dict(r=r, targetID=row["targetID"], targetRow=row["targetRow"], mask=row["mask"], validTargets=n)
        outputs = {}
        for c in range(5):
            outputs[f"active{c}"] = int(c < len(ids))
            if c < len(ids):
                probability, indicator = row["probabilities"][c], int(c == row["targetRow"])
                difference = finite(probability - indicator, "probability minus indicator")
                masked = finite(row["mask"] * difference, "masked difference")
                gradient = finite(masked / n, "mean logit gradient")
                inputs.update({f"probability{c}": probability, f"indicator{c}": indicator})
                outputs.update({f"difference{c}": difference, f"masked{c}": masked, f"gradient{c}": gradient})
            else:
                gradient = 0.0
                outputs[f"gradient{c}"] = gradient
            row_gradients[r, c] = gradient
        trace.add(f"{prefix}_row_{r}", f"All five logit derivatives for row {r}",
                  "active: difference=P-indicator; masked=mask*difference; gradient=masked/N; inactive: gradient=0",
                  "Every active class operand and result is retained. Inactive slots have structural zero derivatives without invented probabilities.", inputs, outputs)
    gradient_array = np.empty(15, dtype=np.float64)
    for k in range(15):
        c, d = k % 5, k // 5 if k < 10 else -1
        inputs, outputs, running = dict(k=k, c=c, d=d, active=int(c < len(ids))), {}, 0.0
        for r, row in enumerate(checked):
            g = float(row_gradients[r, c])
            inputs[f"g{r}"] = g
            if d >= 0:
                feature = row["y"][d]
                product = finite(feature * g, "parameter gradient product")
                inputs[f"y{r}"] = feature
                running = finite(running + product, "parameter gradient sum")
                outputs[f"product{r}"] = product
            else:
                running = finite(running + g, "bias gradient sum")
            outputs[f"running{r}"] = running
        gradient_array[k] = running
        trace.add(f"{prefix}_parameter_{k}", f"Derivative {PARAMETER_KEYS[k]}",
                  "product_r=Y[r,d]*g[r,c]; running starts at 0; running_r=previous+product_r" if d >= 0 else "running starts at 0; running_r=previous+g[r,c]",
                  "Immediately accumulate in document then position order. All fifteen parameters remain present, including inactive structural zeros.",
                  inputs, {**outputs, "gradient": running})
    return dict(validTargets=n, rowGradients=row_gradients.reshape(-1).tolist(),
                dU=gradient_array[:10].tolist(), db=gradient_array[10:].tolist(), gradient=gradient_array.tolist())


def optimizer_update(state, gradient, config, trace, prefix):
    """Detached finite-derived SGD/Adam state; exact state/config dictionaries.

    All15 new coordinates use the same old operands. No initial-editor bounds
    are applied to theta. IV52 supplies zero m/v/counters, and this pure helper
    validates explicit moment/counter inputs for later bounded callers.
    """
    _prefix(prefix)
    raw = _object(state, ("theta", "m", "v", "tAdam", "completedUpdates"), "optimizerState")
    cfg = _object(config, ("eta", "optimizer", "beta1", "beta2", "epsilon"), "optimizerConfig")
    theta, m, v, g = (_vector(value, 15, 15, label) for value, label in
                      ((raw["theta"], "theta"), (raw["m"], "m"), (raw["v"], "v"), (gradient, "gradient")))
    counters = {}
    for key in ("tAdam", "completedUpdates"):
        value = raw[key]
        if type(value) not in (int, float) or (type(value) is float and not math.isfinite(value)):
            raise NumericalFault("NONFINITE", f"{key} must be an actual finite number.")
    for key in ("tAdam", "completedUpdates"):
        value = raw[key]
        if value < 0 or value >= 9007199254740991 or int(value) != value:
            raise NumericalFault("INVALID_INPUT", f"{key} must be a nonnegative safe counter with room for one update.")
        counters[key] = int(value)
    t_adam, completed = counters["tAdam"], counters["completedUpdates"]
    if t_adam > completed:
        raise NumericalFault("INVALID_INPUT", "tAdam cannot exceed completedUpdates.")
    if any(value < 0 for value in v):
        raise NumericalFault("INVALID_INPUT", "Every second moment v must be nonnegative.")
    if t_adam == 0 and (any(m) or any(v)):
        raise NumericalFault("INVALID_INPUT", "Zero Adam steps require zero m and v.")
    # Reuse the raw26 domain order without applying raw weight bounds to theta.
    validated = training_state({**DEFAULT_IV52, **cfg})
    eta, optimizer, beta1, beta2, epsilon = (validated[key] for key in cfg)
    if optimizer == 0 and (t_adam != 0 or any(m) or any(v)):
        raise NumericalFault("INVALID_INPUT", "SGD requires unused zero Adam moments and tAdam=0.")
    completed_new, t_new = completed + 1, t_adam + 1 if optimizer == 1 else 0
    setup_inputs = dict(eta=eta, optimizer=optimizer, beta1=beta1, beta2=beta2, epsilon=epsilon,
                        tAdam=t_adam, completedUpdates=completed)
    setup_outputs = dict(completedNew=completed_new, tNew=t_new)
    one_minus_beta1, one_minus_beta2, correction1, correction2 = 0.0, 0.0, 1.0, 1.0
    if optimizer == 1:
        one_minus_beta1, one_minus_beta2 = finite(1 - beta1, "one minus beta1"), finite(1 - beta2, "one minus beta2")
        power1, power2 = finite(beta1 ** t_new, "beta1 power"), finite(beta2 ** t_new, "beta2 power")
        correction1, correction2 = finite(1 - power1, "first bias correction"), finite(1 - power2, "second bias correction")
        if not (correction1 > 0 and correction2 > 0):
            raise NumericalFault("UNAVAILABLE", "Adam bias corrections must be positive.")
        setup_outputs.update(oneMinusBeta1=one_minus_beta1, oneMinusBeta2=one_minus_beta2,
                             power1=power1, power2=power2, correction1=correction1, correction2=correction2)
    trace.add(f"{prefix}_setup", "Compute the common optimizer arithmetic once",
              "completedNew=completedUpdates+1; tNew=tAdam+1; oneMinusBeta=1-beta; power=beta**tNew; correction=1-power" if optimizer == 1 else "completedNew=completedUpdates+1; tNew=0",
              "Global completed updates and Adam-only steps are distinct. Every coordinate below uses the same old state and gradient.", setup_inputs, setup_outputs)
    next_theta, next_m, next_v = (np.empty(15, dtype=np.float64) for _ in range(3))
    for k in range(15):
        inputs = dict(k=k, theta=theta[k], gradient=g[k], eta=eta, mOld=m[k], vOld=v[k])
        outputs, m_new, v_new = {}, 0.0, 0.0
        if optimizer == 1:
            inputs.update(beta1=beta1, beta2=beta2, oneMinusBeta1=one_minus_beta1,
                          oneMinusBeta2=one_minus_beta2, correction1=correction1, correction2=correction2, epsilon=epsilon, tNew=t_new)
            m_decay, m_product = finite(beta1 * m[k], "m decay"), finite(one_minus_beta1 * g[k], "m gradient product")
            m_new = finite(m_decay + m_product, "new first moment")
            square = finite(g[k] * g[k], "gradient square")
            v_decay, v_product = finite(beta2 * v[k], "v decay"), finite(one_minus_beta2 * square, "v gradient product")
            v_new = finite(v_decay + v_product, "new second moment")
            m_hat, v_hat = finite(m_new / correction1, "corrected first moment"), finite(v_new / correction2, "corrected second moment")
            root = finite(math.sqrt(v_hat), "Adam square root")
            denominator = finite(root + epsilon, "Adam denominator")
            normalized = finite(m_hat / denominator, "normalized Adam gradient")
            delta = finite(eta * normalized, "Adam delta")
            outputs.update(mDecay=m_decay, mProduct=m_product, mNew=m_new, square=square,
                           vDecay=v_decay, vProduct=v_product, vNew=v_new, mHat=m_hat, vHat=v_hat,
                           root=root, denominator=denominator, normalized=normalized)
        else:
            delta = finite(eta * g[k], "SGD delta")
        theta_new = finite(theta[k] - delta, "updated parameter")
        outputs.update(mNew=m_new, vNew=v_new, delta=delta, thetaNew=theta_new)
        next_theta[k], next_m[k], next_v[k] = theta_new, m_new, v_new
        trace.add(f"{prefix}_parameter_{k}", f"Simultaneously update {PARAMETER_KEYS[k]}",
                  "mDecay=beta1*mOld; mProduct=(1-beta1)*g; mNew=mDecay+mProduct; square=g*g; vDecay=beta2*vOld; vProduct=(1-beta2)*square; vNew=vDecay+vProduct; mHat=mNew/correction1; vHat=vNew/correction2; root=sqrt(vHat); denominator=root+epsilon; normalized=mHat/denominator; delta=eta*normalized; thetaNew=theta-delta" if optimizer == 1 else "delta=eta*g; thetaNew=theta-delta; mNew=vNew=0",
                  "The old arrays are never mutated. A complete new state is published only after every finite calculation succeeds; epsilon is outside sqrt.", inputs, outputs)
    return dict(theta=next_theta.tolist(), m=next_m.tolist(), v=next_v.tolist(),
                tAdam=t_new, completedUpdates=completed_new)


def source_self_check():
    """DEFERRED explicit local leaf; never calls another source's check leaf."""
    assert __debug__, "Deferred checks require assertions enabled."
    # Literal public metadata regressions: all 24 branches, independent of inherited prose.
    prose_cases = (
        ("ln1_1_statistics", "ln1_1: feature-only mean and population variance",
         "sum=x0+x1; mean=sum/2; centered=x-mean; squareSum=centered0²+centered1²; variance=squareSum/2; denominator=sqrt(variance+epsilon)",
         "Only these two features contribute. Epsilon is inside the square root; no batch or token statistics are mixed."),
        ("ln2_1_feature_1", "ln2_1: affine feature 1",
         "normalized=source/denominator; scaled=gamma*normalized; value=scaled+beta",
         "The source is the saved centered feature. Gamma and beta may change output mean and variance."),
        ("heads_setup", "Validate every scalar slot, then select active dimensions", "D=2; X[B,T,2]; WQ,WK[2,H*Dk]; WV[2,H*Dv]",
         "All inactive fields remain finite and bounded. Parameter names identify input d, head h and feature f, so changing width never relabels a head’s weights."),
        ("heads_project_K_0_1_0_1", "K[0,1,head 0,feature 1]: both input contributions", "product0=x0*w0; product1=x1*w1; value=product0+product1",
         "One token row times the packed column h*F+f, keeping both input-feature rows. Weights are hand-set; no bias, activation or learning is hidden."),
        ("heads_reshape_V", "V: reshape the packed feature axis", "[B,T,H*F] → [B,T,H,F]; feature=h*F+f",
         "Reshaping preserves every flat value and its order. H counts attention heads; F counts features within each head. No projection feature is dropped."),
        ("heads_permute_Q_0_0_1_1", "Q: copy [0,1,0,1] to [0,0,1,1]", "axes [0,2,1,3]; destination[b,h,t,f]=source[b,t,h,f]",
         "Moving the head axis is a declared permutation, separate from reshape. The recorded offsets are actual row-major flat indices; this indexed value is copied unchanged."),
        ("heads_score_0_0_1_0", "Batch 0, head 0: query 1 against key 0", "product0=q0*k0; product1=q1*k1; raw=product0+product1; score=raw/sqrt(Dk)",
         "Matching features are multiplied inside this batch and head only. Dk, not H or T or Dv, supplies the scaling width. Signed scores are not probabilities."),
        ("heads_row_0_0_1", "Batch 0, head 0, query 1: key-axis stable softmax",
         "logit_j=score_j+shift; max=max(allowed logits); term_j=allowed_j?exp(logit_j-max):0; denominator=sum_j term_j; p_j=term_j/denominator",
         "Each head has its own probabilities. Key validity is shared across batches and heads; queries remain. Forbidden terms are exactly zero, without an infinity sentinel or invented shifted value. Allowed terms can underflow; a large common shift can change low bits."),
        ("heads_head_mix_0_0_1_1", "OHeads[0,0,1,1]: this head’s weighted values", "product_j=p_j*v_j; running starts at 0; running_j=previous+product_j; value=last running sum",
         "Use the real probability row and values in the same head and batch. Compute each product, then immediately accumulate in ascending key order, including actual zero times V for forbidden keys. No averaging across heads or extra division."),
        ("heads_concat_0_1_0_1", "Join head 0, feature 1 into C[0,1,1]", "C[b,t,h*Dv+f]=OHeads[b,h,t,f]",
         "Copy one actual head output unchanged. Concatenate in head order then within-head feature order; never average heads or mix batches."),
        ("heads_output_0_1_1", "Y[0,1,1]: explicit output projection", "product_c=C_c*WO[c,d]; running starts at 0; running_c=previous+product_c; Y=last running sum",
         "WO rows preserve named head/feature identity when Dv changes. Every joined feature contributes one recorded product and running sum. Y may be signed; no output softmax, bias, residual, dropout or normalization is added."),
        ("ffn_hidden_0_1_2", "Hidden affine [0,1,2]", "product0=x0*w0; product1=x1*w1; sum=product0+product1; preactivation=sum+bias",
         "The same W1 and b1 apply separately to each token. Add bias after the two input products; no token sum occurs."),
        ("ffn_relu_0_1_2", "ReLU [0,1,2]", "activation=max(0,preactivation)",
         "ReLU means rectified linear unit: keep a positive value and replace a nonpositive value with zero, including zero itself."),
        ("ffn_output_0_1_1", "FFN output [0,1,1]", "product_m=h_m*w_m; running starts at 0; running_m=previous+product_m; sum=running2; value=sum+bias",
         "Multiply then immediately accumulate hidden features in ascending order 0,1,2. Add b2 last. Output may be signed; there is no softmax or residual inside the FFN."),
        ("input_1", "Gather observed token at position 1", "inputRow=compactRow(inputID); X[0,t,:]=E[inputRow,:]",
         "EOS is an ordinary available embedding row in this numeric kernel. There is no implicit stop rule or target lookup."),
        ("rope_K_1", "Rotate K pair at absolute position 1", "frequency=10000^0; angle=t*frequency; cos=cos(angle); sin=sin(angle); rotated0=x0*cos-x1*sin; rotated1=x0*sin+x1*cos",
         "The only adjacent feature pair has frequency1 and angle t radians. Q and K rotate; V keeps its original projection. Every product and both final coordinates are saved."),
        ("residual1_1_1", "First residual position 1, feature 1", "value=X+AttentionOutput",
         "Add identical named [B,T,D] shapes without broadcasting. The shortcut carries the original embedding."),
        ("residual2_1_1", "Second residual position 1, feature 1", "value=R1+F",
         "The FFN applies to each token separately; the real third hidden coordinate is computed with zero weights."),
        ("readout_1_4", "Readout position 1, class 4", "product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias",
         "Final decoder features multiply only the active class columns. Bias is added last; targets are not operands."),
        ("class_1_max", "Position 1: active class maximum", "max=max(active logits)",
         "The maximum stabilizes exponentiation; every active class participates before the target is selected."),
        ("class_1_exp_4", "Position 1: exponentiate class 4", "shifted=logit-max; term=exp(shifted)",
         "At least one term is exp(0)=1. No probability is clipped or rounded for this calculation."),
        ("class_1_normalize", "Position 1: class denominator and logsumexp", "running starts at 0; running_c=previous+term_c; S=last running; logS=ln(S); LSE=max+logS",
         "Terms accumulate left to right in compact class order. NLL later uses the factored max-minus-target form, not subtraction of a rounded LSE."),
        ("class_1_probability_4", "Position 1: normalize class 4", "probability=term/S",
         "This is the stored binary64 probability for a real active class, before display formatting."),
        ("class_1_argmax", "Position 1: computed-logit winner", "argmax computed logits; exact ties choose smallest compact class",
         "Stored probabilities can appear tied even for different computed logits. This prediction is inspected, never fed back into teacher forcing."),
    )
    assert len(prose_cases) == 24
    for identifier, label, equation, explanation in prose_cases:
        inherited = dict(id=identifier, label="inherited label", equation="inherited equation", explanation="inherited explanation",
                         inputs=dict(b=0, t=1, h=0, f=1, d=1, c=4, i=1, j=0, m=2, concatFeature=1), outputs=dict(value=7))
        assert old_forward_prose(inherited) == (label, equation, explanation), identifier
        assert inherited["label"] == "inherited label" and inherited["outputs"] == dict(value=7)
    try:
        old_forward_prose(dict(id="unknown", inputs={}))
    except AssertionError as error:
        assert str(error) == "Undeclared IV52 old-forward metadata family: unknown"
    else:
        raise AssertionError("Unknown old metadata was silently inherited")
    assert len(DEFAULT_IV52) == 28 and len(PARAMETER_KEYS) == 15
    default = training_state(dict(DEFAULT_IV52))
    assert tuple(default) == tuple(DEFAULT_IV52)
    for key in tuple(DEFAULT_IV52)[2:]:
        for value, code in ((True, "NONFINITE"), (float("nan"), "NONFINITE"),
                            (float("inf"), "NONFINITE"), (10**1000, "INVALID_INPUT")):
            try:
                training_state({**DEFAULT_IV52, key: value})
            except NumericalFault as error:
                assert error.code == code, (key, error.code)
            else:
                raise AssertionError(f"Invalid {key} was accepted")
    class HostileDict(dict):
        def __iter__(self):
            raise AssertionError("Subclass iteration must not run")
        def __getitem__(self, key):
            raise AssertionError("Subclass indexing must not run")
    for value in (HostileDict(DEFAULT_IV52), MappingProxyType(dict(DEFAULT_IV52))):
        try:
            training_state(value)
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT" and str(error) == "state must be a plain object."
        else:
            raise AssertionError("Non-dict raw input was accepted")
    try:
        training_state({**DEFAULT_IV52, "docA": "", "docB": None, "mB1": float("nan")})
    except NumericalFault as error:
        assert str(error) == "docB must be an actual string, without coercion."
    else:
        raise AssertionError("Both string types must precede numeric checks")
    rows = [dict(y=[2, -1], probabilities=[0.25, 0.25, 0.5], targetID=512, mask=1)]
    trace = TrainingTrace()
    actual = readout_gradients(rows, list(ALL_IDS[:3]), trace, "check")
    expected = [0.5, 0.5, -1, 0, 0, -0.25, -0.25, 0.5, 0, 0, 0.25, 0.25, -0.5, 0, 0]
    assert actual["gradient"] == expected
    assert actual["rowGradients"] == [0.25, 0.25, -0.5, 0, 0]
    assert len(trace.steps) == 17 and rows[0]["y"] == [2, -1]
    state = dict(theta=[0]*15, m=[0]*15, v=[0]*15, tAdam=0, completedUpdates=0)
    cfg = dict(eta=0.5, optimizer=0, beta1=0.9, beta2=0.999, epsilon=1e-8)
    updated = optimizer_update(state, expected, cfg, TrainingTrace(), "sgd")
    assert updated["theta"] == [-0.5*g for g in expected]
    assert updated["m"] == [0]*15 and updated["v"] == [0]*15
    assert updated["completedUpdates"] == 1 and updated["tAdam"] == 0
    adam_trace = TrainingTrace()
    zero_eta = optimizer_update(state, expected, {**cfg, "eta": 0, "optimizer": 1, "beta1": 0, "beta2": 0}, adam_trace, "adam")
    assert zero_eta["theta"] == state["theta"] and zero_eta["m"] == expected
    assert zero_eta["v"] == [g*g for g in expected]
    assert zero_eta["tAdam"] == zero_eta["completedUpdates"] == 1
    assert len(adam_trace.steps) == 16
    assert state == dict(theta=[0]*15, m=[0]*15, v=[0]*15, tAdam=0, completedUpdates=0)
    # Derived finite weights deliberately exceed old editor bounds.
    readout_trace = TrainingTrace()
    readout = finite_readout([1, 0], [101, 100, 100]+[0]*12, list(ALL_IDS[:3]), readout_trace, "derived")
    post_prose = (
        ("derived_readout_0", "Updated readout class 0", "product0=y0*u0; product1=y1*u1; sum=product0+product1; logit=sum+bias",
         "Two fixed-feature products in feature order, then bias last. Derived finite weights have no initial-editor bounds."),
        ("derived_class_max", "Find the maximum active computed logit", "max=max(z0,...,z[V-1])",
         "All active computed input logits participate. The maximum stabilizes exponentiation; it is not a rounded probability."),
        ("derived_class_exp_0", "Exponentiate active class 0", "shifted=logit-max; term=exp(shifted)",
         "No clipping, epsilon or display rounding feeds the distribution. Underflow is retained if a derived input reaches it."),
        ("derived_class_normalize", "Accumulate terms and compute logsumexp", "running starts at 0; running_c=previous+term_c; logS=ln(S); LSE=max+logS",
         "The denominator adds terms in ascending compact class order. Every actual running sum is saved."),
        ("derived_class_probability_0", "Normalize active class 0", "probability=term/S",
         "This stored binary64 probability is displayed without feeding its formatting back into arithmetic."),
        ("derived_class_argmax", "Choose the highest computed input logit", "strict greater-than updates the winner; exact ties retain lowest compact index",
         "Greedy choice uses the saved logits, never argmax of rounded or stored probabilities. Compact index order differs from ascending public ID order."),
    )
    for identifier, label, equation, explanation in post_prose:
        step = next(step for step in readout_trace.steps if step["id"] == identifier)
        assert (step["label"], step["equation"], step["explanation"]) == (label, equation, explanation)
    assert readout["logits"] == [101, 100, 100] and readout["nextID"] == 97
    for change in (dict(v=[-1]+[0]*14), dict(tAdam=1), dict(m=[1]+[0]*14), dict(completedUpdates=10**1000)):
        try:
            optimizer_update({**state, **change}, expected, cfg, TrainingTrace(), "invalid")
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT"
        else:
            raise AssertionError("Invalid optimizer state was accepted")
    for bad_rows in ([{**rows[0], "mask": 0}], [{**rows[0], "probabilities": [0, 0, 0]}]):
        try:
            readout_gradients(bad_rows, list(ALL_IDS[:3]), TrainingTrace(), "invalid")
        except NumericalFault as error:
            assert error.code in ("UNAVAILABLE", "INVALID_INPUT")
        else:
            raise AssertionError("Undefined derivative was accepted")
    # Helper boundary order and detached copies are independent of raw bounds.
    ids = list(ALL_IDS[:3])
    class HostileList(list):
        def __len__(self):
            raise AssertionError("Subclass length must not run")
        def __getitem__(self, key):
            raise AssertionError("Subclass indexing must not run")
    for y, theta, class_ids, prefix, code, reason in (
        ([float("nan"), 0], [0]*15, ids, "", "INVALID_INPUT", "prefix must be an actual nonempty string."),
        (HostileList([1, 0]), [0]*15, ids, "guard", "INVALID_INPUT", "y must be a dense ordinary array."),
        ([1], [0]*15, ids, "guard", "SHAPE_MISMATCH", "y requires 2 entries."),
        ([1, 0], [0]*14, ids, "guard", "SHAPE_MISMATCH", "theta requires 15 entries."),
        ([1, 0], [0]*15, [97, 512, 98], "guard", "INVALID_INPUT", "classIDs must be the declared compact model prefix."),
        ([float("nan"), 0], [0]*14, ids, "guard", "NONFINITE", "y[0] must be an actual finite number."),
    ):
        observed = TrainingTrace()
        try:
            finite_readout(y, theta, class_ids, observed, prefix)
        except NumericalFault as error:
            assert error.code == code and str(error) == reason
            assert observed.steps == []
        else:
            raise AssertionError("Invalid finite readout operand was accepted")
    for patch, code, reason in (
        (dict(targetID=256), "INVALID_INPUT", "rows[0].targetID must be an active class ID."),
        (dict(mask=True), "NONFINITE", "rows[0].mask must be an actual finite number."),
        (dict(mask=2), "INVALID_INPUT", "rows[0].mask must be numeric 0 or 1."),
        (dict(probabilities=[0, 0, 0]), "INVALID_INPUT", "rows[0].probabilities must be nonnegative probabilities at most 1 with at least one positive entry."),
        (dict(probabilities=[float("inf"), 0, 0]), "NONFINITE", "rows[0].probabilities[0] must be an actual finite number."),
        (dict(probabilities=[0.5, 0.5]), "SHAPE_MISMATCH", "rows[0].probabilities requires 3 entries."),
    ):
        observed = TrainingTrace()
        try:
            readout_gradients([{**rows[0], **patch}], ids, observed, "guard")
        except NumericalFault as error:
            assert error.code == code and str(error) == reason and observed.steps == []
        else:
            raise AssertionError("Invalid gradient operand was accepted")
    # All row object structures are captured before any row's numeric operands.
    try:
        readout_gradients([{**rows[0], "y": [float("nan"), 0]}, {**rows[0], "extra": 0}], ids, TrainingTrace(), "guard")
    except NumericalFault as error:
        assert str(error) == "rows[1] must have exactly y, probabilities, targetID, mask as own fields."
    else:
        raise AssertionError("Gradient row structure did not precede numeric work")
    for patch, code, reason in (
        (dict(tAdam=1, completedUpdates=0), "INVALID_INPUT", "tAdam cannot exceed completedUpdates."),
        (dict(tAdam=9007199254740991), "INVALID_INPUT", "tAdam must be a nonnegative safe counter with room for one update."),
        (dict(tAdam=-1, completedUpdates=float("nan")), "NONFINITE", "completedUpdates must be an actual finite number."),
        (dict(v=[-1]+[0]*14), "INVALID_INPUT", "Every second moment v must be nonnegative."),
        (dict(m=[1]+[0]*14), "INVALID_INPUT", "Zero Adam steps require zero m and v."),
    ):
        observed = TrainingTrace()
        try:
            optimizer_update({**state, **patch}, expected, cfg, observed, "guard")
        except NumericalFault as error:
            assert error.code == code and str(error) == reason and observed.steps == []
        else:
            raise AssertionError("Invalid optimizer state was accepted")
    for key, value in (("eta", -1), ("optimizer", 2), ("beta1", 1), ("beta2", 1), ("epsilon", 0)):
        observed = TrainingTrace()
        try:
            optimizer_update(state, expected, {**cfg, key: value}, observed, "guard")
        except NumericalFault as error:
            assert error.code == "INVALID_INPUT" and observed.steps == []
        else:
            raise AssertionError("Inactive optimizer configuration escaped validation")
    real_adam = optimizer_update(state, [1]*15, dict(eta=0.5, optimizer=1, beta1=0.5, beta2=0.5, epsilon=1), TrainingTrace(), "adam")
    assert real_adam["m"] == real_adam["v"] == [0.5]*15
    assert real_adam["theta"] == [-0.25]*15  # sqrt(1)+1, epsilon outside sqrt.
    updated["theta"][0] = -999
    actual["gradient"][0] = -999
    assert state["theta"] == [0]*15 and rows[0]["y"] == [2, -1]
    assert readout_gradients(rows, ids, TrainingTrace(), "copy")["gradient"] == expected
    class ThrowingTrace:
        def add(self, *args):
            raise RuntimeError("unknown helper observer sentinel")
    try:
        finite_readout([1, 0], [0]*15, ids, ThrowingTrace(), "unknown")
    except RuntimeError as error:
        assert str(error) == "unknown helper observer sentinel"
    else:
        raise AssertionError("Unknown observer failure was converted")
